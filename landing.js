/* DenVoyage 0.7.12 · landing.js
   Makes the landing page in index.html play: the pretend visit (tooth, finding, treatment, payment, receipt)
   and the choosers further down, and moves one section per scroll. Loads before the app, so it works while the rest is still downloading.
   Everything lives in LP. LP.apply() puts it back on the page after the app redraws. Nothing here is saved to a clinic. */
'use strict';
const LP = { step: 0, tooth: '', find: '', tx: '', paid: 0, marks: {}, v: { tab: 'home', if: 'net', who: 'c', plan: 'm' } };
try { if (localStorage.getItem('dvLpYear') === '1') LP.v.plan = 'y'; } catch (e) { }
LP.TX = { fill: ['Composite filling', 1500], crown: ['Jacket crown', 8000], gone: ['Extraction', 1200] };
LP.peso = n => '₱' + n.toLocaleString('en-US');
LP.q = s => document.querySelector('.dvl ' + s);
LP.all = s => document.querySelectorAll('.dvl ' + s);

LP.text = function () {
  const op = (k, a) => '<div class="lpO">' + a.map(x => '<button data-lp="' + k + '" data-v="' + x[0] + '">' + x[1] + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</button>').join('') + '</div>';
  const bar = '<div class="lpP" role="img" aria-label="Step ' + LP.step + ' of 4">' + [1, 2, 3, 4].map(i => '<i' + (i <= LP.step ? ' class="d"' : '') + '></i>').join('') + '</div>';
  const stop = '<button class="lpL" data-lp="reset">Start over</button>';
  if (LP.step === 1) return ['Tooth ' + LP.tooth + '. What do you see?', bar + op('find', [['Caries', 'Caries'], ['Fractured', 'Fractured']]) + stop];
  if (LP.step === 2) return [LP.find + ' on ' + LP.tooth + '. What did you do?', bar + op('tx', Object.keys(LP.TX).map(k => [k, LP.TX[k][0], LP.peso(LP.TX[k][1])])) + stop];
  const t = LP.TX[LP.tx]; if (!t) return ['', ''];
  if (LP.step === 3) return ['Juan owes ' + LP.peso(t[1]) + '. How much did he pay?', bar + op('pay', [['1', 'All of it', LP.peso(t[1])], ['0.5', 'Half for now', LP.peso(t[1] / 2)]]) + stop];
  const row = (a, b) => '<div><span>' + a + '</span><span>' + b + '</span></div>';
  return ['Visit done.', '<div class="lpR"><b>Acknowledgement receipt</b><br><small>Juan Dela Cruz (made up), tooth ' + LP.tooth + '</small>' + row(t[0], LP.peso(t[1])) + row('Paid', LP.peso(LP.paid)) + row('Balance', LP.peso(t[1] - LP.paid)) + '</div>' +
    '<div class="lpG"><button class="hB am" data-act="connect" data-signup="clinic"><svg aria-hidden="true"><use href="#g"/></svg>Start 30 Days Free</button><button class="lpL" data-lp="reset">Try another tooth</button></div>'];
};
LP.apply = function () {
  const root = document.querySelector('.dvl'); if (!root) return;
  root.classList.toggle('yr', LP.v.plan === 'y'); root.classList.toggle('stu', LP.v.who === 's'); root.classList.toggle('play', LP.step > 0); root.classList.toggle('done', LP.step === 4);
  LP.q('.lpS').classList.toggle('idle', !LP.step && !Object.keys(LP.marks).length);
  Object.keys(LP.v).forEach(k => LP.all('[data-lp="' + k + '"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === LP.v[k]))));
  LP.all('[data-scr]').forEach(e => { e.hidden = e.dataset.scr !== LP.v.tab; });
  LP.all('[data-if]').forEach(e => { e.hidden = e.dataset.if !== LP.v.if; });
  LP.all('.tt[data-t]').forEach(e => { e.setAttribute('class', 'tt ' + (LP.marks[e.dataset.t] || '') + (LP.step && LP.step < 4 && e.dataset.t === LP.tooth ? ' on' : '')); });
  const play = LP.step > 0, x = LP.text();
  LP.q('#lpIntro').hidden = LP.q('#lpIntroDo').hidden = play; LP.q('#lpSay').hidden = LP.q('#lpDo').hidden = !play;
  LP.q('#lpSay').innerHTML = play ? '<h2>' + x[0] + '</h2>' : ''; LP.q('#lpDo').innerHTML = play ? x[1] : '';
  LP.mark();
};

/* One section per scroll. A swipe is handled by the browser (scroll snap in index.html); a mouse wheel, trackpad or key moves here.
   A section taller than the screen (an opened answer, a small phone) scrolls to its end first. */
LP.box = () => { const w = LP.q('.lpW'); return w && getComputedStyle(w).overflowY === 'auto' ? w : null; };
LP.at = w => { const s = [...w.children]; let i = 0; s.forEach((e, n) => { if (e.offsetTop - s[0].offsetTop <= w.scrollTop + w.clientHeight / 2) i = n; }); return i; };
LP.mark = function () {
  const w = LP.box(); if (!w) return;
  const id = '#' + w.children[LP.at(w)].id;
  LP.all('.lpK a,.hN nav a').forEach(a => { if (a.getAttribute('href') === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
};
/* How far the section on screen can still scroll by itself in this direction. */
LP.room = function (w, dir) {
  const e = w.children[LP.at(w)], top = e.offsetTop - w.children[0].offsetTop;
  return dir > 0 ? top + e.offsetHeight - w.scrollTop - w.clientHeight : w.scrollTop - top;
};
LP.move = function (w, i) {
  const e = w.children[Math.max(0, Math.min(w.children.length - 1, i))];
  LP.cur = [...w.children].indexOf(e); LP.busy = Date.now() + 650; w.scrollTo({ top: e.offsetTop - w.children[0].offsetTop });
};
LP.wh = { t: 0, d: 0, own: false };
document.addEventListener('wheel', e => {
  const w = LP.box(); if (!w || e.ctrlKey || !(e.target.closest && e.target.closest('.dvl')) || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
  const now = Date.now(), d = Math.abs(e.deltaY) * (e.deltaMode ? 40 : 1), dir = e.deltaY > 0 ? 1 : -1, h = LP.wh;
  const fresh = now - h.t > 150, again = fresh || (d >= h.d && d >= 50 && !h.own);
  h.t = now; h.d = d; if (fresh) h.own = false;
  if (now < (LP.busy || 0)) return e.preventDefault();
  if (LP.room(w, dir) > 2) { h.own = true; return; }
  e.preventDefault();
  /* What is left of the same trackpad push must not skip a section. */
  if (again) LP.move(w, LP.at(w) + dir);
}, { passive: false });
document.addEventListener('keydown', e => {
  const w = LP.box(), t = e.target; if (!w || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || (t !== document.body && !(t.closest && t.closest('.dvl')))) return;
  if (t.closest('.tt') || (e.key === ' ' && t.closest('a,button,summary'))) return;
  const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key], n = w.children.length;
  if (!dir && e.key !== 'Home' && e.key !== 'End') return;
  e.preventDefault(); if (Date.now() < (LP.busy || 0)) return;
  if (!dir) return LP.move(w, e.key === 'Home' ? 0 : n - 1);
  const room = LP.room(w, dir);
  if (room > 2) w.scrollBy({ top: dir * Math.min(room, e.key.startsWith('Arrow') ? 120 : w.clientHeight * .85) }); else LP.move(w, LP.at(w) + dir);
});
/* Safety net: some phone browsers stop between two sections, or drift when their bars change the screen height. */
LP.cur = 0; LP.down = false;
LP.settle = function () {
  const w = LP.box(); if (!w || LP.down) return;
  LP.cur = LP.at(w); const over = Math.min(LP.room(w, 1), LP.room(w, -1)), e = w.children[LP.cur];
  if (over < -1) w.scrollTo({ top: e.offsetTop - w.children[0].offsetTop + (LP.room(w, 1) < -1 && LP.room(w, -1) > 0 ? Math.max(0, e.offsetHeight - w.clientHeight) : 0) });
};
LP.later = () => { clearTimeout(LP.tm); LP.tm = setTimeout(LP.settle, 180); };
document.addEventListener('touchstart', () => { LP.down = true; }, { passive: true });
['touchend', 'touchcancel'].forEach(k => document.addEventListener(k, e => { LP.down = e.touches.length > 0; LP.later(); }, { passive: true }));
document.addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('lpW')) { LP.mark(); LP.later(); } }, { capture: true, passive: true });
window.addEventListener('resize', () => {
  const w = LP.box(); if (!w) return;
  const e = w.children[LP.cur]; if (e && e.offsetHeight <= w.clientHeight + 1) w.scrollTo({ top: e.offsetTop - w.children[0].offsetTop, behavior: 'instant' });
  LP.mark(); LP.later();
});
LP.act = {
  tooth: el => { if (LP.step && LP.step < 4 && LP.tooth !== el.dataset.t) delete LP.marks[LP.tooth]; LP.tooth = el.dataset.t; delete LP.marks[LP.tooth]; LP.step = 1; },
  find: el => { LP.find = el.dataset.v; LP.marks[LP.tooth] = 'bad'; LP.step = 2; },
  tx: el => { LP.tx = el.dataset.v; LP.marks[LP.tooth] = LP.tx; LP.step = 3; },
  pay: el => { LP.paid = LP.TX[LP.tx][1] * Number(el.dataset.v); LP.step = 4; },
  reset: () => { if (LP.step < 4) delete LP.marks[LP.tooth]; LP.step = 0; }
};
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('.dvl [data-lp]'); if (!el) return;
  const k = el.dataset.lp;
  if (LP.act[k]) {
    LP.act[k](el); LP.apply();
    /* The buttons just pressed are gone, so keyboard and screen reader users are moved to the next question. */
    const f = LP.step ? LP.q('#lpSay') : [...LP.all('.tt[data-t="' + LP.tooth + '"]')].find(t => t.getBoundingClientRect().width);
    if (f) f.focus({ preventScroll: true });
  } else {
    LP.v[k] = el.dataset.v; LP.apply();
    if (k === 'plan') try { localStorage.setItem('dvLpYear', LP.v.plan === 'y' ? '1' : '0'); } catch (x) { }
  }
});
document.addEventListener('keydown', e => {
  const el = e.target.closest && e.target.closest('.tt[data-t]'); if (!el) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
  e.preventDefault();
  const a = [...el.parentNode.querySelectorAll('.tt[data-t]')], n = a[(a.indexOf(el) + d + a.length) % a.length];
  el.setAttribute('tabindex', '-1'); n.setAttribute('tabindex', '0'); n.focus();
});
LP.apply();
