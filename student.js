/* =========================================================================
 *  DenVoyage · student.js — the dental student version (0.7.3)
 *  Students: name, school and year level, one PIN, patient records, files,
 *  six clinical forms and a case requirements tracker. No payments,
 *  certificates, prescriptions or assistant. Can be upgraded to a clinic.
 * ========================================================================= */
const DV_SCHOOLS = ['Adventist University of the Philippines', 'AGO Medical and Educational Center · Bicol Christian College of Medicine', 'Cebu Doctors\' University',
  'Centro Escolar University · Makati', 'Centro Escolar University · Malolos', 'Centro Escolar University · Manila', 'Davao Medical School Foundation', 'De Ocampo Memorial College',
  'Emilio Aguinaldo College · Manila', 'Fatima Medical Science Foundation', 'Iloilo Doctors\' College', 'Jose C. Feliciano College Foundation', 'Lyceum-Northwestern University · Dagupan',
  'Lyceum of the Philippines University · Batangas', 'Manila Central University · Caloocan', 'Manila Central University · Manila', 'Medina College · Ozamiz', 'Mindanao Medical Foundation College',
  'Misamis University · Ozamiz', 'National University · Manila', 'Our Lady of Fatima University · Valenzuela', 'Pines City Colleges', 'Southwestern University PHINMA · Cebu',
  'Unciano Colleges and General Hospital · Manila', 'University of Baguio', 'University of Perpetual Help System DALTA · Las Piñas', 'University of Perpetual Help System · Laguna',
  'University of the East · Manila', 'University of the Philippines Manila', 'University of the Visayas · Cebu City', 'University of the Visayas · Mandaue City', 'Virgen Milagrosa University Foundation'];
const STU_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', '6th Year', 'Intern'];
const STU_TX = ['Amalgam Restoration', 'Glass Ionomer (GIC) Restoration', 'Pulpectomy', 'Scaling', 'Oral Hygiene Instruction'];
const STU_DOCS = { sch: ['Patient Case History', 'CH', 'Personal data, chief complaint, medical and dental history, vital signs.'], soe: ['Oral Examination & Dental Chart', 'OE', 'Extraoral and intraoral findings, tooth chart, gums.'],
  stp: ['Treatment Plan', 'TP', 'Procedures in order, with the instructor\'s approval line.'], sic: ['Informed Consent (Student)', 'SC', 'Treatment by a student clinician under supervision.'],
  spn: ['Progress Notes', 'PN', 'Each visit\'s work, with the instructor\'s signature per line.'], smc: ['Medical Clearance Request', 'MC', 'To the patient\'s physician before treatment.'] };
Object.keys(STU_DOCS).forEach(k => { DOC_NAMES[k] = STU_DOCS[k][0]; DOC_PREFIX[k] = STU_DOCS[k][1]; });
const REQ_RULES = { prophy: [/prophylaxis|scaling/i, 0], resto: [/restoration|amalgam|glass ionomer|\bgic\b/i, 1, /temporary/i], ext: [/extraction|odontectomy/i, 1], endo: [/root canal|pulpotomy|pulpectomy/i, 1],
  rem: [/complete denture|partial denture/i, 0], fixed: [/crown|bridge/i, 0], pedo: [null, 0] };
const REQ_DEF = [['prophy', 'Oral prophylaxis', 'Oral prophylaxis / scaling'], ['resto', 'Restorations (class I to V)', 'Composite, GIC, amalgam fillings'], ['ext', 'Extractions', 'Simple and surgical extraction'],
  ['endo', 'Endodontics', 'Root canal treatment, pulpotomy, pulpectomy'], ['rem', 'Removable dentures', 'Complete and partial dentures'], ['fixed', 'Fixed (crowns, bridges)', 'Crown, bridge'], ['pedo', 'Pedodontics', 'Any treatment for a patient under 13']];
