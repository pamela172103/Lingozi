// Nhìn hình đoán từ. Mỗi dòng: "hình|tiếng Anh|nghĩa". Hình là emoji, hoặc đường dẫn ảnh như img/tiger.webp.
const QUIZ_RAW = {
  animals: `🐶|dog|con chó
🐱|cat|con mèo
🐭|mouse|con chuột
🐰|rabbit|con thỏ
🦊|fox|con cáo
🐻|bear|con gấu
🐼|panda|gấu trúc
🐯|tiger|con hổ
🦁|lion|sư tử
🐮|cow|con bò
🐷|pig|con lợn
🐸|frog|con ếch
🐵|monkey|con khỉ
🐔|chicken|con gà
🐧|penguin|chim cánh cụt
🦉|owl|con cú
🦆|duck|con vịt
🐢|turtle|con rùa
🐍|snake|con rắn
🐙|octopus|bạch tuộc
🦀|crab|con cua
🦈|shark|cá mập
🐬|dolphin|cá heo
🐘|elephant|con voi
🦒|giraffe|hươu cao cổ
🐪|camel|lạc đà
🦓|zebra|ngựa vằn
🦋|butterfly|con bướm
🐝|bee|con ong
🐌|snail|ốc sên`,
  food: `🍎|apple|quả táo
🍌|banana|quả chuối
🍇|grapes|chùm nho
🍉|watermelon|dưa hấu
🍓|strawberry|dâu tây
🍋|lemon|chanh vàng
🍍|pineapple|quả dứa
🥕|carrot|cà rốt
🌽|corn|bắp ngô
🥔|potato|khoai tây
🍆|eggplant|cà tím
🥦|broccoli|súp lơ xanh
🥑|avocado|quả bơ
🥥|coconut|quả dừa
🍞|bread|bánh mì
🧀|cheese|phô mai
🥚|egg|quả trứng
🍟|French fries|khoai tây chiên
🍜|noodles|mì
🍚|rice|cơm
🍪|cookie|bánh quy
🍩|donut|bánh vòng
🎂|cake|bánh ngọt
🍦|ice cream|kem
🍯|honey|mật ong
🥜|peanuts|đậu phộng
🍄|mushroom|cây nấm`,
  things: `☂️|umbrella|cái ô
🔑|key|chìa khóa
✂️|scissors|cái kéo
🔨|hammer|cái búa
👓|glasses|mắt kính
⌚|watch|đồng hồ đeo tay
📷|camera|máy ảnh
💡|light bulb|bóng đèn
🕯️|candle|cây nến
🧸|teddy bear|gấu bông
🎁|present|món quà
🎈|balloon|bóng bay
🛏️|bed|cái giường
🚪|door|cánh cửa
🧦|socks|đôi tất
👗|dress|váy liền
🧢|cap|mũ lưỡi trai
🎒|backpack|ba lô
👛|purse|ví cầm tay
💻|laptop|máy tính xách tay
🔋|battery|viên pin
🧲|magnet|nam châm
🧹|broom|cái chổi
🧺|basket|cái giỏ
🔔|bell|cái chuông
✏️|pencil|bút chì`,
  jobs: `👨‍⚕️|doctor|bác sĩ
👩‍🏫|teacher|giáo viên
👨‍🍳|chef|đầu bếp
👩‍🌾|farmer|nông dân
👨‍🚒|firefighter|lính cứu hỏa
👮|police officer|cảnh sát
👩‍✈️|pilot|phi công
👨‍🚀|astronaut|phi hành gia
👩‍🎤|singer|ca sĩ
👨‍🎨|artist|họa sĩ
👩‍⚖️|judge|thẩm phán
👨‍🔧|mechanic|thợ máy
👩‍🔬|scientist|nhà khoa học
👷|builder|thợ xây
🕵️|detective|thám tử
💂|guard|lính gác`,
  travel: `🏥|hospital|bệnh viện
🏰|castle|lâu đài
⛪|church|nhà thờ
🏭|factory|nhà máy
🏝️|island|hòn đảo
🌋|volcano|núi lửa
🏜️|desert|sa mạc
⛺|tent|cái lều
🌉|bridge|cây cầu
🏟️|stadium|sân vận động
⛲|fountain|đài phun nước
🎡|Ferris wheel|vòng đu quay
🚗|car|ô tô
🚌|bus|xe buýt
🚲|bicycle|xe đạp
✈️|plane|máy bay
🚁|helicopter|trực thăng
🚀|rocket|tên lửa
🚂|train|tàu hỏa
🚢|ship|tàu thủy
🚑|ambulance|xe cứu thương
🚒|fire truck|xe cứu hỏa
🚜|tractor|máy kéo
🚕|taxi|xe taxi`,
  fun: `⚽|football|bóng đá
🏀|basketball|bóng rổ
🎾|tennis|quần vợt
🏐|volleyball|bóng chuyền
🎳|bowling|bowling
🏓|table tennis|bóng bàn
🏸|badminton|cầu lông
🥊|boxing|quyền Anh
🏹|archery|bắn cung
⛳|golf|gôn
🏊|swimming|bơi lội
🏄|surfing|lướt sóng
⛷️|skiing|trượt tuyết
🎣|fishing|câu cá
🚴|cycling|đạp xe
🧗|climbing|leo núi
🎸|guitar|đàn ghi-ta
🎹|piano|đàn piano
🎻|violin|đàn vĩ cầm
🥁|drum|cái trống
🎺|trumpet|kèn trumpet
🎷|saxophone|kèn saxophone
🎤|microphone|micro
♟️|chess|cờ vua`,
};
// Các cặp dễ gây tranh cãi khi nhìn hình thì không để chung một câu
const QUIZ_CLASH = [['cap', 'hat'], ['island', 'beach'], ['taxi', 'car'], ['fire truck', 'truck'], ['purse', 'wallet'], ['microphone', 'singer'], ['scientist', 'doctor'], ['builder', 'mechanic']];
const QUIZ_ASK = { animals: 'Which animal is this?', food: 'What food is this?', jobs: 'What is this person\'s job?', fun: 'What does the picture show?' };
const QUIZ_PLURAL = ['grapes', 'noodles', 'peanuts', 'French fries', 'scissors', 'glasses', 'socks'];
const QUIZ_WORDS = {};
for (const k in QUIZ_RAW) QUIZ_WORDS[k] = QUIZ_RAW[k].split('\n').map(l => { const [pic, en, vi] = l.split('|'); return { pic, en, vi, cat: 'quiz', key: k + '/' + en }; });

