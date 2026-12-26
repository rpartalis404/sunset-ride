// EVERY ANIMAL OF THE PARK: bodies bent by joints. All joints of all animals lie in one small picture of numbers (a row for each animal, three points for each joint), so a whole herd is one draw.
//   const F = new Flesh(); F.on(joint, () => F.net(...)); const mesh = skin(F, rows, {name, shadow});      rows = which animals (0 to ROWS - 1) this mesh draws
//   pose(row, joint, R (nine numbers, by rows), x, y, z, rest) sets one joint: a corner p of the body goes to R (p - rest) + (x, y, z), in world meters
import {LIGHT} from '../shared/device.js';
import * as THREE from 'three/webgpu';
import {Fn, If, Discard, vec2, vec3, float, int, ivec2, attribute, varying, textureLoad, abs, max, mix, dot, normalize, pow, clamp, smoothstep, positionWorld, positionGeometry, cameraPosition, modelViewProjection} from 'three/tsl';
import {Craft, nz, sub, crs, len, lerp, rnd, shade} from './craft.js';
import {noi} from '../shared/noise.js';
import {scene, sunU, sunC, toView} from '../shared/sky.js';
import {mapAt, sunAtPoint} from '../shared/canopy.js';
import {pastRider} from '../shared/picture.js';
import {flipped, flipLook, isFlip, bodyC} from './stuff.js';
export const ROWS = 72, JOINTS = 27, NOTE = JOINTS - 1;   // the last joint carries no body: it is a note about the whole animal
export const FUR = 0, FEATHER = 1, HORN = 2;   // how a part takes the light
const data = new Float32Array(ROWS * JOINTS * 3 * 4), T = new THREE.DataTexture(data, JOINTS * 3, ROWS, THREE.RGBAFormat, THREE.FloatType); T.needsUpdate = true;
let dirty = false; export const send = () => { if (dirty) { T.needsUpdate = true; dirty = false; } };
export function pose(row, j, R, x, y, z, r, size = 1) { const o = (row * JOINTS + j) * 12, a = r[0], b = r[1], c = r[2]; for (let k = 0; k < 3; k++) { const p = R[k * 3] * size, q = R[k * 3 + 1] * size, s = R[k * 3 + 2] * size; data[o + k * 4] = p; data[o + k * 4 + 1] = q; data[o + k * 4 + 2] = s; data[o + k * 4 + 3] = (k ? k === 1 ? y : z : x) - p * a - q * b - s * c; } dirty = true; }
/** put an animal away: all its corners fall into one point far below */
export const away = row => { for (let j = 0; j < JOINTS; j++) { const o = (row * JOINTS + j) * 12; data.fill(0, o, o + 12); data[o + 7] = -500; } dirty = true; };
for (let r = 0; r < ROWS; r++) away(r);
/** an animal out in the open, above the lake or in the air: 0 = it takes the light that falls between the trees, 1 = the low sun reaches it whatever stands around, and the bright water lights it from below */
export const free = (row, f) => { const o = (row * JOINTS + NOTE) * 12; if (Math.abs(data[o] - f) > .002) { data[o] = f; dirty = true; } };

