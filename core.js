/* =========================================================================
 *  DenVoyage · core.js
 *  Saving, Google Drive sync, the clinic's data and its rules (balances,
 *  double entries, duplicate patients), billing status and profiles.
 *  Patient data lives only in the clinic's own Google Drive.
 * ========================================================================= */
'use strict';
const APP_VERSION = '0.7.15';
/* DenVoyage's official colours: Navy Blue, Crimson Pink, Seal Blue. The app wears them until a clinic picks its own. */
const DV_NAVY = '#072d59', DV_PINK = '#fd6e88', DV_SEAL = '#dbf2fc';
const CFG = window.DV_CONFIG || {};
const L = window.DV_LISTS;
const API = {
  sheets: 'https://sheets.googleapis.com/v4/spreadsheets',
  drive: 'https://www.googleapis.com/drive/v3/files',
  upload: 'https://www.googleapis.com/upload/drive/v3/files',
  userinfo: 'https://www.googleapis.com/oauth2/v3/userinfo'
};
/* Only these two non-sensitive scopes. include_granted_scopes is off so an old Gmail permission is never asked for again. */
const SCOPES = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email';
const DB_TAG = 'dv1';
const CH_HEAD = ['ChangeID', 'At', 'Device', 'Who', 'Type', 'EntityID', 'Data'];
const PUSH_CHUNK = 500, PULL_CHUNK = 5000, SYNC_EVERY_MS = 10000, DBL_WINDOW_MS = 10 * 60000;
const PRICE_DEFAULT = 399, PRICE_STUDENT = 99;

/* ------------------------------------------------------------- state -- */
const S = {
  meta: null, ready: false,
  clinic: {}, dentist: {}, staff: { perms: {} },
  patients: new Map(), tx: new Map(), pay: new Map(), docs: new Map(), reqs: new Map(), appts: new Map(),
  txBy: new Map(), payBy: new Map(), docBy: new Map(), files: new Map(), fileBy: new Map(),
  ignoreDup: new Set(), ignoreDbl: new Set(), preregs: {},
  pending: [], imgs: {},
  tok: null, gis: false, syncing: false, lastErr: '', busy: '', offline: false,
  who: null,             // 'admin' (Dentist 1, owner) | 'dent2' (Dentist 2) | 'asst' (Staff 1) | 'asst2' (Staff 2)
  route: { v: 'home' }, f: {}, modal: null, billing: null, metrics: {}
};

