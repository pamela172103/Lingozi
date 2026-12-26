// Game 6: Xâu hạt chữ. Mọi hạt nằm chung một lớp và trượt tới vị trí mới: cột, khay, hoặc dây.
const Spell = {
  start(n, api) {
    this.api = api; this.n = n; const L = this.L = SPELL_LEVELS[n];
    this.over = false; this.busy = false; this.look = 3; this.hint = 3; this.mix = 1; this.missed = new Set(); this.slips = {}; this.done = 0;
    this.words = L.words.map(w => ({ w, s: (save.miss[w.key] || 0) + Math.random() })).sort((a, b) => b.s - a.s).slice(0, L.n).map(o => o.w);
    shuffle(this.words); this.by = {}; this.words.forEach(w => { this.by[w.en] = w; });
    this.hidden = !!L.listen && canSpeak();
    const s = SpellCore.deal(this.words.map(w => w.en), L); this.rate = s.rate;
    // Đổi chữ thành hạt có hình
    this.s = s; this.cols = s.cols.map(c => c.map(ch => ({ ch }))); this.tray = []; this.line = s.act.map(a => ({ ...a, on: [], ghost: new Set(), peek: false })); this.q = s.q;
    $('#stage').innerHTML = '<div id="strings"></div><div id="cups"></div><div id="field"></div><div id="beads"></div>';
    for (let i = 0; i < L.tray; i++) $('#cups').append(el('cupcell'));
    this.cols.flat().forEach(b => {
      b.el = el('bead', 'button'); b.el.textContent = b.ch; b.el.style.setProperty('--b', beadColor(b.ch)); b.el.onclick = () => this.tap(b); $('#beads').append(b.el);
    });
    this.panels(); this.layout(true); this.draw(); toast(L.listen && !this.hidden ? 'Nhìn hình rồi viết từ' : L.tip, 'Khay đầy mà không xâu được nữa là thua'); this.say();
  },
  shown(a, i) {
    const m = this.L.show, last = a.w.length - 1;
    return a.peek || a.ghost.has(i) || m === 'all' || (m === 'ends' && (i === 0 || i === last)) || (m === 'first' && i === 0);
  },
  panels() {
    const box = $('#strings'); box.textContent = '';
    this.line.forEach((a, k) => {
      const p = el('strand' + (a ? '' : ' empty'), 'button'); box.append(p); if (!a) { p.disabled = true; return; }
      const w = this.by[a.w], pic = el('spic', 'span'), r = el('sbody', 'span'), v = el('svi', 'span'), line = el('sline', 'span'), hide = this.hidden && a.i < a.w.length;
      if (hide) pic.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M17 9a4 4 0 0 1 0 6M19.500 6.500a8 8 0 0 1 0 11"/></svg>'; else pic.textContent = w.pic;
      v.textContent = hide ? 'Nghe và viết' : w.vi;
      for (let i = 0; i < a.w.length; i++) { const h = el('hole' + (i === a.i ? ' now' : ''), 'span'); if (i >= a.i && this.shown(a, i)) h.textContent = a.w[i]; line.append(h); }
      p.setAttribute('aria-label', 'Nghe lại từ'); p.onclick = () => speak(a.w); r.append(v, line); p.append(pic, r);
    });
  },
  // Tính chỗ đứng cho mọi hạt
  layout(now) {
    const st = $('#beads'), o = st.getBoundingClientRect(), f = $('#field').getBoundingClientRect(), n = this.cols.length, rows = this.rows = this.rows && !now ? this.rows : Math.max(...this.cols.map(c => c.length));
    if (!o.width) return;
    if (now) st.classList.add('still');
    const set = (b, x, y, d) => { Object.assign(b.el.style, { width: d + 'px', height: d + 'px', left: x - o.left - d / 2 + 'px', top: y - o.top - d / 2 + 'px', fontSize: d * 0.62 + 'px' }); };
    const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, Math.min(r.width, r.height)]; };
    const step = Math.min(66, f.width / n, f.height / rows), d = step - 5, x0 = f.left + f.width / 2 - (n - 1) / 2 * Math.min(78, f.width / n), dx = Math.min(78, f.width / n);
    this.cols.forEach((c, i) => c.forEach((b, j) => { set(b, x0 + i * dx, f.top + step * (j + 0.5), d); b.el.classList.toggle('front', j === 0); b.el.classList.toggle('back', j > 0); }));
    const cells = $('#cups').children;
    this.tray.forEach((b, i) => { const [x, y, z] = mid(cells[i]); set(b, x, y, z - 4); b.el.classList.remove('back'); b.el.classList.add('front'); });
    this.line.forEach((a, k) => { if (!a) return; const holes = $('#strings').children[k].querySelectorAll('.hole'); a.on.forEach((b, i) => { const [x, y, z] = mid(holes[i]); set(b, x, y, z); b.el.classList.remove('back', 'front'); b.el.classList.add('strung'); }); });
    if (now) { void st.offsetWidth; st.classList.remove('still'); }
  },
  need(ch) { return this.line.findIndex(a => a && a.i < a.w.length && a.w[a.i] === ch); },
  fronts() { return [...this.tray, ...this.cols.filter(c => c.length).map(c => c[0])]; },
  tap(b) {
    if (this.over || this.busy) return;
    const c = this.cols.find(x => x[0] === b), t = this.tray.indexOf(b); if (!c && t < 0) return;
    const k = this.need(b.ch);
    if (k < 0) {
      if (t >= 0 || this.tray.length >= this.L.tray) { sfx.no(); this.shake(b); toast(t >= 0 ? `Chưa cần chữ ${b.ch}` : 'Khay giữ đã đầy', t >= 0 ? 'Chữ này để dành cho sau' : 'Tìm chữ kế tiếp của từ', 'no'); return; }
      // Bỏ qua chữ đúng đang có sẵn thì tính là chưa thuộc chính tả của từ đó
      const ready = this.line.find(a => a && this.fronts().some(x => x.ch === a.w[a.i]));
      if (ready) this.slip(ready);
      c.shift(); this.tray.push(b); sfx.hold(); this.layout(); this.draw(); return this.check();
    }
    if (c) c.shift(); else this.tray.splice(t, 1);
    const a = this.line[k]; a.on.push(b); a.i++; b.el.disabled = true;
    beep([392 + a.i * 45], 'sine', 0.12); this.panels(); this.layout(); this.draw();
    if (a.i === a.w.length) return this.complete(k);
    this.check();
  },
  slip(a, sure) {
    this.slips[a.w] = (this.slips[a.w] || 0) + (sure ? 2 : 1); const w = this.by[a.w];
    if (this.slips[a.w] >= 2 && !this.missed.has(w.key)) { this.missed.add(w.key); noteMiss(w); }
  },
  shake(b) { b.el.classList.remove('bad'); void b.el.offsetWidth; b.el.classList.add('bad'); setTimeout(() => b.el.classList.remove('bad'), 420); },
  complete(k) {
    const a = this.line[k], w = this.by[a.w], api = this.api; this.busy = true; this.done++;
    if (!this.missed.has(w.key)) noteOk(w);
    this.draw(); $('#strings').children[k].classList.add('won'); a.on.forEach((b, i) => setTimeout(() => b.el.classList.add('hop'), i * 55));
    setTimeout(() => sfx.group(), 120); speak(a.w); toast(a.w, w.vi, 'yes');
    if (this.done === this.words.length) return this.finish(true);
    setTimeout(() => {
      if (this.api !== api || this.over) return;
      a.on.forEach(b => b.el.remove()); this.line[k] = this.q.length ? { w: this.q.shift(), i: 0, on: [], ghost: new Set(), peek: false } : null;
      this.busy = false; this.panels(); this.layout(); this.draw(); if (this.line[k]) speak(this.line[k].w); this.check();
    }, 1500);
  },
  say() { const a = this.line.find(Boolean); if (a) speak(a.w); },
  check() {
    if (this.busy || this.over || this.tray.length < this.L.tray) return;
    if (this.fronts().some(b => this.need(b.ch) >= 0)) return toast('Khay đầy rồi, cẩn thận!', 'Vẫn còn chữ xâu được');
    this.line.forEach(a => a && this.slip(a, true)); this.finish(false, 'Khay đã đầy, không còn chữ nào xâu được.');
  },
  draw() {
    const n = this.tray.length, m = this.L.tray;
    $('#stat').textContent = `${this.done}/${this.words.length} từ`; $('#cups').classList.toggle('hotcup', n >= m - 1);
    bar.set('#btLook', this.look); bar.set('#btHint', this.hint); bar.set('#btMix', this.mix);
  },
  finish(win, why) {
    this.over = true; const { api, words, missed } = this; setTimeout(() => api.end(win, why, words, missed), win ? 1900 : 1300);
  },
  state() { return { cols: this.cols.map(c => c.map(b => b.ch)), tray: this.tray.map(b => b.ch), act: this.line.map(a => a && { w: a.w, i: a.i }), q: [...this.q] }; },
  // Nút dưới cùng: Tra từ hiện cả từ, Gợi ý chỉ chữ kế tiếp, Xáo từ đổi chỗ hạt
  act(a) {
    if (this.over || this.busy) return;
    const x = this.line.find(y => y && !y.peek);
    if (a === 'look' && this.look > 0 && x) { this.look--; x.peek = true; this.slip(x, true); this.panels(); this.layout(); speak(x.w); toast(x.w, this.by[x.w].vi); }
    if (a === 'hint' && this.hint > 0) this.pointNext();
    if (a === 'mix' && this.mix > 0 && this.cols.flat().length > 1) this.shuffleBoard();
    this.draw();
  },
  pointNext() {
    // Ưu tiên chữ lấy được ngay
    const f = this.fronts(), a = this.line.find(x => x && f.some(b => b.ch === x.w[x.i])) || this.line.find(Boolean); if (!a) return;
    const ch = a.w[a.i], b = f.find(x => x.ch === ch) || this.cols.flat().find(x => x.ch === ch);
    this.hint--; this.slip(a); a.ghost.add(a.i); this.panels(); this.layout();
    if (b) { b.el.classList.add('glow'); setTimeout(() => b.el.classList.remove('glow'), 2200); }
    toast(`Chữ kế tiếp là ${ch}`, f.includes(b) ? 'Hạt đang nhấp nháy' : 'Hạt này còn nằm dưới, gỡ các hạt bên trên trước');
  },
  shuffleBoard() {
    const pos = this.cols.map(c => c.length), all = this.cols.flat(); let best = null, top = -1;
    for (let t = 0; t < 60 && top < 0.7; t++) { shuffle(all); let i = 0; const cols = pos.map(n => all.slice(i, i += n)), s = { ...this.state(), cols: cols.map(c => c.map(b => b.ch)) }, r = SpellCore.rate(s, this.L.tray, 15); if (r > top) { top = r; best = cols; } }
    this.mix--; this.cols = best; this.layout(); toast('Đã xáo lại các hạt'); this.check();
  },
  resize() { this.layout(true); },
  stop() { this.over = true; },
};
