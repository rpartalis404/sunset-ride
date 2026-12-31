// THE SHAPE OF THE SURFING WAVE, as numbers: the board, the camera and the tests ask here, and src/sea/water.js draws the same thing on the GPU, line by line, from the same table.
// Lifted from reference/wave.html, section 1. Plain JavaScript without three.js, so the rules and Node can use it.
//   the wave has a frame of its own: x toward the beach, y up, s along the crest, the way the rider goes. toWorld / toWave lead out of it and back
//   wave(s, u) -> [x, y, s, distance along the skin]    u = 0 flat water in front, .3 mid face, .59 tip of the lip, 1 behind the wave; below 0 the beach, above 1 the open sea
import {R} from '../shared/frame.js';
const {sin, cos, min, max, abs, floor, exp, hypot} = Math;
export const DRAW = 5, PACE = 7.5, TIP = 10, LIP = TIP / 17, LANDS = -2.4, SEA = .9;   // m/s: how fast water is drawn up into the wave, about how fast the break runs (only ages the foam); which point of a key is the tip of the lip; where the lip hits the water; height of the sea
/** where the wave is, now. Written by the ride (src/rules/surf-ride.js), read by everybody.
 *  t seconds, high meters, curl where the break stands along the crest, tube 0..1 how deep the barrel is (1: as deep as it can be), ox how far the whole wave has come toward the beach, flow meters of water drawn through it so far, swell 0..1 how much of the swell behind it shows */
