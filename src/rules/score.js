// POINTS, for whoever wants them (asked for on December 26: "little things from jumping and carving get some points, but the more difficult the trick, the more points gained"). Nothing here touches the ride: it only listens to its news.
//   const score = new Score('board' | 'bike' | 'wave')     every step or picture: score.update(dt, news, ride)     score.total, score.shown -> {base, times} of what is not won yet or null, score.last -> the last chain {won, times, names, at}, score.end() -> the final number
// A chain lives while something carries the rider: the air, an edge, the lip of the wave, the hollow wave. The whole is multiplied by the number of different things in it: two tricks in one jump count double, a trick onto a rail and another one off it three times. Back on plain ground or plain water it is won, and the next jump begins anew.
// December 31: "The more complicated or longer the trick takes to do, the more points you get, but you need to actually do the trick to get the points". So a trick counts when it is done (the news 'did' from tricks.js), not when its button goes down; the longer and harder ones bring more for every second they take; and a grab brings more the longer it is held.
// (Asked for on December 26, too: "landing one trick doesn't combo with a second trick unless you are landing into a trick like a rail slide".) The same trick again and again is worth less, until ten others have passed. A stumble ends the chain, but takes nothing away except the multiplying.
import {TRICKS, SLIDES, nameOf, slideName} from './tricks.js';
import {clamp} from './feel.js';
/** how hard it is, and how long it takes. What is not in here counts 100 */
export const POINTS = {
  board: {flip: 200, heel: 220, hard: 360, double: 500, shove: 170, bigshove: 360, impossible: 420, tre: 520, grab: 160, melon: 170, nosegrab: 190, stale: 230, method: 320, airwalk: 400, mctwist: 1200, backflip: 1100},
  bike: {bars: 220, tailwhip: 500, xup: 170, truck: 900, wings: 280, onehand: 150, cancan: 260, superman: 520, flat: 190, whip: 60, turndown: 260, lookback: 230, nofoot: 300, backflip: 1100, spin: 620, frontflip: 1250},
  wave: {snap: 220, cutback: 480, floater: 300, tail: 340, soul: 140, layback: 320, nose: 280, coffin: 400, s360: 440, hand: 180, air: 120, around: 360, alley: 440, slob: 190, stale: 250, method: 340, superman: 600, shove: 230, rodeo: 1200, backflip: 1100}};