/* --------------------------------------------------------- helpers -- */
function uid() { return (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()).replace(/-/g, '').slice(0, 16); }
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function fold(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function today() { return ymd(new Date()); }
function ymd(d) { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
function n2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function peso(n) { return '₱' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function pesoShort(n) { return '₱' + Math.round(Number(n || 0)).toLocaleString('en-US'); }
function num(v) { const x = Number(String(v === undefined || v === null ? '' : v).replace(/[₱,\s]/g, '')); return isFinite(x) ? x : NaN; }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function dLong(s) { if (!s) return ''; const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return MONTHS[m - 1] + ' ' + d + ', ' + y; }
function dShort(s) { if (!s) return ''; const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return MONTHS[m - 1].slice(0, 3) + ' ' + d + ', ' + y; }
function tShort(iso) { if (!iso) return ''; return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
function ageOf(b) { if (!b) return ''; const t = new Date(), d = new Date(b + 'T00:00:00'); let a = t.getFullYear() - d.getFullYear(); if (t.getMonth() < d.getMonth() || (t.getMonth() === d.getMonth() && t.getDate() < d.getDate())) a--; return a >= 0 ? a : ''; }
function addTo(map, key, id) { let s = map.get(key); if (!s) map.set(key, s = new Set()); s.add(id); }
function delFrom(map, key, id) { const s = map.get(key); if (s) s.delete(id); }
function pno(p) { return p && p.no ? 'P-' + String(p.no).padStart(5, '0') : 'waiting'; }
function nameOf(p) { if (!p) return ''; return (String(p.last || '').toUpperCase() + ', ' + (p.first || '') + (p.middle ? ' ' + p.middle[0].toUpperCase() + '.' : '') + (p.suffix ? ' ' + p.suffix : '')).trim(); }
function fullName(p) { if (!p) return ''; return [p.first, p.middle ? p.middle[0].toUpperCase() + '.' : '', p.last, p.suffix].filter(Boolean).join(' '); }
function initials(name) { const w = String(name || '').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(x => x && !/^(the|of|and|dental|clinic|dr|dra|center|centre)$/i.test(x)); const s = (w[0] || 'D')[0] + (w[1] ? w[1][0] : (w[0] || 'V')[1] || ''); return s.toUpperCase(); }
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); }
/** PINs are salted with the clinic's first database id (kept as staff.pinSalt after a move). */
function pinHash(pin) { return sha('dv-pin:' + ((S.staff && S.staff.pinSalt) || (S.meta && S.meta.fileId)) + ':' + pin); }
function dataUrlToBlob(u) { const [h, b] = u.split(','); const mime = h.match(/:(.*?);/)[1]; const bin = atob(b); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: mime }); }
function blobToDataUrl(b) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); }); }
function deviceLabel() { const u = navigator.userAgent; const os = /iPhone|iPad/.test(u) ? (/iPad/.test(u) ? 'iPad' : 'iPhone') : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Device'; const br = /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : /Firefox\//.test(u) ? 'Firefox' : 'Browser'; return br + ' · ' + os; }

/* --------------------------------------------------------- IndexedDB -- */
let idb = null;
const STORES = ['kv', 'patients', 'tx', 'pay', 'docs', 'reqs', 'pending', 'files', 'appts'];
function idbOpen() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('denvoyage', 3);
    r.onupgradeneeded = () => { const d = r.result; STORES.forEach(s => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, s === 'kv' ? undefined : { keyPath: 'id' }); }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
function idbAll(store) { return new Promise((res, rej) => { const q = idb.transaction(store).objectStore(store).getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); }); }
function idbGet(key) { return new Promise((res, rej) => { const q = idb.transaction('kv').objectStore('kv').get(key); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
function idbWrite(ops) {
  return new Promise((res, rej) => {
    if (!ops.length) return res();
    const t = idb.transaction(STORES, 'readwrite');
    ops.forEach(o => {
      if (o.clear) t.objectStore(o.clear).clear();
      else if (o.kv) t.objectStore('kv').put(o.value, o.kv);
      else if (o.del !== undefined) t.objectStore(o.store).delete(o.del);
      else t.objectStore(o.store).put(o.put);
    });
    t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
function saveMeta() { return idbWrite([{ kv: 'meta', value: S.meta }]); }
function defaultMeta() { return { fileId: '', folderId: '', email: '', cursor: 1, lastChangeId: '', counters: {}, device: deviceLabel(), localN: 0, billing: null }; }

/* ============================================================ MODEL == */
const ENT = { tx: 'tx', pay: 'pay' };
function sing(o) { return o; }
/** Applies one change. Every change gives the same result if applied twice. */
function applyChange(ch, confirmed, dirty) {
  const d = ch.data || {}, t = ch.type, id = ch.eid;
  const by = ch.who || '';
  switch (t) {
    case 'clinic.set': Object.assign(S.clinic, d); dirty.add('kv|clinic'); break;
    case 'dentist.set': Object.assign(S.dentist, d); dirty.add('kv|dentist'); break;
    case 'staff.set': {
      const perms = Object.assign({}, S.staff.perms || {}, d.perms || {});
      Object.assign(S.staff, d); S.staff.perms = perms; dirty.add('kv|staff'); break;
    }
    case 'patient.create': case 'patient.update': {
      let p = S.patients.get(id);
      if (!p) { if (t === 'patient.update') return; p = { id: id, createdAt: ch.at, by: by }; S.patients.set(id, p); }
      Object.assign(p, d);
      p.updatedAt = ch.at;
      if (t === 'patient.create' && confirmed && !p.no) { S.meta.counters.patient = (S.meta.counters.patient || 0) + 1; p.no = S.meta.counters.patient; }
      indexPatient(p); dirty.add('patients|' + id); break;
    }
    case 'patient.remove': case 'patient.restore': {
      const p = S.patients.get(id); if (!p) return;
      p.removed = t === 'patient.remove'; p.removeReason = d.reason || ''; p.removedAt = p.removed ? ch.at : ''; p.removedBy = p.removed ? by : '';
      dirty.add('patients|' + id); break;
    }
    case 'tx.add': case 'pay.add': {
      const store = t === 'tx.add' ? 'tx' : 'pay', idx = t === 'tx.add' ? S.txBy : S.payBy;
      const old = S[store].get(id);
      const e = Object.assign({ id: id, at: ch.at, by: by }, d, old ? { voided: old.voided, voidReason: old.voidReason, voidNote: old.voidNote, voidAt: old.voidAt, voidBy: old.voidBy, mergedFrom: old.mergedFrom } : {});
      const target = finalPatient(d.pid);
      if (target !== d.pid) { e.mergedFrom = e.mergedFrom || d.pid; e.pid = target; }
      S[store].set(id, e); addTo(idx, e.pid, id); dirty.add(store + '|' + id); break;
    }
    case 'entry.void': case 'entry.restore': {
      const store = d.kind === 'pay' ? 'pay' : 'tx', e = S[store].get(id); if (!e) return;
      if (t === 'entry.void') { e.voided = true; e.voidReason = d.reason || ''; e.voidNote = d.note || ''; e.voidAt = ch.at; e.voidBy = by; e.voidSame = d.same || ''; }
      else { e.voided = false; e.restoredAt = ch.at; e.restoredBy = by; }
      dirty.add(store + '|' + id); break;
    }
    case 'doc.add': {
      const doc = S.docs.get(id) || Object.assign({ id: id, at: ch.at, by: by }, d);
      if (confirmed && !doc.no) {
        const key = d.type + (String(d.date || ch.at).slice(0, 4));
        S.meta.counters[key] = (S.meta.counters[key] || 0) + 1; doc.no = S.meta.counters[key];
      }
      doc.pid = finalPatient(doc.pid);
      S.docs.set(id, doc); addTo(S.docBy, doc.pid, id); dirty.add('docs|' + id); break;
    }
    case 'file.add': {
      const f = Object.assign({ id: id, at: ch.at, by: by }, S.files.get(id) || {}, d); f.pid = finalPatient(f.pid);
      S.files.set(id, f); addTo(S.fileBy, f.pid, id); dirty.add('files|' + id); break;
    }
    case 'file.remove': case 'file.restore': {
      const f = S.files.get(id); if (!f) return;
      f.removed = t === 'file.remove'; f.removedAt = f.removed ? ch.at : ''; f.removedBy = f.removed ? by : ''; dirty.add('files|' + id); break;
    }
    case 'doc.sent': {
      const doc = S.docs.get(id); if (!doc) return; doc.sent = doc.sent || [];
      if (!doc.sent.some(x => x.cid === ch.id)) doc.sent.push({ cid: ch.id, to: d.to || '', via: d.via || '', at: ch.at, by: by });
      dirty.add('docs|' + id); break;
    }
    case 'merge': {
      const from = S.patients.get(d.from), into = S.patients.get(d.into);
      if (!from || !into || from.mergedInto) return;
      from.mergedInto = d.into; from.mergedAt = ch.at;
      ['last', 'first', 'middle', 'suffix', 'sex', 'birth', 'mobile', 'email', 'occupation', 'meds'].forEach(k => { if (!into[k] && from[k]) into[k] = from[k]; });
      if (!into.prov && from.prov) { into.prov = from.prov; into.city = from.city; into.brgy = from.brgy; into.street = from.street; }
      into.allergies = Array.from(new Set((into.allergies || []).concat(from.allergies || [])));
      into.conditions = Array.from(new Set((into.conditions || []).concat(from.conditions || [])));
      into.mergedIds = (into.mergedIds || []).concat([d.from]);
      if (from.chart) into.chart = Object.assign({}, from.chart, into.chart || {});
      S.appts.forEach(a => { if (a.pid === d.from) { a.pid = d.into; dirty.add('appts|' + a.id); } });
      indexPatient(into);
      [['tx', S.txBy], ['pay', S.payBy], ['docs', S.docBy], ['files', S.fileBy]].forEach(([store, idx]) => {
        (idx.get(d.from) || new Set()).forEach(eid => { const e = S[store].get(eid); if (!e) return; e.pid = d.into; e.mergedFrom = d.from; addTo(idx, d.into, eid); dirty.add(store + '|' + eid); });
        idx.delete(d.from);
      });
      dirty.add('patients|' + d.from); dirty.add('patients|' + d.into); break;
    }
    case 'dup.ignore': S.ignoreDup.add(d.key); dirty.add('kv|ignores'); break;
    case 'dbl.ignore': S.ignoreDbl.add(d.key); dirty.add('kv|ignores'); break;
    case 'req.add': {
      if (!S.reqs.has(id)) S.reqs.set(id, Object.assign({ id: id, at: ch.at, by: by, status: 'open' }, d));
      dirty.add('reqs|' + id); break;
    }
    case 'appt.set': {
      const old = S.appts.get(id);
      if (old && d.fromServer) return;   // an online request already on this device is never overwritten by a second pickup
      const a = old || { id: id, at: ch.at, by: by, status: 'booked' };
      Object.assign(a, d); delete a.fromServer; a.updatedAt = ch.at; a.updatedBy = by;
      if (a.pid) a.pid = finalPatient(a.pid);
      S.appts.set(id, a); dirty.add('appts|' + id); break;
    }
    case 'chart.set': {
      const p = S.patients.get(id); if (!p) return;
      p.chart = Object.assign({}, p.chart || {});
      if (d.mode) p.chartMode = d.mode;
      if (d.t) { if ((d.st || []).length || d.n) p.chart[d.t] = { st: d.st || [], sf: d.sf || [], n: d.n || '', at: ch.at, by: by }; else delete p.chart[d.t]; }
      dirty.add('patients|' + id); break;
    }
    case 'prereg.set': {
      const old = S.preregs[id]; if (old && d.fromServer) return;
      const r = Object.assign(old || { id: id, at: ch.at, status: 'new' }, d); delete r.fromServer; r.updatedAt = ch.at; r.updatedBy = by;
      S.preregs[id] = r; dirty.add('kv|preregs'); break;
    }
    case 'req.answer': {
      const r = S.reqs.get(id); if (!r) return;
      r.status = d.answer === 'remove' ? 'removed' : 'kept'; r.answeredAt = ch.at; dirty.add('reqs|' + id); break;
    }
  }
}
function finalPatient(pid) { let p = S.patients.get(pid), n = 0; while (p && p.mergedInto && n++ < 10) { pid = p.mergedInto; p = S.patients.get(pid); } return pid; }
function indexPatient(p) { p._k = fold([p.last, p.first, p.middle, p.mobile, pno(p), p.oldNo].join(' ')); }
function dirtyOps(dirty) {
  const ops = [];
  dirty.forEach(k => {
    const i = k.indexOf('|'), store = k.slice(0, i), id = k.slice(i + 1);
    if (store === 'kv') {
      if (id === 'clinic') ops.push({ kv: 'clinic', value: S.clinic });
      else if (id === 'dentist') ops.push({ kv: 'dentist', value: S.dentist });
      else if (id === 'staff') ops.push({ kv: 'staff', value: S.staff });
      else if (id === 'preregs') ops.push({ kv: 'preregs', value: S.preregs });
      else if (id === 'ignores') ops.push({ kv: 'ignores', value: { dup: Array.from(S.ignoreDup), dbl: Array.from(S.ignoreDbl) } });
      return;
    }
    const map = store === 'patients' ? S.patients : S[store], v = map.get(id);
    if (v) ops.push({ store: store, put: v });
  });
  return ops;
}
/** Saves a change on this device at once; Google Drive gets it in the background. */
async function commit(type, eid, data, opts) {
  opts = opts || {};
  if (!opts.force && !canWrite()) { throw new ReadOnly(); }
  const ch = { id: uid(), at: new Date().toISOString(), device: S.meta.device, who: S.who || 'admin', type: type, eid: eid, data: data, n: ++S.meta.localN, pushed: false };
  const dirty = new Set();
  applyChange(ch, false, dirty);
  S.pending.push(ch);
  await idbWrite(dirtyOps(dirty).concat([{ store: 'pending', put: ch }, { kv: 'meta', value: S.meta }]));
  if (!opts.noSync) scheduleSync(400);
  return ch;
}
/** Many changes at once (imports): one write to this device per batch. */
async function commitMany(list, opts) {
  opts = opts || {}; if (!opts.force && !canWrite()) throw new ReadOnly();
  const dirty = new Set(), chs = [];
  list.forEach(x => { const ch = { id: uid(), at: new Date().toISOString(), device: S.meta.device, who: S.who || 'admin', type: x.type, eid: x.eid, data: x.data, n: ++S.meta.localN, pushed: false }; applyChange(ch, false, dirty); S.pending.push(ch); chs.push(ch); });
  await idbWrite(dirtyOps(dirty).concat(chs.map(ch => ({ store: 'pending', put: ch }))).concat([{ kv: 'meta', value: S.meta }]));
  if (!opts.noSync) scheduleSync(400);
  return chs;
}
class ReadOnly extends Error { constructor() { super('read-only'); } }

/* --------------------------------------------------------- derived -- */
function ents(store, pid, withVoid) { return Array.from((store === 'tx' ? S.txBy : store === 'pay' ? S.payBy : S.docBy).get(pid) || []).map(id => S[store].get(id)).filter(e => e && (withVoid || !e.voided)); }
function owedOf(e) { return n2((Number(e.charge) || 0) - (Number(e.disc) || 0) - (Number(e.paid) || 0)); }
function balanceOf(pid) { let b = 0; ents('pay', pid).forEach(e => { if (!e.hist) b += owedOf(e); }); return n2(b); }
function totalsOf(pid) { let billed = 0, paid = 0, disc = 0; ents('pay', pid).forEach(e => { if (e.hist) return; billed += Number(e.charge) || 0; disc += Number(e.disc) || 0; paid += Number(e.paid) || 0; }); return { billed: n2(billed), disc: n2(disc), paid: n2(paid), bal: n2(billed - disc - paid) }; }
function livePatients() { return Array.from(S.patients.values()).filter(p => !p.mergedInto && !p.removed); }
function lastVisit(pid) { let d = ''; ents('tx', pid).concat(ents('pay', pid)).forEach(e => { if (e.date > d) d = e.date; }); return d; }
function payKey(e) { return [e.pid, e.date, n2(e.charge), n2(e.disc), n2(e.paid), e.method || '', String(e.ref || '').replace(/\s+/g, '')].join('|'); }
function txKey(e) { return [e.pid, e.date, (e.treatments || []).slice().sort().join('+'), e.tooth || '', e.surface || ''].join('|'); }
/** Double entries: same key, not voided. Keep the copy saved last. */
function doubleGroups(pid) {
  const out = [];
  [['pay', payKey], ['tx', txKey]].forEach(([store, keyOf]) => {
    const groups = new Map();
    (pid ? ents(store, pid) : Array.from(S[store].values()).filter(e => !e.voided && isLivePid(e.pid))).forEach(e => { const k = keyOf(e); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); });
    groups.forEach((list, k) => {
      if (list.length < 2) return;
      list.sort((a, b) => a.at < b.at ? -1 : 1);
      const ids = list.map(e => e.id).sort().join(',');
      if (S.ignoreDbl.has(store + ':' + ids)) return;
      const notes = new Set(list.map(e => fold(e.notes)));
      out.push({ store: store, key: store + ':' + ids, pid: list[0].pid, keep: list[list.length - 1], remove: list.slice(0, -1), notesDiffer: notes.size > 1 });
    });
  });
  return out;
}
function isLivePid(pid) { const p = S.patients.get(pid); return p && !p.removed && !p.mergedInto; }
/** Recently saved same entry (for "Saved already?"). */
function savedAlready(store, e) {
  const k = store === 'pay' ? payKey(e) : txKey(e), now = Date.now();
  return ents(store, e.pid).find(x => (store === 'pay' ? payKey(x) : txKey(x)) === k && now - new Date(x.at).getTime() < DBL_WINDOW_MS) || null;
}
/** Duplicate patients: same folded last + first name, no conflicting birthdate, middle initial or suffix. */
function dupSets() {
  const groups = new Map();
  livePatients().forEach(p => { const k = fold(p.last) + '|' + fold(p.first); if (!k.replace('|', '')) return; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); });
  const sets = [];
  groups.forEach(list => {
    if (list.length < 2) return;
    const conflict = (a, b) => (a.birth && b.birth && a.birth !== b.birth) || (a.middle && b.middle && fold(a.middle)[0] !== fold(b.middle)[0]) || (a.suffix && b.suffix && fold(a.suffix) !== fold(b.suffix));
    const recent = p => p.updatedAt || p.createdAt || '';
    // pairs that may be the same person, then joined into sets
    const parent = new Map(list.map(p => [p.id, p.id]));
    const find = x => { while (parent.get(x) !== x) x = parent.get(x); return x; };
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (conflict(a, b) || S.ignoreDup.has([a.id, b.id].sort().join(','))) continue;
      parent.set(find(a.id), find(b.id));
    }
    const by = new Map();
    list.forEach(p => { const r = find(p.id); if (!by.has(r)) by.set(r, []); by.get(r).push(p); });
    by.forEach(set => { if (set.length < 2) return; set.sort((a, b) => recent(b) > recent(a) ? 1 : -1); sets.push({ keep: set[0], others: set.slice(1), key: set.map(p => p.id).sort().join(',') }); });
  });
  return sets;
}
function openReqs() { return Array.from(S.reqs.values()).filter(r => r.status === 'open' && entryOf(r.kind, r.eid) && !entryOf(r.kind, r.eid).voided); }
function entryOf(kind, id) { return kind === 'pay' ? S.pay.get(id) : S.tx.get(id); }
function reviewCounts() { return { dups: dupSets().length, dbl: doubleGroups().length, reqs: openReqs().length }; }
/** Balance check: the clinic never owes a patient. Returns the new balance or null if not allowed. */
function balanceIf(pid, change) {
  let b = balanceOf(pid);
  if (change.add) b += owedOf(change.add);
  if (change.remove) b -= owedOf(change.remove);
  if (change.restore) b += owedOf(change.restore);
  return n2(b);
}
function money(n) { return peso(n); }
function whoName(w) { if (w === 'asst') return S.staff.asstName || 'Staff 1'; if (w === 'asst2') return S.staff.asst2Name || 'Staff 2'; if (w === 'admin') return isStudentPlan() ? (S.clinic.name || 'Student') : (S.dentist.name || 'Dentist 1'); if (w === 'dent2') return (S.dentist.d2 || {}).name || 'Dentist 2'; return w || ''; }
function isStaff(w) { return w === 'asst' || w === 'asst2'; }
function isDentist(w) { return w === 'admin' || w === 'dent2'; }
/** Dental student account (0.7): 1 Student, no staff, no Dentist 2, no online booking. */
function isStudentPlan() { return !!(S.clinic && S.clinic.kind === 'student'); }
function hasDent2() { return !isStudentPlan() && !!(S.dentist.d2 && S.dentist.d2.name && S.staff.dent2Pin); }
function hasAsst2() { return !isStudentPlan() && !!(S.staff.asst2Name && S.staff.asst2Pin); }
/** Who signs a document: Dentist 1 unless Dentist 2 is named on it. */
function dentRec(k) { return k === 'dent2' && S.dentist.d2 && S.dentist.d2.name ? S.dentist.d2 : S.dentist; }
const PIN_KEY = { admin: 'adminPin', asst: 'asstPin', dent2: 'dent2Pin', asst2: 'asst2Pin' };

/* ============================================================ GOOGLE == */
class NeedAuth extends Error { constructor() { super('Google connection needed'); } }
function tokenOk() { return !!(S.tok && S.tok.exp > Date.now()); }
async function gfetch(method, url, body, raw) {
  if (!tokenOk()) throw new NeedAuth();
  const h = { Authorization: 'Bearer ' + S.tok.access_token };
  let b = body;
  if (body && !raw) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body); }
  if (raw && raw.type) h['Content-Type'] = raw.type;
  const res = await fetch(url, { method: method, headers: h, body: b });
  if (res.status === 401) { S.tok = null; localStorage.removeItem('dv_tok'); throw new NeedAuth(); }
  if (!res.ok) { let t = ''; try { t = await res.text(); } catch (e) { } const er = new Error('Google ' + res.status + ': ' + t.slice(0, 200)); er.status = res.status; throw er; }
  return res;
}
async function gapi(method, url, body) { const r = await gfetch(method, url, body); return r.status === 204 ? {} : r.json(); }
async function driveUpload(name, blob, extra) {
  const meta = Object.assign({ name: name, parents: S.meta.folderId ? [S.meta.folderId] : undefined }, extra || {});
  const bd = 'dv' + uid();
  const head = '--' + bd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + bd + '\r\nContent-Type: ' + (blob.type || 'application/octet-stream') + '\r\n\r\n';
  const body = new Blob([head, blob, '\r\n--' + bd + '--']);
  const r = await gfetch('POST', API.upload + '?uploadType=multipart&fields=id', body, { type: 'multipart/related; boundary=' + bd });
  return (await r.json()).id;
}
/** Image kept in Drive, cached on the device as a data URL. */
async function imgUrl(fileId) {
  if (!fileId) return '';
  if (S.imgs[fileId]) return S.imgs[fileId];
  const hit = await idbGet('img:' + fileId);
  if (hit) return (S.imgs[fileId] = hit);
  try {
    const r = await gfetch('GET', API.drive + '/' + fileId + '?alt=media');
    const u = await blobToDataUrl(await r.blob());
    S.imgs[fileId] = u; await idbWrite([{ kv: 'img:' + fileId, value: u }]);
    return u;
  } catch (e) { return ''; }
}
/** Any file into Drive: multipart when small, resumable when big. */
async function driveUploadAny(name, blob, parents, onPct) {
  const meta = { name: name, parents: parents || (S.meta.folderId ? [S.meta.folderId] : undefined) };
  if (blob.size <= 4 * 1024 * 1024) { const id = await driveUpload(name, blob, { parents: meta.parents }); if (onPct) onPct(100); return id; }
  const r = await gfetch('POST', API.upload + '?uploadType=resumable&fields=id', meta);
  const loc = r.headers.get('Location') || r.headers.get('location');
  if (!loc) { const id = await driveUpload(name, blob, { parents: meta.parents }); if (onPct) onPct(100); return id; }
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest(); x.open('PUT', loc); x.setRequestHeader('Content-Type', blob.type || 'application/octet-stream');
    x.upload.onprogress = e => { if (onPct && e.lengthComputable) onPct(Math.round(e.loaded * 100 / e.total)); };
    x.onload = () => { if (x.status >= 200 && x.status < 300) { try { res(JSON.parse(x.responseText).id); } catch (e) { rej(e); } } else rej(new Error('Upload failed (' + x.status + ')')); };
    x.onerror = () => rej(new Error('Upload stopped: check the internet.')); x.send(blob);
  });
}
async function driveFolder(name, parent) {
  const f = await gapi('POST', API.drive + '?fields=id', { name: name, mimeType: 'application/vnd.google-apps.folder', parents: parent ? [parent] : (S.meta.folderId ? [S.meta.folderId] : undefined) });
  return f.id;
}
async function putImg(name, dataUrl) {
  const id = await driveUpload(name, dataUrlToBlob(dataUrl));
  S.imgs[id] = dataUrl; await idbWrite([{ kv: 'img:' + id, value: dataUrl }]);
  return id;
}
let tokenClient = null, renewing = 0;
function gisLoaded() { S.gis = true; initTokenClient(); if (S.ready) render(); }
function initTokenClient() {
  if (tokenClient || !CFG.CLIENT_ID || !(window.google && google.accounts && google.accounts.oauth2)) return;
  tokenClient = google.accounts.oauth2.initTokenClient({ client_id: CFG.CLIENT_ID, include_granted_scopes: false, scope: SCOPES, callback: onToken,
    error_callback: e => { renewing = 0; S.lastErr = (e && e.type === 'popup_closed') ? '' : 'Google sign-in window: ' + (e && (e.type || e.message) || 'closed'); render(); } });
}
function connect(auto) {
  initTokenClient();
  if (!tokenClient) { toast('Google sign-in is still loading. Check the internet connection and try again.'); return; }
  renewing = Date.now();
  /* First sign-in on a device: always show Google's account chooser, so the right Gmail is picked. */
  const o = { prompt: S.meta.email ? '' : 'select_account consent', login_hint: S.meta.email || undefined };
  /* First sign-up on this device: also ask for the Google name and photo, so the sign-up can fill in the name. Never asked again after that. */
  if (!S.meta.fileId && !S.meta.email) o.scope = SCOPES + ' https://www.googleapis.com/auth/userinfo.profile';
  tokenClient.requestAccessToken(o);
}
async function onToken(resp) {
  renewing = 0;
  if (!resp || resp.error) { S.lastErr = 'Google sign-in did not finish. Please try again.'; render(); return; }
  if (google.accounts.oauth2.hasGrantedAllScopes && !google.accounts.oauth2.hasGrantedAllScopes(resp, 'https://www.googleapis.com/auth/drive.file')) {
    S.lastErr = 'Please tick the Google Drive box when Google asks. DenVoyage needs it to keep your records in your own Drive.'; render(); return;
  }
  S.tok = { access_token: resp.access_token, exp: Date.now() + (Number(resp.expires_in || 3600) - 60) * 1000 };
  localStorage.setItem('dv_tok', JSON.stringify(S.tok));
  S.lastErr = '';
  try {
    const me = await gapi('GET', API.userinfo);
    if (S.meta.email && me.email && me.email.toLowerCase() !== S.meta.email.toLowerCase() && S.meta.fileId) {
      S.lastErr = 'This device is set up for ' + S.meta.email + ' but you signed in as ' + me.email + '. Sign in with the clinic\'s Google account.';
      S.tok = null; localStorage.removeItem('dv_tok'); render(); return;
    }
    S.meta.email = me.email || S.meta.email; if (me.name) S.meta.gname = me.name; if (me.picture) S.meta.gpic = me.picture; await saveMeta();
  } catch (e) { }
  if (!S.meta.fileId) await findDatabase();
  else { scheduleSync(50); billingRefresh(); }
  render();
}
// When the Google connection is about to run out, the next tap quietly renews it (browsers allow Google's window only after a tap).
document.addEventListener('click', e => {
  if (!tokenClient || !S.meta || !S.meta.email || !S.meta.fileId || S.offline) return;
  if (e.target.closest('[data-act="connect"],[data-act="signOut"]')) return;
  if (tokenOk() && S.tok.exp - Date.now() > 5 * 60000) return;
  if (renewing && Date.now() - renewing < 20000) return;
  connect(true);
}, true);

