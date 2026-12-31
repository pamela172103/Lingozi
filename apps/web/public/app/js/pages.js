// Các trang: trang chủ, bộ từ, lộ trình, cửa hàng, của tôi, nhận bộ từ qua link.
{
  const { H, ic } = W, $q = (r, s) => r.querySelector(s), vn = n => n.toLocaleString('vi-VN');
  const pctOf = ws => ws.length ? Math.round(ws.filter(W.learned).length / ws.length * 100) : 0;

  // ---------- Dòng một từ, dùng ở mọi danh sách ----------
  W.wordRow = (w, cls = '', sel) => H`<li class="${cls}" data-id="${w.id}">${sel === undefined ? W.sayBtn(w.en) : H`<input type="checkbox" class="ck" ${sel ? 'checked' : ''} aria-label="Chọn ${w.en}">`}<button class="wt" data-open><b lang="en">${w.en}</b>${w.ipa ? H`<i class="ipa">${w.ipa}</i>` : ''}<span>${w.vi}</span></button>${W.lvDots(w.lv)}</li>`;
  W.bindRows = (root, redo) => root.querySelectorAll('.wlist').forEach(l => { l.onclick = e => { const b = e.target.closest('[data-open]'); if (b && b.closest('li').dataset.id) W.openWord(b.closest('li').dataset.id, redo); }; });
  W.openWord = (id, redo) => {
    const w = W.word(id); if (!w) return; const F = [['en', 'Từ tiếng Anh'], ['vi', 'Nghĩa'], ['ipa', 'Phiên âm'], ['ex', 'Câu ví dụ'], ['exVi', 'Dịch câu ví dụ'], ['note', 'Ghi chú'], ['pic', 'Hình (emoji)']];
    const due = !W.seen(w) ? 'Chưa học' : w.due > 9e14 ? 'Không cần ôn nữa' : w.due <= Date.now() ? 'Đến hạn ôn' : 'Ôn lại ngày ' + new Date(w.due).toLocaleDateString('vi-VN');
    W.dialog(w.en, H`<div class="wbig">${w.pic ? H`<i class="pic">${w.pic}</i>` : ''}<div><p class="ipa">${w.ipa} ${W.sayBtn(w.en)}</p><p class="mean">${w.vi}</p><p class="hint">${[W.POS_VI[w.pos], `đúng ${w.ok}, sai ${w.bad}`, due].filter(Boolean).join(', ')}</p></div></div>${w.ex ? H`<p class="exbox"><span lang="en">${w.ex}</span> ${W.sayBtn(w.ex)}<br><em>${w.exVi}</em></p>` : ''}
      <details class="ed" id="ed"><summary>Sửa từ này</summary><form id="ef">${F.map(([k, l]) => H`<label class="fld" for="e-${k}"><span>${l}</span><input id="e-${k}" value="${w[k]}" autocomplete="off"></label>`)}<label class="fld" for="e-pos"><span>Loại từ</span><select id="e-pos"><option value="">Chưa chọn</option>${Object.entries(W.POS_VI).map(([k, v]) => H`<option value="${k}" ${w.pos === k ? 'selected' : ''}>${v}</option>`)}</select></label><button class="btn main wide">Lưu thay đổi</button></form></details>
      <div id="wg"></div><div class="btns"><button class="btn" id="tg">${W.learned(w) ? 'Đánh dấu chưa thuộc' : 'Đánh dấu đã thuộc'}</button><button class="btn quiet" id="dl">Xóa từ</button></div>`, d => {
      W.linkGrammar($q(d, '#wg'), w); const after = () => { d.close(); (redo || W.refresh)(); };
      $q(d, '#ef').onsubmit = e => { e.preventDefault(); const p = {}; [...F.map(f => f[0]), 'pos'].forEach(k => { p[k] = $q(d, '#e-' + k).value; }); if (!p.en.trim() || !p.vi.trim()) return W.note('Cần có cả từ và nghĩa.', 'no'); const t = W.has(w.set, p.en); if (t && t.id !== id) return W.note('Bộ này đã có từ đó.', 'no'); W.updateWord(id, p); W.note('Đã lưu thay đổi', 'yes'); after(); };
      $q(d, '#tg').onclick = () => { W.setLevel(w, W.learned(w) ? 0 : 3); W.save(); after(); };
      $q(d, '#dl').onclick = () => { const g = W.delWords([id]); W.note(`Đã xóa “${w.en}”`, '', () => { W.restoreWords(g); W.refresh(); }); after(); };
    });
  };
  W.editSet = (s, fn) => W.dialog(s ? 'Sửa bộ từ' : 'Tạo bộ từ mới', H`<form id="sf">${W.field('s-n', 'Tên bộ từ', s ? s.name : '', 'maxlength=60 required')}${W.field('s-f', 'Thư mục (không bắt buộc)', s ? s.folder : '', 'maxlength=40 list=fl')}<datalist id="fl">${W.folders().map(f => H`<option value="${f}">`)}</datalist><button class="btn main wide">${s ? 'Lưu' : 'Tạo bộ từ'}</button></form>`, d => {
    $q(d, '#s-n').focus(); $q(d, '#sf').onsubmit = e => { e.preventDefault(); const name = $q(d, '#s-n').value.trim(), folder = $q(d, '#s-f').value.trim(); if (!name) return; if (s) { s.name = name; s.folder = folder; W.save(); } else s = W.addSet(name, { folder }); d.close(); fn ? fn(s) : W.refresh(); };
  });

  // ---------- Trang chủ ----------
  W.route(/^\/$/, root => {
    const S = W.S, n = S.words.length, due = W.dueWords().length, fresh = W.newWords().length, T = W.today(), goal = S.cfg.goal, days = [...Array(7).keys()].map(i => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return [d, S.days[W.dayKey(d)]]; });
    const next = due ? ['#/on', `Ôn ${due} từ đến hạn`, 'Ôn đúng lúc sắp quên thì nhớ lâu nhất.'] : W.dueGrammar().length ? ['#/nguphap', `Ôn ${W.dueGrammar().length} cấu trúc đến hạn`, 'Ngữ pháp cũng ôn theo lịch như từ vựng.'] : fresh ? ['#/on', `Học ${Math.min(10, fresh)} từ mới`, `Bạn còn ${fresh} từ chưa học lần nào.`] : n ? ['#/luyen', 'Chơi một lượt', 'Hôm nay không có từ nào đến hạn.'] : ['#/lotrinh', 'Chọn một chủ đề', 'Chưa có từ nào? Lấy sẵn 16 từ rồi học luôn.'];
    const sets = [...S.sets].map(s => [s, W.wordsOf(s.id)]).filter(x => x[1].length).sort((a, b) => Math.max(...b[1].map(w => w.last || w.created)) - Math.max(...a[1].map(w => w.last || w.created))).slice(0, 4);
    W.put(root, H`<section class="hero"><div class="hin"><form id="qa"><h1><label for="qi">Hôm nay gặp từ nào mới?</label></h1><div class="qrow"><input id="qi" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" placeholder="Gõ từ tiếng Anh"><button class="btn dark">Thêm</button></div><p>Web tự tìm nghĩa, phiên âm và câu ví dụ. <a href="#/them?cach=dan">Dán cả danh sách</a> hoặc <a href="#/them?cach=anh">chụp trang sách</a> cũng được.</p></form>
      <div class="tiles3" aria-hidden="true">${(n >= 5 ? shuffle([...S.words]).slice(0, 5) : [{ en: 'borrow', vi: 'mượn' }, { en: 'island', vi: 'hòn đảo' }, { en: 'although', vi: 'mặc dù' }, { en: 'proud', vi: 'tự hào' }, { en: 'receipt', vi: 'biên lai' }]).map(w => H`<div><b>${w.en}</b><span>${w.vi}</span></div>`)}</div></div></section>
      <section class="page"><div class="today"><a class="nextup" href="${next[0]}"><b>${next[1]}</b><span>${next[2]}</span></a><div class="goal"><div class="ring2" style="--p:${Math.min(100, T.n / goal * 100)}"><b>${T.n}</b></div><p><b>${T.n >= goal ? 'Đã đạt mục tiêu hôm nay' : `Còn ${goal - T.n} câu nữa là đạt mục tiêu`}</b><span>Mỗi ngày ${goal} câu</span></p></div></div>
      <div class="wk">${days.map(([d, x], i) => H`<div class="${x && x.s ? 'on' : x && x.f ? 'ice' : ''} ${i === 6 ? 'now' : ''}"><span>${d.getDay() ? 'T' + (d.getDay() + 1) : 'CN'}</span><i>${x && x.s ? ic('fire') : x && x.f ? '❄' : ''}</i></div>`)}<p><b>${W.streak()}</b> ngày liền</p></div>
      <dl class="figs"><div><dt>Tổng từ</dt><dd>${vn(n)}</dd></div><div><dt>Đã thuộc</dt><dd>${vn(S.words.filter(W.learned).length)}</dd></div><div><dt>Tiến độ</dt><dd>${pctOf(S.words)}%</dd></div><div><dt>Đến hạn ôn</dt><dd>${vn(due)}</dd></div></dl>
      ${sets.length ? H`<div class="sech"><h2>Học tiếp</h2><a href="#/bo">Tất cả bộ từ</a></div><div class="sgrid">${sets.map(x => card(...x))}</div>` : ''}
      <div class="sech"><h2>Chơi mà học</h2><a href="#/luyen">Tất cả game</a></div><div class="ggrid">${(n >= 4 ? ['quiz', 'meteor', 'bird', 'duel'].map(W.game) : W.OLD.slice(0, 4)).map(W.gameCard)}</div></section>`);
    W.bindGames(root); $q(root, '#qa').onsubmit = e => { e.preventDefault(); const v = $q(root, '#qi').value.trim(); W.go('/them' + (v ? '?tu=' + encodeURIComponent(v) : '')); };
  }, 'home');
  const card = (s, ws) => { const p = pctOf(ws), d = ws.filter(W.isDue).length; return H`<a class="scard" href="#/bo/${s.id}" style="--c:${s.color}"><b>${s.name}</b><span>${ws.length} từ${d ? `, ${d} đến hạn` : ''}</span><i class="pbar"><u style="width:${p}%"></u></i><em>${p}% đã thuộc</em></a>`; };

  // ---------- Bộ từ ----------
  let fold = null;
  W.route(/^\/bo$/, root => {
    const fs = W.folders(); if (fold && !fs.includes(fold)) fold = null; const list = W.S.sets.filter(s => !fold || s.folder === fold).map(s => [s, W.wordsOf(s.id)]).reverse();
    W.put(root, H`<section class="page"><div class="phead"><h1>Bộ từ của bạn</h1><div class="btns"><a class="btn main" href="#/them">${ic('plus')} Thêm từ</a><button class="btn" id="ns">Tạo bộ mới</button><button class="btn" id="nf">Tạo thư mục</button></div></div><a class="btn" href="#/tu">Tất cả từ (${W.S.words.length})</a>
      ${W.S.words.length ? H`<label class="search">${ic('find')}<input id="fq" placeholder="Tìm trong tất cả bộ từ" aria-label="Tìm từ"></label><ul class="wlist" id="fr"></ul>` : ''}${fs.length ? W.pickRow('f', [['', 'Tất cả'], ...fs.map(f => [f, f])], fold || '') : ''}
      ${list.length ? H`<div class="sgrid">${list.map(x => card(...x))}</div>` : H`<div class="emptybox"><b>${fold ? 'Thư mục chưa có bộ từ nào' : 'Chưa có bộ từ nào'}</b><p>Gõ từ đầu tiên của bạn, hoặc lấy một chủ đề có sẵn trong lộ trình.</p><div class="btns"><a class="btn main" href="#/them">Thêm từ mới</a><a class="btn" href="#/lotrinh">Xem lộ trình</a></div></div>`}</section>`);
    $q(root, '#nf').onclick = () => W.dialog('Tạo thư mục', H`<form id="folder-form">${W.field('folder-name', 'Tên thư mục', '', 'maxlength=40 required')}<fieldset><legend>Bộ từ trong thư mục</legend>${W.S.sets.length ? W.S.sets.map(s => H`<label class="fld"><span><input type="checkbox" name="folder-set" value="${s.id}"> ${s.name}${s.folder ? H` (${s.folder})` : ''}</span></label>`) : H`<p>Bạn có thể thêm bộ từ vào thư mục sau.</p>`}</fieldset><button class="btn main wide">Tạo thư mục</button></form>`, d => {
      $q(d, '#folder-name').focus();
      $q(d, '#folder-form').onsubmit = e => {
        e.preventDefault();
        const input = $q(d, '#folder-name'), name = input.value.trim();
        input.setCustomValidity(!name ? 'Vui lòng nhập tên thư mục.' : W.folders().some(f => W.plain(f) === W.plain(name)) ? 'Tên thư mục đã tồn tại.' : '');
        if (!input.reportValidity()) return;
        W.S.folders = [...(Array.isArray(W.S.folders) ? W.S.folders : []), name];
        d.querySelectorAll('[name="folder-set"]:checked').forEach(c => { const set = W.set(c.value); if (set) set.folder = name; });
        W.save(); fold = name; d.close(); W.refresh();
      };
      $q(d, '#folder-name').oninput = e => e.target.setCustomValidity('');
    });
    $q(root, '#ns').onclick = () => W.editSet(null, s => { if (fold && !s.folder) { s.folder = fold; W.save(); } W.go('/bo/' + s.id); }); W.bindPick(root, (k, v) => { fold = v || null; W.go('/bo'); });
    const f = $q(root, '#fq'); if (f) f.oninput = () => { const k = W.plain(f.value); W.put($q(root, '#fr'), H`${k ? W.S.words.filter(w => W.plain(w.en).includes(k) || W.plain(w.vi).includes(k)).slice(0, 30).map(w => W.wordRow(w)) : ''}`); W.bindRows(root); };
  }, 'sets');

  W.route(/^\/tu$/, root => {
    let limit = 100;
    W.put(root, H`<section class="page"><div class="phead"><div><a class="up" href="#/bo">${ic('back')} Bộ từ</a><h1>Tất cả từ</h1><p>${W.S.words.length} từ trong ${W.S.sets.length} bộ từ</p></div><a class="btn main" href="#/them">${ic('plus')} Thêm từ</a></div><label class="search">${ic('find')}<input id="all-query" aria-label="Tìm trong tất cả từ" placeholder="Tìm từ hoặc nghĩa"></label><ul class="wlist" id="all-words"></ul><button class="btn wide" id="all-more">Hiện thêm</button></section>`);
    const draw = () => {
      const query = W.plain($q(root, '#all-query').value);
      const words = W.S.words.filter(w => !query || W.plain(w.en).includes(query) || W.plain(w.vi).includes(query)).slice().sort((a, b) => a.en.localeCompare(b.en));
      W.put($q(root, '#all-words'), words.length ? H`${words.slice(0, limit).map(w => H`<li data-id="${w.id}">${W.sayBtn(w.en)}<button class="wt" data-open><b lang="en">${w.en}</b><span>${w.vi}</span><small>${W.set(w.set)?.name || ''}</small></button>${W.lvDots(w.lv)}</li>`)}` : H`<li class="none">${W.S.words.length ? 'Không có từ nào khớp.' : 'Bạn chưa có từ nào. Bấm “Thêm từ” để bắt đầu.'}</li>`);
      $q(root, '#all-more').hidden = words.length <= limit;
      W.bindRows(root, draw);
    };
    $q(root, '#all-query').oninput = () => { limit = 100; draw(); };
    $q(root, '#all-more').onclick = () => { limit += 100; draw(); };
    draw();
  }, 'sets');

  const view = { q: '', f: 'all', sort: 'new' };
  W.route(/^\/bo\/([\w-]+)$/, (root, [id]) => {
    const s = W.set(id); if (!s) return W.put(root, H`<section class="page"><h1>Không tìm thấy bộ từ này</h1><div class="btns"><a class="btn main" href="#/bo">Về danh sách</a></div></section>`);
    let sel = null, lim = 100; const all = () => W.wordsOf(id);
    W.put(root, H`<section class="page"><div class="phead"><div><a class="up" href="#/bo">${ic('back')} Bộ từ</a><h1>${s.name}</h1><p id="ss"></p></div><div class="btns"><a class="btn main" href="#/luyen?bo=${id}">${ic('play')} Luyện</a><a class="btn" href="#/them?bo=${id}">${ic('plus')} Thêm từ</a><button class="btn" id="mo" aria-label="Thêm tùy chọn">${ic('more')}</button></div></div>
      <div class="lbar"><label class="search">${ic('find')}<input id="lq" value="${view.q}" placeholder="Tìm từ hoặc nghĩa" aria-label="Tìm trong bộ"></label><button class="btn small" id="sm">Chọn nhiều</button></div>${W.pickRow('f', [['all', 'Tất cả'], ['new', 'Chưa học'], ['todo', 'Chưa thuộc'], ['done', 'Đã thuộc'], ['due', 'Đến hạn']], view.f)}<ul class="wlist" id="ls"></ul><button class="btn wide" id="mr">Hiện thêm</button><div class="btns sticky" id="bulk" hidden></div></section>`);
    const rows = () => { const k = W.plain(view.q), l = all().filter(w => (!k || W.plain(w.en).includes(k) || W.plain(w.vi).includes(k)) && ({ all: 1, new: !W.seen(w), todo: !W.learned(w), done: W.learned(w), due: W.isDue(w) })[view.f]); return view.sort === 'az' ? l.sort((a, b) => a.en.localeCompare(b.en)) : view.sort === 'hard' ? l.sort((a, b) => b.bad - a.bad) : l.reverse(); };
    const draw = () => {
      if (!root.isConnected || !$q(root, '#ls')) return; const l = rows(), a = all(); $q(root, '#ss').textContent = `${a.length} từ, ${pctOf(a)}% đã thuộc${s.folder ? `, thư mục ${s.folder}` : ''}`; W.put($q(root, '#ls'), l.length ? H`${l.slice(0, lim).map(w => W.wordRow(w, '', sel ? sel.has(w.id) : undefined))}` : H`<li class="none">${a.length ? 'Không có từ nào khớp.' : 'Bộ này chưa có từ nào. Bấm “Thêm từ” để bắt đầu.'}</li>`); $q(root, '#mr').hidden = l.length <= lim;
      const b = $q(root, '#bulk'); b.hidden = !sel; $q(root, '#sm').textContent = sel ? 'Xong' : 'Chọn nhiều'; if (sel) { W.put(b, H`<button class="btn small" data-b="all">${sel.size && sel.size === l.length ? 'Bỏ chọn' : 'Chọn hết'}</button><span>${sel.size} từ</span><button class="btn small" data-b="play">Luyện</button><button class="btn small" data-b="yes">Đã thuộc</button><button class="btn small" data-b="no">Chưa thuộc</button><button class="btn small" data-b="move">Chuyển bộ</button><button class="btn small red" data-b="del">Xóa</button>`); b.querySelectorAll('[data-b]').forEach(x => { if (x.dataset.b !== 'all') x.disabled = !sel.size; }); }
    };
    $q(root, '#ls').onclick = e => { const li = e.target.closest('li[data-id]'); if (!li) return; if (sel) { if (e.target.closest('.say')) return; const i = li.dataset.id; sel.has(i) ? sel.delete(i) : sel.add(i); return draw(); } if (e.target.closest('[data-open]')) W.openWord(li.dataset.id, draw); };
    $q(root, '#lq').oninput = e => { view.q = e.target.value; lim = 100; draw(); }; W.bindPick(root, (k, v) => { view.f = v; draw(); }); $q(root, '#mr').onclick = () => { lim += 200; draw(); }; $q(root, '#sm').onclick = () => { sel = sel ? null : new Set(); draw(); }; W.onLeave(() => { view.q = ''; view.f = 'all'; });
    $q(root, '#bulk').onclick = e => {
      const b = e.target.closest('[data-b]'); if (!b) return; const ids = [...sel], ws = ids.map(W.word).filter(Boolean), k = b.dataset.b;
      if (k === 'all') { const l = rows(); sel = sel.size === l.length ? new Set() : new Set(l.map(w => w.id)); } if (k === 'yes' || k === 'no') { ws.forEach(w => W.setLevel(w, k === 'yes' ? Math.max(3, w.lv) : 0)); W.save(); sel = new Set(); W.note(`Đã cập nhật ${ws.length} từ`, 'yes'); }
      if (k === 'del') { const g = W.delWords(ids); sel = new Set(); W.note(`Đã xóa ${g.length} từ`, '', () => { W.restoreWords(g); draw(); }); } if (k === 'play') { const c = W.S.cfg; return W.launch('mix', shuffle(ws).slice(0, 200), { again: true }), c; }
      if (k === 'move') { const o = W.S.sets.filter(x => x.id !== id); if (!o.length) return W.note('Bạn chưa có bộ nào khác.', 'no'); return void W.dialog('Chuyển sang bộ nào?', H`<div class="olist">${o.map(x => H`<button data-t="${x.id}"><b>${x.name}</b><span>${W.wordsOf(x.id).length} từ</span></button>`)}</div>`, d => d.querySelectorAll('[data-t]').forEach(t => { t.onclick = () => { const n = W.moveWords(ids, t.dataset.t); d.close(); sel = new Set(); W.note(`Đã chuyển ${n} từ${n < ids.length ? `, ${ids.length - n} từ trùng giữ lại` : ''}`, 'yes'); draw(); }; })); } draw();
    };
    $q(root, '#mo').onclick = () => W.dialog(s.name, H`<div class="olist"><button data-m="edit"><b>Sửa tên, thư mục</b></button><button data-m="sort"><b>Sắp xếp</b><span>${{ new: 'Mới thêm trước', az: 'Theo A đến Z', hard: 'Hay sai trước' }[view.sort]}</span></button><button data-m="share"><b>Chia sẻ bằng link</b><span>Người nhận mở link là chép được bộ từ</span></button><button data-m="csv"><b>Tải về Excel (CSV)</b></button><button data-m="wall"><b>Tạo hình nền điện thoại</b><span>Có từ vựng để nhìn mỗi ngày</span></button><button data-m="print"><b>In danh sách</b></button><button data-m="del"><b>Xóa bộ từ</b></button></div>`, d => d.querySelectorAll('[data-m]').forEach(b => { b.onclick = async () => {
      const k = b.dataset.m; if (k === 'sort') { view.sort = { new: 'az', az: 'hard', hard: 'new' }[view.sort]; $q(b, 'span').textContent = { new: 'Mới thêm trước', az: 'Theo A đến Z', hard: 'Hay sai trước' }[view.sort]; return draw(); } d.close(); const a = all(); if (/share|csv|wall|print/.test(k) && !a.length) return W.note('Bộ này chưa có từ nào.', 'no');
      if (k === 'edit') W.editSet(s); if (k === 'csv') W.download(W.fileName(s.name) + '.csv', W.toCsv(a), 'text/csv'); if (k === 'share') share(s); if (k === 'wall') wall(a); if (k === 'print') printSet(s, a);
      if (k === 'del') W.ask(`Xóa bộ “${s.name}”?`, `${a.length} từ và quá trình học của bộ này sẽ mất, không lấy lại được.`, 'Xóa bộ từ', () => { W.delSet(id); W.go('/bo'); }); }; })); draw();
  }, 'sets');
  const share = async s => { try { const u = await W.shareLink(s); if (u.length > 30000) return W.note('Bộ này quá lớn để gửi bằng link. Hãy tải về CSV rồi gửi file.', 'no'); W.dialog('Chia sẻ bộ từ', H`<p>Link chứa sẵn cả bộ từ. Ai mở link cũng xem và chép được, nên đừng để thông tin riêng trong ghi chú.</p><label class="fld" for="shu"><span>Link</span><input id="shu" readonly value="${u}"></label><div class="btns"><button class="btn main" id="cp">Chép link</button>${navigator.share ? H`<button class="btn" id="sh">Gửi qua ứng dụng</button>` : ''}</div>`, d => { $q(d, '#cp').onclick = async () => { try { await navigator.clipboard.writeText(u); } catch (e) { $q(d, '#shu').select(); document.execCommand('copy'); } W.note('Đã chép link', 'yes'); d.close(); }; if ($q(d, '#sh')) $q(d, '#sh').onclick = () => navigator.share({ title: s.name, url: u }).catch(() => {}); }); } catch (e) { W.note('Trình duyệt này chưa tạo được link.', 'no'); } };
  const printSet = (s, a) => { const p = document.getElementById('w-print'); W.put(p, H`<h1>${s.name}</h1><table>${a.map(w => H`<tr><td><b>${w.en}</b></td><td>${w.ipa}</td><td>${w.vi}</td><td>${w.ex}</td></tr>`)}</table>`); setTimeout(print, 60); };
  const wall = ws => {
    let n = 7, dark = false, pick = shuffle([...ws]); const draw = c => { const g = c.getContext('2d'), t = W.THEMES.find(x => x[0] === W.S.theme) || W.THEMES[0], l = pick.slice(0, n), top = 760, h = Math.min(200, 1300 / l.length); c.width = 1080; c.height = 2340; g.fillStyle = dark ? '#1b1226' : t[2]; g.fillRect(0, 0, 1080, 2340); l.forEach((w, i) => { const y = top + i * h; g.fillStyle = dark ? '#2f2140' : '#ffffff'; g.beginPath(); g.roundRect(80, y, 920, h - 22, 34); g.fill(); g.fillStyle = dark ? '#fff' : '#2d1b3d'; g.textBaseline = 'middle'; const m = y + (h - 22) / 2, fit = (s, x, w0, f, wt, al) => { g.textAlign = al; do { g.font = `${wt} ${f}px "Baloo 2",sans-serif`; f -= 2; } while (g.measureText(s).width > w0 && f > 20); g.fillText(s, x, m + 4); }; fit(w.en, 124, 430, 58, 800, 'left'); fit(w.vi, 956, 380, 42, 600, 'right'); }); };
    W.dialog('Hình nền từ vựng', H`<canvas id="wc" class="wc"></canvas>${W.pickRow('n', [[3, '3 từ'], [5, '5'], [7, '7'], [10, '10']], 7)}${W.pickRow('d', [['0', 'Nền màu'], ['1', 'Nền tối']], '0')}<div class="btns"><button class="btn main" id="wd">Tải ảnh</button><button class="btn" id="wr">Đổi từ khác</button></div>`, d => { const c = $q(d, '#wc'); draw(c); W.bindPick(d, (k, v) => { if (k === 'n') n = +v; else dark = v === '1'; draw(c); }); $q(d, '#wr').onclick = () => { shuffle(pick); draw(c); }; $q(d, '#wd').onclick = () => c.toBlob(b => W.download('hinh-nen-tu-vung.png', b)); });
  };
  W.route(/^\/nhan$/, async (root, _, q) => {
    W.put(root, H`<section class="page"><h1>Đang mở bộ từ…</h1></section>`); let d; try { d = await W.openShare(q.get('d') || ''); } catch (e) { return W.put(root, H`<section class="page"><h1>Link này bị thiếu hoặc hỏng</h1><p>Hãy nhờ người gửi chép lại link.</p><div class="btns"><a class="btn main" href="#/">Về trang chủ</a></div></section>`); }
    W.put(root, H`<section class="page"><div class="phead"><div><h1>${d.name}</h1><p>Có người gửi cho bạn ${d.words.length} từ</p></div><div class="btns"><button class="btn main" id="tk">Chép vào bộ từ của tôi</button></div></div><ul class="wlist">${d.words.slice(0, 200).map(w => H`<li>${W.sayBtn(w.en)}<div class="wt"><b>${w.en}</b><i class="ipa">${w.ipa}</i><span>${w.vi}</span></div></li>`)}</ul></section>`);
    $q(root, '#tk').onclick = () => { const s = W.addSet(d.name), r = W.addWords(s.id, d.words); W.note(`Đã chép ${r.added.length} từ`, 'yes'); W.go('/bo/' + s.id); };
  }, 'sets');

  // ---------- Lộ trình ----------
  const topicSet = t => W.S.sets.find(s => s.topic === t.id), stateOf = t => { const s = topicSet(t); if (!s) return [0, 'Chưa học', null]; const ws = W.wordsOf(s.id), p = pctOf(ws); return [p, p >= 100 ? 'Hoàn thành' : p >= 80 ? 'Cần ôn thêm' : 'Đang học', s]; };
  W.startTopic = t => { let s = topicSet(t); if (!s) { s = W.addSet(t.name, { topic: t.id, folder: 'Lộ trình' }); W.addWords(s.id, t.words); } return s; };
  W.route(/^\/lotrinh$/, root => {
    const st = TOPICS.map(t => [t, ...stateOf(t)]), nx = st.find(x => x[3] && x[1] < 80) || st.find(x => x[1] < 80) || st.find(x => x[1] < 100), NAME = { A1: 'Mới bắt đầu', A2: 'Cơ bản', B1: 'Trung cấp', B2: 'Khá, đi làm và đi thi' };
    W.put(root, H`<section class="page"><h1>Lộ trình</h1>${nx ? H`<button class="nextup wide" id="nx"><b>${nx[3] ? 'Học tiếp' : 'Bắt đầu'}: ${nx[0].name}</b><span>${nx[0].level}, ${nx[0].words.length} từ${nx[3] ? `, đã thuộc ${nx[1]}%` : ''}</span></button>` : ''}
      ${['A1', 'A2', 'B1', 'B2'].map(l => H`<h2>${l}: ${NAME[l]}</h2><ol class="path">${st.filter(x => x[0].level === l).map(([t, p, n, s]) => H`<li class="${p >= 100 ? 'full' : s ? 'go' : ''}"><button data-t="${t.id}"><i style="--p:${p}">${p >= 100 ? ic('check') : t.words.map(w => w.pic).find(Boolean) || ''}</i><b>${t.name}</b><span>${n}${s ? `, ${p}%` : ''}</span></button></li>`)}</ol>`)}<p class="hint">Bấm vào một chủ đề để xem từ. Khi bắt đầu, 16 từ của chủ đề được chép vào bộ từ của bạn nên chơi được mọi game.</p></section>`);
    const open = t => { const [p, , s] = stateOf(t); W.dialog(t.name, H`<p class="hint">${t.level}, ${t.words.length} từ${s ? `, đã thuộc ${p}%` : ''}</p><ul class="wlist">${t.words.map(w => H`<li>${W.sayBtn(w.en)}<div class="wt"><b>${w.en}</b><i class="ipa">${w.ipa}</i><span>${w.vi}</span></div></li>`)}</ul><div class="btns sticky"><button class="btn main" id="gt">${s ? 'Luyện tiếp' : 'Bắt đầu học'}</button>${s ? H`<a class="btn" href="#/bo/${s.id}">Mở bộ từ</a>` : ''}</div>`, d => { $q(d, '#gt').onclick = () => { d.close(); learn(t); }; }); };
    // Lần đầu lật thẻ để làm quen, sau đó trộn nhiều kiểu hỏi
    const learn = t => { const s = W.startTopic(t), ws = W.wordsOf(s.id), todo = ws.filter(w => !W.learned(w)); W.launch(ws.some(W.seen) ? 'mix' : 'card', shuffle(todo.length ? todo : ws)); };
    root.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => open(TOPICS.find(t => t.id === b.dataset.t)); }); if (nx) $q(root, '#nx').onclick = () => learn(nx[0]);
  }, 'road');

  // ---------- Cửa hàng ----------
  const AV = [['🙂', 0], ['🐱', 100], ['🐶', 100], ['🦊', 150], ['🐼', 150], ['🐸', 150], ['🦉', 200], ['🐯', 200], ['🐙', 250], ['🦄', 400], ['🐲', 600], ['🤖', 600], ['👑', 1000], ['🚀', 1000]];
  W.route(/^\/cuahang$/, root => {
    const S = W.S, buy = (id, price, name, fn) => { if (S.coins < price) return W.note(`Còn thiếu ${price - S.coins} xu. Trả lời đúng để kiếm thêm.`, 'no'); W.ask(`Mua ${name}?`, `Giá ${price} xu, bạn đang có ${vn(S.coins)} xu.`, 'Mua', () => { S.coins -= price; if (id) S.owned.push(id); fn(); W.save(); sfx.win(); W.refresh(); }, false); };
    W.put(root, H`<section class="page"><div class="phead"><h1>Cửa hàng</h1><p class="wallet"><b>${vn(S.coins)}</b> xu</p></div><p class="hint">Trả lời đúng được 10 xu, dùng gợi ý thì ít hơn, đúng liền nhiều câu được thưởng thêm. Mỗi ngày nhận tối đa 400 xu.</p>
      <h2>Màu giao diện</h2><div class="shopg">${W.THEMES.map(([id, n, c, o, p]) => H`<button class="theme" data-th="${id}" style="--c:${c};--o:${o}" aria-pressed="${String(S.theme === id)}"><b>${n}</b><span>${S.theme === id ? 'Đang dùng' : S.owned.includes(id) ? 'Dùng' : p + ' xu'}</span></button>`)}</div>
      <h2>Hình đại diện</h2><div class="avs">${AV.map(([e, p]) => H`<button data-av="${e}" data-p="${p}" aria-pressed="${String(S.avatar === e)}" aria-label="Hình ${e}"><i>${e}</i><span>${S.avatar === e ? 'Đang dùng' : S.owned.includes('av-' + e) ? 'Dùng' : p + ' xu'}</span></button>`)}</div>
      <h2>Giữ chuỗi ngày</h2><div class="ice"><div><b>Đóng băng chuỗi</b><span>Lỡ nghỉ một ngày thì chuỗi vẫn còn, tự dùng khi cần. Bạn đang có ${S.freeze}/3.</span></div><button class="btn main" id="fz" ${S.freeze >= 3 ? 'disabled' : ''}>200 xu</button></div></section>`);
    root.querySelectorAll('[data-th]').forEach(b => { b.onclick = () => { const t = W.THEMES.find(x => x[0] === b.dataset.th), use = () => { S.theme = t[0]; }; if (S.owned.includes(t[0])) { use(); W.save(); W.refresh(); } else buy(t[0], t[4], 'màu ' + t[1], use); }; });
    root.querySelectorAll('[data-av]').forEach(b => { b.onclick = () => { const e = b.dataset.av, use = () => { S.avatar = e; }; if (S.owned.includes('av-' + e)) { use(); W.save(); W.refresh(); } else buy('av-' + e, +b.dataset.p, 'hình ' + e, use); }; }); $q(root, '#fz').onclick = () => buy('', 200, 'một lần đóng băng', () => { S.freeze++; });
  }, 'shop');

  // ---------- Của tôi ----------
  W.route(/^\/toi$/, root => {
    const S = W.S, c = S.cfg, cells = [], d = new Date(); d.setDate(d.getDate() - 7 * 17 - ((d.getDay() + 6) % 7)); while (d <= new Date()) { const k = W.dayKey(d), n = (S.days[k] || {}).n || 0; cells.push([k, n, n > 60 ? 4 : n > 30 ? 3 : n > 10 ? 2 : n ? 1 : 0]); d.setDate(d.getDate() + 1); }
    const H0 = S.history, sum = H0.reduce((a, h) => [a[0] + h.n, a[1] + h.ok, a[2] + h.c, Math.max(a[3], h.c)], [0, 0, 0, 0]), name = id => id === 'srs' ? 'Ôn tập' : id === 'grammar' ? 'Ngữ pháp' : id === 'fix' ? 'Luyện lại lỗi sai' : (W.game(id) || W.OLD.find(o => o.id === 'old-' + id) || { name: id }).name, hard = [...S.words].filter(w => w.bad > 0 && !W.learned(w)).sort((a, b) => b.bad - a.bad).slice(0, 8);
    const sw = (k, l, sub) => H`<label class="sw" for="c-${k}"><span><b>${l}</b><em>${sub}</em></span><input type="checkbox" id="c-${k}" ${c[k] ? 'checked' : ''}></label>`;
    W.put(root, H`<section class="page"><div class="mehead"><i>${S.avatar}</i><div><h1>${S.name || 'Bạn'}</h1><p>${W.streak()} ngày liền, ${vn(S.coins)} xu</p></div><button class="btn small" id="nm">Đổi tên</button></div>
      <dl class="figs"><div><dt>Lượt luyện</dt><dd>${vn(H0.length)}</dd></div><div><dt>Tỉ lệ đúng</dt><dd>${sum[0] ? Math.round(sum[1] / sum[0] * 100) : 0}%</dd></div><div><dt>Xu từ luyện tập</dt><dd>${vn(sum[2])}</dd></div><div><dt>Lượt nhiều xu nhất</dt><dd>${vn(sum[3])}</dd></div></dl>
      <h2>Lịch học</h2><div class="cal" role="img" aria-label="Số câu trả lời mỗi ngày trong 18 tuần">${cells.map(([k, n, l]) => H`<i class="l${l}" title="${k}: ${n} câu"></i>`)}</div>
      ${hard.length ? H`<div class="sech"><h2>Từ hay sai</h2><button class="lk" id="hp">Luyện các từ này</button></div><ul class="wlist">${hard.map(w => W.wordRow(w, 'miss'))}</ul>` : ''}
      ${H0.length ? H`<h2>Lượt gần đây</h2><ul class="hist">${H0.slice(0, 8).map(h => H`<li><b>${name(h.game)}</b><span>đúng ${h.ok}/${h.n}, ${h.c} xu</span><em>${new Date(h.t).toLocaleString('vi-VN', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}</em></li>`)}</ul>` : ''}
      <h2>Cài đặt học</h2><div class="set"><div class="srow"><span>Mục tiêu mỗi ngày</span>${W.pickRow('goal', [[10, '10 câu'], [20, '20'], [50, '50'], [100, '100']], c.goal)}</div><div class="srow"><span>Thời gian mỗi câu</span>${W.pickRow('secs', [[0, 'Không giới hạn'], [15, '15 giây'], [30, '30'], [60, '60']], c.secs)}</div><div class="srow"><span>Tự sang câu sau</span>${W.pickRow('next', [[0, 'Tắt'], [2, '2 giây'], [4, '4'], [8, '8']], c.next)}</div><div class="srow"><span>Giọng đọc, phiên âm</span>${W.accentRow()}</div><div class="srow"><span>Tốc độ đọc</span>${W.pickRow('rate', [[0.7, 'Chậm'], [0.9, 'Vừa'], [1.1, 'Nhanh']], c.rate)}</div><div class="srow"><span>Sáng, tối</span>${W.pickRow('dark', [['auto', 'Theo máy'], ['light', 'Sáng'], ['dark', 'Tối']], c.dark)}</div>
      <label class="sw" for="c-snd"><span><b>Âm thanh trò chơi</b><em>Tiếng đúng, sai, thắng</em></span><input type="checkbox" id="c-snd" ${save.sound ? 'checked' : ''}></label>${sw('online', 'Tự tra từ trên mạng', 'Từ bạn nhập được gửi tới từ điển của Lingozi (Langle, Scandict), dictionaryapi.dev và mymemory.translated.net để lấy phiên âm, nghĩa và câu dịch. Từ nào các nguồn đó không có thì hỏi thêm nghĩa, ví dụ người học khác đã lưu. Tắt đi thì chỉ dùng kho từ có sẵn.')}</div>
      <h2>Dữ liệu</h2><p class="hint">Bộ từ, tiến độ và ngữ pháp được lưu trong tài khoản của bạn, đăng nhập ở máy nào cũng thấy. File sao lưu chứa bộ từ, tiến độ và sổ lỗi sai, không gồm nội dung ngữ pháp; bản sao lưu từ web cũ cũng khôi phục được ở đây.</p><div class="btns"><button class="btn main" id="bk">Sao lưu ra file</button><label class="btn" for="rs">Khôi phục từ file</label><input id="rs" type="file" accept=".json,application/json" class="vh"><button class="btn quiet" id="wipe">Xóa hết dữ liệu</button></div><h2>Tài khoản</h2><p class="hint">Đang đăng nhập bằng ${W.email()}</p><div class="btns"><button class="btn" id="pw">Mật khẩu</button><button class="btn" id="lo">Đăng xuất</button></div></section>`);
    $q(root, '#lo').onclick = () => W.logout(); $q(root, '#pw').onclick = () => W.password();
    W.bindRows(root); W.bindPick(root, (k, v) => { if (k === 'accent') return W.setAccent(v); c[k] = isNaN(v) ? v : +v; W.save(); W.look(); if (k === 'rate') W.speak('Nice to meet you'); });
    $q(root, '#c-online').onchange = e => { c.online = e.target.checked; W.save(); }; $q(root, '#c-snd').onchange = e => { save.sound = e.target.checked; persist(); };
    if ($q(root, '#hp')) $q(root, '#hp').onclick = () => W.launch('mix', hard, { again: true });
    $q(root, '#nm').onclick = () => W.dialog('Tên của bạn', H`<form id="nf">${W.field('nn', 'Tên hiển thị', S.name, 'maxlength=30')}<button class="btn main wide">Lưu</button></form>`, x => { $q(x, '#nf').onsubmit = e => { e.preventDefault(); S.name = $q(x, '#nn').value.trim(); W.save(); x.close(); W.refresh(); }; });
    $q(root, '#bk').onclick = () => { const o = { ...S, cache: {} }; W.download(`sao-luu-tu-vung-${W.dayKey()}.json`, JSON.stringify(o), 'application/json'); };
    $q(root, '#rs').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const o = JSON.parse(await f.text()); if (o.v !== 1 || !Array.isArray(o.sets) || !Array.isArray(o.words) || o.words.some(w => typeof w.en !== 'string' || typeof w.id !== 'string') || o.sets.some(s => typeof s.id !== 'string' || !/^[\w-]+$/.test(s.id))) throw 0; W.ask('Khôi phục từ file này?', `File có ${o.sets.length} bộ, ${o.words.length} từ. Dữ liệu hiện tại (${S.words.length} từ) sẽ bị thay thế.`, 'Khôi phục', () => { W.replaceAll(o); W.note('Đã khôi phục', 'yes'); W.refresh(); }); } catch (x) { W.note('Đây không phải file sao lưu của web này.', 'no'); } };
    $q(root, '#wipe').onclick = () => W.ask('Xóa hết dữ liệu?', `${S.words.length} từ, xu và chuỗi ngày học sẽ mất, không lấy lại được. Nội dung ngữ pháp được giữ lại, tiến độ ôn ngữ pháp và sổ lỗi sai thì không. Bạn nên sao lưu trước.`, 'Xóa hết', () => { W.reset(); W.refresh(); });
  }, 'me');

  // ---------- Mừng ngày học đầu tiên trong ngày ----------
  W.party = n => {
    const t = [[100, 'Trăm ngày bền bỉ'], [50, 'Nửa trăm ngày rồi!'], [30, 'Tròn một tháng!'], [15, 'Nửa tháng không nghỉ'], [10, 'Mười ngày liền!'], [5, 'Năm ngày liền!'], [1, n === 1 ? 'Ngày đầu tiên!' : `${n} ngày liền!`]].find(x => n >= x[0] && (n === x[0] || x[0] === 1)) || [1, `${n} ngày liền!`], next = [5, 10, 15, 30, 50, 100].find(x => x > n) || Math.ceil((n + 1) / 100) * 100;
    W.dialog(t[1], H`<div class="party">${ic('fire', 'bigfire')}<b>${n}</b><p>Bạn đã học hôm nay. Còn ${next - n} ngày nữa là tới mốc ${next} ngày.</p></div><button class="btn main wide" id="pk">Tiếp tục</button>`, d => { $q(d, '#pk').onclick = () => d.close(); });
  };
}
