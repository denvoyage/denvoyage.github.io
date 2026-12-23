/* =========================================================================
 *  DenVoyage 0.7.4 · extras.js
 *  Imaging Request document, custom medicines and Rx favorites, daily
 *  queue, recall and birthday reminders, patient pre-registration and
 *  monthly reports.
 * ========================================================================= */
'use strict';

/* ======================================================= IMAGING REQUEST == */
const IMG_SECT = [
  ['2D X-Rays', ['Panoramic', 'Cephalometric, Lateral', 'Cephalometric, PA (Frontal)', 'Periapical', 'Bitewing, Right', 'Bitewing, Left', 'Occlusal, Upper', 'Occlusal, Lower', 'TMJ View']],
  ['CBCT (3D)', ['CBCT, Both Jaws', 'CBCT, Upper Jaw', 'CBCT, Lower Jaw', 'CBCT, Upper Right (Q1)', 'CBCT, Upper Left (Q2)', 'CBCT, Lower Left (Q3)', 'CBCT, Lower Right (Q4)', 'CBCT, Single Tooth / Area', 'CBCT, TMJ', 'CBCT, Sinus / Airway']],
  ['Oral Scanning & Casts', ['Intraoral Scan, Upper', 'Intraoral Scan, Lower', 'Intraoral Scan, Bite Registration', 'Study Casts, Upper', 'Study Casts, Lower', 'Study Casts, With Bite Registration']],
  ['Diagnostic Photos', ['Extraoral, Front', 'Extraoral, Smile', 'Extraoral, Profile', 'Intraoral, Front', 'Intraoral, Right Side', 'Intraoral, Left Side', 'Intraoral, Upper Occlusal', 'Intraoral, Lower Occlusal']]
];
const IMG_PURPOSE = ['Implant Planning', 'Impacted / Third Molar', 'Root Canal Assessment', 'Orthodontic Assessment', 'Periodontal Assessment', 'Cyst / Lesion / Pathology', 'TMJ Assessment', 'Trauma / Fracture', 'Crown, Bridge or Denture Planning', 'Routine Check'];
const IMG_SEND = ['Printed Film', 'Digital Copy (USB / CD)', 'Send to Clinic Email', 'Online Viewer Link', 'Patient to Bring Back'];
const IMG_TO = ['Dental Imaging Center', 'Oral and Maxillofacial Radiologist', 'Hospital Radiology Department', 'Dental Laboratory'];
DOC_NAMES.img = 'Imaging Request'; DOC_PREFIX.img = 'IR';

function imagingForm() {
  const f = F('gf'), p = S.patients.get(S.route.id), al = medAlerts(p);
  if (!f.date) { f.date = today(); f.to = IMG_TO[0]; f.urgency = 'Routine'; f.purpose = []; f.send = ['Send to Clinic Email']; f.teeth = Array.from(new Set(ents('tx', p.id).filter(e => e.date === today()).flatMap(e => String(e.tooth || '').split(/,\s*/).filter(Boolean)))); IMG_SECT.forEach((s, i) => { f['s' + i] = []; }); }
  return '<div class="mbox wide"><h2>New Imaging Request</h2><div class="muted sm">' + esc(nameOf(p)) + (al.length ? ' · <span class="tag red">' + esc(al.join(' · ')) + '</span>' : '') + '</div>' +
    '<div class="row2">' + fld('Request To', sel('gf.to', IMG_TO)) + fld('Urgency', chips('gf.urgency', ['Routine', 'Urgent'])) + '</div>' +
    '<div class="row2">' + fld('Center or Doctor <span class="muted">(optional)</span>', inp('gf.toName', { ph: 'e.g. Pixel Dental Imaging, Cubao' })) + fld('Tooth / Area', msel('gf.teeth', [], { teeth: 1, ph: 'Choose teeth, or Full mouth' })) + '</div>' +
    IMG_SECT.map((s, i) => fld(s[0], msel('gf.s' + i, s[1], { ph: 'None', sph: 'Search, or type another view', add: true }))).join('') +
    fld('Purpose', msel('gf.purpose', IMG_PURPOSE, { ph: 'Why the images are needed…', sph: 'Search, or type a purpose', add: true })) +
    (p.sex === 'Female' ? fld('Pregnant?', chips('gf.preg', ['No', 'Yes', 'Not Sure'])) : '') +
    fld('Send Results By', msel('gf.send', IMG_SEND, { ph: 'Choose…', add: true })) +
    fld('Clinical Notes <span class="muted">(optional)</span>', inp('gf.notes', { ph: 'e.g. Check root proximity of 38 to the mandibular canal' })) +
    '<div class="actions"><button class="btn ghost sm" data-act="closeM">Cancel</button><button class="btn dark sm" data-act="issueImg">Issue Imaging Request</button></div></div>';
}
function imagingDoc(doc) {
  const p = S.patients.get(doc.pid) || {}, d = doc.data || {}, c = S.clinic, hasLogo = !!(c.logoId && S.imgs[c.logoId]), al = medAlerts(p), picked = d.items || [];
  const reqd = IMG_SECT.map(s => [s[0], s[1].filter(o => picked.indexOf(o) >= 0).concat(picked.filter(x => x.indexOf(s[0] + ': ') === 0).map(x => x.slice(s[0].length + 2)))]).filter(s => s[1].length);
  const sect = s => '<div style="border:1px solid #d0d5dd;border-radius:8px;padding:9px 12px;break-inside:avoid"><div style="font-size:9px;letter-spacing:1.5px;color:#667085;font-weight:600;margin-bottom:4px">' + esc(s[0].toUpperCase()) + '</div>' + s[1].map(o => '<div style="font-size:11.5px;line-height:1.8;font-weight:600"><span style="color:var(--brand);margin-right:6px">✓</span>' + esc(o) + '</div>').join('') + '</div>';
  return '<div class="doc a4">' + (hasLogo ? '<div class="wm">' + markHtml() + '</div>' : '') + docHead() +
    '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:18px"><div class="ti" style="text-align:left;margin:0;font-size:19px;letter-spacing:4px">REQUEST FOR DENTAL IMAGING</div>' + (d.urgency === 'Urgent' ? '<span class="al" style="font-size:11px">URGENT</span>' : '') + '</div><div class="nb" style="text-align:left">NO. ' + esc(docNo(doc)) + ' · ' + esc(dLong(doc.date).toUpperCase()) + '</div>' +
    '<div style="margin:12px 0 10px;line-height:1.5"><b>' + esc(d.toName || d.to || IMG_TO[0]) + '</b>' + (d.toName ? '<br><span style="color:#475467">' + esc(d.to || '') + '</span>' : '') + '</div>' +
    '<div class="fl"><div><small>PATIENT</small>' + esc(fullName(p)) + '</div><div><small>AGE</small>' + esc(ageOf(p.birth)) + '</div><div><small>SEX</small>' + esc(p.sex || '') + '</div></div>' +
    '<div class="fl"><div><small>ADDRESS</small>' + esc(addrOf(p)) + '</div><div><small>BIRTHDATE</small>' + esc(p.birth ? dShort(p.birth) : '') + '</div><div><small>MOBILE</small>' + esc(p.mobile || '') + '</div></div>' +
    '<div style="margin-top:14px;font-size:9px;letter-spacing:1.5px;color:#667085;font-weight:600">REQUESTED</div><div style="display:grid;grid-template-columns:' + (reqd.length > 1 ? '1fr 1fr' : '1fr') + ';gap:9px;margin-top:6px">' + reqd.map(sect).join('') + '</div>' +
    '<div class="bx" style="margin-top:12px">' + bxRow('TOOTH / AREA', esc((d.teeth || []).join(', '))) + bxRow('PURPOSE', esc((d.purpose || []).join('; '))) +
    bxRow('MEDICAL ALERTS', al.length || d.preg === 'Yes' || d.preg === 'Not Sure' ? '<span style="color:#b42318;font-weight:600">' + esc(al.concat(d.preg === 'Yes' ? ['PREGNANT'] : d.preg === 'Not Sure' ? ['May be pregnant'] : []).join(' · ')) + '</span>' : 'None reported') +
    bxRow('CLINICAL NOTES', esc(d.notes || '')) + bxRow('SEND RESULTS BY', esc((d.send || []).join(', ') + ((d.send || []).indexOf('Send to Clinic Email') >= 0 && c.email ? ' (' + c.email + ')' : ''))) + '</div>' +
    '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:26px"><div style="font-size:11px;color:#475467;line-height:1.7;border-left:2px solid var(--brand);padding-left:12px">Requesting dentist<br>' + esc([c.phone, c.email].filter(Boolean).join(' · ')) + '</div>' + sigBlock() + '</div>' +
    '<div class="ft"><span>' + esc(docNo(doc)) + (isStaff(doc.by) ? ' · prepared by ' + esc(whoName(doc.by)) : '') + '</span><span>Issued through DenVoyage</span></div></div>';
}
const _docHtmlI = docHtml; docHtml = function (doc) { if (doc.type === 'img') { DOC_DENT = doc.dent || ''; return imagingDoc(doc); } return _docHtmlI(doc); };
Object.assign(ACT, {
  issueImg: async () => {
    const f = F('gf'), items = [];
    IMG_SECT.forEach((s, i) => (f['s' + i] || []).forEach(x => items.push(s[1].indexOf(x) >= 0 ? x : s[0] + ': ' + x)));
    if (!items.length) return toast('Choose at least one image or scan.');
    await issueDoc('img', S.route.id, f.date || today(), { to: f.to || IMG_TO[0], toName: String(f.toName || '').trim(), urgency: f.urgency || 'Routine', items: items, teeth: f.teeth || [], purpose: f.purpose || [], preg: f.preg || '', send: f.send || [], notes: String(f.notes || '').trim() });
  }
});
const _newDocI = ACT.newDoc; ACT.newDoc = el => { if (el.dataset.v === 'img') { S.f.gf = {}; S.modal = { k: 'img' }; return rerender(); } return _newDocI(el); };
const _modalX = modalHtml; modalHtml = function () { const k = S.modal.k; if (k === 'img') return imagingForm(); if (MODALS_X[k]) return MODALS_X[k](); return _modalX(); };
const MODALS_X = {};

