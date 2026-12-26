// CYPRESSES COMBED BY THE WIND, seen from the water: the closed dark belt that ends Golden Gate Park, and the trees of Sutro Heights above the Cliff House.
// A tree here is a dome of flat plates of leaves, each plate a shell that only shows its side toward the sea: some twenty-five triangles, and a few loose sprays that break its outline. Behind them hangs a dark curtain, so that no sky shines through between trunks.
//   const g = new Pads(); g.pad(...); g.mesh(name, max)          tree(g, ...)          parkEdge(shore) -> meshes          skyline(...) and groves(...): the high trees behind it
import * as THREE from 'three/webgpu';
import {Fn, Discard, vec2, vec3, float, attribute, varying, positionWorld, cameraPosition, mix, smoothstep, abs, dot, normalize, clamp} from 'three/tsl';
import {W, D3, rnd, ss, lerp, clamp01} from '../shared/base.js';
import {noi} from '../shared/noise.js';
import {scene, toView} from '../shared/sky.js';
import {LIGHT} from '../shared/device.js';
const {sin, cos, min, max, exp, hypot, floor, round} = Math;
/* ---- the leaves: dark in the depth of a plate, a dull green where the light comes to them; torn edges. tone = light, hue, 1 for a plate that may be torn ---- */
let leafM = null; const material = () => { if (leafM) return leafM; const m = leafM = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide, roughness: .96}), t = varying(attribute('tone', 'vec3')), N = normalize(varying(attribute('normal', 'vec3'))), p = positionWorld, along = p.z.sub(p.x.mul(.35));
  const q1 = noi(vec2(along.mul(.0131), p.y.mul(.021).add(p.x.mul(.009)))), q2 = noi(vec2(along.mul(.083).add(p.y.mul(.031)), p.y.mul(.121).add(p.x.mul(.013)))), q3 = noi(vec2(along.mul(.036).sub(p.y.mul(.017)), p.y.mul(.050).add(.31))), tuft = q2.r.mul(.56).add(q3.g.mul(.44)), up = t.x;
  m.normalNode = toView(normalize(N.add(vec3(q2.r.sub(.5).mul(1.3), tuft.sub(.44).mul(2.0), q3.g.sub(.5).mul(1.8)))));
  const deep = vec3(.0065, .0115, .0070), body = mix(vec3(.018, .037, .020), vec3(.040, .055, .022), t.y), light = mix(vec3(.044, .078, .037), vec3(.092, .110, .043), t.y), lit = smoothstep(.30, .86, tuft.mul(.80).add(up.mul(.52)).add(q1.r.sub(.5).mul(.80)).sub(.12));
  const c = mix(mix(deep, body, smoothstep(0, .55, lit)), light, smoothstep(.45, 1, lit)), V = normalize(p.sub(cameraPosition));
  m.colorNode = Fn(() => { Discard(t.z.greaterThan(.5).and(tuft.oneMinus().mul(.86).add(q1.g.mul(.14)).greaterThan(abs(dot(N, V)).mul(.95).add(.42).sub(clamp(t.z.sub(1), 0, 1).mul(.17))))); return c; })(); m.aoNode = up.mul(.7).add(.3); return m; };
