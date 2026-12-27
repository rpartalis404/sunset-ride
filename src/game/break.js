// THE BREAK after every ride: a drink, a smoke, a snack, the evening's pictures, and on. A row of words that stays as long as the break lasts and answers every press at once: what goes on is put away and the new thing begins; the same once more is the next sip.
// Whoever touches nothing sees the rider do it all by themself, one after the other, and ride on. Whoever is here (a key, the mouse) is left in peace.
//   const rest = new Break({can(what), act(what)})     rest.open()     each frame: rest.update(dt, {doing, u, turned, first, stay})     rest.key(code) -> true if it took it     rest.touch(): somebody is here     rest.close()     rest.on
//   act(what): 'drink' 'smoke' 'snack' 'pictures' 'score' 'go'.  doing: what goes on just now ('' nothing), u: how far it is, 0 to 1.  turned: the look back has come to rest.  first: seconds until the first thing, stay: seconds of quiet before the rider goes on, when nobody touches anything
const ITEMS = [['drink', 'Drink'], ['smoke', 'Smoke'], ['snack', 'Snack'], ['pictures', 'Pictures'], ['score', 'Add your score'], ['go', 'Ride on']], PEACE = 30, LONG = 90;   // seconds without a touch until the rider does something alone again, and until they ride on alone
export class Break {
  constructor({can, act}) {
    this.can = can; this.act = act; this.on = false; this.at = 0; this.done = new Set(); const e = this.el = document.getElementById('rest'); if (!e) return; e.innerHTML = ITEMS.map(([id, text]) => `<button tabindex="-1" data-do="${id}">${text}</button>`).join(''); this.b = [...e.children];
    const which = ev => this.on ? this.b.indexOf(ev.target.closest('button')) : -1; e.addEventListener('pointermove', ev => { const i = which(ev); if (i >= 0) { this.touch(); if (i !== this.at) this.focus(i); } }); e.addEventListener('pointerenter', () => { this.over = true; }); e.addEventListener('pointerleave', () => { this.over = false; }); e.addEventListener('pointerdown', ev => { const i = which(ev); if (i >= 0 && ev.button === 0) { this.touch(); this.focus(i); this.do(); } });   // on the way down, not on the way up: that is what quick feels like
  }
  /** had: they have just had their drink, smoke and snack somewhere else (the concert): everything is still there for whoever wants it, but nobody does it by themself again */
  open(had = false) { this.on = true; this.idle = this.age = 0; this.here = false; this.rest = 0; this.asked = this.shown = ''; this.over = false; this.done.clear(); if (had) for (const id of ['drink', 'smoke', 'snack']) this.done.add(id); this.fits(); this.focus(this.next()); this.show(true); }
  close() { if (!this.on) return; this.on = false; this.show(false); }
  /** pictures may come while one sits there, and a score goes when it has its name; but nothing moves while the mouse is on the row */
  has() { return `${!!this.can('pictures')} ${!!this.can('score')}`; }
  fits() { this.had = this.has(); ITEMS.forEach(([id], i) => this.b[i].classList.toggle('none', !this.can(id))); }
  show(v) { this.el?.classList.toggle('on', v); document.body.classList.toggle('resting', v); }
  touch() { this.idle = 0; this.here = true; }
  focus(i) { this.at = i; this.b.forEach((b, k) => b.classList.toggle('now', k === i)); }
  /** the first thing not done yet; the pictures and the list are only for those who ask */
  next() { const i = ITEMS.findIndex(([id]) => id !== 'pictures' && id !== 'score' && this.can(id) && !this.done.has(id)); return i < 0 ? ITEMS.length - 1 : i; }
  do(i = this.at) { const id = ITEMS[i][0], b = this.b[i]; if (!this.can(id)) return; this.done.add(id); this.rest = 0; this.asked = id; this.wait = .5; if (this.here) b.animate?.([{transform: 'scale(.93)'}, {transform: 'none'}], {duration: 260, easing: 'cubic-bezier(.3, 1.5, .5, 1)'}); this.act(id); }
  update(dt, {doing = '', u = 0, turned = false, first = 1.6, stay = 12}) {
    if (!this.on) return; this.idle += dt; this.age += dt; if (!this.over && this.has() !== this.had) this.fits(); if (this.asked && (doing === this.asked || (this.wait -= dt) < 0)) this.asked = ''; const now = this.asked || doing, k = now && now === doing ? u : 0;
    if (now !== this.shown) { this.shown = now; ITEMS.forEach(([id], i) => this.b[i].classList.toggle('doing', id === now)); } if (now) this.b[ITEMS.findIndex(([id]) => id === now)].style.setProperty('--u', k.toFixed(3));
    if (now) { this.rest = 0; return; } this.rest += dt; if (this.here && this.idle < PEACE) return;
    // nobody chooses: one after the other, with a breath in between. The smoke is for the sunset, the snack for the lights of the city
    const i = this.next(), id = ITEMS[i][0]; if (id === 'go' && this.here && this.idle < LONG) return; if (this.rest > ({drink: first, smoke: 2.2, snack: 1.5, go: stay})[id] && (id === 'drink' || id === 'smoke' || turned)) { this.focus(i); this.do(i); }
  }
  key(code) {
    if (!this.on) return false; const dir = /^(ArrowLeft|KeyA)$/.test(code) ? -1 : /^(ArrowRight|KeyD)$/.test(code) ? 1 : 0;
    if (dir) { this.touch(); let i = this.at; do i = (i + dir + ITEMS.length) % ITEMS.length; while (this.b[i].classList.contains('none')); this.focus(i); return true; }
    if (/^(Space|Enter|Padsink)$/.test(code)) { this.touch(); this.do(); return true; } if (/^(ArrowUp|KeyW|Padmore)$/.test(code)) { this.touch(); this.focus(ITEMS.length - 1); this.do(); return true; } return false;
  }
}