const QUIZ_LEVELS = [
  { desc: 'Động vật', pic: '🐯', set: 'animals', time: 10 },
  { desc: 'Đồ ăn', pic: '🍓', set: 'food', time: 10 },
  { desc: 'Đồ vật', pic: '🎒', set: 'things', time: 10 },
  { desc: 'Nghề nghiệp', pic: '👩‍🚀', set: 'jobs', time: 10 },
  { desc: 'Địa điểm và xe cộ', pic: '🚁', set: 'travel', time: 10 },
  { desc: 'Thể thao và nhạc cụ', pic: '🎸', set: 'fun', time: 10 },
  { desc: 'Đang làm gì? She is…', pic: '💬', make: 'doing', time: 14 },
  { desc: 'Con mèo ở đâu?', pic: '🐈', make: 'where', time: 14 },
  { desc: 'Mấy giờ rồi?', pic: '⏰', make: 'clock', time: 15 },
  { desc: 'Câu nào đúng với tranh?', pic: '🔎', make: 'scene', time: 25 },
];

// Đồng hồ lớn, có cả giờ rưỡi và giờ kém
function bigClock(h, m) {
  return svg(200, 200, '<circle cx="100" cy="100" r="96" fill="#2d1b3d"/><circle cx="100" cy="100" r="85" fill="#fff"/>' +
    [...Array(12).keys()].map(i => { const n = i || 12, a = i * Math.PI / 6; return `<text x="${100 + Math.sin(a) * 68}" y="${107 - Math.cos(a) * 68}" text-anchor="middle" font-size="21" font-weight="800" fill="#2d1b3d">${n}</text>`; }).join('') +
    `<path d="M100 100V62" stroke="#2d1b3d" stroke-width="10" stroke-linecap="round" transform="rotate(${h * 30 + m / 2} 100 100)"/><path d="M100 100V40" stroke="#e8385a" stroke-width="6" stroke-linecap="round" transform="rotate(${m * 6} 100 100)"/><circle cx="100" cy="100" r="8" fill="#2d1b3d"/>`);
}
const clockText = (h, m) => m === 0 ? `${HOUR[h]} o'clock` : m === 15 ? `quarter past ${HOUR[h]}` : m === 30 ? `half past ${HOUR[h]}` : `quarter to ${HOUR[(h + 1) % 12]}`;
const clockVi = (h, m) => `${h || 12} giờ${m ? ' ' + m + ' phút' : ' đúng'}`;

