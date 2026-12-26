// Thám tử nói dối: sinh hiện trường (world) và lời khai đúng/sai về nó.
const pick = a => a[rnd(a.length)];
const other = (a, x) => pick(a.filter(v => v !== x));
const VI_COLOR = { red: 'đỏ', blue: 'xanh dương', green: 'xanh lá', yellow: 'vàng', purple: 'tím', black: 'đen' };
const SOFA = ['red', 'blue', 'green', 'yellow', 'purple'], SHIRTS = [...SOFA, 'black'];
const PEOPLE = { Anna: 'her', Ben: 'his', Kate: 'her', Tom: 'his' };
const DOING = {
  reading: ['reading a book', 'đọc sách'], eating: ['eating pizza', 'ăn pizza'], drinking: ['drinking juice', 'uống nước ép'], sleeping: ['sleeping', 'ngủ'],
  singing: ['singing', 'hát'], phone: ['talking on the phone', 'nói chuyện điện thoại'], guitar: ['playing the guitar', 'chơi ghi-ta'], crying: ['crying', 'khóc'],
};
const PLACE = {
  onsofa: ['on the sofa', 'ở trên ghế sô pha'], behind: ['behind the sofa', 'ở sau ghế sô pha'], under: ['under the table', 'ở dưới gầm bàn'],
  inbox: ['in the box', 'ở trong cái hộp'], door: ['in front of the door', 'ở trước cửa'],
};
const SKY = {
  sunny: ['The sun', 'shining outside', 'Bên ngoài trời đang nắng'], rainy: ['It', 'raining outside', 'Bên ngoài trời đang mưa'],
  snowy: ['It', 'snowing outside', 'Bên ngoài trời đang có tuyết'], night: ['It', 'dark outside', 'Bên ngoài trời tối'],
};
const HOUR = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five'];
const THINGS = { apples: ['apple', 'on the table', 'quả táo trên bàn', 4], cups: ['cup', 'on the table', 'cái cốc trên bàn', 3], books: ['book', 'on the shelf', 'quyển sách trên giá', 5] };

function makeWorld() {
  const names = shuffle(Object.keys(PEOPLE)).slice(0, 3), acts = shuffle(Object.keys(DOING)), sh = shuffle([...SHIRTS]), pl = shuffle(Object.keys(PLACE));
  const ballAt = pl.find((p, i) => i > 0 && p !== 'behind');
  return {
    sofa: pick(SOFA), sky: pick(Object.keys(SKY)), h: rnd(12), half: Math.random() < 0.5, door: Math.random() < 0.5, lamp: Math.random() < 0.5,
    apples: 1 + rnd(4), cups: 1 + rnd(3), books: 1 + rnd(5), cat: pl[0], ball: ballAt,
    people: names.map((name, i) => ({ name, act: acts[i], shirt: sh[i], hat: Math.random() < 0.5, glasses: Math.random() < 0.5 })),
  };
}

// Một lời khai "be": { s: chủ ngữ, pl: số nhiều, r: phần còn lại, vi, t: [cụm từ, nghĩa] }
const sentence = (o, past) => `${o.s} ${o.pl ? (past ? 'were' : 'are') : (past ? 'was' : 'is')} ${o.r}.`;
// f(v) mô tả giá trị v; real là sự thật, shown là điều người đó nói
const fact = (sub, ev, f, real, shown, fix) => ({ sub, ev: [].concat(ev), said: f(shown), fix: fix || f(real) });
const countOf = k => n => ({ s: 'There', pl: n !== 1, r: `${COUNT[n]} ${THINGS[k][0]}${n === 1 ? '' : 's'} ${THINGS[k][1]}`, vi: n ? `Có ${n} ${THINGS[k][2]}` : `Không có ${THINGS[k][2]}`, t: [`${COUNT[n]} ${THINGS[k][0]}${n === 1 ? '' : 's'}`, n ? `${n} ${THINGS[k][2].split(' trên')[0]}` : `không có ${THINGS[k][2].split(' trên')[0]} nào`] });
const placeOf = (en, vi) => p => ({ s: 'The ' + en, r: PLACE[p][0], vi: `${vi} ${PLACE[p][1]}`, t: PLACE[p] });
const doing = (p, no) => a => ({ s: p.name, r: (no ? 'not ' : '') + DOING[a][0], vi: `${p.name} ${no ? 'không' : 'đang'} ${DOING[a][1]}`, t: DOING[a] });
const wears = (p, thing, vi) => yes => ({ s: p.name, r: (yes ? '' : 'not ') + 'wearing ' + thing, vi: `${p.name} ${yes ? 'đang' : 'không'} ${vi}`, t: ['wearing ' + thing, vi] });