/* ---------------------------------------------------- database files -- */
async function findDatabase() {
  S.busy = 'Looking for your clinic in Google Drive…'; render();
  try {
    const q = "appProperties has { key='dvDb' and value='" + DB_TAG + "' } and trashed=false";
    const r = await gapi('GET', API.drive + '?q=' + encodeURIComponent(q) + '&fields=' + encodeURIComponent('files(id,name,createdTime,parents,appProperties)') + '&orderBy=createdTime');
    S.dbList = r.files || [];
    if (S.dbList.length === 1) await openDatabase(S.dbList[0]);
  } catch (e) { if (!(e instanceof NeedAuth)) S.lastErr = 'Could not reach Google Drive: ' + e.message; S.dbList = null; }
  S.busy = ''; render();
}
async function createDatabase(name) {
  const folder = await gapi('POST', API.drive + '?fields=id', { name: name + ' - DenVoyage Records', mimeType: 'application/vnd.google-apps.folder', appProperties: { dvFolder: DB_TAG } });
  const file = await gapi('POST', API.drive + '?fields=id,name', { name: name + ' - Patient Database', mimeType: 'application/vnd.google-apps.spreadsheet', parents: [folder.id], appProperties: { dvDb: DB_TAG, clinic: name.slice(0, 100) } });
  const ss = await gapi('GET', API.sheets + '/' + file.id + '?fields=sheets.properties');
  const firstId = ss.sheets[0].properties.sheetId;
  const tabs = ['Changes', 'Patients', 'Treatments', 'Payments', 'Documents', 'About'];
  const r = await gapi('POST', API.sheets + '/' + file.id + ':batchUpdate', { requests: tabs.map((t, i) => ({ addSheet: { properties: { title: t, index: i, gridProperties: { frozenRowCount: 1 } } } })).concat([{ deleteSheet: { sheetId: firstId } }]) });
  const changesId = r.replies[0].addSheet.properties.sheetId;
  await gapi('POST', API.sheets + '/' + file.id + ':batchUpdate', { requests: [{ addProtectedRange: { protectedRange: { range: { sheetId: changesId }, warningOnly: true, description: 'DenVoyage writes here. Editing by hand can break syncing.' } } }] });
  await gapi('POST', API.sheets + '/' + file.id + '/values:batchUpdate', { valueInputOption: 'RAW', data: [
    { range: 'Changes!A1:G1', values: [CH_HEAD] },
    { range: 'About!A1:B5', values: [['Clinic', name], ['Made by', (S.clinic && S.clinic.kind === 'student' ? 'DenVoyage Student ' : 'DenVoyage Clinic ') + APP_VERSION], ['Created', new Date().toString()],
      ['What this is', 'Your clinic\'s patient records. They live only in your own Google Drive.'],
      ['Changes tab', 'Every save from every device, in order. Please do not edit it by hand.']] }] });
  S.meta.fileId = file.id; S.meta.folderId = folder.id; await saveMeta();
  return file.id;
}
async function openDatabase(f) {
  S.meta.fileId = f.id; S.meta.folderId = (f.parents && f.parents[0]) || '';
  await resetLocalData(); await saveMeta();
  await sync(true);
  billingRefresh();
}
async function resetLocalData() {
  S.patients.clear(); S.tx.clear(); S.pay.clear(); S.docs.clear(); S.reqs.clear(); S.appts.clear(); S.txBy.clear(); S.payBy.clear(); S.docBy.clear();
  S.clinic = {}; S.dentist = {}; S.staff = { perms: {} }; S.ignoreDup = new Set(); S.ignoreDbl = new Set(); S.preregs = {};
  S.meta.cursor = 1; S.meta.lastChangeId = ''; S.meta.counters = {};
  await idbWrite([{ clear: 'patients' }, { clear: 'tx' }, { clear: 'pay' }, { clear: 'docs' }, { clear: 'reqs' }, { clear: 'appts' },
    { kv: 'clinic', value: {} }, { kv: 'dentist', value: {} }, { kv: 'staff', value: { perms: {} } }, { kv: 'ignores', value: { dup: [], dbl: [] } }, { kv: 'preregs', value: {} }, { kv: 'meta', value: S.meta }]);
}
async function loadLocal() {
  const files = await idbAll('files'); files.forEach(e => { S.files.set(e.id, e); addTo(S.fileBy, e.pid, e.id); });
  (await idbAll('appts')).forEach(a => S.appts.set(a.id, a));
  const [ps, tx, pay, docs, reqs, pend, clinic, dentist, staff, ign] = await Promise.all([idbAll('patients'), idbAll('tx'), idbAll('pay'), idbAll('docs'), idbAll('reqs'), idbAll('pending'), idbGet('clinic'), idbGet('dentist'), idbGet('staff'), idbGet('ignores')]);
  ps.forEach(p => { S.patients.set(p.id, p); indexPatient(p); });
  tx.forEach(e => { S.tx.set(e.id, e); addTo(S.txBy, e.pid, e.id); });
  pay.forEach(e => { S.pay.set(e.id, e); addTo(S.payBy, e.pid, e.id); });
  docs.forEach(e => { S.docs.set(e.id, e); addTo(S.docBy, e.pid, e.id); });
  reqs.forEach(e => S.reqs.set(e.id, e));
  S.clinic = clinic || {}; S.dentist = dentist || {}; S.staff = staff || { perms: {} }; if (!S.staff.perms) S.staff.perms = {};
  if (ign) { S.ignoreDup = new Set(ign.dup || []); S.ignoreDbl = new Set(ign.dbl || []); }
  S.preregs = (await idbGet('preregs')) || {};
  S.pending = pend.sort((a, b) => a.n - b.n);
}