/** a body: everything craft.js can build, and for each corner the two joints that carry it. on(j, make): j = number, [a, b, weight of b], or (x, y, z) => one of these */
export class Flesh extends Craft {
  constructor(root) { super(root); this.j = []; if (!root) this.d = null; }
  on(j, make) { const k = this.p.length / 3; make(); for (let v = k; v < this.p.length / 3; v++) { let q = typeof j === 'function' ? j(this.p[v * 3], this.p[v * 3 + 1], this.p[v * 3 + 2]) : j; if (typeof q === 'number') q = [q, q, 0]; this.j[v] = q; } return this; }
  /** a round body along sections: {at: [x, y, z], w: half width, up, down: heights from the middle, t: which way it points, j, c}. n sides */
  loft(S, n, col, mat = FUR, {pow = .86, caps = true} = {}) { const k0 = this.p.length / 3, m = S.length, dir = S.map((s, i) => s.t ?? nz(sub(S[Math.min(m - 1, i + 1)].at, S[Math.max(0, i - 1)].at))), f = v => Math.sign(v) * Math.abs(v) ** pow; const pt = (i, j) => { const s = S[j], a = i / n * Math.PI * 2, t = dir[j], x = s.x ?? [1, 0, 0], y = nz(crs(t, x)), c = f(Math.cos(a)) * s.w, v = f(Math.sin(a)) * (Math.sin(a) > 0 ? s.up : s.down ?? s.up); return [0, 1, 2].map(e => s.at[e] + x[e] * c + y[e] * v); };
    this.net(n, m - 1, pt, (i, j, p, q) => (typeof col === 'function' ? col(p, q, i / n, j) : col), mat, {closed: true, flip: false}); for (let v = k0; v < this.p.length / 3; v++) { const s = S[Math.floor((v - k0) / (n + 1))]; this.j[v] = typeof s.j === 'number' ? [s.j, s.j, 0] : s.j; }
    if (caps) for (const j of [0, m - 1]) { const k = this.p.length / 3, P = [S[j].at], I = []; for (let i = 0; i < n; i++) P.push(pt(i, j)); for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + (i + 1) % n; I.push(...(j ? [0, a, b] : [0, b, a])); } const N = dir[j].map(q => j ? q : -q), c = typeof col === 'function' ? col(S[j].at, N, 0, j) : col; this.flat(P, I, N, c, mat); for (let v = k; v < this.p.length / 3; v++) { this.note(v, 0, 0); this.j[v] = typeof S[j].j === 'number' ? [S[j].j, S[j].j, 0] : S[j].j; } } return this; }
  /** a lock of wool or a feather tuft: from p along d, l long, w wide at its root, bent toward b; n = which way the skin faces there */
  lock(p, d, l, w, n, c, tip, j, b = [0, -.35, 0], flatness = .6) { const k = this.p.length / 3, t = nz(d), x = nz(crs(t, n)), y = nz(crs(x, t)), e = nz([t[0] + b[0], t[1] + b[1], t[2] + b[2]]), M = p.map((q, i) => q + t[i] * l * .5), E = M.map((q, i) => q + e[i] * l * .5), ring = (o, r) => [0, 1, 2].map(i => { const a = i * 2.0944 + 1.5708, u = Math.cos(a) * r, v = Math.sin(a) * r * flatness; return [0, 1, 2].map(q => o[q] + x[q] * u + y[q] * v); }), A = ring(p, w), B = ring(M, w * .82), put = (q, o, col) => { const s = nz(sub(q, o)); this.p.push(...q); this.n.push(...nz([0, 1, 2].map(i => s[i] * .55 + n[i] * .75))); this.c.push(...col); this.m.push(FUR); this.note(this.p.length / 3 - 1, 0, 0); this.j[this.p.length / 3 - 1] = typeof j === 'number' ? [j, j, 0] : j; };
    A.forEach(q => put(q, p, c)); B.forEach(q => put(q, M, [0, 1, 2].map(i => lerp(c[i], tip[i], .45)))); put(E, M, tip); for (let i = 0; i < 3; i++) { const q = (i + 1) % 3; this.i.push(k + i, k + 3 + i, k + q, k + q, k + 3 + i, k + 3 + q, k + 3 + i, k + 6, k + 3 + q); } }
}
const beastM = (() => { const m = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide}), who = attribute('who', 'float'), J = attribute('joint', 'vec4'), p0 = positionGeometry, n0 = attribute('normal', 'vec4').xyz, C = attribute('color', 'vec4');
  const row = int(who), at = (j, k) => textureLoad(T, ivec2(int(j.mul(255).add(.5)).mul(3).add(k), row)), a = [0, 1, 2].map(k => at(J.x, k)), b = [0, 1, 2].map(k => at(J.y, k)), M = a.map((q, k) => mix(q, b[k], J.z)), P = vec3(...M.map(q => dot(q.xyz, p0).add(q.w))), Nw = normalize(vec3(...M.map(q => dot(q.xyz, n0))));
  m.positionNode = P; const N = varying(Nw), col = varying(C.rgb.mul(C.rgb).mul(2)), kind = varying(C.a.mul(255 / 28)), p = positionWorld, q = varying(p0), air = varying(clamp(textureLoad(T, ivec2(NOTE * 3, row)).x, 0, 1)), feather = smoothstep(.5, .9, kind).mul(smoothstep(1.5, 1.1, kind)), horn = smoothstep(1.5, 1.9, kind), seed = varying(who.mul(.137));
  const V = normalize(p.sub(cameraPosition)), G = mapAt(p.xz), lit = mix(sunAtPoint(p, G.r), float(1), max(isFlip.mul(.4), air)).toVar(), F1 = noi(vec2(q.x.mul(1.9).add(q.z.mul(2.3)).add(seed), q.y.mul(.42).add(q.z.mul(.21)))), F2 = noi(vec2(q.z.mul(.33).add(seed), q.y.mul(.31).add(q.x.mul(.4))));
  const fur = F1.g.mul(1.05).add(F2.r.mul(.60)).add(.20), {gap, k: image} = flipLook(p), against = smoothstep(.30, .92, dot(V, sunU)), c = col.mul(mix(mix(fur, F1.g.mul(.35).add(.83), feather), float(1), horn)).mul(mix(float(1), mix(float(.72), float(.26), feather), against));   // against the low sun a bird is a dark shape
  m.colorNode = Fn(() => { If(gap, () => { Discard(); }); return c.mul(image); })(); m.roughnessNode = mix(float(.92), float(.28), horn); m.metalnessNode = float(0);
  const front = normalize(N.mul(dot(N, V).greaterThan(0).select(mix(float(-1), float(1), smoothstep(.0, .9, feather.oneMinus())), 1)));   // thin wings show the side one sees
  m.normalNode = toView(normalize(front.add(vec3(F1.r, F1.g, F2.g).sub(.5).mul(mix(float(.55), float(.12), max(feather, horn)))))); m.aoNode = mix(float(1), float(.62), G.r);
  m.receivedShadowNode = Fn(([s]) => mix(s.mul(pastRider(p)), float(1), max(isFlip, air.mul(.9))).mul(lit));
  // long hair catches the low sun at its edge, wings let it through
  const toSun = pow(max(dot(V, sunU), 0), 2.5), rim = pow(float(1).sub(abs(dot(N, V))), 2.6), thin = max(dot(front.negate(), sunU), 0);
  m.emissiveNode = vec3(1, .60, .26).mul(sunC.r).mul(rim.mul(toSun.mul(1.6).add(.10)).mul(c.mul(3.4).add(.035)).mul(horn.oneMinus().mul(.85).add(.15)).add(c.mul(thin).mul(feather).mul(.6)).add(c.mul(air).mul(smoothstep(.25, -.75, N.y).mul(.5).add(max(dot(front, sunU), 0).mul(.9))))).mul(lit.mul(.85).add(.15)).mul(image).add(bodyC.mul(float(1).sub(image)));
  m.vertexNode = flipped(positionWorld, modelViewProjection); return m; })();
