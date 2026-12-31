"""An exclusive image mirror for the official Retinbox Web Hosting CLI."""
import hashlib
import io
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import tempfile
import threading
import urllib.request
import warnings

HOME = Path.home() / '.klein-blog-images'
CREDENTIAL = 'KleinBlog/Retiehe/EditorImages'
CLI_HASH = '4a2f2b1c6ca3c6f90147089a1ae1d87ba7689f70c8de5bbc70cb63ccdcc5297b'
CLI_URL = 'https://host.retiehe.com/cli'
LOCK = threading.Lock()
LIMIT = 10 * 1024 * 1024
EXTENSIONS = {'PNG': 'png', 'JPEG': 'jpg', 'WEBP': 'webp', 'GIF': 'gif'}


class UploadError(Exception):
    """Only messages suitable for displaying to the editor user."""


def cli_file():
    HOME.mkdir(parents=True, exist_ok=True)
    path = HOME / 'retinbox-6.2.2.cjs'
    try:
        if path.exists():
            data = path.read_bytes()
        else:
            with urllib.request.urlopen(CLI_URL, timeout=25) as response:
                data = response.read(2_000_000)
        if hashlib.sha256(data).hexdigest() != CLI_HASH:
            raise UploadError('官方 CLI 版本有变化，已暂停执行。请核对版本和校验值。')
        if not path.exists():
            path.write_bytes(data)
        return path
    except OSError:
        raise UploadError('未能获取热铁盒官方 CLI，请检查网络。') from None


def cli(key, *args, cwd=None):
    if not key or not key.isascii() or re.search(r'[\x00-\x20\x7f]', key):
        raise UploadError('密钥格式不正确，请仅粘贴密钥本身。')
    node = shutil.which('node')
    if not node:
        raise UploadError('请安装 Node.js 24。')
    env = {k: v for k, v in os.environ.items() if k.upper() in
           ('PATH', 'SYSTEMROOT', 'WINDIR', 'TEMP', 'TMP', 'USERPROFILE', 'HOME', 'LOCALAPPDATA')}
    env['RTH_API_KEY'] = key
    stage = {'list': '列出站点', 'create': '创建独立图床'}.get(args[1], '部署图片')
    try:
        with tempfile.TemporaryDirectory() as clean:
            res = subprocess.run([node, '--use-system-ca', str(cli_file()), *args],
                                 cwd=cwd or clean, env=env, stdin=subprocess.DEVNULL,
                                 capture_output=True, text=True, encoding='utf-8', errors='replace',
                                 timeout=180, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    except subprocess.TimeoutExpired:
        raise UploadError(stage + '超时，请检查网络。') from None
    except OSError:
        raise UploadError('无法启动官方 CLI。') from None
    if res.returncode:
        # Never forward raw CLI diagnostics. They can include account data.
        output = (res.stdout + res.stderr).lower()
        reason = '请检查账号权限或官方 CLI 版本。'
        if 'invalid api key' in output or '密钥无效' in output:
            reason = '请核对 API 密钥。'
        elif 'fetch failed' in output or 'timeout' in output or 'certificate' in output:
            reason = '网络连接失败，请稍后重试。'
        elif 'expired' in output or '过期' in output:
            reason = '请检查账号订阅状态。'
        elif 'limit' in output or 'quota' in output or '上限' in output:
            reason = '请检查站点配额或文件大小。'
        raise UploadError(f'官方 CLI {stage}失败。{reason}')
    return res.stdout.splitlines()


def sites(key):
    return {line.strip() for line in cli(key, 'site', 'list') if line.strip()}


def load_state():
    try:
        state = json.loads((HOME / 'mirror.json').read_text(encoding='utf-8'))
        if not re.fullmatch('kleinimg[a-f0-9]{10}', state['site']) or not isinstance(state['files'], dict):
            raise ValueError()
        return state
    except (ValueError, KeyError, TypeError, OSError):
        raise UploadError('专用图床尚未配置或本地清单损坏，请运行 scripts/setup-images.bat。') from None


def write_state(state):
    temp = HOME / 'mirror.tmp'
    temp.write_text(json.dumps(state, indent=2), encoding='utf-8')
    temp.replace(HOME / 'mirror.json')


def setup_site(key):
    existing = sites(key)
    if (HOME / 'mirror.json').exists():
        site = load_state()['site']
        if site not in existing:
            raise UploadError('当前账号没有已绑定图床的权限，已停止。')
        return site
    site = 'kleinimg' + secrets.token_hex(5)
    if site in existing:
        raise UploadError('随机域名已存在，已停止。')
    cli(key, 'site', 'create', site)
    if site not in sites(key):
        raise UploadError('新站点尚未出现在列表里，请检查热铁盒控制台。')
    (HOME / 'images').mkdir(exist_ok=True)
    write_state({'site': site, 'files': {}})
    return site


def save_credential(key):
    import win32crypt
    HOME.mkdir(parents=True, exist_ok=True)
    encrypted = win32crypt.CryptProtectData(key.encode('utf-8'), CREDENTIAL, None, None, None, 1)
    if win32crypt.CryptUnprotectData(encrypted, None, None, None, 1)[1] != key.encode('utf-8'):
        raise UploadError('Windows 加密自检失败。')
    tmp = HOME / 'credential.tmp'
    tmp.write_bytes(encrypted)
    tmp.replace(HOME / 'credential.dpapi')


def credential():
    if key := os.getenv('RTH_API_KEY', '').strip():
        return key
    path = HOME / 'credential.dpapi'
    if os.name == 'nt' and path.is_file():
        try:
            import win32crypt
            return win32crypt.CryptUnprotectData(path.read_bytes(), None, None, None, 1)[1].decode('utf-8')
        except Exception:
            raise UploadError('Windows 无法解密本机图床凭据，请重新配置。') from None
    raise UploadError('请先运行 scripts/setup-images.bat 配置热铁盒密钥，再重新粘贴。')


def inspect_image(raw):
    if not 0 < len(raw) <= LIMIT:
        raise UploadError('请使用 10 MB 以内的非空图片。')
    try:
        from PIL import Image
    except ImportError:
        raise UploadError('请安装 Pillow 后重试。') from None
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw), formats=list(EXTENSIONS)) as image:
                ext = EXTENSIONS[image.format]
                width, height = image.size
                if width * height > 40_000_000:
                    raise UploadError('图片分辨率过大，请缩小后重试。')
                image.verify()
            with Image.open(io.BytesIO(raw), formats=list(EXTENSIONS)) as image:
                image.load()
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise UploadError('图片损坏或格式不支持，请使用 PNG、JPEG、WebP 或 GIF。') from None
    return ext, width, height


