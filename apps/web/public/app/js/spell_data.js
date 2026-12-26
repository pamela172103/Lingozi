// Xâu hạt chữ: mỗi từ "hình|từ|nghĩa", chỉ dùng từ viết liền, chữ thường.
// show: 'all' hiện mờ cả từ | 'ends' hiện chữ đầu và cuối | 'first' chữ đầu | 'none'
// n: số từ | strings: số dây cùng lúc | cols: số cột | tray: số ô khay | mess: độ xáo trộn | goal: tỉ lệ máy chơi bừa vẫn thắng
const SPELL_LEVELS = [
  { desc: 'Từ 3 chữ, có chữ mờ', n: 4, show: 'all', cols: 4, tray: 5, mess: 4, goal: 0.9, tip: 'Chạm hạt trên cùng để xâu thành từ',
    words: '🐱|cat|con mèo,🐶|dog|con chó,☀️|sun|mặt trời,🚌|bus|xe buýt,🐷|pig|con lợn,🥚|egg|quả trứng,🔑|key|chìa khóa,🐝|bee|con ong,🛏️|bed|cái giường' },
  { desc: 'Từ 4 chữ', n: 4, show: 'ends', cols: 4, tray: 5, mess: 5, goal: 0.8, tip: 'Chữ đầu và chữ cuối đã được gợi ý',
    words: '🐸|frog|con ếch,🎂|cake|bánh ngọt,🚢|ship|tàu thủy,🥁|drum|cái trống,🚪|door|cánh cửa,🐻|bear|con gấu,🔔|bell|cái chuông,⭐|star|ngôi sao,🦆|duck|con vịt' },
  { desc: 'Chữ đôi: pp, bb, ee…', n: 4, show: 'first', cols: 5, tray: 5, mess: 6, goal: 0.75, tip: 'Các từ này đều có chữ viết đôi',
    words: '🍎|apple|quả táo,🐰|rabbit|con thỏ,🧀|cheese|phô mai,🎈|balloon|bóng bay,🥕|carrot|cà rốt,📖|book|quyển sách,🍪|cookie|bánh quy,🐑|sheep|con cừu,🌳|tree|cái cây' },
  { desc: 'Âm sh, ch, th, ck', n: 4, show: 'first', cols: 5, tray: 5, mess: 7, goal: 0.7, tip: 'Để ý hai chữ đọc thành một âm: sh, ch, th, ck',
    words: '🐟|fish|con cá,🐔|chicken|con gà,🦷|tooth|cái răng,🦈|shark|cá mập,⌚|watch|đồng hồ đeo tay,🍒|cherry|quả anh đào,👕|shirt|áo sơ mi,🛁|bath|bồn tắm,🧦|sock|chiếc tất' },
  { desc: 'Hai dây cùng lúc', n: 5, strings: 2, show: 'first', cols: 5, tray: 5, mess: 6, goal: 0.7, tip: 'Xâu hai từ cùng lúc, hạt tự vào dây đang cần',
    words: '🍞|bread|bánh mì,🍋|lemon|chanh vàng,🌽|corn|bắp ngô,🍚|rice|cơm,🍕|pizza|bánh pizza,🥛|milk|sữa,🍌|banana|quả chuối,🍯|honey|mật ong,🍇|grape|quả nho' },
  { desc: 'Chữ câm: kn, mb, gh…', n: 4, show: 'none', cols: 5, tray: 5, mess: 7, goal: 0.65, tip: 'Có một chữ viết ra nhưng không đọc',
    words: '🔪|knife|con dao,🐑|lamb|con cừu non,👻|ghost|con ma,🏰|castle|lâu đài,🏝️|island|hòn đảo,🧗|climb|leo trèo,👂|listen|lắng nghe,🐳|whale|cá voi,⚔️|sword|thanh kiếm' },
  { desc: 'Nguyên âm ghép: ea, ai, oa', n: 5, show: 'none', cols: 5, tray: 5, mess: 7, goal: 0.6, tip: 'Để ý ea, ee, ai, oa, ou đi liền nhau',
    words: '🚂|train|tàu hỏa,⛵|boat|con thuyền,👑|queen|nữ hoàng,🍑|peach|quả đào,🏠|house|ngôi nhà,☁️|cloud|đám mây,🧥|coat|áo khoác,🌧️|rain|mưa,🐭|mouse|con chuột' },
  { desc: 'Nghe rồi viết', n: 4, show: 'none', listen: true, cols: 5, tray: 6, mess: 6, goal: 0.7, tip: 'Không có hình. Chạm loa để nghe lại',
    words: '🐯|tiger|con hổ,🌊|water|nước,🎵|music|âm nhạc,🌸|flower|bông hoa,🪟|window|cửa sổ,🐒|monkey|con khỉ,🤖|robot|người máy,🌍|earth|trái đất,🍅|tomato|cà chua' },
  { desc: 'Từ dài', n: 3, show: 'none', cols: 5, tray: 6, mess: 8, goal: 0.55, tip: 'Từ dài thì nhẩm từng âm tiết',
    words: '🐘|elephant|con voi,☂️|umbrella|cái ô,🦋|butterfly|con bướm,🐧|penguin|chim cánh cụt,🍓|strawberry|dâu tây,🍍|pineapple|quả dứa,🚁|helicopter|trực thăng,🐬|dolphin|cá heo,💻|computer|máy tính' },
  { desc: 'Hay viết sai nhất', n: 4, strings: 2, show: 'none', cols: 6, tray: 6, mess: 8, goal: 0.5, tip: 'Những từ người học hay viết sai',
    words: '🦒|giraffe|hươu cao cổ,✂️|scissors|cái kéo,🎸|guitar|đàn ghi-ta,🥦|broccoli|súp lơ xanh,📅|calendar|quyển lịch,🍽️|restaurant|nhà hàng,🏫|school|trường học,📐|triangle|hình tam giác,🗣️|tongue|cái lưỡi,🍫|chocolate|sô-cô-la' },
];
SPELL_LEVELS.forEach(L => { L.words = L.words.split(',').map(s => { const [pic, en, vi] = s.split('|'); return { pic, en, vi, cat: 'spell', key: 'spell/' + en }; }); });

