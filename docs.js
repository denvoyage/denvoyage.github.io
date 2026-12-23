/* =========================================================================
 *  DenVoyage · docs.js
 *  Printed documents with the clinic's logo or initials, logo and signature
 *  clean-up (all on this device), QR codes.
 * ========================================================================= */
'use strict';

/* ------------------------------------------------------------ colours -- */
function hexRgb(h) { h = String(h || DV_NAVY).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function rgbHex(r, g, b) { return '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join(''); }
function lum(rgb) { const c = rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
function contrast(a, b) { const x = lum(hexRgb(a)), y = lum(hexRgb(b)); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
function shade(hex, f) { const [r, g, b] = hexRgb(hex); return f < 0 ? rgbHex(r * (1 + f), g * (1 + f), b * (1 + f)) : rgbHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f); }
/** Darkens a colour until white text on it is easy to read. */
function readableBrand(hex) { let h = hex, n = 0; while (contrast(h, '#ffffff') < 4.5 && n++ < 20) h = shade(h, -0.08); return h; }
function softOf(hex) { return String(hex).toLowerCase() === DV_NAVY ? DV_SEAL : shade(hex, 0.9); }
/** The colours the screens wear. A student who keeps the school look off gets DenVoyage's own, whatever was saved before. */
function appBrand(c) { return c.kind === 'student' && !c.look ? DV_NAVY : c.brand || DV_NAVY; }
function appAccent(c) { return c.kind === 'student' && !c.look ? DV_PINK : c.accent || DV_PINK; }
function brandVars() {
  const c = S.clinic || {}, b = readableBrand(appBrand(c)), a = appAccent(c);
  return '--brand:' + b + ';--brand2:' + shade(b, -0.22) + ';--soft:' + softOf(b) + ';--accent:' + a + ';--onaccent:' + (String(a).toLowerCase() === DV_PINK ? DV_NAVY : contrast(a, '#111') > contrast(a, '#fff') ? '#111' : '#fff');
}
function initialsSvg(text, color) {
  return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="15" fill="' + esc(color) + '"/><text x="32" y="41.5" font-family="Poppins,Arial,sans-serif" font-weight="600" font-size="' + (String(text).length > 2 ? 19 : 25) + '" fill="#fff" text-anchor="middle">' + esc(text) + '</text></svg>';
}
/** The clinic's mark: cleaned logo (or on a white tile), or its initials. */
function markHtml(opts) {
  opts = opts || {};
  const c = S.clinic || {}, u = c.logoId ? S.imgs[c.logoId] : '';
  if (!u) return initialsSvg(c.initials || initials(c.name), readableBrand(appBrand(c)));
  const tile = opts.onColor && c.logoMode === 'tile';
  return tile ? '<span class="mk-tile"><img src="' + u + '" alt=""></span>' : '<img src="' + u + '" alt="" style="width:100%;height:100%;object-fit:contain">';
}

/* ----------------------------------------------------- image helpers -- */
function loadImage(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('This file is not a picture we can read.')); i.src = src; }); }
async function fileToImage(file) { const u = await blobToDataUrl(file); return { img: await loadImage(u), url: u }; }
function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/** Logo clean-up: removes a plain background touching the edges, trims, pads evenly, picks colours. */
async function cleanLogo(file) {
  const { img, url } = await fileToImage(file);
  const small = Math.max(img.width, img.height) < 140;
  const sc = Math.min(1, 800 / Math.max(img.width, img.height));
  const W = Math.max(1, Math.round(img.width * sc)), H = Math.max(1, Math.round(img.height * sc));
  const c = canvasOf(W, H), x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
  const id = x.getImageData(0, 0, W, H), d = id.data;
  // background = colour of the edges, if they are plain
  const edge = [];
  for (let i = 0; i < W; i += Math.max(1, W >> 6)) { edge.push(i, i + (H - 1) * W); }
  for (let j = 0; j < H; j += Math.max(1, H >> 6)) { edge.push(j * W, j * W + W - 1); }
  let sr = 0, sg = 0, sb = 0, sa = 0, k = 0;
  edge.forEach(p => { sr += d[p * 4]; sg += d[p * 4 + 1]; sb += d[p * 4 + 2]; sa += d[p * 4 + 3]; k++; });
  const bg = [sr / k, sg / k, sb / k], bgA = sa / k;
  let spread = 0; edge.forEach(p => { spread += Math.abs(d[p * 4] - bg[0]) + Math.abs(d[p * 4 + 1] - bg[1]) + Math.abs(d[p * 4 + 2] - bg[2]); }); spread /= k * 3;
  const plain = bgA > 200 && spread < 18;
  const clean = new Uint8ClampedArray(d);
  let removed = false;
  if (plain) {
    // flood fill from the edges, so white inside the logo stays
    const seen = new Uint8Array(W * H), q = [];
    const near = p => { const dr = d[p * 4] - bg[0], dg = d[p * 4 + 1] - bg[1], db = d[p * 4 + 2] - bg[2]; return Math.sqrt(dr * dr + dg * dg + db * db); };
    edge.forEach(p => { if (!seen[p] && near(p) < 48) { seen[p] = 1; q.push(p); } });
    for (let i = 0; i < W; i++) [i, i + (H - 1) * W].forEach(p => { if (!seen[p] && near(p) < 48) { seen[p] = 1; q.push(p); } });
    for (let j = 0; j < H; j++) [j * W, j * W + W - 1].forEach(p => { if (!seen[p] && near(p) < 48) { seen[p] = 1; q.push(p); } });
    while (q.length) {
      const p = q.pop(), px = p % W, py = (p - px) / W, dist = near(p);
      clean[p * 4 + 3] = dist < 24 ? 0 : Math.round(255 * (dist - 24) / 24);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = px + dx, ny = py + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) return; const np = ny * W + nx; if (!seen[np] && near(np) < 48) { seen[np] = 1; q.push(np); } });
    }
    removed = true;
  }
  const bbox = a => { let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (a[(j * W + i) * 4 + 3] > 24) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; } return x1 < 0 ? [0, 0, W - 1, H - 1] : [x0, y0, x1, y1]; };
  const square = (pix, bgFill) => {
    const [x0, y0, x1, y1] = bbox(pix), bw = x1 - x0 + 1, bh = y1 - y0 + 1, side = Math.round(Math.max(bw, bh) * 1.16), S0 = 512;
    const src = canvasOf(W, H); src.getContext('2d').putImageData(new ImageData(pix, W, H), 0, 0);
    const o = canvasOf(S0, S0), ox = o.getContext('2d'), f = S0 / side;
    if (bgFill) { ox.fillStyle = bgFill; ox.fillRect(0, 0, S0, S0); }
    ox.imageSmoothingQuality = 'high';
    ox.drawImage(src, x0, y0, bw, bh, (S0 - bw * f) / 2, (S0 - bh * f) / 2, bw * f, bh * f);
    return o.toDataURL('image/png');
  };
  const cleanUrl = square(clean), asisUrl = square(new Uint8ClampedArray(d).map((v, i) => (i % 4 === 3 ? 255 : v)), rgbHex(bg[0], bg[1], bg[2]));
  // colours: saturated pixels weighted by how often they appear
  const bins = new Map();
  for (let p = 0; p < W * H; p += 2) {
    if (clean[p * 4 + 3] < 128) continue;
    const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
    if (sat < .25 || mx < 40) continue;
    const key = (r >> 4) + ',' + (g >> 4) + ',' + (b >> 4), v = bins.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    v.n += sat; v.r += r; v.g += g; v.b += b; bins.set(key, v);
  }
  const cols2 = Array.from(bins.entries()).sort((a, b) => b[1].n - a[1].n).map(([key]) => { const [r, g, b] = key.split(',').map(Number); return rgbHex(r * 16 + 8, g * 16 + 8, b * 16 + 8); });
  const hue = h => { const [r, g, b] = hexRgb(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx === mn) return 0; let x = mx === r ? (g - b) / (mx - mn) : mx === g ? 2 + (b - r) / (mx - mn) : 4 + (r - g) / (mx - mn); x *= 60; return x < 0 ? x + 360 : x; };
  const brand = cols2[0] || DV_NAVY;
  const accent = cols2.find(h => Math.min(Math.abs(hue(h) - hue(brand)), 360 - Math.abs(hue(h) - hue(brand))) > 35) || '';
  // will the cleaned logo disappear on the brand-coloured prescription header?
  let dl = 0, n = 0; for (let p = 0; p < W * H; p += 3) { if (clean[p * 4 + 3] < 128) continue; dl += lum([d[p * 4], d[p * 4 + 1], d[p * 4 + 2]]); n++; }
  const logoL = n ? dl / n : 1, bl = lum(hexRgb(readableBrand(brand)));
  const tileNeeded = (Math.max(logoL, bl) + .05) / (Math.min(logoL, bl) + .05) < 2.2;
  return { original: url, clean: cleanUrl, asis: asisUrl, removed: removed, small: small, brand: readableBrand(brand), accent: accent || DV_PINK, tileNeeded: tileNeeded };
}

