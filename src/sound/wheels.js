// WHAT THE RIDER DOES: wheels, wood, tires, chain, water under a board, and every knock that belongs to the rider. It follows the speed at once.
// The rules are those of the real thing: a wheel that turns faster shifts its noise up, while wood and iron ring where they always ring. In the air the wheels are silent, and that silence gives the landing its weight.
import {Dial, Loop, Voices, clamp, ss, glide} from './mix.js';
import {northOf, rnd} from '../shared/frame.js';
import {SEA} from '../sea/shape.js';
// WHAT ONE SLIDES ON (rules/lines.js: kind), each with a voice of its own, mixed from five ways to rub: stone, iron, wood, sheet metal (each: how loud, how high) and loose grit. Then the joints: one every so many meters, how loud, how dull; and the first touch: sound, loud, pitch, dullness, and a second one
const SLIDES = {
  curb: [.180, 1.08, .055, 1.32, 0, 1, 0, 1, .036, 0, 0, 0, 'clack', .36, .98, 20000],                                        // granite: bright, and the axles ring along
  wall: [.200, .74, 0, 1, 0, 1, 0, 1, .045, .92, .070, 2400, 'clack', .36, .80, 6000],                                        // a garden wall: rough, joint after joint
  planter: [.185, .92, .010, 1, .012, 1, 0, 1, .036, 1.7, .060, 2600, 'clack', .34, .88, 8000],
  rail: [0, 1, .180, 1, 0, 1, 0, 1, .012, 0, 0, 0, 'clack', .30, 1.06, 20000, 'tin', .12, .80],                               // a steel tube
  pole: [0, 1, 0, 1, .205, 1.85, 0, 1, .006, 2.6, .050, 1800, 'clack', .32, .95, 5200],                                       // a thin wooden rail: it sings a little
  bench: [0, 1, .058, .66, .130, 1.36, 0, 1, .018, .46, .075, 3400, 'clack', .32, .90, 5200, 'slap', .12, .85],               // slats, screwed onto iron feet
  log: [.020, .36, 0, 1, .200, .50, 0, 1, 0, 0, 0, 0, 'clack', .36, .66, 2000, 'slap', .10, .55],                             // a whole trunk: dull and heavy
  car: [0, 1, .092, .90, 0, 1, .225, .96, 0, 0, 0, 0, 'land', .34, .80, 20000, 'slap', .24, .55]};                              // it booms and rattles
const edgeOf = w => SLIDES[w.kind] ?? (w.high > .3 ? SLIDES.rail : SLIDES.curb), WOODEN = {pole: 1, bench: 1, log: 1, car: .5};
const BELLY = {board: 1, lip: 1, nose: .7, tail: .7, blunt: .8};                                                               // here the wood of the deck lies on the edge and not the iron of the axles: softer, less ring
const AFTER = [[.09, 'step', .21], [.29, 'step', .19], [.32, 'slap', .10], [.49, 'step', .17], [.95, 'catch', .22]];
const LAY = {street: [[.47, 'catch', .10, .95, 20000], [2.07, 'clack', .08, .8, 1700]], park: [[1.13, 'bump', .15, .85, 2600], [1.24, 'bump', .06, 1.05, 2600]], sea: [[2.13, 'shuff', .12, .78, 2800]]};                 // seconds from the last meter of the ride (above 1.5: from the end of the walk), sound, loud, pitch, dullness
// at a sprint wheels get louder and higher more slowly than they turn: past 12 m/s the pitch would become a whine that no wheel makes
const paceOf = v => v < 12 ? v / 8 : 1.5 + (v - 12) * .052, whirls = name => /^(backflip|frontflip|spin|mctwist|truck|around|alley|rodeo)$/.test(name);   // tricks in which the whole body turns: a deeper rush of cloth and air
// a break on the log, second by second as src/rider/treats.js moves the hands: when, what, how loud, pitch, dullness, which version (breath: 0 in, 1 out)
// Measured in the game beside the sea: each of them stands about 3 to 20 dB out of the surf in its best octave (can, flint and foil most), and none is as loud as the surf as a whole (tools/checks/sound.mjs log)
const BREAK = {drink: [[.98, 'can', .17], [2.64, 'gulp', .15], [3.09, 'gulp', .13, .94], [4.62, 'breath', .15, 1.12, 4800, 1], [6.50, 'slap', .28, .62, 1700]],
  smoke: [[2.42, 'flint', .13], [3.02, 'glow', .050, 1.25], [3.98, 'breath', .13, 1.25, 3600, 1], [7.02, 'glow', .075], [8.98, 'breath', .14, .94, 4000, 1], [12.10, 'glow', .060, 1.1], [12.90, 'breath', .12, 1.2, 3600, 1], [14.42, 'tin', .13, 1.06], [15.36, 'brush', .18, 1.5, 4200], [16.14, 'tin', .14, .94]],
  snack: [[1.00, 'foil', .055, .9], [1.92, 'foil', .085], [2.54, 'foil', .095, 1.05], [3.94, 'bite', .20], [7.49, 'bite', .20, .95], [9.52, 'foil', .055, .9], [10.17, 'brush', .135, 1.25, 6000], [10.41, 'brush', .13, 1.35, 6000]]};
