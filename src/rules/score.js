// POINTS, for whoever wants them (asked for on December 26: "little things from jumping and carving get some points, but the more difficult the trick, the more points gained"). Nothing here touches the ride: it only listens to its news.
//   const score = new Score('board' | 'bike' | 'wave')     every step or picture: score.update(dt, news, ride)     score.total, score.chain {names, base, times, left, shown}, score.end() -> the final number
// What follows within two seconds, or hangs together by a slide, a manual or a carve, is one chain; every different thing in it multiplies the whole. The same trick again and again is worth less and less. A stumble ends the chain, but takes nothing away.
import {TRICKS, SLIDES, nameOf, slideName} from './tricks.js';
import {clamp} from './feel.js';
/** how hard it is. What is not in here counts 100 */
export const POINTS = {
  board: {flip: 200, heel: 220, double: 380, hard: 360, grab: 110, melon: 120, stale: 170, nosegrab: 140, shove: 160, bigshove: 280, tre: 420, impossible: 400, method: 260, airwalk: 280, mctwist: 800, backflip: 700},
  bike: {bars: 220, tailwhip: 400, xup: 130, truck: 560, wings: 280, onehand: 130, cancan: 200, superman: 460, flat: 160, whip: 90, turndown: 220, lookback: 200, nofoot: 280, backflip: 700, spin: 460, frontflip: 800},
  wave: {snap: 140, cutback: 220, floater: 240, tail: 300, soul: 120, layback: 300, nose: 240, coffin: 340, s360: 420, hand: 180, air: 120, around: 340, alley: 400, slob: 180, stale: 240, method: 300, superman: 520, shove: 360, rodeo: 850, backflip: 800}};