/** Signature photo clean-up: paper, shadows and lines removed; ink made clean; quality checked. */
async function cleanSignature(file, ink) {
  const { img } = await fileToImage(file);
  const sc = Math.min(1, 1400 / Math.max(img.width, img.height));
  const W = Math.round(img.width * sc), H = Math.round(img.height * sc);
  const c = canvasOf(W, H), x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data, g = new Float32Array(W * H);
  for (let p = 0; p < W * H; p++) g[p] = .299 * d[p * 4] + .587 * d[p * 4 + 1] + .114 * d[p * 4 + 2];
  // local paper brightness: block maximum, then smoothed
  const B = 24, bw = Math.ceil(W / B), bh = Math.ceil(H / B), bm = new Float32Array(bw * bh);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = ((j / B) | 0) * bw + ((i / B) | 0); if (g[j * W + i] > bm[k]) bm[k] = g[j * W + i]; }
  const paper = p => { const i = p % W, j = (p - i) / W, fx = i / B - .5, fy = j / B - .5, x0 = Math.max(0, Math.min(bw - 1, Math.floor(fx))), y0 = Math.max(0, Math.min(bh - 1, Math.floor(fy))), x1 = Math.min(bw - 1, x0 + 1), y1 = Math.min(bh - 1, y0 + 1), tx = Math.max(0, Math.min(1, fx - x0)), ty = Math.max(0, Math.min(1, fy - y0));
    return (bm[y0 * bw + x0] * (1 - tx) + bm[y0 * bw + x1] * tx) * (1 - ty) + (bm[y1 * bw + x0] * (1 - tx) + bm[y1 * bw + x1] * tx) * ty; };
  const alpha = new Uint8ClampedArray(W * H);
  let paperSum = 0, paperSq = 0;
  for (let p = 0; p < W * H; p++) { const pb = paper(p); paperSum += pb; paperSq += pb * pb; const diff = (pb - g[p]) / Math.max(40, pb); alpha[p] = diff < .16 ? 0 : Math.min(255, Math.round((diff - .16) * 900)); }
  const pMean = paperSum / (W * H), pStd = Math.sqrt(Math.max(0, paperSq / (W * H) - pMean * pMean));
  // ruled lines: rows where ink runs across most of the width in a thin band
  for (let j = 0; j < H; j++) { let run = 0, best = 0; for (let i = 0; i < W; i++) { if (alpha[j * W + i] > 60) { run++; if (run > best) best = run; } else run = 0; } if (best > W * .55) for (let i = 0; i < W; i++) { const up = j > 2 ? alpha[(j - 3) * W + i] : 0, dn = j < H - 3 ? alpha[(j + 3) * W + i] : 0; if (up < 60 && dn < 60) alpha[j * W + i] = 0; } }
  // connected ink parts (coarse grid) to find extra marks
  const G = 6, gw = Math.ceil(W / G), gh = Math.ceil(H / G), cell = new Uint8Array(gw * gh);
  let inkN = 0, inkSum = 0;
  for (let p = 0; p < W * H; p++) if (alpha[p] > 90) { inkN++; inkSum += g[p]; const i = p % W, j = (p - i) / W; cell[((j / G) | 0) * gw + ((i / G) | 0)] = 1; }
  const lab = new Int32Array(gw * gh).fill(-1), parts = [];
  for (let s = 0; s < gw * gh; s++) {
    if (!cell[s] || lab[s] >= 0) continue;
    const q = [s]; lab[s] = parts.length; let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    while (q.length) { const p = q.pop(), i = p % gw, j = (p - i) / gw; n++; x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const ni = i + dx, nj = j + dy; if (ni < 0 || nj < 0 || ni >= gw || nj >= gh) continue; const np = nj * gw + ni; if (cell[np] && lab[np] < 0) { lab[np] = parts.length; q.push(np); } } }
    parts.push({ n: n, x0: x0 * G, y0: y0 * G, x1: (x1 + 1) * G, y1: (y1 + 1) * G });
  }
  parts.sort((a, b) => b.n - a.n);
  const main = parts.filter(p => p.n >= Math.max(3, (parts[0] ? parts[0].n : 0) * .04));
  const issues = [];
  if (!inkN || !parts.length) return { issues: ['We could not find a signature. Sign on plain white paper with a dark pen and take the photo again.'], url: '' };
  // keep the main signature: parts close to the biggest one
  const big = main[0], gap = Math.max(W, H) * .18;
  const keep = main.filter(p => p === big || (p.x0 < big.x1 + gap && p.x1 > big.x0 - gap && p.y0 < big.y1 + gap * .6 && p.y1 > big.y0 - gap * .6));
  const far = main.filter(p => keep.indexOf(p) < 0 && p.n > big.n * .15);
  let bx0 = W, by0 = H, bx1 = 0, by1 = 0; keep.forEach(p => { bx0 = Math.min(bx0, p.x0); by0 = Math.min(by0, p.y0); bx1 = Math.max(bx1, p.x1); by1 = Math.max(by1, p.y1); });
  bx0 = Math.max(0, bx0 - 6); by0 = Math.max(0, by0 - 6); bx1 = Math.min(W, bx1 + 6); by1 = Math.min(H, by1 + 6);
  const sw = bx1 - bx0, sh = by1 - by0;
  const inkDark = inkSum / inkN;
  // sharpness: average edge strength across ink borders
  let edgeSum = 0, edgeN = 0; for (let j = by0 + 1; j < by1 - 1; j += 2) for (let i = bx0 + 1; i < bx1 - 1; i += 2) { const p = j * W + i; if (alpha[p] > 30 && alpha[p] < 230) { edgeSum += Math.abs(g[p + 1] - g[p - 1]) + Math.abs(g[p + W] - g[p - W]); edgeN++; } }
  const sharp = edgeN ? edgeSum / edgeN : 99;
  if (sw / sc < 160 || sh / sc < 40 || sw < 120) issues.push('The signature is too small in the photo. Take the photo closer, in good light.');
  if (pMean - inkDark < 70) issues.push('The ink is too faint. Sign with a darker pen.');
  if (sharp < 22) issues.push('The photo is blurry. Hold the phone still, in good light.');
  if (far.length) issues.push('There are other marks in the photo. Only the signature should be in the photo.');
  if (pStd > 38) issues.push('The paper is unevenly lit. Sign on plain white paper, away from shadows.');
  // straighten: slope of the ink's centre line (small tilts only)
  let sx = 0, sy = 0, sxx = 0, sxy = 0, sn = 0;
  for (let i = bx0; i < bx1; i += 3) { let ys = 0, yn = 0; for (let j = by0; j < by1; j++) if (alpha[j * W + i] > 90) { ys += j; yn++; } if (yn) { const yy = ys / yn; sx += i; sy += yy; sxx += i * i; sxy += i * yy; sn++; } }
  let ang = sn > 10 ? Math.atan((sn * sxy - sx * sy) / Math.max(1, (sn * sxx - sx * sx))) : 0;
  if (Math.abs(ang) > .2) ang = 0;
  const colour = hexRgb(ink === 'navy' ? '#1f2a5a' : '#111111');
  const inkC = canvasOf(W, H), ix = inkC.getContext('2d'), out = ix.createImageData(W, H);
  for (let p = 0; p < W * H; p++) { out.data[p * 4] = colour[0]; out.data[p * 4 + 1] = colour[1]; out.data[p * 4 + 2] = colour[2]; out.data[p * 4 + 3] = alpha[p]; }
  // remove parts we did not keep
  for (let s = 0; s < gw * gh; s++) { if (lab[s] < 0) continue; const pt = parts[lab[s]]; if (keep.indexOf(pt) >= 0) continue; const i0 = (s % gw) * G, j0 = Math.floor(s / gw) * G; for (let j = j0; j < Math.min(H, j0 + G); j++) for (let i = i0; i < Math.min(W, i0 + G); i++) out.data[(j * W + i) * 4 + 3] = 0; }
  ix.putImageData(out, 0, 0);
  const HT = 160, f = HT / (sh + 20), OW = Math.min(640, Math.round((sw + 20) * f));
  const o = canvasOf(OW, HT), ox = o.getContext('2d');
  ox.imageSmoothingQuality = 'high';
  ox.translate(OW / 2, HT / 2); ox.rotate(-ang); ox.scale(Math.min(f, OW / (sw + 20)), f);
  ox.drawImage(inkC, bx0, by0, sw, sh, -sw / 2, -sh / 2, sw, sh);
  return { url: o.toDataURL('image/png'), issues: issues };
}
/** Drawn signature: the pad keeps strokes; output is trimmed and the same height. */
function padInit(canvas) {
  const ctx = canvas.getContext('2d'), r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  canvas.width = r.width * dpr; canvas.height = r.height * dpr; ctx.scale(dpr, dpr);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = canvas.dataset.ink === 'navy' ? '#1f2a5a' : '#111'; ctx.lineWidth = 2.6;
  let pts = null; canvas._strokes = 0;
  const pos = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); pts = [pos(e)]; canvas._strokes++; };
  canvas.onpointermove = e => { if (!pts) return; pts.push(pos(e)); const n = pts.length; if (n < 3) return; const [a, b, c2] = [pts[n - 3], pts[n - 2], pts[n - 1]]; ctx.beginPath(); ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); ctx.quadraticCurveTo(b[0], b[1], (b[0] + c2[0]) / 2, (b[1] + c2[1]) / 2); ctx.stroke(); };
  canvas.onpointerup = canvas.onpointercancel = () => { pts = null; };
}
function padExport(canvas) {
  const W = canvas.width, H = canvas.height, d = canvas.getContext('2d').getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3] > 20) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  const dpr = window.devicePixelRatio || 1;
  if (x1 < 0 || (x1 - x0) / dpr < 60 || (y1 - y0) / dpr < 18) return { issues: ['That is too small to be a signature. Sign across the box.'], url: '' };
  const sw = x1 - x0 + 16, sh = y1 - y0 + 16, HT = 160, f = HT / sh, OW = Math.min(640, Math.round(sw * f));
  const o = canvasOf(OW, HT), ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high';
  const k = Math.min(f, OW / sw); ox.drawImage(canvas, x0 - 8, y0 - 8, sw, sh, (OW - sw * k) / 2, (HT - sh * k) / 2, sw * k, sh * k);
  return { url: o.toDataURL('image/png'), issues: [] };
}