/* ============================================ PRESCRIPTION: OWN + FAVORITES == */
const MED_FORMS = [['tablet', 'unit'], ['capsule', 'unit'], ['suspension', 'liquid'], ['syrup', 'liquid'], ['drops', 'liquid'], ['oral rinse', 'rinse'], ['mouthwash', 'rinse'], ['oral paste', 'topical'], ['oral gel', 'topical'], ['ointment', 'topical'], ['spray', 'topical'], ['sachet', 'unit'], ['lozenge', 'unit']];
function medKind(form) { const x = MED_FORMS.find(m => m[0] === form); return x ? x[1] : 'unit'; }
function medCls(name) {
  const n = String(name).toLowerCase(), c = [];
  if (/amox|cillin|clav|ampi/.test(n)) c.push('antibiotic', 'penicillin');
  else if (/mycin|cef|ceph|metronid|doxy|tetracyc|floxacin|cotrimox|sulfa/.test(n)) c.push('antibiotic');
  if (/cef|ceph/.test(n)) c.push('cephalosporin');
  if (/ibupro|mefenam|naprox|celecox|etoricox|ketorol|diclofen|aspirin|piroxicam|meloxicam|nimesul/.test(n)) c.push('nsaid');
  return c;
}
function myMeds() { return S.clinic.meds || []; }
function myFavs() { return S.clinic.rxFavs || []; }
function medLabel(m) { return [m.name, m.strength, m.form].filter(Boolean).join(' '); }
rxForm = function () {
  const f = F('rf'), p = S.patients.get(S.route.id), items = f.items || [];
  const al = (p.allergies || []).concat(p.allergyOther ? [p.allergyOther] : []);
  const hidden = m => (al.some(a => /penicillin|antibiotic/i.test(a)) && (m.cls || []).indexOf('antibiotic') >= 0) || (al.some(a => /aspirin/i.test(a)) && (m.cls || []).indexOf('nsaid') >= 0);
  const groups = []; L.medicines.forEach((m, i) => { if (hidden(m)) return; let g = groups.find(x => x.g === m.group); if (!g) groups.push(g = { g: m.group, list: [] }); g.list.push(['' + i, m]); });
  const mine = myMeds().map((m, i) => ['c:' + i, m]).filter(x => !hidden(x[1])), favs = myFavs();
  const nh = L.medicines.concat(myMeds()).filter(hidden).length;
  f.postcare = f.postcare || [];
  const nm = f.nm, opt = (val, m) => '<option value="' + val + '">' + esc(medLabel(m)) + '</option>';
  return '<div class="mbox wide"><h2>New Prescription</h2><div class="muted sm">' + esc(nameOf(p)) + (al.filter(a => a !== 'None').length ? ' · <span class="tag red">Allergy: ' + esc(al.filter(a => a !== 'None').join(', ')) + '</span>' : '') + '</div>' +
    (nh ? '<div class="note warn">' + nh + ' medicine(s) are hidden because of the patient\'s allergy.</div>' : '') +
    fld('Add Medicine', '<select class="in" data-act-change="rxAdd"><option value="">＋ Choose a medicine…</option><option value="new">✎ Add Your Own Medicine…</option>' +
      (favs.length ? '<optgroup label="★ Favorites">' + favs.map((x, i) => '<option value="f:' + i + '">★ ' + esc(x.n) + ' (' + x.items.length + ' item' + (x.items.length === 1 ? '' : 's') + ')</option>').join('') + '</optgroup>' : '') +
      (mine.length ? '<optgroup label="Your Clinic\'s Medicines">' + mine.map(x => opt(x[0], x[1])).join('') + '</optgroup>' : '') +
      groups.map(g => '<optgroup label="' + esc(g.g) + '">' + g.list.map(([i, m]) => opt(i, m)).join('') + '</optgroup>').join('') + '</select>') +
    (nm ? '<div class="rxi" style="border-style:dashed"><b>Add Your Own Medicine</b><div class="row3" style="margin-top:8px">' + inp('rf.nmName', { ph: 'Generic name, e.g. Etoricoxib' }) + inp('rf.nmStr', { ph: 'Strength, e.g. 120 mg or 312.5 mg/5 mL' }) + sel('rf.nmForm', MED_FORMS.map(x => x[0])) + '</div>' +
      inp('rf.nmBrand', { ph: 'Brand name (optional), e.g. Arcoxia', cls: 'mt8' }) +
      '<div class="btnrow"><button class="btn ghost sm" data-act="rxNewCancel">Cancel</button><button class="btn dark sm" data-act="rxNewAdd">Add to Prescription</button></div><div class="muted sm">It is also saved to your clinic\'s list for next time.</div></div>' : '') +
    items.map((m, i) => '<div class="rxi"><div class="row-between"><b>' + (i + 1) + '. ' + esc(medLabel(m)) + '</b><button class="link sm" data-act="rxDel" data-i="' + i + '">Remove</button></div><div class="row3">' +
      '<select class="in" data-rx="' + i + '" data-k="dose">' + (L.doses[m.kind] || ['1']).concat(m.dose && (L.doses[m.kind] || ['1']).indexOf(m.dose) < 0 ? [m.dose] : []).map(d => '<option' + (d === m.dose ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select>' +
      '<select class="in" data-rx="' + i + '" data-k="freq">' + L.freqs.map(fq => '<option value="' + esc(fq.text) + '"' + (fq.text === m.freq ? ' selected' : '') + '>' + esc(fq.label) + '</option>').join('') + '</select>' +
      '<select class="in" data-rx="' + i + '" data-k="days">' + L.durations.map(d => '<option' + (d === m.days ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select></div>' +
      '<input class="in mt8" data-rx-note="' + i + '" value="' + esc(m.note || '') + '" placeholder="Instruction, e.g. After meals.">' +
      '<div class="muted sm">' + esc(rxSig(m)) + ' · ' + esc(rxQty(m)) + '</div></div>').join('') +
    (items.length ? '<div style="display:flex;gap:8px;align-items:center;margin:6px 0 4px">' + inp('rf.favName', { ph: 'Save these medicines as a favorite, e.g. Post-Extraction' }) + '<button class="btn ghost sm" data-act="rxFavSave" style="white-space:nowrap">★ Save Favorite</button></div>' : '') +
    fld('After-Care Instructions', msel('rf.postcare', L.postcare, { ph: 'Choose the instructions to print (none ticked yet)…', sph: 'Search, or type your own instruction', add: true, addNote: 'for this prescription' })) +
    ((myMeds().length || favs.length) && isAdmin() ? '<button class="link sm" data-act="rxManage">' + (f.manage ? 'Hide' : 'Edit') + ' your clinic\'s medicines and favorites</button>' + (f.manage ? '<div class="rxi">' + myMeds().map((m, i) => '<div class="row-between"><span>' + esc(medLabel(m)) + '</span><button class="link sm" data-act="rxMedDel" data-i="' + i + '">Remove</button></div>').join('') + favs.map((x, i) => '<div class="row-between"><span>★ ' + esc(x.n) + ' <span class="muted sm">' + esc(x.items.map(medLabel).join(', ')) + '</span></span><button class="link sm" data-act="rxFavDel" data-i="' + i + '">Remove</button></div>').join('') + '</div>' : '') : '') +
    '<div class="actions"><button class="btn ghost sm" data-act="closeM">Cancel</button><button class="btn dark sm" data-act="issueRx"' + (items.length ? '' : ' disabled') + '>Issue Prescription</button></div></div>';
};
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset) return;
  if (t.dataset.actChange === 'rxAdd' && t.value !== '' && !/^\d+$/.test(t.value)) {
    e.stopImmediatePropagation(); const f = F('rf'), val = t.value;
    if (val === 'new') { f.nm = 1; f.nmName = ''; f.nmStr = ''; f.nmForm = 'tablet'; f.nmBrand = ''; }
    else if (val.slice(0, 2) === 'c:') { const m = myMeds()[Number(val.slice(2))]; if (m) (f.items = f.items || []).push(Object.assign({}, m)); }
    else if (val.slice(0, 2) === 'f:') { const x = myFavs()[Number(val.slice(2))]; if (x) { f.items = (f.items || []).concat(x.items.map(m => Object.assign({}, m))); f.postcare = Array.from(new Set((f.postcare || []).concat(x.pc || []))); toast('★ ' + x.n + ' added.'); } }
    return rerender();
  }
  if (t.dataset.rxNote !== undefined) { const it = (F('rf').items || [])[Number(t.dataset.rxNote)]; if (it) { it.note = t.value; rerender(); } }
}, true);
Object.assign(ACT, {
  rxNewCancel: () => { F('rf').nm = 0; rerender(); },
  rxNewAdd: async () => {
    const f = F('rf'), name = String(f.nmName || '').trim().replace(/\s+/g, ' '), str = String(f.nmStr || '').trim(), form = f.nmForm || 'tablet', brand = String(f.nmBrand || '').trim();
    if (!name) return bad('Type the medicine name.', 'rf.nmName');
    if (!str) return bad('Type the strength, e.g. 120 mg.', 'rf.nmStr');
    const kind = medKind(form), fq = 'every 8 hours';
    const m = { group: 'Your Clinic', name: name.charAt(0).toUpperCase() + name.slice(1) + (brand ? ' (' + brand + ')' : ''), strength: str, form: form, kind: kind, cls: medCls(name + ' ' + brand), dose: kind === 'unit' ? '1' : kind === 'rinse' ? '15 mL' : kind === 'topical' ? 'a thin layer' : '5 mL', freq: fq, days: '5 days', note: '', own: 1 };
    (f.items = f.items || []).push(Object.assign({}, m)); f.nm = 0;
    const key = fold(medLabel(m)), have = myMeds().some(x => fold(medLabel(x)) === key) || L.medicines.some(x => fold(medLabel(x)) === key);
    if (!have) { try { await commit('clinic.set', 'clinic', { meds: myMeds().concat([m]).slice(-200) }); toast('Added, and saved to your clinic\'s list.'); } catch (e) { fail(e); } }
    rerender();
  },
  rxFavSave: async () => {
    const f = F('rf'), n = String(f.favName || '').trim(); if (!n) return bad('Type a name for this favorite, e.g. Post-Extraction.', 'rf.favName');
    const fav = { n: n, items: (f.items || []).map(m => Object.assign({}, m)), pc: (f.postcare || []).slice() };
    const list = myFavs().filter(x => fold(x.n) !== fold(n)).concat([fav]).slice(-40);
    try { await commit('clinic.set', 'clinic', { rxFavs: list }); f.favName = ''; rerender(); toast('★ Saved. Pick it from the top of the medicine list next time.'); } catch (e) { fail(e); }
  },
  rxManage: () => { const f = F('rf'); f.manage = !f.manage; rerender(); },
  rxMedDel: async el => { const list = myMeds().slice(); list.splice(Number(el.dataset.i), 1); try { await commit('clinic.set', 'clinic', { meds: list }); rerender(); } catch (e) { fail(e); } },
  rxFavDel: async el => { const list = myFavs().slice(); list.splice(Number(el.dataset.i), 1); try { await commit('clinic.set', 'clinic', { rxFavs: list }); rerender(); } catch (e) { fail(e); } },
  issueRx: async () => {
    const f = F('rf'), order = L.postcare.filter(x => x[0] !== '#'), pc = (f.postcare || []).slice();
    const std = pc.filter(x => order.indexOf(x) >= 0).sort((a, b) => order.indexOf(a) - order.indexOf(b)), own = pc.filter(x => order.indexOf(x) < 0).map(x => /[.!?]$/.test(x) ? x : x + '.');
    await issueDoc('rx', S.route.id, today(), { items: f.items || [], postcare: std.concat(own) });
  }
});

/* ========================================================== DAILY QUEUE == */
APPT_ST.chair = ['In Chair', 'blue'];
ICON.bell = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
ICON.chart = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/></svg>';
function nowHM() { const d = new Date(), m = Math.floor(d.getMinutes() / 5) * 5; return String(d.getHours()).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
function minsSince(iso) { return iso ? Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000)) : 0; }
function apptStatLine() {
  const l = apptsOn(today()), w = l.filter(a => a.status === 'arrived').length, c = l.filter(a => a.status === 'chair').length, nx = l.find(a => ['booked', 'confirmed'].indexOf(a.status) >= 0 && a.time >= nowHM());
  return [w ? w + ' waiting' : '', c ? c + ' in chair' : '', nx ? 'next ' + t12(nx.time) : ''].filter(Boolean).join(' · ') || (l.length ? 'all seen' : 'none booked');
}
const Q_NEXT = { booked: ['arrived', 'Arrived'], confirmed: ['arrived', 'Arrived'], arrived: ['chair', 'In Chair'], chair: ['done', 'Done'] };
homeAppts = function () {
  const list = apptsOn(today()).filter(a => a.status !== 'request'), reqs = apptReqs(), tm = addDays(today(), 1), toRemind = apptsOn(tm).filter(a => !a.remAt && apptMobile(a) && a.status !== 'request'), regs = preregOpen();
  const wait = a => a.status === 'arrived' && a.arrivedAt ? ' <span class="tag amber">waiting ' + minsSince(a.arrivedAt) + ' min</span>' : a.status === 'chair' && a.chairAt ? ' <span class="muted sm">since ' + esc(tShort(a.chairAt)) + '</span>' : '';
  return '<div class="card"><h2 style="display:flex;align-items:center;gap:8px">Today\'s Queue<small>' + list.length + '</small><span class="sp"></span><button class="btn ghost sm" data-act="apWalk">＋ Walk-In</button></h2>' +
    (reqs.length ? '<div class="note warn" style="display:flex;gap:10px;align-items:center"><span style="flex:1">🌐 <b>' + reqs.length + ' online booking request' + (reqs.length === 1 ? '' : 's') + '</b> waiting for your answer.</span><button class="btn dark sm" data-act="nav" data-v="appts">Answer</button></div>' : '') +
    (regs.length ? '<div class="note warn" style="display:flex;gap:10px;align-items:center"><span style="flex:1">📝 <b>' + regs.length + ' patient pre-registration' + (regs.length === 1 ? '' : 's') + '</b> to add to your records.</span><button class="btn dark sm" data-act="nav" data-v="prereg">Review</button></div>' : '') +
    (toRemind.length ? '<div class="note" style="display:flex;gap:10px;align-items:center"><span style="flex:1">🔔 ' + toRemind.length + ' patient' + (toRemind.length === 1 ? '' : 's') + ' to remind for tomorrow.</span><button class="btn ghost sm" data-act="apGoDay" data-v="' + tm + '">Remind</button></div>' : '') +
    (list.length ? '<table>' + list.map(a => { const nx = Q_NEXT[a.status];
      return '<tr class="qrow"><td class="nw click" style="width:84px" data-act="apEdit" data-id="' + a.id + '"><b>' + esc(t12(a.time)) + '</b>' + (a.src === 'walkin' ? '<div class="pid">Walk-in</div>' : '') + '</td><td class="click" ' + (a.pid ? 'data-act="openP" data-id="' + a.pid + '"' : 'data-act="apEdit" data-id="' + a.id + '"') + '><b>' + esc(apptName(a)) + '</b><div class="pid">' + esc([(a.reasons || []).join(', '), hasDent2() ? dentLabel(a.dent) : ''].filter(Boolean).join(' · ')) + '</div></td><td class="r nw">' + stTag(a) + wait(a) + (nx ? ' <button class="btn ' + (a.status === 'chair' ? 'dark' : 'ghost') + ' sm qbtn" data-act="apSt" data-id="' + a.id + '" data-v="' + nx[0] + '">' + nx[1] + ' →</button>' : '') + '</td></tr>'; }).join('') + '</table>' : '<p class="muted">No appointments today. Tap Walk-In when a patient comes without one.</p>') + '</div>';
};
setStatus = async function (id, st) {
  const d = { status: st }, now = new Date().toISOString();
  if (st === 'arrived') d.arrivedAt = now; if (st === 'chair') d.chairAt = now; if (st === 'done') d.doneAt = now;
  try { await commit('appt.set', id, d); bookPublishSoon(); S.modal = null; rerender(); toast(APPT_ST[st][0] + '.', st === 'done' && apptP(S.appts.get(id)) ? { label: 'Add Treatment', fn: () => go({ v: 'patient', id: S.appts.get(id).pid, tab: 'tx' }) } : null); } catch (e) { fail(e); }
};
ACT.apWalk = () => { openApptForm({ date: today() }); const f = F('af'); f.time = nowHM(); f.walk = 1; rerender(); };
const _saveApptQ = ACT.saveAppt;
ACT.saveAppt = async el => {
  const f = F('af'); if (!f.walk || f.id) return _saveApptQ(el);
  const id = uid(); f.id = id; await _saveApptQ(el);
  if (S.appts.has(id)) { try { await commit('appt.set', id, { status: 'arrived', arrivedAt: new Date().toISOString(), src: 'walkin' }); rerender(); } catch (e) { } }
  else f.id = '';
};
const _apptFormQ = apptForm; apptForm = function () { const h = _apptFormQ(), f = F('af'); return f.walk && !f.id ? h.replace(/<h2>[^<]*<\/h2>/, '<h2>Walk-In Patient</h2><div class="muted sm">Saved as Arrived, at the end of today\'s queue.</div>') : h; };