/* ============================================================== SYNC == */
let syncTimer = null;
function scheduleSync(delay) { clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(false), delay === undefined ? SYNC_EVERY_MS : delay); }
async function sync(full) {
  if (!S.meta || !S.meta.fileId) return;
  if (S.syncing) { scheduleSync(1500); return; }
  if (S.offline || !navigator.onLine || !tokenOk()) { renderStatus(); scheduleSync(); return; }
  S.syncing = true; renderStatus();
  const t0 = performance.now(); let changed = 0;
  try {
    await push();
    changed = await pull();
    S.lastErr = ''; S.backoff = 0;
    S.metrics.sync = Math.round(performance.now() - t0);
  } catch (e) {
    if (!(e instanceof NeedAuth)) { S.lastErr = 'Saving to Google Drive is paused: ' + e.message; }
    if (e.status === 429) S.backoff = Math.min(60000, (S.backoff || 5000) * 2);
  }
  S.syncing = false;
  renderStatus();
  if (changed && typeof onDataChanged === 'function') onDataChanged();
  scheduleSync(S.backoff || SYNC_EVERY_MS);
  return changed;
}
async function push() {
  const out = S.pending.filter(c => !c.pushed).sort((a, b) => a.n - b.n);
  for (let i = 0; i < out.length; i += PUSH_CHUNK) {
    const batch = out.slice(i, i + PUSH_CHUNK);
    await gapi('POST', API.sheets + '/' + S.meta.fileId + '/values/' + encodeURIComponent('Changes!A1:G1') + ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',
      { values: batch.map(c => [c.id, c.at, c.device, c.who || '', c.type, c.eid, JSON.stringify(c.data || {})]) });
    batch.forEach(c => { c.pushed = true; });
    await idbWrite(batch.map(c => ({ store: 'pending', put: c })));
  }
}
async function pull() {
  let total = 0;
  for (;;) {
    const cur = S.meta.cursor, start = cur >= 2 ? cur : 2;
    const range = 'Changes!A' + start + ':G' + (start + PULL_CHUNK);
    const r = await gapi('GET', API.sheets + '/' + S.meta.fileId + '/values/' + encodeURIComponent(range) + '?valueRenderOption=UNFORMATTED_VALUE');
    let rows = r.values || [], rowNo = start;
    if (cur >= 2) {
      if (!rows.length || String(rows[0][0]) !== S.meta.lastChangeId) { await resetLocalData(); S.pending.forEach(c => { c.pushed = false; }); total++; continue; }
      rows = rows.slice(1); rowNo = start + 1;
    }
    if (!rows.length) break;
    const dirty = new Set(), done = new Set();
    rows.forEach((row, i) => {
      const id = String(row[0] || ''); if (!id) return;
      let data = {}; try { data = JSON.parse(row[6] || '{}'); } catch (e) { }
      applyChange({ id: id, at: String(row[1]), device: String(row[2]), who: String(row[3]), type: String(row[4]), eid: String(row[5]), data: data }, true, dirty);
      done.add(id); S.meta.lastChangeId = id; S.meta.cursor = rowNo + i;
    });
    const confirmed = S.pending.filter(c => done.has(c.id));
    S.pending = S.pending.filter(c => !done.has(c.id));
    S.pending.forEach(c => applyChange(c, false, dirty));
    await idbWrite(dirtyOps(dirty).concat(confirmed.map(c => ({ store: 'pending', del: c.id })), [{ kv: 'meta', value: S.meta }]));
    total += rows.length;
    if (rows.length < PULL_CHUNK) break;
    S.busy = 'Downloading your records… ' + total; renderStatus();
  }
  S.pending.forEach(c => { c.pushed = false; });   // anything sent but not found is sent again (applying twice changes nothing)
  S.busy = '';
  return total;
}
/** Waits until this change is confirmed in the Sheet (for document numbers). */
async function confirmNow(ch, maxMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < (maxMs || 6000)) {
    if (!S.pending.find(c => c.id === ch.id)) return true;
    if (!tokenOk() || S.offline || !navigator.onLine) return false;
    if (!S.syncing) await sync(false); else await new Promise(r => setTimeout(r, 200));
  }
  return !S.pending.find(c => c.id === ch.id);
}

