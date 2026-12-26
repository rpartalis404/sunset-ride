// EVERYTHING ONE CAN SLIDE ON, as lines: curbs, low walls, benches, planters, handrails, logs, parked cars. What a line is, where its top lies, and on which one a jump comes down. The same for board and bike. Plain numbers.
//   {kind, from, to, side, high, tall?, edge?, reach?, car?}
//     from, to   meters of the ride             side   meters right of the way's middle: a number, or [[s, d], [s, d], ...] where it does not run parallel
//     high       how high it is, for the thumb   tall   s -> height above the ground there, where it is not the same all along (the roof, the windshield and the hood of a car)
//     edge       s -> world height of the ground it follows, when that is not the ground beside it (the handrails of the long stairs)
//     reach      how far to the side one is drawn to it
// Nobody is ever grabbed while rolling past: only a jump that would come down on it, or nearly, ends there.
import {TUNING, STEP, RAD, clamp, fall, slideCatch} from './feel.js';
import {carEdge, CAR_LINE} from './cartop.js';
/** meters to the right at s */
export function sideAt(w, s) { const p = w.side; if (typeof p === 'number') return p; let k = 0; while (k < p.length - 2 && p[k + 1][0] < s) k++; const [a, d] = p[k], [b, e] = p[k + 1]; return d + (e - d) * clamp((s - a) / (b - a || 1), 0, 1); }
/** height above the ground at s */
export const tallAt = (w, s) => w.tall ? w.tall(s) : w.high;
const REACH = {curb: 1.6, car: .75}, AIMED = {car: 2.3};   // a car lets itself be asked: whoever only jumps beside the row flies on beside it, whoever steers toward it lands on a roof
/** seconds until a jump comes down on it, or null. y: height above the ground now, vy: relative to the slope, g: how one falls here */
export function comesTo(w, s, v, y, vy, g = TUNING.air.street) {
  let over = false; const dt = 1 / 120; for (let t = 0; t < 3;) { vy = fall(vy, g, dt); y += vy * dt; t += dt; const at = s + v * t; if (at < w.from) { if (y < 0) return null; continue; } if (at > w.to) return null; const top = tallAt(w, at); if (y > top + .05) over = true; else if (vy < 0 && y <= top) return over ? t : null; } return null; }
/** which line takes this jump. me: {s, d, v, off (heading minus the way's), lean}, up: height above the ground, vy: upward speed over the slope. meets: for lines with an edge of their own, (w) -> seconds or null
 *  returns {w, t: seconds, pull: how much faster or slower along the way, meters a second, raise: how much harder one jumps off: whoever steers toward a roof gets up there with a shorter press} or null */
export function catches(lines, first, me, up, vy, g, meets) {
  let best = null, least = 1e9; const along = me.v * Math.cos(me.off), angle = me.off / RAD;
  for (let i = first; i < lines.length; i++) {
    const w = lines[i]; if (w.from > me.s + 45) break; if (w.to < me.s + 1 || w === me.last) continue; const near = sideAt(w, clamp(me.s + 6, w.from, w.to)) - me.d, wants = me.lean && Math.sign(near) === Math.sign(me.lean) || Math.abs(angle) > 4 && Math.sign(near) === Math.sign(angle), reach = w.reach ?? ((wants ? AIMED[w.kind] : 0) || REACH[w.kind] || TUNING.slide.reach + (wants ? 1 : 0)); if (Math.abs(near) > reach + 1.5) continue;
    if (w.edge) { const t = meets(w); if (t !== null && Math.abs(near) <= reach) { const at = me.s + along * t; if (at > w.from && at < w.to - 2 && slideCatch({side: near, angle, t, from: -1e3, to: 1e3, v: me.v, reach}) !== null && Math.abs(near) < least) { best = {w, t, pull: 0, raise: 1}; least = Math.abs(near); } } continue; }
    const long = w.to - w.from, last = w.to - Math.min(1.6, .4 * long);
    let found = false; for (const end of long < 9 ? [w.from + .38 * long, last] : [last]) { if (found) break; for (const f of !wants && Math.abs(near) > .9 ? ONE : w.high > .9 ? UP : long < 4 ? BOTH : ONE) { for (const k of PULLS) { const v = along * k, t = comesTo(w, me.s, v, up, vy * f, g); if (t === null || me.s + v * t > end) continue; const side = sideAt(w, me.s + v * t) - me.d; if (slideCatch({side, angle, t, from: -1e3, to: 1e3, v: me.v, reach}) === null) continue; const cost = Math.abs(side) + Math.abs(k - 1) * 6 + (f - 1) * 3 + (w.kind === 'curb' ? me.lean ? 2.4 : .8 : 0);   /* a curb must not take what was meant for the bench right behind it */ if (cost < least) { least = cost; best = {w, t, pull: v - along, raise: f}; } found = true; break; } if (found) break; } }   // short things: rather at their beginning, so that there is something left of them
  } return best;
}
const ONE = [1], UP = [1, 1.08, 1.16, 1.25], BOTH = [1, .92, 1.08, .84, 1.16, 1.25], PULLS = [1, .94, 1.06, .88, 1.12, .83, 1.17, .78, 1.23];   // the flight gives way a little, so that short things (a bench, a roof) are met, too

/** the lines of the parked cars: along the edge of the roof on the side of the road. Cars on the right point the way one rides: up at the back edge of the roof, over windshield and hood, and off the front corner back to the road. Those on the left point against it: from the front edge of the roof to its back edge
 *  slope: s -> sine of the road's slope there, plus is down (on a steep block the roof leans down the hill) */
export function carLines(things, slope = () => 0) {
  const L = []; for (const o of things) { if (o.kind !== 'car' && o.kind !== 'double') continue; const k = o.body ?? 0, C = CAR_LINE[k], on = o.side > 0, down = clamp((on ? 1 : -1) * slope(o.s), -.4, .4), at = (u, h) => u * Math.sqrt(1 - down * down) + h * down, back = at(C.from, C.high), roof = at(C.roof, C.high), nose = at(C.to, C.to - C.roof > .3 ? .85 : C.high);
    for (const q of o.kind === 'double' ? [-1, 1] : [on ? -1 : 1]) { const edge = o.side + q * C.w, out = o.side + q * (C.w + .4), a = o.s + (on ? back : -roof), b = o.s + (on ? nose : -back);
      L.push({kind: 'car', from: a, to: b, side: [[a, edge], [b - .7, edge], [b, out]], high: C.high, tall: s => carEdge(k, clamp(on ? s - o.s : o.s - s, back, (on ? nose : roof) - .15), down), car: o}); } } return L; }
/** rows of [kind, from, to, side, high] as lines. b: turned around for a ride that goes the other way */
export const rowsOf = (rows, b = null) => rows.map(([kind, from, to, side, high]) => b === null ? {kind, from, to, side, high} : {kind, from: b - to, to: b - from, side: typeof side === 'number' ? -side : side.map(([s, d]) => [b - s, -d]).reverse(), high});
export const sorted = L => L.sort((a, b) => a.from - b.from);
