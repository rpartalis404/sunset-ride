// What the skater does in the air when a trick button goes down: a pose or a short move for every id of rules/tricks.js, how the board turns for it and which hand holds it where.
// Everything is written for somebody with the left foot in front who rolls nose first: 0 = left = front, 1 = right = back, the toes look to the right (x minus), the heels to the left. Rolling tail first it is mirrored like every pose.
//   flips   the board turns under the feet: flip around its long axis, whip like a plate, over nose over tail around a point near a foot. The body makes room and watches it
//   grabs   one hand holds the board. The pose comes as fast as an arm can reach and grows (`more`) while the button stays down, so it never stands still
//   wholes  rider and board turn together around the middle of the body, one hand on the board, the head first
import {Skateboard, RAD, qof, mm4, mt, mx, my, mz, clamp, q4, v3} from './kit.js';
import {near, wrap, ss, lerp} from './figure.js';
import {BASE, copy, nudge, offset, blend, sample, addMoves} from './moves.js';
import {laden} from './treats.js';
const {sin, cos, abs, min, max} = Math, SIDE = v3(1, 0, 0).clone(), UPWARD = v3(0, 1, 0).clone(), R6 = new Float64Array(6);

// ---- where a hand holds the board, in the board's own space: wrist, where the fingers point, where the palm looks
const GRIP = {
  heel: [.175, .155, .03, -.55, -.80, 0, -.85, .52, 0], behind: [.175, .155, -.05, -.55, -.80, 0, -.85, .52, 0],                 // the edge under the heels, between the feet; behind the back knee
  toe: [-.175, .155, -.02, .55, -.80, 0, .85, .52, 0], mute: [-.175, .155, .05, .55, -.80, 0, .85, .52, 0],                      // the edge under the toes, with the back hand or with the front one
  nose: [.01, .245, .335, 0, -.22, .97, 0, -.97, -.22],                                                                         // the palm lies on it, the fingers go around the tip
};
/** the skateboard of a rider: carries the things for the breaks, can be held by its edges and can turn nose over tail */
export class Board extends laden(Skateboard) {
  held = 'edge'; sole = [0, 0]; under = 0; over = 0; at = [0, 0, 0]; hands = [Float64Array.from(GRIP.heel), Float64Array.from(GRIP.toe)];
  /** hand i goes to the place `to`. back: the pose is mirrored, so ahead and behind trade places. A hand that already holds glides there, a free one just knows where to go */
  aim(i, to, back, holds, dt) { const h = this.hands[i], g = GRIP[to]; for (let k = 0; k < 9; k++) { const x = back && k % 3 === 2 ? -g[k] : g[k]; h[k] = holds ? near(h[k], x, .03, dt) : x; } }
  grip(i, wrist, dir, palm) {
    const q = qof(this.frame), u = this.under; if (this.held === 'edge') { const h = this.hands[i]; wrist.set(h[0], h[1], h[2]); dir.set(h[3], h[4], h[5]); palm.set(h[6], h[7], h[8]); }
    else { dir.set(.93 * u, lerp(.30, .36, u), .95 * (1 - u)); palm.set(lerp(.98, -.36, u), .93 * u, .1 * (1 - u)); wrist.set(lerp(-.10, .015, u), lerp(.10, .040, u), lerp(.30, .03, u)); }   // popped up behind the front wheels, or carried around its lower edge
    dir.normalize().applyQuaternion(q); palm.normalize().applyQuaternion(q); wrist.applyMatrix4(this.frame);
  }
  /** what is under a foot at x, z: height and slope of the deck. Beside the board it is a level plane, so the curve of the tail does not tilt a foot that steps on the road or swings through the air */
  tread(x, z) { const a = this.deck(x, z + .075)[0], b = this.deck(x, z - .075)[0], w = ss(.10, .16, abs(x)), t = this.sole; t[0] = lerp((a + b) / 2, .094, w); t[1] = (b - a) / .15 * (1 - w); return t; }
  contact(i, f, pos, q) { const t = this.tread(f[0], f[2]); pos.set(f[0], t[0] + f[1], f[2]).applyMatrix4(this.frame); q.setFromRotationMatrix(this.frame).multiply(q4().setFromAxisAngle(SIDE, t[1])); if (this.about) q.multiply(q4().setFromAxisAngle(UPWARD, Math.PI)); }   // about: the feet are told as the road sees them (a stumble tail first)
  /** over: degrees nose up around the point `at` (across, above the deck, along). Only the board turns, the feet stay in the steady frame */
  place(m, spin, flip, tilt, flat) {
    if (abs(this.over) < .01) return super.place(m, spin, flip, tilt, flat);
    const [x, y, z] = this.at, h = .094 + y; super.place(mm4(mm4(flat ? mm4(m, my(-flat * RAD)) : m, mt(x, h, z)), mm4(mx(-this.over * RAD), mt(0, -h, -z))), spin, flip, tilt, 0); this.lean(m, .05, tilt);
  }
}

