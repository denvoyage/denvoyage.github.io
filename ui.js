/* DenVoyage 0.6.3 · shared form parts: typed + calendar dates, multi-select dropdowns, tooth chart,
   address picker, sortable headings, landing page. Loaded after views.js. */

/* ---------------------------------------------------------------- dates -- */
const DT = { txt: {}, err: {} };
const CAL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
function isoToDisp(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? m[2] + ' / ' + m[3] + ' / ' + m[1] : ''; }
function maskDate(raw) { const d = String(raw).replace(/\D/g, '').slice(0, 8); let o = d.slice(0, 2); if (d.length > 2) o += ' / ' + d.slice(2, 4); if (d.length > 4) o += ' / ' + d.slice(4); return o; }
function parseDate(raw, kind) {
  const d = String(raw || '').replace(/\D/g, ''); if (!d) return { iso: '' };
  if (d.length !== 6 && d.length !== 8) return { err: 'Type the whole date: MM / DD / YYYY.' };
  const mm = +d.slice(0, 2), dd = +d.slice(2, 4), ys = d.slice(4), cy = new Date().getFullYear(); let yy = +ys;
  if (ys.length === 2) yy = kind === 'future' ? 2000 + yy : (yy > cy % 100 ? 1900 + yy : 2000 + yy);
  if (yy < 1900 || yy > 2100) return { err: 'Check the year: ' + ys + ' is not a real year.' };
  if (mm < 1 || mm > 12) return { err: 'Check the month: 01 to 12.' };
  const dim = new Date(yy, mm, 0).getDate(); if (dd < 1 || dd > dim) return { err: 'Check the day: that month has ' + dim + ' days.' };
  const iso = yy + '-' + String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
  if (kind === 'past' && iso > today()) return { err: 'This date is in the future.' };
  return { iso: iso };
}
function dateKind(path) { return /birth/i.test(path) ? 'past' : /until|valid/i.test(path) ? 'future' : ''; }
function dateField(path, o) {
  const iso = v(path, o.def) || '', k = path.replace('.', '_'), txt = DT.txt[path] !== undefined ? DT.txt[path] : isoToDisp(iso);
  return '<div class="dt' + (DT.err[path] ? ' bad' : '') + '"><input class="in" id="d_' + k + '" data-date="' + path + '" data-kind="' + dateKind(path) + '" inputmode="numeric" placeholder="MM / DD / YYYY" maxlength="14" autocomplete="off" value="' + esc(txt) + '">' +
    '<button type="button" class="dtb" data-act="datePick" data-v="' + path + '" aria-label="Open calendar">' + CAL + '</button><input type="date" class="dtn" tabindex="-1" data-f="' + path + '" id="i_' + k + '" value="' + esc(iso) + '"></div>' +
    '<div class="dterr"' + (DT.err[path] ? '' : ' hidden') + '>' + esc(DT.err[path] || '') + '</div>';
}
const _inp0 = inp;
inp = function (path, o) { o = o || {}; return o.type === 'date' ? dateField(path, o) : _inp0(path, o); };
function dateCommit(el) {
  const path = el.dataset.date, r = parseDate(el.value, el.dataset.kind), box = el.parentNode, er = box.nextElementSibling;
  if (r.err) { DT.txt[path] = el.value; DT.err[path] = r.err; setF(path, ''); }
  else { delete DT.txt[path]; delete DT.err[path]; setF(path, r.iso); el.value = isoToDisp(r.iso); const n = box.querySelector('.dtn'); if (n) n.value = r.iso; }
  box.classList.toggle('bad', !!r.err); if (er && er.classList.contains('dterr')) { er.textContent = r.err || ''; er.hidden = !r.err; }
  if (/^pb\./.test(path)) setTimeout(rerender, 350);
}
function dateErrors() { return Object.keys(DT.err).filter(p => document.querySelector('[data-date="' + p + '"]')); }