const {abs, floor, min, max, random, sin} = Math, BLACK = [[4767, 4956], [5145, 5334]], RAILS = [-2.62, -1.18, 1.18, 2.62], JUDAH = 207.3, near = (a, b) => a + (b - a) * random();
// edges on the way, built once for a course: meter, how hard, kind (0 a crack or a seam in the road, 1 paint, 2 a root or the edge of another ground, 3 dry leaves)
function edges(c) {
  const E = []; if (c.kind === 'board') {
    for (let s = 60; s < c.n - 140; s += 7) { const h = rnd(floor(s) * 13 + 5); if (h < .42 && !c.stairs[floor(s)]) E.push([s + 7 * rnd(floor(s) * 13 + 6), .25 + .75 * rnd(floor(s) * 13 + 7) ** 2, 0]); }                  // cracks: always the same ones
    for (let a = 11.8 - 1606.84; a < 940; a += 23.63) E.push([a + 4389, .55, 0]);                                                                                                                                 // seams of tar across Kirkham
    for (const q of c.cross) if (/Avenue|Boulevard/.test(q.street) && q.at_m > 2800) { const w = /Sunset/.test(q.street) ? 11 : /19th/.test(q.street) ? 10.4 : 6.1; for (const e of [w + 1.1, w + 3.4]) for (const k of [-1, 1]) E.push([q.at_m + k * e, .5, 1]); }
    for (const l of c.lips) if (!l.big) E.push([l.at - .8, .5, 0], [l.at + .5, .6, 0]);
  } else { const what = c.what; for (let s = 5; s < c.n - 90; s += 9) { const i = floor(s), h = rnd(i * 17 + 3), g = what[i]; if (g === 'dirt' || g === 'chips') { if (h < .5) E.push([s + 9 * rnd(i * 17 + 4), .25 + .75 * rnd(i * 17 + 5) ** 2, 2]); else if (h > .72) E.push([s + 9 * rnd(i * 17 + 6), .3 + .7 * rnd(i * 17 + 7), 3]); } } for (let i = 1; i < c.n; i++) if (what[i] !== what[i - 1]) E.push([i, .6, 2]); }
  E.sort((a, b) => a[0] - b[0]); return {n: E.length, at: Float32Array.from(E, e => e[0]), hard: Float32Array.from(E, e => e[1]), kind: Uint8Array.from(E, e => e[2])};
}
export class Wheels {
  constructor(desk) {
    const d = this.desk = desk; this.place = ''; this.knocks = new Voices(d, 18, d.ride); this.below = new Voices(d, 3, d.low); this.ear = {y: 99}; this.edges = new Map(); this.E = null; this.next = [0, 0]; this.slab = [0, 0]; this.side = [0, 0, 0, 0]; this.out = [0, 0]; this.s0 = this.v0 = this.t = this.sunk = this.boost = this.style = this.push = this.steps = this.lap = this.work = this.slow = this.deep = this.sigh = 0; this.walk = -1; this.pan = 0; this.arm = .4; this.gone = .7; this.foot = 1; this.up = this.pt = this.told = 0; this.sits = false; this.inhale = true; this.treat = ''; this.treatT = 0; this.close = 1; this.flies = 0; this.rested = 0; this.rubbed = 0;
    // the deck: everything that rolls goes through the same wood, or the same frame, then through the air to the ear
    this.air = d.filter('lowpass', 5000, .55, 0, this.tap = d.gain(0, d.ride)); const b = d.filter('peaking', 395, 1.4, 3, this.air); this.deck = d.filter('peaking', 156, 1.2, 3.5, b); this.on = new Dial(d, this.tap.gain, 0, .012); this.clear = new Dial(d, this.air.frequency, 5000, .06, .03);
    // the free hub rings in its own metal
    const far = d.filter('lowpass', 6200, .6, 0, d.ride), hub = d.filter('peaking', 4100, 2.2, 6, far); this.hub = d.filter('bandpass', 2700, .8, 0, hub); this.lean = d.pan(0, d.ride); this.leanD = new Dial(d, this.lean.pan, 0, .08, 0, .01);
    const L = (name, to, tau) => new Loop(d, name, to, tau), D = this.deck; this.L = {
      street: {hum: L('hum', D), rough: L('rough', D), grit: L('grit', D), silk: L('silk', D), stairs: L('stairs', D), sand: L('sand', D, .1), scrape: L('scrape', this.lean, .05), curb: L('curb', this.lean, .012), iron: L('iron', this.lean, .012), wood: L('wood', this.lean, .012), roof: L('roof', this.lean, .012)},
      park: {dirt: L('dirt', D, .06), gravel: L('gravel', D, .06), chips: L('chips', D, .06), knob: L('knob', D, .06), boards: L('boards', D, .04), stairs: L('stairs', D, .04), sand: L('sand', D, .08), ticks: L('ticks', this.hub, .03), chain: L('chain', d.ride, .05), brake: L('brake', d.ride, .06), scrape: L('scrape', this.lean, .02), curb: L('curb', this.lean, .012), iron: L('iron', this.lean, .012), wood: L('wood', this.lean, .012), roof: L('roof', this.lean, .012)},
      sea: {rush: L('rush', this.skin = d.filter('peaking', 270, 1, 2.5, this.air), .06), foam: L('foam', this.lean, .12), trail: L('rush', this.wall = d.pan(.45, d.ride), .15), tube: L('tube', d.ride, .2), under: L('under', d.low, .08)},
    };
  }
  enter(place) { if (place === this.place) return; for (const l of Object.values(this.L[this.place] ?? {})) l.rest(); this.desk.under.to(20000, .2); this.desk.wide.to(1, .2); this.desk.bandAt.to(1, .2); this.deep = 0; this.place = place; for (const l of Object.values(this.L[place] ?? {})) l.run(); this.s0 = -99; }
  still() { this.on.to(0, .03); const L = this.L[this.place]; for (const k in L) L[k].level.to(0, .03); }
  // a knock of one axle (or one wheel) that comes in so many seconds
  tap2(name, loud, away, rate = 1, dull = 20000) { this.knocks.play(name, loud, this.desk.now + max(0, away), rate, this.pan, dull); }