/* ---------------------------------------------------- readable tabs -- */
async function writeReadable() {
  const no = pid => pno(S.patients.get(pid));
  const P = [['Patient no.', 'Last name', 'First name', 'Middle name', 'Suffix', 'Sex', 'Birthdate', 'Mobile', 'Email', 'Province', 'City / Municipality', 'Barangay', 'Street', 'Allergies', 'Conditions', 'Balance', 'Status']].concat(
    Array.from(S.patients.values()).sort((a, b) => (a.no || 1e9) - (b.no || 1e9)).map(p => [pno(p), p.last || '', p.first || '', p.middle || '', p.suffix || '', p.sex || '', p.birth || '', p.mobile || '', p.email || '', p.prov || '', p.city || '', p.brgy || '', p.street || '',
      (p.allergies || []).join('; '), (p.conditions || []).join('; '), balanceOf(p.id), p.mergedInto ? 'Merged into ' + no(p.mergedInto) : p.removed ? 'Removed' : '']));
  const T = [['Patient no.', 'Date', 'Treatment', 'Tooth', 'Surface', 'Anesthetic', 'Notes', 'Saved by', 'Removed']].concat(Array.from(S.tx.values()).map(e => [no(e.pid), e.date, (e.treatments || []).join('; '), e.tooth || '', e.surface || '', e.anes ? e.anes + ' ' + (e.qty || '') : '', e.notes || '', whoName(e.by), e.voided ? 'Yes · ' + e.voidReason : '']));
  const Y = [['Patient no.', 'Date', 'Charge', 'Discount', 'Paid', 'Method', 'Reference', 'Saved by', 'Removed']].concat(Array.from(S.pay.values()).map(e => [no(e.pid), e.date, n2(e.charge), n2(e.disc), n2(e.paid), e.method || '', e.ref || '', whoName(e.by), e.voided ? 'Yes · ' + e.voidReason : '']));
  const D = [['Patient no.', 'Date', 'Document', 'Number', 'Prepared by']].concat(Array.from(S.docs.values()).map(d => [no(d.pid), d.date || '', DOC_NAMES[d.type] || d.type, docNo(d), whoName(d.by)]));
  await gapi('POST', API.sheets + '/' + S.meta.fileId + '/values:batchClear', { ranges: ['Patients', 'Treatments', 'Payments', 'Documents'] });
  await gapi('POST', API.sheets + '/' + S.meta.fileId + '/values:batchUpdate', { valueInputOption: 'RAW', data: [{ range: 'Patients!A1', values: P }, { range: 'Treatments!A1', values: T }, { range: 'Payments!A1', values: Y }, { range: 'Documents!A1', values: D }] });
}
async function downloadExcel() {
  await writeReadable();
  const r = await gfetch('GET', API.drive + '/' + S.meta.fileId + '/export?mimeType=' + encodeURIComponent('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'));
  const b = await r.blob(), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = (S.clinic.name || 'Clinic') + ' - Records ' + today() + '.xlsx'; document.body.appendChild(a); a.click(); a.remove();
}
const DOC_NAMES = { cert: 'Dental Certificate', rx: 'Prescription', receipt: 'Payment Receipt', stmt: 'Statement of Account', hist: 'Treatment History', consent: 'Informed Consent', ref: 'Referral Letter' };
const DOC_PREFIX = { cert: 'DC', rx: 'RX', receipt: 'PR', stmt: 'SA', hist: 'TH', consent: 'IC', ref: 'RL' };
function docNo(d) { const y = String(d.date || d.at).slice(0, 4); return DOC_PREFIX[d.type] + '-' + y + '-' + (d.no ? String(d.no).padStart(4, '0') : 'T' + d.id.slice(0, 5).toUpperCase()); }

