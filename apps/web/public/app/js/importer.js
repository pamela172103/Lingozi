// Đọc từ vào: danh sách dán, CSV, Excel (.xlsx), ảnh, link chia sẻ. Ghi ra: CSV, link, file sao lưu.
{
  const IPA = /^[/[][^/\]]{1,60}[/\]]$/, VI = /[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i;
  const HEAD = { en: ['word', 'term', 'english', 'tu', 'tu vung', 'tu moi', 'tieng anh', 'vocabulary', 'front'], ipa: ['ipa', 'phonetic', 'phien am', 'pronunciation'], pos: ['type', 'pos', 'loai', 'loai tu', 'tu loai', 'part of speech'], vi: ['meaning', 'vietnamese', 'nghia', 'nghia tieng viet', 'tieng viet', 'definition', 'translation', 'back'], ex: ['example', 'vi du', 'cau vi du', 'sentence'], exVi: ['example meaning', 'dich vi du', 'nghia vi du', 'example translation', 'dich cau'], note: ['note', 'notes', 'ghi chu'], pic: ['pic', 'hinh', 'emoji'] };

  // Một dòng nhiều cột mà không có tiêu đề: đoán cột theo nội dung
  const guess = cells => {
    const w = { en: '', ipa: '', pos: '', vi: '', ex: '', exVi: '', note: '' }, rest = [];
    cells.map(c => String(c ?? '').trim()).forEach((c, i) => { if (i === 0) w.en = c; else if (!c) return; else if (!w.ipa && IPA.test(c)) w.ipa = c; else if (!w.pos && !w.vi && W.pos(c)) w.pos = c; else rest.push(c); });
    w.vi = rest.shift() || ''; w.ex = rest.shift() || '';
    if (rest.length && VI.test(rest[0]) && w.ex) w.exVi = rest.shift(); w.note = rest.join('; ');
    // Viết gộp: "apple (n) /ˈæpl/"
    const m = w.en.match(/\/[^/]+\/|\[[^\]]+\]/); if (m) { if (!w.ipa) w.ipa = m[0]; w.en = w.en.replace(m[0], ' '); }
    const p = w.en.match(/\(([^)]{1,14})\)/); if (p && W.pos(p[1])) { if (!w.pos) w.pos = p[1]; w.en = w.en.replace(p[0], ' '); }
    const t = w.en.match(/^(.{2,}?)\s+(n|v|adj|adv|prep|conj|pron|phr)\.?\s*$/i); if (t) { if (!w.pos) w.pos = t[2]; w.en = t[1]; } // "beautiful adj đẹp"
    w.en = w.en.replace(/\s+/g, ' ').trim(); return w;
  };
  W.rowsToWords = rows => {
    rows = rows.filter(r => r.some(c => String(c ?? '').trim())); if (!rows.length) return [];
    const map = {}; rows[0].forEach((c, i) => { const k = W.plain(c); for (const f in HEAD) if (HEAD[f].includes(k) && !(f in map)) { map[f] = i; break; } });
    const head = 'en' in map && ('vi' in map || rows[0].length === 1);
    return (head ? rows.slice(1).map(r => { const w = {}; for (const f in map) w[f] = String(r[map[f]] ?? '').trim(); return w; }) : rows.map(guess)).filter(w => w.en);
  };
  W.parseLines = text => {
    const lines = String(text).slice(0, 50000).split(/\r?\n/).map(l => l.replace(/^\s*(?:\d{1,4}[.)]|[-•*+])\s+/, '').trim()).filter(Boolean);
    return W.rowsToWords(lines.map(l => {
      if (l.includes('\t')) return l.split('\t'); if (l.includes('|')) return l.split('|');
      // Tách từ và nghĩa ở dấu ngăn đầu tiên nằm ngoài phần phiên âm
      const hide = l.replace(/\/[^/]+\//g, m => '\u0001'.repeat(m.length)), m = hide.match(/\s+[-–—]\s+|\s*[:=]\s*|\s+[-–—]|[-–—]\s+/);
      if (m && m.index > 0) return [l.slice(0, m.index), l.slice(m.index + m[0].length)];
      let v = l.search(new RegExp('(?<=\\s)\\S*' + VI.source, 'i')); // "apple quả táo": cắt trước chữ có dấu đầu tiên
      const L = l + " "; if (v < 0) v = L.length; // cả nghĩa không dấu: "ice cream kem"
      for (let b; v > 0 && (b = L.slice(0, v).match(/(?<=\s)(con|anh|em|hai|ba|cho|chia|chua|nghe|tay|hoa|cay|xe|ra|xa|ngon|vui|sai|cao|chim|nghi|bao|khi|dao|kem|cam|xanh|trong|sau|theo|khoai|bông|qua|chung|nhanh|lo|ghen|leo)\s+$/i));) v = b.index; // chữ Việt không dấu đứng trước
      const ip = l.match(/^(.+?\/[^/]+\/)\s+(.+)$/); if (ip) return [ip[1], ip[2]];
      if (v > 0 && v < l.length) return [l.slice(0, v), l.slice(v)];
      const c = l.split(/[;,]/); return c.length > 1 && VI.test(l) ? c : [l];
    }));
  };
  W.parseCsv = text => {
    text = text.replace(/^\ufeff/, ''); const first = text.split(/\r?\n/)[0], sep = ['\t', ';', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
    const rows = []; let row = [], c = '', q = false;
    for (let i = 0; i < text.length; i++) { const x = text[i]; if (q) { if (x === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c) q = true; else if (x === sep) { row.push(c); c = ''; } else if (x === '\n') { row.push(c.replace(/\r$/, '')); rows.push(row); row = []; c = ''; } else c += x; }
    row.push(c); rows.push(row); return rows;
  };
  // .xlsx là file zip chứa XML, trình duyệt tự giải nén được
  const inflate = async (u8, kind) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream(kind))).arrayBuffer());
  W.parseXlsx = async buf => {
    const u = new Uint8Array(buf), v = new DataView(buf); let e = u.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('File Excel này không đọc được. Hãy lưu lại dạng .xlsx hoặc .csv.');
    let p = v.getUint32(e + 16, true); const files = {}, dec = new TextDecoder();
    for (let i = v.getUint16(e + 10, true); i > 0; i--) { const n = v.getUint16(p + 28, true); files[dec.decode(u.subarray(p + 46, p + 46 + n))] = [v.getUint16(p + 10, true), v.getUint32(p + 20, true), v.getUint32(p + 42, true)]; p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
    const read = async f => { if (!files[f]) return null; const [m, size, at] = files[f], s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), d = u.subarray(s, s + size); return new DOMParser().parseFromString(dec.decode(m ? await inflate(d, 'deflate-raw') : d), 'application/xml'); };
    const tag = (n, t) => [...n.getElementsByTagNameNS('*', t)], ss = await read('xl/sharedStrings.xml'), str = ss ? tag(ss, 'si').map(s => tag(s, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')) : [];
    const sheet = Object.keys(files).filter(f => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).sort((a, b) => a.match(/\d+/) - b.match(/\d+/))[0]; if (!sheet) throw new Error('File Excel không có trang tính nào.');
    return tag(await read(sheet), 'row').map(r => { const o = []; tag(r, 'c').forEach(c => { const L = (c.getAttribute('r') || '').replace(/\d/g, ''); let i = 0; for (const ch of L) i = i * 26 + ch.charCodeAt(0) - 64; const t = c.getAttribute('t'), val = tag(c, 'v')[0]; o[L ? i - 1 : o.length] = t === 'inlineStr' ? tag(c, 't').map(x => x.textContent).join('') : val ? (t === 's' ? str[+val.textContent] || '' : val.textContent) : ''; }); return Array.from(o, x => x ?? ''); });
  };
  W.readFile = async f => {
    if (f.size > 10e6) throw new Error('File lớn hơn 10 MB.');
    if (/\.xlsx$/i.test(f.name)) return W.rowsToWords(await W.parseXlsx(await f.arrayBuffer()));
    if (/\.xls$/i.test(f.name)) throw new Error('File .xls đời cũ chưa đọc được. Trong Excel chọn Lưu thành .xlsx rồi thử lại.');
    const t = await f.text(); return /\.(csv|tsv)$/i.test(f.name) ? W.rowsToWords(W.parseCsv(t)) : W.parseLines(t);
  };

  // ---------- Đọc chữ trong ảnh, chạy ngay trên máy ----------
  let ocr; const OCR = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  W.readImage = async (file, step) => {
    if (file.size > 10e6) throw new Error('Ảnh lớn hơn 10 MB.');
    ocr = ocr || new Promise((ok, no) => { const s = document.createElement('script'); s.src = OCR; s.onload = ok; s.onerror = () => { ocr = null; s.remove(); no(new Error('Cần có mạng để tải bộ đọc chữ lần đầu.')); }; document.head.append(s); });
    await ocr; const w = await Tesseract.createWorker(['eng', 'vie'], 1, { logger: m => step && step(m.status === 'recognizing text' ? 'Đang đọc chữ' : 'Đang tải bộ đọc chữ', m.progress || 0) });
    try { return (await w.recognize(file)).data.text.trim(); } finally { w.terminate(); }
  };

  // ---------- Xuất và chia sẻ ----------
  const COLS = [['en', 'word'], ['ipa', 'ipa'], ['pos', 'type'], ['vi', 'meaning'], ['ex', 'example'], ['exVi', 'example meaning'], ['note', 'notes']];
  // Ô bắt đầu bằng = + - @ có thể bị Excel coi là công thức
  W.toCsv = ws => { const q = s => { s = String(s ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }; return '\ufeff' + [COLS.map(c => c[1]).join(','), ...ws.map(w => COLS.map(c => q(w[c[0]])).join(','))].join('\r\n'); };
  const b64 = { to: u => { let s = ''; u.forEach(x => { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, from: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) };
  W.shareLink = async set => {
    const d = JSON.stringify([set.name, W.wordsOf(set.id).map(w => [w.en, w.ipa, w.pos, w.vi, w.ex, w.exVi, w.note, w.pic])]), z = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    return location.href.split('#')[0] + '#/nhan?d=' + b64.to(z);
  };
  W.openShare = async s => { const d = JSON.parse(new TextDecoder().decode(await inflate(b64.from(s), 'deflate-raw'))); if (!Array.isArray(d) || !Array.isArray(d[1])) throw new Error(); const F = ['en', 'ipa', 'pos', 'vi', 'ex', 'exVi', 'note', 'pic']; return { name: String(d[0]).slice(0, 80), words: d[1].slice(0, 5000).map(a => W.cleanWord(Object.fromEntries(F.map((f, i) => [f, a[i] ?? ''])))) }; };
}
