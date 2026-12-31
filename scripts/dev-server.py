#!/usr/bin/env python3
"""Run python scripts/dev-server.py [port] for local preview and editing."""
import http.server
import io
import json
import secrets
import sys
import urllib.parse
import retiehe
from post_editor import ROOT, PREFIX, POST, Post, save

TOKEN = secrets.token_urlsafe(32)


class BlogHandler(http.server.SimpleHTTPRequestHandler):
    def valid_host(self):
        return self.headers.get('Host') in {
            f'{host}:{self.server.server_port}' for host in ('localhost', '127.0.0.1')
        }

    def local_file(self):
        url = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        if url in ('', '/', PREFIX):
            return ROOT / 'index.html'
        if not url.startswith(PREFIX + '/'):
            raise ValueError()
        rel = url[len(PREFIX)+1:].rstrip('/')
        parts = rel.split('/') if rel else []
        if any(not part or part.startswith('.') or ':' in part or '\\' in part or
               part.lower() in {'scripts', 'drafts', 'node_modules'} for part in parts):
            raise ValueError()
        path = ROOT.joinpath(*parts)
        if path.is_dir():
            path /= 'index.html'
        if not path.is_file() or path.resolve() != path:
            raise ValueError()
        return path

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Frame-Options', 'SAMEORIGIN')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()

    def send_head(self):
        if not self.valid_host():
            return self.send_error(403)
        try:
            if self.path in ('/__editor.js', '/__editor.css'):
                path = ROOT / 'scripts' / self.path[3:]
            else:
                path = self.local_file()
            if POST.fullmatch(path.relative_to(ROOT).as_posix()):
                try:
                    post = Post(path)
                except ValueError:
                    pass
                else:
                    config = json.dumps(dict(**post.fields, token=TOKEN)).replace('<', r'\u003c')
                    extra = ('<link rel="stylesheet" href="/__editor.css">'
                             '<script id="editor-data" type="application/json">' + config +
                             '</script><script src="/__editor.js" defer></script>')
                    content = post.source.replace('</head>', extra + '\n</head>', 1).encode()
                    self.send_response(200)
                    self.send_header('Content-Type', 'text/html; charset=utf-8')
                    self.send_header('Content-Length', str(len(content)))
                    self.end_headers()
                    return io.BytesIO(content)
            stream = path.open('rb')
            self.send_response(200)
            mime = self.guess_type(str(path))
            if path.suffix == '.js':
                mime = 'text/javascript'
            self.send_header('Content-Type', mime)
            self.send_header('Content-Length', str(path.stat().st_size))
            self.end_headers()
            return stream
        except (ValueError, OSError):
            return self.send_error(404)

    def reply(self, status, **data):
        payload = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_POST(self):
        if (not self.valid_host() or self.headers.get('Origin') != 'http://' + self.headers['Host']
                or self.headers.get('X-Blog-Editor') != TOKEN):
            return self.reply(403, error='编辑会话已失效，请复制修改后刷新。')
        try:
            size = int(self.headers.get('Content-Length', 0))
            if self.path == '/__upload':
                if self.headers.get_content_type() != 'application/octet-stream':
                    return self.reply(415, error='请粘贴图片文件。')
                if not 0 < size <= retiehe.LIMIT:
                    return self.reply(413, error='请选择 10 MB 以内的图片。')
                raw = self.rfile.read(size)
                if len(raw) != size:
                    return self.reply(400, error='图片传输未完成。')
                return self.reply(200, **retiehe.upload(raw))
            if self.headers.get_content_type() != 'application/json':
                return self.reply(415, error='请求格式有误。')
            if not 0 < size <= 2_000_000:
                return self.reply(413, error='内容过大，请用图床链接插图。')
            path = self.local_file()
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict):
                raise ValueError()
            count = save(path, data)
            self.reply(200, count=count)
        except retiehe.UploadError as exc:
            self.reply(422, error=str(exc))
        except FileExistsError as exc:
            self.reply(409, error=str(exc))
        except ValueError as exc:
            self.reply(400, error=str(exc) or '请求有误。')
        except OSError:
            self.reply(500, error='写入失败，请检查本地文件权限。')


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    with http.server.ThreadingHTTPServer(('127.0.0.1', port), BlogHandler) as server:
        print(f'Open http://127.0.0.1:{port}{PREFIX}/', flush=True)
        if '--open' in sys.argv:
            import webbrowser
            webbrowser.open(f'http://127.0.0.1:{port}{PREFIX}/archives/')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
