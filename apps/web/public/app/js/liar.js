// Game 4: Thám tử nói dối. Bắt người nói sai, rồi chạm vào bằng chứng trong tranh.
const Liar = {
  start(n, api) {
    this.api = api; this.n = n; const L = this.L = LIAR_LEVELS[n];
    this.over = false; this.hearts = 3; this.look = 5; this.hint = 3; this.looking = false; this.total = 5; this.solved = 0;
    this.missed = new Set(); this.used = new Map(); this.last = '';
    $('#stage').innerHTML = '<div class="pic"><div id="room"></div><div id="veil"><b>Bức tranh đã bị che</b><span>Dựa vào trí nhớ để tìm người nói dối</span></div><div id="wait"><i></i></div></div><button id="flip"><span>Trước</span><span>Sau</span></button><button id="ready">Nhớ rồi</button><div id="says"></div>';
    $('#room').onclick = e => this.proof(e);
    $('#flip').onclick = () => { this.after = !this.after; sfx.hold(); this.paint(); };
    $('#ready').onclick = () => this.cover();
    this.next(); toast(L.tip, 'Bắt đúng người rồi chỉ ra bằng chứng');
    cancelAnimationFrame(this.raf); let last = performance.now();
    const loop = now => {
      if (this.state === 'memo') { this.left -= Math.min(0.1, Math.max(0, (now - last) / 1000)); $('#wait i').style.width = Math.max(0, this.left / L.memory * 100) + '%'; if (this.left <= 0) this.cover(); }
      last = now; this.raf = requestAnimationFrame(loop);
    };
    if (L.memory) this.raf = requestAnimationFrame(loop);
  },
  next() {
    const L = this.L; let c, k = 0, miss = -1;
    // Trong vài vụ sinh ra, chọn vụ có nhiều từ hay sai nhất
    for (let i = 0; i < 4; i++) { const t = makeCase(L), m = t.says.reduce((a, s) => a + (save.miss[s.term.key] || 0), 0); if (m > miss) { miss = m; c = t; } }
    this.case = c; this.after = !!c.after; this.target = null;
    const looks = shuffle([0, 1, 2, 3]), shirts = shuffle([0, 1, 2, 3, 4, 5]);
    c.says.forEach((s, i) => { s.guest = { s: rnd(4), h: rnd(5), c: shirts[i], t: looks[i] }; s.st = ''; this.used.set(s.term.key, s.term); });
    this.state = L.memory ? 'memo' : 'ask'; this.left = L.memory || 0;
    this.paint(); this.list(); this.draw();
  },
  cover() { if (this.state !== 'memo' || this.over) return; this.state = 'ask'; sfx.hold(); toast('Ai đang nói dối?', 'was, were: kể lại chuyện lúc nãy'); this.paint(); this.list(); },
  paint() {
    const c = this.case, veil = this.L.memory && this.state === 'ask';
    $('#room').innerHTML = sceneSvg(c.after && this.after ? c.after : c.world);
    $('#veil').hidden = !veil; $('#ready').hidden = this.state !== 'memo'; $('#wait').hidden = this.state !== 'memo';
    const f = $('#flip'); f.hidden = !c.after; f.setAttribute('aria-label', this.after ? 'Đang xem tranh Sau' : 'Đang xem tranh Trước'); f.classList.toggle('was', !this.after);
    $('.pic').classList.toggle('find', this.state === 'proof');
  },
  list() {
    const box = $('#says'); box.textContent = '';
    if (this.state === 'memo') { const p = el('memo'); p.textContent = 'Quan sát màu sắc, vị trí, số lượng và mọi người đang làm gì.'; box.append(p); return; }
    this.case.says.forEach((s, i) => {
      const row = el('sayrow ' + s.st), f = el('mug'), t = el('txt', 'button'), b = el('lie', 'button');
      f.innerHTML = guestSvg(s.guest, s.st === 'caught' ? 'mad' : s.st === 'honest' ? 'happy' : 'ok');
      t.textContent = s.text; t.setAttribute('aria-label', 'Nghe: ' + s.text); t.onclick = () => this.read(s);
      b.textContent = s.st === 'caught' ? 'Đã bắt' : s.st === 'honest' ? 'Nói thật' : 'Nói dối!'; b.disabled = !!s.st || this.state !== 'ask';
      b.onclick = () => this.accuse(i); row.append(f, t, b); box.append(row);
    });
  },
  read(s) {
    speak(s.text);
    if (this.looking) { this.looking = false; this.look--; toast(s.text, s.vi); this.draw(); }
  },
  accuse(i) {
    if (this.over || this.state !== 'ask') return;
    const s = this.case.says[i]; if (s.st) return;
    if (!s.lie) {
      s.st = 'honest'; this.hurt(s); toast('Người này nói thật', s.vi, 'no'); speak(s.text); this.list(); return;
    }
    s.st = 'caught'; this.target = s; this.state = 'proof'; sfx.ok(); speak(s.text);
    toast('Bắt đúng rồi! Bằng chứng đâu?', 'Chạm vào vật chứng minh câu này sai', 'yes'); this.paint(); this.list();
  },
  hurt(s) {
    this.hearts--; this.missed.add(s.term.key); noteMiss(s.term); sfx.no(); this.draw();
    if (this.hearts <= 0) this.finish(false, 'Bạn đã hết tim.');
  },
  proof(e) {
    if (this.over || this.state !== 'proof') return;
    const s = this.target, hit = this.near(e.clientX, e.clientY, s.ev); if (!hit) return;
    if (!s.ev.includes(hit)) {
      const g = $(`#room [data-ev="${hit}"]`); g.classList.remove('nope'); void g.getBoundingClientRect(); g.classList.add('nope');
      toast('Chưa phải bằng chứng', s.text, 'no'); return this.hurt(s);
    }
    this.show(s.ev.length > 1 && !hit ? s.ev : [hit]);
    if (!this.missed.has(s.term.key)) noteOk(s.term);
    sfx.group(); toast('Sự thật: ' + s.fix, 'Lời khai sai: ' + s.vi, 'yes'); speak(s.fix);
    const more = this.case.says.some(x => x.lie && !x.st);
    if (more) { this.state = 'wait'; return this.later(2400, () => { this.state = 'ask'; toast('Còn một người nói dối nữa'); this.paint(); this.list(); }); }
    this.state = 'wait'; this.solved++; this.draw();
    if (this.solved >= this.total) return this.finish(true);
    this.later(3400, () => { this.next(); if (!this.L.memory) toast('Vụ án mới', this.L.tip); else toast(this.L.tip); });
  },
  // Chạm trúng vật nào; vật nhỏ được nới vùng chạm, ưu tiên đúng bằng chứng khi hai vật sát nhau
  near(x, y, want) {
    const d = [...document.querySelectorAll('#room [data-ev]')].map(g => {
      const r = g.getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      return { id: g.dataset.ev, d: Math.hypot(dx, dy), area: r.width * r.height };
    });
    const w = d.find(o => want.includes(o.id) && o.d <= 8); if (w) return w.id;
    const top = document.elementFromPoint(x, y)?.closest('[data-ev]'); if (top) return top.dataset.ev;
    const n = d.filter(o => o.d <= 8).sort((a, b) => a.d - b.d || a.area - b.area)[0]; return n && n.id;
  },
  show(ids) { ids.forEach(id => $(`#room [data-ev="${id}"]`).classList.add('found')); $('.pic').classList.remove('find'); $('.pic').classList.add('solved'); setTimeout(() => $('.pic') && $('.pic').classList.remove('solved'), 2300); },
  later(ms, f) { const a = this.api; setTimeout(() => { if (this.api === a && !this.over) f(); }, ms); },
  draw() {
    const h = Math.max(0, this.hearts);
    $('#stat').innerHTML = '<span class="h">' + '♥'.repeat(h) + '</span><span class="o">' + '♥'.repeat(3 - h) + '</span>';
    $('#prog i').style.width = this.solved / this.total * 100 + '%'; $('#prog span').textContent = `${this.solved}/${this.total} vụ án`;
    bar.set('#btLook', this.look, this.looking); bar.set('#btHint', this.hint);
  },
  finish(win, why) {
    this.over = true; const { api, missed } = this, words = [...this.used.values()];
    setTimeout(() => api.end(win, why, words, missed), win ? 3000 : 1700);
  },
  act(a) {
    if (this.over || this.state === 'wait') return;
    if (this.state === 'memo') return toast('Hãy nhớ bức tranh đã', this.L.tip);
    if (a === 'look' && this.look > 0) { this.looking = !this.looking; toast(this.looking ? 'Chạm một câu để xem nghĩa' : this.L.tip); }
    if (a === 'hint' && this.hint > 0) {
      if (this.state === 'proof') { this.hint--; const g = $(`#room [data-ev="${this.target.ev[0]}"]`); g.classList.add('blink'); setTimeout(() => g.classList.remove('blink'), 2200); }
      else {
        const t = this.case.says.filter(s => !s.lie && !s.st);
        if (t.length) { this.hint--; const s = pick(t); s.st = 'honest'; toast('Người này nói thật', s.vi); this.list(); } else toast('Những người còn lại đều nói dối');
      }
    }
    this.draw();
  },
  resize() {},
  stop() { this.over = true; cancelAnimationFrame(this.raf); },
};