  update(dt, w) {
    const r = w.ride, S = w.S; if (!r || !S) return; if (w.place !== this.place) this.enter(w.place); if (!this.L[this.place]) return; const s = S.s ?? r.s, jump = abs(s - this.s0) > 12;  this.sunk = glide(this.sunk, r.sink ? 1 : 0, .07, dt); this.boost *= Math.exp(-dt / .11); this.t += dt;
    if (jump) { let E = this.edges.get(w.course); if (!E && w.course && this.place !== 'sea') this.edges.set(w.course, E = edges(w.course)); this.E = E; if (E) for (let k = 0; k < 2; k++) { let i = 0; while (i < E.n && E.at[i] < s) i++; this.next[k] = i; } this.v0 = r.v; this.slow = 0; }
    if (dt > 1e-4) { this.slow = glide(this.slow, clamp((this.v0 - r.v) / dt, -9, 9), .06, dt); this.v0 = r.v; }
    if (this.place === 'street') this.board(dt, w, r, S, s, jump); else if (this.place === 'park') this.bike(dt, w, r, S, s, jump); else this.water(dt, w, r); this.s0 = s;
    const q = w.body?.treating; if (q) { const L = BREAK[q.what]; if (q.what !== this.treat) { this.treat = q.what; this.treatT = 0; this.leaps = q.leaps; } if (q.leaps !== this.leaps || q.t < this.treatT) { this.leaps = q.leaps; this.treatT = q.t; }   /* something else was wanted: it goes on at another moment */ if (L) for (const [at, name, loud, rate = 1, dull = 20000, which = -1] of L) if (this.treatT < at && q.t >= at) this.knocks.play(name, loud * this.close, 0, rate * near(.97, 1.03), this.pan, dull, which); this.treatT = q.t; } else this.treat = '';
  }

