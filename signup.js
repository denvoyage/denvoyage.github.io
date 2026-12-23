/* DenVoyage 0.7.3 · Easy sign-up.
   Clinic: 1 Your clinic (name + town) → 2 You (name from Google, staff optional) → PIN pad → welcome.
   Student: About you (name from Google, school, year) → PIN pad → welcome.
   The rest (logo, colours, PRC/PTR/signature, street, phone, staff) waits in a "Finish your clinic" list on Home,
   and PRC/PTR/signature are asked for the first time a certificate or prescription is made. */
const SU = { idx: null, fe: {}, err: '', pi: 0, pinErr: '', shake: 0, busyKey: false };
const SU_DRAFT = 'dvSetupDraft';

/* ------------------------------------------------------------ helpers -- */
function suIOS() { return /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function suLoadPlaces() { if (PLACES || placesLoading) return; placesLoading = true; fetch('places.json').then(r => r.json()).then(j => { PLACES = j; SU.idx = null; rerender(); }).catch(() => { placesLoading = false; }); }
function suTownIndex() {
  if (!PLACES) return null; if (SU.idx) return SU.idx;
  const a = []; Object.keys(PLACES).forEach(p => Object.keys(PLACES[p]).forEach(c => a.push({ c: c, p: p, k: fold(c + ' ' + p), kc: fold(c) })));
  return (SU.idx = a);
}
function suTownHits(q) {
  const idx = suTownIndex(); if (!idx) return [];
  const fq = fold(q).replace(/\bcity of\b/g, '').trim(), words = fq.split(' ').filter(Boolean); if (!words.length) return [];
  const score = x => (x.kc.indexOf(fq) === 0 ? 0 : x.kc.split(' ').some(w => w.indexOf(words[0]) === 0) ? 1 : 2) + (/ city$/.test(x.c) ? -0.1 : 0);
  return idx.filter(x => words.every(w => x.k.indexOf(w) >= 0)).sort((a, b) => score(a) - score(b) || a.c.length - b.c.length).slice(0, 6);
}
function suGName() { return String((S.meta && S.meta.gname) || '').trim(); }
function suDrName(n) { n = String(n || '').trim(); return !n ? '' : /^dr\.?a?\s/i.test(n) ? n : 'Dr. ' + n; }
function suFe(k) { return SU.fe[k] ? '<div class="sufe">' + esc(SU.fe[k]) + '</div>' : ''; }
function suField(label, key, inner, hint) { return '<div class="fld' + (SU.fe[key] ? ' bad' : '') + '"><label>' + label + '</label>' + inner + suFe(key) + (hint ? '<div class="muted sm" style="margin-top:5px">' + hint + '</div>' : '') + '</div>'; }
function suDefaultPerms() { const o = {}; PERMS.forEach(p => { o[p[0]] = p[3]; }); return o; }
function suSaveDraft(f) {
  try {
    const keep = {}; ['kind', 'step', 'name', 'town', 'city', 'prov', 'dname', 'asst', 'aname', 'school', 'year', 'yearOther'].forEach(k => { if (f[k] !== undefined && f[k] !== '') keep[k] = f[k]; });
    if (keep.step === 3) keep.step = keep.kind === 'student' ? 1 : 2;
    localStorage.setItem(SU_DRAFT, JSON.stringify({ em: S.meta.email || '', at: Date.now(), f: keep }));
  } catch (e) { }
}
function suRestoreDraft(f) {
  try {
    const d = JSON.parse(localStorage.getItem(SU_DRAFT) || 'null');
    if (!d || !d.f || d.em !== (S.meta.email || '') || Date.now() - d.at > 14 * 864e5) return;
    Object.keys(d.f).forEach(k => { if (f[k] === undefined || f[k] === '') f[k] = d.f[k]; });
  } catch (e) { }
}
function suClearDraft() { try { localStorage.removeItem(SU_DRAFT); localStorage.removeItem('dvPreKind'); } catch (e) { } }

/* ------------------------------------------------------------- screens -- */
function suSteps(kind, step) {
  if (kind === 'student') return '';
  const names = ['Your clinic', 'You'], cur = step >= 2 ? 2 : 1;
  return '<div class="sust">' + names.map((n, i) => '<span class="' + (i + 1 < cur ? 'dn' : i + 1 === cur ? 'on' : '') + '"><i>' + (i + 1 < cur ? '✓' : i + 1) + '</i>' + n + '</span>').join('') + '</div>';
}
function suShell(f, inner, bar) {
  return kindTop() + '<div class="su">' + suSteps(f.kind, f.step) + inner + (S.lastErr ? '<div class="note bad">' + esc(S.lastErr) + '</div>' : '') + '</div>' + (bar ? '<div class="subar"><div>' + bar + '</div></div>' : '');
}
function suBack(act, label) { return '<button class="suback" data-act="' + act + '">← ' + (label || 'Back') + '</button>'; }

vSetup = function () {
  const f = F('setup');
  if (!f._r) { f._r = 1; if (!f.kind && !S.upgrading) suRestoreDraft(f); }
  if (!f.kind) { const pre = localStorage.getItem('dvPreKind'); if (pre === 'clinic' || pre === 'student') { f.kind = pre; f.step = f.step || 1; try { localStorage.removeItem('dvPreKind'); } catch (e) { } } }
  if (S.busy) return suBusy(f);
  if (!f.kind) return vKind();
  f.step = f.step || 1;
  if (f.kind === 'student' && !f.name && suGName()) f.name = suGName();
  if (f.kind === 'clinic' && !f.dname) f.dname = S.upgrading ? (S.dentist.name || '') : suDrName(suGName());
  if (!S.upgrading) suSaveDraft(f);
  if (f.step === 3) return suPin(f);
  if (f.kind === 'student') return suStudent(f);
  return f.step === 2 ? suYou(f) : suClinic(f);
};

function suClinic(f) {
  suLoadPlaces();
  const q = String(f.town || ''), chosen = f.city && q === f.city + ', ' + f.prov, hits = !chosen && q.trim().length >= 2 ? suTownHits(q) : [];
  const ini = initials(f.name || '') || 'DV';
  const town = '<div class="sutown">' + inp('setup.town', { ph: 'Type your town or city, e.g. Bacolod' }) +
    (chosen ? '<span class="suok">✓</span>' : '') +
    (hits.length ? '<div class="sudrop">' + hits.map(x => '<button type="button" data-act="suTown" data-c="' + esc(x.c) + '" data-p="' + esc(x.p) + '"><b>' + esc(x.c) + '</b><span>' + esc(x.p) + '</span></button>').join('') + '</div>' :
      !chosen && q.trim().length >= 2 ? '<div class="sudrop"><div class="muted sm" style="padding:12px 14px">' + (PLACES ? 'No town or city matches. Check the spelling.' : 'Loading towns and cities…') + '</div></div>' : '') + '</div>';
  const inner = '<div class="sustep" data-k="su-c">' + (S.upgrading ? suBack('kindBack', 'Cancel') : suBack('kindBack')) +
    '<h1>Let\'s set up your clinic</h1><p class="muted">Takes about a minute. You can change anything later.</p>' +
    '<div class="supv"><div class="supvl">' + initialsSvg(ini, '#ffffff') + '</div><div style="min-width:0"><b>' + esc(f.name || 'Your Clinic') + '</b><small>' + esc(chosen ? f.city + ', ' + f.prov : 'Your town or city') + '</small></div><span>DENTAL CLINIC</span></div>' +
    '<div class="card sucard">' + suField('Clinic name', 'name', inp('setup.name', { ph: 'e.g. Sunrise Dental Clinic' })) +
    suField('Town or city', 'town', town, 'Street, barangay and phone can wait. They\'ll be on your Home screen.') + '</div>' +
    (S.upgrading ? '' : '<div class="center-t" style="margin-top:14px"><button class="link" data-act="suKind" data-v="student">I\'m a dental student instead</button></div>') + '</div>';
  return suShell(f, inner, '<button class="btn dark wide subtn" data-act="suNext">Continue</button>');
}

function suYou(f) {
  const pic = S.meta.gpic ? '<img src="' + esc(S.meta.gpic) + '" referrerpolicy="no-referrer" alt="">' : '<span>' + esc(initials(String(f.dname || '').replace(/^dr\.?a?\s/i, '')) || '🙂') + '</span>';
  const choice = (k, t, d) => '<button type="button" class="such' + (f.asst === k ? ' on' : '') + '" data-chip="setup.asst" data-v="' + k + '"><i></i><span><b>' + t + '</b><small>' + d + '</small></span></button>';
  if (!f.asst) f.asst = 'no';
  const inner = '<div class="sustep" data-k="su-y">' + suBack('suBack') + '<div class="suavw"><div class="suav">' + pic + '</div></div>' +
    '<h1 class="center-t">About you</h1><p class="muted center-t">Your name shows on the Home screen and on documents.</p>' +
    '<div class="card sucard">' + suField('Your name', 'dname', inp('setup.dname', { ph: 'e.g. Dr. Maria Santos' })) +
    '<label>Do you have staff?</label><div class="suchs">' + choice('no', 'Not now', 'Just me for now. Add staff or a second dentist anytime in Settings.') + choice('yes', 'Yes', 'Staff 1 gets their own PIN on this clinic\'s devices.') + '</div>' +
    (f.asst === 'yes' ? suField('Staff name', 'aname', inp('setup.aname', { def: 'Front Desk' }), 'They can record payments and print receipts and certificates. You can change this in Settings.') : '') + '</div></div>';
  return suShell(f, inner, '<button class="btn dark wide subtn" data-act="suNext">Continue</button>');
}

function suStudent(f) {
  const inner = '<div class="sustep" data-k="su-s">' + suBack('kindBack') + '<h1>About you</h1><p class="muted">Printed on your forms. You can change this later in Settings.</p>' +
    '<div class="card sucard">' + suField('Full name', 'name', inp('setup.name', { ph: 'e.g. Juan P. Dela Cruz' })) +
    suField('School / College of Dentistry', 'school', schoolField('setup')) + suField('Year level', 'year', yearField('setup')) + '</div>' +
    '<div class="center-t" style="margin-top:14px"><button class="link" data-act="suKind" data-v="clinic">I have a dental clinic instead</button></div></div>';
  return suShell(f, inner, '<button class="btn dark wide subtn" data-act="suNext">Continue</button>');
}

function suPinStage(f) { return f.pst || (S.upgrading ? 's1' : 'a1'); }
function suPin(f) {
  const st = suPinStage(f), pin = String(f.pin || ''), an = String(f.aname || 'Front Desk').trim() || 'your staff';
  const t = { a1: ['Create your PIN', f.kind === 'student' ? '4 digits to open DenVoyage on your devices.' : '4 digits to open your profile on this clinic\'s devices.'], a2: ['Type your PIN again', 'Just to be sure.'], s1: ['PIN for ' + an, 'Their own 4 digits. Keep it different from yours.'], s2: ['Type ' + an + '\'s PIN again', 'Just to be sure.'] }[st];
  const inner = '<div class="sustep supin" data-k="su-p-' + st + '">' + suBack('suPinBack') + '<div class="suavw"><div class="suav lock">🔒</div></div><h1 class="center-t">' + esc(t[0]) + '</h1><p class="muted center-t">' + esc(t[1]) + '</p>' +
    '<div class="dots' + (SU.pinErr ? ' err' : '') + '" data-k="dots' + SU.shake + '">' + [0, 1, 2, 3].map(i => '<i class="' + (i < pin.length ? 'on' : '') + '"></i>').join('') + '</div>' +
    '<div class="supinmsg">' + (SU.pinErr ? '<span class="red">' + esc(SU.pinErr) + '</span>' : '&nbsp;') + '</div>' +
    '<div class="pad9" data-pad="su">' + '123456789'.split('').map(k => '<button type="button" data-act="suKey" data-v="' + k + '">' + k + '</button>').join('') + '<span></span><button type="button" data-act="suKey" data-v="0">0</button><button type="button" data-act="suKey" data-v="del" aria-label="Delete">⌫</button></div>' +
    '<p class="muted sm center-t">' + (st[0] === 'a' ? 'You\'ll type this each time you open DenVoyage.' : 'You can change it later in Settings.') + '</p></div>';
  return suShell(f, inner, '');
}

function suBusy(f) {
  const stu = f.kind === 'student', steps = [stu ? 'Creating your account in your Google Drive' : 'Creating your clinic in your Google Drive', 'Saving your details', 'Getting your home screen ready'];
  return kindTop() + '<div class="su"><div class="card subusy"><div class="supvl big">' + initialsSvg(initials(f.name || '') || 'DV', '#ffffff') + '</div><h2>' + esc(f.name || 'Your account') + '</h2>' +
    '<div class="suprog">' + steps.map((s, i) => '<div class="' + (i < SU.pi ? 'dn' : i === SU.pi ? 'on' : '') + '"><i>' + (i < SU.pi ? '✓' : '') + '</i>' + esc(s) + '</div>').join('') + '</div><p class="muted sm">Please keep this page open.</p></div></div>';
}

/* --------------------------------------------------------------- welcome -- */
function vWelcome() {
  const stu = S.welcome === 'student', b = readableBrand(S.clinic.brand || '#0f766e'), nm = stu ? String(S.clinic.name || '').split(' ')[0] : (S.dentist.name || '');
  const conf = Array.from({ length: 18 }, (_, i) => '<i style="left:' + ((i * 53) % 100) + '%;animation-delay:' + ((i * 0.17) % 1.6).toFixed(2) + 's;background:' + ['#ffffff', '#fde68a', '#99f6e4', '#fbcfe8'][i % 4] + '"></i>').join('');
  return '<div class="wel" style="background:linear-gradient(150deg,' + b + ',' + shade(b, -0.35) + ')"><div class="welc">' + conf + '</div><div class="welb">' +
    '<div class="welk"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div>' +
    '<h1>Welcome' + (nm ? ', ' + esc(nm) : '') + '!</h1><p class="welp">' + esc(stu ? 'Your student account is ready.' : (S.clinic.name || 'Your clinic') + ' is ready.') + '</p>' +
    '<p class="wels">Your 30 free days start today. No payment details needed.</p>' +
    '<button class="btn wide welgo" data-act="welGo">' + (stu ? 'Open My Account' : 'Open My Clinic') + '</button>' +
    '<button class="btn wide welgh" data-act="welLook">' + (stu ? 'Add your school logo' : 'Make it yours: logo & colours') + '</button>' +
    '<p class="wels" style="margin-top:14px">' + (stu ? 'Next: add your first patient from Home.' : 'The rest can wait. Your Home screen lists what\'s left.') + '</p></div></div>';
}
const _viewSU = view;
view = function () { if (S.welcome && S.meta && S.meta.fileId && S.clinic && S.clinic.name && S.who) return vWelcome(); return _viewSU(); };

/* ------------------------------------------------- finish your clinic -- */
function finItems() {
  const c = S.clinic, d = S.dentist, s = S.staff;
  return [
    ['docs', 'Add your PRC, PTR and signature', 'Needed for certificates and prescriptions', !!(d.sigId && d.prc), 'data-act="docReady"'],
    ['look', 'Add your logo and colours', 'Shown on every screen and document', !!(c.logoId || (c.brand && String(c.brand).toLowerCase() !== '#0f766e')), 'data-act="nav" data-v="settings" data-tab="clinic"'],
    ['addr', 'Add the street, barangay and phone', 'Printed on documents and receipts', !!(c.brgy && c.phone), 'data-act="nav" data-v="settings" data-tab="clinic"'],
    ['asst', 'Add your team', 'Optional · up to 2 dentists and 2 staff, each with their own PIN', !!(s.asstPin || s.dent2Pin || s.asst2Pin), 'data-act="nav" data-v="settings" data-tab="asst"']];
}
function finCard() {
  if (isStu() || !isAdmin() || S.clinic.finHide) return '';
  const it = finItems(), done = it.filter(x => x[3]).length; if (done === it.length) return '';
  return '<div class="card fin"><div class="row-between"><div><h2 style="margin:0">Finish your clinic</h2><div class="muted sm">' + done + ' of ' + it.length + ' done · a few minutes</div></div><button class="link sm" data-act="finHide">Hide</button></div>' +
    '<div class="finbar"><span style="width:' + Math.round(done / it.length * 100) + '%"></span></div>' +
    it.map(x => '<button class="finr' + (x[3] ? ' dn' : '') + '" ' + x[4] + '><i>' + (x[3] ? '✓' : '') + '</i><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span><em>' + (x[3] ? 'Done' : '›') + '</em></button>').join('') + '</div>';
}
const _vHomeSU = vHome;
vHome = function () { const h = _vHomeSU(); const fc = finCard(); return fc && h.indexOf('<div class="tiles n') >= 0 ? h.replace('<div class="tiles n', fc + '<div class="tiles n') : h; };

/* ------------------------------------- PRC, PTR and signature, asked once -- */
function drHtml() {
  const f = F('dr'), next = S.modal.next, nm = { cert: 'dental certificate', rx: 'prescription', consent: 'informed consent', ref: 'referral letter' }[next];
  if (!f._init) { const base = String(S.dentist.name || '').replace(/^dr\.?a?\s+/i, '').trim(); Object.assign(f, { _init: 1, printed: S.dentist.printed || (base ? base.toUpperCase() + ', DMD' : ''), prc: S.dentist.prc || '', prcUntil: S.dentist.prcUntil || '', ptr: S.dentist.ptr || '' }); }
  return '<div class="mbox"><h2>' + (nm ? 'One step before your first ' + nm : 'Your details for documents') + '</h2><p class="muted sm" style="margin-top:4px">Printed under your signature on certificates and prescriptions. You only do this once.</p>' +
    suField('Name printed on documents', 'printed', inp('dr.printed', { ph: 'e.g. MARIA R. SANTOS, DMD' })) +
    '<div class="row3">' + suField('PRC license no.', 'prc', inp('dr.prc', { mode: 'numeric' })) + fld('Valid until', inp('dr.prcUntil', { type: 'date' })) + fld('PTR no. <span class="muted">(optional)</span>', inp('dr.ptr', { mode: 'numeric' })) + '</div>' +
    '<div class="' + (SU.fe.sig ? 'bad' : '') + '">' + sigEditor('dr') + suFe('sig') + '</div>' + (SU.err ? '<div class="note bad">' + esc(SU.err) + '</div>' : '') +
    '<div class="actions"><button class="btn ghost" data-act="closeM">Not now</button><button class="btn dark" data-act="drSave">' + (nm ? 'Save and Continue' : 'Save') + '</button></div></div>';
}
const _mhSU = modalHtml; modalHtml = function () { return S.modal.k === 'docready' ? drHtml() : _mhSU(); };
const _ndSU = ACT.newDoc;
ACT.newDoc = el => {
  const k = el.dataset.v;
  if (!isStu() && S.who !== 'dent2' && /^(cert|rx|consent|ref)$/.test(k) && !S.dentist.sigId) {
    if (!isOwner()) return toast('The dentist\'s PRC and signature aren\'t added yet. Ask the dentist to add them from Home.');
    S.f.dr = {}; SU.fe = {}; SU.err = ''; S.modal = { k: 'docready', next: k }; return rerender();
  }
  return _ndSU(el);
};

/* --------------------------------------------------------------- actions -- */
function suScrollErr() { setTimeout(() => { const e = document.querySelector('.sufe'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 30); }
Object.assign(ACT, {
  suKind: el => { const f = F('setup'); f.kind = el.dataset.v; f.step = 1; SU.fe = {}; S.lastErr = ''; go(S.route); },
  suTown: el => { try { document.activeElement && document.activeElement.blur(); } catch (x) { } const f = F('setup'); f.city = el.dataset.c; f.prov = el.dataset.p; f.town = f.city + ', ' + f.prov; f.brgy = ''; delete SU.fe.town; rerender(); },
  suNext: () => {
    const f = F('setup'); SU.fe = {}; S.lastErr = '';
    if (f.kind === 'student') {
      if (!String(f.name || '').trim()) SU.fe.name = 'Type your full name.';
      if (!String(f.school || '').trim()) SU.fe.school = 'Choose your school, or type it if it isn\'t listed.';
      if (!yearOf('setup')) SU.fe.year = 'Choose your year level.';
      if (Object.keys(SU.fe).length) { rerender(); return suScrollErr(); }
      f.step = 3; f.pst = 'a1'; f.pin = ''; SU.pinErr = ''; return go(S.route);
    }
    if (f.step === 1) {
      if (!String(f.name || '').trim()) SU.fe.name = 'Type the clinic name.';
      if (!f.city || String(f.town || '') !== f.city + ', ' + f.prov) SU.fe.town = 'Pick your town or city from the list.';
      if (Object.keys(SU.fe).length) { rerender(); return suScrollErr(); }
      f.step = 2; return go(S.route);
    }
    if (!String(f.dname || '').trim()) SU.fe.dname = 'Type your name.';
    if (f.asst === 'yes' && !String(f.aname || 'Front Desk').trim()) SU.fe.aname = 'Type the staff member\'s name.';
    if (Object.keys(SU.fe).length) { rerender(); return suScrollErr(); }
    if (S.upgrading && f.asst !== 'yes') return suFinish();
    f.step = 3; f.pst = S.upgrading ? 's1' : 'a1'; f.pin = ''; SU.pinErr = ''; go(S.route);
  },
  suBack: () => { const f = F('setup'); f.step = 1; SU.fe = {}; S.lastErr = ''; go(S.route); },
  suPinBack: () => {
    const f = F('setup'), st = suPinStage(f); SU.pinErr = ''; f.pin = '';
    if (st === 'a2') f.pst = 'a1'; else if (st === 's2') f.pst = 's1'; else if (st === 's1' && !S.upgrading) f.pst = 'a1'; else { f.step = f.kind === 'student' ? 1 : 2; f.pst = ''; }
    go(S.route);
  },
  suKey: async el => {
    const f = F('setup'); if (SU.busyKey || S.busy) return;
    let p = String(f.pin || ''); if (el.dataset.v === 'del') p = p.slice(0, -1); else if (p.length < 4) p += el.dataset.v;
    f.pin = p; SU.pinErr = ''; render();
    if (p.length < 4) return;
    SU.busyKey = true; await new Promise(r => setTimeout(r, 140)); SU.busyKey = false;
    const st = suPinStage(f), up = !!S.upgrading, bad = m => { SU.pinErr = m; SU.shake++; f.pin = ''; render(); };
    if (st === 'a1') { f.pa = p; f.pst = 'a2'; f.pin = ''; return render(); }
    if (st === 'a2') { if (p !== f.pa) { f.pst = 'a1'; f.pa = ''; return bad('Those didn\'t match. Let\'s try again.'); } if (f.kind === 'clinic' && f.asst === 'yes') { f.pst = 's1'; f.pin = ''; return render(); } return f.kind === 'student' ? suStuFinish() : suFinish(); }
    if (st === 's1') { const same = up ? (await pinHash(p)) === S.staff.adminPin : p === f.pa; if (same) return bad('Use a PIN different from yours.'); f.ps = p; f.pst = 's2'; f.pin = ''; return render(); }
    if (st === 's2') { if (p !== f.ps) { f.pst = 's1'; f.ps = ''; return bad('Those didn\'t match. Let\'s try again.'); } return suFinish(); }
  },
  welGo: () => { S.welcome = null; go({ v: 'home' }); },
  welLook: () => { const stu = S.welcome === 'student'; S.welcome = null; go({ v: 'settings', tab: stu ? 'about' : 'clinic' }); },
  finHide: async () => { try { await commit('clinic.set', 'clinic', { finHide: true }); rerender(); toast('Hidden. Everything is still in Clinic Settings.'); } catch (e) { fail(e); } },
  docReady: () => { S.f.dr = {}; SU.fe = {}; SU.err = ''; S.modal = { k: 'docready' }; rerender(); },
  drSave: async () => {
    const f = F('dr'), next = S.modal && S.modal.next; SU.fe = {}; SU.err = '';
    if (!String(f.printed || '').trim()) SU.fe.printed = 'Type your name as it should be printed.';
    if (!String(f.prc || '').trim()) SU.fe.prc = 'Type your PRC license number.';
    if (!f.sig && !S.dentist.sigId) SU.fe.sig = 'Sign on the screen or upload a photo, then tap Use This.';
    if (Object.keys(SU.fe).length) { rerender(); return suScrollErr(); }
    try {
      const d = { printed: String(f.printed).trim(), prc: String(f.prc).trim(), prcUntil: f.prcUntil || '', ptr: String(f.ptr || '').trim() };
      if (f.sig) d.sigId = await putImg('Dentist signature.png', f.sig);
      await commit('dentist.set', 'dentist', d, { force: true });
      S.modal = null; S.f.dr = {}; toast('Saved. Your documents now carry your signature.');
      if (next) return _ndSU({ dataset: { v: next } });
      rerender();
    } catch (e) { SU.err = 'Could not save: ' + (e.message || e); rerender(); }
  },
  /* the old 3-step buttons, in case a saved screen still shows them */
  setupNext: () => ACT.suNext(), setupBack: () => ACT.suBack(), stuNext: () => ACT.suNext(), stuBack: () => ACT.suBack()
});

async function suFinish() {
  const f = F('setup'), up = !!S.upgrading, name = String(f.name || '').trim(), yes = f.asst === 'yes';
  S.lastErr = ''; SU.pi = 0;
  try {
    S.busy = 'Creating your clinic…'; render();
    if (up) {
      const j = await billingCall('upgrade', { clinic: { name: name, city: f.city || '', phone: '' } });
      S.meta.billing = Object.assign(j.status, { fetchedAt: Date.now() }); await saveMeta();
      await commit('clinic.set', 'clinic', { kind: 'clinic', look: false, upgradedOn: today() }, { force: true, noSync: true });
    } else if (!S.meta.fileId) await createDatabase(name);
    SU.pi = 1; render();
    await commit('clinic.set', 'clinic', { name: name, addr: addrLine({ city: f.city, prov: f.prov }), city: f.city || '', street: '', prov: f.prov || '', brgy: '', phone: '', email: '', brand: '#0f766e', accent: '#f5a524', logoId: '', logoMode: '', initials: initials(name) }, { force: true, noSync: true });
    await commit('dentist.set', 'dentist', { name: String(f.dname || '').trim(), printed: up ? '' : '', prc: '', prcUntil: '', ptr: '', sigId: '' }, { force: true, noSync: true });
    const staff = { asstName: yes ? (String(f.aname || 'Front Desk').trim() || 'Front Desk') : '', asstPin: yes ? await pinHash(f.ps) : '', perms: suDefaultPerms(), lockMin: 0 };
    if (!up) staff.adminPin = await pinHash(f.pa);
    await commit('staff.set', 'staff', staff, { force: true, noSync: true });
    SU.pi = 2; render();
    await sync(false);
    S.who = 'admin'; sessionStorage.setItem('dv_who', 'admin'); S.busy = ''; S.f.setup = {}; S.upgrading = false; suClearDraft();
    billingRefresh(true).then(rerender);
    S.welcome = 'clinic'; go({ v: 'home' });
  } catch (e) {
    S.busy = ''; f.step = 2; f.pst = ''; f.pin = ''; f.pa = ''; f.ps = '';
    S.lastErr = e instanceof NeedAuth ? 'Google connection expired. Tap the arrow at the top, sign in again, and your answers will still be here.' : (up ? 'Could not upgrade: ' : 'Could not finish: ') + (e.message || e);
    render();
  }
}
async function suStuFinish() {
  const f = F('setup'), name = String(f.name || '').trim(), school = String(f.school || '').trim(), year = yearOf('setup');
  S.lastErr = ''; SU.pi = 0;
  try {
    S.busy = 'Creating your account…'; render();
    S.clinic.kind = 'student';
    if (!S.meta.fileId) await createDatabase(name);
    SU.pi = 1; render();
    await commit('clinic.set', 'clinic', { kind: 'student', name: name, school: school, year: year, addr: school, city: '', phone: '', email: '', brand: '#0f766e', accent: '#f5a524', logoId: '', logoMode: '', look: false, initials: initials(name), reqTypes: REQ_DEF.map(r => ({ id: r[0], name: r[1], need: 0, from: r[2] })) }, { force: true, noSync: true });
    await commit('dentist.set', 'dentist', { name: name, printed: name.toUpperCase(), prc: '', prcUntil: '', ptr: '', sigId: '' }, { force: true, noSync: true });
    await commit('staff.set', 'staff', { asstName: '', adminPin: await pinHash(f.pa), asstPin: '', perms: { billing: false, pay: false, receipts: false, certs: false, rx: false }, lockMin: 0 }, { force: true, noSync: true });
    SU.pi = 2; render();
    await sync(false);
    S.who = 'admin'; sessionStorage.setItem('dv_who', 'admin'); S.busy = ''; S.f.setup = {}; suClearDraft();
    billingRefresh(true).then(rerender);
    S.welcome = 'student'; go({ v: 'home' });
  } catch (e) {
    S.busy = ''; f.step = 1; f.pst = ''; f.pin = ''; f.pa = '';
    S.lastErr = e instanceof NeedAuth ? 'Google connection expired. Tap the arrow at the top, sign in again, and your answers will still be here.' : 'Could not finish: ' + (e.message || e);
    render();
  }
}

/* ----------------------------------------- PIN screen when no one else has a PIN -- */
const _vWhoSU = vWho;
vWho = function () {
  if (isStu() || S.staff.asstPin) return _vWhoSU();
  if (hasDent2() || hasAsst2()) return _vWhoSU().replace(/<button class="whot[^"]*" data-act="whoPick" data-v="asst">[\s\S]*?<\/button>/, '');
  F('who').pick = 'admin';
  return _vWhoSU().replace('<button class="link" data-act="whoBack">← Not you? Choose another person</button>', '<div class="muted sm" style="margin-top:18px">Signed in to Google as ' + esc(S.meta.email) + '</div>');
};

/* Typing on a keyboard works on the PIN pads too (laptops and desktops). */
document.addEventListener('keydown', e => {
  const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
  if (S.modal || e.metaKey || e.ctrlKey || e.altKey) return;
  const pad = document.querySelector('.pad9'); if (!pad) return;
  const k = /^[0-9]$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'del' : ''; if (!k) return;
  const b = pad.querySelector('[data-v="' + k + '"]'); if (!b) return;
  e.preventDefault(); ACT[b.dataset.act] && ACT[b.dataset.act](b);
});
/* Clear a field's error as soon as it's fixed. */
document.addEventListener('input', e => { const t = e.target, k = t.dataset && t.dataset.f; if (!k || !/^(setup|dr)\./.test(k)) return; const key = k.split('.')[1]; if (SU.fe[key]) { delete SU.fe[key]; clearTimeout(SU._t); SU._t = setTimeout(rerender, 60); } if (key === 'town') { const f = F('setup'); if (f.city && t.value !== f.city + ', ' + f.prov) { f.city = ''; f.prov = ''; } } });
document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('[data-chip^="setup."]'); if (c && SU.fe[c.dataset.chip.split('.')[1]]) delete SU.fe[c.dataset.chip.split('.')[1]]; }, true);

/* Staff 1 is optional: a blank name means no Staff 1, and a new Staff 1 needs a PIN. */
const _saveAsstSU = ACT.saveAsst;
ACT.saveAsst = async el => {
  const f = F('sa');
  if (!String(f.aname || '').trim()) {
    if (f.spin) return toast('Type Staff 1\'s name, or clear the PIN.');
    const pp = F('saPerms'), d = { asstName: '', asstPin: '', asst2Name: String(f.a2name || '').trim(), perms: { billing: !!pp.billing, pay: !!pp.pay, receipts: !!pp.receipts, certs: !!pp.certs, rx: !!pp.rx } };
    if (f.s2pin) { if (!/^\d{4}$/.test(f.s2pin)) return toast('The PIN is 4 digits.'); const h = await pinHash(f.s2pin); if (!(await pinFree(h, 'asst2'))) return toast('Use a PIN no one else in the clinic uses.'); d.asst2Pin = h; }
    if (d.asst2Name && !d.asst2Pin && !S.staff.asst2Pin) return bad('Set a 4-digit PIN for Staff 2.', 'sa.s2pin');
    if (!d.asst2Name) d.asst2Pin = '';
    try { await commit('staff.set', 'staff', d, { force: true }); f.s2pin = ''; rerender(); toast('Staff saved.'); } catch (e) { fail(e); }
    return;
  }
  if (!S.staff.asstPin && !f.spin) return bad('Set a 4-digit PIN for Staff 1.', 'sa.spin');
  return _saveAsstSU(el);
};