/** a slide: points when it begins by what is under the wheels, and points for every second by how one does it */
const EDGE = {curb: 60, planter: 110, wall: 110, pole: 130, log: 130, bench: 140, rail: 150, car: 260}, EACH = {fifty: 130, nose: 160, board: 150, tail: 170, smith: 190, crook: 210, lip: 190, blunt: 230, ride: 150, front: 220, ring: 200, rear: 190};
export const CHAIN = {wait: 2.0, step: .5, most: 6, again: .72, least: .08, long: 16};
export class Score {
  constructor(kind) { this.kind = kind; this.reset(); }
  reset() { this.total = 0; this.best = 0; this.used = new Map(); this.air = []; this.t = 0; this.carve = 0; this.slide = null; this.chain = {names: [], kinds: new Set(), base: 0, count: 0, times: 1, left: 0, fresh: 0, won: 0}; this.last = null; this.whole = false; return this; }
  get live() { return this.chain.count > 0; }
  /** one more thing in the chain */
  add(id, points, name = '', counts = true) { const c0 = this.chain, n = this.used.get(id) ?? 0; if (!counts && c0.count) { c0.base += Math.round(points * .5 / 10) * 10; this.used.set(id, n + 1); return; }   /* a plain jump adds to a chain but does not carry it on */ this.used.set(id, n + 1); const c = this.chain, p = Math.round(points * Math.max(CHAIN.least, CHAIN.again ** n) / 10) * 10; if (!p) return; if (!c.count) { c.names.length = 0; c.kinds.clear(); c.base = 0; } c.base += p; if (counts || !c.count) c.count++; if (name && c.names.at(-1) !== name) { c.names.push(name); if (c.names.length > 5) c.names.shift(); } c.kinds.add(id); c.times = Math.min(CHAIN.most, 1 + CHAIN.step * (c.kinds.size - 1));   /* different things multiply, not the same one again */ c.left = Math.max(.9, CHAIN.wait - .09 * c.count); c.fresh = 0; if (c.count >= CHAIN.long) this.bank(); }
  bank(times = this.chain.times) { const c = this.chain; if (!c.count) return; const won = Math.round(c.base * times / 10) * 10; this.total += won; this.best = Math.max(this.best, won); this.last = {won, base: c.base, times, names: [...c.names]}; c.won = won; c.count = 0; c.base = 0; c.times = 1; c.left = 0; }
  update(dt, news, r) {
    this.t += dt; const c = this.chain, table = POINTS[this.kind]; c.fresh += dt;
    for (const n of news) {
      if (n.what === 'style' && n.slide) { if (this.slide) this.slide.id = n.name; }
      else if (n.what === 'style') { if (n.lip) this.lip = n; else if (this.kind === 'wave' && !r.air) this.add(n.name, table[n.name] ?? 100, n.label ?? nameOf('surf', n.name)); else this.air.push(n); }
      else if (n.what === 'slide') { this.slide = {id: n.name, kind: n.kind, t: 0, p: 0}; this.land(n.air ?? 0, 0, false, r); this.add('on ' + n.kind, EDGE[n.kind] ?? 80, n.label ?? slideName(this.kind, n.name)); }
      else if (n.what === 'slide off') this.slide = null;
      else if (n.what === 'land' && !n.edge) this.land(n.air ?? 0, n.spin ?? 0, n.inStep, r, n.own);
      else if (n.what === 'cut') this.air.pop();
      else if (n.what === 'hollow') this.add('hollow', 200, 'Inside the wave'); else if (n.what === 'stumble') { this.air.length = 0; this.slide = null; this.bank(1); }
      else if (n.what === 'end' || n.what === 'log') this.bank(); }
    // what lasts: a slide by the second, the hollow wave, the hand in its wall, a carve held at speed, two wheels
    if (this.slide && r.mode === 'slide') { const q = this.slide; q.t += dt; q.p += dt * (EACH[q.id] ?? 130); if (q.p >= 10) { c.base += Math.floor(q.p / 10) * 10; q.p %= 10; } c.left = CHAIN.wait; }
    else if (r.air && this.air.length) c.left = Math.max(c.left, CHAIN.wait * .5);
    if (r.hollow > 0) { this.hole = (this.hole ?? 0) + dt * 220; if (this.hole >= 10) { c.base += Math.floor(this.hole / 10) * 10; this.hole %= 10; } c.left = CHAIN.wait; if (!c.count) c.count = 1; }
    const hard = !r.air && r.mode !== 'slide' ? this.kind === 'wave' ? clamp(Math.abs(r.turn ?? 0) * (r.v ?? 0) / 16, 0, 1.4) : clamp(Math.abs(r.drift ?? 0) * 1.2, 0, 1) * clamp((r.v - 6) / 8, 0, 1.4) : 0; if (hard > .25) { this.carve += dt * 26 * hard; if (this.carve >= 10) { this.carve -= 10; if (c.count) { c.base += 10; c.left = Math.max(c.left, .8); } else this.total += 10; } }
    if (r.manual > .5 && c.count) c.left = Math.max(c.left, 1.2);
    if (c.count && !r.air && r.mode !== 'slide' && !(r.hollow > 0) && (c.left -= dt) <= 0) this.bank();
  }
  /** back on the ground, or on an edge: what was done in the air counts now, the longer it flew and the better it met the ground the more */
  land(air, spin, inStep, r, own = true) {
    const table = POINTS[this.kind], high = clamp((air - .35) / .75, 0, 2.2), k = (1 + .45 * high) * (inStep ? 1.25 : 1); for (const n of this.air) this.add(n.name, (table[n.name] ?? 100) * k, n.label ?? n.name); const half = Math.round(Math.abs(spin) / 180); if (half && !this.air.some(n => /mctwist|spin|truck|around|alley|rodeo/.test(n.name))) this.add('turn ' + half, 90 * half ** 1.25 * k, half * 180 + ''); if (inStep && own) this.add('in step', 90 * (1 + .5 * high), '', false); if (!this.air.length && !half && own && air > .4) this.add('jump', 40 + 110 * high, '', false); this.air.length = 0; }
  end() { this.bank(); return this.total; }
}
/** the best five of a ride. list: [{v, date, who, sky}], best first. Returns the place of the new one (0 = best), or -1 */
export function enter(list, row, most = 5) { let i = list.findIndex(q => row.v > q.v); if (i < 0) i = list.length; if (i >= most || !row.v) return -1; list.splice(i, 0, row); list.length = Math.min(list.length, most); return i; }
void TRICKS; void SLIDES;
