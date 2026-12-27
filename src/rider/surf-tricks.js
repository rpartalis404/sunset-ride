// What the surfer does when a trick button goes down (ids: `wave` and `air` in rules/tricks.js). On the face the rules steer the board for snap, cutback, floater and tail slide; here is what the body makes of it.
//   turns   snap, cutback, floater, tail, s360: they run by themselves, `u` 0 to 1. The tail breaks loose, shoulders first, hips after, arms last
//   held    soul, layback, nose, coffin on the face; slob, stale, method, superman above the lip: the pose comes as fast as a body can, lives and grows (`more`) while the button stays down, and goes again by itself
//   wholes  around, alley, rodeo, backflip: surfer and board turn together, the head first
// Left foot in front, chest to the wall: 0 = left = front, 1 = right = back; x plus is left (heels, down the wave), z ahead, y up. q: the side of a turn, 1 right (up the wave), -1 left
import {RAD, clamp, cro, dot, mm4, mt, mx, my, mz, unit, v3, m4, add2, add} from './kit.js';
import {near, wrap, ss, lerp} from './figure.js';
import {glide} from './gait.js';
import {BASE, blank, blend, copy, nudge, offset, stance} from './moves.js';
const {sin, cos, abs, min, max, PI} = Math, bell = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t)), MID = .60, FEET = -.28, G = blank();

// ---- whole poses on the face
stance('soul', 'hip -9 86 -5, pelvis 34 -15 0, chest 28 -17 0, gaze 86 11 0, h0 25 -38 -24, h1 -24 -42 -17, elbow -.22 -.22, f0 -1 0 1 46, f1 -1 0 -35 28, curl .30 .30, knee -.04 -.04');        // tall, hips to the front, the back a bow, hands forgotten behind
stance('layback', 'hip -13 37 -55, pelvis 64 -27 25, chest 6 -15 12, gaze 84 2 0, h0 25 16 35, h1 -40 -30 -22, elbow .10 .10, f0 3 0 21 54, f1 -4 0 -50 36, curl .06 .06, knee .02 .22');          // hanging back into the wall, one arm in it, the front leg long
stance('coffin', 'hip 0 17.6 -4, pelvis 90 -86 0, chest 0 9 0, gaze 90 70 0, h0 -8 -9 14, h1 7 -15 16, hug 1 1, elbow .10 .10, f0 5.5 17 79 88 -84, f1 -5.5 17 79 92 -84, curl .10 .10');             // flat on the back, feet to the nose, arms crossed over the chest
const TEN = offset('hip 0 1 9, pelvis 16 -12, chest 8 -19, gaze 0 8, h0 5 17 -20, h1 -14 22 -4, elbow -.2 -.2');                                                                                     // both feet over the nose, the back bent
// ---- above the lip, added to the stance. hand: which one holds, rail: 1 the edge under the heels, -1 under the toes, z: where along it. ride: the board alone, around the feet (across, up, along, yaw, nose down, heel edge up)
const AIR = {
  slob: {hand: 0, rail: -1, z: .20, pose: 'hip -5 -10 9, pelvis 2 22, chest 6 24 -13, gaze 0 -4, h1 -25 22 18, ride 0 4 0 0 -6 -15, curl .7 0', more: 'hip 2 3 -5, ride -3 8 5 -13 -9 -14, chest 2 -4 -6, h1 -5 5 -3, gaze 0 6'},
  stale: {hand: 1, rail: 1, z: -.36, pose: 'hip 20 -20 5, pelvis -18 -10, chest -24 9 22, gaze 4 0, h0 27 23 -18, ride 0 4 0 -4 -4 16, curl 0 .7', more: 'hip 0 3 4, ride 7 7 -5 -18 -10 14, chest -4 -8 2, h0 4 6 -3, gaze 0 5'},
  method: {hand: 0, rail: 1, z: -.06, pose: 'hip -12 0 5, pelvis 9 -8, chest -4 -12 -17, gaze 4 8, h1 -29 29 12, knee .2 .28, ride 14 20 -3 16 -4 44, curl .7 0', more: 'hip -6 5 2, pelvis 3 -13, chest 2 -14 -4, gaze 0 6, h1 -5 5 -3, ride 7 10 -2 9 -3 20'},
  superman: {both: true, pose: '', more: ''}, rodeo: {hand: 0, rail: -1, z: .14, whole: true, pose: 'hip -3 -14 5, pelvis 0 28, chest 6 30 -10, gaze 0 -4, h1 -22 17 16, ride 0 4 0 0 0 -10, curl .7 0', more: ''},
  backflip: {hand: 1, rail: -1, z: -.06, whole: true, pose: 'hip 3 -12 2, pelvis -6 26, chest -14 26 12, gaze 0 0, h0 22 19 -6, ride 0 4 0 0 0 -10, curl 0 .7', more: ''},
};
for (const k in AIR) { const o = AIR[k]; o.pose = o.pose ? offset(o.pose) : null; o.more = o.more ? offset(o.more) : null; }
stance('far', 'hip 0 79 5, pelvis 90 80 0, chest 0 -21 0, gaze 90 2 0, h0 25 -20 34, h1 -25 -20 34, hold 1 1, elbow -.2 -.2, tuck 1 1, air0 13 -78 -9 66, air1 -13 -74 -15 58, ride 0 32 34 0 -9 0, curl .9 .9'); // superman: the board ahead in both hands, the body flies after it
const EARLY = {stale: .25, superman: .40, slob: .21, method: .22}, WAVE = {soul: [.30, .30], layback: [.30, .32], coffin: [.46, .46]};                   // seconds in and out