def upload(raw):
    ext, width, height = inspect_image(raw)
    with LOCK:
        key = credential()
        state = load_state()
        site, files = state['site'], state['files']
        if site not in sites(key):
            raise UploadError('无法访问本机绑定的独立图床，已停止。')
        digest = hashlib.sha256(raw).hexdigest()
        filename = 'klein-' + digest[:32] + '.' + ext
        directory = HOME / 'images'
        if not directory.is_dir() or directory.resolve() != directory:
            raise UploadError('本地图片目录缺失或被替换，已停止。')
        # Always build from the full local manifest. Never sync the old image host.
        with tempfile.TemporaryDirectory() as work:
            out = Path(work) / 'images'
            out.mkdir()
            for name, expected in files.items():
                if not re.fullmatch(r'klein-[0-9a-f]{32}\.(jpg|webp|gif|png)', name):
                    raise UploadError('图床清单异常，已暂停部署。')
                path = directory / name
                if not path.is_file() or path.is_symlink() or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
                    raise UploadError('本机图床副本不完整。请先恢复备份，避免丢失旧图。')
                shutil.copyfile(path, out / name)
            if filename not in files:
                with (directory / filename).open('xb') as stream:
                    stream.write(raw)
                (out / filename).write_bytes(raw)
                files[filename] = digest
                write_state(state)
            cli(key, 'deploy', '--site', site, '--outdir', 'images', cwd=work)
        return {'url': f'https://{site}.rth1.xyz/{filename}', 'width': width, 'height': height}


def configure():
    """Mask input in a local native window. No credential is passed through the browser."""
    import tkinter as tk
    from tkinter import ttk
    import threading
    import queue
    from pathlib import Path
    root = tk.Tk()
    root.title('博客编辑器 · 本机加密保存（DPAPI）')
    root.resizable(False, False)
    root.attributes('-topmost', True)
    root.after(800, lambda: root.attributes('-topmost', False))
    panel = ttk.Frame(root, padding=22)
    panel.pack()
    ttk.Label(panel, text='连接热铁盒图床', font=('Microsoft YaHei UI', 14, 'bold')).pack(anchor='w')
    ttk.Label(panel, text='官方 CLI  ·  密钥由 Windows 加密保存在当前用户目录').pack(anchor='w', pady=(5, 18))
    ttk.Label(panel, text='API 密钥').pack(anchor='w')
    entry = ttk.Entry(panel, show='●', width=49, font=('Segoe UI', 11))
    entry.pack(fill='x', pady=6, ipady=4)
    entry.focus_set()
    feedback = ttk.Label(panel, text='粘贴密钥后点击「验证并保存」。', wraplength=390)
    feedback.pack(anchor='w', pady=6)
    button = ttk.Button(panel, text='验证并保存')
    button.pack(anchor='e', pady=(12, 0))
    messages = queue.Queue()
    diagnostic = Path(__file__).with_name('setup-status.txt')

    def status(text):
        # Only fixed diagnostics, never user input, usernames or HTTP bodies.
        feedback.configure(text=text)
        try:
            diagnostic.write_text(text, encoding='utf-8')
        except OSError:
            pass

    def run(key):
        try:
            site = setup_site(key)
            save_credential(key)
            if not secrets.compare_digest(credential(), key):
                raise UploadError('密钥已保存，但环境变量 RTH_API_KEY 的优先级更高。')
            messages.put((True, f'已连接 {site}.rth1.xyz。密钥已在本机加密保存。'))
        except UploadError as exc:
            messages.put((False, str(exc)))
        except ImportError:
            messages.put((False, '请安装 pywin32 后重试。'))
        except Exception as exc:
            messages.put((False, f'本机配置失败（{type(exc).__name__}，{getattr(exc, "winerror", "-")}）。'))

    def poll():
        try:
            ok, message = messages.get_nowait()
        except queue.Empty:
            root.after(150, poll)
            return
        status(message)
        button.configure(state='normal')
        if ok:
            entry.configure(state='normal')
            entry.delete(0, 'end')
            entry.configure(state='disabled')
            root.unbind('<Return>')
            button.configure(text='完成', command=root.destroy)
        else:
            entry.configure(state='normal')
            entry.selection_range(0, 'end')
            entry.focus_set()

    def submit(event=None):
        if button.instate(['disabled']):
            return
        key = entry.get().strip()
        if not key:
            status('请在输入框内粘贴 API 密钥。')
            return
        entry.configure(state='disabled')
        button.configure(state='disabled')
        status('正在验证密钥和图床权限…')
        threading.Thread(target=run, args=(key,), daemon=True).start()
        root.after(150, poll)

    status('粘贴密钥后点击「验证并保存」。')
    button.configure(command=submit)
    root.bind('<Return>', submit)
    root.mainloop()


if __name__ == '__main__':
    configure()
