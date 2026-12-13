/* DenVoyage 0.6.1 · Treatment History document, PDFs, and sending documents to patients:
   by email from the clinic's own Gmail (PDF attached), or by Messenger (share on phones, download + open on computers). */
const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.send';
const PDF_LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
const SEND = { doc: null, gtok: null, busy: '' };

function histDoc(doc) {
  const p = S.patients.get(doc.pid) || {}, list = ents('tx', doc.pid).filter(e => e.date <= doc.date).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.at < b.at ? -1 : 1);
  const al = (p.allergies || []).filter(a => a !== 'None').concat(p.allergyOther ? [p.allergyOther] : []), co = p.conditions || [];
  return '<div class="doc a4">' + docHead() + '<div class="ti" style="font-size:20px;letter-spacing:4px">TREATMENT HISTORY</div><div class="nb">' + esc(docNo(doc)) + ' · AS OF ' + esc(dLong(doc.date).toUpperCase()) + '</div>' +
    '<p style="margin:20px 0 6px"><b>' + esc(fullName(p)) + '</b> · ' + esc(pno(p)) + (p.birth ? ' · born ' + esc(dLong(p.birth)) : '') + '<br><span style="color:#667085;font-size:11px">' + esc([p.sex, addrOf(p), p.mobile].filter(Boolean).join(' · ')) + '</span></p>' +
    (al.length || co.length ? '<div style="margin:8px 0 12px;font-size:11px">' + (al.length ? '<span style="color:#b42318;font-weight:600">⚠ Allergies: ' + esc(al.join(', ')) + '</span>' : '') + (al.length && co.length ? ' &nbsp;·&nbsp; ' : '') + (co.length ? '<span><b>Medical conditions:</b> ' + esc(co.join(', ')) + '</span>' : '') + '</div>' : '') +
    (list.length ? '<table class="t"><tr><th>DATE</th><th>TREATMENT</th><th>TOOTH</th><th>SURFACE</th><th>NOTES</th></tr>' + list.map(e => '<tr><td style="white-space:nowrap">' + esc(dShort(e.date)) + '</td><td><b>' + esc((e.treatments || []).join(', ')) + '</b></td><td>' + esc(e.tooth || '') + '</td><td>' + esc(e.surface || '') + '</td><td style="color:#475467">' + esc(String(e.notes || '').replace(/^From [^·]+· ?/, '')) + '</td></tr>').join('') + '</table>' : '<p style="color:#667085">No treatments recorded yet.</p>') +
    '<div style="margin-top:36px;display:flex;justify-content:flex-end"><div style="text-align:center;min-width:220px">' + (S.dentist.sigId && S.imgs[S.dentist.sigId] ? '<img src="' + S.imgs[S.dentist.sigId] + '" style="height:54px">' : '<div style="height:54px"></div>') + '<div style="border-top:1px solid #14181f;padding-top:4px;font-weight:600;font-size:11.5px">' + esc(S.dentist.printed || S.dentist.name || '') + '</div><div style="font-size:10px;color:#667085">' + esc([S.dentist.prc ? 'PRC No. ' + S.dentist.prc : '', S.dentist.ptr ? 'PTR No. ' + S.dentist.ptr : ''].filter(Boolean).join(' · ')) + '</div></div></div>' +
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
  bar.querySelector('[data-act="closeDoc"]').insertAdjacentHTML('afterend', '<button class="btn ghost sm" data-act="sendEmail" data-id="' + d.id + '">✉ Email to Patient</button><button class="btn ghost sm" data-act="sendMsgr" data-id="' + d.id + '">Messenger</button><button class="btn ghost sm" data-act="pdfDl" data-id="' + d.id + '">Download PDF</button>');
  if ((d.sent || []).length) bar.querySelector('b').insertAdjacentHTML('afterend', '<span class="muted sm" style="margin-left:8px">✓ sent ' + esc(d.sent.map(x => x.via + (x.to ? ' to ' + x.to : '')).join(', ')) + '</span>');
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
function pdfName(d) { const p = S.patients.get(d.pid) || {}; return (DOC_NAMES[d.type] + ' ' + docNo(d) + ' - ' + nameOf(p)).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .,\-]/g, '') + '.pdf'; }
function b64utf8(s) { return btoa(unescape(encodeURIComponent(s))); }
function b64blob(b) { return blobToDataUrl(b).then(u => u.split(',')[1]); }
const wrap76 = s => s.replace(/.{1,76}/g, '$&\r\n');
function gmailToken() {
  if (SEND.gtok && SEND.gtok.exp > Date.now() + 60000) return Promise.resolve(SEND.gtok.access_token);
  return new Promise((res, rej) => {
    const tc = google.accounts.oauth2.initTokenClient({ client_id: CFG.CLIENT_ID, scope: GMAIL_SCOPE, include_granted_scopes: true,
      callback: r => { if (r.error) return rej(new Error('Gmail permission was not given.')); if (google.accounts.oauth2.hasGrantedAllScopes && !google.accounts.oauth2.hasGrantedAllScopes(r, GMAIL_SCOPE)) return rej(new Error('Tick “Send email on your behalf” so DenVoyage can send from your Gmail.')); SEND.gtok = { access_token: r.access_token, exp: Date.now() + (Number(r.expires_in) || 3500) * 1000 }; res(r.access_token); },
      error_callback: () => rej(new Error('The Google window closed.')) });
    tc.requestAccessToken({ login_hint: S.meta.email, prompt: '' });
  });
}
async function sendGmail(to, subject, html, file, fname) {
  const tok = await gmailToken(), bd = 'dvb' + uid(), att = wrap76(await b64blob(file));
  const mime = ['To: ' + to, 'Subject: =?UTF-8?B?' + b64utf8(subject) + '?=', 'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="' + bd + '"', '', '--' + bd, 'Content-Type: text/html; charset="UTF-8"', 'Content-Transfer-Encoding: base64', '', wrap76(b64utf8(html)),
    '--' + bd, 'Content-Type: application/pdf; name="' + fname + '"', 'Content-Disposition: attachment; filename="' + fname + '"', 'Content-Transfer-Encoding: base64', '', att, '--' + bd + '--', ''].join('\r\n');
  const raw = b64utf8(mime).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ raw: raw }) });
  if (r.status === 401 || r.status === 403) { SEND.gtok = null; throw new Error('Gmail did not allow sending. Tap Send again and allow “Send email on your behalf”.'); }
  if (!r.ok) throw new Error('Gmail ' + r.status + ': ' + (await r.text()).slice(0, 160));
}
function sendHtml() {
  const d = S.docs.get(S.modal.id), p = S.patients.get(d.pid) || {}, f = F('snd');
  return '<div class="mbox wide"><h2>Email ' + esc(DOC_NAMES[d.type]) + ' to Patient</h2><div class="muted sm">From your clinic\'s Gmail: <b>' + esc(S.meta.email) + '</b> · ' + esc(docNo(d)) + ' attached as PDF</div>' +
    fld('To', inp('snd.to', { mode: 'email', ph: 'patient@gmail.com' })) + (String(f.to || '').trim() && String(f.to).trim().toLowerCase() !== String(p.email || '').toLowerCase() ? '<label class="ck"><input type="checkbox" data-f="snd.save"' + (f.save !== false ? ' checked' : '') + '> Save this email to ' + esc(fullName(p)) + '\'s record</label>' : '') +
    fld('Subject', inp('snd.subject')) + fld('Message', '<textarea class="in" rows="5" data-f="snd.msg" id="i_snd_msg">' + esc(v('snd.msg')) + '</textarea>') +
    '<div class="note" style="margin-top:10px">The first time, Google asks you to allow DenVoyage to <b>send email on your behalf</b>. DenVoyage only sends the emails you send here; it never reads your inbox.</div>' +
    (SEND.err ? '<div class="note bad">' + esc(SEND.err) + '</div>' : '') +
    '<div class="actions"><button class="btn ghost" data-act="closeM">Cancel</button><button class="btn dark" data-act="sendGo"' + (SEND.busy ? ' disabled' : '') + '>' + (SEND.busy ? esc(SEND.busy) : 'Send Email') + '</button></div></div>';
}
const _mh2 = modalHtml; modalHtml = function () { return S.modal.k === 'send' ? sendHtml() : _mh2(); };
const _nd = ACT.newDoc; ACT.newDoc = el => el.dataset.v === 'hist' ? issueDoc('hist', S.route.id, today(), {}) : _nd(el);
Object.assign(ACT, {
  sendEmail: el => {
    const d = S.docs.get(el.dataset.id), p = S.patients.get(d.pid) || {};
    S.f.snd = { to: p.email || '', subject: DOC_NAMES[d.type] + ' from ' + S.clinic.name, msg: 'Hi ' + (p.first || '') + ',\n\nAttached is your ' + DOC_NAMES[d.type].toLowerCase() + ' (' + docNo(d) + ') from ' + S.clinic.name + ', dated ' + dLong(d.date) + '.\n\nThank you,\n' + S.clinic.name + (S.clinic.phone ? '\n' + S.clinic.phone : ''), save: true };
    SEND.err = ''; SEND.busy = ''; closeDoc(); S.modal = { k: 'send', id: d.id }; rerender();
  },
  sendGo: async () => {
    const d = S.docs.get(S.modal.id), p = S.patients.get(d.pid) || {}, f = F('snd'), to = String(f.to || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) { SEND.err = 'Type the patient\'s email address.'; return rerender(); }
    if (!navigator.onLine) { SEND.err = 'Sending needs internet.'; return rerender(); }
    SEND.err = ''; SEND.busy = 'Making the PDF…'; rerender();
    try {
      const file = await pdfOf(d); SEND.busy = 'Sending…'; rerender();
      const body = '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#14181f">' + esc(f.msg || '').replace(/\n/g, '<br>') + '</div>';
      await sendGmail(to, String(f.subject || DOC_NAMES[d.type]).trim(), body, file, pdfName(d));
      const chs = [{ type: 'doc.sent', eid: d.id, data: { to: to, via: 'email' } }];
      if (to.toLowerCase() !== String(p.email || '').toLowerCase() && f.save !== false && p.id) chs.push({ type: 'patient.update', eid: p.id, data: { email: to } });
      await commitMany(chs, { force: true }); SEND.busy = ''; S.modal = null; rerender(); toast('Sent to ' + esc(to) + ' from your Gmail.');
    } catch (e) { SEND.busy = ''; SEND.err = e.message; rerender(); }
  },
  sendMsgr: async el => {
    const d = S.docs.get(el.dataset.id); toast('Making the PDF…');
    try {
      const blob = await pdfOf(d), file = new File([blob], pdfName(d), { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: DOC_NAMES[d.type], text: DOC_NAMES[d.type] + ' from ' + S.clinic.name }); }
      else { dlBlob(blob, file.name); window.open('https://www.messenger.com/', '_blank', 'noopener'); toast('PDF downloaded. In Messenger, open the patient\'s chat and attach it.'); }
      await commit('doc.sent', d.id, { to: '', via: 'Messenger' }, { force: true });
    } catch (e) { if (e && e.name === 'AbortError') return; toast(esc(e.message)); }
  },
  pdfDl: async el => { const d = S.docs.get(el.dataset.id); toast('Making the PDF…'); try { dlBlob(await pdfOf(d), pdfName(d)); } catch (e) { toast(esc(e.message)); } }
});
function dlBlob(b, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.f === 'snd.save') setF('snd.save', t.checked); }, true);
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.f === 'snd.to') { clearTimeout(t._rt); t._rt = setTimeout(rerender, 400); } });