// Mỗi loại nhận hiện trường w và ok = nói thật hay không. Trả về null nếu hiện trường không hợp.
const KINDS = {
  sofa: (w, ok) => fact('sofa', 'sofa', c => ({ s: 'The sofa', r: c, vi: 'Ghế sô pha màu ' + VI_COLOR[c], t: [c, 'màu ' + VI_COLOR[c]] }), w.sofa, ok ? w.sofa : other(SOFA, w.sofa)),
  door: (w, ok) => fact('door', 'door', o => ({ s: 'The door', r: o ? 'open' : 'closed', vi: o ? 'Cửa đang mở' : 'Cửa đang đóng', t: o ? ['open', 'mở'] : ['closed', 'đóng'] }), w.door, w.door === ok),
  lamp: (w, ok) => fact('lamp', 'lamp', o => ({ s: 'The lamp', r: o ? 'on' : 'off', vi: o ? 'Đèn đang bật' : 'Đèn đang tắt', t: o ? ['on', 'đang bật'] : ['off', 'đang tắt'] }), w.lamp, w.lamp === ok),
  apples: (w, ok) => fact('apples', 'apples', countOf('apples'), w.apples, ok ? w.apples : other([1, 2, 3, 4], w.apples)),
  cups: (w, ok) => fact('cups', 'cups', countOf('cups'), w.cups, ok ? w.cups : other([1, 2, 3], w.cups)),
  books: (w, ok) => fact('books', 'books', countOf('books'), w.books, ok ? w.books : other([1, 2, 3, 4, 5], w.books)),
  cat: (w, ok) => fact('cat', 'cat', placeOf('cat', 'Con mèo'), w.cat, ok ? w.cat : other(Object.keys(PLACE), w.cat)),
  ball: (w, ok) => fact('ball', 'ball', placeOf('ball', 'Quả bóng'), w.ball, ok ? w.ball : other(Object.keys(PLACE).filter(p => p !== 'behind'), w.ball)),
  act: (w, ok) => { const i = rnd(3), p = w.people[i]; return fact('p' + i, 'p' + i, doing(p), p.act, ok ? p.act : other(Object.keys(DOING), p.act)); },
  shirt: (w, ok) => {
    const i = rnd(3), p = w.people[i];
    return fact('p' + i, 'p' + i, c => ({ s: p.name, r: `wearing a ${c} shirt`, vi: `${p.name} đang mặc áo màu ${VI_COLOR[c]}`, t: [`a ${c} shirt`, 'áo màu ' + VI_COLOR[c]] }), p.shirt, ok ? p.shirt : other(SHIRTS, p.shirt));
  },
  hat: (w, ok) => { const i = rnd(3), p = w.people[i]; return fact('p' + i, 'p' + i, wears(p, 'a hat', 'đội mũ'), p.hat, p.hat === ok); },
  glasses: (w, ok) => { const i = rnd(3), p = w.people[i]; return fact('p' + i, 'p' + i, wears(p, 'glasses', 'đeo kính'), p.glasses, p.glasses === ok); },
  sky: (w, ok) => fact('sky', 'sky', k => ({ s: SKY[k][0], r: SKY[k][1], vi: SKY[k][2], t: [SKY[k][1], SKY[k][2].replace('Bên ngoài ', '')] }), w.sky, ok ? w.sky : other(Object.keys(SKY), w.sky)),
  time: (w, ok) => fact('time', 'clock', ([h, half]) => ({ s: 'It', r: half ? 'half past ' + HOUR[h] : HOUR[h] + " o'clock", vi: `${h || 12} giờ${half ? ' rưỡi' : ' đúng'}`, t: half ? ['half past ' + HOUR[h], `${h || 12} giờ rưỡi`] : [HOUR[h] + " o'clock", `${h || 12} giờ đúng`] }),
    [w.h, w.half], ok ? [w.h, w.half] : [(w.h + 2 + rnd(9)) % 12, w.half]),
  none: (w, ok) => {
    const k = pick(Object.keys(THINGS)); if (ok !== (w[k] === 0)) return null;
    return fact(k, k === 'books' ? 'books' : k, countOf(k), w[k], 0);
  },
  nobody: (w, ok) => {
    const a = ok ? pick(Object.keys(DOING).filter(d => !w.people.some(p => p.act === d))) : pick(w.people).act, i = w.people.findIndex(p => p.act === a);
    return fact(ok ? 'nobody' : 'p' + i, 'p' + i, () => ({ s: 'Nobody', r: DOING[a][0], vi: 'Không ai đang ' + DOING[a][1], t: ['nobody', 'không ai'] }), 0, 0, ok ? null : doing(w.people[i])(a));
  },
  everyone: (w, ok) => {
    const f = pick(['hat', 'glasses']), no = w.people.map((p, i) => i).filter(i => !w.people[i][f]); if (ok !== !no.length) return null;
    const th = f === 'hat' ? ['a hat', 'đội mũ'] : ['glasses', 'đeo kính'];
    return fact('everyone', no.map(i => 'p' + i), () => ({ s: 'Everyone', r: 'wearing ' + th[0], vi: 'Mọi người đều ' + th[1], t: ['everyone', 'mọi người'] }), 0, 0, ok ? null : wears(w.people[no[0]], ...th)(false));
  },
  notact: (w, ok) => { const i = rnd(3), p = w.people[i], a = ok ? other(Object.keys(DOING), p.act) : p.act; return fact('p' + i, 'p' + i, doing(p, true), a, a, doing(p)(p.act)); },
  more: (w, ok) => {
    const [a, b] = shuffle([['apples', 'táo'], ['cups', 'cốc'], ['books', 'sách']]); if (w[a[0]] === w[b[0]]) return null;
    const f = m => ({ s: 'There', pl: true, r: `${m ? 'more' : 'fewer'} ${a[0]} than ${b[0]}`, vi: `Số ${a[1]} ${m ? 'nhiều' : 'ít'} hơn số ${b[1]}`, t: m ? ['more … than', 'nhiều hơn'] : ['fewer … than', 'ít hơn'] });
    const real = w[a[0]] > w[b[0]]; return fact('more', [a[0], b[0]], f, real, real === ok);
  },
};