/* ------------------------------------------------- multi-select dropdown -- */
const MS = { open: '', q: '', tt: 'adult', cfg: {} };
const TOOTH_WORDS = ['Full mouth', 'Upper', 'Lower'];
function msel(path, opts, o) {
  o = o || {}; MS.cfg[path] = o; const cur = v(path, []) || [], open = MS.open === path, key = path.replace('.', '_');
  let h = '<div class="ms' + (open ? ' open' : '') + '" data-ms="' + path + '"><div class="msb" id="msb_' + key + '" data-act="msOpen" data-v="' + path + '" tabindex="0">' +
    (cur.length ? cur.map(x => '<span class="tg">' + esc(x) + '<i data-act="msTog" data-v="' + path + '" data-x="' + esc(x) + '" aria-label="Remove">✕</i></span>').join('') : '<span class="ph">' + esc(o.ph || 'Choose…') + '</span>') + '</div>';
  if (open) {
    if (o.teeth) h += toothPanel(path, cur);
    else {
      const q = MS.q.trim(), fq = fold(q), all = opts.concat(cur.filter(x => opts.indexOf(x) < 0)), list = q ? all.filter(x => x[0] !== '#' && fold(x).indexOf(fq) >= 0) : all;
      h += '<div class="msm"><input class="in" id="msq_' + key + '" data-msq="' + path + '" placeholder="' + esc(o.sph || 'Search or type…') + '" value="' + esc(MS.q) + '" autocomplete="off"><div class="msl">' +
        list.map(x => { if (x[0] === '#') return '<div class="msg">' + esc(x.slice(1)) + '</div>'; const on = cur.indexOf(x) >= 0; return '<div class="op' + (on ? ' on' : '') + '" data-act="msTog" data-v="' + path + '" data-x="' + esc(x) + '"><span class="cb">' + (on ? '✓' : '') + '</span><span>' + esc(x) + '</span>' + (o.mine && o.mine.indexOf(x) >= 0 ? '<span class="tag">your list</span>' : '') + '</div>'; }).join('') +
        (!list.length ? '<div class="muted sm" style="padding:8px">No match.</div>' : '') + '</div>' +
        (q && o.add && !all.some(x => fold(x) === fq) ? '<div class="op add" data-act="msAdd" data-v="' + path + '">＋ Add “' + esc(q) + '”' + (o.addNote ? ' <span class="muted sm">' + esc(o.addNote) + '</span>' : '') + '</div>' : '') +
        '<div class="msf"><button type="button" class="btn dark sm" data-act="msClose">Done</button></div></div>';
    }
  }
  return h + '</div>';
}
/* FDI tooth chart: drawn teeth by type (incisor, canine, premolar, molar), a gap at the midline, numbers on the outside. */
const FDI_UP = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28], FDI_LO = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
const FDI_UPB = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65], FDI_LOB = [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];
function pickKind(n) { const q = Math.floor(n / 10), d = n % 10, baby = q >= 5; return d <= 2 ? 'i' : d === 3 ? 'c' : baby || d >= 6 ? 'm' : 'p'; }
const PICK_PATHS = {
  i: ['M6.6 17 Q7.8 4 10 1.5 Q12.2 4 13.4 17 Z', 'M5.6 17 L14.4 17 L15.6 30.5 Q10 34 4.4 30.5 Z'],
  c: ['M7 17 Q8.4 1 10 0.5 Q11.6 1 13 17 Z', 'M5.2 17 L14.8 17 L15.4 27 Q12.5 31 10 34.5 Q7.5 31 4.6 27 Z'],
  p: ['M6.4 17 Q7.6 4.5 10 2.5 Q12.4 4.5 13.6 17 Z', 'M4.4 17 L15.6 17 L16.2 28 Q15 32.6 12.6 31 Q10 33.4 7.4 31 Q5 32.6 3.8 28 Z'],
  m: ['M3.2 17 Q3.4 6 5.6 3 Q7.6 8 8.8 17 Z M11.2 17 Q12.4 8 14.4 3 Q16.6 6 16.8 17 Z', 'M1.8 17 L18.2 17 L18.8 28 Q17.6 33 14.8 31 Q12.4 33.4 10 31.2 Q7.6 33.4 5.2 31 Q2.4 33 1.2 28 Z']
};
function pickSvg(n, mark) {
  const k = PICK_PATHS[pickKind(n)], up = [1, 2, 5, 6].indexOf(Math.floor(n / 10)) >= 0, baby = n >= 50;
  const g = '<g' + (up ? '' : ' transform="translate(0 36) scale(1 -1)"') + '>' + (baby ? '<g transform="translate(1.5 3) scale(.85)">' : '') +
    '<path class="tr" fill="#f6f4ef" stroke="#a8a29a" stroke-width=".8" d="' + k[0] + '"/><path class="tk" fill="' + (mark ? '#fde8e7' : '#fff') + '" stroke="' + (mark ? '#b42318' : '#667085') + '" stroke-width="1" d="' + k[1] + '"/>' + (mark === 'X' ? '<path class="tx" fill="none" stroke="#b42318" stroke-width="2" stroke-linecap="round" d="M3 4 L17 33 M17 4 L3 33"/>' : '') + (baby ? '</g>' : '') + '</g>';
  return '<svg viewBox="0 0 20 36" aria-hidden="true">' + g + '</svg>';
}
function toothPanel(path, cur) {
  const baby = MS.tt === 'baby', up = baby ? FDI_UPB : FDI_UP, lo = baby ? FDI_LOB : FDI_LO, half = up.length / 2;
  const cell = (n, top) => { const on = cur.indexOf(String(n)) >= 0; return '<button type="button" class="tc ' + (top ? 'tup' : 'tlo') + (on ? ' on' : '') + '" data-act="msTog" data-v="' + path + '" data-x="' + n + '" aria-pressed="' + on + '" aria-label="Tooth ' + n + '"><b>' + n + '</b>' + pickSvg(n) + '</button>'; };
  const row = (list, top) => '<div class="trow2" style="grid-template-columns:repeat(' + half + ',1fr) 10px repeat(' + half + ',1fr)">' + list.slice(0, half).map(n => cell(n, top)).join('') + '<i class="tmid"></i>' + list.slice(half).map(n => cell(n, top)).join('') + '</div>';
  return '<div class="msm tp"><div class="tpbar"><button type="button" class="pill' + (!baby ? ' on' : '') + '" data-act="ttTab" data-v="adult">Adult</button><button type="button" class="pill' + (baby ? ' on' : '') + '" data-act="ttTab" data-v="baby">Baby Teeth</button><span class="sp"></span>' +
    TOOTH_WORDS.map(w => '<button type="button" class="pill' + (cur.indexOf(w) >= 0 ? ' on' : '') + '" data-act="msTog" data-v="' + path + '" data-x="' + w + '">' + w + '</button>').join('') + '</div>' +
    '<div class="tchart' + (baby ? ' baby' : '') + '"><div class="tql"><span>Upper right</span><span>Upper left</span></div>' + row(up, true) + '<div class="tocc"></div>' + row(lo, false) + '<div class="tql"><span>Lower right</span><span>Lower left</span></div></div>' +
    '<div class="tleg"><span>← Patient\'s right</span><span>' + (cur.filter(x => /^\d+$/.test(x)).length ? cur.filter(x => /^\d+$/.test(x)).length + ' selected' : 'Tap the teeth') + '</span><span>Patient\'s left →</span></div><div class="msf"><button type="button" class="btn dark sm" data-act="msClose">Done</button></div></div>';
}
function msToggle(path, x) {
  const o = MS.cfg[path] || {}; let cur = (getF(path) || []).slice(); const i = cur.indexOf(x);
  if (i >= 0) cur.splice(i, 1);
  else if (o.teeth) { if (TOOTH_WORDS.indexOf(x) >= 0) cur = [x]; else { cur = cur.filter(t => TOOTH_WORDS.indexOf(t) < 0); cur.push(x); } }
  else if (x === 'None') cur = ['None'];
  else { cur = cur.filter(t => t !== 'None'); cur.push(x); }
  if (o.teeth) cur.sort((a, b) => (+a || 0) - (+b || 0));
  setF(path, cur);
}
function msFocus(path) { const el = document.getElementById('msq_' + path.replace('.', '_')); if (el) el.focus(); }

