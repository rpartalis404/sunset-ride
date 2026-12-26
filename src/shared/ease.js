// HOW MUCH THIS COMPUTER CAN CARRY. The game looks for itself how sharp and how full the picture may be, so that it stays smooth on a slower chip or on battery.
// First goes what nobody sees (the shadows of the sun are drawn for every second picture, small things end a little earlier), then a little sharpness. Never the fog, the light, the rider, or the four samples a pixel.
// The light version knows two brakes. busy: the script is slow (an old processor), then fewer things are drawn but no softer. Otherwise it is the graphics chip, and the picture gets softer.
//   behind the opening: await ease.choose(frame, queue)      after every picture of a ride: ease.watch(t0, queue)      at a cut: ease.turn()
// What only makes the picture lighter comes at once. A new sharpness needs new screen buffers, which take a moment: it waits for the next cut.
import {Q} from './base.js';
import {LIGHT, TOUCH} from './device.js';
// the light version counts in millions of pixels instead: a phone has a small window and a fine screen, an old laptop the other way round
export const STEPS = LIGHT ? [
  {mp: TOUCH ? .92 : 1.25, near: .60, small: .50, shade: 2},
  {mp: TOUCH ? .78 : .92, near: .50, small: .45, shade: 2},
  {mp: .66, near: .42, small: .40, shade: 3},
  {mp: .46, near: .36, small: .34, shade: 3},
  {mp: .31, near: .30, small: .28, shade: 4}] : [
  {ratio: 1.5, near: 1, small: 1, shade: 1},          // everything
  {ratio: 1.5, near: .85, small: .8, shade: 2},
  {ratio: 1.25, near: .85, small: .8, shade: 2},      // an M1 on battery, saving power
  {ratio: 1.1, near: .75, small: .7, shade: 2},
  {ratio: 1, near: .65, small: .6, shade: 2}];
const SLOW = 17.8, FULL = 18.5, ROOM = 11.5;   // ms: a picture comes later than this / the work on one takes longer than this / shorter than this
const sharp = s => s.ratio ?? Math.sqrt(s.mp * 1e6 / Math.max(1, innerWidth * innerHeight));   // how many pixels of the picture for one of the window
const median = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
export const ease = {
  /** near: where trees and cars change to a plainer shape, small: where small parts of houses end (shares of the full distance), shade: the sun's shadows are drawn for every how manyth picture */
  step: 0, near: 1, small: 1, shade: 1, ratio: 1.5, each: 9, held: false, busy: false, script: 0, mine: [], list: [], n: 0, from: 0, calm: 0, asked: false, size: () => {},
  /** size: (ratio) => sets the sharpness of the canvas */
  open(size, first = 1.5) { this.size = size; this.held = Q.has('dpr'); if (LIGHT && !this.held) { first = sharp(STEPS[2]); this.take(2); } this.ratio = first; return first; },
  take(k, now = false) { this.step = Math.max(0, Math.min(STEPS.length - 1, k)); const {near, small, shade} = STEPS[LIGHT && this.busy ? Math.max(3, this.step) : this.step]; Object.assign(this, {near, small, shade}); this.again(); if (now) this.turn(); },
  /** at a cut, where a longer picture does not show */
  turn() { const r = sharp(STEPS[this.step]); if (!this.held && r !== this.ratio) { this.ratio = r; this.size(r); } this.again(); },
  again() { this.list.length = 0; this.mine.length = 0; this.n = 0; this.from = 0; },
  /** how long one picture takes, from the first line of script to the last pixel */
  async time(frame, queue, n = 14) { const o = [], s = []; for (let i = 0; i < n; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); frame(); const mine = performance.now() - t; await queue.onSubmittedWorkDone(); if (i > 4) { o.push(performance.now() - t); s.push(mine); } } this.script = median(s); return median(o); },
  async choose(frame, queue) { if (this.held) return; const ms = this.first = await this.time(frame, queue); if (LIGHT) return this.weigh(ms, frame, queue); this.take(ms < 17.5 ? 0 : ms < 20 ? 1 : ms < 25 ? 2 : ms < 31 ? 3 : 4, true); },
  /** The light version measures a second time in a sharper picture. How much longer that takes says what one million pixels cost here (each), and what is left is the script and the triangles (fixed), which no softer picture makes faster */
  async weigh(ms, frame, queue) {
    const mp = r => Math.min(devicePixelRatio, r) ** 2 * innerWidth * innerHeight / 1e6, size = k => mp(sharp(STEPS[k])), was = mp(this.ratio); this.size(this.ratio = sharp(STEPS[0])); const more = await this.time(frame, queue), each = this.each = Math.max(.3, (more - ms) / Math.max(.05, mp(this.ratio) - was)), fixed = Math.max(0, ms - each * was), room = Math.max(15, fixed * 1.15);
    let k = 0; while (k < STEPS.length - 1 && fixed + each * size(k) > room) k++; this.busy = this.script > 10; this.weighed = {small: +ms.toFixed(1), large: +more.toFixed(1), script: +this.script.toFixed(1), each: +each.toFixed(1), fixed: +fixed.toFixed(1), step: k}; this.take(k, true);
  },
  watch(t0, queue) {
    if (this.held || t0 - this.last > 250) { this.last = t0; if (!this.held) this.again(); return; } this.last = t0; if (!this.from) this.from = t0; this.n++; this.mine.push(performance.now() - t0);
    if (this.n % 8 === 0 && !this.asked) { this.asked = true; queue.onSubmittedWorkDone().then(() => { this.asked = false; this.list.push(performance.now() - t0); }); }
    if (this.list.length < 30) return; const work = median(this.list), script = this.script = median(this.mine), every = (t0 - this.from) / (this.n - 1), chained = LIGHT && this.each * Math.min(devicePixelRatio, this.ratio) ** 2 * innerWidth * innerHeight / 1e6 < every * .22; this.again();   /* chained: sharpness is not what holds it back */ if (LIGHT && (script > 10) !== this.busy) { this.busy = !this.busy; this.take(this.step); }
    if (every > SLOW && work > FULL) { this.calm = 0; if (this.step < STEPS.length - 1 && !chained) this.take(this.step + 1); } else if (work < ROOM && this.step) { if (++this.calm > 4) { this.calm = 0; this.take(this.step - 1); } } else this.calm = 0;
  },
};