// Hiện tại hoàn thành: so ảnh trước (a) và sau (b)
const perfect = (sub, ev, text, vi, t, fix) => ({ sub, ev: [ev], text, vi, t, fix });
const CHANGES = {
  door: (a, b, ok) => {
    if (ok !== (a.door !== b.door)) return null; const v = ok ? b.door : !b.door;
    return perfect('door', 'door', `Someone has ${v ? 'opened' : 'closed'} the door.`, `Ai đó đã ${v ? 'mở' : 'đóng'} cửa`, v ? ['has opened', 'đã mở'] : ['has closed', 'đã đóng'], `The door is still ${b.door ? 'open' : 'closed'}.`);
  },
  lamp: (a, b, ok) => {
    if (ok !== (a.lamp !== b.lamp)) return null; const v = ok ? b.lamp : !b.lamp;
    return perfect('lamp', 'lamp', `Someone has turned ${v ? 'on' : 'off'} the lamp.`, `Ai đó đã ${v ? 'bật' : 'tắt'} đèn`, v ? ['has turned on', 'đã bật'] : ['has turned off', 'đã tắt'], `The lamp is still ${b.lamp ? 'on' : 'off'}.`);
  },
  apples: (a, b, ok) => ok !== (a.apples > b.apples) ? null : perfect('apples', 'apples', 'Someone has eaten an apple.', 'Ai đó đã ăn một quả táo', ['has eaten', 'đã ăn'], 'All the apples are still there.'),
  books: (a, b, ok) => ok !== (a.books > b.books) ? null : perfect('books', 'books', 'Someone has taken a book.', 'Ai đó đã lấy một quyển sách', ['has taken', 'đã lấy'], 'All the books are still there.'),
  cat: (a, b, ok) => {
    const moved = a.cat !== b.cat, say = moved === ok;
    return perfect('cat', 'cat', `The cat has${say ? '' : "n't"} moved.`, `Con mèo ${say ? 'đã' : 'chưa'} đổi chỗ`, say ? ['has moved', 'đã di chuyển'] : ["hasn't moved", 'chưa di chuyển'], moved ? 'The cat has moved.' : "The cat hasn't moved.");
  },
  ball: (a, b, ok) => ok !== (a.ball !== b.ball) ? null : perfect('ball', 'ball', 'Someone has moved the ball.', 'Ai đó đã dời quả bóng', ['has moved', 'đã di chuyển'], "The ball hasn't moved."),
  shirt: (a, b, ok) => {
    const i = pick([0, 1, 2].filter(k => (a.people[k].shirt !== b.people[k].shirt) === ok)); if (i === undefined) return null; const n = b.people[i].name;
    return perfect('p' + i, 'p' + i, `${n} has changed ${PEOPLE[n]} shirt.`, `${n} đã thay áo`, ['has changed', 'đã thay'], `${n} hasn't changed ${PEOPLE[n]} shirt.`);
  },
  hat: (a, b, ok) => {
    const i = pick([0, 1, 2].filter(k => (a.people[k].hat !== b.people[k].hat) === ok)); if (i === undefined) return null;
    const n = b.people[i].name, on = ok ? b.people[i].hat : !b.people[i].hat;
    return perfect('p' + i, 'p' + i, `${n} has ${on ? 'put on a' : `taken off ${PEOPLE[n]}`} hat.`, `${n} đã ${on ? 'đội mũ vào' : 'bỏ mũ ra'}`, on ? ['has put on', 'đã đội/mặc vào'] : ['has taken off', 'đã cởi/bỏ ra'], `${n} ${b.people[i].hat ? 'is still' : "isn't"} wearing a hat.`);
  },
};
function changeWorld(a) {
  const b = JSON.parse(JSON.stringify(a));
  const f = {
    door: () => { b.door = !b.door; }, lamp: () => { b.lamp = !b.lamp; }, apples: () => { b.apples--; }, books: () => { b.books--; },
    cat: () => { b.cat = pick(Object.keys(PLACE).filter(p => p !== a.cat && p !== a.ball)); }, ball: () => { b.ball = pick(Object.keys(PLACE).filter(p => p !== 'behind' && p !== a.ball && p !== b.cat)); },
    shirt: () => { const p = pick(b.people); p.shirt = pick(SHIRTS.filter(c => !b.people.some(q => q.shirt === c))); }, hat: () => { const p = pick(b.people); p.hat = !p.hat; },
  };
  shuffle(Object.keys(f)).slice(0, 4).forEach(k => f[k]()); return b;
}

