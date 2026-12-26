// What the rider on the mountain bike does in the air when a trick button goes down: a pose for every held id of rules/tricks.js, and the turns of rider and bike together.
// (Whip, tailwhip, barspin and no-hander live in body-bike.js, where they grew up.)
//   held    out as fast as an arm or a leg can reach, alive while the button stays down (`more` grows), back on the bike before the wheels touch
//   wholes  bike and rider turn around the middle of the body: the 360 comes from the rules, the flips are ours. The head goes first
// q is the side of the arrow (1 right, -1 left), sx the side of a hand or foot in the body's space (1 left, -1 right). `tilt` moves the bike alone, around its bars: meters x y z, degrees yaw, nose down, roll
import {RAD, clamp, mm4, mt, mx, my, mz} from './kit.js';
import {near, wrap, ss, lerp} from './figure.js';
import {nudge, offset} from './moves.js';
const {sin, cos, abs, min, max, PI} = Math, MID = .86;

const XUP = offset('hip 0 3 -7, pelvis 0 -13, chest 0 -2, gaze 0 2, knee .16 .18, nose 7'), HAND = offset('hip 0 -3 -4, pelvis 0 -13, chest 0 -12, gaze 0 5, knee .10 .12'), CAN = offset('hip 0 3 -7, pelvis 0 -19, chest 0 -8, gaze 0 -3, elbow -.22 -.2'),
  FAR = offset('hip 0 6 -31, pelvis 0 35, chest 0 -21, gaze 0 13, nose 8, elbow -.30 -.26, knee -.05 -.05'), STAR = offset('hip 0 9 -13, pelvis 0 -8, chest 0 4, gaze 0 2, elbow -.24 -.2, nose -4'),
  DOWN = offset('hip 0 -4 -7, pelvis 0 6, chest 0 9, gaze 0 -9, knee .12 .12'), LOOK = offset('hip 0 2 -4, pelvis 0 -7, chest 0 -3, gaze 0 3, knee .10 .10');
