// Điều hướng: trang chính -> chọn level -> chơi -> kết quả.
const GAMES = {
  tiles: { name: 'Xếp ô từ', levels: TILE_LEVELS, run: Tiles, theme: '' },
  bubbles: { name: 'Bong bóng từ', levels: BUBBLE_LEVELS, run: Bubbles, theme: 'sea' },
  burger: { name: 'Quán burger', levels: BURGER_LEVELS, run: Burger, theme: 'diner' },
  liar: { name: 'Thám tử nói dối', levels: LIAR_LEVELS, run: Liar, theme: 'case' },
  quiz: { name: 'Nhìn hình đoán từ', levels: QUIZ_LEVELS, run: Quiz, theme: 'quiz' },
  spell: { name: 'Xâu hạt chữ', levels: SPELL_LEVELS, run: Spell, theme: 'spell' },
};
let cur = null, lv = 0, token = 0;

function show(id) {
  for (const s of ['levels', 'play']) $('#' + s).hidden = s !== id;
  $('#modal').hidden = true;
  if (id !== 'play' && cur) { token++; GAMES[cur].run.stop(); window.speechSynthesis && speechSynthesis.cancel(); }
}
function openLevels(g) {
  if (cur) GAMES[cur].run.stop();
  cur = g; const G = GAMES[g]; show('levels');
  for (const s of ['#levels', '#play']) $(s).className = ('screen ' + G.theme).trim();
  $('#lvTitle').textContent = G.name;
  const box = $('#lvGrid'); box.textContent = '';
  G.levels.length = 10; G.levels.forEach((L, i) => {
    const b = el('lv' + ((save.done[g] || []).includes(i) ? ' done' : ''), 'button'), n = el('', 'b'), s = el('', 'span');
    n.textContent = i + 1; s.textContent = L.desc || L.cats.slice(0, 4).map(c => CATS[c].name.replace(/ ___/, '')).join(', ') + (L.cats.length > 4 ? '…' : '');
    if (L.pic) { n.textContent = L.pic; if (g === 'quiz' && save.best && save.best[i]) s.textContent += ` (tốt nhất ${save.best[i]}/${QUIZ_N})`; }
    b.append(n, s); b.onclick = () => play(i); box.append(b);
  });
}
let mine = null;
// Chơi bằng từ của người dùng: thêm một level tạm ở cuối danh sách
function playMine(g, level, again) {
  cur = g; const G = GAMES[g]; for (const s of ['#levels', '#play']) $(s).className = ('screen ' + G.theme).trim();
  mine = { g, again, at: 10 }; G.levels.length = 10; G.levels[10] = level; play(10);
}
function play(i) {
  const G = GAMES[cur], my = ++token, own = i >= 10; lv = i; G.run.stop(); show('play'); W.oldStart(cur);
  $('#plTitle').textContent = own ? 'Từ của tôi' : 'Level ' + (i + 1);
  G.run.start(i, {
    end(win, why, words, missed) {
      if (my !== token) return;
      const d = save.done[cur] = save.done[cur] || [], got = W.oldEnd(words, missed);
      if (win && !own && !d.includes(i)) { d.push(i); persist(); }
      endCard({
        win, words, missed,
        title: win ? 'Hoàn thành!' : 'Chưa qua được',
        text: (why ? why + ' ' : '') + (got ? `Nhận ${got} xu. ` : '') + (missed.size ? `Có ${missed.size} từ cần ôn, sẽ xuất hiện lại sớm. ` : 'Không sai từ nào. ') + 'Chạm để nghe lại.',
        onRetry: () => { if (!own) return play(i); const L = mine.again(); typeof L === 'string' ? W.closeOld() : playMine(mine.g, L, mine.again); }, onNext: !own && i + 1 < 10 ? () => play(i + 1) : null,
      });
    },
  });
}
function soundIcon() {
  $('#btSound').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>' +
    (save.sound ? '<path d="M17 9a4 4 0 0 1 0 6M19.5 6.500a8 8 0 0 1 0 11"/>' : '<path d="M17 9.500l5 5M22 9.500l-5 5"/>') + '</svg>';
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]')?.dataset.act; if (!a) return;
  if (a === 'home' || (a === 'levels' && lv >= 10 && !$('#play').hidden)) W.closeOld();
  else if (a === 'levels') openLevels(cur);
  else if (a === 'sound') { save.sound = !save.sound; if (!save.sound && window.speechSynthesis) speechSynthesis.cancel(); persist(); soundIcon(); }
  else GAMES[cur].run.act(a);
});
addEventListener('resize', () => { if (!$('#play').hidden) GAMES[cur].run.resize(); });
document.fonts && document.fonts.ready.then(() => { if (!$('#play').hidden) GAMES[cur].run.resize(); });
soundIcon();
W.boot().then(ok => { // Vào web khi đã có dữ liệu của tài khoản
  if (!ok) return; soundIcon(); const n = W.useFreeze(); W.start(); if (n) W.note(`Đã dùng ${n} lần đóng băng để giữ chuỗi ngày học.`);
});