/* =========================================================== BILLING == */
async function billingCall(action, extra) {
  if (!CFG.BILLING_URL) throw new Error('Billing address not set yet');
  if (!tokenOk()) throw new NeedAuth();
  const res = await fetch(CFG.BILLING_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: action, token: S.tok.access_token, v: APP_VERSION }, extra || {})) });
  const j = await res.json();
  if (!j.ok) { const e = new Error(j.error || 'Billing server error'); e.code = j.code; throw e; }
  return j;
}
async function billingRefresh(force) {
  const b = S.meta && S.meta.billing;
  if (!force && b && Date.now() - (b.fetchedAt || 0) < (b.pending ? 60000 : 3 * 3600000)) return b;   // a payment being checked is asked about every minute
  if (!CFG.BILLING_URL || !tokenOk() || !S.clinic.name) return b;
  try {
    const j = await billingCall('status', { clinic: { name: S.clinic.name, city: S.clinic.city || '', phone: S.clinic.phone || '', kind: S.clinic.kind === 'student' ? 'student' : 'clinic', school: S.clinic.school || '', year: S.clinic.year || '' },
      metrics: { patients: livePatients().length, devices: 1, open: S.metrics.open || null, sync: S.metrics.sync || null, device: S.meta.device } });
    const was = b && b.pending; S.meta.billing = Object.assign(j.status, { fetchedAt: Date.now() }); await saveMeta();
    if (was && !j.status.pending && typeof toast === 'function') toast(j.status.lastDenied ? 'Your payment was not accepted: ' + esc(j.status.lastDenied) : 'Payment approved. Paid until ' + esc(dLong(j.status.paidUntil)) + '. Thank you!');
    if (typeof onBillingChanged === 'function') onBillingChanged();
  } catch (e) { }
  return S.meta.billing;
}
/* While a payment is being checked, look again every minute (only while the app is on screen). */
setInterval(() => { const b = S.meta && S.meta.billing; if (b && b.pending && document.visibilityState === 'visible' && navigator.onLine) billingRefresh(); }, 60000);
/** Billing state on this device: works offline from the last answer; reaches read-only only after the grace days. */
function billState() {
  const b = S.meta && S.meta.billing;
  if (!b) return { state: 'trial', unknown: true };
  // move along with the clock between server checks
  const t = today();
  if (b.state === 'moved') return Object.assign({}, b);
  if (b.deleted) return Object.assign({}, b, { state: 'deleted' });
  if (b.paused) return Object.assign({}, b, { state: 'paused' });
  const end = b.endsOn || '';
  if (!end) return b;
  let st = 'active';
  if (t > end) st = t <= (b.graceEnds || end) ? 'grace' : 'readonly';
  else st = b.inTrial ? 'trial' : 'active';
  return Object.assign({}, b, { state: st });
}
function canWrite() { const s = billState().state; return s !== 'readonly' && s !== 'paused' && s !== 'deleted' && s !== 'moved'; }

