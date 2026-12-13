/* DenVoyage 0.6.3 · Files & X-Rays: pictures and documents for each patient, kept in the clinic's Google Drive. */
const FILE_KINDS = ['X-Ray', 'Chart', 'Photo', 'Consent', 'Lab', 'Other'];
const FILE_MAX = 20 * 1024 * 1024;
const FUP = { files: [], busy: false };
function filesOf(pid, removed) { return Array.from(S.fileBy.get(pid) || []).map(id => S.files.get(id)).filter(f => f && !!f.removed === !!removed).sort((a, b) => (b.date || '') + b.at > (a.date || '') + a.at ? 1 : -1); }
function isImg(f) { return /^image\/(jpeg|png|gif|webp|bmp)/.test(f.mime || ''); }
function fileIcon(f) {
  const ext = String(f.name || '').split('.').pop().toUpperCase().slice(0, 4);
  return '<div class="fic"><svg width="34" height="40" viewBox="0 0 34 40" fill="none"><path d="M3 2h19l9 9v27H3z" fill="#fff" stroke="#d0d5dd"/><path d="M22 2v9h9" stroke="#d0d5dd"/></svg><span>' + esc(/pdf/i.test(f.mime) ? 'PDF' : ext || 'FILE') + '</span></div>';
}
function fileThumb(f) { return f.thumbId && S.imgs[f.thumbId] ? '<img src="' + S.imgs[f.thumbId] + '" alt="">' : f.thumbId ? '<div class="fic ld"></div>' : fileIcon(f); }
function pFiles(p) {
  const k = v('pfl.k', 'All'), all = filesOf(p.id), list = k === 'All' ? all : all.filter(f => f.kind === k), rm = isAdmin() ? filesOf(p.id, true) : [];
  return '<div class="card"><div class="fhd"><h2>Files &amp; X-Rays · ' + all.length + '</h2><span class="sp"></span><div class="chips">' + ['All'].concat(FILE_KINDS).map(x => '<button class="pill' + (k === x ? ' on' : '') + '" data-chip="pfl.k" data-v="' + x + '">' + x + '</button>').join('') + '</div>' +
    '<button class="btn dark sm" data-act="fileUp">＋ Upload</button></div>' +
    (list.length ? '<div class="fgrid">' + list.map(f => '<button class="ftile" data-act="fileView" data-id="' + f.id + '"><div class="fth">' + fileThumb(f) + '</div><div class="fmeta"><span class="tag">' + esc(f.kind) + '</span><b>' + esc(f.desc || f.name) + '</b><small>' + esc(dShort(f.date)) + (f.imported ? ' · imported' : '') + '</small></div></button>').join('') + '</div>'
      : '<div class="fempty"><p class="muted">' + (all.length ? 'No ' + esc(k) + ' files.' : 'No files yet. Upload X-rays, charts, photos, consent forms or lab results.') + '</p></div>') +
    '<div class="muted sm" style="margin-top:12px">Saved in your Google Drive ▸ ' + esc(S.clinic.name) + ' - DenVoyage Records ▸ Patient Files ▸ ' + esc(pno(p) + ' ' + nameOf(p)) + '</div>' +
    (rm.length ? '<details class="rmd"><summary>Removed files (' + rm.length + ')</summary>' + rm.map(f => '<div class="row-between"><span>' + esc(f.kind + ' · ' + (f.desc || f.name)) + '</span><button class="btn ghost sm" data-act="fileRestore" data-id="' + f.id + '">Restore</button></div>').join('') + '</details>' : '') + '</div>';
}
function fupHtml() {
  const p = S.patients.get(S.route.id), f = F('fu'); if (!f.kind) f.kind = 'X-Ray'; if (!f.date) f.date = today();
  const list = FUP.files.map((x, i) => '<div class="fq"><div class="fqt">' + (x.thumb ? '<img src="' + x.thumb + '">' : fileIcon({ name: x.file.name, mime: x.file.type })) + '</div><div style="flex:1;min-width:0"><b>' + esc(x.file.name) + '</b><small>' + (x.file.size / 1048576).toFixed(1) + ' MB · ' + esc(x.status || 'Ready') + (x.pct && x.pct < 100 ? ' ' + x.pct + '%' : '') + '</small>' + (x.pct ? '<div class="fqb"><i style="width:' + x.pct + '%"></i></div>' : '') + '</div>' + (FUP.busy ? '' : '<button class="link" data-act="fupDrop" data-v="' + i + '">Remove</button>') + '</div>').join('');
  return '<div class="mbox wide"><h2>Upload to ' + esc(nameOf(p)) + '</h2>' +
    '<label class="dropz" id="fdrop"><input type="file" multiple accept="image/*,application/pdf,.pdf,.dcm,.heic,.heif,.tif,.tiff" data-file="fupPick" hidden><b>Drop files here</b> or <span class="lnk">choose files</span><small>Pictures (JPG, PNG, HEIC) and PDF · up to 20 MB each · several at once</small></label>' +
    '<div class="btnrow" style="justify-content:center;margin-top:8px"><label class="btn ghost sm file">📷 Take Photo<input type="file" accept="image/*" capture="environment" data-file="fupPick" hidden></label></div>' +
    (list ? '<div class="fql">' + list + '</div>' : '') +
    fld('Type', chips('fu.kind', FILE_KINDS)) + '<div class="row2">' + fld('Description', inp('fu.desc', { ph: 'e.g. Panoramic, Periapical #36' })) + fld('Date Taken', inp('fu.date', { type: 'date' })) + '</div>' +
    '<div class="muted sm" style="margin-top:8px">Large phone photos are made smaller so they upload fast; X-rays and PDFs are kept as they are. Uploading needs internet.</div>' +
    '<div class="actions"><button class="btn ghost" data-act="closeM"' + (FUP.busy ? ' disabled' : '') + '>Cancel</button><button class="btn dark" data-act="fupGo"' + (FUP.busy || !FUP.files.length ? ' disabled' : '') + '>' + (FUP.busy ? 'Uploading…' : 'Upload ' + FUP.files.length + ' File' + (FUP.files.length === 1 ? '' : 's')) + '</button></div></div>';
}
function fviewHtml() {
  const f = S.files.get(S.modal.id); if (!f) return '';
  const body = S.modal.url ? (isImg(f) ? '<div class="fvi' + (S.modal.zoom ? ' z' : '') + '" data-act="fileZoom"><img src="' + S.modal.url + '"></div>' : /pdf/i.test(f.mime) ? '<iframe class="fvp" src="' + S.modal.url + '"></iframe>' : '<div class="fve">' + fileIcon(f) + '<p class="muted">This kind of file can\'t be shown here. Download it or open it in Google Drive.</p></div>')
    : S.modal.err ? '<div class="fve"><p class="muted">' + esc(S.modal.err) + '</p></div>' : '<div class="fve"><div class="spin"></div></div>';
  return '<div class="mbox xl"><div class="row-between"><div><span class="tag">' + esc(f.kind) + '</span> <b>' + esc(f.desc || f.name) + '</b><div class="muted sm">' + esc(dLong(f.date)) + ' · ' + esc(f.name) + ' · ' + (f.size ? (f.size / 1048576).toFixed(1) + ' MB' : '') + ' · ' + esc(whoName(f.by)) + '</div></div><button class="btn ghost sm" data-act="closeM">Close</button></div>' + body +
    '<div class="btnrow">' + (S.modal.url ? '<a class="btn ghost sm" href="' + S.modal.url + '" download="' + esc(f.name) + '">Download</a>' : '') + '<a class="btn ghost sm" href="https://drive.google.com/file/d/' + esc(f.driveId) + '/view" target="_blank" rel="noopener">Open in Google Drive</a>' + (isImg(f) && S.modal.url ? '<button class="btn ghost sm" data-act="filePrint">Print</button>' : '') +
    (isAdmin() ? '<span class="sp"></span><button class="btn ghost sm red" data-act="fileRemove" data-id="' + f.id + '">Remove</button>' : '') + '</div></div>';
}
async function shrinkImage(file, max, q) {
  const { img } = await fileToImage(file); const sc = Math.min(1, max / Math.max(img.width, img.height));
  const c = canvasOf(Math.round(img.width * sc), Math.round(img.height * sc)), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return { url: c.toDataURL('image/jpeg', q), w: img.width, h: img.height };
}
async function stageFiles(list) {
  for (const file of Array.from(list)) {
    if (file.size > FILE_MAX) { toast(esc(file.name) + ' is bigger than 20 MB.'); continue; }
    const x = { file: file, thumb: '' };
    if (/^image\/(jpeg|png|gif|webp|bmp)/.test(file.type)) { try { x.thumb = (await shrinkImage(file, 320, .72)).url; } catch (e) { } }
    FUP.files.push(x);
  }
  rerender();
}
async function ensureFileFolders(p) {
  if (!S.clinic.filesFolder) { const id = await driveFolder('Patient Files'); await commit('clinic.set', 'clinic', { filesFolder: id }, { force: true }); }
  if (!S.clinic.thumbFolder) { const id = await driveFolder('_thumbnails', S.clinic.filesFolder); await commit('clinic.set', 'clinic', { thumbFolder: id }, { force: true }); }
  if (!p.fileFolder) { const id = await driveFolder((pno(p) + ' ' + nameOf(p)).trim(), S.clinic.filesFolder); await commit('patient.update', p.id, { fileFolder: id }, { force: true }); }
  return S.patients.get(p.id).fileFolder;
}
/** Uploads one file for a patient (also used by Bring In Records). */
async function uploadPatientFile(p, file, meta, onPct) {
  const folder = await ensureFileFolders(p);
  let blob = file, name = file.name, thumb = meta.thumb || '';
  if (/^image\/(jpeg|png|webp)/.test(file.type) && meta.kind === 'Photo' && file.size > 1.5 * 1048576) { try { const r = await shrinkImage(file, 2400, .85); blob = dataUrlToBlob(r.url); name = name.replace(/\.\w+$/, '') + '.jpg'; } catch (e) { } }
  if (!thumb && /^image\/(jpeg|png|gif|webp|bmp)/.test(file.type)) { try { thumb = (await shrinkImage(file, 320, .72)).url; } catch (e) { } }
  const driveId = await driveUploadAny(name, blob, [folder], onPct);
  let thumbId = '';
  if (thumb) { thumbId = await driveUpload('thumb-' + driveId + '.jpg', dataUrlToBlob(thumb), { parents: [S.clinic.thumbFolder] }); S.imgs[thumbId] = thumb; await idbWrite([{ kv: 'img:' + thumbId, value: thumb }]); }
  const id = uid();
  await commit('file.add', id, { pid: p.id, kind: meta.kind, desc: meta.desc || '', date: meta.date || today(), name: name, mime: blob.type || file.type || '', size: blob.size, driveId: driveId, thumbId: thumbId, imported: !!meta.imported });
  return id;
}
let thumbLoading = false;
function loadThumbs() {
  if (thumbLoading) return;
  const need = Array.from(document.querySelectorAll('.ftile')).map(b => S.files.get(b.dataset.id)).filter(f => f && f.thumbId && !S.imgs[f.thumbId]).slice(0, 24);
  if (!need.length || !tokenOk()) return; thumbLoading = true;
  Promise.all(need.map(f => imgUrl(f.thumbId))).then(r => { thumbLoading = false; if (r.some(Boolean)) rerender(); });
}
const _ar0 = afterRender; afterRender = function () { _ar0(); loadThumbs(); };
const _mh0 = modalHtml; modalHtml = function () { return S.modal.k === 'fup' ? fupHtml() : S.modal.k === 'fview' ? fviewHtml() : _mh0(); };
Object.assign(ACT, {
  fileUp: () => { if (!canWrite()) return fail(new ReadOnly()); FUP.files = []; FUP.busy = false; S.f.fu = {}; S.modal = { k: 'fup' }; rerender(); },
  fupDrop: el => { FUP.files.splice(Number(el.dataset.v), 1); rerender(); },
  fupGo: async () => {
    const p = S.patients.get(S.route.id), f = F('fu'); if (!FUP.files.length || FUP.busy) return;
    if (!navigator.onLine || !tokenOk()) return toast('Uploading needs internet and the Google connection.');
    FUP.busy = true; rerender(); let ok = 0;
    for (const x of FUP.files) {
      if (x.done) continue; x.status = 'Uploading'; x.pct = 1; rerender();
      try { await uploadPatientFile(p, x.file, { kind: f.kind || 'X-Ray', desc: String(f.desc || '').trim(), date: f.date || today(), thumb: x.thumb }, pct => { x.pct = Math.max(1, pct); const m = $('#modal'); if (m) m.innerHTML = fupHtml(); }); x.done = true; x.status = 'Uploaded'; x.pct = 100; ok++; }
      catch (e) { x.status = 'Not uploaded: ' + (e instanceof NeedAuth ? 'reconnect Google' : e instanceof ReadOnly ? 'read-only' : e.message); x.pct = 0; }
      rerender();
    }
    FUP.busy = false;
    if (FUP.files.every(x => x.done)) { S.modal = null; S.route.tab = 'files'; rerender(); toast(ok + ' file' + (ok === 1 ? '' : 's') + ' uploaded.'); } else rerender();
  },
  fileView: async el => {
    const f = S.files.get(el.dataset.id); S.modal = { k: 'fview', id: f.id }; rerender();
    try { const r = await gfetch('GET', API.drive + '/' + f.driveId + '?alt=media'), b = await r.blob(); if (S.modal && S.modal.id === f.id) { S.modal.url = URL.createObjectURL(new Blob([b], { type: f.mime || b.type })); rerender(); } }
    catch (e) { if (S.modal && S.modal.id === f.id) { S.modal.err = e instanceof NeedAuth ? 'Reconnect Google to open this file.' : 'Could not open the file: ' + e.message; rerender(); } }
  },
  fileZoom: () => { S.modal.zoom = !S.modal.zoom; rerender(); },
  filePrint: () => { const w = window.open('', '_blank'); if (!w) return toast('Allow pop-ups to print.'); w.document.write('<img src="' + S.modal.url + '" style="max-width:100%" onload="window.print()">'); w.document.close(); },
  fileRemove: async el => {
    const id = el.dataset.id; if (!isAdmin()) return;
    try { await commit('file.remove', id, {}); S.modal = null; rerender(); toast('File removed.', { label: 'Undo', fn: () => commit('file.restore', id, {}).then(rerender).catch(fail) }); } catch (e) { fail(e); }
  },
  fileRestore: async el => { try { await commit('file.restore', el.dataset.id, {}); rerender(); toast('File restored.'); } catch (e) { fail(e); } }
});
document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.file === 'fupPick' && t.files && t.files.length) { e.stopImmediatePropagation(); const l = Array.from(t.files); t.value = ''; stageFiles(l); } }, true);
document.addEventListener('dragover', e => { if (e.target.closest && e.target.closest('.dropz')) { e.preventDefault(); e.target.closest('.dropz').classList.add('over'); } });
document.addEventListener('dragleave', e => { if (e.target.closest && e.target.closest('.dropz')) e.target.closest('.dropz').classList.remove('over'); });
/* A file dropped outside the box must never open in the tab (that would leave the app). While Upload is open, a drop anywhere adds the files. */
const hasFiles = e => e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0;
window.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
window.addEventListener('drop', e => { if (!hasFiles(e) || (e.target.closest && e.target.closest('.dropz'))) return; e.preventDefault(); if (S.modal && S.modal.k === 'fup' && !FUP.busy) stageFiles(e.dataTransfer.files); });
document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('.dropz'); if (!d) return; e.preventDefault(); d.classList.remove('over'); if (d.id === 'fdrop') stageFiles(e.dataTransfer.files); else if (window.onImportDrop) window.onImportDrop(e.dataTransfer); });
