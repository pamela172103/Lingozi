// Phần dùng chung: lưu tiến độ, đọc từ, âm thanh, chọn từ ôn lại, bảng kết quả.
const $ = s => document.querySelector(s);
const el = (cls, tag = 'div') => { const e = document.createElement(tag); e.className = cls; return e; };
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const save = { done: { tiles: [], bubbles: [] }, miss: {}, sound: true };
const persist = () => W.save(); // nằm trong W.S.games, lưu cùng tài khoản

// Từ hay sai được ưu tiên ra lại, dùng chung cho cả hai game.
const noteMiss = w => { save.miss[w.key] = Math.min(5, (save.miss[w.key] || 0) + 2); persist(); };
const noteOk = w => { if (save.miss[w.key]) { if (--save.miss[w.key] <= 0) delete save.miss[w.key]; persist(); } };
const pickWords = (cat, n) => CATS[cat].words
  .map(w => ({ w, s: (save.miss[w.key] || 0) + Math.random() }))
  .sort((a, b) => b.s - a.s).slice(0, n).map(o => o.w);

let voice = null; // chọn lại mỗi lần vì người dùng đổi được giọng
function speak(text) {
  if (!save.sound || !window.speechSynthesis) return;
  {
    const vs = speechSynthesis.getVoices();
    voice = vs.find(v => v.lang.replace('_', '-') === W.S.cfg.accent) || vs.find(v => v.lang.startsWith('en')) || null;
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = W.S.cfg.accent; u.rate = W.S.cfg.rate;
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}

// Có giọng tiếng Anh và đang bật tiếng thì level nghe mới giấu chữ
const canSpeak = () => save.sound && !!window.speechSynthesis && speechSynthesis.getVoices().some(v => v.lang.startsWith('en'));
if (window.speechSynthesis) speechSynthesis.getVoices(); // trình duyệt nạp danh sách giọng từ trước

let ac = null;
function beep(notes, type = 'sine', vol = 0.12) {
  if (!save.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    notes.forEach((f, i) => {
      const t = ac.currentTime + i * 0.08, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.22);
    });
  } catch (e) { /* không có âm thanh vẫn chơi được */ }
}
const sfx = {
  ok: () => beep([520, 780]), no: () => beep([190, 140], 'square', 0.05), hold: () => beep([330]),
  group: () => beep([523, 659, 784, 1046]), win: () => beep([523, 659, 784, 1046, 1318]), lose: () => beep([392, 330, 262]),
};

// Cỡ chữ lớn nhất để từ nằm gọn trong w x h; cụm nhiều chữ được xuống dòng.
const mctx = document.createElement('canvas').getContext('2d');
function fitFont(text, w, h, max) {
  const parts = text.split(' ');
  for (let s = max; s > 9; s -= 0.5) {
    mctx.font = `700 ${s}px "Baloo 2","Segoe UI",sans-serif`;
    let lines = 1, cur = '', ok = true;
    for (const p of parts) {
      if (mctx.measureText(p).width > w) { ok = false; break; }
      const t = cur ? cur + ' ' + p : p;
      if (mctx.measureText(t).width > w) { lines++; cur = p; } else cur = t;
    }
    if (ok && lines * s * 1.1 <= h) return s;
  }
  return 9;
}

function toast(main, sub = '', kind = '') {
  const t = $('#toast'); t.className = kind; t.textContent = '';
  const b = el('', 'b'); b.textContent = main; t.append(b);
  if (sub) { const s = el('', 'span'); s.textContent = sub; t.append(s); }
}

const bar = {
  set(id, n, on) { const b = $(id); b.querySelector('em').textContent = n; b.disabled = n <= 0 && !on; b.classList.toggle('on', !!on); },
};

function endCard({ win, title, text, words, missed, onNext, onRetry }) {
  const c = $('#card'); c.textContent = '';
  const h = el('', 'h2'); h.textContent = title;
  const p = el('', 'p'); p.textContent = text;
  const ul = el('', 'ul');
  [...words].sort((a, b) => missed.has(b.key) - missed.has(a.key)).forEach(w => {
    const li = el(missed.has(w.key) ? 'miss' : '', 'li'), bt = el('', 'button'), b = el('', 'b'), s = el('', 'span');
    b.textContent = fullForm(w); s.textContent = w.vi.includes(' = ') ? w.vi.split(' = ')[1] : w.vi;
    bt.append(b, s); bt.onclick = () => speak(fullForm(w)); li.append(bt); ul.append(li);
  });
  const row = el('row');
  const again = el(win ? 'big' : 'big go', 'button'); again.textContent = 'Chơi lại'; again.onclick = onRetry; row.append(again);
  const out = el('big', 'button'); out.textContent = 'Về web'; out.dataset.act = 'home'; row.append(out);
  if (win && onNext) { const n = el('big go', 'button'); n.textContent = 'Level tiếp'; n.onclick = onNext; row.append(n); }
  c.append(h, p, ul, row);
  $('#modal').hidden = false;
  win ? sfx.win() : sfx.lose();
}
