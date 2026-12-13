/* DenVoyage 0.6.2 · Bring In Records: patients, balances, treatment history, payments and pictures from another system.
   Files are read on this device and saved to the clinic's own Google Drive only. */
const SYSTEMS = [['Philippine cloud systems', ['MyMedsPH', 'SeriousMD', 'MyCure', 'mWell MD', 'PPD Clinic']], ['Dental software', ['Open Dental (standard or customized)', 'Dentrix', 'Eaglesoft', 'Curve Dental']], ['Spreadsheets', ['Excel', 'Google Sheets']], ['Other', ['Other system', 'Paper records only']]];
const OD_Q = [
  ['Patients', 'patients.csv', 'SELECT p.PatNum, p.LName, p.FName, p.MiddleI, p.Gender, p.Birthdate, p.WirelessPhone, p.HmPhone, p.Email, p.Address, p.City, p.State, p.EstBalance FROM patient p WHERE p.PatStatus <> 4 ORDER BY p.PatNum;'],
  ['Treatments Done', 'treatments.csv', 'SELECT pl.PatNum, pl.ProcDate, pc.ProcCode, pc.Descript, pl.ToothNum, pl.Surf, pl.ProcFee FROM procedurelog pl INNER JOIN procedurecode pc ON pc.CodeNum = pl.CodeNum WHERE pl.ProcStatus = 2 ORDER BY pl.PatNum, pl.ProcDate;'],
  ['Payments', 'payments.csv', 'SELECT PatNum, PayDate, PayAmt, PayNote FROM payment ORDER BY PatNum, PayDate;'],
  ['Allergies & Medical', 'medical.csv', "SELECT a.PatNum, 'Allergy' AS Kind, ad.Description AS Item FROM allergy a INNER JOIN allergydef ad ON ad.AllergyDefNum = a.AllergyDefNum UNION ALL SELECT d.PatNum, 'Condition' AS Kind, dd.DiseaseName AS Item FROM disease d INNER JOIN diseasedef dd ON dd.DiseaseDefNum = d.DiseaseDefNum;"]];
const KINDS = { pat: 'Patients', tx: 'Treatments Done', pay: 'Payments', med: 'Allergies & Medical', skip: 'Skip this file' };
const FIELDS = {
  pat: [['oldNo', 'Old Patient No.', ['patnum', 'patient id', 'patient no', 'patient number', 'chart no', 'chart number', 'chart', 'id', 'no']], ['full', 'Full Name (split into Last, First, M.I.)', ['patient name', 'full name', 'name', 'patient']],
    ['last', 'Last Name', ['lname', 'last name', 'lastname', 'surname', 'family name', 'apelyido']], ['first', 'First Name', ['fname', 'first name', 'firstname', 'given name']], ['middle', 'M.I.', ['middlei', 'middle initial', 'middle name', 'middle', 'mi']],
    ['sex', 'Sex', ['gender', 'sex']], ['birth', 'Birthdate', ['birthdate', 'birth date', 'date of birth', 'dob', 'bday', 'birthday']], ['mobile', 'Mobile', ['wirelessphone', 'mobile', 'mobile number', 'cellphone', 'cell', 'contact no', 'contact number', 'contact', 'phone', 'hmphone', 'telephone']],
    ['email', 'Email', ['email', 'e mail']], ['street', 'Bldg & Street / Address', ['address', 'address1', 'street', 'address line 1', 'home address']], ['brgy', 'Barangay', ['barangay', 'brgy']], ['city', 'City / Municipality', ['city', 'municipality', 'town']], ['prov', 'Province', ['province', 'state']],
    ['balance', 'Opening Balance', ['estbalance', 'baltotal', 'balance', 'outstanding', 'amount due', 'due']], ['allergies', 'Allergies', ['allergies', 'allergy']], ['conditions', 'Medical Conditions', ['medical conditions', 'conditions', 'medical history', 'problems']], ['notes', 'Notes', ['notes', 'remarks', 'comments', 'note']]],
  tx: [['oldNo', 'Old Patient No.', ['patnum', 'patient id', 'patient no', 'patient number', 'chart no', 'id']], ['full', 'Patient Name', ['patient name', 'full name', 'name', 'patient']], ['date', 'Date', ['procdate', 'treatment date', 'visit date', 'date']],
    ['name', 'Treatment', ['descript', 'description', 'treatment', 'procedure', 'service']], ['code', 'Code', ['proccode', 'code']], ['tooth', 'Tooth No.', ['toothnum', 'tooth no', 'tooth number', 'tooth']], ['surface', 'Surface', ['surf', 'surface']], ['fee', 'Fee (kept as a note)', ['procfee', 'fee', 'charge', 'price', 'amount']], ['notes', 'Notes', ['notes', 'remarks', 'note']]],
  pay: [['oldNo', 'Old Patient No.', ['patnum', 'patient id', 'patient no', 'patient number', 'chart no', 'id']], ['full', 'Patient Name', ['patient name', 'full name', 'name', 'patient']], ['date', 'Date', ['paydate', 'payment date', 'date']], ['amount', 'Amount Paid', ['payamt', 'amount paid', 'paid', 'payment', 'amount']], ['method', 'Method', ['paytype', 'method', 'mode']], ['notes', 'Notes', ['paynote', 'notes', 'remarks', 'reference', 'note']]],
  med: [['oldNo', 'Old Patient No.', ['patnum', 'patient id', 'patient no', 'patient number', 'id']], ['full', 'Patient Name', ['patient name', 'name', 'patient']], ['kind', 'Allergy or Condition', ['kind', 'type', 'category']], ['item', 'Allergy / Condition', ['item', 'description', 'diseasename', 'allergy', 'condition', 'problem']]]
};
const IMP = { step: 0, sys: '', files: [], imgs: [], map: {}, res: null, busy: '', pct: 0, done: null, up: null };
const XLSX_URL = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';

