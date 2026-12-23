/* DenVoyage 0.7.11 · motion.js
   Small answers to a tap: a check on Save, a shake on what is missing, rows that open in place,
   a fade between screens, and the student "goal reached" sparkle. Every animation is under 300 ms,
   and all of them switch off when the phone or computer is set to reduce motion. */
'use strict';
const MO = { ok: '', okT: 0, bad: new Set(), goal: new Map(), hold: false, plY: 0 };
function moCalm() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
function moPlay(el, frames, ms) { if (el && el.animate && !moCalm()) return el.animate(frames, { duration: ms, easing: 'ease-out' }); return null; }

/* data-mo marks ("ok" on a saved button, "bad" on a field) belong to this file; redraws leave them alone (see morphNode). */
function moField(path) {
  const el = document.querySelector('#modal [data-f="' + path + '"],#modal [data-date="' + path + '"],#modal [data-ms="' + path + '"],#modal [data-chip="' + path + '"]') ||
    document.querySelector('[data-date="' + path + '"],[data-ms="' + path + '"],[data-chip="' + path + '"],[data-f="' + path + '"]');
  return el ? el.closest('.fld') || el.parentNode : null;
}
function moSync() {
  const want = new Map();
  if (MO.ok) document.querySelectorAll('#app .btn[data-act^="save"]').forEach(b => { if (b.dataset.act + '|' + (b.dataset.then || '') === MO.ok) want.set(b, 'ok'); });
  MO.bad.forEach(p => { const f = moField(p); if (f) want.set(f, 'bad'); });
  document.querySelectorAll('[data-mo]').forEach(e => { if (want.get(e) !== e.getAttribute('data-mo')) e.removeAttribute('data-mo'); });
  want.forEach((k, e) => { if (e.getAttribute('data-mo') !== k) e.setAttribute('data-mo', k); });
}