export const now = {t: 0, high: 2, curl: 0, tube: .2, ox: 0, flow: 0, born: 1};
/* ---- its place in the world ---- */
export const HEAD = 199, X3 = [sin((HEAD - 90) * R), -cos((HEAD - 90) * R)], S3 = [sin(HEAD * R), -cos(HEAD * R)];   // it peels south and a little out to sea, as the swell bends over the bars. The rider's way over the ground stays parallel to the beach, because the wave comes in meanwhile
export const base = [0, 0];                                      // the world place of x = 0, s = 0, before anything has moved. Set once by the course
export const toWorld = (x, s, o = [0, 0]) => { const k = now.ox + x; o[0] = base[0] + X3[0] * k + S3[0] * s; o[1] = base[1] + X3[1] * k + S3[1] * s; return o; };
export const toWave = (wx, wz) => { const a = wx - base[0], b = wz - base[1]; return [a * X3[0] + b * X3[1] - now.ox, a * S3[0] + b * S3[1]]; };
/** the waterline as this frame sees it: a cubic in s, fitted once to the real one. out = meters from it, straight out to sea */
export const line = [0, 0, 0, 0], ACROSS = cos((HEAD - 174.8) * R), CALM = [98, 150];   // toward the beach the wave sinks into the near sea (src/shore/surf.js), which takes over at INNER meters
export const lineOf = s => line[0] + s * (line[1] + s * (line[2] + s * line[3])), out = (x, s) => (lineOf(s) - now.ox - x) * ACROSS;
/* ---- key shapes, old foam to open shoulder: [wave heights ahead of the break, then x,y of 16 points in hundredths of a wave height]. Right behind the crash the white water stands as high as the wave and sinks to half of it only further back, as in the films ---- */
export const KEYS = [
 [-70, 370,0, 320,0, 295,0, 278,1, 267,1, 258,2, 251,2, 244,3, 237,3, 230,4, 210,6, 170,8, 70,9, -70,7, -190,4, -320,1],
 [-30, 360,0, 310,0, 285,1, 268,2, 257,4, 250,7, 245,10, 240,13, 236,16, 231,19, 211,30, 170,37, 70,40, -70,30, -190,15, -320,4],
 [-14, 350,0, 295,0, 268,1, 254,3, 246,8, 241,14, 238,20, 235,27, 231,33, 226,39, 208,54, 168,66, 70,72, -72,53, -192,24, -320,6],
 [-7.6, 340,0, 275,0, 246,1, 231,4, 224,9, 220,17, 218,25, 215,34, 211,43, 206,52, 192,72, 158,88, 66,98, -74,71, -194,33, -320,9],
 [-5.8, 330,0, 250,-1, 190,-2, 135,3, 102,17, 102,36, 118,48, 140,46, 162,27, 178,-3, 204,40, 176,82, 66,104, -82,74, -196,35, -320,10],
 [-4.2, 320,-1, 220,-3, 100,-5, 24,7, -7,34, -5,64, 17,84, 62,84, 110,50, 140,-6, 165,40, 134,87, 34,110, -100,74, -200,36, -320,10],
 [-2.6, 310,-2, 195,-5, 85,-5, 15,9, -15,37, -13,69, 11,92, 58,92, 104,56, 130,-5, 144,40, 108,88, 18,115, -110,74, -200,36, -320,10],
 [-1.8, 310,-3, 188,-6, 82,-5, 15,9, -14,36, -13,67, 9,91, 48,96, 86,73, 112,35, 118,63, 84,102, -2,113, -120,71, -200,36, -320,10],
 [-1, 310,-3, 185,-6, 82,-5, 17,10, -11,36, -12,65, 5,88, 34,98, 63,90, 86,69, 87,88, 52,112, -25,107, -125,68, -200,36, -320,10],
 [-.2, 310,-3, 185,-6, 84,-4, 21,11, -5,36, -7,64, 3,84, 20,96, 36,100, 55,93, 50,104, 20,115, -45,101, -130,65, -200,36, -320,10],
 [.6, 320,-3, 185,-5, 88,-2, 29,13, 5,37, 0,63, 3,82, 10,94, 18,101, 27,103, 17,111, -8,112, -58,96, -130,64, -200,35, -320,10],
 [1.6, 320,-3, 190,-5, 97,0, 43,16, 20,39, 11,63, 8,81, 7,93, 7,100, 5,105, -8,107, -28,103, -66,90, -130,63, -200,34, -320,10],
 [3.6, 330,-2, 200,-3, 112,3, 64,20, 42,41, 28,61, 18,76, 11,86, 6,92, 0,95, -11,96, -29,93, -65,83, -125,60, -200,32, -320,9],
 [7, 340,-1, 220,0, 136,7, 90,22, 63,39, 43,55, 27,66, 16,73, 8,77, 0,79, -11,80, -28,78, -62,71, -120,54, -200,29, -320,8],
 [14, 350,0, 240,2, 160,9, 108,21, 76,33, 50,43, 30,49, 17,53, 8,55, 0,56, -12,57, -30,56, -62,52, -115,41, -195,23, -320,6],
 [45, 360,0, 260,2, 180,6, 125,13, 86,20, 55,26, 32,29, 18,31, 8,32, 0,33, -12,33, -30,33, -60,31, -110,25, -190,14, -320,4],
];
export const clampJ = (x, a, b) => min(b, max(a, x)), ease = (a, b, x) => { x = clampJ((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// table rows are packed around the break, where the shape changes fastest
export const NK = 96, NU = 128, warp = a => Math.asinh((a + 1.5) / 2), LO = warp(-70), SC = (NK - 1) / (warp(45) - LO), rowOf = a => (warp(a) - LO) * SC;
export const TABLE = new Float32Array(NK * NU * 4);   // x, y, distance along the skin, crest height
{
  const keys = KEYS.map(([, ...p]) => [500, 0, ...p, -500, 0].map(v => v / 100)), w = KEYS.map(k => warp(k[0])), P = keys[0].length / 2, last = keys.length - 1;
  const curve = (a, b, c, d, f) => .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
  for (let r = 0; r < NK; r++) {
    const x = LO + r / SC; let k = 0; while (k < last - 1 && x > w[k + 1]) k++;
    const f = clampJ((x - w[k]) / (w[k + 1] - w[k]), 0, 1), K = i => keys[clampJ(i, 0, last)], now = K(k).map((b, n) => curve(K(k - 1)[n], b, K(k + 1)[n], K(k + 2)[n], f));
    const row = []; let q = 0, crest = 0;
    for (let j = 0; j < NU; j++) {   // a smooth curve, broken at the tip so the lip stays sharp
      const v = j / (NU - 1) * (P - 1), i = Math.min(P - 2, Math.floor(v));
      const [X, Y] = [0, 1].map(c => { const p = n => now[n * 2 + c], a = p(i), b = p(i + 1); return curve(i === TIP || !i ? 2 * a - b : p(i - 1), a, b, i === TIP - 1 || i === P - 2 ? 2 * b - a : p(i + 2), v - i); });
      if (j) q += Math.hypot(X - row[j - 1][0], Y - row[j - 1][1]); row.push([X, Y, q]); crest = Math.max(crest, Y);
    }
    row.forEach(([X, Y, l], j) => TABLE.set([X, Y, l - 5 + (10 - q) * ease(.52, .74, j / (NU - 1)), crest], (r * NU + j) * 4));   // every row's distance runs from -5 to 5, so foam lines up along the wave
  }
}
export const SPLINE = [[1, -3, 3, -1], [4, 0, -6, 3], [1, 3, 3, -3], [0, 0, 0, 1]];   // cubic B-spline weights: smooth normals out of a coarse table
export function cell(r, u) {
  const y = clampJ(r, 0, NK - 1), x = clampJ(u, 0, 1) * (NU - 1), j = Math.floor(y), i = Math.floor(x), wy = weights(y - j, WY), wx = weights(x - i, WX), o = [0, 0, 0, 0];
  for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) { const k = (clampJ(j + m - 1, 0, NK - 1) * NU + clampJ(i + n - 1, 0, NU - 1)) * 4; for (let c = 0; c < 4; c++) o[c] += TABLE[k + c] * wy[m] * wx[n]; }
  return o;
}
const WX = [0, 0, 0, 0], WY = [0, 0, 0, 0], ROWS = [0, 0, 0, 0]; function weights(f, o) { for (let i = 0; i < 4; i++) { const q = SPLINE[i]; o[i] = (q[0] + f * (q[1] + f * (q[2] + f * q[3]))) / 6; } return o; }
/* the same for many places on ONE row, and only how far out they lie: column(r) once, then outOn(u). To find the height of the water, some fifty places are asked (level, behind) */
const column = r => { const y = clampJ(r, 0, NK - 1), j = Math.floor(y); weights(y - j, WY); for (let m = 0; m < 4; m++) ROWS[m] = clampJ(j + m - 1, 0, NK - 1) * NU; }, outOn = u => { const x = clampJ(u, 0, 1) * (NU - 1), i = Math.floor(x); weights(x - i, WX); let o = 0; for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) o += TABLE[(ROWS[m] + clampJ(i + n - 1, 0, NU - 1)) * 4] * WY[m] * WX[n]; return o; };
/* ---- the barrel. The table always holds one 2.2 wave heights deep. `tube` squeezes it: a crumbling wave has hardly any, and the hollow one opens and shuts as the rules say (roofAt) ---- */
export const KEEP = .2, WHOLE = 5.6;                             // the squeezed stretch begins .2 wave heights behind the break and is 5.6 long
export const squeeze = (a, k = now.tube) => a > -KEEP ? a : a > -KEEP - WHOLE * k ? -KEEP + (a + KEEP) / k : a + (k - 1) * WHOLE;
export const unsqueeze = (b, k = now.tube) => b > -KEEP ? b : b > -KEEP - WHOLE ? -KEEP + (b + KEEP) * k : b - (k - 1) * WHOLE;
export const tubeFor = (roof, high) => clampJ(roof / high / 2.1, .17, 1);
/* ---- the break changes speed with the rider, and spray in the air was thrown where the break was then: its last three seconds are kept ---- */
export const PAST = 32, past = new Float32Array(PAST); let path = [];   // path: [seconds, meters], newest first
export function curlAt(t) { let i = 0; while (i < path.length - 2 && path[i + 1][0] > t) i++; const [a, x] = path[i], [b, y] = path[i + 1]; return y + (x - y) * (t - b) / (a - b); }
/** the break stands at `at` now. A jump (another wave) forgets the past */
export function moveBreak(t, at) {
  const [t0, x0] = path[0] ?? [Infinity, 0];
  if (t < t0 || t > t0 + .5 || abs(at - x0) > 9) path = [[t, at], [t - 9, at - 9 * PACE]]; else if (t > t0) { path.unshift([t, at]); while (path.length > 2 && path[path.length - 2][0] < t - 4) path.pop(); }
  now.t = t; now.curl = at; for (let i = 0; i < PAST; i++) past[i] = curlAt(t - i * .1);
}
/** Distance ahead of the break in wave heights. The sines make the lip throw in uneven sections, as over a sandbar */
const uneven = s => 1.3 * sin(s * .11) + .6 * sin(s * .31 + 1);
export const ahead = (s, c = now.curl) => (s - c + uneven(s)) / now.high;
/** where to draw the break, so that a rider at s along the crest is p meters ahead of it */
export const breakAt = (s, p) => s - p + uneven(s);
export const CHOP = [[.055, .55, .21, 1.1], [.035, .9, -.62, 1.7], [.022, -.4, 1.27, 2.1]];   // height, then phase per meter in x, per meter in s, per second
export const LINES = 85, K1 = 2 * Math.PI / LINES, PERIOD = 16;  // one line of swell every 85 m and every 16 seconds: the quiet between two waves is exactly the swell's own
/** Open water: swell lines marching in, and chop sliding under them. The wave itself is one of these lines that stood up (`born`); the one behind it is the next wave */
export function sea(x, s, t = now.t) {
  const far = (1 + (ease(-16, -58, x) - 1) * now.born) * ease(-900, -300, x), p = .5 + .5 * cos(x * K1 + .35 * sin(s * .012) * ease(0, -170, x));
  return far * (p ** 3 * (1.15 + .4 * sin(s * .021 + x * .013)) - .25) + (1 - .8 * ease(16, 30, x) * now.born) * chop(x, s, t);
}
function chop(x, s, t) { let h = 0; for (let i = 0; i < CHOP.length; i++) { const q = CHOP[i]; h += q[0] * sin((x + now.flow) * q[1] + s * q[2] + t * q[3]); } return h; }
export const run = u => 30 * (exp(2.6 * max(-u, 0)) - 1) - 14 * (exp(5.6 * max(u - 1, 0)) - 1);   // past its ends the profile stretches on: in to the beach, out to the horizon
export const tall = (s, a) => now.high * (1 + .05 * sin(s * .047) + .03 * sin(s * .13 + 2)) * (1 - .9 * ease(20, 110, a));
/** THE surface, in the wave's own frame */
export function wave(s, u, t = now.t, c = curlAt(t)) {
  const a = ahead(s, c), [x, y, q] = cell(rowOf(squeeze(a)), u), h = tall(s, a), X = x * h + run(u);
  return [X, (y * h * now.born + sea(X, s, t) * (1 - .85 * now.born * ease(.03, .3, y))) * ease(...CALM, out(X, s)), s, q * h - run(u)];
}
/* the skin at u on the row that column() has chosen, into AT, leaving nothing behind */
const AT = [0, 0]; function skin(u, s, t, h) {
  const q = clampJ(u, 0, 1) * (NU - 1), i = Math.floor(q); weights(q - i, WX); let a = 0, b = 0; for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) { const k = (ROWS[m] + clampJ(i + n - 1, 0, NU - 1)) * 4, w = WY[m] * WX[n]; a += TABLE[k] * w; b += TABLE[k + 1] * w; }
  const x = a * h + run(u); AT[0] = x; AT[1] = (b * h * now.born + sea(x, s, t) * (1 - .85 * now.born * ease(.03, .3, b))) * ease(CALM[0], CALM[1], out(x, s));
}
/** how deep a place (in the wave's own frame) lies under the skin of the wave, in meters; minus: that far outside. The surfer's body asks this in every picture (rider/body-surf.js) */
export function depth(x, y, s, t = now.t) {
  const c = curlAt(t), a = ahead(s, c), h = tall(s, a); column(rowOf(squeeze(a))); let best = 1e9, u0 = 0;   // no inner function here: what it would keep between two calls is thrown away sixty times a second
  for (let i = 0; i <= 20; i++) { skin(i * .05, s, t, h); const p = AT[0] - x, q = AT[1] - y, d = p * p + q * q; if (d < best) { best = d; u0 = i * .05; } }
  for (let w = .025; w > .005; w /= 2) { const m = u0; for (let k = -1; k < 2; k += 2) { skin(m + k * w, s, t, h); const p = AT[0] - x, q = AT[1] - y, d = p * p + q * q; if (d < best) { best = d; u0 = m + k * w; } } }
  skin(u0 - .006, s, t, h); const ax = AT[0], ay = AT[1]; skin(u0 + .006, s, t, h); const bx = AT[0], by = AT[1]; skin(u0, s, t, h); return Math.sqrt(best) * ((bx - ax) * (y - AT[1]) - (by - ay) * (x - AT[0]) > 0 ? 1 : -1);
}
/** Height of the water at x, for whoever swims, sits or flies there: outside the curl it is a plain function of x */
export function level(x, s, t = now.t) {
  const c = curlAt(t), a = ahead(s, c), h = tall(s, a), X = u => outOn(u) * h + run(u); column(rowOf(squeeze(a)));
  // walk along the skin from the front until it has passed x. In front of the lip the face is met first, which is where a swimmer is
  let u0 = -.9; for (let u = -.88; u < 1.9; u += u > .1 && u < 1 ? .02 : .04) { if (X(u) <= x) { let lo = u0, hi = u, mid = u; for (let i = 0; i < 12; i++) { mid = (lo + hi) / 2; if (X(mid) <= x) hi = mid; else lo = mid; } return {y: wave(s, mid, t, c)[1], u: hi}; } u0 = u; } return {y: wave(s, u0, t, c)[1], u: u0};
}
/** the same from behind: the last place of the skin that lies at x. For whoever has just gone over the top */
export function behind(x, s, t = now.t) {
  const c = curlAt(t), a = ahead(s, c), h = tall(s, a), X = u => outOn(u) * h + run(u); column(rowOf(squeeze(a))); let u0 = 1.9; if (X(u0) >= x) return {y: wave(s, u0, t, c)[1], u: u0};
  for (let u = 1.86; u > -.9; u -= u < 1.02 ? .02 : .04) { if (X(u) >= x) { let lo = u, hi = u0, mid = u; for (let i = 0; i < 12; i++) { mid = (lo + hi) / 2; if (X(mid) >= x) lo = mid; else hi = mid; } return {y: wave(s, mid, t, c)[1], u: lo}; } u0 = u; } return level(x, s, t);
}
/** place on the profile for the rider of the rules: p meters ahead of the curl, h on the face (1 the lip, 0 its foot, `wall` meters below it along the water) */
export function uAt(p, h, wall) {
  const H = now.high, row = rowOf(squeeze(p / H)), skin = [[LIP, 0]]; let way = 0, upright = 0, last = cell(row, LIP);
  for (let u = LIP - .005; u > 0; u -= .005) { const c = cell(row, u); way += hypot(c[0] - last[0], c[1] - last[1]) * H; if (c[0] < last[0]) upright = way; skin.push([u, way]); last = c; }
  const want = (1 - h) * (wall - ease(-2, 1.3, p) * upright) * (1 - .10 * ease(-2, 1.3, p)) + upright;   // nobody rides on the overhang: the top of the face is where the wall stands upright, or the rider hangs from the roof. In front of the break the same way of the thumb spans only what is left below that: hands off, he rides a third of the way up, as surfers in the pocket do
  let i = 1; while (i < skin.length - 1 && skin[i][1] < want) i++;
  const [u0, d0] = skin[i - 1], [u1, d1] = skin[i]; return u0 + (u1 - u0) * clampJ((want - d0) / (d1 - d0), 0, 1);
}
