// HOW LONG IT STILL TAKES. A bar that fills at an even pace while the city is put together, and above it the street sign that rolls from 5th to 48th Avenue as it travels along.
// Building the city keeps the page busy for seconds at a time, so nothing here may depend on it: each step only says "be there in so many seconds", and the browser moves bar and sign by itself in between.
// How many seconds are left comes from what each step usually takes (USUAL), from how fast this computer was so far, and, inside the long steps, from their own count.
//   const p = new Progress(); p.at('ground')  after every step, in order; p.part('built', k)  0..1 of the step that is going on; p.done()
const $ = id => document.getElementById(id), KEY = 'sunset.wait', LAST = .985;
// milliseconds from one step to the next, measured on December 26, 2026 on an M1 with empty caches. built: every drawing program of the game; a computer that has made them before only takes them out of its drawer
const FULL = {loaded: 0, gpu: 40, courses: 350, far: 340, woods: 510, ground: 1070, street: 1150, folk: 5150, sea: 160, entered: 270, drawn: 940, ordered: 1670, built: 3800, warm: 1000}, AGAIN = 450;
const LIGHT = {loaded: 0, gpu: 15, courses: 400, far: 320, woods: 270, ground: 380, street: 1160, folk: 1050, entered: 40, built: 2200, drawn: 160, warm: 390};   // the light version: one ride
const SAFARI = {loaded: 0, gpu: 40, courses: 450, far: 500, woods: 800, ground: 450, street: 2500, folk: 2200, entered: 150, built: 9000, drawn: 700, warm: 700};   // Safari: every program of the ride before the first picture, one after the other
let USUAL = FULL, NAMES = Object.keys(FULL);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export class Progress {
  constructor() {
    this.box = $('load'); if (!this.box) return; this.bar = this.box.querySelector('.track i'); this.sign = this.box.querySelector('.plate'); this.roll = this.box.querySelector('.roll'); this.lines = Math.max(1, this.roll.children.length); this.set = 0; this.version(false);
  }
  /** which version is loaded: each has its own usual times */
  version(light) {
    if (!this.box) return; USUAL = light ? light === 'safari' ? SAFARI : LIGHT : FULL; NAMES = Object.keys(USUAL); this.key = KEY + (light ? '.' + light : ''); this.takes = {...USUAL}; this.i = 0; this.pace = 1.05;
    try { const was = +localStorage.getItem(this.key); if (was > .3 && was < 12) { this.pace = was; this.takes.built = AGAIN; } } catch { /* a private window */ }
  }
  /** how far the bar is at this moment, also in the middle of its way. Reckoned, not asked for: while the page is busy the browser moves the bar on by itself but answers with an old place, and the bar would jump back */
  get now() { const m = this.move; if (m) return m.a + (m.b - m.a) * Math.min(1, Math.max(0, performance.now() - m.t - 8) / m.ms); const w = this.bar.offsetWidth; return w ? this.bar.getBoundingClientRect().width / w : 0; }
  /** how many ms the move that is going on still takes */
  get rest() { const m = this.move; return m ? Math.max(0, m.ms - (performance.now() - m.t)) : 0; }
  /** go on evenly, and be at k (0..1) in ms */
  to(k, ms, ease = 'linear') {
    const from = this.now, a = Math.floor(from * this.lines * .9999), b = Math.floor((k = Math.max(k, from)) * this.lines * .9999), all = [this.bar, this.sign, this.roll], put = (q, line) => { this.bar.style.transform = `scaleX(${q})`; this.sign.style.transform = `translateX(${q * 100}%)`; this.roll.style.transform = `translateY(${-line / this.lines * 100}%)`; };
    for (const e of all) { e.style.animation = 'none'; e.style.transition = 'none'; } put(from, a); void this.bar.offsetWidth;
    const s = Math.max(0, ms).toFixed(0) + 'ms'; this.bar.style.transition = `transform ${s} ${ease}`; this.sign.style.transition = calm() ? 'none' : `transform ${s} ${ease}`; if (b > a) this.roll.style.transition = `transform ${s} steps(${b - a}, end)`; put(k, b); this.also?.(k, Math.max(0, ms), this.roll.children[b]?.textContent ?? ''); this.move = {a: from, b: k, t: performance.now(), ms: Math.max(1, ms)}; this.box.setAttribute('aria-valuenow', Math.round(from * 100));
  }
  /** the rest of the way, after step i and the share k of the next one */
  left(i, k = 0, own = 0) { let ms = 0; for (let j = i + 1; j < NAMES.length; j++) ms += this.takes[NAMES[j]] * this.pace * (j === i + 1 ? 1 - k : 1); if (own) ms += own - this.takes[NAMES[i + 1]] * this.pace * (1 - k); return ms; }
  go(ms) { this.set = performance.now(); this.to(LAST, Math.max(350, ms)); }
  at(name) {
    const i = NAMES.indexOf(name); if (!this.box || i < 0 || this.over) return; const t = performance.now(); this.since = t; this.t0 ??= t; this.i = i;
    // how fast is this computer? The programs are left out of it: they are made on other cores, and only once
    let should = 0; for (let j = 1; j <= i; j++) if (NAMES[j] !== 'built') should += USUAL[NAMES[j]]; if (name === 'built') this.off = t - this.last; this.last = t; if (should > 900) this.pace += ((t - this.t0 - (this.off ?? 0)) / should - this.pace) * Math.min(.9, .3 + should / 9000);
    this.go(this.left(i));
  }
  /** inside a long step: k of it is done. After its first part its own speed counts, not the usual one */
  part(name, k) { if (!this.box || this.over || NAMES[this.i + 1] !== name) return; const t = performance.now(); if (t - this.set < 900) return; const gone = t - this.since; this.go(this.left(this.i, k, k > .12 && gone > 700 ? gone * (1 - k) / k : 0)); }
  done() { if (!this.box || this.over) return; this.over = true; if (this.t0) try { localStorage.setItem(this.key, this.pace.toFixed(3)); } catch { /* a private window */ } this.to(1, 260, 'ease-out'); this.box.setAttribute('aria-valuenow', 100); }
}
