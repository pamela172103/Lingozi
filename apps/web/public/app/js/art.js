// Hình nhỏ minh họa cho từng game, vẽ bằng SVG.
{
  const I = '#2d1b3d', box = (x, y, w, h, f, t, c = I, r = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>` + (t ? `<text x="${x + w / 2}" y="${y + h / 2 + 5}" fill="${c}">${t}</text>` : '');
  const ball = (x, y, r, f, t, c = I) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>` + (t ? `<text x="${x}" y="${y + 5}" fill="${c}">${t}</text>` : '');
  const A = {
    card: `<g transform="rotate(-9 70 45)">${box(38, 16, 58, 62, '#d98f12', '', I, 10)}</g><g transform="rotate(6 90 45)">${box(62, 14, 58, 62, '#fff', 'cat', I, 10)}</g>`,
    quiz: `${box(20, 20, 56, 24, '#fff', 'A')}${box(84, 20, 56, 24, '#7ee081', 'B')}${box(20, 52, 56, 24, '#fff', 'C')}${box(84, 52, 56, 24, '#fff', 'D')}`,
    type: `${box(20, 30, 26, 34, '#fff', 's')}${box(50, 30, 26, 34, '#fff', 'u')}${box(80, 30, 26, 34, '#fff', 'n')}<rect x="112" y="30" width="4" height="34" rx="2" fill="#ffd34d"/>`,
    listen: `<path d="M44 38v18h14l18 15V23L58 38z" fill="#fff"/><g fill="none" stroke="#ffd34d" stroke-width="6" stroke-linecap="round"><path d="M88 35q9 12 0 24M102 26q17 21 0 42"/></g>`,
    mix: `${box(26, 16, 44, 26, '#fff', 'a b c')}${ball(108, 32, 17, '#ffd34d', '?')}${box(66, 52, 68, 24, '#7ee081', 'yes')}${ball(42, 62, 14, '#58b7e6')}`,
    gap: `${box(12, 32, 42, 26, '#fff', 'I am')}${box(60, 32, 46, 26, '#ffcf33', '…')}${box(112, 32, 36, 26, '#fff', 'it')}<path d="M62 68h42" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`,
    order: `${box(18, 18, 30, 25, '#fff', 'I')}${box(54, 18, 46, 25, '#fff', 'like')}${box(106, 18, 36, 25, '#ffcf33', 'tea')}<path d="M18 62h124" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`,
    trans: `${box(18, 14, 72, 28, '#fff', 'Xin chào')}${box(70, 50, 72, 28, '#ffcf33', 'Hello')}`,
    say: `<rect x="66" y="12" width="28" height="44" rx="14" fill="#fff"/><path d="M54 42a26 26 0 0 0 52 0M80 68v12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M34 34v18M22 39v8M126 34v18M138 39v8" stroke="#ffd34d" stroke-width="6" stroke-linecap="round"/>`,
    match: `<path d="M58 28C80 28 80 64 102 64M58 64C80 64 80 28 102 28" fill="none" stroke="#ffd34d" stroke-width="5"/>${box(18, 16, 42, 24, '#fff', 'dog')}${box(18, 52, 42, 24, '#fff', 'cat')}${box(100, 16, 42, 24, '#fff', 'mèo')}${box(100, 52, 42, 24, '#fff', 'chó')}`,
    meteor: `<g fill="#fff"><circle cx="24" cy="20" r="2"/><circle cx="60" cy="12" r="2"/><circle cx="142" cy="34" r="2"/><circle cx="36" cy="60" r="2"/></g><path d="M118 4L96 26" stroke="#ff9d4d" stroke-width="12" stroke-linecap="round"/>${ball(90, 34, 16, '#c77b4a', '?', '#fff')}<path d="M80 60v-8" stroke="#7ef0ff" stroke-width="4"/><path d="M80 60l13 26H67z" fill="#fff"/>`,
    bird: `<rect x="112" width="14" height="24" fill="#e9762b"/><rect x="112" y="62" width="14" height="28" fill="#e9762b"/>${box(76, 32, 32, 22, '#fff', 'to')}<ellipse cx="40" cy="44" rx="19" ry="16" fill="#ffcf33"/><circle cx="48" cy="39" r="5" fill="#fff"/><circle cx="50" cy="39" r="2.500" fill="${I}"/><path d="M57 42l13 4-13 5z" fill="#e8385a"/><ellipse cx="33" cy="47" rx="9" ry="6" fill="#d98f12"/>`,
    duel: `<circle cx="42" cy="34" r="14" fill="#ffd9b0"/><rect x="28" y="50" width="28" height="30" rx="9" fill="#58b7e6"/><rect x="102" y="20" width="32" height="26" rx="8" fill="#d8cde8"/><circle cx="112" cy="33" r="4" fill="${I}"/><circle cx="124" cy="33" r="4" fill="${I}"/><rect x="104" y="50" width="28" height="30" rx="9" fill="#ffd34d"/><path d="M60 66l34-36M66 30l32 36" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
    spell: `<path d="M14 50h132" stroke="${I}" stroke-width="4"/>${ball(38, 50, 18, '#ffcf33', 'b')}${ball(80, 50, 18, '#5cc46a', 'e')}${ball(122, 50, 18, '#4fb3e8', 'd')}`,
    bubbles: `${ball(46, 38, 26, '#58b7e6', 'whale')}${ball(104, 52, 26, '#58b7e6', 'shark')}<circle cx="82" cy="18" r="8" fill="#9bdcff"/>`,
    tiles: `${box(20, 50, 54, 26, '#e3d5b6', 'red')}${box(84, 50, 54, 26, '#e3d5b6', 'pink')}${box(50, 22, 60, 30, '#fff', 'apple')}`,
    'quiz-old': `${box(54, 8, 52, 46, '#fff')}<path d="M80 18c-16-8-18 24 0 28 18-4 16-36 0-28z" fill="#e8385a"/><path d="M80 18q1-6 7-7" stroke="#1f9d63" stroke-width="4" fill="none"/>${box(20, 60, 56, 22, '#7ee081', 'apple')}${box(84, 60, 56, 22, '#fff', 'pear')}`,
    burger: `<path d="M46 38q0-26 34-26t34 26z" fill="#f0a94b"/><rect x="42" y="39" width="76" height="9" rx="4" fill="#5cc46a"/><rect x="45" y="49" width="70" height="12" rx="5" fill="#6b3a1f"/><path d="M42 61h76l-9 7-10-7z" fill="#ffd34d"/><rect x="46" y="66" width="68" height="13" rx="6" fill="#f0a94b"/>`,
    liar: `<circle cx="72" cy="38" r="22" fill="#d9f5ec" stroke="#ffc93c" stroke-width="7"/><path d="M89 55l22 22" stroke="#ffc93c" stroke-width="10" stroke-linecap="round"/><path d="M64 34a8 8 0 1 1 9 9v4M73 53h.01" stroke="${I}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  };
  W.art = id => { const k = id === 'old-quiz' ? 'quiz-old' : id.replace('old-', ''); return W.H([`<svg class="gart" viewBox="0 0 160 90" aria-hidden="true">${A[k] || ''}</svg>`]); };
}
