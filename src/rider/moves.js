// MOVES as numbers. A pose is a list of channels: how far the hips, hands, feet ... are from the stance. A move is a few named moments of such offsets with smooth curves through them, written as text.
// Centimeters and degrees in the text, meters and degrees in the pose. No state: the same time always gives the same pose, and sampling creates nothing.
import {curve, read, ease} from './kit.js';
const {sin, abs, min, max, PI} = Math;
/* hip side,up,along | pelvis yaw (0 toe side, 90 forward), tilt, roll | chest twist, bend, side: added to the pelvis | gaze yaw, pitch, tilt | h0 lead hand, h1 trail hand: from the chest
   f0 f1 foot on the ride: x, lift, z, yaw, heel up, roll | ride x,y,z,yaw,nose down,roll | nose up | flip whip steer crank | over: the board alone nose over tail (degrees, nose up) around a point across, above the deck, along | tilt leans the ride only, lean the whole body | hold hands on the bars | hug hands,head move with the chest
   tuck feet carried by the hips at air0 air1 | step feet on the ground at at0 at1 | breath. Each channel: how many numbers are cm, then defaults */
const groups = s => Object.fromEntries(s.split(',').map(g => { const [k, ...v] = g.trim().split(/\s+/); return [k, v.map(x => isNaN(x) ? x : +x)]; }));
export const CH = groups('hip 3 0 0 0, pelvis 0 0 0 0, chest 0 0 0 0, gaze 0 90 0 0, h0 3 0 0 0, h1 3 0 0 0, f0 3 0 0 0 90 0 0, f1 3 0 0 0 90 0 0, ride 3 0 0 0 0 0 0, nose 0 0, flip 0 0, whip 0 0, over 3 0 0 0 0, steer 0 0, crank 0 0, tilt 0 0, lean 0 0, curl 0 .35 .4, elbow 0 0 0, knee 0 0 0, hold 0 0 0, hug 0 0 0 0, tuck 0 0 0, air0 3 0 0 0 0, air1 3 0 0 0 0, step 0 0 0, at0 3 0 0 0, at1 3 0 0 0, breath 0 0');
const AT = {}, NAMES = Object.keys(CH), meters = (g, v, c) => c < CH[g][0] ? v / 100 : v; let size = 0; for (const g of NAMES) { AT[g] = size; size += CH[g].length - 1; } export const SIZE = size, where = (g, c = 0) => AT[g] + c;
/** a pose: every channel by name, all of them in one row of numbers (flat), left and right as pairs */
export const blank = () => { const flat = new Float64Array(SIZE), p = {flat, floor: 0}; for (const g of NAMES) { p[g] = flat.subarray(AT[g], AT[g] + CH[g].length - 1); CH[g].slice(1).forEach((d, c) => { p[g][c] = meters(g, d, c); }); } p.f = [p.f0, p.f1]; p.h = [p.h0, p.h1]; p.air = [p.air0, p.air1]; p.at = [p.at0, p.at1]; return p; };
/** offsets as text, ready to be added again and again */
export const offset = s => { const g = groups(s), i = [], v = []; for (const k in g) g[k].forEach((x, c) => { if (x) { i.push(AT[k] + c); v.push(meters(k, x, c)); } }); return {i: Int16Array.from(i), v: Float64Array.from(v)}; };
export const nudge = (p, w, o) => { const {i, v} = o, f = p.flat; for (let k = 0; k < i.length; k++) f[i[k]] += v[k] * w; };
export const copy = (to, from) => { to.flat.set(from.flat); to.floor = from.floor; };
/** one pose turning into another */
export const blend = (to, a, b, w) => { const x = a.flat, y = b.flat, o = to.flat; for (let i = 0; i < SIZE; i++) o[i] = x[i] + (y[i] - x[i]) * w; to.floor = a.floor || b.floor; };
// the same pose for a rider rolling tail first: mirrored front to back, left and right limbs trade places
const SIGN = Float64Array.from({length: SIZE}, () => 1), FROM = Int16Array.from({length: SIZE}, (_, i) => i), spare = new Float64Array(SIZE);
for (const [g, s] of Object.entries({hip: [1, 1, -1], pelvis: [-1, 1, -1], chest: [-1, 1, -1], gaze: [-1, 1, -1], h0: [1, 1, -1], h1: [1, 1, -1], f0: [1, 1, -1, -1, 1, -1], f1: [1, 1, -1, -1, 1, -1], ride: [1, 1, -1, -1, -1, 1], at0: [1, 1, -1], at1: [1, 1, -1], nose: [-1], over: [1, 1, -1, -1]})) s.forEach((x, c) => { SIGN[AT[g] + c] = x; });
for (const g of ['h', 'f', 'air', 'at']) for (let c = 0; c < CH[g + 0].length - 1; c++) { FROM[AT[g + 0] + c] = AT[g + 1] + c; FROM[AT[g + 1] + c] = AT[g + 0] + c; } for (const g of ['curl', 'elbow', 'knee', 'hold', 'tuck', 'step', 'hug']) { FROM[AT[g]] = AT[g] + 1; FROM[AT[g] + 1] = AT[g]; }
export const mirror = p => { const f = p.flat; spare.set(f); for (let i = 0; i < SIZE; i++) f[i] = spare[FROM[i]] * SIGN[i]; return p; };