/* ------------------------------------------------------------ reading -- */
function parseDelim(text) {
  text = text.replace(/^\uFEFF/, ''); const first = text.split(/\r?\n/)[0] || '';
  const d = ['\t', ',', ';'].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"' && cur === '') q = true; else if (ch === d) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x !== '')) rows.push(row); row = []; }
    else cur += ch;
  }
  row.push(cur); if (row.some(x => x !== '')) rows.push(row);
  return rows;
}
async function readTable(file) {
  if (/\.(xlsx|xlsm|xls|ods)$/i.test(file.name)) {
    await loadScript(XLSX_URL); const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
    return wb.SheetNames.map(n => ({ name: file.name + (wb.SheetNames.length > 1 ? ' · ' + n : ''), rows: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }) })).filter(t => t.rows.length > 1);
  }
  return [{ name: file.name, rows: parseDelim(await file.text()) }];
}
const sq = x => fold(x).replace(/ /g, ''), hf = h => sq(String(h));
function guessKind(H) {
  const has = ks => ks.map(sq).some(k => H.some(x => x === k || (k.length > 3 && x.indexOf(k) >= 0))), sc = { pat: 0, tx: 0, pay: 0, med: 0 };
  if (has(['procdate', 'descript', 'proccode', 'treatment', 'procedure', 'tooth'])) sc.tx += 3;
  if (has(['payamt', 'paydate', 'amount paid', 'payment'])) sc.pay += 3;
  if ((has(['allergy', 'disease', 'condition', 'problem']) || (H.indexOf('item') >= 0 && H.indexOf('kind') >= 0)) && H.length <= 5) sc.med += 4;
  if (has(['lname', 'last name', 'fname', 'first name', 'birthdate', 'gender', 'sex', 'mobile', 'address', 'patient name'])) sc.pat += 2;
  if (has(['birthdate', 'gender', 'address', 'wirelessphone'])) sc.pat += 2;
  const best = Object.keys(sc).sort((a, b) => sc[b] - sc[a])[0];
  return sc[best] ? best : 'pat';
}
function guessMap(kind, H) {
  const m = {}, used = new Set();
  (FIELDS[kind] || []).forEach(([key, , syn]) => {
    const sy = syn.map(sq); let i = H.findIndex((h, j) => !used.has(j) && sy.indexOf(h) >= 0);
    if (i < 0) i = H.findIndex((h, j) => !used.has(j) && sy.some(s => s.length > 4 && h.indexOf(s) >= 0));
    if (i >= 0) { m[i] = key; used.add(i); }
  });
  if (kind === 'pat' && Object.values(m).indexOf('last') >= 0) Object.keys(m).forEach(i => { if (m[i] === 'full') delete m[i]; });
  return m;
}
async function addImportFiles(list) {
  const arr = Array.from(list); IMP.busy = 'Reading ' + arr.length + ' file' + (arr.length === 1 ? '' : 's') + '…'; rerender();
  for (const f of arr) {
    const path = f.webkitRelativePath || f._path || f.name;
    if (/\.(jpe?g|png|gif|bmp|tiff?|dcm|pdf|heic|webp)$/i.test(f.name) && (path.indexOf('/') >= 0 || !/\.(pdf)$/i.test(f.name))) { IMP.imgs.push({ file: f, path: path }); continue; }
    if (!/\.(csv|txt|tsv|xlsx|xlsm|xls|ods)$/i.test(f.name)) continue;
    try {
      for (const t of await readTable(f)) {
        const head = (t.rows[0] || []).map(x => String(x).trim()), H = head.map(hf), kind = guessKind(H);
        IMP.files.push({ name: t.name, head: head, rows: t.rows.slice(1).filter(r => r.some(x => String(x).trim() !== '')), kind: kind, map: guessMap(kind, H), sure: !!(kind !== 'pat' || H.some(h => /lname|lastname|patientname|fname|firstname/.test(h))) });
      }
    } catch (e) { toast('Could not read ' + esc(f.name) + ': ' + esc(e.message)); }
  }
  IMP.busy = ''; if (IMP.step === 0 && (IMP.files.length || IMP.imgs.length)) IMP.step = 1; rerender();
}

