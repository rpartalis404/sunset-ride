// BONES: from a few targets (where is the pelvis, how do chest and head turn, where are the balls of the feet, where are the wrists) to the 31 joints of a person, written as numbers for the shader.
// A pose (poses.js) fills in the targets, bones do the rest: knees and elbows by two-bone sums, half joints, a pelvis that gives way before a leg would be too short. Nothing is created here while the game runs.
// Local space of a person: feet at 0, +z ahead, +x to the person's own left, y up. Angles in radians: yaw turns to the left, pitch leans forward, roll leans to the right.
import {J, JN, D} from './body.js';
const {sin, cos, sqrt, max, min, abs} = Math;
export const M = new Float64Array(JN * 9), O = new Float64Array(JN * 3);   // the turn of each joint (three columns) and its place
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };

/** the turn of joint j: yaw, then pitch, then roll */
export function turn(j, yaw, pitch, roll) {
  const a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch), e = cos(roll), f = sin(roll), k = j * 9;
  M[k] = a * e + b * d * f; M[k + 1] = c * f; M[k + 2] = a * d * f - b * e; M[k + 3] = b * d * e - a * f; M[k + 4] = c * e; M[k + 5] = b * f + a * d * e; M[k + 6] = b * c; M[k + 7] = -d; M[k + 8] = a * c;
}
/** the same, but on top of the turn of joint i */
const q9 = new Float64Array(9);
export function turnOn(j, i, yaw, pitch, roll) {
  turn(j, yaw, pitch, roll); const k = j * 9, n = i * 9; for (let c = 0; c < 9; c += 3) { const x = M[k + c], y = M[k + c + 1], z = M[k + c + 2]; q9[c] = M[n] * x + M[n + 3] * y + M[n + 6] * z; q9[c + 1] = M[n + 1] * x + M[n + 4] * y + M[n + 7] * z; q9[c + 2] = M[n + 2] * x + M[n + 5] * y + M[n + 8] * z; } for (let c = 0; c < 9; c++) M[k + c] = q9[c];
}
/** joint j sits at (x, y, z) in the space of joint i */
export function hang(j, i, x, y, z) { const k = i * 9, n = i * 3, o = j * 3; const a = O[n] + M[k] * x + M[k + 3] * y + M[k + 6] * z, b = O[n + 1] + M[k + 1] * x + M[k + 4] * y + M[k + 7] * z, c = O[n + 2] + M[k + 2] * x + M[k + 5] * y + M[k + 8] * z; O[o] = a; O[o + 1] = b; O[o + 2] = c; }
export const put = (j, x, y, z) => { O[j * 3] = x; O[j * 3 + 1] = y; O[j * 3 + 2] = z; };
/** half way between two turns */
export function half(j, a, b, w = .5) {
  const k = j * 9, p = a * 9, q = b * 9; let x = mix(M[p + 3], M[q + 3], w), y = mix(M[p + 4], M[q + 4], w), z = mix(M[p + 5], M[q + 5], w), l = 1 / (sqrt(x * x + y * y + z * z) || 1); x *= l; y *= l; z *= l;
  let u = mix(M[p], M[q], w), v = mix(M[p + 1], M[q + 1], w), r = mix(M[p + 2], M[q + 2], w); const d = u * x + v * y + r * z; u -= d * x; v -= d * y; r -= d * z; l = 1 / (sqrt(u * u + v * v + r * r) || 1); u *= l; v *= l; r *= l;
  M[k] = u; M[k + 1] = v; M[k + 2] = r; M[k + 3] = x; M[k + 4] = y; M[k + 5] = z; M[k + 6] = v * z - r * y; M[k + 7] = r * x - u * z; M[k + 8] = u * y - v * x;
}
/** two bones from joint `up` to the point (tx, ty, tz). (fx, fy, fz): which way the front of the limb looks; a knee goes that way (bend 1), an elbow the other way (bend -1) */
export function limb(up, mid, lo, tx, ty, tz, fx, fy, fz, l1, l2, bend) {
  const o = up * 3, sx = O[o], sy = O[o + 1], sz = O[o + 2]; let nx = tx - sx, ny = ty - sy, nz = tz - sz, d = sqrt(nx * nx + ny * ny + nz * nz) || 1e-6; nx /= d; ny /= d; nz /= d; const most = (l1 + l2) * .9985, least = abs(l1 - l2) + .02; d = d > most ? most : d < least ? least : d;
  let q = fx * nx + fy * ny + fz * nz; fx -= q * nx; fy -= q * ny; fz -= q * nz; q = 1 / (sqrt(fx * fx + fy * fy + fz * fz) || 1e-6); fx *= q; fy *= q; fz *= q;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(0, l1 * l1 - a * a)) * bend, ex = nx * a + fx * h, ey = ny * a + fy * h, ez = nz * a + fz * h;   // the knee, seen from the hip
  const hx = fy * nz - fz * ny, hy = fz * nx - fx * nz, hz = fx * ny - fy * nx;   // its hinge
  bone(up, hx, hy, hz, -ex / l1, -ey / l1, -ez / l1); bone(lo, hx, hy, hz, -(nx * d - ex) / l2, -(ny * d - ey) / l2, -(nz * d - ez) / l2); put(lo, sx + ex, sy + ey, sz + ez); put(mid, sx + ex, sy + ey, sz + ez); half(mid, up, lo);
}
const bone = (j, x, y, z, u, v, w) => { const k = j * 9; M[k] = x; M[k + 1] = y; M[k + 2] = z; M[k + 3] = u; M[k + 4] = v; M[k + 5] = w; M[k + 6] = y * w - z * v; M[k + 7] = z * u - x * w; M[k + 8] = x * v - y * u; };

