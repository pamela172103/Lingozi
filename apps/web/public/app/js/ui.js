// Khung web: dựng HTML an toàn, chuyển trang theo #/..., hộp thoại, thông báo nhỏ, biểu tượng.
{
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
  const flat = v => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(flat).join('') : v === false || v == null ? '' : esc(v);
  // H`<b>${chữ người dùng}</b>`: mọi giá trị đều được thoát ký tự, trừ kết quả của H khác
  const H = W.H = (s, ...v) => new Raw(s.reduce((a, x, i) => a + x + (i < v.length ? flat(v[i]) : ''), ''));
  W.put = (root, h) => { root.innerHTML = flat(h); return root; };

  const P = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', book: '<path d="M4 4h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v15h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4zM12 5v15"/>',
    play: '<path d="M7 4l13 8-13 8z"/>', road: '<path d="M6 21c0-6 12-5 12-10a4 4 0 0 0-4-4H9M9 3v8"/><circle cx="6" cy="21" r="1"/>', shop: '<path d="M4 8h16l-1 12H5zM8 8a4 4 0 0 1 8 0"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', plus: '<path d="M12 4v16M4 12h16"/>', say: '<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6"/>', back: '<path d="M15 5l-7 7 7 7"/>',
    x: '<path d="M5 5l14 14M19 5L5 19"/>', edit: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', bin: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>', find: '<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/>',
    fire: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 4 4 1-3 0-5 0-8z"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', check: '<path d="M4 12l6 6L20 6"/>', bulb: '<path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 4H9c0-2 0-3-1-4z"/>',
  };
  const ic = W.ic = (n, c = '') => new Raw(`<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`);

  // ---------- Thông báo nhỏ, có thể kèm nút hoàn tác ----------
  let nt; W.note = (msg, kind = '', undo) => {
    const n = document.getElementById('w-note'); clearTimeout(nt); n.className = 'show ' + kind;
    W.put(n, H`<span>${msg}</span>${undo ? H`<button id="w-undo">Hoàn tác</button>` : ''}`);
    if (undo) n.querySelector('button').onclick = () => { n.className = ''; undo(); };
    nt = setTimeout(() => { n.className = ''; }, undo ? 7000 : 3200);
  };

  // ---------- Hộp thoại ----------
  W.dialog = (title, body, setup) => {
    const d = document.getElementById('w-dlg');
    W.put(d, H`<div class="dhead"><h2>${title}</h2><button class="icb" data-x aria-label="Đóng">${ic('x')}</button></div><div class="dbody">${body}</div>`);
    if (!d.open) d.showModal();
    d.querySelector('[data-x]').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); };
    setup && setup(d); return d;
  };
  W.closeDialog = () => document.getElementById('w-dlg').close();
  W.ask = (title, text, yes, fn, danger = true) => W.dialog(title, H`<p>${text}</p><div class="btns"><button class="btn" data-no>Thôi</button><button class="btn ${danger ? 'red' : 'main'}" data-yes>${yes}</button></div>`, d => {
    d.querySelector('[data-no]').onclick = () => d.close(); d.querySelector('[data-yes]').onclick = () => { d.close(); fn(); };
  });

  // ---------- Đọc từ ----------
  // Giọng đã chọn trước, rồi giọng còn lại trong hai giọng Anh Mỹ và Anh Anh, cuối cùng mới tới giọng tiếng Anh khác
  W.voice = vs => {
    const a = W.S.cfg.accent, of = l => { const m = vs.filter(x => x.lang.replace('_', '-') === l); return m.find(x => /natural|google|premium/i.test(x.name)) || m[0]; };
    return of(a) || of(a === 'en-GB' ? 'en-US' : 'en-GB') || vs.find(x => x.lang.startsWith('en')) || null;
  };
  W.speak = (text, slow) => {
    if (!window.speechSynthesis || !text) return false;
    const vs = speechSynthesis.getVoices(), a = W.S.cfg.accent, v = W.voice(vs);
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = v ? v.lang : a; u.rate = W.S.cfg.rate * (slow ? 0.65 : 1); if (v) u.voice = v; speechSynthesis.speak(u); return true;
  };
  // Một cài đặt cho cả giọng đọc và phiên âm tự điền
  W.accentRow = () => W.pickRow('accent', [['en-US', 'Anh Mỹ'], ['en-GB', 'Anh Anh']], W.S.cfg.accent);
  W.setAccent = (a, sample) => {
    W.S.cfg.accent = a; W.save(); const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    if (vs.length && !vs.some(v => v.lang.replace('_', '-') === a)) W.note(`Máy này không có giọng ${a === 'en-GB' ? 'Anh Anh' : 'Anh Mỹ'}, sẽ đọc bằng giọng tiếng Anh khác.`);
    W.speak(sample || 'Nice to meet you');
  };
  W.hasVoice = () => !!window.speechSynthesis && speechSynthesis.getVoices().some(v => v.lang.startsWith('en'));
  W.sayBtn = (t, c = '') => H`<button class="icb say ${c}" data-say="${t}" aria-label="Nghe ${t}">${ic('say')}</button>`;
  document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { e.preventDefault(); e.stopPropagation(); if (!W.speak(b.dataset.say)) W.note('Trình duyệt này không có giọng đọc.', 'no'); } }, true);

  // ---------- Chuyển trang ----------
  const routes = []; let leave = null, path = '';
  W.route = (re, fn, tab, bare) => routes.push({ re, fn, tab, bare });
  W.go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };
  W.onLeave = fn => { leave = fn; };
  const render = keep => {
    if (leave) { const f = leave; leave = null; f(); }
    window.speechSynthesis && speechSynthesis.cancel();
    const h = location.hash.slice(1) || '/', [p, q] = h.split('?'), r = routes.find(x => x.re.test(p)) || routes[0], root = document.getElementById('w-main'), y = scrollY;
    path = h; W.look(); document.body.classList.toggle('bare', !!r.bare);
    document.querySelectorAll('[data-tab]').forEach(a => { a.dataset.tab === r.tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    root.className = ''; r.fn(root, (p.match(r.re) || []).slice(1), new URLSearchParams(q || ''));
    scrollTo(0, keep === true ? y : 0);
  };
  W.refresh = () => { if (!document.body.classList.contains('bare') && !document.body.classList.contains('oldgame')) render(true); };
  let ready = false; // chưa có dữ liệu tài khoản thì chưa vẽ trang: W.start vẽ lại và làm mất chữ vừa gõ
  addEventListener('hashchange', () => { if (!ready) return; const d = document.getElementById('w-dlg'); if (d.open) d.close(); W.leaveOld(); render(); });
  W.start = () => { document.querySelectorAll('[data-ic]').forEach(e => W.put(e, ic(e.dataset.ic))); ready = true; render(); };
  // Màu theo giao diện đã mua, sáng/tối theo cài đặt
  W.THEMES = [['th-sun', 'Nắng vàng', '#f6b52e', '#2d1b3d', 0], ['th-sea', 'Biển xanh', '#0f71a6', '#ffffff', 300], ['th-leaf', 'Lá non', '#4cb96b', '#10301b', 300], ['th-rose', 'Hoa đào', '#f58ba5', '#3c1020', 500], ['th-plum', 'Nho tím', '#6f42b8', '#ffffff', 500], ['th-tet', 'Tết đỏ', '#c02624', '#fff4d6', 800]];
  W.look = () => {
    const t = W.THEMES.find(x => x[0] === W.S.theme) || W.THEMES[0], r = document.documentElement; r.style.setProperty('--brand', t[2]); r.style.setProperty('--onbrand', t[3]);
    const d = W.S.cfg.dark; if (d === 'auto') r.removeAttribute('data-theme'); else r.dataset.theme = d;
    document.querySelectorAll('[data-coins]').forEach(e => { e.textContent = W.S.coins.toLocaleString('vi-VN'); });
    document.querySelectorAll('[data-streak]').forEach(e => { e.textContent = W.streak(); });
    document.querySelectorAll('[data-avatar]').forEach(e => { e.textContent = W.S.avatar; });
  };
  W.field = (id, label, value, extra = '') => H`<label class="fld" for="${id}"><span>${label}</span><input id="${id}" value="${value}" autocomplete="off" autocapitalize="off" spellcheck="false" ${new Raw(extra)}></label>`;
  W.pickRow = (name, opts, val) => H`<div class="seg" role="radiogroup" data-name="${name}">${opts.map(([v, t]) => H`<button type="button" role="radio" aria-checked="${String(String(v) === String(val))}" data-v="${v}">${t}</button>`)}</div>`;
  W.bindPick = (root, fn) => root.querySelectorAll('.seg').forEach(s => { s.onclick = e => { const b = e.target.closest('button'); if (!b) return; s.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === b)); fn(s.dataset.name, b.dataset.v); }; });
  W.download = (name, data, type = 'text/plain') => { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  W.fileName = s => W.plain(s).replace(/ /g, '-') || 'bo-tu';
  W.lvDots = lv => H`<span class="lvd" title="Cấp nhớ ${lv}/5" aria-label="Cấp nhớ ${lv} trên 5">${[1, 2, 3, 4, 5].map(i => H`<i class="${i <= lv ? 'on' : ''}"></i>`)}</span>`;
}