  /* ---------- the skateboard ---------- */
  board(dt, w, r, S, s, jump) {
    const L = this.L.street, c = w.course, v = r.v, d = r.d, i = clamp(floor(s), 0, c.n - 1), half = c.half[i], stairs = c.stairs[i], paved = s >= 2782, sinks = this.sunk, pace = paceOf(v), onRoad = !r.air && r.mode !== 'slide' && r.mode !== 'stumble', rolls = onRoad ? ss(.05, 1.1, v) : 0;
    for (let i = 0; i < w.news.length; i++) this.boardNews(w.news[i], r, w);
    // what is under the wheels, as shares: worn asphalt, the new black, concrete, sand from the beach, steps
    const dune = s > 6167 ? 1 : 0, walk = !stairs && !dune && abs(d) > half + .12 ? 1 : 0, black = !walk && (s > BLACK[0][0] && s < BLACK[0][1] || s > BLACK[1][0] && s < BLACK[1][1]) ? 1 : 0, worn = stairs || dune ? 0 : 1 - walk - black, sand = dune ? 1 : ss(5790, 6130, s) * .55, wood = 1 - .11 * sinks;
    this.on.to(rolls * max(.02, pace) ** 1.1 * .103 * (1 + 1.1 * this.boost) * (1 + .15 * sinks), rolls ? .010 : .004); this.clear.to((2300 + 340 * v) * (1 - .22 * sinks) * (dune ? .6 : 1));
    L.hum.to(worn * .34 + black * .72 + walk * .42, pace * wood); L.rough.to((worn + black * .26 + walk * .24) * (1 - .35 * sand), max(.1, pace) ** .85 * wood); L.grit.to(worn * .40 + black * .10 + walk * .15 + sand * .25, max(.2, pace) ** .6); L.silk.to(worn * .16 + black * .60 + walk * .95, max(.15, pace) ** .8 * (walk ? 1.18 : 1) * wood); L.stairs.to(stairs ? 1.25 * min(1, (4.96 / max(1, v)) ** .65) : 0, v / 4.96); L.sand.to(sand * (dune ? 1.5 : .8), .7 + .3 * min(1.5, pace));
    // leaning hard, the wheels slip a little to the outside; slowing down, a shoe drags
    const drags = onRoad && !stairs && v > .6 ? ss(1.7, 4, this.slow + 9.8 * min(0, c.way.sin[i])) : 0, pull = onRoad && !stairs ? ss(3.4, 8.5, abs(r.turn) * v) : 0; const slip = max(pull, drags) * .034 * min(1.4, pace); if (r.mode !== 'slide') L.scrape.to(slip, .8 + .3 * pace); let side = -Math.sign(r.turn) * .15 * pull;
    // a curb, a wall, a rail, a bench, a log, the roof of a car
    const hard = r.mode === 'slide' ? r.goal?.w : null; if (hard) side = .22 * Math.sign(r.d); this.rubs(L, hard, dt, v, pace, hard ? BELLY[r.slideName] ?? 0 : 0, 1, side); this.leanD.to(this.pan + side);
    if (jump) { this.slab[0] = this.slab[1] = NaN; this.out[0] = this.out[1] = NaN; this.side.fill(NaN); this.style = r.style; this.push = -1; return; }
    // front and rear axle, 42 centimeters apart: every edge is heard twice, at its exact moment
    if (onRoad && v > .8) { const soon = dt * 1.3 + .004, E = this.E, f = min(1.5, pace ** .7); for (let k = 0; k < 2; k++) { const x = s + (k ? -.21 : .21), to = x + v * soon; while (this.next[k] < E.n && E.at[this.next[k]] < to) { const j = this.next[k]++; if (E.at[j] < x - 1 || walk || stairs || dune) continue; const g = E.hard[j]; E.kind[j] ? this.tap2('clack', .045 * g * f, (E.at[j] - x) / v, 1.12, 2600) : this.tap2('clack', (black ? .5 : 1) * .11 * g * f, (E.at[j] - x) / v, .94 + .1 * g); }
        const q = floor((to - 4389) / 1.5); if (q !== this.slab[k]) { if (walk && paved && q === this.slab[k] + 1) this.tap2('clack', .10 * f * near(.75, 1.1), (q * 1.5 + 4389 - x) / v, 1.04); this.slab[k] = q; }                             // the joints of the sidewalk
        const o = abs(d) > half ? 1 : 0; if (o !== this.out[k] && (!k || o === this.out[0])) { if (this.out[k] === this.out[k] && !stairs) this.tap2('clack', .21 * f, k ? .42 / v : 0, .9); this.out[k] = o; } }                                    // up a driveway, down a curb
      if (paved && s > 5480) { const n = northOf(S.x, S.z) - JUDAH, fwd = sin(S.th ?? 0); for (let k = 0; k < 4; k++) { const o = n > RAILS[k] ? 1 : 0; if (o !== this.side[k]) { if (this.side[k] === this.side[k]) { this.tap2('clack', .30 * f, 0, .86); this.tap2('clack', .26 * f, .42 / max(2, v) , .88); } this.side[k] = o; } } } }                         // over the rails of the N
    else if (r.air) for (let k = 0; k < 2; k++) while (this.next[k] < this.E.n && this.E.at[this.next[k]] < s) this.next[k]++;
    // a foot pushes: the picture says when it is on the road
    const p = w.body?.s?.push ?? -1; if (p >= .44 && this.push < .44 && this.push >= 0) this.knocks.play('push', dune ? .07 : .15, 0, near(.95, 1.06) * (dune ? .8 : 1), this.pan + .06, dune ? 1300 : 20000); this.push = p;
    // the feet are back on the board
    if (r.air && this.style >= 0 && this.style < 1 && r.style >= 1) this.knocks.play('catch', .20, 0, near(.95, 1.06), this.pan); this.style = r.style;
    this.last(r, w);
    // after a stumble: three running steps, the board into the hand, and on again
    if (r.mode === 'stumble') while (this.steps < AFTER.length && r.stopT >= AFTER[this.steps][0]) { const [, name, g] = AFTER[this.steps++]; this.knocks.play(name, g, 0, near(.94, 1.06), this.pan); } else this.steps = 0;
  }
  // the edge under the axles (belly: 1 = under the deck). k: how much of it
  rubs(L, w, dt, v, pace, belly, k, side) {
    if (!w || k <= 0) { L.curb.level.to(0); L.iron.level.to(0); L.wood.level.to(0); L.roof.level.to(0); if (this.place === 'park') L.scrape.level.to(0); this.rubbed = 0; return; } const q = edgeOf(w), rub = k * (.55 + .45 * min(1.4, pace)), high = (.82 + .2 * pace) * (1 - .10 * belly);
    L.curb.to(q[0] * rub * (1 - .18 * belly), high * q[1]); L.iron.to(q[2] * rub * (1 - .45 * belly), high * q[3]); L.wood.to((q[4] + .030 * belly) * rub, high * q[5]); L.roof.to(q[6] * rub, high * q[7]); L.scrape.to(q[8] * rub, high);
    if (q[9] && (this.rubbed += v * dt) > q[9]) { this.rubbed -= q[9]; this.knocks.play('clack', q[10] * near(.55, 1.15) * min(1.3, .4 + .6 * pace) * k, 0, near(.78, .98), this.pan + side, q[11]); }
  }
  touch(w, n, p, k = 1) { const q = w ? edgeOf(w) : SLIDES[n.kind] ?? SLIDES.curb, u = near(.965, 1.035); this.knocks.play(q[12], q[13] * k, 0, q[14] * u, p, q[15]); if (q[16]) this.knocks.play(q[16], q[17] * k, 0, q[18] * u, p, q[16] === 'slap' ? 1300 : 9000); }
  boardNews(n, r, w) {
    const K = this.knocks, p = this.pan, u = near(.965, 1.035), o = w.course.stairs[floor(clamp(r.s, 0, w.course.n - 1))];
    if (n.what === 'rise') K.play('pop', (n.inStep ? .42 : .34) * clamp(.75 + .05 * (n.vy ?? 3), .8, 1.08), 0, u, p); else if (n.what === 'hop') K.play('clack', .17, 0, .9 * u, p);
    else if (n.what === 'land') { const h = clamp(n.hit ?? 3, 0, 9); K.play('land', clamp(.095 + .049 * h, .13, .49), 0, u, p); this.boost = clamp(h / 7, .2, 1); }
    else if (n.what === 'style') { if (n.slide) K.play('clack', .16, 0, 1.12 * u, p); else if (whirls(n.name)) K.play('brush', .11, 0, .82 * u, p); else K.play('brush', .055, 0, 1.7 * u, p); } else if (n.what === 'cut') K.play('clack', .24, this.desk.now + .03, .85, p);
    else if (n.what === 'roof') { K.play('land', .30, 0, 1.24 * u, p); K.play('slap', .20, 0, .62, p, 1500); }
    else if (n.what === 'slide') this.touch(r.goal?.w, n, p); else if (n.what === 'slide off') K.play('clack', n.hop ? .10 : .18, 0, 1.05 * u, p);
    else if (n.what === 'stumble') { K.play('clack', .36, 0, .84 * u, p); K.play('brush', .10, 0, .9, p); } else if (n.what === 'brush') n.thin ? K.play('slap', .22, 0, u, p + .4 * (n.side ?? 0)) : K.play('brush', .16, 0, u, p + .4 * (n.side ?? 0));
    else if (n.what === 'tow') K.play('slap', .13, 0, .85, p); else if (n.what === 'go' && !o) K.play('push', .13, 0, 1, p); else if (n.what === 'sit') K.play('step', .08, 0, .9, p);
  }

