/* =========================================================================
 *  DenVoyage 0.7.4 · appts.js
 *  Appointments calendar, one-tap reminders (SMS, Viber, WhatsApp, share),
 *  online booking (link + QR; requests pass through the DenVoyage server
 *  only until this app picks them up), FDI tooth chart, team of
 *  and a team of 2 dentists + 2 staff (clinics). Students get appointments
 *  and the tooth chart, but no online booking or staff.
 * ========================================================================= */
'use strict';
ICON.cal = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17.5h2"/></svg>';
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEK_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const APPT_ST = { request: ['Online Request', 'amber'], booked: ['Booked', ''], confirmed: ['Confirmed', 'green'], arrived: ['Arrived', 'green'], done: ['Done', 'green'], noshow: ['No-Show', 'red'], cancelled: ['Cancelled', 'red'], declined: ['Declined', 'red'] };

/* ------------------------------------------------------------ helpers -- */
function apptLive(a) { return !!a && a.status !== 'cancelled' && a.status !== 'declined'; }
function byWhen(a, b) { return (a.date + (a.time || '')) < (b.date + (b.time || '')) ? -1 : 1; }
function apptsOf(pid) { return Array.from(S.appts.values()).filter(a => a.pid === pid).sort(byWhen); }
function apptsOn(d) { return Array.from(S.appts.values()).filter(a => a.date === d && apptLive(a)).sort(byWhen); }
function apptReqs() { return Array.from(S.appts.values()).filter(a => a.status === 'request').sort(byWhen); }
function apptP(a) { return a && a.pid ? S.patients.get(a.pid) : null; }
function apptName(a) { const p = apptP(a); return p ? nameOf(p) : (a.name || 'No name'); }
function apptFirst(a) { const p = apptP(a); return (p ? p.first : String(a.first || a.name || '').split(/[ ,]/)[0]) || ''; }
function apptMobile(a) { const p = apptP(a); return (p && p.mobile) || a.mobile || ''; }
function t12(hm) { if (!hm) return ''; const [h, m] = hm.split(':').map(Number); return ((h + 11) % 12 + 1) + ':' + String(m).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM'); }
function hmAdd(hm, min) { const [h, m] = hm.split(':').map(Number), t = h * 60 + m + Number(min || 0); return String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); }
function hmMin(hm) { const [h, m] = String(hm || '0:0').split(':').map(Number); return h * 60 + (m || 0); }
function dWeek(d) { return new Date(d + 'T00:00:00').getDay(); }
function dNice(d) { return WEEK_LONG[dWeek(d)] + ', ' + dShort(d).replace(/, \d{4}$/, ''); }
function bookCfg() { return Object.assign({ on: false, days: [1, 2, 3, 4, 5, 6], open: '09:00', close: '17:00', lunch: '12:00', lunchEnd: '13:00', slot: 30, ahead: 30, note: '', pickDent: true }, S.clinic.book || {}); }
function dentOpts() { return [{ v: 'admin', t: whoName('admin') }].concat(hasDent2() ? [{ v: 'dent2', t: whoName('dent2') }] : []); }
function dentLabel(k) { return k === 'dent2' ? whoName('dent2') : k === 'admin' ? whoName('admin') : ''; }
function apptTileText() { const n = apptsOn(today()).length, r = apptReqs().length; return n + ' today' + (r ? ' · ' + r + ' online request' + (r === 1 ? '' : 's') : ''); }
/** Same dentist (or either unassigned), same day, times overlap. */
function apptClash(a) {
  if (!a.date || !a.time) return [];
  const s = hmMin(a.time), e = s + Number(a.dur || 30);
  return apptsOn(a.date).filter(x => x.id !== a.id && x.time && (!a.dent || !x.dent || a.dent === x.dent || !hasDent2()) && hmMin(x.time) < e && hmMin(x.time) + Number(x.dur || 30) > s);
}
function stTag(a) { const s = APPT_ST[a.status] || APPT_ST.booked; return '<span class="tag ' + s[1] + '">' + s[0] + '</span>'; }
function nextApptTag(p) { const a = apptsOf(p.id).find(x => apptLive(x) && x.status !== 'done' && x.status !== 'noshow' && x.date >= today()); return a ? ' <span class="tag green" style="cursor:pointer" data-act="apGoDay" data-v="' + a.date + '">📅 Next: ' + esc(dShort(a.date)) + ' ' + esc(t12(a.time)) + '</span>' : ''; }
function digits(s) { return String(s || '').replace(/\D/g, ''); }
function intlPH(m) { const d = digits(m); return d.length === 11 && d[0] === '0' ? '63' + d.slice(1) : d.length === 10 && d[0] === '9' ? '63' + d : d; }

/* ---------------------------------------------------------------- home -- */
function homeAppts() {
  const list = apptsOn(today()), reqs = apptReqs(), tm = addDays(today(), 1), toRemind = apptsOn(tm).filter(a => !a.remAt && apptMobile(a) && a.status !== 'request');
  if (!list.length && !reqs.length && !toRemind.length) return '';
  return '<div class="card"><h2>Today\'s Appointments<small>' + list.length + '</small><span class="sp"></span></h2>' +
    (reqs.length ? '<div class="note warn" style="display:flex;gap:10px;align-items:center"><span style="flex:1">🌐 <b>' + reqs.length + ' online booking request' + (reqs.length === 1 ? '' : 's') + '</b> waiting for your answer.</span><button class="btn dark sm" data-act="nav" data-v="appts">Answer</button></div>' : '') +
    (toRemind.length ? '<div class="note" style="display:flex;gap:10px;align-items:center"><span style="flex:1">🔔 ' + toRemind.length + ' patient' + (toRemind.length === 1 ? '' : 's') + ' to remind for tomorrow.</span><button class="btn ghost sm" data-act="apGoDay" data-v="' + tm + '">Remind</button></div>' : '') +
    (list.length ? '<table>' + list.map(a => '<tr class="click" data-act="apGoDay" data-v="' + a.date + '"><td class="nw" style="width:90px"><b>' + esc(t12(a.time)) + '</b></td><td><b>' + esc(apptName(a)) + '</b><div class="pid">' + esc([(a.reasons || []).join(', '), hasDent2() ? dentLabel(a.dent) : ''].filter(Boolean).join(' · ')) + '</div></td><td class="r">' + stTag(a) + '</td></tr>').join('') + '</table>' : '<p class="muted">No appointments today.</p>') + '</div>';
}