const LIAR_LEVELS = [
  { desc: 'Đồ vật trong phòng', kinds: ['sofa', 'door', 'lamp', 'cat'], n: 3, tip: 'Một người nói dối. So lời khai với bức tranh' },
  { desc: 'Đếm: there is, there are', kinds: ['apples', 'cups', 'books', 'sofa', 'lamp'], n: 3, tip: 'Đếm kỹ đồ trên bàn và trên giá' },
  { desc: 'Vị trí: on, under, behind', kinds: ['cat', 'ball', 'apples', 'books', 'door'], must: ['cat', 'ball'], n: 3, tip: 'Để ý in, on, under, behind, in front of' },
  { desc: 'Đang làm gì?', kinds: ['act'], n: 3, tip: 'Tên từng người ghi dưới chân' },
  { desc: 'Quần áo: is wearing', kinds: ['shirt', 'hat', 'glasses'], n: 3, tip: 'Để ý cả câu có not' },
  { desc: 'Giờ và thời tiết', kinds: ['time', 'sky', 'lamp', 'act', 'cat'], must: ['time', 'sky'], n: 4, tip: 'Xem đồng hồ và cửa sổ' },
  { desc: 'Nobody, everyone, more than', kinds: ['nobody', 'everyone', 'notact', 'more', 'none'], n: 4, tip: 'Đọc kỹ: nobody, everyone, not, more than' },
  { desc: 'Trí nhớ: was, were', kinds: ['cat', 'ball', 'act', 'shirt', 'sofa', 'door', 'lamp', 'apples'], n: 3, memory: 15, tip: 'Nhớ kỹ bức tranh, nó sẽ bị che lại' },
  { desc: 'Trước và sau: has done', perfect: true, n: 3, tip: 'So hai bức tranh Trước và Sau' },
  { desc: 'Hai kẻ nói dối', kinds: ['cat', 'ball', 'act', 'shirt', 'hat', 'time', 'sky', 'nobody', 'notact', 'more', 'apples', 'books'], n: 4, liars: 2, tip: 'Lần này có HAI người nói dối' },
];

