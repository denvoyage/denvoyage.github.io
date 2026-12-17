/* DenVoyage 0.6.3 · Treatment History document, PDFs, and sharing documents with patients.
   Share: the PDF is made on this device. Phones and tablets open their share sheet (Messenger, Viber, Gmail…);
   computers download the PDF and open the email app with the patient's address filled in. DenVoyage itself sends nothing. */
const PDF_LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
const SEND = { doc: null, busy: '', file: null, err: '' };

function histDoc(doc) {
  const p = S.patients.get(doc.pid) || {}, list = ents('tx', doc.pid).filter(e => e.date <= doc.date).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.at < b.at ? -1 : 1);
  const al = (p.allergies || []).filter(a => a !== 'None').concat(p.allergyOther ? [p.allergyOther] : []), co = p.conditions || [];
  return '<div class="doc a4">' + docHead() + '<div class="ti" style="font-size:20px;letter-spacing:4px">TREATMENT HISTORY</div><div class="nb">' + esc(docNo(doc)) + ' · AS OF ' + esc(dLong(doc.date).toUpperCase()) + '</div>' +
    '<p style="margin:20px 0 6px"><b>' + esc(fullName(p)) + '</b> · ' + esc(pno(p)) + (p.birth ? ' · born ' + esc(dLong(p.birth)) : '') + '<br><span style="color:#667085;font-size:11px">' + esc([p.sex, addrOf(p), p.mobile].filter(Boolean).join(' · ')) + '</span></p>' +
    (al.length || co.length ? '<div style="margin:8px 0 12px;font-size:11px">' + (al.length ? '<span style="color:#b42318;font-weight:600">⚠ Allergies: ' + esc(al.join(', ')) + '</span>' : '') + (al.length && co.length ? ' &nbsp;·&nbsp; ' : '') + (co.length ? '<span><b>Medical conditions:</b> ' + esc(co.join(', ')) + '</span>' : '') + '</div>' : '') +
    (list.length ? '<table class="t"><tr><th>DATE</th><th>TREATMENT</th><th>TOOTH</th><th>SURFACE</th><th>NOTES</th></tr>' + list.map(e => '<tr><td style="white-space:nowrap">' + esc(dShort(e.date)) + '</td><td><b>' + esc((e.treatments || []).join(', ')) + '</b></td><td>' + esc(e.tooth || '') + '</td><td>' + esc(e.surface || '') + '</td><td style="color:#475467">' + esc(String(e.notes || '').replace(/^From [^·]+· ?/, '')) + '</td></tr>').join('') + '</table>' : '<p style="color:#667085">No treatments recorded yet.</p>') +
    '<div style="margin-top:36px;display:flex;justify-content:flex-end"><div style="text-align:center;min-width:220px">' + (dentRec(doc.dent).sigId && S.imgs[dentRec(doc.dent).sigId] ? '<img src="' + S.imgs[dentRec(doc.dent).sigId] + '" style="height:54px">' : '<div style="height:54px"></div>') + '<div style="border-top:1px solid #14181f;padding-top:4px;font-weight:600;font-size:11.5px">' + esc(dentRec(doc.dent).printed || dentRec(doc.dent).name || '') + '</div><div style="font-size:10px;color:#667085">' + esc([dentRec(doc.dent).prc ? 'PRC No. ' + dentRec(doc.dent).prc : '', dentRec(doc.dent).ptr ? 'PTR No. ' + dentRec(doc.dent).ptr : ''].filter(Boolean).join(' · ')) + '</div></div></div>' +
    '<div class="ft"><span>' + list.length + ' treatment' + (list.length === 1 ? '' : 's') + ' as of ' + esc(dLong(doc.date)) + '</span><span>Issued through DenVoyage</span></div></div>';
}
const _docHtml0 = docHtml; docHtml = function (doc) { SEND.doc = doc.id; return doc.type === 'hist' ? histDoc(doc) : _docHtml0(doc); };
const docSize = d => d.type === 'rx' || d.type === 'receipt' ? 'A5' : 'A4';
const _showDoc0 = showDoc;
showDoc = async function (html, title, size) {
  SEND.doc = null; await _showDoc0(html, title, size);
  const d = SEND.doc && S.docs.get(SEND.doc), bar = document.querySelector('#printv .pv-bar');
  if (!d || !bar || d.type === 'receipt' && !perm('receipts')) return;
  const p = S.patients.get(d.pid) || {};
  bar.querySelector('[data-act="closeDoc"]').insertAdjacentHTML('afterend', '<button class="btn ghost sm" data-act="shareDoc" data-id="' + d.id + '">↗ Share with Patient</button><button class="btn ghost sm" data-act="pdfDl" data-id="' + d.id + '">Download PDF</button>');
  if ((d.sent || []).length) bar.querySelector('b').insertAdjacentHTML('afterend', '<span class="muted sm" style="margin-left:8px">✓ sent ' + esc(d.sent.map(x => viaName(x.via) + (x.to ? ' to ' + x.to : '')).join(', ')) + '</span>');
};
async function pdfOf(d) {
  await Promise.all(PDF_LIBS.map(loadScript));
  await Promise.all([imgUrl(S.clinic.logoId), imgUrl(S.dentist.sigId)].concat((S.clinic.qrs || []).map(q => imgUrl(q.id))));
  const size = docSize(d), wmm = size === 'A5' ? 148 : 210, hmm = size === 'A5' ? 210 : 297, box = document.createElement('div');
  box.setAttribute('style', brandVars() + ';position:fixed;left:-10000px;top:0;background:#fff');
  box.innerHTML = '<style>' + DOC_CSS + '</style>' + docHtml(d); document.body.appendChild(box);
  try {
    await new Promise(r => setTimeout(r, 60)); await Promise.all(Array.from(box.querySelectorAll('img')).map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    const el = box.querySelector('.doc'), cv = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
    const pdf = new jspdf.jsPDF({ unit: 'mm', format: size.toLowerCase() }), pxPerMm = cv.width / wmm, pageH = Math.floor(hmm * pxPerMm);
    for (let y = 0, i = 0; y < cv.height; y += pageH, i++) {
      const h = Math.min(pageH, cv.height - y), part = document.createElement('canvas'); part.width = cv.width; part.height = h;
      const x = part.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, part.width, h); x.drawImage(cv, 0, y, cv.width, h, 0, 0, cv.width, h);
      if (i) pdf.addPage(); pdf.addImage(part.toDataURL('image/jpeg', .88), 'JPEG', 0, 0, wmm, h / pxPerMm);
      if (h < pageH * .02) break;
    }
    return pdf.output('blob');
  } finally { box.remove(); }
}
function pdfName(d) { const p = S.patients.get(d.pid) || {}; return (DOC_NAMES[d.type] + ' ' + docNo(d) + ' - ' + nameOf(p)).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .,\-]/g, '').replace(/[. ]+$/, '') + '.pdf'; }
function viaName(v) { return v === 'share' ? 'Share' : v === 'email' ? 'email' : v || ''; }
const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'], { type: 'application/pdf' })], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; } };
function shareMsg(d) { const p = S.patients.get(d.pid) || {}; return 'Hi ' + (p.first || '') + ',\n\nAttached is your ' + DOC_NAMES[d.type].toLowerCase() + ' (' + docNo(d) + ') from ' + S.clinic.name + ', dated ' + dLong(d.date) + '.\n\nThank you,\n' + S.clinic.name + (S.clinic.phone ? '\n' + S.clinic.phone : ''); }
function shareHtml() {
  const d = S.docs.get(S.modal.id), p = S.patients.get(d.pid) || {}, f = F('snd'), ready = !!(SEND.file && SEND.file.id === d.id), phone = canShareFiles();
  const head = '<div class="mbox narrow"><h2>Share ' + esc(DOC_NAMES[d.type]) + '</h2><div class="muted sm">' + esc(fullName(p)) + ' · ' + esc(docNo(d)) + ' as PDF</div>';
  const err = SEND.err ? '<div class="note bad">' + esc(SEND.err) + '</div>' : '';
  if (!ready) return head + '<div class="fve" style="min-height:120px"><div class="spin"></div><p class="muted sm">Making the PDF…</p></div>' + err + '<div class="actions"><button class="btn ghost" data-act="closeM">Cancel</button><span></span></div></div>';
  if (phone) return head + '<p class="muted" style="line-height:1.6;margin-top:12px">Choose Messenger, Viber, Gmail or any app on this device, then pick the patient.</p>' + err +
    '<div class="actions"><button class="btn ghost" data-act="closeM">Cancel</button><button class="btn dark" data-act="shareGo">↗ Share PDF</button></div></div>';
  return head + fld('Patient\'s Email', inp('snd.to', { mode: 'email', ph: 'patient@gmail.com' })) +
    (String(f.to || '').trim() && String(f.to).trim().toLowerCase() !== String(p.email || '').toLowerCase() ? '<label class="ck"><input type="checkbox" data-f="snd.save"' + (f.save !== false ? ' checked' : '') + '> Save this email to ' + esc(fullName(p)) + '\'s record</label>' : '') +
    '<p class="muted sm" style="line-height:1.6;margin-top:10px">The PDF is saved to this computer and your email app opens with a ready message. Attach the PDF (it is in Downloads) and tap Send.</p>' + err +
    '<div class="actions"><button class="btn ghost" data-act="shareMsgr">Messenger Instead</button><button class="btn dark" data-act="shareMail">Download PDF &amp; Open Email</button></div></div>';
}
const _mh2 = modalHtml; modalHtml = function () { return S.modal.k === 'send' ? shareHtml() : _mh2(); };
const _nd = ACT.newDoc; ACT.newDoc = el => el.dataset.v === 'hist' ? issueDoc('hist', S.route.id, today(), {}) : _nd(el);
async function logSent(d, via, to, extra) { try { await commitMany([{ type: 'doc.sent', eid: d.id, data: { to: to || '', via: via } }].concat(extra || []), { force: true }); } catch (e) { fail(e); } }
Object.assign(ACT, {
  shareDoc: async el => {
    const d = S.docs.get(el.dataset.id), p = S.patients.get(d.pid) || {};
    S.f.snd = { to: p.email || '', save: true }; SEND.err = ''; SEND.file = null; closeDoc(); S.modal = { k: 'send', id: d.id }; rerender();
    try { const blob = await pdfOf(d); SEND.file = { id: d.id, file: new File([blob], pdfName(d), { type: 'application/pdf' }) }; }
    catch (e) { SEND.err = 'Could not make the PDF: ' + e.message; }
    if (S.modal && S.modal.k === 'send') rerender();
  },
  shareGo: async () => {   // runs straight from the tap, so phones allow the share sheet
    const d = S.docs.get(S.modal.id), file = SEND.file && SEND.file.file; if (!file) return;
    try { await navigator.share({ files: [file], title: DOC_NAMES[d.type], text: DOC_NAMES[d.type] + ' from ' + S.clinic.name }); S.modal = null; rerender(); toast('Shared.'); await logSent(d, 'share'); }
    catch (e) { if (e && e.name === 'AbortError') return; SEND.err = e.message; rerender(); }
  },
  shareMail: async () => {
    const d = S.docs.get(S.modal.id), p = S.patients.get(d.pid) || {}, f = F('snd'), to = String(f.to || '').trim(), file = SEND.file && SEND.file.file; if (!file) return;
    if (to && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) { SEND.err = 'Check the email address.'; return rerender(); }
    dlBlob(file, file.name);
    const subj = DOC_NAMES[d.type] + ' from ' + S.clinic.name, body = shareMsg(d) + '\n\n(PDF attached: ' + file.name + ')';
    const a = document.createElement('a'); a.href = 'mailto:' + encodeURIComponent(to).replace(/%40/g, '@') + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body); a.click();
    S.modal = null; rerender(); toast('PDF saved to Downloads. Attach it in the email that opened, then send.');
    await logSent(d, 'email', to, to && to.toLowerCase() !== String(p.email || '').toLowerCase() && f.save !== false && p.id ? [{ type: 'patient.update', eid: p.id, data: { email: to } }] : []);
  },
  shareMsgr: async () => {
    const d = S.docs.get(S.modal.id), file = SEND.file && SEND.file.file; if (!file) return;
    dlBlob(file, file.name); window.open('https://www.messenger.com/', '_blank', 'noopener');
    S.modal = null; rerender(); toast('PDF saved to Downloads. In Messenger, open the patient\'s chat and attach it.');
    await logSent(d, 'share');
  },
  pdfDl: async el => { const d = S.docs.get(el.dataset.id); toast('Making the PDF…'); try { dlBlob(await pdfOf(d), pdfName(d)); } catch (e) { toast(esc(e.message)); } }
});
function dlBlob(b, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.f === 'snd.save') setF('snd.save', t.checked); }, true);
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.f === 'snd.to') { clearTimeout(t._rt); t._rt = setTimeout(rerender, 400); } });
