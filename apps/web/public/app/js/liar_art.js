// Vẽ hiện trường 400 x 298. Mỗi vật có data-ev để người chơi chạm chọn bằng chứng.
const PAINT = { red: '#d8362f', blue: '#2f74c9', green: '#3f9f4a', yellow: '#f4c02b', purple: '#8246b8', black: '#26222d' };
const INK = '#2d1b3d';
const HAIR_OF = { Anna: '#5a3218', Ben: '#2b1a14', Kate: '#e0a63c', Tom: '#b0472a' }, SKIN_OF = { Anna: '#ffd3ae', Ben: '#a8683e', Kate: '#ffdcc0', Tom: '#f2bd90' };
const ev = (id, body) => `<g data-ev="${id}">${body}</g>`;
const pad = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`;

function drawSky(k) {
  const bg = { sunny: '#8fd6f7', rainy: '#8796a5', snowy: '#a9bccd', night: '#1c2452' }[k];
  const in_ = {
    sunny: '<circle cx="52" cy="50" r="15" fill="#ffd22e"/><path d="M52 26v-6M52 80v-6M28 50h-6M82 50h-6M35 33l-4-4M69 33l4-4M35 67l-4 4M69 67l4 4" stroke="#ffd22e" stroke-width="4" stroke-linecap="round"/>',
    rainy: '<path d="M30 46a11 11 0 0 1 10-13 15 15 0 0 1 28 3 9 9 0 0 1 4 17H36a8 8 0 0 1-6-7z" fill="#e6ebf0"/><path d="M36 60l-4 12M48 60l-4 12M60 60l-4 12M72 60l-4 12" stroke="#2f6fc4" stroke-width="4" stroke-linecap="round"/>',
    snowy: dots([[26, 30], [44, 26], [64, 32], [82, 28], [34, 46], [54, 48], [74, 50], [26, 64], [46, 68], [66, 70], [84, 66]], ([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`),
    night: '<path d="M60 28a20 20 0 1 0 12 32 17 17 0 0 1-12-32z" fill="#ffe9a3"/>' + dots([[28, 32], [82, 34], [26, 70], [84, 74]], ([x, y]) => `<circle cx="${x}" cy="${y}" r="2.500" fill="#fff"/>`),
  }[k];
  return ev('sky', `<rect x="12" y="14" width="82" height="74" rx="4" fill="#fffaf0"/><svg x="18" y="20" width="70" height="62" viewBox="18 20 70 62"><rect x="18" y="20" width="70" height="62" fill="${bg}"/>${in_}</svg><path d="M53 20v62" stroke="#fffaf0" stroke-width="3"/>`);
}
function drawClock(h, half) {
  const m = half ? 180 : 0, a = h * 30 + (half ? 15 : 0);
  return ev('clock', `<circle cx="128" cy="44" r="29" fill="${INK}"/><circle cx="128" cy="44" r="25" fill="#fff"/>` +
    dots([...Array(12).keys()], i => `<path d="M128 ${i % 3 ? 22 : 21}v${i % 3 ? 3 : 6}" stroke="${INK}" stroke-width="${i % 3 ? 1.500 : 3}" transform="rotate(${i * 30} 128 44)"/>`) +
    `<path d="M128 44V31" stroke="${INK}" stroke-width="5" stroke-linecap="round" transform="rotate(${a} 128 44)"/><path d="M128 44V24" stroke="#d8362f" stroke-width="3" stroke-linecap="round" transform="rotate(${m} 128 44)"/><circle cx="128" cy="44" r="3" fill="${INK}"/>`);
}
const drawCat = (x, y) => `<g transform="translate(${x} ${y})"><path d="M14-4q14 0 11-15" stroke="#e98a2b" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="-10" rx="15" ry="11" fill="#f19a3a"/><path d="M-13-36l3-9 8 6h6l8-6 3 9z" fill="#f19a3a"/><circle cx="1" cy="-27" r="14" fill="#f19a3a"/><path d="M-4-40v6M1-41v6M6-40v6" stroke="#b9601a" stroke-width="2.500" stroke-linecap="round"/><circle cx="-4" cy="-28" r="2.300" fill="${INK}"/><circle cx="7" cy="-28" r="2.300" fill="${INK}"/><path d="M-1-23h5l-2.500 3z" fill="#d8506a"/></g>`;
const drawBall = (x, y) => `<g transform="translate(${x} ${y})"><circle r="12" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M-12 0A12 12 0 0 1 0-12Q-2-2-12 0zM12 0A12 12 0 0 1 0 12Q2 2 12 0z" fill="#18a5a0"/></g>`;
const CAT_AT = { onsofa: [100, 150], behind: [46, 134], under: [209, 186], inbox: [292, 172], door: [368, 194] };
const BALL_AT = { onsofa: [92, 138], under: [209, 174], inbox: [292, 147], door: [366, 182] };

