// Game 1: Xếp ô từ. Chọn nhóm (hoặc khay giữ) rồi chạm từ, hoặc kéo từ thả vào nhóm.
const Tiles = {
  start(n, api) {
    this.api = api; this.n = n; const L = this.L = TILE_LEVELS[n];
    this.over = false; this.hearts = 5; this.look = 5; this.hint = 3; this.mix = 1; this.looking = false;
    this.missed = new Set(); this.held = []; this.active = 0;
    // Vị trí ô, đơn vị = chiều rộng / chiều cao ô, tâm bàn ở (0,0)
    const pos = [];
    L.layers.forEach((rows, z) => rows.forEach((c, r) => {
      for (let i = 0; i < c; i++) pos.push({ x: i - (c - 1) / 2, y: r - (rows.length - 1) / 2 - z * 0.14, z });
    }));
    const per = L.cats.map((_, i) => Math.floor(pos.length / L.cats.length) + (i < pos.length % L.cats.length ? 1 : 0));
    const cats = shuffle([...L.cats]);
    this.need = {}; this.got = {}; const words = [];
    cats.forEach((c, i) => { const ws = pickWords(c, per[i]); this.need[c] = ws.length; this.got[c] = 0; words.push(...ws); });
    if (words.length !== pos.length) throw new Error('Level ' + (n + 1) + ' thiếu từ');
    this.words = words;
    this.open = cats.slice(0, L.slots); this.queue = cats.slice(L.slots);
    this.tiles = pos.map((p, i) => ({ ...p, i }));
    this.tiles.forEach(t => { t.cover = this.tiles.filter(u => u.z > t.z && Math.abs(u.x - t.x) < 0.95 && Math.abs(u.y - t.y) < 0.9); });
    this.deal(n < 3 ? 0.6 : 0.25);
    this.build();
    toast('Chọn nhóm rồi chạm vào từ', 'Từ chưa có nhóm thì đưa vào khay giữ');
  },
  board() { return this.tiles.filter(t => !t.gone); },
  isFree(t) { return !t.gone && t.cover.every(u => u.gone); },

  // Chia từ ngẫu nhiên, chỉ nhận ván mà máy chơi thử thắng được.
  deal(target) {
    const b = this.board(), pool = b[0].w ? b.map(t => t.w) : this.words;
    let best = -1, keep = null;
    for (let k = 0; k < 80 && best < target; k++) {
      const ws = shuffle([...pool]); b.forEach((t, i) => { t.w = ws[i]; });
      let win = 0; for (let j = 0; j < 20; j++) win += this.sim();
      if (win / 20 > best) { best = win / 20; keep = ws; }
    }
    b.forEach((t, i) => { t.w = keep[i]; });
    this.rate = best;
  },
  sim() {
    const gone = new Set(this.tiles.filter(t => t.gone)), left = { ...this.need };
    for (const c in left) left[c] -= this.got[c];
    let hold = this.held.map(w => w.cat); const open = [...this.open].filter(Boolean), q = [...this.queue];
    const take = c => { if (--left[c] === 0) { open.splice(open.indexOf(c), 1); if (q.length) open.push(q.shift()); } };
    for (;;) {
      const h = hold.findIndex(c => open.includes(c));
      if (h >= 0) { take(hold.splice(h, 1)[0]); continue; }
      const free = this.tiles.filter(t => !gone.has(t) && t.cover.every(u => gone.has(u)));
      if (!free.length) return hold.length ? 0 : 1;
      const m = free.find(t => open.includes(t.w.cat));
      if (m) { gone.add(m); take(m.w.cat); continue; }
      if (hold.length >= this.L.hold) return 0;
      const t = free[rnd(free.length)]; gone.add(t); hold.push(t.w.cat);
    }
  },

  build() {
    const st = $('#stage'); st.textContent = '';
    this.tiles.forEach(t => {
      if (t.gone) return;
      t.el = el('tile', 'button'); t.el.textContent = t.w.en; st.append(t.el);
      this.grab(t.el, () => t);
    });
    this.lastH = 0; this.draw();
  },
  layout() {
    const st = $('#stage'), W = st.clientWidth, H = this.lastH = st.clientHeight;
    const cols = Math.max(...this.tiles.map(t => Math.abs(t.x))) * 2 + 1, top = Math.min(...this.tiles.map(t => t.y)), bot = Math.max(...this.tiles.map(t => t.y));
    const cw = Math.min(112, (W - 14) / cols), ch = Math.min(68, (H - 14) / (bot - top + 1)), w = cw - 5, h = ch - 6;
    this.tiles.forEach(t => {
      if (t.gone) return; const s = t.el.style;
      s.width = w + 'px'; s.height = h + 'px'; s.zIndex = t.z * 10 + 1;
      s.left = W / 2 + t.x * cw - w / 2 + 'px'; s.top = H / 2 + (t.y - (top + bot) / 2) * ch - h / 2 + 'px';
      s.fontSize = fitFont(t.w.en, w - 10, h - 4, 19) + 'px';
    });
  },
  draw() {
    this.board().forEach(t => t.el.classList.toggle('cov', !this.isFree(t)));
    const box = $('#slots'); box.textContent = '';
    this.open.forEach((c, i) => {
      const s = el('slot' + (c ? ' on' : '') + (this.active === i ? ' active' : ''), 'button'); s.dataset.slot = i;
      if (c) {
        const a = el('', 'b'), v = el('', 'small'), e = el('', 'em');
        a.textContent = CATS[c].name; v.textContent = CATS[c].vi; e.textContent = this.got[c] + '/' + this.need[c];
        s.append(a, v, e); s.onclick = () => { this.active = i; sfx.hold(); this.draw(); };
      } else s.disabled = true;
      box.append(s);
    });
    const h = $('#hold'); h.textContent = ''; h.className = this.active === 'hold' ? 'active' : ''; h.dataset.slot = 'hold';
    const lab = el('lab', 'button'); lab.textContent = 'Khay giữ'; h.append(lab);
    h.onclick = e => { if (!e.target.closest('.tile')) { this.active = 'hold'; sfx.hold(); this.draw(); } };
    for (let i = 0; i < this.L.hold; i++) h.append(el('cell'));
    for (let i = 0; i < this.L.hold; i++) {
      const c = h.children[i + 1], w = this.held[i];
      if (w) {
        const b = el('tile', 'button'); b.textContent = w.en; c.append(b);
        b.style.fontSize = fitFont(w.en, c.clientWidth - 6, 40, 16) + 'px';
        this.grab(b, () => ({ w, el: b, held: true }));
      }
    }
    $('#stat').innerHTML = '<span class="h">' + '♥'.repeat(this.hearts) + '</span><span class="o">' + '♥'.repeat(5 - this.hearts) + '</span>';
    bar.set('#btLook', this.look, this.looking); bar.set('#btHint', this.hint); bar.set('#btMix', this.mix);
    if ($('#stage').clientHeight !== this.lastH) this.layout(); // khay hoặc tên nhóm đổi chiều cao
  },

  // Chạm = gửi vào nhóm đang chọn. Kéo = thả vào nhóm bất kỳ.
  grab(node, get) {
    node.onpointerdown = e => {
      const t = get(); if (this.over || (!t.held && !this.isFree(t))) return;
      e.preventDefault(); node.setPointerCapture(e.pointerId);
      const x0 = e.clientX, y0 = e.clientY; let g = null;
      node.onpointermove = m => {
        if (!g && Math.hypot(m.clientX - x0, m.clientY - y0) > 9) { g = this.ghost(node); g.classList.add('drag'); node.style.opacity = 0.25; }
        if (g) g.style.translate = `${m.clientX - x0}px ${m.clientY - y0}px`;
      };
      const end = m => {
        node.onpointermove = node.onpointerup = node.onpointercancel = null; node.style.opacity = '';
        if (g) g.remove();
        if (m.type === 'pointercancel') return;
        if (!g) return this.send(t, this.active);
        const d = document.elementsFromPoint(m.clientX, m.clientY).map(n => n.closest('[data-slot]')).find(Boolean);
        if (d) this.send(t, d.dataset.slot === 'hold' ? 'hold' : +d.dataset.slot, true);
      };
      node.onpointerup = node.onpointercancel = end;
    };
  },
  ghost(node) {
    const r = node.getBoundingClientRect(), g = node.cloneNode(true); g.classList.add('fly');
    Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: '' });
    $('#app').append(g); return g;
  },
  send(t, to, dragged) {
    if (this.over) return;
    const w = t.w;
    if (this.looking && !dragged) {
      this.looking = false; this.look--; speak(fullForm(w)); toast(fullForm(w), w.vi); return this.draw();
    }
    if (to === 'hold') {
      if (t.held) return;
      if (this.held.length >= this.L.hold) { toast('Khay giữ đã đầy', 'Đưa bớt từ trong khay vào nhóm', 'no'); return sfx.no(); }
      this.fly(t, $('#hold').children[this.held.length + 1]); this.remove(t); this.held.push(w);
      sfx.hold(); speak(w.en); toast(w.en, 'Đang giữ trong khay');
      this.draw(); return this.check();
    }
    const c = this.open[to]; if (!c) return;
    if (w.cat !== c) {
      this.hearts--; this.missed.add(w.key); noteMiss(w); sfx.no(); speak(fullForm(w));
      t.el.classList.remove('bad'); void t.el.offsetWidth; t.el.classList.add('bad'); setTimeout(() => t.el.classList.remove('bad'), 420);
      toast(w.en + ' không thuộc ' + CATS[c].name, w.vi, 'no');
      if (t.held) setTimeout(() => this.draw(), 420); else this.draw();
      return this.check();
    }
    this.fly(t, $('#slots').children[to]); this.remove(t); this.got[c]++;
    if (!this.missed.has(w.key)) noteOk(w);
    sfx.ok(); speak(fullForm(w)); toast(fullForm(w), w.vi, 'yes');
    if (this.got[c] === this.need[c]) {
      sfx.group(); this.open[to] = this.queue.shift() || null;
      toast('Xong nhóm ' + CATS[c].name, this.open[to] ? 'Nhóm mới: ' + CATS[this.open[to]].name : fullForm(w) + ': ' + w.vi, 'yes');
      if (!this.open[to]) { const k = this.open.findIndex(Boolean); this.active = k < 0 ? 0 : k; }
    }
    this.draw(); $('#slots').children[to].classList.add('pop'); this.check();
  },
  remove(t) {
    if (t.held) this.held.splice(this.held.indexOf(t.w), 1);
    else { t.gone = true; t.el.remove(); }
  },
  fly(t, dest) {
    const a = t.el.getBoundingClientRect(), b = dest.getBoundingClientRect(), g = this.ghost(t.el);
    g.animate([{ transform: 'none' }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.6)`, opacity: 0.6 }], { duration: 260, easing: 'ease-in' });
    setTimeout(() => g.remove(), 250);
  },
  check() {
    const b = this.board();
    if (!b.length && !this.held.length) return this.finish(true);
    if (this.hearts <= 0) return this.finish(false, 'Bạn đã hết tim.');
    const can = [...b.filter(t => this.isFree(t)).map(t => t.w), ...this.held].some(w => this.open.includes(w.cat));
    if (!can && this.held.length >= this.L.hold) this.finish(false, 'Khay giữ đã đầy và không còn từ nào xếp được.');
  },
  finish(win, why) {
    this.over = true; const { api, words, missed } = this;
    setTimeout(() => api.end(win, why, words, missed), 650);
  },
  act(a) {
    if (this.over) return;
    if (a === 'look' && (this.look > 0)) { this.looking = !this.looking; if (this.looking) toast('Chạm một từ để xem nghĩa'); }
    if (a === 'hint' && this.hint > 0) {
      const h = this.held.findIndex(w => this.open.includes(w.cat)), t = this.board().find(u => this.isFree(u) && this.open.includes(u.w.cat));
      const w = h >= 0 ? this.held[h] : t && t.w; this.hint--;
      if (w) this.active = this.open.indexOf(w.cat); else this.active = 'hold';
      this.draw();
      if (w) (h >= 0 ? $('#hold').children[h + 1].firstChild : t.el).classList.add('tip');
      if (t && h < 0) setTimeout(() => t.el.classList.remove('tip'), 2900);
      return toast(w ? w.en + ' thuộc ' + CATS[w.cat].name : 'Chưa có từ nào xếp được', w ? w.vi : 'Đưa một từ vào khay giữ');
    }
    if (a === 'mix' && this.mix > 0 && this.board().length > 1) { this.mix--; this.deal(0.4); this.build(); return toast('Đã xáo lại các từ'); }
    this.draw();
  },
  resize() { this.layout(); },
  stop() { this.over = true; },
};