  /* ---------- the bike ---------- */
  bike(dt, w, r, S, s, jump) {
    // rough ground lifts the tires for a few hundredths of a second again and again: that is no flight, their noise goes on. A jump silences them at once (bikeNews: rise)
    for (let i = 0; i < w.news.length; i++) this.bikeNews(w.news[i], r); this.flies = r.air ? this.flies + dt : 0;
    const L = this.L.park, c = w.course, v = r.v, i = clamp(floor(s), 0, c.n - 1), g = c.what[i], pace = paceOf(v), up = this.flies > .09, rolls = up ? 0 : ss(.05, 1, v), sinks = up ? 0 : this.sunk, q = c.roller?.(s);
    // in the hollow between two rollers the bike is heavy, over the crest it is light: the ground breathes with the trail
    const edge = r.mode === 'slide' ? r.goal?.w : null, stone = edge ? 1 - (WOODEN[edge.kind] ?? 0) : 0, rubs = edge && r.slideName === 'ring' ? 1 : 0, off = edge ? .2 * Math.sign(r.d) : 0; this.rubs(L, edge, dt, v, pace, 0, edge ? rubs ? .92 : .16 : 0, off); this.leanD.to(this.pan + off);   // the chain ring scrapes; wheels on top just roll, on planks or on stone, and only a little of the edge itself is heard
    const heavy = q ? 1 + .34 * Math.cos(2 * Math.PI * (s - q.s) / q.gap) * min(1.2, pace) : 1, bridge = g === 'boards', m = c.id === 'east' ? -1 : c.there ? c.there(s) : s, wet = m > 1226 && m < 1264 ? ss(1226, 1230, m) * ss(1264, 1240, m) : 0;
    this.on.to(rolls * max(.02, pace) ** 1.15 * .118 * heavy * (1 + .9 * this.boost) * (1 + .18 * sinks), rolls ? .014 : .008); this.clear.to((2100 + 330 * v) * (1 - .15 * sinks));
    const turn = max(.12, pace) ** .8 * (1 - .06 * sinks); const soil = edge ? 0 : 1, part = rubs ? 0 : r.slideName === 'front' || r.slideName === 'rear' ? .6 : 1; L.dirt.to(soil * (g === 'dirt' ? 1 : g === 'chips' ? .25 : 0), turn); L.gravel.to(soil * (g === 'gravel' ? 1 : g === 'dirt' ? .10 : 0), turn); L.chips.to(soil * (g === 'chips' ? 1 : g === 'dirt' ? .16 : 0), turn); L.knob.to(edge ? stone * part * .92 : g === 'asphalt' ? .92 : 0, max(.1, pace)); L.boards.to(edge ? (1 - stone) * part * .8 : bridge ? 1 : 0, pace); L.stairs.to(g === 'steps' ? 1.1 : 0, .78 * v / 4.96); L.sand.to(soil * (g === 'sand' ? 1.1 : 0) + wet * .55, .7 + .35 * pace);
    // the legs work or rest: with the picture of the body when it is there, else by the same rule
    const p = w.body?.s?.power, works = p !== undefined ? p > .3 : !up && !r.sink && !q && c.way.sin[i] < .035 && v < c.pace[i] + .4 && v > 1; this.work = glide(this.work, works && !up ? 1 : 0, .05, dt);
    L.ticks.to(v > .6 ? (1 - this.work) * (up ? .055 : .070) * ss(.5, 3, v) : 0, v / 8.24); L.chain.to(this.work * .030 * min(1.3, pace), clamp(.55 + .45 * pace, .6, 1.35)); L.brake.to(!up && v > .7 ? ss(1.5, 4.2, this.slow + 9.8 * min(0, c.way.sin[i])) * .055 : 0, .6 + .4 * pace);
    this.last(r, w); if (jump) return;
    if (!up && v > .8) { const soon = dt * 1.3 + .004, E = this.E, f = min(1.5, pace ** .8); for (let k = 0; k < 2; k++) { const x = s + (k ? -.57 : .57), to = x + v * soon; while (this.next[k] < E.n && E.at[this.next[k]] < to) { const j = this.next[k]++; if (E.at[j] < x - 1) continue; const h = E.hard[j]; if (E.kind[j] === 3) { if (!k) this.tap2('leaf', .06 * h * f, (E.at[j] - x) / v, near(.85, 1.15), 5200); } else this.tap2('bump', (k ? .8 : 1) * .17 * h * f, (E.at[j] - x) / v, near(.93, 1.07)); } } } else if (up) for (let k = 0; k < 2; k++) while (this.next[k] < this.E.n && this.E.at[this.next[k]] < s) this.next[k]++;
  }
  bikeNews(n, r) {
    const K = this.knocks, p = this.pan, u = near(.95, 1.05); if (n.what === 'rise') { this.flies = 1; K.play('hop', n.inStep ? .36 : .29, 0, u, p); } else if (n.what === 'land') { const h = clamp(n.hit ?? 3, 0, 9), soft = n.back ? .75 : 1; K.play('thup', clamp(.11 + .050 * h, .13, .48) * soft, 0, u, p); this.boost = clamp(h / 5, .2, 1.2) * soft; }
    else if (n.what === 'slide') { K.play('bump', .30, 0, 1.1 * u, p); this.touch(r.goal?.w, n, p, .42); } else if (n.what === 'slide off') K.play('bump', .16, 0, .95 * u, p); else if (n.what === 'style') n.slide ? K.play('bump', .14, 0, 1.25 * u, p) : whirls(n.name) ? K.play('brush', .11, 0, .74 * u, p) : K.play('brush', .05, 0, 1.4 * u, p); else if (n.what === 'cut') K.play('bump', .2, this.desk.now + .03, .9, p); else if (n.what === 'sit') K.play('step', .09, 0, .9, p); else if (n.what === 'go') K.play('bump', .08, 0, 1.2, p);
  }

