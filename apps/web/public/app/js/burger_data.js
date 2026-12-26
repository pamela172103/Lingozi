// Quán burger: nguyên liệu, level, và bộ sinh câu gọi món.
// a: dùng trong danh sách | the: sau "the" | one/many: khi có số lượng
const FOOD = {
  beef: { k: 'main', vi: 'thịt bò' }, chicken: { k: 'main', vi: 'gà' }, fish: { k: 'main', vi: 'cá' },
  cheese: { k: 'top', vi: 'phô mai', one: 'one slice of cheese', many: 'slices of cheese' },
  tomato: { k: 'top', vi: 'cà chua', one: 'one slice of tomato', many: 'slices of tomato' },
  lettuce: { k: 'top', vi: 'xà lách', one: 'one leaf of lettuce', many: 'leaves of lettuce' },
  egg: { k: 'top', vi: 'trứng', a: 'an egg', one: 'one egg', many: 'eggs', pl: 'eggs' },
  onion: { k: 'top', vi: 'hành tây', one: 'one onion ring', many: 'onion rings' },
  bacon: { k: 'top', vi: 'thịt xông khói', one: 'one strip of bacon', many: 'strips of bacon' },
  pickles: { k: 'top', vi: 'dưa chuột muối', one: 'one pickle', many: 'pickles', pl: 'pickles' },
  mushrooms: { k: 'top', vi: 'nấm', one: 'one mushroom', many: 'mushrooms', pl: 'mushrooms' },
};
for (const [en, vi] of [['milk', 'sữa'], ['orange juice', 'nước cam'], ['coffee', 'cà phê']])
  for (const [s, sv] of [['small', 'nhỏ'], ['large', 'lớn']]) FOOD[s + ' ' + en] = { k: 'drink', kind: en, size: s, vi: `${vi} cỡ ${sv}` };

// Từ hiện ở bảng ôn cuối màn
CATS.food = { id: 'food', name: 'Food', words: [] };
const FOOD_WORD = {};
const foodWord = (en, vi) => { if (!FOOD_WORD[en]) { FOOD_WORD[en] = { en, vi, cat: 'food', key: 'food/' + en }; CATS.food.words.push(FOOD_WORD[en]); } return FOOD_WORD[en]; };
for (const id in FOOD) if (FOOD[id].k !== 'drink') foodWord(id, FOOD[id].vi);
[['milk', 'sữa'], ['orange juice', 'nước cam'], ['coffee', 'cà phê'], ['small', 'nhỏ'], ['large', 'lớn'], ['slice', 'lát'], ['leaf', 'lá'], ['strip', 'dải, miếng dài'],
  ['everything except', 'mọi thứ trừ'], ['on top of', 'ở trên'], ['under', 'ở dưới'], ['between', 'ở giữa'],
  ['extra', 'thêm (2 phần)'], ['double', 'gấp đôi (2 phần)'], ['instead', 'thay vào đó']].forEach(p => foodWord(...p));

const T4 = ['cheese', 'tomato', 'lettuce', 'egg'], M3 = ['beef', 'chicken', 'fish'];
const BURGER_LEVELS = [
  { desc: 'Tên món cơ bản', types: ['list2'], main: ['beef', 'chicken'], top: T4, time: 70, labels: true, tip: 'Đọc món khách gọi, xếp đủ rồi bấm Giao món' },
  { desc: 'Nhiều nguyên liệu hơn', types: ['list2', 'list3'], main: M3, top: [...T4, 'onion', 'bacon'], time: 65, tip: 'Khay không còn ghi tên, hãy nhớ từ' },
  { desc: 'Số lượng: two slices of…', types: ['num'], main: M3, top: [...T4, 'bacon', 'mushrooms'], time: 65, tip: 'Để ý số lượng: one, two, three' },
  { desc: 'Everything except…', types: ['except'], main: M3, top: [...T4, 'onion', 'pickles'], time: 65, tip: 'everything except X: cho mỗi loại một phần, trừ X' },
  { desc: 'Đồ uống: small, large', types: ['list2'], main: ['beef', 'fish'], top: T4, drink: ['small milk', 'large milk', 'small orange juice', 'large orange juice', 'small coffee', 'large coffee'], time: 65, tip: 'Khách gọi thêm đồ uống, để ý cỡ cốc' },
  { desc: 'Vị trí: on top of, under', types: ['rel'], main: M3, top: [...T4, 'onion', 'bacon'], time: 70, tip: 'Để ý thứ tự: on top of, under, between' },
  { desc: 'Extra và double', types: ['extra', 'double'], main: M3, top: [...T4, 'pickles', 'mushrooms'], time: 60, tip: 'extra và double đều là 2 phần' },
  { desc: 'Chỉ nghe, không có chữ', types: ['list2', 'num'], main: ['beef', 'chicken'], top: [...T4, 'bacon', 'onion'], time: 80, listen: true, tip: 'Chạm bong bóng để nghe lại' },
  { desc: 'Khách đổi ý: instead', types: ['change'], main: M3, top: [...T4, 'onion', 'bacon', 'pickles', 'mushrooms'], time: 65, tip: 'Khách có thể đổi ý giữa chừng, đọc hết câu nhé' },
  { desc: 'Giờ cao điểm', types: ['num', 'except', 'rel', 'extra', 'change'], main: ['beef', 'chicken'], top: [...T4, 'bacon', 'pickles'], drink: ['small milk', 'large milk', 'small coffee', 'large coffee'], time: 65, guests: 6, tip: 'Tất cả kiểu gọi món trộn lẫn' },
];