/** a grab that is held on brings nearly as much for every further second as for its first moments */
const HOLD = .85, LONG = Object.fromEntries(Object.entries({board: TRICKS.board, bike: TRICKS.bike, wave: [...TRICKS.wave, ...TRICKS.air]}).map(([k, l]) => [k, Object.fromEntries(l.map(t => [t.id, t.long]))]));
/** a slide: points when it begins by what is under the wheels, and points for every second by how one does it */
const EDGE = {curb: 60, planter: 110, wall: 110, pole: 130, log: 130, bench: 140, rail: 150, car: 260}, EACH = {fifty: 130, nose: 160, board: 150, tail: 170, smith: 190, crook: 210, lip: 190, blunt: 230, ride: 150, front: 220, ring: 200, rear: 190};
export const CHAIN = {step: 1, most: 8, again: .72, least: .15, lately: 10, soon: .12, wave: .9};
const mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1);
export class Score {
  constructor(kind) { this.kind = kind; this.reset(); }
  reset() { this.total = 0; this.best = 0; this.lately = []; this.air = []; this.runs = ''; this.t = 0; this.carve = 0; this.slide = null; this.loose = 9; this.grace = CHAIN.soon; this.chain = {names: [], kinds: new Set(), base: 0, count: 0, times: 1}; this.last = null; this.whole = false; this.view = {base: 0, times: 1}; return this; }
  get live() { return this.chain.count > 0 || this.air.length > 0; }
  /** the same thing again is worth less, as long as it is among the last ten */
  worth(id, points) { let n = 0; for (const q of this.lately) if (q === id) n++; return Math.round(points * Math.max(CHAIN.least, CHAIN.again ** n) / 10) * 10; }
  /** one more thing in the chain. counts = false: a small extra (a plain jump, the right moment), it adds but does not multiply */
  add(id, points, name = '', counts = true, kind = id) {
    const c = this.chain, p = this.worth(id, points); if (!p) return; if (!c.count) { c.names.length = 0; c.kinds.clear(); c.base = 0; c.times = 1; } this.lately.push(id); if (this.lately.length > CHAIN.lately) this.lately.shift();
    c.base += !counts && c.count ? Math.round(p * .5 / 10) * 10 : p; c.count++; if (!counts) return; if (name && c.names.at(-1) !== name) { c.names.push(name); if (c.names.length > 5) c.names.shift(); } c.kinds.add(kind); c.times = this.timesFor(c.kinds.size); }
  timesFor(n) { return Math.min(CHAIN.most, 1 + CHAIN.step * Math.max(0, n - 1)); }
  /** the chain is over: it is won */
  bank(times = this.chain.times) { const c = this.chain; if (!c.count) return; const won = Math.round(c.base * times / 10) * 10; this.total += won; this.best = Math.max(this.best, won); this.last = {won, base: c.base, times, names: [...c.names], at: this.t}; c.count = 0; c.base = 0; c.times = 1; c.kinds.clear(); }
  /** what is still in the air or on the edge right now: {base, times}, or null. The tricks of this jump are in it before it lands */
  get shown() { const c = this.chain, v = this.view; if (!this.live) return null; v.base = c.base; let n = c.kinds.size; const k = this.high(this.airT ?? 0), seen = this.seen ??= new Set(); seen.clear(); for (const q of this.air) { v.base += this.worth(q.name, this.worthOf(q) * k); if (q.name !== 'whip' && !c.kinds.has(q.name) && !seen.has(q.name)) { seen.add(q.name); n++; } } v.times = this.timesFor(n); return v; }
  /** what a trick that is done brings by itself */
  worthOf(n) { return (POINTS[this.kind][n.name] ?? 100) * (1 + HOLD * Math.min(n.kept ?? 0, 1.5) / (LONG[this.kind][n.name] ?? 1)); }
  /** the higher the jump, the more: a hop counts 1.1 times, a big loaded one from the flat 1.8 times */
  high(air) { return .8 + .85 * clamp((air - .35) / .75, 0, 2.2); }
  update(dt, news, r) {
    this.t += dt; const c = this.chain, wave = this.kind === 'wave', lip = wave && r.part === 'wave' && r.during === 'slide'; if (r.air) this.airT = r.airT ?? 0;
    for (const n of news) {
      if (n.what === 'style' && n.slide) { if (this.slide) this.slide.id = n.name; }
      else if (n.what === 'style' && n.lip) this.lip = n; else if (n.what === 'style' && !/^(whip|hand)$/.test(n.name)) this.runs = n.name;   // it has begun: nothing yet
      else if (n.what === 'did' || n.what === 'style') {   // it is done. A turn on the face stands alone, unless it follows straight out of the hollow or off the lip. Close to the break it counts more than far out on the shoulder
        this.runs = ''; if (wave && !r.air) { if (!(r.hollow > 0) && !lip && this.loose > this.grace * .5) this.bank(); this.add(n.name, this.worthOf(n) * (r.hollow > 0 ? 1.2 : mix(1.3, .7, ((r.p ?? 5) - 2) / 9)), n.label ?? nameOf('surf', n.name), true, r.hollow > 0 ? 'inside' : n.name); } else this.air.push(n); }   // (whatever is done inside the hollow wave counts as one more thing, all together)
      else if (n.what === 'slide') { this.slide = {id: n.name, kind: n.kind, t: 0, p: 0}; this.land(n.air ?? 0, 0, false, r); this.add('on ' + n.kind, EDGE[n.kind] ?? 80, n.label ?? slideName(this.kind, n.name)); }
      else if (n.what === 'slide off') this.slide = null;
      else if (n.what === 'rise' && wave && !(this.grace === CHAIN.wave && this.loose < CHAIN.wave)) this.bank();   // up from the face: what was turned there is won, the jump begins anew. Off the lip or out of the hollow it goes on
      else if (n.what === 'land' && !n.edge) { this.land(n.air ?? 0, n.spin ?? 0, n.inStep, r, n.own); if (!(r.mode === 'slide')) this.bank(); }   // on plain ground, or on the water: that was it
      else if (n.what === 'cut') this.runs = '';   // not done: it does not count
      else if (n.what === 'hollow') this.add('hollow', 200, 'Inside the wave'); else if (n.what === 'stumble') { this.air.length = 0; this.slide = null; this.bank(1); }
      else if (n.what === 'end' || n.what === 'log') this.bank(); }
    // what lasts: a slide by the second, along the lip too, the hollow wave, a carve held at speed
    if (this.slide && r.mode === 'slide') { const q = this.slide; q.t += dt; q.p += dt * (EACH[q.id] ?? 130); if (q.p >= 10) { c.base += Math.floor(q.p / 10) * 10; q.p %= 10; } }
    if (r.hollow > 0 || lip) { this.hole = (this.hole ?? 0) + dt * 160; if (this.hole >= 10) { c.base += Math.floor(this.hole / 10) * 10; this.hole %= 10; } if (!c.count) c.count = 1; }
    const hard = !r.air && r.mode !== 'slide' ? wave ? clamp(Math.abs(r.turn ?? 0) * (r.v ?? 0) / 16, 0, 1.4) : clamp(Math.abs(r.drift ?? 0) * 1.2, 0, 1) * clamp((r.v - 6) / 8, 0, 1.4) : 0; if (hard > .25) { this.carve += dt * 26 * hard; if (this.carve >= 10) { this.carve -= 10; this.total += 10; } }
    // does something still carry the rider? In the air, on an edge, in the hollow, on the lip, and from there straight up again
    const turn = wave && !r.air && r.trick && r.style >= 0 && r.style < 1; if (r.air || r.mode === 'slide' || r.hollow > 0 || lip || this.loose < CHAIN.wave && wave && r.w?.up > 0 && c.count) { this.loose = 0; this.grace = r.hollow > 0 || lip ? CHAIN.wave : r.air ? CHAIN.soon : this.grace; } else { this.loose += dt; if (c.count && !turn && this.loose > this.grace) this.bank(); }
  }
  /** back on the ground, or on an edge: what was done in the air counts now, the longer it flew and the better it met the ground the more */
  land(air, spin, inStep, r, own = true) {
    const high = clamp((air - .35) / .75, 0, 2.2), k = this.high(air) * (inStep ? 1.25 : 1); for (const n of this.air) this.add(n.name, this.worthOf(n) * k, n.label ?? n.name, n.name !== 'whip'); this.runs = ''; const half = Math.round(Math.abs(spin) / 180); if (half && !this.air.some(n => /mctwist|spin|truck|around|alley|rodeo/.test(n.name))) this.add('turn ' + half, 90 * half ** 1.25 * k, half * 180 + '', half > 1);   /* a half turn comes by itself when somebody steers in the air: points, but no multiplying */ if (inStep && own) this.add('in step', 90 * (1 + .5 * high), '', false); if (!this.air.length && !half && own && air > .4) this.add('jump', 40 + 110 * high, '', false); this.air.length = 0; }
  end() { this.bank(); return this.total; }
}
/** the best five of a ride. list: [{v, date, who, sky}], best first. Returns the place of the new one (0 = best), or -1 */
export function enter(list, row, most = 5) { let i = list.findIndex(q => row.v > q.v); if (i < 0) i = list.length; if (i >= most || !row.v) return -1; list.splice(i, 0, row); list.length = Math.min(list.length, most); return i; }
void SLIDES;