/* The 0.7 styles ship with this file, so the new screens look right even if an older index.html is still cached. */
(function () { const st = document.createElement('style'); st.id = 'dv07css'; st.textContent = `/* 0.7 · landing: sign up today, student card, monthly/yearly pricing */
.lprf{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.lprf span{display:inline-flex;align-items:center;background:#e7f3f1;color:#0b5d57;border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:600;white-space:nowrap}
.lpstu{display:flex;align-items:center;gap:20px;margin-top:18px;border:1px solid #b9ded8;background:linear-gradient(135deg,#f0faf8,#fff 70%);border-radius:16px;padding:22px 24px}
.lpstu .lpi{width:56px;height:56px;font-size:28px;margin:0;flex:none;background:#fff;border:1px solid #cce7e3}.lpstu>div:nth-child(2){flex:1;min-width:0}.lpstu b{font-size:17px}.lpstu p{margin:6px 0 0;color:#475467;font-size:14px;line-height:1.6;max-width:640px}.lpstu .lpb{flex:none;width:auto}
.lpnew{display:inline-block;background:#f5a524;color:#14181f;font-size:10.5px;font-weight:700;letter-spacing:1px;border-radius:6px;padding:2px 7px;margin-left:8px;vertical-align:3px}
.lppr2{background:#0b1220;color:#e4e7ec;border-radius:24px;padding:40px}.lppr2 h2{color:#fff;margin:0 0 6px;font-size:28px}.lppr2 p{color:#98a2b3;line-height:1.7;margin:0}
.lpph{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap;margin-bottom:26px}.lpph>div:first-child{flex:1 1 320px}
.lptg{display:inline-flex;background:#1d2939;border-radius:12px;padding:4px;gap:4px;flex:none}.lptg button{border:0;background:none;color:#cfd4dc;font:500 14px Poppins,sans-serif;padding:9px 16px;border-radius:9px;cursor:pointer}.lptg button.on{background:#fff;color:#14181f}.lptg small{font-size:11px;color:#f5a524;margin-left:4px;font-weight:600}.lptg button.on small{color:#b54708}
.lpcards{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:stretch}.lpcards .lppc{display:flex;flex-direction:column}.lpcards .lppc ul{flex:1}.lpsv{font-size:13px;color:#667085;margin-top:4px}.lppc.alt{background:#f0faf8}.lppc.alt .lpbn{color:#b54708}
/* 0.7 · plan choice, welcome cards, student screens */
.plan.pick{width:100%;background:#fff;border:1.5px solid var(--line);font:inherit;text-align:left;gap:12px;margin-top:10px;cursor:pointer;color:inherit}.plan.pick.on{border:2px solid var(--brand);background:var(--soft)}
.plan .rd{width:18px;height:18px;border-radius:50%;border:2px solid #98a2b3;flex:none}.plan.pick.on .rd{border-color:var(--brand);box-shadow:inset 0 0 0 4px #fff;background:var(--brand)}
.kcards{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:18px 0}.kcard{background:#fff;border:1.5px solid var(--line);border-radius:18px;padding:22px;display:flex;flex-direction:column}.kcard.on{border:2px solid #0f766e;box-shadow:0 6px 22px rgba(15,118,110,.12)}
.kcard .kic{font-size:30px}.kcard>b{font-size:18px;margin-top:8px}.kcard p{margin:6px 0 10px;font-size:14px;line-height:1.55}.kcard ul{margin:0 0 14px;padding:0;list-style:none;flex:1}.kcard li{font-size:13.5px;padding:5px 0;border-bottom:1px solid #f0f1f3}.kcard li:before{content:"✓  ";color:#0f766e;font-weight:700}.kpr{font-size:13.5px;color:#475467;margin-bottom:14px}
.tiles.n4{grid-template-columns:repeat(4,1fr)}.kback{font-size:20px;padding:4px 8px 4px 0;color:var(--muted);text-decoration:none}.kacct{display:inline-flex;align-items:center;gap:4px;flex:0 1 auto;min-width:0;border:1px solid var(--line);background:#fff;border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;color:#344054;cursor:pointer}.kacct span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rqbar{height:6px;background:#eef0f3;border-radius:4px;margin-top:6px;max-width:220px;overflow:hidden}.rqbar i{display:block;height:100%;background:var(--brand);border-radius:4px}
textarea.in.ta{height:auto;min-height:62px;padding:10px 12px;line-height:1.5;resize:vertical;font:inherit}
.stpw{display:flex;flex-direction:column;gap:8px}.stpr{display:grid;grid-template-columns:150px 1fr 80px 120px 36px;gap:8px;align-items:center}
.sfp{border:1px solid var(--line);border-radius:10px;padding:10px;background:#fff}.sfh{display:flex;align-items:center;gap:10px;border-bottom:3px solid var(--b);padding-bottom:8px}.sfh .l{width:40px;height:40px;flex:none}.sfh .l svg,.sfh .l img{width:100%;height:100%}.sfh b{display:block;font-size:12.5px;color:var(--b);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sfh small{font-size:10.5px;color:var(--muted)}.sfh span{font-size:10px;font-weight:600;letter-spacing:1px;color:var(--b)}.sfl{font-size:11.5px;background:#f4f6f8;border-radius:6px;padding:6px 8px;margin-top:8px}
.rpl{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--line);cursor:pointer}.rpl:hover{background:#f9fafb}.rpl .av{width:36px;height:36px;font-size:13px;flex:none}.rpl div{flex:1;min-width:0}.rpl small{display:block;color:var(--muted);font-size:12px}
@media (max-width:820px){.lpcards,.kcards{grid-template-columns:1fr}.lppr2{padding:24px}.lpstu{flex-direction:column;align-items:flex-start}.lpstu .lpb{width:100%;justify-content:center}.tiles.n4{grid-template-columns:1fr 1fr}.stpr{grid-template-columns:1fr 70px 36px}.stpr select,.stpr input[data-k="status"]{grid-column:span 3}}
`; document.head.appendChild(st); })();
function isStu() { return !!(S.clinic && S.clinic.kind === 'student'); }
function stuYearWords(y) { y = String(y || ''); return /intern/i.test(y) ? 'a dental intern' : y ? 'a ' + y.toLowerCase().replace(/ year$/, '-year') + ' dental student' : 'a dental student'; }
function stuBrand() { const c = S.clinic || {}; return readableBrand(c.schoolBrand || '#1e3a8a'); }
function ta(path, ph, rows) { return '<textarea class="in ta" data-f="' + path + '" id="i_' + path.replace('.', '_') + '" rows="' + (rows || 2) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' + esc(v(path, '')) + '</textarea>'; }
function schoolField(form) { return '<input class="in" data-f="' + form + '.school" id="i_' + form + '_school" list="dvSchools" autocomplete="off" placeholder="Search your school…" value="' + esc(v(form + '.school', '')) + '"><datalist id="dvSchools">' + DV_SCHOOLS.map(s => '<option value="' + esc(s) + '">').join('') + '</datalist><div class="muted sm" style="margin-top:4px">Pick it from the list. If your school isn\'t listed, just type it.</div>'; }
function yearField(form) { return chips(form + '.year', STU_YEARS.concat(['Other'])) + (v(form + '.year') === 'Other' ? '<input class="in" style="margin-top:8px" data-f="' + form + '.yearOther" placeholder="Type your year level" value="' + esc(v(form + '.yearOther', '')) + '">' : ''); }
function yearOf(form) { const y = v(form + '.year', ''); return y === 'Other' ? String(v(form + '.yearOther', '')).trim() : y; }
function yearToForm(form, y) { if (!y) return; if (STU_YEARS.indexOf(y) >= 0) setF(form + '.year', y); else { setF(form + '.year', 'Other'); setF(form + '.yearOther', y); } }

/* ---------------------------------------------------- choose clinic or student -- */
/* Top bar on the welcome and setup screens: a way back to the main page, and the Google account with a way to change it. */
function kindTop() {
  const em = esc(S.meta.email || '');
  return '<div class="top"><button class="link kback" data-act="acctMenu" data-v="home" title="Back to the main page">←</button><div class="cn" style="font-size:19px;flex:none">Den<span style="color:#0f766e">Voyage</span></div><div class="sp"></div>' +
    (S.upgrading ? '<span class="muted">' + em + '</span>' : '<button class="kacct" data-act="acctMenu"><span>' + em + '</span> ▾</button>') + '</div>' +
    (S.acctMenu && !S.upgrading ? '<div class="menu"><div class="mh">Signed in to Google<small>' + em + '</small></div><button data-act="acctChange">Use Another Google Account</button><button data-act="acctChange" data-v="home">Back to the Main Page</button></div>' : '');
}
function vKind() {
  const pre = localStorage.getItem('dvPreKind') || '';
  const card = (k, ic, t, d, list, price, btn) => '<div class="kcard' + (pre === k ? ' on' : '') + '"><div class="kic">' + ic + '</div><b>' + t + '</b><p class="muted">' + d + '</p><ul>' + list.map(x => '<li>' + x + '</li>').join('') + '</ul><div class="kpr"><b>30 days free</b>, then ' + price + '</div><button class="btn ' + (pre && pre !== k ? 'ghost' : 'dark') + ' wide" data-act="kindPick" data-v="' + k + '">' + btn + '</button></div>';
  return kindTop() + '<div class="wrap narrow"><h1>Welcome! How will you use DenVoyage?</h1><p class="muted">Pick one. It sets up the right screens and forms for you.</p><div class="kcards">' +
    card('clinic', '🏥', 'Dental Clinic', 'For a clinic that sees patients, records payments and works with a team.', ['Patients, treatments, X-rays and files', 'Payments, balances, receipts and statements', 'Certificates, prescriptions, consent and referral letters', '2 dentists + 2 staff, appointments and online booking'], '₱399 a month or ₱3,990 a year', 'Set Up My Clinic →') +
    card('student', '🎓', 'Dental Student', 'For your clinical cases in dental school, on your own phone or laptop.', ['Patient records for your clinical cases', 'X-rays, photos and files for each patient', 'Six forms for your clinicals, ready to print', 'FDI tooth chart and appointments', 'Track your case requirements'], '₱99 a month or ₱990 a year', 'Set Up as a Student →') +
    '</div><div class="note">✓ No payment details needed. Nothing is charged automatically. You choose whether to continue when your 30 free days end.</div></div>';
}
const _vSetupS = vSetup;
vSetup = function () {
  const f = F('setup');
  if (S.busy) return _vSetupS();
  if (!f.kind) return vKind();
  if (f.kind === 'student') return vStuSetup();
  const h = String(_vSetupS()).replace(/^<div class="top">[\s\S]*?<span class="muted">[^<]*<\/span><\/div>/, kindTop());
  return h.replace('<div class="actions"><span></span><button class="btn dark" data-act="setupNext">', '<div class="actions"><button class="btn ghost" data-act="kindBack">← ' + (S.upgrading ? 'Cancel' : 'Back') + '</button><button class="btn dark" data-act="setupNext">');
};
function stuTop(step) { return kindTop() + '<div class="wrap narrow"><div class="steps">' + [1, 2].map(i => '<span class="' + (i <= step ? 'on' : '') + '"></span>').join('') + '</div>'; }
function vStuSetup() {
  const f = F('setup'); f.step = f.step || 1;
  const err = S.lastErr ? '<div class="note bad">' + esc(S.lastErr) + '</div>' : '';
  if (f.step === 1) return stuTop(1) + '<h1>About you</h1><p class="muted">Printed on your forms. You can change this later in Settings.</p><div class="card" style="max-width:620px">' +
    fld('Full Name', inp('setup.name', { ph: 'e.g. Juan P. Dela Cruz' })) + fld('School / College of Dentistry', schoolField('setup')) + fld('Year Level', yearField('setup')) + '</div>' + err +
    '<div class="actions" style="max-width:620px"><button class="btn ghost" data-act="kindBack">← Back</button><button class="btn dark" data-act="stuNext">Next: Your PIN →</button></div></div>';
  return stuTop(2) + '<h1>Your PIN</h1><p class="muted">Opens DenVoyage on your devices.</p><div class="grid2 top-a"><div class="card">' +
    '<div class="row2">' + fld('PIN', inp('setup.apin', { type: 'password', mode: 'numeric', max: 4, ph: '4 digits' })) + fld('Type it again', inp('setup.apin2', { type: 'password', mode: 'numeric', max: 4, ph: '4 digits' })) + '</div><p class="muted sm">You are the only user of a student account, so there is no assistant step.</p></div>' +
    '<div class="card soft"><div class="lbl">YOUR FORMS WILL START LIKE THIS</div>' + stuHeadPreview(f.name, f.school, yearOf('setup')) + '</div></div>' + err +
    '<div class="actions"><button class="btn ghost" data-act="stuBack">← Back</button><button class="btn dark" data-act="stuFinish">Finish · Open My Account</button></div></div>';
}
function stuHeadPreview(name, school, year, logo, brand) {
  const b = readableBrand(brand || '#1e3a8a'), mark = logo ? '<img src="' + logo + '" style="width:100%;height:100%;object-fit:contain">' : initialsSvg(initials(school || 'School'), b);
  return '<div class="sfp" style="--b:' + b + '"><div class="sfh"><div class="l">' + mark + '</div><div style="flex:1;min-width:0"><b>' + esc(String(school || 'Your School').toUpperCase()) + '</b><small>College of Dentistry · Dental Clinic</small></div><span>TREATMENT PLAN</span></div><div class="sfl">Student Clinician: <b>' + esc(name || 'Your Name') + '</b>' + (year ? ' · ' + esc(year) : '') + '</div></div>';
}

/* --------------------------------------------------------------- the app -- */
const _permS = perm; perm = function (k) { if (isStu() && /^(billing|pay|receipts|certs|rx)$/.test(k)) return false; return _permS(k); };
const _vWhoS = vWho;
vWho = function () {
  if (!isStu()) return _vWhoS();
  const f = F('who'); f.pick = 'admin';
  return _vWhoS().replace('<button class="link" data-act="whoBack">← Not you? Choose another person</button>', '<div class="muted sm" style="margin-top:18px">Signed in to Google as ' + esc(S.meta.email) + '</div>');
};
const _topbarS = topbar;
topbar = function () {
  if (!isStu()) return _topbarS();
  const c = S.clinic;
  return '<div class="top"><div class="lg" data-act="home">' + markHtml() + '</div><div class="cn" data-act="home">' + esc(c.name) + '<small>' + esc([c.school, (c.year || 'Dental') + ' Student'].filter(Boolean).join(' · ')) + '</small></div><div class="sp"></div>' +
    '<span id="st" class="chip"></span><button class="hq" data-act="nav" data-v="help" aria-label="Help and support" title="Help & Support">?</button><button class="av" data-act="menu">' + esc(initials(c.name)) + '</button>' +
    (S.menu ? '<div class="menu"><div class="mh">' + esc(c.name) + '<small>' + esc(S.meta.email) + '</small></div><button data-act="nav" data-v="settings">Settings</button><button data-act="switchWho">Lock</button><button data-act="syncNow">Save to Drive Now</button><button data-act="nav" data-v="help">Help &amp; Support</button><div class="msep"></div><button class="mso" data-act="signOut">Sign Out</button></div>' : '') + '</div>';
};
const _bannersS = banners;
banners = function () {
  let h = _bannersS();
  if (!isStu()) return h;
  const b = billState();
  if (b.state === 'trial' && !b.unknown && !b.pending && b.endsOn && h.indexOf('free days</b> end') < 0) {
    const days = Math.round((new Date(b.endsOn + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000);
    if (days >= 0) h += bn(['blue', '🎓 Your <b>' + (b.trialDays || 30) + ' free days</b> end ' + (days === 0 ? '<b>today</b>' : 'in <b>' + days + ' day' + (days === 1 ? '' : 's') + '</b>') + ' (' + esc(dLong(b.endsOn)) + '). No payment details needed. Subscribe any time to keep adding records.', 'See Plans', 'pay']);
  }
  return h;
};
const _routeViewS = routeView;
routeView = function () {
  if (isStu()) { const r = S.route.v; if (r === 'reqs') return vReqs(); if (r === 'forms') return vStuForms(); if (r === 'pb') return vStuHome(); }
  return _routeViewS();
};
const _vHomeS = vHome; vHome = function () { return isStu() ? vStuHome() : _vHomeS(); };
const _viewS = view; view = function () { if (S.upgrading && S.meta && S.meta.fileId && S.clinic.name) return vSetup(); return _viewS(); };

function vStuHome() {
  const ps = livePatients(), c = S.clinic, rq = reqCounts(), withNeed = rq.filter(r => r.need > 0);
  const need = withNeed.reduce((n, r) => n + r.need, 0), done = withNeed.reduce((n, r) => n + Math.min(r.done, r.need), 0);
  const txCount = ps.reduce((n, p) => n + ents('tx', p.id).length, 0);
  const q = v('home.q'), hits = q ? searchPatients(q).slice(0, 8) : [];
  const stats = [['Patients', ps.length.toLocaleString(), 'on record'], ['Cases Done', casesDone(rq), need ? 'for your requirements' : 'set your counts in Requirements'], ['Treatments', txCount.toLocaleString(), 'saved so far']]; stats.splice(1, 0, ['Appointments Today', apptsOn(today()).length, apptStatLine(), ' data-act="apGoDay" data-v="' + today() + '"']);
  const tiles = [['patients', ICON.people, 'Patients', 'Records, history, files'], ['newpatient', '＋', 'New Patient', 'Start a case'], ['appts', ICON.cal, 'Appointments', apptTileText()], ['reqs', '✓', 'Requirements', 'Cases done vs needed']];
  const recent = ps.map(p => Object.assign({}, p, { lv: lastVisit(p.id) })).sort((a, b) => ((b.lv || b.at || '') > (a.lv || a.at || '') ? 1 : -1)).slice(0, 5);
  const first = String(c.name || '').split(/\s+/)[0];
  return '<div class="hero"><div class="mark">' + markHtml() + '</div><h1>' + greet() + ', ' + esc(first) + '</h1><div class="sub">' + esc(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })) + (c.school ? ' · ' + esc(c.school) : '') + '</div>' +
    '<div class="stats">' + stats.map(s => '<div class="stat' + (s[3] ? ' click' : '') + '"' + (s[3] || '') + '><small>' + s[0] + '</small><b>' + esc(s[1]) + '</b><em>' + esc(s[2]) + '</em></div>').join('') + '</div>' +
    '<div class="search"><div class="in-w">' + inp('home.q', { ph: '⌕  Search name, mobile or patient no.' }) + (hits.length ? '<div class="drop">' + hits.map(p => '<button data-act="openP" data-id="' + p.id + '"><b>' + esc(nameOf(p)) + '</b><span>' + esc(pno(p)) + ' · ' + esc(p.mobile || '') + '</span></button>').join('') + '</div>' : q ? '<div class="drop"><div class="muted" style="padding:12px">No patient found.</div></div>' : '') + '</div><button class="btn acc" data-act="nav" data-v="newpatient">＋ New Patient</button></div></div>' +
    '<div class="tiles n4">' + tiles.map(t2 => '<button class="tile" data-act="nav" data-v="' + t2[0] + '"><span class="ic">' + t2[1] + '</span><span><b>' + t2[2] + '</b><small>' + t2[3] + '</small></span></button>').join('') + '</div>' +
    '<div class="grid2 top-a"><div class="card"><div class="row-between"><h2>Recent Patients</h2><button class="btn ghost sm" data-act="nav" data-v="patients">See All</button></div>' + (recent.length ? recent.map(p => '<div class="rpl" data-act="openP" data-id="' + p.id + '"><span class="av">' + esc(initials(nameOf(p))) + '</span><div><b>' + esc(nameOf(p)) + '</b><small>' + esc(pno(p)) + (p.lv ? ' · last seen ' + esc(dShort(p.lv)) : '') + '</small></div></div>').join('') : '<p class="muted">No patients yet. Start with New Patient.</p>') + '</div>' +
    '<div class="card"><div class="row-between"><h2>Requirements</h2><button class="btn ghost sm" data-act="nav" data-v="reqs">See All</button></div><div class="muted sm">Counts go up as you save treatments.</div>' + reqRows(rq.filter(r => r.need > 0 || r.done > 0).slice(0, 7), false) + '</div></div>';
}

/* ------------------------------------------------------ patient page -- */
const _vPatientS = vPatient;
vPatient = function () {
  if (!isStu()) return _vPatientS();
  if (S.route.tab === 'pay') S.route.tab = 'tx';
  return _vPatientS().replace(/<button class="[^"]*" data-act="ptab" data-v="pay">Payments<\/button>/, '').replace('data-v="docs">Documents</button>', 'data-v="docs">Forms</button>');
};
const _pTxS = pTx;
pTx = function (p) {
  if (!isStu()) return _pTxS(p);
  const keep = L.treatments; L.treatments = keep.concat(STU_TX.filter(t => keep.indexOf(t) < 0));
  try { return _pTxS(p); } finally { L.treatments = keep; }
};
const _txOptionsS = txOptions;
txOptions = function () {
  if (!isStu()) return _txOptionsS();
  const keep = L.treatments; L.treatments = keep.concat(STU_TX.filter(t => keep.indexOf(t) < 0));
  try { return _txOptionsS(); } finally { L.treatments = keep; }
};
const _pDocsS = pDocs;
pDocs = function (p) {
  if (!isStu()) return _pDocsS(p);
  const list = Array.from(S.docBy.get(p.id) || []).map(id => S.docs.get(id)).filter(d => d && STU_DOCS[d.type]).sort((a, b) => a.at < b.at ? 1 : -1);
  return '<div class="grid2 top-a"><div class="card"><h2>New Form</h2>' + Object.keys(STU_DOCS).map(k => '<div class="docbtn"><div class="dt">📄</div><div style="flex:1"><b>' + esc(STU_DOCS[k][0]) + '</b><small>' + esc(STU_DOCS[k][2]) + '</small></div><button class="btn dark sm" data-act="newForm" data-v="' + k + '">New</button></div>').join('') + '</div>' +
    '<div class="card"><h2>Printed</h2>' + (list.length ? '<table><tr><th>Date</th><th>Form</th><th></th></tr>' + list.map(d => '<tr><td class="nw">' + esc(dShort(d.date)) + '</td><td><b>' + esc(DOC_NAMES[d.type]) + '</b><div class="pid">' + esc(docNo(d)) + '</div></td><td class="r"><button class="btn ghost sm" data-act="openDoc" data-id="' + d.id + '">Open</button></td></tr>').join('') + '</table>' : '<p class="muted">No forms printed for this patient yet.</p>') +
    '<p class="muted sm">Each form fills in what is already saved for this patient. Signature lines are left blank to sign by hand.</p></div></div>';
};
function vStuForms() {
  const list = Array.from(S.docs.values()).filter(d => STU_DOCS[d.type] && isLivePid(d.pid)).sort((a, b) => a.at < b.at ? 1 : -1).slice(0, 60);
  return '<button class="back" data-act="home">← Home</button><h1>Forms</h1><div class="grid2 top-a"><div class="card"><h2>Six forms for your clinicals</h2>' + Object.keys(STU_DOCS).map(k => '<div class="line"><b>' + esc(STU_DOCS[k][0]) + '</b><div class="muted sm">' + esc(STU_DOCS[k][2]) + '</div></div>').join('') +
    '<div class="note">To print a form, open the patient, then the Forms tab. Each form is filled in from that patient\'s record.</div><div class="btnrow"><button class="btn dark sm" data-act="nav" data-v="patients">Choose a Patient</button></div></div>' +
    '<div class="card"><h2>Recently Printed</h2>' + (list.length ? '<table><tr><th>Date</th><th>Form</th><th>Patient</th><th></th></tr>' + list.map(d => { const p = S.patients.get(d.pid) || {}; return '<tr><td class="nw">' + esc(dShort(d.date)) + '</td><td><b>' + esc(DOC_NAMES[d.type]) + '</b><div class="pid">' + esc(docNo(d)) + '</div></td><td class="click" data-act="openP" data-id="' + esc(d.pid) + '" data-tab="docs">' + esc(nameOf(p)) + '</td><td class="r"><button class="btn ghost sm" data-act="openDoc" data-id="' + d.id + '">Open</button></td></tr>'; }).join('') + '</table>' : '<p class="muted">Nothing printed yet.</p>') + '</div></div>';
}

/* --------------------------------------------------------- requirements -- */
function reqTypes() { const t = S.clinic.reqTypes; return Array.isArray(t) ? t : REQ_DEF.map(r => ({ id: r[0], name: r[1], need: 0, from: r[2] })); }
function teethIn(e) { const n = String(e.tooth || '').split(/[,\s]+/).filter(x => /^\d{2}$/.test(x)).length; return n || 1; }
function ageAt(birth, date) { if (!birth || !date) return ''; const b = new Date(birth + 'T00:00:00'), d = new Date(date + 'T00:00:00'); let a = d.getFullYear() - b.getFullYear(); if (d.getMonth() < b.getMonth() || (d.getMonth() === b.getMonth() && d.getDate() < b.getDate())) a--; return a; }
/* "5 of 12" once counts are set in Requirements, otherwise the cases done so far. */
function casesDone(rq) {
  rq = rq || reqCounts(); const w = rq.filter(r => r.need > 0), need = w.reduce((n, r) => n + r.need, 0);
  return need ? w.reduce((n, r) => n + Math.min(r.done, r.need), 0) + ' of ' + need : String(rq.reduce((n, r) => n + r.done, 0));
}
function reqCounts() {
  const types = reqTypes(), out = types.map(t => ({ id: t.id, name: t.name, need: Number(t.need) || 0, from: t.from || (t.tx || []).join(', '), done: 0, hits: [] }));
  const live = new Set(livePatients().map(p => p.id));
  const txs = Array.from(S.tx.values()).filter(e => !e.voided && live.has(e.pid)).sort((a, b) => a.date < b.date ? -1 : 1);
  const pedoSeen = new Set();
  txs.forEach(e => {
    const names = e.treatments || [], p = S.patients.get(e.pid);
    types.forEach((t, i) => {
      const o = out[i], rule = REQ_RULES[t.id];
      if (t.id === 'pedo') { const a = ageAt(p.birth, e.date); if (a !== '' && a < 13 && !pedoSeen.has(e.pid)) { pedoSeen.add(e.pid); o.done++; o.hits.push({ pid: e.pid, date: e.date, what: names.join(', '), n: 1 }); } return; }
      let hit, n = 1;
      if (rule) { hit = names.some(x => rule[0].test(x) && !(rule[2] && rule[2].test(x))); if (rule[1]) n = teethIn(e); }
      else { const want = (t.tx || []).map(fold); hit = names.some(x => want.indexOf(fold(x)) >= 0); }
      if (hit) { o.done += n; o.hits.push({ pid: e.pid, date: e.date, what: names.join(', ') + (e.tooth ? ' · tooth ' + e.tooth : ''), n: n }); }
    });
  });
  return out;
}
function reqRows(rows, tap) {
  if (!rows.length) return '<p class="muted">No counts yet. Open Requirements and type how many of each case your school requires.</p>';
  return '<table class="mt"><tr><th>Case type</th><th class="r">Done</th><th class="r">Needed</th><th></th></tr>' + rows.map(r => '<tr><td><b>' + esc(r.name) + '</b>' + (r.need ? '<div class="rqbar"><i style="width:' + Math.min(100, Math.round(r.done / r.need * 100)) + '%"></i></div>' : '') + '</td><td class="r">' + (tap && r.done ? '<button class="link" data-act="reqHits" data-id="' + esc(r.id) + '">' + r.done + '</button>' : r.done) + '</td><td class="r">' + (r.need || '—') + '</td><td class="r">' +
    (!r.need ? '' : r.done >= r.need ? '<span class="tag green">Complete</span>' : '<span class="tag amber">' + (r.need - r.done) + ' to go</span>') + '</td></tr>').join('') + '</table>';
}
function vReqs() { return '<button class="back" data-act="home">← Home</button><h1>Requirements</h1>' + reqEditor(); }
function reqEditor() {
  const f = F('rq'); if (!f.list) f.list = JSON.parse(JSON.stringify(reqTypes()));
  const counts = reqCounts(), cnt = id => (counts.find(c => c.id === id) || { done: 0 }).done;
  const edit = !!f.edit;
  if (!edit) return '<div class="muted">Each saved treatment adds to its count. Tap a count to see which patients it came from.</div><div class="card">' + reqRows(counts, true) + '<div class="btnrow"><button class="btn dark sm" data-act="reqEdit">Set the Counts</button><button class="btn ghost sm" data-act="reqPrint">Print or Save PDF</button></div>' +
    '<p class="muted sm">Restorations, extractions and endodontics count each tooth. Other case types count each visit, and pedodontics counts each patient under 13.</p></div>';
  return '<div class="muted">Type how many of each case your school requires. Leave 0 for any you don\'t need.</div><div class="card"><table><tr><th>Case type</th><th style="width:90px">Needed</th><th class="r" style="width:60px">Done</th><th class="hide-m">Counted from</th><th></th></tr>' +
    f.list.map((t, i) => '<tr><td><input class="in" data-rq="' + i + '" data-k="name" value="' + esc(t.name) + '"></td><td><input class="in" inputmode="numeric" data-rq="' + i + '" data-k="need" value="' + esc(t.need || 0) + '"></td><td class="r">' + cnt(t.id) + '</td><td class="hide-m muted sm">' + esc(t.from || (t.tx || []).join(', ')) + '</td><td class="r"><button class="ib" title="Remove" data-act="reqDel" data-i="' + i + '">' + ICON.trash + '</button></td></tr>').join('') + '</table>' +
    '<h2 class="mt">Add your own case type</h2><div class="row2">' + fld('Name', inp('rq.nname', { ph: 'e.g. Sealants' })) + fld('Needed', inp('rq.nneed', { mode: 'numeric', ph: '0' })) + '</div>' +
    fld('Counted from these treatments', msel('rq.ntx', txOptions(), { add: 1, ph: 'Choose the treatments that count', sph: 'Search, or type a treatment' })) + '<div class="btnrow"><button class="btn ghost sm" data-act="reqAdd">＋ Add Case Type</button></div>' +
    '<div class="actions"><button class="btn ghost" data-act="reqCancel">Cancel</button><button class="btn dark" data-act="reqSave">Save Requirements</button></div></div>';
}
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.rq !== undefined) { const it = F('rq').list[Number(t.dataset.rq)]; if (it) it[t.dataset.k] = t.dataset.k === 'need' ? String(t.value).replace(/\D/g, '') : t.value; } });