/* ------------------------------------------------------- calendar page -- */
function vAppts() {
  const day = v('ap.day', today()), mon = v('ap.mon', day.slice(0, 7)), reqs = apptReqs();
  const list = apptsOn(day), gone = Array.from(S.appts.values()).filter(a => a.date === day && !apptLive(a)).sort(byWhen);
  const cfg = bookCfg();
  return '<button class="back" data-act="home">← Home</button><div class="hrow"><h1>Appointments</h1><span class="sp"></span>' + (isOwner() && !isStudentPlan() ? '<button class="btn ghost sm" data-act="nav" data-v="settings" data-tab="book">🌐 Online Booking' + (cfg.on ? '' : ' · Off') + '</button>' : '') + '<button class="btn acc sm" data-act="apNew">＋ New Appointment</button></div>' +
    (reqs.length ? '<div class="card"><h2>Online Booking Requests<small>' + reqs.length + '</small></h2>' + reqs.map(a => { const c = apptClash(a);
      return '<div class="aprow"><div class="apt"><b>' + esc(WEEK[dWeek(a.date)] + ' ' + dShort(a.date).replace(/, \d{4}$/, '')) + '</b><div>' + esc(t12(a.time)) + '</div></div><div style="flex:1;min-width:0"><b>' + esc(apptName(a)) + '</b>' + (a.pid ? ' <span class="tag green">on record</span>' : ' <span class="tag">new patient</span>') + '<div class="pid">' + esc([apptMobile(a), (a.reasons || []).join(', '), a.dent ? 'prefers ' + dentLabel(a.dent) : '', a.notes].filter(Boolean).join(' · ')) + '</div>' +
        (c.length ? '<div class="pid" style="color:#b54708">⚠ Same time as ' + esc(c.map(apptName).join(', ')) + '</div>' : '') + '</div><div class="btnrow"><button class="btn ghost sm" data-act="apEdit" data-id="' + a.id + '">Change</button><button class="btn ghost sm red-t" data-act="apDecline" data-id="' + a.id + '">Decline</button><button class="btn dark sm" data-act="apAccept" data-id="' + a.id + '">Accept</button></div></div>'; }).join('') + '</div>' : '') +
    '<div class="grid2 top-a apg"><div class="card">' + monthGrid(mon, day) + '</div><div class="card"><div class="hrow" style="margin:0 0 10px"><h2 style="margin:0">' + esc(dNice(day)) + (day === today() ? ' <span class="tag green">Today</span>' : '') + '</h2><span class="sp"></span><button class="btn ghost sm" data-act="apStep" data-v="-1">‹</button><button class="btn ghost sm" data-act="apGoDay" data-v="' + today() + '">Today</button><button class="btn ghost sm" data-act="apStep" data-v="1">›</button></div>' +
    (list.length ? list.map(apRow).join('') : '<p class="muted">No appointments on this day.</p>') +
    '<div class="btnrow"><button class="btn ghost sm" data-act="apNew" data-date="' + day + '">＋ Add on ' + esc(dShort(day).replace(/, \d{4}$/, '')) + '</button></div>' +
    (gone.length ? '<div class="rmw"><button class="link" data-act="toggle" data-v="ui.apGone">' + (v('ui.apGone', false) ? '▾' : '▸') + ' ' + gone.length + ' cancelled or declined</button>' + (v('ui.apGone', false) ? gone.map(a => '<div class="rmrow"><div style="flex:1"><s>' + esc(t12(a.time)) + ' · ' + esc(apptName(a)) + '</s> ' + stTag(a) + '</div><button class="btn ghost sm" data-act="apSt" data-id="' + a.id + '" data-v="booked">Restore</button></div>').join('') : '') + '</div>' : '') +
    '</div></div>';
}
function monthGrid(mon, sel) {
  const [y, m] = mon.split('-').map(Number), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), pad = first.getDay(), t = today();
  const counts = {}; S.appts.forEach(a => { if (apptLive(a) && a.date && a.date.slice(0, 7) === mon) counts[a.date] = (counts[a.date] || 0) + 1; });
  const reqDays = new Set(apptReqs().map(a => a.date)), open = bookCfg().days;
  let cells = ''; for (let i = 0; i < pad; i++) cells += '<span></span>';
  for (let d = 1; d <= n; d++) { const ds = mon + '-' + String(d).padStart(2, '0'), c = counts[ds] || 0;
    cells += '<button class="cd' + (ds === sel ? ' on' : '') + (ds === t ? ' td' : '') + (open.indexOf(new Date(ds + 'T00:00:00').getDay()) < 0 ? ' cl' : '') + '" data-act="apGoDay" data-v="' + ds + '"><span>' + d + '</span>' + (c ? '<i' + (reqDays.has(ds) ? ' class="rq"' : '') + '>' + c + '</i>' : '') + '</button>'; }
  return '<div class="hrow" style="margin:0 0 8px"><button class="btn ghost sm" data-act="apMon" data-v="-1">‹</button><h2 style="margin:0;flex:1;text-align:center">' + MONTHS[m - 1] + ' ' + y + '</h2><button class="btn ghost sm" data-act="apMon" data-v="1">›</button></div>' +
    '<div class="calg">' + WEEK.map(w => '<b>' + w[0] + '</b>').join('') + cells + '</div><div class="muted sm" style="margin-top:8px">Numbers show appointments that day. Shaded days are closed.</div>';
}
function apRow(a) {
  const mob = apptMobile(a), c = apptClash(a), p = apptP(a);
  const pill = k => '<button class="pill" data-act="apSt" data-id="' + a.id + '" data-v="' + k + '">' + APPT_ST[k][0] + '</button>', on = v('ui.apMore') === a.id;
  /* The likely next step stays in view; the rest is under More. */
  const next = a.status === 'booked' && a.date > today() ? 'confirmed' : (Q_NEXT[a.status] || [])[0], rest = ['confirmed', 'arrived', 'chair', 'done', 'noshow', 'cancelled'].filter(k => k !== a.status && k !== next);
  const sts = a.status === 'request' ? '' : (next ? pill(next) : '') + '<button class="pill" data-act="apMore" data-id="' + a.id + '" aria-expanded="' + on + '">' + (on ? 'Less ▴' : 'More ▾') + '</button>' + (on ? '<div class="chips xmore" data-k="apm' + a.id + '"><button class="pill" data-act="apEdit" data-id="' + a.id + '">✎ Edit</button>' + rest.map(pill).join('') + '</div>' : '');
  return '<div class="aprow"><div class="apt"><b>' + esc(t12(a.time)) + '</b><div>' + esc(a.dur || 30) + ' min</div></div><div style="flex:1;min-width:0"><b>' + esc(apptName(a)) + '</b> ' + stTag(a) + (a.src === 'online' ? ' <span class="tag">online</span>' : '') +
    '<div class="pid">' + esc([mob, (a.reasons || []).join(', '), hasDent2() ? dentLabel(a.dent) : '', a.notes].filter(Boolean).join(' · ')) + '</div>' +
    (a.remAt ? '<div class="pid" style="color:#067647">✓ Reminded ' + esc(dShort(a.remAt)) + ' ' + esc(tShort(a.remAt)) + (a.remVia ? ' by ' + esc(a.remVia) : '') + '</div>' : '') +
    (c.length ? '<div class="pid" style="color:#b54708">⚠ Overlaps ' + esc(c.map(apptName).join(', ')) + '</div>' : '') +
    '<div class="chips" style="margin-top:6px">' + sts + '</div></div><div class="apb">' + (mob && a.status !== 'request' ? '<button class="btn dark sm" data-act="apRemind" data-id="' + a.id + '">🔔 Remind</button>' : '') +
    (p ? '<button class="btn ghost sm" data-act="openP" data-id="' + p.id + '">Open Patient</button>' : '<button class="btn ghost sm" data-act="apAddP" data-id="' + a.id + '">Add as Patient</button>') + (a.status === 'request' ? '<button class="link sm" data-act="apEdit" data-id="' + a.id + '">Edit</button>' : '') + '</div></div>';
}
function pAppts(p) {
  const list = apptsOf(p.id).reverse(), up = list.filter(a => a.date >= today() && apptLive(a)), past = list.filter(a => !(a.date >= today() && apptLive(a)));
  const row = a => '<tr class="click" data-act="apGoDay" data-v="' + a.date + '"><td class="nw"><b>' + esc(dShort(a.date)) + '</b><div class="pid">' + esc(t12(a.time)) + '</div></td><td>' + esc((a.reasons || []).join(', ') || '—') + '<div class="pid">' + esc([hasDent2() ? dentLabel(a.dent) : '', a.notes].filter(Boolean).join(' · ')) + '</div></td><td class="r">' + stTag(a) + '</td></tr>';
  return '<div class="grid2 top-a"><div class="card"><h2>Upcoming<small>' + up.length + '</small></h2>' + (up.length ? '<table>' + up.reverse().map(row).join('') + '</table>' : '<p class="muted">No upcoming appointment.</p>') + '<div class="btnrow"><button class="btn dark sm" data-act="apNew" data-pid="' + p.id + '">＋ Book Appointment</button></div></div>' +
    '<div class="card"><h2>Past and Cancelled<small>' + past.length + '</small></h2>' + (past.length ? '<table>' + past.map(row).join('') + '</table>' : '<p class="muted">None yet.</p>') + '</div></div>';
}

/* ------------------------------------------------------ appointment form -- */
function timeOpts() { const out = []; for (let t = 6 * 60; t <= 21 * 60; t += 15) { const hm = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); out.push({ v: hm, t: t12(hm) }); } return out; }
function apptForm() {
  const f = F('af'), p = f.pid ? S.patients.get(f.pid) : null, q = String(f.q || '').trim(), hits = !p && q.length >= 2 ? searchPatients(q).slice(0, 6) : [];
  const draft = { id: f.id, date: f.date, time: f.time, dur: f.dur, dent: f.dent }, c = apptClash(draft);
  return '<div class="mbox wide"><h2>' + (f.id ? 'Edit Appointment' : 'New Appointment') + '</h2>' +
    (p ? '<div class="ebox" style="display:flex;align-items:center;gap:10px"><div style="flex:1"><b>' + esc(nameOf(p)) + '</b><div class="pid">' + esc([pno(p), p.mobile].filter(Boolean).join(' · ')) + '</div></div><button class="link sm" data-act="afUnpick">Change</button></div>' :
      fld('Patient', '<div class="in-w" style="position:relative">' + inp('af.q', { ph: '⌕  Search a patient on record…' }) + (hits.length ? '<div class="drop apdrop">' + hits.map(x => '<button data-act="afPick" data-id="' + x.id + '"><b>' + esc(nameOf(x)) + '</b><span>' + esc(pno(x)) + ' · ' + esc(x.mobile || '') + '</span></button>').join('') + '</div>' : '') + '</div>') +
      '<div class="muted sm" style="margin:6px 0 8px">Not on record yet? Type the name and mobile below.</div><div class="row2">' + fld('Name', inp('af.name', { ph: 'e.g. Juan Dela Cruz' })) + fld('Mobile', inp('af.mobile', { mode: 'tel', ph: '09XX XXX XXXX' })) + '</div>') +
    '<div class="row3">' + fld('Date', inp('af.date', { type: 'date' })) + fld('Time', sel('af.time', timeOpts())) + fld('Length', sel('af.dur', [15, 30, 45, 60, 90, 120].map(m => ({ v: String(m), t: m < 60 ? m + ' min' : (m / 60) + ' hr' + (m > 60 ? 's' : '') })))) + '</div>' +
    (hasDent2() ? fld('Dentist', chips('af.dentName', dentOpts().map(o => o.t))) : '') +
    fld('Reason for Visit', msel('af.reasons', txOptions(), { add: 1, ph: 'Choose one or more…', sph: 'Search, e.g. “cleaning”' })) + fld('Notes', inp('af.notes', { ph: 'Optional' })) +
    (c.length ? '<div class="note warn">⚠ Overlaps ' + esc(c.map(a => t12(a.time) + ' ' + apptName(a)).join(', ')) + '. You can still save it.</div>' : '') +
    (f.date && bookCfg().days.indexOf(dWeek(f.date)) < 0 ? '<div class="note">The clinic is usually closed on ' + WEEK_LONG[dWeek(f.date)] + 's.</div>' : '') +
    '<div class="actions">' + (f.id ? '<button class="btn ghost sm red-t" data-act="apSt" data-id="' + f.id + '" data-v="cancelled">Cancel Appointment</button>' : '<span></span>') + '<span><button class="btn ghost sm" data-act="closeM">Close</button> <button class="btn dark sm" data-act="saveAppt">' + (f.id ? 'Save Changes' : 'Save Appointment') + '</button></span></div></div>';
}
function openApptForm(o) {
  const a = o.id ? S.appts.get(o.id) : null;
  S.f.af = a ? { id: a.id, pid: a.pid || '', name: a.name || '', mobile: a.mobile || '', date: a.date, time: a.time || '09:00', dur: String(a.dur || 30), dentName: dentLabel(a.dent || 'admin'), reasons: (a.reasons || []).slice(), notes: a.notes || '' }
    : { pid: o.pid || '', date: o.date || v('ap.day', today()), time: bookCfg().open, dur: String(bookCfg().slot || 30), dentName: dentLabel(S.who === 'dent2' ? 'dent2' : 'admin'), reasons: [] };
  S.modal = { k: 'appt' }; rerender();
}

