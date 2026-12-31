// Nhập từ mới: từng từ, dán danh sách, đọc đoạn văn, ảnh, file, kho có sẵn. Mọi cách nhập nhiều đều qua trang Duyệt.
{
  const { H, ic } = W, $q = (r, s) => r.querySelector(s);
  const TABS = [['tu', 'Từng từ'], ['dan', 'Dán danh sách'], ['doc', 'Đọc đoạn văn'], ['anh', 'Từ ảnh'], ['file', 'Từ file'], ['kho', 'Kho có sẵn']];
  let target = '', justAdded = [], reading = { text: '', step: 0, pick: [], join: false };

  const ensureTarget = id => { if (id && W.set(id)) target = id; if (!W.set(target)) target = (W.S.sets[0] || {}).id || ''; };
  const targetBox = () => H`<div class="target"><label for="add-set">Lưu vào bộ</label><select id="add-set">${W.S.sets.map(s => H`<option value="${s.id}" ${s.id === target ? 'selected' : ''}>${s.name}</option>`)}<option value="+">+ Tạo bộ mới…</option></select></div>`;
  const bindTarget = (root, redo) => { const s = $q(root, '#add-set'); if (!s) return; if (!W.S.sets.length) s.value = '+'; s.onchange = () => { if (s.value !== '+') { target = s.value; redo && redo(); return; } s.value = target || '+'; W.editSet(null, x => { target = x.id; W.go(location.hash.slice(1)); }); }; };
  // Chưa có bộ nào thì tự tạo để người mới không bị chặn
  const needSet = () => { ensureTarget(); if (!target) target = W.addSet('Từ của tôi').id; return target; };

  const toReview = (rows, from, name) => {
    if (!rows.length) return W.note('Không tìm thấy từ nào để thêm.', 'no');
    if (rows.length > 2000) W.note('Chỉ lấy 2.000 từ đầu tiên.');
    W.S.drafts = { from, name: name || '', set: target, rows: rows.slice(0, 2000).map(r => W.cleanWord(r)) }; W.save(); W.go('/duyet');
  };

  // ---------- Trang nhập ----------
  W.route(/^\/them$/, (root, _, q) => {
    ensureTarget(q.get('bo')); const tab = TABS.some(t => t[0] === q.get('cach')) ? q.get('cach') : 'tu';
    const draft = W.S.drafts && W.S.drafts.rows.length;
    W.put(root, H`<section class="page"><div class="phead"><h1>Thêm từ mới</h1></div>
      ${draft ? H`<a class="notice" href="#/duyet"><b>Còn ${draft} từ chưa lưu</b><span>Mở lại để duyệt tiếp</span></a>` : ''}
      <nav class="tabs" aria-label="Cách nhập">${TABS.map(t => H`<a href="#/them?cach=${t[0]}" ${t[0] === tab ? H`aria-current="page"` : ''}>${t[1]}</a>`)}</nav>${targetBox()}<div id="add-body"></div></section>`);
    const on = $q(root, '.tabs [aria-current]'); on.parentNode.scrollLeft = on.offsetLeft - 60;
    bindTarget(root, () => tab === 'tu' && showRecent()); ({ tu: one, dan: paste, doc: read, anh: photo, file, kho: shelf })[tab]($q(root, '#add-body'), q);
  }, 'sets');

  // ---------- 1. Từng từ, tự điền nghĩa ----------
  function one(box, q) {
    const F = [['vi', 'Nghĩa tiếng Việt', 'bắt buộc'], ['ipa', 'Phiên âm', ''], ['ex', 'Câu ví dụ', ''], ['exVi', 'Dịch câu ví dụ', ''], ['note', 'Ghi chú', ''], ['pic', 'Hình (emoji)', '']];
    W.put(box, H`<form id="one" class="oneform"><div class="bigin"><label for="in-en">Từ hoặc cụm từ tiếng Anh</label><div class="inrow"><input id="in-en" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" placeholder="Ví dụ: borrow">${W.sayBtn('', 'hide')}</div><div id="sug" role="listbox" hidden></div><p id="look" role="status"></p></div>
      <div class="srow accent"><span>Giọng đọc, phiên âm</span>${W.accentRow()}</div>
      <div class="grid2">${F.map(([k, l, h]) => H`<div class="fw"><label class="fld" for="in-${k}"><span>${l}${h ? H` <em>${h}</em>` : ''}</span><input id="in-${k}" autocomplete="off" maxlength="400">${k === 'vi' ? H`<div class="alts" id="alts"></div>` : ''}</label>${k === 'vi' || k === 'ex' ? H`<div id="ot-${k}"></div>` : ''}</div>`)}
      <label class="fld" for="in-pos"><span>Loại từ</span><select id="in-pos"><option value="">Chưa chọn</option>${Object.entries(W.POS_VI).map(([k, v]) => H`<option value="${k}">${v}</option>`)}</select></label></div>
      <div class="btns"><button class="btn main" type="submit">Lưu, nhập từ tiếp</button><button class="btn" type="button" id="again">Tự điền lại</button></div></form><p class="hint">Nghĩa ngắn từ <a href="https://www.npmjs.com/package/@langle/en-vi" rel="noreferrer" target="_blank">Langle</a> (Wiktionary và nghĩa do AI viết), giấy phép <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noreferrer" target="_blank">CC BY-SA 4.0</a>. Các nguồn khác: Scandict, dictionaryapi.dev, Claude (AI), MyMemory. Từ nào các từ điển không có thì gợi ý nghĩa và ví dụ người học khác đã lưu, không kèm tên người lưu; từ bạn lưu cũng được gợi ý như vậy. Ghi chú luôn là của riêng bạn.</p><div id="recent"></div>`);
    const en = $q(box, '#in-en'), look = $q(box, '#look'), sug = $q(box, '#sug'), say = $q(box, '.say'), inp = Object.fromEntries([...F.map(f => f[0]), 'pos'].map(k => [k, $q(box, '#in-' + k)]));
    let mine = new Set(), timer = 0, turn = 0, filled = '', hot = -1;
    Object.entries(inp).forEach(([k, i]) => { i.oninput = () => { i.value ? mine.add(k) : mine.delete(k); i.classList.remove('auto'); }; });
    const alts = l => { const b = $q(box, '#alts'); W.put(b, (l || []).length > 1 ? H`<em>Nghĩa khác:</em> ${l.map(a => H`<button type="button">${a}</button>`)}` : ''); b.onclick = e => { const x = e.target.closest('button'); if (!x) return; e.preventDefault(); inp.vi.value = x.textContent; inp.vi.classList.remove('auto'); mine.add('vi'); }; };
    // Danh sách xổ xuống: nghĩa hoặc câu ví dụ người học khác đã lưu. Mở bằng nút, khi vào ô còn trống, hoặc phím mũi tên xuống.
    const others = (k, l, choose) => {
      const b = $q(box, '#ot-' + k), i = inp[k]; i.onfocus = i.onblur = i.onkeydown = null; ['role', 'aria-expanded', 'aria-controls'].forEach(a => i.removeAttribute(a));
      W.put(b, l.length ? H`<button type="button" class="otb" tabindex="-1">Người học khác đã lưu (${l.length})</button><div class="otl" id="otl-${k}" role="listbox" aria-label="Người học khác đã lưu" hidden>${l.map((x, n) => H`<button type="button" role="option" tabindex="-1" data-n="${n}"><b>${x.text}</b><span>${k === 'vi' ? W.POS_VI[x.pos] || '' : x.translation || ''}</span></button>`)}</div>` : '');
      if (!l.length) return; const list = $q(b, '.otl'); let at = -1;
      const mark = n => { at = n; [...list.children].forEach((x, j) => { x.classList.toggle('hot', j === n); x.setAttribute('aria-selected', j === n); if (j === n) x.scrollIntoView({ block: 'nearest' }); }); };
      const open = on => { list.hidden = !on; i.setAttribute('aria-expanded', on); mark(-1); }, take = n => { choose(l[n]); open(false); };
      i.setAttribute('role', 'combobox'); i.setAttribute('aria-controls', list.id); open(document.activeElement === i && !i.value);
      i.onfocus = () => { if (!i.value) open(true); }; i.onblur = () => open(false);
      b.onpointerdown = b.onmousedown = e => e.preventDefault(); // giữ con trỏ ở ô để danh sách không đóng giữa cú bấm
      b.onclick = e => { e.preventDefault(); const x = e.target.closest('[data-n]'); if (x) return take(+x.dataset.n); if (!e.target.closest('.otb')) return; const on = list.hidden; i.focus(); open(on); if (on) list.scrollIntoView({ block: 'nearest' }); };
      i.onkeydown = e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (list.hidden) open(true); mark((at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1) + l.length) % l.length); }
        else if (e.key === 'Enter' && !list.hidden && at >= 0) { e.preventDefault(); take(at); } else if (e.key === 'Escape') open(false);
      };
    };
    const set = (k, v) => { inp[k].value = v || ''; inp[k].classList.remove('auto'); v ? mine.add(k) : mine.delete(k); };
    const offer = o => {
      others('vi', o.vi, x => { set('vi', x.text); if (x.pos && W.POS_VI[x.pos] && !mine.has('pos')) set('pos', x.pos); });
      others('ex', o.ex, x => { set('ex', x.text); set('exVi', x.translation); });
    };
    const clearAuto = () => { alts(); offer({ vi: [], ex: [] }); return Object.entries(inp).forEach(([k, i]) => { if (!mine.has(k)) { i.value = ''; i.classList.remove('auto'); } }); };
    const fill = async force => {
      const v = en.value.trim(); clearTimeout(timer); if (!v || (!force && W.enKey(v) === filled)) return; filled = W.enKey(v);
      const my = ++turn; say.dataset.say = v; say.classList.remove('hide'); clearAuto();
      const twin = W.has(target, v), other = !twin && W.anywhere(v)[0];
      look.className = 'wait'; look.textContent = 'Đang tra từ…';
      const r = await W.lookup(v); if (my !== turn || !box.isConnected) return;
      for (const k in inp) if (r[k] && !mine.has(k)) { inp[k].value = r[k]; inp[k].classList.add('auto'); }
      alts(r.alts);
      look.className = twin || r.fail ? 'warn' : 'good';
      look.textContent = twin ? `Bộ này đã có “${twin.en}: ${twin.vi}”. Hãy nhập từ khác hoặc chọn bộ khác.` : r.fail === 'off' ? 'Đang tắt tra mạng hoặc mất mạng, bạn tự gõ nghĩa nhé.' : r.fail === 'none' ? 'Không tìm thấy từ này. Kiểm tra chính tả hoặc tự gõ nghĩa.' : r.fail ? 'Chưa tra được đủ, bạn điền phần còn thiếu nhé.' : r.ai ? `${r.ai === 'vi' ? 'Nghĩa' : 'Câu ví dụ'} do AI soạn. Xem lại trước khi lưu, AI có thể sai.` : r.from !== 'local' ? 'Đã điền từ từ điển mạng. Xem lại nghĩa trước khi lưu, máy dịch có thể sai.' : 'Đã điền sẵn từ kho của web.';
      if (r.other) look.textContent += ` Chưa có phiên âm ${W.S.cfg.accent === 'en-GB' ? 'Anh Anh' : 'Anh Mỹ'} cho từ này, đang dùng bản khác.`;
      if (other) look.textContent += ` Từ này cũng có trong bộ “${W.set(other.set).name}”.`;
      const o = await W.shared(v, r); if (my !== turn || !box.isConnected) return; offer(o);
      if (o.vi.length || o.ex.length) look.textContent += ` Người học khác đã lưu ${o.vi.length && o.ex.length ? 'nghĩa và ví dụ' : o.vi.length ? 'nghĩa' : 'ví dụ'} cho từ này, bạn chọn ở ô bên dưới.`;
    };
    const closeSug = () => { sug.hidden = true; hot = -1; };
    en.oninput = () => {
      clearTimeout(timer); const v = en.value, l = v.trim().length > 1 ? W.suggest(v).filter(w => W.enKey(w.en) !== W.enKey(v)) : []; hot = -1; sug.hidden = !l.length;
      W.put(sug, H`${l.map(w => H`<button type="button" role="option" data-w="${w.en}"><b>${w.en}</b><span>${w.vi}</span></button>`)}`);
      if (!v.trim()) { filled = ''; turn++; clearAuto(); look.textContent = ''; look.className = ''; say.classList.add('hide'); return; } timer = setTimeout(fill, 800);
    };
    sug.onpointerdown = e => { const b = e.target.closest('[data-w]'); if (b) { e.preventDefault(); en.value = b.dataset.w; closeSug(); fill(); } };
    // Đợi cú bấm xong mới đóng gợi ý: đóng ngay thì các nút bên dưới nhảy lên và cú bấm trượt ra ngoài.
    en.onblur = () => setTimeout(() => { if (!box.isConnected || document.activeElement === en) return; closeSug(); fill(); }, 200);
    en.onkeydown = e => { const l = [...sug.children]; if (sug.hidden || !l.length) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hot = (hot + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l.forEach((b, i) => b.classList.toggle('hot', i === hot)); } else if (e.key === 'Enter' && hot >= 0) { e.preventDefault(); en.value = l[hot].dataset.w; closeSug(); fill(); } else if (e.key === 'Escape') closeSug(); };
    W.bindPick(box, (_, v) => { W.setAccent(v, en.value.trim()); if (en.value.trim()) fill(true); });
    $q(box, '#again').onclick = () => { mine.clear(); filled = ''; fill(true); };
    $q(box, '#one').onsubmit = async e => {
      e.preventDefault(); closeSug(); if (!en.value.trim()) return en.focus();
      if (!inp.vi.value.trim()) { await fill(); if (!inp.vi.value.trim()) { look.className = 'warn'; look.textContent = 'Cần có nghĩa tiếng Việt mới lưu được.'; return inp.vi.focus(); } }
      const w = { en: en.value }; for (const k in inp) w[k] = inp[k].value;
      const r = W.addWords(needSet(), [w]); if (r.dup) { look.className = 'warn'; look.textContent = 'Từ này đã có trong bộ.'; return en.select(); }
      justAdded.unshift(r.added[0].id); mine.clear(); filled = ''; turn++; $q(box, '#one').reset(); en.value = ''; en.oninput(); Object.values(inp).forEach(i => i.classList.remove('auto'));
      W.note(`Đã lưu “${r.added[0].en}”`, 'yes', () => { W.delWords([r.added[0].id]); showRecent(); }); if (!$q(document, '#add-set option[value="' + target + '"]')) return W.go('/them'); showRecent(); en.focus();
    };
    showRecent(); const w0 = q.get('tu'); if (w0) { en.value = w0; fill(); inp.vi.focus({ preventScroll: true }); } else if (matchMedia('(hover:hover)').matches) en.focus();
  }
  function showRecent() {
    const b = document.getElementById('recent'); if (!b) return; const ws = justAdded.map(W.word).filter(Boolean).slice(0, 30);
    W.put(b, ws.length ? H`<h2>Vừa thêm ${ws.length} từ</h2><ul class="wlist">${ws.map(w => W.wordRow(w))}</ul><div class="btns"><a class="btn main" href="#/luyen?bo=${ws[0].set}">Luyện bộ này</a><a class="btn" href="#/bo/${ws[0].set}">Xem bộ từ</a></div>` : ''); W.bindRows(b, showRecent);
  }

  // ---------- 2. Dán danh sách ----------
  function paste(box) {
    W.put(box, H`<label class="fld" for="ta"><span>Mỗi dòng một từ</span><textarea id="ta" rows="10" maxlength="50000" placeholder="borrow - mượn&#10;lend (v) /lend/: cho mượn&#10;receipt | /rɪˈsiːt/ | n | hóa đơn | Keep the receipt.&#10;although"></textarea></label><p class="hint">Nhận dấu gạch, hai chấm, dấu |, tab (chép thẳng từ Excel hoặc Quizlet). Dòng chỉ có từ tiếng Anh thì web tự tìm nghĩa ở bước sau.</p><div class="btns"><button class="btn main" id="go">Đọc danh sách</button></div>`);
    $q(box, '#go').onclick = () => toReview(W.parseLines($q(box, '#ta').value), 'dan');
  }

  // ---------- 3. Đọc đoạn văn, chạm từ chưa biết ----------
  const sentences = t => t.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*["”’)]*/g) || [t];
  function read(box) {
    const R = reading;
    if (!R.step) {
      W.put(box, H`<label class="fld" for="ta"><span>Dán đoạn văn tiếng Anh</span><textarea id="ta" rows="10" maxlength="6000" placeholder="Dán một đoạn báo, lời thoại, email…">${R.text}</textarea></label><p class="hint">Bạn chạm vào từ chưa biết ngay trong bài. Câu chứa từ đó được lưu làm câu ví dụ.</p><div class="btns"><button class="btn main" id="go">Chọn từ trong bài</button></div>`);
      $q(box, '#go').onclick = () => { const t = $q(box, '#ta').value.trim(); if (!/[a-z]{2}/i.test(t)) return W.note('Hãy dán một đoạn tiếng Anh trước.', 'no'); R.text = t; R.step = 1; R.pick = []; read(box); }; return;
    }
    const toks = []; R.text.split(/(\n+)/).forEach(par => { if (/^\n+$/.test(par)) return toks.push({ br: 1 }); sentences(par).forEach(s => (s.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*|[^A-Za-z]+/g) || []).forEach(x => toks.push({ x, s: s.trim(), w: /[A-Za-z]/.test(x) }))); });
    W.put(box, H`<div class="rbar"><button class="btn small" id="edit">Sửa đoạn văn</button><label class="chk"><input type="checkbox" id="join" ${R.join ? 'checked' : ''}> Ghép các từ liền nhau thành cụm</label></div><div class="reader" id="rd" lang="en">${toks.map((t, i) => t.br ? H`<br><br>` : t.w ? H`<button type="button" data-i="${i}">${t.x}</button>` : t.x)}</div><p class="hint">Từ gạch chân là từ bạn đã có. Chọn tối đa 30.</p><div id="picked"></div><div class="btns sticky"><button class="btn main" id="go">Thêm</button></div>`);
    const rd = $q(box, '#rd'), groups = () => { const g = []; [...R.pick].sort((a, b) => a - b).forEach(i => { const p = g[g.length - 1]; if (R.join && p && toks.slice(p[p.length - 1] + 1, i).every(t => !t.w && /^\s*$/.test(t.x || '.'))) p.push(i); else g.push([i]); }); return g; };
    const words = () => groups().map(g => { const raw = g.map(i => toks[i].x).join(' '), base = g.length > 1 ? raw.toLowerCase() : /^[A-Z]/.test(raw) && toks[g[0]].s.indexOf(raw) > 0 ? W.base(raw) === W.enKey(raw) && !W.dict.has(W.enKey(raw)) ? raw : W.base(raw) : W.base(raw); return { en: base, ex: toks[g[0]].s.length <= 220 ? toks[g[0]].s : '' }; });
    const draw = () => { rd.querySelectorAll('button').forEach(b => { b.classList.toggle('on', R.pick.includes(+b.dataset.i)); b.classList.toggle('have', W.anywhere(W.base(b.textContent)).length > 0); }); const ws = words(); W.put($q(box, '#picked'), H`${ws.map(w => H`<span class="pill">${w.en}</span>`)}`); $q(box, '#go').textContent = ws.length ? `Thêm ${ws.length} từ` : 'Chạm vào từ để chọn'; $q(box, '#go').disabled = !ws.length; };
    rd.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, at = R.pick.indexOf(i); if (at >= 0) R.pick.splice(at, 1); else { if (R.pick.length >= 30) return W.note('Đã chọn đủ 30 từ.', 'no'); R.pick.push(i); W.speak(b.textContent); } draw(); };
    $q(box, '#join').onchange = e => { R.join = e.target.checked; draw(); }; $q(box, '#edit').onclick = () => { R.step = 0; read(box); };
    $q(box, '#go').onclick = () => { const seen = new Set(), ws = words().filter(w => !seen.has(W.enKey(w.en)) && seen.add(W.enKey(w.en))); R.pick = []; toReview(ws, 'doc'); }; draw();
  }

  // ---------- 4. Ảnh ----------
  function photo(box) {
    W.put(box, H`<div class="dropz" id="dz"><label class="btn main" for="cam">Chụp ảnh</label><input id="cam" type="file" accept="image/*" capture="environment"><label class="btn" for="img">Chọn ảnh có sẵn</label><input id="img" type="file" accept="image/*"><p>Sách, vở, bảng từ vựng, màn hình. Ảnh rõ, thẳng và đủ sáng thì đọc đúng hơn.</p></div><div id="ocr"></div><p class="hint">Chữ được đọc ngay trên máy bạn, ảnh không gửi đi đâu. Lần đầu cần tải bộ đọc chữ khoảng vài MB.</p>`);
    const run = async f => {
      if (!f) return; const o = $q(box, '#ocr'); W.put(o, H`<div class="load"><span id="ot">Đang chuẩn bị</span><div class="bar"><i id="ob"></i></div></div>`);
      try {
        const t = await W.readImage(f, (s, p) => { const a = $q(o, '#ot'); if (a) { a.textContent = s; $q(o, '#ob').style.width = p * 100 + '%'; } }); if (!box.isConnected) return;
        if (!t) return W.put(o, H`<p class="warnbox">Không đọc được chữ nào. Thử ảnh khác rõ hơn.</p>`);
        W.put(o, H`<label class="fld" for="ta"><span>Chữ đọc được, sửa lại nếu sai</span><textarea id="ta" rows="9">${t}</textarea></label><div class="btns"><button class="btn main" id="aslist">Đây là danh sách từ</button><button class="btn" id="astext">Đây là đoạn văn</button></div>`);
        $q(o, '#aslist').onclick = () => toReview(W.parseLines($q(o, '#ta').value), 'anh'); $q(o, '#astext').onclick = () => { reading = { text: $q(o, '#ta').value, step: 1, pick: [], join: false }; W.go('/them?cach=doc'); };
      } catch (e) { W.put(o, H`<p class="warnbox">${e.message || 'Không đọc được ảnh này.'}</p>`); }
    };
    box.querySelectorAll('input[type=file]').forEach(i => { i.onchange = () => { run(i.files[0]); i.value = ''; }; });
    drop($q(box, '#dz'), run); const onp = e => { const f = [...(e.clipboardData || {}).files || []].find(x => x.type.startsWith('image/')); if (f) run(f); }; addEventListener('paste', onp); W.onLeave(() => removeEventListener('paste', onp));
  }
  const drop = (z, fn) => { z.ondragover = e => { e.preventDefault(); z.classList.add('over'); }; z.ondragleave = () => z.classList.remove('over'); z.ondrop = e => { e.preventDefault(); z.classList.remove('over'); fn(e.dataTransfer.files[0]); }; };

  // ---------- 5. File ----------
  function file(box) {
    W.put(box, H`<div class="dropz" id="dz"><label class="btn main" for="fi">Chọn file</label><input id="fi" type="file" accept=".csv,.tsv,.txt,.xlsx,.xls"><p>Excel (.xlsx), CSV hoặc TXT, tối đa 10 MB. Có dòng tiêu đề hay không đều được.</p></div><div id="fe"></div><button class="btn small" id="tpl">Tải file mẫu</button>`);
    const run = async f => { if (!f) return; try { toReview(await W.readFile(f), 'file', f.name.replace(/\.\w+$/, '')); } catch (e) { W.put($q(box, '#fe'), H`<p class="warnbox">${e.message || 'Không đọc được file này.'}</p>`); } };
    $q(box, '#fi').onchange = e => { run(e.target.files[0]); e.target.value = ''; }; drop($q(box, '#dz'), run);
    $q(box, '#tpl').onclick = () => W.download('mau-nhap-tu.csv', W.toCsv([W.dict.get('borrow'), W.dict.get('ticket')]), 'text/csv');
  }

  // ---------- 6. Kho có sẵn ----------
  function shelf(box) {
    W.put(box, H`<label class="search">${ic('find')}<input id="sq" placeholder="Tìm trong ${TOPICS.reduce((a, t) => a + t.words.length, 0)} từ, tiếng Anh hoặc tiếng Việt" aria-label="Tìm trong kho"></label><div id="sl"></div>`); const on = new Set();
    const draw = () => { const k = W.plain($q(box, '#sq').value); W.put($q(box, '#sl'), H`${TOPICS.map((t, i) => { const ws = t.words.filter(w => !k || W.plain(w.en).includes(k) || W.plain(w.vi).includes(k)); return ws.length ? H`<details class="tp" ${k || i === 0 ? 'open' : ''}><summary><b>${t.name}</b><span>${t.level}, ${ws.length} từ</span></summary><div class="chips">${ws.map(w => H`<button type="button" class="chip" aria-pressed="${String(on.has(w))}" data-w="${t.id}|${t.words.indexOf(w)}" ${W.has(target, w.en) ? 'disabled' : ''}><b>${w.en}</b> ${w.vi}</button>`)}</div></details>` : ''; })}<div class="btns sticky"><button class="btn main" id="go" ${on.size ? '' : 'disabled'}>${on.size ? `Thêm ${on.size} từ` : 'Chạm vào từ để chọn'}</button></div>`);
      $q(box, '#go').onclick = () => { const r = W.addWords(needSet(), [...on]); on.clear(); draw(); W.note(`Đã thêm ${r.added.length} từ`, 'yes', () => { W.delWords(r.added.map(w => w.id)); draw(); }); }; };
    $q(box, '#sq').oninput = draw; $q(box, '#sl').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; const [id, i] = b.dataset.w.split('|'), w = TOPICS.find(t => t.id === id).words[+i]; on.has(w) ? on.delete(w) : on.add(w); b.setAttribute('aria-pressed', on.has(w)); const g = $q(box, '#go'); g.disabled = !on.size; g.textContent = on.size ? `Thêm ${on.size} từ` : 'Chạm vào từ để chọn'; }; draw();
  }

  // ---------- Duyệt trước khi lưu ----------
  W.route(/^\/duyet$/, root => {
    const D = W.S.drafts; if (!D || !D.rows.length) { W.put(root, H`<section class="page"><h1>Không còn từ nào chờ duyệt</h1><div class="btns"><a class="btn main" href="#/them">Thêm từ mới</a></div></section>`); return; }
    ensureTarget(D.set); let shown = 40, job = null; W.onLeave(() => { job = null; });
    W.put(root, H`<section class="page"><div class="phead"><h1>Duyệt từ trước khi lưu</h1></div>${targetBox()}<div id="sum" role="status"></div><div class="btns"><button class="btn" id="auto"></button><label class="chk"><input type="checkbox" id="wex" ${D.rows.length <= 25 ? 'checked' : ''}> kèm câu ví dụ</label><button class="btn quiet" id="drop">Bỏ hết</button></div><ul id="rv" class="review"></ul><button class="btn wide" id="more">Hiện thêm</button><div class="btns sticky"><button class="btn main" id="ok"></button></div></section>`);
    const $r = s => $q(root, s), state = () => { const seen = new Set(W.wordsOf(target).map(w => W.enKey(w.en))); return D.rows.map(r => { const k = W.enKey(r.en); if (!k) return 'none'; if (seen.has(k)) return 'dup'; seen.add(k); return r.vi ? 'ok' : 'miss'; }); };
    const lacks = r => !r.tried && (!r.vi || !r.ipa || ($r('#wex').checked && !r.ex) || ($r('#wex').checked && r.ex && !r.exVi));
    const sum = () => { const s = state(), c = x => s.filter(y => y === x).length; $r('#sum').textContent = [`${c('ok')} từ sẵn sàng`, c('miss') && `${c('miss')} từ thiếu nghĩa`, c('dup') && `${c('dup')} từ trùng, sẽ bỏ qua`].filter(Boolean).join(', '); $r('#ok').textContent = `Lưu ${c('ok')} từ`; $r('#ok').disabled = !c('ok') || !!job; const n = D.rows.filter(lacks).length; $r('#auto').textContent = job ? 'Dừng' : n ? `Tự điền ${n} từ còn thiếu` : 'Đã tự điền xong'; $r('#auto').disabled = !job && !n; root.querySelectorAll('#rv li').forEach(li => { li.className = s[+li.dataset.i]; }); };
    const row = (r, i) => H`<li data-i="${i}"><div class="r1">${W.sayBtn(r.en)}<input data-f="en" value="${r.en}" aria-label="Từ tiếng Anh" spellcheck="false"><input data-f="vi" value="${r.vi}" aria-label="Nghĩa" placeholder="Nghĩa tiếng Việt"><button class="icb" data-del aria-label="Bỏ từ này">${ic('x')}</button></div><details><summary>${[r.pos && W.POS_VI[r.pos], r.ipa, r.ex].filter(Boolean).join(', ') || 'Phiên âm, ví dụ…'}</summary><div class="grid2">${[['ipa', 'Phiên âm'], ['ex', 'Câu ví dụ'], ['exVi', 'Dịch câu'], ['note', 'Ghi chú']].map(([f, l]) => H`<label class="fld"><span>${l}</span><input data-f="${f}" value="${r[f]}"></label>`)}</div></details></li>`;
    const list = () => { W.put($r('#rv'), H`${D.rows.slice(0, shown).map(row)}`); $r('#more').hidden = D.rows.length <= shown; sum(); };
    const rv = $r('#rv'); rv.oninput = e => { const f = e.target.dataset.f; if (!f) return; const r = D.rows[+e.target.closest('li').dataset.i]; r[f] = e.target.value; if (f === 'en') delete r.tried; sum(); }; rv.onchange = () => W.save();
    rv.onclick = e => { const b = e.target.closest('[data-del]'); if (!b) return; if (job) return W.note('Đang tự điền, bấm Dừng trước nhé.'); D.rows.splice(+b.closest('li').dataset.i, 1); W.save(); D.rows.length ? list() : W.go('/duyet'); };
    $r('#more').onclick = () => { shown += 60; list(); }; bindTarget(root, () => { D.set = target; W.save(); sum(); }); $r('#wex').onchange = sum;
    $r('#drop').onclick = () => W.ask('Bỏ hết danh sách này?', `${D.rows.length} từ chưa lưu sẽ mất.`, 'Bỏ hết', () => { W.S.drafts = null; W.save(); W.go('/them'); });
    $r('#auto').onclick = async () => {
      if (job) { job = null; return sum(); } const my = job = {}, todo = D.rows.filter(lacks); let i = 0, bad = 0; sum();
      const one = async () => { while (job === my && i < todo.length) { const r = todo[i++], wex = $r('#wex').checked, x = await W.lookup(r.en, wex && !r.ex); if (job !== my) return; if (x) { ['ipa', 'pos', 'vi', 'pic'].forEach(f => { if (!r[f] && x[f]) r[f] = x[f]; }); if (wex) { if (!r.ex && x.ex) { r.ex = x.ex; r.exVi = x.exVi; } else if (r.ex && !r.exVi) { if (x.ex === r.ex) r.exVi = x.exVi; else if (W.S.cfg.online) try { r.exVi = await W.translate(r.ex); } catch (e) { /* để trống */ } } } if (!x.fail || x.fail === 'none') r.tried = 1; if (x.fail === 'net') bad++; else if (x.fail === 'off') { job = null; W.note('Tra mạng đang tắt hoặc mất mạng.', 'no'); } } if (bad >= 6) { job = null; W.note('Từ điển mạng đang bận hoặc hết lượt hôm nay. Bạn tự điền phần còn lại nhé.', 'no'); } const at = D.rows.indexOf(r), li = root.querySelector(`#rv li[data-i="${at}"]`); if (li && !li.contains(document.activeElement)) { const t = document.createElement('ul'); W.put(t, row(r, at)); li.replaceWith(t.firstChild); } if (root.isConnected && $r('#auto')) { sum(); $r('#auto').textContent = job ? `Dừng (${i}/${todo.length})` : $r('#auto').textContent; } } };
      await Promise.all([one(), one()]); if (job === my) job = null; W.save(); if ($r('#rv')) sum();
    };
    $r('#ok').onclick = () => { const st = state(), good = D.rows.filter((_, i) => st[i] === 'ok'), id = needSet(), r = W.addWords(id, good); D.rows = D.rows.filter((_, i) => st[i] === 'miss' || st[i] === 'none').filter(x => x.en); if (!D.rows.length) W.S.drafts = null; W.save(); W.note(`Đã lưu ${r.added.length} từ vào “${W.set(id).name}”`, 'yes', () => { W.delWords(r.added.map(w => w.id)); W.refresh(); }); W.go(D.rows.length ? '/duyet' : '/bo/' + id); };
    list(); if (D.rows.length <= 40 && D.rows.some(r => !r.vi) && W.S.cfg.online && !D.tried) { D.tried = 1; $r('#auto').click(); }
  }, 'sets');
}