const VOWELS = 'aeiou';
const beadColor = ch => VOWELS.includes(ch) ? '#ffcf33' : ['#4fb3e8', '#5cc46a', '#ee7fa8', '#a78bea'][(ch.charCodeAt(0) * 7) % 4];

// Bàn chơi thuần dữ liệu, dùng chung cho game và bộ giải thử.
// s = { cols: [[chữ]], tray: [chữ], act: [{ w, i } | null], q: [từ] }
const SpellCore = {
  need: (s, ch) => s.act.findIndex(a => a && a.w[a.i] === ch),
  put(s, k) { const a = s.act[k]; if (++a.i === a.w.length) { s.act[k] = s.q.length ? { w: s.q.shift(), i: 0 } : null; return true; } return false; },
  // Người chơi biết chính tả nhưng khi bí thì chọn bừa: trả về thắng/thua
  sim(s0, max) {
    const s = { cols: s0.cols.map(c => [...c]), tray: [...s0.tray], act: s0.act.map(a => a && { ...a }), q: [...s0.q] };
    for (;;) {
      if (s.act.every(a => !a)) return true;
      let k, t = s.tray.findIndex(c => this.need(s, c) >= 0);
      if (t >= 0) { k = this.need(s, s.tray[t]); s.tray.splice(t, 1); this.put(s, k); continue; }
      const c = s.cols.find(x => x.length && this.need(s, x[0]) >= 0);
      if (c) { this.put(s, this.need(s, c.shift())); continue; }
      const open = s.cols.filter(x => x.length); if (!open.length || s.tray.length >= max) return false;
      s.tray.push(open[rnd(open.length)].shift());
    }
  },
  rate(s, max, n = 30) { let w = 0; for (let i = 0; i < n; i++) w += this.sim(s, max); return w / n; },
  deal(words, L) {
    const m = L.strings || 1; let best = null, gap = 9;
    for (let t = 0; t < 90 && gap > 0.06; t++) {
      const s = { cols: Array.from({ length: L.cols }, () => []), tray: [], act: words.slice(0, m).map(w => ({ w, i: 0 })), q: words.slice(m) };
      // Thứ tự lấy lý tưởng, rồi xáo nhẹ và rải vào các cột
      const seq = [], r = { act: s.act.map(a => ({ ...a })), q: [...s.q] };
      while (r.act.some(Boolean)) { const k = pick(r.act.map((a, i) => a ? i : -1).filter(i => i >= 0)); seq.push(r.act[k].w[r.act[k].i]); this.put(r, k); }
      const cap = Math.ceil(seq.length / L.cols) + (seq.length % L.cols ? 0 : 1);
      seq.map((ch, i) => ({ ch, o: i + Math.random() * L.mess })).sort((a, b) => a.o - b.o).forEach(({ ch }) => pick(s.cols.filter(c => c.length < cap)).push(ch));
      const rate = this.rate(s, L.tray), g = rate === 0 ? 5 : Math.abs(rate - L.goal); if (g < gap) { gap = g; best = s; best.rate = rate; }
    }
    return best;
  },
};