/* ---------------------------------------------------------- reminders -- */
function msgText(a, kind) {
  const c = S.clinic, when = dNice(a.date) + ' at ' + t12(a.time), dn = hasDent2() && a.dent ? ' with ' + dentLabel(a.dent) : '', hi = 'Hi ' + (apptFirst(a) || 'there') + '! ';
  const call = c.phone ? ' or call ' + c.phone : '';
  if (kind === 'confirm') return hi + c.name + ' has booked your dental appointment on ' + when + dn + '.' + (c.addr ? ' Address: ' + c.addr + '.' : '') + ' Reply' + call + ' if you need to change it. See you!';
  if (kind === 'decline') return hi + 'Sorry, ' + c.name + ' cannot take your appointment on ' + when + '. Please reply' + call + ' so we can find another time' + (c.bookCode && bookCfg().on ? ', or book again at ' + bookLink() : '') + '. Thank you!';
  return hi + 'This is a reminder from ' + c.name + ': your dental appointment is on ' + when + dn + '. Please reply YES to confirm' + call + ' to change it. Thank you!';
}
function remindForm() {
  const m = S.modal, a = S.appts.get(m.id); if (!a) return '';
  const f = F('rm2'); if (f.id !== a.id + m.kind) { f.id = a.id + m.kind; f.text = msgText(a, m.kind); }
  const mob = apptMobile(a), sent = m.kind === 'remind' ? a.remAt : m.kind === 'confirm' ? a.confAt : a.decAt;
  return '<div class="mbox"><h2>' + { remind: 'Send a Reminder', confirm: 'Tell the Patient It Is Booked', decline: 'Tell the Patient' }[m.kind] + '</h2><div class="muted sm">' + esc(apptName(a)) + ' · ' + esc(mob || 'no mobile number') + '</div>' +
    '<textarea class="in" rows="5" data-f="rm2.text" id="i_rm2_text" style="height:auto;padding:10px;margin-top:10px">' + esc(f.text) + '</textarea>' +
    '<div class="remb">' + (mob ? '<a class="btn dark" data-rem="SMS" href="#">💬 SMS</a><a class="btn ghost" data-rem="Viber" href="#">Viber</a><a class="btn ghost" data-rem="WhatsApp" href="#" target="_blank" rel="noopener">WhatsApp</a>' : '') +
    (navigator.share ? '<button class="btn ghost" data-act="remShare">Messenger &amp; More</button>' : '') + '<button class="btn ghost" data-act="remCopy">Copy Text</button></div>' +
    '<p class="muted sm">Sent from your own phone or account, so it costs nothing extra. Viber and Messenger: choose the patient\'s chat, then send.' + (sent ? ' <b style="color:#067647">✓ Marked as sent ' + esc(tShort(sent)) + '.</b>' : '') + '</p>' +
    '<div class="actions"><span></span><button class="btn ghost sm" data-act="closeM">Done</button></div></div>';
}
async function markSent(via) {
  const m = S.modal; if (!m || m.k !== 'remind') return;
  const key = m.kind === 'remind' ? 'remAt' : m.kind === 'confirm' ? 'confAt' : 'decAt', d = {}; d[key] = new Date().toISOString(); d.remVia = via;
  if (m.kind !== 'remind') delete d.remVia;
  try { await commit('appt.set', m.id, d); rerender(); } catch (e) { fail(e); }
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-rem]'); if (!a || !S.modal || S.modal.k !== 'remind') return;
  const ap = S.appts.get(S.modal.id), txt = v('rm2.text'), enc = encodeURIComponent(txt), mob = digits(apptMobile(ap)), via = a.dataset.rem;
  a.href = via === 'SMS' ? 'sms:' + mob + '?&body=' + enc : via === 'Viber' ? 'viber://forward?text=' + enc : 'https://wa.me/' + intlPH(mob) + '?text=' + enc;
  setTimeout(() => markSent(via), 400);
}, true);

/* ------------------------------------------------------------ actions -- */
async function setStatus(id, st) {
  try { await commit('appt.set', id, { status: st }); bookPublishSoon(); S.modal = null; rerender(); toast(APPT_ST[st][0] + '.'); } catch (e) { fail(e); }
}
Object.assign(ACT, {
  apGoDay: el => { setF('ap.day', el.dataset.v); setF('ap.mon', el.dataset.v.slice(0, 7)); if (S.route.v !== 'appts') go({ v: 'appts' }); else rerender(); },
  apStep: el => { const d = addDays(v('ap.day', today()), Number(el.dataset.v)); setF('ap.day', d); setF('ap.mon', d.slice(0, 7)); rerender(); },
  apMon: el => { const [y, m] = v('ap.mon', today().slice(0, 7)).split('-').map(Number), d = new Date(y, m - 1 + Number(el.dataset.v), 1); setF('ap.mon', d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); rerender(); },
  apNew: el => openApptForm({ pid: el.dataset.pid || (S.route.v === 'patient' ? S.route.id : ''), date: el.dataset.date }),
  apEdit: el => openApptForm({ id: el.dataset.id }),
  afPick: el => { const f = F('af'); f.pid = el.dataset.id; f.q = ''; rerender(); },
  afUnpick: () => { const f = F('af'); f.pid = ''; rerender(); },
  apSt: el => setStatus(el.dataset.id, el.dataset.v),
  saveAppt: async () => {
    const f = F('af'), p = f.pid ? S.patients.get(f.pid) : null;
    if (!p && !String(f.name || '').trim()) return bad('Choose a patient, or type the name.', 'af.q', 'af.name');
    if (!f.date) return bad('Choose the date.', 'af.date');
    if (!p && f.mobile && digits(f.mobile).length < 10) return bad('Check the mobile number (11 digits, e.g. 0917 123 4567).', 'af.mobile');
    const dent = (dentOpts().find(o => o.t === f.dentName) || dentOpts()[0]).v;
    const d = { pid: f.pid || '', name: p ? '' : String(f.name).trim(), mobile: p ? '' : String(f.mobile || '').trim(), date: f.date, time: f.time || '09:00', dur: Number(f.dur || 30), dent: dent, reasons: f.reasons || [], notes: String(f.notes || '').trim() };
    const isNew = !f.id, id = f.id || uid(); if (isNew) { d.status = 'booked'; d.src = 'clinic'; }
    try {
      await commit('appt.set', id, d); bookPublishSoon(); S.modal = null; S.f.af = {}; setF('ap.day', d.date); setF('ap.mon', d.date.slice(0, 7)); rerender();
      toast(isNew ? 'Appointment saved.' : 'Saved.', isNew && (p ? p.mobile : d.mobile) ? { label: 'Text the Patient', fn: () => { S.modal = { k: 'remind', id: id, kind: 'confirm' }; rerender(); } } : null);
    } catch (e) { fail(e); }
  },
  apAccept: async el => { try { await commit('appt.set', el.dataset.id, { status: 'booked' }); bookPublishSoon(); S.modal = { k: 'remind', id: el.dataset.id, kind: 'confirm' }; rerender(); } catch (e) { fail(e); } },
  apDecline: async el => { if (!confirm('Decline this booking request?')) return; try { await commit('appt.set', el.dataset.id, { status: 'declined' }); bookPublishSoon(); S.modal = apptMobile(S.appts.get(el.dataset.id)) ? { k: 'remind', id: el.dataset.id, kind: 'decline' } : null; rerender(); } catch (e) { fail(e); } },
  apRemind: el => { S.modal = { k: 'remind', id: el.dataset.id, kind: 'remind' }; rerender(); },
  remShare: async () => { try { await navigator.share({ text: v('rm2.text') }); markSent('Share'); } catch (e) { } },
  remCopy: async () => { try { await navigator.clipboard.writeText(v('rm2.text')); toast('Copied. Paste it in Messenger, Viber or SMS.'); markSent('Copied'); } catch (e) { toast('Copy did not work on this device. Select the text and copy it.'); } },
  apAddP: el => { const a = S.appts.get(el.dataset.id), parts = String(a.name || '').trim().split(/\s+/); S.f.pf = { first: a.first || parts.slice(0, -1).join(' ') || parts[0] || '', last: a.last || (parts.length > 1 ? parts[parts.length - 1] : ''), mobile: a.mobile || '', email: a.email || '' }; S.apLink = a.id; go({ v: 'newpatient' }); S.f.pf = S.f.pf || {}; }
});
const _savePatient0 = ACT.savePatient;
ACT.savePatient = async el => {
  const link = S.apLink, before = S.route.v; await _savePatient0(el);
  if (link && before === 'newpatient' && S.route.v === 'patient') { S.apLink = null; try { await commit('appt.set', link, { pid: S.route.id }); toast('Patient saved and linked to the appointment.'); } catch (e) { } }
};
const _nav0 = ACT.nav; ACT.nav = el => { if (el.dataset.v !== 'newpatient') S.apLink = null; _nav0(el); };
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.f === 'af.q') { clearTimeout(t._rt); t._rt = setTimeout(rerender, 150); } });