/* ------------------------------------------------------------- settings -- */
const _vSettingsS = vSettings;
vSettings = function () {
  if (!isStu()) return _vSettingsS();
  const tab = S.route.tab || 'about';
  const tabs = [['about', 'About You'], ['pin', 'PIN'], ['reqs', 'Requirements'], ['acct', 'Account'], ['plan', 'Plan & Payments'], ['data', 'Your Data']];
  return '<button class="back" data-act="home">← Home</button><h1>Settings</h1><div class="tabs">' + tabs.map(t => '<button class="' + (t[0] === tab ? 'on' : '') + '" data-act="stab" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
    (tab === 'pin' ? stuPin() : tab === 'reqs' ? '<div style="margin-top:14px">' + reqEditor() + '</div>' : tab === 'acct' ? stuAcct() : tab === 'plan' ? sPlan() : tab === 'data' ? stuWords(sData()) : stuAbout());
};
/* Student wording on the shared data and move screens. */
function stuWords(h) { return String(h).replace(/the Admin PIN/g, 'your PIN').replace(/Admin PIN/g, 'PIN').replace(/Move Clinic/g, 'Move Account').replace(/the whole clinic/g, 'your whole account').replace(/your clinic\'s own Google Drive/g, 'your own Google Drive'); }
if (typeof vMove === 'function') { const _vMoveS = vMove; vMove = function () { const h = _vMoveS.apply(this, arguments); return isStu() ? stuWords(h) : h; }; }
function stuAbout() {
  const c = S.clinic, f = F('sa2');
  if (!f._init) { Object.assign(f, { _init: 1, name: c.name, school: c.school, look: !!c.look, brand: c.schoolBrand || '#1e3a8a' }); yearToForm('sa2', c.year); }
  const lg = f.logo, logoUrl = lg ? lg.clean : (c.schoolLogoId ? S.imgs[c.schoolLogoId] : ''), brand = f.brand || '#1e3a8a';
  const box = logoUrl ? '<img src="' + logoUrl + '" style="width:100%;height:100%;object-fit:contain">' : initialsSvg(initials(f.school || 'School'), readableBrand(brand));
  const sw2 = (lg ? [lg.brand] : []).concat(c.schoolBrand ? [c.schoolBrand] : []).concat(['#1e3a8a', '#7f1d1d', '#065f46', '#7e22ce', '#b45309', '#0f766e']).filter((x, i, a) => a.indexOf(x) === i).slice(0, 7);
  const prevB = f.look ? readableBrand(brand) : '#0f766e';
  return '<div class="grid2 top-a"><div class="card"><h2>About You</h2>' + fld('Full Name', inp('sa2.name')) + fld('School / College of Dentistry', schoolField('sa2')) + fld('Year Level', yearField('sa2')) +
    '<p class="muted sm">Forms printed after a change show the new details. Forms already printed stay as they were.</p><div class="btnrow"><button class="btn dark sm" data-act="stuSaveAbout">Save</button></div></div>' +
    '<div class="card"><h2>School look <span class="muted sm">(optional)</span></h2><div class="swrow"><div><b>Use my school\'s look</b><small>Logo and colours on your screens</small></div>' + sw('sa2.look', f.look) + '</div>' +
    '<div class="logo-row" style="margin-top:12px"><div class="logo-box">' + box + '</div><div><label class="btn ghost sm file">⤒ ' + (logoUrl ? 'Change School Logo' : 'Upload School Logo') + '<input type="file" accept="image/*" data-file="schoolLogo" hidden></label>' + (logoUrl ? ' <button class="btn ghost sm" data-act="stuLogoRemove">Remove</button>' : '') + '<div class="muted sm">Colours are picked from the logo, like a clinic logo. The logo also goes on the header of your forms.</div></div></div>' +
    fld('Main Colour', colorPick('sa2.brand', sw2, brand)) +
    '<div class="lbl" style="margin-top:12px">PREVIEW</div><div class="pvm"><div class="pvt"><div class="pl">' + (f.look && logoUrl ? box : initialsSvg(initials(f.name || 'You'), prevB)) + '</div><b>' + esc(f.name || 'Your Name') + '</b></div><div class="pvh" style="background:linear-gradient(135deg,' + prevB + ',' + shade(prevB, -0.22) + ')"><b>' + greet() + ', ' + esc(String(f.name || '').split(/\s+/)[0]) + '</b><div class="pvs"><div>Patients<b>' + livePatients().length + '</b></div><div>Cases Done<b>' + esc(casesDone()) + '</b></div></div></div></div>' +
    '<div style="margin-top:10px">' + stuHeadPreview(f.name, f.school, yearOf('sa2'), logoUrl, brand) + '</div>' +
    '<p class="muted sm">Turned off, your screens use the standard DenVoyage teal. Forms use the school colour either way.</p><div class="btnrow"><button class="btn dark sm" data-act="stuSaveLook">Save School Look</button></div></div></div>';
}
function stuPin() {
  return '<div class="grid2 top-a"><div class="card"><h2>Your PIN</h2><p class="muted sm">Opens DenVoyage on your devices.</p><div class="row2">' + fld('Current PIN', inp('sa.old', { type: 'password', mode: 'numeric', max: 4 })) + fld('New PIN', inp('sa.new', { type: 'password', mode: 'numeric', max: 4 })) + '</div><div class="btnrow"><button class="btn ghost sm" data-act="saveAdminPin">Change PIN</button></div></div>' +
    '<div class="card"><h2>Screen Lock</h2><p class="muted sm">Asks for your PIN again after no activity. Data stays on the device.</p>' + sel('sa.lockMin', [{ v: '0', t: 'Off' }, { v: '5', t: 'After 5 minutes' }, { v: '10', t: 'After 10 minutes' }, { v: '15', t: 'After 15 minutes' }, { v: '30', t: 'After 30 minutes' }], { def: String(S.staff.lockMin || 0) }) + '<div class="btnrow"><button class="btn ghost sm" data-act="saveLock">Save Screen Lock</button></div></div></div>';
}
function stuAcct() {
  return '<div class="card"><h2>🏥 Upgrade to a Clinic Account</h2><p>Opening your own clinic? Turn this account into a DenVoyage clinic. You keep the same Google account and Drive folder.</p>' +
    '<div class="grid2"><div><div class="lbl">WHAT CARRIES OVER</div><div class="line">✓ Your patients and their treatments</div><div class="line">✓ X-rays, photos and files</div><div class="line">✓ Your printed student forms, kept as files</div></div>' +
    '<div><div class="lbl">WHAT CHANGES</div><div class="line">Plan becomes Clinic · ₱399 a month or ₱3,990 a year, starting with 30 days free</div><div class="line">Clinic menu: payments, certificates, prescriptions, assistant</div><div class="line">Student forms and Requirements leave the menu</div></div></div>' +
    '<p class="muted sm">Next you fill in the clinic and dentist details (clinic name, address, PRC, PTR, signature) and set up the assistant, the same steps a new clinic goes through. Paid student time doesn\'t carry over.</p>' +
    '<div class="note warn"><b>Before you upgrade:</b> this can\'t be switched back to a student account. You can also keep this account and open a separate clinic account with another Google account.</div>' +
    '<div class="btnrow"><button class="btn dark" data-act="stuUpgrade">Upgrade to Clinic →</button></div></div>';
}

/* --------------------------------------------------------------- forms -- */
const SFORM_COND = [['Heart disease', /heart|cardi/i], ['High blood pressure', /hypertension|high blood/i], ['Diabetes', /diabet/i], ['Asthma', /asthma/i], ['Bleeding problems', /bleed|hemophil|anticoag|blood thinner|warfarin/i], ['Hepatitis or liver disease', /hepat|liver/i],
  ['Kidney disease', /kidney|renal/i], ['Tuberculosis', /tubercul|\btb\b/i], ['Epilepsy or seizures', /epilep|seizure/i], ['Thyroid problems', /thyroid/i], ['Stroke', /stroke/i], ['Pregnancy', /pregnan/i], ['Cancer or radiation', /cancer|radiation|chemo/i], ['Anemia', /anemi|anaemi/i], ['HIV', /\bhiv\b|aids/i]];
const SPHASES = ['Systemic / Diagnostic', 'Disease Control', 'Restorative', 'Endodontic', 'Surgical', 'Prosthodontic', 'Maintenance'];
function phaseOf(t) { return /prophyl|scaling|fluoride|sealant|hygiene/i.test(t) ? 'Disease Control' : /extraction|odontectomy|surg/i.test(t) ? 'Surgical' : /root canal|pulpot|pulpect/i.test(t) ? 'Endodontic' : /crown|bridge|denture|veneer/i.test(t) ? 'Prosthodontic' : /consult|x-ray|check/i.test(t) ? 'Systemic / Diagnostic' : 'Restorative'; }
function chartMarksFrom(pid) {
  const m = {};
  ents('tx', pid).sort((a, b) => a.date < b.date ? -1 : 1).forEach(e => { const t = (e.treatments || []).join(' '); const mk = /extraction|odontectomy/i.test(t) ? 'X' : /amalgam/i.test(t) ? 'Am' : /crown|bridge/i.test(t) ? 'Cr' : /restoration|filling|glass ionomer|\bgic\b/i.test(t) && !/temporary/i.test(t) ? 'Co' : '';
    if (mk) String(e.tooth || '').split(/[,\s]+/).filter(x => /^\d{2}$/.test(x)).forEach(x => { m[x] = mk; }); });
  return Object.keys(m).sort().map(k => k + ' ' + m[k]).join(', ');
}
function sformInit(t, p) {
  const f = F('sfm'), tx = ents('tx', p.id), todayTx = tx.filter(e => e.date === today());
  Object.assign(f, { _t: t, date: today(), instr: S.clinic.lastInstr || '' });
  if (t === 'sch') Object.assign(f, { ldv: lastVisit(p.id) ? dLong(lastVisit(p.id)) : '' });
  if (t === 'soe') Object.assign(f, { face: 'Symmetrical', nodes: 'Not palpable', tmj: 'No clicking or pain', lips: 'Normal', buccal: 'Normal', tongue: 'Normal', palate: 'Normal', floor: 'Normal', gingiva: 'Pink, firm, stippled', hyg: 'Fair', calc: 'Slight', bop: 'No', marks: chartMarksFrom(p.id), molar: 'Class I' });
  if (t === 'stp') f.items = tx.slice().sort((a, b) => a.date < b.date ? -1 : 1).map(e => ({ phase: phaseOf((e.treatments || []).join(' ')), proc: (e.treatments || []).join(', '), tooth: e.tooth || '', status: 'Done ' + dShort(e.date) })).concat([{ phase: 'Restorative', proc: '', tooth: '', status: 'Planned' }]);
  if (t === 'sic') { f.procs = Array.from(new Set(todayTx.flatMap(e => e.treatments || []))); f.teeth = Array.from(new Set(todayTx.flatMap(e => String(e.tooth || '').split(/,\s*/).filter(Boolean)))); f.anes = L.consentAnes[0]; const age = ageOf(p.birth); f.signer = age !== '' && Number(age) < 18 ? 'Parent or Guardian' : 'Patient';
    f.risks = []; RISK_FOR.filter(([, re]) => f.procs.some(x => re.test(x))).forEach(([g]) => L.consentRisks[g].forEach(x => f.risks.push(x))); if (/^Local/.test(f.anes)) L.consentRisks.Anesthesia.forEach(x => f.risks.push(x)); }
  if (t === 'spn') f.blank = '6';
  if (t === 'smc') { f.planned = Array.from(new Set(todayTx.flatMap(e => e.treatments || []))); f.anes = L.consentAnes[0]; f.conds = medAlerts(p).join(' · '); f.request = 'Please evaluate the patient and advise whether the planned dental treatment can be done safely, and with what precautions.'; }
}
function sformHtml() {
  const t = S.modal.t, p = S.patients.get(S.route.id), f = F('sfm'); if (f._t !== t) sformInit(t, p);
  const al = medAlerts(p);
  let body = '';
  if (t === 'sch') body = fld('Chief Complaint', ta('sfm.cc', 'In the patient\'s own words')) + fld('History of Present Illness', ta('sfm.hpi')) +
    '<div class="row2">' + fld('Physician', inp('sfm.phys', { ph: 'Name and contact' })) + fld('Last Physical Exam', inp('sfm.lastPE', { ph: 'e.g. June 2026' })) + '</div>' +
    '<div class="row2">' + fld('Last Dental Visit', inp('sfm.ldv')) + fld('Previous Dental Treatment', inp('sfm.pdt', { ph: 'e.g. fillings, extraction' })) + '</div>' +
    '<label>Vital Signs</label><div class="row3">' + fld('Blood Pressure', inp('sfm.bp', { ph: '120/80' })) + fld('Pulse', inp('sfm.pulse', { ph: '/min' })) + fld('Respiration', inp('sfm.resp', { ph: '/min' })) + '</div><div class="row3">' + fld('Temperature', inp('sfm.temp', { ph: '°C' })) + fld('Weight', inp('sfm.wt', { ph: 'kg' })) + fld('Height', inp('sfm.ht', { ph: 'cm' })) + '</div>' +
    '<p class="muted sm">Allergies, conditions and medicines come from the patient\'s Medical History.</p>';
  if (t === 'soe') body = '<label>Extraoral</label><div class="row2">' + fld('Facial Symmetry', inp('sfm.face')) + fld('Lymph Nodes', inp('sfm.nodes')) + '</div><div class="row2">' + fld('TMJ', inp('sfm.tmj')) + fld('Lips', inp('sfm.lips')) + '</div>' +
    '<label>Intraoral</label><div class="row3">' + fld('Buccal Mucosa', inp('sfm.buccal')) + fld('Tongue', inp('sfm.tongue')) + fld('Palate', inp('sfm.palate')) + '</div><div class="row2">' + fld('Floor of Mouth', inp('sfm.floor')) + fld('Gingiva', inp('sfm.gingiva')) + '</div>' +
    fld('Oral Hygiene', chips('sfm.hyg', ['Good', 'Fair', 'Poor'])) +
    fld('Dental Chart <span class="muted">(tap a tooth, then its mark)</span>', markChart('sfm.marks') + '<label style="margin-top:10px">Marks as text</label>' + ta('sfm.marks', 'e.g. 16 C, 26 Co, 36 X', 2) + '<div class="muted sm">Filled in from saved treatments. C caries, X missing, Am amalgam, Co composite, Rf root fragment, Un unerupted, Cr crown, P pontic.</div>') +
    '<label>Periodontal</label><div class="row3">' + fld('Calculus', sel('sfm.calc', ['None', 'Slight', 'Moderate', 'Heavy'])) + fld('Bleeding on Probing', sel('sfm.bop', ['No', 'Yes'])) + fld('Mobility', inp('sfm.mob', { ph: 'e.g. 31 grade I' })) + '</div>' +
    '<label>Occlusion</label><div class="row3">' + fld('Molar Relation', sel('sfm.molar', ['Class I', 'Class II', 'Class III'])) + fld('Overjet', inp('sfm.oj', { ph: 'mm' })) + fld('Overbite', inp('sfm.ob', { ph: 'mm' })) + '</div>' +
    fld('Diagnosis', ta('sfm.dx')) + fld('Radiographs Taken', inp('sfm.rx', { ph: 'e.g. periapical 46, panoramic' }));
  if (t === 'stp') body = fld('Diagnosis', ta('sfm.dx')) + '<label>Procedures, in order</label><div class="stpw">' + (f.items || []).map((it, i) => '<div class="stpr"><select class="in" data-sri="' + i + '" data-k="phase">' + SPHASES.map(x => '<option' + (x === it.phase ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select><input class="in" data-sri="' + i + '" data-k="proc" placeholder="Procedure" value="' + esc(it.proc) + '"><input class="in" data-sri="' + i + '" data-k="tooth" placeholder="Tooth" value="' + esc(it.tooth) + '"><input class="in" data-sri="' + i + '" data-k="status" placeholder="Status" value="' + esc(it.status) + '"><button class="ib" title="Remove" data-act="stpDel" data-i="' + i + '">' + ICON.trash + '</button></div>').join('') + '</div>' +
    '<div class="btnrow"><button class="btn ghost sm" data-act="stpAdd">＋ Add Procedure</button></div>' + fld('Alternatives Discussed <span class="muted">(optional)</span>', ta('sfm.alt')) + '<p class="muted sm">Saved treatments are listed as done. Add the ones still planned.</p>';
  if (t === 'sic') body = '<div class="row2">' + fld('Procedure', msel('sfm.procs', txOptions(), { ph: 'Choose one or more procedures…', sph: 'Search, or type a procedure', add: true })) + fld('Tooth / Area', msel('sfm.teeth', [], { teeth: 1, ph: 'Choose teeth, or Full mouth' })) + '</div>' +
    fld('Anesthesia', sel('sfm.anes', L.consentAnes)) + fld('Risks Explained', msel('sfm.risks', riskOptions(), { ph: 'Choose the risks you explained', sph: 'Search, or type a risk', add: true })) +
    fld('Signed By', chips('sfm.signer', ['Patient', 'Parent or Guardian'])) + (v('sfm.signer') === 'Parent or Guardian' ? fld('Guardian\'s Name', inp('sfm.guardian')) : '') + fld('Witness <span class="muted">(optional)</span>', inp('sfm.witness'));
  if (t === 'spn') body = '<p>Lists every saved treatment of this patient by date, with a line for the instructor\'s signature, then blank lines for the next visits.</p>' + fld('Blank Lines', sel('sfm.blank', ['3', '6', '10', '15']));
  if (t === 'smc') body = fld('To (Physician)', inp('sfm.to', { ph: 'e.g. Dr. Ana Reyes, Internal Medicine' })) + fld('Planned Dental Treatment', msel('sfm.planned', txOptions(), { ph: 'Choose the planned treatment', sph: 'Search, or type a procedure', add: true })) +
    fld('Anesthesia', sel('sfm.anes', L.consentAnes)) + fld('Conditions on Record', inp('sfm.conds')) + fld('Request', ta('sfm.request', '', 3));
  return '<div class="mbox wide"><h2>' + esc(STU_DOCS[t][0]) + '</h2><div class="muted sm">' + esc(nameOf(p)) + (al.length ? ' · <span class="tag red">' + esc(al.join(' · ')) + '</span>' : '') + '</div>' + body +
    '<div class="row2">' + fld('Date', inp('sfm.date', { type: 'date' })) + fld('Clinical Instructor <span class="muted">(optional)</span>', inp('sfm.instr', { ph: 'Printed under the instructor line' })) + '</div>' +
    '<div class="actions"><button class="btn ghost sm" data-act="closeM">Cancel</button><button class="btn dark sm" data-act="issueForm">Save &amp; Print</button></div></div>';
}
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.sri !== undefined) { const it = (F('sfm').items || [])[Number(t.dataset.sri)]; if (it) it[t.dataset.k] = t.value; } });
document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.sri !== undefined) { const it = (F('sfm').items || [])[Number(t.dataset.sri)]; if (it) it[t.dataset.k] = t.value; } });
const _mhS = modalHtml;
modalHtml = function () {
  if (S.modal.k === 'sform') return sformHtml(); if (S.modal.k === 'reqHits') return reqHitsHtml(); if (S.modal.k === 'stushare') return stuShareHtml();
  const h = _mhS();
  if (!isStu() || S.modal.k !== 'send') return h;
  /* Students share forms with an instructor or classmate, so no "patient" wording and nothing is saved to the patient's record. */
  return String(h).replace("Patient\'s Email", 'Email To').replace("Patient's Email", 'Email To').replace('patient@gmail.com', 'name@email.com').replace(/<label class="ck"><input type="checkbox" data-f="snd\.save"[\s\S]*?<\/label>/, '')
    .replace('then pick the patient.', 'then pick who gets it.').replace('with a ready message', 'with a short message');
};
function reqHitsHtml() {
  const r = reqCounts().find(x => x.id === S.modal.id); if (!r) return '';
  return '<div class="mbox"><h2>' + esc(r.name) + ' · ' + r.done + '</h2><div class="muted sm">Counted from saved treatments.</div><table class="mt">' + r.hits.map(h => { const p = S.patients.get(h.pid) || {}; return '<tr class="click" data-act="openP" data-id="' + esc(h.pid) + '"><td class="nw">' + esc(dShort(h.date)) + '</td><td><b>' + esc(nameOf(p)) + '</b><div class="pid">' + esc(h.what) + '</div></td><td class="r">' + h.n + '</td></tr>'; }).join('') + '</table><div class="actions"><span></span><button class="btn dark sm" data-act="closeM">Close</button></div></div>';
}

