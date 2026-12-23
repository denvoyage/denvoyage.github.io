/* DenVoyage 0.7.8 · welcome.js
   1. Shows the landing page that is written in index.html.
   2. Messenger, Facebook and other in-app browsers: Google blocks sign-in there, so people are sent to Chrome or Safari.
   3. Tells a device that stays open all day when a newer DenVoyage is online. */
'use strict';
const WEL = { inapp: inAppBrowser(navigator.userAgent), ask: false };
function inAppBrowser(ua) { return /FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|Line\/|TikTok|musical_ly|BytedanceWebview|Viber|Snapchat|; wv\)/i.test(ua || ''); }
function lpYear() { try { return localStorage.getItem('dvLpYear') === '1'; } catch (e) { return false; } }

function lpNotice() {
  if (S.busy) return '<div class="hM" role="status"><div class="note">' + esc(S.busy) + '</div></div>';
  if (WEL.inapp && WEL.ask) {
    const android = /Android/i.test(navigator.userAgent);
    return '<div class="hM" role="alert"><div class="note warn"><b>Open DenVoyage in ' + (android ? 'Chrome' : 'Safari or Chrome') + ' to sign in.</b> Google does not allow sign-in inside this app\'s browser. ' +
      (android ? '' : 'Copy the link and paste it in Safari, or use this app\'s menu to open the page in your browser.') +
      '<div class="hI">' + (android ? '<a class="hB dk" href="intent://denvoyage.com/#Intent;scheme=https;package=com.android.chrome;end">Open in Chrome</a>' : '') + '<button class="hB" data-act="lpCopy">Copy the Link</button></div></div></div>';
  }
  return S.lastErr ? '<div class="hM" role="alert"><div class="note bad">' + esc(S.lastErr) + '</div></div>' : '';
}
vSignin = function () {
  let h = String(window.DV_LANDING || '').replace('<!--msg-->', lpNotice());
  if (lpYear()) h = h.replace('class="dvl"', 'class="dvl yr"').replace('data-v="m" aria-pressed="true"', 'data-v="m" aria-pressed="false"').replace('data-v="y" aria-pressed="false"', 'data-v="y" aria-pressed="true"');
  return h;
};
Object.assign(ACT, {
  lpPlan: el => { try { localStorage.setItem('dvLpYear', el.dataset.v === 'y' ? '1' : '0'); } catch (e) { } rerender(); },
  lpCopy: async () => { try { await navigator.clipboard.writeText('https://denvoyage.com'); toast('Link copied. Paste it in Chrome or Safari.'); } catch (e) { toast('Type denvoyage.com in Chrome or Safari.'); } }
});
const _connectW = ACT.connect;
ACT.connect = el => { if (WEL.inapp && !(S.meta && S.meta.fileId)) { WEL.ask = true; return rerender(); } return _connectW(el); };
/* A sign-up button for a clinic or a student remembers the choice, so the welcome screen has it picked. */
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-signup]'); if (b) { try { localStorage.setItem('dvPreKind', b.dataset.signup); } catch (x) { } } }, true);

/* -------------------------------------------------- new version online -- */
/* Nothing reloads by itself: a half-typed form would be lost. Saved entries are never affected. */
const UPD = { at: Date.now(), told: '' }, UPD_EVERY = 30 * 60000;
function newerVersion(a, b) { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; }
async function checkVersion() {
  if (!navigator.onLine || !S.who || Date.now() - UPD.at < UPD_EVERY) return;
  UPD.at = Date.now();
  try {
    const j = await (await fetch('version.json', { cache: 'no-store' })).json();
    if (j && newerVersion(j.v, APP_VERSION) && UPD.told !== j.v) { UPD.told = j.v; toast('A newer DenVoyage is ready.', { label: 'Update Now', fn: () => location.reload() }); }
  } catch (e) { }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkVersion(); });
setInterval(checkVersion, 5 * 60000);

/* Remember that this device has a clinic, so the next visit opens the app and not the landing page. */
const _renderW = render;
render = function () { _renderW(); try { if (S.meta && S.meta.fileId) localStorage.setItem('dv_known', '1'); else if (S.ready) localStorage.removeItem('dv_known'); } catch (e) { } };