// ---- the flips. Time runs from 0 to 1 with the trick; on and off are the body while the board is in the air, coming in and going out by themselves. The first and last feet are those of the flight before and after
addMoves(`
_flip skate 1
 on 0, hip 3 -24, pelvis -6 11, chest -4 15, gaze -6 -24, h0 38 24 -2, h1 -26 34 3, f0 0 0 6, f1 0 0 -6, flip 0
 flick .10, flip -14, f0 14 9 11 6 20 -14, f1 0 9 -9 -4 14
 float .55, flip -205, f0 6 20 13 10 6, f1 -1 19 -10 -4 8
 spun .86, flip -360, f0 1 7 7 3, f1 0 7 -8
 off 1, hip 3 -20, pelvis -4 12, chest -2 13, gaze -4 -22, h0 32 30 -5, h1 -30 28 6, f0 0 0 6, f1 0 0 -6, flip -360
_heel skate 1
 on 0, hip 9 -20 -3, pelvis -8 1, chest -8 -3 4, gaze -8 -26, h0 16 14 16, h1 -18 52 -10, f0 0 0 6, f1 0 0 -6, flip 0
 flick .13, flip 16, f0 -15 12 14 34 -14 12, f1 0 10 -9 -4 12
 float .52, flip 205, f0 -11 21 17 26 -10 8, f1 1 18 -11 -4 8
 spun .86, flip 360, f0 -2 7 8 6, f1 0 7 -8
 off 1, hip 6 -19 -2, pelvis -5 6, chest -4 5 2, gaze -6 -24, h0 22 20 8, h1 -26 42 -4, f0 0 0 6, f1 0 0 -6, flip 360
_double skate 1
 on 0, hip 3 -13, pelvis -4 19, chest -4 24, gaze -6 -34, h0 36 38 -4, h1 -30 40 6, f0 0 0 6, f1 0 0 -6, flip 0
 flick .07, flip -14, f0 14 10 11 6 20 -14, f1 0 10 -9 -4 14
 float .46, flip -385, f0 5 27 12 10 4, f1 -1 26 -10 -4 4
 spun .88, flip -720, f0 1 8 7 3, f1 0 8 -8
 off 1, hip 3 -16, pelvis -4 16, chest -2 20, gaze -4 -30, h0 30 46 -8, h1 -34 34 10, f0 0 0 6, f1 0 0 -6, flip -720
_hard skate 1
 on 0, hip 2 -9, pelvis 6 10, chest 4 18, gaze 2 -36, h0 24 44 16, h1 -24 38 -18, f0 0 0 6, f1 0 0 -6, flip 0, whip 0, over 0
 scoop .13, flip -10, whip -16, over 0 0 0 26, f0 -4 11 13 30 4, f1 -5 5 -9 -20 26
 stand .46, flip -150, whip -92, over 0 6 0 76, f0 -5 25 19 34 6, f1 -4 17 -14 -16 20
 spun .85, flip -360, whip -180, over 0, f0 -1 8 9 8, f1 0 7 -9
 off 1, hip 2 -14, pelvis 2 12, chest 0 15, gaze 0 -28, h0 30 36 6, h1 -28 34 -8, f0 0 0 6, f1 0 0 -6, flip -360, whip -180, over 0
_shove skate 1
 on 0, hip 3 -27, pelvis -4 7, chest -4 8, gaze -4 -24, h0 20 4 6, h1 -16 8 -4, f0 0 0 6, f1 0 0 -6, whip 0
 scoop .20, whip 22, f0 4 8 6 4 8, f1 -9 4 -12 -34 20
 round .55, whip 112, f0 3 14 8 4 5, f1 2 15 -10 -6 8
 spun .86, whip 180, f0 0 4 6, f1 0 4 -7
 off 1, hip 2 -26, pelvis -6 8, chest -8 9, gaze -4 -22, h0 26 10 2, h1 -12 14 2, f0 0 0 6, f1 0 0 -6, whip 180
_bigshove skate 1
 on 0, hip 2 -17, pelvis 8 12, chest 22 16, gaze -4 -28, h0 4 26 -8, h1 -4 24 -26, f0 0 0 6, f1 0 0 -6, whip 0
 scoop .15, whip -26, f0 3 10 8 4 10, f1 -5 9 -13 14 26
 round .52, whip -200, f0 3 24 14 8 8, f1 2 23 -12 -6 10
 spun .86, whip -360, f0 0 8 8, f1 0 8 -8
 off 1, hip 4 -18, pelvis -10 10, chest -26 13, gaze -4 -26, h0 34 34 10, h1 -34 30 16, f0 0 0 6, f1 0 0 -6, whip -360
_tre skate 1
 on 0, hip 4 -19 -1, pelvis -8 13, chest -10 18, gaze -6 -28, h0 40 20 -10, h1 -30 40 -6, f0 0 0 6, f1 0 0 -6, flip 0, whip 0
 scoop .12, flip -16, whip 26, f0 9 9 10 8 16 -12, f1 -9 6 -15 -30 24
 round .50, flip -185, whip 200, f0 7 25 15 14 10 -4, f1 3 24 -11 -8 12
 spun .84, flip -360, whip 360, f0 2 11 9 5 2, f1 0 11 -9 -3 4
 off 1, hip 3 -18, pelvis -2 12, chest 6 15, gaze -4 -24, h0 26 40 8, h1 -34 26 10, f0 0 0 6, f1 0 0 -6, flip -360, whip 360
_impossible skate 1
 on 0, hip 8 -8 -4, pelvis -2 6, chest 2 16, gaze -34 -34, h0 34 48 6, h1 -14 22 -24, f0 0 0 6, f1 0 0 -6, over 0 6 -20 0
 scoop .14, over -5 6 -20 24, f0 1 14 9 8 6, f1 0 5 -5 -8 22
 around .50, over -19 7 -20 190, f0 2 36 12 12 8, f1 2 10 -1 -6 18
 back .86, over -1 6 -20 360, f0 0 11 8 3, f1 0 4 -6 -4 6
 off 1, hip 5 -16 -2, pelvis -4 9, chest -2 14, gaze -12 -28, h0 30 36 0, h1 -26 28 -6, f0 0 0 6, f1 0 0 -6, over 0 6 -20 360
`);
// ---- the grabs and the turns of the whole body. hand: which one holds, at: where. more: what the pose grows into while the button stays down
export const POSES = {
  grab: {hand: 1, at: 'toe', pose: 'hip 8 -35 0, pelvis -6 26, chest -14 26 14, gaze 2 -8, h0 18 68 -4, ride 0 2 0 0 0 -14, f0 0 0 4, f1 0 0 -4, curl 0 .8', more: 'ride 5 8 7 -14 13 -16, hip 5 4 -9, pelvis -4 4, chest 6 -2 8, h0 -2 12 -12, gaze 0 8'},
  melon: {hand: 0, at: 'heel', pose: 'hip -6 -36 -1, pelvis 10 26, chest 4 26 -27, gaze 2 -4, h1 -8 66 -8, ride 0 6 0 0 0 18, f0 0 0 4, f1 0 0 -4, curl .8 0', more: 'ride 12 6 14 18 8 20, hip 2 3 -12, pelvis 4 -4, chest 0 -4 -4, h1 -8 10 -10, gaze 0 4'},
  stale: {hand: 1, at: 'behind', pose: 'hip 10 -37 3, pelvis -16 4, chest -26 15 25, gaze 2 -4, h0 -6 42 34, ride 0 4 0 -6 0 18, f0 0 0 4, f1 0 0 -2, curl 0 .8', more: 'ride 8 6 -8 -26 -12 14, hip 0 2 6, pelvis 0 -4, chest -4 -8 2, h0 0 16 4, gaze 0 4'},
  nosegrab: {hand: 0, at: 'nose', pose: 'hip 0 -33 -10, pelvis 22 26, chest 4 18 -8, gaze -2 -2, h1 4 66 -26, ride 0 6 -2 0 -20 0, f0 0 0 2, f1 0 0 -6, curl .9 0', more: 'ride 2 3 13 8 -9 4, hip 2 5 -8, pelvis 0 -2, h1 -4 10 -6, gaze 0 4'},
  method: {hand: 0, at: 'heel', pose: 'hip -13 -27 4, pelvis 11 -2, chest -8 -9 -18, gaze 4 6, h1 -29 60 -20, knee .2 .28, ride 17 24 -3 21 0 52, f0 0 0 4, f1 0 0 -4, curl .8 0', more: 'hip -6 5 2, pelvis 3 -14, chest 2 -15 -4, gaze 0 6, h1 -7 6 -5, ride 7 9 -1 9 0 18, knee -.05 -.03'},
  airwalk: {hand: 0, at: 'nose', walks: true, pose: 'hip -7 -10 -4, pelvis 32 6, chest -8 14 -8, gaze -2 2, h1 -8 58 -34, ride 33 36 -8 2 -46 62, tuck 1 1, air0 4 -52 0 0, air1 10 -52 0 0, curl .9 0', more: 'ride 4 8 0 6 -6 10, chest 0 -8 0, h1 -6 12 -6, gaze 0 4'},
  mctwist: {hand: 0, at: 'mute', whole: true, pose: 'hip 0 -41 2, pelvis 0 35, chest 7 33 -14, gaze 0 -4, h1 -14 46 -8, ride 0 3 0 0 0 -12, f0 0 0 4, f1 0 0 -4, curl .8 0', more: ''},
  backflip: {hand: 1, at: 'toe', whole: true, pose: 'hip 6 -39 2, pelvis -4 30, chest -12 32 10, gaze 0 0, h0 14 44 8, ride 0 3 0 0 0 -10, f0 0 0 4, f1 0 0 -4, curl 0 .8', more: ''},
};
for (const k in POSES) { const o = POSES[k]; o.pose = offset(o.pose); o.more = o.more ? offset(o.more) : null; }
const FLIPS = Object.fromEntries(['flip', 'heel', 'double', 'hard', 'shove', 'bigshove', 'tre', 'impossible'].map(k => [k, '_' + k])), FLOAT = .62;

