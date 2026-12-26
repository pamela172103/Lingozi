// Game 2: Bong bóng từ. Kéo (hoặc chạm lần lượt) hai bong bóng cùng nhóm để nhập. Đủ 4 từ thì nổ.
const GROUP = 4;
const DONE_COLORS = ['#ffc93c', '#ff8fa3', '#7ee081', '#ffa65c', '#c9a2ff', '#6fe3e1', '#f7f08a'];
const Bubbles = {
  start(n, api) {
    this.api = api; this.n = n; const L = this.L = BUBBLE_LEVELS[n];
    this.over = false; this.look = 5; this.hint = 3; this.looking = false; this.sel = null; this.drag = null;
    this.missed = new Set(); this.done = 0; this.total = L.cats.length;
    this.moves = this.total * (GROUP - 1) + L.extra;
    this.words = shuffle(L.cats.flatMap(c => pickWords(c, GROUP)));
    const st = $('#stage'); st.textContent = '';
    this.size();
    this.list = [];
    this.words.forEach(w => this.add([w], this.R + Math.random() * (this.W - 2 * this.R), this.R + Math.random() * (this.H - 2 * this.R)));
    for (let i = 0; i < 240; i++) this.step();
    this.draw();
    toast('Kéo hai từ cùng nhóm vào nhau', L.hint || 'Đủ 4 từ là xong một nhóm');
    cancelAnimationFrame(this.raf);
    const loop = () => { this.step(); this.paint(); this.raf = requestAnimationFrame(loop); }; loop();
  },
  size() {
    const st = $('#stage'); this.W = st.clientWidth; this.H = st.clientHeight;
    this.R = Math.max(30, Math.min(50, Math.sqrt(this.W * this.H * 0.62 / (this.words.length * Math.PI))));
  },
  add(words, x, y) {
    const b = { words, cat: words[0].cat, x, y, vx: 0, vy: 0, el: el('bub'), ph: Math.random() * 6 };
    $('#stage').append(b.el); this.list.push(b); this.face(b); this.grab(b); return b;
  },
  face(b) {
    const k = b.words.length; b.r = this.R * Math.sqrt(k) * (k > 1 ? 1.04 : 1);
    b.el.style.width = b.el.style.height = 2 * b.r + 'px';
    b.el.classList.toggle('multi', k > 1); b.el.textContent = '';
    const lineW = 2 * b.r * (k === 1 ? 0.88 : k === 2 ? 0.86 : 0.78);
    if (b.done) { const t = el('', 'b'); t.textContent = CATS[b.cat].name; b.el.append(t); }
    b.words.forEach(w => {
      const s = el('', 'span'); s.textContent = w.en; s.style.maxWidth = lineW + 'px';
      s.style.fontSize = fitFont(w.en, lineW, k === 1 ? b.r * 1.1 : b.r * 1.35 / k, k === 1 ? 19 : 18) + 'px'; b.el.append(s);
    });
  },
  step() {
    const L = this.list, t = (this.t = (this.t || 0) + 0.016);
    for (const b of L) {
      if (b === this.drag) continue;
      b.vx = (b.vx + (this.W / 2 - b.x) * 0.0004 + Math.sin(t + b.ph) * 0.008) * 0.9;
      b.vy = (b.vy + (this.H / 2 - b.y) * 0.0004 + Math.cos(t * 0.8 + b.ph) * 0.008) * 0.9;
      b.x += b.vx; b.y += b.vy;
    }
    for (let k = 0; k < 5; k++) {
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const a = L[i], b = L[j]; if (a === this.drag || b === this.drag) continue;
        let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); const m = a.r + b.r + 2;
        if (d >= m) continue;
        if (d < 0.01) { dx = Math.random() - 0.5; dy = 0.5; d = Math.hypot(dx, dy); }
        const p = (m - d) * 0.35 / d, wa = b.r / (a.r + b.r) * 2, wb = 2 - wa;
        a.x -= dx * p * wa; a.y -= dy * p * wa; b.x += dx * p * wb; b.y += dy * p * wb;
      }
      for (const b of L) if (b !== this.drag) {
        b.x = Math.max(b.r, Math.min(this.W - b.r, b.x)); b.y = Math.max(b.r, Math.min(this.H - b.r, b.y));
      }
    }
  },
  paint() { for (const b of this.list) b.el.style.transform = `translate(${b.x - b.r}px,${b.y - b.r}px)`; },
  draw() {
    $('#stat').innerHTML = 'Còn <span class="h">' + this.moves + '</span> lượt';
    $('#prog i').style.width = this.done / this.total * 100 + '%'; $('#prog span').textContent = this.done + '/' + this.total + ' nhóm';
    this.list.forEach(b => b.el.classList.toggle('sel', b === this.sel));
    bar.set('#btLook', this.look, this.looking); bar.set('#btHint', this.hint);
    this.H = $('#stage').clientHeight;
  },
  target(b) {
    let best = null, bd = 1;
    for (const o of this.list) if (o !== b && !o.done) {
      const d = Math.hypot(o.x - b.x, o.y - b.y) / (Math.max(o.r, b.r) * 1.05); if (d < bd) { bd = d; best = o; }
    }
    return best;
  },
  grab(b) {
    b.el.onpointerdown = e => {
      if (this.over || b.done || this.drag) return;
      e.preventDefault(); b.el.setPointerCapture(e.pointerId);
      const x0 = e.clientX, y0 = e.clientY, bx = b.x, by = b.y; let moved = false;
      b.el.onpointermove = m => {
        const dx = m.clientX - x0, dy = m.clientY - y0;
        if (!moved && Math.hypot(dx, dy) > 8) { moved = true; this.drag = b; b.el.classList.add('drag'); this.sel = null; this.draw(); }
        if (!moved) return;
        b.x = bx + dx; b.y = by + dy; const t = this.target(b);
        this.list.forEach(o => o.el.classList.toggle('over', o === t));
      };
      b.el.onpointerup = b.el.onpointercancel = m => {
        b.el.onpointermove = b.el.onpointerup = b.el.onpointercancel = null;
        b.el.classList.remove('drag'); this.drag = null; this.list.forEach(o => o.el.classList.remove('over'));
        if (m.type === 'pointercancel' || this.over) return;
        if (!moved) return this.tap(b);
        const t = this.target(b); if (t) this.merge(b, t);
      };
    };
  },
  tap(b) {
    if (this.looking) {
      this.looking = false; this.look--; speak(b.words.map(w => w.en).join(', '));
      toast(b.words.map(w => w.en).join(', '), b.words.map(w => w.vi).join(' / ')); return this.draw();
    }
    if (this.sel && this.sel !== b) { const s = this.sel; this.sel = null; return this.merge(s, b); }
    this.sel = this.sel === b ? null : b;
    if (this.sel) { speak(b.words.map(w => w.en).join(', ')); toast(b.words.map(w => w.en).join(', '), 'Chạm từ cùng nhóm để nhập'); }
    this.draw();
  },
  merge(a, b) {
    if (this.over || a.done || b.done) return;
    this.moves--;
    if (a.cat !== b.cat) {
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, ux = (a.x - b.x) / d, uy = (a.y - b.y) / d;
      a.vx = ux * 9; a.vy = uy * 9; b.vx = -ux * 5; b.vy = -uy * 5;
      [a, b].forEach(o => { o.words.forEach(w => { this.missed.add(w.key); noteMiss(w); }); o.el.classList.add('bad'); setTimeout(() => o.el.classList.remove('bad'), 450); });
      const m = o => o.words[0].en + ': ' + o.words[0].vi;
      sfx.no(); toast('Hai từ này khác nhóm', m(a) + '  /  ' + m(b), 'no');
      this.draw(); return this.check();
    }
    const w = a.words[0];
    b.words = b.words.concat(a.words); a.el.remove(); this.list.splice(this.list.indexOf(a), 1);
    if (b.words.length === GROUP) {
      b.done = true; this.done++; b.el.style.setProperty('--c', DONE_COLORS[(this.done - 1) % DONE_COLORS.length]); b.el.classList.add('done');
      b.words.forEach(x => { if (!this.missed.has(x.key)) noteOk(x); });
      sfx.group(); toast(CATS[b.cat].name + ' (' + CATS[b.cat].vi + ')', b.words.map(x => x.vi.includes(' = ') ? x.vi.split(' = ')[1] : x.vi).join(', '), 'yes');
      speak(b.words.map(fullForm).join(', '));
      setTimeout(() => {
        if (!this.list.includes(b)) return;
        this.list.splice(this.list.indexOf(b), 1);
        const f = b.el.style.transform; b.el.animate([{ transform: f, opacity: 1 }, { transform: f + ' scale(1.35)', opacity: 0 }], { duration: 260 }).onfinish = () => b.el.remove();
      }, 2200);
    } else { sfx.ok(); speak(w.en); toast(b.words.map(x => x.en).join(' + '), w.en + ': ' + w.vi, 'yes'); }
    this.face(b); this.draw(); b.el.classList.remove('tip'); this.check();
  },
  check() {
    if (this.done === this.total) return this.finish(true);
    if (this.moves <= 0) this.finish(false, 'Bạn đã hết lượt.');
  },
  finish(win, why) {
    this.over = true; const { api, words, missed } = this;
    setTimeout(() => api.end(win, why, words, missed), win ? 2500 : 900);
  },
  act(a) {
    if (this.over) return;
    if (a === 'look' && this.look > 0) { this.looking = !this.looking; if (this.looking) toast('Chạm một bong bóng để xem nghĩa'); }
    if (a === 'hint' && this.hint > 0) {
      const ls = this.list.filter(b => !b.done).sort((x, y) => y.words.length - x.words.length);
      const p = ls.find(b => ls.some(o => o !== b && o.cat === b.cat)), q = ls.find(o => o !== p && o.cat === p.cat);
      this.hint--; [p, q].forEach(b => { b.el.classList.remove('tip'); void b.el.offsetWidth; b.el.classList.add('tip'); setTimeout(() => b.el.classList.remove('tip'), 2900); });
      toast(p.words[0].en + ' và ' + q.words[0].en + ' cùng nhóm');
    }
    this.draw();
  },
  resize() { this.size(); this.list.forEach(b => this.face(b)); },
  stop() { this.over = true; cancelAnimationFrame(this.raf); },
};