  /* ---------- the surfboard ---------- */
  // the parts of the ride (r.part): sand, wade, out, dive, quiet, wave, in, walk. The break itself is the world's (world.js: breaks)
  water(dt, w, r) {
    const L = this.L.sea, d = this.desk, K = this.knocks, m = r.mode, part = r.part, v = r.v ?? 0, hollow = r.hollow > 0 ? 1 : 0, rides = part === 'wave' && (m === 'wave' || m === 'stand'), rolls = part === 'in' && m !== 'off', deep = (part === 'dive' || r.fell) && this.ear.y < SEA + .12 ? 1 : 0, wet = r.air || deep ? 0 : 1;
    for (let i = 0; i < w.news.length; i++) this.waterNews(w.news[i]);
    // under the white water everything is far away, the band too: a deep rumble is left, and bubbles. Then the head comes out, water runs off, a breath
    if (deep !== this.deep) { this.deep = deep; if (deep) this.below.play('bubbles', .42, d.now + .1, near(.9, 1.1)); else { K.play('fan', .10, 0, .8, 0, 5200); K.play('breath', .10, d.now + .12, 1.15, 0, 7000, 0); } }
    d.under.to(deep ? 240 : 20000 - 11500 * hollow, deep ? .05 : .12); d.bandAt.to(deep ? .5 : 1, deep ? .06 : .15); d.wide.to(deep ? .8 : 1 - .62 * hollow, .2); L.under.to(deep * (.20 + .26 * (r.white ?? 0)), 1);
    // the board hisses over the face as fast as it goes; a hard turn throws water; one hand in the wall draws a thin line; inside there is only the round room
    const spray = rides && wet ? ss(7, 24, abs(r.turn ?? 0) * v) : 0; this.on.to(wet * (rides || rolls ? .046 + .19 * ss(1.5, 9, v) : m === 'paddle' ? .035 : part === 'quiet' ? .006 : 0) * (1 - .5 * hollow) * (1 + .8 * this.boost), .04); this.clear.to((1400 + 430 * v) * (1 - .55 * hollow)); L.rush.to(1, .70 + .05 * v);
    L.foam.to(deep ? 0 : rides ? (.010 + .085 * spray) * (1 - .8 * hollow) : rolls ? .10 * ss(1, 4, v) : m === 'off' || part === 'wade' && r.out() > 0 ? .022 : 0, .9 + .12 * spray); this.leanD.to(this.pan, .2); L.trail.to(wet * .05 * (r.hand ?? 0), 1.3); L.tube.to(deep ? 0 : hollow * .275, 1);
    // the arms: the drawn body counts how often they went round (at every whole number the left hand goes in, at every half the right one). Without a body it is one hand every .55 seconds
    const D = w.body?.s; if (m === 'paddle') { const was = floor(this.arm * 2); this.arm = D?.arms ?? this.arm + dt / 1.1; const is = floor(this.arm * 2); if (is !== was) K.play('stroke', near(.13, .18), 0, near(.92, 1.1), is % 2 ? .4 : -.4); } else this.arm = D?.arms ?? .4;
    // both feet land on the board, the back one first
    if (m === 'stand') { const was = this.up; this.up += dt; if (was < .31 && this.up >= .31) K.play('step', .10, 0, 1.05, this.pan, 1500); if (was < .36 && this.up >= .36) K.play('step', .13, 0, .95, this.pan, 1500); } else this.up = 0;
    // the feet, in the sand, in shallow water, and the other way round at the end: when a drawn foot comes down, without a body a step every meter. Off the board they come down one shortly after the other
    let foot = 0; const G = w.body?.tread; if (m !== 'off' && m !== 'walk') this.gone = .7; else if (G?.on) foot = this.lands(G); else if (m === 'off') { if (part === 'walk') { if (this.pt < .22 && r.pt >= .22) foot = 1; else if (this.pt < .32 && r.pt >= .32) foot = -1; } } else if ((this.gone += v * dt) > 1) { this.gone -= 1; foot = this.foot = -this.foot; } this.pt = r.pt;
    if (foot) { const o = r.out(), p = this.pan + .1 * foot; o > -.6 ? K.play('wade', near(.10, .14) * (.55 + .45 * ss(0, 4, o)), 0, near(1.02, 1.14) - .22 * ss(0, 7, o), p, 9000) : K.play('shuff', near(.10, .15), 0, near(.88, 1.1), p, o > -9 ? 2600 : 6000); }
    // small waves under a board that waits; and in the hollow one hears oneself breathe
    this.lap -= dt; if (this.lap < 0) { this.lap = near(.9, 3.2); if (part === 'quiet' && !deep || m === 'paddle') K.play('lap', near(.05, .12), 0, near(.75, 1.2), near(-.5, .5)); } if (hollow) { this.sigh += dt; if (this.sigh > 2.3) { this.sigh = 0; this.inhale = !this.inhale; K.play('breath', .055, 0, .95, 0, 5000, this.inhale ? 0 : 1); } }
    this.last(r, w);
  }
  waterNews(n) {
    const K = this.knocks, u = near(.93, 1.07), p = this.pan, now = this.desk.now; switch (n.what) {
      case 'go': K.play('step', .08, now + .35, .9, p, 1500); K.play('slap', .07, now + .53, .8, p, 1800); break;                       // up from the sand, the board under the arm
      case 'splash': K.play('wade', .22, 0, .8, p); K.play('stroke', .12, now + .1, .85, p); break;
      case 'dive': K.play('plunge', .34, 0, u, 0); break; case 'stumble': K.play('plunge', .38, 0, .9 * u, 0); this.boost = 0; break;
      case 'rise': K.play('stroke', n.inStep ? .10 : .08, 0, 1.2 * u, p, 5000); break;
      case 'style': if (n.lip) K.play('fan', n.inStep ? .25 : .21, 0, u, clamp(p + .25, -1, 1)); else if (n.name === 'nose') for (let i = 0; i < 3; i++) K.play('step', .055, now + .32 + .29 * i, near(.95, 1.1), p, 1300); else K.play('stroke', .06, 0, 1.3, .4, 4500); break;
      case 'land': K.play('plunge', .09 + .025 * clamp(n.hit ?? 2.6, 0, 9), 0, 1.35 * u, p, 5000); this.boost = clamp((n.hit ?? 2.6) / 5, .2, 1.2); break;
      case 'hollow': this.sigh = 0; this.inhale = true; K.play('breath', .085, now + .15, 1, 0, 6000, 0); break; case 'open': K.play('fan', .17, 0, .85, 0, 7000); K.play('breath', .08, now + .35, 1, 0, 6000, 1); break;
      case 'done': K.play('fan', .13, 0, .85 * u, clamp(p + .2, -1, 1)); break; case 'sit': K.play('stroke', .10, 0, .85, p); break; }
  }