function drawPerson(p, i) {
  const x = [62, 192, 318][i], y = 222, h = HAIR_OF[p.name], s = SKIN_OF[p.name], long = PEOPLE[p.name] === 'her', c = PAINT[p.shirt];
  const hand = (a, b) => `<circle cx="${a}" cy="${b}" r="5" fill="${s}"/>`;
  const eyes = { sleeping: '<path d="M-10 1q4 4 8 0M2 1q4 4 8 0" fill="none"/>', crying: '<path d="M-10 2q4-4 8 0M2 2q4-4 8 0" fill="none"/>' }[p.act] || '<circle cx="-6" cy="0" r="1.200"/><circle cx="6" cy="0" r="1.200"/>';
  const mouth = { singing: '<ellipse cx="0" cy="9" rx="4" ry="5" fill="#8a1f2f" stroke="none"/>', crying: '<path d="M-5 11q5-5 10 0" fill="none"/>', sleeping: '<circle cx="0" cy="9" r="1.500"/>' }[p.act] || '<path d="M-5 8q5 4 10 0" fill="none"/>';
  const prop = {
    reading: `<path d="M0 30l-19-5v18l19 5 19-5V25z" fill="#fff" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M0 30v18M-14 31l9 2.500M-14 36l9 2.500M14 31l-9 2.500M14 36l-9 2.500" stroke="${INK}" stroke-width="1.500"/>${hand(-20, 36)}${hand(20, 36)}`,
    eating: `<path d="M12 8l24-6-4 24z" fill="#ffc62e" stroke="#b86a1c" stroke-width="2" stroke-linejoin="round"/><path d="M35 1q5 14-3 26" stroke="#c97a2b" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="25" cy="10" r="3" fill="#d8362f"/><circle cx="27" cy="18" r="2.500" fill="#d8362f"/>${hand(32, 28)}`,
    drinking: `<path d="M14 18h18l-3 25H17z" fill="#ff9a1f" stroke="${INK}" stroke-width="2"/><path d="M24 18L20 4 5 9" fill="none" stroke="#18a5a0" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>${hand(15, 33)}`,
    sleeping: `<path d="M22-20h10l-10 11h10M36-36h13l-13 14h13" fill="none" stroke="#1c4f9c" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    singing: `<circle cx="10" cy="15" r="6" fill="#444"/><path d="M12 19l7 16" stroke="#222" stroke-width="5" stroke-linecap="round"/>${hand(17, 30)}<path d="M30-6v-18l12-3v18" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="27" cy="-6" r="4.500" fill="${INK}"/><circle cx="39" cy="-9" r="4.500" fill="${INK}"/>`,
    phone: `<rect x="14" y="-12" width="10" height="24" rx="3" fill="#222" transform="rotate(-8 19 0)"/>${hand(22, 7)}<path d="M31-12q5 8 0 17M38-17q9 13 0 27" fill="none" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/>`,
    guitar: `<g transform="rotate(-24 0 36)"><path d="M6 33h38" stroke="#5a3218" stroke-width="6"/><path d="M40 28h9v11h-9z" fill="#5a3218"/><circle cx="-12" cy="36" r="13" fill="#d98a35" stroke="${INK}" stroke-width="2"/><circle cx="5" cy="35" r="10" fill="#d98a35" stroke="${INK}" stroke-width="2"/><circle cx="-2" cy="36" r="5" fill="#3a2010"/></g>${hand(-4, 40)}${hand(30, 22)}`,
    crying: `<path d="M-8 5q-7 10 0 13 7-3 0-13zM8 5q-7 10 0 13 7-3 0-13z" fill="#38a5f0"/><path d="M-16 8q-6 8 0 11 6-3 0-11zM16 8q-6 8 0 11 6-3 0-11z" fill="#38a5f0"/>`,
  }[p.act];
  return ev('p' + i, `<g transform="translate(${x} ${y})">${pad(-34, -28, 70, 102)}` +
    (long ? `<path d="M-18 24C-24-10-14-20 0-20s24 10 18 44z" fill="${h}"/>` : '') +
    `<path d="M-25 54q0-32 18-34H7q18 2 18 34z" fill="${c}" stroke="#fff8" stroke-width="1.500"/><path d="M-5 12H5v9q-5 5-10 0z" fill="${s}"/><circle r="17" fill="${s}"/>` +
    (long ? `<path d="M-17 1C-18-18-6-20 2-19 14-18 18-8 17 2 12-4 6-7 2-11-3-4-10-1-17 1z" fill="${h}"/>` : `<path d="M-18-1C-19-16-8-21 1-20c12 0 19 8 17 19-3-6-6-9-9-9-8 2-18 1-22 1-2 3-3 5-5 8z" fill="${h}"/>`) +
    (p.hat ? '<path d="M-19-7C-19-24-9-28 0-28s19 4 19 21z" fill="#ef7a1a"/><rect x="-22" y="-11" width="44" height="7" rx="3.500" fill="#b9520a"/><circle cx="0" cy="-29" r="5" fill="#ffe0b8"/>' : '') +
    `<g stroke="${INK}" stroke-width="2.300" stroke-linecap="round" fill="${INK}">${eyes}${mouth}</g>` +
    (p.glasses ? `<g fill="#cfeaff66" stroke="${INK}" stroke-width="2.500"><circle cx="-7" cy="0" r="6.500"/><circle cx="7" cy="0" r="6.500"/><path d="M-13.500-1l-4-2M13.500-1l4-2"/></g>` : '') +
    `${prop}<rect x="-27" y="54" width="54" height="20" rx="8" fill="${INK}"/><text y="69" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">${p.name}</text></g>`);
}

function sceneSvg(w) {
  const sofa = PAINT[w.sofa], cat = ev('cat', drawCat(...CAT_AT[w.cat])), ball = ev('ball', drawBall(...BALL_AT[w.ball])), at = k => (w.cat === k ? cat : '') + (w.ball === k ? ball : '');
  const BOOK = ['#d8362f', '#2f74c9', '#f4c02b', '#3f9f4a', '#8246b8'];
  return svg(400, 298, `<rect x="-400" y="-400" width="1200" height="568" fill="#f2dcb8"/><rect x="-400" y="168" width="1200" height="600" fill="#b97f4e"/><rect x="-400" y="163" width="1200" height="7" fill="#fff4dd"/><path d="M-400 204h1200M-400 244h1200M-400 288h1200M-400 332h1200" stroke="#a66f41" stroke-width="2"/>` +
    drawSky(w.sky) + drawClock(w.h, w.half) +
    ev('books', pad(166, 40, 100, 48) + dots([...Array(w.books).keys()], i => `<rect x="${172 + i * 18}" y="${46 + (i % 2) * 4}" width="14" height="${34 - (i % 2) * 4}" rx="2" fill="${BOOK[i]}" stroke="${INK}" stroke-width="1.500"/><path d="M${175 + i * 18} 56h8" stroke="#fff" stroke-width="2"/>`) + '<rect x="164" y="80" width="104" height="8" rx="3" fill="#7d4a26"/>') +
    ev('lamp', (w.lamp ? '<path d="M284 40L262 100h68L308 40z" fill="#fff3a0" opacity=".75"/>' : '') + `<path d="M296-400v418" stroke="${INK}" stroke-width="3"/><circle cx="296" cy="41" r="8" fill="${w.lamp ? '#ffe135' : '#8d8a94'}"/><path d="M286 16h20l12 24h-44z" fill="#1d7f86"/>`) +
    ev('door', w.door ? `<rect x="322" y="46" width="62" height="120" fill="#26324f"/><path d="M322 46l-20 12v118l20-10z" fill="#9c5c2e" stroke="${INK}" stroke-width="2"/><circle cx="308" cy="116" r="3.500" fill="#f4c02b"/><path d="M318 166V42h70v124" fill="none" stroke="#7d4a26" stroke-width="6"/>`
      : `<rect x="322" y="46" width="62" height="120" fill="#b8713a"/><rect x="331" y="56" width="44" height="42" rx="3" fill="#9c5c2e"/><rect x="331" y="108" width="44" height="48" rx="3" fill="#9c5c2e"/><circle cx="329" cy="106" r="4" fill="#f4c02b"/><path d="M318 166V42h70v124" fill="none" stroke="#7d4a26" stroke-width="6"/>`) +
    at('behind') +
    ev('sofa', `<rect x="18" y="108" width="122" height="50" rx="12" fill="${sofa}"/><rect x="18" y="108" width="122" height="50" rx="12" fill="#0002"/><rect x="24" y="142" width="110" height="28" rx="7" fill="${sofa}"/><path d="M79 144v24" stroke="#0004" stroke-width="2"/><rect x="8" y="128" width="22" height="46" rx="10" fill="${sofa}" stroke="#0003" stroke-width="2"/><rect x="128" y="128" width="22" height="46" rx="10" fill="${sofa}" stroke="#0003" stroke-width="2"/><path d="M18 174v7M140 174v7" stroke="${INK}" stroke-width="5"/>`) +
    at('onsofa') + at('under') +
    `<path d="M168 140v48M250 140v48" stroke="#7d4a26" stroke-width="7"/><rect x="156" y="132" width="106" height="10" rx="4" fill="#94592f"/>` +
    ev('apples', pad(156, 112, 62, 28) + dots([...Array(w.apples).keys()], i => `<circle cx="${165 + i * 14}" cy="125" r="7" fill="#dc2f2f"/><path d="M${165 + i * 14} 119q1-5 5-5" stroke="#3f8f2f" stroke-width="2.500" fill="none" stroke-linecap="round"/>`)) +
    ev('cups', pad(219, 112, 44, 28) + dots([...Array(w.cups).keys()], i => { const x = 248 - i * 15; return `<path d="M${x + 9} 121h3v6h-4" fill="none" stroke="#2f74c9" stroke-width="2.200"/><path d="M${x} 117h10v12a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z" fill="#fff" stroke="#2f74c9" stroke-width="2.200"/>`; })) +
    `<path d="M272 152l-8-8 12-2 6 8zM312 152l8-8-12-2-6 8z" fill="#b98a52"/><rect x="274" y="146" width="36" height="10" fill="#7a5229"/>` + at('inbox') +
    `<path d="M270 152h44v36h-44z" fill="#d6a468" stroke="#8a5c2c" stroke-width="2"/><path d="M286 152h12v12h-12z" fill="#efd3a4"/>` +
    at('door') + w.people.map(drawPerson).join(''));
}