/* ------------------------------------------------------------ cleaning -- */
const cell = (r, m, key) => { const i = Object.keys(m).find(k => m[k] === key); if (i === undefined) return ''; const x = r[Number(i)]; return x instanceof Date ? x : String(x === undefined || x === null ? '' : x).trim(); };
function impDate(x) {
  if (!x) return ''; if (x instanceof Date) return isNaN(x) ? '' : x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  const s = String(x).trim(); let m;
  if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Date.UTC(1899, 11, 30) + Number(s) * 86400000); return d.toISOString().slice(0, 10); }
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) { if (+m[1] < 1900) return ''; return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0'); }
  if ((m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/.exec(s))) { let a = +m[1], b = +m[2], y = +m[3]; if (y < 100) y += y > new Date().getFullYear() % 100 ? 1900 : 2000; if (a > 12 && b <= 12) [a, b] = [b, a]; if (a > 12 || b > 31 || y < 1900) return ''; return y + '-' + String(a).padStart(2, '0') + '-' + String(b).padStart(2, '0'); }
  const d = new Date(s); return isNaN(d) || d.getFullYear() < 1900 ? '' : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function impSex(x) { const s = fold(x); return s === '0' || /^m(ale)?$|^lalaki/.test(s) ? 'Male' : s === '1' || /^f(emale)?$|^babae/.test(s) ? 'Female' : s === '2' || /other|unknown/.test(s) ? 'Others' : ''; }
function impMobile(x) { let d = String(x || '').replace(/\D/g, ''); if (d.indexOf('63') === 0 && d.length === 12) d = '0' + d.slice(2); if (d.length === 10 && d[0] === '9') d = '0' + d; return d.length === 11 ? d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7) : String(x || '').trim(); }
function impNum(x) { const n = Number(String(x || '').replace(/[₱,\s]|PHP/gi, '')); return isFinite(n) ? n2(n) : 0; }
function splitName(s) {
  s = String(s || '').replace(/\s+/g, ' ').trim(); if (!s) return {};
  let last, rest; if (s.indexOf(',') > 0) { last = s.slice(0, s.indexOf(',')).trim(); rest = s.slice(s.indexOf(',') + 1).trim(); } else { const w = s.split(' '); last = w.pop(); rest = w.join(' '); }
  const w = rest.split(' '), mi = w.length > 1 && /^[A-Za-zÑñ]\.?$/.test(w[w.length - 1]) ? w.pop() : '';
  return { last: last, first: w.join(' '), middle: mi.replace('.', '') };
}
function tc(s) { return String(s || '').toLowerCase().replace(/(^|[\s\-'])([a-zñ])/g, (m, a, b) => a + b.toUpperCase()); }
let PLACE_IDX = null;
function placeOf(rec) {
  if (!PLACES) return; if (!PLACE_IDX) { PLACE_IDX = []; Object.keys(PLACES).forEach(pv => Object.keys(PLACES[pv]).forEach(c => PLACE_IDX.push([pv, c, fold(c).replace(/^city of /, '').replace(/ city$/, '')]))); }
  const txt = fold([rec.street, rec.brgy, rec.city, rec.prov].join(' ')); let hit = null;
  const t2 = ' ' + txt + ' ', score = x => x[2].length + (t2.indexOf(' ' + fold(x[0]) + ' ') >= 0 || (rec.prov && fold(rec.prov) === fold(x[0])) ? 100 : 0) + (t2.indexOf(' ' + fold(x[1]) + ' ') >= 0 ? 10 : 0) + (rec.city && fold(rec.city) === fold(x[1]) ? 20 : 0) + (/ city$/i.test(x[1]) ? 5 : 0);
  if (rec.city) { const fc = fold(rec.city).replace(/^city of /, '').replace(/ city$/, ''); hit = PLACE_IDX.filter(x => x[2] === fc).sort((a, b) => score(b) - score(a))[0] || null; }
  if (!hit) hit = PLACE_IDX.filter(x => x[2].length > 3 && t2.indexOf(' ' + x[2] + ' ') >= 0).sort((a, b) => score(b) - score(a))[0] || null;
  if (!hit) return; rec.prov = hit[0]; rec.city = hit[1];
  const bl = PLACES[hit[0]][hit[1]] || [], fb = fold(rec.brgy || ''), b = bl.find(x => fold(x) === fb) || bl.filter(x => fold(x).length > 3 && t2.indexOf(' ' + fold(x) + ' ') >= 0).sort((a, c) => (t2.lastIndexOf(' ' + fold(c) + ' ') - t2.lastIndexOf(' ' + fold(a) + ' ')) || c.length - a.length)[0];
  if (b) rec.brgy = b; else rec.brgy = '';
  let st = String(rec.street || '').replace(/\b(brgy\.?|barangay)(?=\s|,|$)/ig, ' ');
  [hit[1], rec.brgy, hit[0]].forEach(w => { if (w) st = st.replace(new RegExp('(^|[,\\s])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[,\\s]|$)', 'ig'), '$1'); });
  rec.street = st.replace(/\s+/g, ' ').replace(/(\s*,\s*)+/g, ', ').replace(/^[,\s]+|[,\s]+$/g, '').trim();
}
function buildImport() {
  const pats = [], byOld = new Map(), byName = new Map(), probs = [], txs = [], pays = [], tnames = new Map();
  let noName = 0, badDate = 0, credits = 0, unlinked = 0;
  IMP.files.filter(f => f.kind === 'pat').forEach(f => f.rows.forEach((r, ri) => {
    const g = k => cell(r, f.map, k); let n = { last: g('last'), first: g('first'), middle: g('middle') };
    if ((!n.last || !n.first) && g('full')) n = Object.assign(splitName(g('full')), n.last && n.first ? n : {});
    if (!n.last || !n.first) { noName++; probs.push([f.name, ri + 2, 'No name: skipped']); return; }
    const braw = g('birth'), birth = impDate(braw); if (braw && !birth && !/^0{3,4}\d?[-\/]/.test(String(braw))) { badDate++; probs.push([f.name, ri + 2, 'Birthdate “' + braw + '” unreadable: kept blank']); }
    const rec = { oldNo: String(g('oldNo')).replace(/\.0$/, ''), last: tc(n.last), first: tc(n.first), middle: String(n.middle || '').replace(/[^A-Za-zÑñ]/g, '').charAt(0).toUpperCase(), sex: impSex(g('sex')), birth: birth, mobile: impMobile(g('mobile')), email: g('email'),
      street: g('street'), brgy: g('brgy'), city: g('city'), prov: g('prov'), balance: impNum(g('balance')), allergies: g('allergies') ? String(g('allergies')).split(/\s*[,;\/]\s*/).filter(Boolean) : [], conditions: g('conditions') ? String(g('conditions')).split(/\s*[,;\/]\s*/).filter(Boolean) : [], notes: g('notes'), tx: [], pay: [] };
    if (rec.balance < 0) { credits++; rec.balance = 0; }
    placeOf(rec);
    if (rec.oldNo && byOld.has(rec.oldNo)) return; pats.push(rec); if (rec.oldNo) byOld.set(rec.oldNo, rec); byName.set(fold(rec.last + ' ' + rec.first), rec);
  }));
  const link = (f, r) => { const o = String(cell(r, f.map, 'oldNo')).replace(/\.0$/, ''); if (o && byOld.has(o)) return byOld.get(o); const nm = cell(r, f.map, 'full'); if (nm) { const s = splitName(nm); return byName.get(fold(tc(s.last) + ' ' + tc(s.first))); } return null; };
  IMP.files.filter(f => f.kind === 'tx').forEach(f => f.rows.forEach(r => { const p = link(f, r); if (!p) return unlinked++; const name = String(cell(r, f.map, 'name') || cell(r, f.map, 'code')).trim(); if (!name) return; tnames.set(name, (tnames.get(name) || 0) + 1);
    p.tx.push({ date: impDate(cell(r, f.map, 'date')) || today(), name: name, code: cell(r, f.map, 'code'), tooth: String(cell(r, f.map, 'tooth')).replace(/\.0$/, ''), surface: cell(r, f.map, 'surface'), fee: impNum(cell(r, f.map, 'fee')), notes: cell(r, f.map, 'notes') }); txs.push(1); }));
  IMP.files.filter(f => f.kind === 'pay').forEach(f => f.rows.forEach(r => { const p = link(f, r); if (!p) return unlinked++; const amt = impNum(cell(r, f.map, 'amount')); if (!amt) return; p.pay.push({ date: impDate(cell(r, f.map, 'date')) || today(), amount: amt, method: cell(r, f.map, 'method'), notes: cell(r, f.map, 'notes') }); pays.push(1); }));
  IMP.files.filter(f => f.kind === 'med').forEach(f => f.rows.forEach(r => { const p = link(f, r); if (!p) return unlinked++; const it = String(cell(r, f.map, 'item')).trim(); if (!it) return; (/cond|disease|problem/i.test(cell(r, f.map, 'kind')) ? p.conditions : p.allergies).push(it); }));
  const live = livePatients(), dups = [];
  pats.forEach(p => { p.allergies = Array.from(new Set(p.allergies)); p.conditions = Array.from(new Set(p.conditions));
    const ex = live.find(x => fold(x.last) === fold(p.last) && fold(x.first) === fold(p.first) && (!x.birth || !p.birth || x.birth === p.birth)); if (ex) { p.existing = ex.id; dups.push(p); } });
  const known = new Set(L.treatments.concat(S.clinic.customTx || []).map(fold));
  const unmatched = Array.from(tnames.keys()).filter(n => !known.has(fold(n))).sort((a, b) => tnames.get(b) - tnames.get(a));
  const files = IMP.imgs.length ? matchImages(byOld, byName) : { hit: 0, miss: 0 };
  IMP.res = { pats: pats, dups: dups, probs: probs, noName: noName, badDate: badDate, credits: credits, unlinked: unlinked, txN: txs.length, payN: pays.length, unmatched: unmatched, tcount: tnames, files: files, opening: n2(pats.reduce((s, p) => s + p.balance, 0)) };
  if (!IMP.tmap) IMP.tmap = {}; unmatched.forEach(n => { if (IMP.tmap[n] === undefined) { const g = bestTreatment(n); IMP.tmap[n] = g || ''; } });
}
function bestTreatment(name) {
  const f = fold(name), list = L.treatments.concat(S.clinic.customTx || []), rules = [[/exam|consult|check/, 'Consultation'], [/prophy|cleaning|scal/, 'Prophylaxis'], [/extract|exo/, 'Extraction'], [/composite|resin|filling|restor|amalgam/, 'Restoration'], [/root canal|endo|pulp/, 'Root Canal'], [/crown/, 'Crown'], [/denture/, 'Denture'], [/fluor/, 'Fluoride'], [/sealant/, 'Sealant'], [/x ?ray|radiograph|pano|bitewing|periapical/, 'X-Ray'], [/whiten|bleach/, 'Whitening'], [/brace|ortho/, 'Orthodontic']];
  for (const [re, word] of rules) if (re.test(f)) { const t = list.find(x => fold(x).indexOf(fold(word)) >= 0); if (t) return t; }
  return '';
}
function matchImages(byOld, byName) {
  let hit = 0, miss = 0;
  IMP.imgs.forEach(x => { const parts = x.path.split('/'); x.p = null;
    for (let i = parts.length - 2; i >= 0 && !x.p; i--) { const m = /(\d+)$/.exec(parts[i]); if (m && byOld.has(m[1])) x.p = byOld.get(m[1]); }
    if (!x.p) { const seg = fold(parts[parts.length - 2] || ''); byName.forEach((p, k) => { if (!x.p && seg && seg.replace(/ /g, '').indexOf(k.replace(/ /g, '')) === 0) x.p = p; }); }
    if (x.p) hit++; else miss++; });
  return { hit: hit, miss: miss, pats: new Set(IMP.imgs.filter(x => x.p).map(x => x.p)).size };
}

/* -------------------------------------------------------------- screens -- */
function impHead(cur) { return '<button class="back" data-act="impBack">← ' + (cur ? 'Back' : 'Your Data') + '</button><h1>Bring In Records</h1>' + '<div class="stp">' + ['Your System', 'Upload', 'Match Columns', 'Check', 'Import'].map((l, i) => '<span class="' + (i < cur ? 'dn' : i === cur ? 'on' : '') + '">' + (i < cur ? '✓ ' : (i + 1) + ' · ') + l + '</span>').join('') + '</div>'; }
function upBox(more) { return '<label class="dropz" id="idrop"><input type="file" multiple accept=".csv,.txt,.tsv,.xlsx,.xls,.xlsm,.ods,image/*,.dcm,.pdf" data-file="impPick" hidden><b>' + (more ? 'Add more files' : 'Drop your files or folder here') + '</b> or <span class="lnk">choose files</span><small>Excel (.xlsx, .xls), CSV, tab-delimited .txt, or an images folder · several files at once</small></label><div class="btnrow" style="justify-content:center;margin-top:8px"><label class="btn ghost sm file">Choose a Folder<input type="file" webkitdirectory multiple data-file="impPick" hidden></label></div>'; }
function sysGuide(s) {
  const req = n => '<div class="reqm" id="reqm">Hello ' + esc(n) + ' Support, please send us an Excel or CSV export of all our clinic\'s records: patients (with contact details and medical history), treatments, billings, payments and balances. Thank you. — ' + esc(S.clinic.name) + '</div><button class="btn ghost sm" data-act="impCopy" data-v="reqm">Copy Message</button>';
  if (!s) return '<p class="muted">Choose your current system to see how to get your files out of it. Or upload the files now: DenVoyage recognises them by their column names.</p>';
  if (/^Open Dental/.test(s)) return '<ol class="gl"><li>On the computer with Open Dental, sign in as the clinic\'s admin.</li><li>Go to <b>Reports ▸ User Query</b>.</li><li>Tap <b>Copy Query</b> below, then <b>Paste</b> in Open Dental and <b>Submit Query</b>.</li><li>Click <b>Export .csv</b> and save it with the name shown.</li><li>Repeat for each query, then upload all the files here together.</li></ol>' +
    OD_Q.map((q, i) => '<div class="odq"><div class="row-between"><b>' + (i + 1) + ' · ' + esc(q[0]) + '</b><span class="muted sm">save as <b>' + q[1] + '</b> <button class="btn ghost sm" data-act="impCopy" data-v="odq' + i + '">Copy Query</button></span></div><code id="odq' + i + '">' + esc(q[2]) + '</code></div>').join('') +
    '<div class="note"><b>X-rays and photos:</b> Open Dental keeps them in the <b>OpenDentImages</b> folder (usually C:\\OpenDentImages). Use <b>Choose a Folder</b> and pick it; pictures go to each patient\'s Files &amp; X-Rays tab.</div><div class="note"><b>Customized (“tweaked”) versions:</b> these queries only read records and change nothing. If your version renamed a column, fix it in Match Columns; if a query shows an error, send it to us through Help &amp; Support.</div>';
  if (s === 'SeriousMD') return '<ol class="gl"><li>Sign in to SeriousMD on a computer (web).</li><li>Go to <b>Settings ▸ Account Settings ▸ Export Requests</b> and request the <b>Patient List</b> (and Appointments if you want).</li><li>The file is ready by 10 PM. Tap <b>Download</b>, then upload it here.</li><li>For a full export, use <b>Settings ▸ Account Overview ▸ Request Full Export</b>.</li></ol>';
  if (s === 'MyMedsPH') return '<ol class="gl"><li>MyMedsPH says your records are 100% yours, but it has no export button we know of.</li><li>Send their support the message below from your clinic\'s email.</li><li>When they send the Excel file, upload it here.</li></ol>' + req('MyMedsPH');
  if (s === 'Excel' || s === 'Google Sheets') return '<ol class="gl"><li>' + (s === 'Excel' ? 'Use your .xlsx file as it is.' : 'In Google Sheets: <b>File ▸ Download ▸ Microsoft Excel (.xlsx)</b>.') + '</li><li>One row per patient, with a heading row (Last Name, First Name, Birthdate, Mobile…). Column names don\'t need to match exactly.</li><li>Upload it here; you can match the columns in the next step.</li></ol><button class="btn ghost sm" data-act="impTemplate">Download Our Excel Template</button>';
  if (s === 'Paper records only') return '<p class="muted" style="line-height:1.6">Type patients in as they visit, or fill in our template in Excel (one row per patient) and upload it here.</p><button class="btn ghost sm" data-act="impTemplate">Download Our Excel Template</button>';
  return '<ol class="gl"><li>Ask ' + esc(s === 'Other system' ? 'your system\'s support' : s + ' support') + ' for an Excel or CSV export of your records.</li><li>Upload the files here; DenVoyage reads the column names and lets you match them.</li></ol>' + req(s === 'Other system' ? 'Support Team' : s);
}
function vImport() {
  if (!isAdmin()) return vHome();
  if (IMP.step === 4) return vImportDone();
  if (IMP.busy) return impHead(IMP.step) + '<div class="card center-t"><div class="spin"></div><p>' + esc(IMP.busy) + '</p>' + (IMP.pct ? '<div class="fqb" style="max-width:360px;margin:0 auto"><i style="width:' + IMP.pct + '%"></i></div>' : '') + '</div>';
  if (IMP.step === 0) {
    const opts = '<option value="">— Choose your current system —</option>' + SYSTEMS.map(g => '<optgroup label="' + esc(g[0]) + '">' + g[1].map(x => '<option' + (IMP.sys === x ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</optgroup>').join('');
    return impHead(0) + '<div class="grid2 top-a"><div class="card"><h2>1 · Choose your current system</h2><select class="in" data-imp="sys">' + opts + '</select>' + (IMP.sys === 'Other system' ? inp('imp.other', { ph: 'Type the system\'s name' }) : '') + '<div style="margin-top:14px">' + sysGuide(IMP.sys) + '</div></div>' +
      '<div class="card"><h2>2 · Or upload right away</h2><p class="muted" style="line-height:1.6;margin-top:0">Already have the files? Upload them now. DenVoyage recognises files by their column names and asks only when it isn\'t sure.</p>' + upBox() +
      '<div class="note" style="margin-top:14px">Need help getting your files out? <button class="link" data-act="supNew">Send us a message</button> and we\'ll guide you step by step. Please don\'t send the patient files themselves.</div></div></div>';
  }
  if (IMP.step === 1) {
    const rows = IMP.files.map((f, i) => '<tr><td><b>' + esc(f.name) + '</b></td><td><select class="in" data-imp="kind" data-i="' + i + '">' + Object.keys(KINDS).map(k => '<option value="' + k + '"' + (f.kind === k ? ' selected' : '') + '>' + KINDS[k] + '</option>').join('') + '</select></td><td class="nw">' + f.rows.length.toLocaleString() + ' rows</td><td class="r">' + (f.sure ? '<span class="tk t-ans">Recognised</span>' : '<span class="tk t-new">Check this</span>') + '</td></tr>').join('');
    const img = IMP.imgs.length ? '<tr><td><b>Pictures and documents</b></td><td>X-rays, photos, PDFs</td><td class="nw">' + IMP.imgs.length.toLocaleString() + ' files</td><td class="r"><span class="tk t-ans">Recognised</span></td></tr>' : '';
    return impHead(1) + '<div class="grid2 top-a ig"><div class="card"><h2>Your Files</h2>' + (rows || img ? '<table><tr><th>File</th><th>DenVoyage Thinks It Is</th><th>Size</th><th></th></tr>' + rows + img + '</table>' : '<p class="muted">No files yet.</p>') + '<div style="margin-top:12px">' + upBox(true) + '</div></div>' +
      '<div class="card"><h2>What Will Come In</h2><table>' + [['pat', 'Patients'], ['tx', 'Treatments'], ['pay', 'Payments (history)'], ['med', 'Allergies and conditions']].map(([k, l]) => '<tr><td>' + l + '</td><td class="r"><b>' + IMP.files.filter(f => f.kind === k).reduce((s, f) => s + f.rows.length, 0).toLocaleString() + '</b></td></tr>').join('') + '<tr><td>X-rays and photos</td><td class="r"><b>' + IMP.imgs.length.toLocaleString() + '</b></td></tr></table>' +
      '<div class="note" style="margin-top:14px;line-height:1.6">Files are linked by the old system\'s patient number, so treatments, payments and pictures land on the right patient. Your old system\'s balance becomes each patient\'s <b>opening balance</b>; old treatments and payments come in as history only.</div>' +
      '<button class="btn dark sm" style="margin-top:14px" data-act="impNext"' + (IMP.files.some(f => f.kind === 'pat') ? '' : ' disabled') + '>Next: Match Columns</button>' + (IMP.files.some(f => f.kind === 'pat') ? '' : '<div class="muted sm" style="margin-top:6px">A file of patients is needed.</div>') + '</div></div>';
  }
  if (IMP.step === 2) {
    const cards = IMP.files.filter(f => f.kind !== 'skip').map(f => { const i = IMP.files.indexOf(f), fl = FIELDS[f.kind];
      return '<div class="card"><h2>' + esc(f.name) + ' <span class="tag">' + KINDS[f.kind] + '</span></h2><table><tr><th>Their Column</th><th>Example</th><th></th><th>Goes Into</th></tr>' + f.head.map((h, j) => { const ex = (f.rows.find(r => String(r[j] || '').trim()) || [])[j];
        return '<tr><td><b>' + esc(h || '(no name)') + '</b></td><td class="muted ex">' + esc(ex instanceof Date ? impDate(ex) : String(ex === undefined ? '' : ex).slice(0, 40)) + '</td><td>→</td><td><select class="in" data-imp="map" data-i="' + i + '" data-j="' + j + '"><option value="">— Skip —</option>' + fl.map(x => '<option value="' + x[0] + '"' + (f.map[j] === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select></td></tr>'; }).join('') + '</table></div>'; }).join('');
    return impHead(2) + '<p class="muted">Columns are matched for you. Change any you disagree with, then check.</p>' + cards + '<div class="actions"><button class="btn ghost" data-act="impBack">← Back</button><button class="btn dark" data-act="impCheck">Next: Check</button></div>';
  }
  const r = IMP.res, tl = ['', '— Keep the name as written —'].concat(L.treatments.concat(S.clinic.customTx || []));
  return impHead(3) + '<div class="grid2 top-a ig"><div><div class="card"><h2>Check Before Importing</h2><table>' +
    '<tr><td>Patients ready</td><td class="r"><b>' + (r.pats.length - (v('imp.dup') === 'Skip them' ? r.dups.length : 0)).toLocaleString() + '</b></td></tr>' + (r.dups.length ? '<tr><td>Already in DenVoyage</td><td class="r"><b class="amb">' + r.dups.length + '</b></td></tr>' : '') +
    (r.badDate ? '<tr><td>Birthdate unreadable (kept blank)</td><td class="r"><b class="amb">' + r.badDate + '</b></td></tr>' : '') + (r.noName ? '<tr><td>No name (skipped)</td><td class="r"><b class="red">' + r.noName + '</b></td></tr>' : '') +
    '<tr><td>Treatments (history)</td><td class="r"><b>' + r.txN.toLocaleString() + '</b></td></tr><tr><td>Payments (history, not counted in balances)</td><td class="r"><b>' + r.payN.toLocaleString() + '</b></td></tr>' + (r.unlinked ? '<tr><td>Rows with no matching patient (skipped)</td><td class="r"><b class="amb">' + r.unlinked + '</b></td></tr>' : '') +
    '<tr><td>Opening balances</td><td class="r"><b>' + peso(r.opening) + '</b></td></tr>' + (r.credits ? '<tr><td>Credit balances (not brought in)</td><td class="r"><b class="amb">' + r.credits + '</b></td></tr>' : '') +
    (IMP.imgs.length ? '<tr><td>X-rays and photos matched</td><td class="r"><b>' + r.files.hit.toLocaleString() + '</b> for ' + r.files.pats + ' patients' + (r.files.miss ? ' · <span class="amb">' + r.files.miss + ' unmatched</span>' : '') + '</td></tr>' : '') + '</table>' +
    (r.dups.length ? fld('Patients already in DenVoyage', chips('imp.dup', ['Add their history to the existing record', 'Skip them', 'Add as new records'])) : '') +
    (r.probs.length ? '<details class="rmd"><summary>See the ' + r.probs.length + ' rows to check</summary>' + r.probs.slice(0, 200).map(p => '<div class="row-between"><span>' + esc(p[0]) + ' · row ' + p[1] + '</span><span class="muted sm">' + esc(p[2]) + '</span></div>').join('') + '</details>' : '') + '</div>' +
    '<div class="card"><h2>Sample</h2><table><tr><th>Old No.</th><th>Patient</th><th>Sex</th><th>Birthdate</th><th class="r">Opening</th></tr>' + r.pats.slice(0, 6).map(p => '<tr><td class="pid">' + esc(p.oldNo) + '</td><td><b>' + esc(nameOf(p)) + '</b><div class="pid">' + esc(addrOf(p)) + '</div></td><td>' + esc(p.sex) + '</td><td class="nw">' + esc(dShort(p.birth)) + '</td><td class="r">' + peso(p.balance) + '</td></tr>').join('') + '</table></div></div>' +
    '<div>' + (r.unmatched.length ? '<div class="card"><h2>Match Their Treatment Names · ' + r.unmatched.length + '</h2><p class="muted sm" style="margin-top:0">Done once. Names kept as written are saved on the old entries only.</p><div class="tmap">' + r.unmatched.slice(0, 80).map(n => '<div class="row-between"><span><b>' + esc(n) + '</b> <span class="muted sm">× ' + r.tcount.get(n) + '</span></span><select class="in" data-imp="tmap" data-n="' + esc(n) + '">' + tl.slice(1).map((t, k) => '<option value="' + (k ? esc(t) : '') + '"' + ((IMP.tmap[n] || '') === (k ? t : '') ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></div>').join('') + (r.unmatched.length > 80 ? '<p class="muted sm">The other ' + (r.unmatched.length - 80) + ' names are kept as written.</p>' : '') + '</div></div>' : '') +
    '<div class="card"><div class="note" style="line-height:1.6">Files are read on this device and saved to your Google Drive only; they never pass through DenVoyage. New P-numbers start after your last one; the old number stays searchable. <b>Undo Import</b> (Admin PIN) removes this whole batch.</div><div class="actions"><button class="btn ghost" data-act="impBack">← Back</button><button class="btn dark" data-act="importGo">Import Everything</button></div></div></div></div>';
}
function vImportDone() {
  const d = IMP.done, u = IMP.up;
  return impHead(4) + '<div class="grid2 top-a"><div class="card"><h2>Imported ✓</h2><table><tr><td>Patients added</td><td class="r"><b>' + d.added + '</b></td></tr>' + (d.merged ? '<tr><td>Added to existing records</td><td class="r"><b>' + d.merged + '</b></td></tr>' : '') + '<tr><td>Treatments</td><td class="r"><b>' + d.tx + '</b></td></tr><tr><td>Payments (history)</td><td class="r"><b>' + d.pay + '</b></td></tr><tr><td>Opening balances</td><td class="r"><b>' + peso(d.opening) + '</b></td></tr></table>' +
    '<p class="muted sm">Saving to Google Drive in the background. You can keep working.</p><div class="btnrow"><button class="btn dark sm" data-act="nav" data-v="patients">Open Patients</button><button class="btn ghost sm" data-act="impUndo" data-v="' + d.id + '">Undo Import</button></div></div>' +
    (u ? '<div class="card"><h2>X-rays and Photos</h2><p>' + u.done.toLocaleString() + ' of ' + u.total.toLocaleString() + ' uploaded' + (u.failed ? ' · <span class="amb">' + u.failed + ' not uploaded</span>' : '') + '</p><div class="fqb"><i style="width:' + Math.round(u.done * 100 / Math.max(1, u.total)) + '%"></i></div>' +
      (u.running ? '<p class="muted sm" style="margin-top:10px">Keep this page open until it finishes. If it stops, choose the folder again: pictures already uploaded are skipped.</p><button class="btn ghost sm" data-act="impPause">Pause</button>' : u.done + u.failed >= u.total ? '<p class="muted sm">Done.</p>' : '<button class="btn dark sm" data-act="impResume">Continue Uploading</button>') + '</div>' : '') + '</div>';
}

/* -------------------------------------------------------------- running -- */
async function runImport() {
  const r = IMP.res, sys = IMP.sys === 'Other system' ? (v('imp.other') || 'another system') : (IMP.sys || 'another system'), id = 'imp-' + Date.now().toString(36), mode = v('imp.dup', 'Add their history to the existing record');
  const chs = [], made = new Map(); let added = 0, merged = 0, txN = 0, payN = 0, opening = 0;
  for (const p of r.pats) {
    let pid;
    if (p.existing && mode === 'Skip them') continue;
    if (p.existing && mode === 'Add their history to the existing record') {
      pid = p.existing; const ex = S.patients.get(pid), d = {}; ['middle', 'sex', 'birth', 'mobile', 'email', 'street', 'prov', 'city', 'brgy', 'oldNo'].forEach(k => { if (!ex[k] && p[k]) d[k] = p[k]; });
      const al = Array.from(new Set((ex.allergies || []).concat(p.allergies))), co = Array.from(new Set((ex.conditions || []).concat(p.conditions))); if (al.length !== (ex.allergies || []).length) d.allergies = al; if (co.length !== (ex.conditions || []).length) d.conditions = co;
      if (Object.keys(d).length) chs.push({ type: 'patient.update', eid: pid, data: d }); merged++;
    } else {
      pid = uid(); added++;
      chs.push({ type: 'patient.create', eid: pid, data: { last: p.last, first: p.first, middle: p.middle, suffix: '', sex: p.sex, birth: p.birth, mobile: p.mobile, email: p.email, occupation: '', prov: p.prov, city: p.city, brgy: p.brgy, street: p.street, allergies: p.allergies, conditions: p.conditions, allergyOther: '', conditionOther: '', meds: '', notes: p.notes, oldNo: p.oldNo, oldSys: sys, importBatch: id } });
    }
    made.set(p, pid);
    if (p.balance > 0) { chs.push({ type: 'pay.add', eid: uid(), data: { pid: pid, date: today(), charge: p.balance, disc: 0, discType: 'None', paid: 0, method: '', ref: '', notes: 'Opening balance from ' + sys, opening: true, importBatch: id } }); opening += p.balance; }
    p.tx.forEach(t => { const nm = IMP.tmap[t.name] || t.name; chs.push({ type: 'tx.add', eid: uid(), data: { pid: pid, date: t.date, treatments: [nm], tooth: t.tooth, surface: t.surface, notes: ['From ' + sys, t.code && nm !== t.code ? 'code ' + t.code : '', t.fee ? 'fee ' + peso(t.fee) : '', t.notes].filter(Boolean).join(' · '), hist: true, importBatch: id } }); txN++; });
    p.pay.forEach(t => { chs.push({ type: 'pay.add', eid: uid(), data: { pid: pid, date: t.date, charge: 0, disc: 0, discType: 'None', paid: t.amount, method: t.method || 'Old system', ref: '', notes: 'Payment in ' + sys + ' (history, not counted in the balance)' + (t.notes ? ' · ' + t.notes : ''), hist: true, importBatch: id } }); payN++; });
  }
  for (let i = 0; i < chs.length; i += 400) { IMP.pct = Math.round(i * 100 / chs.length); IMP.busy = 'Saving records on this device… ' + IMP.pct + '%'; rerender(); await commitMany(chs.slice(i, i + 400), { noSync: true }); await new Promise(res => setTimeout(res, 0)); }
  const rec = { id: id, at: new Date().toISOString(), sys: sys, added: added, merged: merged, tx: txN, pay: payN, opening: n2(opening) };
  await commit('clinic.set', 'clinic', { imports: (S.clinic.imports || []).concat([rec]) });
  scheduleSync(300);
  IMP.done = rec; IMP.busy = ''; IMP.pct = 0; IMP.step = 4; IMP.made = made;
  const imgs = IMP.imgs.filter(x => x.p && made.has(x.p)); if (imgs.length) { IMP.up = { list: imgs, total: imgs.length, done: 0, failed: 0, running: false, batch: id }; uploadImported(); }
  rerender();
}
function imgKind(x) { const n = fold(x.path); return /\.pdf$/i.test(x.file.name) ? 'Other' : /pan|bitewing|\bbw|\bpa\b|periap|x ?ray|ceph|fmx|radio|dcm/.test(n) || /\.dcm$/i.test(x.file.name) ? 'X-Ray' : 'Photo'; }
async function uploadImported() {
  const u = IMP.up; if (!u || u.running) return; u.running = true; rerender();
  for (const x of u.list) {
    if (!u.running) break; if (x.done || x.failed) continue;
    const pid = IMP.made.get(x.p), p = S.patients.get(pid); if (!p) { x.failed = 1; u.failed++; continue; }
    if (filesOf(pid).some(f => f.name === x.file.name && f.size === x.file.size)) { x.done = 1; u.done++; continue; }
    try { const dt = impDate(new Date(x.file.lastModified)); await uploadPatientFile(p, x.file, { kind: imgKind(x), desc: x.file.name.replace(/\.\w+$/, ''), date: dt || today(), imported: true }); x.done = 1; u.done++; }
    catch (e) { if (e instanceof NeedAuth || !navigator.onLine) { u.running = false; toast('Uploading paused: ' + (e instanceof NeedAuth ? 'reconnect Google' : 'no internet') + '. Tap Continue Uploading.'); break; } x.failed = 1; u.failed++; }
    if (S.route.v === 'import') rerender();
  }
  u.running = false; rerender();
}
function csvDownload(name, rows) { const t = rows.map(r => r.map(x => /[",\n]/.test(String(x)) ? '"' + String(x).replace(/"/g, '""') + '"' : x).join(',')).join('\r\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + t], { type: 'text/csv' })); a.download = name; a.click(); }

const _rv1 = routeView; routeView = function () { return S.route.v === 'import' ? vImport() : _rv1(); };
Object.assign(ACT, {
  impBack: () => { if (IMP.step === 0 || IMP.step === 4) { if (IMP.step === 4) Object.assign(IMP, { step: 0, files: [], imgs: [], res: null, done: null }); return go({ v: 'settings', tab: 'data' }); } IMP.step = IMP.step === 3 ? 2 : IMP.step - 1; if (IMP.step === 0) { IMP.files = []; IMP.imgs = []; } rerender(); },
  impNext: () => { IMP.step = 2; rerender(); },
  impCheck: async () => { if (!PLACES) { IMP.busy = 'Loading the list of barangays…'; rerender(); try { PLACES = await (await fetch('places.json')).json(); } catch (e) { } IMP.busy = ''; } buildImport(); if (!v('imp.dup')) setF('imp.dup', 'Add their history to the existing record'); IMP.step = 3; rerender(); },
  impCopy: el => { const t = document.getElementById(el.dataset.v).textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Copied.')).catch(() => toast('Select the text and copy it.')); },
  impTemplate: () => csvDownload('DenVoyage patient template.csv', [['Patient No.', 'Last Name', 'First Name', 'M.I.', 'Sex', 'Birthdate (MM/DD/YYYY)', 'Mobile', 'Email', 'Bldg & Street', 'Barangay', 'City', 'Province', 'Balance', 'Allergies', 'Medical Conditions', 'Notes'], ['1', 'Dela Cruz', 'Juan', 'S', 'Male', '03/04/1988', '0917 123 4567', '', '12 Lacson St.', 'Banago', 'Bacolod City', 'Negros Occidental', '1500', 'Penicillin', 'High Blood Pressure', '']]),
  importGo: async () => { if (!canWrite()) return fail(new ReadOnly()); try { await runImport(); toast('Records imported.'); } catch (e) { IMP.busy = ''; rerender(); fail(e); } },
  impPause: () => { if (IMP.up) IMP.up.running = false; rerender(); },
  impResume: () => uploadImported(),
  impUndo: el => {
    const id = el.dataset.v, rec = (S.clinic.imports || []).find(x => x.id === id); if (!rec) return;
    askPin({ title: 'Undo the import from ' + rec.sys + '?', text: 'Removes the ' + rec.added + ' patients it added and the history it added to existing records. Removed patients can still be restored one by one.', go: 'Undo Import', danger: true, why: 'Undoing an import needs the Admin PIN.',
      fn: async () => {
        if (IMP.up && IMP.up.batch === id) IMP.up.running = false;
        const chs = [];
        S.patients.forEach(p => { if (p.importBatch === id && !p.removed) chs.push({ type: 'patient.remove', eid: p.id, data: { reason: 'Import undone' } }); });
        ['tx', 'pay'].forEach(st => S[st].forEach(e => { if (e.importBatch === id && !e.voided && !(S.patients.get(e.pid) || {}).importBatch) chs.push({ type: 'entry.void', eid: e.id, data: { kind: st, reason: 'Import undone' } }); }));
        S.files.forEach(f => { if (f.imported && (S.patients.get(f.pid) || {}).importBatch === id && !f.removed) chs.push({ type: 'file.remove', eid: f.id, data: {} }); });
        for (let i = 0; i < chs.length; i += 400) await commitMany(chs.slice(i, i + 400), { noSync: true });
        await commit('clinic.set', 'clinic', { imports: (S.clinic.imports || []).map(x => x.id === id ? Object.assign({}, x, { undone: new Date().toISOString() }) : x) });
        Object.assign(IMP, { step: 0, files: [], imgs: [], res: null, done: null, up: null }); go({ v: 'settings', tab: 'data' }); toast('Import undone.');
      } });
  }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset) return;
  if (t.dataset.file === 'impPick' && t.files && t.files.length) { e.stopImmediatePropagation(); const l = Array.from(t.files); t.value = ''; addImportFiles(l); return; }
  if (!t.dataset.imp) return; e.stopImmediatePropagation();
  if (t.dataset.imp === 'sys') IMP.sys = t.value;
  if (t.dataset.imp === 'kind') { const f = IMP.files[Number(t.dataset.i)]; f.kind = t.value; f.sure = true; if (FIELDS[f.kind]) f.map = guessMap(f.kind, f.head.map(hf)); }
  if (t.dataset.imp === 'map') { const f = IMP.files[Number(t.dataset.i)], j = t.dataset.j; Object.keys(f.map).forEach(k => { if (t.value && f.map[k] === t.value) delete f.map[k]; }); if (t.value) f.map[j] = t.value; else delete f.map[j]; }
  if (t.dataset.imp === 'tmap') IMP.tmap[t.dataset.n] = t.value;
  rerender();
}, true);
window.onImportDrop = async dt => {
  const out = [], walk = (en, path) => new Promise(res => { if (en.isFile) en.file(f => { f._path = path + f.name; out.push(f); res(); }, () => res()); else if (en.isDirectory) { const rd = en.createReader(), all = []; const rd1 = () => rd.readEntries(async es => { if (!es.length) { for (const x of all) await walk(x, path + en.name + '/'); res(); } else { all.push(...es); rd1(); } }, () => res()); rd1(); } else res(); });
  const items = Array.from(dt.items || []).map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  if (items.length) { for (const en of items) await walk(en, ''); } else out.push(...Array.from(dt.files || []));
  addImportFiles(out);
};
const _sd1 = sData;
sData = function () {
  const ims = (S.clinic.imports || []).filter(x => !x.undone);
  return _sd1().replace(/<\/div>$/, '') + (ims.length ? '<div class="card"><h2>Past Imports</h2>' + ims.map(x => '<div class="row-between" style="padding:6px 0;border-bottom:1px solid #f0f1f3"><span><b>' + esc(x.sys) + '</b> · ' + esc(dShort(x.at.slice(0, 10))) + '<span class="muted sm"> · ' + x.added + ' patients</span></span><button class="btn ghost sm" data-act="impUndo" data-v="' + x.id + '">Undo Import</button></div>').join('') + '</div>' : '') + '</div>';
};
