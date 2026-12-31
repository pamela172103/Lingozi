// Lưu lên máy chủ: mọi thay đổi trong W.S được gửi tới tài khoản Lingozi (MongoDB). Trình duyệt không giữ bản lưu riêng,
// chỉ giữ tạm danh sách chờ duyệt và kết quả tra từ trong phiên của tab (sessionStorage).
{
  const TMP = 'lingozi_tab', BACK = 'lingozi_back', LOCAL = ['drafts', 'cache', 'sets', 'words', 'grammar', 'mistakes'], LISTS = ['grammar', 'mistakes'];
  const MAX = 1000, SMALL = 60000, WAIT = 900;
  const copy = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v), byId = l => new Map(l.map(x => [x.id, x]));

  // ---------- Gộp khi hai máy cùng sửa: base là bản chung cuối cùng, mine là bản ở đây, theirs là bản trên máy chủ ----------
  const ADD = new Set(['coins', 'freeze', 'n', 'ok', 's', 'c', 'add', 'bad']); // số đếm thì cộng phần tăng của cả hai
  const JOIN = new Set(['folders', 'owned', 'tiles', 'bubbles', 'burger', 'liar', 'quiz', 'spell']); // danh sách đã mua, level đã qua
  const merge = W.merge = (base, mine, theirs, key = '') => {
    if (same(mine, base)) return theirs; if (same(theirs, base) || same(mine, theirs)) return mine;
    if (key === 'history') { const old = new Set((base || []).map(h => h.t)); return [...(mine || []).filter(h => !old.has(h.t)), ...(theirs || [])].sort((a, b) => b.t - a.t).slice(0, 200); }
    if (JOIN.has(key) && Array.isArray(mine) && Array.isArray(theirs)) return [...new Set([...theirs, ...mine])];
    if (ADD.has(key) && typeof mine === 'number' && typeof theirs === 'number') return Math.max(0, theirs + mine - (base || 0));
    if (isObj(mine) && isObj(theirs)) { const o = {}, b = isObj(base) ? base : {}; for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) { const v = merge(b[k], mine[k], theirs[k], k); if (v !== undefined) o[k] = v; } return o; }
    return mine;
  };
  const mergeList = (base, mine, theirs) => {
    const b = byId(base), m = byId(mine), out = theirs.filter(t => m.has(t.id) || !b.has(t.id)).map(t => m.has(t.id) ? merge(b.get(t.id), m.get(t.id), t) : t), has = byId(out);
    mine.forEach(x => { if (!has.has(x.id) && !b.has(x.id)) out.push(x); }); return out;
  };
  W.mergeAll = (base, mine, theirs) => {
    const sets = mergeList(base.sets, mine.sets, theirs.sets), ids = byId(sets);
    return { profile: merge(base.profile, mine.profile, theirs.profile), sets, words: mergeList(base.words, mine.words, theirs.words).filter(w => ids.has(w.set)), ...Object.fromEntries(LISTS.map(k => [k, mergeList(base[k] || [], mine[k] || [], theirs[k] || [])])) };
  };

  // ---------- Phần thay đổi so với bản đã lưu ----------
  const part = () => { const p = {}; for (const k in W.S) if (!LOCAL.includes(k)) p[k] = W.S[k]; return p; };
  // Cắt theo giới hạn của máy chủ ngay ở đây, để một mục quá dài không chặn việc lưu các mục khác
  const plain = () => copy({ profile: part(), sets: W.S.sets.map(W.tidySet), words: W.S.words.map(W.tidyWord), grammar: W.S.grammar.map(W.tidyGram), mistakes: W.S.mistakes.map(W.tidyMistake) });
  W.changes = (base, now) => {
    const diff = (a, b) => { const o = byId(a), n = byId(b); return [b.filter(x => !same(x, o.get(x.id))), a.filter(x => !n.has(x.id)).map(x => x.id)]; };
    const [sets, removedSets] = diff(base.sets, now.sets), [words, removedWords] = diff(base.words, now.words), out = {};
    if (!same(base.profile, now.profile)) out.profile = now.profile;
    if (sets.length) out.sets = sets; if (removedSets.length) out.removedSets = removedSets; if (removedWords.length) out.removedWords = removedWords;
    if (words.length) out.words = words.slice(0, MAX); // nhiều hơn thì gửi tiếp ở lượt sau
    for (const k of LISTS) { const [up, gone] = diff(base[k] || [], now[k] || []), cap = 'removed' + k[0].toUpperCase() + k.slice(1); if (up.length) out[k] = up.slice(0, MAX); if (gone.length) out[cap] = gone; }
    return Object.keys(out).length ? out : null;
  };
  // Bản đã lưu sau khi máy chủ nhận phần thay đổi
  const applied = (base, c) => {
    const put = (l, up = [], gone = []) => { const g = new Set(gone), u = byId(up), o = l.filter(x => !g.has(x.id)).map(x => { const n = u.get(x.id); u.delete(x.id); return n || x; }); return [...o, ...u.values()]; };
    const gone = new Set(c.removedSets || []); return { profile: c.profile || base.profile, sets: put(base.sets, c.sets, c.removedSets), words: put(base.words.filter(w => !gone.has(w.set)), c.words, c.removedWords), grammar: put(base.grammar, c.grammar, c.removedGrammar), mistakes: put(base.mistakes, c.mistakes, c.removedMistakes) };
  };

  // ---------- Gọi máy chủ ----------
  const cookie = () => { const m = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/); return m ? decodeURIComponent(m[1]) : ''; };
  let account = '', email = '', version = 0, base = null, pending = null, busy = false, timer = 0, fails = 0, stuck = false, lost = false, checked = 0;
  // Mã chống giả mạo gắn với tài khoản, nên hết hạn hoặc vừa đăng nhập thì lấy lại một lần
  const send = async (url, method, body, opt = {}) => {
    for (const again of [false, true]) {
      if (again || !cookie()) await fetch('/api/auth/antiforgery', { credentials: 'same-origin', cache: 'no-store' });
      const r = await fetch(url, { method, credentials: 'same-origin', headers: { 'X-XSRF-TOKEN': cookie(), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, body, ...opt });
      if (r.status !== 400 || again) return r; const p = await r.clone().json().catch(() => ({})); if (p.code !== 'ERR-AUTH-400-05') return r;
    }
  };
  // Dùng chung cho trang ngữ pháp: trả về {ok, status, data}; status 0 là mất kết nối
  W.api = async (url, method = 'GET', body) => {
    try { const r = method === 'GET' ? await fetch(url, { credentials: 'same-origin', cache: 'no-store' }) : await send(url, method, body === undefined ? undefined : JSON.stringify(body)); const data = r.status === 204 ? null : await r.json().catch(() => null); if (r.status === 401 && !(data && data.code === 'ERR-AUTH-401-03')) signedOut(); return { ok: r.ok, status: r.status, data }; }
    catch (e) { return { ok: false, status: 0, data: null }; }
  };
  // Máy chủ API miễn phí ngủ khi vắng khách, chỉ trình duyệt gọi thẳng mới đánh thức được (ADR 0001)
  const wake = () => { if (window.LINGOZI_WAKE_URL) fetch(window.LINGOZI_WAKE_URL, { credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' }).catch(() => {}); };
  const asleep = s => s === 0 || s === 502 || s === 503 || s === 504;
  const toLogin = () => { try { sessionStorage.setItem(BACK, location.hash); } catch (e) { /* về trang chủ */ } location.replace('/auth/login'); };
  const signedOut = () => {
    if (!base) return; if (!dirty()) return toLogin(); if (lost) return; lost = true; banner();
  };

  // ---------- Dòng báo trạng thái lưu ----------
  const banner = () => {
    const b = document.getElementById('w-save'), H = W.H; b.hidden = !(lost || stuck || fails > 1); if (b.hidden) return;
    W.put(b, lost ? H`<span>Phiên đăng nhập đã hết. Thay đổi mới chưa được lưu.</span><a class="btn small" href="/auth/login" target="_blank" rel="opener">Đăng nhập lại</a><button class="btn small" data-retry>Lưu lại</button>` : stuck ? H`<span>${stuck}</span><button class="btn small" data-retry>Thử lại</button>` : H`<span>Chưa lưu được lên máy chủ. Đang thử lại, bạn đừng đóng trang này.</span><button class="btn small" data-retry>Thử ngay</button>`);
    b.querySelector('[data-retry]').onclick = () => { lost = false; stuck = false; fails = 0; flush(); };
  };

  const dirty = () => !!base && (!!pending || !!W.changes(base, plain()));
  const later = ms => { clearTimeout(timer); timer = setTimeout(flush, ms); };
  const keepTab = () => { try { sessionStorage.setItem(TMP, JSON.stringify({ account, drafts: W.S.drafts, cache: W.S.cache })); } catch (e) { /* chỉ là phần nhớ tạm */ } };
  // W.save gọi hàm này sau mỗi thay đổi
  W.changed = () => { if (!base) return; keepTab(); if (lost) return; stuck = false; later(fails ? 5000 : WAIT); };

  const adopt = d => { base = copy({ profile: d.profile, sets: d.sets, words: d.words, grammar: d.grammar, mistakes: d.mistakes }); version = d.version; };
  const fetchAll = since => fetch('/api/study' + (since ? '?since=' + since : ''), { credentials: 'same-origin', cache: 'no-store' });
  const read = d => ({ version: d.version, sets: d.sets.map(W.tidySet), words: d.words.map(W.tidyWord), grammar: (d.grammar || []).map(W.tidyGram), mistakes: (d.mistakes || []).map(W.tidyMistake), profile: d.profile });
  // Lấy bản mới trên máy chủ rồi ghép thay đổi chưa lưu ở đây lên trên
  const rebase = d => { d = read(d); if (!d.profile) d.profile = base.profile; const next = W.mergeAll(base, plain(), d); adopt(d); W.adopt(next); W.look(); if (!/^#\/(them|duyet|nguphap)/.test(location.hash) && !document.getElementById('w-dlg').open) W.refresh(); };

  async function flush() {
    clearTimeout(timer); if (busy || !base || lost || stuck) return; busy = true; let status = 200;
    try {
      for (let clash = 0; clash < 5;) {
        if (!pending) { const c = W.changes(base, copy(plain())); if (!c) break; pending = { requestId: crypto.randomUUID(), account, baseVersion: version, ...c }; }
        const body = JSON.stringify(pending), r = await send('/api/study/changes', 'POST', body, { keepalive: new Blob([body]).size < SMALL }); status = r.status;
        if (r.ok) { const d = await r.json(); base = copy(applied(base, pending)); version = d.version; pending = null; checked = Date.now(); continue; }
        if (status === 409) { pending = null; clash++; const l = await fetchAll(); status = l.status; if (!l.ok) break; rebase(await l.json()); continue; }
        break;
      }
    } catch (e) { status = 0; }
    busy = false;
    if (status === 200) { fails = 0; banner(); return; }
    if (status === 401) { lost = true; banner(); return; }
    if (status === 403) { stuck = 'Trình duyệt này vừa đăng nhập tài khoản khác. Tải lại trang để tiếp tục.'; pending = null; banner(); return; }
    if (status === 400 || status === 413 || status === 422) { pending = null; stuck = status === 422 ? 'Tài khoản đã đủ 10.000 từ, 500 bộ hoặc 1.000 lỗi trong sổ. Hãy xóa bớt rồi lưu lại.' : 'Có dữ liệu máy chủ không nhận nên thay đổi mới chưa được lưu.'; banner(); return; }
    fails++; if (asleep(status)) wake(); banner(); later(Math.min(30000, 2000 * 2 ** Math.min(fails, 4)));
  }
  W.flush = flush;

  // Quay lại tab: lấy phần máy khác vừa lưu, và kiểm tra còn đăng nhập
  const recheck = async () => {
    if (!base || busy) return; if (lost) { lost = false; banner(); } if (dirty()) return flush(); if (Date.now() - checked < 20000) return; checked = Date.now();
    try { const r = await fetchAll(version); if (r.status === 401) return toLogin(); if (r.status !== 200) return; const d = await r.json(); if (d.account !== account) return location.reload(); if (!busy && d.version > version) rebase(d); } catch (e) { /* lần sau thử lại */ }
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') recheck(); else flush(); });
  addEventListener('pageshow', e => { if (e.persisted) { checked = 0; recheck(); } }); addEventListener('online', () => { if (dirty()) { fails = 0; flush(); } });
  addEventListener('beforeunload', e => { if (!dirty()) return; if (!busy && !fails && !lost && !stuck) { flush(); const c = pending && JSON.stringify(pending).length * 3 < SMALL; if (c) return; } e.preventDefault(); e.returnValue = ''; });

  // ---------- Mở trang: tải dữ liệu của tài khoản, chờ nếu máy chủ đang khởi động ----------
  W.boot = async () => {
    const main = document.getElementById('w-main'), t0 = Date.now(), H = W.H; let shown = 0;
    const show = (t, sub, btn) => { W.put(main, H`<section class="page loadbox" role="status"><h1>${t}</h1><p>${sub}</p>${btn ? H`<div class="btns"><button class="btn main" id="rl">Thử lại</button></div>` : ''}</section>`); if (btn) main.querySelector('#rl').onclick = () => location.reload(); };
    show('Đang tải dữ liệu…', '');
    if (!cookie()) fetch('/api/auth/antiforgery', { credentials: 'same-origin', cache: 'no-store' }).catch(() => {}); // có sẵn mã để lưu kịp khi đóng trang
    for (; ;) {
      let r = null; try { r = await fetchAll(); } catch (e) { /* mất kết nối */ }
      if (r && r.status === 401) { toLogin(); return false; }
      if (r && r.ok) {
        const d = await r.json(); account = d.account; email = d.email || ''; W.adopt({ ...read(d) }); adopt({ ...read(d), profile: d.profile ? copy(part()) : {} });
        try { const t = JSON.parse(sessionStorage.getItem(TMP) || 'null'); if (t && t.account === account) { W.S.drafts = t.drafts || null; W.S.cache = t.cache || {}; } const b = sessionStorage.getItem(BACK); sessionStorage.removeItem(BACK); if (b && !location.hash) history.replaceState(null, '', '/' + b); } catch (e) { /* không có phần nhớ tạm */ }
        checked = Date.now(); if (dirty()) later(WAIT); return true;
      }
      const s = r ? r.status : 0; if (!asleep(s) || Date.now() - t0 > 120000) { show('Không tải được dữ liệu', 'Hãy kiểm tra mạng rồi thử lại. Dữ liệu của bạn vẫn nằm trên máy chủ.', true); return false; }
      wake(); if (!shown++) show('Máy chủ đang khởi động…', 'Lần mở đầu sau một lúc vắng có thể mất khoảng một phút.'); await new Promise(f => setTimeout(f, 3000));
    }
  };
  W.email = () => email;
  W.logout = async () => {
    if (dirty()) { pending || (stuck = false); await flush(); }
    const out = async () => { const r = await W.api('/api/auth/logout', 'POST'); if (!r.ok && r.status !== 401) return W.note('Chưa đăng xuất được. Hãy thử lại.', 'no'); base = null; try { sessionStorage.clear(); } catch (e) { /* bỏ qua */ } location.replace('/auth/login'); };
    if (dirty()) W.ask('Đăng xuất khi chưa lưu xong?', 'Có thay đổi chưa lên được máy chủ và sẽ mất nếu bạn đăng xuất bây giờ.', 'Vẫn đăng xuất', out); else out();
  };
  // Đặt hoặc đổi mật khẩu. Các thiết bị khác bị đăng xuất, tab này vẫn giữ phiên.
  W.password = async () => {
    const H = W.H, me = await W.api('/api/auth/me'); if (!me.ok) return me.status === 401 || W.note('Chưa kết nối được máy chủ. Hãy thử lại.', 'no');
    const has = me.data.hasPassword, box = (id, label, auto) => H`<label class="fld" for="${id}"><span>${label}</span><input id="${id}" type="password" maxlength="128" autocomplete="${auto}" required></label>`;
    W.dialog(has ? 'Đổi mật khẩu' : 'Đặt mật khẩu', H`<form id="pf" novalidate><input class="vh" type="email" autocomplete="username" value="${email}" tabindex="-1" aria-hidden="true" readonly>${has ? box('p0', 'Mật khẩu hiện tại', 'current-password') : ''}${box('p1', 'Mật khẩu mới, ít nhất 8 ký tự', 'new-password')}${box('p2', 'Nhập lại mật khẩu mới', 'new-password')}<p class="err" id="pe" role="alert"></p><p class="hint">Các máy khác đang đăng nhập tài khoản này sẽ phải đăng nhập lại.</p><button class="btn main wide">Lưu mật khẩu</button></form>`, d => {
      const v = id => d.querySelector(id).value, fail = (t, id) => { d.querySelector('#pe').textContent = t; if (id) d.querySelector(id).focus(); };
      d.querySelector('#pf').onsubmit = async e => {
        e.preventDefault(); const b = d.querySelector('#pf button'); if (b.disabled) return; fail('');
        if (has && !v('#p0')) return fail('Vui lòng nhập mật khẩu hiện tại.', '#p0'); if (v('#p1').length < 8 || !v('#p1').trim()) return fail('Mật khẩu mới cần ít nhất 8 ký tự.', '#p1'); if (v('#p1') !== v('#p2')) return fail('Hai mật khẩu mới chưa giống nhau.', '#p2');
        b.disabled = true; const r = await W.api('/api/auth/password', 'POST', { currentPassword: has ? v('#p0') : null, newPassword: v('#p1') }); b.disabled = false;
        if (r.ok) { d.close(); return W.note('Đã lưu mật khẩu', 'yes'); }
        const c = (r.data || {}).code; fail(c === 'ERR-AUTH-401-03' ? 'Mật khẩu hiện tại không đúng.' : c === 'ERR-AUTH-400-06' ? 'Mật khẩu mới quá dễ đoán. Hãy chọn mật khẩu khác.' : c === 'ERR-AUTH-403-03' ? 'Bạn đã nhập sai nhiều lần. Hãy thử lại sau 15 phút.' : r.status === 429 ? 'Bạn thao tác quá nhanh. Hãy đợi vài phút.' : r.status === 401 ? 'Phiên đăng nhập đã hết. Hãy tải lại trang.' : 'Chưa lưu được. Hãy thử lại.', c === 'ERR-AUTH-401-03' ? '#p0' : c === 'ERR-AUTH-400-06' ? '#p1' : '');
      };
    });
  };
}
