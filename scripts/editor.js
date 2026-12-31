(() => {
  'use strict';
  const post = document.querySelector('article.post');
  const title = post.querySelector('.post-title');
  const body = post.querySelector('.post-content');
  const data = JSON.parse(document.getElementById('editor-data').textContent);
  const bar = document.createElement('div');
  bar.className = 'local-tools';
  bar.role = 'toolbar';
  bar.setAttribute('aria-label', '本地文章编辑器');
  bar.innerHTML = '<span role="status"></span>' +
    '<button class="primary" data-action="edit"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 16 17 3a2.83 2.83 0 0 1 4 4L8 20l-5 1z"/></svg>编辑文章</button>' +
    '<button data-action="cancel" hidden>取消</button>' +
    '<button data-action="preview" hidden>预览</button>' +
    '<button data-action="save" class="primary" title="Ctrl / ⌘ + S" hidden>保存到本地</button>';
  document.body.append(bar);
  const status = bar.querySelector('[role=status]');
  const [edit, cancel, preview, save] = bar.querySelectorAll('button');
  const info = document.createElement('div');
  info.className = 'local-fields';
  info.innerHTML = '<label>首页摘要<textarea rows="2" aria-label="首页摘要"></textarea></label>' +
    '<small></small>';
  const summary = info.querySelector('textarea');
  summary.value = data.summary || '';
  summary.parentElement.hidden = data.summary === null;
  info.querySelector('small').textContent = (data.markdown ? 'Markdown 正文' : '点击标题或正文修改') +
    ' · 粘贴图片将立即上传到热铁盒公开图床';
  const md = document.createElement('textarea');
  md.className = 'local-md';
  md.setAttribute('aria-label', 'Markdown 正文');
  md.value = data.body;
  let editing = false, viewing = false, busy = false, original;
  const formats = [
    { command: 'bold', label: '粗体', key: 'b', marker: '**' },
    { command: 'italic', label: '斜体', key: 'i', marker: '*' },
    { command: 'strikeThrough', label: '删除线', key: 's', marker: '~~' },
    { command: 'underline', label: '下划线', key: 'u', marker: '<u>', end: '</u>' }
  ];
  const group = document.createElement('div');
  group.className = 'local-formats';
  group.hidden = true;
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', '正文格式');
  cancel.before(group);
  const actions = document.createElement('div');
  actions.className = 'local-actions';
  actions.append(cancel, preview, save);
  bar.append(actions);
  for (const fmt of formats) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.format = fmt.command;
    btn.setAttribute('aria-label', fmt.label);
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = fmt.key.toUpperCase();
    btn.title = fmt.label + ' · Ctrl / ⌘ + ' + (fmt.key === 's' ? 'Shift + ' : '') + btn.textContent;
    // Keep the editor selection and native undo stack when pressing the toolbar.
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', () => applyFormat(fmt));
    group.append(btn);
    fmt.button = btn;
  }

  const picture = document.createElement('button');
  picture.type = 'button';
  picture.className = 'local-picture';
  picture.title = '插入图片 · 也可在正文粘贴图片';
  picture.setAttribute('aria-label', '插入图片');
  picture.innerHTML = '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m4 18 5-5 3 3 4-5 5 6"/></svg>';
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'image/png,image/jpeg,image/gif,image/webp';
  picker.hidden = true;
  group.append(picture, picker);
  const note = document.createElement('div');
  note.className = 'local-upload-note';
  note.setAttribute('role', 'status');
  note.hidden = true;
  bar.prepend(note);
  let pendingSpot, uploading = false;
  const editor = data.markdown ? md : body;

  function insertionSpot() {
    if (data.markdown) return md.selectionEnd;
    const selection = window.getSelection();
    if (selection.rangeCount && body.contains(selection.getRangeAt(0).commonAncestorContainer)) {
      const range = selection.getRangeAt(0).cloneRange();
      range.collapse(false);
      return range;
    }
    const end = document.createRange();
    end.selectNodeContents(body);
    end.collapse(false);
    return end;
  }

  function insertImage(result, spot) {
    const {url, width, height} = result;
    if (typeof url !== 'string' || !/^https:\/\/kleinimg[a-f0-9]{10}\.rth1\.xyz\/klein-[a-f0-9]{32}\.(png|jpg|gif|webp)$/.test(url)
        || !Number.isInteger(width) || !Number.isInteger(height)) throw new Error('图片地址无效。');
    editor.focus({preventScroll: true});
    if (data.markdown) {
      const text = (spot ? '\n\n' : '') + '![](' + url + ')\n\n';
      md.setSelectionRange(spot, spot);
      if (!document.execCommand('insertText', false, text)) md.setRangeText(text, spot, spot, 'end');
    } else {
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(spot);
      const markup = '<figure><a href="' + url + '"><img src="' + url + '" width="' +
        width + '" height="' + height + '" alt="" decoding="async"></a></figure><p><br></p>';
      document.execCommand('insertHTML', false, markup);
      if (!body.querySelector('img[src="' + url + '"]')) {
        throw new Error('上传成功，未能插入。图片地址为 ' + url);
      }
    }
  }

  async function uploadImage(file, spot) {
    if (!editing || viewing || busy) return;
    note.hidden = false;
    if (!file.size || file.size > 10 * 1024 * 1024) {
      note.textContent = '请使用 10 MB 以内的非空图片。';
      return;
    }
    uploading = busy = true;
    picture.disabled = preview.disabled = save.disabled = cancel.disabled = true;
    post.inert = true;
    updateFormats();
    note.textContent = '正在上传到热铁盒…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 400000);
    try {
      const response = await fetch('/__upload', {
        method: 'POST', body: file, signal: controller.signal,
        headers: {'Content-Type': 'application/octet-stream', 'X-Blog-Editor': data.token}
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '图片上传失败。');
      post.inert = false;
      insertImage(result, spot);
      note.hidden = true;
    } catch (err) {
      note.textContent = err.name === 'AbortError' ? '上传超时，请检查图床后重试。' :
        (err instanceof TypeError || err instanceof SyntaxError ? '无法连接上传服务，请检查本地编辑器。' : err.message);
    } finally {
      clearTimeout(timer);
      uploading = busy = false;
      post.inert = false;
      picture.disabled = preview.disabled = cancel.disabled = false;
      refresh();
      updateFormats();
    }
  }
  picture.addEventListener('mousedown', e => e.preventDefault());
  picture.onclick = () => {
    if (busy || viewing) return;
    pendingSpot = insertionSpot();
    picker.value = '';
    picker.click();
  };
  picker.onchange = () => {
    if (picker.files.length) uploadImage(picker.files[0], pendingSpot);
  };
  editor.addEventListener('paste', e => {
    if (!editing || viewing || busy || !e.clipboardData) return;
    const files = [...e.clipboardData.files].filter(file => file.type.startsWith('image/'));
    if (files.length) {
      e.preventDefault();
      if (files.length > 1) {
        note.textContent = '请一次粘贴一张图片。';
        note.hidden = false;
      } else uploadImage(files[0], insertionSpot());
    } else if (!data.markdown) {
      e.preventDefault();
      document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
    }
  });
  editor.addEventListener('input', () => { if (!uploading) note.hidden = true; });

  function inBody() {
    if (data.markdown) return document.activeElement === md;
    const sel = window.getSelection();
    return sel && sel.rangeCount && body.contains(sel.getRangeAt(0).commonAncestorContainer)
      && ![title, summary].includes(document.activeElement);
  }

  // Inspect delimiters just outside the selected text. Three stars mean bold + italic.
  function markdownMarks() {
    const marks = new Map();
    let before = md.value.slice(0, md.selectionStart);
    let after = md.value.slice(md.selectionEnd);
    for (;;) {
      const fmt = formats.find(f => !marks.has(f.command) &&
        before.endsWith(f.marker) && after.startsWith(f.end || f.marker));
      if (!fmt) break;
      const close = fmt.end || fmt.marker;
      marks.set(fmt.command, { start: before.length - fmt.marker.length,
        end: md.value.length - after.length + close.length });
      before = before.slice(0, -fmt.marker.length);
      after = after.slice(close.length);
    }
    return marks;
  }

  function updateFormats() {
    if (!editing || viewing) return;
    const active = inBody();
    const marks = data.markdown && active && markdownMarks();
    for (const fmt of formats) {
      const on = active && (data.markdown ? marks.has(fmt.command) : document.queryCommandState(fmt.command));
      fmt.button.setAttribute('aria-pressed', String(Boolean(on)));
      fmt.button.disabled = busy;
    }
  }

  function toggleMarkdown(fmt) {
    const start = md.selectionStart, end = md.selectionEnd;
    const open = fmt.marker, close = fmt.end || open;
    const mark = markdownMarks().get(fmt.command);
    let from = start, to = end, caret = start + open.length;
    let text = md.value.slice(start, end);
    if (mark) {
      from = mark.start;
      to = mark.end;
      text = md.value.slice(from + open.length, to - close.length);
      caret = start - open.length;
    } else {
      text = open + text + close;
    }
    md.setSelectionRange(from, to);
    if (!document.execCommand('insertText', false, text)) md.setRangeText(text, from, to);
    md.setSelectionRange(caret, caret + end - start);
  }

  function applyFormat(fmt) {
    if (!editing || viewing || busy) return;
    if (!inBody()) {
      status.textContent = '请先点击正文或选中文字';
      return;
    }
    if (data.markdown) toggleMarkdown(fmt);
    else document.execCommand(fmt.command, false);
    refresh();
    updateFormats();
  }
  document.addEventListener('selectionchange', updateFormats);
  for (const event of ['select', 'keyup', 'focus', 'input']) md.addEventListener(event, updateFormats);
  post.addEventListener('focusin', updateFormats);
  const saved = 'blog-saved:' + location.pathname;
  if (sessionStorage.getItem(saved)) {
    sessionStorage.removeItem(saved);
    status.textContent = '已保存到本地';
    setTimeout(() => { if (!editing) status.textContent = ''; }, 3000);
  }

  function values() {
    const html = data.markdown ? md.value : body.innerHTML;
    return {
      title: title.textContent.trim(),
      summary: data.summary === null ? null : summary.value.trim(),
      body: html === original ? data.body : html,
      version: data.version
    };
  }
  function dirty() {
    const current = values();
    return Object.keys(current).some(k => current[k] !== data[k]);
  }
  function refresh() {
    status.textContent = dirty() ? '尚未保存' : '本地编辑';
    save.disabled = !dirty() || busy;
  }
  function mode(showPreview) {
    viewing = showPreview;
    note.hidden = true;
    info.hidden = viewing;
    group.hidden = viewing;
    preview.textContent = viewing ? '继续编辑' : '预览';
    title.contentEditable = viewing ? 'false' : 'plaintext-only';
    if (data.markdown) {
      md.hidden = viewing;
      body.hidden = !viewing;
    } else {
      body.contentEditable = String(!viewing);
    }
    post.classList.toggle('local-writing', !viewing);
    updateFormats();
    refresh();
  }
  edit.onclick = () => {
    editing = true;
    edit.hidden = true;
    cancel.hidden = preview.hidden = save.hidden = false;
    document.body.classList.add('local-session');
    body.before(info);
    if (data.markdown) {
      body.before(md);
      original = md.value;
    } else {
      // Keep runtime additions such as syntax highlighting out of the saved HTML.
      body.innerHTML = data.body;
      original = body.innerHTML;
    }
    mode(false);
  };
  preview.onclick = () => {
    if (!viewing && data.markdown) {
      if (!window.marked) {
        status.textContent = 'Markdown 预览库尚未加载';
        return;
      }
      const fragment = document.createElement('template');
      fragment.innerHTML = window.marked.parse(md.value);
      fragment.content.querySelectorAll('script,style,iframe,object,embed,link,meta,base,svg,math').forEach(el => el.remove());
      fragment.content.querySelectorAll('*').forEach(el => {
        for (const attr of [...el.attributes]) {
          if (/^on/i.test(attr.name) || /javascript:/i.test(attr.value.replace(/\s/g, ''))) el.removeAttribute(attr.name);
        }
      });
      body.replaceChildren(fragment.content);
    }
    mode(!viewing);
    if (data.markdown) (viewing ? body : md).scrollIntoView({block:'start'});
  };
  cancel.onclick = () => {
    if (dirty() && !confirm('放弃尚未保存的修改？')) return;
    editing = false;
    location.reload();
  };
  save.onclick = async () => {
    if (busy || !dirty()) return;
    const payload = values();
    busy = true;
    post.inert = true;
    save.disabled = preview.disabled = cancel.disabled = true;
    status.textContent = '正在保存…';
    try {
      const response = await fetch(location.pathname, {
        method: 'POST',
        headers: {'Content-Type':'application/json', 'X-Blog-Editor':data.token},
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      sessionStorage.setItem(saved, '1');
      editing = false;
      location.reload();
    } catch (err) {
      busy = false;
      post.inert = false;
      save.disabled = preview.disabled = cancel.disabled = false;
      status.textContent = err.message || '保存失败，请检查本地服务';
    }
  };
  post.addEventListener('input', () => { if (editing) refresh(); });
  post.addEventListener('click', e => {
    if (editing && e.target.closest('a,button')) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  post.addEventListener('drop', e => { if (editing) e.preventDefault(); });
  title.addEventListener('beforeinput', e => {
    if (['insertParagraph','insertLineBreak'].includes(e.inputType)) e.preventDefault();
  });
  document.addEventListener('keydown', e => {
    if (!editing || e.isComposing || e.altKey || !(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === 's' && !e.shiftKey) {
      e.preventDefault();
      save.click();
      return;
    }
    const fmt = formats.find(f => f.key === key && e.shiftKey === (key === 's'));
    if (fmt && !viewing && inBody()) {
      e.preventDefault();
      applyFormat(fmt);
    }
  });
  window.addEventListener('beforeunload', e => {
    if (editing && (uploading || dirty())) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
})();
