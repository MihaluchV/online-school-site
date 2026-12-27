/* Інформатика 5–11 · логіка сайту.
   Увесь зміст береться з catalog.json (його редагує кабінет учителя admin.html). */
(function () {
  'use strict';
  // Типи матеріалів беруться з catalog.json (вкладка «Типи матеріалів» у кабінеті), див. TYPEKIT в art.js
  const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';
  const app = document.getElementById('app'), nav = document.getElementById('nav'), q = document.getElementById('q');
  let CAT = null, TDEF = [], TMAP = {}, ALL = [], filter = 'all';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const T = k => TMAP[k] || { id: k, name: k, tip: '', color: '#64748B', icon: 'file', lockable: false };
  const ico = k => TYPEKIT.svg(T(k).icon);
  const tc = k => T(k).color;
  const tn = k => T(k).name;
  const tip = k => { const t = T(k); return esc(t.tip ? `${t.name} — ${t.tip.charAt(0).toLowerCase()}${t.tip.slice(1)}` : t.name); };
  const ids = () => TDEF.map(t => t.id);
  const cover = (S, C) => S.img ? `<img src="${esc(S.img)}" alt="" loading="lazy">` : ART.draw(S.art, C.color);
  const store = {
    get() { try { return localStorage.getItem('hubClass'); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem('hubClass', v); } catch (e) { } }
  };
  const locked = m => T(m.type).lockable && !m.open;
  const lockTip = k => esc(tn(k) + ': закрито, відкриє вчитель');
  const visible = m => m.file && !locked(m);

  /* ---------- «Нові матеріали»: позначка знімається сама через N днів ----------
     added  — коли матеріал з’явився (файл або посилання), opened — коли вчитель відкрив контрольну чи тест.
     Для типів з перемикачем «відкрито / закрито» відлік іде від відкриття. noNew — учитель прибрав з нових. */
  const DAY = 864e5, NEW_MAX = 8;
  let showAllNew = false;
  const newDays = () => { const v = CAT.settings && CAT.settings.newDays; return v == null || v === '' ? 7 : Math.max(0, +v || 0); };
  function stamp(m) {
    const d = T(m.type).lockable ? (m.opened || m.added) : m.added;
    const t = d ? Date.parse(d) : NaN;
    return isNaN(t) ? null : t;
  }
  function isNew(m) {
    if (!visible(m) || m.noNew || !newDays()) return false;
    const t = stamp(m);
    if (t == null) return m.added === undefined && !!m.new; // старий формат каталогу (до першого збереження в кабінеті)
    return Date.now() - t < newDays() * DAY;
  }
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };
  function ago(m) {
    const t = stamp(m); if (t == null) return '';
    const days = Math.max(0, Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / DAY));
    const when = days === 0 ? 'сьогодні' : days === 1 ? 'вчора' : `${days} ${plural(days, 'день', 'дні', 'днів')} тому`;
    return (T(m.type).lockable && m.opened ? 'відкрито ' : 'додано ') + when;
  }

  function counts(S) {
    const o = {};
    S.topics.forEach(t => t.materials.forEach(m => { if (m.file) o[m.type] = (o[m.type] || 0) + 1; }));
    return o;
  }
  const chips = o => ids().filter(k => o[k]).map(k => `<span class="chip" style="--t:${tc(k)}" data-tip="${tip(k)}">${ico(k)}${esc(tn(k))} · ${o[k]}</span>`).join('');

  function matBtn(m) {
    const label = esc(m.title || tn(m.type));
    if (locked(m))
      return `<span class="rb lock" style="--t:${tc(m.type)}" tabindex="0" data-tip="${lockTip(m.type)}">${LOCK}${label} · закрито</span>`;
    return `<a class="rb" style="--t:${tc(m.type)}" href="${esc(m.file)}" target="_blank" rel="noopener" data-tip="${tip(m.type)}">${ico(m.type)}${label}${isNew(m) ? ' <span class="new">NEW</span>' : ''}</a>`;
  }
  function row(x) {
    return `<a class="ri" href="${esc(x.m.file)}" target="_blank" rel="noopener" style="--t:${tc(x.m.type)};--c:${x.C.color}"><span class="ic" data-tip="${tip(x.m.type)}">${ico(x.m.type)}</span><span><b>${esc(x.m.title || x.T.title)}</b><small>${esc(tn(x.m.type))} · ${esc(x.S.title)}${x.fresh && ago(x.m) ? ' · ' + ago(x.m) : ''}</small></span><span class="gr">${esc(x.C.label)} кл.</span></a>`;
  }

  /* ---------- сторінки ---------- */
  function home() {
    const last = CAT.classes.find(c => c.id === store.get());
    const fresh = ALL.filter(x => isNew(x.m)).map(x => Object.assign({ fresh: true }, x))
      .sort((a, b) => (stamp(b.m) || 0) - (stamp(a.m) || 0));
    const shown = showAllNew ? fresh : fresh.slice(0, NEW_MAX);
    const perClass = id => fresh.filter(x => x.C.id === id).length;
    return `<section class="hero band"><div class="wrap"><h1>Інформатика для 5–11 класів</h1>
      <p class="lead">Уроки, презентації, тренажери й контрольні роботи в одному місці. Обери свій клас — і переходь до потрібного розділу.</p>
      ${last ? `<a class="cont" href="#c-${last.id}">Продовжити: ${esc(last.title)} →</a>` : ''}
      <div class="grades">${CAT.classes.map(C => {
        const n = C.sections.reduce((a, S) => a + S.topics.length, 0), S0 = C.sections[0];
        return `<a class="g" style="--c:${C.color}" href="#c-${C.id}"><div class="art">${S0 ? cover(S0, C) : ART.draw('algo', C.color)}${perClass(C.id) ? `<i class="gnew">${perClass(C.id)} ${plural(perClass(C.id), 'новий', 'нові', 'нових')}</i>` : ''}</div><b>${esc(C.label)}</b><span>${esc(C.title)}<small>${C.sections.length} розд. · ${n} тем</small></span></a>`;
      }).join('')}</div></div></section>
      ${CAT.platforms && CAT.platforms.length ? `<section class="band"><div class="wrap"><h2>Робота на уроці</h2><p class="sub">Код завдання або кімнати повідомить учитель.</p>
      <div class="plats">${CAT.platforms.map(P => `<a class="pl" href="${esc(P.url)}" target="_blank" rel="noopener"><div class="art">${ART.draw(P.art, P.color)}</div><div class="in"><h3>${esc(P.title)}</h3><p>${esc(P.desc)}</p><span class="go">Увійти →</span></div></a>`).join('')}</div></div></section>` : ''}
      ${fresh.length ? `<section class="band" style="padding-top:0"><div class="wrap"><h2>Нові матеріали</h2><p class="sub">За останні ${newDays()} ${plural(newDays(), 'день', 'дні', 'днів')}</p><div class="rl">${shown.map(row).join('')}</div>
      ${fresh.length > NEW_MAX ? `<button type="button" class="more" data-more>${showAllNew ? 'Згорнути' : `Показати всі нові (${fresh.length})`}</button>` : ''}</div></section>` : ''}`;
  }

  function classPage(C) {
    store.set(C.id);
    const all = {};
    C.sections.forEach(S => { const o = counts(S); for (const k in o) all[k] = (all[k] || 0) + o[k]; });
    const secs = C.sections.filter(S => filter === 'all' || counts(S)[filter]);
    const used = ids().filter(k => all[k]);
    return `<section class="chead band" style="--c:${C.color}"><div class="wrap"><div class="crumb"><a href="#">Головна</a> / ${esc(C.title)}</div><h1>${esc(C.title)}</h1>
      <div class="stats"><div><b>${C.sections.length}</b>розділів</div><div><b>${C.sections.reduce((a, S) => a + S.topics.length, 0)}</b>тем</div>${used.map(k => `<div><b>${all[k]}</b>${esc(tn(k))}</div>`).join('')}</div></div></section>
      <section class="band"><div class="wrap">
      ${used.length ? `<div class="filt" role="group" aria-label="Тип матеріалу">${[['all', 'Усе'], ...used.map(k => [k, tn(k)])].map(([k, n]) => `<button type="button" data-filt="${k}" class="${filter === k ? 'on' : ''}"${k === 'all' ? '' : ` data-tip="${tip(k)}"`}>${esc(n)}</button>`).join('')}</div>` : ''}
      <div class="grid">${secs.map(S => `<a class="card" href="#s-${C.id}--${S.id}"><div class="art">${cover(S, C)}</div><div class="in"><h3>${esc(S.title)}</h3><p>${esc(S.desc)}</p><div class="chips"><span class="chip" style="--t:#64748B">${S.topics.length} тем</span>${chips(counts(S))}</div></div></a>`).join('') || '<div class="empty">Матеріалів такого типу ще немає.</div>'}</div></div></section>`;
  }

  function sectionPage(C, S) {
    store.set(C.id);
    let n = 0;
    const topics = S.topics.map(T => {
      const mats = T.materials.filter(m => m.file);
      n++;
      return `<article class="ls"><div class="num">${String(n).padStart(2, '0')}</div><div><h3>${esc(T.title)}</h3>${T.desc ? `<p>${esc(T.desc)}</p>` : ''}
        <div class="res">${mats.map(matBtn).join('') || '<span class="sub" style="font-size:14px">Матеріали готуються</span>'}</div></div></article>`;
    }).join('');
    return `<section class="band stop" style="--c:${C.color}"><div class="wrap shead"><div>
      <div class="crumb"><a href="#">Головна</a> / <a href="#c-${C.id}">${esc(C.title)}</a></div>
      <h1>${esc(S.title)}</h1><p class="desc">${esc(S.desc)}</p><div class="chips">${chips(counts(S))}</div></div>
      <div class="art">${cover(S, C)}</div></div></section>
      <section class="band" style="padding-top:0;--c:${C.color}"><div class="wrap"><h2>Теми розділу</h2>
      <div class="lessons">${topics || '<div class="empty">Матеріали цього розділу з’являться згодом.</div>'}</div></div></section>`;
  }

  function searchPage(s) {
    const w = s.toLowerCase();
    const r = ALL.filter(x => x.m.file && (x.m.title + ' ' + x.T.title + ' ' + x.S.title + ' ' + tn(x.m.type) + ' ' + x.C.title).toLowerCase().includes(w));
    return `<section class="band"><div class="wrap"><h2>Пошук: «${esc(s)}»</h2><p class="sub">Знайдено: ${r.length}</p>
      <div class="rl">${r.map(x => visible(x.m) ? row(x) : `<div class="ri" style="--t:${tc(x.m.type)};--c:${x.C.color}"><span class="ic" data-tip="${lockTip(x.m.type)}">${LOCK}</span><span><b>${esc(x.m.title || x.T.title)}</b><small>${esc(tn(x.m.type))} · закрито · ${esc(x.S.title)}</small></span><span class="gr">${esc(x.C.label)} кл.</span></div>`).join('') || '<div class="empty">Нічого не знайдено. Спробуйте інше слово.</div>'}</div></div></section>`;
  }

  function render() {
    const h = decodeURIComponent(location.hash.slice(1)), s = q.value.trim();
    let C = null, S = null, html;
    const mc = h.match(/^c-(.+)$/), ms = h.match(/^s-(.+?)--(.+)$/);
    if (s) html = searchPage(s);
    else if (ms && (C = CAT.classes.find(c => c.id === ms[1])) && (S = C.sections.find(x => x.id === ms[2]))) html = sectionPage(C, S);
    else if (mc && (C = CAT.classes.find(c => c.id === mc[1]))) html = classPage(C);
    else { C = null; html = home(); }
    app.innerHTML = html;
    nav.innerHTML = CAT.classes.map(c => `<a href="#c-${c.id}" style="--c:${c.color}" class="${C && C.id === c.id && !s ? 'on' : ''}" aria-label="${esc(c.title)}">${esc(c.label)}</a>`).join('');
    document.title = (S ? S.title + ' · ' : C ? C.title + ' · ' : '') + 'Інформатика 5–11';
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-filt]');
    if (b) { filter = b.dataset.filt; render(); return; }
    if (e.target.closest('[data-more]')) { showAllNew = !showAllNew; render(); }
  });
  q.addEventListener('input', render);

  /* ---------- спливні підказки ---------- */
  const tipEl = document.createElement('div');
  tipEl.className = 'tip'; tipEl.setAttribute('role', 'tooltip'); document.body.appendChild(tipEl);
  let tipFor = null;
  function showTip(t) {
    tipFor = t; tipEl.textContent = t.dataset.tip; tipEl.classList.add('show');
    const r = t.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.top - h - 8;
    x = Math.max(8, Math.min(x, innerWidth - w - 8));
    if (y < 64) y = r.bottom + 8;
    tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
  }
  const hideTip = () => { tipFor = null; tipEl.classList.remove('show'); };
  document.addEventListener('mousemove', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t && t !== tipFor) showTip(t); else if (!t && tipFor) hideTip(); });
  document.addEventListener('mouseleave', hideTip);
  document.addEventListener('focusin', e => { const t = e.target.closest('[data-tip]'); t ? showTip(t) : hideTip(); });
  addEventListener('scroll', hideTip, { passive: true });
  addEventListener('hashchange', hideTip);
  addEventListener('hashchange', () => { q.value = ''; filter = 'all'; render(); scrollTo(0, 0); });

  fetch('catalog.json?t=' + Date.now(), { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => {
      CAT = data; TDEF = TYPEKIT.resolve(data); TMAP = {};
      TDEF.forEach(t => { TMAP[t.id] = t; });
      CAT.classes.forEach(C => C.sections.forEach(S => S.topics.forEach(T => T.materials.forEach(m => ALL.push({ C, S, T, m })))));
      render();
    })
    .catch(() => {
      app.innerHTML = '<div class="loading">Не вдалося завантажити зміст сайту (catalog.json).<br>Якщо ви відкрили файл просто з комп’ютера — відкрийте сайт за адресою GitHub Pages.</div>';
    });
})();
