// Ngữ pháp trong luyện tập: ôn ngắt quãng, bài tập tự sinh từ câu ví dụ đã lưu, liên kết từ với cấu trúc, sổ lỗi sai.
{
  const { H, ic } = W, S = W.S, $q = (r, s) => r.querySelector(s), day = t => new Date(t).toLocaleDateString('vi-VN');

  // ---------- Danh sách cấu trúc kèm ví dụ, tải một lần rồi dùng lại tới khi có thay đổi ----------
  let list = null, loading = null, turn = 0;
  W.grammar = () => list;
  W.loadGrammar = () => {
    if (list) return Promise.resolve(list); if (loading) return loading; const my = turn;
    const p = loading = W.api('/api/study/grammar').then(r => { if (loading === p) loading = null; if (!r.ok) return null; if (my === turn) list = r.data; return r.data; }); return p;
  };
  W.grammarChanged = () => { list = null; loading = null; turn++; };

  // ---------- Bài tập tự sinh ----------
  // Lấy câu của chính cấu trúc và câu ví dụ của các từ đã liên kết. words = những từ được luyện cùng câu đó.
  const sentences = g => {
    const linked = W.linkedWords(g.id), out = [], seen = new Set();
    const add = (text, vi, words) => { const k = W.enKey(text), n = W.countWords(text); if (n < 3 || text.length > 400 || seen.has(k)) return; seen.add(k); out.push({ ex: text, exVi: (vi || '').slice(0, 400), n, words }); };
    g.examples.forEach(e => add(e.text.replace(/\s+/g, ' ').trim(), e.translation, linked.filter(w => W.reWord(w.en).test(e.text)))); linked.forEach(w => add(w.ex, w.exVi, [w])); return out;
  };
  const can = (s, t) => t === 'gap' || (t === 'order' ? s.n <= 14 : !!s.exVi && s.n <= 20);
  const item = (g, t, s) => ({ gid: g.id, id: 'g-' + g.id + (s ? '|' + s.ex : ''), t, en: g.term, vi: g.meaning || '', formula: g.formula, ipa: '', pos: '', note: '', pic: '', ex: s ? s.ex : '', exVi: s ? s.exVi : '', words: s ? s.words : [], gap: t === 'gap' ? W.grammarGap(g.formula, s.ex, s.words.map(w => w.en)) : null });
  // Cấp thấp thì xếp câu, cấp cao thì tự viết cả câu
  const review = g => { const l = shuffle(sentences(g)), lv = (W.gram(g.id) || { lv: 0 }).lv; for (const t of lv < 2 ? ['order', 'gap', 'trans'] : lv < 4 ? ['gap', 'trans', 'order'] : ['trans', 'gap', 'order']) { const s = l.find(x => can(x, t)); if (s) return item(g, t, s); } return item(g, 'card', null); };
  const KINDS = ['gap', 'order', 'trans'];
  W.exercises = (gs, kind) => shuffle(gs.flatMap(g => sentences(g).flatMap(s => { const ok = KINDS.filter(t => (kind === 'mix' || kind === t) && can(s, t)); return ok.length ? [item(g, ok[rnd(ok.length)], s)] : []; })));

  const back = () => location.hash.slice(1).startsWith('/nguphap') ? location.hash.slice(1) : '/nguphap';
  const need = async () => { const l = await W.loadGrammar(); if (!l) W.note('Chưa tải được ngữ pháp. Hãy thử lại.', 'no'); return l; };
  W.reviewGrammar = async fresh => {
    const from = back(), l = await need(); if (!l) return; const byId = new Map(l.map(g => [g.id, g]));
    const gs = fresh ? l.filter(g => !W.seen(W.gram(g.id) || { ok: 0, bad: 0, lv: 0 })).slice(0, 10) : W.dueGrammar().map(r => byId.get(r.id)).filter(Boolean).slice(0, 50);
    if (!gs.length) return W.note('Không có cấu trúc nào cần ôn.'); W.launch('grammar', gs.map(review), { back: from });
  };
  W.practiseGrammar = async (kind, only) => {
    const from = back(), l = await need(); if (!l) return; const gs = only ? l.filter(g => g.id === only) : l, q = W.exercises(gs, kind).slice(0, +S.cfg.limit);
    if (!q.length) return W.note(kind === 'trans' ? 'Cần ít nhất một câu ví dụ có nghĩa tiếng Việt.' : 'Cần ít nhất một câu ví dụ từ 3 từ trở lên.', 'no'); W.launch('grammar', q, { back: from, again: () => W.practiseGrammar(kind, only) });
  };
  const pickKind = only => W.dialog('Luyện ngữ pháp', H`<p class="hint">Bài tập lấy từ câu ví dụ bạn đã lưu.</p><div class="olist">${[['mix', 'Tổng hợp', 'Trộn cả ba kiểu'], ['gap', 'Điền chỗ trống', 'Gõ phần còn thiếu của cấu trúc'], ['order', 'Xếp câu', 'Ghép các từ thành câu đúng'], ['trans', 'Dịch Việt sang Anh', 'Đọc nghĩa, viết lại cả câu']].map(([v, t, d]) => H`<button data-v="${v}"><b>${t}</b><span>${d}</span></button>`)}</div>`, d => { d.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => { d.close(); W.practiseGrammar(b.dataset.v, only); }; }); });

  // ---------- Khung ôn ngữ pháp: ở trang Ngữ pháp và trang Ôn tập ----------
  W.grammarBox = async (box, bars) => {
    const l = await W.loadGrammar(); if (!box.isConnected || !l || !l.length) return;
    const ids = new Set(l.map(g => g.id)), rs = S.grammar.filter(r => ids.has(r.id) && W.seen(r)), due = rs.filter(W.isDue).length, fresh = l.length - rs.length, next = rs.filter(r => r.due > Date.now() && r.due < 9e15).sort((a, b) => a.due - b.due)[0], cnt = [0, 1, 2, 3, 4, 5].map(i => rs.filter(r => r.lv === i).length), top = Math.max(1, ...cnt);
    W.put(box, H`<div class="duebox gdue"><b class="num">${due}</b><div><p>${due ? 'cấu trúc đến hạn ôn hôm nay' : next ? `Không có cấu trúc nào đến hạn. Lượt ôn tiếp theo: ${day(next.due)}.` : 'Chưa học cấu trúc nào. Học vài cấu trúc để bắt đầu lịch ôn.'}</p><div class="btns">${due ? H`<button class="btn main" data-gr="due">Ôn ${Math.min(due, 50)} cấu trúc</button>` : ''}${fresh ? H`<button class="btn" data-gr="new">Học ${Math.min(fresh, 10)} cấu trúc mới</button>` : ''}<button class="btn" data-gr="all">Luyện tập</button></div></div></div>${bars && rs.length ? H`<div class="ladder">${cnt.map((n, i) => H`<div><span>Cấp ${i}</span><i style="width:${n / top * 100}%"></i><b>${n}</b><em></em></div>`)}</div>` : ''}`);
    box.onclick = e => { const b = e.target.closest('[data-gr]'); if (!b) return; if (b.dataset.gr === 'all') pickKind(); else W.reviewGrammar(b.dataset.gr === 'new'); };
  };

  // ---------- Liên kết: ở trang xem cấu trúc ----------
  W.linkWords = (box, g) => {
    const near = w => g.examples.some(e => W.reWord(w.en).test(e.text)), r = W.gram(g.id), st = r && W.seen(r) ? (W.isDue(r) ? 'Đến hạn ôn' : r.due > 9e14 ? 'Không cần ôn nữa' : 'Ôn lại ngày ' + day(r.due)) : 'Chưa học';
    W.put(box, H`<div class="gstate">${W.lvDots(r ? r.lv : 0)}<span>${st}${r ? `, đúng ${r.ok}, sai ${r.bad}` : ''}</span><button class="btn small" id="gp">Luyện cấu trúc này</button></div><h2>Từ luyện cùng</h2><p class="hint">Làm đúng một câu có cả từ và cấu trúc thì cả hai cùng được tính. Câu ví dụ của từ đã liên kết cũng thành bài tập cho cấu trúc này.</p><ul class="wlist" id="gl"></ul><details class="ed" id="ge"><summary>Liên kết từ</summary><label class="search">${ic('find')}<input id="gq" placeholder="Tìm từ đã lưu" aria-label="Tìm từ để liên kết"></label><div class="picks" id="gk"></div></details>`);
    const draw = () => { const on = W.linkedWords(g.id); W.put($q(box, '#gl'), on.length ? H`${on.map(w => W.wordRow(w))}` : H`<li class="none">Chưa liên kết từ nào.</li>`); W.bindRows(box, draw); };
    const picks = () => { const k = W.plain($q(box, '#gq').value), on = new Set(W.linkedWords(g.id)), l = S.words.filter(w => k ? W.plain(w.en).includes(k) || W.plain(w.vi).includes(k) : on.has(w) || near(w)).slice(0, 30); W.put($q(box, '#gk'), l.length ? H`${l.map(w => H`<label class="pick"><input type="checkbox" class="ck" data-w="${w.id}" ${on.has(w) ? 'checked' : ''}><span><b lang="en">${w.en}</b> ${w.vi}</span></label>`)}` : H`<p class="hint">${k ? 'Không có từ nào khớp.' : 'Chưa có từ đã lưu nào nằm trong câu ví dụ. Gõ để tìm từ khác.'}</p>`); };
    $q(box, '#gk').onchange = e => { const c = e.target.closest('[data-w]'); if (c && !W.link(g.id, c.dataset.w, c.checked)) { c.checked = false; W.note('Mỗi cấu trúc liên kết tối đa 50 từ.', 'no'); } draw(); }; $q(box, '#gq').oninput = picks; $q(box, '#gp').onclick = () => pickKind(g.id); draw(); picks();
  };
  // Trong hộp thoại của một từ
  W.linkGrammar = (box, w) => {
    const n = () => W.grammarOf(w.id).length; W.put(box, H`<details class="ed"><summary>Cấu trúc ngữ pháp luyện cùng <b id="ln">(${n()})</b></summary><div class="picks"><p class="hint" role="status">Đang tải…</p></div></details>`);
    const d = $q(box, 'details'), p = $q(box, '.picks'); d.ontoggle = async () => {
      if (!d.open) return; const l = await W.loadGrammar(); if (!box.isConnected) return; if (!l) return W.put(p, H`<p class="hint">Chưa tải được ngữ pháp. Đóng rồi mở lại mục này để thử lại.</p>`); const on = new Set(W.grammarOf(w.id).map(r => r.id));
      W.put(p, l.length ? H`${[...l].sort((a, b) => on.has(b.id) - on.has(a.id)).map(g => H`<label class="pick"><input type="checkbox" class="ck" data-g="${g.id}" ${on.has(g.id) ? 'checked' : ''}><span><b>${g.term}</b> ${g.formula}</span></label>`)}` : H`<p class="hint">Bạn chưa lưu cấu trúc nào. <a href="#/nguphap/them">Thêm ngữ pháp</a></p>`);
      p.onchange = e => { const c = e.target.closest('[data-g]'); if (c && !W.link(c.dataset.g, w.id, c.checked)) { c.checked = false; W.note('Mỗi cấu trúc liên kết tối đa 50 từ.', 'no'); } $q(box, '#ln').textContent = `(${n()})`; };
    };
  };

  // ---------- Sổ lỗi sai ----------
  const NAME = { mean: 'Chọn nghĩa', word: 'Chọn từ', ctx: 'Chọn từ điền câu', gap: 'Điền chỗ trống', typeEn: 'Gõ từ', typeVi: 'Gõ nghĩa', listen: 'Nghe viết', order: 'Xếp câu', trans: 'Dịch câu' };
  // Dựng lại câu hỏi từ bản đã ghi, kể cả khi từ hoặc cấu trúc gốc đã bị xóa
  const again = m => { const w = m.word && W.word(m.word); return { id: m.gram ? m.id : m.word || m.id, gid: m.gram || '', t: m.kind, en: m.en, vi: m.vi, formula: m.formula, ex: m.ex, exVi: m.exVi, ipa: w ? w.ipa : '', pos: w ? w.pos : '', note: '', pic: '', words: [], gap: m.gap ? { text: m.gap, ans: m.ans } : null }; };
  let show = 'todo';
  W.route(/^\/loi$/, root => {
    const all = [...S.mistakes].sort((a, b) => b.last - a.last), todo = all.filter(m => !m.done), l = show === 'todo' ? todo : all.filter(m => m.done);
    const ask = m => m.kind === 'gap' || m.kind === 'ctx' ? m.gap || m.exVi || m.en : m.kind === 'order' || m.kind === 'trans' ? m.exVi || m.en : m.kind === 'word' || m.kind === 'typeEn' ? m.vi : m.en;
    W.put(root, H`<section class="page"><div class="phead"><div><a class="up" href="#/luyen">${ic('back')} Luyện tập</a><h1>Sổ lỗi sai</h1><p>${todo.length ? `${todo.length} câu cần luyện lại` : 'Không còn câu nào cần luyện lại'}</p></div>${todo.length ? H`<div class="btns"><button class="btn main" id="ma">Luyện lại ${Math.min(todo.length, 20)} câu</button></div>` : ''}</div>
      ${W.pickRow('show', [['todo', 'Cần luyện'], ['done', 'Đã sửa được']], show)}${l.length ? H`<ul class="mlist">${l.map(m => H`<li data-id="${m.id}"><p class="mk">${NAME[m.kind] || ''}${m.gram ? H`, <b>${m.en}</b>` : ''}<span>${m.n > 1 ? `sai ${m.n} lần, ` : ''}${day(m.last)}</span></p><p class="mq">${ask(m)}</p><p class="mbad"><b>Bạn trả lời</b> <span>${m.said || 'chưa trả lời được'}</span></p><p class="mok"><b>Đáp án đúng</b> <span>${m.ans}</span></p>${m.gap && m.exVi ? H`<p class="hint">${m.exVi}</p>` : ''}<div class="btns"><button class="btn small" data-re>Luyện lại</button><button class="btn small quiet" data-del>Xóa</button></div></li>`)}</ul>` : H`<div class="emptybox"><b>${show === 'todo' ? 'Chưa có lỗi nào' : 'Chưa có câu nào ở đây'}</b><p>${show === 'todo' ? 'Câu bạn trả lời sai khi luyện tập sẽ tự được ghi vào đây.' : 'Câu sai bạn làm đúng lại sẽ chuyển sang mục này.'}</p></div>`}</section>`);
    const go = ms => W.launch('fix', ms.map(again), { back: '/loi', nocoin: true }); W.bindPick(root, (_, v) => { show = v; W.refresh(); }); if ($q(root, '#ma')) $q(root, '#ma').onclick = () => go(todo.slice(0, 20));
    const ul = $q(root, '.mlist'); if (ul) ul.onclick = e => { const li = e.target.closest('li'), m = li && S.mistakes.find(x => x.id === li.dataset.id); if (!m) return; if (e.target.closest('[data-re]')) go([m]); else if (e.target.closest('[data-del]')) { S.mistakes = S.mistakes.filter(x => x !== m); W.save(); W.note('Đã xóa khỏi sổ', '', () => { S.mistakes.push(m); W.save(); W.refresh(); }); W.refresh(); } };
  }, 'play');
}