// Một câu hỏi: { ask, html (hình) | pic, options: [câu], right, word, long }
const QUIZ_MAKE = {
  doing() {
    const name = pick(Object.keys(PEOPLE)), acts = shuffle(Object.keys(DOING)).sort((a, b) => (save.miss['case/' + DOING[b][0]] || 0) - (save.miss['case/' + DOING[a][0]] || 0)), a = acts[0], she = PEOPLE[name] === 'her' ? 'She' : 'He';
    const p = { name, act: a, shirt: pick(SHIRTS), hat: Math.random() < 0.3, glasses: Math.random() < 0.3 };
    const others = shuffle(acts.slice(1)).slice(0, 3), say = k => `${she} is ${DOING[k][0]}.`;
    return { ask: `What is ${name} doing?`, html: svg(96, 112, `<g transform="translate(-14 -190)">${drawPerson(p, 0)}</g>`), right: say(a), options: [a, ...others].map(say), word: caseTerm(DOING[a]), id: a + name };
  },
  where() {
    const w = makeWorld(), say = k => `It is ${PLACE[k][0]}.`, o = shuffle(Object.keys(PLACE).filter(k => k !== w.cat)).slice(0, 3);
    return { ask: 'Where is the cat?', html: sceneSvg(w), wide: true, right: say(w.cat), options: [w.cat, ...o].map(say), word: caseTerm(PLACE[w.cat]), id: w.cat };
  },
  clock() {
    const h = rnd(12), m = pick([0, 15, 30, 45]), right = clockText(h, m), set = new Set([right]);
    // Đáp án nhiễu là các lỗi hay gặp: nhầm past/to, lệch một giờ
    shuffle([clockText(h, (m + 30) % 60), clockText((h + 1) % 12, m), clockText((h + 11) % 12, m), clockText(h, (m + 15) % 60), clockText(m === 45 ? (h + 1) % 12 : h, m === 45 ? 15 : 45)]).forEach(t => { if (set.size < 4) set.add(t); });
    return { ask: 'What time is it?', html: bigClock(h, m), right, options: [...set], word: caseTerm([right, clockVi(h, m)]), id: right };
  },
  scene() {
    const names = ['sofa', 'door', 'lamp', 'apples', 'cups', 'books', 'cat', 'ball', 'act', 'shirt', 'sky', 'time', 'more', 'nobody'];
    for (;;) {
      const w = makeWorld(), ks = shuffle([...names]), used = new Set(), out = [];
      while (out.length < 4 && ks.length) { const f = KINDS[ks.shift()](w, !out.length); if (f && !used.has(f.sub)) { used.add(f.sub); out.push(f); } }
      if (out.length === 4) return { ask: 'Which sentence is true?', html: sceneSvg(w), wide: true, right: sentence(out[0].said), options: out.map(f => sentence(f.said)), word: caseTerm(out[0].said.t), vi: out[0].said.vi, id: sentence(out[0].said) };
    }
  },
};
