"""Private JSONL worker owned by the Node backend. No network inference API."""
import contextlib
import hashlib
import io
import json
import os
from pathlib import Path
import sys
import time
from functools import lru_cache
from urllib.parse import urlparse, unquote
from urllib.request import Request, build_opener, HTTPRedirectHandler

ROOT = Path(__file__).resolve().parents[2]
CACHE = Path(os.environ.get('MATCH_MODEL_CACHE', ROOT / '.cache'))
os.environ['HF_HOME'] = str(CACHE / 'huggingface')
os.environ.setdefault('HF_HUB_DISABLE_SYMLINKS_WARNING', '1')
os.environ.setdefault('HF_HUB_DISABLE_XET', '1')
if os.environ.get('MATCH_OFFLINE', '1') == '1':
    os.environ['HF_HUB_OFFLINE'] = '1'
IMAGE_ROOT = Path(os.environ.get('MATCH_IMAGE_ROOT', ROOT / 'public')).resolve()
ALLOWED_HOSTS = set(filter(None, os.environ.get('MATCH_IMAGE_HOSTS', '').split(',')))
MAX_BYTES = 8 * 1024 * 1024


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ValueError('image redirects are not allowed')


def image_bytes(reference):
    parsed = urlparse(reference)
    if parsed.scheme or parsed.netloc:
        if (parsed.scheme != 'https' or parsed.hostname not in ALLOWED_HOSTS
                or parsed.username or parsed.password or parsed.port not in (None, 443)):
            raise ValueError('image host is not allowlisted')
        request = Request(reference, headers={'User-Agent': 'lost-item-finder/0.1'})
        with build_opener(NoRedirect()).open(request, timeout=10) as response:
            data = response.read(MAX_BYTES + 1)
    else:
        path = (IMAGE_ROOT / unquote(reference).lstrip('/')).resolve()
        if not path.is_relative_to(IMAGE_ROOT):
            raise ValueError('image path is outside configured storage')
        if path.stat().st_size > MAX_BYTES:
            raise ValueError('image is too large')
        data = path.read_bytes()
    if len(data) > MAX_BYTES:
        raise ValueError('image is too large')
    return data


class Encoder:
    def __init__(self):
        import torch
        import open_clip
        from PIL import Image
        Image.MAX_IMAGE_PIXELS = 16_000_000
        self.torch = torch
        torch.set_num_threads(max(1, min(4, os.cpu_count() or 1)))
        self.clip, _, self.preprocess = open_clip.create_model_and_transforms(
            'ViT-B-32', pretrained='laion2b_s34b_b79k', device='cpu', cache_dir=str(CACHE / 'clip'))
        self.clip.eval()
        self.tokenizer = open_clip.get_tokenizer('ViT-B-32')
        self.image_cache = {}

    @lru_cache(maxsize=1024)
    def text(self, text):
        with self.torch.inference_mode():
            vector = self.clip.encode_text(self.tokenizer([text]))
            vector = self.torch.nn.functional.normalize(vector, dim=-1)[0].tolist()
        return vector

    def image(self, reference):
        from PIL import Image, ImageOps
        data = image_bytes(reference)
        digest = hashlib.sha256(data).hexdigest()
        if digest not in self.image_cache:
            with Image.open(io.BytesIO(data)) as im:
                if im.width * im.height > 16_000_000:
                    raise ValueError('image dimensions are too large')
                pixels = self.preprocess(ImageOps.exif_transpose(im).convert('RGB')).unsqueeze(0)
            with self.torch.inference_mode():
                vector = self.clip.encode_image(pixels)
                vector = self.torch.nn.functional.normalize(vector, dim=-1)[0].tolist()
            if len(self.image_cache) >= 1024:
                self.image_cache.pop(next(iter(self.image_cache)))
            self.image_cache[digest] = vector
        return self.image_cache[digest]

    def encode(self, items):
        if not isinstance(items, list) or len(items) > 500:
            raise ValueError('expected at most 500 listings')
        output = []
        for item in items:
            text = str(item.get('text') or '').strip()
            if len(text) > 4000:
                raise ValueError('description exceeds 4000 characters')
            clip_text = self.text(text) if text else None
            clip_image, problems = None, []
            if item.get('image'):
                try:
                    clip_image = self.image(item['image'])
                except Exception as exc:
                    # Fail one image, not the whole request. Never substitute a fake vector.
                    print(f"Image unavailable for {item['id']}: {type(exc).__name__}", file=sys.stderr)
                    problems.append('image_unavailable')
            output.append({'id': item['id'], 'text': clip_text,
                           'image': clip_image, 'warnings': problems})
        return output


def main():
    started = time.perf_counter()
    # Keep third-party logs out of the machine-readable stdout protocol.
    with contextlib.redirect_stdout(sys.stderr):
        encoder = Encoder()
    print(json.dumps({'ready': True, 'loadSeconds': time.perf_counter()-started}), flush=True)
    for line in sys.stdin:
        request = {}
        try:
            request = json.loads(line)
            start = time.perf_counter()
            with contextlib.redirect_stdout(sys.stderr):
                items = encoder.encode(request['items'])
            result = {'id': request['id'], 'items': items, 'seconds': time.perf_counter()-start}
        except Exception as exc:
            print(f'Encoding request failed: {type(exc).__name__}', file=sys.stderr)
            result = {'id': request.get('id'), 'error': 'embedding_request_failed'}
        print(json.dumps(result, allow_nan=False), flush=True)


if __name__ == '__main__':
    main()