export class Pads {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  /** o: the middle in the world; F: the way to the eye, level, [x, z]; rs, ry, rf: half widths to the side, up, toward the eye. lo, hi: how much light reaches its lower and its upper side; hue 0..1; tips: loose sprays; roll: how it hangs */
  pad(o, F, rs, ry, rf, {seed = 1, lo = .12, hi = 1, hue = .3, tips = 5, roll = 0} = {}) {
    if (LIGHT) tips >>= 1; const {p, n, t, i} = this, k0 = p.length / 3, S = [-F[1], F[0]], m = LIGHT ? 4 : 5, T = [-.55, .16, .80], cr = cos(roll), sr = sin(roll), put = (s0, u0, f, ns0, nu0, nf, tone, solid) => { const s = s0 * cr - u0 * sr, u = s0 * sr + u0 * cr, ns = ns0 * cr - nu0 * sr, nu = ns0 * sr + nu0 * cr; p.push(o[0] + S[0] * s + F[0] * f, o[1] + u, o[2] + S[1] * s + F[1] * f); const x = S[0] * ns + F[0] * nf, z = S[1] * ns + F[1] * nf, l = hypot(x, nu, z) || 1; n.push(x / l, nu / l, z / l); t.push(tone, hue, solid); };
    for (let r = 0; r < 3; r++) for (let j = 0; j <= m; j++) { const a = lerp(-1.75, 1.75, j / m), b = T[r], q = .78 + .42 * rnd(seed * 29 + r * 11 + j), cs = cos(b), sn = sin(b); put(sin(a) * cs * rs * q, sn * ry * (r ? q : .85), cos(a) * cs * rf * q, sin(a) * cs * ry / rs, sn + .12, cos(a) * cs * ry / rf, lerp(lo, hi, clamp01((sn + .55) / 1.4)), 1); }
    put((rnd(seed * 7) - .5) * rs * .7, ry * (.90 + .3 * rnd(seed * 3)), -rf * .25, 0, 1, .15, hi, 1);
    for (let r = 0; r < 2; r++) for (let j = 0; j < m; j++) { const k = k0 + r * (m + 1) + j; i.push(k, k + 1, k + m + 2, k, k + m + 2, k + m + 1); } for (let j = 0; j < m; j++) i.push(k0 + 2 * (m + 1) + j, k0 + 2 * (m + 1) + j + 1, k0 + 3 * (m + 1));
    // sprays: one leafy triangle each
    for (let k = 0; k < tips; k++) { const q = c => rnd(seed * 131 + k * 17 + c), a = lerp(-1.5, 1.5, (k + q(1)) / tips), b = .22 + 1.05 * q(2), cs = cos(b), sn = sin(b), s = sin(a) * cs * rs * .95, u = sn * ry * .95, f = cos(a) * cs * rf * .8, l = (.45 + .80 * q(3)) * (.35 + .45 * ry), w = .14 + .14 * q(4) + .05 * ry, ls = sin(a) * .55 + (q(5) - .5) * 1.1, lu = .30 + .85 * q(6), d = hypot(ls, lu) || 1, ex = ls / d * l, ey = lu / d * l, tone = lerp(lo, hi, .55 + .45 * sn), e = p.length / 3, ns = sin(a) * cs, nf = cos(a) * cs;
      put(s - ey / l * w, u + ex / l * w, f, ns, sn, nf, tone * .8, 0); put(s + ey / l * w, u - ex / l * w, f, ns, sn, nf, tone * .8, 0); put(s + ex, u + ey, f - .35 * l, ns, sn + .3, nf, tone, 0); i.push(e, e + 1, e + 2); }
  }
  /** a tuft of leaves for trees farther off: eight triangles, its rim torn by the same noise */
  puff(o, F, rs, ry, {seed = 1, lo = .1, hi = 1, hue = .3, n: m = 8, roll = 0} = {}) { const {p, n, t, i} = this, k = p.length / 3, S = [-F[1], F[0]], cr = cos(roll), sr = sin(roll); p.push(o[0] + F[0] * ry * .6, o[1], o[2] + F[1] * ry * .6); n.push(F[0] * .92, .38, F[1] * .92); t.push(lerp(lo, hi, .60), hue, 1.6); for (let j = 0; j < m; j++) { const a = (j + .5 + .5 * (rnd(seed * 37 + j) - .5)) / m * 6.283, q = .66 + .68 * rnd(seed * 31 + j), c = cos(a) * rs * q, u = sin(a) * ry * q, s = c * cr - u * sr, y = c * sr + u * cr; p.push(o[0] + S[0] * s, o[1] + y, o[2] + S[1] * s); n.push(S[0] * cos(a) + F[0] * .08, sin(a), S[1] * cos(a) + F[1] * .08); t.push(lerp(lo, hi, sin(a) * .5 + .5), hue, 1.6); i.push(k, k + 1 + j, k + 1 + (j + 1) % m); } }
  /** a trunk or a bough, a thin dark strip toward the eye */
  bough(A, B, w0, w1, F, tone = .25) { const {p, n, t, i} = this, k = p.length / 3, S = [-F[1], F[0]]; for (const [P, w] of [[A, w0], [B, w1]]) for (const s of [-1, 1]) { p.push(P[0] + S[0] * s * w, P[1], P[2] + S[1] * s * w); n.push(F[0] + S[0] * s * .8, .1, F[1] + S[1] * s * .8); t.push(tone, .95, 0); } i.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  /** the dark curtain behind: P = [[x, y0, y1, z], ...] */
  curtain(P, F) { const {p, n, t, i} = this; P.forEach(([x, y0, y1, z], j) => { const k = p.length / 3; p.push(x, y0, z, x, y1, z); n.push(F[0], .1, F[1], F[0], .4, F[1]); t.push(0, .1, 0, .08, .1, 0); if (j) i.push(k - 2, k, k + 1, k - 2, k + 1, k - 1); }); }
  mesh(name, max = 0, data = {}) { const g = new THREE.BufferGeometry(), A = THREE.Float32BufferAttribute; g.setAttribute('position', new A(this.p, 3)); g.setAttribute('normal', new A(this.n, 3)); g.setAttribute('tone', new A(this.t, 3)); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, material()); m.name = name; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; m.userData = {noAO: true, max, ...data}; scene.add(m); return m; }
}
/** one tree. at(s, y, f): from meters to the side, up from its foot, toward the eye, to the world. h: its height, r: half its width, from: below this height the row before it hides it */
export function tree(G, at, F, h, r, {id = 1, hue = .3, from = 0, flat = 0} = {}) {
  const q = k => rnd(id * 53 + k), tilt = (q(1) - .5) * .30, pad = (s, y, f, rs, ry, lo, hi, k, tips) => G.pad(at(s, y, f), F, rs, ry, rs * .78, {seed: id * 11 + k, lo, hi, hue: clamp01(hue + (q(k + 30) - .5) * .22), tips, roll: tilt + (q(k + 40) - .5) * .36 - s / r * .22});
  if (flat) {   // an old one that stands above the others: a leaning trunk and wide plates with the sky between them
    const lean = (q(2) - .5) * 2.4; G.bough(at(0, max(0, from - 1), 0), at(lean, h - .8, -.5), .34, .10, F); const n = 3 + round(q(3)); for (let k = 0; k < n; k++) { const y = h - .5 - k * (1.45 + .5 * q(k + 5)), side = (k & 1 ? 1 : -1) * (.25 + .4 * q(k + 9)) * r * min(1, k * .7), w = r * (k ? .62 + .36 * q(k + 13) : .56), x = lean * y / h + side; if (y < from - 1) break; pad(x, y, .2 * k, w, .50 + .22 * q(k + 17), .14, k ? .78 : 1, k, 7); if (k) G.bough(at(lean * (y - 1.4) / h, y - 1.4, -.2), at(x, y, 0), .13, .07, F); }
    return; }
  const rows = [[1, .0, .60, .95], [2, .48, .60, 1.15], [3, .76, .54, 1.35]]; let y = h, k = 0;
  for (const [n, out, wide, ry0] of rows) { const ry = ry0 * (.78 + .44 * q(k + 60)) * min(1.2, .5 + r * .14), drop = k ? .9 : 0; for (let j = 0; j < n; j++) { const u = n === 1 ? (q(3) - .5) * .5 : (j / (n - 1) * 2 - 1) * out + (q(k * 5 + j + 70) - .5) * .28, w = r * wide * (.82 + .38 * q(k * 5 + j + 80)), Y = y - ry * .75 - drop * abs2(u) + (q(k * 5 + j + 90) - .5) * .8; pad(u * r, Y, k * .7 - abs2(u) * .8, w, ry, k ? .03 : .10, (k ? .74 - .10 * k : 1) * (.82 + .26 * q(k * 5 + j + 100)), k * 5 + j, k ? 2 : 6); }
    y -= ry * 1.30 + .35; k++; if (y < from) break; }
}
const abs2 = u => u * u;
/* ---- the park's edge, from Lincoln Way to Fulton Street. a 1564 is the highway's east side; behind it the crowns rise row by row, as the wind has cut them ---- */
export const HOUSE = [1229, 20.5], MILLS = [[1333.5, 26, 6.4], [728.5, 25, 7.6]], GATE = [1341, 9];   // the Beach Chalet; the two windmills: middle, half width, how high the trees before them may be; the drive that comes out beside the Dutch mill
const vn = (x, s) => { const i = floor(x); return lerp(rnd(i * 13 + s), rnd(i * 13 + 13 + s), ss(0, 1, x - i)); };
/** how high the leaves stand over the ground, x meters behind the edge */
export function high(d, x) {
  let h = (1.7 + 15.5 * (1 - exp(-x / 27))) * (.62 + .30 * vn(d / 37, 1) + .24 * vn(d / 13, 2) + .34 * vn(d / 96, 3)); for (const [m, r, top] of MILLS) h = min(h, top + 11 * ss(r - 9, r + 17, Math.abs(d - m))); h = min(h, 1.5 + 18 * ss(HOUSE[1] - 1, HOUSE[1] + 26, Math.abs(d - HOUSE[0])) + (x > 26 ? 9.6 : 0));
  return h * (.16 + .84 * ss(646, 700, d)) * (.2 + .8 * ss(1487, 1448, d));
}
export const BELT = {a0: 1470, a1: 1572, d0: 646, d1: 1492};   // inside this box the single trees of the woods make room for it, at sea only
export function parkEdge(shore) {
  const F = [D3[0], D3[1]], D0 = 652, D1 = 1486, part = 209, ROWS = [[1560.5, 2.5, 4.3], [1553.5, 3.6, 6.4], [1544.0, 4.6, 8.4], [1530.0, 5.4, 10.0], [1510.0, 6.0, 11.4], [1488.0, 6.4, 12.4]], out = []; let id = 1; if (LIGHT) for (const R of ROWS) { R[1] *= 1.16; R[2] *= 1.30; }   // the light version: fewer, a little broader
 
  for (let D = D0, part0 = 0; D < D1 - 20; D += part, part0++) { const G = new Pads(), end = min(D1, D + part);
    ROWS.forEach(([a0, r0, step], r) => { const x = 1563.5 - a0, before = r ? 1563.5 - ROWS[r - 1][0] : 0;
      for (let d = D + step * rnd(r * 7 + D); d < end; d += step * (.72 + .62 * rnd(id * 3))) { id++; const near = Math.abs(d - HOUSE[0]), size = .78 + .5 * rnd(id * 41); if (r < 3 && near < HOUSE[1] + 1.0 * r0 || r < 3 && Math.abs(d - GATE[0]) < GATE[1]) continue;
        const a = a0 + (rnd(id * 5) - .5) * (3 + r * 1.6), g = shore.at(max(a, 1541), d), top = high(d, x) * (.80 + .36 * rnd(id * 43)); if (top < .9) continue; const hue = clamp01(.55 * vn(d / 23 + r * 3.7, 5) + .55 * rnd(id * 11) ** 1.6), free = MILLS.every(m => Math.abs(d - m[0]) > m[1] + 12) && near > 34, flat = r > 2 && free && rnd(id * 17) < .15 ? 1 : 0, h = top + (flat ? 2.6 + 3.4 * rnd(id * 19) : 0), front = r ? high(d, before) : 0;
        tree(G, (s, y, f) => { const p = W(a + f, d - s, g + y); return p; }, F, h, r0 * size * min(1, .45 + top / (6 + r * 2)), {id, hue, from: max(.2, front - 1.2), flat}); } });
    // the curtains: one behind the front rows, one behind the tall ones. Where the belt opens (the drive beside the mill, the Beach Chalet) the edge is torn finely like a bush, or one would see the straight corners of a cloth
    const open = d => Math.abs(d - GATE[0]) < 26 || Math.abs(Math.abs(d - HOUSE[0]) - HOUSE[1] - 5) < 7;
    for (const [a, x, cut] of [[1539, 24, 2.2], [1506, 57, 3.4], [1484, 79, 4.4]]) { const P = []; for (let d = D; d <= end + .1; d += open(d) ? .8 : 3.2) { const fine = open(d), k = a > 1530 ? min(ss(HOUSE[1] + 1, HOUSE[1] + 7, Math.abs(d - HOUSE[0])), ss(GATE[1], GATE[1] + 8, Math.abs(d - GATE[0]))) : 1, g = shore.at(max(a, 1541), d), [X, , Z] = W(a, d, 0), top = high(d, x) * .86 - cut - 1.8 * (fine ? vn(d / 3.2, a) : rnd(round(d) + a)); P.push([X, g - 1, g + max(-.9, fine ? lerp(-.9, top - .3 + .9 * rnd(round(d * 5) + a), k) : top), Z]); } G.curtain(P, F); }
    out.push(G.mesh('park edge ' + part0, 1500)); }
  return out;
}