/* ========================================================== TOOTH CHART == */
const TOOTH_ST = [
  ['Needs Treatment', [['Caries', '#d92d20', 1], ['Fractured', '#e04f16', 1], ['For Extraction', '#b42318'], ['Retained Root', '#912018'], ['Impacted', '#ca8504'], ['Mobile', '#a15c07'], ['Abscess', '#c01048']]],
  ['Present or Done', [['Filled', '#1570ef', 1], ['Temporary Filling', '#53b1fd', 1], ['Sealant', '#0e9384', 1], ['Crown', '#dc6803'], ['Root Canal Treated', '#7a5af8'], ['Veneer', '#ee46bc'], ['Bridge', '#c11574'], ['Implant', '#344054'], ['Denture', '#667085']]],
  ['Absent', [['Missing', '#98a2b3'], ['Extracted', '#475467'], ['Unerupted', '#84adff']]]
];
const TST = {}; TOOTH_ST.forEach(g => g[1].forEach(x => { TST[x[0]] = { c: x[1], surf: !!x[2], g: g[0] }; }));
const CH_OPTS = [].concat(...TOOTH_ST.map(g => ['#' + g[0]].concat(g[1].map(x => x[0]))));
const ADULT = [[18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28], [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]];
const CHILD = [[55, 54, 53, 52, 51, 61, 62, 63, 64, 65], [85, 84, 83, 82, 81, 71, 72, 73, 74, 75]];
const SURF = [['M', 'Mesial'], ['O', 'Occlusal / Incisal'], ['D', 'Distal'], ['B', 'Buccal / Facial'], ['L', 'Lingual / Palatal']];
function toothName(n) {
  const q = Math.floor(n / 10), u = n % 10, kid = q >= 5, side = (q === 1 || q === 4 || q === 5 || q === 8) ? 'Right' : 'Left', jaw = (q === 1 || q === 2 || q === 5 || q === 6) ? 'Upper' : 'Lower';
  const names = kid ? ['', 'Central Incisor', 'Lateral Incisor', 'Canine', 'First Molar', 'Second Molar'] : ['', 'Central Incisor', 'Lateral Incisor', 'Canine', 'First Premolar', 'Second Premolar', 'First Molar', 'Second Molar', 'Third Molar'];
  return jaw + ' ' + side + ' ' + names[u] + (kid ? ' (baby tooth)' : '');
}
function chartMode(p) { if (p.chartMode) return p.chartMode; const a = ageOf(p.birth); return a === '' ? 'adult' : a < 6 ? 'child' : a < 13 ? 'both' : 'adult'; }
function txOnTooth(p, n) {
  const q = Math.floor(n / 10), up = q === 1 || q === 2 || q === 5 || q === 6;
  return ents('tx', p.id).filter(e => { const t = String(e.tooth || '').split(/,\s*/); return t.indexOf(String(n)) >= 0 || t.indexOf('Full mouth') >= 0 || (up && t.indexOf('Upper') >= 0) || (!up && t.indexOf('Lower') >= 0); }).sort((a, b) => a.date < b.date ? 1 : -1);
}
function txCountOnTooth(p, n) { return ents('tx', p.id).filter(e => String(e.tooth || '').split(/,\s*/).indexOf(String(n)) >= 0).length; }
/** One tooth: 5 surfaces. Upper teeth show buccal on top; teeth on the chart's left (patient's right) have mesial on the right. */
function toothSvg(n, rec, size) {
  const q = Math.floor(n / 10), up = q === 1 || q === 2 || q === 5 || q === 6, rightSide = q === 1 || q === 4 || q === 5 || q === 8;
  const pos = { top: up ? 'B' : 'L', bottom: up ? 'L' : 'B', left: rightSide ? 'D' : 'M', right: rightSide ? 'M' : 'D', mid: 'O' };
  const st = (rec && rec.st) || [], sf = (rec && rec.sf) || [], surfSt = st.filter(s => TST[s] && TST[s].surf), whole = st.filter(s => !(TST[s] && TST[s].surf));
  const prio = ['Caries', 'Fractured', 'Temporary Filling', 'Filled', 'Sealant'];
  const fillFor = code => { if (!surfSt.length) return '#fff'; if (sf.length && sf.indexOf(code) < 0) return '#fff'; const s = surfSt.slice().sort((a, b) => prio.indexOf(a) - prio.indexOf(b))[0]; return (TST[s] || {}).c || '#fff'; };
  const P = { top: '2,2 38,2 27,13 13,13', bottom: '2,38 38,38 27,27 13,27', left: '2,2 13,13 13,27 2,38', right: '38,2 27,13 27,27 38,38', mid: '13,13 27,13 27,27 13,27' };
  const has = k => whole.indexOf(k) >= 0, gone = has('Missing') || has('Extracted') || has('Unerupted');
  let ring = '', mark = '';
  if (has('Crown')) ring = '<rect x="0.8" y="0.8" width="38.4" height="38.4" rx="3" fill="none" stroke="' + TST.Crown.c + '" stroke-width="2.6"/>';
  else if (has('Bridge')) ring = '<rect x="0.8" y="0.8" width="38.4" height="38.4" rx="3" fill="none" stroke="' + TST.Bridge.c + '" stroke-width="2.4" stroke-dasharray="4 2"/>';
  else if (has('Impacted')) ring = '<rect x="0.8" y="0.8" width="38.4" height="38.4" rx="3" fill="none" stroke="' + TST.Impacted.c + '" stroke-width="2.2" stroke-dasharray="2 2"/>';
  if (gone) mark += '<path d="M5 5L35 35M35 5L5 35" stroke="' + TST[has('Missing') ? 'Missing' : has('Extracted') ? 'Extracted' : 'Unerupted'].c + '" stroke-width="3" stroke-linecap="round"/>';
  if (has('For Extraction')) mark += '<path d="M6 6L34 34M34 6L6 34" stroke="' + TST['For Extraction'].c + '" stroke-width="3.2" stroke-linecap="round"/>';
  if (has('Root Canal Treated')) mark += '<path d="M20 4V36" stroke="' + TST['Root Canal Treated'].c + '" stroke-width="3.2" stroke-linecap="round"/>';
  if (has('Implant')) mark += '<text x="20" y="24" font-size="10" font-weight="700" text-anchor="middle" fill="#344054">IMP</text>';
  const dots = whole.filter(k => ['Crown', 'Bridge', 'Impacted', 'Missing', 'Extracted', 'Unerupted', 'For Extraction', 'Root Canal Treated', 'Implant'].indexOf(k) < 0).map(k => (TST[k] || { c: '#667085' }).c);
  return '<svg width="' + (size || 38) + '" height="' + (size || 38) + '" viewBox="-1 -1 42 42" style="opacity:' + (gone ? .55 : 1) + '">' + Object.keys(P).map(k => '<polygon points="' + P[k] + '" fill="' + fillFor(pos[k]) + '" stroke="#98a2b3" stroke-width="1"/>').join('') + ring + mark +
    dots.slice(0, 3).map((c, i) => '<circle cx="' + (8 + i * 8) + '" cy="35" r="3" fill="' + c + '" stroke="#fff" stroke-width="1"/>').join('') + '</svg>';
}
function chartRows(p, mode) { return mode === 'child' ? CHILD : mode === 'both' ? [ADULT[0], CHILD[0], CHILD[1], ADULT[1]] : ADULT; }
/* 0.7.7: each tooth shows its shape (crown and roots) beside the 5-surface box, like a printed odontogram. */
const TOOTH_SHAPES = {
  i: ['M6.6 17 Q7.8 4 10 1.5 Q12.2 4 13.4 17 Z', 'M5.6 17 L14.4 17 L15.6 30.5 Q10 34 4.4 30.5 Z'],
  c: ['M7 17 Q8.4 1 10 0.5 Q11.6 1 13 17 Z', 'M5.2 17 L14.8 17 L15.4 27 Q12.5 31 10 34.5 Q7.5 31 4.6 27 Z'],
  p: ['M6.4 17 Q7.6 4.5 10 2.5 Q12.4 4.5 13.6 17 Z', 'M4.4 17 L15.6 17 L16.2 28 Q15 32.6 12.6 31 Q10 33.4 7.4 31 Q5 32.6 3.8 28 Z'],
  m: ['M3.2 17 Q3.4 6 5.6 3 Q7.6 8 8.8 17 Z M11.2 17 Q12.4 8 14.4 3 Q16.6 6 16.8 17 Z', 'M1.8 17 L18.2 17 L18.8 28 Q17.6 33 14.8 31 Q12.4 33.4 10 31.2 Q7.6 33.4 5.2 31 Q2.4 33 1.2 28 Z']
};
function toothKind(n) { const q = Math.floor(n / 10), d = n % 10, baby = q >= 5; return d <= 2 ? 'i' : d === 3 ? 'c' : baby || d >= 6 ? 'm' : 'p'; }
function toothIcon(n, rec) {
  const k = TOOTH_SHAPES[toothKind(n)], q = Math.floor(n / 10), up = q === 1 || q === 2 || q === 5 || q === 6, baby = n >= 50, st = (rec && rec.st) || [], has = x => st.indexOf(x) >= 0;
  const gone = has('Missing') || has('Extracted'), une = has('Unerupted'), c = x => (TST[x] || {}).c || '#667085';
  let crownF = '#fff', crownS = '#8a94a6', rootF = '#f6f3ec', rootS = '#b3ab9d', extra = '';
  const surf = st.filter(x => TST[x] && TST[x].surf), pr = ['Caries', 'Fractured', 'Temporary Filling', 'Filled', 'Sealant'];
  if (has('Crown')) { crownF = c('Crown') + '38'; crownS = c('Crown'); }
  else if (surf.length) { const top = surf.slice().sort((a, b) => pr.indexOf(a) - pr.indexOf(b))[0]; crownF = c(top) + '30'; crownS = c(top); }
  if (has('Veneer')) crownS = c('Veneer');
  if (has('Root Canal Treated')) extra += '<path d="M10 4V17" stroke="' + c('Root Canal Treated') + '" stroke-width="2.2" stroke-linecap="round"/>';
  if (has('Implant')) { rootF = '#eaecf0'; rootS = '#667085'; extra += '<path d="M6.5 6H13.5M6.5 9.5H13.5M7 13H13" stroke="#667085" stroke-width="1.2" stroke-linecap="round"/>'; }
  if (has('Retained Root')) { crownF = 'none'; crownS = '#d0d5dd'; rootS = c('Retained Root'); }
  if (has('Abscess')) extra += '<circle cx="10" cy="4" r="3.2" fill="' + c('Abscess') + '33" stroke="' + c('Abscess') + '" stroke-width="1"/>';
  const dash = gone ? ' stroke-dasharray="2 1.6"' : '';
  const body = '<path d="' + k[0] + '" fill="' + (gone ? 'none' : rootF) + '" stroke="' + rootS + '" stroke-width=".9"' + dash + '/>' + extra + '<path d="' + k[1] + '" fill="' + (gone ? 'none' : crownF) + '" stroke="' + crownS + '" stroke-width="1.1"' + dash + '/>';
  const inner = '<g transform="translate(0 ' + (une ? 5 : 0) + ')' + (baby ? ' translate(1.5 4) scale(.85)' : '') + '">' + body + '</g>';
  return '<svg class="tico" viewBox="0 0 20 36" style="opacity:' + (gone ? .5 : une ? .6 : 1) + '"><g' + (up ? '' : ' transform="translate(0 36) scale(1 -1)"') + '>' + inner + '</g></svg>';
}
function chartBody(p, print) {
  const mode = chartMode(p), rows = chartRows(p, mode), ch = p.chart || {};
  return '<div class="fdi v2' + (print ? ' pr' : '') + '">' + rows.map((r, i) => { const upper = Math.floor(r[0] / 10) % 4 === 1 || Math.floor(r[0] / 10) % 4 === 2, half = r.length / 2;
    return '<div class="frow' + (r.length < 16 ? ' kid' : '') + (upper ? ' up' : ' lo') + (i === rows.length / 2 - 1 ? ' mid' : '') + '" style="grid-template-columns:repeat(' + half + ',minmax(0,1fr)) 8px repeat(' + half + ',minmax(0,1fr))">' + r.map((n, j) => { const rec = ch[String(n)], tc = print ? 0 : txCountOnTooth(p, n), num = '<span class="tn">' + n + (tc ? '<i>•</i>' : '') + '</span>';
      const inner = upper ? num + toothIcon(n, rec) + toothSvg(n, rec) : toothSvg(n, rec) + toothIcon(n, rec) + num;
      return (j === half ? '<span class="fmid"></span>' : '') + '<' + (print ? 'div' : 'button') + ' class="tth' + (rec ? ' has' : '') + '"' + (print ? '' : ' data-act="tooth" data-v="' + n + '" title="' + esc(toothName(n)) + '"') + '>' + inner + '</' + (print ? 'div' : 'button') + '>'; }).join('') + '</div>'; }).join('') +
    '<div class="tleg"><span>← Patient\'s right</span><span>' + (mode === 'child' ? 'Baby teeth' : mode === 'both' ? 'Mixed teeth' : 'Adult teeth') + '</span><span>Patient\'s left →</span></div></div>';
}
function chartLegend() { return '<div class="cleg">' + TOOTH_ST.map(g => g[1].map(x => '<span><i style="background:' + x[1] + '"></i>' + esc(x[0]) + '</span>').join('')).join('') + '</div>'; }
function findings(p) { const ch = p.chart || {}; return Object.keys(ch).sort((a, b) => { const o = n => { const q = Math.floor(n / 10), u = n % 10; return [0, 1, 2, 4, 3, 5, 6, 8, 7][q] * 10 + (q === 1 || q === 4 || q === 5 || q === 8 ? 10 - u : u); }; return o(+a) - o(+b); }).map(t => Object.assign({ t: t }, ch[t])); }
function pChart(p) {
  const mode = chartMode(p), list = findings(p);
  return '<div class="card"><div class="hrow" style="margin:0 0 10px"><h2 style="margin:0">FDI Tooth Chart</h2><span class="sp"></span>' + [['adult', 'Adult'], ['child', 'Child'], ['both', 'Mixed']].map(m => '<button class="pill' + (mode === m[0] ? ' on' : '') + '" data-act="chMode" data-v="' + m[0] + '">' + m[1] + '</button>').join('') +
    '<button class="btn ghost sm" data-act="chPrint">Print Chart</button></div>' + chartBody(p) + '<div class="muted sm" style="margin-top:8px">Tap a tooth to record its condition. A dot (•) beside a number means treatments were saved for that tooth. Saving a filling, extraction, root canal, crown, sealant or bridge updates the chart by itself.</div>' + chartLegend() + '</div>' +
    '<div class="card"><h2>Findings<small>' + list.length + ' teeth</small></h2>' + (list.length ? '<table><tr><th>Tooth</th><th>Condition</th><th class="hide-m">Surfaces</th><th class="hide-m">Updated</th></tr>' + list.map(r => '<tr class="click" data-act="tooth" data-v="' + r.t + '"><td class="nw"><b>' + r.t + '</b><div class="pid">' + esc(toothName(+r.t)) + '</div></td><td>' + (r.st || []).map(s => '<span class="tag" style="background:' + ((TST[s] || {}).c || '#667085') + '1f;color:' + ((TST[s] || {}).c || '#344054') + '">' + esc(s) + '</span>').join(' ') + (r.n ? '<div class="pid">' + esc(r.n) + '</div>' : '') + '</td><td class="hide-m">' + esc((r.sf || []).join(', ')) + '</td><td class="hide-m nw">' + esc(dShort(r.at)) + '<div class="pid">' + esc(whoName(r.by)) + '</div></td></tr>').join('') + '</table>' : '<p class="muted">No findings yet. Tap a tooth above to start.</p>') + '</div>';
}
function toothForm() {
  const p = S.patients.get(S.route.id), n = S.modal.t, f = F('th'), hist = txOnTooth(p, n);
  const anySurf = (f.st || []).some(s => TST[s] && TST[s].surf);
  return '<div class="mbox wide"><div style="display:flex;gap:14px;align-items:center"><div class="tbig">' + toothIcon(n, { st: f.st }).replace('class="tico"', 'class="tico" width="32" height="58"') + toothSvg(n, { st: f.st, sf: f.sf }, 58) + '</div><div><h2 style="margin:0">Tooth ' + n + '</h2><div class="muted sm">' + esc(toothName(n)) + ' · ' + esc(nameOf(p)) + '</div></div></div>' +
    fld('Condition', msel('th.st', CH_OPTS, { add: 1, ph: 'Healthy · choose a condition…', sph: 'Search, e.g. “caries”' })) +
    (anySurf ? fld('Surfaces <span class="muted">(leave blank for the whole tooth)</span>', '<div class="chips">' + SURF.map(s => '<button type="button" class="pill' + ((f.sf || []).indexOf(s[0]) >= 0 ? ' on' : '') + '" data-chip="th.sf" data-multi="1" data-v="' + s[0] + '">' + s[0] + ' · ' + s[1] + '</button>').join('') + '</div>') : '') +
    fld('Note', inp('th.n', { ph: 'Optional, e.g. “sensitive to cold”' })) +
    '<label>Treatments on This Tooth</label>' + (hist.length ? '<div class="thist">' + hist.slice(0, 8).map(e => '<div><b>' + esc(dShort(e.date)) + '</b> · ' + esc((e.treatments || []).join(', ')) + (e.surface ? ' · ' + esc(e.surface) : '') + '</div>').join('') + '</div>' : '<p class="muted sm">None yet.</p>') +
    '<div class="actions"><button class="btn ghost sm" data-act="thTx">＋ Add Treatment for Tooth ' + n + '</button><span><button class="btn ghost sm" data-act="closeM">Cancel</button> <button class="btn dark sm" data-act="thSave">Save Tooth</button></span></div></div>';
}
/** Treatments that change what the chart shows. */
const TX_CHART = { 'Composite Restoration (Filling)': ['Filled', ['Caries', 'Fractured', 'Temporary Filling']], 'Temporary Filling': ['Temporary Filling', ['Caries']], 'Tooth Extraction': ['Extracted', '*'], 'Surgical Extraction / Odontectomy': ['Extracted', '*'],
  'Root Canal Treatment': ['Root Canal Treated', ['Abscess']], 'Pulpectomy': ['Root Canal Treated', ['Abscess', 'Caries']], 'Amalgam Restoration': ['Filled', ['Caries', 'Fractured', 'Temporary Filling']], 'Glass Ionomer (GIC) Restoration': ['Filled', ['Caries', 'Fractured', 'Temporary Filling']], 'Jacket Crown': ['Crown', ['Fractured', 'Caries']], 'Pit & Fissure Sealant': ['Sealant', []], 'Fixed Bridge': ['Bridge', []], 'Veneers': ['Veneer', []] };
