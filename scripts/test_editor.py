"""Offline tests. Never reads real credentials or contacts a remote server."""
import importlib
import io
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image
import post_editor as posts
import retiehe as host

server = importlib.import_module('dev-server')


class EditorTests(unittest.TestCase):
    def test_image(self):
        stream = io.BytesIO()
        Image.new('RGB', (8, 5)).save(stream, 'PNG')
        raw = stream.getvalue()
        with tempfile.TemporaryDirectory() as tmp, patch.object(host, 'HOME', Path(tmp)), \
                patch.object(host, 'credential', return_value='test-only'), \
                patch.object(host, 'cli') as cli:
            site = 'kleinimg0123456789'
            host.write_state({'site': site, 'files': {}})
            folder = Path(tmp) / 'images'
            folder.mkdir()
            cli.return_value = [site]
            result = host.upload(raw)
            self.assertEqual((result['width'], result['height']), (8, 5))
            self.assertTrue(result['url'].startswith('https://' + site + '.rth1.xyz/klein-'))
            self.assertEqual(cli.call_args.args[1:], ('deploy', '--site', site, '--outdir', 'images'))
            image = folder / result['url'].split('/')[-1]
            self.assertEqual(image.read_bytes(), raw)
            image.write_bytes(b'damaged')
            cli.reset_mock()
            with self.assertRaises(host.UploadError):
                host.upload(raw)
            self.assertEqual(cli.call_count, 1)
            self.assertEqual(cli.call_args.args[1:], ('site', 'list'))

    def test_refuse_existing_site(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(host, 'HOME', Path(tmp)), \
                patch.object(host, 'cli') as cli:
            host.write_state({'site': 'rayklein', 'files': {}})
            with self.assertRaises(host.UploadError):
                host.load_state()
            cli.assert_not_called()

    def test_rejects_non_image_before_accessing_credential(self):
        with patch.object(host, 'credential') as credential:
            for item in [b'', b'<svg/>', b'\x89PNG\r\n\x1a\nbroken', b'0' * (host.LIMIT + 1)]:
                with self.assertRaises(host.UploadError):
                    host.upload(item)
            credential.assert_not_called()

    def test_save_then_reject_stale_edit(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp).resolve()
            shutil.copy(posts.ROOT / 'index.html', root)
            for sample in ('2026/10/30/LongTimeNoUpdate', '2026/11/22/ParisAfterthoughts'):
                path = root / sample / 'index.html'
                path.parent.mkdir(parents=True)
                shutil.copy(posts.ROOT / sample / 'index.html', path)
                original = path.read_bytes()
                with patch.object(posts, 'ROOT', root):
                    fields = posts.Post(path).fields
                    url = 'https://example.org/test.png'
                    fields['body'] += '\n![](' + url + ')' if fields['markdown'] else '<figure><img src="' + url + '"></figure>'
                    self.assertEqual(posts.save(path, fields), 1)
                    self.assertIn(url, posts.Post(path).fields['body'])
                    self.assertEqual(next(root.glob('scripts/backups/*/' + sample + '/index.html')).read_bytes(), original)
                    with self.assertRaises(FileExistsError):
                        posts.save(path, fields)


if __name__ == '__main__':
    unittest.main()
