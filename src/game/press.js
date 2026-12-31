// ONE PRESS, ONE ANSWER. Children and older people double click everything, and on a phone the click comes only when the finger is up again. A page that comes or goes in between must not take the rest of that press for its own: the first click pauses the ride, and the second one would throw it away.
// So a press counts only where the page has been there for a third of a second, and a click only on the page on which its press began. Keys are as quick as ever, and so is a thumb that comes down on the open picture to ride on.
const CALM = 350, there = () => [...document.querySelectorAll('.page.on, .post.back')].map(e => e.id).join() + document.body.classList.contains('starting');   // the pages that are open, a postcard that shows its back, the start screen
let page = '', since = -CALM, up = -CALM, late = false; const eat = e => { e.stopPropagation(); e.preventDefault(); }, on = (name, f) => addEventListener(name, f, {capture: true, passive: false});
if (typeof document !== 'undefined') {
  on('pointerdown', e => { const now = there(); if (now !== page) { page = now; since = up; } late = e.timeStamp - since < CALM && (e.pointerType !== 'touch' || !!e.target.closest?.('button, a, input, .page')); if (late) { since = e.timeStamp; e.stopPropagation(); } });   // whoever hammers has to stop first
  on('pointerup', e => { up = e.timeStamp; }); on('mousedown', e => { if (late) eat(e); }); on('touchstart', e => { if (late && e.target.matches?.('input')) eat(e); });   // (a slider moves as soon as something comes down on it)
  on('click', e => { if (e.isTrusted && e.detail && (late || there() !== page)) eat(e); });   // a click without a pointer comes from a key
}
