// Lõi dữ liệu: bộ từ, từ, ôn tập ngắt quãng, xu, chuỗi ngày, tra từ. Lưu vào tài khoản trên máy chủ (cloud.js).
const W = {};
{
  const DAY = 864e5;
  const fresh = () => ({
    v: 1, sets: [], words: [], coins: 0, days: {}, freeze: 0, owned: ['th-sun', 'av-🙂'], theme: 'th-sun', avatar: '🙂', name: '',
    grammar: [], mistakes: [], history: [], best: {}, drafts: null, cache: {},
    cfg: { sets: [], filter: 'todo', order: 'random', limit: 20, secs: 30, next: 4, accent: 'en-US', rate: 0.9, online: true, dark: 'auto', goal: 20, lv5: 30, srsGames: ['mean', 'word', 'typeEn', 'listen', 'listen'], quizMode: 'mean', typeDir: 'typeEn', botLevel: 'normal', meteorSpeed: 1, sky: 'rock', hero: 'knight', weapon: 'sword', field: 'any' },
  });
  const S = W.S = fresh(); S.games = save;
  W.save = () => W.changed();
  // Dữ liệu từ máy chủ, file sao lưu hay link đều qua đây, cùng giới hạn với máy chủ (StudyRules.cs)
  const ID = /^[\w-]{1,64}$/, text = (v, n = 400) => String(v ?? '').slice(0, n), num = (v, hi = 9e15) => { v = Math.trunc(+v); return v > 0 ? Math.min(v, hi) : 0; };
  W.tidySet = s => { const o = { id: s.id, name: text(s.name, 100).trim() || 'Bộ từ', folder: text(s.folder, 100), color: /^#[0-9a-f]{6}$/i.test(s.color) ? s.color : COLORS[0], created: num(s.created) }; if (s.topic) o.topic = text(s.topic, 100); return o; };
  W.tidyWord = w => ({ id: w.id, set: w.set, en: text(w.en, 80), ipa: text(w.ipa), pos: text(w.pos, 100), vi: text(w.vi), ex: text(w.ex), exVi: text(w.exVi), note: text(w.note), pic: text(w.pic), lv: num(w.lv, 5), due: num(w.due), ok: num(w.ok, 1e9), bad: num(w.bad, 1e9), created: num(w.created), last: num(w.last) });
  const ids = l => (Array.isArray(l) ? l : []).filter(x => ID.test(x)).slice(0, 50);
  W.tidyGram = g => ({ id: g.id, words: ids(g.words), lv: num(g.lv, 5), due: num(g.due), ok: num(g.ok, 1e9), bad: num(g.bad, 1e9), last: num(g.last) });
  W.tidyMistake = m => ({ id: m.id, kind: text(m.kind, 64), word: text(m.word, 64), gram: text(m.gram, 64), en: text(m.en), vi: text(m.vi), formula: text(m.formula), ex: text(m.ex), exVi: text(m.exVi), gap: text(m.gap), ans: text(m.ans), said: text(m.said), n: num(m.n, 1e9), last: num(m.last), done: num(m.done) });
  // Thay nội dung nhưng giữ nguyên các đối tượng, vì lượt luyện đang chạy còn trỏ vào chúng
  const fill = (o, d) => { for (const k in o) if (!(k in d)) delete o[k]; return Object.assign(o, d); };
  const keep = (list, next) => { const old = new Map(list.map(x => [x.id, x])); return next.map(x => old.has(x.id) ? fill(old.get(x.id), x) : x); };
  W.adopt = d => {
    const f = fresh(), p = d.profile || {}; for (const k in f) if (!['sets', 'words', 'grammar', 'mistakes', 'cfg', 'drafts', 'cache'].includes(k)) S[k] = k in p ? p[k] : f[k];
    fill(S.cfg, { ...f.cfg, ...(p.cfg || {}) }); S.games = fill(save, { done: { tiles: [], bubbles: [] }, miss: {}, sound: true, ...(p.games || {}) }); S.sets = keep(S.sets, d.sets); S.words = keep(S.words, d.words); S.grammar = keep(S.grammar, d.grammar || []); S.mistakes = keep(S.mistakes, d.mistakes || []);
  };
  // Khôi phục từ file: bỏ mã lạ, mã trùng và từ không thuộc bộ nào
  W.replaceAll = d => {
    const one = l => { const seen = new Set(); return l.filter(x => ID.test(x.id) && !seen.has(x.id) && seen.add(x.id)); }, sets = one(d.sets).map(W.tidySet), ids = new Set(sets.map(s => s.id)), { sets: _s, words: _w, grammar, mistakes, drafts, cache, ...profile } = d;
    W.adopt({ profile, sets, words: one(d.words).filter(w => ids.has(w.set)).map(W.tidyWord).filter(w => w.en.trim() && w.vi.trim()),
      // file sao lưu cũ chưa có hai phần này thì giữ phần đang có
      grammar: Array.isArray(grammar) ? one(grammar).map(W.tidyGram) : S.grammar, mistakes: Array.isArray(mistakes) ? one(mistakes).map(W.tidyMistake).filter(m => ID.test(m.kind) && m.en.trim() && m.ans.trim()).slice(0, 300) : S.mistakes }); S.drafts = null; S.cache = {}; W.save();
  };
  W.reset = () => { W.adopt({ profile: null, sets: [], words: [] }); S.drafts = null; S.cache = {}; W.save(); };

  let idn = 0;
  const uid = () => Date.now().toString(36) + (idn++).toString(36) + Math.random().toString(36).slice(2, 5);
  const pad = n => String(n).padStart(2, '0');
  W.dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const midnight = (add = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + add); return d.getTime(); };

  // ---------- So chữ ----------
  W.plain = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[’‘`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  W.enKey = s => String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ').trim();
  // Các cách trả lời được chấp nhận: tách theo , ; / và bỏ phần trong ngoặc
  W.senses = s => { const o = new Set(); String(s || '').split(/[,;/]/).forEach(p => { [p, p.replace(/\([^)]*\)/g, ' ')].forEach(x => { const k = W.plain(x); if (k) o.add(k); }); }); const all = W.plain(s); if (all) o.add(all); return [...o]; };
  W.sameVi = (typed, vi) => { const t = W.plain(typed); if (!t) return false; const strip = x => x.replace(/^(cai|con|qua|su|nguoi|chiec|bi|rat) /, ''); return W.senses(vi).some(x => x === t || strip(x) === strip(t)) || (() => { const a = W.senses(vi), b = String(typed).split(/[,;/]/).map(W.plain).filter(Boolean); return b.length > 1 && b.every(x => a.includes(x)); })(); };
  const enForm = s => W.enKey(s).replace(/[^a-z0-9' -]/g, '').replace(/-/g, ' ').replace(/^(to|a|an|the) /, '').replace(/\s+/g, ' ').trim();
  W.sameEn = (typed, en) => { const t = enForm(typed); return !!t && (t === enForm(en) || String(en).split('/').some(x => enForm(x) === t)); };
  W.dist = (a, b) => { const p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let q = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, q + (a[i - 1] !== b[j - 1])); q = t; } } return p[b.length]; };

  // ---------- Bộ từ ----------
  const COLORS = ['#f6b52e', '#e8385a', '#0d5c8c', '#1f9d63', '#6b3fb0', '#e9762b', '#17705c', '#c2417c'];
  W.set = id => S.sets.find(s => s.id === id);
  W.wordsOf = id => S.words.filter(w => w.set === id);
  W.word = id => S.words.find(w => w.id === id);
  W.addSet = (name, extra = {}) => { const s = { id: uid(), name: String(name).trim().slice(0, 100) || 'Bộ từ mới', folder: '', color: COLORS[S.sets.length % COLORS.length], created: Date.now(), ...extra }; S.sets.push(s); W.save(); return s; };
  W.delSet = id => { S.sets = S.sets.filter(s => s.id !== id); S.words = S.words.filter(w => w.set !== id); S.cfg.sets = S.cfg.sets.filter(x => x !== id); W.save(); };
  W.folders = () => [...new Set(S.sets.map(s => s.folder).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const FIELDS = ['en', 'ipa', 'pos', 'vi', 'ex', 'exVi', 'note', 'pic'];
  W.cleanWord = w => { const o = {}; FIELDS.forEach(f => { o[f] = String(w[f] ?? '').replace(/\s+/g, ' ').trim().slice(0, f === 'en' ? 80 : 400); }); if (o.ipa && !/^[/[]/.test(o.ipa)) o.ipa = '/' + o.ipa.replace(/\//g, '') + '/'; o.pos = W.pos(o.pos); return o; };
  W.has = (setId, en) => { const k = W.enKey(en); return S.words.find(w => w.set === setId && W.enKey(w.en) === k); };
  W.anywhere = en => { const k = W.enKey(en); return S.words.filter(w => W.enKey(w.en) === k); };
  // Thêm nhiều từ: bỏ từ trống và từ trùng trong bộ
  W.addWords = (setId, list) => {
    const seen = new Set(W.wordsOf(setId).map(w => W.enKey(w.en))), added = []; let dup = 0, empty = 0;
    list.forEach(x => { const c = W.cleanWord(x), k = W.enKey(c.en); if (!c.en || !c.vi) return empty++; if (seen.has(k)) return dup++; seen.add(k); const w = { id: uid(), set: setId, ...c, lv: 0, due: 0, ok: 0, bad: 0, created: Date.now(), last: 0 }; S.words.push(w); added.push(w); });
    if (added.length) { const d = today(); d.add = (d.add || 0) + added.length; }
    W.save(); return { added, dup, empty };
  };
  W.updateWord = (id, patch) => { const w = W.word(id); if (w) { Object.assign(w, W.cleanWord({ ...w, ...patch })); W.save(); } return w; };
  W.delWords = ids => { const s = new Set(ids); const gone = S.words.filter(w => s.has(w.id)); S.words = S.words.filter(w => !s.has(w.id)); W.save(); return gone; };
  W.restoreWords = ws => { S.words.push(...ws.filter(w => W.set(w.set))); W.save(); };
  W.moveWords = (ids, to) => { const s = new Set(ids); let n = 0; S.words.forEach(w => { if (s.has(w.id) && w.set !== to && !W.has(to, w.en)) { w.set = to; n++; } }); W.save(); return n; };

  const POS = { noun: ['n', 'noun', 'danh từ', 'dt'], verb: ['v', 'verb', 'vt', 'vi', 'động từ', 'đt'], adjective: ['adj', 'a', 'adjective', 'tính từ', 'tt'], adverb: ['adv', 'adverb', 'trạng từ', 'phó từ'], preposition: ['prep', 'preposition', 'giới từ'], conjunction: ['conj', 'conjunction', 'liên từ'], pronoun: ['pron', 'pronoun', 'đại từ'], phrase: ['phr', 'phrase', 'idiom', 'cụm từ', 'cụm', 'phr v', 'phrasal verb'], interjection: ['int', 'interjection', 'exclamation', 'thán từ'], determiner: ['det', 'determiner', 'number', 'numeral'] };
  W.POS_VI = { noun: 'danh từ', verb: 'động từ', adjective: 'tính từ', adverb: 'trạng từ', preposition: 'giới từ', conjunction: 'liên từ', pronoun: 'đại từ', phrase: 'cụm từ', interjection: 'thán từ', determiner: 'từ hạn định' };
  W.pos = s => { const k = String(s || '').toLowerCase().replace(/[().]/g, '').trim(); if (!k) return ''; for (const p in POS) if (POS[p].includes(k)) return p; return ''; };

  // ---------- Ôn tập ngắt quãng ----------
  W.steps = () => [0, 1, 3, 7, 14, S.cfg.lv5];
  W.learned = w => w.lv >= 3;
  W.seen = w => w.ok + w.bad > 0 || w.lv > 0;
  W.isDue = w => W.seen(w) && w.due <= Date.now();
  W.setLevel = (w, lv) => { w.lv = lv; const d = W.steps()[lv]; w.due = lv === 5 && !d ? Infinity : midnight(d); if (w.due === Infinity) w.due = 9e15; };
  W.dueWords = () => S.words.filter(W.isDue).sort((a, b) => a.due - b.due);
  W.newWords = () => S.words.filter(w => !W.seen(w));
  const today = () => S.days[W.dayKey()] = S.days[W.dayKey()] || { n: 0, ok: 0, s: 0, c: 0 };
  // Đúng: chỉ lên cấp khi từ mới hoặc đã đến hạn. Sai: xuống 1 cấp, ôn lại ngay.
  // Câu có cả từ và cấu trúc: đúng thì cả hai cùng được tính; sai thì chỉ tính mục đang luyện, vì không biết sai do phần nào.
  W.grade = (w, ok, both = []) => {
    const d = today(); d.n++; if (ok) d.ok++; if (!w) return;
    const main = w.gid ? W.gram(w.gid, true) : W.word(w.id); if (main) bump(main, ok); if (ok) both.forEach(x => bump(x, true));
  };
  const bump = (w, ok) => {
    const wasDue = w.due <= Date.now(); w.last = Date.now();
    if (ok) { w.ok++; if (wasDue) W.setLevel(w, Math.min(5, w.lv + 1)); } else { w.bad++; w.lv = Math.max(0, w.lv - 1); w.due = Date.now(); }
  };
  // ---------- Cấu trúc ngữ pháp: tiến độ và từ luyện cùng. id là mã mục ngữ pháp trong thư viện ----------
  W.gram = (id, make) => { let g = S.grammar.find(x => x.id === id); if (!g && make) S.grammar.push(g = { id, words: [], lv: 0, due: 0, ok: 0, bad: 0, last: 0 }); return g; };
  W.dueGrammar = () => S.grammar.filter(W.isDue).sort((a, b) => a.due - b.due);
  W.grammarOf = wordId => S.grammar.filter(g => g.words.includes(wordId));
  W.linkedWords = id => ((W.gram(id) || {}).words || []).map(W.word).filter(Boolean);
  W.link = (id, wordId, on) => { const g = W.gram(id, true), l = g.words.filter(x => x !== wordId && W.word(x)); if (on && l.length >= 50) return false; g.words = on ? [...l, wordId] : l; W.save(); return true; };
  W.dropGrammar = id => { S.grammar = S.grammar.filter(g => g.id !== id); W.save(); };

  W.countWords = s => (String(s || '').match(/[A-Za-z0-9'’-]+/g) || []).length;
  W.reWord = en => new RegExp('\\b' + String(en).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "[a-z']{0,4}\\b", 'i');
  // Chỗ trống của một câu theo công thức: ưu tiên cụm từ có trong công thức (have, used to, going to…), rồi tới đuôi động từ, từ liên kết, từ dài nhất
  const FORMS = { be: 'am is are was were been being', have: 'has had having', do: 'does did done doing' }, SIGNS = new Set('s v o n c adj adv noun verb subject object ving ved vpp np vp pp v1 v2 v3 v-ing v-ed v-inf inf clause'.split(' '));
  W.grammarGap = (formula, ex, words = []) => {
    const f = W.enKey(formula), lits = new Set((f.match(/[a-z0-9'-]+/g) || []).filter(x => !SIGNS.has(x) && !/^\d+$/.test(x)));
    for (const b in FORMS) if ([b, ...FORMS[b].split(' ')].some(x => lits.has(x))) [b, ...FORMS[b].split(' ')].forEach(x => lits.add(x));
    const is = t => { const k = W.enKey(t), short = /^(.+)'(ve|re|m|ll)$/.exec(k), not = /^(.+)n't$/.exec(k); return lits.has(k) || (k.length > 3 && [k.replace(/(es|ed|ing)$/, ''), k.replace(/[sd]$/, '')].some(x => x.length > 2 && lits.has(x))) || (short && lits.has({ ve: 'have', re: 'be', m: 'be', ll: 'will' }[short[2]])) || (not && lits.has(not[1])); };
    const ts = [...ex.matchAll(/[A-Za-z0-9'’-]*[A-Za-z0-9][A-Za-z0-9'’-]*/g)].map(m => ({ t: m[0], a: m.index, b: m.index + m[0].length })); let best = null, run = null;
    // Các chữ liền nhau trong câu thì gộp thành một chỗ trống, tối đa ba chữ
    ts.forEach(x => { if (!is(x.t)) { run = null; return; } run = run && run.n < 3 && ex.slice(run.b, x.a) === ' ' ? { a: run.a, b: x.b, n: run.n + 1 } : { a: x.a, b: x.b, n: 1 }; if (!best || run.b - run.a > best.b - best.a) best = run; });
    const one = p => { const x = ts.find(p); return x && { a: x.a, b: x.b, n: 1 }; };
    if (!best || best.b - best.a < 2) best = (/\bv-?ing\b/.test(f) && one(x => /[a-z]{2}ing$/i.test(x.t))) || (/\bv(-?ed|2|3|pp)\b/.test(f) && one(x => /[a-z]{2}ed$/i.test(x.t))) || words.map(w => W.reWord(w).exec(ex)).filter(Boolean).map(m => ({ a: m.index, b: m.index + m[0].length, n: 1 }))[0] || (x => x && { a: x.a, b: x.b, n: 1 })([...ts].sort((a, b) => b.t.length - a.t.length)[0]);
    return best ? { text: ex.slice(0, best.a) + Array(best.n).fill('_____').join(' ') + ex.slice(best.b), ans: ex.slice(best.a, best.b) } : null;
  };

  // ---------- Sổ lỗi sai: mỗi câu hỏi một dòng, sai lại thì đếm thêm ----------
  const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const ch of s) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  const NOTED = ['mean', 'word', 'ctx', 'gap', 'typeEn', 'typeVi', 'listen', 'order', 'trans'], SENT = ['ctx', 'gap', 'order', 'trans'];
  W.noteAnswer = (w, kind, ok, said, gap) => {
    if (!NOTED.includes(kind)) return; const sent = SENT.includes(kind), ref = w.gid || W.enKey(w.en), id = 'm' + hash([kind, ref, sent ? w.ex : ''].join('|')), old = S.mistakes.find(m => m.id === id);
    if (ok) { if (old && !old.done) old.done = Date.now(); return; }
    const ans = kind === 'gap' ? gap.ans : kind === 'order' || kind === 'trans' ? w.ex : kind === 'mean' || kind === 'typeVi' ? w.vi : w.en;
    const m = W.tidyMistake({ id, kind, word: w.gid ? '' : w.id && W.word(w.id) ? w.id : '', gram: w.gid || '', en: w.en, vi: w.vi, formula: w.formula, ex: sent ? w.ex : '', exVi: sent ? w.exVi : '', gap: gap ? gap.text : '', ans, said: said || '', n: (old ? old.n : 0) + 1, last: Date.now(), done: 0 });
    if (old) Object.assign(old, m); else S.mistakes.push(m);
    // Giữ 300 câu: bỏ câu đã sửa được trước, rồi tới câu cũ nhất
    if (S.mistakes.length > 300) { const l = [...S.mistakes].sort((a, b) => !a.done - !b.done || a.last - b.last), drop = new Set(l.slice(0, S.mistakes.length - 300)); S.mistakes = S.mistakes.filter(x => !drop.has(x)); }
  };
  // ---------- Xu ----------
  const CAP = 400;
  W.coinFor = (hints, streak) => [10, 8, 6, 3][Math.min(3, hints)] + (streak >= 10 ? 8 : streak >= 5 ? 5 : streak >= 3 ? 2 : 0);
  W.earn = n => { const d = today(), k = Math.max(0, Math.min(n, CAP - d.c)); d.c += k; S.coins += k; return k; };
  W.capped = () => today().c >= CAP;
  W.closeSession = r => { const d = today(); d.s++; S.history.unshift({ t: Date.now(), ...r }); S.history.length = Math.min(S.history.length, 200); W.save(); };
  // ---------- Chuỗi ngày ----------
  const live = k => S.days[k] && (S.days[k].s > 0 || S.days[k].f);
  W.streak = () => { const d = new Date(); let n = 0; if (!live(W.dayKey(d))) d.setDate(d.getDate() - 1); while (live(W.dayKey(d))) { if (S.days[W.dayKey(d)].s > 0) n++; d.setDate(d.getDate() - 1); } return n; };
  W.studiedToday = () => !!(S.days[W.dayKey()] && S.days[W.dayKey()].s);
  // Nghỉ một ngày mà có đồ đóng băng thì tự dùng
  W.useFreeze = () => {
    const d = new Date(), gap = []; d.setDate(d.getDate() - 1);
    while (!live(W.dayKey(d)) && gap.length <= S.freeze) { gap.push(W.dayKey(d)); d.setDate(d.getDate() - 1); }
    if (!gap.length || gap.length > S.freeze || !live(W.dayKey(d))) return 0;
    gap.forEach(k => { S.days[k] = { n: 0, ok: 0, s: 0, c: 0, ...S.days[k], f: 1 }; }); S.freeze -= gap.length; W.save(); return gap.length;
  };
  W.today = () => S.days[W.dayKey()] || { n: 0, ok: 0, s: 0, c: 0, add: 0 };

  // ---------- Từ điển trong máy ----------
  const dict = new Map();
  TOPICS.forEach(t => t.words.forEach(w => { const k = W.enKey(w.en); if (!dict.has(k)) dict.set(k, w); }));
  if (typeof CATS !== 'undefined') Object.values(CATS).forEach(c => { if (/^(A1|A2)$/.test(c.cefr) && !['in', 'on', 'at', 'past'].includes(c.id)) c.words.forEach(w => { const k = W.enKey(w.en); if (!dict.has(k)) dict.set(k, { en: w.en, vi: w.vi, ipa: '', pos: '', ex: '', exVi: '', pic: '' }); }); });
  if (typeof QUIZ_WORDS !== 'undefined') Object.values(QUIZ_WORDS).forEach(l => l.forEach(w => { const k = W.enKey(w.en), o = dict.get(k); if (o) { if (!o.pic) o.pic = w.pic; } else dict.set(k, { en: w.en, vi: w.vi, ipa: '', pos: '', ex: '', exVi: '', pic: w.pic }); }));
  W.dict = dict; const keys = [...dict.keys()].sort();
  W.suggest = (q, n = 6) => { const k = W.enKey(q); if (!k) return []; return keys.filter(x => x.startsWith(k)).slice(0, n).map(x => dict.get(x)); };
  // Đưa dạng chia về từ gốc nếu từ gốc có trong từ điển trong máy
  const IRR = { went: 'go', gone: 'go', ate: 'eat', eaten: 'eat', saw: 'see', seen: 'see', bought: 'buy', wrote: 'write', written: 'write', slept: 'sleep', drank: 'drink', ran: 'run', left: 'leave', sold: 'sell', sent: 'send', spent: 'spend', lent: 'lend', grew: 'grow', grown: 'grow', spoke: 'speak', spoken: 'speak', wore: 'wear', children: 'child', feet: 'foot', teeth: 'tooth', mice: 'mouse', leaves: 'leaf', wives: 'wife', learnt: 'learn' };
  W.base = s => {
    const k = W.enKey(s); if (dict.has(k)) return k; if (IRR[k]) return IRR[k];
    const c = [k.replace(/'s$/, ''), k.replace(/ies$/, 'y'), k.replace(/s$/, ''), k.replace(/es$/, ''), k.replace(/ied$/, 'y'), k.replace(/ed$/, ''), k.replace(/d$/, ''), k.replace(/ing$/, ''), k.replace(/ing$/, 'e'), k.replace(/(.)\1(ed|ing)$/, '$1'), k.replace(/ly$/, '')];
    return c.find(x => x !== k && x.length > 2 && dict.has(x)) || k.replace(/'s$/, '');
  };

  // ---------- Tra trên mạng (tắt được trong Cài đặt) ----------
  const get = async url => { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); try { const r = await fetch(url, { signal: c.signal, referrerPolicy: 'no-referrer' }); if (r.status === 404) return null; if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } };
  // Trả về bản dịch và vài nghĩa khác của cùng từ đó
  const ask = async (text, from = 'en', to = 'vi') => {
    const d = await get(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 450))}&langpair=${from}%7C${to}`);
    if (!d || +d.responseStatus !== 200 || d.quotaFinished) throw new Error('quota');
    const box = document.createElement('textarea'), clean = s => { box.innerHTML = s || ''; const v = box.value.trim(); return W.enKey(v) === W.enKey(text) ? '' : v; };
    const seen = new Set(), alts = []; (d.matches || []).filter(m => W.plain(m.segment) === W.plain(text)).forEach(m => clean(m.translation).toLowerCase().split(/[;,]/).forEach(p => { const v = p.replace(/[.。]$/, '').trim(), k = W.enKey(v); if (/\p{L}{2}/u.test(v) && v.length <= 30 && !seen.has(k)) { seen.add(k); alts.push(v); } }));
    return { v: clean(d.responseData.translatedText), alts: alts.slice(0, 6) };
  };
  W.translate = async (...a) => (await ask(...a)).v;
  // Từ điển của Lingozi (Langle, Scandict): nghĩa ngắn, loại từ, phiên âm, câu ví dụ có dịch
  // Người học khác đã lưu gì cho từ này; chỉ hỏi phần mà các từ điển không có
  W.shared = async (en, r) => {
    const vi = !r.vi || r.mt || r.ai === 'vi', ex = !r.ex; if ((!vi && !ex) || !S.cfg.online || !navigator.onLine) return { vi: [], ex: [] };
    const d = await get('/api/study/shared?' + new URLSearchParams({ term: W.enKey(en) })).catch(() => null) || {};
    return { vi: vi ? d.meanings || [] : [], ex: ex ? d.examples || [] : [] };
  };
  const POS_OLD = { 'Danh từ': 'noun', 'Động từ': 'verb', 'Tính từ': 'adjective', 'Trạng từ': 'adverb', 'Giới từ': 'preposition', 'Liên từ': 'conjunction', 'Thán từ': 'interjection', 'Cụm từ': 'phrase' };
  const lingozi = async k => {
    const d = await get('/api/library/suggestions?' + new URLSearchParams({ kind: 'word', term: k })), l = ((d && d.meanings) || []).filter(m => m.source !== 'own'), e = ((d && d.examples) || []).find(x => x.translation && x.text.length < 160);
    const gb = (d && d.ipa && d.ipa.value) || '', us = (d && d.americanIpa) || '', m = l[0] || { text: '' };
    return l.length || gb || us || (d && d.aiEnabled) ? { vi: m.text, pos: POS_OLD[m.partOfSpeech] || '', alts: [...new Set(l.map(m => m.text))].slice(0, 6), gb, us, ex: e ? e.text : '', exVi: e ? e.translation : '', canAi: !!(d && d.aiEnabled) } : null;
  };
  // Nghĩa, loại từ, phiên âm và ví dụ do AI soạn trên máy chủ. Hết lượt trong ngày thì thôi hỏi một lúc.
  let aiAfter = 0;
  const askAi = async k => {
    if (Date.now() < aiAfter) return null;
    const r = await W.api('/api/library/suggestions/ai', 'POST', { term: k }); if (r.status === 429) aiAfter = Date.now() + 6e5;
    return r.ok ? r.data : null;
  };
  // Trả về {en, ipa, pos, vi, ex, exVi, pic, from, fail, other, mt, ai}; mt = không từ điển nào có nghĩa, chỉ có máy dịch; ai = 'vi' khi nghĩa do AI soạn, 'ex' khi chỉ ví dụ.
  // Lấy trong máy trước, thiếu mới hỏi mạng.
  // Phiên âm theo giọng trong Cài đặt; other = không có đúng giọng đó nên dùng tạm bản khác. Kho trong máy ghi giọng Anh Mỹ.
  W.lookup = async (en, wantEx = true) => {
    const k = W.enKey(en); if (!k) return null;
    const uk = S.cfg.accent === 'en-GB', ck = uk ? k + '|gb' : k, loc = dict.get(k), whole = !!(loc && loc.ipa && loc.ex), out = { en: String(en).trim(), ipa: '', pos: '', vi: '', ex: '', exVi: '', pic: '', ...(loc || {}), from: loc ? 'local' : '' }; out.en = String(en).trim();
    if (whole && !uk) return out; out.from = '';
    const us = uk ? out.ipa : ''; if (uk) out.ipa = '';
    const done = () => { if (!out.ipa && us) { out.ipa = us; out.other = true; } if (whole) { out.from = 'local'; delete out.fail; } return out; };
    if (S.cache[ck]) { const c = S.cache[ck]; for (const f in c) if (!out[f]) out[f] = c[f]; out.from = 'net'; return done(); }
    if (!S.cfg.online || !navigator.onLine) { out.fail = 'off'; return done(); }
    // Hỏi từ điển của Lingozi trước; thiếu nghĩa hoặc ví dụ thì nhờ AI; AI cũng không có nghĩa mới nhờ MyMemory dịch máy
    const own = lingozi(k).catch(() => null), written = own.then(o => o && o.canAi && ((!out.vi && !o.vi) || (wantEx && !out.ex && !o.ex)) ? askAi(k) : null).catch(() => null), jobs = await Promise.allSettled([get('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(k)), Promise.all([own, written]).then(([o, a]) => out.vi || (o && o.vi) || a ? null : ask(k))]), L = await own, A = await written;
    if (L) { if (!out.vi && L.vi) { out.vi = L.vi; out.pos = out.pos || L.pos; out.alts = L.alts; } if (!out.ex && wantEx && L.ex) { out.ex = L.ex; out.exVi = L.exVi; } }
    if (A) { if (!out.vi) { out.vi = A.meaning; out.pos = out.pos || A.partOfSpeech; out.ai = 'vi'; } if (!out.ex && wantEx && A.example) { out.ex = A.example; out.exVi = A.exampleTranslation; out.ai = out.ai || 'ex'; } }
    const d = jobs[0].status === 'fulfilled' && Array.isArray(jobs[0].value) ? jobs[0].value : null;
    if (!out.ipa) {
      // dictionaryapi.dev chỉ cho biết giọng qua tên file âm thanh; từ điển của Lingozi ghi rõ từng giọng
      const ph = (d || []).flatMap(e => e.phonetics || []).filter(p => p.text), of = p => ((p.audio || '').match(/-(us|uk|au)\./) || [])[1], by = a => (ph.find(p => of(p) === a) || {}).text;
      const plain = by(undefined) || (d && d[0] && d[0].phonetic), gb = by('uk') || (L && L.gb) || (A && A.britishIpa), am = by('us') || (L && L.us) || (A && A.americanIpa), right = uk ? gb : am || plain;
      const v = right || (us ? '' : uk ? am || plain || by('au') : gb || by('au'));
      if (v) { out.ipa = W.cleanWord({ ipa: v.replace(/ɹ/g, 'r') }).ipa; if (!right) out.other = true; }
    }
    if (d) {
      // Loại từ hay dùng nhất: nhiều nghĩa và nhiều câu ví dụ nhất
      const by = {}; d.flatMap(e => e.meanings || []).forEach(m => { const x = by[m.partOfSpeech] = by[m.partOfSpeech] || { partOfSpeech: m.partOfSpeech, n: 0, definitions: [] }; x.definitions.push(...m.definitions); x.n += m.definitions.reduce((a, y) => a + (y.example ? 3 : 1), 0); });
      const ms = Object.values(by).sort((a, b) => b.n - a.n);
      if (!out.pos) out.pos = W.pos(ms[0] && ms[0].partOfSpeech);
      const word = new RegExp('\\b' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\w*\\b', 'i');
      if (!out.ex && wantEx) out.ex = (ms.flatMap(m => m.definitions.map(x => x.example)).filter(x => x && x.length > 14 && x.length < 100 && !/;/.test(x) && word.test(x))[0]) || '';
    }
    if (jobs[1].status === 'rejected') out.fail = 'net'; else if (jobs[1].value) { out.mt = !!jobs[1].value.v; out.vi = jobs[1].value.v.replace(/[.。]$/, '').toLowerCase(); out.alts = jobs[1].value.alts; }
    if (jobs[0].status === 'rejected' && !A && !(L && (L.vi || L.gb || L.us))) out.fail = 'net';
    if (out.ex && !out.exVi) { try { out.exVi = await W.translate(out.ex); } catch (e) { /* câu dịch có thể tự gõ */ } }
    if (!d && !out.vi && !out.fail) out.fail = 'none';
    if (!out.from && (out.vi || out.ipa)) out.from = 'net';
    done();
    if (!out.fail && out.vi && !(whole && jobs[0].status === 'rejected')) { S.cache[ck] = { ipa: out.ipa, pos: out.pos, vi: out.vi, ex: out.ex, exVi: out.exVi, alts: out.alts, other: out.other, mt: out.mt, ai: out.ai }; const ks = Object.keys(S.cache); if (ks.length > 400) ks.slice(0, 100).forEach(x => delete S.cache[x]); W.save(); }
    return out;
  };
}