/* ================================================= RECALL AND BIRTHDAYS == */
const CLEAN_TX = /prophylaxis|cleaning|scaling/i;
function recallMonths() { return Number(S.clinic.recallMonths) || 6; }
function lastCleaning(pid) { let d = ''; ents('tx', pid).forEach(e => { if ((e.treatments || []).some(t => CLEAN_TX.test(t)) && e.date > d) d = e.date; }); return d; }
function hasFutureAppt(pid) { const t = today(); return Array.from(S.appts.values()).some(a => a.pid === pid && apptLive(a) && a.date >= t && a.status !== 'done' && a.status !== 'noshow'); }
function monthsAgo(n) { const d = new Date(); d.setMonth(d.getMonth() - n); return ymd(d); }
function recallList() {
  const due = monthsAgo(recallMonths()), tooOld = monthsAgo(36), skip = addDays(today(), -45);
  return livePatients().map(p => { const lc = lastCleaning(p.id), lv = lastVisit(p.id), base = lc || lv; return { p: p, lc: lc, lv: lv, base: base }; })
    .filter(x => x.base && x.base <= due && x.base >= tooOld && !hasFutureAppt(x.p.id) && !(x.p.recallAt && x.p.recallAt.slice(0, 10) >= skip))
    .sort((a, b) => a.base < b.base ? 1 : -1);
}
function bdayNext(p) { if (!p.birth) return ''; const t = today(), y = Number(t.slice(0, 4)), md = p.birth.slice(5); let d = y + '-' + md; if (md === '02-29' && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) d = y + '-02-28'; if (d < t) d = (y + 1) + '-' + md; return d; }
function bdayList() { const end = addDays(today(), 7), y = today().slice(0, 4); return livePatients().map(p => ({ p: p, d: bdayNext(p) })).filter(x => x.d && x.d <= end && !(x.p.bdayAt && x.p.bdayAt.slice(0, 4) === y && x.d.slice(0, 4) === y)).sort((a, b) => a.d < b.d ? -1 : 1); }
function recallTileText() { if (isStudentPlan()) return ''; const r = recallList().length, b = bdayList().filter(x => x.d === today()).length; return [r ? r + ' due for check-up' : '', b ? b + ' birthday' + (b === 1 ? '' : 's') + ' today' : ''].filter(Boolean).join(' · ') || 'Recall and birthdays'; }
function premText(p, kind) {
  const c = S.clinic, hi = 'Hi ' + (p.first || 'there') + '! ', call = c.phone ? ' or call ' + c.phone : '', link = c.bookCode && bookCfg().on ? ' Book online: ' + bookLink() : '';
  if (kind === 'bday') return 'Happy birthday, ' + (p.first || '') + '! 🎉 Everyone at ' + c.name + ' wishes you a healthy and happy year ahead. Keep smiling!';
  return hi + 'This is ' + c.name + '. It has been a while since your last dental visit. You are due for your regular check-up and cleaning. Reply to set a schedule' + call + '.' + link + ' Thank you!';
}
function vRecall() {
  const tab = v('rc.tab', 'recall'), rl = recallList(), bl = bdayList();
  const row = (p, sub, kind, extra) => '<tr><td class="click" data-act="openP" data-id="' + p.id + '"><b>' + esc(nameOf(p)) + '</b><div class="pid">' + esc(sub) + '</div></td><td class="hide-m">' + esc(p.mobile || '—') + '</td><td class="r nw">' + (extra || '') + '<button class="btn dark sm" data-act="premOpen" data-id="' + p.id + '" data-v="' + kind + '">' + (kind === 'bday' ? '🎂 Greet' : '🔔 Remind') + '</button></td></tr>';
  return '<button class="back" data-act="home">← Home</button><h1>Patient Reminders</h1><div class="card"><div class="chips">' +
    [['recall', 'Due for Check-Up · ' + rl.length], ['bday', 'Birthdays · ' + bl.length]].map(x => '<button class="pill' + (tab === x[0] ? ' on' : '') + '" data-chip="rc.tab" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
    (tab === 'recall' ? '<p class="muted sm">Patients whose last cleaning (or last visit) was ' + recallMonths() + ' or more months ago, with no appointment booked. Reminded patients leave the list for 45 days.' + (isOwner() ? ' Remind after ' + sel('rc.mo', [3, 4, 6, 9, 12].map(n => ({ v: String(n), t: n + ' months' }))).replace('class="in"', 'class="in" style="display:inline-block;width:auto;height:34px;margin-left:4px"') : '') + '</p>' +
      (rl.length ? '<table>' + rl.slice(0, 150).map(x => row(x.p, (x.lc ? 'Last cleaning ' : 'Last visit ') + dShort(x.base), 'recall', '<button class="link sm" data-act="apNew" data-pid="' + x.p.id + '">Book</button> ')).join('') + '</table>' : '<p class="muted">No one is due right now. 🎉</p>')
      : '<p class="muted sm">Today and the next 7 days.</p>' + (bl.length ? '<table>' + bl.map(x => row(x.p, (x.d === today() ? '🎂 Today' : dNice(x.d)) + ' · turns ' + (Number(x.d.slice(0, 4)) - Number(x.p.birth.slice(0, 4))), 'bday')).join('') + '</table>' : '<p class="muted">No birthdays this week.</p>')) +
    '<p class="muted sm">Messages go from your own phone (SMS, Viber, WhatsApp or Messenger), so they cost nothing extra.</p></div>';
}
MODALS_X.prem = function () {
  const m = S.modal, p = S.patients.get(m.id); if (!p) return '';
  const f = F('pm'); if (f.id !== p.id + m.kind) { f.id = p.id + m.kind; f.text = premText(p, m.kind); }
  return '<div class="mbox"><h2>' + (m.kind === 'bday' ? 'Birthday Greeting' : 'Check-Up Reminder') + '</h2><div class="muted sm">' + esc(nameOf(p)) + ' · ' + esc(p.mobile || 'no mobile number') + '</div>' +
    '<textarea class="in" rows="5" data-f="pm.text" style="height:auto;padding:10px;margin-top:10px">' + esc(f.text) + '</textarea>' +
    '<div class="remb">' + (p.mobile ? '<a class="btn dark" data-prem="SMS" href="#">💬 SMS</a><a class="btn ghost" data-prem="Viber" href="#">Viber</a><a class="btn ghost" data-prem="WhatsApp" href="#" target="_blank" rel="noopener">WhatsApp</a>' : '') +
    (navigator.share ? '<button class="btn ghost" data-act="premShare">Messenger &amp; More</button>' : '') + '<button class="btn ghost" data-act="premCopy">Copy Text</button></div>' +
    '<div class="actions"><span></span><button class="btn ghost sm" data-act="closeM">Done</button></div></div>';
};
async function premMark(via) { const m = S.modal; if (!m || m.k !== 'prem') return; const d = {}; d[m.kind === 'bday' ? 'bdayAt' : 'recallAt'] = new Date().toISOString(); try { await commit('patient.update', m.id, d); } catch (e) { } }
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-prem]'); if (!a || !S.modal || S.modal.k !== 'prem') return;
  const p = S.patients.get(S.modal.id), enc = encodeURIComponent(v('pm.text')), mob = digits(p.mobile), via = a.dataset.prem;
  a.href = via === 'SMS' ? 'sms:' + mob + '?&body=' + enc : via === 'Viber' ? 'viber://forward?text=' + enc : 'https://wa.me/' + intlPH(mob) + '?text=' + enc;
  setTimeout(() => premMark(via), 400);
}, true);
Object.assign(ACT, {
  premOpen: el => { S.modal = { k: 'prem', id: el.dataset.id, kind: el.dataset.v }; rerender(); },
  premShare: async () => { try { await navigator.share({ text: v('pm.text') }); premMark('Share'); } catch (e) { } },
  premCopy: async () => { try { await navigator.clipboard.writeText(v('pm.text')); toast('Copied. Paste it in Messenger, Viber or SMS.'); premMark('Copied'); } catch (e) { toast('Copy did not work on this device. Select the text and copy it.'); } }
});
document.addEventListener('change', async e => { const t = e.target; if (t.dataset && t.dataset.f === 'rc.mo' && isOwner()) { try { await commit('clinic.set', 'clinic', { recallMonths: Number(t.value) }, { force: true }); } catch (x) { } } });