/* --------------------------------------------------------------- address -- */
function addrBlock(form) {
  const st = inp(form + '.street', { ph: 'e.g. 12 Lacson St., Villa Angela Subd.' });
  if (!PLACES) { if (!placesLoading) { placesLoading = true; fetch('places.json').then(r => r.json()).then(j => { PLACES = j; rerender(); }).catch(() => { placesLoading = false; }); } return fld('Bldg &amp; Street', st) + '<div class="muted sm">Loading provinces, cities and barangays…</div>'; }
  const prov = v(form + '.prov'), city = v(form + '.city'), cities = prov && PLACES[prov] ? Object.keys(PLACES[prov]) : [], brgys = prov && city && PLACES[prov] && PLACES[prov][city] ? PLACES[prov][city] : [];
  return '<div class="row2">' + fld('Bldg &amp; Street', st) + fld('Province', sel(form + '.prov', Object.keys(PLACES), { blank: '— Province —' })) + '</div>' +
    '<div class="row2">' + fld('City / Municipality', sel(form + '.city', cities, { blank: prov ? '— City / Municipality —' : 'Choose the province first' })) + fld('Barangay', sel(form + '.brgy', brgys, { blank: city ? '— Barangay —' : 'Choose the city first' })) + '</div>';
}
addrFields = function () { return addrBlock('pf'); };
function addrLine(f) { return f.prov || f.brgy ? [f.street, f.brgy ? 'Brgy. ' + f.brgy : '', f.city, f.prov].filter(x => String(x || '').trim()).join(', ') : String(f.street || f.addr || '').trim(); }

