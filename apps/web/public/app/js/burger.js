// Game 3: Quán burger. Đọc/nghe câu gọi món, chạm nguyên liệu để xếp bánh từ dưới lên, rồi giao.
const Burger = {
  start(n, api) {
    this.api = api; this.n = n; const L = this.L = BURGER_LEVELS[n];
    this.over = false; this.hearts = 3; this.look = 5; this.hint = 3; this.looking = false;
    this.missed = new Set(); this.used = new Map(); this.total = L.guests || 5; this.served = 0; this.tips = 0; this.guest = null;
    $('#stage').innerHTML = '<div class="scene"><div id="guest"></div><button id="say" aria-label="Nghe lại câu gọi món"><span></span></button><div id="wait"><i></i></div></div>' +
      '<div class="table"><div id="stack"></div><button id="cupOut" aria-label="Bỏ đồ uống"></button><div class="side"><button id="undo">Bỏ lớp trên</button><button id="serve">Giao món</button></div></div><div id="bins"></div>';
    [...L.main, ...L.top, ...(L.drink || [])].forEach(id => {
      const b = el('bin', 'button'); b.dataset.id = id; b.innerHTML = icon(id); b.setAttribute('aria-label', id);
      if (L.labels) { const s = el('', 'span'); s.textContent = id; b.append(s); }
      b.onclick = () => this.pick(id, b); $('#bins').append(b);
    });
    $('#say').onclick = () => speak(this.order.text);
    $('#undo').onclick = () => { if (this.busy) return; if (this.stack.pop()) sfx.hold(); this.tray(); };
    $('#cupOut').onclick = () => { if (this.busy) return; this.drink = null; this.tray(); };
    $('#serve').onclick = () => this.serve();
    toast(L.tip); this.next();
    cancelAnimationFrame(this.raf); let last = performance.now();
    const loop = now => { this.tick(Math.min(0.1, Math.max(0, (now - last) / 1000))); last = now; this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  },
  // Chạy sau một lúc, bỏ qua nếu người chơi đã thoát hoặc chơi lại
  later(ms, f) { const a = this.api; setTimeout(() => { if (this.api === a && !this.stopped(a)) f(); }, ms); },
  stopped(a) { return this.over || this.api !== a; },

  next() {
    const old = this.order; let k = 0;
    do this.order = makeOrder(this.L); while (old && old.vi === this.order.vi && ++k < 20);
    const o = this.order; this.guest = newGuest(this.guest); this.stack = []; this.drink = null; this.busy = false; this.wrong = false;
    this.left = this.L.time; this.hidden = !!this.L.listen && canSpeak(); this.shownVi = false;
    [...Object.keys(o.need), ...o.terms].forEach(w => this.used.set(w, FOOD_WORD[w]));
    const g = $('#guest'); this.face('ok'); g.classList.remove('in', 'out'); void g.offsetWidth; g.classList.add('in');
    this.say(); this.tray(); this.draw(); speak(o.text);
  },
  say() {
    const s = $('#say span'), t = this.hidden ? 'Chạm để nghe lại' : this.order.text;
    s.textContent = t; $('#say').classList.toggle('ear', this.hidden); $('#say').classList.toggle('long', t.length > 85);
  },
  face(m) { this.mood = m; $('#guest').innerHTML = guestSvg(this.guest, m); },
  tick(dt) {
    if (this.over || this.busy || this.looking) return;
    this.left -= dt; const p = Math.max(0, this.left / this.L.time), i = $('#wait i');
    i.style.width = p * 100 + '%'; i.style.background = p > 0.5 ? '#36c275' : p > 0.25 ? '#f6b52e' : '#e8385a';
    if (p < 0.25 && this.mood === 'ok') this.face('mad');
    if (this.left <= 0) {
      this.busy = true; this.hearts--; sfx.lose(); this.face('mad'); toast("Sorry, I can't wait.", 'Khách đã bỏ đi. Món đúng: ' + this.order.vi, 'no');
      this.miss(Object.keys(this.order.need)); this.draw(); this.leave(1900);
    }
  },
  miss(ws) { ws.forEach(w => { const o = FOOD_WORD[w]; if (o) { this.missed.add(o.key); this.used.set(w, o); noteMiss(o); } }); },

  pick(id, node) {
    if (this.over || this.busy) return;
    const f = FOOD[id];
    if (this.looking) { this.looking = false; this.look--; speak(id); toast(id, f.vi); return this.draw(); }
    if (f.k === 'drink') this.drink = id;
    else {
      if (this.stack.length >= 10) { sfx.no(); return toast('Bánh cao quá rồi', 'Bỏ bớt lớp trên nhé', 'no'); }
      this.stack.push(id);
    }
    sfx.hold(); node.classList.remove('hit'); void node.offsetWidth; node.classList.add('hit');
    if (window.speechSynthesis && !speechSynthesis.speaking) speak(id);
    this.tray(true);
  },
  tray(drop) {
    const box = $('#stack'), H = box.clientHeight, W = box.clientWidth, w = Math.min(W, 190), k = w / 160;
    const ids = ['bottom', ...this.stack, ...(this.closed ? ['top'] : [])];
    const hs = ids.map(id => LAYER[id][0] * k), full = hs.reduce((a, b) => a + b * 0.8, 0) + (this.closed ? 0 : 54 * k * 0.8) + 8, sq = Math.min(1, H / full);
    box.textContent = ''; let y = 4;
    ids.forEach((id, i) => {
      const d = el('layer' + (drop && i === ids.length - 1 ? ' drop' : '')), h = hs[i] * sq;
      d.innerHTML = svg(160, LAYER[id][0], LAYER[id][1]);
      Object.assign(d.style, { width: w * sq + 'px', height: h + 'px', left: (W - w * sq) / 2 + 'px', bottom: y + 'px', zIndex: i }); box.append(d); y += h * 0.8;
    });
    const c = $('#cupOut'); c.innerHTML = this.drink ? icon(this.drink) : ''; c.hidden = !this.L.drink; c.classList.toggle('none', !this.drink);
    $('#undo').disabled = !this.stack.length; $('#serve').disabled = !this.stack.length;
  },
  serve() {
    if (this.over || this.busy || !this.stack.length) return;
    const o = this.order, bad = checkOrder(o, this.stack, this.drink);
    if (bad) {
      this.hearts--; this.wrong = true; this.miss(bad.words); this.face('mad'); sfx.no(); speak(bad.en); toast(bad.en, bad.vi, 'no');
      if (this.hidden) { this.hidden = false; this.say(); }
      const g = $('#guest'); g.classList.remove('in', 'shake'); void g.offsetWidth; g.classList.add('shake'); this.draw();
      if (this.hearts <= 0) return this.finish(false, 'Bạn đã hết tim.');
      return this.later(1600, () => { if (!this.busy && this.left > this.L.time * 0.25) this.face('ok'); });
    }
    this.busy = true; this.closed = true; this.tray(true); this.closed = false;
    const tip = this.wrong ? 1 : 2 + Math.round(3 * this.left / this.L.time); this.tips += tip; this.served++;
    if (!this.wrong) Object.keys(o.need).forEach(w => noteOk(FOOD_WORD[w]));
    this.face('happy'); this.hidden = false; this.say(); sfx.group(); speak('Thank you!');
    toast(`Thank you! +$${tip}`, o.vi, 'yes'); this.draw(); this.leave(2300);
  },
  leave(ms) {
    if (this.hearts <= 0) return this.finish(false, 'Bạn đã hết tim.');
    if (this.mood !== 'happy') this.served++;
    this.draw(); if (this.served >= this.total) return this.finish(true, `Tiền tip: $${this.tips}.`);
    this.later(ms, () => { $('#guest').classList.remove('in', 'shake'); $('#guest').classList.add('out'); this.later(320, () => this.next()); });
  },
  draw() {
    $('#stat').innerHTML = '<span class="h">' + '♥'.repeat(Math.max(0, this.hearts)) + '</span><span class="o">' + '♥'.repeat(3 - Math.max(0, this.hearts)) + '</span>';
    $('#prog i').style.width = this.served / this.total * 100 + '%'; $('#prog span').textContent = `${this.served}/${this.total} khách, tip $${this.tips}`;
    bar.set('#btLook', this.look, this.looking); bar.set('#btHint', this.hint);
  },
  finish(win, why) {
    this.over = true; const { api, missed } = this, words = [...this.used.values()];
    setTimeout(() => api.end(win, why, words, missed), win ? 1900 : 1500);
  },
  act(a) {
    if (this.over || this.busy) return;
    if (a === 'look' && this.look > 0) { this.looking = !this.looking; toast(this.looking ? 'Chạm một nguyên liệu để xem tên' : this.L.tip); }
    if (a === 'hint' && this.hint > 0) {
      if (this.hidden) { this.hint--; this.hidden = false; this.say(); toast('Đã hiện câu gọi món'); }
      else { if (!this.shownVi) this.hint--; this.shownVi = true; toast(this.order.vi); }
    }
    this.draw();
  },
  resize() { this.tray(); },
  stop() { this.over = true; cancelAnimationFrame(this.raf); },
};
