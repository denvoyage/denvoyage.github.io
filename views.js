/* =========================================================================
 *  DenVoyage · views.js — screens, forms and actions
 * ========================================================================= */
'use strict';
const $ = s => document.querySelector(s);
const ICON = {
  people: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 5.5a3 3 0 010 5.6M18.5 14.8c1.6.8 2.6 2.4 3 5.2"/></svg>',
  card: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><path d="M7 15h4"/></svg>',
  gear: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
  more: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19" cy="12" r="2.1"/></svg>',
  trash: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
};

/* --------------------------------------------------------- form state -- */
function getF(path) { const [f, k] = path.split('.'); return (S.f[f] || {})[k]; }
function setF(path, v) { const [f, k] = path.split('.'); (S.f[f] = S.f[f] || {})[k] = v; }
function F(f) { return (S.f[f] = S.f[f] || {}); }
const v = (path, d) => { const x = getF(path); return x === undefined || x === null ? (d === undefined ? '' : d) : x; };
function inp(path, o) { o = o || {}; return '<input class="in' + (o.cls ? ' ' + o.cls : '') + '" data-f="' + path + '" id="i_' + path.replace('.', '_') + '" type="' + (o.type || 'text') + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.dis ? ' disabled' : '') + ' value="' + esc(v(path, o.def)) + '" autocomplete="off">'; }
function sel(path, opts, o) { o = o || {}; const cur = v(path, o.def); return '<select class="in" data-f="' + path + '" id="i_' + path.replace('.', '_') + '">' + (o.blank !== undefined ? '<option value="">' + esc(o.blank) + '</option>' : '') + opts.map(x => { const val = typeof x === 'object' ? x.v : x, lab = typeof x === 'object' ? x.t : x; return '<option value="' + esc(val) + '"' + (String(val) === String(cur) ? ' selected' : '') + '>' + esc(lab) + '</option>'; }).join('') + '</select>'; }
function chips(path, opts, multi) { const cur = v(path, multi ? [] : ''); return '<div class="chips">' + opts.map(x => { const on = multi ? cur.indexOf(x) >= 0 : cur === x; return '<button type="button" class="pill' + (on ? ' on' : '') + '" data-chip="' + path + '" data-v="' + esc(x) + '"' + (multi ? ' data-multi="1"' : '') + '>' + esc(x) + '</button>'; }).join('') + '</div>'; }
function rmReasons(store) { return store === 'pay' ? ['Double Entry', 'Wrong Amount', 'Wrong Patient', 'Wrong Date', 'Wrong Payment Method', 'Cancelled Visit', 'Other'] : ['Double Entry', 'Wrong Patient', 'Wrong Date', 'Wrong Treatment', 'Wrong Tooth', 'Cancelled Visit', 'Other']; }
function hasOther(form) { return v(form + '.reasons', []).indexOf('Other') >= 0; }
function reasonFld(form, list) { return fld('Reason', msel(form + '.reasons', list, { ph: 'Choose one or more reasons…', sph: 'Search…' })) + (hasOther(form) ? fld('Please Specify', inp(form + '.note', { ph: 'Type the reason' })) : ''); }
function reasonOk(form) { const r = v(form + '.reasons', []); return r.length > 0 && (!hasOther(form) || !!String(v(form + '.note') || '').trim()); }
function reasonText(form) { const n = String(v(form + '.note') || '').trim(); return v(form + '.reasons', []).map(x => x === 'Other' ? 'Other: ' + n : x).join(', '); }
function fld(label, inner, cls) { return '<div class="fld' + (cls ? ' ' + cls : '') + '"><label>' + label + '</label>' + inner + '</div>'; }
function sw(path, on) { return '<button type="button" class="sw' + (on ? ' on' : '') + '" data-sw="' + path + '" aria-pressed="' + (on ? 'true' : 'false') + '"><i></i></button>'; }

/* -------------------------------------------------------------- toast -- */
let toastT = null;
function toast(msg, action) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.innerHTML = '<span>' + msg + '</span>' + (action ? '<button data-act="toastAct">' + esc(action.label) + '</button>' : '');
  t._act = action ? action.fn : null; t.className = 'show';
  clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; t._act = null; }, action ? 8000 : 3800);
}
function fail(e) {
  if (e instanceof ReadOnly) return toast('Your clinic is read-only until the plan is paid. Records can still be opened and printed.');
  if (e instanceof NeedAuth) return toast('Reconnect Google first: tap the red label at the top.');
  toast(esc(e.message || String(e)));
}

/* ============================================================= RENDER == */
/* Update the page in place instead of rebuilding it, so the box you're typing in keeps its keyboard (no shaking on phones). */
function morphHtml(root, html) {
  if (!root.firstChild || !window.DOMParser) { root.innerHTML = html; return; }
  const t = document.createElement(root.nodeName === 'DIV' ? 'div' : 'div'); t.innerHTML = html; morphKids(root, t);
}
function mKey(n) { return n.nodeType !== 1 ? '#' + n.nodeType : n.nodeName + '|' + (n.id || n.getAttribute('data-k') || n.className || ''); }
function morphKids(a, b) {
  if (a.nodeName === 'TEXTAREA') return;
  let i = 0;
  while (b.firstChild) {
    const nb = b.firstChild, na = a.childNodes[i];
    if (!na) { a.appendChild(nb); i++; continue; }
    const kb = mKey(nb), ka = mKey(na);
    if (kb === ka) { morphNode(na, nb); b.removeChild(nb); i++; continue; }
    const na2 = a.childNodes[i + 1], nb2 = nb.nextSibling;
    if (na2 && mKey(na2) === kb) { a.removeChild(na); continue; }
    if (nb2 && mKey(nb2) === ka) { a.insertBefore(nb, na); i++; continue; }
    if (na.nodeName === nb.nodeName && na.nodeType === 1 && !na.id && !nb.id) { morphNode(na, nb); b.removeChild(nb); i++; continue; }
    a.replaceChild(nb, na); i++;
  }
  while (a.childNodes.length > i) a.removeChild(a.lastChild);
}
function morphNode(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  if (a.nodeName === 'CANVAS' || a.nodeName === 'IFRAME' || a.nodeName === 'VIDEO') { const same = ['id', 'class', 'data-ink', 'src'].every(n => a.getAttribute(n) === b.getAttribute(n)); if (!same) a.parentNode.replaceChild(b.cloneNode(true), a); return; }
  if (a.id === 'qrbox' && a.firstChild) return;
  const focused = a === document.activeElement;
  for (let k = a.attributes.length - 1; k >= 0; k--) { const n = a.attributes[k].name; if (!b.hasAttribute(n) && n !== 'data-mo') a.removeAttribute(n); }
  for (const at of Array.from(b.attributes)) if (a.getAttribute(at.name) !== at.value) { if (focused && at.name === 'value') continue; a.setAttribute(at.name, at.value); }
  const tag = a.nodeName;
  if (tag === 'INPUT') {
    if (a.type === 'file') return;
    if (!focused) { if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.hasAttribute('checked'); else { const nv = b.getAttribute('value') || ''; if (a.value !== nv) a.value = nv; } }
    return;
  }
  if (tag === 'TEXTAREA') { if (!focused && a.value !== b.value) a.value = b.value; return; }
  morphKids(a, b);
  if (tag === 'SELECT') { let si = -1; Array.from(a.options).forEach((o, k) => { if (o.hasAttribute('selected')) si = k; }); if (si < 0 && a.options.length) si = 0; if (a.selectedIndex !== si) a.selectedIndex = si; }
}