/** what a body has to remember about its tricks */
export const fresh = () => ({id: '', at: -9, beat: 0, wait: 0, late: 0, reach: 0, pull: 0, w: 0, more: 0, flip: 0, whip: 0, over: 0, turn: 0, cork: 0, busy: 0, hand: 0, place: 'heel', pace: 0, step: 9, held: false});
/** Adds the running trick to the pose of the flight T. o: fresh(), g: a pose to work in. Gives back true when another trick has begun, so that the figure fades from one to the other */
export function trick(o, T, g, M, dt) {
  const u = M.style, on = u >= 0 && u < 1 && M.air, id = on ? M.styleName : ''; let begun = false; if (on && (id !== o.id || M.styleAt !== o.at)) { begun = true; if (M.styleAt !== o.at) { o.wait = 0; o.late = max(0, .115 - M.airT) / (M.slow || .5); } o.id = id; o.at = M.styleAt; o.reach = o.more = 0; o.pace = -.54; o.step = 9; } else if (!on && o.reach <= 0) o.id = '';
  const F = FLIPS[on ? id : ''], P = POSES[o.id]; o.busy = 0;
  if (on && !P) {                                                               // the board turns under the feet
    const thumb = M.byThumb && M.sink && !(M.pressAt > M.styleAt); if (thumb) o.wait = min(.6, u); o.wait = max(o.wait, min(o.late, .3));   // the thumb is still down: it may become a grab. Until that is clear the feet only wind up, so no turn ever has to be taken back
    const v = clamp((u - o.wait) / (1 - o.wait)), slow = M.slow || .44, out = clamp(.13 / slow, .2, .4), w = ss(0, .2, u) * (1 - ss(1 - out, 1, u)), f = ss(0, clamp(.045 / slow, .08, .2), u) * (1 - ss(.93, 1, u)), tall = clamp(.45 + 2.2 * (slow - .22), .62, 1); sample(F ?? '_flip', thumb ? .10 * min(1, u / .3) : lerp(.05, 1, v), g);
    const f0 = g.f0, f1 = g.f1, a = T.f0, b = T.f1; for (let i = 0; i < 6; i++) { f0[i] = lerp(a[i], f0[i], f * tall); f1[i] = lerp(b[i], f1[i], f * tall); }   // squeezed into a short jump the feet move less far
    const flip = thumb ? 0 : g.flip[0], whip = thumb ? 0 : g.whip[0], over = g.over; blend(T, T, g, w); for (let i = 0; i < 6; i++) { a[i] = f0[i]; b[i] = f1[i]; } T.flip[0] = flip; T.whip[0] = whip; for (let i = 0; i < 3; i++) T.over[i] = over[i]; T.over[3] = thumb ? 0 : over[3]; o.busy = w;
  }
  { const slow = M.slow || .5, long = P?.walks ? .04 : 0, hold = on && P && u >= o.late && u < (P.whole ? .80 : .72) && M.airLeft > .17 + long; o.held = hold; o.pull = near(o.pull, hold ? 1 / clamp(slow * .38, .12, .21) : -1 / (clamp(slow * .34, .15, .20) + long), .024, dt); o.reach += o.pull * dt; if (o.reach <= 0) { o.reach = 0; o.pull = max(0, o.pull); } else if (o.reach >= 1) { o.reach = 1; o.pull = min(0, o.pull); } o.w = ss(0, 1, o.reach); o.more = near(o.more, hold ? M.tweak || 0 : 0, .065, dt); }
  if (P && o.reach > 0) {
    const t = M.airT || 0, i = P.hand, free = g.h[1 - i], s = i ? 1 : -1; copy(g, BASE.skate); nudge(g, 1, P.pose); if (P.more && o.more > .003) nudge(g, o.more, P.more);
    g.hip[1] += .012 * sin(t * 5.1); g.hip[2] += .015 * sin(t * 3.7 + 1); g.chest[2] += 2.5 * sin(t * 4.3); g.ride[3] += 3 * sin(t * 3.9 + .5); g.ride[5] += 2.5 * sin(t * 4.9); free[0] += s * .04 * sin(t * 4.1); free[1] += .05 * sin(t * 4.7 + 1); free[2] += .05 * sin(t * 3.3 + 2);   // it lives while it lasts
    if (P.walks) {                                                              // strolling: the foot that comes ahead is lifted, the other one pushes off behind. The steps are timed so that the front foot is ahead again when both must be back; in a short jump it is one long step
      const left = M.airLeft - .21, k = max(0, Math.ceil(o.pace / 6.283 - .1)), a = (k * 6.283 - o.pace) / max(.05, left), b = ((k + 1) * 6.283 - o.pace) / max(.05, left);
      if (o.held && left > 0) { o.step = near(o.step, clamp(abs(a - 9) < abs(b - 9) ? a : b, 0, 13), .035, dt); o.pace += o.step * dt; } else { const to = Math.round(o.pace / 6.283) * 6.283; o.pace += clamp(near(o.pace, to, .035, dt) - o.pace, -16 * dt, 16 * dt); }
      for (let k = 0; k < 2; k++) { const a = o.pace + (k ? 3.1416 : 0), z = cos(a), up = max(0, sin(a)), f = k ? g.air1 : g.air0; f[1] += .09 * up + .10 * (1 - ss(.50, .95, o.w)) + .05 * abs(z) - (z > 0 ? .02 * z : 0); f[2] = .06 + .35 * z; f[3] = 14 - 30 * z + 22 * up; } }
    if (P.walks) {                                                              // the feet leave the board first, then it goes out to the side under the front foot and only there up into the hand; the way back is the same
      const e = ss(.22, .78, o.w), up = ss(.5, 1, o.w); R6.set(T.ride); blend(T, T, g, o.w); T.tuck[0] = T.tuck[1] = ss(0, .42, o.w); T.air0.set(g.air0); T.air1.set(g.air1); for (let c = 0; c < 6; c++) T.ride[c] = lerp(R6[c], g.ride[c], c === 0 || c === 5 ? e : up);
    } else blend(T, T, g, o.w);
    T.hold[i] = max(T.hold[i], ss(.30, 1, o.reach)); o.hand = i; o.place = P.at; o.busy = max(o.busy, o.w);
  }
  // rider and board together: a flip backwards, or a turn that leans over in the middle of it. A trick that the ground ends early runs out on the shorter way
  { const whole = on && P?.whole, e = whole ? ss(.03, .95, u) : 0; o.turn = whole && id === 'backflip' ? -360 * e : near(wrap(o.turn), 0, .05, dt); o.cork = whole && id === 'mctwist' ? 74 * ss(.03, .44, u) * (1 - ss(.50, .93, u)) : near(o.cork, 0, .05, dt); if (abs(o.turn) < .05) o.turn = 0; if (abs(o.cork) < .05) o.cork = 0; }
  return begun;
}
/** the turn of rider and board together, around the middle of the body */
export const whole = (o, side) => mm4(mm4(mt(0, FLOAT, 0), mm4(mz(o.cork * side * RAD), mx((o.turn - o.cork * .35) * RAD))), mt(0, -FLOAT, 0));
/** what the board still has to turn when the ground was there first: a moment more, then its wheels are down */
export function settle(o, T, dt, air) {
  if (air) { o.flip = T.flip[0]; o.whip = T.whip[0]; o.over = T.over[3]; return; }
  const half = x => { const d = ((x + 90) % 180 + 180) % 180 - 90; return abs(d) < .3 ? 0 : near(d, 0, .035, dt); }; o.flip = abs(wrap(o.flip)) < .3 ? 0 : near(wrap(o.flip), 0, .035, dt); o.over = abs(wrap(o.over)) < .3 ? 0 : near(wrap(o.over), 0, .035, dt); o.whip = half(o.whip); T.flip[0] += o.flip; T.whip[0] += o.whip; T.over[3] += o.over;
}