/* --------------------------------------------------------- printed forms -- */
const STU_CSS = `.doc.stu{font-size:11px;line-height:1.45;padding:12mm 14mm 16mm}.doc.stu .hd{border-bottom-width:3px}.doc.stu .hd .l{width:54px;height:54px}.doc.stu .cn{font-size:15px;text-transform:uppercase;letter-spacing:.5px}
.doc.stu .sti{text-align:right}.doc.stu .sti b{display:block;font-size:14px;letter-spacing:1.5px;color:var(--brand)}.doc.stu .sti span{font-size:9px;letter-spacing:1.5px;color:#667085}
.doc.stu .sln{display:flex;flex-wrap:wrap;gap:4px 18px;background:#f4f6f8;border-radius:6px;padding:7px 10px;margin:10px 0 8px;font-size:10.5px}.doc.stu .sln b{font-weight:600}
.doc.stu h3{font-size:9.5px;letter-spacing:1.5px;color:var(--brand);margin:12px 0 5px;border-bottom:1px solid #e4e7ec;padding-bottom:3px}
.doc.stu .dg{display:flex;flex-wrap:wrap;margin:0 -9px}.doc.stu .dg>div{width:calc(50% - 18px);margin:0 9px 3px;border-bottom:1px solid #d0d5dd;padding:2px 0 3px;min-height:17px}.doc.stu .dg.c3>div{width:calc(33.33% - 18px)}.doc.stu .dg small{display:block;font-size:7.5px;letter-spacing:1.2px;color:#667085;font-weight:600;text-transform:uppercase}.doc.stu .dg>div.w{width:calc(100% - 18px)}
.doc.stu .ck{display:grid;grid-template-columns:repeat(3,1fr);gap:2px 12px;font-size:10.5px}.doc.stu .ck span:before{content:"☐ ";}.doc.stu .ck span.on:before{content:"☒ ";color:var(--brand)}
.doc.stu table.dt{width:100%;border-collapse:collapse;font-size:10.5px}.doc.stu table.dt th{font-size:8px;letter-spacing:1px;text-transform:uppercase;color:#667085;text-align:left;border-bottom:1.5px solid #14181f;padding:5px 4px}.doc.stu table.dt td{border-bottom:1px solid #d0d5dd;padding:6px 4px;height:15px;vertical-align:top}
.doc.stu .chart{display:grid;grid-template-columns:repeat(16,1fr);gap:2px;margin:4px 0}.doc.stu .chart div{border:1px solid #98a2b3;border-radius:3px;text-align:center;font-size:8.5px;color:#667085;padding:2px 0 0}.doc.stu .chart div b{display:block;font-size:10px;color:#14181f;min-height:14px}
.doc.stu .odg{margin:4px 0 2px}.doc.stu .ogr{display:grid;grid-template-columns:repeat(8,1fr) 6px repeat(8,1fr);gap:0 2px}.doc.stu .og{display:flex;flex-direction:column;align-items:center;text-align:center}.doc.stu .og.lo{flex-direction:column-reverse}.doc.stu .og b{font-size:8.5px;color:#344054;font-weight:600;line-height:11px}.doc.stu .og svg{display:block}.doc.stu .og>svg:first-of-type{width:15px;height:27px}.doc.stu .og .sf{width:17px;height:17px;margin:2px 0}.doc.stu .og .sf rect,.doc.stu .og .sf path{fill:none;stroke:#98a2b3;stroke-width:.8}.doc.stu .og i{font-style:normal;font-size:9px;font-weight:700;color:#b42318;min-height:11px;line-height:11px}.doc.stu .og svg .tr{fill:#f6f4ef;stroke:#a8a29a;stroke-width:.8}.doc.stu .og svg .tk{fill:#fff;stroke:#667085;stroke-width:1}.doc.stu .og.mk svg .tk{fill:#fde8e7;stroke:#b42318}.doc.stu .og svg .tx{stroke:#b42318;stroke-width:2;fill:none}.doc.stu .ogm{border-left:1px dashed #98a2b3;margin:0 auto}.doc.stu .ogo{border-top:1px solid #667085;margin:3px 0}.doc.stu .ogr+.ogr{margin-top:4px}.doc.stu .ogl{display:flex;justify-content:space-between;font-size:7.5px;letter-spacing:1.5px;color:#98a2b3;font-weight:600;margin-top:2px}
.doc.stu .sigs{display:flex;gap:22px;margin-top:22px}.doc.stu .box{border:1.5px solid #14181f;border-radius:6px;padding:8px 10px;margin-top:10px}.doc.stu p{margin:5px 0}`;
/* Oral exam chart: tap a tooth, then a mark. The marks are kept as text ("16 C, 36 X") so typing them still works. */
MS.mt = ""; MS.mtt = "adult";
const MARKS = [['C', 'Caries'], ['X', 'Missing'], ['Am', 'Amalgam'], ['Co', 'Composite'], ['Rf', 'Root fragment'], ['Un', 'Unerupted'], ['Cr', 'Crown'], ['P', 'Pontic']];
const FDI_ORDER = FDI_UP.concat(FDI_LO, FDI_UPB, FDI_LOB).map(String);
function parseMarks(t) { const mk = {}; String(t || '').replace(/(\d{2})\s*([^,\d][^,]*)/g, (m0, n, k) => { mk[n] = k.trim(); return m0; }); return mk; }
function marksText(mk) { return Object.keys(mk).sort((a, b) => { const i = FDI_ORDER.indexOf(a), j = FDI_ORDER.indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); }).map(n => n + ' ' + mk[n]).join(', '); }
function markChart(path) {
  const mk = parseMarks(v(path, '')), cur = MS.mt || '', baby = MS.mtt === 'baby', up = baby ? FDI_UPB : FDI_UP, lo = baby ? FDI_LOB : FDI_LO, half = up.length / 2;
  const cell = (n, top) => '<button type="button" class="tc ' + (top ? 'tup' : 'tlo') + (String(n) === cur ? ' on' : '') + '" data-act="mkPick" data-v="' + n + '" aria-label="Tooth ' + n + '"><b>' + n + '</b>' + pickSvg(n, mk[n]) + '<span class="mkl">' + esc(mk[n] || '') + '</span></button>';
  const row = (list, top) => '<div class="trow2" style="grid-template-columns:repeat(' + half + ',1fr) 10px repeat(' + half + ',1fr)">' + list.slice(0, half).map(n => cell(n, top)).join('') + '<i class="tmid"></i>' + list.slice(half).map(n => cell(n, top)).join('') + '</div>';
  return '<div class="mkc"><div class="tpbar"><button type="button" class="pill' + (!baby ? ' on' : '') + '" data-act="mkTab" data-v="adult">Adult</button><button type="button" class="pill' + (baby ? ' on' : '') + '" data-act="mkTab" data-v="baby">Baby Teeth</button></div>' +
    '<div class="tchart' + (baby ? ' baby' : '') + '">' + row(up, true) + '<div class="tocc"></div>' + row(lo, false) + '</div>' +
    (cur ? '<div class="mkbar"><b>Tooth ' + cur + '</b>' + MARKS.map(m => '<button type="button" class="pill' + (mk[cur] === m[0] ? ' on' : '') + '" data-act="mkSet" data-v="' + m[0] + '">' + m[0] + ' <small>' + m[1] + '</small></button>').join('') + (mk[cur] ? '<button type="button" class="pill" data-act="mkSet" data-v="">Clear</button>' : '') + '</div>' : '<div class="tleg"><span>← Patient\'s right</span><span>Tap a tooth to mark it</span><span>Patient\'s left →</span></div>') + '</div>';
}
/* Printed chart: permanent and baby teeth, each with a surface box for writing on. */
function odontogram(mk) {
  const surf = '<svg class="sf" viewBox="0 0 20 20" width="17" height="17"><g fill="none" stroke="#98a2b3" stroke-width=".8"><rect x=".6" y=".6" width="18.8" height="18.8"/><rect x="6" y="6" width="8" height="8"/><path d="M.6 .6L6 6M19.4 .6L14 6M.6 19.4L6 14M19.4 19.4L14 14"/></g></svg>';
  const cell = (n, top) => { const m = mk[n] || ''; return '<div class="og' + (top ? '' : ' lo') + (m ? ' mk' : '') + '"><b>' + n + '</b>' + pickSvg(n, m) + surf + '<i>' + esc(m) + '</i></div>'; };
  const row = (list, top, baby) => { const cells = []; const put = (arr) => arr.forEach(n => cells.push(cell(n, top))); if (baby) { cells.push('<div></div><div></div><div></div>'); put(list.slice(0, 5)); cells.push('<div class="ogm"></div>'); put(list.slice(5)); cells.push('<div></div><div></div><div></div>'); } else { put(list.slice(0, 8)); cells.push('<div class="ogm"></div>'); put(list.slice(8)); } return '<div class="ogr">' + cells.join('') + '</div>'; };
  return '<div class="odg">' + row(FDI_UP, true) + row(FDI_UPB, true, true) + '<div class="ogo"></div>' + row(FDI_LOB, false, true) + row(FDI_LO, false) + '<div class="ogl"><span>RIGHT</span><span>LEFT</span></div></div>';
}
function stuDocHtml(doc) {
  const c = S.clinic, p = S.patients.get(doc.pid) || {}, d = doc.data || {}, st = d.stu || {};
  const school = st.school || c.school || '', sname = st.name || c.name || '', year = st.year || c.year || '', brand = st.brand || stuBrand();
  const u = c.schoolLogoId ? S.imgs[c.schoolLogoId] : '', mark = u ? '<img src="' + u + '" alt="">' : initialsSvg(initials(school || 'School'), brand);
  const caseNo = String(doc.date || doc.at).slice(0, 4) + '-' + String(p.no || 0).padStart(4, '0');
  const head = '<div class="hd"><div class="l">' + mark + '</div><div style="flex:1;min-width:0"><div class="cn">' + esc(school || 'College of Dentistry') + '</div><div class="ca">College of Dentistry · Dental Clinic</div></div><div class="sti"><b>' + esc(STU_DOCS[doc.type][0].replace(' (Student)', '').toUpperCase()) + '</b><span>CASE NO. ' + esc(caseNo) + '</span></div></div>' +
    '<div class="sln"><span><b>Student Clinician:</b> ' + esc(sname) + (year ? ' · ' + esc(year) : '') + '</span><span><b>Patient:</b> ' + esc(fullName(p)) + ' · ' + esc(pno(p)) + '</span><span><b>Date:</b> ' + esc(dLong(doc.date)) + '</span></div>';
  const g = (label, val, cls) => '<div' + (cls ? ' class="' + cls + '"' : '') + '><small>' + label + '</small>' + esc(val || '') + '</div>';
  const instr = signLine('Clinical Instructor · Signature over Printed Name', d.instr || '');
  const sigs = (a, b2, c2) => '<div class="sigs">' + [a, b2, c2].filter(Boolean).join('') + '</div>';
  const foot = '<div class="ft"><span>' + esc(docNo(doc)) + '</span><span>Made with DenVoyage · Student</span></div>';
  const al = (p.allergies || []).filter(a => a && a !== 'None').concat(p.allergyOther ? [p.allergyOther] : []), conds = (p.conditions || []).filter(x => x && x !== 'None').concat(p.conditionOther ? [p.conditionOther] : []);
  let body = '';
  if (doc.type === 'sch') {
    const other = conds.filter(x => !SFORM_COND.some(([, re]) => re.test(x)));
    body = '<h3>PERSONAL DATA</h3><div class="dg c3">' + g('Name', fullName(p)) + g('Age / Sex', patLine(p)) + g('Birthdate', dLong(p.birth)) + g('Address', addrOf(p), 'w') + g('Mobile', p.mobile) + g('Occupation', p.occupation) + g('Email', p.email) + '</div>' +
      '<h3>CHIEF COMPLAINT</h3><p>' + esc(d.cc || '') + '&nbsp;</p><h3>HISTORY OF PRESENT ILLNESS</h3><p>' + esc(d.hpi || '') + '&nbsp;</p>' +
      '<h3>MEDICAL HISTORY</h3><div class="ck">' + SFORM_COND.map(([n, re]) => '<span class="' + (conds.some(x => re.test(x)) ? 'on' : '') + '">' + n + '</span>').join('') + '</div>' +
      '<div class="dg" style="margin-top:6px">' + g('Other conditions', other.join(', ')) + g('Allergies', al.join(', ') || 'None recorded') + g('Medicines taken', p.meds) + g('Physician', d.phys) + g('Last physical exam', d.lastPE) + g('Notes', p.notes) + '</div>' +
      '<h3>DENTAL HISTORY</h3><div class="dg">' + g('Last dental visit', d.ldv) + g('Previous dental treatment', d.pdt) + '</div>' +
      '<h3>VITAL SIGNS</h3><div class="dg c3">' + g('Blood pressure', d.bp) + g('Pulse rate', d.pulse ? d.pulse + ' /min' : '') + g('Respiratory rate', d.resp ? d.resp + ' /min' : '') + g('Temperature', d.temp ? d.temp + ' °C' : '') + g('Weight', d.wt ? d.wt + ' kg' : '') + g('Height', d.ht ? d.ht + ' cm' : '') + '</div>' +
      '<p style="margin-top:12px">I certify that the information above is true and complete to the best of my knowledge.</p>' + sigs(signLine('Patient / Guardian · Signature over Printed Name', fullName(p)), signLine('Student Clinician', sname), instr);
  }
  if (doc.type === 'soe') {
    const mk = {}; String(d.marks || '').replace(/(\d{2})\s*([A-Za-z]{1,3})/g, (m0, n, k) => { mk[n] = k; return m0; });
    const known = new Set(FDI_UP.concat(FDI_LO, FDI_UPB, FDI_LOB).map(String)), extra = Object.keys(mk).filter(k => !known.has(k));
    body = '<h3>EXTRAORAL</h3><div class="dg">' + g('Facial symmetry', d.face) + g('Lymph nodes', d.nodes) + g('TMJ', d.tmj) + g('Lips', d.lips) + '</div>' +
      '<h3>INTRAORAL</h3><div class="dg c3">' + g('Buccal mucosa', d.buccal) + g('Tongue', d.tongue) + g('Palate', d.palate) + g('Floor of mouth', d.floor) + g('Gingiva', d.gingiva) + g('Oral hygiene', d.hyg) + '</div>' +
      '<h3>DENTAL CHART</h3>' + odontogram(mk) +
      '<div style="font-size:9px;color:#667085">C caries · X missing · Am amalgam · Co composite · Rf root fragment · Un unerupted · Cr crown · P pontic' + (extra.length ? ' · Other: ' + esc(extra.map(k => k + ' ' + mk[k]).join(', ')) : '') + '</div>' +
      '<h3>PERIODONTAL</h3><div class="dg c3">' + g('Calculus', d.calc) + g('Bleeding on probing', d.bop) + g('Mobility', d.mob) + '</div>' +
      '<h3>OCCLUSION</h3><div class="dg c3">' + g('Molar relation', d.molar) + g('Overjet', d.oj ? d.oj + ' mm' : '') + g('Overbite', d.ob ? d.ob + ' mm' : '') + '</div>' +
      '<h3>DIAGNOSIS</h3><p>' + esc(d.dx || '') + '&nbsp;</p><div class="dg">' + g('Radiographs taken', d.rx, 'w') + '</div>' + sigs(signLine('Student Clinician', sname), instr);
  }
  if (doc.type === 'stp') {
    const items = (d.items || []).filter(it => it.proc || it.tooth);
    body = '<h3>DIAGNOSIS</h3><p>' + esc(d.dx || '') + '&nbsp;</p><h3>TREATMENT PLAN</h3><table class="dt"><tr><th style="width:5%">#</th><th style="width:19%">Phase</th><th>Procedure</th><th style="width:12%">Tooth</th><th style="width:15%">Status</th><th style="width:17%">Instructor\'s initials</th></tr>' +
      items.concat(Array(Math.max(3, 12 - items.length)).fill({})).map((it, i) => '<tr><td>' + (it.proc ? i + 1 : '') + '</td><td>' + esc(it.phase || '') + '</td><td>' + esc(it.proc || '') + '</td><td>' + esc(it.tooth || '') + '</td><td>' + esc(it.status || '') + '</td><td></td></tr>').join('') + '</table>' +
      (d.alt ? '<h3>ALTERNATIVES DISCUSSED</h3><p>' + esc(d.alt) + '</p>' : '') +
      '<p style="margin-top:12px">The plan above, its cost and the alternatives were explained to me, and I agree to it.</p>' + sigs(signLine('Patient / Guardian · Signature over Printed Name', fullName(p)), signLine('Student Clinician', sname), signLine('Approved by: Clinical Instructor', d.instr || ''));
  }
  if (doc.type === 'sic') {
    const by = d.signer === 'Parent or Guardian' ? (d.guardian || '') : fullName(p), mal = medAlerts(p);
    body = '<div style="text-align:center;margin:14px 0 4px;font-size:17px;font-weight:600;letter-spacing:3px;color:var(--brand)">INFORMED CONSENT</div><div style="text-align:center;font-size:9px;letter-spacing:1.5px;color:#667085">FOR TREATMENT AT A SCHOOL DENTAL CLINIC</div>' +
      '<p style="margin-top:12px;line-height:1.7">I agree to be treated at the ' + esc(school || 'school') + ' dental clinic by <b>' + esc(sname) + '</b>, ' + esc(stuYearWords(year)) + ', under the supervision of a licensed clinical instructor of ' + esc(school || 'the school') + '.</p>' +
      '<div class="dg">' + g('Procedure', (d.procs || []).join('; '), 'w') + g('Tooth / area', (d.teeth || []).join(', ')) + g('Anesthesia', d.anes) + g('Allergies and conditions', mal.join(' · ') || 'None recorded', 'w') + '</div>' +
      '<h3>RISKS EXPLAINED TO ME</h3>' + ulist(d.risks || []) +
      '<h3>I UNDERSTAND AND AGREE THAT</h3>' + ulist(['The procedure will be done by a dental student, checked at each step by the clinical instructor.', 'Treatment in a school clinic may take longer and need more visits.', 'I told the student my complete medical history, allergies and medicines.', 'No result is guaranteed, and the plan may change if needed for my safety.', 'My questions were answered, and I may withdraw this consent before the procedure starts.', 'My records may be used for teaching, without my name.']) +
      '<p style="margin-top:10px">I voluntarily give my consent to the procedure above.</p>' + sigs(signLine(d.signer === 'Parent or Guardian' ? 'Parent / Guardian · Signature over Printed Name' : 'Patient · Signature over Printed Name', by), signLine('Witness · Signature over Printed Name', d.witness || '')) + sigs(signLine('Student Clinician', sname), instr);
  }
  if (doc.type === 'spn') {
    const tx = ents('tx', doc.pid).filter(e => e.date <= doc.date).sort((a, b) => (a.date + a.at) < (b.date + b.at) ? -1 : 1);
    body = '<h3>PROGRESS NOTES</h3><table class="dt"><tr><th style="width:14%">Date</th><th style="width:11%">Tooth</th><th>Procedure done and remarks</th><th style="width:11%">Vitals</th><th style="width:18%">Instructor\'s signature</th></tr>' +
      tx.map(e => '<tr><td>' + esc(dShort(e.date)) + '</td><td>' + esc(e.tooth || '') + '</td><td>' + esc((e.treatments || []).join(', ') + (e.notes ? '. ' + e.notes : '')) + '</td><td></td><td></td></tr>').join('') +
      Array(Number(d.blank || 6)).fill('<tr><td></td><td></td><td></td><td></td><td></td></tr>').join('') + '</table>' + sigs(signLine('Student Clinician', sname), instr);
  }
  if (doc.type === 'smc') {
    body = '<div style="text-align:center;margin:14px 0 4px;font-size:17px;font-weight:600;letter-spacing:3px;color:var(--brand)">MEDICAL CLEARANCE REQUEST</div>' +
      '<p style="margin-top:12px">To: <b>' + esc(d.to || '________________________________') + '</b></p><p>Dear Doctor,</p><p style="line-height:1.7">Your patient <b>' + esc(fullName(p)) + '</b> (' + esc(patLine(p)) + ') is being treated at the ' + esc(school || 'school') + ' dental clinic by ' + esc(sname) + ', ' + esc(stuYearWords(year)) + ', under the supervision of a clinical instructor.</p>' +
      '<div class="dg">' + g('Planned dental treatment', (d.planned || []).join('; '), 'w') + g('Anesthesia', d.anes, 'w') + g('Conditions on record', d.conds, 'w') + '</div><p style="margin-top:10px;line-height:1.7">' + esc(d.request || '') + '</p>' +
      sigs(signLine('Student Clinician', sname), instr) +
      '<div class="box"><b style="font-size:10px;letter-spacing:1.5px">PHYSICIAN\'S REPLY</b><div class="ck" style="margin-top:6px;grid-template-columns:1fr"><span>Cleared for the planned dental treatment</span><span>Cleared, with the precautions below</span><span>Not cleared at this time</span></div><div class="dg" style="margin-top:6px">' + g('Precautions / remarks', '', 'w') + g('', '', 'w') + '</div>' +
      '<div class="sigs" style="margin-top:14px">' + signLine('Physician · Signature over Printed Name', '') + '<div style="flex:1"><div class="dg" style="margin-top:30px">' + g('PRC No.', '') + g('Date', '') + '</div></div></div></div>';
  }
  return '<div class="doc a4 stu" style="--brand:' + brand + '"><style>' + STU_CSS + '</style>' + head + body + foot + '</div>';
}
function reqDocHtml() {
  const c = S.clinic, brand = stuBrand(), u = c.schoolLogoId ? S.imgs[c.schoolLogoId] : '', mark = u ? '<img src="' + u + '" alt="">' : initialsSvg(initials(c.school || 'School'), brand), rq = reqCounts();
  return '<div class="doc a4 stu" style="--brand:' + brand + '"><style>' + STU_CSS + '</style><div class="hd"><div class="l">' + mark + '</div><div style="flex:1"><div class="cn">' + esc(c.school || 'College of Dentistry') + '</div><div class="ca">College of Dentistry · Dental Clinic</div></div><div class="sti"><b>CASE REQUIREMENTS</b><span>AS OF ' + esc(dLong(today()).toUpperCase()) + '</span></div></div>' +
    '<div class="sln"><span><b>Student Clinician:</b> ' + esc(c.name) + (c.year ? ' · ' + esc(c.year) : '') + '</span></div><table class="dt" style="margin-top:10px"><tr><th>Case type</th><th style="width:12%">Needed</th><th style="width:12%">Done</th><th style="width:16%">Remaining</th><th style="width:22%">Checked by</th></tr>' +
    rq.map(r => '<tr><td><b>' + esc(r.name) + '</b><div style="font-size:9px;color:#667085">' + esc(r.from) + '</div></td><td>' + (r.need || '—') + '</td><td>' + r.done + '</td><td>' + (r.need ? (r.done >= r.need ? 'Complete' : r.need - r.done) : '') + '</td><td></td></tr>').join('') + '</table>' +
    '<h3>PATIENTS COUNTED</h3><table class="dt"><tr><th style="width:24%">Case type</th><th style="width:14%">Date</th><th>Patient and treatment</th><th style="width:7%">Count</th></tr>' + rq.flatMap(r => r.hits.map(h => '<tr><td>' + esc(r.name) + '</td><td>' + esc(dShort(h.date)) + '</td><td>' + esc(fullName(S.patients.get(h.pid) || {})) + ' · ' + esc(pno(S.patients.get(h.pid))) + '<div style="font-size:9px;color:#667085">' + esc(h.what) + '</div></td><td>' + h.n + '</td></tr>')).join('') + '</table>' +
    '<div class="sigs">' + signLine('Student Clinician', c.name) + signLine('Clinic Coordinator · Signature over Printed Name', '') + '</div><div class="ft"><span>Requirements · ' + esc(dLong(today())) + '</span><span>Made with DenVoyage · Student</span></div></div>';
}
const _docHtmlS = docHtml; docHtml = function (doc) { if (!STU_DOCS[doc.type]) return _docHtmlS(doc); if (typeof SEND !== 'undefined') SEND.doc = doc.id; return stuDocHtml(doc); };
const _showDocS = showDoc;
showDoc = async function (html, title, size) {
  const id = S.clinic && S.clinic.schoolLogoId; if (id && !S.imgs[id]) { try { await imgUrl(id); } catch (e) { } }
  await _showDocS(html, title, size);
  if (!isStu()) return;
  /* Students: a plain Share button on every open form, and on the requirements summary too. */
  const bar = document.querySelector('#printv .pv-bar'); if (!bar) return;
  const sb = bar.querySelector('[data-act="shareDoc"]');
  if (sb) sb.textContent = '↗ Share';
  else { const c = bar.querySelector('[data-act="closeDoc"]'); if (c) c.insertAdjacentHTML('afterend', '<button class="btn ghost sm" data-act="stuShareView" data-size="' + esc(size || 'A4') + '" data-name="' + esc(title || 'DenVoyage') + '">↗ Share</button>'); }
};
/* Makes a PDF of the document now on screen (requirements summary, statements, previews). */
async function pdfOfView(size) {
  const src = document.querySelector('#printv .doc'); if (!src) throw new Error('Nothing to share.');
  return pdfFromNode(src.cloneNode(true), size || 'A4');
}
const STU_SHARE = { file: null, err: '' };
function stuShareHtml() {
  const f = STU_SHARE.file, head = '<div class="mbox narrow"><h2>Share ' + esc(S.modal.name || 'PDF') + '</h2><div class="muted sm">as PDF</div>', err = STU_SHARE.err ? '<div class="note bad">' + esc(STU_SHARE.err) + '</div>' : '';
  if (!f) return head + (STU_SHARE.err ? '' : '<div class="fve" style="min-height:120px"><div class="spin"></div><p class="muted sm">Making the PDF…</p></div>') + err + '<div class="actions"><button class="btn ghost" data-act="closeM">Cancel</button><span></span></div></div>';
  return head + '<p class="muted" style="line-height:1.6;margin-top:12px">' + (canShareFiles() ? 'Choose Messenger, Viber, Gmail or any app on this device, then pick who gets it.' : 'The PDF is saved to this computer. Attach it in Messenger, Gmail or any app.') + '</p>' + err +
    '<div class="actions"><button class="btn ghost" data-act="closeM">Cancel</button><button class="btn dark" data-act="stuShareGo">' + (canShareFiles() ? '↗ Share PDF' : 'Download PDF') + '</button></div></div>';
}