let renderQueued = false;
function render() {
  if (!S.meta) return;
  const app = $('#app'), ae = document.activeElement, focusId = ae && ae.id, selS = ae && ae.selectionStart, selE = ae && ae.selectionEnd;
  const scroll = window.scrollY;
  const pad0 = document.querySelector('canvas.pad'); S._pad = pad0 && pad0._strokes ? { id: pad0.id, url: pad0.toDataURL(), ink: pad0.dataset.ink } : null;
  document.documentElement.setAttribute('style', brandVars());
  morphHtml(app, view());
  renderStatus();
  const m = $('#modal'); morphHtml(m, S.modal ? modalHtml() : ''); m.className = S.modal ? 'on' : '';
  if (focusId) { const el = document.getElementById(focusId); if (el && el.focus) { el.focus(); try { if (selS !== null && el.setSelectionRange) el.setSelectionRange(selS, selE); } catch (e) { } } }
  if (S._keepScroll) window.scrollTo({ top: scroll, behavior: 'instant' }); S._keepScroll = false;
  afterRender();
}
function rerender() { S._keepScroll = true; render(); }
function onDataChanged() { if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && S.modal) return; rerender(); }
function onBillingChanged() { rerender(); }
function go(route) { S.route = route; S.modal = null; window.scrollTo({ top: 0, behavior: 'instant' }); render(); }
function renderStatus() {
  const el = $('#st'); if (!el) return;
  const waiting = S.pending.length;
  let cls = 'chip', txt;
  if (S.offline || !navigator.onLine) { cls += ' warn'; txt = 'Offline · ' + waiting + ' saved on this device'; }
  else if (!tokenOk()) { cls += ' bad'; txt = 'Tap to Reconnect Google'; }
  else if (S.busy) { cls += ' save'; txt = S.busy; }
  else if (S.lastErr) { cls += ' bad'; txt = 'Not saved to Drive yet · ' + waiting; }
  else if (waiting || S.syncing) { cls += ' save'; txt = 'Saving…'; }
  else txt = 'All saved';
  el.className = cls; el.innerHTML = '<i></i>' + esc(txt); el.dataset.act = !tokenOk() ? 'connect' : '';
}
function view() {
  if (!CFG.CLIENT_ID) return '<div class="center"><div class="box"><h2>Almost ready</h2><p class="muted">The Google sign-in key is not set yet. Follow step 4 of the setup guide (config.js).</p></div></div>';
  if (!S.meta.fileId || !S.meta.email) {
    if (S.dbList && S.dbList.length > 1) return vPickDb();
    if (tokenOk() && S.dbList && !S.dbList.length) return vSetup();
    return vSignin();
  }
  if (!S.clinic.name || !S.staff.adminPin) return S.syncing && !S.clinic.name ? vLoading() : vSetup();
  if (!S.who) return vWho();
  return topbar() + banners() + '<div class="wrap">' + routeView() + '</div>';
}
function vLoading() { return '<div class="center"><div class="box"><div class="spin"></div><p>Opening your clinic…</p></div></div>'; }
function routeView() {
  const r = S.route;
  switch (r.v) {
    case 'patients': return vPatients();
    case 'patient': return vPatient();
    case 'newpatient': return vPatientForm();
    case 'pb': return perm('billing') ? vPB() : vHome();
    case 'settings': return isOwner() ? vSettings() : vHome();
    case 'pay': return isOwner() ? vPay() : vHome();
    case 'appts': return vAppts();
    case 'review': return isAdmin() ? vReview() : vHome();
    default: return vHome();
  }
}
function topbar() {
  const c = S.clinic;
  return '<div class="top"><div class="lg" data-act="home">' + markHtml() + '</div><div class="cn" data-act="home">' + esc(c.name) + '<small>' + esc(c.addr || '') + '</small></div><div class="sp"></div>' +
    '<span id="st" class="chip"></span><button class="hq" data-act="nav" data-v="help" aria-label="Help and support" title="Help & Support">?</button><button class="av' + (isStaff(S.who) ? ' asst' : '') + '" data-act="menu">' + esc(initials(whoName(S.who))) + '</button>' +
    (S.menu ? '<div class="menu"><div class="mh">' + esc(whoName(S.who)) + '<small>' + esc(S.meta.email) + '</small></div><button data-act="switchWho">Switch Person</button>' + (isOwner() ? '<button data-act="nav" data-v="settings">Clinic Settings</button>' : '') + '<button data-act="syncNow">Save to Drive Now</button><button data-act="nav" data-v="help">Help &amp; Support</button><div class="msep"></div><button class="mso" data-act="signOut">Sign Out</button></div>' : '') + '</div>';
}
function banners() {
  const b = billState(), out = [];
  if (S.tok === null && S.meta.fileId && navigator.onLine && !S.offline) out.push(['red', 'Google connection paused. Your work is saved on this device.', 'Reconnect', 'connect']);
  if (b.unknown) return out.map(bn).join('');
  const days = b.endsOn ? Math.round((new Date(b.endsOn + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000) : 99;
  const pay = isOwner() ? 'pay' : '';
  if (b.pending) out.push(['amber', '⏳ Payment received, being checked. Your clinic keeps working while it is checked.', '', '']);
  else if (b.lastDenied) out.push(['red', 'Your last payment was not accepted: ' + esc(b.lastDenied) + '.', isOwner() ? 'Pay Again' : '', pay]);
  if (b.state === 'paused') out.push(['grey', '🔒 <b>Read-only.</b> This clinic is paused. Records can still be opened, printed and downloaded.', '', '']);
  else if (b.state === 'readonly' && S.clinic.kind === 'student') out.push(['grey', '🔒 <b>View-only.</b> ' + (b.paidUntil ? 'Your plan ended' : 'Your 30 free days ended') + ' on ' + esc(dLong(b.endsOn)) + '. You can still open, print and download your records. Subscribe to add and edit again.', 'Subscribe · ₱' + (b.price || PRICE_STUDENT), 'pay']);
  else if (b.state === 'readonly') out.push(['grey', '🔒 <b>Read-only.</b> Your records are safe in your Google Drive and you can still open, print and download them. Nothing new can be entered until you pay.', isOwner() ? 'Pay ₱' + (b.price || planPrices(b).monthly) : '', pay]);
  else if (b.state === 'grace') out.push(['red', '⚠ Your plan ended on ' + esc(dLong(b.endsOn)) + '. You have <b>' + Math.max(0, Math.round((new Date(b.graceEnds + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000)) + ' days of grace</b>: everything still works.', isOwner() ? 'Pay ₱' + (b.price || planPrices(b).monthly) : '', pay]);
  else if (!b.pending && b.state === 'trial' && days <= 7 && days >= 0) out.push(['blue', '🎁 Your <b>' + (b.trialDays || 30) + ' free days</b> end ' + (days === 0 ? '<b>today</b>' : 'in <b>' + days + ' day' + (days === 1 ? '' : 's') + '</b>') + ' (' + esc(dLong(b.endsOn)) + '). Nothing is charged automatically. Pay if you\'d like to keep adding records.', isOwner() ? 'Pay ₱' + (b.price || planPrices(b).monthly) : '', pay]);
  else if (!b.pending && b.state !== 'trial' && days <= 3 && days >= 0) out.push(['amber', '⏰ Your plan ends ' + (days === 0 ? '<b>today</b>' : 'in <b>' + days + ' day' + (days === 1 ? '' : 's') + '</b>') + ' (' + esc(dLong(b.endsOn)) + '). Nothing renews by itself. Pay to continue without a break.', isOwner() ? 'Pay ₱' + (b.price || planPrices(b).monthly) : '', pay]);
  return out.map(bn).join('');
}
function bn(x) { return '<div class="bnr ' + x[0] + '"><div>' + x[1] + '</div>' + (x[2] ? '<button class="btn dark sm" data-act="' + (x[3] === 'pay' ? 'nav' : x[3]) + '" data-v="pay">' + x[2] + '</button>' : '') + '</div>'; }

/* ------------------------------------------------------------ sign in -- */
const GLOGO = '<svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
function vSignin() {
  return '<div class="si"><div class="box"><div class="wm">Den<span>Voyage</span></div><div class="pr">den-VOY-ij · patient records for dental clinics</div>' +
    (S.lastErr ? '<div class="note bad">' + esc(S.lastErr) + '</div>' : '') +
    (S.busy ? '<div class="busy">' + esc(S.busy) + '</div>' : '<button class="gbtn" data-act="connect"' + (S.gis ? '' : ' disabled') + '>' + GLOGO + (S.gis ? 'Sign in with Google' : 'Loading Google…') + '</button>') +
    '<div class="fine">Use your Google account. Your patient records stay in <b>your own Google Drive</b>; DenVoyage never stores them.<br><br>New here? Signing in creates your account.<br>30 days free for clinics and dental students. No payment details needed.</div></div></div>';
}
function vPickDb() {
  return '<div class="center"><div class="box" style="text-align:left"><h2>Choose your clinic</h2><p class="muted">This Google account has more than one DenVoyage clinic.</p>' +
    S.dbList.map((f, i) => '<button class="btn ghost wide" style="margin-top:8px;justify-content:flex-start" data-act="openDb" data-i="' + i + '">' + esc((f.appProperties && f.appProperties.clinic) || f.name) + '</button>').join('') + '</div></div>';
}

/* -------------------------------------------------------------- setup -- */
function setupTop(step) { return '<div class="top"><div class="cn" style="font-size:19px">Den<span style="color:#fd6e88">Voyage</span></div><div class="sp"></div><span class="muted">' + esc(S.meta.email) + '</span></div><div class="wrap narrow"><div class="steps">' + [1, 2, 3].map(i => '<span class="' + (i <= step ? 'on' : '') + '"></span>').join('') + '</div>'; }
function vSetup() {
  const f = F('setup'); f.step = f.step || 1;
  if (S.busy) return setupTop(3) + '<div class="card center-t"><div class="spin"></div><p>' + esc(S.busy) + '</p></div></div>';
  if (f.step === 1) {
    const lg = f.logo, ini = initials(f.name || ''), brand = f.brand || (lg ? lg.brand : DV_NAVY), accent = f.accent || (lg ? lg.accent : DV_PINK);
    const mark = lg ? '<img src="' + (f.logoMode === 'asis' ? lg.asis : lg.clean) + '" style="width:100%;height:100%;object-fit:contain">' : initialsSvg(ini || 'DV', readableBrand(brand));
    const swatches = (lg ? [lg.brand, lg.accent] : []).concat([DV_NAVY, '#0f766e', '#1e3a8a', '#7e22ce', '#be123c', '#14181f', '#c2410c']).filter((x, i, a) => a.indexOf(x) === i).slice(0, 7);
    return setupTop(1) + '<h1>Set up your clinic</h1><p class="muted">First time only. You can change all of this later in Clinic Settings.</p><div class="grid2"><div class="card">' +
      fld('Clinic Name', inp('setup.name', { ph: 'e.g. Sunrise Dental Clinic' })) + addrBlock('setup') +
      '<div class="row2">' + fld('Phone', inp('setup.phone', { mode: 'tel' })) + fld('Signed in as', '<div class="in ro">' + esc(S.meta.email || '') + '</div>') + '</div>' +
      fld('Clinic Logo <span class="muted">(optional: with no logo, your initials are used)</span>', '<div class="logo-row"><div class="logo-box">' + mark + '</div><div><label class="btn ghost sm file">⤒ ' + (lg ? 'Change Logo' : 'Upload Logo') + '<input type="file" accept="image/*" data-file="setupLogo" hidden></label>' + (lg ? ' <button class="btn ghost sm" data-act="logoRemove">Remove</button>' : '') + '<div class="muted sm">Background removed and spacing evened automatically.</div></div></div>') +
      (lg ? '<div class="note">' + (lg.small ? 'This logo is small, so it may look blurry on printed documents. A bigger picture works better. ' : '') + 'Choose how it looks: ' + ['clean', 'asis', 'tile'].map(m => '<button class="pill' + ((f.logoMode || (lg.tileNeeded ? 'tile' : 'clean')) === m ? ' on' : '') + '" data-act="logoMode" data-v="' + m + '">' + { clean: 'Remove Background', asis: 'Use as Is', tile: 'On White Tile' }[m] + '</button>').join('') + '</div>' : '') +
      '<div class="row2">' + fld('Main Colour', colorPick('setup.brand', swatches, brand)) + fld('Button Colour', colorPick('setup.accent', [DV_PINK, '#f5a524', '#ffffff', '#2dd4bf', '#f472b6', '#14181f'].concat(lg && lg.accent ? [lg.accent] : []).filter((x, i, a) => a.indexOf(x) === i), accent)) + '</div></div>' +
      '<div class="card soft"><div class="lbl">LIVE PREVIEW</div>' + previewMini(f.name || 'Your Clinic', addrLine(f), mark, brand, accent, lg && (f.logoMode || (lg.tileNeeded ? 'tile' : 'clean')) === 'tile') + '</div></div>' +
      (S.lastErr ? '<div class="note bad">' + esc(S.lastErr) + '</div>' : '') +
      '<div class="actions"><span></span><button class="btn dark" data-act="setupNext">Next: Dentist Details →</button></div></div>';
  }
  if (f.step === 2) {
    return setupTop(2) + '<h1>Dentist details for documents</h1><p class="muted">Printed under the signature on prescriptions and dental certificates.</p><div class="grid2"><div class="card">' +
      fld('Name Shown in the App', inp('setup.dname', { ph: 'e.g. Dr. Maria Santos' })) + fld('Name Printed on Documents', inp('setup.dprinted', { ph: 'e.g. MARIA R. SANTOS, DMD' })) +
      '<div class="row3">' + fld('PRC License No.', inp('setup.prc', { mode: 'numeric' })) + fld('Valid Until', inp('setup.prcUntil', { type: 'date' })) + fld('PTR No.', inp('setup.ptr', { mode: 'numeric' })) + '</div></div>' +
      '<div class="card">' + sigEditor('setup') + '</div></div>' + (S.lastErr ? '<div class="note bad">' + esc(S.lastErr) + '</div>' : '') +
      '<div class="actions"><button class="btn ghost" data-act="setupBack">← Back</button><button class="btn dark" data-act="setupNext">Next: Assistant Account →</button></div></div>';
  }
  return setupTop(3) + '<h1>Your team</h1><p class="muted">The Clinic plan comes with <b>2 dentists and 2 staff</b>, each with their own PIN; you never share the Google password. Add the second dentist and second staff later in Clinic Settings ▸ Team &amp; Security.</p>' +
    '<div class="grid2"><div class="card"><h2>Your PIN (Admin)</h2><div class="row2">' + fld('Admin PIN', inp('setup.apin', { type: 'password', mode: 'numeric', max: 4, ph: '4 digits' })) + fld('Type it again', inp('setup.apin2', { type: 'password', mode: 'numeric', max: 4 })) + '</div>' +
    '<h2 style="margin-top:18px">Staff 1</h2>' + fld('Name Shown', inp('setup.aname', { def: 'Front Desk' })) + '<div class="row2">' + fld('Staff PIN', inp('setup.spin', { type: 'password', mode: 'numeric', max: 4, ph: '4 digits' })) + fld('Type it again', inp('setup.spin2', { type: 'password', mode: 'numeric', max: 4 })) + '</div></div>' +
    '<div class="card"><h2>What staff can do</h2>' + permRows('setupPerms') + '</div></div>' + (S.lastErr ? '<div class="note bad">' + esc(S.lastErr) + '</div>' : '') +
    '<div class="actions"><button class="btn ghost" data-act="setupBack">← Back</button><button class="btn dark" data-act="setupFinish">Finish · Open My Clinic</button></div></div>';
}
const PERMS = [['billing', 'See billing', 'Payment history, balances, Payments & Balances, money figures on Home', false], ['pay', 'Record payments', 'Can save a payment even when billing is hidden; sees only what they type', true],
  ['receipts', 'Print receipts and statements', 'Payment receipts and statements of account', true], ['certs', 'Issue dental certificates', 'Issued in the dentist\'s name; the footer says who prepared it', true], ['rx', 'Issue prescriptions', 'Usually left to the dentist', false]];
function permRows(form) { const f = F(form); PERMS.forEach(p => { if (f[p[0]] === undefined) f[p[0]] = S.staff.perms && S.staff.perms[p[0]] !== undefined ? S.staff.perms[p[0]] : p[3]; });
  return PERMS.map(p => '<div class="swrow"><div><b>' + p[1] + '</b><small>' + p[2] + '</small></div>' + sw(form + '.' + p[0], f[p[0]]) + '</div>').join('') + '<div class="muted sm" style="margin-top:8px">Always allowed: patients, medical history and treatments.</div>'; }
function colorPick(path, list, cur) { return '<div class="swatch">' + list.map(c => '<button type="button" class="' + (String(cur).toLowerCase() === c.toLowerCase() ? 'on' : '') + '" style="background:' + c + '" data-chip="' + path + '" data-v="' + c + '"></button>').join('') + '<label class="cust">＋<input type="color" data-f="' + path + '" value="' + esc(cur) + '"></label></div>'; }
function previewMini(name, addr, mark, brand, accent, tile) {
  const b = readableBrand(brand);
  return '<div class="pvm"><div class="pvt"><div class="pl">' + mark + '</div><b>' + esc(name) + '</b></div><div class="pvh" style="background:linear-gradient(135deg,' + b + ',' + shade(b, -0.22) + ')"><b>Good morning</b><div class="pvs"><div>Seen Today<b>0</b></div><div>Unpaid Balances<b>₱0</b></div></div><div style="text-align:right;margin-top:8px"><span style="background:' + accent + ';color:' + (contrast(accent, '#111') > contrast(accent, '#fff') ? '#111' : '#fff') + ';border-radius:8px;padding:4px 10px;font-size:11px;font-weight:600">＋ New Patient</span></div></div></div>' +
    '<div class="pvc"><div class="pl">' + mark + '</div><div style="flex:1"><b style="font-size:11px">' + esc(String(name).toUpperCase()) + '</b><div class="muted" style="font-size:9.5px">' + esc(addr) + '</div></div><div style="font-size:9.5px;font-weight:600;color:' + b + ';letter-spacing:1.5px">DENTAL CERTIFICATE</div></div><div style="height:3px;background:' + b + ';margin:0 12px;border-radius:2px"></div>' +
    '<div class="pvr" style="background:' + b + '"><div class="pl' + (tile ? ' tile' : '') + '">' + mark + '</div><b>Prescription header</b></div><p class="muted sm" style="margin:10px 2px 0">Your logo and colours appear on every screen, prescription and certificate.</p>';
}
function sigEditor(form) {
  const f = F(form), s = f.sig;
  return '<label>Signature</label><div class="chips"><button class="pill' + (f.sigWay !== 'photo' ? ' on' : '') + '" data-act="sigWay" data-v="draw" data-form="' + form + '">✍ Sign on Screen</button><button class="pill' + (f.sigWay === 'photo' ? ' on' : '') + '" data-act="sigWay" data-v="photo" data-form="' + form + '">⤒ Upload a Photo</button></div>' +
    (s ? '<div class="sigbox done"><img src="' + s + '"></div><div class="row-between"><span class="muted sm">✓ Quality checked and cleaned</span><button class="btn ghost sm" data-act="sigClear" data-form="' + form + '">Try Again</button></div>' :
      f.sigWay === 'photo' ? '<label class="sigbox up">⤒ Choose a photo of the signature on plain white paper<input type="file" accept="image/*" data-file="sigPhoto" data-form="' + form + '" hidden></label>' + (f.sigIssues ? '<div class="note bad">' + f.sigIssues.map(esc).join('<br>') + '</div>' + (f.sigTmp ? '<div class="sigbox done"><img src="' + f.sigTmp + '"></div><div class="row-between"><button class="btn ghost sm" data-act="sigUseAnyway" data-form="' + form + '">Use This Anyway</button><span class="muted sm">Or choose another photo above.</span></div>' : '') : '') :
      '<canvas class="sigbox pad" id="pad_' + form + '" data-ink="' + (f.ink || 'black') + '"></canvas><div class="row-between"><span class="muted sm">Sign with a finger or stylus</span><span><button class="btn ghost sm" data-act="padClear" data-form="' + form + '">Clear</button> <button class="btn dark sm" data-act="padUse" data-form="' + form + '">Use This</button></span></div>' + (f.sigIssues ? '<div class="note bad">' + f.sigIssues.map(esc).join('<br>') + '</div>' : '')) +
    '<div class="row-between" style="margin-top:8px"><span class="muted sm">Ink</span><span>' + ['black', 'navy'].map(k => '<button class="pill' + ((f.ink || 'black') === k ? ' on' : '') + '" data-act="ink" data-v="' + k + '" data-form="' + form + '">' + (k === 'black' ? 'Black' : 'Navy') + '</button>').join('') + '</span></div>';
}

/* ----------------------------------------------------------- who / PIN -- */
/* The Google account on this device, with a way out for someone who is not past the PIN. */
function whoAcct() { return '<div class="muted sm whoA"><div>Signed in to Google as ' + esc(S.meta.email) + '</div><button class="link" data-act="signOut">Sign Out or Change Account</button></div>'; }
function vWho() {
  const f = F('who'), blocked = pinBlockedFor();
  const tile = (k, ini, name, role) => '<button class="whot' + (f.pick === k ? ' on' : '') + '" data-act="whoPick" data-v="' + k + '"><span class="av' + (isStaff(k) ? ' asst' : '') + '" style="width:68px;height:68px;font-size:22px">' + esc(ini) + '</span><b>' + esc(name) + '</b><small>' + esc(role) + '</small></button>';
  const head = '<div class="whoW"><div class="lg2">' + markHtml() + '</div><div class="t1">' + esc(S.clinic.name) + '</div>';
  if (!f.pick) return head + '<div class="muted">Who is using this device?</div><div class="whos">' + tile('admin', initials(whoName('admin')), whoName('admin'), isStudentPlan() ? 'Student' : 'Dentist · Admin') + (hasDent2() ? tile('dent2', initials(whoName('dent2')), whoName('dent2'), 'Dentist') : '') + (isStudentPlan() ? '' : tile('asst', initials(whoName('asst')), whoName('asst'), 'Staff')) + (hasAsst2() ? tile('asst2', initials(whoName('asst2')), whoName('asst2'), 'Staff') : '') + '</div>' + whoAcct() + '</div>';
  const pin = String(f.pin || '');
  return head + '<div class="muted">' + esc(whoName(f.pick)) + ' · enter your 4-digit PIN</div>' +
    '<div class="dots' + (f.bad ? ' err' : '') + '">' + [0, 1, 2, 3].map(i => '<i class="' + (i < pin.length ? 'on' : '') + '"></i>').join('') + '</div>' +
    (blocked ? '<div class="note bad">Too many wrong PINs. Try again in ' + blocked + ' minute' + (blocked === 1 ? '' : 's') + '.</div>' : '<div class="pinmsg" role="alert">' + (f.bad ? 'Wrong PIN. Try again.' : '') + '</div>') +
    '<div class="pad9">' + '123456789'.split('').map(k => '<button data-act="pinKey" data-v="' + k + '">' + k + '</button>').join('') + '<span></span><button data-act="pinKey" data-v="0">0</button><button data-act="pinKey" data-v="del">⌫</button></div>' +
    '<button class="link" data-act="whoBack">← Not you? Choose another person</button></div>';
}

/* --------------------------------------------------------------- home -- */
function greet() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
function vHome() {
  const ps = livePatients(), t = today();
  const seenIds = new Set(); Array.from(S.tx.values()).concat(Array.from(S.pay.values())).forEach(e => { if (!e.voided && e.date === t && isLivePid(e.pid)) seenIds.add(e.pid); });
  const txToday = Array.from(S.tx.values()).filter(e => !e.voided && e.date === t && isLivePid(e.pid)).length;
  let stats;
  if (perm('billing')) {
    let owed = 0, owing = 0, coll = 0, collN = 0;
    ps.forEach(p => { const b = balanceOf(p.id); if (b > 0) { owed += b; owing++; } });
    S.pay.forEach(e => { if (!e.voided && e.date === t && Number(e.paid) > 0 && isLivePid(e.pid)) { coll += Number(e.paid); collN++; } });
    stats = [['Total Patients', ps.length.toLocaleString(), 'on record'], ['Seen Today', seenIds.size, txToday + ' treatment' + (txToday === 1 ? '' : 's') + ' saved today'], ['Unpaid Balances', pesoShort(owed), owing + ' patient' + (owing === 1 ? '' : 's') + ' with balance'], ['Collected Today', pesoShort(coll), collN + ' payment' + (collN === 1 ? '' : 's')]];
  } else {
    const newT = ps.filter(p => String(p.createdAt).slice(0, 10) === t || (p.createdAt && ymd(p.createdAt) === t)).length;
    const docsT = Array.from(S.docs.values()).filter(d => d.date === t).length;
    stats = [['Total Patients', ps.length.toLocaleString(), 'on record'], ['Seen Today', seenIds.size, txToday + ' treatment' + (txToday === 1 ? '' : 's') + ' saved today'], ['New Patients Today', newT, 'registered today'], ['Documents Today', docsT, 'certificates & receipts']];
  }
  stats.splice(1, 0, ['Appointments Today', apptsOn(t).length, apptStatLine(), ' data-act="apGoDay" data-v="' + t + '"']);
  const name = whoName(S.who);
  const q = v('home.q'), hits = q ? searchPatients(q).slice(0, 8) : [];
  const rc = isAdmin() ? reviewCounts() : null, rcN = rc ? rc.dups + rc.dbl + rc.reqs : 0;
  const tiles = [['patients', ICON.people, 'Patients', 'Records, treatments, payments'], ['appts', ICON.cal, 'Appointments', apptTileText()]].concat(perm('billing') ? [['pb', ICON.card, 'Payments & Balances', 'Collected, and still unpaid']] : []).concat(isAdmin() && perm('billing') ? [['reports', ICON.chart, 'Monthly Reports', 'Income, treatments, patients']] : []).concat([['recall', ICON.bell, 'Patient Reminders', recallTileText()]]).concat(isOwner() ? [['settings', ICON.gear, 'Clinic Settings', 'Logo, team, online booking']] : []);
  const less = tiles.filter(x => /^(reports|recall|settings)$/.test(x[0])), split = less.length > 1, tileHtml = t2 => '<button class="tile" data-act="nav" data-v="' + t2[0] + '"><span class="ic">' + t2[1] + '</span><span><b>' + t2[2] + '</b><small>' + t2[3] + '</small></span></button>';
  const main = split ? tiles.filter(x => less.indexOf(x) < 0) : tiles, moreOn = v('ui.homeMore', false), due = recallTileText(), short = { reports: 'reports', recall: 'reminders', settings: 'settings' };
  const moreSub = /\d/.test(due) ? due : less.map(x => short[x[0]]).join(', ').replace(/^./, c => c.toUpperCase());
  const seen = Array.from(seenIds).map(id => S.patients.get(id)).filter(Boolean).slice(0, 20);
  return '<div class="hero"><div class="mark">' + markHtml() + '</div><h1>' + greet() + ', ' + esc(name) + '</h1><div class="sub">' + esc(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })) + '</div>' +
    '<div class="stats s5">' + stats.map(s => '<div class="stat' + (s[3] ? ' click" role="button" tabindex="0' : '') + '"' + (s[3] || '') + '><small>' + s[0] + '</small><b>' + esc(s[1]) + '</b><em>' + esc(s[2]) + '</em></div>').join('') + '</div>' +
    '<div class="search"><div class="in-w">' + inp('home.q', { ph: '⌕  Search name, mobile or patient no.' }) + (hits.length ? '<div class="drop">' + hits.map(p => '<button data-act="openP" data-id="' + p.id + '"><b>' + esc(nameOf(p)) + '</b><span>' + esc(pno(p)) + ' · ' + esc(p.mobile || '') + '</span></button>').join('') + '</div>' : q ? '<div class="drop"><div class="muted" style="padding:12px">No patient found.</div></div>' : '') + '</div><button class="btn acc" data-act="nav" data-v="newpatient">＋ New Patient</button></div></div>' +
    (rcN ? '<div class="card review"><div class="ic">⚑</div><div style="flex:1"><b>Needs Your Review</b><div class="muted sm">' + [rc.dups ? rc.dups + ' possible duplicate patient' + (rc.dups === 1 ? '' : 's') : '', rc.dbl ? rc.dbl + ' possible double entr' + (rc.dbl === 1 ? 'y' : 'ies') : '', rc.reqs ? rc.reqs + ' removal request' + (rc.reqs === 1 ? '' : 's') + ' from staff' : ''].filter(Boolean).join(' · ') + '</div></div><button class="btn dark sm" data-act="nav" data-v="review">Review</button></div>' : '') +
    '<div class="tiles n' + (main.length + (split ? 1 : 0)) + '">' + main.map(tileHtml).join('') + (split ? '<button class="tile" data-act="toggle" data-v="ui.homeMore" aria-expanded="' + moreOn + '"><span class="ic">' + ICON.more + '</span><span><b>' + (moreOn ? 'Less' : 'More') + '</b><small>' + moreSub + '</small></span></button>' : '') + '</div>' +
    (split && moreOn ? '<div class="tiles xmore n' + less.length + '" data-k="homeMore">' + less.map(tileHtml).join('') + '</div>' : '') +
    homeAppts() + '<div class="card"><h2>Seen Today<small>' + seen.length + '</small></h2>' + (seen.length ? '<table><tr><th>Patient</th><th class="hide-m">Treatment</th>' + (perm('billing') ? '<th class="r">Balance</th>' : '') + '</tr>' +
      seen.map(p => { const tx = ents('tx', p.id).filter(e => e.date === t).flatMap(e => e.treatments || []); const b = balanceOf(p.id);
        return '<tr class="click" data-act="openP" data-id="' + p.id + '"><td><b>' + esc(nameOf(p)) + '</b><div class="pid">' + esc(pno(p)) + '</div></td><td class="hide-m">' + esc(tx.join(', ') || '—') + '</td>' + (perm('billing') ? '<td class="r bal ' + (b > 0 ? 'pos' : 'zero') + '">' + peso(b) + '</td>' : '') + '</tr>'; }).join('') + '</table>' : '<p class="muted">No patients yet today.</p>') + '</div>';
}
function searchPatients(q) {
  const k = fold(q), digits = q.replace(/\D/g, '');
  return livePatients().filter(p => p._k.indexOf(k) >= 0 || (digits.length >= 3 && String(p.mobile || '').replace(/\D/g, '').indexOf(digits) >= 0) || (digits && p.no && String(p.no) === String(Number(digits))))
    .sort((a, b) => (lastVisit(b.id) || b.createdAt) > (lastVisit(a.id) || a.createdAt) ? 1 : -1);
}

/* ----------------------------------------------------------- patients -- */
function vPatients() {
  const q = v('plist.q'), showRm = v('plist.rm', false);
  let list = q ? searchPatients(q) : livePatients();
  if (showRm) list = Array.from(S.patients.values()).filter(p => p.removed && !p.mergedInto);
  const lv = new Map(list.map(p => [p.id, lastVisit(p.id) || String(p.createdAt).slice(0, 10)]));
  sortList(list, 'plist', { no: p => p.no || 0, name: p => nameOf(p), mobile: p => p.mobile || '', visit: p => lv.get(p.id) || '', bal: p => balanceOf(p.id) }, 'visit', 'desc');
  const lim = v('plist.lim', 100), dups = isAdmin() ? dupSets().length : 0, rmN = isAdmin() ? Array.from(S.patients.values()).filter(p => p.removed && !p.mergedInto).length : 0;
  return '<button class="back" data-act="home">← Home</button><div class="hrow"><h1>Patients</h1><span class="tag">' + livePatients().length.toLocaleString() + ' records</span><span class="sp"></span><button class="btn acc sm" data-act="nav" data-v="newpatient">＋ New Patient</button></div>' +
    (dups ? '<div class="card warnc"><div style="flex:1"><b>' + dups + ' possible duplicate patient' + (dups === 1 ? '' : 's') + '.</b> Same name with no conflicting birthdate.</div><button class="btn dark sm" data-act="nav" data-v="review" data-tab="dups">Review</button></div>' : '') +
    '<div class="card pad-s"><div class="row-f">' + inp('plist.q', { ph: '⌕  Search name, mobile or patient no.' }) + '</div></div>' +
    '<div class="card">' + (showRm ? '<div class="note">Removed patients. Restoring needs the Admin PIN.</div>' : '') + (list.length ? '<table><tr>' + sortTh('plist', 'no', 'No.') + sortTh('plist', 'name', 'Patient') + sortTh('plist', 'mobile', 'Mobile', 'hide-m') + sortTh('plist', 'visit', 'Last Visit', 'hide-m') + (perm('billing') && !showRm ? sortTh('plist', 'bal', 'Balance', 'r') : '') + '<th></th></tr>' +
      list.slice(0, lim).map(p => { const b = balanceOf(p.id), cells = '<td class="pid nw">' + esc(pno(p)) + '</td><td><b>' + esc(nameOf(p)) + '</b>' + (showRm ? '<div class="pid">' + esc(p.removeReason) + '</div>' : '') + '</td><td class="hide-m">' + esc(p.mobile || '') + '</td><td class="hide-m nw">' + esc(dShort(lv.get(p.id))) + '</td>' +
        (perm('billing') && !showRm ? '<td class="r bal ' + (b > 0 ? 'pos' : 'zero') + '">' + peso(b) + '</td>' : '') + '';
        return showRm ? '<tr>' + cells + '<td class="r"><button class="btn ghost sm" data-act="restorePatient" data-id="' + p.id + '">Restore</button></td></tr>' : xrRow('pat', p.id, cells, 6, () => patientPeek(p, lv.get(p.id))); }).join('') + '</table>' +
      (list.length > lim ? '<button class="btn ghost wide" style="margin-top:10px" data-act="more">Show more (' + (list.length - lim) + ')</button>' : '') : '<p class="muted">' + (q ? 'No patient found.' : 'No patients yet. Tap New Patient to add the first one.') + '</p>') + '</div>' +
    (rmN ? '<button class="link" data-act="toggleRm">' + (showRm ? '← Back to all patients' : 'Removed patients (' + rmN + ')') + '</button>' : '');
}

/** What a patient row shows when it opens in place. */
function patientPeek(p, visit) {
  const last = ents('tx', p.id).sort((a, b) => (b.date + b.at) > (a.date + a.at) ? 1 : -1)[0], al = (p.allergies || []).filter(a => a !== 'None').concat(p.allergyOther ? [p.allergyOther] : []), age = ageOf(p.birth), tel = String(p.mobile || '').replace(/[^\d+]/g, '');
  return (al.length ? '<div style="margin-bottom:8px"><span class="tag red">⚠ Allergy: ' + esc(al.join(', ')) + '</span></div>' : '') +
    xrList([['Mobile', tel ? '<a class="tel" href="tel:' + esc(tel) + '">' + esc(p.mobile) + '</a>' : '—'], ['Age and sex', esc([age === '' ? '' : age + ' yrs', p.sex].filter(Boolean).join(' · ')) || '—'], ['Last visit', esc(dShort(visit))], ['Last treatment', last ? esc((last.treatments || []).join(', ') + (last.tooth ? ' · tooth ' + last.tooth : '')) : '—']]) +
    '<div class="btnrow"><button class="btn dark sm" data-act="openP" data-id="' + p.id + '">Open Record</button>' + (perm('pay') ? '<button class="btn ghost sm" data-act="openP" data-id="' + p.id + '" data-tab="pay">Payments</button>' : '') + '<button class="btn ghost sm" data-act="openP" data-id="' + p.id + '" data-tab="appts">Appointments</button></div>';
}

/* ------------------------------------------------------ patient form -- */
function vPatientForm(edit) {
  const f = F('pf');
  const dup = !edit && f.last && f.first ? livePatients().filter(p => fold(p.last) === fold(f.last) && fold(p.first) === fold(f.first)) : [];
  const al = L.allergies.concat(['None']), co = L.conditions;
  return (edit ? '' : '<button class="back" data-act="nav" data-v="patients">← Patients</button><h1>New Patient</h1>') +
    '<div class="grid2 top-a"><div class="card"><h2>Personal Details</h2><div class="row4">' + fld('Last Name *', inp('pf.last')) + fld('First Name *', inp('pf.first')) + fld('M.I.', inp('pf.middle', { max: 1, ph: 'B' })) + fld('Suffix', sel('pf.suffix', ['', 'Jr.', 'Sr.', 'II', 'III', 'IV'])) + '</div>' +
    (dup.length ? '<div class="note warn">A patient with this name already exists: ' + dup.map(p => '<button class="link" data-act="openP" data-id="' + p.id + '">' + esc(nameOf(p) + ' · ' + pno(p)) + '</button>').join(', ') + '. Check it is not the same person.</div>' : '') +
    '<div class="row2">' + fld('Sex *', chips('pf.sex', ['Female', 'Male', 'Others'])) + fld('Birthdate', inp('pf.birth', { type: 'date' })) + '</div><div class="row2">' + fld('Mobile', inp('pf.mobile', { mode: 'tel', ph: '09XX XXX XXXX' })) + fld('Email', inp('pf.email', { mode: 'email' })) + '</div>' +
    fld('Occupation', sel('pf.occupation', [''].concat(L.occupations))) + addrFields() + '</div>' +
    '<div class="card"><h2>Medical History</h2>' + fld('Allergies', msel('pf.allergies', al, { add: 1, ph: 'None recorded', sph: 'Search or type another allergy', addNote: 'for this patient' })) + fld('Medical Conditions', msel('pf.conditions', co, { add: 1, ph: 'None recorded', sph: 'Search or type another condition', addNote: 'for this patient' })) +
    fld('Current Medicines', inp('pf.meds', { ph: 'e.g. Losartan 50 mg daily' })) + fld('Notes', inp('pf.notes')) + '</div></div>' +
    '<div class="actions">' + (edit ? '<button class="btn ghost" data-act="cancelEdit">Cancel</button>' : '<span></span>') + '<button class="btn dark" data-act="savePatient">' + (edit ? 'Save Changes' : 'Save Patient') + '</button></div>';
}
let PLACES = null, placesLoading = false;
function addrFields() {
  if (!PLACES) { if (!placesLoading) { placesLoading = true; fetch('places.json').then(r => r.json()).then(j => { PLACES = j; rerender(); }).catch(() => { placesLoading = false; }); } return '<div class="muted sm">Loading the list of barangays…</div>' + inp('pf.street', { ph: 'House no., street' }); }
  const prov = v('pf.prov'), city = v('pf.city'), cities = prov && PLACES[prov] ? Object.keys(PLACES[prov]) : [], brgys = prov && city && PLACES[prov] && PLACES[prov][city] ? PLACES[prov][city] : [];
  return '<div class="addr">' + sel('pf.prov', Object.keys(PLACES), { blank: '— Province —' }) + (prov ? sel('pf.city', cities, { blank: '— City / Municipality —' }) : '') + (city ? sel('pf.brgy', brgys, { blank: '— Barangay —' }) : '') + inp('pf.street', { ph: 'House no., street, subdivision' }) + '</div>';
}
function patientToForm(p) { const ao = String(p.allergyOther || '').trim(), co = String(p.conditionOther || '').trim(); S.f.pf = JSON.parse(JSON.stringify({ last: p.last, first: p.first, middle: p.middle, suffix: p.suffix, sex: p.sex, birth: p.birth, mobile: p.mobile, email: p.email, occupation: p.occupation, prov: p.prov, city: p.city, brgy: p.brgy, street: p.street, allergies: p.allergies || [], allergyOther: p.allergyOther, conditions: p.conditions || [], conditionOther: p.conditionOther, meds: p.meds, notes: p.notes })); if (ao) S.f.pf.allergies = (S.f.pf.allergies || []).concat(ao.split(/\s*[,;]\s*/).filter(Boolean)); if (co) S.f.pf.conditions = (S.f.pf.conditions || []).concat(co.split(/\s*[,;]\s*/).filter(Boolean)); }

/* -------------------------------------------------------- patient page -- */
function vPatient() {
  const p = S.patients.get(S.route.id);
  if (!p) return '<p class="muted">Patient not found.</p>';
  if (p.mergedInto) { const into = S.patients.get(finalPatient(p.id)); return '<div class="card"><p>This record was merged into <b>' + esc(nameOf(into)) + ' · ' + esc(pno(into)) + '</b>.</p><button class="btn dark sm" data-act="openP" data-id="' + into.id + '">Open It</button></div>'; }
  const tab = S.route.tab || 'tx', b = balanceOf(p.id);
  const al = (p.allergies || []).filter(a => a !== 'None').concat(p.allergyOther ? [p.allergyOther] : []);
  const head = '<button class="back" data-act="nav" data-v="patients">← Patients</button><div class="card phead"><span class="av big">' + esc(initials((p.first || '') + ' ' + (p.last || ''))) + '</span><div style="flex:1;min-width:0"><div class="pn">' + esc(nameOf(p)) + (p.removed ? ' <span class="tag red">Removed</span>' : '') + '</div>' +
    '<div class="muted">' + esc([pno(p), p.sex, ageOf(p.birth) !== '' ? ageOf(p.birth) + ' yrs' : '', p.mobile, addrOf(p)].filter(Boolean).join(' · ')) + '</div>' +
    (al.length ? '<span class="tag red">⚠ Allergy: ' + esc(al.join(', ')) + '</span>' : '') + ((p.conditions || []).length ? ' <span class="tag amber">' + esc(p.conditions.join(', ')) + '</span>' : '') + nextApptTag(p) + ((p.mergedIds || []).length ? ' <span class="tag">merged with ' + esc(p.mergedIds.map(id => pno(S.patients.get(id))).join(', ')) + '</span>' : '') + '</div>' +
    (perm('billing') ? '<div class="pbal"><small>Balance</small><b class="' + (b > 0 ? 'pos' : '') + '">' + peso(b) + '</b></div>' : '') + '</div>' +
    '<div class="tabs">' + [['info', 'Patient Info'], ['tx', 'Treatment'], ['pay', 'Payments'], ['docs', 'Documents'], ['chart', 'Tooth Chart'], ['appts', 'Appointments' + (apptsOf(p.id).filter(a => apptLive(a) && a.date >= today()).length ? ' · ' + apptsOf(p.id).filter(a => apptLive(a) && a.date >= today()).length : '')], ['files', 'Files & X-Rays' + (filesOf(p.id).length ? ' · ' + filesOf(p.id).length : '')]].map(t => '<button class="' + (t[0] === tab ? 'on' : '') + '" data-act="ptab" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
  return head + (tab === 'info' ? pInfo(p) : tab === 'pay' ? pPay(p) : tab === 'docs' ? pDocs(p) : tab === 'files' ? pFiles(p) : tab === 'chart' ? pChart(p) : tab === 'appts' ? pAppts(p) : pTx(p));
}
function pInfo(p) {
  if (S.route.edit) return vPatientForm(true);
  const row = (a, b) => '<tr><td class="muted" style="width:38%">' + a + '</td><td>' + (b || '—') + '</td></tr>';
  return '<div class="grid2 top-a"><div class="card"><h2>Personal Details</h2><table>' + row('Name', esc(fullName(p))) + row('Sex', esc(p.sex)) + row('Birthdate', esc(dLong(p.birth)) + (p.birth ? ' · ' + ageOf(p.birth) + ' yrs' : '')) + row('Mobile', esc(p.mobile)) + row('Email', esc(p.email)) + row('Occupation', esc(p.occupation)) + row('Address', esc(addrOf(p))) + row('Last dental visit', esc(dLong(lastVisit(p.id)))) + '</table></div>' +
    '<div class="card"><h2>Medical History</h2><table>' + row('Allergies', esc((p.allergies || []).concat(p.allergyOther ? [p.allergyOther] : []).join(', '))) + row('Conditions', esc((p.conditions || []).concat(p.conditionOther ? [p.conditionOther] : []).join(', '))) + row('Medicines', esc(p.meds)) + row('Notes', esc(p.notes)) + '</table>' +
    '<p class="muted sm">Added ' + esc(dLong(String(p.createdAt).slice(0, 10))) + ' by ' + esc(whoName(p.by)) + '</p></div></div>' +
    '<div class="actions">' + (isAdmin() && !p.removed ? '<button class="btn ghost red-t" data-act="rmPatient">Remove Patient</button>' : '<span></span>') + '<button class="btn dark" data-act="editPatient">Edit Details</button></div>';
}
function entryRow(store, e) {
  const desc = store === 'tx' ? '<b>' + esc((e.treatments || []).join(', ')) + '</b><div class="pid clip">' + esc([e.tooth ? 'Tooth ' + e.tooth : '', e.surface, e.anes ? e.anes + ' · ' + (e.qty || '') : '', e.notes].filter(Boolean).join(' · ')) + '</div>' : '';
  return desc;
}
/** What a treatment or payment row shows when it opens in place. */
function entryPeek(store, e) {
  const who = ['Saved by', esc(whoName(e.by) + ' · ' + dShort(e.at) + ' ' + tShort(e.at))], notes = ['Notes', esc(e.notes || '')];
  const rows = store === 'tx' ? [['Tooth', esc(e.tooth || '—')], ['Surface', esc(e.surface || '')], ['Anesthesia', esc(e.anes ? e.anes + (e.qty ? ' · ' + e.qty : '') : '')], notes, who] :
    [['Method', esc(e.method || '—')], ['Reference no.', esc(e.ref || '')], ['Discount', Number(e.disc) ? esc((e.discType ? e.discType + ' · ' : '') + peso(e.disc) + (e.discId ? ' · ID ' + e.discId : '')) : ''], notes, who];
  const acts = (store === 'pay' && perm('receipts') && Number(e.paid) > 0 ? '<button class="btn dark sm" data-act="receipt" data-id="' + e.id + '">Receipt</button>' : '') +
    (isAdmin() ? '<button class="btn ghost sm red-t" data-act="rmEntry" data-store="' + store + '" data-id="' + e.id + '">Remove Entry</button>' : myToday(e) && !reqFor(e) ? '<button class="btn ghost sm" data-act="askRm" data-store="' + store + '" data-id="' + e.id + '">Ask Admin to Remove</button>' : '');
  return xrList(rows) + (acts ? '<div class="btnrow">' + acts + '</div>' : '');
}
function myToday(e) { return isStaff(S.who) && e.by === S.who && String(e.at).slice(0, 10) === today(); }
function reqFor(e) { return Array.from(S.reqs.values()).filter(r => r.eid === e.id).sort((a, b) => a.at < b.at ? 1 : -1)[0]; }
function reqChip(e) { const r = reqFor(e); if (!r) return ''; return r.status === 'open' ? '<span class="tag amber">Asked the admin</span>' : r.status === 'removed' ? '<span class="tag red">Removed by admin</span>' : '<span class="tag">Admin kept it</span>'; }
function rowActs(store, e) {
  if (isAdmin()) return '<button class="ib" title="Remove" data-act="rmEntry" data-store="' + store + '" data-id="' + e.id + '">' + ICON.trash + '</button>';
  if (myToday(e) && !reqFor(e)) return '<button class="link sm" data-act="askRm" data-store="' + store + '" data-id="' + e.id + '">Ask Admin to Remove</button>';
  return reqChip(e);
}
function removedList(store, list) {
  if (!list.length || !isAdmin()) return '';
  const open = v('ui.rm_' + store, false);
  return '<div class="rmw"><button class="link" data-act="toggle" data-v="ui.rm_' + store + '">' + (open ? '▾' : '▸') + ' ' + list.length + ' removed entr' + (list.length === 1 ? 'y' : 'ies') + ' <span class="muted">(not counted)</span></button>' +
    (open ? list.map(e => '<div class="rmrow"><div style="flex:1"><s>' + esc(dShort(e.date)) + ' · ' + (store === 'pay' ? esc(peso(e.charge)) + ' / ' + esc(peso(e.paid)) + ' · ' + esc(e.method || '') + (e.ref ? ' ' + esc(e.ref) : '') : esc((e.treatments || []).join(', '))) + '</s><div class="pid">' + esc(e.voidReason) + (e.voidNote ? ' · ' + esc(e.voidNote) : '') + ' · removed by ' + esc(whoName(e.voidBy)) + ', ' + esc(dShort(e.voidAt)) + ' ' + esc(tShort(e.voidAt)) + '</div></div><button class="btn ghost sm" data-act="restoreEntry" data-store="' + store + '" data-id="' + e.id + '">Restore</button></div>').join('') : '') + '</div>';
}
function pTx(p) {
  const f = F('tx'); if (!f.date) f.date = today();
  const list = ents('tx', p.id).sort((a, b) => (b.date + b.at) > (a.date + a.at) ? 1 : -1);
  const dbl = doubleGroups(p.id).filter(g => g.store === 'tx');
  return (dbl.length && isAdmin() ? dblWarn(dbl) : '') + '<div class="grid2 top-a"><div class="card"><h2>Add Treatment</h2>' + fld('Date', inp('tx.date', { type: 'date' })) +
    fld('Treatment *', msel('tx.treatments', txOptions(), { add: 1, addTo: 'clinicTx', mine: S.clinic.customTx || [], ph: 'Choose treatments', sph: 'Search, e.g. “filling”', addNote: 'to your list' })) +
    fld('Tooth No.', msel('tx.teeth', [], { teeth: 1, ph: 'Choose teeth, or Full mouth' })) +
    '<div class="row2">' + fld('Surface', sel('tx.surface', [''].concat(L.surfaces))) + fld('Notes', inp('tx.notes', { ph: 'Optional' })) + '</div>' +
    '<div class="btnrow"><button class="btn dark sm" data-act="saveTx">Save Treatment</button>' + (perm('pay') ? '<button class="btn ghost sm" data-act="saveTx" data-then="pay">Save & Add Payment</button>' : '') + '</div></div>' +
    '<div class="card"><h2>Treatment Record</h2>' + (list.length ? '<table><tr><th>Date</th><th>Treatment</th><th></th></tr>' + list.map(e => xrRow('tx', e.id, '<td class="nw">' + esc(dShort(e.date)) + '<div class="pid">' + esc(tShort(e.at)) + ' · ' + esc(whoName(e.by)) + '</div></td><td>' + entryRow('tx', e) + (e.mergedFrom ? ' <span class="tag">from ' + esc(pno(S.patients.get(e.mergedFrom))) + '</span>' : '') + (isAdmin() ? '' : ' ' + reqChip(e)) + '</td>', 3, () => entryPeek('tx', e))).join('') + '</table>' : '<p class="muted">No treatments yet.</p>') +
    removedList('tx', ents('tx', p.id, true).filter(e => e.voided)) + '</div></div>';
}
function dblWarn(groups) {
  return groups.map(g => '<div class="card warnc"><div style="flex:1"><b>Possible double entry.</b> Two ' + (g.store === 'pay' ? 'payments' : 'treatments') + ' with the same details were saved ' + Math.max(1, Math.round((new Date(g.keep.at) - new Date(g.remove[0].at)) / 60000)) + ' minute(s) apart.' + (g.notesDiffer ? ' <span class="tag amber">Check first · notes differ</span>' : '') + '</div><button class="btn ghost sm" data-act="notDouble" data-key="' + esc(g.key) + '">Not a Double</button><button class="btn dark sm" data-act="fixDouble" data-key="' + esc(g.key) + '">Fix: Remove the Earlier One</button></div>').join('');
}
function pPay(p) {
  const f = F('pay'); if (!f.date) f.date = today(); if (!f.method) f.method = 'Cash'; if (!f.discType) f.discType = 'None';
  const t = totalsOf(p.id), list = ents('pay', p.id).sort((a, b) => (b.date + b.at) > (a.date + a.at) ? 1 : -1);
  const dt = L.discounts.find(d => d.name === f.discType) || L.discounts[0], charge = num(f.charge) || 0;
  const discAuto = dt.rate ? n2(charge * dt.rate / 100) : null;
  const dbl = doubleGroups(p.id).filter(g => g.store === 'pay');
  const form = perm('pay') ? '<div class="card"><h2>Record Payment</h2><div class="row2">' + fld('Date', inp('pay.date', { type: 'date' })) + fld('Charge for Today', inp('pay.charge', { mode: 'decimal', ph: '0.00' })) + '</div>' +
    '<div class="row2">' + fld('Discount', sel('pay.discType', L.discounts.map(d => ({ v: d.name, t: d.name + (d.rate ? ' (' + d.rate + '%)' : '') })))) + (dt.name !== 'None' ? fld(dt.rate ? 'Discount Amount' : 'Discount Amount *', dt.rate ? '<div class="in ro">' + peso(discAuto) + '</div>' : inp('pay.disc', { mode: 'decimal' })) : fld('Amount Paid', inp('pay.paid', { mode: 'decimal', ph: '0.00' }))) + '</div>' +
    (dt.name !== 'None' ? '<div class="row2">' + (dt.needsId ? fld('ID No.', inp('pay.discId')) : '<div></div>') + fld('Amount Paid', inp('pay.paid', { mode: 'decimal', ph: '0.00' })) + '</div>' : '') +
    fld('Method', chips('pay.method', L.methods)) + (L.refMethods.indexOf(f.method) >= 0 ? fld(f.method === 'Card' ? 'Approval No.' : 'Reference No.', inp('pay.ref', { ph: 'From the receipt' })) : '') + fld('Notes', inp('pay.notes', { ph: 'Optional' })) +
    (perm('billing') ? '<div class="muted sm">Balance before: ' + peso(t.bal) + ' · after: <b>' + peso(n2(t.bal + charge - (discAuto !== null ? discAuto : num(f.disc) || 0) - (num(f.paid) || 0))) + '</b></div>' : '') +
    '<div class="btnrow"><button class="btn dark sm" data-act="savePay">Save Payment</button>' + (perm('receipts') ? '<button class="btn ghost sm" data-act="savePay" data-then="receipt">Save & Print Receipt</button>' : '') + '</div></div>' : '<div class="card"><p class="muted">Recording payments is turned off for this profile.</p></div>';
  if (!perm('billing')) {
    const mine = Array.from(S.pay.values()).filter(e => e.pid === p.id && e.by === S.who && String(e.at).slice(0, 10) === today() && !e.voided);
    return '<div class="grid2 top-a">' + form + '<div class="card"><h2>Saved by You Today</h2>' + (mine.length ? mine.map(e => '<div class="row-between line"><span>' + esc(tShort(e.at)) + ' · Paid ' + esc(peso(e.paid)) + ' · ' + esc(e.method) + '</span><span>' + (perm('receipts') ? '<button class="link sm" data-act="receipt" data-id="' + e.id + '">Receipt</button> ' : '') + rowActs('pay', e) + '</span></div>').join('') : '<p class="muted">Nothing yet today.</p>') +
      '<div class="note">Billing is hidden for this profile: no balances, totals or payment history.</div></div></div>';
  }
  return (dbl.length && isAdmin() ? dblWarn(dbl) : '') + '<div class="card"><div class="sum"><div><small>Total Billed</small><b>' + peso(t.billed) + '</b></div><div><small>Total Paid</small><b>' + peso(t.paid) + '</b></div><div class="hl"><small>Balance</small><b>' + peso(t.bal) + '</b></div></div></div>' +
    '<div class="grid2 top-a pay-g">' + form + '<div class="card"><div class="row-between"><h2>Payment History</h2>' + (perm('receipts') ? '<button class="btn ghost sm" data-act="stmt">Statement</button>' : '') + '</div>' +
    (list.length ? '<table><tr><th>Date</th><th class="r">Charge</th><th class="r">Paid</th><th class="hide-m">Method</th><th></th></tr>' + list.map(e => { const dg = dbl.find(g => g.remove.concat([g.keep]).indexOf(e) >= 0);
      return xrRow('pay', e.id, '<td class="nw"><b>' + esc(dShort(e.date)) + '</b><div class="pid">' + esc(tShort(e.at)) + ' · ' + esc(whoName(e.by)) + '</div>' + (isAdmin() ? '' : reqChip(e)) + '</td><td class="r">' + peso(e.charge) + (Number(e.disc) ? '<div class="pid">−' + peso(e.disc) + '</div>' : '') + '</td><td class="r">' + peso(e.paid) + '</td><td class="hide-m">' + esc(e.method || '') + (e.ref ? '<div class="pid">' + esc(e.ref) + '</div>' : '') + (dg ? ' <span class="tag amber">Possible double</span>' : '') + (e.mergedFrom ? ' <span class="tag">from ' + esc(pno(S.patients.get(e.mergedFrom))) + '</span>' : '') + '</td>', 5, () => entryPeek('pay', e)); }).join('') + '</table>' : '<p class="muted">No payments yet.</p>') +
    removedList('pay', ents('pay', p.id, true).filter(e => e.voided)) + '<p class="muted sm">A payment can never be more than what is owed.</p></div></div>';
}
function pDocs(p) {
  const list = Array.from(S.docBy.get(p.id) || []).map(id => S.docs.get(id)).filter(Boolean).sort((a, b) => a.at < b.at ? 1 : -1).filter(d => perm(d.type === 'cert' || d.type === 'hist' || d.type === 'consent' || d.type === 'ref' || d.type === 'img' ? 'certs' : d.type === 'rx' ? 'rx' : 'receipts'));
  const btn = (k, t, d, ok) => '<div class="docbtn' + (ok ? '' : ' off') + '"><div class="dt">' + (k === 'rx' ? '<i>Rx</i>' : '📄') + '</div><div style="flex:1"><b>' + t + '</b><small>' + (ok ? d : 'Not allowed for this profile') + '</small></div>' + (ok ? '<button class="btn dark sm" data-act="newDoc" data-v="' + k + '">New</button>' : '<span class="muted">🔒</span>') + '</div>';
  return '<div class="grid2 top-a"><div class="card"><h2>New Document</h2>' + signerPick() + btn('cert', 'Dental Certificate', isStaff(S.who) ? 'Prepared by ' + esc(whoName(S.who)) + ', issued in ' + esc(dentRec(docDent()).name) + '\'s name' : 'With your logo and signature', perm('certs')) +
    btn('rx', 'Prescription', 'Medicines and post-care', perm('rx')) + btn('consent', 'Informed Consent', 'Procedure, risks and signatures', perm('certs')) +
    '<button class="btn ghost wide" data-act="toggle" data-v="ui.docMore" aria-expanded="' + v('ui.docMore', false) + '">' + (v('ui.docMore', false) ? 'Fewer Documents ▴' : 'More Documents ▾') + '</button>' + (!v('ui.docMore', false) ? '' : btn('ref', 'Referral Letter', 'To a specialist or physician', perm('certs')) + btn('img', 'Imaging Request', 'Panoramic, ceph, CBCT, scans, casts, photos', perm('certs')) + btn('hist', 'Treatment History', 'Every treatment by date and tooth', perm('certs')) + btn('stmt', 'Statement of Account', 'Everything billed and paid', perm('receipts') && perm('billing'))) + '</div>' +
    '<div class="card"><h2>Issued</h2>' + (list.length ? '<table><tr><th>Date</th><th>Document</th><th></th></tr>' + list.map(d => '<tr><td class="nw">' + esc(dShort(d.date)) + '<div class="pid">' + esc(whoName(d.by)) + '</div></td><td><b>' + esc(DOC_NAMES[d.type]) + '</b><div class="pid">' + esc(docNo(d)) + '</div>' + ((d.sent || []).length ? '<div class="pid" style="color:#067647">✓ Sent by ' + esc(Array.from(new Set(d.sent.map(x => x.via))).join(' and ')) + '</div>' : '') + '</td><td class="r"><button class="btn ghost sm" data-act="openDoc" data-id="' + d.id + '">Open</button></td></tr>').join('') + '</table>' : '<p class="muted">No documents yet.</p>') + '</div></div>';
}

/* --------------------------------------------- Payments & Balances -- */
function rangeOf(k, a, b) {
  const t = new Date(today() + 'T00:00:00');
  if (k === 'today') return [today(), today()];
  if (k === 'week') { const s = new Date(t); s.setDate(t.getDate() - t.getDay()); return [ymd(s), today()]; }
  if (k === 'month') return [today().slice(0, 8) + '01', today()];
  if (k === 'custom') return [a || '0000', b || '9999'];
  return ['0000', '9999'];
}
function vPB() {
  const k = v('pb.r', 'all'), [a, b] = rangeOf(k, v('pb.a'), v('pb.b'));
  let billed = 0, coll = 0;
  S.pay.forEach(e => { if (e.voided || e.hist || !isLivePid(e.pid) || e.date < a || e.date > b) return; billed += (Number(e.charge) || 0) - (Number(e.disc) || 0); coll += Number(e.paid) || 0; });
  const lbOf = id => ents('pay', id).filter(e => Number(e.charge)).map(e => e.date).sort().pop() || '';
  const owe = sortList(livePatients().map(p => ({ p: p, b: balanceOf(p.id) })).filter(x => x.b > 0), 'pb', { no: x => x.p.no || 0, name: x => nameOf(x.p), mobile: x => x.p.mobile || '', last: x => lbOf(x.p.id), bal: x => x.b }, 'bal', 'desc');
  const owed = owe.reduce((s, x) => s + x.b, 0);
  return '<button class="back" data-act="home">← Home</button><h1>Payments &amp; Balances</h1><div class="card"><div class="chips">' + [['all', 'All Time'], ['today', 'Today'], ['week', 'This Week'], ['month', 'This Month'], ['custom', 'Custom']].map(x => '<button class="pill' + (k === x[0] ? ' on' : '') + '" data-chip="pb.r" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
    (k === 'custom' ? '<div class="row2" style="max-width:420px">' + fld('From', inp('pb.a', { type: 'date' })) + fld('To', inp('pb.b', { type: 'date' })) + '</div>' : '') +
    '<div class="sum four"><div><small>Billed</small><b>' + peso(billed) + '</b></div><div><small>Collected</small><b>' + peso(coll) + '</b></div><div class="hl"><small>Still Owed (today)</small><b>' + peso(owed) + '</b></div><div><small>Patients with Balance</small><b>' + owe.length + '</b></div></div></div>' +
    '<div class="card">' + (owe.length ? '<table><tr>' + sortTh('pb', 'no', 'No.') + sortTh('pb', 'name', 'Patient') + sortTh('pb', 'mobile', 'Mobile', 'hide-m') + sortTh('pb', 'last', 'Last Bill', 'hide-m') + sortTh('pb', 'bal', 'Balance', 'r') + '<th></th></tr>' + owe.slice(0, v('pb.lim', 100)).map(x => { const lb = lbOf(x.p.id);
      return '<tr class="click" data-act="openP" data-id="' + x.p.id + '" data-tab="pay"><td class="pid nw">' + esc(pno(x.p)) + '</td><td><b>' + esc(nameOf(x.p)) + '</b></td><td class="hide-m">' + esc(x.p.mobile || '') + '</td><td class="hide-m nw">' + esc(dShort(lb)) + '</td><td class="r bal pos">' + peso(x.b) + '</td><td class="r">' + (perm('receipts') ? '<button class="btn ghost sm" data-act="stmtFor" data-id="' + x.p.id + '">Statement</button>' : '') + '</td></tr>'; }).join('') + '</table>' : '<p class="muted">Nobody owes anything. 🎉</p>') + '</div>';
}

/* ------------------------------------------------------------ review -- */
function vReview() {
  const tab = S.route.tab || 'dups', rc = reviewCounts();
  const tabs = [['dups', 'Duplicate Patients', rc.dups], ['dbl', 'Double Entries', rc.dbl], ['reqs', 'Removal Requests', rc.reqs]];
  let body = '';
  if (tab === 'dups') {
    const sets = dupSets();
    body = sets.length ? '<div class="row-between mt"><span class="muted">Same last and first name, with no conflicting birthdate, middle initial or suffix. A shared mobile number alone is not counted.</span>' + (sets.length > 1 ? '<button class="btn dark sm" data-act="mergeAll">Merge All (' + sets.length + ')</button>' : '') + '</div>' + sets.map(s => {
      const keepId = v('dupk.' + s.key, s.keep.id), all = [s.keep].concat(s.others);
      const col = p => { const t = totalsOf(p.id); return '<button class="dupc' + (p.id === keepId ? ' on' : '') + '" data-act="dupKeep" data-key="' + esc(s.key) + '" data-id="' + p.id + '"><div class="row-between"><span class="pid">' + esc(pno(p)) + '</span><span class="kp">' + (p.id === keepId ? '◉ Keep this one' : '○ Keep this one') + '</span></div><b>' + esc(nameOf(p)) + '</b><table>' +
        [['Birthdate', dShort(p.birth) || '—'], ['Mobile', p.mobile || '—'], ['Treatments', ents('tx', p.id).length], ['Payments', ents('pay', p.id).length], ['Balance', peso(t.bal)], ['Documents', (S.docBy.get(p.id) || new Set()).size]].map(r => '<tr><td class="muted">' + r[0] + '</td><td class="r">' + esc(r[1]) + '</td></tr>').join('') + '</table><div class="muted sm">Updated ' + esc(dShort(String(p.updatedAt || p.createdAt).slice(0, 10))) + '</div></button>'; };
      const others = all.filter(p => p.id !== keepId), nTx = others.reduce((n, p) => n + ents('tx', p.id).length, 0), nPay = others.reduce((n, p) => n + ents('pay', p.id).length, 0), nDoc = others.reduce((n, p) => n + (S.docBy.get(p.id) || new Set()).size, 0);
      return '<div class="card"><b>' + esc(nameOf(s.keep)) + '</b><div class="dupg">' + all.map(col).join('') + '</div><div class="row-between mt"><span class="muted sm">Merging moves ' + nTx + ' treatment(s), ' + nPay + ' payment(s) and ' + nDoc + ' document(s) into <b>' + esc(pno(S.patients.get(keepId))) + '</b>. The other record is closed and marked "merged into ' + esc(pno(S.patients.get(keepId))) + '".</span><span class="nw"><button class="btn ghost sm" data-act="notSame" data-key="' + esc(s.key) + '">Not the Same Person</button> <button class="btn dark sm" data-act="merge" data-key="' + esc(s.key) + '">Merge</button></span></div></div>';
    }).join('') : '<div class="card"><p class="muted">No possible duplicate patients. ✓</p></div>';
  } else if (tab === 'dbl') {
    const gs = doubleGroups();
    body = gs.length ? '<div class="row-between mt"><span class="muted">Same patient, date and details saved twice. Fixing keeps the copy saved last and removes the earlier one ("Double entry · same as …"). You can restore it later.</span><button class="btn dark sm" data-act="fixAll">Fix All (' + gs.length + ')</button></div>' + gs.map(g => {
      const p = S.patients.get(g.pid), line = e => g.store === 'pay' ? esc(peso(e.charge)) + ' / ' + esc(peso(e.paid)) + ' · ' + esc(e.method || '') + (e.ref ? ' ' + esc(e.ref) : '') + (e.notes ? ' · note: "' + esc(e.notes) + '"' : '') : esc((e.treatments || []).join(', ')) + (e.tooth ? ' · ' + esc(e.tooth) : '');
      return '<div class="card"><div class="row-between"><span><b class="click" data-act="openP" data-id="' + g.pid + '">' + esc(nameOf(p)) + '</b> <span class="tag">' + (g.store === 'pay' ? 'Payment' : 'Treatment') + '</span>' + (g.notesDiffer ? ' <span class="tag amber">Check first · notes differ</span>' : '') + '</span><span class="nw"><button class="btn ghost sm" data-act="notDouble" data-key="' + esc(g.key) + '">Not a Double</button> <button class="btn dark sm" data-act="fixDouble" data-key="' + esc(g.key) + '">Fix This One</button></span></div><table>' +
        '<tr><td style="width:170px"><span class="tag green">KEEP · SAVED LAST</span></td><td class="nw">' + esc(dShort(g.keep.date)) + ' · ' + esc(tShort(g.keep.at)) + '</td><td>' + line(g.keep) + '</td><td class="muted">' + esc(whoName(g.keep.by)) + '</td></tr>' +
        g.remove.map(e => '<tr><td><span class="tag red">REMOVE · SAVED EARLIER</span></td><td class="nw">' + esc(dShort(e.date)) + ' · ' + esc(tShort(e.at)) + '</td><td>' + line(e) + '</td><td class="muted">' + esc(whoName(e.by)) + '</td></tr>').join('') + '</table></div>';
    }).join('') : '<div class="card"><p class="muted">No double entries. ✓</p></div>';
  } else {
    const rs = openReqs();
    body = '<p class="muted mt">Your assistant can\'t remove entries; they ask here. Your answer is shown to them.</p>' + (rs.length ? rs.map(r => { const e = entryOf(r.kind, r.eid), p = S.patients.get(e.pid);
      return '<div class="card reqc"><span class="av asst">' + esc(initials(S.staff.asstName || 'A')) + '</span><div style="flex:1"><div class="muted sm">' + esc(whoName(r.by)) + ' asked to remove · ' + esc(dShort(r.at)) + ' ' + esc(tShort(r.at)) + '</div><b class="click" data-act="openP" data-id="' + e.pid + '">' + esc(nameOf(p)) + ' · ' + esc(pno(p)) + '</b><div>' + esc(dShort(e.date)) + ' · ' + (r.kind === 'pay' ? 'Paid ' + esc(peso(e.paid)) + ' · ' + esc(e.method || '') + (e.ref ? ' ' + esc(e.ref) : '') : esc((e.treatments || []).join(', '))) + '</div><div class="muted sm"><span class="tag">' + esc(r.reason) + '</span> ' + (r.note ? '"' + esc(r.note) + '"' : '') + '</div></div><span class="nw"><button class="btn ghost sm" data-act="reqKeep" data-id="' + r.id + '">Keep It</button> <button class="btn red sm" data-act="reqRemove" data-id="' + r.id + '">Remove It</button></span></div>'; }).join('') : '<div class="card"><p class="muted">No requests. ✓</p></div>');
  }
  return '<button class="back" data-act="home">← Home</button><h1>Needs Your Review</h1><div class="muted">Admin only. Found automatically; nothing changes until you choose.</div><div class="tabs">' + tabs.map(t => '<button class="' + (t[0] === tab ? 'on' : '') + '" data-act="rtab" data-v="' + t[0] + '">' + t[1] + ' <span class="tag' + (t[2] ? ' amber' : '') + '">' + t[2] + '</span></button>').join('') + '</div>' + body;
}

/* ----------------------------------------------------------- settings -- */
function vSettings() {
  const tab = S.route.tab || 'clinic';
  const tabs = [['clinic', 'Clinic & Documents'], ['tx', 'Treatments'], ['asst', 'Team & Security'], ].concat(isStudentPlan() ? [] : [['book', 'Online Booking']]).concat([['plan', 'Plan & Payments'], ['data', 'Your Data']]);
  return '<button class="back" data-act="home">← Home</button><h1>Clinic Settings</h1><div class="muted">Dentist 1 (admin) only</div><div class="tabs">' + tabs.map(t => '<button class="' + (t[0] === tab ? 'on' : '') + '" data-act="stab" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
    (tab === 'tx' ? sTx() : tab === 'asst' ? sAsst() : tab === 'book' ? sBook() : tab === 'plan' ? sPlan() : tab === 'data' ? sData() : sClinic());
}
function sClinic() {
  const f = F('sc');
  if (!f._init) Object.assign(f, { _init: 1, name: S.clinic.name, street: S.clinic.prov ? S.clinic.street : S.clinic.addr, prov: S.clinic.prov, city: S.clinic.prov ? S.clinic.city : '', brgy: S.clinic.brgy, phone: S.clinic.phone, brand: S.clinic.brand || DV_NAVY, accent: S.clinic.accent || DV_PINK, logoMode: S.clinic.logoMode,
    dname: S.dentist.name, dprinted: S.dentist.printed, prc: S.dentist.prc, prcUntil: S.dentist.prcUntil, ptr: S.dentist.ptr });
  const lg = f.logo, cur = lg ? '<img src="' + ((f.logoMode || 'clean') === 'asis' ? lg.asis : lg.clean) + '" style="width:100%;height:100%;object-fit:contain">' : f.noLogo ? initialsSvg(initials(f.name), readableBrand(f.brand)) : markHtml();
  const sig = S.dentist.sigId ? S.imgs[S.dentist.sigId] : '';
  return '<div class="grid2 top-a"><div class="card"><h2>Clinic Profile</h2><div class="logo-row"><div class="logo-box">' + cur + '</div><div><label class="btn ghost sm file">⤒ Change Logo<input type="file" accept="image/*" data-file="scLogo" hidden></label> ' + ((S.clinic.logoId && !f.noLogo) || lg ? '<button class="btn ghost sm" data-act="scLogoRemove">Remove</button>' : '') + '<div class="muted sm">Background removed and spacing evened automatically · PNG, JPG or SVG</div></div></div>' +
    (lg ? '<div class="note">' + (lg.small ? 'This logo is small and may look blurry on paper. ' : '') + ['clean', 'asis', 'tile'].map(m => '<button class="pill' + ((f.logoMode || (lg.tileNeeded ? 'tile' : 'clean')) === m ? ' on' : '') + '" data-act="logoMode" data-form="sc" data-v="' + m + '">' + { clean: 'Remove Background', asis: 'Use as Is', tile: 'On White Tile' }[m] + '</button>').join('') + '</div>' : '') +
    fld('Clinic Name', inp('sc.name')) + addrBlock('sc') + fld('Phone', inp('sc.phone')) +
    '<div class="row2">' + fld('Main Colour', colorPick('sc.brand', (lg ? [lg.brand] : []).concat([DV_NAVY, '#0f766e', '#1e3a8a', '#7e22ce', '#be123c', '#14181f']).filter((x, i, a) => a.indexOf(x) === i), f.brand)) + fld('Button Colour', colorPick('sc.accent', [DV_PINK, '#f5a524', '#ffffff', '#2dd4bf', '#f472b6', '#14181f'], f.accent)) + '</div>' +
    '<div class="btnrow"><button class="btn dark sm" data-act="saveClinic">Save Clinic Profile</button></div></div>' +
    '<div><div class="card"><h2>Dentist 1 on Documents</h2>' + fld('Name Shown in the App', inp('sc.dname')) + fld('Name Printed on Documents', inp('sc.dprinted')) + '<div class="row3">' + fld('PRC No.', inp('sc.prc')) + fld('Valid Until', inp('sc.prcUntil', { type: 'date' })) + fld('PTR No.', inp('sc.ptr')) + '</div>' +
    (f.sigEdit ? sigEditor('sc') : '<label>Signature</label><div class="sigbox done">' + (sig ? '<img src="' + sig + '">' : '<span class="muted">No signature yet</span>') + '</div><div class="row-between"><span class="muted sm">Quality checked and cleaned</span><button class="btn ghost sm" data-act="sigEdit">Replace Signature</button></div>') +
    '<div class="btnrow"><button class="btn dark sm" data-act="saveDentist">Save Dentist Details</button></div></div>' +
    '<div class="card"><h2>Payment QR Codes <small>printed on patient statements</small></h2>' + (S.clinic.qrs || []).map((q, i) => '<div class="qrrow"><img src="' + (S.imgs[q.id] || '') + '"><div style="flex:1"><b>' + esc(q.label) + '</b><div class="muted sm">' + esc(q.name || '') + ' · read and checked when uploaded</div></div><button class="btn ghost sm" data-act="qrDel" data-i="' + i + '">Remove</button></div>').join('') +
    '<div class="row-f">' + sel('sc.qrLabel', ['GCash', 'Maya', 'Bank', 'Other'], { def: 'GCash' }) + '<label class="btn ghost sm file">＋ Add QR<input type="file" accept="image/*" data-file="clinicQr" hidden></label></div></div>' +
    '<div class="card"><h2>Preview</h2><div class="btnrow"><button class="btn ghost sm" data-act="preview" data-v="cert">Dental Certificate</button><button class="btn ghost sm" data-act="preview" data-v="rx">Prescription</button><button class="btn ghost sm" data-act="preview" data-v="consent">Informed Consent</button><button class="btn ghost sm" data-act="preview" data-v="ref">Referral Letter</button><button class="btn ghost sm" data-act="preview" data-v="receipt">Receipt</button></div><div class="muted sm">See how documents look with the current logo, colours and signature.</div></div></div></div>';
}
function sAsst() {
  const f = F('sa'); if (!f._init) { f._init = 1; f.aname = S.staff.asstName; f.lockMin = String(S.staff.lockMin || 0); }
  const has = !!S.staff.asstPin; if (!has && !f.aname) f.aname = 'Front Desk';
  return '<div class="grid2 top-a"><div class="card"><h2>' + (has ? 'Assistant Account' : 'Add an Assistant') + ' <span class="tag">One in the Clinic plan</span></h2>' + (has ? '' : '<p class="muted sm">No assistant yet. Your assistant uses this clinic\'s devices with their own PIN; you never share the Google password.</p>') + '<div class="row2">' + fld('Name Shown', inp('sa.aname')) + fld(has ? 'New Assistant PIN <span class="muted">(leave blank to keep)</span>' : 'Assistant\'s PIN <span class="muted">(4 digits)</span>', inp('sa.spin', { type: 'password', mode: 'numeric', max: 4 })) + '</div>' +
    '<label>What the assistant can do</label>' + permRows('saPerms') + '<div class="btnrow"><button class="btn dark sm" data-act="saveAsst">' + (has ? 'Save Assistant' : 'Add Assistant') + '</button>' + (has ? '<button class="btn ghost sm red-t" data-act="asstRemove">Remove Assistant</button>' : '') + '</div></div>' +
    '<div><div class="card"><h2>Admin PIN</h2><p class="muted sm">Needed to open the Admin profile, merge patients and remove a patient record.</p><div class="row2">' + fld('Current PIN', inp('sa.old', { type: 'password', mode: 'numeric', max: 4 })) + fld('New PIN', inp('sa.new', { type: 'password', mode: 'numeric', max: 4 })) + '</div><div class="btnrow"><button class="btn ghost sm" data-act="saveAdminPin">Change Admin PIN</button></div></div>' +
    '<div class="card"><h2>Screen Lock</h2><p class="muted sm">Asks who is using the device again after no activity. Data stays on the device.</p>' + sel('sa.lockMin', [{ v: '0', t: 'Off' }, { v: '5', t: 'After 5 minutes' }, { v: '10', t: 'After 10 minutes' }, { v: '15', t: 'After 15 minutes' }, { v: '30', t: 'After 30 minutes' }]) + '<div class="btnrow"><button class="btn ghost sm" data-act="saveLock">Save Screen Lock</button></div></div>' +
    '<div class="card"><h2>Who Did What</h2><p class="muted sm">Every save is labelled <b>Admin</b> or <b>' + esc(S.staff.asstName || 'Assistant') + '</b>, so you can see who encoded each entry.</p></div></div></div>' +
    '<p class="muted sm">Both people use this clinic\'s Google account, so these switches are enforced by DenVoyage, not by Google. Keep the Google password with the admin.</p>';
}
function pesoN(n) { return '₱' + Number(n || 0).toLocaleString('en-US'); }
function planWord(p) { return p === 'yearly' ? 'Yearly' : 'Monthly'; }
function prodName() { return S.clinic.kind === 'student' ? 'Student' : 'Clinic'; }
function planPrices(b) { const stu = S.clinic.kind === 'student', m = (b.prices && b.prices.monthly) || (stu ? PRICE_STUDENT : PRICE_DEFAULT); return { monthly: m, yearly: (b.prices && b.prices.yearly) || m * 10 }; }
function sPlan() {
  const b = billState(), stu = S.clinic.kind === 'student', st = { trial: (b.trialDays || 30) + ' Days Free', active: 'Active', grace: 'Grace Days', readonly: stu ? 'View-Only' : 'Read-Only', paused: 'Paused' }[b.state] || 'Checking…';
  const plan = b.plan || 'monthly', pr = planPrices(b), other = plan === 'yearly' ? 'monthly' : 'yearly', hist = (b.history || []);
  return '<div class="grid2 top-a"><div class="card"><h2>Your Plan</h2><div><b style="font-size:20px">' + prodName() + ' · ' + planWord(plan) + '</b> <span class="tag">' + st + '</span><div class="muted sm">' + (plan === 'yearly' ? pesoN(pr.yearly) + ' a year (pay 10 months, use 12)' : pesoN(pr.monthly) + ' a month') + ' · ' + (stu ? '1 Student' : '2 dentists + 2 staff') + ' · any number of devices</div></div>' +
    '<table class="mt">' + (b.endsOn ? '<tr><td class="muted">' + (b.inTrial ? 'Free until' : 'Paid until') + '</td><td class="r"><b>' + esc(dLong(b.endsOn)) + '</b></td></tr>' : '') + (b.amountDue !== undefined && !b.unknown ? '<tr><td class="muted">Next payment</td><td class="r">' + peso(b.amountDue) + ' · ' + planWord(plan) + (b.endsOn ? ' · due ' + esc(dShort(b.endsOn)) : '') + '</td></tr>' : '') + '</table>' +
    (b.unknown ? '<p class="muted sm">Plan details appear once this device reaches DenVoyage.</p>' : '') +
    '<div class="btnrow"><button class="btn dark" data-act="nav" data-v="pay">Pay ₱' + (b.amountDue !== undefined ? b.amountDue : (b.price || planPrices(b).monthly)) + '</button>' + (b.unknown || b.pending ? '' : '<button class="btn ghost sm" data-act="planSwitch" data-v="' + other + '">Switch to ' + planWord(other) + '</button>') + '<button class="btn ghost sm" data-act="billRefresh">Check Again</button></div>' +
    '<p class="muted sm">✓ Nothing renews by itself, and your next payment repeats your last choice. We remind you 7, 3 and 1 day before your plan ends. ' + (stu ? 'After it, the account becomes view-only right away.' : 'After it: 7 days of grace, then read-only.') + '</p></div>' +
    '<div class="card"><h2>Payment History</h2>' + (hist.length ? '<table><tr><th>Date</th><th>For</th><th class="r">Amount</th><th>Status</th><th></th></tr>' + hist.map((h, i) => '<tr><td class="nw">' + esc(dShort(h.date)) + '</td><td>' + esc(h.kind === 'voucher' ? 'Voucher ' + h.code : (h.plan ? planWord(h.plan) + ' · ' : '') + (h.from ? dShort(h.from) + ' – ' + dShort(h.to) : '')) + (h.method ? ' · ' + esc(h.method) : '') + '</td><td class="r">' + peso(h.amount) + '</td><td><span class="tag' + (h.status === 'approved' || h.status === 'applied' ? ' green' : h.status === 'denied' ? ' red' : ' amber') + '">' + esc({ approved: 'Approved', applied: 'Applied', denied: 'Not accepted', pending: 'Being checked' }[h.status] || h.status) + '</span>' + (h.reason ? '<div class="pid">' + esc(h.reason) + '</div>' : '') + '</td><td class="r">' + (h.ar ? '<button class="link sm" data-act="ar" data-i="' + i + '">' + esc(h.ar) + '</button>' : '') + '</td></tr>').join('') + '</table>' : '<p class="muted">No payments yet.</p>') + '</div></div>';
}
function sData() {
  return '<div class="grid2 top-a"><div class="card"><h2>Where Your Records Are</h2><p>All patient records are in <b>' + esc(S.meta.email) + '</b> Google Drive, folder <b>' + esc(S.clinic.name) + ' - DenVoyage Records</b>. DenVoyage does not keep a copy.</p>' +
    '<div class="btnrow"><a class="btn ghost sm" target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/' + esc(S.meta.folderId) + '">Open in Google Drive</a><button class="btn dark sm" data-act="excel">Download Everything (Excel)</button></div></div>' +
    '<div class="card"><h2>This Device</h2><table><tr><td class="muted">Saved on this device</td><td class="r">' + livePatients().length.toLocaleString() + (livePatients().length === 1 ? ' patient · ' : ' patients · ') + (S.pending.length ? S.pending.length + ' waiting' : 'all sent') + '</td></tr><tr><td class="muted">Device</td><td class="r">' + esc(S.meta.device) + '</td></tr><tr><td class="muted">Signed in as</td><td class="r">' + esc(S.meta.email) + '</td></tr><tr><td class="muted">App version</td><td class="r">' + APP_VERSION + '</td></tr></table>' +
    '<div class="btnrow"><button class="btn ghost sm" data-act="signOut">Sign Out of This Device</button></div><p class="muted sm">Signing out removes the copy on this device; records stay in Google Drive.' + (S.pending.length ? ' <b>Wait until everything is saved first.</b>' : '') + '</p></div></div>';
}

/* ------------------------------------------------------------ pay page -- */
function vPay() {
  const b = billState(), f = F('bp'), qrs = b.qrs || [], q = qrs[Number(f.qi || 0)] || qrs[0], stu = S.clinic.kind === 'student';
  if (!f.plan) f.plan = b.plan || 'monthly';
  const pr = planPrices(b), pl = (b.plans || {})[f.plan] || {}, nx = pl.next || b.next;
  const due = pl.due !== undefined ? pl.due : f.plan === 'yearly' ? pr.yearly : (b.amountDue !== undefined ? b.amountDue : (b.price || planPrices(b).monthly));
  const back = '<button class="back" data-act="nav" data-v="settings" data-tab="plan">← ' + (stu ? 'Settings' : 'Clinic Settings') + '</button><h1>Pay for DenVoyage</h1>';
  if (b.pending) return back + '<div class="card warnc" style="display:block"><b style="font-size:16px">⏳ Payment received, being checked</b><p class="muted">' + peso(b.pending.amount) + (b.pending.plan ? ' · ' + planWord(b.pending.plan) : '') + ' · ' + esc(b.pending.method || '') + (b.pending.ref ? ' · ref ' + esc(b.pending.ref) : '') + ' · sent ' + esc(dShort(b.pending.date)) + '. Your account keeps working while it is checked.</p>' +
    '<div class="prog"><div class="on">✓ Receipt sent</div><div class="mid">Being checked</div><div>Plan extended</div></div><div class="btnrow" style="margin-top:12px"><button class="btn ghost sm" data-act="billRefresh">Check Again</button><span class="muted sm">This page checks by itself every minute.</span></div></div>';
  const row = (k, title, sub, amt) => '<button type="button" class="plan pick' + (f.plan === k ? ' on' : '') + '" data-chip="bp.plan" data-v="' + k + '"><span class="rd"></span><div style="flex:1"><b>' + title + '</b><small>' + sub + '</small></div><b>' + amt + '</b></button>';
  const cov = k => { const n = (b.plans || {})[k] && b.plans[k].next; return n ? 'Covers ' + esc(dShort(n.from)) + ' to ' + esc(dShort(n.to)) : k === 'yearly' ? '12 months' : '1 month'; };
  return back + (b.unknown || !CFG.BILLING_URL ? '<div class="note bad">DenVoyage could not be reached from this device. Check the internet connection and try again.</div>' : '') +
    '<div class="grid2 top-a"><div class="card"><h2>1 · Choose your plan</h2>' +
    row('monthly', prodName() + ' · Monthly', cov('monthly'), pesoN(pr.monthly)) +
    row('yearly', prodName() + ' · Yearly <span class="tag green">2 months free</span>', cov('yearly') + ' · you save ' + pesoN(pr.monthly * 12 - pr.yearly), pesoN(pr.yearly)) +
    (b.state === 'trial' && nx && nx.from > today() ? '<div class="note">Paying during your free days doesn\'t cut them short. Your ' + (f.plan === 'yearly' ? 'year' : 'month') + ' starts on ' + esc(dLong(nx.from)) + '.</div>' : '') +
    (b.voucherNote ? '<div class="note">' + esc(b.voucherNote) + '</div>' : '') +
    fld('Have a voucher?', '<div class="row-f">' + inp('bp.code', { ph: 'Type the code' }) + '<button class="btn ghost sm" data-act="voucher">Apply</button></div>') +
    '<div class="sum one"><div class="hl"><small>Amount to pay</small><b>' + peso(due) + '</b></div></div><p class="muted sm">✓ Nothing renews by itself. We remind you 7, 3 and 1 day before your plan ends.</p></div>' +
    '<div class="card"><h2>2 · Pay by QR</h2>' + (qrs.length ? '<div class="chips">' + qrs.map((x, i) => '<button class="pill' + (x === q ? ' on' : '') + '" data-chip="bp.qi" data-v="' + i + '">' + esc(x.label) + '</button>').join('') + '</div><div class="qrpay"><div class="qrbox" id="qrbox"></div><div>Scan with your ' + esc(q.label.split(' ')[0]) + ' or banking app and pay <b>exactly ' + peso(due) + '</b>.' + (q.name ? '<div class="muted sm">Account name: ' + esc(q.name) + '</div>' : '') + '<div class="muted sm">QR Ph works with any bank or e-wallet app.</div></div></div>' : '<p class="muted">Payment QR codes are not set up yet.</p>') +
    '<h2 class="mt">3 · Send the receipt</h2><label class="dz">' + (f.rcpt ? '<img src="' + f.rcpt + '" style="max-height:140px">' : '⤒ Upload the screenshot of your receipt<small>The reference number is read from it automatically</small>') + '<input type="file" accept="image/*" data-file="rcpt" hidden></label>' +
    '<div class="row-between mt"><span class="muted sm">You get a DenVoyage acknowledgement receipt once approved.</span><button class="btn dark" data-act="sendRcpt"' + (f.rcpt && qrs.length ? '' : ' disabled') + '>Send Receipt</button></div></div></div>';
}

/* ============================================================ MODALS == */
function modalHtml() {
  const m = S.modal;
  if (m.k === 'rmEntry') {
    const e = entryOf(m.store, m.id), p = S.patients.get(e.pid), f = F('rm');
    const nb = m.store === 'pay' ? balanceIf(e.pid, { remove: e }) : null;
    return '<div class="mbox"><h2>Remove this entry?</h2><div class="muted sm">' + esc(nameOf(p)) + ' · ' + esc(pno(p)) + '</div><div class="ebox"><b>' + esc(dLong(e.date)) + ' · ' + esc(tShort(e.at)) + '</b><br>' + (m.store === 'pay' ? 'Charge ' + peso(e.charge) + ' · Paid ' + peso(e.paid) + ' · ' + esc(e.method || '') + (e.ref ? ' ' + esc(e.ref) : '') : esc((e.treatments || []).join(', '))) + '<br><span class="muted">Saved by ' + esc(whoName(e.by)) + '</span></div>' +
      reasonFld('rm', rmReasons(m.store)) + (hasOther('rm') ? '' : fld('Note <span class="muted">(optional)</span>', inp('rm.note', { ph: 'e.g. saved twice by mistake' }))) +
      (nb !== null ? '<div class="balbox' + (nb < 0 ? ' bad' : '') + '"><span>Balance</span><b>' + peso(balanceOf(e.pid)) + ' → ' + peso(nb) + '</b></div>' + (nb < 0 ? '<div class="note bad">Not allowed: the clinic would owe the patient ' + peso(-nb) + '. Remove the later payment first.</div>' : '') : '') +
      '<p class="muted sm">It stops counting everywhere: balance, Payments &amp; Balances and statements. You can restore it any time. No PIN needed: you are signed in as Admin.</p>' +
      '<div class="actions"><button class="btn ghost sm" data-act="closeM">Cancel</button><button class="btn red sm" data-act="doRemove"' + (!v('rm.reasons', []).length || (nb !== null && nb < 0) ? ' disabled' : '') + '>Remove Entry</button></div></div>';
  }
  if (m.k === 'saved') {
    const e = m.found;
    return '<div class="mbox narrow"><div class="wicon">⚠</div><h2>Saved already?</h2><p>The same ' + (m.store === 'pay' ? 'payment' : 'treatment') + ' was saved <b>' + Math.max(1, Math.round((Date.now() - new Date(e.at)) / 60000)) + ' minute(s) ago</b> by <b>' + esc(whoName(e.by)) + '</b>:</p><div class="ebox">' + (m.store === 'pay' ? 'Charge ' + peso(e.charge) + ' · Paid ' + peso(e.paid) + ' · ' + esc(e.method || '') + (e.ref ? ' ' + esc(e.ref) : '') : esc((e.treatments || []).join(', '))) + '</div>' +
      '<p class="muted sm">Same patient, date and details within 10 minutes.</p><div class="actions"><button class="btn ghost sm" data-act="saveAgain">Save Again</button><button class="btn dark sm" data-act="closeM">Don\'t Save</button></div></div>';
  }
  if (m.k === 'ask') {
    const e = entryOf(m.store, m.id), p = S.patients.get(e.pid);
    return '<div class="mbox"><h2>Ask the admin to remove this?</h2><div class="muted sm">Only the admin can remove entries.</div><div class="ebox"><b>' + esc(nameOf(p)) + '</b> · ' + esc(dShort(e.date)) + ' · ' + esc(tShort(e.at)) + '<br>' + (m.store === 'pay' ? 'Paid ' + peso(e.paid) + ' · ' + esc(e.method || '') + (e.ref ? ' ' + esc(e.ref) : '') : esc((e.treatments || []).join(', '))) + '</div>' +
      reasonFld('ask', rmReasons(m.store)) + (hasOther('ask') ? '' : fld('Note for the Admin <span class="muted">(optional)</span>', inp('ask.note'))) +
      '<p class="muted sm">The admin sees this in Needs Your Review. Nothing is removed until the admin agrees.</p><div class="actions"><button class="btn ghost sm" data-act="closeM">Cancel</button><button class="btn dark sm" data-act="sendAsk"' + (v('ask.reasons', []).length ? '' : ' disabled') + '>Send Request</button></div></div>';
  }
  if (m.k === 'pin') {
    return '<div class="mbox narrow"><h2>' + esc(m.title) + '</h2><p>' + m.text + '</p>' + (m.extra || '') + (m.reason ? reasonFld('pinm', m.reason) : '') + fld('Admin PIN', inp('pinm.pin', { type: 'password', mode: 'numeric', max: 4, ph: '4 digits' })) + (m.word ? fld('Type ' + m.word + ' to confirm', inp('pinm.word', { ph: m.word })) : '') +
      (m.err ? '<div class="note bad">' + esc(m.err) + '</div>' : '') + '<p class="muted sm">' + esc(m.why || '') + '</p><div class="actions"><button class="btn ghost sm" data-act="closeM">Cancel</button><button class="btn ' + (m.danger ? 'red' : 'dark') + ' sm" data-act="pinGo">' + esc(m.go) + '</button></div></div>';
  }
  if (m.k === 'cert') return certForm();
  if (m.k === 'rx') return rxForm();
  if (m.k === 'consent') return consentForm();
  if (m.k === 'ref') return referralForm();
  return '';
}
const TX_GROUPS = [['Examination & X-Rays', /consult|check-up|x-ray/i], ['Preventive', /prophylaxis|fluoride|sealant/i], ['Fillings & Root Canal', /filling|restoration|root canal|pulpotomy|pulpectomy/i], ['Gum Treatment', /scaling|periodont/i], ['Oral Surgery', /extraction|odontectomy|surg/i], ['Crowns & Dentures', /crown|bridge|veneer|denture/i], ['Braces', /orthodontic|retainer|braces/i]];
function txOptions() {
  const out = [], used = new Set();
  TX_GROUPS.forEach(([g, re]) => { const l = L.treatments.filter(t => !used.has(t) && re.test(t)); if (l.length) { out.push('#' + g); l.forEach(t => { used.add(t); out.push(t); }); } });
  const rest = L.treatments.filter(t => !used.has(t)); if (rest.length) out.push('#Others', ...rest);
  const mine = (S.clinic.customTx || []).filter(t => L.treatments.indexOf(t) < 0); if (mine.length) out.push('#Your Treatments', ...mine);
  return out;
}
const CERT_TX_MAP = { consultation: 'Oral examination / consultation', oral: 'Oral prophylaxis (cleaning)', deep: 'Deep scaling & root planing', fluoride: 'Fluoride application', pit: 'Pit & fissure sealant', composite: 'Composite restoration (filling)', temporary: 'Temporary filling', tooth: 'Tooth extraction', surgical: 'Surgical extraction / odontectomy', root: 'Root canal treatment', pulpotomy: 'Pulpotomy / pulpectomy', jacket: 'Jacket crown', fixed: 'Fixed bridge', veneers: 'Veneers', complete: 'Complete denture', removable: 'Removable partial denture', denture: 'Denture repair / reline', teeth: 'Teeth whitening', retainer: 'Retainer', periapical: 'Dental X-ray (periapical)', panoramic: 'Panoramic X-ray', prescription: 'Medication prescribed' };
function certTxFor(t) { const k = fold(t).split(/[\s/(]+/)[0]; if (k === 'orthodontic') return /adjust/i.test(t) ? 'Orthodontic adjustment' : 'Orthodontic braces (installation)'; return CERT_TX_MAP[k] || null; }
const DAY_OPTS = ['1', '2', '3', '4', '5', '7', '10', '14'].map(n => ({ v: n, t: n + (n === '1' ? ' day' : ' days') }));
function certRecForm() {
  const r = v('cf.recs', []), has = x => r.indexOf(x) >= 0, parts = [];
  if (has('Rest at Home')) parts.push(fld('Days of Rest', sel('cf.restDays', DAY_OPTS, { def: '1' })));
  if (has('May Resume Work') || has('May Resume School')) parts.push(fld('May Resume On', inp('cf.resumeOn', { type: 'date' })));
  if (has('Soft Diet')) parts.push(fld('Soft Diet For', sel('cf.dietDays', DAY_OPTS, { def: '3' })));
  if (has('Avoid Strenuous Activity')) parts.push(fld('Avoid Strenuous Activity For', sel('cf.actDays', DAY_OPTS, { def: '2' })));
  if (has('Return for Follow-Up')) parts.push(fld('Follow-Up On', inp('cf.fuOn', { type: 'date' })));
  if (has('Return for Suture Removal')) parts.push(fld('Suture Removal On', inp('cf.sutOn', { type: 'date' })));
  if (has('Referral to a Specialist')) parts.push(fld('Refer To <span class="muted">(optional)</span>', inp('cf.refTo', { ph: 'e.g. Oral Surgeon, Endodontist' })));
  return parts.length ? '<div class="row2">' + parts.join('') + '</div>' : '';
}
function certRecLines(f) {
  const r = f.recs || [], has = x => r.indexOf(x) >= 0, out = [], nd = n => n + ' day' + (Number(n) === 1 ? '' : 's'), d0 = f.date || today();
  r.forEach(x => {
    if (x === 'Rest at Home') { const n = Math.max(1, Number(f.restDays) || 1); out.push('Advised to rest at home for ' + nd(n) + ' (' + dLong(d0) + (n > 1 ? ' to ' + dLong(addDays(d0, n - 1)) : '') + ').'); }
    else if (x === 'May Resume Work' || x === 'May Resume School') { if (x === 'May Resume School' && has('May Resume Work')) return; out.push('May resume ' + (has('May Resume Work') && has('May Resume School') ? 'work and school' : x === 'May Resume Work' ? 'work' : 'school') + ' on ' + dLong(f.resumeOn) + '.'); }
    else if (x === 'Soft Diet') out.push('Soft diet for ' + nd(f.dietDays || 3) + '.');
    else if (x === 'Avoid Strenuous Activity') out.push('Avoid strenuous activity for ' + nd(f.actDays || 2) + '.');
    else if (x === 'Return for Follow-Up') out.push('Return for follow-up on ' + dLong(f.fuOn) + '.');
    else if (x === 'Return for Suture Removal') out.push('Return for suture removal on ' + dLong(f.sutOn) + '.');
    else if (x === 'Continue Prescribed Medicines') out.push('Continue the prescribed medicines as directed.');
    else if (x === 'Referral to a Specialist') { const t = String(f.refTo || '').trim(); out.push('Referred to ' + (t ? 'a specialist (' + t + ')' : 'a specialist') + ' for further management.'); }
    else if (x === 'Medical Clearance from a Physician') out.push('Medical clearance from a physician is advised before further dental treatment.');
    else { const t = String(x).trim(); if (t) out.push(/[.!?]$/.test(t) ? t : t + '.'); }
  });
  return out;
}
function certForm() {
  const f = F('cf'), p = S.patients.get(S.route.id);
  if (!f.date) {
    f.date = today(); f.purpose = L.certPurposes[0].label; f.recs = []; f.findings = [];
    f.resumeOn = addDays(today(), 1); f.fuOn = addDays(today(), 7); f.sutOn = addDays(today(), 7);
    f.treatments = Array.from(new Set(ents('tx', p.id).filter(e => e.date === today()).flatMap(e => e.treatments || [])));
  }
  return '<div class="mbox wide"><h2>New Dental Certificate</h2><div class="muted sm">' + esc(nameOf(p)) + ' · issued in ' + esc(dentRec(docDent()).name) + '\'s name</div><div class="row2">' + fld('Date of Visit', inp('cf.date', { type: 'date' })) + fld('Requested By', inp('cf.requestedBy', { ph: 'the patient' })) + '</div>' +
    fld('Findings', msel('cf.findings', L.certFindings, { ph: 'Choose one or more findings…', sph: 'Search, or type a finding not in the list', add: true })) +
    fld('Treatment', msel('cf.treatments', txOptions(), { ph: 'Choose one or more treatments…', sph: 'Search, or type a treatment not in the list', add: true })) +
    fld('Recommendation', msel('cf.recs', L.certRecs, { ph: 'None · choose one or more…', sph: 'Search, or type your own recommendation', add: true })) + certRecForm() +
    fld('Purpose', sel('cf.purpose', L.certPurposes.map(x => x.label))) + '<div class="actions"><button class="btn ghost sm" data-act="closeM">Cancel</button><button class="btn dark sm" data-act="issueCert">Issue Certificate</button></div></div>';
}
const RISK_FOR = [['Extraction / Oral Surgery', /extraction|odontectomy|surg|incision/i], ['Fillings', /filling|restoration/i], ['Root Canal', /root canal|pulpotomy|pulpectomy/i], ['Cleaning / Gum Treatment', /prophylaxis|scaling|periodont/i], ['Crowns, Bridges & Dentures', /crown|bridge|veneer|denture/i], ['Braces', /orthodontic|retainer|braces/i], ['Whitening', /whitening/i]];
function riskOptions() { const out = []; Object.keys(L.consentRisks).forEach(g => out.push('#' + g, ...L.consentRisks[g])); return out; }
function consentForm() {
  const f = F('kf'), p = S.patients.get(S.route.id), age = ageOf(p.birth);
  if (!f.date) { f.date = today(); f.anes = L.consentAnes[0]; f.risks = []; f.alts = []; f.autoPrev = []; f.signer = age !== '' && Number(age) < 18 ? 'Parent or Guardian' : 'Patient'; f.procs = Array.from(new Set(ents('tx', p.id).filter(e => e.date === today()).flatMap(e => e.treatments || []))); f.teeth = Array.from(new Set(ents('tx', p.id).filter(e => e.date === today()).flatMap(e => String(e.tooth || '').split(/,\s*/).filter(Boolean)))); }
  const auto = RISK_FOR.filter(([, re]) => (f.procs || []).some(t => re.test(t))).map(x => x[0]).concat(/^Local/.test(f.anes || '') ? ['Anesthesia'] : []);
  auto.filter(g => f.autoPrev.indexOf(g) < 0).forEach(g => L.consentRisks[g].forEach(x => { if (f.risks.indexOf(x) < 0) f.risks.push(x); }));
  f.autoPrev.filter(g => auto.indexOf(g) < 0).forEach(g => { f.risks = f.risks.filter(x => L.consentRisks[g].indexOf(x) < 0); });
  f.autoPrev = auto;
  const al = medAlerts(p);
  return '<div class="mbox wide"><h2>New Informed Consent</h2><div class="muted sm">' + esc(nameOf(p)) + (al.length ? ' · <span class="tag red">' + esc(al.join(' · ')) + '</span>' : '') + '</div>' +
    '<div class="row2">' + fld('Procedure', msel('kf.procs', txOptions(), { ph: 'Choose one or more procedures…', sph: 'Search, or type a procedure', add: true })) + fld('Tooth / Area', msel('kf.teeth', [], { teeth: 1, ph: 'Choose teeth, or Full mouth' })) + '</div>' +
    '<div class="row2">' + fld('Anesthesia', sel('kf.anes', L.consentAnes)) + fld('Estimated Fee <span class="muted">(optional)</span>', inp('kf.fee', { mode: 'decimal', ph: '₱' })) + '</div>' +
    fld('Risks Explained', msel('kf.risks', riskOptions(), { ph: 'Choose the procedure first; its risks are ticked for you', sph: 'Search, or type a risk', add: true })) +
    fld('Other Options Explained <span class="muted">(optional)</span>', msel('kf.alts', L.consentAlts, { ph: 'Choose any options you explained…', sph: 'Search, or type an option', add: true })) +
    fld('Signed By', chips('kf.signer', ['Patient', 'Parent or Guardian'])) +
    (v('kf.signer') === 'Parent or Guardian' ? '<div class="row2">' + fld('Guardian\'s Name', inp('kf.guardian')) + fld('Relationship', sel('kf.relation', ['Mother', 'Father', 'Legal Guardian', 'Spouse', 'Child', 'Sibling', 'Other Relative'], { blank: 'Choose…' })) + '</div>' : '') +
    fld('Witness <span class="muted">(optional)</span>', inp('kf.witness', { ph: 'Name of the witness, or leave blank to write it by hand' })) +
    '<div class="actions"><button class="btn ghost sm" data-act="closeM">Cancel</button><button class="btn dark sm" data-act="issueConsent">Issue Consent Form</button></div></div>';
}
function referralForm() {
  const f = F('ff'), p = S.patients.get(S.route.id);
  if (!f.date) { f.date = today(); f.to = L.referTo[0]; f.urgency = 'Routine'; f.reasons = []; f.findings = []; f.requests = ['Evaluation and management']; f.attached = []; f.teeth = Array.from(new Set(ents('tx', p.id).filter(e => e.date === today()).flatMap(e => String(e.tooth || '').split(/,\s*/).filter(Boolean)))); f.done = Array.from(new Set(ents('tx', p.id).filter(e => e.date === today()).flatMap(e => e.treatments || []))); }
  const files = (typeof filesOf === 'function' ? filesOf(p.id) : []).map(x => x.kind + ': ' + (x.desc || x.name) + ' (' + dShort(x.date) + ')');
  const al = medAlerts(p);
  return '<div class="mbox wide"><h2>New Referral Letter</h2><div class="muted sm">' + esc(nameOf(p)) + (al.length ? ' · <span class="tag red">' + esc(al.join(' · ')) + '</span>' : '') + '</div>' +
    '<div class="row2">' + fld('Refer To', sel('ff.to', L.referTo)) + fld('Urgency', chips('ff.urgency', ['Routine', 'Urgent'])) + '</div>' +
    '<div class="row2">' + fld('Doctor\'s Name <span class="muted">(optional)</span>', inp('ff.toName', { ph: 'e.g. Dr. Jose Reyes' })) + fld('Clinic or Hospital <span class="muted">(optional)</span>', inp('ff.toClinic')) + '</div>' +
    fld('Reason', msel('ff.reasons', L.refReasons, { ph: 'Choose one or more reasons…', sph: 'Search, or type a reason', add: true })) +
    '<div class="row2">' + fld('Findings', msel('ff.findings', L.certFindings, { ph: 'Choose findings…', sph: 'Search, or type a finding', add: true })) + fld('Tooth / Area', msel('ff.teeth', [], { teeth: 1, ph: 'Choose teeth, or Full mouth' })) + '</div>' +
    fld('Done So Far', msel('ff.done', txOptions(), { ph: 'Treatments already done…', sph: 'Search, or type a treatment', add: true })) +
    '<div class="row2">' + fld('Requested', msel('ff.requests', L.refRequests, { ph: 'What you are asking for…', sph: 'Search, or type a request', add: true })) + fld('Attached <span class="muted">(optional)</span>', msel('ff.attached', L.refAttach.concat(files.length ? ['#This Patient\'s Files'].concat(files) : []), { ph: 'X-rays or papers sent along…', sph: 'Search, or type', add: true })) + '</div>' +
    fld('Notes <span class="muted">(optional)</span>', inp('ff.notes', { ph: 'e.g. Blood pressure 150/95 today' })) +
    '<p class="muted sm">Allergies and medical conditions are added from the patient record automatically.</p>' +
    '<div class="actions"><button class="btn ghost sm" data-act="closeM">Cancel</button><button class="btn dark sm" data-act="issueRef">Issue Referral Letter</button></div></div>';
}
function rxForm() {
  const f = F('rf'), p = S.patients.get(S.route.id), items = f.items || [];
  const al = (p.allergies || []).concat(p.allergyOther ? [p.allergyOther] : []);
  const hidden = m => (al.some(a => /penicillin|antibiotic/i.test(a)) && (m.cls || []).indexOf('antibiotic') >= 0) || (al.some(a => /aspirin/i.test(a)) && (m.cls || []).indexOf('nsaid') >= 0);
  const groups = []; L.medicines.forEach((m, i) => { if (hidden(m)) return; let g = groups.find(x => x.g === m.group); if (!g) groups.push(g = { g: m.group, list: [] }); g.list.push([i, m]); });
  const nh = L.medicines.filter(hidden).length;
  let pcG = '', pcList = [];
  L.postcare.forEach(x => { if (x[0] === '#') pcG = x.slice(1); else pcList.push([pcG, x]); });
  const pcGroups = L.postcare.filter(x => x[0] === '#').map(x => x.slice(1)), linesOf = g => pcList.filter(x => x[0] === g).map(x => x[1]);
  if (!f.pcInit) { f.pcInit = 1; f.pcg = []; f.pcgPrev = []; f.postcare = f.postcare || []; }
  const now = f.pcg || [], prev = f.pcgPrev || [];
  now.filter(g => prev.indexOf(g) < 0).forEach(g => linesOf(g).forEach(x => { if (f.postcare.indexOf(x) < 0) f.postcare.push(x); }));
  prev.filter(g => now.indexOf(g) < 0).forEach(g => { const ls = linesOf(g); f.postcare = f.postcare.filter(x => ls.indexOf(x) < 0); });
  f.pcgPrev = now.slice();
  const pcSel = f.postcare;
  return '<div class="mbox wide"><h2>New Prescription</h2><div class="muted sm">' + esc(nameOf(p)) + (al.filter(a => a !== 'None').length ? ' · <span class="tag red">Allergy: ' + esc(al.filter(a => a !== 'None').join(', ')) + '</span>' : '') + '</div>' +
    (nh ? '<div class="note warn">' + nh + ' medicine(s) are hidden because of the patient\'s allergy.</div>' : '') +
    fld('Add Medicine', '<select class="in" data-act-change="rxAdd"><option value="">＋ Choose a medicine…</option>' + groups.map(g => '<optgroup label="' + esc(g.g) + '">' + g.list.map(([i, m]) => '<option value="' + i + '">' + esc(m.name + ' ' + m.strength + ' ' + m.form) + '</option>').join('') + '</optgroup>').join('') + '</select>') +
    items.map((m, i) => '<div class="rxi"><div class="row-between"><b>' + (i + 1) + '. ' + esc(m.name + ' ' + m.strength + ' ' + m.form) + '</b><button class="link sm" data-act="rxDel" data-i="' + i + '">Remove</button></div><div class="row3">' +
      '<select class="in" data-rx="' + i + '" data-k="dose">' + (L.doses[m.kind] || ['1']).map(d => '<option' + (d === m.dose ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select>' +
      '<select class="in" data-rx="' + i + '" data-k="freq">' + L.freqs.map(fq => '<option value="' + esc(fq.text) + '"' + (fq.text === m.freq ? ' selected' : '') + '>' + esc(fq.label) + '</option>').join('') + '</select>' +
      '<select class="in" data-rx="' + i + '" data-k="days">' + L.durations.map(d => '<option' + (d === m.days ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select></div><div class="muted sm">' + esc(rxSig(m)) + ' · ' + esc(rxQty(m)) + '</div></div>').join('') +
    fld('Post-Care Instructions', msel('rf.pcg', pcGroups, { ph: 'Choose the kind of visit (you can pick several)…', sph: 'Search…' }) + (now.length ? '<div class="muted sm" style="margin-top:6px">Every instruction of the chosen visit is ticked. Tap one to leave it out.</div>' : '') +
      now.map(g => { const list = linesOf(g); return list.length ? '<div class="pcg"><div class="pcgh">' + esc(g) + '</div><div class="chips">' + list.map(x => '<button type="button" class="pill' + (pcSel.indexOf(x) >= 0 ? ' on' : '') + '" data-chip="rf.postcare" data-multi="1" data-v="' + esc(x) + '">' + (pcSel.indexOf(x) >= 0 ? '✓ ' : '') + esc(x) + '</button>').join('') + '</div></div>' : ''; }).join('') +
      inp('rf.pcOther', { ph: 'Add your own instruction (optional)', cls: 'mt8' })) +
    '<div class="actions"><button class="btn ghost sm" data-act="closeM">Cancel</button><button class="btn dark sm" data-act="issueRx"' + (items.length ? '' : ' disabled') + '>Issue Prescription</button></div></div>';
}

/* ============================================================ ACTIONS == */
function afterRender() {
  const pad = document.querySelector('canvas.pad'); if (pad && !pad._init) { pad._init = 1; padInit(pad); const snap = S._pad; if (snap && snap.id === pad.id && snap.ink === pad.dataset.ink) { const im = new Image(); im.onload = () => { const x = pad.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(im, 0, 0, pad.width, pad.height); x.restore(); pad._strokes = 1; }; im.src = snap.url; } }
  const qb = $('#qrbox'); if (qb) { const b = billState(), q = (b.qrs || [])[Number(v('bp.qi', 0))] || (b.qrs || [])[0]; if (q) { if (q.payload) qrSvg(q.payload, 200).then(s => { qb.innerHTML = s; }).catch(() => { qb.innerHTML = q.image ? '<img src="' + q.image + '">' : ''; }); else if (q.image) qb.innerHTML = '<img src="' + q.image + '">'; } }
  const ld = []; if (S.clinic.logoId && !S.imgs[S.clinic.logoId]) ld.push(imgUrl(S.clinic.logoId)); if (S.dentist.sigId && !S.imgs[S.dentist.sigId]) ld.push(imgUrl(S.dentist.sigId)); const s2 = (S.dentist.d2 || {}).sigId; if (s2 && !S.imgs[s2]) ld.push(imgUrl(s2)); (S.clinic.qrs || []).forEach(q => { if (!S.imgs[q.id]) ld.push(imgUrl(q.id)); });
  if (ld.length && !afterRender.loading) { afterRender.loading = true; Promise.all(ld).then(r => { afterRender.loading = false; if (r.some(Boolean)) rerender(); }); }
}
const ACT = {
  connect: () => connect(false),
  home: () => go({ v: 'home' }),
  nav: el => { if (el.dataset.v === 'newpatient') S.f.pf = {}; if (el.dataset.v === 'pay') billingRefresh(true).then(rerender); go({ v: el.dataset.v, tab: el.dataset.tab }); },
  menu: () => { S.menu = !S.menu; rerender(); },
  switchWho: () => { S.who = null; S.menu = false; sessionStorage.removeItem('dv_who'); S.f.who = {}; go({ v: 'home' }); },
  syncNow: () => { S.menu = false; sync(false); rerender(); },
  openDb: async el => { S.busy = 'Opening…'; render(); await openDatabase(S.dbList[Number(el.dataset.i)]); S.busy = ''; render(); },
  openP: el => { S.f.tx = {}; S.f.pay = {}; S.f.home = {}; go({ v: 'patient', id: el.dataset.id, tab: el.dataset.tab || 'tx' }); },
  ptab: el => { S.route.tab = el.dataset.v; S.route.edit = false; render(); },
  rtab: el => { S.route.tab = el.dataset.v; render(); },
  stab: el => { S.route.tab = el.dataset.v; render(); },
  toggle: el => { setF(el.dataset.v, !v(el.dataset.v, false)); rerender(); },
  more: () => { setF('plist.lim', v('plist.lim', 100) + 200); rerender(); },
  toggleRm: () => { setF('plist.rm', !v('plist.rm', false)); rerender(); },
  closeM: () => { S.modal = null; rerender(); },
  toastAct: () => { const t = $('#toast'); const fn = t._act; t.className = ''; t._act = null; if (fn) fn(); },
  closeDoc: () => closeDoc(),
  printDoc: () => window.print(),
  /* who */
  whoPick: el => { const f = F('who'); f.pick = el.dataset.v; f.pin = ''; f.bad = false; render(); },
  whoBack: () => { S.f.who = {}; render(); },
  pinKey: async el => {
    const f = F('who'); if (pinBlockedFor()) return render();
    if (el.dataset.v === 'del') f.pin = String(f.pin || '').slice(0, -1); else if (String(f.pin || '').length < 4) f.pin = String(f.pin || '') + el.dataset.v;
    f.bad = false; render();
    if (String(f.pin).length === 4) { const ok = await checkPin(f.pick, f.pin); if (ok) { S.who = f.pick; sessionStorage.setItem('dv_who', f.pick); S.f.who = {}; touchActive(); go({ v: 'home' }); } else { f.pin = ''; f.bad = true; render(); } }
  },
  /* setup */
  logoMode: el => { const form = el.dataset.form || 'setup'; setF(form + '.logoMode', el.dataset.v); rerender(); },
  logoRemove: () => { const f = F('setup'); f.logo = null; f.brand = f.brand || DV_NAVY; rerender(); },
  setupNext: () => {
    const f = F('setup'); S.lastErr = '';
    if (f.step === 1) { if (!String(f.name || '').trim()) { S.lastErr = 'Type the clinic name.'; return rerender(); } if (!f.prov || !f.city || !f.brgy) { S.lastErr = 'Choose the province, city and barangay of the clinic.'; return rerender(); } f.step = 2; return go(S.route); }
    if (f.step === 2) { if (!String(f.dname || '').trim() || !String(f.dprinted || '').trim()) { S.lastErr = 'Type the dentist\'s name as shown and as printed.'; return rerender(); } if (!f.sig) { S.lastErr = 'Add the dentist\'s signature (sign on screen or upload a photo), then tap Use This.'; return rerender(); } f.step = 3; return go(S.route); }
  },
  setupBack: () => { const f = F('setup'); f.step = Math.max(1, f.step - 1); S.lastErr = ''; go(S.route); },
  setupFinish: async () => {
    const f = F('setup'), pp = F('setupPerms'); S.lastErr = '';
    if (!/^\d{4}$/.test(f.apin || '') || f.apin !== f.apin2) { S.lastErr = 'Admin PIN: type 4 digits, the same twice.'; return rerender(); }
    if (!/^\d{4}$/.test(f.spin || '') || f.spin !== f.spin2) { S.lastErr = 'Assistant\'s PIN: type 4 digits, the same twice.'; return rerender(); }
    if (f.apin === f.spin) { S.lastErr = 'The admin and assistant PINs must be different.'; return rerender(); }
    if (!String(f.aname || 'Front Desk').trim()) { S.lastErr = 'Type the assistant\'s name.'; return rerender(); }
    try {
      S.busy = 'Creating your clinic in your Google Drive…'; render();
      if (!S.meta.fileId) await createDatabase(f.name.trim());
      S.busy = 'Saving your logo and signature…'; render();
      let logoId = '';
      if (f.logo) { const mode = f.logoMode || (f.logo.tileNeeded ? 'tile' : 'clean'); logoId = await putImg('Clinic logo.png', mode === 'asis' ? f.logo.asis : f.logo.clean); }
      const sigId = await putImg('Dentist signature.png', f.sig);
      const brand = readableBrand(f.brand || (f.logo ? f.logo.brand : DV_NAVY)), accent = f.accent || (f.logo ? f.logo.accent : DV_PINK);
      await commit('clinic.set', 'clinic', { name: f.name.trim(), addr: addrLine(f), city: f.city || '', street: String(f.street || '').trim(), prov: f.prov || '', brgy: f.brgy || '', phone: f.phone || '', email: '', brand: brand, accent: accent, logoId: logoId, logoMode: f.logo ? (f.logoMode || (f.logo.tileNeeded ? 'tile' : 'clean')) : '', initials: initials(f.name) }, { force: true, noSync: true });
      await commit('dentist.set', 'dentist', { name: f.dname.trim(), printed: f.dprinted.trim(), prc: f.prc || '', prcUntil: f.prcUntil || '', ptr: f.ptr || '', sigId: sigId }, { force: true, noSync: true });
      await commit('staff.set', 'staff', { asstName: (f.aname || 'Front Desk').trim(), adminPin: await pinHash(f.apin), asstPin: await pinHash(f.spin), perms: { billing: !!pp.billing, pay: !!pp.pay, receipts: !!pp.receipts, certs: !!pp.certs, rx: !!pp.rx }, lockMin: 0 }, { force: true, noSync: true });
      S.busy = 'Saving to Google Drive…'; render();
      await sync(false);
      S.who = 'admin'; sessionStorage.setItem('dv_who', 'admin'); S.busy = ''; S.f.setup = {};
      billingRefresh(true).then(rerender);
      go({ v: 'home' }); toast('Your clinic is ready. Welcome to DenVoyage!');
    } catch (e) { S.busy = ''; S.lastErr = e instanceof NeedAuth ? 'Google connection expired. Tap Sign in again.' : 'Could not finish: ' + e.message; render(); }
  },
  sigWay: el => { const f = F(el.dataset.form); f.sigWay = el.dataset.v; f.sigIssues = null; f.sigTmp = null; rerender(); },
  ink: el => { setF(el.dataset.form + '.ink', el.dataset.v); rerender(); },
  sigClear: el => { const f = F(el.dataset.form); f.sig = null; f.sigIssues = null; f.sigTmp = null; rerender(); },
  padClear: el => { const c = document.getElementById('pad_' + el.dataset.form); if (c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); } setF(el.dataset.form + '.sigIssues', null); },
  padUse: el => { const f = F(el.dataset.form), c = document.getElementById('pad_' + el.dataset.form), r = padExport(c); if (r.issues.length) { f.sigIssues = r.issues; return rerender(); } f.sig = r.url; f.sigIssues = null; rerender(); },
  sigUseAnyway: el => { const f = F(el.dataset.form); f.sig = f.sigTmp; f.sigIssues = null; f.sigTmp = null; rerender(); },
  sigEdit: () => { setF('sc.sigEdit', true); rerender(); },
  /* patients */
  savePatient: async () => {
    const f = F('pf');
    if (!String(f.last || '').trim() || !String(f.first || '').trim() || !f.sex) return bad('Last name, first name and sex are needed.', ...[['last', String(f.last || '').trim()], ['first', String(f.first || '').trim()], ['sex', f.sex]].filter(x => !x[1]).map(x => 'pf.' + x[0]));
    if (f.mobile && String(f.mobile).replace(/\D/g, '').length < 10) return bad('Check the mobile number (11 digits, e.g. 0917 123 4567).', 'pf.mobile');
    const data = {}; ['last', 'first', 'middle', 'suffix', 'sex', 'birth', 'mobile', 'email', 'occupation', 'prov', 'city', 'brgy', 'street', 'allergyOther', 'conditionOther', 'meds', 'notes'].forEach(k => { data[k] = String(f[k] || '').trim(); });
    data.middle = data.middle.replace(/[^A-Za-zÑñ]/g, '').charAt(0).toUpperCase(); data.allergyOther = ''; data.conditionOther = '';
    data.allergies = (f.allergies || []).filter(a => a !== 'None' || (f.allergies || []).length === 1); data.conditions = f.conditions || [];
    try {
      if (S.route.v === 'patient' && S.route.edit) { await commit('patient.update', S.route.id, data); toast('Saved.'); await savedOk('savePatient', '', true); S.route.edit = false; rerender(); }
      else { const id = uid(); await commit('patient.create', id, data); await savedOk('savePatient', '', true); S.f.pf = {}; go({ v: 'patient', id: id, tab: 'tx' }); toast('Patient saved.'); }
    } catch (e) { fail(e); }
  },
  editPatient: () => { patientToForm(S.patients.get(S.route.id)); S.route.edit = true; rerender(); },
  cancelEdit: () => { S.route.edit = false; rerender(); },
  saveTx: async el => {
    const f = F('tx'); if (!(f.treatments || []).length) return bad('Choose at least one treatment.', 'tx.treatments');
    const data = { pid: S.route.id, date: f.date || today(), treatments: f.treatments, tooth: (f.teeth || []).join(', '), surface: f.surface || '', notes: String(f.notes || '').trim() };
    const go2 = async () => { try { const goals = goalMark(), then = el.dataset.then; await commit('tx.add', uid(), data); await chartFromTx(data); S.f.tx = { date: data.date }; S.modal = null; toast(goalText(goals) || 'Treatment saved.'); rerender(); await savedOk('saveTx', then, then === 'pay'); if (then === 'pay' && S.route.v === 'patient' && S.route.id === data.pid) { S.route.tab = 'pay'; F('pay').date = data.date; rerender(); } } catch (e) { fail(e); } };
    const found = !el.dataset.again && savedAlready('tx', data);
    if (found) { S.modal = { k: 'saved', store: 'tx', found: found, again: go2 }; return rerender(); }
    go2();
  },
  savePay: async el => {
    const f = F('pay'), p = S.route.id, dt = L.discounts.find(d => d.name === f.discType) || L.discounts[0];
    const charge = num(f.charge || 0), paid = num(f.paid || 0), disc = dt.rate ? n2(charge * dt.rate / 100) : dt.name === 'None' ? 0 : num(f.disc || 0);
    if (!(charge >= 0) || !(paid >= 0) || !(disc >= 0)) return bad('Check the amounts: numbers only.', ...[['charge', charge], ['paid', paid], ['disc', disc]].filter(x => !(x[1] >= 0)).map(x => 'pay.' + x[0]));
    if (!charge && !paid) return bad('Type the charge, the amount paid, or both.', 'pay.charge', 'pay.paid');
    if (disc > charge) return bad('The discount cannot be more than the charge.', 'pay.disc');
    if (dt.needsId && !String(f.discId || '').trim()) return bad('Type the ' + dt.name + ' ID number.', 'pay.discId');
    const ref = L.refMethods.indexOf(f.method) >= 0 ? String(f.ref || '').trim() : '';
    if (L.refMethods.indexOf(f.method) >= 0 && paid > 0 && !ref) return bad('Type the reference number from the ' + f.method + ' receipt.', 'pay.ref');
    const data = { pid: p, date: f.date || today(), charge: n2(charge), discType: dt.name === 'None' ? '' : dt.name, disc: n2(disc), discId: String(f.discId || '').trim(), paid: n2(paid), method: f.method || 'Cash', ref: ref, notes: String(f.notes || '').trim() };
    const after = balanceIf(p, { add: data });
    if (after < 0) return bad('That is more than what is owed. The most that can be paid now is ' + peso(n2(paid + after)) + '.', 'pay.paid');
    const go2 = async () => { try { const id = uid(); await commit('pay.add', id, data); S.f.pay = { date: data.date }; S.modal = null; toast('Payment saved.'); rerender(); const then = el.dataset.then; await savedOk('savePay', then, then === 'receipt'); if (then === 'receipt') issueReceipt(id); } catch (e) { fail(e); } };
    const found = !el.dataset.again && savedAlready('pay', data);
    if (found) { S.modal = { k: 'saved', store: 'pay', found: found, again: go2 }; return rerender(); }
    go2();
  },
  saveAgain: () => { const m = S.modal; S.modal = null; if (m && m.again) m.again(); },
  rmEntry: el => { S.f.rm = {}; S.modal = { k: 'rmEntry', store: el.dataset.store, id: el.dataset.id }; rerender(); },
  doRemove: async () => {
    const m = S.modal, f = F('rm'), e = entryOf(m.store, m.id);
    if (m.store === 'pay' && balanceIf(e.pid, { remove: e }) < 0) return;
    if (!reasonOk('rm')) return toast('Type the reason.');
    try {
      await commit('entry.void', e.id, { kind: m.store, reason: reasonText('rm'), note: hasOther('rm') ? '' : String(f.note || '').trim() }); S.modal = null; rerender();
      toast('✓ Entry removed' + (m.store === 'pay' ? ' · balance now <b>' + peso(balanceOf(e.pid)) + '</b>' : ''), { label: 'Undo', fn: () => restoreEntry(m.store, e.id) });
    } catch (x) { fail(x); }
  },
  restoreEntry: el => restoreEntry(el.dataset.store, el.dataset.id),
  askRm: el => { S.f.ask = {}; S.modal = { k: 'ask', store: el.dataset.store, id: el.dataset.id }; rerender(); },
  sendAsk: async () => { const m = S.modal, f = F('ask'); if (!reasonOk('ask')) return toast('Type the reason.'); try { await commit('req.add', uid(), { kind: m.store, eid: m.id, reason: reasonText('ask'), note: hasOther('ask') ? '' : String(f.note || '').trim() }); S.modal = null; rerender(); toast('Request sent to the admin.'); } catch (e) { fail(e); } },
  reqKeep: async el => { try { await commit('req.answer', el.dataset.id, { answer: 'keep' }); rerender(); toast('Kept. ' + esc(S.staff.asstName) + ' will see your answer.'); } catch (e) { fail(e); } },
  reqRemove: async el => {
    const r = S.reqs.get(el.dataset.id), e = entryOf(r.kind, r.eid);
    if (r.kind === 'pay' && balanceIf(e.pid, { remove: e }) < 0) return toast('Not allowed: the clinic would owe the patient. Remove the later payment first.');
    try { await commit('entry.void', e.id, { kind: r.kind, reason: r.reason, note: 'Asked by ' + whoName(r.by) + (r.note ? ': ' + r.note : '') }); await commit('req.answer', r.id, { answer: 'remove' }); rerender(); toast('Removed.', { label: 'Undo', fn: () => restoreEntry(r.kind, e.id) }); } catch (x) { fail(x); }
  },
  fixDouble: async el => { const g = doubleGroups().find(x => x.key === el.dataset.key); if (!g) return; const n = await fixGroups([g]); if (n) toast('Fixed: ' + n + ' earlier cop' + (n === 1 ? 'y' : 'ies') + ' removed.'); rerender(); },
  fixAll: async () => { const n = await fixGroups(doubleGroups()); toast('Fixed: ' + n + ' earlier cop' + (n === 1 ? 'y' : 'ies') + ' removed.'); rerender(); },
  notDouble: async el => { try { await commit('dbl.ignore', 'dbl', { key: el.dataset.key }); rerender(); } catch (e) { fail(e); } },
  dupKeep: el => { setF('dupk.' + el.dataset.key, el.dataset.id); rerender(); },
  notSame: async el => { const s = dupSets().find(x => x.key === el.dataset.key); if (!s) return; const ids = [s.keep].concat(s.others).map(p => p.id); try { for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) await commit('dup.ignore', 'dup', { key: [ids[i], ids[j]].sort().join(',') }, { noSync: true }); scheduleSync(300); rerender(); } catch (e) { fail(e); } },
  merge: el => { const s = dupSets().find(x => x.key === el.dataset.key); if (!s) return; askPin({ title: 'Merge the records of ' + nameOf(s.keep) + '?', text: 'Everything moves into the record you ticked; the other record is closed and marked "merged into…".', why: 'A merge can\'t be undone with one tap, so your PIN is asked here (removing an entry doesn\'t need it).', go: 'Merge', fn: () => doMerge([s]) }); },
  mergeAll: () => { const sets = dupSets(); askPin({ title: 'Merge ' + sets.length + ' sets of records?', text: 'Each set keeps the record ticked (the most recently updated unless you changed it).', why: 'A merge can\'t be undone with one tap, so your PIN is asked here.', go: 'Merge All', fn: () => doMerge(sets) }); },
  rmPatient: () => { const p = S.patients.get(S.route.id); S.f.pinm = {}; askPin({ title: 'Remove ' + nameOf(p) + '?', text: 'The record and all its entries are hidden everywhere. You can restore it later from Patients › Removed patients.', reason: ['Test Entry', 'Wrong Patient', 'Duplicate Record', 'Patient Asked', 'Other'], why: 'Your PIN is asked because this hides every entry of the patient.', go: 'Remove Patient', danger: true, fn: async f => { await commit('patient.remove', p.id, { reason: reasonText('pinm') || 'Removed' }); go({ v: 'patients' }); toast('Patient removed.'); } }); },
  restorePatient: el => { const p = S.patients.get(el.dataset.id); askPin({ title: 'Restore ' + nameOf(p) + '?', text: 'The record and its entries come back everywhere.', go: 'Restore', fn: async () => { await commit('patient.restore', p.id, {}); rerender(); toast('Restored.'); } }); },
  pinGo: async () => { const m = S.modal, f = F('pinm'); if (m.word && String(f.word || '').trim().toUpperCase() !== m.word) { m.err = 'Type ' + m.word + ' to confirm.'; rerender(); return bad('', 'pinm.word'); } if (!(await checkPin('admin', f.pin || ''))) { m.err = pinBlockedFor() ? 'Too many wrong PINs. Try again in ' + pinBlockedFor() + ' minutes.' : 'Wrong PIN.'; S.f.pinm.pin = ''; rerender(); return bad('', 'pinm.pin'); } if (m.reason && !reasonOk('pinm')) { m.err = v('pinm.reasons', []).length ? 'Type the reason.' : 'Choose a reason.'; rerender(); return bad('', 'pinm.reasons'); } S.modal = null; try { await m.fn(f); } catch (e) { fail(e); } rerender(); },
  /* documents */
  newDoc: el => { const k = el.dataset.v; if (k === 'stmt') return issueStmt(S.route.id); S.f[{ cert: 'cf', rx: 'rf', consent: 'kf', ref: 'ff' }[k]] = {}; S.modal = { k: k }; rerender(); },
  rxDel: el => { F('rf').items.splice(Number(el.dataset.i), 1); rerender(); },
  issueCert: async () => {
    const f = F('cf');
    const findings = (f.findings || []).concat(f.findOther ? [f.findOther] : []), tx = (f.treatments || []).concat(f.txOther ? [f.txOther] : []);
    if (!findings.length && !tx.length) return bad('Choose the findings or the treatment.', 'cf.findings', 'cf.treatments');
    const r = f.recs || [], purpose = (L.certPurposes.find(x => x.label === f.purpose) || L.certPurposes[0]).text;
    if ((r.indexOf('May Resume Work') >= 0 || r.indexOf('May Resume School') >= 0) && !f.resumeOn) return bad('Choose the date the patient may resume.', 'cf.resumeOn');
    if (r.indexOf('Return for Follow-Up') >= 0 && !f.fuOn) return bad('Choose the follow-up date.', 'cf.fuOn');
    if (r.indexOf('Return for Suture Removal') >= 0 && !f.sutOn) return bad('Choose the suture removal date.', 'cf.sutOn');
    const recs = certRecLines(f);
    const data = { findings: findings, treatments: tx, rec: recs.length ? 'list' : '', recs: recs, purpose: purpose, requestedBy: String(f.requestedBy || '').trim() || 'the patient' };
    await issueDoc('cert', S.route.id, f.date || today(), data);
  },
  issueConsent: async () => {
    const f = F('kf');
    if (!(f.procs || []).length) return bad('Choose the procedure.', 'kf.procs');
    if (!(f.risks || []).length) return bad('Choose the risks you explained.', 'kf.risks');
    if (f.signer === 'Parent or Guardian' && !String(f.guardian || '').trim()) return bad('Type the guardian\'s name.', 'kf.guardian');
    await issueDoc('consent', S.route.id, f.date || today(), { procs: f.procs, teeth: f.teeth || [], anes: f.anes || '', fee: Number(String(f.fee || '').replace(/[^\d.]/g, '')) || 0, risks: f.risks, alts: f.alts || [], signer: f.signer === 'Parent or Guardian' ? 'guardian' : 'patient', guardian: String(f.guardian || '').trim(), relation: f.relation || '', witness: String(f.witness || '').trim() });
  },
  issueRef: async () => {
    const f = F('ff');
    if (!(f.reasons || []).length) return bad('Choose the reason for the referral.', 'ff.reasons');
    await issueDoc('ref', S.route.id, f.date || today(), { to: f.to || L.referTo[0], toName: String(f.toName || '').trim(), toClinic: String(f.toClinic || '').trim(), urgency: f.urgency || 'Routine', reasons: f.reasons, findings: f.findings || [], teeth: f.teeth || [], done: f.done || [], requests: f.requests || [], attached: f.attached || [], notes: String(f.notes || '').trim() });
  },
  issueRx: async () => { const f = F('rf'), own = String(f.pcOther || '').trim(), pcOrder = L.postcare.filter(x => x[0] !== '#'), pc = (f.postcare || []).slice().sort((a, b) => pcOrder.indexOf(a) - pcOrder.indexOf(b)); await issueDoc('rx', S.route.id, today(), { items: f.items || [], postcare: pc.concat(own ? [/[.!?]$/.test(own) ? own : own + '.'] : []) }); },
  openDoc: el => { const d = S.docs.get(el.dataset.id); showDoc(() => docHtml(d), DOC_NAMES[d.type] + ' · ' + docNo(d), d.type === 'rx' || d.type === 'receipt' ? 'A5' : 'A4'); },
  receipt: el => issueReceipt(el.dataset.id),
  stmt: () => issueStmt(S.route.id),
  stmtFor: el => issueStmt(el.dataset.id),
  preview: el => previewDoc(el.dataset.v),
  /* settings */
  scLogoRemove: () => { const f = F('sc'); f.logo = null; f.noLogo = true; rerender(); },
  saveClinic: async () => {
    const f = F('sc'); if (!String(f.name || '').trim()) return bad('Type the clinic name.', 'sc.name'); if (!f.prov || !f.city) return bad('Choose the province and city of the clinic.', 'sc.prov', 'sc.city');
    try {
      let logoId = S.clinic.logoId || '', mode = S.clinic.logoMode || '';
      if (f.logo) { mode = f.logoMode || (f.logo.tileNeeded ? 'tile' : 'clean'); logoId = await putImg('Clinic logo.png', mode === 'asis' ? f.logo.asis : f.logo.clean); }
      else if (f.noLogo) { logoId = ''; mode = ''; }
      else if (f.logoMode && S.clinic.logoId) mode = f.logoMode;
      await commit('clinic.set', 'clinic', { name: f.name.trim(), addr: addrLine(f), city: f.city || '', street: String(f.street || '').trim(), prov: f.prov || '', brgy: f.brgy || '', phone: f.phone || '', email: '', brand: readableBrand(f.brand || DV_NAVY), accent: f.accent || DV_PINK, logoId: logoId, logoMode: mode, initials: initials(f.name) }, { force: true });
      f.logo = null; f.noLogo = false; render(); toast('Clinic profile saved.');
    } catch (e) { fail(e); }
  },
  saveDentist: async () => {
    const f = F('sc'); if (!String(f.dname || '').trim()) return bad('Type the dentist\'s name.', 'sc.dname');
    try { const d = { name: f.dname.trim(), printed: String(f.dprinted || '').trim(), prc: f.prc || '', prcUntil: f.prcUntil || '', ptr: f.ptr || '' }; if (f.sig) d.sigId = await putImg('Dentist signature.png', f.sig); await commit('dentist.set', 'dentist', d, { force: true }); f.sig = null; f.sigEdit = false; rerender(); toast('Dentist details saved.'); } catch (e) { fail(e); }
  },
  qrDel: async el => { const list = (S.clinic.qrs || []).slice(); list.splice(Number(el.dataset.i), 1); try { await commit('clinic.set', 'clinic', { qrs: list }, { force: true }); rerender(); } catch (e) { fail(e); } },
  saveAsst: async () => {
    const f = F('sa'), pp = F('saPerms'); if (!String(f.aname || '').trim()) return toast('Type the assistant\'s name.');
    const d = { asstName: f.aname.trim(), perms: { billing: !!pp.billing, pay: !!pp.pay, receipts: !!pp.receipts, certs: !!pp.certs, rx: !!pp.rx } };
    if (!S.staff.asstPin && !f.spin) return toast('Give the assistant a 4-digit PIN.');
    if (f.spin) { if (!/^\d{4}$/.test(f.spin)) return toast('The PIN is 4 digits.'); const h = await pinHash(f.spin); if (h === S.staff.adminPin) return toast('Use a PIN different from the admin\'s.'); d.asstPin = h; }
    try { await commit('staff.set', 'staff', d, { force: true }); f.spin = ''; rerender(); toast('Assistant saved.'); } catch (e) { fail(e); }
  },
  asstRemove: async () => {
    if (!confirm('Remove the assistant account? ' + (S.staff.asstName || 'The assistant') + ' won\'t be able to open DenVoyage on this clinic\'s devices. Their past entries stay.')) return;
    try { await commit('staff.set', 'staff', { asstPin: '' }, { force: true }); S.f.sa = {}; rerender(); toast('Assistant removed.'); } catch (e) { fail(e); }
  },
  saveAdminPin: async () => {
    const f = F('sa'); if (!(await checkPin('admin', f.old || ''))) return toast('The current PIN is wrong.');
    if (!/^\d{4}$/.test(f.new || '')) return toast('The new PIN is 4 digits.');
    const h = await pinHash(f.new); if (h === S.staff.asstPin) return toast('Use a PIN different from the assistant\'s.');
    try { await commit('staff.set', 'staff', { adminPin: h }, { force: true }); f.old = ''; f.new = ''; rerender(); toast('Admin PIN changed.'); } catch (e) { fail(e); }
  },
  saveLock: async () => { try { await commit('staff.set', 'staff', { lockMin: Number(v('sa.lockMin', 0)) }, { force: true }); toast('Screen lock saved.'); rerender(); } catch (e) { fail(e); } },
  billRefresh: async () => { await billingRefresh(true); rerender(); toast(S.meta.billing ? 'Up to date.' : 'DenVoyage could not be reached. Try again later.'); },
  ar: el => { const h = (billState().history || [])[Number(el.dataset.i)]; showDoc(() => arDoc(h), 'DenVoyage Acknowledgement Receipt · ' + h.ar, 'A5'); },
  excel: async () => { try { toast('Preparing the Excel file…'); await downloadExcel(); } catch (e) { fail(e); } },
  signOut: async () => {
    if (S.pending.length && !confirm(S.pending.length + ' change(s) are not yet saved to Google Drive. Sign out anyway and lose them?')) return;
    if (!confirm('Sign out of this device? Your records stay in Google Drive.')) return;
    try { if (S.tok && window.google) google.accounts.oauth2.revoke(S.tok.access_token, () => { }); } catch (e) { }
    localStorage.removeItem('dv_tok'); sessionStorage.removeItem('dv_who'); idb.close(); indexedDB.deleteDatabase('denvoyage'); location.reload();
  },
  /* billing */
  planSwitch: async el => { try { const j = await billingCall('plan', { plan: el.dataset.v }); S.meta.billing = Object.assign(j.status, { fetchedAt: Date.now() }); await saveMeta(); S.f.bp = {}; rerender(); toast('Your next payment is now ' + planWord(el.dataset.v) + '.'); } catch (e) { toast(esc(e.message)); } },
  voucher: async () => { const code = String(v('bp.code')).trim().toUpperCase(); if (!code) return bad('Type the voucher code.', 'bp.code'); try { const j = await billingCall('voucher', { code: code }); S.meta.billing = Object.assign(j.status, { fetchedAt: Date.now() }); await saveMeta(); setF('bp.code', ''); rerender(); toast(esc(j.message || 'Voucher applied.')); } catch (e) { toast(esc(e.message)); } },
  sendRcpt: async el => {
    const f = F('bp'), b = billState(), q = (b.qrs || [])[Number(f.qi || 0)] || (b.qrs || [])[0];
    el.disabled = true; el.textContent = 'Sending…';
    try { const j = await billingCall('pay', { image: f.rcpt, method: q ? q.label : '', plan: f.plan || b.plan || 'monthly' }); S.meta.billing = Object.assign(j.status, { fetchedAt: Date.now() }); await saveMeta(); S.f.bp = {}; rerender(); toast('Receipt sent. Your account keeps working while it is checked.'); }
    catch (e) { el.disabled = false; el.textContent = 'Send Receipt'; toast(esc(e.message)); }
  }
};
async function restoreEntry(store, id) {
  const e = entryOf(store, id);
  if (store === 'pay' && balanceIf(e.pid, { restore: e }) < 0) return toast('Not allowed: restoring it would make the clinic owe the patient.');
  try { await commit('entry.restore', id, { kind: store }); rerender(); toast('Restored.'); } catch (x) { fail(x); }
}
async function fixGroups(groups) {
  let n = 0;
  try {
    for (const g of groups) for (const e of g.remove) {
      if (e.voided) continue;
      if (g.store === 'pay' && balanceIf(e.pid, { remove: e }) < 0) { toast('One double entry was skipped: removing it would make the clinic owe the patient.'); continue; }
      await commit('entry.void', e.id, { kind: g.store, reason: 'Double Entry', note: 'same as the ' + tShort(g.keep.at) + ' entry', same: g.keep.id }, { noSync: true }); n++;
    }
  } catch (e) { fail(e); }
  scheduleSync(300); return n;
}
async function doMerge(sets) {
  let n = 0;
  for (const s of sets) {
    const keepId = v('dupk.' + s.key, s.keep.id);
    for (const p of [s.keep].concat(s.others)) if (p.id !== keepId) { await commit('merge', p.id, { from: p.id, into: keepId }, { noSync: true }); n++; }
  }
  scheduleSync(300); toast('Merged ' + n + ' record' + (n === 1 ? '' : 's') + '.'); rerender();
}
function askPin(o) { S.f.pinm = {}; S.modal = Object.assign({ k: 'pin' }, o); rerender(); }
async function issueDoc(type, pid, date, data) {
  try {
    const id = uid(), ch = await commit('doc.add', id, { pid: pid, type: type, date: date, data: data, dent: docDent() });
    S.modal = null; rerender(); toast('Saving the document number…');
    await confirmNow(ch, 6000);
    const d = S.docs.get(id);
    showDoc(() => docHtml(d), DOC_NAMES[type] + ' · ' + docNo(d), type === 'rx' || type === 'receipt' ? 'A5' : 'A4');
  } catch (e) { fail(e); }
}
function issueReceipt(payId) { const e = S.pay.get(payId); if (!e) return; const existing = Array.from(S.docs.values()).find(d => d.type === 'receipt' && d.data && d.data.payId === payId); if (existing) return showDoc(() => docHtml(existing), DOC_NAMES.receipt + ' · ' + docNo(existing), 'A5'); issueDoc('receipt', e.pid, e.date, { payId: payId, balAfter: balanceOf(e.pid), snap: { date: e.date, charge: e.charge, disc: e.disc, discType: e.discType, paid: e.paid, method: e.method, ref: e.ref, by: e.by } }); }
function issueStmt(pid) { issueDoc('stmt', pid, today(), {}); }
function previewDoc(k) {
  const fake = { id: 'preview', no: 1, at: new Date().toISOString(), date: today(), by: 'admin', pid: '__demo', type: k, data: k === 'cert' ? { findings: ['Dental caries (tooth decay)'], treatments: ['Composite Restoration (Filling)'], rec: 'list', recs: ['May resume work on ' + dLong(addDays(today(), 1)) + '.'], purpose: 'employment purposes', requestedBy: 'the patient' } : k === 'consent' ? { procs: ['Tooth Extraction'], teeth: ['36'], anes: L.consentAnes[0], risks: L.consentRisks['Extraction / Oral Surgery'].slice(0, 5), alts: [L.consentAlts[2]], signer: 'patient' } : k === 'ref' ? { to: L.referTo[0], urgency: 'Routine', reasons: [L.refReasons[0]], findings: ['Impacted tooth'], teeth: ['38'], done: ['Panoramic X-ray'], requests: [L.refRequests[0]], attached: ['Panoramic X-ray'] } : k === 'rx' ? { items: [Object.assign({}, L.medicines.find(m => m.cls && m.cls.indexOf('nsaid') >= 0) || L.medicines[0])], postcare: L.postcare.filter(x => x[0] !== '#').slice(0, 2) } : { payId: '__demo', balAfter: 1000, snap: { date: today(), charge: 1500, paid: 500, method: 'GCash', ref: '4012 556 8811', by: 'admin' } } };
  S.patients.set('__demo', { id: '__demo', last: 'Dela Cruz', first: 'Juan', middle: 'Santos', sex: 'Male', birth: '1988-03-04', city: S.clinic.city, no: 0 });
  showDoc(() => docHtml(fake), 'Preview (sample patient)', k === 'rx' || k === 'receipt' ? 'A5' : 'A4').then(() => S.patients.delete('__demo'));
}

/* ------------------------------------------------------ events wiring -- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-chip],[data-sw]'); if (!t) { if (S.menu && !e.target.closest('.menu')) { S.menu = false; rerender(); } return; }
  if (t.dataset.chip) {
    const path = t.dataset.chip, val = t.dataset.v;
    if (t.dataset.multi) { const cur = (getF(path) || []).slice(); const i = cur.indexOf(val); if (i >= 0) cur.splice(i, 1); else { if (val === 'None') cur.length = 0; else { const j = cur.indexOf('None'); if (j >= 0) cur.splice(j, 1); } cur.push(val); } setF(path, cur); }
    else setF(path, val);
    return rerender();
  }
  if (t.dataset.sw) { setF(t.dataset.sw, !getF(t.dataset.sw)); return rerender(); }
  const a = t.dataset.act; if (!a || !ACT[a]) return;
  if (t.tagName === 'A') return;
  e.preventDefault(); if (S.menu && a !== 'menu') S.menu = false;
  ACT[a](t);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.f) { setF(t.dataset.f, t.value); if (/^(home\.q|plist\.q|pay\.|pf\.(last|first)|sc\.(brand|accent)|setup\.(name|addr|brand|accent|town|dname|aname|school)|sfm\.marks|dr\.)/.test(t.dataset.f)) { clearTimeout(t._rt); t._rt = setTimeout(rerender, /home\.q|plist\.q/.test(t.dataset.f) ? 120 : 250); } }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.f && t.tagName === 'SELECT') { setF(t.dataset.f, t.value); if (t.dataset.f === 'pf.prov') { setF('pf.city', ''); setF('pf.brgy', ''); } if (t.dataset.f === 'pf.city') setF('pf.brgy', ''); return rerender(); }
  if (t.dataset.f && t.type === 'date') { setF(t.dataset.f, t.value); return rerender(); }
  if (t.dataset.actChange === 'rxAdd' && t.value !== '') { const m = Object.assign({}, L.medicines[Number(t.value)]); const f = F('rf'); (f.items = f.items || []).push(m); return rerender(); }
  if (t.dataset.rx !== undefined) { const it = F('rf').items[Number(t.dataset.rx)]; it[t.dataset.k] = t.value; return rerender(); }
  if (t.dataset.file && t.files && t.files[0]) {
    const file = t.files[0], kind = t.dataset.file; t.value = '';
    try {
      if (kind === 'setupLogo' || kind === 'scLogo') { toast('Cleaning up the logo…'); const r = await cleanLogo(file), form = kind === 'setupLogo' ? 'setup' : 'sc'; const f = F(form); f.logo = r; f.noLogo = false; f.logoMode = r.tileNeeded ? 'tile' : 'clean'; f.brand = r.brand; f.accent = r.accent; rerender(); toast('Logo ready. Check the preview.'); }
      else if (kind === 'sigPhoto') { toast('Checking the signature…'); const f = F(t.dataset.form), r = await cleanSignature(file, f.ink); if (r.issues.length) { f.sigIssues = r.issues; f.sigTmp = r.url; } else { f.sig = r.url; f.sigIssues = null; } rerender(); }
      else if (kind === 'clinicQr') {
        toast('Reading the QR code…'); const data = await readQr(file);
        if (!data) return toast('No QR code found. Use a clear screenshot of the QR.');
        const chk = qrPhCheck(data); if (!chk.ok && /^000201/.test(data)) return toast(esc(chk.why));
        const url = await blobToDataUrl(file), id = await putImg('Payment QR ' + v('sc.qrLabel', 'GCash') + '.png', url);
        await commit('clinic.set', 'clinic', { qrs: (S.clinic.qrs || []).concat([{ id: id, label: v('sc.qrLabel', 'GCash'), name: chk.name || '' }]) }, { force: true });
        rerender(); toast('QR code added' + (chk.name ? ': ' + esc(chk.name) : '') + '.');
      }
      else if (kind === 'rcpt') { const { img } = await fileToImage(file); const sc = Math.min(1, 1600 / Math.max(img.width, img.height)), c = canvasOf(Math.round(img.width * sc), Math.round(img.height * sc)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); setF('bp.rcpt', c.toDataURL('image/jpeg', .85)); rerender(); }
    } catch (x) { toast(esc(x.message)); }
  }
});
window.addEventListener('online', () => { renderStatus(); scheduleSync(300); });
window.addEventListener('offline', renderStatus);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.meta && S.meta.fileId) { scheduleSync(200); billingRefresh(); } });

/* ---------------------------------------------------------------- start -- */
async function start() {
  const t0 = performance.now();
  idb = await idbOpen();
  S.meta = (await idbGet('meta')) || defaultMeta();
  let movedMsg = ''; try { const am = JSON.parse(localStorage.getItem('dv_after_move') || 'null'); if (am) { movedMsg = am.msg; S.meta.fileId = am.fileId; S.meta.folderId = am.folderId; S.meta.email = am.email; S.meta.cursor = 1; S.meta.billing = null; await saveMeta(); localStorage.removeItem('dv_after_move'); } } catch (e) { }
  if (!S.meta.counters) S.meta.counters = {};
  await loadLocal();
  try { const t = JSON.parse(localStorage.getItem('dv_tok') || 'null'); if (t && t.exp > Date.now()) S.tok = t; } catch (e) { }
  S.who = sessionStorage.getItem('dv_who') || null;
  if (S.who && (!S.staff.adminPin || !S.staff[PIN_KEY[S.who]] || (isStudentPlan() && S.who !== 'admin'))) S.who = null;
  S.ready = true;
  render();
  S.metrics.open = Math.round(performance.now() - t0);
  if (movedMsg) setTimeout(() => toast(esc(movedMsg)), 1500);
  if (S.meta.fileId) { scheduleSync(tokenOk() ? 100 : SYNC_EVERY_MS); if (tokenOk()) billingRefresh(); }
  else if (tokenOk()) findDatabase();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
}
window.dvStart = () => start().catch(e => { document.getElementById('app').innerHTML = '<div class="center"><div class="box"><h2>Could not start</h2><p class="muted">' + esc(e.message) + '</p><p class="muted">If this is a private window, open DenVoyage in a normal window.</p></div></div>'; });
