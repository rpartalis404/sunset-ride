// HOW MUCH THIS COMPUTER CAN CARRY. The game looks for itself how sharp and how full the picture may be, so that it stays smooth on a slower chip or on battery.
// First goes what nobody sees (the shadows of the sun are drawn for every second picture, small things end a little earlier), then a little sharpness. Never the fog, the light, the rider, or the four samples a pixel.
//   behind the opening: await ease.choose(frame, queue)      after every picture of a ride: ease.watch(t0, queue)      at a cut: ease.turn()
// What only makes the picture lighter comes at once. A new sharpness needs new screen buffers, which take a moment: it waits for the next cut.
import {Q} from './base.js';
export const STEPS = [
  {ratio: 1.5, near: 1, small: 1, shade: 1},          // everything
  {ratio: 1.5, near: .85, small: .8, shade: 2},
  {ratio: 1.25, near: .85, small: .8, shade: 2},      // an M1 on battery, saving power
  {ratio: 1.1, near: .75, small: .7, shade: 2},
  {ratio: 1, near: .65, small: .6, shade: 2}];
const SLOW = 17.8, FULL = 18.5, ROOM = 11.5;   // ms: a picture comes later than this / the work on one takes longer than this / shorter than this
const median = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
export const ease = {
  /** near: where trees and cars change to a plainer shape, small: where small parts of houses end (shares of the full distance), shade: the sun's shadows are drawn for every how manyth picture */
  step: 0, near: 1, small: 1, shade: 1, ratio: 1.5, held: false, list: [], n: 0, from: 0, calm: 0, asked: false, size: () => {},
  /** size: (ratio) => sets the sharpness of the canvas */
  open(size, first = 1.5) { this.size = size; this.held = Q.has('dpr'); this.ratio = first; },
  take(k, now = false) { this.step = Math.max(0, Math.min(STEPS.length - 1, k)); const {near, small, shade} = STEPS[this.step]; Object.assign(this, {near, small, shade}); this.again(); if (now) this.turn(); },
  /** at a cut, where a longer picture does not show */
  turn() { const r = STEPS[this.step].ratio; if (!this.held && r !== this.ratio) { this.ratio = r; this.size(r); } this.again(); },
  again() { this.list.length = 0; this.n = 0; this.from = 0; },
  /** how long one picture takes, from the first line of script to the last pixel */
  async time(frame, queue, n = 14) { const o = []; for (let i = 0; i < n; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); frame(); await queue.onSubmittedWorkDone(); if (i > 4) o.push(performance.now() - t); } return median(o); },
  async choose(frame, queue) { if (this.held) return; const ms = this.first = await this.time(frame, queue); this.take(ms < 17.5 ? 0 : ms < 20 ? 1 : ms < 25 ? 2 : ms < 31 ? 3 : 4, true); },
  watch(t0, queue) {
    if (this.held || t0 - this.last > 250) { this.last = t0; if (!this.held) this.again(); return; } this.last = t0; if (!this.from) this.from = t0; this.n++;
    if (this.n % 8 === 0 && !this.asked) { this.asked = true; queue.onSubmittedWorkDone().then(() => { this.asked = false; this.list.push(performance.now() - t0); }); }
    if (this.list.length < 30) return; const work = median(this.list), every = (t0 - this.from) / (this.n - 1); this.again();
    if (every > SLOW && work > FULL) { this.calm = 0; if (this.step < STEPS.length - 1) this.take(this.step + 1); } else if (work < ROOM && this.step) { if (++this.calm > 4) { this.calm = 0; this.take(this.step - 1); } } else this.calm = 0;
  },
};
