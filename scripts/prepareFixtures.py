"""Download public COIL-20 photographs and prepare the local integration demo."""
from pathlib import Path
import shutil
import urllib.request
import zipfile

root = Path(__file__).resolve().parents[1]
def main():
    archive = root / '.cache/coil-20-proc.zip'
    archive.parent.mkdir(parents=True, exist_ok=True)
    if not archive.exists():
        urllib.request.urlretrieve('https://www.cs.columbia.edu/CAVE/databases/SLAM_coil-20_coil-100/coil-20/coil-20-proc.zip', archive)
    target = root / '.cache/coil/coil-20-proc'
    target.mkdir(parents=True, exist_ok=True)
    # Extract only explicitly named files; never extract arbitrary archive paths.
    with zipfile.ZipFile(archive) as z:
        for n in range(1,21):
            for angle in (0,6,18,36):
                name = f'obj{n}__{angle}.png'
                (target / name).write_bytes(z.read(f'coil-20-proc/{name}'))
    public = root / 'public/demo'
    public.mkdir(parents=True, exist_ok=True)
    for n in (1, 3, 12, 18):
        for angle in (0, 6):
            shutil.copyfile(root / f'.cache/coil/coil-20-proc/obj{n}__{angle}.png', public / f'obj{n}__{angle}.png')
    print('Prepared 80 real COIL-20 photographs and 8 local demo images.')

if __name__ == '__main__': main()