/* ------------------------------------------------------------ QR codes -- */
const SCRIPTS = {};
function loadScript(src) { if (!SCRIPTS[src]) SCRIPTS[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete SCRIPTS[src]; s.remove(); rej(new Error('Could not load ' + src)); }; document.head.appendChild(s); }); return SCRIPTS[src]; }
async function qrSvg(payload, size) {
  await loadScript('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js');
  const q = qrcode(0, 'M'); q.addData(payload); q.make();
  return q.createSvgTag({ cellSize: Math.max(2, Math.floor((size || 180) / (q.getModuleCount() + 8))), margin: 4, scalable: true });
}
async function readQr(file) {
  await loadScript('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js');
  const { img } = await fileToImage(file);
  for (const max of [1000, 1600, 700]) {
    const sc = Math.min(1, max / Math.max(img.width, img.height)), W = Math.round(img.width * sc), H = Math.round(img.height * sc);
    const c = canvasOf(W, H), x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
    const r = jsQR(x.getImageData(0, 0, W, H).data, W, H, { inversionAttempts: 'attemptBoth' });
    if (r && r.data) return r.data;
  }
  return '';
}
/** QR Ph / EMVCo payload: tag-length-value with a CRC at the end. */
function emvParse(s) {
  const out = {}; let i = 0;
  while (i + 4 <= s.length) { const tag = s.slice(i, i + 2), len = Number(s.slice(i + 2, i + 4)); if (!isFinite(len)) break; out[tag] = s.slice(i + 4, i + 4 + len); i += 4 + len; }
  return out;
}
function crc16(s) { let c = 0xFFFF; for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); }
function qrPhCheck(s) {
  if (!/^000201/.test(s)) return { ok: false, why: 'This is not a payment QR code (QR Ph).' };
  const at = s.lastIndexOf('6304');
  if (at < 0 || at + 8 !== s.length || crc16(s.slice(0, at + 4)) !== s.slice(at + 4).toUpperCase()) return { ok: false, why: 'The QR code failed its built-in check. Take a clearer screenshot of the QR.' };
  const t = emvParse(s);
  return { ok: true, name: (t['59'] || '').trim(), city: (t['60'] || '').trim() };
}

