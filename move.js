/* DenVoyage 0.6.3 · Move to Another Gmail, done on one computer:
   1 old Gmail confirms with a code · 2 records and files are copied to this device · 3 new Gmail signs in and confirms
   4 everything is written into the new Gmail's Drive (same order, same numbers) · the old Drive keeps its copy. */
const MV = { tok: null, busy: '', pct: 0, err: '' };
const mvState = () => S.meta.move || null;
async function mvSave(o) { S.meta.move = o ? Object.assign(mvState() || {}, o) : null; await saveMeta(); }
async function mvCall(action, extra) {
  const res = await fetch(CFG.BILLING_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: action, token: MV.tok, v: APP_VERSION }, extra || {})) });
  const j = await res.json(); if (!j.ok) throw new Error(j.error || 'Server error'); return j;
}
const _sync0 = sync; sync = function (full) { if (S.moving) return Promise.resolve(); return _sync0(full); };
function mvSteps(cur) { return '<div class="stp">' + ['New Gmail', 'Confirm Old Gmail', 'Copy to This Device', 'Confirm New Gmail', 'Records Moved'].map((l, i) => '<span class="' + (i < cur ? 'dn' : i === cur ? 'on' : '') + '">' + (i < cur ? '✓ ' : (i + 1) + ' · ') + l + '</span>').join('') + '</div>'; }
function vMove() {
  const m = mvState(); if (!isOwner() || !m) return vHome();
  const head = '<button class="back" data-act="mvBack">← Your Data</button><h1>Move Clinic to Another Gmail</h1><div class="muted">' + esc(S.meta.email) + ' → <b>' + esc(m.to) + '</b> · do every step on this computer</div>';
  const err = MV.err ? '<div class="note bad">' + esc(MV.err) + '</div>' : '', cancel = '<button class="btn ghost sm" data-act="mvCancel">Cancel the Move</button>';
  if (MV.busy) return head + mvSteps({ prep: 2, copy: 4 }[m.step] || 1) + '<div class="card center-t"><div class="spin"></div><p>' + esc(MV.busy) + '</p>' + (MV.pct ? '<div class="fqb" style="max-width:360px;margin:0 auto"><i style="width:' + MV.pct + '%"></i></div>' : '') + '<p class="muted sm">Keep this page open and the computer awake.</p></div>';
  if (m.step === 'old') return head + mvSteps(1) + '<div class="card narrowc"><h2>Confirm it\'s you</h2><p class="muted" style="line-height:1.6">We sent a 6-digit code to <b>' + esc(m.from) + '</b>. Type it here. It expires in 15 minutes.</p>' + fld('Code from ' + esc(m.from), inp('mv.c1', { mode: 'numeric', max: 6, ph: '6 digits' })) + err + '<div class="btnrow"><button class="btn dark sm" data-act="mvOld">Confirm</button>' + cancel + '</div></div>';
  if (m.step === 'prep') return head + mvSteps(2) + '<div class="card narrowc"><h2>Copy records and files to this computer</h2><p class="muted" style="line-height:1.6">DenVoyage copies everything from ' + esc(m.from) + '\'s Drive to this computer first, so it can write it into the new Gmail\'s Drive.</p>' + err + '<div class="btnrow"><button class="btn dark sm" data-act="mvPrep">Start Copying</button>' + cancel + '</div></div>';
  if (m.step === 'new' || (m.step === 'code2' && !MV.tok)) return head + mvSteps(3) + '<div class="card narrowc"><h2>Now sign in with ' + esc(m.to) + '</h2><p class="muted" style="line-height:1.6">Copied: ' + (m.rowsN || 0).toLocaleString() + ' saved changes and ' + (m.filesN || 0).toLocaleString() + ' files. Google will ask you to choose an account: choose <b>' + esc(m.to) + '</b>. Then type the code we emailed to it.</p>' + err + '<div class="btnrow"><button class="lpb dk" data-act="mvSignIn">' + GLOGO + 'Sign in as ' + esc(m.to) + '</button>' + cancel + '</div></div>';
  if (m.step === 'code2') return head + mvSteps(3) + '<div class="card narrowc"><h2>Code for ' + esc(m.to) + '</h2><p class="muted">Signed in as ' + esc(m.to) + '. Type the 6-digit code from the email we sent to it.</p>' + fld('Code from ' + esc(m.to), inp('mv.c2', { mode: 'numeric', max: 6, ph: '6 digits' })) + err + '<div class="btnrow"><button class="btn dark sm" data-act="mvNew">Confirm and Move</button>' + cancel + '</div></div>';
  return head + mvSteps(4) + '<div class="card narrowc"><h2>Moving…</h2>' + err + '<div class="btnrow"><button class="btn dark sm" data-act="mvCopy">Try Again</button>' + cancel + '</div></div>';
}
async function mvFiles() {
  const out = [];
  if (S.clinic.logoId) out.push(S.clinic.logoId); if (S.dentist.sigId) out.push(S.dentist.sigId); if (S.dentist.d2 && S.dentist.d2.sigId) out.push(S.dentist.d2.sigId); (S.clinic.qrs || []).forEach(q => q.id && out.push(q.id));
  S.files.forEach(f => { if (f.driveId) out.push(f.driveId); if (f.thumbId) out.push(f.thumbId); });
  return Array.from(new Set(out));
}
async function runPrep() {
  const m = mvState(); MV.err = ''; MV.busy = 'Saving the latest changes to Google Drive…'; rerender();
  try {
    await _sync0(false); if (S.pending.some(c => !c.pushed)) throw new Error('Some changes are not saved to Google Drive yet. Check the internet and try again.');
    S.moving = true; const rows = []; let start = 2;
    for (;;) { MV.busy = 'Reading records… ' + rows.length.toLocaleString(); rerender(); const r = await gapi('GET', API.sheets + '/' + S.meta.fileId + '/values/' + encodeURIComponent('Changes!A' + start + ':G' + (start + PULL_CHUNK - 1)) + '?valueRenderOption=UNFORMATTED_VALUE'); const v2 = (r.values || []).filter(x => x && x[0]); rows.push(...v2); if ((r.values || []).length < PULL_CHUNK) break; start += PULL_CHUNK; }
    await idbWrite([{ kv: 'mv:rows', value: rows }]);
    const ids = await mvFiles(); let n = 0, miss = 0;
    for (const id of ids) {
      MV.busy = 'Copying files to this computer… ' + n + ' of ' + ids.length; MV.pct = Math.round(n * 100 / Math.max(1, ids.length)); rerender();
      if (!(await idbGet('mv:b:' + id))) { try { const r = await gfetch('GET', API.drive + '/' + id + '?alt=media'), b = await r.blob(); await idbWrite([{ kv: 'mv:b:' + id, value: b }]); } catch (e) { if (e instanceof NeedAuth) throw e; miss++; } }
      n++;
    }
    await mvSave({ step: 'new', rowsN: rows.length, filesN: ids.length - miss, missing: miss, oldFile: S.meta.fileId, oldFolder: S.meta.folderId, oldTok: S.tok });
  } catch (e) { MV.err = e instanceof NeedAuth ? 'Reconnect Google (tap the red label at the top), then try again.' : 'Could not copy: ' + e.message; }
  S.moving = false; MV.busy = ''; MV.pct = 0; rerender();
}
function mvSignIn() {
  const m = mvState(); MV.err = '';
  if (window.dvTestMoveToken) { MV.tok = window.dvTestMoveToken; mvSave({ step: 'code2' }).then(rerender); return; }
  const tc = google.accounts.oauth2.initTokenClient({ client_id: CFG.CLIENT_ID, include_granted_scopes: false, scope: SCOPES, callback: async r => {
    if (r.error) { MV.err = 'Google sign-in did not finish.'; return rerender(); }
    try { const me = await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + r.access_token } })).json();
      if (String(me.email || '').toLowerCase() !== m.to) { MV.err = 'You signed in as ' + me.email + '. Choose ' + m.to + ' instead.'; return rerender(); }
      MV.tok = r.access_token; await mvSave({ step: 'code2' }); rerender(); } catch (e) { MV.err = 'Could not check the account: ' + e.message; rerender(); } },
    error_callback: () => { MV.err = 'The Google window closed. Try again.'; rerender(); } });
  tc.requestAccessToken({ prompt: 'select_account', login_hint: m.to });
}
async function runCopy() {
  const m = mvState(), oldTok = S.tok, oldMeta = { fileId: S.meta.fileId, folderId: S.meta.folderId, email: S.meta.email };
  MV.err = ''; S.moving = true; MV.busy = 'Creating the clinic in ' + m.to + '\'s Google Drive…'; rerender();
  try {
    S.tok = { access_token: MV.tok, exp: Date.now() + 50 * 60000 };
    const fileId = await createDatabase(S.clinic.name), folderId = S.meta.folderId;
    S.meta.fileId = oldMeta.fileId; S.meta.folderId = oldMeta.folderId; await saveMeta();
    const rows = (await idbGet('mv:rows')) || [], put = async vals => { for (let i = 0; i < vals.length; i += PUSH_CHUNK) { MV.busy = 'Writing records… ' + Math.min(i + PUSH_CHUNK, vals.length).toLocaleString() + ' of ' + vals.length.toLocaleString(); MV.pct = Math.round(i * 100 / Math.max(1, vals.length)); rerender(); await gapi('POST', API.sheets + '/' + fileId + '/values/' + encodeURIComponent('Changes!A1:G1') + ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS', { values: vals.slice(i, i + PUSH_CHUNK).map(r => r.map(x => typeof x === 'string' ? x : x === undefined || x === null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x))) }); } };
    await put(rows);
    const map = {}, ids = await mvFiles(), blobOf = id => idbGet('mv:b:' + id);
    const filesFolder = await driveFolder('Patient Files', folderId), thumbFolder = await driveFolder('_thumbnails', filesFolder), pfold = {};
    let n = 0;
    const up = async (id, name, parent) => { if (!id || map[id]) return; const b = await blobOf(id); if (!b) return; map[id] = await driveUploadAny(name, b, [parent]); n++; MV.busy = 'Copying files… ' + n + ' of ' + ids.length; MV.pct = Math.round(n * 100 / Math.max(1, ids.length)); rerender(); };
    await up(S.clinic.logoId, 'Clinic logo.png', folderId); await up(S.dentist.sigId, 'Dentist signature.png', folderId); if (S.dentist.d2 && S.dentist.d2.sigId) await up(S.dentist.d2.sigId, 'Dentist 2 signature.png', folderId);
    for (const q of S.clinic.qrs || []) await up(q.id, 'Payment QR ' + (q.label || '') + '.png', folderId);
    for (const f of S.files.values()) {
      const p = S.patients.get(f.pid); if (!p) continue;
      if (!pfold[p.id]) pfold[p.id] = await driveFolder((pno(p) + ' ' + nameOf(p)).trim(), filesFolder);
      await up(f.driveId, f.name, pfold[p.id]); if (f.thumbId) await up(f.thumbId, 'thumb-' + (map[f.driveId] || f.driveId) + '.jpg', thumbFolder);
    }
    const now = new Date().toISOString(), ch = (type, eid, data) => [uid(), now, 'Moved from ' + oldMeta.email, 'admin', type, eid, JSON.stringify(data)], extra = [];
    extra.push(ch('clinic.set', 'clinic', { logoId: map[S.clinic.logoId] || '', filesFolder: filesFolder, thumbFolder: thumbFolder, qrs: (S.clinic.qrs || []).map(q => Object.assign({}, q, { id: map[q.id] || q.id })), movedFrom: oldMeta.email }));
    extra.push(ch('staff.set', 'staff', { pinSalt: S.staff.pinSalt || oldMeta.fileId }));
    if (S.dentist.sigId) extra.push(ch('dentist.set', 'dentist', { sigId: map[S.dentist.sigId] || S.dentist.sigId })); if (S.dentist.d2 && S.dentist.d2.sigId) extra.push(ch('dentist.set', 'dentist', { d2: Object.assign({}, S.dentist.d2, { sigId: map[S.dentist.d2.sigId] || S.dentist.d2.sigId }) }));
    Object.keys(pfold).forEach(pid => extra.push(ch('patient.update', pid, { fileFolder: pfold[pid] })));
    S.files.forEach(f => { if (map[f.driveId]) extra.push(ch('file.add', f.id, { driveId: map[f.driveId], thumbId: map[f.thumbId] || '' })); });
    await put(extra);
    MV.busy = 'Finishing…'; rerender();
    await mvCall('move.finish', { id: m.id });
    try { if (m.oldTok && m.oldTok.exp > Date.now()) await fetch(API.drive + '/' + oldMeta.fileId, { method: 'PATCH', headers: { Authorization: 'Bearer ' + m.oldTok.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: S.clinic.name + ' - Patient Database (moved to ' + m.to + ')' }) }); } catch (e) { }
    localStorage.setItem('dv_tok', JSON.stringify({ access_token: MV.tok, exp: Date.now() + 50 * 60000 }));
    localStorage.setItem('dv_after_move', JSON.stringify({ fileId: fileId, folderId: folderId, email: m.to, msg: S.clinic.name + ' now uses ' + m.to + '.' }));
    sessionStorage.removeItem('dv_who'); idb.close(); indexedDB.deleteDatabase('denvoyage'); location.reload();
  } catch (e) { S.tok = oldTok; S.meta.fileId = oldMeta.fileId; S.meta.folderId = oldMeta.folderId; await saveMeta(); MV.err = 'The move stopped: ' + e.message + '. Nothing changed for ' + oldMeta.email + '. Tap Try Again.'; MV.busy = ''; S.moving = false; await mvSave({ step: 'copy' }); rerender(); }
}
const _rv2 = routeView; routeView = function () { return S.route.v === 'move' ? vMove() : _rv2(); };
const _view1 = view;
view = function () {
  if (S.meta && S.meta.fileId && S.clinic.name && billState().state === 'moved') { const b = billState();
    return '<div class="center"><div class="box" style="text-align:left;max-width:460px"><h2>This clinic moved to another Gmail</h2><p class="muted" style="line-height:1.6">' + esc(S.clinic.name) + ' now uses <b>' + esc(b.movedTo) + '</b> for DenVoyage. Sign out here, then sign in with ' + esc(b.movedTo) + '. A read-only copy of the records stays in ' + esc(S.meta.email) + '\'s Google Drive.</p><button class="btn dark sm" data-act="signOutNow">Sign Out of This Device</button></div></div>'; }
  return _view1();
};
const _sd2 = sData;
sData = function () { const m = mvState(); let h = _sd2(); if (m) h = h.replace('data-act="moveStart">Move Clinic…', 'data-act="nav" data-v="move">Continue the Move to ' + esc(m.to)); return h; };
Object.assign(ACT, {
  moveStart: () => {
    S.f.mv = {}; askPin({ title: 'Move clinic to another Gmail', go: 'Continue',
      text: 'Records, files, plan and paid days move to the new Gmail. <b>Do all the steps on this computer.</b> The old Gmail keeps a read-only copy.',
      extra: fld('New Gmail Address', inp('mv.to', { mode: 'email', ph: 'e.g. oxydental.bacolod@gmail.com' })), why: 'Moving the clinic needs the Admin PIN.',
      fn: async () => {
        const to = String(v('mv.to')).trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) throw new Error('Type the new Gmail address.');
        if (!navigator.onLine || !tokenOk()) throw new Error('Moving needs internet and the Google connection.');
        const j = await billingCall('move.start', { to: to }); MV.err = ''; MV.tok = null; await mvSave({ id: j.move.id, from: S.meta.email, to: to, step: 'old' }); go({ v: 'move' });
      } });
  },
  mvBack: () => go({ v: 'settings', tab: 'data' }),
  mvOld: async () => { const m = mvState(); MV.err = ''; try { await billingCall('move.confirmOld', { id: m.id, code: v('mv.c1') }); await mvSave({ step: 'prep' }); runPrep(); } catch (e) { MV.err = e.message; rerender(); } },
  mvPrep: () => runPrep(),
  mvSignIn: () => mvSignIn(),
  mvNew: async () => { const m = mvState(); MV.err = ''; try { await mvCall('move.accept', { id: m.id, code: v('mv.c2') }); await mvSave({ step: 'copy' }); runCopy(); } catch (e) { MV.err = e.message; rerender(); } },
  mvCopy: () => { if (!MV.tok) { mvSave({ step: 'new' }).then(rerender); return; } runCopy(); },
  mvCancel: async () => {
    if (!confirm('Cancel the move? Nothing changes for ' + S.meta.email + '.')) return; const m = mvState();
    try { await billingCall('move.cancel', { id: m.id }); } catch (e) { }
    const ks = ['mv:rows'].concat((await mvFiles()).map(id => 'mv:b:' + id)); await idbWrite(ks.map(k => ({ kv: k, value: null })));
    MV.tok = null; MV.err = ''; await mvSave(null); go({ v: 'settings', tab: 'data' }); toast('Move cancelled.');
  }
});