/* ===================================================== PRE-REGISTRATION == */
function preregOpen() { return Object.values(S.preregs || {}).filter(r => r.status === 'new').sort((a, b) => a.at < b.at ? 1 : -1); }
function regLink() { return location.origin + location.pathname.replace(/[^/]*$/, '') + 'reg.html?c=' + (S.clinic.bookCode || ''); }
const PR_KEYS = ['last', 'first', 'middle', 'suffix', 'sex', 'birth', 'mobile', 'email', 'occupation', 'prov', 'city', 'brgy', 'street', 'allergies', 'allergyOther', 'conditions', 'conditionOther', 'meds', 'preg', 'reason'];
async function preregTake(items) {
  const fresh = items.filter(r => !S.preregs['pr' + r.id]);
  if (fresh.length) {
    await commitMany(fresh.map(r => { const d = { fromServer: true, status: 'new', sentAt: r.at }; PR_KEYS.forEach(k => { if (r.b[k] !== undefined) d[k] = r.b[k]; }); return { type: 'prereg.set', eid: 'pr' + r.id, data: d }; }));
    toast('📝 ' + fresh.length + ' new patient pre-registration' + (fresh.length === 1 ? '' : 's') + '.', { label: 'Review', fn: () => go({ v: 'prereg' }) }); rerender();
  }
}
function preregMatch(r) { const mob = digits(r.mobile).slice(-10); return livePatients().find(p => fold(p.last) === fold(r.last) && (fold(p.first) === fold(r.first) || (mob.length === 10 && digits(p.mobile).slice(-10) === mob)) && (!p.birth || !r.birth || p.birth === r.birth)); }
function preregNote(r) { return [r.preg && r.preg !== 'No' ? r.preg : '', r.reason ? 'Reason for visit: ' + r.reason : ''].filter(Boolean).join('. '); }
function vPrereg() {
  const list = preregOpen(), c = bookCfg();
  return '<button class="back" data-act="home">← Home</button><div class="hrow"><h1>Pre-Registrations</h1><span class="sp"></span>' + (isOwner() ? '<button class="btn ghost sm" data-act="nav" data-v="settings" data-tab="book">📝 Link &amp; QR' + (c.reg ? '' : ' · Off') + '</button>' : '') + '</div>' +
    '<div class="card">' + (list.length ? list.map(r => { const m = preregMatch(r), al = (r.allergies || []).filter(a => a !== 'None').concat(r.allergyOther ? [r.allergyOther] : []), co = (r.conditions || []).concat(r.conditionOther ? [r.conditionOther] : []);
      return '<div class="rxi"><div class="row-between"><div><b>' + esc((String(r.last).toUpperCase() + ', ' + r.first + (r.middle ? ' ' + r.middle : '')).trim()) + '</b><div class="pid">' + esc([r.sex, r.birth ? dShort(r.birth) + ' (' + ageOf(r.birth) + ')' : '', r.mobile, 'sent ' + dShort(r.sentAt || r.at) + ' ' + tShort(r.sentAt || r.at)].filter(Boolean).join(' · ')) + '</div></div></div>' +
        '<div class="muted sm" style="margin-top:6px">' + esc([[r.street, r.brgy ? 'Brgy. ' + r.brgy : '', r.city, r.prov].filter(Boolean).join(', '), r.occupation].filter(Boolean).join(' · ')) + '</div>' +
        (al.length ? '<div class="sm" style="margin-top:4px"><span class="tag red">Allergy: ' + esc(al.join(', ')) + '</span></div>' : '') + (co.length ? '<div class="sm" style="margin-top:4px">Conditions: ' + esc(co.join(', ')) + '</div>' : '') + (r.meds ? '<div class="sm">Medicines: ' + esc(r.meds) + '</div>' : '') + (preregNote(r) ? '<div class="sm">' + esc(preregNote(r)) + '</div>' : '') +
        (m ? '<div class="note" style="margin-top:8px">Looks like <b>' + esc(nameOf(m) + ' · ' + pno(m)) + '</b> already on record.</div>' : '') +
        '<div class="btnrow">' + (m ? '<button class="btn dark sm" data-act="prUpdate" data-id="' + r.id + '" data-pid="' + m.id + '">Update ' + esc(m.first) + '\'s Record</button><button class="btn ghost sm" data-act="prNew" data-id="' + r.id + '">Add as New Patient</button>' : '<button class="btn dark sm" data-act="prNew" data-id="' + r.id + '">Add as New Patient</button>') + '<button class="link sm" data-act="prDrop" data-id="' + r.id + '">Discard</button></div></div>'; }).join('')
      : '<p class="muted">No pre-registrations waiting.' + (c.reg && S.clinic.bookCode ? ' Share your link: <b>' + esc(regLink()) + '</b>' : isOwner() ? ' Turn on the pre-registration link in Clinic Settings ▸ Online Booking.' : '') + '</p>') + '</div>';
}
Object.assign(ACT, {
  prNew: el => { const r = S.preregs[el.dataset.id]; if (!r) return; const f = {}; ['last', 'first', 'suffix', 'sex', 'birth', 'mobile', 'email', 'occupation', 'prov', 'city', 'brgy', 'street', 'meds'].forEach(k => { f[k] = r[k] || ''; }); f.middle = String(r.middle || '').charAt(0);
    f.allergies = (r.allergies || []).concat(r.allergyOther ? String(r.allergyOther).split(/\s*[,;]\s*/).filter(Boolean) : []); f.conditions = (r.conditions || []).concat(r.conditionOther ? String(r.conditionOther).split(/\s*[,;]\s*/).filter(Boolean) : []); f.notes = preregNote(r);
    S.prLink = r.id; S.f.pf = f; go({ v: 'newpatient' }); S.f.pf = f; rerender(); toast('Check the details, then tap Save Patient.'); },
  prUpdate: async el => { const r = S.preregs[el.dataset.id], p = S.patients.get(el.dataset.pid); if (!r || !p) return;
    const d = {}; ['mobile', 'email', 'occupation', 'prov', 'city', 'brgy', 'street', 'meds', 'birth', 'sex', 'suffix'].forEach(k => { if (r[k]) d[k] = r[k]; });
    d.allergies = Array.from(new Set((p.allergies || []).filter(a => a !== 'None' || !(r.allergies || []).length).concat(r.allergies || []).concat(r.allergyOther ? [r.allergyOther] : [])));
    if (d.allergies.length > 1) d.allergies = d.allergies.filter(a => a !== 'None');
    d.conditions = Array.from(new Set((p.conditions || []).concat(r.conditions || []).concat(r.conditionOther ? [r.conditionOther] : [])));
    const nt = preregNote(r); if (nt) d.notes = [p.notes, nt].filter(Boolean).join(' · ');
    try { await commit('patient.update', p.id, d); await commit('prereg.set', r.id, { status: 'done', pid: p.id }); toast('Record updated.'); go({ v: 'patient', id: p.id, tab: 'info' }); } catch (e) { fail(e); } },
  prDrop: async el => { if (!confirm('Discard this pre-registration?')) return; try { await commit('prereg.set', el.dataset.id, { status: 'discarded' }); rerender(); } catch (e) { fail(e); } },
  saveReg: async () => { const on = !!v('rg.on', bookCfg().reg); try { await commit('clinic.set', 'clinic', { book: Object.assign({}, bookCfg(), { reg: on }) }, { force: true }); toast('Saved. Getting your link…'); const ok = await bookPublish(true); rerender(); toast(ok ? 'Pre-registration ' + (on ? 'is on.' : 'is off.') : 'Saved on this device. The link appears once DenVoyage is reached.'); } catch (e) { fail(e); } },
  rgCopy: async () => { try { await navigator.clipboard.writeText(regLink()); toast('Link copied.'); } catch (e) { toast('Copy did not work. Select the link and copy it.'); } },
  rgPoster: async () => { const svg = await qrSvg(regLink(), 300); showDoc(() => '<div class="doc a4" style="text-align:center">' + docHead() + '<div style="font-size:30px;font-weight:600;margin-top:40px">Register Before Your Visit</div><div style="font-size:15px;color:#475467;margin:8px 0 26px">Scan with your phone camera and fill in your details</div><div style="display:inline-block;padding:16px;border:3px solid var(--brand);border-radius:18px">' + svg + '</div><div style="margin-top:22px;font-size:13px;word-break:break-all">' + esc(regLink()) + '</div></div>', 'Pre-Registration QR Poster', 'A4'); }
});
const _savePatientR = ACT.savePatient;
ACT.savePatient = async el => { const link = S.prLink, before = S.route.v; await _savePatientR(el); if (link && before === 'newpatient' && S.route.v === 'patient') { S.prLink = null; try { await commit('prereg.set', link, { status: 'done', pid: S.route.id }); } catch (e) { } } };
const _navR = ACT.nav; ACT.nav = el => { if (el.dataset.v !== 'newpatient') S.prLink = null; _navR(el); };
const _sBookR = sBook;
sBook = function () {
  const c = bookCfg(), f = F('rg'); if (!f._init) { f._init = 1; f.on = !!c.reg; }
  const link = S.clinic.bookCode ? regLink() : '';
  return _sBookR() + '<div class="grid2 top-a" style="margin-top:14px"><div class="card"><h2>Patient Pre-Registration</h2><div class="swrow"><div><b>Let patients register before their visit</b><small>They fill in their details and medical history on their phone. You review each one before it is added to your records.</small></div>' + sw('rg.on', f.on) + '</div>' +
    '<div class="btnrow"><button class="btn dark sm" data-act="saveReg">Save Pre-Registration</button></div><p class="muted sm">Details pass through DenVoyage only until this app picks them up, then they are deleted from DenVoyage and kept only in your Google Drive.</p></div>' +
    '<div class="card"><h2>Pre-Registration Link</h2>' + (link && c.reg ? '<div class="ebox" style="word-break:break-all"><b>' + esc(link) + '</b></div><div class="btnrow"><button class="btn dark sm" data-act="rgCopy">Copy Link</button><a class="btn ghost sm" href="' + esc(link) + '" target="_blank" rel="noopener">Open</a><button class="btn ghost sm" data-act="rgPoster">Print QR Poster</button></div><div class="qrbox" id="rgqr" style="margin-top:12px"></div><p class="muted sm">Send it with appointment reminders, or put the QR at your front desk.</p>' : '<p class="muted">Turn it on and save to get your link and QR code.</p>') + '</div></div>';
};
const _afterR = afterRender; afterRender = function () { _afterR(); const b = document.getElementById('rgqr'); if (b && !b.innerHTML && S.clinic.bookCode) qrSvg(regLink(), 170).then(s => { b.innerHTML = s; }).catch(() => { }); };