/* ======================================================== DOCUMENTS == */
const DOC_CSS = `
.doc{font-family:Poppins,Arial,sans-serif;color:#14181f;background:#fff;position:relative;overflow:hidden;font-size:12.5px;line-height:1.5}
.doc.a4{width:210mm;min-height:297mm;padding:16mm 18mm}.doc.a5{width:148mm;min-height:210mm;padding:0 10mm 10mm}
.doc .hd{display:flex;align-items:center;gap:14px;border-bottom:3px solid var(--brand);padding-bottom:12px}
.doc .hd .l{width:62px;height:62px;flex:none}.doc .hd .l svg,.doc .hd .l img{width:100%;height:100%}
.doc .cn{font-size:19px;font-weight:600;line-height:1.2}.doc .ca{color:#667085;font-size:10.5px}
.doc .ti{text-align:center;margin:30px 0 4px;font-size:25px;font-weight:600;letter-spacing:6px;color:var(--brand)}
.doc .nb{text-align:center;color:#667085;font-size:10px;letter-spacing:2px}
.doc .bx{border-top:1px solid #e4e7ec;border-bottom:1px solid #e4e7ec;margin:16px 0}.doc .bx div{display:flex;padding:9px 4px;gap:10px}.doc .bx b{width:140px;flex:none;font-size:9.5px;letter-spacing:1.5px;color:#667085;font-weight:600}
.doc .wm{position:absolute;left:50%;top:52%;width:330px;transform:translate(-50%,-50%);opacity:.05}.doc .wm img,.doc .wm svg{width:100%}
.doc .ft{position:absolute;left:18mm;right:18mm;bottom:10mm;border-top:1px solid #e4e7ec;padding-top:6px;font-size:9px;color:#98a2b3;display:flex;justify-content:space-between}
.doc .sg{text-align:center;width:270px}.doc .sg img{height:58px;display:block;margin:0 auto -4px}.doc .sg .ln{border-top:1px solid #14181f;padding-top:5px;font-weight:600}
.doc .rh{display:flex;align-items:center;gap:12px;background:var(--brand);color:#fff;margin:0 -10mm 14px;padding:14px 10mm}.doc .rh .l{width:46px;height:46px;flex:none}.doc .rh .l svg,.doc .rh .l img{width:100%;height:100%}
.doc .mk-tile{display:block;width:100%;height:100%;background:#fff;border-radius:11px;padding:4px}.doc .mk-tile img{width:100%;height:100%;object-fit:contain}
.doc .fl{display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px;margin-bottom:8px}.doc .fl div{border-bottom:1px solid #14181f;padding:2px 0 4px}.doc .fl small{display:block;font-size:8px;letter-spacing:1.5px;color:#667085;font-weight:600}
.doc .rx{font-size:32px;font-weight:600;font-style:italic;color:var(--brand);margin:10px 0 2px}
.doc .it{border-bottom:1px solid #eaecf0;padding:8px 0;display:flex;gap:10px}.doc .it p{margin:2px 0 0;font-size:11px;color:#475467}
.doc table.t{width:100%;border-collapse:collapse;font-size:11px}.doc table.t th{font-size:9px;letter-spacing:1px;color:#667085;text-align:left;border-bottom:1.5px solid #14181f;padding:6px 4px}.doc table.t td{padding:6px 4px;border-bottom:1px solid #eaecf0}.doc .r{text-align:right}
.doc .al{border:1.5px solid #b42318;color:#b42318;display:inline-block;padding:3px 8px;font-size:9.5px;font-weight:600;letter-spacing:1px;border-radius:4px}

/* 0.7.4 refresh */
.doc .cgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.doc .cgrid .cbox:only-child{grid-column:span 2}
.doc .cbox{border:1px solid #eaecf0;border-radius:10px;padding:8px 12px;background:#fcfcfd;font-size:10.5px;color:#344054;line-height:1.5}
.doc .cbox ul{margin:0;padding-left:15px}.doc .ch{font-size:8.5px;letter-spacing:1.5px;color:var(--brand);font-weight:600;margin-bottom:3px}
.doc .c2 ul{columns:2;column-gap:22px}.doc .c2 li{break-inside:avoid}

.doc.a4::before{content:'';position:absolute;left:0;right:0;top:0;height:4.5mm;background:linear-gradient(90deg,var(--brand),color-mix(in srgb,var(--brand) 45%,#fff))}
.doc.a4{padding-top:19mm}
.doc .hd{border-bottom:0;padding-bottom:12px;gap:16px}.doc .hd .l{width:60px;height:60px}
.doc .hn{flex:1;min-width:0}.doc .cn{font-size:20px;font-weight:600;color:#101828;letter-spacing:.2px}
.doc .hk{font-size:9px;letter-spacing:2.2px;color:var(--brand);font-weight:600;margin-top:2px}
.doc .hc{text-align:right;font-size:9.5px;color:#475467;line-height:1.6;max-width:44%}
.doc .hbar{height:2px;border-radius:2px;background:linear-gradient(90deg,var(--brand) 0,var(--brand) 18%,#e4e7ec 18%,#e4e7ec 100%)}
.doc .ti{font-weight:600;color:var(--brand)}
.doc .ti::after{content:'';display:block;width:42px;height:3px;border-radius:3px;background:var(--brand);margin:9px auto 0}
.doc .ti[style*="text-align:left"]::after{margin-left:0}
.doc .nb{color:#667085;margin-top:6px}
.doc .bx{border:1px solid #eaecf0;border-radius:12px;background:#fcfcfd;overflow:hidden}
.doc .bx div{padding:9px 14px;border-bottom:1px solid #f2f4f7}.doc .bx div:last-child{border-bottom:0}
.doc .bx b{color:var(--brand)}
.doc .fl div{border-bottom:1px solid #d0d5dd}.doc .fl small{color:var(--brand)}
.doc table.t{border-collapse:separate;border-spacing:0;border:1px solid #eaecf0;border-radius:10px;overflow:hidden}
.doc table.t th{background:color-mix(in srgb,var(--brand) 8%,#fff);color:var(--brand);border-bottom:0;padding:8px}
.doc table.t td{padding:7px 8px;border-bottom:1px solid #f2f4f7}.doc table.t tr:last-child td{border-bottom:0}.doc table.t tr:nth-child(odd) td{background:#fcfcfd}
.doc .sg .ln{border-top:1px solid #344054;color:#101828;letter-spacing:.3px}
.doc .ft{background:color-mix(in srgb,var(--brand) 6%,#fff);border-top:0;border-radius:8px;padding:6px 12px;color:#667085;bottom:9mm}
.doc .al{border-radius:999px;background:#fef3f2;border-color:#fecdca;padding:3px 11px}
.doc .rh{border-radius:0 0 16px 16px;padding:16px 10mm}
.doc .rx{font-family:Georgia,'Times New Roman',serif;font-size:38px}
.doc .it{border-bottom:1px dashed #e4e7ec}
`;
function docHead(big) {
  const c = S.clinic;
  return '<div class="hd"><div class="l">' + markHtml() + '</div><div class="hn"><div class="cn">' + esc(c.name) + '</div><div class="hk">' + (c.kind === 'student' ? 'DENTAL STUDENT' : 'DENTAL CLINIC') + '</div></div><div class="hc">' + [c.addr, [c.phone, c.email].filter(Boolean).join(' · ')].filter(Boolean).map(esc).join('<br>') + '</div></div><div class="hbar"></div>';
}
let DOC_DENT = '';
function sigBlock() {
  const t = dentRec(DOC_DENT), u = t.sigId ? S.imgs[t.sigId] : '';
  return '<div class="sg">' + (u ? '<img src="' + u + '" alt="">' : '<div style="height:54px"></div>') + '<div class="ln">' + esc(t.printed || t.name) + '</div><div style="font-size:9.5px;color:#475467;margin-top:3px">PRC Reg. No. ' + esc(t.prc || '—') + (t.ptr ? ' · PTR No. ' + esc(t.ptr) : '') + '</div></div>';
}
function ordinal(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
function addrOf(p) { return [p.street, p.brgy ? 'Brgy. ' + p.brgy : '', p.city, p.prov].filter(Boolean).join(', '); }
function certDoc(doc) {
  const p = S.patients.get(doc.pid) || {}, d = doc.data || {}, c = S.clinic, hasLogo = !!(c.logoId && S.imgs[c.logoId]);
  const [y, m, day] = String(doc.date).split('-').map(Number);
  const rec = d.rec === 'list' ? (d.recs || []).map(esc).join('<br>') : d.rec === 'rest' ? 'Advised to rest for ' + esc(d.restDays) + ' day' + (Number(d.restDays) === 1 ? '' : 's') + ' (' + esc(dLong(doc.date)) + ' to ' + esc(dLong(addDays(doc.date, Number(d.restDays) - 1))) + ').' : d.rec === 'resume' ? 'May resume ' + (d.resumeWhat || 'work') + ' on ' + esc(dLong(d.resumeOn)) + '.' : esc(d.recText || '');
  return '<div class="doc a4">' + (hasLogo ? '<div class="wm">' + markHtml() + '</div>' : '') + docHead() +
    '<div class="ti">DENTAL CERTIFICATE</div><div class="nb">CERTIFICATE NO. ' + esc(docNo(doc)) + '</div>' +
    '<p style="margin-top:28px;font-weight:600;letter-spacing:2px;font-size:10.5px">TO WHOM IT MAY CONCERN:</p><p style="text-align:center;margin:16px 0 4px;color:#475467">This is to certify that</p>' +
    '<div style="text-align:center;font-size:22px;font-weight:600;border-bottom:1px solid #14181f;width:72%;margin:0 auto;padding-bottom:6px">' + esc((p.sex === 'Female' ? 'Ms. ' : p.sex === 'Male' ? 'Mr. ' : '') + fullName(p)) + '</div>' +
    '<div style="text-align:center;font-size:10px;color:#667085;letter-spacing:1px;margin-top:6px">' + esc([ageOf(p.birth) !== '' ? ageOf(p.birth) + ' YEARS OLD' : '', (p.sex || '').toUpperCase(), addrOf(p).toUpperCase()].filter(Boolean).join(' · ')) + '</div>' +
    '<p style="text-align:center;line-height:1.8;margin:18px 0 8px">was examined and treated at ' + esc(c.name) + ' on <b>' + esc(dLong(doc.date)) + '</b>, with the following:</p>' +
    '<div class="bx"><div><b>FINDINGS</b><span>' + esc((d.findings || []).join('; ') || '—') + '</span></div><div><b>TREATMENT</b><span>' + esc((d.treatments || []).join('; ') || '—') + '</span></div>' + (rec ? '<div><b>RECOMMENDATION</b><span>' + rec + '</span></div>' : '') + '</div>' +
    '<p style="text-align:center;line-height:1.8">This certification is issued upon the request of <b>' + esc(d.requestedBy || 'the patient') + '</b> for <b>' + esc(d.purpose || 'whatever purpose it may serve') + '</b>.</p>' +
    '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:56px"><div style="font-size:11px;color:#475467;line-height:1.7;border-left:2px solid var(--brand);padding-left:12px">Issued this ' + ordinal(day) + ' day of ' + MONTHS[m - 1] + ' ' + y + '<br>at ' + esc(c.city || c.addr || '') + ', Philippines.</div>' + sigBlock() + '</div>' +
    '<div class="ft"><span>' + esc(docNo(doc)) + (isStaff(doc.by) ? ' · prepared by ' + esc(whoName(doc.by)) : '') + '</span><span>Issued through DenVoyage</span></div></div>';
}
/* ---------------------------------------------------- consent and referral -- */
function patLine(p) { return [ageOf(p.birth) !== '' ? ageOf(p.birth) + ' years old' : '', p.sex || ''].filter(Boolean).join(', '); }
function medAlerts(p) { return [].concat((p.allergies || []).filter(a => a && a !== 'None').map(a => 'Allergy: ' + a), p.allergyOther ? ['Allergy: ' + p.allergyOther] : [], (p.conditions || []).filter(c => c && c !== 'None'), p.conditionOther ? [p.conditionOther] : [], p.meds ? ['Medicines: ' + p.meds] : []); }
function bxRow(label, val) { return val ? '<div><b>' + label + '</b><span>' + val + '</span></div>' : ''; }
function ulist(list) { return '<ul style="margin:0;padding-left:16px">' + list.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>'; }
function signLine(label, name) { return '<div style="flex:1;text-align:center"><div style="height:46px"></div><div style="border-top:1px solid #14181f;padding-top:5px;font-weight:600;min-height:19px">' + esc(name || '') + '</div><div style="font-size:9.5px;color:#475467;margin-top:2px">' + label + '</div></div>'; }
function consentDoc(doc) {
  const p = S.patients.get(doc.pid) || {}, d = doc.data || {}, c = S.clinic, hasLogo = !!(c.logoId && S.imgs[c.logoId]), al = medAlerts(p);
  const by = d.signer === 'guardian' ? (d.guardian || '') : fullName(p);
  return '<div class="doc a4">' + (hasLogo ? '<div class="wm">' + markHtml() + '</div>' : '') + docHead() +
    '<div class="ti" style="font-size:20px;letter-spacing:4px;margin-top:22px">INFORMED CONSENT</div><div class="nb">FOR DENTAL TREATMENT · NO. ' + esc(docNo(doc)) + '</div>' +
    '<div class="fl" style="margin-top:18px"><div><small>PATIENT</small>' + esc(fullName(p)) + '</div><div><small>AGE / SEX</small>' + esc(patLine(p)) + '</div><div><small>DATE</small>' + esc(dLong(doc.date)) + '</div></div>' +
    '<div class="bx">' + bxRow('PROCEDURE', esc((d.procs || []).join('; '))) + bxRow('TOOTH / AREA', esc((d.teeth || []).join(', '))) + bxRow('ANESTHESIA', esc(d.anes || '')) + bxRow('MEDICAL ALERTS', al.length ? '<span style="color:#b42318;font-weight:600">' + esc(al.join(' · ')) + '</span>' : '') + bxRow('ESTIMATED FEE', d.fee ? esc(peso(d.fee)) : '') + '</div>' +
    '<p style="line-height:1.6;margin:10px 0 4px;font-size:11.5px">The dentist explained to me, in a language I understand, the procedure above, why it is needed, and what may happen if I do not have it.</p>' +
    '<div class="cgrid">' + '<div class="cbox"><div class="ch">POSSIBLE RISKS</div>' + ulist(d.risks || []) + '</div>' + ((d.alts || []).length ? '<div class="cbox"><div class="ch">OTHER OPTIONS EXPLAINED</div>' + ulist(d.alts) + '</div>' : '') + '</div>' +
    '<div class="cbox" style="margin-top:8px"><div class="ch">I UNDERSTAND AND AGREE THAT</div><div class="c2">' + ulist(['I told the dentist my complete medical history, allergies and medicines.', 'No result is guaranteed, and the plan may change during treatment if needed for my safety.', 'I had the chance to ask questions, and my questions were answered.', 'I will follow the after-care instructions and return for follow-up visits.', 'I may withdraw this consent before the procedure starts.']) + '</div></div>' +
    '<p style="line-height:1.6;margin:10px 0 0;font-weight:600;font-size:11.5px">I voluntarily give my consent to the procedure above.</p>' +
    '<div style="display:flex;gap:22px;margin-top:8px;align-items:flex-end">' + signLine(d.signer === 'guardian' ? 'Parent / Guardian' + (d.relation ? ' (' + esc(d.relation) + ')' : '') : 'Patient · Signature over Printed Name', by) + signLine('Witness · Signature over Printed Name', d.witness || '') + '<div style="flex:1.2;display:flex;justify-content:flex-end">' + sigBlock().replace('class="sg"', 'class="sg" style="width:100%"') + '</div></div>' +
    '<div class="ft"><span>' + esc(docNo(doc)) + (isStaff(doc.by) ? ' · prepared by ' + esc(whoName(doc.by)) : '') + '</span><span>Issued through DenVoyage</span></div></div>';
}
function referralDoc(doc) {
  const p = S.patients.get(doc.pid) || {}, d = doc.data || {}, c = S.clinic, hasLogo = !!(c.logoId && S.imgs[c.logoId]), al = medAlerts(p);
  const pron = p.sex === 'Female' ? 'Ms. ' : p.sex === 'Male' ? 'Mr. ' : '';
  return '<div class="doc a4">' + (hasLogo ? '<div class="wm">' + markHtml() + '</div>' : '') + docHead() +
    '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:22px"><div class="ti" style="text-align:left;margin:0;font-size:20px;letter-spacing:4px">REFERRAL LETTER</div>' + (d.urgency === 'Urgent' ? '<span class="al" style="font-size:11px">URGENT</span>' : '') + '</div><div class="nb" style="text-align:left">NO. ' + esc(docNo(doc)) + ' · ' + esc(dLong(doc.date).toUpperCase()) + '</div>' +
    '<div style="margin-top:20px;line-height:1.6"><b>' + esc(d.toName ? d.toName : 'Dear Doctor') + '</b><br>' + esc(d.to || '') + (d.toClinic ? '<br><span style="color:#475467">' + esc(d.toClinic) + '</span>' : '') + '</div>' +
    '<p style="line-height:1.8;margin:16px 0 8px">' + (d.toName ? 'Dear Doctor,<br>' : '') + 'Respectfully referring <b>' + esc(pron + fullName(p)) + '</b>' + (patLine(p) ? ', ' + esc(patLine(p).toLowerCase()) : '') + ', for your evaluation and management. Details below.</p>' +
    '<div class="bx">' + bxRow('REASON', esc((d.reasons || []).join('; '))) + bxRow('FINDINGS', esc((d.findings || []).join('; '))) + bxRow('TOOTH / AREA', esc((d.teeth || []).join(', '))) + bxRow('DONE SO FAR', esc((d.done || []).join('; '))) +
    bxRow('MEDICAL ALERTS', al.length ? '<span style="color:#b42318;font-weight:600">' + esc(al.join(' · ')) + '</span>' : 'None reported') + bxRow('REQUESTED', esc((d.requests || []).join('; '))) + bxRow('ATTACHED', esc((d.attached || []).join(', '))) + bxRow('NOTES', esc(d.notes || '')) + '</div>' +
    '<p style="line-height:1.8">Kindly send your findings and recommendations back to our clinic. Thank you for seeing ' + (p.sex === 'Female' ? 'her' : p.sex === 'Male' ? 'him' : 'the patient') + '.</p>' +
    '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:40px"><div style="font-size:11px;color:#475467;line-height:1.7;border-left:2px solid var(--brand);padding-left:12px">Respectfully,<br>' + esc([c.phone, c.email].filter(Boolean).join(' · ')) + '</div>' + sigBlock() + '</div>' +
    '<div class="ft"><span>' + esc(docNo(doc)) + (isStaff(doc.by) ? ' · prepared by ' + esc(whoName(doc.by)) : '') + '</span><span>Issued through DenVoyage</span></div></div>';
}
function addDays(s, n) { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); }
function rxQty(m) {
  if (m.kind !== 'unit') return m.kind === 'topical' ? '1 tube' : '1 bottle';
  const f = (L.freqs.find(x => x.text === m.freq) || { perDay: 1 }).perDay, days = parseInt(m.days, 10) || 1, dose = m.dose === '½' ? .5 : Number(m.dose) || 1;
  return '#' + Math.ceil(f * days * dose);
}
function rxSig(m) {
  const form = m.kind === 'unit' ? (m.dose === '1' || m.dose === '½' ? m.form : m.form + 's') : '';
  const base = m.kind === 'rinse' ? 'Rinse with ' + m.dose + ' ' + m.freq + ' for ' + m.days + '.' : m.kind === 'topical' ? 'Apply ' + m.dose + ' on the affected area ' + m.freq + ' for ' + m.days + '.' : 'Take ' + m.dose + ' ' + form + ' ' + m.freq + ' for ' + m.days + '.';
  return (base + ' ' + (m.note || '')).replace(/\s+/g, ' ').trim();
}
function rxDoc(doc) {
  const p = S.patients.get(doc.pid) || {}, d = doc.data || {};
  const al = (p.allergies || []).concat(p.allergyOther ? [p.allergyOther] : []).filter(a => a && a !== 'None');
  return '<div class="doc a5"><div class="rh"><div class="l">' + markHtml({ onColor: true }) + '</div><div style="flex:1"><div style="font-size:16px;font-weight:600">' + esc(S.clinic.name) + '</div><div style="font-size:9.5px;opacity:.85">' + esc([S.clinic.addr, S.clinic.phone].filter(Boolean).join(' · ')) + '</div></div></div>' +
    '<div class="fl"><div><small>PATIENT</small>' + esc(fullName(p)) + '</div><div><small>AGE</small>' + esc(ageOf(p.birth)) + '</div><div><small>SEX</small>' + esc(p.sex || '') + '</div></div>' +
    '<div class="fl" style="grid-template-columns:2fr 2fr"><div><small>ADDRESS</small>' + esc(addrOf(p)) + '</div><div><small>DATE</small>' + esc(dLong(doc.date)) + '</div></div>' +
    (al.length ? '<div class="al">ALLERGIES: ' + esc(al.join(', ').toUpperCase()) + '</div>' : '') +
    '<div class="rx">Rx</div>' + (d.items || []).map((m, i) => '<div class="it"><b>' + (i + 1) + '.</b><div style="flex:1"><b>' + esc(m.name) + '</b> ' + esc(m.strength + ' ' + m.form) + '<p>' + esc(rxSig(m)) + '</p></div><b>' + esc(rxQty(m)) + '</b></div>').join('') +
    ((d.postcare || []).length ? '<div style="margin-top:12px;font-size:9px;letter-spacing:1.5px;color:#667085;font-weight:600">AFTER-CARE INSTRUCTIONS</div><ul style="margin:4px 0 0;padding-left:16px;font-size:10.5px;color:#344054">' + d.postcare.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
    '<div style="display:flex;justify-content:flex-end;margin-top:34px">' + sigBlock() + '</div>' +
    '<div style="text-align:center;font-size:8.5px;color:#98a2b3;margin-top:16px">' + esc(docNo(doc)) + ' · Issued through DenVoyage</div></div>';
}
function receiptDoc(doc) {
  const p = S.patients.get(doc.pid) || {}, e = S.pay.get(doc.data.payId) || doc.data.snap || {};
  const row = (a, b) => '<tr><td style="color:#667085;width:42%">' + a + '</td><td>' + b + '</td></tr>';
  return '<div class="doc a5" style="padding-top:10mm">' + docHead() + '<div class="ti" style="font-size:18px;letter-spacing:4px;margin-top:20px">PAYMENT RECEIPT</div><div class="nb">' + esc(docNo(doc)) + '</div>' +
    '<table class="t" style="margin-top:18px;font-size:12px">' + row('Date', esc(dLong(e.date))) + row('Received from', '<b>' + esc(fullName(p)) + '</b> · ' + esc(pno(p))) +
    row('Charge', esc(peso(e.charge))) + (Number(e.disc) ? row('Discount', esc(peso(e.disc)) + ' · ' + esc(e.discType || '')) : '') + row('Amount paid', '<b style="font-size:16px">' + esc(peso(e.paid)) + '</b>') +
    row('Paid by', esc(e.method || '') + (e.ref ? ' · ' + esc(e.ref) : '')) + row('Balance after this', esc(peso(doc.data.balAfter))) + row('Received by', esc(whoName(e.by))) + '</table>' +
    '<p style="font-size:9.5px;color:#98a2b3;margin-top:18px">This acknowledges payment received by ' + esc(S.clinic.name) + '. It is not an official receipt (BIR).</p></div>';
}
function stmtDoc(doc) {
  const p = S.patients.get(doc.pid) || {}, list = ents('pay', doc.pid).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.at < b.at ? -1 : 1);
  let run = 0;
  const trs = list.map(e => { run = n2(run + owedOf(e)); const txs = ents('tx', doc.pid).filter(t => t.date === e.date).flatMap(t => t.treatments || []);
    return '<tr><td>' + esc(dShort(e.date)) + '</td><td>' + esc(txs.join(', ') || (Number(e.charge) ? 'Dental services' : 'Payment')) + '</td><td class="r">' + (Number(e.charge) ? esc(peso(e.charge)) : '') + '</td><td class="r">' + (Number(e.disc) ? esc(peso(e.disc)) : '') + '</td><td class="r">' + (Number(e.paid) ? esc(peso(e.paid)) : '') + '</td><td class="r">' + esc(peso(run)) + '</td></tr>'; }).join('');
  const qrs = (S.clinic.qrs || []).map(q => S.imgs[q.id] ? '<div style="text-align:center"><img src="' + S.imgs[q.id] + '" style="width:110px;height:110px;object-fit:contain"><div style="font-size:9.5px;font-weight:600">' + esc(q.label) + '</div></div>' : '').join('');
  return '<div class="doc a4">' + docHead() + '<div class="ti" style="font-size:20px;letter-spacing:4px">STATEMENT OF ACCOUNT</div><div class="nb">AS OF ' + esc(dLong(doc.date).toUpperCase()) + '</div>' +
    '<p style="margin:20px 0 10px"><b>' + esc(fullName(p)) + '</b> · ' + esc(pno(p)) + '<br><span style="color:#667085;font-size:11px">' + esc([addrOf(p), p.mobile].filter(Boolean).join(' · ')) + '</span></p>' +
    '<table class="t"><tr><th>DATE</th><th>DESCRIPTION</th><th class="r">CHARGES</th><th class="r">DISCOUNT</th><th class="r">PAYMENT</th><th class="r">BALANCE</th></tr>' + trs + '</table>' +
    '<div style="display:flex;justify-content:flex-end;margin-top:14px"><div style="background:var(--brand);color:#fff;border-radius:8px;padding:10px 16px;text-align:right"><div style="font-size:9.5px;letter-spacing:1.5px">AMOUNT DUE</div><div style="font-size:20px;font-weight:600">' + esc(peso(run)) + '</div></div></div>' +
    (qrs ? '<div style="margin-top:26px;font-size:9.5px;letter-spacing:1.5px;color:#667085;font-weight:600">YOU MAY PAY BY</div><div style="display:flex;gap:24px;margin-top:8px">' + qrs + '</div>' : '') +
    '<div class="ft"><span>Statement as of ' + esc(dLong(doc.date)) + '</span><span>Issued through DenVoyage</span></div></div>';
}
function arDoc(h) {
  return '<div class="doc a5" style="padding-top:12mm;--brand:' + DV_NAVY + '"><div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid var(--brand);padding-bottom:12px"><div style="font-size:24px;font-weight:600">Den<span style="color:' + DV_PINK + '">Voyage</span></div><div style="text-align:right;font-size:9px;letter-spacing:2px;color:#667085;font-weight:600">ACKNOWLEDGEMENT RECEIPT<br><span style="color:#14181f;font-size:12px;letter-spacing:1px">' + esc(h.ar) + '</span></div></div>' +
    '<table class="t" style="margin-top:16px;font-size:12px"><tr><td style="color:#667085;width:40%">Received from</td><td><b>' + esc(S.clinic.name) + '</b><div style="font-size:10.5px;color:#667085">' + esc(S.meta.email) + '</div></td></tr><tr><td style="color:#667085">Date received</td><td>' + esc(dLong(h.decidedOn || h.date)) + '</td></tr>' +
    '<tr><td style="color:#667085">For</td><td>DenVoyage ' + ((h.type || S.clinic.kind) === 'student' ? 'Student' : 'Clinic') + ' · ' + (h.plan === 'yearly' ? 'Yearly (12 months)' : 'Monthly (1 month)') + '<br><span style="font-size:10.5px;color:#667085">Service period ' + esc(dShort(h.from)) + ' to ' + esc(dShort(h.to)) + '</span></td></tr><tr><td style="color:#667085">Paid by</td><td>' + esc(h.method || '') + (h.ref ? ' · ref ' + esc(h.ref) : '') + '</td></tr><tr><td style="color:#667085">Amount</td><td><b style="font-size:17px">' + esc(peso(h.amount)) + '</b></td></tr></table>' +
    '<p style="font-size:10px;color:#667085;margin-top:16px">This acknowledges payment received for a DenVoyage subscription. It is not an official receipt or invoice.</p></div>';
}
function docHtml(doc) { DOC_DENT = doc.dent || ''; return doc.type === 'cert' ? certDoc(doc) : doc.type === 'rx' ? rxDoc(doc) : doc.type === 'consent' ? consentDoc(doc) : doc.type === 'ref' ? referralDoc(doc) : doc.type === 'receipt' ? receiptDoc(doc) : stmtDoc(doc); }
/** Shows a document full screen with Print; the browser's Print can also save it as PDF. */
async function showDoc(html, title, size) {
  const c = S.clinic;
  await Promise.all([imgUrl(c.logoId), imgUrl(S.dentist.sigId)].concat((c.qrs || []).map(q => imgUrl(q.id))));
  const html2 = typeof html === 'function' ? html() : html;
  let o = document.getElementById('printv'); if (!o) { o = document.createElement('div'); o.id = 'printv'; document.body.appendChild(o); }
  o.setAttribute('style', brandVars());
  o.innerHTML = '<style>' + DOC_CSS + '@media print{@page{size:' + (size || 'A4') + ';margin:0}}</style><div class="pv-bar"><b>' + esc(title) + '</b><span style="flex:1"></span><button class="btn ghost sm" data-act="closeDoc">Close</button><button class="btn dark sm" data-act="printDoc">Print or Save PDF</button></div><div class="pv-page">' + html2 + '</div>';
  document.body.classList.add('printing');
}
function closeDoc() { const o = document.getElementById('printv'); if (o) o.remove(); document.body.classList.remove('printing'); }