/** what a body has to remember about its tricks */
export const fresh = () => ({id: '', name: '', q: 1, reach: 0, pull: 0, w: 0, more: 0, t: 0, snap: 0, cut: 0, back: 0, float: 0, drop: 0, tail: 0, was: '', gone: 9, spin: 0, spinV: 0, turn: 0, cork: 0, yaw: 0, look: 0, lie: 0, off: 0, free: 0, lead: 0, low: 0, ten: 0, calm: 0, busy: 0, wall: 0, meet: 0, both: 0, walk: false, hand: -1, ride: new Float64Array(6)});
/** one picture, before the pose is built: how much of what is going on */
export function begin(o, M, dt, riding) {
  const u = M.style, on = riding && !!M.trick && u >= 0 && u < 1, id = on ? M.trick.id : '', slow = M.slow || .6; o.t += dt; o.ride.fill(0); o.look = o.meet = 0; o.hand = -1;
  // the turns: weights from the clock of the trick, softened, so that a wave that takes one away in the middle leaves no jerk
  const a = id === 'snap' ? bell(u, .42, .56, .62, .90) : 0, b = id === 'cutback' ? bell(u, .14, .30, .54, .66) : 0, c = id === 'cutback' ? bell(u, .56, .68, .72, .92) : 0, d = id === 'floater' ? bell(u, .26, .40, .70, .80) : 0, e = id === 'floater' ? bell(u, .74, .84, .88, 1) : id === 'snap' ? bell(u, .74, .88, .92, 1) : 0, f = id === 'tail' ? bell(u, .10, .34, .54, .88) : 0;
  // let go in the middle of a turn: it does not stop, it runs out, slowly at first
  if (id !== o.was) { o.was = id; o.gone = 0; } else o.gone += dt; const soft = .15 * (1 - ss(0, .22, o.gone)), fade = (w, to, k) => near(w, to, to < w ? max(k, soft) : k, dt);
  o.snap = fade(o.snap, a, .022); o.cut = fade(o.cut, b, .05); o.back = fade(o.back, c, .03); o.float = fade(o.float, d, .035); o.drop = fade(o.drop, e, .03); o.tail = fade(o.tail, f, .022);
  // the held ones. A new one begins when the last is over
  const P = AIR[id], can = M.air ? P : WAVE[id]; if (can && id !== o.id && o.w < .03) { o.id = id; o.q = M.styleSide || 1; o.reach = o.pull = 0; }
  const own = WAVE[o.id], hold = can && id === o.id && u < (P?.whole ? .84 : .72) && (!M.air || M.airLeft > (EARLY[id] || .20)) && !(own && M.air), into = own ? own[0] : clamp(slow * .40, .13, .22), out = own ? M.air || !riding ? .20 : own[1] : o.id === 'superman' ? .256 : clamp(slow * .36, .15, .20);
  o.pull = near(o.pull, hold ? 1 / into : -1 / out, .026, dt); o.reach += o.pull * dt; if (o.reach <= 0) { o.reach = 0; o.pull = max(0, o.pull); } else if (o.reach >= 1) { o.reach = 1; o.pull = min(0, o.pull); } o.w = ss(0, 1, o.reach); o.more = near(o.more, hold ? M.tweak || 0 : 0, .09, dt); if (!o.reach && !hold) o.id = '';
  o.both = near(o.both, o.id !== 'superman' ? 0 : hold ? ss(.10, .60, o.reach) : ss(.69, .88, o.reach), hold ? .012 : .022, dt);   // both hands: the first thing that comes, the first that goes
  o.walk = id === 'nose' && u < .72; o.ten = near(o.ten, o.walk && M.tweak ? 1 : 0, .12, dt); o.lie = o.id === 'coffin' ? o.w : 0; o.free = o.id === 'superman' ? o.w : 0;
  // all the way around: the yaw comes from the rules, the flip is ours; what the water cuts off runs out on the shorter way
  const whole = on && P?.whole ? ss(.02, .97, u) : -1, spins = id === 'around' || id === 'alley' || id === 's360' || id === 'rodeo'; if (spins || M.air) { o.spin = M.spin?.angle || 0; o.spinV = 0; } else { o.spin = wrap(o.spin); if (abs(o.spin) < .1) o.spin = o.spinV = 0; else glide(o, 'spin', 'spinV', 0, .08, dt); }
  o.turn = whole >= 0 ? -360 * whole : abs(wrap(o.turn)) < .1 ? 0 : near(wrap(o.turn), 0, .05, dt); o.cork = near(o.cork, id === 'rodeo' ? 34 * bell(u, .05, .4, .5, .92) * o.q : spins && M.air ? 13 * bell(u, 0, .3, .6, 1) * (M.styleSide || 1) : 0, .035, dt); if (abs(o.cork) < .02) o.cork = 0;
  o.lead = near(o.lead, spins ? (M.styleSide || 1) * (bell(u, 0, .22, .34, .60) - .45 * bell(u, .50, .74, .82, 1)) : 0, .03, dt); o.low = near(o.low, id === 's360' ? bell(u, .02, .25, .70, .98) : 0, .05, dt);
  // the board alone turns once under the feet
  const round = id === 'shove' ? ss(.12, .84, u) : -1; o.yaw = round >= 0 ? (M.styleSide || 1) * -360 * round : abs(wrap(o.yaw)) < .1 ? 0 : near(wrap(o.yaw), 0, .04, dt); o.off = near(o.off, id === 'shove' ? bell(u, .02, .26, .62, .94) : 0, .018, dt);
  o.calm = max(own ? o.w : 0, .8 * o.float, .6 * o.tail, .8 * o.low); o.wall = o.id === 'layback' ? o.w : .9 * o.cut; o.busy = max(o.calm, o.snap, o.tail, o.low, o.back); o.name = on ? id : o.w > .3 ? o.id : '';
}
/** the pose. T: what the ride makes of this moment without a trick; s: the memory of the body */
export function pose(o, T, M, s) {
  const t = o.t, r = o.ride, live = sin(t * 4.1), slowly = sin(t * 2.3 + 1);
  if (o.snap > .002) { const w = o.snap; T.chest[0] += 24 * w; T.chest[1] -= 6 * w; T.pelvis[0] += 9 * w; T.hip[1] += .07 * w; T.hip[2] += .07 * w; T.hip[0] += .04 * w; T.h0[0] += .10 * w; T.h0[1] -= .06 * w; T.h0[2] -= .14 * w; T.h1[0] -= .10 * w; T.h1[1] += .09 * w; T.h1[2] += .16 * w; o.look += 30 * w; r[3] += 36 * w; r[4] += 7 * w; }                           // over the lip: shoulders already look down again, the back leg pushes the tail out
  if (o.cut > .002) { const w = o.cut; T.f1[3] += 24 * w; T.hip[1] -= .10 * w; T.hip[0] -= .06 * w; T.chest[2] += 15 * w; T.pelvis[2] += 6 * w; T.chest[0] -= 16 * w; T.h1[0] -= .12 * w; T.h1[1] -= .22 * w; T.h1[2] += .10 * w; T.h0[1] += .12 * w; T.h0[0] += .04 * w; o.look -= 40 * w; r[3] -= 13 * w; r[5] -= 6 * w; }                                                               // around the shoulder: deep on the rail, a hand draws a line in the water, the other one points the way
  if (o.back > .002) { const w = o.back; T.chest[0] += 26 * w; T.pelvis[0] += 8 * w; T.hip[1] += .05 * w; T.h0[0] += .12 * w; T.h0[1] += .02 * w; T.h1[0] -= .06 * w; T.h1[1] += .08 * w; T.h1[2] += .10 * w; o.look += 34 * w; r[3] += 24 * w; }                                                                                                                                                                      // and off the foam again
  if (o.float > .002) { const w = o.float, k = sin(t * 7.3), j = sin(t * 5.1 + 1); T.hip[1] += (.11 + .015 * k) * w; T.hip[2] += .05 * w; T.pelvis[1] -= 9 * w; T.chest[1] -= 11 * w; T.chest[2] += 3 * j * w; const h = T.h0, g = T.h1; h[0] = lerp(h[0], .41, w); h[1] = lerp(h[1], -.04 + .025 * k, w); h[2] = lerp(h[2], .16, w); g[0] = lerp(g[0], -.42, w); g[1] = lerp(g[1], -.01 - .025 * k, w); g[2] = lerp(g[2], -.08, w); T.gaze[1] -= 6 * w; r[5] += 5 * j * w; }  // on top of the foam: light feet, arms open
  if (o.drop > .002) { const w = o.drop; T.hip[1] -= .15 * w; T.pelvis[1] += 7 * w; T.chest[1] += 10 * w; T.h0[1] += .07 * w; T.h1[1] += .08 * w; T.gaze[1] -= 8 * w; }
  if (o.tail > .002) { const w = o.tail; T.hip[1] -= .05 * w; T.hip[2] += .13 * w; T.pelvis[1] += 4 * w; T.pelvis[0] -= 8 * w; T.chest[0] -= 34 * w; T.chest[2] -= 6 * w; T.h0[0] = lerp(T.h0[0], .10, w); T.h0[1] = lerp(T.h0[1], -.10, w); T.h0[2] = lerp(T.h0[2], .44, w); T.h1[0] = lerp(T.h1[0], -.42, w); T.h1[1] = lerp(T.h1[1], .03, w); T.h1[2] = lerp(T.h1[2], -.12, w); o.look -= 46 * w; r[3] += 14 * w; r[4] += 3 * w; }                       // the tail slides up and across, the weight on the front foot, the eyes stay on the way
  if (o.low > .002) { const w = o.low; T.hip[1] -= .07 * w; T.hip[2] += .12 * w; T.chest[1] += 5 * w; T.h0[1] += .04 * w; T.h1[1] += .04 * w; }
  if (abs(o.lead) > .002) { const l = o.lead; T.chest[0] -= 34 * l; T.pelvis[0] -= 11 * l; o.look -= 60 * l; T.h0[0] -= .16 * max(0, l); T.h0[2] += .06 * l; T.h1[0] += .14 * max(0, -l); T.h1[1] += .03 * abs(l); }
  if (o.off > .002) { const w = o.off; T.hip[1] += .06 * w; T.pelvis[1] += 4 * w; T.f0[1] += .20 * w; T.f1[1] += .19 * w; T.f0[2] -= .03 * w; T.f1[2] += .05 * w; T.knee[0] += .2 * w; T.knee[1] += .2 * w; T.h0[1] += .07 * w; T.h1[1] += .06 * w; T.gaze[1] -= 26 * w; r[1] -= .05 * w; }                                                                                // the board turns like a plate, the feet wait above it
  const w = o.w, P = AIR[o.id]; if (w > .001) {
    if (P?.pose) {                                                              // one hand holds the board
      const i = P.hand, f = G.h[1 - i], q = i ? 1 : -1; copy(G, BASE.surf); nudge(G, 1, P.pose); if (P.more && o.more > .003) nudge(G, o.more, P.more); G.hip[1] += .012 * sin(t * 5.1); G.chest[2] += 2.5 * live; G.ride[3] += 3 * slowly; G.ride[5] += 2.5 * sin(t * 4.9); f[0] += q * .04 * live; f[1] += .05 * sin(t * 4.7 + 1); f[2] += .05 * sin(t * 3.3 + 2);
      blend(T, T, G, w); for (let c = 0; c < 6; c++) r[c] += G.ride[c] * w; T.hold[i] = max(T.hold[i], ss(.25, .95, o.reach)); o.hand = i; o.meet = w; }
    else if (o.id === 'superman') {                                             // both hands take it, the feet let go, and everything stretches out
      copy(G, BASE.far); G.air0[1] -= .02 * o.more; G.air0[0] += .03 * live + .04 * o.more; G.air1[0] -= .03 * slowly + .04 * o.more; G.air0[2] += .05 * slowly; G.air1[2] += .05 * live; G.chest[1] -= 8 * o.more; G.pelvis[2] += 4 * slowly; const e = ss(.21, .78, w), h = o.both, y0 = T.f0[1], y1 = T.f1[1]; blend(T, T, G, w); { const lift = .075 * bell(w, 0, .10, .22, .5); T.f0[1] = y0 + lift; T.f1[1] = y1 + lift; } T.air0.set(G.air0); T.air1.set(G.air1); { const long = ss(.26, .89, w); T.air0[1] = lerp(-.54, T.air0[1], long); T.air1[1] = lerp(-.52, T.air1[1], long); T.air0[2] = lerp(-.01, T.air0[2], long); T.air1[2] = lerp(-.19, T.air1[2], long); T.air0[3] *= long; T.air1[3] *= long; } T.tuck[0] = ss(.044, .654, w); T.tuck[1] = ss(.004, .614, w); T.hold[0] = T.hold[1] = h; o.meet = w; const up = ss(.4, .945, w); for (let c = 0; c < 6; c++) r[c] += G.ride[c] * (c === 2 ? e : up); T.hip[1] += .29 * bell(w, 0, .35, .55, .95); }
    else if (o.id === 'coffin') {                                               // down over the hands, back on the deck, legs ahead; a wiggle of the feet while it lasts
      const v = o.reach, down = bell(v, .05, .36, .52, .90), f = T.f1; copy(G, BASE.coffin); G.f0[3] += 7 * live; G.f1[3] += 7 * sin(t * 4.1 + .8); G.chest[1] += 1.5 * sin(t * 1.9); G.gaze[0] += 14 * sin(t * .9); blend(T, T, G, w); T.hip[1] += .07 * down; T.hip[2] -= .10 * down; T.h0[0] += .30 * down; T.h1[0] -= .30 * down; T.h0[1] -= .36 * down; T.h1[1] -= .34 * down; T.h0[2] -= .26 * down; T.h1[2] -= .30 * down; T.hug[0] = T.hug[1] = ss(.25, .70, v); f[1] += .08 * bell(v, .02, .34, .5, .9); T.knee[1] -= .4 * bell(v, .04, .24, .46, .80); f[0] -= .05 * down; T.f0[1] += .05 * down; T.elbow[0] = lerp(T.elbow[0], .1, down); T.elbow[1] = lerp(T.elbow[1], .1, down); s.up = min(s.up, 1 - ss(.15, .8, v)); }
    else {                                                                      // soul arch and layback
      copy(G, BASE[o.id]); const m = o.more; if (o.id === 'soul') { G.chest[1] -= 9 * m + 2 * live; G.pelvis[1] -= 4 * m; G.hip[1] += .012 * sin(t * 1.9) + .02 * m; G.gaze[1] += 12 * m; G.h0[1] += .04 * slowly; G.h1[1] += .04 * live; G.h0[2] -= .08 * m; G.h1[2] -= .08 * m; } else { G.hip[1] -= .03 * m - .012 * live; G.chest[2] += 7 * m; G.h0[1] += .10 * m + .05 * slowly; G.h0[2] += .05 * live; G.hip[2] -= .04 * m; r[4] -= (4 + 4 * m) * w; }
      const v = o.reach, up = .055 * sin(PI * clamp(v)); blend(T, T, G, w); T.f1[1] += up; if (o.id === 'layback') T.f0[1] += .04 * sin(PI * clamp(v)); } }
}
/** toes over the nose: what the held button adds when both feet are there */
export function ten(o, T, n) { const w = o.ten * ss(.86, 1, n); if (w < .002) return; nudge(T, w, TEN); T.f0[0] = lerp(T.f0[0], .055, w); T.f1[0] = lerp(T.f1[0], -.055, w); T.f1[2] = lerp(T.f1[2], .735, w); T.f1[3] = lerp(T.f1[3], 74, w); T.f0[3] = lerp(T.f0[3], 78, w); T.f1[1] += .06 * sin(PI * clamp(w)); T.h0[1] += .02 * w * sin(o.t * 2.1); T.h1[1] += .02 * w * sin(o.t * 1.7 + 1); }
/** the way ahead, turned around the upright `up` by the spin and the slide of the tail (degrees, plus is right) */
export const ahead = (o, up, d) => { const a = (o.spin - 62 * o.tail) * RAD; if (!a) return d; const z = unit(add(d, up, -dot(d, up))), x = cro(up, z); return add2(v3(0, 0, 0), z, cos(a), x, -sin(a)); };
/** how much of a lean to one side is left when the body has turned away from it */
export const facing = o => cos(o.spin * RAD);
/** the board alone, around the feet */
export function alone(o, m) { const r = o.ride; if (r[0] || r[1] || r[2] || r[3] || r[4] || r[5]) m.copy(mm4(m, mm4(mm4(mt(r[0], r[1], FEET + r[2]), mm4(my(r[3] * RAD), mm4(mx(r[4] * RAD), mz(r[5] * RAD)))), mt(0, 0, -FEET)))); }
/** a board that can turn under the feet like a plate: only what one sees turns, the feet stay in the steady frame */
export const Turning = Board => class extends Board { yaw = 0; place(m, tilt) { super.place(m, tilt); if (this.yaw) this.kit.place('board', mm4(mm4(m, mt(0, 0, FEET)), mm4(my(this.yaw * RAD), mt(0, 0, -FEET)))); } };
/** surfer and board together, around the middle of the body. A: how the body stands */
export function whole(o, A) { const c = mm4(A, mt(0, MID, 0)), back = m4().copy(c).invert(); return mm4(mm4(c, mm4(mz(o.cork * RAD), mx(o.turn * RAD))), back); }
/** where the hands hold the board: written into board.hold in the space of the body. D: the board */
export function hands(o, B, D) {
  if (o.id === 'superman' && o.w > 0) for (let i = 0; i < 2; i++) edge(B, D, i, i ? -1 : 1, .40); else if (o.hand >= 0) { const P = AIR[o.id]; edge(B, D, o.hand, P.rail, P.z); }
}
/** hand i around the edge on side s (1 heels, -1 toes), z along the board */
function edge(B, D, i, s, z) { const h = B.hold[i], x = B.half(z); h.p.set(s * (x + .052), B.rock(z) + B.thick(z) + .072, z).applyMatrix4(D); h.d.set(-s * .52, -.84, .12).transformDirection(D); h.n.set(-s * .86, .50, 0).transformDirection(D); }