function surfOf(s) { const out = []; String(s || '').toUpperCase().split('').forEach(c => { const k = c === 'I' ? 'O' : c === 'F' ? 'B' : c === 'P' ? 'L' : c; if ('MODBL'.indexOf(k) >= 0 && out.indexOf(k) < 0) out.push(k); }); return out; }
async function chartFromTx(data) {
  const p = S.patients.get(data.pid); if (!p) return;
  const teeth = String(data.tooth || '').split(/,\s*/).filter(t => /^\d{2}$/.test(t)), rules = (data.treatments || []).map(t => TX_CHART[t]).filter(Boolean);
  if (!teeth.length || !rules.length) return;
  const list = teeth.map(t => {
    const rec = (p.chart || {})[t] || { st: [], sf: [], n: '' }; let st = (rec.st || []).slice(), sf = (rec.sf || []).slice();
    rules.forEach(([add, rm]) => { if (rm === '*') st = []; else st = st.filter(x => rm.indexOf(x) < 0); if (st.indexOf(add) < 0) st.push(add); if (TST[add] && TST[add].surf) { const s2 = surfOf(data.surface); if (s2.length) sf = Array.from(new Set(sf.concat(s2))); } });
    return { type: 'chart.set', eid: p.id, data: { t: t, st: st, sf: st.some(x => TST[x] && TST[x].surf) ? sf : [], n: rec.n || '' } };
  });
  try { await commitMany(list); } catch (e) { }
}
function chartDoc(p) {
  const list = findings(p);
  return '<div class="doc a4">' + docHead() + '<div class="ti" style="font-size:20px;letter-spacing:4px">DENTAL CHART</div><div class="nb">FDI NOTATION · AS OF ' + esc(dLong(today()).toUpperCase()) + '</div>' +
    '<p style="margin:16px 0 10px"><b>' + esc(fullName(p)) + '</b> · ' + esc(pno(p)) + (p.birth ? ' · ' + ageOf(p.birth) + ' yrs' : '') + '</p>' + chartBody(p, true) + chartLegend() +
    (list.length ? '<table class="t" style="margin-top:14px"><tr><th>TOOTH</th><th>CONDITION</th><th>SURFACES</th><th>NOTE</th></tr>' + list.map(r => '<tr><td><b>' + r.t + '</b> <span style="color:#667085">' + esc(toothName(+r.t)) + '</span></td><td>' + esc((r.st || []).join(', ')) + '</td><td>' + esc((r.sf || []).join(', ')) + '</td><td>' + esc(r.n || '') + '</td></tr>').join('') + '</table>' : '<p style="color:#667085">No findings recorded.</p>') +
    '<div style="display:flex;justify-content:flex-end;margin-top:30px">' + sigBlock() + '</div><div class="ft"><span>' + list.length + ' teeth with findings</span><span>Issued through DenVoyage</span></div></div>';
}
Object.assign(ACT, {
  tooth: el => { const p = S.patients.get(S.route.id), n = Number(el.dataset.v), rec = (p.chart || {})[String(n)] || {}; S.f.th = { st: (rec.st || []).slice(), sf: (rec.sf || []).slice(), n: rec.n || '' }; S.modal = { k: 'tooth', t: n }; rerender(); },
  thSave: async () => { const f = F('th'), n = S.modal.t, st = f.st || []; try { await commit('chart.set', S.route.id, { t: String(n), st: st, sf: st.some(x => TST[x] && TST[x].surf) ? (f.sf || []) : [], n: String(f.n || '').trim() }); S.modal = null; rerender(); toast('Tooth ' + n + ' saved.'); } catch (e) { fail(e); } },
  thTx: () => { const n = S.modal.t; S.modal = null; S.f.tx = { date: today(), teeth: [String(n)] }; S.route.tab = 'tx'; rerender(); window.scrollTo(0, 0); },
  chMode: async el => { try { await commit('chart.set', S.route.id, { mode: el.dataset.v }); rerender(); } catch (e) { fail(e); } },
  chPrint: () => { const p = S.patients.get(S.route.id); DOC_DENT = S.who === 'dent2' ? 'dent2' : ''; showDoc(() => chartDoc(p), 'Dental Chart · ' + nameOf(p), 'A4'); }
});

