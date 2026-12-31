"""Local blog editor. Change only the authored regions of a dated post."""
import hashlib
import html
import os
from pathlib import Path
import re
import tempfile
import threading
from datetime import datetime

ROOT = Path(__file__).resolve().parents[1]
PREFIX = '/blog.klein.site'
LOCK = threading.Lock()
POST = re.compile(r'\d{4}/\d{2}/\d{2}/[^/\\:]+/index\.html')
TITLE = re.compile(r'<(?:div|h1) class="post-title">(?P<text>[^<]*)</(?:div|h1)>')
MARKDOWN = re.compile(r'<script type="text/markdown"[^>]*>(?P<text>.*?)</script>', re.S)
BODY = re.compile(r'<(?P<tag>main|div) class="post-content">(?P<text>.*?)</(?P=tag)>\s*</article>', re.S)
DESC = re.compile(r'<meta name="description" content="(?P<text>[^"]*)"')
SUMMARY = re.compile(r'<div class="post-item-summary">\s*(?P<text>[^<]*?)\s*<a class="read-more"', re.S)


def substitute(source, match, value):
    start, end = match.span('text')
    return source[:start] + value + source[end:]


def read(path):
    return path.read_bytes().decode('utf-8')


def atomic_write(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        tmp.write(data.encode('utf-8'))
    try:
        os.replace(tmp.name, path)
    finally:
        Path(tmp.name).unlink(missing_ok=True)


class Post:
    def __init__(self, path):
        rel = path.relative_to(ROOT).as_posix()
        if not POST.fullmatch(rel) or path.resolve() != path:
            raise ValueError('仅支持本地文章。')
        self.path = path
        self.source = read(path)
        self.title = TITLE.search(self.source)
        self.body = MARKDOWN.search(self.source)
        self.markdown = bool(self.body)
        self.body = self.body or BODY.search(self.source)
        if not self.title or not self.body:
            raise ValueError('此文章使用外部正文或特殊模板。')
        href = re.escape(PREFIX + '/' + rel.removesuffix('index.html'))
        self.anchor = re.compile(r'<a class="(?:post-item-title|title)" href="' + href + r'">(?P<text>[^<]*)</a>')
        self.home = ROOT / 'index.html'
        home = read(self.home)
        link = self.anchor.search(home)
        self.summary = None
        if link:
            self.summary = SUMMARY.search(home, link.end(), home.index('</section>', link.end()))
        self.fields = dict(title=html.unescape(self.title['text']),
                           summary=html.unescape(self.summary['text']) if self.summary else None,
                           body=self.body['text'].strip(), markdown=self.markdown)
        version = self.source + '\0' + str(self.fields['summary'])
        self.fields['version'] = hashlib.sha256(version.encode()).hexdigest()

    def changes(self, data):
        if data.get('version') != self.fields['version']:
            raise FileExistsError('文章已在别处修改。请复制当前修改，再刷新核对。')
        title, summary, body = (data.get(key) for key in ('title', 'summary', 'body'))
        if not isinstance(title, str) or not title.strip() or re.search(r'[<>\r\n]', title):
            raise ValueError('请填写单行标题，勿使用尖括号。')
        if self.summary and (not isinstance(summary, str) or not summary.strip()):
            raise ValueError('请填写首页摘要。')
        if not isinstance(body, str) or not body.strip():
            raise ValueError('正文不能为空。')
        source = self.source
        if body != self.fields['body']:
            checked = body
            copy = '<button class="copy-btn" onclick="copyCode(this)">'
            if copy in self.fields['body']:
                checked = checked.replace(copy, '<button>', self.fields['body'].count(copy))
            if re.search(r'</?(?:script|style|article|main|html|body|object|embed|base|meta|link)\b|<[^>]+\son\w+\s*=|(?:href|src)\s*=\s*["\']?\s*javascript:', checked, re.I):
                raise ValueError('正文包含脚本或页面结构标签，请移除后保存。')
            if self.markdown and re.search(r'</script', body, re.I):
                raise ValueError('Markdown 中不能包含脚本结束标签。')
            if not self.markdown and not re.sub('<[^>]*>', '', body).replace('&nbsp;', '').strip() and '<img ' not in body:
                raise ValueError('正文不能为空。')
            raw = self.body['text']
            value = raw[:len(raw)-len(raw.lstrip())] + body.strip() + raw[len(raw.rstrip()):]
            source = substitute(source, self.body, value)
        changed_title = title != self.fields['title']
        changed_summary = self.summary and summary != self.fields['summary']
        escaped = html.escape(title, quote=False)
        if changed_title:
            source = substitute(source, self.title, escaped)
            browser_title = re.search(r'<title>\s*(?P<text>[^<]*?)\s*丨', source)
            if browser_title:
                source = substitute(source, browser_title, escaped)
        if changed_summary and (desc := DESC.search(source)):
            source = substitute(source, desc, html.escape(summary))
        result = {self.path: (self.source, source)} if source != self.source else {}
        if changed_title or changed_summary:
            for path in [self.home, ROOT / 'archives/index.html', *(ROOT / 'tags').glob('*/index.html')]:
                original = read(path)
                link = self.anchor.search(original)
                if not link:
                    continue
                updated = original
                if path == self.home:
                    end = original.index('</section>', link.end())
                    tail = original[link.end():end]
                    if changed_summary:
                        tail = substitute(tail, SUMMARY.search(tail), html.escape(summary, quote=False))
                    if changed_title:
                        label = ('Read ' + title if 'lang="en"' in source else '阅读全文《' + title + '》')
                        tail = re.sub('aria-label="(?:阅读全文《[^"]*》|Read [^"]*)"', lambda _: 'aria-label="' + html.escape(label) + '"', tail)
                    updated = original[:link.end()] + tail + original[end:]
                if changed_title:
                    updated = substitute(updated, link, escaped)
                if updated != original:
                    result[path] = (original, updated)
        return result


def save(path, data):
    with LOCK:
        changes = Post(path).changes(data)
        backup = ROOT / 'scripts' / 'backups' / datetime.now().strftime('%Y%m%d-%H%M%S-%f')
        for target, (old, _) in changes.items():
            if target.resolve() != target:
                raise ValueError('不能写入链接文件。')
            copy = backup / target.relative_to(ROOT)
            copy.parent.mkdir(parents=True, exist_ok=True)
            copy.write_bytes(old.encode('utf-8'))
        done = []
        try:
            for target, (old, new) in changes.items():
                if read(target) != old:
                    raise FileExistsError('文件已变化，请刷新核对。')
                atomic_write(target, new)
                done.append(target)
        except Exception:
            for target in reversed(done):
                atomic_write(target, changes[target][0])
            raise
        return len(done)