export const BASE = {}, MOVES = {};
export const stance = (name, text) => { const b = groups(text), p = BASE[name] = blank(); for (const g in b) b[g].forEach((v, c) => { p[g][c] = meters(g, v, c); }); };
stance('skate', 'hip 4.5 84 -3, pelvis 34 9 0, chest 25 14 0, gaze 84 -5 0, h0 23 -34 22, h1 -30 -32 -21, f0 -1.8 0 17.5 30, f1 -2 0 -21.5 -4, elbow .05 0');
stance('bike', 'hip 0 96 -34, pelvis 90 30 0, chest 0 18 0, gaze 90 -4 0, f0 0 0 0 86, f1 0 0 0 94, hold 1 1, curl 1.45 1.45, elbow .42 .40');
stance('walk', 'hip 0 89.5 1, pelvis 90 5 0, chest 0 3 0, gaze 90 -4 0, h0 22 -45 5, h1 -22 -45 5, f0 0, f1 0, curl .5 .5');
stance('surf', 'hip 5 61 -7, pelvis 26 24 0, chest 28 20 0, gaze 82 -4 0, h0 -21 -13 46, h1 -18 8 -46, elbow .3 0, f0 -2 0 20 32, f1 -2 0 -40 6, curl .3 .35');
/* move: stance seconds | options: loop, air from to (the part between take-off and touchdown), hang from to (the part that stretches in a long jump).   ~ sway: channel.index amount cycles phase [from to].   + borrow another move's phases.   phase: name time | channels, left out = 0 */
const TABLE = `
_pop skate 0
 crouch .42, hip 3 -31 -4, pelvis -6 20, chest 0 19, gaze 0 2, h0 27 -3 8, h1 -13 3 -6, f0 0 0 -7.5, f1 0 0 -11.5 -4 6, knee .10 .06
 press .5, nose 0
 pop .6, hip 0 6 -2, pelvis -8 -7, chest -12 -13, h0 9 4 6, h1 -9 8 -8, nose 31, f1 0 0 -11.5 -4 28, flip 0
_land skate 0
 reach 1.14, hip 0 -8, pelvis 0 4, chest 3 4, gaze 0 -13, h0 15 10 10, h1 -15 24 -6, nose -3, knee .06 .03, f0 0 0 6, f1 0 0 -6, ride 0
 touch 1.21, nose 0
 settle 1.72, h0 3 5 2, h1 -3 3 -2, f0 0 0 2, f1 0 0 -3
push skate 2
 glide 0, hip 0, pelvis 0, chest 0, f0 0, h0 0, h1 0
 load .60, hip -3 -5 11, pelvis 34 14, chest -12 10, gaze 2 0, h0 5 5 24, h1 1 7 -20, f0 0 0 -2 40
 drive 1.0, hip -4 -8 13, pelvis 44 21, chest -10 13, gaze 2 3, h0 6 7 19, h1 -2 9 -23, f0 0 0 -3 46
 out 1.30, hip -3 -6 15, pelvis 48 19, chest 12 6, h0 2 11 -30, h1 5 13 38, f0 0 0 -3 46
 home 1.72, hip -1 -2 7, pelvis 16 7, chest 6 2, h0 3 7 -8, h1 -3 7 10, f0 0 0 -1 15
stride skate 1, loop 1
 touch 0, hip -4 -14 11, pelvis 48 24 3, chest -21 11 0, h0 5 2 -22, h1 3 1 26, f0 0 0 -2 44
 deep .17, hip -3 -19 16, pelvis 40 29 1, chest -3 15 -5, h0 10 13 -50, h1 12 12 54, f0 0 0 -2 46
 float .34, hip -4 -15 15, pelvis 40 27 -3, chest 2 14 -5, h0 11 15 -53, h1 14 14 57, f0 0 0 -2 46
 pass .60, hip -6 -8 11, pelvis 53 19 -3, chest -20 8 1, h0 4 -3 -18, h1 3 -3 28, f0 0 0 -2 44
 reach .82, hip -5 -5 8, pelvis 60 14 0, chest -38 4 4, h0 -4 12 12, h1 -6 13 -9, f0 0 0 -2 44
ollie skate 1.95, air .6 1.22, hang .86 1.02
 + _pop
 rise .72, hip 0 -5 -1, nose 27, f0 1 0 5 -6 6 -10, f1 0 0 -10 -4 16, h0 15 23 4, h1 -8 29 -9
 peak .88, h0 20 25 2, h1 -13 30 -4, hip 2 -35, pelvis -8 14, chest -10 15, gaze 0 -12, nose 1, f0 0 0 6, f1 0 0 -6, knee .3 .25, ride 0 0 0 5 0 -7
 float 1.0, h0 24 18 -3, h1 -17 24 5, hip 3 -32 1, pelvis -5 11, chest -3 10, nose -9, ride 0 0 0 7 0 -10, knee .26 .32
 + _land
hop skate 1.8, air .6 1.22, hang .86 1.02
 load .5, hip 1 -9, chest 0 6
 off .6, hip 0 2 -1, chest 0 -4, h0 3 3 2, h1 -3 5, nose 5
 peak .88, hip 1 -13, pelvis -2 5, chest -2 6, gaze 0 -9, h0 10 12 3, h1 -9 15 -4, nose -3
 float 1.0, hip 1.5 -12, h0 12 9 1, h1 -10 12 -2
 reach 1.14, hip 0 -3, h0 10 9 2, h1 -8 10 -1, nose 0
 settle 1.6, h0 2 2, h1 -2 2
kickflip skate 1.95, air .6 1.26, hang 1.03 1.1
 + _pop
 flick .73, hip 0 -6 -1, nose 20, f0 14 10 10 6 20 -14, f1 0 9 -9 -4 14, h0 17 23 2, h1 -10 30 -8
 float .92, h0 28 27 -5, h1 -21 33 6, hip 3 -22, pelvis -10 12, chest -10 17, gaze -6 -24, nose 0, f0 5 17 13 10 4, f1 -1 16 -10 -4 6, knee .45 .4
 spun 1.02, flip -360
 catch 1.07, f0 0 0 5, f1 0 0 -6, hip 0 -19
 + _land
slide skate 3.1, hang 1.3 2.1
 ~ hip.0 1.4 7 0 1 2.2, chest.2 5 7 .2 1 2.2, h0.1 7 7 .1 1 2.2, h1.1 7 7 .6 1 2.2, ride.3 1.6 9 0 1 2.2
 lock .97, hip 1 -9, h0 22 12 2, h1 -18 14
 slide 1.3, h0 27 -5 -2, h1 -33 -7 0, elbow -.06 -.12, hip 3 -20 -2, pelvis -10 12, chest -6 13, gaze 0, knee .1 .1
 ready 2.1, h0 26 -4 -1, h1 -34 -6 0, elbow -.06 -.14, hip 3 -24 -4, chest 2 15
`;
/** reads a table like the one above and adds its moves */
export function addMoves(table) {
  let m; const fresh = []; for (const line of table.trim().split('\n')) {
    const [head, ...rest] = line.split(','), [name, ...a] = head.trim().split(/\s+/), g = rest.length ? groups(rest.join()) : {};
    if (line[0] !== ' ') { m = MOVES[name] = {stance: a[0], T: +a[1], phases: [], sway: {}, c: null}; fresh.push(m); for (const k in g) m[k] = g[k].length > 1 ? g[k] : g[k][0]; }
    else if (name === '~') m.sway = g; else if (name === '+') m.phases.push(...MOVES[a[0]].phases); else m.phases.push({name, t: +a[0], g});
  }
  for (const m of fresh) m.phases.sort((a, b) => a.t - b.t);
}
addMoves(TABLE);
/** overlap: chest and hands follow the hips, the eyes arrive first */
const LAG = {chest: .02, h0: .045, h1: .06, gaze: -.09};
function compile(m) {
  const out = []; for (const g of NAMES) CH[g].slice(1).forEach((_, c) => {
    let k = m.phases.filter(p => p.g[g]).map(p => [p.t, meters(g, p.g[g][c] ?? 0, c)]), w = m.sway[g + '.' + c]; if (!k.some(x => x[1]) && !w) return; if (!k.length) k = [[0, 0]];
    if (m.loop) k = [-1, 0, 1].flatMap(n => k.map(([t, v]) => [t + n * m.T, v])); else { if (k[0][0] > 0) k.unshift([0, 0]); if (k.at(-1)[0] < m.T) k.push([m.T, /flip|whip/.test(g) || g === 'over' && c === 3 ? k.at(-1)[1] : 0]); }   // every move starts and ends in its stance, so moves can follow each other
    out.push({...curve(k), at: AT[g] + c, lag: LAG[g] ?? 0, sway: w ? [meters(g, w[0], c), w[1], w[2] ?? 0, w[3] ?? 0, w[4] ?? 0] : null});
  }); return out;
}
/** the whole pose of a move at time t */
export function sample(name, t, out) {
  const m = MOVES[name], c = m.c ??= compile(m), f = out.flat, T = m.T; f.set(BASE[m.stance].flat); out.floor = 0;
  for (let i = 0; i < c.length; i++) { const q = c[i]; let x = t - q.lag; if (m.loop) x = (x % T + T) % T; let v = read(q, x); const w = q.sway; if (w) v += w[0] * sin((t / T * w[1] + w[2]) * 2 * PI) * (w[4] ? ease((t - w[3]) / .25) * (1 - ease((t - w[4]) / .25)) : 1); f[q.at] += v; }
  return out;
}
/** from the time since take-off and the time left to the moment of the move: a small hop plays it faster, a long flight stretches the middle, and it never stands still */
export function airtime(name, since, left) { const {air: [a, b], hang: [p, q]} = MOVES[name], all = since + left; if (all <= b - a) return a + since * (b - a) / all; const mid = all - (b - a) + q - p; return since < p - a ? a + since : left < b - q ? b - left : p + (since - p + a) * (q - p) / mid; }
/** how deep the knees are after so many seconds of holding the key: 25 cm in 200 ms, then slowly the rest */
export const sinking = held => .42 * (.74 * (1 - 2 ** (-held / .055)) + .26 * min(1, held / .55));
/** a landing: the knees catch the fall at the speed it has (T: the time that takes, see gives), and push up again in .4 s with a little too much */
export const spring = (x, T = .11) => { if (x <= 0) return 0; if (x < T) { const u = 1 - x / T; return 1 - u * u; } const y = x - T; return y < .41 ? 1 - 1.05 * ease(y / .41) : -.05 * (1 - ease((y - .41) / .3)); };
/** how long the knees need to use up a fall of `hit` meters a second on `a` meters */
export const gives = (a, hit) => max(.09, min(.20, 2 * a / max(.5, hit)));
export {ease, abs, max, curve, read};
