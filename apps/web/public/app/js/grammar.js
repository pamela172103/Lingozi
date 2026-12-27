// Ngữ pháp: danh sách, xem, thêm, sửa, xóa cấu trúc. Dùng API thư viện của Lingozi (US-LIB-01 đến 06), lưu riêng với bộ từ.
{
  const { H, ic } = W, $q = (r, s) => r.querySelector(s), API = '/api/library/items';
  const MAX = { term: 1000, formula: 1000, meaning: 2000, note: 4000, text: 1000, translation: 1000 }, EXAMPLES = 20, SIZE = 20;
  const day = s => new Date(s).toLocaleDateString('vi-VN'), blank = () => ({ term: '', formula: '', meaning: '', note: '', examples: [] });
  const from = g => ({ term: g.term, formula: g.formula || '', meaning: g.meaning || '', note: g.note || '', examples: g.examples.map(e => ({ text: e.text, translation: e.translation || '' })) });
  const retry = (root, title, redo) => { W.put(root, H`<section class="page"><h1 role="alert">${title}</h1><div class="btns"><button class="btn main" id="gr">Thử lại</button><a class="btn" href="#/nguphap">Về danh sách</a></div></section>`); $q(root, '#gr').onclick = redo; };
  const gone = root => W.put(root, H`<section class="page"><h1>Không tìm thấy mục này</h1><div class="btns"><a class="btn main" href="#/nguphap">Về danh sách</a></div></section>`);
  // Chuyển trang trong lúc chờ máy chủ thì bỏ kết quả cũ
  let visit = 0; const open = () => { const my = ++visit, at = location.hash; return () => my === visit && location.hash === at; };

  // ---------- Danh sách ----------
  W.route(/^\/nguphap$/, async (root, _, q) => {
    const here = open(), page = Math.max(1, parseInt(q.get('trang'), 10) || 1), frame = (n, body) => W.put(root, H`<section class="page"><div class="phead"><div><h1>Ngữ pháp</h1><p>${n === null ? '' : `${n.toLocaleString('vi-VN')} mục`}</p></div><div class="btns"><a class="btn main" href="#/nguphap/them">${ic('plus')} Thêm ngữ pháp</a></div></div>${body}</section>`);
    frame(null, H`<p class="hint" role="status">Đang tải…</p>`); const r = await W.api(`${API}?kind=grammar&page=${page}&pageSize=${SIZE}`); if (!here()) return;
    if (!r.ok) return retry(root, 'Không tải được ngữ pháp', () => W.go(location.hash.slice(1)));
    const { items, totalCount: n } = r.data, pages = Math.max(1, Math.ceil(n / SIZE)); if (!items.length && page > 1) return W.go('/nguphap?trang=' + pages);
    frame(n, items.length ? H`<div id="gbox"></div><ul class="glist">${items.map(g => H`<li><a href="#/nguphap/${g.id}"><b>${g.term}</b>${W.gram(g.id) ? W.lvDots(W.gram(g.id).lv) : ''}<code>${g.formula}</code>${g.meaning ? H`<span>${g.meaning}</span>` : ''}</a></li>`)}</ul>${pages > 1 ? H`<nav class="btns mid" aria-label="Phân trang">${page > 1 ? H`<a class="btn small" href="#/nguphap?trang=${page - 1}">Trước</a>` : ''}<span>Trang ${page} / ${pages}</span>${page < pages ? H`<a class="btn small" href="#/nguphap?trang=${page + 1}">Sau</a>` : ''}</nav>` : ''}`
      : H`<div class="emptybox"><b>Chưa có ngữ pháp nào</b><p>Cấu trúc ngữ pháp bạn lưu sẽ xuất hiện ở đây.</p><div class="btns"><a class="btn main" href="#/nguphap/them">Thêm ngữ pháp đầu tiên</a></div></div>`);
    if (items.length) W.grammarBox($q(root, '#gbox'));
  }, 'grammar');

  // ---------- Xem một mục ----------
  const load = async (root, id, here) => { W.put(root, H`<section class="page"><p class="hint" role="status">Đang tải…</p></section>`); const r = await W.api(`${API}/${id}`); if (!here()) return null; if (r.ok && r.data.kind === 'grammar') return r.data; r.ok || r.status === 404 ? gone(root) : retry(root, 'Không tải được mục này', () => W.go(location.hash.slice(1))); return null; };
  W.route(/^\/nguphap\/([0-9a-f-]{36})$/, async (root, [id]) => {
    const here = open(), g = await load(root, id, here); if (!g) return;
    W.put(root, H`<section class="page gview"><div class="phead"><div><a class="up" href="#/nguphap">${ic('back')} Ngữ pháp</a><h1>${g.term}</h1></div><div class="btns"><a class="btn main" href="#/nguphap/${id}/sua">${ic('edit')} Sửa</a><button class="btn quiet" id="gd">Xóa</button></div></div>
      <h2>Công thức</h2><p class="formula" lang="en">${g.formula}</p>${g.meaning ? H`<h2>Ý nghĩa</h2><p class="pre">${g.meaning}</p>` : ''}
      ${g.examples.length ? H`<h2>Ví dụ</h2>${g.examples.map(e => H`<p class="exbox"><span lang="en">${e.text}</span> ${W.sayBtn(e.text)}${e.translation ? H`<br><em>${e.translation}</em>` : ''}</p>`)}` : ''}${g.note ? H`<h2>Ghi chú</h2><p class="pre">${g.note}</p>` : ''}<div id="glink"></div>
      <p class="hint">Tạo ${day(g.createdAt)}, sửa ${day(g.updatedAt)}</p></section>`);
    W.linkWords($q(root, '#glink'), g);
    $q(root, '#gd').onclick = () => W.ask(`Xóa “${g.term}”?`, 'Hành động này không thể hoàn tác.', 'Xóa', async () => {
      const r = await W.api(`${API}/${id}`, 'DELETE'); if (!r.ok && r.status !== 404) return W.note('Không xóa được. Vui lòng thử lại.', 'no'); W.dropGrammar(id); W.grammarChanged(); W.note(r.ok ? 'Đã xóa' : 'Mục này không còn tồn tại.', r.ok ? 'yes' : ''); if (here()) W.go('/nguphap');
    });
  }, 'grammar');

  // ---------- Thêm và sửa ----------
  let kept = null; // bản đang viết dở khi rời trang, giữ tới khi tải lại web
  addEventListener('beforeunload', e => { if (editing && editing()) { e.preventDefault(); e.returnValue = ''; } }); let editing = null;
  const form = (root, saved, version) => {
    const key = saved ? saved.id : 'new', start = JSON.stringify(saved ? from(saved) : blank()); let v = JSON.parse(start), reqId = crypto.randomUUID(), sending = false;
    const back = saved ? '/nguphap/' + saved.id : '/nguphap', mine = kept && kept.key === key && kept.version === version ? kept : null; if (mine) v = mine.v; kept = null;
    const area = (k, label, rows, ph, need) => H`<div class="fld"><label for="g-${k}">${label}${need ? H` <em>bắt buộc</em>` : ''}</label><textarea id="g-${k}" data-k="${k}" rows="${rows}" maxlength="${MAX[k]}" placeholder="${ph}" ${k === 'formula' ? 'spellcheck=false' : ''}>${v[k]}</textarea><p class="err" id="g-${k}-e" hidden></p>${k === 'meaning' ? H`<div class="alts" id="galts"></div>` : ''}</div>`;
    W.put(root, H`<section class="page gform"><div class="phead"><h1>${saved ? 'Sửa ngữ pháp' : 'Thêm ngữ pháp'}</h1></div><div id="gm" role="alert"></div><form id="gf" novalidate>
      ${area('term', 'Tên cấu trúc', 1, 'Ví dụ: Present perfect', 1)}${area('formula', 'Công thức', 2, 'Ví dụ: have/has + V3', 1)}${area('meaning', 'Ý nghĩa', 3, 'Cấu trúc này dùng để làm gì')}
      <fieldset><legend>Ví dụ</legend><div id="gx"></div><button type="button" class="btn small" id="ga">${ic('plus')} Thêm ví dụ</button></fieldset>${area('note', 'Ghi chú', 3, 'Cách dùng, lưu ý cá nhân')}
      <div class="btns sticky"><button class="btn main" id="gs">${saved ? 'Lưu thay đổi' : 'Lưu'}</button><button type="button" class="btn" id="gc">Hủy</button></div></form></section>`);
    const $r = s => $q(root, s), dirty = () => JSON.stringify(v) !== start, say = h => { W.put($r('#gm'), h ? H`<div class="warnbox">${h}</div>` : ''); if (h) $r('#gm').scrollIntoView({ block: 'nearest' }); };
    const examples = focus => { W.put($r('#gx'), H`${v.examples.map((e, i) => H`<div class="gex"><label class="fld"><span>Câu ví dụ ${i + 1}</span><textarea rows="2" lang="en" data-i="${i}" data-k="text" maxlength="${MAX.text}">${e.text}</textarea></label><label class="fld"><span>Nghĩa tiếng Việt</span><textarea rows="2" data-i="${i}" data-k="translation" maxlength="${MAX.translation}">${e.translation}</textarea></label><button type="button" class="icb" data-del="${i}" aria-label="Xóa ví dụ ${i + 1}">${ic('bin')}</button></div>`)}`); $r('#ga').hidden = v.examples.length >= EXAMPLES; if (focus) { const l = root.querySelectorAll('[data-k=text]'); l[l.length - 1].focus(); } }; examples();
    if (mine) W.note('Đã mở lại bản bạn đang viết dở');
    editing = () => root.isConnected && !!$q(root, '#gf') && dirty(); W.onLeave(() => { visit++; if (dirty() && !sending) kept = { key, version, v }; editing = null; });
    const error = (k, t) => { const e = $r(`#g-${k}-e`), i = $r('#g-' + k); e.hidden = !t; e.textContent = t || ''; if (t) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', e.id); } else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); } };
    $r('#gf').oninput = e => { const t = e.target, k = t.dataset.k; if (!k) return; if (t.dataset.i) v.examples[t.dataset.i][k] = t.value; else { v[k] = t.value; error(k); } };
    $r('#gx').onclick = e => { const b = e.target.closest('[data-del]'); if (b) { v.examples.splice(+b.dataset.del, 1); examples(); $r('#ga').focus(); } }; $r('#ga').onclick = () => { v.examples.push({ text: '', translation: '' }); examples(true); };
    // Gợi ý ý nghĩa đã lưu cho cùng tên cấu trúc (US-LIB-09)
    $r('#g-term').onblur = async () => { const t = v.term.trim(); if (!t) return; const r = await W.api(`/api/library/suggestions?${new URLSearchParams({ kind: 'grammar', term: t })}`), b = $r('#galts'); if (!r.ok || !b || v.term.trim() !== t) return; const l = r.data.meanings.filter(m => m.source === 'own' && m.text !== v.meaning).slice(0, 5); W.put(b, l.length ? H`<em>Từ mục của bạn:</em> ${l.map(m => H`<button type="button">${m.text}</button>`)}` : ''); b.onclick = e => { const x = e.target.closest('button'); if (x) { v.meaning = $r('#g-meaning').value = x.textContent; W.put(b, ''); } }; };
    const leave = to => { kept = null; v = JSON.parse(start); W.go(to); };
    $r('#gc').onclick = () => dirty() ? W.ask('Bỏ thay đổi?', 'Bạn có thay đổi chưa lưu.', 'Bỏ thay đổi', () => leave(back)) : leave(back);

    const store = async () => {
      if (sending) return; sending = true; const b = $r('#gs'), was = b.textContent; b.disabled = true; b.textContent = 'Đang lưu'; say();
      const body = { kind: 'grammar', term: v.term, formula: v.formula, meaning: v.meaning, note: v.note, examples: v.examples.filter(e => e.text.trim() || e.translation.trim()), ...(saved ? { version } : { clientRequestId: reqId }) };
      const r = await W.api(saved ? `${API}/${saved.id}` : API, saved ? 'PUT' : 'POST', body); sending = false; if (!b.isConnected) return; b.disabled = false; b.textContent = was;
      if (r.ok) { W.grammarChanged(); W.note(saved ? 'Đã lưu thay đổi' : 'Đã lưu', 'yes'); return leave('/nguphap/' + r.data.id); }
      if (r.status === 409 && r.data && r.data.current) { const now = r.data.current, typed = v; say(H`<b>Mục này vừa được sửa ở nơi khác.</b> <button type="button" class="btn small" id="gl">Tải bản mới nhất</button>`); $r('#gl').onclick = () => { v = JSON.parse(start); editing = null; form(root, now, now.version); W.put($q(root, '#gm'), H`<details class="warnbox" open><summary>Nội dung bạn vừa nhập</summary><p class="pre">${[typed.term, typed.formula, typed.meaning, ...typed.examples.map(e => e.text + (e.translation ? ' (' + e.translation + ')' : '')), typed.note].filter(Boolean).join('\n')}</p></details>`); }; return; }
      if (r.status === 400 && r.data && r.data.errors) { for (const k in r.data.errors) if (k in MAX && $r(`#g-${k}-e`)) error(k, 'Vui lòng kiểm tra lại ô này.'); return say('Vui lòng kiểm tra lại thông tin đã nhập.'); }
      say(r.status === 422 ? 'Bạn đã đạt giới hạn 10.000 mục.' : r.status === 404 ? 'Mục này không còn tồn tại.' : r.status === 401 ? 'Phiên đăng nhập đã hết. Hãy đăng nhập lại ở tab khác rồi bấm Lưu.' : 'Mất kết nối. Nội dung vẫn còn ở đây, hãy thử lại.');
    };
    $r('#gf').onsubmit = async e => {
      e.preventDefault(); if (sending) return; const bad = [['term', 'Vui lòng nhập tên cấu trúc.'], ['formula', 'Vui lòng nhập công thức.']].filter(([k, t]) => { const x = !v[k].trim(); error(k, x ? t : ''); return x; }); if (bad.length) return $r('#g-' + bad[0][0]).focus();
      const half = v.examples.findIndex(x => !x.text.trim() && x.translation.trim()); if (half >= 0) { say('Có ví dụ mới chỉ có nghĩa. Hãy nhập câu tiếng Anh hoặc xóa ví dụ đó.'); return $r(`[data-i="${half}"][data-k=text]`).focus(); }
      const r = saved && saved.term.trim().toLowerCase() === v.term.trim().toLowerCase() ? null : await W.api(`${API}/similar?${new URLSearchParams({ kind: 'grammar', term: v.term })}`), l = r && r.ok ? r.data.items.filter(x => !saved || x.id !== saved.id) : []; if (!root.isConnected || !$r('#gs')) return; if (!l.length) return store();
      W.dialog('Bạn đã lưu nội dung tương tự', H`<div class="olist">${l.map(x => H`<a href="#/nguphap/${x.id}/sua"><b>${x.term}</b><span>${x.formula}, tạo ${day(x.createdAt)}. Bấm để mở mục cũ.</span></a>`)}</div><div class="btns"><button class="btn main" id="gk">${saved ? 'Vẫn lưu' : 'Vẫn tạo mục mới'}</button><button class="btn" id="gn">Hủy</button></div>`, d => { $q(d, '#gk').onclick = () => { d.close(); store(); }; $q(d, '#gn').onclick = () => d.close(); });
    };
    if (matchMedia('(hover:hover)').matches) $r('#g-term').focus();
  };
  W.route(/^\/nguphap\/them$/, root => { open(); form(root, null, ''); }, 'grammar');
  W.route(/^\/nguphap\/([0-9a-f-]{36})\/sua$/, async (root, [id]) => { const g = await load(root, id, open()); if (g) form(root, g, g.version); }, 'grammar');
}