/* ======================================================= TEAM & SIGNING == */
function docDent() { if (!hasDent2()) return 'admin'; const x = v('ui.signer'); return x === 'dent2' || x === 'admin' ? x : (S.who === 'dent2' ? 'dent2' : 'admin'); }
function signerPick() { if (!hasDent2()) return ''; return fld('Issued in the Name of', sel('ui.signer', dentOpts(), { def: docDent() })); }
function sAsst() {
  const f = F('sa'), d2 = S.dentist.d2 || {}, stu = isStudentPlan();
  if (!f._init) Object.assign(f, { _init: 1, aname: S.staff.asstName, a2name: S.staff.asst2Name || '', lockMin: String(S.staff.lockMin || 0) });
  const g = F('d2'); if (!g._init) Object.assign(g, { _init: 1, name: d2.name || '', printed: d2.printed || '', prc: d2.prc || '', prcUntil: d2.prcUntil || '', ptr: d2.ptr || '' });
  const sig = d2.sigId ? S.imgs[d2.sigId] : '', pinF = (path) => inp(path, { type: 'password', mode: 'numeric', max: 4, ph: '4 digits' });
  if (stu) return '<div class="grid2 top-a"><div class="card"><h2>Student Account <span class="tag">1 Student</span></h2><p class="muted">The student version is for one dental student, without staff or a second dentist. Upgrade to a clinic (Settings ▸ Account) to add 2 dentists and 2 staff.</p></div>' + pinCards(f) + '</div>';
  return '<div class="grid2 top-a"><div><div class="card"><h2>Dentist 2 <span class="tag">Signs documents</span></h2><div class="row2">' + fld('Name Shown in the App', inp('d2.name', { ph: 'e.g. Dr. Ana Reyes' })) + fld('Name Printed on Documents', inp('d2.printed')) + '</div><div class="row3">' + fld('PRC No.', inp('d2.prc')) + fld('Valid Until', inp('d2.prcUntil', { type: 'date' })) + fld('PTR No.', inp('d2.ptr')) + '</div>' +
    (g.sigEdit || !d2.sigId ? sigEditor('d2') : '<label>Signature</label><div class="sigbox done"><img src="' + (sig || '') + '"></div><div class="row-between"><span class="muted sm">Quality checked and cleaned</span><button class="btn ghost sm" data-act="d2SigEdit">Replace Signature</button></div>') +
    fld((S.staff.dent2Pin ? 'New PIN <span class="muted">(leave blank to keep)</span>' : 'PIN'), pinF('d2.pin')) +
    '<div class="btnrow"><button class="btn dark sm" data-act="saveD2">Save Dentist 2</button>' + (d2.name ? '<button class="btn ghost sm red-t" data-act="rmD2">Remove</button>' : '') + '</div><p class="muted sm">Dentist 2 can do everything Dentist 1 does except Clinic Settings, the plan and moving or importing records.</p></div>' +
    '<div class="card"><h2>Staff <span class="tag">Up to 2</span></h2><div class="row2">' + fld('Staff 1 Name', inp('sa.aname', { ph: 'Optional' })) + fld('Staff 1 New PIN <span class="muted">(blank keeps it)</span>', pinF('sa.spin')) + '</div><div class="row2">' + fld('Staff 2 Name', inp('sa.a2name', { ph: 'Optional' })) + fld((S.staff.asst2Pin ? 'Staff 2 New PIN <span class="muted">(blank keeps it)</span>' : 'Staff 2 PIN'), pinF('sa.s2pin')) + '</div>' +
    '<label>What staff can do</label>' + permRows('saPerms') + '<div class="btnrow"><button class="btn dark sm" data-act="saveAsst">Save Staff</button>' + (S.staff.asst2Name ? '<button class="btn ghost sm red-t" data-act="rmA2">Remove Staff 2</button>' : '') + '</div></div></div>' + pinCards(f) + '</div>' +
    '<p class="muted sm">Everyone uses this clinic\'s Google account, so these switches are enforced by DenVoyage, not by Google. Keep the Google password with Dentist 1.</p>';
}
function pinCards() {
  return '<div><div class="card"><h2>Dentist 1 PIN</h2><p class="muted sm">Needed to open Dentist 1, merge patients and remove a patient record.</p><div class="row2">' + fld('Current PIN', inp('sa.old', { type: 'password', mode: 'numeric', max: 4 })) + fld('New PIN', inp('sa.new', { type: 'password', mode: 'numeric', max: 4 })) + '</div><div class="btnrow"><button class="btn ghost sm" data-act="saveAdminPin">Change PIN</button></div></div>' +
    '<div class="card"><h2>Screen Lock</h2><p class="muted sm">Asks who is using the device again after no activity. Data stays on the device.</p>' + sel('sa.lockMin', [{ v: '0', t: 'Off' }, { v: '5', t: 'After 5 minutes' }, { v: '10', t: 'After 10 minutes' }, { v: '15', t: 'After 15 minutes' }, { v: '30', t: 'After 30 minutes' }]) + '<div class="btnrow"><button class="btn ghost sm" data-act="saveLock">Save Screen Lock</button></div></div>' +
    '<div class="card"><h2>Who Did What</h2><p class="muted sm">Every save is labelled with the person who made it, so you can see who encoded each entry.</p></div></div>';
}
async function pinFree(h, except) { return !Object.keys(PIN_KEY).some(k => k !== except && S.staff[PIN_KEY[k]] && S.staff[PIN_KEY[k]] === h); }
Object.assign(ACT, {
  d2SigEdit: () => { setF('d2.sigEdit', true); rerender(); },
  saveD2: async () => {
    const g = F('d2'), d2 = Object.assign({}, S.dentist.d2 || {});
    if (!String(g.name || '').trim() || !String(g.printed || '').trim()) return bad('Type Dentist 2\'s name as shown and as printed.', ...['name', 'printed'].filter(k => !String(g[k] || '').trim()).map(k => 'd2.' + k));
    if (!g.sig && !d2.sigId) return toast('Add Dentist 2\'s signature, then tap Use This.');
    const st = {};
    if (g.pin) { if (!/^\d{4}$/.test(g.pin)) return toast('The PIN is 4 digits.'); const h = await pinHash(g.pin); if (!(await pinFree(h, 'dent2'))) return toast('Use a PIN no one else in the clinic uses.'); st.dent2Pin = h; }
    else if (!S.staff.dent2Pin) return bad('Set a 4-digit PIN for Dentist 2.', 'd2.pin');
    try {
      Object.assign(d2, { name: g.name.trim(), printed: g.printed.trim(), prc: g.prc || '', prcUntil: g.prcUntil || '', ptr: g.ptr || '' });
      if (g.sig) d2.sigId = await putImg('Dentist 2 signature.png', g.sig);
      await commit('dentist.set', 'dentist', { d2: d2 }, { force: true }); if (st.dent2Pin) await commit('staff.set', 'staff', st, { force: true });
      S.f.d2 = {}; rerender(); toast('Dentist 2 saved.');
    } catch (e) { fail(e); }
  },
  rmD2: async () => { if (!confirm('Remove Dentist 2? Documents already issued keep their name and signature.')) return; try { await commit('dentist.set', 'dentist', { d2: Object.assign({}, S.dentist.d2, { name: '' }) }, { force: true }); await commit('staff.set', 'staff', { dent2Pin: '' }, { force: true }); S.f.d2 = {}; rerender(); } catch (e) { fail(e); } },
  rmA2: async () => { if (!confirm('Remove Staff 2?')) return; try { await commit('staff.set', 'staff', { asst2Name: '', asst2Pin: '' }, { force: true }); S.f.sa = {}; rerender(); } catch (e) { fail(e); } },
  saveAsst: async () => {
    const f = F('sa'), pp = F('saPerms'); if (!String(f.aname || '').trim()) return bad('Type Staff 1\'s name.', 'sa.aname');
    const d = { asstName: f.aname.trim(), asst2Name: String(f.a2name || '').trim(), perms: { billing: !!pp.billing, pay: !!pp.pay, receipts: !!pp.receipts, certs: !!pp.certs, rx: !!pp.rx } };
    if (f.spin) { if (!/^\d{4}$/.test(f.spin)) return toast('The PIN is 4 digits.'); const h = await pinHash(f.spin); if (!(await pinFree(h, 'asst'))) return toast('Use a PIN no one else in the clinic uses.'); d.asstPin = h; }
    if (f.s2pin) { if (!/^\d{4}$/.test(f.s2pin)) return toast('The PIN is 4 digits.'); const h = await pinHash(f.s2pin); if (!(await pinFree(h, 'asst2')) || h === d.asstPin) return toast('Use a PIN no one else in the clinic uses.'); d.asst2Pin = h; }
    if (d.asst2Name && !d.asst2Pin && !S.staff.asst2Pin) return bad('Set a 4-digit PIN for Staff 2.', 'sa.s2pin');
    if (!d.asst2Name) d.asst2Pin = '';
    try { await commit('staff.set', 'staff', d, { force: true }); f.spin = ''; f.s2pin = ''; rerender(); toast('Staff saved.'); } catch (e) { fail(e); }
  },
  saveAdminPin: async () => {
    const f = F('sa'); if (!(await checkPin('admin', f.old || ''))) return bad('The current PIN is wrong.', 'sa.old');
    if (!/^\d{4}$/.test(f.new || '')) return bad('The new PIN is 4 digits.', 'sa.new');
    const h = await pinHash(f.new); if (!(await pinFree(h, 'admin'))) return toast('Use a PIN no one else in the clinic uses.');
    try { await commit('staff.set', 'staff', { adminPin: h }, { force: true }); f.old = ''; f.new = ''; rerender(); toast('PIN changed.'); } catch (e) { fail(e); }
  }
});