/* ------------------------------------------------------ sortable headings -- */
function sortTh(form, key, label, cls) {
  const on = v(form + '.sk') === key, dir = v(form + '.sd', 'desc');
  return '<th class="sth' + (cls ? ' ' + cls : '') + (on ? ' on' : '') + '" data-act="sortBy" data-form="' + form + '" data-v="' + key + '">' + label + (on ? (dir === 'asc' ? ' ▲' : ' ▼') : ' <span class="sa">↕</span>') + '</th>';
}
function sortList(list, form, getters, defKey, defDir) {
  const k = v(form + '.sk', defKey), d = v(form + '.sd', defDir || 'desc'), g = getters[k] || getters[defKey], m = d === 'asc' ? 1 : -1;
  return list.sort((a, b) => { const x = g(a), y = g(b); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x || '').localeCompare(String(y || ''))) * m; });
}

/* ------------------------------------------------------------- actions -- */
Object.assign(ACT, {
  datePick: el => { const n = document.getElementById('i_' + el.dataset.v.replace('.', '_')); if (!n) return; try { n.showPicker(); } catch (e) { n.focus(); n.click(); } },
  msOpen: el => { const p = el.dataset.v; MS.open = MS.open === p ? '' : p; MS.q = ''; rerender(); if (MS.open) msFocus(p); },
  msClose: () => { MS.open = ''; MS.q = ''; rerender(); },
  msTog: el => { msToggle(el.dataset.v, el.dataset.x); rerender(); if (MS.open === el.dataset.v) msFocus(el.dataset.v); },
  msAdd: async el => {
    const p = el.dataset.v, o = MS.cfg[p] || {}, q = MS.q.trim().replace(/\s+/g, ' '); if (!q) return;
    msToggle(p, q); MS.q = '';
    if (o.addTo === 'clinicTx' && (S.clinic.customTx || []).indexOf(q) < 0 && L.treatments.indexOf(q) < 0) {
      try { await commit('clinic.set', 'clinic', { customTx: (S.clinic.customTx || []).concat([q]) }); toast('“' + esc(q) + '” added to your treatment list.'); } catch (e) { fail(e); }
    }
    rerender(); msFocus(p);
  },
  ttTab: el => { MS.tt = el.dataset.v; rerender(); },
  sortBy: el => { const f = el.dataset.form, k = el.dataset.v; if (v(f + '.sk') === k) setF(f + '.sd', v(f + '.sd', 'desc') === 'asc' ? 'desc' : 'asc'); else { setF(f + '.sk', k); setF(f + '.sd', k === 'name' || k === 'no' ? 'asc' : 'desc'); } rerender(); }
});

