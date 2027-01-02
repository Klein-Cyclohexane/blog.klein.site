(() => {
  'use strict';
  const base = '/blog.klein.site/';
  const header = document.querySelector('.header-container');
  if (!header) return;
  const node = (name, className = '', text = '') => {
    const el = document.createElement(name);
    el.className = className;
    el.textContent = text;
    return el;
  };
  function button(label, icon) {
    const b = node('button', 'read-btn', icon);
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    return b;
  }

  let request;
  function catalog() {
    if (!request) request = fetch(base + 'js/catalog.json').then(res => {
      if (!res.ok) throw new Error();
      return res.json();
    }).catch(err => { request = null; throw err; });
    return request;
  }

  // Search is fully local once the public index has loaded.
  const trigger = button('Search · Ctrl / ⌘ K', '');
  trigger.classList.add('search-trigger');
  trigger.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');
  trigger.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="m15.3 15.3 6 6"/></svg>';
  header.insertBefore(trigger, header.querySelector('.theme-toggle'));
  const search = node('dialog', 'site-search');
  search.setAttribute('aria-label', 'Search site');
  search.innerHTML = '<form method="dialog"><input type="search" aria-label="Search posts and pages" placeholder="Search posts, pages and tags…" autocomplete="off" autofocus><button aria-label="Close search">Esc</button></form><div class="search-count" role="status"></div><div class="search-results"></div>';
  document.body.append(search);
  const input = search.querySelector('input');
  const count = search.querySelector('.search-count');
  const results = search.querySelector('.search-results');
  let entries = [], current = -1, searchIndex;
  async function searchablePages() {
    const pages = await catalog();
    const tracks = [];
    try {
      const {genres} = await import(base + 'tags/Lyrics/tracks.js');
      for (const genre of genres) {
        for (const track of genre.tracks) {
          const params = new URLSearchParams({genre: genre.id, track: track.id});
          const details = [track.artist, genre.title, track.album !== track.title && track.album, track.alias]
            .filter(Boolean).join(' · ');
          tracks.push({title: track.title, tag: 'Lyrics', text: details, url: base + 'tags/Lyrics/?' + params});
        }
      }
    } catch { /* Search articles even if the optional music page is unavailable. */ }
    return pages.concat(tracks);
  }

  function highlight(parent, text, pattern) {
    if (!pattern) { parent.textContent = text; return; }
    let last = 0;
    for (const match of text.matchAll(pattern)) {
      parent.append(text.slice(last, match.index), node('mark', '', match[0]));
      last = match.index + match[0].length;
    }
    parent.append(text.slice(last));
  }

  function render() {
    const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const pattern = terms.length ? new RegExp(terms.map(t => t.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('|'), 'gi') : null;
    const found = [];
    for (const item of entries) {
      const fields = [item.title, item.tag, item.summary, item.date, item.text].map(s => (s || '').toLowerCase());
      const ranks = terms.map(t => fields.findIndex(field => field.includes(t)));
      if (ranks.includes(-1)) continue;
      const rank = ranks.reduce((sum, n) => sum + n, 0);
      found.push({item, rank});
    }
    found.sort((a,b) => a.rank - b.rank);
    count.textContent = !terms.length ? 'Recent posts' : found.length ? found.length + (found.length === 1 ? ' result' : ' results') : 'No matches. Try another keyword.';
    current = -1;
    results.replaceChildren();
    for (const {item} of terms.length ? found : found.slice(0, 5)) {
      const link = node('a', 'search-hit');
      link.href = item.url;
      const heading = node('strong');
      highlight(heading, item.title, pattern);
      link.append(node('small', '', [item.tag, item.date].filter(Boolean).join('  ·  ')), heading);
      const at = pattern ? item.text.search(pattern) : -1;
      const snippet = at >= 0 ? item.text : item.summary || item.text;
      const start = Math.max(0, at - 42);
      const line = node('span');
      highlight(line, (start ? '…' : '') + snippet.slice(start, start + 135) + (snippet.length > start + 135 ? '…' : ''), pattern);
      link.append(line);
      results.append(link);
    }
    results.scrollTop = 0;
  }
  async function openSearch() {
    if (search.open || document.querySelector('dialog[open]')) return;
    search.showModal();
    input.value = '';
    input.focus();
    results.replaceChildren();
    count.textContent = 'Loading…';
    try {
      searchIndex ||= searchablePages();
      entries = await searchIndex;
      render();
    } catch { searchIndex = null; count.textContent = 'Could not load search. Reopen to retry.'; }
  }
  trigger.onclick = openSearch;
  input.oninput = render;
  search.addEventListener('click', e => { if (e.target === search || e.target.closest('a')) search.close(); });
  document.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
    if (!search.open || e.target !== input) return;
    if (e.key === 'Escape') { e.preventDefault(); search.close(); return; }
    const links = results.children;
    if (e.key === 'Enter') {
      e.preventDefault();
      links[Math.max(0, current)]?.click();
    } else if (links.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      links[current]?.classList.remove('chosen');
      if (current === -1 && e.key === 'ArrowUp') current = 0;
      current = (current + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links[current].classList.add('chosen');
      links[current].scrollIntoView({block: 'nearest'});
    }
  });
  const timeline = document.querySelector('.timeline > header');
  if (timeline) {
    const feed = node('a', 'feed-link', 'RSS ↗');
    feed.href = base + 'feed.xml';
    timeline.append(feed);
  }
  const article = document.querySelector('article.post .post-meta')?.closest('article.post');
  const content = article?.querySelector('.post-content') || document.querySelector('[data-photos]');
  if (!content) return;
  if (article) catalog().then(items => {
    const posts = items.filter(x => x.date);
    const here = decodeURIComponent(location.pathname).replace(/\/(?:index\.html)?$/, '') + '/';
    const i = posts.findIndex(item => item.url === here);
    if (i < 0) return;
    article.querySelector('.post-meta').append(node('span', 'read-time', posts[i].minutes + ' min read'));
    const nav = node('nav', 'neighbors');
    nav.setAttribute('aria-label', 'Adjacent posts');
    for (const [entry, label, rel] of [[posts[i+1], '← Older', 'prev'], [posts[i-1], 'Newer →', 'next']]) {
      if (!entry) continue;
      const a = node('a');
      a.rel = rel;
      a.href = entry.url;
      a.append(node('small', '', label), node('span', '', entry.title));
      nav.append(a);
    }
    article.after(nav);
  }).catch(() => { /* The article remains readable offline. */ });

  const viewer = node('dialog', 'photo-viewer');
  viewer.setAttribute('aria-label', 'Article images');
  const close = button('Close image', '×'), previous = button('Previous image', '‹');
  const next = button('Next image', '›'), zoom = button('Zoom image', '+');
  const photo = node('img'), caption = node('div', 'photo-caption');
  const stage = node('div', 'photo-stage');
  caption.setAttribute('aria-live', 'polite');
  stage.append(photo);
  viewer.append(stage, close, previous, next, zoom, caption);
  document.body.append(viewer);
  let pictures, position, touch;
  function show(index) {
    position = (index + pictures.length) % pictures.length;
    const image = pictures[position];
    photo.src = image.currentSrc || image.src;
    photo.alt = image.alt;
    const label = image.closest('figure')?.querySelector('figcaption')?.textContent || image.alt;
    caption.textContent = [position + 1 + ' / ' + pictures.length, label].filter(Boolean).join('   ·   ');
    previous.hidden = next.hidden = pictures.length < 2;
    stage.classList.remove('zoomed');
    zoom.textContent = '+';
    stage.scrollTo(0, 0);
  }
  function openImage(image) {
    if (document.body.classList.contains('local-session')) return;
    pictures = [...content.querySelectorAll('img')].filter(img => isPhoto(img) && !img.closest('[hidden]'));
    if (!pictures.includes(image)) return;
    show(pictures.indexOf(image));
    viewer.showModal();
  }
  function isPhoto(image) {
    const link = image.closest('a');
    return !link || link.href === image.src || /\.(?:avif|webp|png|gif|jpe?g)(?:[?#]|$)/i.test(link.href);
  }
  function prepare() {
    for (const image of content.querySelectorAll('img:not(a img)')) {
      image.tabIndex = 0;
      image.setAttribute('role', 'button');
      image.setAttribute('aria-label', image.alt || 'Open image');
    }
  }
  prepare();
  document.addEventListener('markdown-rendered', prepare);
  content.addEventListener('click', e => {
    if (e.target.tagName !== 'IMG' || !isPhoto(e.target) || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (document.body.classList.contains('local-session')) return;
    e.preventDefault();
    openImage(e.target);
  });
  content.addEventListener('keydown', e => {
    if (![' ', 'Enter'].includes(e.key) || document.body.classList.contains('local-session')) return;
    const img = e.target.matches('img') ? e.target : e.target.closest('a')?.querySelector('img');
    if (img && isPhoto(img)) { e.preventDefault(); openImage(img); }
  });
  close.onclick = () => viewer.close();
  previous.onclick = () => show(position - 1);
  next.onclick = () => show(position + 1);
  zoom.onclick = photo.onclick = () => {
    const big = stage.classList.toggle('zoomed');
    zoom.textContent = big ? '−' : '+';
    stage.scrollTo((stage.scrollWidth - stage.clientWidth) / 2, (stage.scrollHeight - stage.clientHeight) / 2);
  };
  stage.onclick = e => { if (e.target === stage) viewer.close(); };
  viewer.onkeydown = e => {
    if (e.key === 'ArrowLeft') previous.click();
    if (e.key === 'ArrowRight') next.click();
  };
  stage.ontouchstart = e => { touch = e.touches.length === 1 ? e.touches[0] : null; };
  stage.ontouchend = e => {
    if (!touch || stage.classList.contains('zoomed')) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.6) show(position + (dx < 0 ? 1 : -1));
    touch = null;
  };
})();