/* 1. The Save button turns into a check. With hold, wait a moment before leaving the screen so the check is seen. */
function savedOk(act, then, hold) {
  MO.bad.clear(); MO.ok = act + '|' + (then || ''); moSync();
  clearTimeout(MO.okT); MO.okT = setTimeout(() => { MO.ok = ''; moSync(); }, 1000);
  if (!hold) return Promise.resolve();
  MO.hold = true; return new Promise(r => setTimeout(() => { MO.hold = false; r(); }, 380));
}
document.addEventListener('click', e => { if (MO.hold) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

/* 2. Missing or wrong: say what, mark the field red until it is changed, bring it into view and shake it. */
function shake(el) { moPlay(el, [0, -7, 7, -5, 5, 0].map(x => ({ transform: 'translateX(' + x + 'px)' })), 280); }
function bad(msg, ...paths) {
  if (msg) toast(msg);
  MO.bad = new Set(paths); moSync();
  const els = paths.map(moField).filter(Boolean);
  if (els.length) { const r = els[0].getBoundingClientRect(); if (r.top < 70 || r.bottom > window.innerHeight - 80) els[0].scrollIntoView({ block: 'center', behavior: 'instant' }); }
  els.forEach(shake);
}
function moClear(path) { if (path && MO.bad.delete(path)) moSync(); }
document.addEventListener('input', e => { const d = e.target.dataset || {}; moClear(d.f || d.date); });
document.addEventListener('change', e => { const d = e.target.dataset || {}; moClear(d.f || d.date); }, true);
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-chip],[data-act="msTog"],[data-act="msAdd"]'); if (t) moClear(t.dataset.chip || t.dataset.v); });

/* 3. Student requirements: the bar fills, and sparkles when a case type is complete. */
function sparkle() { return '<span class="spk" aria-hidden="true">' + [[-22, -14], [-8, -22], [8, -20], [20, -10], [22, 6], [9, 17], [-7, 18], [-20, 8]].map(p => '<i style="--x:' + p[0] + 'px;--y:' + p[1] + 'px"></i>').join('') + '</span>'; }
function goalMark() { return isStudentPlan() ? reqCounts() : null; }
function goalText(before) {
  if (!before) return '';
  const pct = (d, n) => Math.min(100, Math.round(d / n * 100));
  const up = reqCounts().map(r => ({ r: r, was: (before.find(b => b.id === r.id) || { done: 0 }).done })).filter(x => x.r.need > 0 && x.r.done > x.was && x.was < x.r.need);
  if (!up.length) return '';
  up.forEach(x => { if (x.r.done >= x.r.need) MO.goal.set(x.r.id, pct(x.was, x.r.need)); });
  const x = up.find(u => u.r.done >= u.r.need) || up[0], full = x.r.done >= x.r.need;
  return (full ? '<b>' + esc(x.r.name) + ' complete!</b> ' + x.r.done + ' of ' + x.r.need : 'Treatment saved. ' + esc(x.r.name) + ': ' + x.r.done + ' of ' + x.r.need) +
    '<span class="gbar"><span class="gtrack"><i style="--from:' + pct(x.was, x.r.need) / 100 + ';--to:' + pct(x.r.done, x.r.need) / 100 + '"></i></span>' + (full ? sparkle() : '') + '</span>';
}

/* 4. A row opens in place. One open row per list. */
function xrOpen(k, id) { return F('xr')[k] === id; }
function xrRow(k, id, cells, cols, body) {
  const on = xrOpen(k, id);
  return '<tr class="click xr' + (on ? ' on' : '') + '" data-k="r' + id + '" data-act="xrow" data-v="' + k + '" data-id="' + id + '">' + cells +
    '<td class="xc"><button type="button" class="xb" data-act="xrow" data-v="' + k + '" data-id="' + id + '" aria-expanded="' + on + '" aria-label="' + (on ? 'Close details' : 'Show details') + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></td></tr>' +
    (on ? '<tr class="xd" data-k="x' + id + '"><td colspan="' + cols + '"><div class="xw"><div class="xi">' + body() + '</div></div></td></tr>' : '');
}
function xrList(rows) { return '<dl class="xl">' + rows.filter(r => r[1] !== '' && r[1] !== undefined && r[1] !== null).map(r => '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>').join('') + '</dl>'; }
function xrow(el) {
  const k = el.dataset.v, id = el.dataset.id, f = F('xr'), tr = el.closest('tr'), at = tr.getBoundingClientRect().top;
  const done = () => { f[k] = f[k] === id ? '' : id; rerender(); const now = document.querySelector('tr[data-k="r' + id + '"]'); if (now) { const d = now.getBoundingClientRect().top - at; if (Math.abs(d) > 1) window.scrollBy({ top: d, behavior: 'instant' }); } };
  const box = f[k] === id && tr.nextElementSibling ? tr.nextElementSibling.querySelector('.xw') : null;
  const an = box && moPlay(box, [{ height: box.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], 150);
  if (an) { MO.hold = true; an.onfinish = an.oncancel = () => { an.onfinish = an.oncancel = null; MO.hold = false; done(); }; } else done();
}

/* 5. A quick fade between screens. Going back to Patients returns to the same place in the list. */
const _goMO = go;
go = function (r) {
  const was = S.route || {}, who = !!document.querySelector('#app>.whoW');
  if (was.v === 'patients' && r.v !== 'patients') MO.plY = window.scrollY;
  MO.bad.clear(); if (S.f.ui) { S.f.ui.homeMore = false; S.f.ui.docMore = false; S.f.ui.apMore = ''; }
  if (r.v === 'patients' && was.v !== 'patient' && S.f.xr) S.f.xr.pat = '';
  _goMO(r);
  if (r.v === 'patients' && was.v === 'patient') window.scrollTo({ top: MO.plY, behavior: 'instant' });
  if (was.v !== r.v || who) moPlay(document.querySelector('#app>.wrap'), [{ opacity: 0 }, { opacity: 1 }], 180);
};

const _arMO = afterRender;
afterRender = function () {
  _arMO(); moSync();
  if (MO.goal.size && document.querySelector('#app .spk')) MO.goal.clear();   // each finished case type sparkles once
};
/* 6. iPhones only show the pressed look when the page listens for touches. */
document.addEventListener('touchstart', () => { }, { passive: true });
/* Cards that act as buttons also work from the keyboard. */
document.addEventListener('keydown', e => { const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t.matches && t.matches('div[role="button"][data-act]')) { e.preventDefault(); t.click(); } });

Object.assign(ACT, { xrow: xrow, apMore: el => { setF('ui.apMore', v('ui.apMore') === el.dataset.id ? '' : el.dataset.id); rerender(); } });