/* ====================================================== ONLINE BOOKING == */
function bookLink() { return location.origin + location.pathname.replace(/[^/]*$/, '') + 'book.html?c=' + (S.clinic.bookCode || ''); }
function sBook() {
  const f = F('bk'), c = bookCfg(); if (!f._init) Object.assign(f, { _init: 1, on: c.on, days: c.days.map(String), open: c.open, close: c.close, lunch: c.lunch, lunchEnd: c.lunchEnd, slot: String(c.slot), ahead: String(c.ahead), note: c.note, pickDent: c.pickDent });
  const link = S.clinic.bookCode ? bookLink() : '';
  return '<div class="grid2 top-a"><div class="card"><h2>Online Booking</h2><div class="swrow"><div><b>Take bookings online</b><small>Patients choose a free time on your booking page. You accept or decline each request.</small></div>' + sw('bk.on', f.on) + '</div>' +
    fld('Open Days', '<div class="chips">' + WEEK.map((w, i) => '<button type="button" class="pill' + (f.days.indexOf(String(i)) >= 0 ? ' on' : '') + '" data-chip="bk.days" data-multi="1" data-v="' + i + '">' + w + '</button>').join('') + '</div>') +
    '<div class="row2">' + fld('Opens', sel('bk.open', timeOpts())) + fld('Closes', sel('bk.close', timeOpts())) + '</div><div class="row2">' + fld('Lunch Break From', sel('bk.lunch', [{ v: '', t: 'No break' }].concat(timeOpts()))) + fld('Until', sel('bk.lunchEnd', timeOpts())) + '</div>' +
    '<div class="row2">' + fld('Each Booking', sel('bk.slot', [15, 20, 30, 45, 60].map(m => ({ v: String(m), t: m + ' minutes' })))) + fld('Book Up To', sel('bk.ahead', [7, 14, 30, 60, 90].map(d => ({ v: String(d), t: d + ' days ahead' })))) + '</div>' +
    (hasDent2() ? '<div class="swrow"><div><b>Let patients choose the dentist</b><small>Otherwise any free dentist</small></div>' + sw('bk.pickDent', f.pickDent) + '</div>' : '') +
    fld('Note to Patients', inp('bk.note', { ph: 'e.g. Please arrive 10 minutes early.' })) + '<div class="btnrow"><button class="btn dark sm" data-act="saveBook">Save Online Booking</button></div>' +
    '<p class="muted sm">Requests pass through DenVoyage only until this app picks them up (every few minutes while it is open), then they are deleted from DenVoyage. Only free and busy times are shown to patients, never names.</p></div>' +
    '<div class="card"><h2>Your Booking Link</h2>' + (link ? '<div class="ebox" style="word-break:break-all"><b>' + esc(link) + '</b></div><div class="btnrow"><button class="btn dark sm" data-act="bkCopy">Copy Link</button>' + (navigator.share ? '<button class="btn ghost sm" data-act="bkShare">Share</button>' : '') + '<a class="btn ghost sm" href="' + esc(link) + '" target="_blank" rel="noopener">Open</a><button class="btn ghost sm" data-act="bkPoster">Print QR Poster</button></div>' +
      '<div class="qrbox" id="bkqr" style="margin-top:12px"></div><p class="muted sm">Put the link on your Facebook page and Google Maps listing, or print the QR for your counter.' + (c.on ? '' : ' <b>Booking is off</b>: the link shows that the clinic is not taking online bookings.') + '</p>' : '<p class="muted">Save Online Booking to get your clinic\'s link and QR code.</p>') + '</div></div>';
}
Object.assign(ACT, {
  saveBook: async () => {
    const f = F('bk'), days = (f.days || []).map(Number).sort();
    if (f.on && !days.length) return toast('Choose at least one open day.');
    if (hmMin(f.close) <= hmMin(f.open)) return toast('Closing time must be after opening time.');
    const book = { on: !!f.on, days: days, open: f.open, close: f.close, lunch: f.lunch || '', lunchEnd: f.lunchEnd || '', slot: Number(f.slot) || 30, ahead: Number(f.ahead) || 30, note: String(f.note || '').trim().slice(0, 300), pickDent: !!f.pickDent, reg: !!bookCfg().reg };
    try { await commit('clinic.set', 'clinic', { book: book }, { force: true }); toast('Saved. Getting your booking link…'); const ok = await bookPublish(true); rerender(); toast(ok ? 'Online booking ' + (book.on ? 'is on.' : 'is off.') : 'Saved on this device. The link appears once DenVoyage is reached.'); } catch (e) { fail(e); }
  },
  bkCopy: async () => { try { await navigator.clipboard.writeText(bookLink()); toast('Link copied.'); } catch (e) { toast('Copy did not work. Select the link and copy it.'); } },
  bkShare: async () => { try { await navigator.share({ title: S.clinic.name, text: 'Book your dental appointment at ' + S.clinic.name + ':', url: bookLink() }); } catch (e) { } },
  bkPoster: async () => { const svg = await qrSvg(bookLink(), 300); showDoc(() => '<div class="doc a4" style="text-align:center">' + docHead() + '<div style="font-size:30px;font-weight:600;margin-top:40px">Book Your Dental Appointment</div><div style="font-size:15px;color:#475467;margin:8px 0 26px">Scan with your phone camera</div><div style="display:inline-block;padding:16px;border:3px solid var(--brand);border-radius:18px">' + svg + '</div><div style="margin-top:22px;font-size:13px;word-break:break-all">' + esc(bookLink()) + '</div><div style="margin-top:8px;color:#667085;font-size:12px">' + esc(S.clinic.phone ? 'Or call ' + S.clinic.phone : '') + '</div></div>', 'Booking QR Poster', 'A4'); }
});
let bookT = null, bookBusy = false;
function bookPublishSoon() { clearTimeout(bookT); bookT = setTimeout(() => bookPublish(false), 4000); }
async function bookPublish(force) {
  if (!CFG.BILLING_URL || !tokenOk() || !S.clinic.name || !S.clinic.book || !isOwnerDevice() || isStudentPlan()) return false;
  const c = bookCfg(), end = addDays(today(), c.ahead + 1);
  const busy = Array.from(S.appts.values()).filter(a => apptLive(a) && a.date >= today() && a.date <= end && a.time && a.status !== 'done' && a.status !== 'noshow').map(a => ({ d: a.date, t: a.time, m: Number(a.dur || 30), k: a.dent || '' })).slice(0, 1500);
  const info = { name: S.clinic.name, addr: S.clinic.addr || '', phone: S.clinic.phone || '', brand: S.clinic.brand || '#0f766e', initials: S.clinic.initials || initials(S.clinic.name), cfg: c, dentists: hasDent2() && c.pickDent ? dentOpts().map(o => ({ k: o.v, n: o.t })) : [] };
  const sig = JSON.stringify([info, busy]); if (!force && sig === S.meta.bookSig) return true;
  try { const j = await billingCall('book.publish', { info: info, busy: busy }); S.meta.bookSig = sig; await saveMeta(); if (j.code && j.code !== S.clinic.bookCode) await commit('clinic.set', 'clinic', { bookCode: j.code }, { force: true }); return true; } catch (e) { return false; }
}
function isOwnerDevice() { return !!(S.meta && S.meta.fileId); }
async function bookPull() {
  if (bookBusy || isStudentPlan() || !CFG.BILLING_URL || !tokenOk() || !S.clinic.bookCode || !canWrite() || S.offline || !navigator.onLine) return;
  bookBusy = true;
  try {
    const j = await billingCall('book.pull'), items = j.items || [], regs = items.filter(r => r.b && r.b.kind === 'reg');
    if (regs.length && typeof preregTake === 'function') await preregTake(regs);
    const fresh = items.filter(r => !(r.b && r.b.kind === 'reg') && !S.appts.has('ob' + r.id));
    if (fresh.length) {
      await commitMany(fresh.map(r => { const b = r.b || {}, mob = digits(b.mobile).slice(-10), match = mob.length === 10 ? livePatients().find(p => digits(p.mobile).slice(-10) === mob && fold(p.last) === fold(b.last)) : null;
        return { type: 'appt.set', eid: 'ob' + r.id, data: { fromServer: true, status: 'request', src: 'online', pid: match ? match.id : '', name: [b.first, b.last].filter(Boolean).join(' '), first: b.first || '', last: b.last || '', mobile: b.mobile || '', email: b.email || '', date: b.date, time: b.time, dur: Number(b.dur) || bookCfg().slot, dent: b.dent || '', reasons: b.reasons || [], notes: b.note || '', reqAt: r.at } }; }));
      toast('🌐 ' + fresh.length + ' new online booking request' + (fresh.length === 1 ? '' : 's') + '.', { label: 'View', fn: () => go({ v: 'appts' }) }); rerender();
    }
    if (items.length) await billingCall('book.ack', { ids: items.map(r => r.id) });
  } catch (e) { }
  bookBusy = false;
}
setInterval(() => { if (document.visibilityState === 'visible' && S.ready && S.who) { bookPull(); bookPublish(false); } }, 180000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.ready && S.who) setTimeout(bookPull, 1500); });
const _onData0 = onDataChanged; onDataChanged = function () { bookPublishSoon(); _onData0(); };
const _pinKey0 = ACT.pinKey; ACT.pinKey = async el => { await _pinKey0(el); if (S.who) setTimeout(() => { bookPull(); bookPublish(false); }, 2000); };