/** a mesh for a body and the animals that wear it. rows may change later: mesh.wear([rows]) */
export function skin(F, rows, {name = 'animal', shadow = false, far = false} = {}) {
  const n = F.p.length / 3, g = new THREE.InstancedBufferGeometry(), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), J = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) { N[i * 4 + e] = Math.round(F.n[i * 3 + e] * 127); C[i * 4 + e] = Math.round(255 * Math.sqrt(Math.max(0, Math.min(1, F.c[i * 3 + e] / 2)))); } C[i * 4 + 3] = Math.round(F.m[i] * 28); const j = F.j[i]; J[i * 4] = j[0]; J[i * 4 + 1] = j[1]; J[i * 4 + 2] = Math.round(j[2] * 255); }
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(F.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('joint', new THREE.BufferAttribute(J, 4, true)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(F.i) : Uint32Array.from(F.i), 1));
  const who = new THREE.InstancedBufferAttribute(new Float32Array(ROWS), 1); g.setAttribute('who', who); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const M = new THREE.Mesh(g, beastM); M.name = name; M.frustumCulled = false; M.matrixAutoUpdate = false; M.castShadow = shadow; M.receiveShadow = true; M.userData = {always: true, noAO: true}; M.tris = F.i.length / 3; scene.add(M);
  M.wear = list => { let same = g.instanceCount === list.length; for (let i = 0; i < list.length; i++) if (who.array[i] !== list[i]) { who.array[i] = list[i]; same = false; } if (!same) { g.instanceCount = list.length; who.needsUpdate = true; } M.visible = list.length > 0; }; M.wear(rows); return M;
}
/** the same animals in the mirror of a lake that stands at y */
export const skinMirror = (M, y) => { const m = new THREE.Mesh(M.geometry, M.material); m.name = M.name + ' mirrored'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.userData = {always: true, noAO: true, flip: y}; if (!LIGHT) scene.add(m); return m; };
/* ---- turning: nine numbers by rows. Heading th: 0 = north, plus = right; an animal is built looking along +z ---- */
export const turnY = (th, o = []) => { const a = Math.PI - th, c = Math.cos(a), s = Math.sin(a); o[0] = c; o[1] = 0; o[2] = s; o[3] = 0; o[4] = 1; o[5] = 0; o[6] = -s; o[7] = 0; o[8] = c; return o; };
/** A x (turn about x by a: plus lowers what lies ahead) */
export const pitch = (A, a, o = []) => { const c = Math.cos(a), s = Math.sin(a); for (let k = 0; k < 3; k++) { const x = A[k * 3], y = A[k * 3 + 1], z = A[k * 3 + 2]; o[k * 3] = x; o[k * 3 + 1] = y * c + z * s * 1; o[k * 3 + 2] = -y * s + z * c; } return o; };
export const yaw = (A, a, o = []) => { const c = Math.cos(a), s = Math.sin(a); for (let k = 0; k < 3; k++) { const x = A[k * 3], y = A[k * 3 + 1], z = A[k * 3 + 2]; o[k * 3] = x * c - z * s; o[k * 3 + 1] = y; o[k * 3 + 2] = x * s + z * c; } return o; };
export const roll = (A, a, o = []) => { const c = Math.cos(a), s = Math.sin(a); for (let k = 0; k < 3; k++) { const x = A[k * 3], y = A[k * 3 + 1], z = A[k * 3 + 2]; o[k * 3] = x * c + y * s; o[k * 3 + 1] = -x * s + y * c; o[k * 3 + 2] = z; } return o; };
export const scaled = (A, x, y, z, o = []) => { for (let k = 0; k < 3; k++) { o[k * 3] = A[k * 3] * x; o[k * 3 + 1] = A[k * 3 + 1] * y; o[k * 3 + 2] = A[k * 3 + 2] * z; } return o; };
export const go = (A, x, y, z, o, out = [0, 0, 0]) => { out[0] = o[0] + A[0] * x + A[1] * y + A[2] * z; out[1] = o[1] + A[3] * x + A[4] * y + A[5] * z; out[2] = o[2] + A[6] * x + A[7] * y + A[8] * z; return out; };