const NUM = ['', 'one', 'two', 'three'];
const joinEn = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const joinVi = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' và ' + a[a.length - 1];
const foodA = id => FOOD[id].a || id;
const foodN = (id, n) => n === 1 ? FOOD[id].one : NUM[n] + ' ' + FOOD[id].many;
const cap = s => s[0].toUpperCase() + s.slice(1);

// Trả về { text, vi, need: {món: số phần}, rel, drink, terms }
function makeOrder(L) {
  const miss = id => save.miss['food/' + id] || 0;
  const main = L.main[rnd(L.main.length)], type = L.types[rnd(L.types.length)];
  const tops = L.top.map(id => ({ id, s: miss(id) * 0.4 + Math.random() })).sort((a, b) => b.s - a.s).map(o => o.id);
  const need = { [main]: 1 }, vm = 'Burger ' + FOOD[main].vi, terms = [];
  let what, after = '', vi, rel = null, no = [];
  const give = (ids, n = 1) => ids.forEach(id => { need[id] = n; });
  if (type === 'list2' || type === 'list3') {
    const t = tops.slice(0, type === 'list2' ? 2 : 3); give(t);
    what = `a ${main} burger with ${joinEn(t.map(foodA))}`; vi = `${vm} với ${joinVi(t.map(i => FOOD[i].vi))}`;
  } else if (type === 'num') {
    const t = tops.slice(0, 2), n = shuffle([2 + rnd(2), 1 + rnd(2)]); t.forEach((id, i) => { need[id] = n[i]; });
    what = `a ${main} burger with ${joinEn(t.map((id, i) => foodN(id, n[i])))}`; vi = `${vm} với ${joinVi(t.map((id, i) => n[i] + ' phần ' + FOOD[id].vi))}`;
    t.forEach(id => { for (const u of ['slice', 'leaf', 'strip']) if (FOOD[id].one.includes(u)) terms.push(u); });
  } else if (type === 'except') {
    no = tops.slice(0, 1 + rnd(2)); give(tops.filter(t => !no.includes(t)));
    what = `a ${main} burger with everything except ${joinEn(no.map(id => FOOD[id].pl || id))}`; vi = `${vm} với mọi nguyên liệu, trừ ${joinVi(no.map(i => FOOD[i].vi))}`;
    terms.push('everything except');
  } else if (type === 'rel') {
    const mid = Math.random() < 0.35, t = tops.slice(0, mid ? 3 : 2); give(t);
    const the = id => 'the ' + id, v = id => FOOD[id].vi;
    what = `a ${main} burger with ${joinEn(t.map(foodA))}`;
    if (mid) { rel = { mid: t }; rel.text = `Put ${the(t[0])} between ${the(t[1])} and ${the(t[2])}.`; rel.vi = `Đặt ${v(t[0])} ở giữa ${v(t[1])} và ${v(t[2])}.`; terms.push('between'); }
    else {
      const up = Math.random() < 0.5; rel = { up: up ? t[0] : t[1], down: up ? t[1] : t[0] };
      rel.text = `Put ${the(t[0])} ${up ? 'on top of' : 'under'} ${the(t[1])}.`; rel.vi = `Đặt ${v(t[0])} ${up ? 'ở trên' : 'ở dưới'} ${v(t[1])}.`; terms.push(up ? 'on top of' : 'under');
    }
    after = ' ' + rel.text; vi = `${vm} với ${joinVi(t.map(v))}. ${rel.vi.slice(0, -1)}`;
  } else if (type === 'extra') {
    const x = tops.find(t => t !== 'egg'), o = tops.find(t => t !== x); need[x] = 2; need[o] = 1;
    what = `a ${main} burger with extra ${x} and ${foodA(o)}`; vi = `${vm} với 2 phần ${FOOD[x].vi} và 1 phần ${FOOD[o].vi}`; terms.push('extra');
  } else if (type === 'double') {
    const t = tops.slice(0, 2); need[main] = 2; give(t);
    what = `a double ${main} burger with ${joinEn(t.map(foodA))}`; vi = `Burger 2 lớp ${FOOD[main].vi} với ${joinVi(t.map(i => FOOD[i].vi))}`; terms.push('double');
  } else {
    const [a, b, c] = tops; give([a, c]); no = [b];
    what = `a ${main} burger with ${foodA(a)} and ${foodA(b)}`; after = ` Oh wait, no ${b}! ${cap(foodA(c))} instead, please.`;
    vi = `${vm} với ${FOOD[a].vi}, không lấy ${FOOD[b].vi} mà đổi sang ${FOOD[c].vi}`; terms.push('instead');
  }
  let drink = null;
  if (L.drink) {
    drink = L.drink[rnd(L.drink.length)]; what += `, and a ${drink}`; vi += `. Thêm ${FOOD[drink].vi}`;
    terms.push(FOOD[drink].kind, FOOD[drink].size);
  }
  const [o, e] = [["I'd like ", '.'], ['Can I have ', '?'], ['Could I get ', ', please?']][rnd(3)];
  return { text: o + what + e + after, vi: vi + '.', need, rel, drink, no, terms, type };
}