const caseTerm = ([en, vi]) => ({ en, vi, cat: 'case', key: 'case/' + en });
// Trả về { world, after, says: [{ text, vi, lie, ev, fix, term }] }
function makeCase(L) {
  for (let tries = 0; tries < 300; tries++) {
    const w = makeWorld(), b = L.perfect ? changeWorld(w) : null, says = [], used = new Set();
    if (L.kinds && L.kinds.includes('none') && Math.random() < 0.6) w[pick(['apples', 'cups', 'books'])] = 0;
    if (L.kinds && L.kinds.includes('everyone') && Math.random() < 0.4) w.people.forEach(p => { p.hat = true; });
    const src = L.perfect ? CHANGES : KINDS, all = L.perfect ? Object.keys(CHANGES) : L.kinds, lies = shuffle([...Array(L.n).keys()].map(i => i < (L.liars || 1)));
    const kinds = shuffle([...all]); if (L.must) { const m = pick(L.must); kinds.splice(kinds.indexOf(m), 1); kinds.unshift(m); }
    const order = all.length >= L.n ? kinds : [...kinds, ...kinds, ...kinds, ...kinds];
    let q = [...order, ...kinds, ...kinds];
    while (says.length < L.n && q.length) {
      const k = q.shift(), lie = lies[says.length], f = L.perfect ? src[k](w, b, !lie) : src[k](w, !lie);
      if (!f || used.has(f.sub)) continue;
      used.add(f.sub);
      const past = !!L.memory;
      says.push(L.perfect ? { text: f.text, vi: f.vi, lie, ev: f.ev, fix: f.fix, term: caseTerm(f.t) }
        : { text: sentence(f.said, past), vi: (past ? 'Lúc nãy: ' : '') + f.said.vi, lie, ev: f.ev, fix: sentence(f.fix, past), term: caseTerm(f.said.t) });
    }
    if (says.length === L.n) return { world: w, after: b, says: shuffle(says) };
  }
  throw new Error('Không sinh được vụ án');
}