/* ============================================================ PROFILES == */
function perm(k) { if (!isStaff(S.who)) return true; return !!(S.staff.perms || {})[k]; }
/** Both dentists can remove entries and review; only Dentist 1 (the owner) opens Clinic Settings, plan, import and move. */
function isAdmin() { return !isStaff(S.who); }
function isOwner() { return S.who === 'admin'; }
const LOCK = { tries: 'dv_pin_tries', until: 'dv_pin_until' };
function pinBlockedFor() { const u = Number(localStorage.getItem(LOCK.until) || 0); return u > Date.now() ? Math.ceil((u - Date.now()) / 60000) : 0; }
async function checkPin(who, pin) {
  if (pinBlockedFor()) return false;
  const h = await pinHash(pin), want = S.staff[PIN_KEY[who] || 'adminPin'];
  if (h && h === want) { localStorage.setItem(LOCK.tries, '0'); return true; }
  const n = Number(localStorage.getItem(LOCK.tries) || 0) + 1;
  localStorage.setItem(LOCK.tries, String(n));
  if (n >= 5) { localStorage.setItem(LOCK.until, String(Date.now() + 10 * 60000)); localStorage.setItem(LOCK.tries, '0'); }
  return false;
}
let idleTimer = null, lastActive = Date.now();
function touchActive() { lastActive = Date.now(); }
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, touchActive, true));
setInterval(() => {
  const m = Number(S.staff.lockMin || 0);
  if (!m || !S.who || S.route.v === 'who') return;
  if (Date.now() - lastActive > m * 60000) { S.who = null; sessionStorage.removeItem('dv_who'); S.modal = null; S.route = { v: 'home' }; render(); }
}, 20000);
