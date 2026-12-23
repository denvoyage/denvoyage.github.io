/* DenVoyage 0.7.7 · Help & Support, Delete Account. */
const HELP_TOPICS = ['Getting Started', 'Appointments', 'Patients', 'Payments', 'Documents', 'Plan & Billing', 'Account', 'Importing'];
const HELP = [
  ['Getting Started', 'How do I add a second dentist or staff?', 'Settings ▸ Team &amp; Security. The Clinic plan has 2 dentists and 2 staff. Set each name and PIN there. Dentist 2 adds a PRC number and signature so documents can be issued in their name. Staff use this clinic\'s devices and tap their name on the "Who is using DenVoyage?" screen.'],
  ['Appointments', 'How do I send a reminder?', 'Open Appointments, tap Remind on the appointment, then choose SMS, Viber, WhatsApp or Messenger &amp; More. The message is ready; just press send on your phone. It costs nothing extra and DenVoyage marks it as reminded.'],
  ['Appointments', 'How does the daily queue work?', 'Home ▸ Today\'s Queue lists today\'s patients. Tap Arrived when they come in (waiting time shows), In Chair when you start, and Done when finished. Tap Walk-In for a patient without an appointment.'],
  ['Appointments', 'How do patients pre-register?', 'Settings ▸ Online Booking ▸ Patient Pre-Registration (clinics only). Turn it on and share the link or QR. Patients fill in their details and medical history on their phone; you review each one in Pre-Registrations, then add it as a new patient or update their record.'],
  ['Appointments', 'How do I send check-up and birthday reminders?', 'Home ▸ More ▸ Patient Reminders. Due for Check-Up lists patients whose last cleaning was 6 or more months ago (you can change this). Birthdays lists this week\'s birthdays. Tap Remind or Greet to send from your own phone, at no extra cost.'],
  ['Documents', 'Can I add a medicine that is not on the list?', 'Yes. In New Prescription, choose ✎ Add Your Own Medicine, type the name, strength and form. It is saved to your clinic\'s list. Save a set you often give (e.g. Post-Extraction) with ★ Save Favorite.'],
  ['Documents', 'Can I add my own treatments?', 'Yes. Settings ▸ Treatments: add a treatment to any group (or a new group), and hide the ones your clinic never does. Old records keep everything.'],
  ['Appointments', 'How does online booking work?', 'Settings ▸ Online Booking (clinics only). Turn it on, set your days and hours, then share your booking link or print the QR code. Patients pick a free time; the request appears in Appointments for you to accept or decline. Requests pass through DenVoyage only until your app picks them up, then they are deleted from DenVoyage.'],
  ['Patients', 'How do I use the tooth chart?', 'Open a patient ▸ Tooth Chart. Tap a tooth to record its condition and surfaces (FDI numbering, adult, child or mixed). Saving a treatment with a tooth number (filling, extraction, root canal, crown, sealant, bridge) updates the chart by itself.'],
  ['Getting Started', 'Can I use DenVoyage on my phone and computer at the same time?', 'Yes. Open denvoyage.com on each device and sign in with the clinic\'s Google account. Everything saves to your Google Drive and appears on the other devices within seconds.'],
  ['Getting Started', 'Can I use DenVoyage without internet?', 'Yes. Keep working; everything is saved on the device and sent to Google Drive when the internet returns. The label at the top shows how many changes are waiting. Uploading files and paying need internet.'],
  ['Getting Started', 'What do the coloured labels at the top mean?', 'Green "All saved" means your Google Drive has everything. Amber means changes are waiting to be sent. Red means the Google connection paused: tap it to reconnect.'],
  ['Patients', 'How do I find a patient quickly?', 'Type part of the name, mobile number or patient number in the search box on Home or Patients. On the Patients list, tap a patient to see a summary in place, then Open Record. Tap a column heading to sort by it; tap again to reverse.'],
  ['Patients', 'Two records are the same person. What do I do?', 'Home ▸ Needs Your Review ▸ Duplicate Patients. Tick the record to keep and tap Merge. Everything moves into one record. It needs the Admin PIN.'],
  ['Patients', 'How do I add X-rays or photos?', 'Open the patient ▸ Files &amp; X-Rays ▸ Upload. Choose files, or on a phone tap Take Photo. Pick the type (X-Ray, Chart, Photo, Consent, Lab, Other) and the date.'],
  ['Patients', 'A treatment is not in the list. Can I add it?', 'Yes. In Add Treatment, type the name in the search box and tap "Add … to your list". It stays in your clinic\'s list for next time.'],
  ['Payments', 'I saved a payment twice. How do I fix it?', 'The admin opens the patient ▸ Payments and taps the extra entry to open it, then Remove Entry, and chooses a reason. The balance updates at once, and Undo is available for a few seconds.'],
  ['Payments', 'How do I see who still owes?', 'Home ▸ Payments &amp; Balances. The list shows everyone with a balance; tap Statement to print one for the patient.'],
  ['Documents', 'How do I print a certificate or prescription?', 'Open the patient ▸ Documents ▸ New (referrals, imaging requests, history and statements are under More). Fill in the form and tap Issue. The document opens ready to print or save as PDF, with your logo and the dentist\'s signature.'],
  ['Documents', 'How do I send a document to a patient?', 'Open the document and tap Share with Patient. On a phone or tablet, choose Messenger, Viber, Gmail or any app and pick the patient. On a computer, the PDF is saved to Downloads and your email app opens with the patient\'s address and a ready message: attach the PDF and send. The document shows who it was shared with.'],
  ['Documents', 'The signature looks faint on documents.', 'Sign again with a black pen on white paper, take the photo in daylight, then Settings ▸ Clinic &amp; Documents ▸ Replace Signature. DenVoyage cleans it up automatically.'],
  ['Plan & Billing', 'How do I pay?', 'Settings ▸ Plan &amp; Payments ▸ Pay. Choose Monthly or Yearly (pay 10 months, use 12), then scan the QR with GCash or any bank app, then upload the receipt screenshot. Your clinic keeps working while it is checked.'],
  ['Plan & Billing', 'What happens if I pay late?', 'Nothing is charged automatically. Clinics get 7 days of grace when everything still works. After that the clinic becomes read-only: records can be opened, printed and downloaded, but nothing new can be entered until you pay. Student accounts become view-only right away when the free days or the plan end.'],
  ['Plan & Billing', 'How much is it?', 'Clinics: ₱399 a month or ₱3,990 a year. Dental students: ₱99 a month or ₱990 a year. Both start with 30 days free, with no payment details needed.'],
  ['Account', 'I am a dental student and now have my own clinic.', 'Settings ▸ Account ▸ Upgrade to Clinic. Your patients and files stay, and the clinic gets 30 days free. This can\'t be switched back. You can also open a separate clinic account with another Google account.'],
  ['Plan & Billing', 'I have a voucher code.', 'Settings ▸ Plan &amp; Payments ▸ Pay ▸ Voucher. Type the code and tap Apply.'],
  ['Account', 'I forgot my Admin PIN.', 'Send us a message (Help &amp; Support ▸ Send a Message ▸ Account). For your security we confirm it is you from the clinic\'s Gmail before helping.'],
  ['Account', 'Where are my patient records saved?', 'In your clinic\'s own Google Drive, in the folder named after your clinic. DenVoyage never keeps a copy. Settings ▸ Your Data ▸ Download Everything gives you an Excel file any time.'],
  ['Account', 'Can I move the clinic to another Gmail?', 'Yes. Settings ▸ Your Data ▸ Move to Another Gmail. Both Gmails confirm with a code, and it is done on one computer.'],
  ['Importing', 'How do I bring in records from my old system?', 'Settings ▸ Your Data ▸ Bring In Records. Choose your current system from the list for step-by-step help, or just upload the Excel or CSV files.'],
  ['Importing', 'I use Open Dental. How do I export?', 'Choose Open Dental in Bring In Records. Copy each ready-made query, paste it in Open Dental ▸ Reports ▸ User Query, Submit, then Export .csv. Upload the files together with the OpenDentImages folder.']
];
const SUP = { list: null, loading: false, cur: null, err: '' };
async function supLoad(force) {
  if (SUP.loading || (SUP.list && !force)) return; SUP.loading = true;
  try { SUP.list = (await billingCall('support.list')).tickets; SUP.err = ''; } catch (e) { SUP.err = e instanceof NeedAuth ? 'Reconnect Google to see your messages.' : e.message; }
  SUP.loading = false; rerender();
}
function tkTag(s) { return '<span class="tk ' + (s === 'Answered' ? 't-ans' : s === 'Closed' ? 't-cl' : 't-new') + '">' + esc(s === 'New' ? 'Waiting for reply' : s) + '</span>'; }
function vHelp() {
  const q = fold(v('help.q')), k = v('help.k', 'All');
  const list = HELP.filter(h => (k === 'All' || h[0] === k) && (!q || fold(h[1] + ' ' + h[2]).indexOf(q) >= 0)), open = v('help.o', -1);
  if (!SUP.list && !SUP.err) supLoad();
  return '<button class="back" data-act="home">← Home</button><h1>Help &amp; Support</h1><div class="muted">Quick answers first. Still stuck? Message DenVoyage.</div>' +
    '<div class="grid2 hg top-a"><div>' + inp('help.q', { ph: '⌕  Search questions, e.g. “PIN”, “print”, “assistant”' }) + '<div class="chips" style="margin:12px 0">' + ['All'].concat(HELP_TOPICS).map(x => '<button class="pill' + (k === x ? ' on' : '') + '" data-chip="help.k" data-v="' + x + '">' + x + '</button>').join('') + '</div>' +
    (list.length ? list.map(h => { const i = HELP.indexOf(h), on = open === i; return '<div class="acc' + (on ? ' on' : '') + '"><button class="qq" data-act="helpOpen" data-v="' + i + '">' + esc(h[1]) + '<span>' + (on ? '−' : '+') + '</span></button>' + (on ? '<div class="aa">' + h[2] + '</div>' : '') + '</div>'; }).join('') : '<p class="muted">No answer found. Send us a message instead.</p>') + '</div>' +
    '<div><div class="card"><h2>Still need help?</h2><p class="muted" style="line-height:1.6">Send a message to the DenVoyage team. Replies come to <b>' + esc(S.meta.email) + '</b> and to Your Messages here.</p><button class="btn dark sm" data-act="supNew">Send a Message</button><div class="muted sm" style="margin-top:10px">Usually answered within 1 working day.</div></div>' +
    '<div class="card"><div class="row-between"><h2 style="margin:0">Your Messages</h2><button class="link sm" data-act="supRefresh">Refresh</button></div>' + (SUP.err ? '<p class="muted sm">' + esc(SUP.err) + '</p>' : !SUP.list ? '<p class="muted sm">Loading…</p>' : !SUP.list.length ? '<p class="muted sm">No messages yet.</p>' :
      SUP.list.map(t => '<button class="tkr" data-act="supOpen" data-id="' + esc(t.id) + '"><div><b>' + esc(t.id) + '</b> · ' + esc(t.subject) + '<small>' + esc(dShort(String(t.updated).slice(0, 10))) + '</small></div>' + tkTag(t.status) + '</button>').join('')) + '</div>' +
    '<div class="card"><h2>Other Ways</h2><div class="muted sm" style="line-height:1.8">Email: denvoyage.team@gmail.com<br>App version ' + APP_VERSION + ' · ' + esc(S.meta.device || '') + '</div></div></div></div>';
}
function vTicket() {
  const t = (SUP.list || []).find(x => x.id === S.route.id); if (!t) { supLoad(true); return '<button class="back" data-act="nav" data-v="help">← Help &amp; Support</button><p class="muted">Loading…</p>'; }
  return '<button class="back" data-act="nav" data-v="help">← Help &amp; Support</button><div class="wrap narrow" style="padding:0"><div class="hrow"><h1 style="flex:1">' + esc(t.subject) + '</h1>' + tkTag(t.status) + '</div><div class="muted sm">' + esc(t.id + ' · ' + t.topic) + '</div>' +
    '<div class="card">' + t.thread.map(m => '<div class="bub' + (m.from === 'clinic' ? ' me' : '') + '"><small><b>' + (m.from === 'clinic' ? 'You' : 'DenVoyage Support') + '</b> · ' + esc(dShort(String(m.at).slice(0, 10))) + ' ' + esc(tShort(m.at)) + '</small>' + esc(m.text).replace(/\n/g, '<br>') + '</div>').join('') +
    (t.status !== 'Closed' ? '<div class="row-f" style="margin-top:14px"><textarea class="in" data-f="tkr.text" id="i_tkr_text" rows="2" placeholder="Write a reply…">' + esc(v('tkr.text')) + '</textarea><button class="btn dark sm" data-act="supReply">Send</button></div><div class="btnrow"><button class="btn ghost sm" data-act="supClose">✓ Solved, Close This</button></div>' : '<p class="muted sm">Closed. Send a new message if you need more help.</p>') + '</div></div>';
}
function supHtml() {
  const f = F('sup'); if (!f.topic) f.topic = 'Question';
  return '<div class="mbox wide"><h2>Send a Message to DenVoyage</h2><div class="muted sm">From ' + esc(S.clinic.name) + ' · ' + esc(S.meta.email) + '</div>' +
    fld('Topic', chips('sup.topic', ['Question', 'Something Isn\'t Working', 'Payment / Plan', 'Importing', 'Account', 'Suggestion'])) + fld('Subject', inp('sup.subject', { ph: 'e.g. Signature looks faint on certificates' })) +
    fld('Message', '<textarea class="in" rows="5" data-f="sup.message" id="i_sup_message" placeholder="What happened, and what you expected">' + esc(v('sup.message')) + '</textarea>') +
    fld('Screenshot <span class="muted">(optional)</span>', '<div class="row-f" style="justify-content:flex-start">' + (f.shot ? '<img src="' + f.shot + '" style="height:56px;border-radius:8px;border:1px solid #e4e7ec;flex:none"><button class="link" data-act="supShotRm">Remove</button>' : '<label class="btn ghost sm file" style="flex:none">＋ Add Screenshot<input type="file" accept="image/*" data-file="supShot" hidden></label>') + '</div>') +
    '<div class="note warn" style="margin-top:12px">Please don\'t include patient names or records. Cover them in screenshots.</div><div class="muted sm" style="margin-top:8px">App version, device and clinic name are added automatically to help us fix it faster.</div>' +
    (SUP.err2 ? '<div class="note bad">' + esc(SUP.err2) + '</div>' : '') +
    '<div class="actions"><button class="btn ghost" data-act="closeM">Cancel</button><button class="btn dark" data-act="supSend"' + (SUP.sending ? ' disabled' : '') + '>' + (SUP.sending ? 'Sending…' : 'Send Message') + '</button></div></div>';
}
const _rv0 = routeView;
routeView = function () { if (S.route.v === 'help') return vHelp(); if (S.route.v === 'ticket') return vTicket(); return _rv0(); };
const _mh1 = modalHtml; modalHtml = function () { return S.modal.k === 'sup' ? supHtml() : _mh1(); };
const _view0 = view;
view = function () {
  if (S.meta && S.meta.fileId && S.clinic.name && billState().state === 'deleted') {
    const b = billState();
    return '<div class="center"><div class="box" style="text-align:left;max-width:460px"><h2>This DenVoyage account was deleted</h2><p class="muted" style="line-height:1.6">' + esc(S.clinic.name) + ' deleted its DenVoyage account on ' + esc(dLong(b.deleted)) + '. Your patient records are still in <b>' + esc(S.meta.email) + '</b> Google Drive.</p>' +
      (isOwner() || !S.who ? '<div class="btnrow"><button class="btn dark sm" data-act="acctRestart">Start Again</button><button class="btn ghost sm" data-act="signOutNow">Sign Out of This Device</button></div><p class="muted sm">Start Again reopens the clinic with its records. Your plan continues from where it was.</p>' : '<button class="btn ghost sm" data-act="signOutNow">Sign Out of This Device</button>') + '</div></div>';
  }
  return _view0();
};
const _sData0 = sData;
sData = function () {
  return _sData0().replace(/<\/div>$/, '') + '<div class="card"><h2>Bring In Records From Another System</h2><p class="muted" style="line-height:1.6">Moving from MyMedsPH, SeriousMD, Open Dental, Excel or Google Sheets? Upload their export and DenVoyage adds the patients, balances and treatment history.</p><button class="btn dark sm" data-act="nav" data-v="import">Bring In Records</button></div>' +
    '<div class="card"><h2>Move to Another Gmail</h2><p class="muted" style="line-height:1.6">Moves the whole clinic (records, files, plan and paid days) to a new Gmail. Needs the Admin PIN and a code from both Gmails, on this computer.</p><button class="btn ghost sm" data-act="moveStart">Move Clinic…</button></div>' +
    '<div class="card dangerc"><h2>Delete DenVoyage Account</h2><p class="muted" style="line-height:1.6">Ends your plan and signs out every device. <b>Your records stay in your Google Drive</b> and can still be opened there.</p><button class="btn ghost sm red" data-act="acctDelete">Delete Account…</button></div></div>';
};
Object.assign(ACT, {
  helpOpen: el => { const i = Number(el.dataset.v); setF('help.o', v('help.o', -1) === i ? -1 : i); rerender(); },
  supNew: () => { S.f.sup = { topic: 'Question' }; SUP.err2 = ''; S.modal = { k: 'sup' }; rerender(); },
  supShotRm: () => { setF('sup.shot', ''); rerender(); },
  supRefresh: () => supLoad(true),
  supOpen: el => go({ v: 'ticket', id: el.dataset.id }),
  supSend: async () => {
    const f = F('sup'); if (!String(f.subject || '').trim() || !String(f.message || '').trim()) { SUP.err2 = 'Type a subject and a message.'; return rerender(); }
    SUP.sending = true; SUP.err2 = ''; rerender();
    try {
      const j = await billingCall('support.send', { topic: f.topic, subject: f.subject.trim(), message: f.message.trim(), shot: f.shot || '', info: 'App ' + APP_VERSION + ' · ' + (S.meta.device || '') + ' · ' + (isStaff(S.who) ? 'staff' : 'admin') });
      SUP.list = j.tickets; S.modal = null; S.f.sup = {}; toast('Message sent: ' + esc(j.id) + '. We\'ll reply here and by email.');
    } catch (e) { SUP.err2 = e instanceof NeedAuth ? 'Reconnect Google first: tap the red label at the top.' : e.message; }
    SUP.sending = false; rerender();
  },
  supReply: async () => {
    const text = String(v('tkr.text')).trim(); if (!text) return bad('Type your reply.', 'tkr.text');
    try { const j = await billingCall('support.reply', { id: S.route.id, text: text }); SUP.list = SUP.list.map(t => t.id === j.ticket.id ? j.ticket : t); setF('tkr.text', ''); rerender(); toast('Reply sent.'); } catch (e) { toast(esc(e.message)); }
  },
  supClose: async () => { try { const j = await billingCall('support.close', { id: S.route.id }); SUP.list = SUP.list.map(t => t.id === j.ticket.id ? j.ticket : t); rerender(); toast('Closed. Glad it\'s solved!'); } catch (e) { toast(esc(e.message)); } },
  acctDelete: () => {
    askPin({ title: 'Delete your DenVoyage account?', danger: true, go: 'Delete Account', word: 'DELETE',
      text: '<b>What happens:</b><br>· Your plan ends; no more payments.<br>· Every device is signed out of ' + esc(S.clinic.name) + '.<br>· Your patient records <b>stay in your Google Drive</b> (folder “' + esc(S.clinic.name) + ' - DenVoyage Records”).',
      extra: '<div class="note">Before deleting: keep a copy. <button class="link" data-act="excel">Download Everything (Excel)</button></div>',
      why: 'This can\'t be undone in the app, but you can start again later with the same Gmail.',
      fn: async () => {
        if (!navigator.onLine || !tokenOk()) throw new Error('Deleting needs internet and the Google connection.');
        const j = await billingCall('account.delete'); S.meta.billing = Object.assign(j.status, { fetchedAt: Date.now() }); await saveMeta();
        toast('Account deleted. Signing out…'); setTimeout(ACT.signOutNow, 1200);
      } });
  },
  acctRestart: async () => { try { const j = await billingCall('account.restart'); S.meta.billing = Object.assign(j.status, { fetchedAt: Date.now() }); await saveMeta(); rerender(); toast('Welcome back!'); } catch (e) { toast(e instanceof NeedAuth ? 'Reconnect Google first.' : esc(e.message)); } },
  signOutNow: () => { try { if (S.tok && window.google) google.accounts.oauth2.revoke(S.tok.access_token, () => { }); } catch (e) { } localStorage.removeItem('dv_tok'); sessionStorage.removeItem('dv_who'); idb.close(); indexedDB.deleteDatabase('denvoyage'); location.reload(); }
});
document.addEventListener('change', async e => {
  const t = e.target; if (!(t.dataset && t.dataset.file === 'supShot' && t.files && t.files[0])) return; e.stopImmediatePropagation();
  const file = t.files[0]; t.value = ''; try { setF('sup.shot', (await shrinkImage(file, 1600, .8)).url); rerender(); } catch (x) { toast('Could not read that picture.'); }
}, true);
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.f === 'help.q') { clearTimeout(t._rt); t._rt = setTimeout(() => { setF('help.o', -1); rerender(); }, 150); } });