/* ======================================================== MONTHLY REPORTS == */
function monthStats(mon) {
  const inM = d => String(d || '').slice(0, 7) === mon, live = e => !e.voided && !e.hist && isLivePid(e.pid);
  const pays = Array.from(S.pay.values()).filter(e => live(e) && inM(e.date)), txs = Array.from(S.tx.values()).filter(e => live(e) && inM(e.date));
  const r = { coll: 0, billed: 0, disc: 0, unpaid: 0, methods: {}, days: {}, tx: {}, byDent: {}, collBy: {}, seen: new Set(), newP: 0, txN: txs.length };
  pays.forEach(e => { const pd = Number(e.paid) || 0; r.coll += pd; r.billed += Number(e.charge) || 0; r.disc += Number(e.disc) || 0; const o = owedOf(e); if (o > 0) r.unpaid += o; if (pd) { r.methods[e.method || 'Cash'] = (r.methods[e.method || 'Cash'] || 0) + pd; r.days[e.date] = (r.days[e.date] || 0) + pd; r.collBy[whoName(e.by)] = (r.collBy[whoName(e.by)] || 0) + pd; } r.seen.add(e.pid); });
  txs.forEach(e => { (e.treatments || []).forEach(t => { r.tx[t] = (r.tx[t] || 0) + 1; }); const k = isStaff(e.by) ? 'Staff' : whoName(e.by || 'admin'); r.byDent[k] = (r.byDent[k] || 0) + 1; r.seen.add(e.pid); });
  livePatients().forEach(p => { if (p.createdAt && inM(ymd(p.createdAt))) r.newP++; });
  const ap = Array.from(S.appts.values()).filter(a => inM(a.date) && a.status !== 'request' && a.status !== 'declined');
  r.ap = { all: ap.length, done: ap.filter(a => a.status === 'done').length, noshow: ap.filter(a => a.status === 'noshow').length, cancelled: ap.filter(a => a.status === 'cancelled').length, online: ap.filter(a => a.src === 'online').length, walkin: ap.filter(a => a.src === 'walkin').length };
  r.seenN = r.seen.size; ['coll', 'billed', 'disc', 'unpaid'].forEach(k => { r[k] = n2(r[k]); });
  return r;
}
function prevMon(mon, n) { const [y, m] = mon.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
function monName(mon) { const [y, m] = mon.split('-').map(Number); return MONTHS[m - 1] + ' ' + y; }
function bars(obj, fmt, max) { const list = Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, max || 10), top = list.length ? list[0][1] : 1; return list.length ? list.map(([k, v2]) => '<div class="rbar"><span title="' + esc(k) + '">' + esc(k) + '</span><i style="width:' + Math.max(2, Math.round(v2 / top * 100) * 0.55) + '%"></i><b>' + esc(fmt(v2)) + '</b></div>').join('') : '<p class="muted sm">None this month.</p>'; }
function delta(a, b) { if (!b) return ''; const p = Math.round((a - b) / b * 100); return (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '% vs last month'; }
function reportBody(mon) {
  const r = monthStats(mon), pr = monthStats(prevMon(mon, -1)), cnt = n => String(n), days = Object.keys(r.days).sort();
  const rate = r.ap.all ? Math.round(r.ap.noshow / r.ap.all * 100) : 0;
  return '<div class="rgrid">' + [['Collected', pesoShort(r.coll), delta(r.coll, pr.coll)], ['Billed', pesoShort(r.billed), r.disc ? pesoShort(r.disc) + ' discounts' : ''], ['Still Unpaid', pesoShort(r.unpaid), 'from this month\'s visits'], ['Patients Seen', cnt(r.seenN), r.newP + ' new patient' + (r.newP === 1 ? '' : 's')],
    ['Treatments', cnt(r.txN), delta(r.txN, pr.txN)], ['Appointments', cnt(r.ap.all), r.ap.done + ' done · ' + r.ap.online + ' online · ' + r.ap.walkin + ' walk-in'], ['No-Shows', cnt(r.ap.noshow), r.ap.all ? rate + '% of appointments' : ''], ['Average Per Patient', r.seenN ? pesoShort(r.coll / r.seenN) : '₱0', 'collected']].map(x => '<div><small>' + x[0] + '</small><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></div>').join('') + '</div>' +
    '<div class="grid2 top-a" style="margin-top:14px"><div><h3 class="rh3">Top Treatments</h3>' + bars(r.tx, cnt, 10) + '</div><div><h3 class="rh3">Collected By Payment Method</h3>' + bars(r.methods, pesoShort) + '<h3 class="rh3" style="margin-top:14px">Treatments By Dentist</h3>' + bars(r.byDent, cnt) + '</div></div>' +
    '<h3 class="rh3" style="margin-top:14px">Collected Per Day</h3>' + (days.length ? bars(Object.fromEntries(days.map(d => [dNice(d), r.days[d]])), pesoShort, 31).replace(/<\/div><div class="rbar">/g, '</div><div class="rbar">') : '<p class="muted sm">No payments this month.</p>');
}
function vReports() {
  const mon = v('rp.mon', today().slice(0, 7));
  return '<button class="back" data-act="home">← Home</button><div class="hrow"><h1>Monthly Reports</h1><span class="sp"></span><button class="btn ghost sm" data-act="rpStep" data-v="-1">‹</button><b style="min-width:130px;text-align:center">' + esc(monName(mon)) + '</b><button class="btn ghost sm" data-act="rpStep" data-v="1"' + (mon >= today().slice(0, 7) ? ' disabled' : '') + '>›</button><button class="btn dark sm" data-act="rpPrint">Print or Save PDF</button></div>' +
    '<div class="card">' + reportBody(mon) + '<p class="muted sm" style="margin-top:14px">From the records on this device. Removed entries are not counted.</p></div>';
}
Object.assign(ACT, {
  rpStep: el => { setF('rp.mon', prevMon(v('rp.mon', today().slice(0, 7)), Number(el.dataset.v))); rerender(); },
  rpPrint: () => { const mon = v('rp.mon', today().slice(0, 7)); showDoc(() => '<div class="doc a4 rep">' + docHead() + '<div class="ti" style="font-size:19px;letter-spacing:4px;margin-top:18px">MONTHLY REPORT</div><div class="nb">' + esc(monName(mon).toUpperCase()) + '</div><div style="margin-top:16px">' + reportBody(mon) + '</div><div class="ft"><span>Printed ' + esc(dLong(today())) + ' by ' + esc(whoName(S.who)) + '</span><span>Issued through DenVoyage</span></div></div>', 'Monthly Report · ' + monName(mon), 'A4'); }
});

/* ================================================================ ROUTES == */
const _routeX = routeView;
routeView = function () {
  const r = S.route.v, stu = isStudentPlan();
  if (r === 'recall' && !stu) return vRecall();
  if (r === 'prereg' && !stu) return vPrereg();
  if (r === 'reports' && !stu && isAdmin() && perm('billing')) return vReports();
  return _routeX();
};

/* ================================================== YOUR TREATMENTS LIST == */
TX_GROUPS.forEach(g => { if (g[0] === 'Oral Surgery') g[1] = /extraction|odontectomy|surg|frenect|alveolect|apicoect|incision|suture|operculect|biopsy/i; });
function txHidden() { return S.clinic.hiddenTx || []; }
function txGroupOf() { return S.clinic.txGroup || {}; }
function txGroups() {
  const out = [], raw = _txOptX(); let cur = null;
  raw.forEach(x => { if (x[0] === '#') { cur = [x.slice(1), []]; out.push(cur); } else if (cur) cur[1].push(x); });
  const map = txGroupOf(), mine = S.clinic.customTx || [];
  out.forEach(g => { g[1] = g[1].filter(t => !(mine.indexOf(t) >= 0 && map[t] && map[t] !== g[0])); });
  mine.forEach(t => { const g = map[t]; if (!g) return; let G = out.find(x => x[0] === g); if (!G) { G = [g, []]; const at = out.findIndex(x => x[0] === 'Others' || x[0] === 'Your Treatments'); out.splice(at < 0 ? out.length : at, 0, G); } if (G[1].indexOf(t) < 0) G[1].push(t); });
  return out;
}
const _txOptX = txOptions;
txOptions = function () { const hid = txHidden(), out = []; txGroups().forEach(g => { const l = g[1].filter(t => hid.indexOf(t) < 0); if (l.length) out.push('#' + g[0], ...l); }); return out; };
function sTx() {
  const f = F('tg'), groups = txGroups().filter(g => g[1].length), hid = txHidden(), mine = S.clinic.customTx || [], gnames = groups.map(g => g[0]).filter(g => g !== 'Your Treatments');
  if (!f.grp) f.grp = 'Oral Surgery';
  return '<div class="grid2 eq"><div class="card"><h2>Add a Treatment</h2><p class="muted sm">Add treatments your clinic does, so they appear in the treatment list, appointments and documents. You can also type a new one right in the treatment list.</p>' +
    fld('Treatment Name', inp('tg.name', { ph: 'e.g. Operculectomy' })) + fld('Group', sel('tg.grp', gnames.concat(['＋ New group…']))) + (f.grp === '＋ New group…' ? fld('New Group Name', inp('tg.newg', { ph: 'e.g. Implants' })) : '') +
    '<div class="btnrow"><button class="btn dark sm" data-act="txAdd">Add Treatment</button></div><p class="muted sm">Tip: write where it was done (for example the area of an alveolectomy) in Tooth / Area and Notes when you save the treatment.</p></div>' +
    '<div class="card"><h2>Your Treatment List</h2><p class="muted sm">Tap a group to see its treatments. Hide the ones your clinic never does; hidden treatments stay in old records.</p>' +
    groups.map(g => { const open = (f.open || {})[g[0]], nh = g[1].filter(t => hid.indexOf(t) >= 0).length; return '<button type="button" class="tgh' + (open ? ' on' : '') + '" data-act="tgOpen" data-v="' + esc(g[0]) + '"><b>' + esc(g[0]) + '</b><span class="muted sm">' + g[1].length + ' treatment' + (g[1].length === 1 ? '' : 's') + (nh ? ' · ' + nh + ' hidden' : '') + '</span><i>' + (open ? '−' : '+') + '</i></button>' + (open ? '<div class="tgb">' + g[1].map(t => { const own = mine.indexOf(t) >= 0, off = hid.indexOf(t) >= 0;
      return '<div class="row-between" style="padding:5px 0;border-bottom:1px solid #f2f4f7"><span' + (off ? ' style="color:#98a2b3;text-decoration:line-through"' : '') + '>' + esc(t) + (own ? ' <span class="tag">yours</span>' : '') + '</span><span class="nw">' + (own ? '<button class="link sm" data-act="txDel" data-v="' + esc(t) + '">Remove</button>' : '<button class="link sm" data-act="txHide" data-v="' + esc(t) + '">' + (off ? 'Show' : 'Hide') + '</button>') + '</span></div>'; }).join('') + '</div>' : ''); }).join('') + '</div></div>';
}
Object.assign(ACT, {
  txAdd: async () => {
    const f = F('tg'), name = String(f.name || '').trim().replace(/\s+/g, ' '), g = f.grp === '＋ New group…' ? String(f.newg || '').trim() : f.grp;
    if (!name) return bad('Type the treatment name.', 'tg.name'); if (!g) return bad('Type the new group name.', 'tg.newg');
    const all = L.treatments.concat(S.clinic.customTx || []); if (all.some(t => fold(t) === fold(name))) return toast('That treatment is already on the list.');
    const map = Object.assign({}, txGroupOf()); map[name] = g;
    try { await commit('clinic.set', 'clinic', { customTx: (S.clinic.customTx || []).concat([name]), txGroup: map }, { force: true }); f.name = ''; f.newg = ''; f.grp = g; rerender(); toast('“' + esc(name) + '” added.'); } catch (e) { fail(e); }
  },
  txDel: async el => { const t = el.dataset.v; if (!confirm('Remove “' + t + '” from your list? Old records keep it.')) return; const map = Object.assign({}, txGroupOf()); delete map[t]; try { await commit('clinic.set', 'clinic', { customTx: (S.clinic.customTx || []).filter(x => x !== t), txGroup: map }, { force: true }); rerender(); } catch (e) { fail(e); } },
  txHide: async el => { const t = el.dataset.v, h = txHidden(), next = h.indexOf(t) >= 0 ? h.filter(x => x !== t) : h.concat([t]); try { await commit('clinic.set', 'clinic', { hiddenTx: next }, { force: true }); rerender(); } catch (e) { fail(e); } }
});

ACT.tgOpen = el => { const f = F('tg'); f.open = f.open || {}; f.open[el.dataset.v] = !f.open[el.dataset.v]; rerender(); };

/* ============================================ 0.7.5 SETTINGS LAYOUT FIXES == */
const _sDataL = sData;
sData = function () { return _sDataL().replace('<div class="grid2 top-a">', '<div class="grid2 eq">'); };
const _sBookL = sBook;
sBook = function () { return _sBookL().split('<div class="grid2 top-a"').join('<div class="grid2 eq"'); };
const _sPlanL = sPlan;
sPlan = function () { return _sPlanL().replace('<div class="grid2 top-a">', '<div class="stack">'); };
const TEAM = [['admin', 'Dentist 1'], ['dent2', 'Dentist 2'], ['asst', 'Staff 1'], ['asst2', 'Staff 2']];
const _sAsstL = sAsst;
sAsst = function () {
  if (isStudentPlan()) return _sAsstL().replace('<div class="grid2 top-a">', '<div class="grid2 eq">');
  const h = _sAsstL(), f = F('sa'), who = v('tm.who', 'admin');
  const cut = (from, to) => { const i = h.indexOf(from); if (i < 0) return ''; const j = to ? h.indexOf(to, i) : -1; return h.slice(i, j < 0 ? undefined : j); };
  const d2Card = cut('<div class="card"><h2>Dentist 2', '<div class="card"><h2>Staff');
  const tmp = document.createElement('div');
  tmp.innerHTML = h;
  const cards = Array.from(tmp.querySelectorAll('.card')), byTitle = t => cards.find(c => { const x = c.querySelector('h2'); return x && x.textContent.indexOf(t) === 0; });
  const pinC = byTitle('Dentist 1 PIN'), lockC = byTitle('Screen Lock'), whoC = byTitle('Who Did What'), staffC = byTitle('Staff');
  const pinF = path => inp(path, { type: 'password', mode: 'numeric', max: 4, ph: '4 digits' });
  const set = x => x ? x.innerHTML.replace(/^<h2>.*?<\/h2>/, '') : '';
  const label = k => { const n = k === 'admin' ? whoName('admin') : k === 'dent2' ? (S.dentist.d2 || {}).name : k === 'asst' ? S.staff.asstName : S.staff.asst2Name; return TEAM.find(x => x[0] === k)[1] + (n && !(k === 'admin' && n === TEAM[0][1]) ? ' · ' + n : ' · not set up'); };
  let body;
  if (who === 'admin') body = '<p class="muted sm">Dentist 1 is the owner: the only one who can open Clinic Settings, the plan, and move or import records. Name, PRC and signature are in Clinic &amp; Documents.</p>' + set(pinC);
  else if (who === 'dent2') body = set({ innerHTML: d2Card.replace(/^<div class="card">/, '').replace(/<\/div>$/, '') });
  else if (who === 'asst') body = '<div class="row2">' + fld('Staff 1 Name', inp('sa.aname')) + fld('Staff 1 New PIN <span class="muted">(blank keeps it)</span>', pinF('sa.spin')) + '</div><label>What staff can do <span class="muted">(Staff 1 and 2)</span></label>' + permRows('saPerms') + '<div class="btnrow"><button class="btn dark sm" data-act="saveAsst">Save Staff</button></div>';
  else body = '<div class="row2">' + fld('Staff 2 Name', inp('sa.a2name', { ph: 'Optional' })) + fld((S.staff.asst2Pin ? 'Staff 2 New PIN <span class="muted">(blank keeps it)</span>' : 'Staff 2 PIN'), pinF('sa.s2pin')) + '</div><p class="muted sm">Staff 2 follows the same switches as Staff 1.</p><div class="btnrow"><button class="btn dark sm" data-act="saveAsst">Save Staff</button>' + (S.staff.asst2Name ? '<button class="btn ghost sm red-t" data-act="rmA2">Remove Staff 2</button>' : '') + '</div>';
  return '<div class="card tm"><div class="tmh"><h2 style="margin:0">Team</h2><span class="sp"></span>' + sel('tm.who', TEAM.map(x => ({ v: x[0], t: label(x[0]) }))) + '</div>' +
    '<div class="tmc">' + body + '</div></div>' +
    '<div class="grid2 eq"><div class="card"><h2>Screen Lock</h2>' + set(lockC) + '</div><div class="card"><h2>Who Did What</h2>' + set(whoC) + '<p class="muted sm">Everyone uses this clinic\'s Google account, so these switches are enforced by DenVoyage, not by Google. Keep the Google password with Dentist 1.</p></div></div>';
};

/* ============================================ 0.7.6 PROPORTIONAL LAYOUTS == */
function cardsOf(html) { const t = document.createElement('div'); t.innerHTML = html; return Array.from(t.querySelectorAll('.card')); }
function cardBy(cards, title) { return cards.find(c => { const h = c.querySelector('h2'); return h && h.textContent.trim().indexOf(title) === 0; }); }
const _sClinicL = sClinic;
sClinic = function () {
  const h = _sClinicL(), cs = cardsOf(h), prof = cardBy(cs, 'Clinic Profile'), den = cardBy(cs, 'Dentist 1 on Documents'), qr = cardBy(cs, 'Payment QR Codes'), pv = cardBy(cs, 'Preview');
  if (!prof || !den) return h;
  const used = [prof, den, qr, pv].filter(Boolean), rest = cs.filter(c => used.indexOf(c) < 0 && !used.some(u => u.contains(c)));
  return '<div class="stack">' + prof.outerHTML + den.outerHTML + '</div>' + (qr || pv ? '<div class="grid2 eq">' + (qr ? qr.outerHTML : '') + (pv ? pv.outerHTML : '') + '</div>' : '') + rest.map(c => c.outerHTML).join('');
};
const _vPatientL = vPatient;
vPatient = function () {
  let h = _vPatientL(); const tab = (S.route && S.route.tab) || 'tx';
  if (S.route.edit) return h;
  if (['tx', 'pay', 'docs', 'appts', 'forms', 'chart'].indexOf(tab) >= 0) h = h.split('<div class="grid2 top-a pay-g">').join('<div class="stack">').split('<div class="grid2 top-a">').join('<div class="stack">');
  else h = h.split('<div class="grid2 top-a">').join('<div class="grid2 eq">');
  return h.replace('<div class="card"><h2>New Document</h2>', '<div class="card docnew"><h2>New Document</h2>').replace('<div class="card"><h2>New Form</h2>', '<div class="card docnew"><h2>New Form</h2>');
};
const _vApptsL = vAppts;
vAppts = function () { return _vApptsL().replace('<div class="grid2 top-a apg">', '<div class="stack apg">'); };

/* ======================================== LIVE DOUBLE-ENTRY WARNINGS (0.7.6) == */
function dupBox(title, lines) { return lines.length ? '<div class="note warn dupw">⚠ <b>' + title + '</b>' + lines.map(l => '<div class="sm" style="margin-top:3px">' + l + '</div>').join('') + '</div>' : ''; }
function dupBy(e) { return esc(whoName(e.by)) + (e.at ? ' at ' + esc(tShort(e.at)) : ''); }
/* ---- patients */
function patientDups(f, selfId) {
  const last = fold(f.last), first = fold(f.first), mob = digits(f.mobile).slice(-10), out = [];
  livePatients().forEach(p => {
    if (p.id === selfId) return; const why = [];
    if (last && first && fold(p.last) === last && fold(p.first) === first) why.push('same name');
    if (mob.length === 10 && digits(p.mobile).slice(-10) === mob) why.push('same mobile');
    if (f.birth && p.birth === f.birth && last && fold(p.last) === last && why.indexOf('same name') < 0) why.push('same last name and birthdate');
    if (why.length) out.push([p, why]);
  });
  return out.slice(0, 5);
}
const _vPFormD = vPatientForm;
vPatientForm = function (edit) {
  const h = _vPFormD(edit), f = F('pf'), d = patientDups(f, edit ? S.route.id : '');
  if (!d.length) return h;
  const box = dupBox('This may be a patient you already have.', d.map(([p, why]) => '<button class="link" data-act="openP" data-id="' + p.id + '">' + esc(nameOf(p) + ' · ' + pno(p)) + '</button> <span class="muted">(' + why.join(', ') + (p.mobile ? ' · ' + esc(p.mobile) : '') + ')</span>'));
  return h.replace(/<div class="note warn">A patient with this name already exists:.*?Check it is not the same person\.<\/div>/, '').replace('<div class="grid2 top-a">', box + '<div class="grid2 top-a">');
};
document.addEventListener('input', e => { const t = e.target; if (t.dataset && /^pf\.(mobile)$/.test(t.dataset.f || '')) { clearTimeout(t._rt2); t._rt2 = setTimeout(rerender, 400); } });
const _savePatientD = ACT.savePatient;
ACT.savePatient = async el => { const f = F('pf'), d = patientDups(f, S.route.v === 'patient' ? S.route.id : ''); if (d.length && !confirm('This may already be on record as ' + d.map(x => nameOf(x[0])).join(', ') + '. Save anyway?')) return; return _savePatientD(el); };
/* ---- treatments */
function txDups(pid, f) {
  const date = f.date || today(), tr = f.treatments || [], teeth = f.teeth || [];
  if (!tr.length) return [];
  return ents('tx', pid).filter(e => e.date === date && (e.treatments || []).some(t => tr.indexOf(t) >= 0) && (!teeth.length || !e.tooth || String(e.tooth).split(/,\s*/).some(t => teeth.indexOf(t) >= 0)));
}
const _pTxD = pTx;
pTx = function (p) {
  const h = _pTxD(p), d = txDups(p.id, F('tx'));
  return d.length ? h.replace('<h2>Add Treatment</h2>', '<h2>Add Treatment</h2>' + dupBox('Already saved for this day:', d.map(e => esc((e.treatments || []).join(', ')) + (e.tooth ? ' · tooth ' + esc(e.tooth) : '') + ' <span class="muted">by ' + dupBy(e) + '</span>'))) : h;
};
/* ---- payments */
function payDups(pid, f) {
  const date = f.date || today(), c = n2(num(f.charge) || 0), pd = n2(num(f.paid) || 0);
  if (!c && !pd) return [];
  return ents('pay', pid).filter(e => e.date === date && ((c && n2(e.charge) === c) || (pd && n2(e.paid) === pd)));
}
const _pPayD = pPay;
pPay = function (p) {
  const h = _pPayD(p), d = perm('pay') ? payDups(p.id, F('pay')) : [];
  return d.length ? h.replace('<h2>Record Payment</h2>', '<h2>Record Payment</h2>' + dupBox('A payment like this was already saved for this day:', d.map(e => 'Charge ' + peso(e.charge) + ' · paid ' + peso(e.paid) + ' · ' + esc(e.method || '') + ' <span class="muted">by ' + dupBy(e) + '</span>'))) : h;
};
/* ---- appointments */
function apptDups(f) {
  if (!f.date) return [];
  const nm = fold(f.name), mob = digits(f.mobile).slice(-10);
  return apptsOn(f.date).filter(a => a.id !== f.id && ((f.pid && a.pid === f.pid) || (!f.pid && nm && fold(apptName(a)).indexOf(nm) >= 0 && nm.length > 3) || (!f.pid && mob.length === 10 && digits(apptMobile(a)).slice(-10) === mob)));
}
const _apptFormD = apptForm;
apptForm = function () {
  const h = _apptFormD(), d = apptDups(F('af'));
  return d.length ? h.replace(/(<h2>[^<]*<\/h2>)/, '$1' + dupBox('This patient already has an appointment that day:', d.map(a => esc(t12(a.time)) + ' · ' + esc(apptName(a)) + ' · ' + esc((APPT_ST[a.status] || APPT_ST.booked)[0])))) : h;
};
document.addEventListener('input', e => { const t = e.target; if (t.dataset && /^af\.(name|mobile)$/.test(t.dataset.f || '')) { clearTimeout(t._rt3); t._rt3 = setTimeout(() => { const a = document.activeElement, id = a && a.id, pos = a && a.selectionStart; rerender(); const n = id && document.getElementById(id); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) { } } }, 500); } });
const _saveApptD = ACT.saveAppt;
ACT.saveAppt = async el => { const d = apptDups(F('af')); if (d.length && !confirm('This patient already has an appointment that day (' + d.map(a => t12(a.time)).join(', ') + '). Save anyway?')) return; return _saveApptD(el); };
/* ---- documents */
const DOC_MODAL = { cert: 'cert', rx: 'rx', consent: 'consent', ref: 'ref', img: 'img' };
function docDups(pid, type) { const t = today(); return Array.from(S.docBy.get(pid) || []).map(id => S.docs.get(id)).filter(d => d && d.type === type && d.date === t); }
const _modalD = modalHtml;
modalHtml = function () {
  const h = _modalD(), m = S.modal; if (!m || !DOC_MODAL[m.k] || S.route.v !== 'patient') return h;
  const d = docDups(S.route.id, m.k);
  return d.length ? h.replace(/(<h2>[^<]*<\/h2>)/, '$1' + dupBox('A ' + DOC_NAMES[m.k] + ' was already issued to this patient today:', d.map(x => esc(docNo(x)) + ' <span class="muted">by ' + dupBy(x) + '</span> <button class="link sm" data-act="openDoc" data-id="' + x.id + '">Open it</button>'))) : h;
};
const _issueDocD = issueDoc;
issueDoc = async function (type, pid, date, data) {
  if (DOC_MODAL[type] && date === today() && docDups(pid, type).length && !confirm('A ' + DOC_NAMES[type] + ' was already issued to this patient today. Issue another one?')) return;
  return _issueDocD(type, pid, date, data);
};
const _saveTxD = ACT.saveTx;
ACT.saveTx = async el => { if (!el.dataset.again && txDups(S.route.id, F('tx')).length) { if (!confirm('This treatment was already saved for this day. Save it again?')) return; el.dataset.again = '1'; try { return await _saveTxD(el); } finally { delete el.dataset.again; } } return _saveTxD(el); };
const _savePayD = ACT.savePay;
ACT.savePay = async el => { if (!el.dataset.again && payDups(S.route.id, F('pay')).length) { if (!confirm('A payment like this was already saved for this day. Save it again?')) return; el.dataset.again = '1'; try { return await _savePayD(el); } finally { delete el.dataset.again; } } return _savePayD(el); };
