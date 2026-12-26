// Hình vẽ SVG cho Quán burger. LAYER: lớp bánh nhìn ngang (160 x h). ICON: nguyên liệu trên khay (64 x 64).
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
const dots = (list, f) => list.map(f).join('');
const LAYER = {
  bottom: [30, '<path d="M8 4h144v8a16 16 0 0 1-16 16H24A16 16 0 0 1 8 12z" fill="#e39a45"/><path d="M8 4h144v5H8z" fill="#f7d9a3"/>'],
  top: [54, '<path d="M6 48C6 18 40 3 80 3s74 15 74 45a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5z" fill="#e8a24c"/><path d="M24 26C36 13 56 9 78 9" stroke="#f9cf8c" stroke-width="6" stroke-linecap="round" fill="none"/>' +
    dots([[52, 24], [76, 18], [102, 22], [64, 36], [92, 36], [122, 36], [36, 38]], ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.500" ry="2.800" fill="#fff1cf"/>`)],
  beef: [24, '<rect x="7" y="2" width="146" height="20" rx="10" fill="#6b3a22"/><path d="M18 8h40M74 7h30M118 9h22" stroke="#8f5636" stroke-width="4" stroke-linecap="round"/>'],
  chicken: [24, '<path d="M8 13q0-10 12-10 8-4 18 0 12-4 22 0 12-4 24 0 10-4 22 0 12-3 22 1 24 0 24 9 0 10-14 9-10 3-22 0-12 3-24 0-12 3-24 0-14 3-26 0-34 2-34-9z" fill="#dd8a27"/><path d="M24 9h16M58 13h20M98 8h16M126 13h10" stroke="#f7bd63" stroke-width="4" stroke-linecap="round"/>'],
  fish: [24, '<rect x="9" y="2" width="142" height="20" rx="7" fill="#f0c46a"/><rect x="13" y="8" width="134" height="8" rx="4" fill="#fffaf0"/><path d="M34 8v8M62 8v8M90 8v8M118 8v8" stroke="#e4dcc9" stroke-width="2"/>'],
  cheese: [18, '<path d="M4 2h152v6l-22 1-13 9-13-9H66l-14 7-14-7H4z" fill="#ffc21f"/><path d="M4 2h152v3H4z" fill="#ffe07a"/>'],
  tomato: [14, '<rect x="8" y="1" width="70" height="12" rx="6" fill="#dc2f2f"/><rect x="82" y="1" width="70" height="12" rx="6" fill="#dc2f2f"/><path d="M18 7h50M92 7h50" stroke="#ff8d7d" stroke-width="4" stroke-linecap="round" stroke-dasharray="10 9"/>'],
  lettuce: [18, '<path d="M2 6q10-7 20 0 10-7 20 0 10-7 20 0 10-7 20 0 10-7 20 0 10-7 20 0 10-7 20 0 8-6 16 0 2 6-8 11-10-6-18 0-10-6-20 0-10-6-20 0-10-6-20 0-10-6-20 0-10-6-20 0Q4 14 2 6z" fill="#58b32e"/><path d="M12 9h136" stroke="#a6de6f" stroke-width="3" stroke-linecap="round" stroke-dasharray="14 8"/>'],
  egg: [20, '<path d="M4 14q4-8 24-7h100q24-1 28 7 0 5-14 4-20-3-34 0-20 3-40 0-20-2-38 1-26 2-26-5z" fill="#fffdf6"/><path d="M56 9q4-9 24-9t24 9z" fill="#ffb11b"/>'],
  onion: [12, '<rect x="10" y="1" width="44" height="10" rx="5" fill="#f6e9fa" stroke="#a44fb8" stroke-width="2.500"/><rect x="58" y="1" width="44" height="10" rx="5" fill="#f6e9fa" stroke="#a44fb8" stroke-width="2.500"/><rect x="106" y="1" width="44" height="10" rx="5" fill="#f6e9fa" stroke="#a44fb8" stroke-width="2.500"/>'],
  bacon: [16, '<path d="M4 9q12-10 25 0t25 0 25 0 25 0 25 0 27 0" stroke="#b5322e" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M4 9q12-10 25 0t25 0 25 0 25 0 25 0 27 0" stroke="#ffc9ad" stroke-width="3.500" fill="none" stroke-linecap="round"/>'],
  pickles: [12, dots([10, 46, 82, 118], x => `<rect x="${x}" y="1" width="32" height="10" rx="5" fill="#4d7d1f"/><rect x="${x + 4}" y="3.500" width="24" height="5" rx="2.500" fill="#b3cf62"/>`)],
  mushrooms: [16, dots([8, 46, 84, 122], x => `<path d="M${x} 9q0-8 15-8t15 8z" fill="#a9764e"/><rect x="${x + 10}" y="8" width="10" height="7" rx="2" fill="#f3e3cd"/>`)],
};
const cup = (kind, size) => {
  const c = { milk: '#fffefa', 'orange juice': '#ff9a1f', coffee: '#5d3420' }[kind], s = size === 'large' ? 1 : 0.62;
  return `<g transform="translate(32 60) scale(${s}) translate(-32 -60)"><path d="M14 8h36l-5 52H19z" fill="#cfeaf5"/><path d="M15.500 18h33l-4 40h-25z" fill="${c}"/><path d="M20 22l2 30" stroke="#fff8" stroke-width="4" stroke-linecap="round"/><path d="M14 8h36l-5 52H19z" fill="none" stroke="#2d1b3d" stroke-width="2.500" stroke-linejoin="round"/></g>`;
};
const ICON = {
  beef: '<ellipse cx="32" cy="38" rx="27" ry="17" fill="#4e2816"/><ellipse cx="32" cy="32" rx="27" ry="17" fill="#7c452a"/><path d="M16 27l12 12M27 22l14 15M39 21l9 10" stroke="#4e2816" stroke-width="4" stroke-linecap="round"/>',
  chicken: '<path d="M40 42l12 12" stroke="#e9cfa4" stroke-width="7" stroke-linecap="round"/><circle cx="54" cy="51" r="5" fill="#e9cfa4"/><circle cx="50" cy="56" r="5" fill="#e9cfa4"/><path d="M12 14c10-10 30-6 35 8 4 12-2 24-10 24S6 34 12 14z" fill="#d97f20"/><path d="M19 18c5-5 12-5 17-1" stroke="#f9bd66" stroke-width="5" stroke-linecap="round" fill="none"/>',
  fish: '<path d="M44 32l16-13v26z" fill="#3d8fc4"/><path d="M4 32c9-19 34-19 46 0-12 19-37 19-46 0z" fill="#56b0e2"/><path d="M22 20q8 12 0 24" stroke="#2c76a6" stroke-width="3" fill="none"/><circle cx="14" cy="29" r="3.500" fill="#1d2b3a"/>',
  cheese: '<path d="M6 34L46 12q12 6 12 18v4z" fill="#ffdc63"/><path d="M6 34h52v18H6z" fill="#ffbe1a"/><circle cx="20" cy="43" r="5" fill="#e09a00"/><circle cx="42" cy="45" r="4" fill="#e09a00"/><circle cx="42" cy="25" r="3.500" fill="#f0b41a"/>',
  tomato: '<circle cx="32" cy="36" r="24" fill="#e03131"/><path d="M32 16q-6-8-14-4 4 7 14 6 10 1 14-6-8-4-14 4z" fill="#3f9a2f"/><path d="M32 17V7" stroke="#3f9a2f" stroke-width="4" stroke-linecap="round"/><path d="M15 34q1-8 7-11" stroke="#ff9385" stroke-width="5" stroke-linecap="round" fill="none"/>',
  lettuce: '<path d="M32 60C14 60 4 46 9 38 2 30 8 20 16 21 16 9 27 4 32 10 37 4 48 9 48 21c8-1 14 9 7 17 5 8-5 22-23 22z" fill="#57b52e"/><path d="M32 57V18M32 44L18 32M32 44l14-12M32 31l-8-8M32 31l8-8" stroke="#d4f3ae" stroke-width="3.500" stroke-linecap="round" fill="none"/>',
  egg: '<path d="M10 22c4-14 20-10 26-13 14-3 25 9 20 22 3 14-10 25-22 21-14 6-30-2-26-16-1-6 0-10 2-14z" fill="#fffef8" stroke="#e2d8c0" stroke-width="2"/><circle cx="32" cy="31" r="11" fill="#ffb01a"/><path d="M26 28q2-4 6-4" stroke="#ffe29a" stroke-width="3.500" stroke-linecap="round" fill="none"/>',
  onion: '<path d="M32 8c4 10 24 12 24 30 0 12-10 20-24 20S8 50 8 38c0-18 20-20 24-30z" fill="#a64bbd"/><path d="M32 12c-7 14-12 28-4 45M32 12c7 14 12 28 4 45" stroke="#e3b4ee" stroke-width="3" fill="none"/><path d="M32 12l-4-8M32 12l5-8" stroke="#6b9a3a" stroke-width="4" stroke-linecap="round"/>',
  bacon: '<path d="M16 6q-12 13 0 26t0 27h14q12-14 0-27t0-26z" fill="#b8322e"/><path d="M23 6q-12 13 0 26t0 27" stroke="#ffcfb5" stroke-width="5" fill="none"/><path d="M38 6q-12 13 0 26t0 27h12q12-14 0-27t0-26z" fill="#cf4238"/><path d="M44 6q-12 13 0 26t0 27" stroke="#ffdcc8" stroke-width="4" fill="none"/>',
  pickles: dots([[22, 24], [43, 28], [27, 45]], ([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="#4b7a1e"/><circle cx="${x}" cy="${y}" r="10.500" fill="#bcd66b"/><path d="M${x - 5} ${y}h.1M${x + 5} ${y}h.1M${x} ${y - 5}h.1M${x} ${y + 5}h.1" stroke="#7a9c34" stroke-width="4" stroke-linecap="round"/>`),
  mushrooms: '<path d="M24 34h16l3 20q-11 8-22 0z" fill="#f5e6d1"/><path d="M5 36C5 18 17 7 32 7s27 11 27 29q-27 7-54 0z" fill="#b1764a"/><ellipse cx="22" cy="21" rx="5" ry="4" fill="#dcae83"/><ellipse cx="40" cy="18" rx="4" ry="3" fill="#dcae83"/><ellipse cx="46" cy="29" rx="4" ry="3" fill="#dcae83"/>',
};
const icon = id => svg(64, 64, FOOD[id].k === 'drink' ? cup(FOOD[id].kind, FOOD[id].size) : ICON[id]);

// Khách: ghép ngẫu nhiên da, tóc, áo. mood: ok | happy | mad
const SKIN = ['#ffd9b8', '#f0b98a', '#c98754', '#8a5635'], HAIR = ['#2b1a14', '#6b3b1c', '#d79a3a', '#b5452a', '#4b4b63'], SHIRT = ['#2f7fd1', '#1f9d63', '#f6b52e', '#7a4fc0', '#ef7d9c', '#23a6a6'];
const HAIRS = [
  c => `<path d="M24 50C20 18 40 8 60 8s40 10 36 42c-6-14-14-20-36-20S30 36 24 50z" fill="${c}"/>`,
  c => `<path d="M20 86C12 20 40 6 60 6s48 14 40 80H84V46C70 44 56 40 48 30 44 40 40 44 36 46v40z" fill="${c}"/>`,
  c => `<circle cx="60" cy="10" r="12" fill="${c}"/><path d="M25 48C22 20 42 12 60 12s38 8 35 36c-10-8-14-16-35-16s-25 8-35 16z" fill="${c}"/>`,
  c => dots([[30, 34], [38, 20], [54, 12], [70, 13], [84, 21], [91, 35]], ([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="${c}"/>`),
];
const newGuest = last => { let g; do g = { s: rnd(4), h: rnd(5), c: rnd(6), t: rnd(4) }; while (last && (g.c === last.c || g.t === last.t)); return g; };
function guestSvg(g, mood) {
  const s = SKIN[g.s], back = g.t === 1 ? `<path d="M20 90C14 20 40 8 60 8s46 12 40 82z" fill="${HAIR[g.h]}"/>` : '';
  const face = {
    ok: '<circle cx="47" cy="55" r="4"/><circle cx="73" cy="55" r="4"/><path d="M50 72q10 7 20 0" fill="none" stroke-width="3.500"/>',
    happy: '<path d="M41 56q6-8 12 0M67 56q6-8 12 0" fill="none" stroke-width="4"/><path d="M46 68h28q-3 15-14 15T46 68z" fill="#8a1f2f" stroke="none"/>',
    mad: '<circle cx="47" cy="57" r="4"/><circle cx="73" cy="57" r="4"/><path d="M39 46l13 5M81 46l-13 5M50 78q10-9 20 0" fill="none" stroke-width="4"/>',
  }[mood];
  return svg(120, 140, `${back}<path d="M8 140q2-38 36-40h32q34 2 36 40z" fill="${SHIRT[g.c]}"/><path d="M48 84h24v20q-12 12-24 0z" fill="${s}"/><circle cx="25" cy="60" r="7" fill="${s}"/><circle cx="95" cy="60" r="7" fill="${s}"/><path d="M26 50c0-22 14-34 34-34s34 12 34 34c0 28-14 44-34 44S26 78 26 50z" fill="${s}"/>${HAIRS[g.t](HAIR[g.h])}<g fill="#2d1b3d" stroke="#2d1b3d" stroke-linecap="round" stroke-width="0">${face}</g>`);
}