// So khay với đơn. Trả về null nếu đúng, hoặc { en, vi, words } là câu khách phàn nàn.
function checkOrder(o, stack, drink) {
  const n = {}; stack.forEach(id => { n[id] = (n[id] || 0) + 1; });
  const pl = id => !!FOOD[id].pl && id !== 'egg', v = id => FOOD[id].vi;
  for (const id in o.need) {
    const want = o.need[id], got = n[id] || 0;
    if (!got) return { en: pl(id) ? `Where are my ${id}?` : `Where is my ${id}?`, vi: `Còn thiếu ${v(id)}`, words: [id] };
    if (got < want) return { en: FOOD[id].k === 'main' ? `I said double ${id}!` : `I want ${NUM[want]} ${FOOD[id].many}.`, vi: `Cần ${want} phần ${v(id)}`, words: [id, ...o.terms] };
    if (got > want) return { en: FOOD[id].pl ? `That's too many ${FOOD[id].pl}.` : `That's too much ${id}.`, vi: `Thừa ${v(id)}, chỉ cần ${want} phần`, words: [id] };
  }
  for (const id in n) if (!o.need[id]) return o.no.includes(id)
    ? { en: `I said no ${id}!`, vi: `Khách không lấy ${v(id)}`, words: [id, ...o.terms] }
    : { en: `I didn't ask for ${id}.`, vi: `Khách không gọi ${v(id)}`, words: [id] };
  if (o.rel) {
    const at = id => stack.indexOf(id), r = o.rel;
    const ok = r.mid ? (at(r.mid[0]) - at(r.mid[1])) * (at(r.mid[0]) - at(r.mid[2])) < 0 : at(r.up) > at(r.down);
    if (!ok) return { en: r.text, vi: r.vi, words: o.terms };
  }
  if (o.drink !== drink) {
    if (!o.drink) return { en: "I didn't ask for a drink.", vi: 'Khách không gọi đồ uống', words: [] };
    const d = FOOD[o.drink];
    return { en: drink ? `I asked for a ${o.drink}.` : 'Where is my drink?', vi: 'Khách gọi ' + d.vi, words: [d.kind, d.size] };
  }
  return null;
}
