// Luyện tập: chọn từ, chạy câu hỏi (trắc nghiệm, gõ, nghe, xếp câu, dịch câu, phát âm, ôn tập), kết quả.
{
  const { H, ic } = W, $q = (r, s) => r.querySelector(s);
  const count = W.countWords, reWord = W.reWord;
  const hasSent = w => !!w.ex && !!w.exVi && count(w.ex) >= 3 && count(w.ex) <= 14;
  const hasCtx = w => !!w.ex && reWord(w.en).test(w.ex);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  // group: học kỹ (câu hỏi) hoặc chơi (có mạng, có hành động)
  W.GAMES = [
    { id: 'card', name: 'Thẻ ghi nhớ', desc: 'Lật thẻ, tự chấm thuộc hay quên', g: 'hoc', c: '#f6b52e', min: 1 },
    { id: 'quiz', name: 'Trắc nghiệm', desc: 'Bốn đáp án, ba kiểu hỏi', g: 'hoc', c: '#6b3fb0', min: 1 },
    { id: 'type', name: 'Gõ từ', desc: 'Nhìn nghĩa, gõ từ tiếng Anh', g: 'hoc', c: '#1f9d63', min: 1 },
    { id: 'listen', name: 'Nghe viết', desc: 'Nghe rồi gõ lại', g: 'hoc', c: '#0d5c8c', min: 1, voice: 1 },
    { id: 'mix', name: 'Tổng hợp', desc: 'Trộn mọi kiểu câu hỏi', g: 'hoc', c: '#e8385a', min: 1 },
    { id: 'gap', name: 'Điền chỗ trống', desc: 'Gõ từ còn thiếu trong câu ví dụ', g: 'hoc', c: '#5a4fcf', min: 1, ok: hasCtx, why: 'có câu ví dụ chứa từ đó' },
    { id: 'order', name: 'Xếp câu', desc: 'Ghép các từ thành câu đúng', g: 'hoc', c: '#e9762b', min: 1, ok: hasSent, why: 'có câu ví dụ kèm bản dịch' },
    { id: 'trans', name: 'Dịch câu', desc: 'Viết lại câu bằng tiếng Anh', g: 'hoc', c: '#17705c', min: 1, ok: hasSent, why: 'có câu ví dụ kèm bản dịch' },
    { id: 'say', name: 'Phát âm', desc: 'Đọc to, xem máy nghe ra gì', g: 'hoc', c: '#c2417c', min: 1 },
    { id: 'match', name: 'Nối từ', desc: 'Nối từ với nghĩa, 5 tim', g: 'choi', c: '#1580b8', min: 2 },
    { id: 'meteor', name: 'Bắn chữ', desc: 'Thiên thạch, gà, đĩa bay, cá', g: 'choi', c: '#3a2a6b', min: 3, ok: w => /^[A-Za-z][A-Za-z '’.-]{1,19}$/.test(w.en), why: 'dài dưới 20 chữ cái' },
    { id: 'bird', name: 'Chim chọn nghĩa', desc: 'Bay qua cổng có nghĩa đúng', g: 'choi', c: '#58b7e6', min: 3 },
    { id: 'duel', name: 'Đấu với máy', desc: '5 nhân vật, mỗi người một lợi thế', g: 'choi', c: '#b3261e', min: 4 },
  ];
  W.game = id => W.GAMES.find(g => g.id === id);

  // ---------- Đáp án nhiễu: khác cả từ lẫn nghĩa ----------
  W.others = (w, n, pool = []) => {
    const bad = new Set(W.senses(w.vi)), names = new Set([W.enKey(w.en)]), out = [];
    const take = l => { for (const x of l) { if (out.length >= n) return; const s = W.senses(x.vi), k = W.enKey(x.en); if (!x.vi || names.has(k) || s.some(y => bad.has(y))) continue; names.add(k); s.forEach(y => bad.add(y)); out.push(x); } };
    const mix = l => { const a = shuffle([...l]); return w.pos ? [...a.filter(x => x.pos === w.pos), ...a.filter(x => x.pos !== w.pos)] : a; };
    take(mix(pool)); if (out.length < n) take(mix(W.S.words)); if (out.length < n) take(mix([...W.dict.values()])); return out;
  };

  // ---------- Một lượt chơi: chấm điểm, xu, chuỗi đúng ----------
  W.Sess = class {
    constructor(game, words, opt = {}) { Object.assign(this, { game, words, opt, right: 0, total: 0, streak: 0, best: 0, coins: 0, missed: new Map(), t0: Date.now() }); }
    // retry: hỏi lại từ vừa sai, chỉ để nhớ, không tính điểm
    answer(w, ok, hints = 0, retry = false, both = []) {
      if (ok && retry) return 0; if (ok) { this.streak++; this.best = Math.max(this.best, this.streak); } else { this.streak = 0; this.missed.set(w.id || w.en, w); }
      if (retry) return 0; this.total++; if (ok) this.right++; W.grade(w, ok && hints < 3, both);
      const c = ok && !this.opt.nocoin ? W.earn(W.coinFor(hints, this.streak)) : 0; this.coins += c;
      document.querySelectorAll('[data-got]').forEach(e => { e.textContent = this.coins; }); W.save(); return c;
    }
  };

  // ---------- Chọn từ để luyện ----------
  W.pickPool = () => { const c = W.S.cfg, on = c.sets.filter(W.set), ids = on.length ? on : W.S.sets.map(s => s.id); return W.S.words.filter(w => ids.includes(w.set) && (c.filter === 'all' || (c.filter === 'todo' ? !W.learned(w) : c.filter === 'done' ? W.learned(w) : W.isDue(w)))); };
  W.pickWords = game => { const c = W.S.cfg, g = W.game(game); let l = W.pickPool(); if (g && g.ok) l = l.filter(g.ok); l = c.order === 'random' ? shuffle([...l]) : l; const seen = new Set(); return l.filter(w => { const k = W.enKey(w.en); return !seen.has(k) && seen.add(k); }).slice(0, +c.limit); };
  W.launch = (game, words, opt = {}) => { W.cur = { game, words, opt }; W.go('/choi'); };

  W.gameCard = g => H`<button class="gcard" data-g="${g.id}" style="--c:${g.c}">${W.art(g.id)}<b>${g.name}</b><span>${g.desc}</span></button>`;
  W.bindGames = root => root.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => start(b.dataset.g); });
  const start = id => {
    const g = W.game(id); if (!g) return W.openOld(id.replace('old-', ''));
    const go = () => { const ws = W.pickWords(id); if (ws.length < g.min) return W.note(g.ok && W.pickPool().length >= g.min ? `Game này cần ít nhất ${g.min} từ ${g.why}.` : `Cần ít nhất ${g.min} từ. Hãy đổi bộ lọc hoặc thêm từ.`, 'no'); W.launch(id, ws); };
    const c = W.S.cfg, ask = (title, name, opts, key) => W.dialog(title, H`<div class="olist">${opts.map(([v, t, d]) => H`<button data-v="${v}" aria-pressed="${String(c[key] === v)}"><b>${t}</b><span>${d}</span></button>`)}</div>`, d => { d.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => { c[key] = name === 'num' ? +b.dataset.v : b.dataset.v; W.save(); d.close(); go(); }; }); });
    if (id === 'quiz') return ask('Hỏi theo kiểu nào?', '', [['mean', 'Từ sang nghĩa', 'Thấy từ tiếng Anh, chọn nghĩa'], ['word', 'Nghĩa sang từ', 'Thấy nghĩa, chọn từ tiếng Anh'], ['ctx', 'Theo ngữ cảnh', 'Chọn từ điền vào câu ví dụ']], 'quizMode');
    if (id === 'type') return ask('Gõ theo chiều nào?', '', [['typeEn', 'Gõ tiếng Anh', 'Thấy nghĩa, gõ từ'], ['typeVi', 'Gõ tiếng Việt', 'Thấy từ, gõ nghĩa, có dấu hay không đều được']], 'typeDir');
    if (id === 'duel' || id === 'meteor') return W.setupGame(id, go);
    go();
  };

  W.route(/^\/luyen$/, (root, _, q) => {
    const c = W.S.cfg; if (q.get('bo') && W.set(q.get('bo'))) { c.sets = [q.get('bo')]; if (!W.pickPool().length) c.filter = 'all'; W.save(); } c.sets = c.sets.filter(W.set);
    const gd = W.dueGrammar().length, bad = W.S.mistakes.filter(m => !m.done).length, more = H`${gd ? H`<a class="notice due" href="#/nguphap"><b>${gd} cấu trúc ngữ pháp đến hạn ôn</b><span>Mở trang Ngữ pháp để ôn</span></a>` : ''}<a class="notice" href="#/loi"><b>Sổ lỗi sai</b><span>${bad ? `${bad} câu cần luyện lại` : 'Câu trả lời sai được ghi ở đây'}</span></a>`;
    if (!W.S.words.length) { W.put(root, H`<section class="page"><h1>Luyện tập</h1>${more}<div class="emptybox"><b>Chưa có từ nào để luyện</b><p>Thêm vài từ của bạn, hoặc lấy nhanh một chủ đề có sẵn.</p><div class="btns"><a class="btn main" href="#/them">Thêm từ mới</a><a class="btn" href="#/lotrinh">Xem lộ trình</a></div></div><h2>Game có sẵn, chơi được ngay</h2><div class="ggrid">${W.OLD.map(W.gameCard)}</div></section>`); return W.bindGames(root); }
    const due = W.dueWords().length;
    W.put(root, H`<section class="page"><h1>Luyện tập</h1>${due ? H`<a class="notice due" href="#/on"><b>${due} từ đến hạn ôn</b><span>Ôn ngay để không quên</span></a>` : ''}${more}
      <div class="setup"><button class="setpick" id="sp"><span>Bộ từ</span><b>${c.sets.length ? c.sets.map(i => W.set(i).name).join(', ') : 'Tất cả bộ từ'}</b></button>
      <div class="srow"><span>Lấy từ</span>${W.pickRow('filter', [['todo', 'Chưa thuộc'], ['due', 'Đến hạn'], ['done', 'Đã thuộc'], ['all', 'Tất cả']], c.filter)}</div>
      <div class="srow"><span>Số từ</span>${W.pickRow('limit', [[10, '10'], [20, '20'], [50, '50'], [100, '100'], [200, '200']], c.limit)}</div>
      <div class="srow"><span>Thứ tự</span>${W.pickRow('order', [['random', 'Ngẫu nhiên'], ['order', 'Theo danh sách']], c.order)}</div><p id="cnt" role="status"></p></div>
      <h2>Học cho nhớ</h2><div class="ggrid">${W.GAMES.filter(g => g.g === 'hoc').map(W.gameCard)}</div>
      <h2>Chơi bằng từ của bạn</h2><div class="ggrid">${W.GAMES.filter(g => g.g === 'choi').map(W.gameCard)}${W.OLD.filter(g => g.mine).map(W.gameCard)}</div>
      <h2>Game có sẵn từ</h2><div class="ggrid">${W.OLD.filter(g => !g.mine).map(W.gameCard)}</div></section>`);
    const cnt = () => { const n = W.pickPool().length; $q(root, '#cnt').textContent = n ? `${n} từ phù hợp, mỗi lượt lấy ${Math.min(n, c.limit)} từ.` : 'Không có từ nào phù hợp. Thử chọn “Tất cả”.'; };
    W.bindPick(root, (k, v) => { c[k] = k === 'limit' ? +v : v; W.save(); cnt(); }); cnt(); W.bindGames(root);
    $q(root, '#sp').onclick = () => W.pickSets(c.sets, 10, l => { c.sets = l; W.save(); W.go('/luyen'); });
  }, 'play');
  W.pickSets = (now, max, fn) => { const on = new Set(now); W.dialog('Chọn bộ từ', H`<p class="hint">Không chọn gì nghĩa là lấy tất cả. Tối đa ${max} bộ.</p><div class="olist">${W.S.sets.map(s => H`<button data-s="${s.id}" aria-pressed="${String(on.has(s.id))}"><b>${s.name}</b><span>${W.wordsOf(s.id).length} từ</span></button>`)}</div><div class="btns sticky"><button class="btn main" id="okset">Xong</button></div>`, d => { d.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => { const i = b.dataset.s; if (on.has(i)) on.delete(i); else if (on.size >= max) return W.note(`Tối đa ${max} bộ.`, 'no'); else on.add(i); b.setAttribute('aria-pressed', on.has(i)); }; }); $q(d, '#okset').onclick = () => { d.close(); fn([...on]); }; }); };

  // ---------- Ôn tập ngắt quãng ----------
  const TYPE_VI = { card: 'Thẻ', mean: 'Trắc nghiệm nghĩa', word: 'Trắc nghiệm từ', ctx: 'Ngữ cảnh', typeEn: 'Gõ từ', listen: 'Nghe viết' };
  W.route(/^\/on$/, root => {
    const due = W.dueWords(), fresh = W.newWords().slice(0, 10), c = W.S.cfg, cnt = [0, 0, 0, 0, 0, 0]; W.S.words.forEach(w => { if (W.seen(w)) cnt[w.lv]++; }); const top = Math.max(1, ...cnt), st = W.steps();
    const next = W.S.words.filter(w => W.seen(w) && w.due > Date.now() && w.due < 9e15).sort((a, b) => a.due - b.due)[0];
    W.put(root, H`<section class="page"><h1>Ôn đúng lúc sắp quên</h1><div class="duebox"><b class="num">${due.length}</b><div><p>${due.length ? 'từ đến hạn ôn hôm nay' : next ? `Hôm nay đã ôn xong. Lượt ôn tiếp theo: ${new Date(next.due).toLocaleDateString('vi-VN')}.` : 'Chưa có từ nào cần ôn. Học vài từ mới trước đã.'}</p><div class="btns">${due.length ? H`<button class="btn main" id="rv">Ôn ${Math.min(due.length, 50)} từ</button>` : ''}${fresh.length ? H`<button class="btn" id="nw">Học ${fresh.length} từ mới</button>` : ''}</div></div></div>
      <h2>Trí nhớ của bạn</h2><div class="ladder">${cnt.map((n, i) => H`<div><span>Cấp ${i}</span><i style="width:${n / top * 100}%"></i><b>${n}</b><em>${i === 0 ? 'ôn ngay' : i === 5 && !st[5] ? 'không cần ôn nữa' : `ôn sau ${st[i]} ngày`}</em></div>`)}</div>
      <p class="hint">Trả lời đúng khi đến hạn thì lên một cấp, sai thì xuống một cấp. Từ cấp 3 trở lên được tính là đã thuộc.</p>
      <div id="gbox"></div><h2>Mỗi cấp hỏi bằng kiểu gì</h2><div class="srsset">${[1, 2, 3, 4, 5].map((l, i) => H`<label class="fld" for="sg${i}"><span>${i ? `Đang ở cấp ${l}` : 'Từ mới và cấp 1'}</span><select id="sg${i}">${Object.entries(TYPE_VI).map(([k, v]) => H`<option value="${k}" ${c.srsGames[i] === k ? 'selected' : ''}>${v}</option>`)}</select></label>`)}<label class="fld" for="l5"><span>Cấp 5 ôn lại sau</span><select id="l5">${[[0, 'Không ôn nữa'], [15, '15 ngày'], [30, '30 ngày'], [45, '45 ngày'], [60, '60 ngày']].map(([v, t]) => H`<option value="${v}" ${c.lv5 === v ? 'selected' : ''}>${t}</option>`)}</select></label></div></section>`);
    W.grammarBox($q(root, '#gbox'), true).then(() => { const b = $q(root, '#gbox'); if (b && b.firstChild) b.insertAdjacentHTML('afterbegin', '<h2>Ngữ pháp</h2>'); });
    const go = l => W.launch('srs', l); if ($q(root, '#rv')) $q(root, '#rv').onclick = () => go(due.slice(0, 50)); if ($q(root, '#nw')) $q(root, '#nw').onclick = () => go(fresh);
    [0, 1, 2, 3, 4].forEach(i => { $q(root, '#sg' + i).onchange = e => { c.srsGames[i] = e.target.value; W.save(); }; }); $q(root, '#l5').onchange = e => { c.lv5 = +e.target.value; W.S.words.forEach(w => { if (w.lv === 5) W.setLevel(w, 5); }); W.save(); W.refresh(); };
  }, 'play');

  // ---------- Màn chơi ----------
  W.route(/^\/choi$/, root => {
    const C = W.cur; if (!C || !C.words.length) return setTimeout(() => W.go('/luyen'));
    const s = new W.Sess(C.game, C.words, C.opt), g = W.game(C.game) || { name: C.game === 'srs' ? 'Ôn tập' : '' }; let stop = null, over = false;
    W.put(root, H`<section class="playing"><div class="ptop"><button class="icb" id="quit" aria-label="Thoát">${ic('x')}</button><div class="bar"><i id="pb"></i></div><span class="pc"><b data-got>0</b> xu</span></div><div id="arena"></div></section>`);
    const arena = $q(root, '#arena'), prog = x => { const b = $q(root, '#pb'); if (b) b.style.width = Math.min(100, x * 100) + '%'; };
    const done = title => { if (over) return; over = true; if (stop) stop(); stop = null; finish(root, s, title); };
    W.onLeave(() => { over = true; if (stop) stop(); }); $q(root, '#quit').onclick = () => { if (s.total) done('Dừng giữa chừng'); else W.go(C.opt.back || '/luyen'); };
    const run = W.runs[C.game] || questions; const r = run(arena, s, done, prog); if (over) r && r(); else stop = r;
  }, 'play', true);
  function finish(root, s, title) {
    const pct = s.total ? Math.round(s.right / s.total * 100) : 0, was = W.studiedToday(), miss = [...s.missed.values()];
    if (s.total) { W.closeSession({ game: s.game, n: s.total, ok: s.right, c: s.coins, sec: Math.round((Date.now() - s.t0) / 1000) }); if (!was) setTimeout(() => W.party(W.streak()), 500); }
    const key = w => w.gid || w.id || w.en, bad = new Set(miss.map(key)), shown = [...new Map(s.words.map(w => [key(w), w])).values()].sort((a, b) => bad.has(key(b)) - bad.has(key(a))), what = s.words.some(w => w.gid) ? 'mục' : 'từ';
    W.look(); pct >= 70 ? sfx.win() : sfx.group();
    W.put(root, H`<section class="page result"><div class="score" style="--p:${pct}"><b>${pct}%</b></div><h1>${title || (pct >= 90 ? 'Xuất sắc!' : pct >= 70 ? 'Tốt lắm!' : pct >= 40 ? 'Khá rồi, ôn thêm nhé' : 'Từ khó thật, thử lại nào')}</h1>
      <p>Đúng ${s.right}/${s.total} câu, đúng liền ${s.best} câu, nhận ${s.coins} xu.${W.capped() ? ' Hôm nay bạn đã nhận đủ xu.' : ''}</p>
      <div class="btns">${miss.length ? H`<button class="btn main" id="re">Luyện lại ${miss.length} ${what} sai</button>` : ''}<button class="btn ${miss.length ? '' : 'main'}" id="ag">${s.opt.again === true ? 'Chơi lại' : 'Lượt mới'}</button><a class="btn" href="#${s.opt.back || '/luyen'}">Xong</a></div>
      ${miss.length ? H`<p><a href="#/loi">Xem câu sai trong sổ lỗi</a></p>` : ''}<h2>Các ${what} trong lượt này</h2><ul class="wlist">${shown.map(w => W.word(w.id) ? W.wordRow(w, bad.has(key(w)) ? 'miss' : '') : H`<li class="${bad.has(key(w)) ? 'miss' : ''}">${w.gid ? '' : W.sayBtn(w.en)}<div class="wt"><b>${w.en}</b><span>${w.formula || w.vi}</span></div>${w.gid ? W.lvDots((W.gram(w.gid) || { lv: 0 }).lv) : ''}</li>`)}</ul></section>`);
    document.body.classList.remove('bare'); scrollTo(0, 0); W.bindRows(root, () => {});
    if (miss.length) $q(root, '#re').onclick = () => W.launch(W.runs[s.game] && s.game !== 'card' ? 'quiz' : s.game, miss, { ...s.opt, nocoin: true });
    $q(root, '#ag').onclick = () => { if (typeof s.opt.again === 'function') return s.opt.again(); if (s.opt.back) return W.go(s.opt.back); if (s.opt.again) return W.launch(s.game, s.words, s.opt); if (s.game === 'srs') return W.go('/on'); const l = W.pickWords(s.game); W.launch(s.game, l.length >= (W.game(s.game) || { min: 1 }).min ? l : s.words); };
  }

  // ---------- Câu hỏi ----------
  const typeFor = (game, w) => {
    if (w.t) return w.t === 'listen' && !W.hasVoice() ? 'typeEn' : w.t; const c = W.S.cfg, v = W.hasVoice(); let t = { quiz: c.quizMode, type: c.typeDir, listen: 'listen', gap: 'gap', order: 'order', trans: 'trans', say: 'say', srs: c.srsGames[Math.max(0, w.lv - 1)] }[game];
    if (game === 'mix') { const l = ['mean', 'word', 'typeEn']; if (v) l.push('listen'); if (hasCtx(w)) l.push('ctx'); if (hasSent(w)) l.push('order'); t = l[rnd(l.length)]; }
    if (t === 'ctx' && !hasCtx(w)) t = 'word'; if (t === 'listen' && !v) t = 'typeEn'; return t;
  };
  function questions(box, s, done, prog) {
    const C = W.S.cfg, whole = t => t === 'order' || t === 'trans' || t === 'gap'; if (W.S.grammar.some(g => g.words.length)) W.loadGrammar(); const q = s.words.map(w => ({ w, retry: false })), all = q.length; let at = 0, timer = 0, auto = 0, dead = false, cleanup = null;
    if (s.game === 'listen' && !W.hasVoice()) W.note('Máy này chưa có giọng đọc tiếng Anh, tạm chuyển sang gõ từ.', 'no');
    const clear = () => { clearInterval(timer); clearTimeout(auto); if (cleanup) { cleanup(); cleanup = null; } };
    const next = () => {
      clear(); if (dead) return; if (at >= q.length) return done(); const { w, retry } = q[at++], t = typeFor(s.game, w), blank = t === 'gap' ? w.gap || wordGap(w) : t === 'ctx' ? wordGap(w) : null, both = whole(t) || t === 'ctx' ? w.gid ? w.words || [] : W.grammarOf(w.id) : []; prog((at - 1) / q.length); let hints = 0, locked = false;
      const head = { mean: 'Từ này nghĩa là gì?', word: 'Từ nào có nghĩa này?', ctx: 'Chọn từ điền vào chỗ trống', gap: 'Điền vào chỗ trống', typeEn: 'Gõ từ tiếng Anh', typeVi: 'Gõ nghĩa tiếng Việt', listen: 'Nghe và gõ lại', order: 'Xếp thành câu đúng', trans: 'Viết câu này bằng tiếng Anh', say: 'Đọc to từ này', card: w.gid ? 'Bạn còn nhớ công thức và cách dùng không?' : 'Bạn còn nhớ từ này không?' }[t];
      const big = { mean: w.en, word: w.vi, typeEn: w.vi, typeVi: w.en, order: w.exVi || w.en, trans: w.exVi, say: w.en, card: w.en }[t], hint1 = w.gid && t !== 'card' ? H`<p class="qgram">${w.en}<code>${w.formula}</code></p>` : '';
      W.put(box, H`<div class="qz ${t}"><div class="qh"><span>${retry ? 'Hỏi lại từ vừa sai' : `Câu ${Math.min(at, all)}/${all}`}</span>${C.secs && t !== 'say' ? H`<span id="clk">${C.secs}</span>` : ''}</div><p class="qask">${head}</p>${hint1}<div class="qbig">${t === 'listen' ? H`<button class="earbtn" id="ear" aria-label="Nghe lại">${ic('say')}</button><button class="btn small" id="slow">Đọc chậm</button>` : blank ? H`<p class="sent" lang="en">${blank.text}</p><p class="sentvi">${w.exVi || w.vi}</p>` : H`<b ${/^(mean|typeVi|say|card)$/.test(t) ? H`lang="en"` : ''} class="${String(big).length > 26 ? 'long' : ''}">${w.pic && /^(word|typeEn)$/.test(t) ? w.pic + ' ' : ''}${big}</b>${/^(mean|typeVi|say|card)$/.test(t) && !w.gid ? W.sayBtn(w.en) : ''}${t === 'say' ? H`<span class="ipa">${w.ipa}</span>` : ''}`}</div><div id="qa"></div><div id="qf" aria-live="polite"></div></div>`);
      const qa = $q(box, '#qa'), qf = $q(box, '#qf');
      const settle = (ok, said) => {
        if (locked || dead) return; locked = true; clearInterval(timer); if (cleanup) { cleanup(); cleanup = null; }
        if (!retry) W.noteAnswer(w, t, ok && hints < 3, ok ? 'dùng hết gợi ý' : said, blank); const got = s.answer(w, ok, hints, retry, both); ok ? (s.streak > 2 ? beep([520 + s.streak * 30, 780 + s.streak * 30]) : sfx.ok()) : sfx.no(); if (!ok && !retry) q.splice(Math.min(q.length, at + 3), 0, { w, retry: true });
        if (whole(t)) W.speak(w.ex); else if (!w.gid && (t !== 'listen' || !ok)) W.speak(w.en); qa.classList.add('done'); const clk = $q(box, '#clk'); if (clk) clk.remove();
        W.put(qf, H`<div class="fb ${ok ? 'ok' : 'bad'}"><div class="fbt"><b>${ok ? (s.streak >= 3 ? `Đúng ${s.streak} câu liền` : 'Đúng rồi') : 'Chưa đúng'}${got ? H` <em>+${got} xu</em>` : ''}</b>${!ok && said ? H`<span>Bạn trả lời: ${said}</span>` : ''}</div><div class="fbw"><p><b lang="en">${w.en}</b> ${w.gid ? '' : W.sayBtn(w.en)} <span class="ipa">${w.gid ? w.formula : w.ipa}</span></p><p>${w.vi}</p>${w.ex ? H`<p class="ex"><span lang="en">${blank ? H`${blank.text.split(/_____(?: _____)*/)[0]}<b>${blank.ans}</b>${blank.text.split(/_____(?: _____)*/)[1]}` : w.ex}</span>${w.gid ? W.sayBtn(w.ex) : ''}${w.exVi ? H`<br>${w.exVi}` : ''}</p>` : ''}${w.note ? H`<p class="ex">${w.note}</p>` : ''}${ok && hints < 3 && !retry && names(both).length ? H`<p class="both">Tính luôn cho: <b>${names(both).join(', ')}</b></p>` : ''}</div><button class="btn main wide nextb" id="nx"><i></i><span>Tiếp</span></button></div>`);
        const nx = $q(qf, '#nx'); nx.onclick = next; nx.focus({ preventScroll: true }); qf.scrollIntoView({ block: 'nearest' });
        if (C.next) { const wait = ok ? C.next : C.next + 3; nx.firstChild.style.animation = `fill ${wait}s linear forwards`; auto = setTimeout(next, wait * 1000); qf.onpointerdown = e => { if (!e.target.closest('#nx')) { clearTimeout(auto); nx.firstChild.style.animation = 'none'; } }; }
      };
      let left = C.secs; if (left && t !== 'say') timer = setInterval(() => { if (document.hidden || document.getElementById('w-dlg').open) return; left--; const k = $q(box, '#clk'); if (k) { k.textContent = left; k.classList.toggle('hot', left <= 5); } if (left <= 0) settle(false, 'hết giờ'); }, 1000);
      cleanup = kinds[t](qa, w, s, settle, () => ++hints, box, blank);
      if (t === 'listen') { W.speak(w.en); $q(box, '#ear').onclick = () => W.speak(w.en); $q(box, '#slow').onclick = () => W.speak(w.en, true); } else if (!w.gid && (t === 'mean' || t === 'card')) W.speak(w.en);
    };
    next(); return () => { dead = true; clear(); };
  }
  const wordGap = w => { const m = reWord(w.en).exec(w.ex); return m ? { text: w.ex.slice(0, m.index) + '_____' + w.ex.slice(m.index + m[0].length), ans: m[0] } : { text: w.exVi || w.vi, ans: w.en }; };
  const names = l => l.map(x => x.en || ((W.grammar() || []).find(g => g.id === x.id) || {}).term).filter(Boolean);
  const choice = (qa, w, s, settle, hint, by) => {
    const opts = shuffle([w, ...W.others(w, 3, s.words)]), v = x => by === 'vi' ? x.vi : x.en;
    W.put(qa, H`<div class="opts">${opts.map((o, i) => H`<button class="op" data-i="${i}"><kbd>${i + 1}</kbd><span>${v(o)}</span></button>`)}</div><div class="btns mid"><button class="btn small" id="half">${ic('bulb')} Bỏ 2 đáp án sai</button><button class="btn small" id="dk">Không biết</button></div>`);
    const bs = [...qa.querySelectorAll('.op')], pick = i => { if (!bs[i] || bs[i].disabled) return; bs.forEach((b, j) => { b.disabled = true; if (opts[j] === w) b.classList.add('good'); }); if (i >= 0 && opts[i] !== w) bs[i].classList.add('wrong'); settle(opts[i] === w, v(opts[i])); };
    bs.forEach((b, i) => { b.onclick = () => pick(i); });
    $q(qa, '#half').onclick = e => { hint(); hint(); e.currentTarget.disabled = true; shuffle(bs.filter((b, i) => opts[i] !== w)).slice(0, 2).forEach(b => { b.disabled = true; b.classList.add('gone'); }); };
    $q(qa, '#dk').onclick = () => { bs.forEach((b, j) => { b.disabled = true; if (opts[j] === w) b.classList.add('good'); }); settle(false); };
    const key = e => { if (/^[1-4]$/.test(e.key) && !e.ctrlKey && !e.metaKey) pick(+e.key - 1); }; addEventListener('keydown', key); return () => { removeEventListener('keydown', key); $q(qa, '.btns').hidden = true; };
  };
  const typing = (qa, w, settle, hint, goal, same, lang) => {
    W.put(qa, H`<form class="tf"><input id="ti" lang="${lang}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Câu trả lời" enterkeyhint="done"><button class="btn main">Kiểm tra</button></form><p class="mask" id="mask" aria-live="polite"></p><div class="btns mid"><button class="btn small" id="hn">${ic('bulb')} Gợi ý</button><button class="btn small" id="dk">Không biết</button></div>`);
    const i = $q(qa, '#ti'), n = goal.length, letters = [...Array(n).keys()].filter(k => /\p{L}|\d/u.test(goal[k])), open = new Set(); let used = 0; i.focus({ preventScroll: true });
    $q(qa, 'form').onsubmit = e => { e.preventDefault(); if (i.value.trim()) { i.disabled = true; settle(same(i.value), i.value); } };
    $q(qa, '#hn').onclick = e => { used++; hint(); if (used === 1) open.add(letters[0]); else shuffle(letters.filter(k => !open.has(k))).slice(0, Math.max(1, Math.ceil(n / 4))).forEach(k => open.add(k)); $q(qa, '#mask').textContent = [...goal].map((c, k) => letters.includes(k) && !open.has(k) ? '•' : c).join(''); if (used >= 3) e.currentTarget.disabled = true; i.focus(); };
    $q(qa, '#dk').onclick = () => settle(false); return () => { i.disabled = true; $q(qa, '.btns').hidden = true; $q(qa, 'form button').hidden = true; };
  };
  const toks = t => t.match(/[^\s]+/g) || [], bare = t => t.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const kinds = {
    mean: (a, w, s, f, h) => choice(a, w, s, f, h, 'vi'), word: (a, w, s, f, h) => choice(a, w, s, f, h, 'en'), ctx: (a, w, s, f, h) => choice(a, w, s, f, h, 'en'),
    gap: (a, w, s, f, h, box, blank) => typing(a, w, f, h, blank.ans, x => bare(x) === bare(blank.ans), 'en'),
    typeEn: (a, w, s, f, h) => typing(a, w, f, h, w.en, x => W.sameEn(x, w.en), 'en'), listen: (a, w, s, f, h) => typing(a, w, f, h, w.en, x => W.sameEn(x, w.en), 'en'),
    typeVi: (a, w, s, f, h) => typing(a, w, f, h, w.vi.split(/[,;/]/)[0].trim(), x => W.sameVi(x, w.vi), 'vi'),
    card: (qa, w, s, settle) => { W.put(qa, H`<div class="btns mid"><button class="btn" id="n0">Quên rồi</button><button class="btn main" id="n1">Nhớ nghĩa</button></div>`); $q(qa, '#n0').onclick = () => settle(false); $q(qa, '#n1').onclick = () => settle(true); return () => { $q(qa, '.btns').hidden = true; }; },
    order: (qa, w, s, settle, hint) => {
      const ans = toks(w.ex).map(x => x.replace(/^["“(]+|[.!?,;:"”)]+$/g, '')).filter(Boolean), pool = shuffle(ans.map((x, i) => ({ x, i }))), put = [];
      W.put(qa, H`<div class="line" id="ln"></div><div class="bank" id="bk"></div><div class="btns mid"><button class="btn small" id="hn">${ic('bulb')} Từ tiếp theo</button><button class="btn small" id="dk">Không biết</button></div>`);
      const chip = t => H`<button class="tk" data-k="${t.i}">${t.x}</button>`, draw = () => { W.put($q(qa, '#ln'), H`${put.map(chip)}`); W.put($q(qa, '#bk'), H`${pool.filter(t => !put.includes(t)).map(chip)}`); };
      const check = () => { if (put.length === ans.length) { const said = put.map(t => t.x).join(' '); settle(bare(said) === bare(ans.join(' ')), said); } };
      qa.onclick = e => { const b = e.target.closest('.tk'); if (!b || qa.classList.contains('done')) return; const t = pool.find(x => x.i === +b.dataset.k), i = put.indexOf(t); if (i >= 0) put.splice(i, 1); else put.push(t); beep([440], 'sine', 0.05); draw(); check(); };
      $q(qa, '#hn').onclick = () => { let k = 0; while (k < put.length && bare(put[k].x) === bare(ans[k])) k++; put.length = k; const t = pool.find(x => !put.includes(x) && bare(x.x) === bare(ans[k])); if (t) { hint(); put.push(t); draw(); check(); } };
      $q(qa, '#dk').onclick = () => settle(false); draw(); return () => { $q(qa, '.btns').hidden = true; };
    },
    trans: (qa, w, s, settle, hint) => {
      const ans = toks(w.ex); let open = 0; W.put(qa, H`<form class="tf col"><textarea id="ti" rows="2" lang="en" autocapitalize="off" spellcheck="false" aria-label="Câu tiếng Anh"></textarea><button class="btn main">Kiểm tra</button></form><p class="mask" id="mask" lang="en"></p><div class="btns mid"><button class="btn small" id="hn">${ic('bulb')} Hiện từ tiếp theo</button><button class="btn small" id="dk">Không biết</button></div>`);
      const i = $q(qa, '#ti'); i.focus({ preventScroll: true }); const go = () => { const v = i.value.trim(); if (v) { const a = bare(v), b = bare(w.ex); settle(a === b || (b.length > 12 && W.dist(a, b) <= 1), v); } };
      $q(qa, 'form').onsubmit = e => { e.preventDefault(); go(); }; i.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(); } };
      $q(qa, '#hn').onclick = e => { open++; hint(); $q(qa, '#mask').textContent = ans.slice(0, open).join(' ') + (open < ans.length ? ' …' : ''); if (open >= ans.length) e.currentTarget.disabled = true; i.focus(); };
      $q(qa, '#dk').onclick = () => settle(false); return () => { i.disabled = true; $q(qa, '.btns').hidden = true; $q(qa, 'form button').hidden = true; };
    },
    say: (qa, w, s, settle) => {
      if (!SR) { W.put(qa, H`<p class="warnbox">Trình duyệt này chưa nhận giọng nói. Mở bằng Chrome hoặc Edge để máy chấm. Bạn vẫn có thể nghe mẫu, đọc theo rồi tự chấm.</p><div class="btns mid"><button class="btn" id="n0">Chưa đọc được</button><button class="btn main" id="n1">Đọc được</button></div>`); $q(qa, '#n0').onclick = () => settle(false); $q(qa, '#n1').onclick = () => settle(true); return () => { $q(qa, '.btns').hidden = true; }; }
      W.put(qa, H`<button class="mic" id="mic" aria-label="Bấm rồi đọc">${ic('mic')}</button><p id="heard" class="hint">Bấm micro rồi đọc to</p><div class="btns mid"><button class="btn small" id="dk">Bỏ qua</button></div>`);
      let r = null, tries = 0; const h = $q(qa, '#heard'), m = $q(qa, '#mic');
      m.onclick = () => {
        if (r) return r.stop(); speechSynthesis && speechSynthesis.cancel(); r = new SR(); r.lang = W.S.cfg.accent; r.maxAlternatives = 5; r.interimResults = false; let got = null; m.classList.add('on'); h.textContent = 'Đang nghe…';
        r.onresult = e => { got = [...e.results[0]].map(a => a.transcript); };
        r.onerror = e => { h.textContent = { 'not-allowed': 'Chưa có quyền dùng micro. Hãy cho phép trong trình duyệt.', 'no-speech': 'Không nghe thấy gì, thử đọc to hơn.', network: 'Nhận giọng nói cần có mạng.' }[e.error] || 'Chưa nghe được, thử lại nhé.'; };
        r.onend = () => { r = null; m.classList.remove('on'); if (!got || qa.classList.contains('done')) return; const t = bare(w.en), sc = x => { const y = bare(x); return y ? 1 - W.dist(y, t) / Math.max(y.length, t.length) : 0; }, best = got.sort((a, b) => sc(b) - sc(a))[0], p = Math.round(sc(best) * 100); tries++; if (p >= 85) settle(true, best); else if (tries >= 3) settle(false, best); else W.put(h, H`Máy nghe ra “<b>${best}</b>”, giống ${p}%. Còn ${3 - tries} lần thử.`); };
        try { r.start(); } catch (e) { r = null; m.classList.remove('on'); }
      };
      $q(qa, '#dk').onclick = () => settle(false); return () => { if (r) { r.onend = null; r.abort(); r = null; } m.hidden = true; $q(qa, '.btns').hidden = true; };
    },
  };
  W.runs = {};
}
