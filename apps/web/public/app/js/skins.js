// Hình cho Bắn chữ (4 chủ đề) và Đấu với máy (5 nhân vật, 5 vũ khí, 5 sân). Tự vẽ bằng SVG.
{
  const I = '#2d1b3d', H = W.H, svg = (vb, s, c = '') => H([`<svg viewBox="${vb}" class="${c}" aria-hidden="true">${s}</svg>`]);
  W.SKY = {
    rock: { n: 'Thiên thạch', msg: 'Gõ từ tiếng Anh của nghĩa đang rơi',
      mon: '<path d="M22 20L6 2M34 16L28 0M46 22L56 6" stroke="#ff9d4d" stroke-width="7" stroke-linecap="round"/><path d="M12 34L22 18l20-2 12 14-4 20-20 8-16-8z" fill="#c77b4a"/><circle cx="26" cy="32" r="5" fill="#8f4e29"/><circle cx="40" cy="42" r="4" fill="#8f4e29"/>',
      ship: '<path d="M30 4c9 9 12 22 12 34H18C18 26 21 13 30 4z" fill="#fffaf0"/><circle cx="30" cy="24" r="5" fill="#58b7e6"/><path d="M18 30L6 46l12-4zM42 30l12 16-12-4z" fill="#e8385a"/><path d="M24 40h12l-6 16z" fill="#f6b52e"/>' },
    hen: { n: 'Gà không gian', msg: 'Gõ đúng từ để ném ngô cho gà',
      mon: '<path d="M14 34L2 22l4 22zM46 34l12-12-4 22z" fill="#e8dcc0"/><ellipse cx="30" cy="36" rx="19" ry="20" fill="#fff"/><path d="M22 14q0-9 5-5 3-8 6 0 6-4 5 5z" fill="#e8385a"/><circle cx="23" cy="26" r="3" fill="#2d1b3d"/><circle cx="37" cy="26" r="3" fill="#2d1b3d"/><path d="M25 31h10l-5 8z" fill="#f6a01e"/><path d="M22 56v6M38 56v6" stroke="#f6a01e" stroke-width="4"/>',
      ship: '<path d="M8 34h44l-6 20H14z" fill="#a5652f"/><path d="M8 34h44v7H8z" fill="#7c4519"/><rect x="24" y="8" width="12" height="28" rx="6" fill="#ffcf33"/><path d="M24 20L14 34M36 20l10 14" stroke="#4cb96b" stroke-width="6" stroke-linecap="round"/>' },
    alien: { n: 'Người ngoài hành tinh', msg: 'Gõ đúng từ để đuổi đĩa bay',
      mon: '<path d="M16 28a14 16 0 0 1 28 0z" fill="#b8f5ff"/><circle cx="30" cy="22" r="8" fill="#6ddc7a"/><circle cx="27" cy="21" r="2.5" fill="#2d1b3d"/><circle cx="33" cy="21" r="2.5" fill="#2d1b3d"/><ellipse cx="30" cy="34" rx="28" ry="11" fill="#9a8be0"/><ellipse cx="30" cy="31" rx="28" ry="8" fill="#c3b8f7"/><circle cx="14" cy="38" r="3" fill="#ffd34d"/><circle cx="30" cy="42" r="3" fill="#ffd34d"/><circle cx="46" cy="38" r="3" fill="#ffd34d"/>',
      ship: '<path d="M27 6h6v26h-6z" fill="#8ff0b4"/><path d="M14 32a16 14 0 0 1 32 0z" fill="#d8cde8"/><rect x="6" y="32" width="48" height="13" rx="6" fill="#7a6ba8"/><circle cx="16" cy="49" r="6" fill="#2d1b3d"/><circle cx="30" cy="49" r="6" fill="#2d1b3d"/><circle cx="44" cy="49" r="6" fill="#2d1b3d"/>' },
    fish: { n: 'Đàn cá', msg: 'Gõ đúng từ để thả mồi cho cá',
      mon: '<path d="M44 34l15-13v26z" fill="#e9762b"/><path d="M22 18q12-12 18 2z" fill="#e9762b"/><ellipse cx="27" cy="34" rx="24" ry="16" fill="#ff9d4d"/><path d="M29 19q9 15 0 30h8q9-15 0-30z" fill="#fff"/><circle cx="14" cy="30" r="5" fill="#fff"/><circle cx="13" cy="30" r="2.500" fill="#2d1b3d"/>',
      ship: '<path d="M30 14V5h9" stroke="#2d1b3d" stroke-width="4" fill="none"/><rect x="22" y="13" width="16" height="14" rx="4" fill="#d98f12"/><rect x="4" y="24" width="52" height="27" rx="13" fill="#ffcf33"/><circle cx="19" cy="37" r="6" fill="#b8f5ff"/><circle cx="37" cy="37" r="6" fill="#b8f5ff"/>' },
  };
  for (const k in W.SKY) { const s = W.SKY[k]; s.mon = svg('0 0 60 64', s.mon, 'mon'); s.ship = svg('0 0 60 60', s.ship); }

  const HEAD = {
    knight: '<path d="M60 14q14-14 24 2-12-3-18 6z" fill="#e8385a"/><path d="M36 60V38a24 24 0 0 1 48 0v22q-24 12-48 0z" fill="#c9d3e3"/><path d="M42 38h42v10H42z" fill="#2d1b3d"/><circle cx="58" cy="43" r="3" fill="#fff"/><circle cx="74" cy="43" r="3" fill="#fff"/>',
    warrior: '<path d="M34 32Q22 26 24 10q6 12 18 14zM86 32q12-6 10-22-6 12-18 14z" fill="#fffaf0"/><circle cx="60" cy="42" r="24" fill="#ffd9b0"/><path d="M35 38a25 25 0 0 1 50 0z" fill="#8a5a33"/><path d="M38 46q22 14 45 0 0 24-22 26-22-4-23-26z" fill="#d8601f"/><circle cx="55" cy="44" r="3" fill="#2d1b3d"/><circle cx="71" cy="44" r="3" fill="#2d1b3d"/>',
    mage: '<circle cx="60" cy="46" r="22" fill="#ffd9b0"/><path d="M40 50q20 10 42 0-2 26-20 32-18-8-22-32z" fill="#f2eefa"/><path d="M28 38h64L68 2z" fill="#5a36a0"/><path d="M26 34h68v8H26z" fill="#ffcf33"/><circle cx="64" cy="22" r="4" fill="#ffcf33"/><circle cx="55" cy="48" r="3" fill="#2d1b3d"/><circle cx="70" cy="48" r="3" fill="#2d1b3d"/>',
    assassin: '<path d="M34 64Q28 14 62 12q32 4 24 52-26 10-52 0z" fill="#33283f"/><path d="M42 36h42v14H42z" fill="#ffd9b0"/><path d="M46 38l12 4M80 38l-12 4" stroke="#2d1b3d" stroke-width="3"/><circle cx="56" cy="45" r="3" fill="#2d1b3d"/><circle cx="72" cy="45" r="3" fill="#2d1b3d"/><path d="M36 54L22 62l12 4z" fill="#e8385a"/>',
    hunter: '<circle cx="60" cy="44" r="23" fill="#ffd9b0"/><path d="M38 44q-2 12 5 18V40z" fill="#8a5a33"/><path d="M26 36q20-26 52-16l20 16z" fill="#2f8a4a"/><path d="M38 28Q34 10 22 6q2 18 10 26z" fill="#e8385a"/><circle cx="58" cy="46" r="3" fill="#2d1b3d"/><circle cx="73" cy="46" r="3" fill="#2d1b3d"/><path d="M60 56q6 5 12 0" stroke="#2d1b3d" stroke-width="3" fill="none" stroke-linecap="round"/>',
  };
  W.HERO = {
    knight: { n: 'Hiệp sĩ', d: 'Chịu ít hơn 20% sát thương', c: '#5f86c4', k: '#2f4a78' }, warrior: { n: 'Chiến binh', d: 'Dưới 40 máu thì đánh mạnh thêm 30%', c: '#c0562a', k: '#6e2b10' },
    mage: { n: 'Pháp sư', d: 'Đúng 2 câu liền là có một chiêu', c: '#7a4cc2', k: '#452380' }, assassin: { n: 'Sát thủ', d: 'Trả lời dưới 2,5 giây thì mạnh thêm 35%', c: '#5b4b70', k: '#221a2c' }, hunter: { n: 'Thợ săn', d: 'Có 9 giây mỗi câu thay vì 7', c: '#3fa35c', k: '#1d5a30' },
  };
  const ARM = {
    sword: '<path d="M84 92L110 44l8 4-26 48z" fill="#e8edf5"/><path d="M78 86l19 11" stroke="#d98f12" stroke-width="6" stroke-linecap="round"/>', axe: '<path d="M84 100l22-54" stroke="#8a5a33" stroke-width="6" stroke-linecap="round"/><path d="M96 38q22-6 24 20-10-4-22 6z" fill="#dfe6f0"/>',
    staff: '<path d="M84 108l16-62" stroke="#8a5a33" stroke-width="6" stroke-linecap="round"/><circle cx="103" cy="38" r="11" fill="#7ef0ff"/><circle cx="100" cy="35" r="4" fill="#fff"/>', dagger: '<path d="M86 88l20-20 5 5-19 21z" fill="#e8edf5"/><path d="M80 82l15 15" stroke="#e8385a" stroke-width="6" stroke-linecap="round"/>',
    bow: '<path d="M88 52q34 30 0 62" stroke="#8a5a33" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M88 52v62" stroke="#fff" stroke-width="2"/><path d="M78 84h38" stroke="#ffe27a" stroke-width="4"/>',
  };
  W.WEAPON = { sword: 'Kiếm', axe: 'Rìu', dagger: 'Dao găm', staff: 'Gậy phép', bow: 'Cung' };
  W.heroArt = (id, wp) => { const h = W.HERO[id]; return svg('0 0 120 130', `<ellipse cx="60" cy="122" rx="34" ry="6" fill="#0003"/><rect x="42" y="99" width="14" height="22" rx="6" fill="${h.k}"/><rect x="64" y="99" width="14" height="22" rx="6" fill="${h.k}"/><rect x="35" y="64" width="50" height="41" rx="13" fill="${h.c}"/><path d="M36 88h48v7H36z" fill="${h.k}"/>${HEAD[id]}<g class="arm">${ARM[wp] || ''}<rect x="76" y="72" width="13" height="25" rx="6" fill="${h.c}"/><circle cx="83" cy="96" r="7" fill="#ffd9b0"/></g>`); };
  const F = {
    dinh: ['Sân đình', '#ffd9a0', '#b5653a', '<path d="M90 130q110-14 220 0l24-16q-20-4-34-34H100q-14 30-34 34z" fill="#a83224"/><path d="M110 128h180v56H110z" fill="#7c3b1b"/><path d="M122 128h12v56h-12zM174 128h12v56h-12zM214 128h12v56h-12zM266 128h12v56h-12z" fill="#c0562a"/>'],
    tre: ['Rừng tre', '#cdeebb', '#4c7a35', [20, 62, 98, 180, 236, 300, 342, 384].map((x, i) => `<path d="M${x} 0v190" stroke="${i % 2 ? '#6fae4c' : '#4f9140'}" stroke-width="13"/><path d="M${x - 7} ${50 + i * 9}h14M${x - 7} ${120 + i * 4}h14" stroke="#356b2c" stroke-width="3"/><path d="M${x} ${64 + i * 8}q26-16 38 4-22 4-38-4z" fill="#5da346"/>`).join('')],
    bien: ['Bãi biển', '#8fdcf5', '#c79a52', '<circle cx="310" cy="50" r="24" fill="#ffe27a"/><path d="M0 128h400v60H0z" fill="#1580b8"/><path d="M0 142q25-10 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0" stroke="#fff" stroke-width="4" fill="none"/><path d="M58 190q14-60 4-104" stroke="#8a5a33" stroke-width="10" fill="none"/><path d="M62 86Q30 66 12 92q28-8 50-6Q92 62 114 88q-28-8-52-2-4-28 16-40-26 8-16 40z" fill="#2f8a4a"/>'],
    tuyet: ['Núi tuyết', '#bcd6f2', '#7d9cc0', '<path d="M-20 190L90 50l110 140zM150 190L290 34l140 156z" fill="#8aa6cc"/><path d="M60 88L90 50l30 38-16-4-14 12-12-12zM250 78l40-44 38 44-20-4-18 14-18-14z" fill="#fff"/><g fill="#fff"><circle cx="40" cy="40" r="4"/><circle cx="160" cy="26" r="4"/><circle cx="210" cy="90" r="4"/><circle cx="370" cy="60" r="4"/></g>'],
    lua: ['Núi lửa', '#5b2335', '#3a1a26', '<path d="M60 190L170 56h60l110 134z" fill="#7a3140"/><path d="M170 56h60l-14 24 8 34-24-20-10 46-10-52z" fill="#ff8a2b"/><circle cx="184" cy="34" r="6" fill="#ffb03a"/><circle cx="222" cy="24" r="8" fill="#ff8a2b"/><circle cx="150" cy="20" r="4" fill="#ffd34d"/>'],
  };
  W.FIELD = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, { n: f[0], art: H([`<svg class="field" viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 0h400v240H0z" fill="${f[1]}"/>${f[3]}<path d="M0 184h400v56H0z" fill="${f[2]}"/></svg>`]) }]));

  // Bảng chọn trước khi chơi: ô có hình và hàng nút, nhớ lựa chọn cho lần sau
  W.setupGame = (id, go) => {
    const c = W.S.cfg, grid = (k, l) => H`<div class="hgrid" data-k="${k}">${l.map(([v, art, n, d]) => H`<button type="button" data-v="${v}" aria-pressed="${String(c[k] === v)}">${art}<b>${n}</b>${d ? H`<span>${d}</span>` : ''}</button>`)}</div>`;
    const duel = id === 'duel', body = () => duel
      ? H`<h3>Nhân vật</h3>${grid('hero', Object.entries(W.HERO).map(([k, h]) => [k, W.heroArt(k, c.weapon), h.n, h.d]))}<h3>Vũ khí</h3>${W.pickRow('weapon', Object.entries(W.WEAPON), c.weapon)}<h3>Sân đấu</h3>${W.pickRow('field', [['any', 'Ngẫu nhiên'], ...Object.entries(W.FIELD).map(([k, f]) => [k, f.n])], c.field)}<h3>Đối thủ</h3>${W.pickRow('botLevel', [['easy', 'Tập sự'], ['normal', 'Vừa sức'], ['hard', 'Cao thủ']], c.botLevel)}`
      : H`<h3>Chủ đề</h3>${grid('sky', Object.entries(W.SKY).map(([k, s]) => [k, s.mon, s.n]))}<h3>Tốc độ</h3>${W.pickRow('meteorSpeed', [[1.4, 'Chậm'], [1, 'Vừa'], [0.75, 'Nhanh']], c.meteorSpeed)}`;
    W.dialog(duel ? 'Đấu với máy' : 'Bắn chữ', H`<div id="gs">${body()}</div><div class="btns sticky"><button class="btn main wide" id="gsgo">Bắt đầu</button></div>`, d => {
      const root = d.querySelector('#gs'), bind = () => { root.querySelectorAll('.hgrid button').forEach(b => { b.onclick = () => { const g = b.parentNode; c[g.dataset.k] = b.dataset.v; W.save(); g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }; }); W.bindPick(root, (k, v) => { c[k] = k === 'meteorSpeed' ? +v : v; W.save(); if (k === 'weapon') { W.put(root, body()); bind(); } }); };
      bind(); d.querySelector('#gsgo').onclick = () => { d.close(); go(); };
    });
  };
}