const _arS = afterRender;
afterRender = function () { _arS(); const id = S.clinic && S.clinic.schoolLogoId; if (id && !S.imgs[id] && !afterRender._t) { afterRender._t = 1; imgUrl(id).then(() => rerender()).catch(() => { }); } };

/* --------------------------------------------------------------- actions -- */
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset && t.dataset.file === 'schoolLogo' && t.files && t.files[0]) {
    const file = t.files[0];
    try { toast('Cleaning up the logo…'); const r = await cleanLogo(file), f = F('sa2'); f.logo = r; f.brand = r.brand; f.look = true; rerender(); toast('Logo ready. Check the preview, then tap Save School Look.'); } catch (x) { toast(esc(x.message)); }
  }
}, true);
Object.assign(ACT, {
  acctMenu: el => { if (el.dataset.v === 'home') { S.acctMenu = false; return ACT.acctChange(el); } S.acctMenu = !S.acctMenu; rerender(); },
  acctChange: el => {
    /* Nothing is set up yet on this Gmail, so this only signs out of this browser and goes back to the main page. Records already in Google Drive stay there. */
    if (S.meta && S.meta.fileId && S.clinic && S.clinic.name && !confirm('Sign out of ' + (S.meta.email || 'this Google account') + ' on this device?')) return;
    try { if (S.tok && window.google) google.accounts.oauth2.revoke(S.tok.access_token, () => { }); } catch (e) { }
    try { localStorage.removeItem('dv_tok'); sessionStorage.removeItem('dv_who'); } catch (e) { }
    try { idb.close(); } catch (e) { } indexedDB.deleteDatabase('denvoyage'); location.reload();
  },
  stuShareView: el => { const size = el.dataset.size || 'A4', name = el.dataset.name || 'DenVoyage'; return openPdfSheet(() => pdfOfView(size), name, 'share'); },
  stuShareGo: el => ACT.pdfGo({ dataset: { v: canShareFiles() ? 'share' : 'dl' } }),
  kindPick: el => { const f = F('setup'); f.kind = el.dataset.v; f.step = 1; S.lastErr = ''; try { localStorage.removeItem('dvPreKind'); } catch (x) { } go(S.route); },
  kindBack: () => { S.lastErr = ''; if (S.upgrading) { S.upgrading = false; S.f.setup = {}; return go({ v: 'settings', tab: 'acct' }); } const f = F('setup'); f.kind = ''; f.step = 1; go(S.route); },
  stuNext: () => {
    const f = F('setup'); S.lastErr = '';
    if (!String(f.name || '').trim()) S.lastErr = 'Type your full name.';
    else if (!String(f.school || '').trim()) S.lastErr = 'Choose your school, or type it if it isn\'t listed.';
    else if (!yearOf('setup')) S.lastErr = 'Choose your year level.';
    if (S.lastErr) return rerender();
    f.step = 2; go(S.route);
  },
  stuBack: () => { F('setup').step = 1; S.lastErr = ''; go(S.route); },
  stuFinish: async () => {
    const f = F('setup'); S.lastErr = '';
    if (!/^\d{4}$/.test(f.apin || '') || f.apin !== f.apin2) { S.lastErr = 'PIN: type 4 digits, the same twice.'; return rerender(); }
    const name = String(f.name).trim(), school = String(f.school).trim(), year = yearOf('setup');
    try {
      S.busy = 'Creating your account in your Google Drive…'; render();
      S.clinic.kind = 'student';
      if (!S.meta.fileId) await createDatabase(name);
      await commit('clinic.set', 'clinic', { kind: 'student', name: name, school: school, year: year, addr: school, city: '', phone: '', email: '', brand: '#0f766e', accent: '#f5a524', logoId: '', logoMode: '', look: false, initials: initials(name), reqTypes: REQ_DEF.map(r => ({ id: r[0], name: r[1], need: 0, from: r[2] })) }, { force: true, noSync: true });
      await commit('dentist.set', 'dentist', { name: name, printed: name.toUpperCase(), prc: '', prcUntil: '', ptr: '', sigId: '' }, { force: true, noSync: true });
      await commit('staff.set', 'staff', { asstName: '', adminPin: await pinHash(f.apin), asstPin: '', perms: { billing: false, pay: false, receipts: false, certs: false, rx: false }, lockMin: 0 }, { force: true, noSync: true });
      S.busy = 'Saving to Google Drive…'; render();
      await sync(false);
      S.who = 'admin'; sessionStorage.setItem('dv_who', 'admin'); S.busy = ''; S.f.setup = {};
      billingRefresh(true).then(rerender);
      go({ v: 'home' }); toast('Your student account is ready. Welcome to DenVoyage!');
    } catch (e) { S.busy = ''; S.lastErr = e instanceof NeedAuth ? 'Google connection expired. Tap Sign in again.' : 'Could not finish: ' + e.message; render(); }
  },
  mkPick: el => { MS.mt = MS.mt === el.dataset.v ? '' : el.dataset.v; rerender(); },
  mkTab: el => { MS.mtt = el.dataset.v; MS.mt = ''; rerender(); },
  mkSet: el => { const mk = parseMarks(v('sfm.marks', '')); if (el.dataset.v) mk[MS.mt] = el.dataset.v; else delete mk[MS.mt]; setF('sfm.marks', marksText(mk)); MS.mt = ''; rerender(); },
  newForm: el => { MS.mt = ''; S.f.sfm = {}; S.modal = { k: 'sform', t: el.dataset.v }; rerender(); },
  stpAdd: () => { (F('sfm').items = F('sfm').items || []).push({ phase: 'Restorative', proc: '', tooth: '', status: 'Planned' }); rerender(); },
  stpDel: el => { F('sfm').items.splice(Number(el.dataset.i), 1); rerender(); },
  issueForm: async () => {
    const t = S.modal.t, f = F('sfm'), c = S.clinic, data = {};
    Object.keys(f).filter(k => k[0] !== '_').forEach(k => { data[k] = f[k]; });
    if (!f.date) return toast('Choose the date.');
    if (t === 'sic' && !(f.procs || []).length) return toast('Choose the procedure.');
    if (t === 'smc' && !(f.planned || []).length) return toast('Choose the planned treatment.');
    data.stu = { name: c.name, school: c.school, year: c.year, brand: stuBrand() };
    if (String(f.instr || '') !== String(c.lastInstr || '')) { try { await commit('clinic.set', 'clinic', { lastInstr: String(f.instr || '').trim() }, { noSync: true }); } catch (e) { } }
    const date = f.date; delete data.date;
    issueDoc(t, S.route.id, date, data);
  },
  reqHits: el => { S.modal = { k: 'reqHits', id: el.dataset.id }; rerender(); },
  reqEdit: () => { const f = F('rq'); f.list = JSON.parse(JSON.stringify(reqTypes())); f.edit = true; rerender(); },
  reqCancel: () => { S.f.rq = {}; rerender(); },
  reqDel: el => { const f = F('rq'); const it = f.list[Number(el.dataset.i)]; if (it && !confirm('Remove "' + it.name + '" from your requirements?')) return; f.list.splice(Number(el.dataset.i), 1); rerender(); },
  reqAdd: () => { const f = F('rq'), name = String(f.nname || '').trim(); if (!name) return toast('Type the name of the case type.'); if (!(f.ntx || []).length) return toast('Choose the treatments that count for it.');
    f.list.push({ id: 'c' + uid().slice(0, 8), name: name, need: Number(String(f.nneed || '0').replace(/\D/g, '')) || 0, tx: f.ntx.slice() }); f.nname = ''; f.nneed = ''; f.ntx = []; rerender(); },
  reqSave: async () => {
    const f = F('rq'), list = f.list.map(t => Object.assign({}, t, { name: String(t.name || '').trim() || 'Case type', need: Number(String(t.need || 0).replace(/\D/g, '')) || 0 }));
    try { await commit('clinic.set', 'clinic', { reqTypes: list }); S.f.rq = {}; rerender(); toast('Requirements saved.'); } catch (e) { fail(e); }
  },
  reqPrint: () => showDoc(() => reqDocHtml(), 'Case Requirements', 'A4'),
  stuSaveAbout: async () => {
    const f = F('sa2'), name = String(f.name || '').trim(), school = String(f.school || '').trim(), year = yearOf('sa2');
    if (!name) return toast('Type your full name.'); if (!school) return toast('Choose your school, or type it.'); if (!year) return toast('Choose your year level.');
    try { await commit('clinic.set', 'clinic', { name: name, school: school, year: year, addr: school, initials: initials(name) }); await commit('dentist.set', 'dentist', { name: name, printed: name.toUpperCase() }); billingRefresh(true); rerender(); toast('Saved.'); } catch (e) { fail(e); }
  },
  stuLogoRemove: () => { const f = F('sa2'); f.logo = null; f.noLogo = true; f.look = false; rerender(); toast('Tap Save School Look to remove it.'); },
  stuSaveLook: async () => {
    const f = F('sa2'), c = S.clinic;
    try {
      let id = f.noLogo ? '' : (c.schoolLogoId || '');
      if (f.logo) { toast('Saving the logo…'); id = await putImg('School logo.png', f.logo.clean); }
      const brand = readableBrand(f.brand || '#1e3a8a'), look = !!f.look, accent = f.logo ? f.logo.accent : (c.schoolAccent || '#f5a524');
      await commit('clinic.set', 'clinic', { schoolLogoId: id, schoolBrand: brand, schoolAccent: accent, look: look, logoId: look ? id : '', logoMode: look && id ? 'clean' : '', brand: look ? brand : '#0f766e', accent: look ? accent : '#f5a524' });
      S.f.sa2 = {}; rerender(); toast(look ? 'Your school look is on.' : 'Saved. Your screens use the standard teal.');
    } catch (e) { fail(e); }
  },
  stuUpgrade: () => {
    const b = billState();
    if (b.pending) return toast('A payment is being checked. Please wait for it first.');
    if (!navigator.onLine || !CFG.BILLING_URL) return toast('Connect to the internet first. Upgrading needs DenVoyage to be reached.');
    if (!confirm('Upgrade this account to a DenVoyage Clinic account? Your patients and files stay. This can\'t be switched back to a student account.')) return;
    S.upgrading = true; S.lastErr = ''; S.f.setup = { kind: 'clinic', step: 1, upgrade: 1 }; S.f.setupPerms = {}; go({ v: 'home' });
  }
});
const _setupFinishS = ACT.setupFinish;
ACT.setupFinish = async el => {
  if (!S.upgrading) return _setupFinishS(el);
  const f = F('setup'); S.lastErr = '';
  if (!/^\d{4}$/.test(f.apin || '') || f.apin !== f.apin2) { S.lastErr = 'Admin PIN: type 4 digits, the same twice.'; return rerender(); }
  if (!/^\d{4}$/.test(f.spin || '') || f.spin !== f.spin2) { S.lastErr = 'Assistant\'s PIN: type 4 digits, the same twice.'; return rerender(); }
  if (f.apin === f.spin) { S.lastErr = 'The admin and assistant PINs must be different.'; return rerender(); }
  try {
    S.busy = 'Upgrading your account…'; render();
    const j = await billingCall('upgrade', { clinic: { name: String(f.name || '').trim(), city: f.city || '', phone: f.phone || '' } });
    S.meta.billing = Object.assign(j.status, { fetchedAt: Date.now() }); await saveMeta();
    await commit('clinic.set', 'clinic', { kind: 'clinic', look: false, upgradedOn: today() }, { force: true, noSync: true });
    S.busy = '';
  } catch (e) { S.busy = ''; S.lastErr = e instanceof NeedAuth ? 'Google connection expired. Tap Sign in again.' : 'Could not upgrade: ' + e.message; return render(); }
  await _setupFinishS(el);
  if (!S.f.setup || !S.f.setup.step) { S.upgrading = false; go({ v: 'home' }); toast('Your clinic is ready. Welcome to DenVoyage Clinic!'); }
};

/* Students: start the share email empty and never save it to the patient's record. */
(function () {
  const _shareDocS = ACT.shareDoc;
  if (!_shareDocS) return;
  ACT.shareDoc = function (el) { const r = _shareDocS(el); if (isStu()) { S.f.snd = { to: '', save: false }; rerender(); } return r; };
})();
if (typeof shareMsg === 'function') { const _shareMsgS = shareMsg; shareMsg = function (d) { if (!isStu()) return _shareMsgS(d); const p = S.patients.get(d.pid) || {}; return 'Hi,\n\nAttached is the ' + DOC_NAMES[d.type].toLowerCase() + ' (' + docNo(d) + ') for my patient ' + nameOf(p) + ', dated ' + dLong(d.date) + '.\n\nThank you,\n' + (S.clinic.name || ''); }; }