/* ---- the high trees of the park that look over the belt: tall gums with bare forking trunks and torn clumps of leaves, broad old pines and cypresses. Places, heights and kinds are those of the woods; only their form is made for the eye on the water ---- */
const KINDS = [[13, 6.4], [20, 5.2], [10, 6.2], [22.5, 4], [17.5, 4.4], [9, 2], [36, 4.8], [31, 5.2], [24, 3]];   // height and half width at size 1, as in world/plants.js
/** T = the woods' trees, eyes = [[a, d, y], ...], skip = a set of trees that are gone anyway. Gives the numbers of the trees that stand on the skyline within `reach` meters */
export function skyline(T, shore, eyes, skip, reach = 1050) {
  const seen = new Set(), N = 1400, top = new Float32Array(N); for (const [ea, ed, ey] of eyes) { const L = []; for (let i = 0; i < T.count; i++) { const q = T.kind[i]; if (q > 8 || !T.size[i] || skip.has(i)) continue; const x = T.x[i], z = T.z[i], a = x * D3[0] + z * D3[1], u = ea - a; if (a > 1470 || u > reach) continue; const d = -x * .060421 - z * .998173, v = d - ed; if (Math.abs(v) > u) continue; const r = hypot(u, v); if (r > reach) continue; const e = (T.y[i] + KINDS[q][0] * T.size[i] - ey) / r, th = v / u; let belt = 0; for (const A of [1530, 1488]) { const D = ed + th * (ea - A); if (D > 652 && D < 1486) belt = max(belt, (9 + high(D, 1563.5 - A) * .95 - ey) / hypot(ea - A, D - ed)); } if (e > belt + .003) L.push([r, i, th, e, KINDS[q][1] * T.size[i] / r]); }
    L.sort((p, q) => p[0] - q[0]); top.fill(0); for (const [, i, th, e, w] of L) { const k0 = max(0, floor((th - w * .8 + 1) / 2 * N)), k1 = min(N - 1, Math.ceil((th + w * .8 + 1) / 2 * N)); let free = 0; for (let k = k0; k <= k1; k++) if (e > top[k] + .002) free++; if (free > (k1 - k0 + 1) * .3) seen.add(i); for (let k = k0; k <= k1; k++) top[k] = max(top[k], e - .004); } }
  return [...seen];
}
export function groves(T, list) {
  const G = new Pads(), F = [D3[0], D3[1]], S = [-F[1], F[0]]; for (const i of list) { const q = T.kind[i], id = i * 7 + 90001, r = c => rnd(id + c * 13), h = KINDS[q][0] * T.size[i], R = max(2.6, KINDS[q][1] * T.size[i]), X = T.x[i], Y = T.y[i], Z = T.z[i], at = (s, y, f = 0) => [X + S[0] * s + F[0] * f, Y + y, Z + S[1] * s + F[1] * f], hue = .15 + .75 * r(1), lean = (r(2) - .5) * R * .7, far = T.x[i] > -1050;
    if (q === 6 || q === 7 || q === 8 || q === 3) {   // gums: the trunk forks, every bough ends in a clump; the sky shows between them
      const y0 = h * (q === 6 ? .52 : .40), fork = at(lean * .5, y0), n = far ? 2 : 3; G.bough(at(0, h * .18), fork, .62, .36, F, .34); for (let k = 0; k < n; k++) { const s = lean + (n > 1 ? (k / (n - 1) * 2 - 1) * R * (.45 + .25 * r(k + 3)) : 0), y = h * (.80 + .10 * r(k + 6)); G.bough(fork, at(s, y, .2), .30, .12, F, .3); }
      const m = (far ? 5 : 7) + (r(9) > .6 ? 1 : 0); for (let k = 0; k < m; k++) { const t = k / (m - 1), a = k * 2.4 + r(4) * 6, s = lean + (k ? sin(a) * R * (.20 + .42 * t) : 0), y = h * (.93 - .36 * t) + (r(k + 20) - .5) * h * .04, rs = R * (.60 + .30 * r(k + 30)) * (k ? 1 : .85); G.puff(at(s, y, cos(a) * R * .4), F, rs, rs * (.60 + .25 * r(k + 40)), {seed: id + k * 11, lo: .10, hi: 1.0 - .30 * t, hue: clamp01(hue + (r(k + 50) - .5) * .3), n: far ? 7 : 9, roll: (r(k + 60) - .5) * .7}); } }
    else {   // pines and cypresses: a dome of wide flat clumps
      G.bough(at(0, h * .2), at(lean, h * .8), .42, .16, F, .28); const m = far ? 4 : 6; for (let k = 0; k < m; k++) { const t = k / (m - 1), s = lean * (1 - t * .5) + (k ? (k & 1 ? 1 : -1) * R * (.20 + .38 * r(k + 20)) * (.5 + .7 * t) : 0), rs = R * (.50 + .32 * t) * (.85 + .3 * r(k + 30)); G.puff(at(s, h * (.94 - .48 * t), k * .6), F, rs, rs * .46 + .5, {seed: id + k * 11, lo: .06, hi: 1 - .35 * t, hue: clamp01(hue + (r(k + 50) - .5) * .3), n: far ? 6 : 8, roll: (r(k + 60) - .5) * .4}); } } }
  return G.mesh('groves behind the belt', 0);
}
