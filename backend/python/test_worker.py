import unittest
from pathlib import Path
from unittest.mock import patch
import tempfile
import embedding_worker as worker

class ImageStorageTests(unittest.TestCase):
    def test_paths_are_confined(self):
        with tempfile.TemporaryDirectory() as d:
            with patch.object(worker,'IMAGE_ROOT',Path(d)):
                for name in ['../private.png','/%2e%2e/private.png','https://localhost/x','http://example.com/x','file:///tmp/a']:
                    with self.assertRaises(ValueError):worker.image_bytes(name)
    def test_local_bytes_and_size_limit(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'photo.png';p.write_bytes(b'abc')
            with patch.object(worker,'IMAGE_ROOT',Path(d)):
                self.assertEqual(worker.image_bytes('/photo.png'),b'abc')
                with patch.object(worker,'MAX_BYTES',2):
                    with self.assertRaises(ValueError):worker.image_bytes('/photo.png')
    def test_redirects_rejected(self):
        with self.assertRaises(ValueError):worker.NoRedirect().redirect_request(None,None,None,None,None,None)

if __name__=='__main__':unittest.main()
