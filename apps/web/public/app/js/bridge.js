// Nối 6 game cũ với web: mở trong khung riêng, và cho 4 game chạy bằng từ của người dùng.
{
  const { H } = W;
  W.OLD = [
    { id: 'old-spell', name: 'Xâu hạt chữ', desc: 'Lấy hạt đúng thứ tự để viết từ', c: '#e9762b', mine: 1 },
    { id: 'old-bubbles', name: 'Bong bóng từ', desc: 'Kéo các từ cùng nhóm vào nhau', c: '#0d5c8c', mine: 1 },
    { id: 'old-tiles', name: 'Xếp ô từ', desc: 'Đưa từng từ vào đúng nhóm', c: '#f6b52e', mine: 1 },
    { id: 'old-quiz', name: 'Nhìn hình đoán từ', desc: '10 giây chọn đáp án đúng', c: '#6b3fb0', mine: 1 },
    { id: 'old-burger', name: 'Quán burger', desc: 'Nghe khách gọi món rồi làm', c: '#d63c32' },
    { id: 'old-liar', name: 'Thám tử nói dối', desc: 'Đọc lời khai, bắt kẻ nói sai', c: '#17705c' },
  ];
  const mineKey = w => ({ en: w.en, vi: w.vi, key: 'w:' + w.id, pic: w.pic });
  // Hình cho từ: hình người dùng chọn, hoặc hình có sẵn trong kho
  const picOf = w => w.pic || (W.dict.get(W.enKey(w.en)) || {}).pic || '';
  const uniq = l => { const s = new Set(); return l.filter(w => !s.has(W.enKey(w.en)) && s.add(W.enKey(w.en))); };
  const lists = {
    spell: () => { const l = uniq(shuffle(W.pickPool())).filter(w => /^[a-z]{3,8}$/.test(w.en)).slice(0, 12); if (l.length < 3) return 'Cần ít nhất 3 từ viết liền, dài 3 đến 8 chữ cái.'; const words = l.map(w => ({ ...mineKey(w), pic: picOf(w) || '✏️' })); return { desc: '', n: Math.min(4, words.length), show: 'first', cols: 5, tray: 5, mess: 6, goal: 0.75, tip: 'Từ lấy trong bộ của bạn', words }; },
    quiz: () => { const l = uniq(shuffle(W.pickPool())).filter(picOf); if (l.length < 5) return 'Cần ít nhất 5 từ có hình. Mở một từ, bấm Sửa rồi thêm emoji vào ô Hình.'; QUIZ_WORDS.mine = l.slice(0, 60).map(w => ({ ...mineKey(w), pic: picOf(w) })); return { set: 'mine', time: 10, desc: '' }; },
    groups: () => { // Mỗi bộ từ của người dùng là một nhóm
      const c = W.S.cfg.sets, sets = shuffle(W.S.sets.filter(s => !c.length || c.includes(s.id))), used = new Set(), out = [];
      const counts = {}; sets.forEach(s => uniq(W.wordsOf(s.id)).forEach(w => { counts[W.enKey(w.en)] = (counts[W.enKey(w.en)] || 0) + 1; }));
      for (const s of sets) { const l = uniq(shuffle(W.wordsOf(s.id))).filter(w => counts[W.enKey(w.en)] === 1 && w.en.length <= 16); if (l.length < 4 || used.has(s.id)) continue; used.add(s.id); const id = 'u:' + s.id; CATS[id] = { id, name: s.name, vi: `${W.wordsOf(s.id).length} từ`, cefr: '', words: l.slice(0, 30).map(w => ({ ...mineKey(w), cat: id })) }; out.push(id); if (out.length === 5) break; }
      return out.length < 3 ? 'Game này lấy mỗi bộ từ làm một nhóm. Cần chọn ít nhất 3 bộ, mỗi bộ từ 4 từ trở lên.' : out;
    },
  };
  const build = g => {
    QUIZ_ASK.mine = 'Which word is it?'; if (g === 'spell' || g === 'quiz') return lists[g](); const c = lists.groups(); if (typeof c === 'string') return c;
    return g === 'bubbles' ? { cats: c, extra: 9 } : { cats: c, slots: 3, hold: 5, layers: { 3: [[2, 3, 2], [3, 2]], 4: [[3, 4, 3], [3, 3]], 5: [[4, 4, 4], [3, 3], [2]] }[c.length] };
  };
  W.openOld = g => {
    const G = W.OLD.find(o => o.id === 'old-' + g); const ready = () => { document.body.classList.add('oldgame'); document.getElementById('app').hidden = false; history.pushState({ old: 1 }, ''); };
    if (!G.mine || !W.S.words.length) { ready(); return openLevels(g); }
    W.dialog(G.name, H`<div class="olist"><button data-o="mine"><b>Chơi bằng từ của tôi</b><span>${g === 'tiles' || g === 'bubbles' ? 'Mỗi bộ từ là một nhóm' : 'Lấy từ bộ đang chọn ở trang Luyện tập'}</span></button><button data-o="lv"><b>Chơi 10 level có sẵn</b><span>Từ do web chọn, tăng dần độ khó</span></button></div>`, d => d.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { d.close(); if (b.dataset.o === 'lv') { ready(); return openLevels(g); } const L = build(g); if (typeof L === 'string') return W.dialog('Chưa đủ từ', H`<p>${L}</p><div class="btns"><a class="btn main" href="#/them">Thêm từ mới</a></div>`); ready(); playMine(g, L, () => build(g)); }; }));
  };
  // Nút về và nút quay lại của trình duyệt đều đi qua đây
  W.closeOld = () => history.state && history.state.old ? history.back() : shut();
  const shut = () => { if (!document.body.classList.contains('oldgame')) return; W.leaveOld(); W.refresh(); if (W.pendParty) { W.pendParty = false; W.party(W.streak()); } };
  addEventListener('popstate', () => shut());
  W.leaveOld = () => { if (!document.body.classList.contains('oldgame')) return; GAMES[cur].run.stop(); token++; document.getElementById('modal').hidden = true; document.body.classList.remove('oldgame'); document.getElementById('app').hidden = true; };
  // Game cũ báo đúng/sai: tính vào cấp nhớ nếu là từ của người dùng
  let run = null; W.oldStart = g => { run = { g, t: Date.now() }; };
  W.oldEnd = (words, missed) => {
    if (!run) return 0; const r = run; run = null; let ok = 0, coin = 0; words.forEach(w => { const good = !missed.has(w.key); if (good) { ok++; coin += W.coinFor(0, 0); } const m = String(w.key).startsWith('w:') && W.word(w.key.slice(2)); W.grade(m || null, good); });
    const got = W.earn(coin), first = !W.studiedToday(); W.closeSession({ game: r.g, n: words.length, ok, c: got, sec: Math.round((Date.now() - r.t) / 1000) }); W.look(); if (first) W.pendParty = true; return got;
  };
}
