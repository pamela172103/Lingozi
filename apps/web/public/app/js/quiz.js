// Game 5: Nhìn hình đoán từ. 5 câu mỗi lượt, 4 đáp án, có giờ. Hình chưa gặp và từ hay sai được hỏi trước.
const QUIZ_N = 5, QUIZ_PASS = 3;
if (!save.seen) save.seen = {};
if (!save.best) save.best = {};
const Quiz = {
  start(n, api) {
    this.api = api; this.n = n; this.L = QUIZ_LEVELS[n];
    this.over = false; this.at = 0; this.right = 0; this.hint = 2; this.missed = new Set(); this.marks = [];
    this.qs = this.build();
    $('#stage').innerHTML = '<div id="qpic"></div><div id="qask"></div><div id="wait"><i></i></div><div id="qopts"></div>';
    this.ask();
    cancelAnimationFrame(this.raf); let last = performance.now();
    const loop = now => { this.tick(Math.min(0.1, Math.max(0, (now - last) / 1000))); last = now; this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  },
  build() {
    const L = this.L;
    if (L.make) {
      const out = [], ids = new Set();
      for (let k = 0; out.length < QUIZ_N && k < 200; k++) { const q = QUIZ_MAKE[L.make](); if (!ids.has(q.id)) { ids.add(q.id); out.push(q); } }
      while (out.length < QUIZ_N) out.push(QUIZ_MAKE[L.make]());
      out.forEach(q => shuffle(q.options)); return out;
    }
    const all = QUIZ_WORDS[L.set], clash = (a, b) => QUIZ_CLASH.some(c => c.includes(a) && c.includes(b));
    return all.map(w => ({ w, s: (save.miss[w.key] || 0) * 2 - (save.seen[w.key] || 0) + Math.random() })).sort((a, b) => b.s - a.s).slice(0, QUIZ_N).map(({ w }) => ({
      ask: QUIZ_PLURAL.includes(w.en) ? 'What are these?' : QUIZ_ASK[L.set] || 'What is this?', pic: w.pic, right: w.en, word: w, options: shuffle([w.en, ...shuffle(all.filter(o => o !== w && !clash(o.en, w.en))).slice(0, 3).map(o => o.en)]),
    }));
  },
  ask() {
    const q = this.q = this.qs[this.at], p = $('#qpic'); this.left = this.L.time; this.lock = false;
    p.className = q.wide ? 'wide' : ''; p.textContent = '';
    if (q.html) p.innerHTML = q.html;
    else if (/^img\//.test(q.pic)) { const i = el('', 'img'); i.src = q.pic; i.alt = ''; p.append(i); }
    else { const s = el('emo', 'span'); s.textContent = q.pic; p.append(s); }
    void p.offsetWidth; p.classList.add('in');
    $('#qask').textContent = q.ask;
    const box = $('#qopts'); box.textContent = ''; box.className = this.L.make ? 'long' : '';
    q.options.forEach(t => { const b = el('opt', 'button'); b.textContent = t; b.onclick = () => this.answer(t, b); box.append(b); });
    toast(this.at ? `Câu ${this.at + 1}/${QUIZ_N}` : 'Nhìn hình, chọn đáp án đúng', this.at ? '' : `${this.L.time} giây mỗi câu, đúng ${QUIZ_PASS}/${QUIZ_N} là qua`);
    this.size(); this.draw();
  },
  tick(dt) {
    if (this.over || this.lock) return;
    this.left -= dt; const p = Math.max(0, this.left / this.L.time), i = $('#wait i');
    i.style.width = p * 100 + '%'; i.style.background = p > 0.5 ? '#36c275' : p > 0.25 ? '#f6b52e' : '#e8385a';
    if (this.left <= 0) this.answer(null);
  },
  answer(t, b) {
    if (this.over || this.lock) return;
    this.lock = true; const q = this.q, w = q.word, ok = t === q.right;
    document.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (o.textContent === q.right) o.classList.add('good'); });
    if (ok) { this.right++; noteOk(w); sfx.ok(); } else { if (b) b.classList.add('wrong'); this.missed.add(w.key); noteMiss(w); sfx.no(); }
    save.seen[w.key] = (save.seen[w.key] || 0) + 1; persist();
    this.marks.push(ok); speak(q.right);
    toast(q.right, q.vi || w.vi, ok ? 'yes' : 'no'); this.draw(); this.at++;
    const a = this.api, last = this.at >= QUIZ_N;
    if (last) return this.finish();
    setTimeout(() => { if (this.api === a && !this.over) this.ask(); }, ok ? 1500 : 2700);
  },
  finish() {
    this.over = true; const { api, missed, right, n } = this, words = [...new Map(this.qs.map(q => [q.word.key, q.word])).values()], win = right >= QUIZ_PASS;
    const old = save.best[n] || 0; save.best[n] = Math.max(old, right); persist();
    setTimeout(() => api.end(win, `Đúng ${right}/${QUIZ_N} câu${right > old && old ? ', kỷ lục mới' : ''}.`, words, missed), 2300);
  },
  draw() {
    $('#stat').innerHTML = [...Array(QUIZ_N).keys()].map(i => `<i class="dot ${this.marks[i] === undefined ? (i === this.at ? 'now' : '') : this.marks[i] ? 'y' : 'n'}"></i>`).join('');
    bar.set('#btHint', this.hint);
  },
  act(a) {
    if (a !== 'hint' || this.over || this.lock || this.hint <= 0) return;
    const wrong = shuffle([...document.querySelectorAll('.opt')].filter(o => o.textContent !== this.q.right && !o.disabled)); if (wrong.length < 3) return;
    this.hint--; wrong.slice(0, 2).forEach(o => { o.disabled = true; o.classList.add('gone'); }); sfx.hold(); this.draw();
  },
  size() { const p = $('#qpic'), e = p && p.querySelector('.emo'); if (e) e.style.fontSize = Math.min(p.clientHeight * 0.68, p.clientWidth * 0.55, 230) + 'px'; },
  resize() { this.size(); },
  stop() { this.over = true; cancelAnimationFrame(this.raf); },
};