/* --------------------------------------------------------- event hooks -- */
document.addEventListener('click', e => {
  if (MS.open && !e.target.closest('.ms')) { MS.open = ''; MS.q = ''; if (!e.target.closest('[data-act],[data-chip],[data-sw]')) rerender(); }
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act;
  if (/^(save|setupNext|setupFinish|issue|bpSend|importGo|moveGo)/.test(a) && document.activeElement && document.activeElement.dataset && document.activeElement.dataset.date) dateCommit(document.activeElement);
  if (/^(save|setupNext|setupFinish|issue|importGo|moveGo)/.test(a) && dateErrors().length) { e.stopImmediatePropagation(); e.preventDefault(); toast('Fix the date marked in red first.'); const el = document.querySelector('.dt.bad input'); if (el) el.focus(); }
}, true);
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.date) { const m = maskDate(t.value); if (m !== t.value) t.value = m; DT.txt[t.dataset.date] = m; }
  if (t.dataset.msq) { MS.q = t.value; clearTimeout(t._rt); t._rt = setTimeout(rerender, 120); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.date) { e.stopImmediatePropagation(); dateCommit(t); return; }
  if (t.dataset.f && t.type === 'date') { delete DT.txt[t.dataset.f]; delete DT.err[t.dataset.f]; }
  if (t.dataset.f && t.tagName === 'SELECT') { const m = /^(\w+)\.(prov|city)$/.exec(t.dataset.f); if (m && m[1] !== 'pf') { if (m[2] === 'prov') setF(m[1] + '.city', ''); setF(m[1] + '.brgy', ''); } }
}, true);
document.addEventListener('keydown', e => {
  const t = e.target;
  if (t.dataset && t.dataset.msq) {
    if (e.key === 'Escape') { MS.open = ''; MS.q = ''; rerender(); const b = document.getElementById('msb_' + t.dataset.msq.replace('.', '_')); if (b) b.focus(); }
    if (e.key === 'Enter') { e.preventDefault(); const add = document.querySelector('.ms.open .op.add'), ops = document.querySelectorAll('.ms.open .msl .op'); if (ops.length === 1) ops[0].click(); else if (add) add.click(); }
  }
  if (t.classList && t.classList.contains('msb') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t.click(); }
  if (t.dataset && t.dataset.date && e.key === 'Enter') { e.preventDefault(); dateCommit(t); }
});
const _go0 = go;
go = function (r) { DT.txt = {}; DT.err = {}; MS.open = ''; MS.q = ''; _go0(r); };

/* --------------------------------------------------------- landing page -- */
const LP_FEAT = [['<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/>', 'Patients &amp; Treatments', 'Medical history, allergy alerts, treatments by tooth, X-rays and files, search in a second.'],
  ['<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/>', 'Payments &amp; Balances', 'Charges, discounts, GCash and cash payments, who still owes, statements.'],
  ['<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>', 'Certificates &amp; Prescriptions', 'Printed with your logo, colours and the dentist\'s signature.'],
  ['<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>', 'Any Device, Even Offline', 'Phone, tablet or computer. Saves when the internet drops.']];