  /* ---------- the end of every ride ---------- */
  // which foot of the drawn rider has just come down: 1 the right one, -1 the left one, 0 none (src/rider/gait.js: rest = seconds since a foot came down, last = which one)
  lands(g) { const down = g.rest < this.rested && g.rest < .05; this.rested = g.rest; return down ? g.last ? 1 : -1 : 0; }
  // the last steps, through the sand to the log, and the rider sits down. A foot is heard when the drawn one comes down, without a body it is a step every .53 seconds. LAY: the nose of the board comes into the hand, the bike lies down on its side (or hangs in the rack of the bus), and what was carried ends in the sand beside the log
  last(r, w) {
    const K = this.knocks; if (!r.log) { this.walk = -1; this.told = 0; this.sits = false; return; } const t = r.log.t, T = r.log.walk, e = w.body?.shore; let down = false;
    if (e?.on) down = this.lands(e) !== 0 && this.told > 0; else { const k = t < .9 ? -1 : floor((min(t, .9 + T) - .9) / .53); down = k > this.walk; this.walk = k; }
    if (down) r.log.name === 'bus' ? K.play('step', near(.09, .13), 0, near(.95, 1.1), this.pan, 4200) : K.play('shuff', near(.09, .13) * (t > 1.4 + T ? .6 : 1), 0, near(.85, 1.05), this.pan, 5500); if (t > 1.95 + T && !this.sits) { this.sits = true; K.play('step', .07, 0, .7, this.pan, 900); }
    for (const q of LAY[this.place]) { const at = q[0] + (q[0] > 1.5 ? T : 0); if (this.told < at && t >= at) K.play(q[1], q[2], 0, q[3], this.pan, q[4]); } this.told = t;
  }
}