/* ------------------------------------------------------- modal + paint -- */
const _modal0 = modalHtml;
modalHtml = function () { const m = S.modal; if (m.k === 'appt') return apptForm(); if (m.k === 'remind') return remindForm(); if (m.k === 'tooth') return toothForm(); return _modal0(); };
const _after0 = afterRender;
afterRender = function () { _after0(); const b = document.getElementById('bkqr'); if (b && !b.innerHTML && S.clinic.bookCode) qrSvg(bookLink(), 180).then(s => { b.innerHTML = s; }).catch(() => { }); };
const _showDoc1 = showDoc;
showDoc = async function (html, title, size) { const s2 = (S.dentist.d2 || {}).sigId; if (s2) await imgUrl(s2); return _showDoc1(html, title, size); };

/* ------------------------------------------------------- student hooks -- */
if (typeof chartMarksFrom === 'function') {
  const CH_ABBR = { Caries: 'C', Fractured: 'Fx', 'For Extraction': 'For X', 'Retained Root': 'RR', Impacted: 'Imp', Mobile: 'Mob', Abscess: 'Ab', Filled: 'Co', 'Temporary Filling': 'Tf', Sealant: 'S', Crown: 'Cr', 'Root Canal Treated': 'RCT', Veneer: 'V', Bridge: 'Br', Implant: 'I', Denture: 'D', Missing: 'M', Extracted: 'X', Unerupted: 'Un' };
  const _cmf = chartMarksFrom;
  chartMarksFrom = function (pid) {
    const p = S.patients.get(pid), base = _cmf(pid), have = new Set(base ? base.split(', ').map(x => x.split(' ')[0]) : []), ch = (p && p.chart) || {};
    const more = Object.keys(ch).filter(t => !have.has(t)).sort().map(t => t + ' ' + (ch[t].st || []).map(x => CH_ABBR[x] || x).join('/') + ((ch[t].sf || []).length ? ' (' + ch[t].sf.join('') + ')' : ''));
    return [base].concat(more).filter(Boolean).join(', ');
  };
}