const LP_FAQ = [['Do I need a credit card or GCash to sign up?', 'No. Signing up asks for no payment details at all, and nothing is ever charged automatically. You pay only if you choose to continue after your 30 free days.'],
  ['What happens after the 30 free days if I don\'t pay?', 'Clinics get 7 more days to decide, then the app becomes read-only. Student accounts become view-only right away. Either way, your records stay safe in your Google Drive and you can still open, print and download them.'],
  ['What is the dental student plan?', 'A separate version for your clinicals: patient records, files and X-rays, the forms your clinic cases need, and a case requirements tracker. 30 days free, then ₱99 a month or ₱990 a year.'],
  ['How does the yearly plan work?', 'Pay for 10 months and use it for 12. Clinics pay ₱3,990 a year and students ₱990 a year. It never renews by itself.'],
  ['Where are my patient records kept?', 'In your own Google Drive. DenVoyage never stores them, and you can download everything as Excel any time.'],
  ['Do I need to install anything?', 'No. Open denvoyage.com, sign in with your Google account, and you are ready in a few minutes.'],
  ['Can my team use it?', 'Yes. The Clinic plan includes 2 dentists and 2 staff, each with their own PIN. Both dentists can sign documents. You choose what staff can see and do.'], ['Can patients book online?', 'Yes, on the Clinic plan. Your clinic gets its own booking link and QR code. Requests appear in Appointments for you to accept, and reminders go out by SMS, Viber or Messenger from your own phone at no extra cost.'],
  ['Can I bring my records from another system?', 'Yes. Upload the export from MyMedsPH, SeriousMD, Open Dental, Excel or Google Sheets and DenVoyage brings in your patients and balances.'],
  ['How do I pay?', 'GCash or any bank app through InstaPay QR. Send the receipt in the app; you get an acknowledgement receipt once it is checked.'],
  ['Who do I contact?', 'Email <b>denvoyage.team@gmail.com</b>, or use Help &amp; Support inside the app.']];
