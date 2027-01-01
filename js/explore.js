(() => {
  const atlas = document.querySelector('.atlas');
  if (atlas) {
    const group = atlas.querySelector('[role=group]');
    const pins = [...atlas.querySelectorAll('.pin')];
    const place = pin => document.getElementById(pin.hash.slice(1));
    let year = '';
    function showCity() {
      const pin = pins.find(p => !p.hidden && p.hash === location.hash) || pins.find(p => !p.hidden);
      for (const p of pins) {
        place(p).hidden = p !== pin;
        if (p === pin) p.setAttribute('aria-current', 'location');
        else p.removeAttribute('aria-current');
      }
    }
    function filter() {
      for (const b of group.children) b.setAttribute('aria-pressed', String(b.dataset.year === year));
      for (const p of pins) {
        const rows = [...place(p).querySelectorAll('li')];
        for (const row of rows) row.hidden = !!year && row.dataset.year !== year;
        p.hidden = rows.every(row => row.hidden);
        const strips = [...place(p).querySelectorAll('.photos')];
        const active = strips.find(strip => strip.dataset.year === year) || strips[0];
        for (const strip of strips) strip.hidden = strip !== active;
      }
      showCity();
    }
    group.hidden = false;
    group.addEventListener('click', e => {
      const button = e.target.closest('button');
      if (!button) return;
      year = button.dataset.year;
      filter();
    });
    for (const pin of pins) {
      pin.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        history.replaceState(null, '', pin.hash);
        showCity();
      });
    }
    window.addEventListener('hashchange', showCity);
    filter();
  }

  const chart = document.querySelector('.months');
  if (chart) {
    const title = document.querySelector('.review-heading h2');
    const reset = document.querySelector('.review-heading button');
    const rows = document.querySelectorAll('.review .writing li');
    function select(month) {
      for (const b of chart.children) b.setAttribute('aria-pressed', String(b.dataset.month === month));
      for (const row of rows) row.hidden = !!month && row.dataset.month !== month;
      reset.hidden = !month;
      title.textContent = month ? new Intl.DateTimeFormat('en', {month: 'long'}).format(new Date(2026, +month - 1)) : 'All posts';
    }
    chart.hidden = false;
    chart.addEventListener('click', e => {
      const button = e.target.closest('button');
      if (button && !button.disabled) select(button.getAttribute('aria-pressed') === 'true' ? '' : button.dataset.month);
    });
    reset.addEventListener('click', () => {
      chart.querySelector('[aria-pressed=true]')?.focus();
      select('');
    });
  }
})();