const TUCK = offset('hip 0 -19 3, pelvis 0 4, chest 0 12, elbow .22 .26, knee .16 .18, f0 0 0 0 0 10, f1 0 0 0 0 10'), OPEN = offset('hip 0 7 -7, pelvis 0 -14, chest 0 -10, elbow -.26 -.24');
/** a foot in the air, told as meters out, up and ahead from the hip and its own slope, whatever way the pelvis leans. out below zero: across to the other side */
export const dangle = (T, i, out, y, z, toe) => { const t = T.pelvis[1] * RAD, c = cos(t), s = sin(t), a = T.air[i]; a[0] = out; a[1] = y * c + z * s; a[2] = z * c - y * s; a[3] = toe - T.pelvis[1]; };
const tip = (o, w, x, y, z, yaw, down, roll) => { const a = o.tilt; a[0] += x * w; a[1] += y * w; a[2] += z * w; a[3] += yaw * w; a[4] += down * w; a[5] += roll * w; };
const HELD = {
  // the bars turned until the arms are crossed, knees at the frame
  xup(o, T, w, q, m, t) { nudge(T, w, XUP); T.steer[0] = lerp(T.steer[0], -q * (164 + 8 * m + 3 * sin(t * 6)), w); T.chest[0] -= q * 7 * w; T.chest[2] += q * 5 * w; T.pelvis[0] += q * 6 * w; tip(o, w, 0, 0, 0, q * 14, -5 * m, q * (15 + 6 * m)); },
  // one hand thrown out and up, the bike leans away under the other one
  onehand(o, T, w, q, m, t) {
    const i = q < 0 ? 0 : 1, sx = i ? -1 : 1, h = T.h[i], a = ss(0, .5, w), b = ss(.15, 1, w); nudge(T, w, HAND); T.hold[i] = min(T.hold[i], 1 - ss(.02, .34, w)); h[0] = lerp(h[0], sx * (.46 - .05 * m), a); h[1] = lerp(h[1], .26 + .13 * m + .03 * sin(t * 5.2), b); h[2] = lerp(h[2], -.05 - .06 * m, b); T.curl[i] = lerp(T.curl[i], .06, w); T.elbow[i] = lerp(T.elbow[i], -.14, w);
    T.hip[0] -= sx * .04 * w; T.pelvis[0] += sx * 8 * w; T.chest[0] += sx * 17 * w; T.chest[2] -= sx * 9 * w; tip(o, w, -sx * .02, 0, 0, -sx * 12, -9 - 6 * m, -sx * (20 + 9 * m)); },
  // one leg kicked over the top tube to the other side
  cancan(o, T, w, q, m, t) {
    const i = q < 0 ? 0 : 1, sx = i ? -1 : 1, a = ss(0, .52, w), b = ss(.36, .98, w); nudge(T, w, CAN); T.tuck[i] = ss(0, .22, w); dangle(T, i, lerp(lerp(.05, .02, a), -.46 - .05 * m, b), lerp(lerp(-.70, -.34, a), -.30 + .09 * m + .02 * sin(t * 5), b), lerp(lerp(.06, .36, a), .46, b), lerp(8, -14, b)); T.knee[i] += .10 * w;
    T.hip[0] += sx * .08 * b; T.pelvis[0] -= sx * 17 * b; T.pelvis[2] += sx * 9 * b; T.chest[0] += sx * 10 * b; tip(o, w, sx * .02, 0, 0, sx * 11, -11 - 5 * m, -sx * (17 + 6 * m)); },
  // hands on the bars, the whole body flying out behind the bike
  superman(o, T, w, q, m, t) {
    nudge(T, w, FAR); const u = .85 + .15 * m; T.hip[0] -= q * .03 * w; T.hip[2] -= .10 * w; T.pelvis[0] += q * 7 * w; T.chest[0] -= q * 5 * w; T.pelvis[2] += q * 7 * w; T.chest[2] -= q * 5 * w; T.pelvis[1] += 6 * m * w; T.chest[1] -= 6 * m * w;
    for (let i = 0; i < 2; i++) { T.tuck[i] = ss(0, .40, w); const k = i ? -q : q; dangle(T, i, .10 + .10 * u * w - k * .03, lerp(-.56, -.08 + k * .05 + .04 * sin(t * 5 + i * 2.2), w), lerp(.02, -.76 - k * .03, w), lerp(10, 64, w)); } tip(o, w, 0, .02, .03, -q * 7, -6, q * 8); },
  // both feet off and spread wide
  nofoot(o, T, w, q, m, t) { nudge(T, w, STAR); for (let i = 0; i < 2; i++) { const k = i ? -q : q; T.tuck[i] = ss(0, .30, w); dangle(T, i, lerp(.10, .47 + .06 * m, w), lerp(-.68, -.44 + .10 * m + k * .05 + .03 * sin(t * 5.4 + i * 1.7), w), lerp(.05, .16 - k * .07, w), lerp(10, -8, w)); T.knee[i] -= .08 * w; } T.pelvis[2] += q * 5 * w; T.chest[2] -= q * 6 * w; tip(o, w, 0, 0, 0, -q * 9, -4, -q * 10); },
  // the bike hangs nose down beside the leg, the bars turned under the arm
  turndown(o, T, w, q, m, t) { nudge(T, w, DOWN); T.steer[0] = lerp(T.steer[0], -q * (122 + 8 * m + 3 * sin(t * 5)), w); T.hip[0] += q * .10 * w; T.pelvis[0] -= q * 24 * w; T.chest[0] -= q * 16 * w; T.chest[2] += q * 10 * w; T.pelvis[2] -= q * 8 * w; o.look -= q * 34 * w; tip(o, w, -q * .05, -.02, .02, -q * 24, 32 + 7 * m, q * (29 + 6 * m)); },
  // the bars turned back, and the head looks where one came from
  lookback(o, T, w, q, m, t) { nudge(T, w, LOOK); T.steer[0] = lerp(T.steer[0], q * (55 + 5 * m + 3 * sin(t * 5)), w); T.hip[0] -= q * .06 * w; T.pelvis[0] -= q * 13 * w; T.chest[0] -= q * 9 * w; T.chest[2] -= q * 4 * w; T.whip[0] += q * 22 * w; o.look -= q * 98 * w; tip(o, w, q * .02, 0, -.03, q * 20, -8 - 5 * m, -q * (34 + 8 * m)); },
};
/** tricks in which the bars turn far: the hands need more time */
const WIDE = {xup: 1.35, turndown: 1.35, lookback: 1.6}, EARLY = {xup: .24, turndown: .24, lookback: .26, superman: .25, cancan: .26, nofoot: .22};   // EARLY: so long before the ground the way back begins
export const fresh = () => ({id: '', name: '', q: 1, reach: 0, pull: 0, w: 0, more: 0, t: 0, look: 0, turn: 0, cork: 0, spin: 0, tilt: new Float64Array(6)});
/** one picture. Works on the pose T; what the bike and the whole do comes out as o.tilt, o.turn, o.cork, o.spin */
export function trick(o, T, M, dt) {
  const u = M.style, on = M.air && u >= 0 && u < 1, id = on ? M.styleName : '', slow = M.slow || .5; o.tilt.fill(0); o.look = 0; o.t = M.airT || 0;
  // another held trick begins when the hand or foot of the last one is back
  if (HELD[id] && id !== o.id && o.w < .04) { o.id = id; o.q = M.styleSide || 1; o.reach = o.pull = 0; }
  const hold = id !== '' && id === o.id && HELD[id] && u < .72 && M.airLeft > (EARLY[id] ?? .19); const far = WIDE[o.id] ?? 1; o.pull = near(o.pull, hold ? 1 / (far * clamp(slow * .42, .14, .24)) : -1 / (M.air ? far * clamp(slow * .36, .15, .20) : .12), .024, dt); o.reach += o.pull * dt;
  if (o.reach <= 0) { o.reach = 0; o.pull = max(0, o.pull); } else if (o.reach >= 1) { o.reach = 1; o.pull = min(0, o.pull); } o.w = ss(0, 1, o.reach); o.more = near(o.more, hold ? M.tweak || 0 : 0, .07, dt); if (!o.reach && !hold) o.id = ''; if (o.w > 0) HELD[o.id](o, T, o.w, o.q, o.more, o.t);
  // all the way around. Backwards the head is thrown back and the hips follow, forwards chin to chest; small in the middle, long again when the ground comes. A turn that the ground ends early runs out on the shorter way
  const back = id === 'backflip', fore = id === 'frontflip', side = id === 'spin' || id === 'truck', q = M.styleSide || 1; let cork = 0;
  if (back || fore) { const e = ss(.02, .97, u), small = ss(0, .24, u) * (1 - ss(.62, .90, u)), long = ss(.64, .88, u) * (1 - ss(.92, 1, u)); o.turn = (fore ? 360 : -360) * e; nudge(T, small, TUCK); nudge(T, long * .8, OPEN); T.gaze[1] += (fore ? -20 : 34) * ss(0, .14, u) * (1 - ss(.70, .96, u)); if (fore) { T.hip[2] -= .05 * small; T.pelvis[1] += 12 * small; T.hip[1] += .05 * small; } else { T.hip[2] += .06 * small; T.pelvis[1] -= 10 * small; } T.ride[5] += q * 7 * small * sin(u * 9); }
  else o.turn = abs(wrap(o.turn)) < .1 ? 0 : near(wrap(o.turn), 0, .05, dt);
  if (side) { const a = ss(0, .30, u) * (1 - ss(.34, .72, u)), b = ss(.40, .74, u) * (1 - ss(.82, 1, u)), mid = ss(0, .2, u) * (1 - ss(.74, 1, u)); o.look -= q * (52 * a - 14 * b); T.chest[0] -= q * (25 * a - 15 * b); T.pelvis[0] -= q * (9 * a - 7 * b); T.hip[1] -= .08 * mid; T.hip[0] -= q * .035 * mid; T.steer[0] -= q * 13 * a; T.whip[0] += q * 15 * mid; T.knee[q > 0 ? 1 : 0] += .24 * mid; T.gaze[1] -= 6 * b; cork = 17 * q * mid; }
  o.cork = near(o.cork, cork, .035, dt); if (abs(o.cork) < .02) o.cork = 0;
  o.spin = M.air ? M.spin?.angle || 0 : abs(wrap(o.spin)) < .1 ? 0 : near(wrap(o.spin), 0, .05, dt); o.name = o.w > .3 ? o.id : back || fore || side ? id : '';
}
/** the turn of rider and bike together, around the middle of the body; null: none */
export const whole = o => o.turn || o.cork || o.spin ? mm4(mm4(mt(0, MID, 0), mm4(mm4(my(-o.spin * RAD), mz(o.cork * RAD)), mx(o.turn * RAD))), mt(0, -MID, 0)) : null;
/** how far the hands have rolled around their grips when the bars stand so many degrees from straight: with crossed arms the palms look up */
export const rolled = steer => 2.21 * ss(28, 165, abs(wrap(steer))) + 0 * PI;