function lpBtn(label, dark, kind) { return '<button class="lpb' + (dark ? ' dk' : '') + '" data-act="connect"' + (kind ? ' data-signup="' + kind + '"' : '') + (S.gis ? '' : ' disabled') + '>' + GLOGO + esc(S.gis ? label : 'Loading Google…') + '</button>'; }
/* A sign-up button for a clinic or a student remembers the choice, so the welcome screen has it picked. */
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-signup]'); if (b) { try { localStorage.setItem('dvPreKind', b.dataset.signup); } catch (x) { } } }, true);
function lpYear() { return localStorage.getItem('dvLpYear') === '1'; }
ACT.lpPlan = el => { try { localStorage.setItem('dvLpYear', el.dataset.v === 'y' ? '1' : '0'); } catch (x) { } rerender(); };
vSignin = function () {
  const ic = d => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const y = lpYear();
  const card = (name, m, yr, save, list, btn, kind, dark) => '<div class="lppc' + (dark ? '' : ' alt') + '"><div class="lpbn">' + name + '</div><div class="lpam">₱' + (y ? yr : m) + ' <small>/ ' + (y ? 'year' : 'month') + '</small></div>' +
    '<div class="lpsv">' + (y ? '₱' + m + ' × 10 months, use it for 12. You save ₱' + save + '.' : 'After 30 free days. Or ₱' + yr + ' a year.') + '</div><ul>' + list.map(x => '<li>' + x + '</li>').join('') + '</ul>' + lpBtn(btn, true, kind) + '</div>';
  return '<div class="lp"><div class="lpn"><div class="lpw">Den<span>Voyage</span></div><a href="#lp-f">Features</a><a href="#lp-p">Pricing</a><a href="#lp-q">Questions</a><span class="sp"></span>' + lpBtn('Sign In') + '</div>' +
    (S.lastErr ? '<div class="lpwrap"><div class="note bad">' + esc(S.lastErr) + '</div></div>' : '') + (S.busy ? '<div class="lpwrap"><div class="note">' + esc(S.busy) + '</div></div>' : '') +
    '<div class="lph"><div><span class="lpk">For Philippine dental clinics and dental students</span><h1>Patient records, payments and documents. In one simple app.</h1><p class="lpl">DenVoyage keeps your records in your own Google Drive, prints certificates and prescriptions with your logo, and shows who still owes, on any device.</p>' +
    '<div class="lpc">' + lpBtn('Sign Up Today', true) + '<a class="lpb" href="#lp-f">See How It Works</a></div>' +
    '<div class="lprf"><span>✓ No payment details needed</span><span>✓ Nothing is charged automatically</span><span>✓ 30 days free to use every feature</span></div>' +
    '<div class="lpfine">Sign up with your Google account. Clinics and dental students get 30 days free. After that, ₱399 a month for clinics or ₱99 a month for students, only if you choose to continue.</div></div>' +
    '<div class="lps"><img src="img/home.jpg" alt="DenVoyage home screen" loading="lazy"></div></div>' +
    '<div class="lpt"><span>🔒 <b>Your records stay in your Google Drive</b></span><span>💳 <b>No card, no automatic charges</b></span><span>📱 <b>Phone, tablet, computer</b></span><span>🇵🇭 <b>PRC, PTR and barangays built in</b></span></div>' +
    '<div class="lpsec" id="lp-f"><h2>Everything a clinic needs every day</h2><p class="lpsub">Simple screens, big buttons, nothing to install.</p><div class="lpg4">' + LP_FEAT.map(f => '<div class="lpfc"><div class="lpi">' + ic(f[0]) + '</div><b>' + f[1] + '</b><p>' + f[2] + '</p></div>').join('') + '</div>' +
    '<div class="lpstu"><div class="lpi">🎓</div><div style="flex:1"><b>Dental student? <span class="lpnew">NEW</span></b><p>A separate student version for your clinical cases: patient records, the forms your clinicals need, and a case requirements tracker. 30 days free, then ₱99 a month.</p></div>' + lpBtn('Sign Up as a Student', false, 'student') + '</div></div>' +
    '<div class="lpsec" id="lp-p"><div class="lppr2"><div class="lpph"><div><h2>Try it first. Pay only if you stay.</h2><p>No payment details to sign up and nothing charged automatically. Every feature is free for 30 days.</p></div>' +
    '<div class="lptg"><button class="' + (y ? '' : 'on') + '" data-act="lpPlan" data-v="m">Monthly</button><button class="' + (y ? 'on' : '') + '" data-act="lpPlan" data-v="y">Yearly <small>2 months free</small></button></div></div><div class="lpcards">' +
    card('DENTAL CLINIC', '399', '3,990', '798', ['2 dentists + 2 staff accounts', 'Appointments, online booking and free reminders', 'FDI tooth chart (adult and child)', 'Unlimited patients and devices', 'Certificates, prescriptions, receipts, statements', 'X-rays and files for each patient', 'Bring in records from your old system', 'Records in your own Google Drive'], 'Sign Up Your Clinic', 'clinic', true) +
    card('DENTAL STUDENT', '99', '990', '198', ['1 Student account, for your clinicals', 'Patient records, FDI tooth chart and appointments', 'Files and X-rays for each patient', 'Case history, oral exam, treatment plan, consent, progress notes, medical clearance', 'Case requirements tracker', 'Your school\'s logo and colours, if you like', 'Records in your own Google Drive'], 'Sign Up as a Student', 'student', false) + '</div></div></div>' +
    '<div class="lpsec" id="lp-q"><h2>Questions</h2><p class="lpsub">Short answers to what clinics and students ask first.</p><div class="lpfq">' + LP_FAQ.map(q => '<div class="lpq"><b>' + q[0] + '</b><p>' + q[1] + '</p></div>').join('') + '</div></div>' +
    '<div class="lpft"><span>© ' + new Date().getFullYear() + ' DenVoyage</span><span class="sp"></span><a href="privacy.html">Privacy Policy</a><a href="terms.html">Terms of Service</a><a href="mailto:denvoyage.team@gmail.com">Contact</a></div></div>';
};