/* ---- targets, filled by a pose ---- */
export const T = {x: 0, y: 1, z: 2, yaw: 3, pitch: 4, roll: 5, cYaw: 6, cPitch: 7, cRoll: 8, hYaw: 9, hPitch: 10, hRoll: 11, shL: 12, shR: 13, kneeL: 14, kneeR: 15, L: 16, R: 22, armL: 28, armR: 37, palmL: 46, palmR: 47, yawL: 48, yawR: 49};   // L, R: ball of the foot x y z, yaw, pitch of the foot, pitch of the toes. armL, armR: wrist x y z, front of the arm x y z, hand: bend, twist, sideways. palmL, palmR: 0..1, how far the palm turns to the direction yawL, yawR
export const b = new Float64Array(50);
/** pelvis, waist, chest, neck and head stand: after this a pose may ask where the chest is */
export function spine(p) {
  const d = p.D; put(J.pelvis, b[0], b[1], b[2]); turn(J.pelvis, b[3], b[4], b[5]); turn(J.chest, b[6], b[7], b[8]); half(J.belly, J.pelvis, J.chest); hang(J.belly, J.pelvis, 0, d[D.belly] - d[D.pelvis], 0); hang(J.chest, J.belly, 0, d[D.chest] - d[D.belly], 0);
  turn(J.head, b[9], b[10], b[11]); half(J.neck, J.chest, J.head); hang(J.neck, J.chest, 0, d[D.neck] - d[D.chest], d[D.neckZ]); hang(J.head, J.neck, 0, d[D.head] - d[D.neck], d[D.headZ] - d[D.neckZ]);
  hang(J.shL, J.chest, d[D.shX], d[D.shY] - d[D.chest] + b[T.shL], d[D.shZ]); hang(J.shR, J.chest, -d[D.shX], d[D.shY] - d[D.chest] + b[T.shR], d[D.shZ]);
}
/** an arm by its angles, in the space of the chest: s = 1 left, -1 right. ahead: swung forward, out: away from the body, bend: the elbow, inward: how far the bent forearm turns to the middle */
export function arm(p, s, ahead, out, bend, inward = 0, hb = 0, ht = 0, hs = 0) {
  const k = J.chest * 9, sh = (s > 0 ? J.shL : J.shR) * 3, q = s > 0 ? T.armL : T.armR, l1 = p.D[D.upper], l2 = p.D[D.fore], so = sin(out), co = cos(out), ux = s * so, uy = -co * cos(ahead), uz = co * sin(ahead); let wx = -s * sin(inward), wy = 0, wz = cos(inward); let d = wx * ux + wy * uy + wz * uz; wx -= d * ux; wy -= d * uy; wz -= d * uz; d = 1 / (sqrt(wx * wx + wy * wy + wz * wz) || 1); wx *= d; wy *= d; wz *= d;
  const c = cos(bend), e = sin(bend), x = ux * l1 + (ux * c + wx * e) * l2, y = uy * l1 + (uy * c + wy * e) * l2, z = uz * l1 + (uz * c + wz * e) * l2;
  b[q] = O[sh] + M[k] * x + M[k + 3] * y + M[k + 6] * z; b[q + 1] = O[sh + 1] + M[k + 1] * x + M[k + 4] * y + M[k + 7] * z; b[q + 2] = O[sh + 2] + M[k + 2] * x + M[k + 5] * y + M[k + 8] * z;
  b[q + 3] = M[k] * wx + M[k + 3] * wy + M[k + 6] * wz; b[q + 4] = M[k + 1] * wx + M[k + 4] * wy + M[k + 7] * wz; b[q + 5] = M[k + 2] * wx + M[k + 5] * wy + M[k + 8] * wz; b[q + 6] = hb; b[q + 7] = ht; b[q + 8] = hs;
}
/** a hand by its place, in the space of joint `of` (its rest place included: 0, height over the hip joint). f: which way the front of the arm looks; an elbow that hangs down and back wants (0, .7, .7) */
export function hand(p, s, of, x, y, z, fx, fy, fz, hb = 0, ht = 0, hs = 0) {
  const q = s > 0 ? T.armL : T.armR; if (of < 0) { b[q] = x; b[q + 1] = y; b[q + 2] = z; b[q + 3] = fx; b[q + 4] = fy; b[q + 5] = fz; }
  else { const k = of * 9, n = of * 3; b[q] = O[n] + M[k] * x + M[k + 3] * y + M[k + 6] * z; b[q + 1] = O[n + 1] + M[k + 1] * x + M[k + 4] * y + M[k + 7] * z; b[q + 2] = O[n + 2] + M[k + 2] * x + M[k + 5] * y + M[k + 8] * z; b[q + 3] = M[k] * fx + M[k + 3] * fy + M[k + 6] * fz; b[q + 4] = M[k + 1] * fx + M[k + 4] * fy + M[k + 7] * fz; b[q + 5] = M[k + 2] * fx + M[k + 5] * fy + M[k + 8] * fz; }
  b[q + 6] = hb; b[q + 7] = ht; b[q + 8] = hs;
}
/** a foot: the place of its ball, where it points, heel up (+) or toes up (-), pitch of the toes */
export function foot(s, x, y, z, yaw, pitch = 0, toes = 0) { const k = s > 0 ? T.L : T.R; b[k] = x; b[k + 1] = y; b[k + 2] = z; b[k + 3] = yaw; b[k + 4] = pitch; b[k + 5] = toes; }
/** the pelvis gives way until both legs reach their feet; the softer of the two limits wins, so a walk rises and falls by itself */
export function settle(p, want) {
  const d = p.D, len = (d[D.thigh] + d[D.shin]) * .996, c = cos(b[3]), s = sin(b[3]), hx = d[D.hipX], drop = d[D.pelvis] - d[D.hip]; let y = want;
  for (let q = 0; q < 2; q++) { const k = q ? T.R : T.L, sd = q ? -1 : 1, fy = b[k + 3], fp = b[k + 4], back = d[D.ball] * cos(fp) - (d[D.ankle] - .02) * sin(fp), ax = b[k] - sin(fy) * back - (b[0] + c * hx * sd), az = b[k + 2] - cos(fy) * back - (b[2] - s * hx * sd), ay = b[k + 1] + .02 + (d[D.ankle] - .02) * cos(fp) + d[D.ball] * sin(fp); const flat = ax * ax + az * az, top = ay + (flat < len * len ? sqrt(len * len - flat) : 0) + drop - sd * hx * sin(b[5]) * cos(b[4]); const h = max(0, 1 - abs(y - top) / .03); y = min(y, top) - h * h * .0075; }
  b[1] = y;
}
/** legs, arms and hands, after spine() and all targets */
export function limbs(p) {
  const d = p.D, a = d[D.ankle] - .02, bl = d[D.ball], drop = d[D.hip] - d[D.pelvis];
  for (let q = 0; q < 2; q++) {
    const s = q ? -1 : 1, k = q ? T.R : T.L, hi = q ? J.hiR : J.hiL, th = q ? J.thR : J.thL, kn = q ? J.knR : J.knL, si = q ? J.siR : J.siL, ft = q ? J.ftR : J.ftL, to = q ? J.toR : J.toL, yaw = b[k + 3];
    hang(th, J.pelvis, s * d[D.hipX], drop, 0); hang(hi, J.pelvis, s * d[D.hipX], drop, 0); turn(ft, yaw, b[k + 4], 0); put(ft, b[k], b[k + 1] + .02, b[k + 2]); hang(ft, ft, 0, a, -bl);
    const out = yaw + s * b[q ? T.kneeR : T.kneeL], n = ft * 3, pk = J.pelvis * 9; limb(th, kn, si, O[n], O[n + 1], O[n + 2], sin(out) * .8 + M[pk + 6] * .35, .12, cos(out) * .8 + M[pk + 8] * .35, d[D.thigh], d[D.shin], 1); half(hi, J.pelvis, th); hang(ft, si, 0, -d[D.shin], 0); turn(to, yaw, b[k + 5], 0); hang(to, ft, 0, -a, bl);
    const w = q ? T.armR : T.armL, sh = q ? J.shR : J.shL, up = q ? J.upR : J.upL, el = q ? J.elR : J.elL, fo = q ? J.foR : J.foL, ha = q ? J.haR : J.haL; put(up, O[sh * 3], O[sh * 3 + 1], O[sh * 3 + 2]);
    limb(up, el, fo, b[w], b[w + 1], b[w + 2], b[w + 3], b[w + 4], b[w + 5], d[D.upper], d[D.fore], -1); half(sh, J.chest, up); hang(ha, fo, 0, -d[D.fore], 0); let twist = b[w + 7]; const to2 = b[q ? T.palmR : T.palmL]; if (to2 > 0) { const m = fo * 9, tw = b[q ? T.yawR : T.yawL], tx = sin(tw), tz = cos(tw); twist = mix(twist, clamp(Math.atan2(s * (M[m + 6] * tx + M[m + 8] * tz), -s * (M[m] * tx + M[m + 2] * tz)), -1.8, 1.8), to2); } turnOn(ha, fo, twist, b[w + 6], b[w + 8]);
  }
}
/** everything leans with the slope of the road, for whoever stands on wheels: joints 0..n turn forward by that angle around the point between the wheels */
export function tilt(angle, n = JN) { const c = cos(angle), s = sin(angle); for (let j = 0; j < n; j++) { const o = j * 3, k = j * 9, y = O[o + 1], z = O[o + 2]; O[o + 1] = y * c - z * s; O[o + 2] = y * s + z * c; for (let q = k; q < k + 9; q += 3) { const u = M[q + 1], v = M[q + 2]; M[q + 1] = u * c - v * s; M[q + 2] = u * s + v * c; } } }
/** where a joint is in the rest pose of a person: what the shader's corners are measured from */
export function rest(d) {
  const R = new Float64Array(JN * 3), set = (j, x, y, z) => { R[j * 3] = x; R[j * 3 + 1] = y; R[j * 3 + 2] = z; }; set(J.pelvis, 0, d[D.pelvis], 0); set(J.belly, 0, d[D.belly], 0); set(J.chest, 0, d[D.chest], 0); set(J.neck, 0, d[D.neck], d[D.neckZ]); set(J.head, 0, d[D.head], d[D.headZ]);
  for (const s of [1, -1]) { const q = s > 0 ? 'L' : 'R', x = s * d[D.shX], y = d[D.shY], z = d[D.shZ], h = s * d[D.hipX]; for (const n of ['sh', 'up']) set(J[n + q], x, y, z); for (const n of ['el', 'fo']) set(J[n + q], x, y - d[D.upper], z); set(J['ha' + q], x, y - d[D.upper] - d[D.fore], z); for (const n of ['hi', 'th']) set(J[n + q], h, d[D.hip], 0); for (const n of ['kn', 'si']) set(J[n + q], h, d[D.hip] - d[D.thigh], 0); set(J['ft' + q], h, d[D.ankle], 0); set(J['to' + q], h, .02, d[D.ball]); }
  return R;
}
/** joints from..to of one row, turned into the world: who = {x, y, z, th}, size below 1 while something grows out of the distance */
export function send(who, R, out, row, wide, from, to, size = 1) {
  const c = cos(who.th) * size, s = sin(who.th) * size, X = who.x, Y = who.y, Z = who.z;
  for (let j = from; j < to; j++) { const k = j * 9, n = j * 3, o = row * wide * 4 + j * 12, rx = R ? R[n] : 0, ry = R ? R[n + 1] : 0, rz = R ? R[n + 2] : 0, xx = M[k], xy = M[k + 1], xz = M[k + 2], yx = M[k + 3], yy = M[k + 4], yz = M[k + 5], zx = M[k + 6], zy = M[k + 7], zz = M[k + 8], tx = O[n] - xx * rx - yx * ry - zx * rz, ty = O[n + 1] - xy * rx - yy * ry - zy * rz, tz = O[n + 2] - xz * rx - yz * ry - zz * rz;
    out[o] = s * xz - c * xx; out[o + 1] = s * yz - c * yx; out[o + 2] = s * zz - c * zx; out[o + 3] = s * tz - c * tx + X; out[o + 4] = xy * size; out[o + 5] = yy * size; out[o + 6] = zy * size; out[o + 7] = ty * size + Y; out[o + 8] = -s * xx - c * xz; out[o + 9] = -s * yx - c * yz; out[o + 10] = -s * zx - c * zz; out[o + 11] = -s * tx - c * tz + Z; }
}
