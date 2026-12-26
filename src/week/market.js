// THE NIGHT MARKET, Friday only: who looks right at a crossing from 20th to 25th Avenue (the mouse, the right stick) sees it glow at the end of the houses. Its row of stalls stands on Irving Street, and an arm of it
// comes up each avenue as far as Judah. Six small scenes, 225 to 420 m away, so they are made for that distance: bright cloth, warm light above the roofs,
// people as dark shapes in front of it all. Nothing hangs across a road, here as everywhere.
//   const market = night({land, card})      card: puts a piece of light into the lanterns' own list (lanterns.js)      market.show(on)      market.hear(a, spot)
import * as THREE from 'three/webgpu';
import {vec3, float, attribute, varying, abs, fract, sin} from 'three/tsl';
import {W, D3, N3, rnd, hex, lerp, shade} from '../shared/frame.js';
import {tU} from '../shared/base.js';
import {scene} from '../shared/sky.js';
import {Kit, at, frame, bx} from '../shared/kit.js';
import {kitMesh} from '../shared/paint.js';
import {JUDAH, IRVING} from '../world/land.js';
import {AVES} from './hooks.js';
const CLOTH = [0xf1e4c8, 0xf0cf83, 0xc9563f, 0x7fb59a].map(hex), GLOW = [[1, .66, .32], [1, .58, .20], [1, .30, .12], [.62, .78, .40]], WOOD = hex(0x5a4030), DARK = hex(0x2a211d);
/** a stall that opens to the front of its frame: a lit back wall, a counter with things on it, a roof of cloth that the lamp below shines through */
function stall(K, F, wide, seed) {
  const h = wide / 2, c = CLOTH[seed % 4], P = F.P, warm = .8 + .35 * rnd(seed * 3), n = 5;
  K.quad(P(-h, .2, -.95), P(h, .2, -.95), P(h, 2.45, -.95), P(-h, 2.45, -.95), [.62 * warm, .27 * warm, .07 * warm], 4, [1.65 * warm, .92 * warm, .36 * warm]);
  bx(K, F, -h + .1, h - .1, 0, .92, .35, .95, rnd(seed * 5) < .5 ? WOOD : shade(c, .42), 2); for (let k = 0; k < 4; k++) { const u = lerp(-h + .3, h - .3, (k + .5) / 4), q = GLOW[(seed + k) % 4], y = .22 + .22 * rnd(seed * 7 + k); K.quad(P(u - .26, .92, .55), P(u + .26, .92, .55), P(u + .2, .92 + y, .55), P(u - .2, .92 + y, .55), [q[0] * .8, q[1] * .8, q[2] * .8], 4); }
  for (const u of [-h + .06, h - .06]) bx(K, F, u - .05, u + .05, 0, 2.5, .95, 1.05, DARK, 2);
  // the cloth in five strips, its hanging edge in front, and the two open sides
  for (let k = 0; k < n; k++) { const a = lerp(-h - .15, h + .15, k / n), b = lerp(-h - .15, h + .15, (k + 1) / n), q = k & 1 && seed % 3 ? shade(CLOTH[0], .62) : shade(c, .62), t = shade(q, .72); K.quad(P(a, 2.35, 1.25), P(b, 2.35, 1.25), P(b, 2.98, -1.0), P(a, 2.98, -1.0), q, 4, t); K.quad(P(a, 2.06, 1.26), P(b, 2.06, 1.26), P(b, 2.35, 1.25), P(a, 2.35, 1.25), shade(q, 1.25), 4); }
  for (const u of [-h, h]) K.quad(P(u, 1.0, -.95), P(u, 1.0, .5), P(u, 2.35, .5), P(u, 2.6, -.95), shade(c, .34), 4);
}
/* ---- people: dark, simple, always on the way to somewhere ---- */
const BODY = (() => { const v = [], i = [], ring = (x, z, r, q, y, n) => { const k = v.length; for (let s = 0; s < n; s++) { const t = s / n * 6.2832; v.push([x + Math.cos(t) * r, y, z + Math.sin(t) * q, Math.cos(t), .15, Math.sin(t)]); } return k; }, tube = (x, z, L, n) => { let last = -1; for (const [y, r, q] of L) { const k = ring(x, z, r, q, y, n); if (last >= 0) for (let s = 0; s < n; s++) { const e = (s + 1) % n; i.push(last + s, k + s, k + e, last + s, k + e, last + e); } last = k; } }; tube(-.10, 0, [[0, .07, .09], [.84, .10, .11]], 4); tube(.10, 0, [[0, .07, .09], [.84, .10, .11]], 4); tube(0, 0, [[.78, .17, .13], [1.40, .23, .14], [1.52, .09, .08]], 6); tube(0, 0, [[1.50, .05, .05], [1.60, .11, .12], [1.72, .10, .11], [1.80, .03, .03]], 5); return {v, i}; })();
export function night({land, card}) {
  const K = new Kit(), folk = [], ground = (a, d) => land.ground(a, d) + .05, south = (a, d) => frame(W(a, d, ground(a, d)), [D3[0], 0, D3[1]], [-N3[0], 0, -N3[1]]), turned = (p, q) => [D3[0] * p + N3[0] * q, 0, D3[1] * p + N3[1] * q], facing = (a, d, s) => frame(W(a, d, ground(a, d)), turned(-.6, -.8 * s), turned(.8 * s, -.6));   // open to the south; or beside the avenue, open to its middle and half turned to whoever looks up from Kirkham
  const first = [];   // where each avenue begins in the two lists: only the avenues near the rider are drawn
  AVES.forEach((av, n) => {
    first.push([K.i.length, folk.length]); const s = av + 4389, o = {}, r = k => rnd(n * 211 + k), P = (x, d, h) => W(av + x, d, ground(av + x, d) + h);
    // the far side of Irving: a whole row that closes the end of the avenue
    for (let k = 0; k < 9; k++) stall(K, south(av + (k - 4) * 3.15, IRVING + 7.4 + .5 * r(k)), 2.8, n * 31 + k * 3 + 1);
    // up the avenue on both sides, some places empty
    for (let k = 0; k < 17; k++) for (const e of [1, -1]) if (r(20 + k * 2 + (e > 0 ? 1 : 0)) < .80) stall(K, facing(av - e * 7.7, 229 + k * 10.4 + 2 * r(40 + k), e), 3.6 + .8 * r(500 + k), n * 17 + k * 5 + (e > 0 ? 2 : 0));
    // the light above the roofs, and on the house fronts where the market begins
    card([[-40, -10], [40, -10], [40, 34], [-40, 34]].flatMap(([x, h]) => P(x, 345, h + 4)), [1, .50, .20], .58, s, o, 1, 1, [-1, -.62, 1, -.62, 1, 1, -1, 1]);
    for (const e of [1, -1]) for (let k = 0; k < 6; k++) { const d0 = 219 + k * 14, d1 = d0 + 14, q = d => Math.abs((d - 246) / 62); card([[d0, .2], [d1, .2], [d1, 8], [d0, 8]].flatMap(([d, h]) => P(e * 10.9, d, h)), [1, .52, .20], .34, s, o, 1, 1, [q(d0), .1, q(d1), .1, q(d1), .95, q(d0), .95]); }
    // light that lies on the road, light that hangs in the air above it, steam from the kitchens
    const U = 4, V = 14, up = (a, d) => ground(a, d) + .12; for (let u = 0; u < U; u++) for (let v = 0; v < V; v++) { const C = [[u, v], [u + 1, v], [u + 1, v + 1], [u, v + 1]].map(([p, q]) => [p / U * 2 - 1, q / V]); card(C.flatMap(([p, q]) => { const a = av + p * 10, d = lerp(217, 418, q); return W(a, d, up(a, d)); }), [1, .52, .19], .40, s, o, 1, 1, C.flatMap(([p, q]) => [p * .55, Math.max(0, .82 - q * 1.5)])); }
    for (const [d, h, size, power] of [[IRVING + 2, 5, 19, 1], [372, 4, 15, .9], [318, 4, 14, .8], [262, 3.5, 12, .62]]) card(P(0, d, h), [1, .55, .20], power, s, o, size, 0);
    for (let k = 0; k < 10; k++) card(P(lerp(-7, 7, r(80 + k)), k < 3 ? IRVING + 6 : 236 + 160 * r(90 + k), 2.8), [1, .74, .50], .40, s, {phase: r(100 + k)}, 2.5, 3);
    // on Irving they cross the picture, on the avenue they come and go
    for (let k = 0; k < 40; k++) { const cross = k < 14, a = av + lerp(-11, 11, r(120 + k)) * (cross ? 1 : .36), d = cross ? IRVING + lerp(-7, 4.6, r(160 + k)) : lerp(228, 402, (k - 14 + r(160 + k)) / 26), walk = r(200 + k) < .62, long = cross ? 4 + 6 * r(240 + k) : 5 + 9 * r(240 + k), A = cross ? D3 : N3, g = (land.ground(cross ? a + 3 : a, cross ? d : d + 3) - land.ground(cross ? a - 3 : a, cross ? d : d - 3)) / 6; folk.push({p: W(a, d, ground(a, d) - .03), go: [A[0], g, A[1]], long: walk ? long : .12, pace: walk ? (.7 + .5 * r(280 + k)) / (4 * long) : .09, phase: r(320 + k), size: .88 + .2 * r(360 + k), coat: [0x2c2a33, 0x3a2a26, 0x23303a, 0x40352c, 0x4a2622, 0x2f3a30][r(400 + k) * 6 | 0]}); }
  });
  first.push([K.i.length, folk.length]); const stands = kitMesh(K.pack(), {name: 'night market', shadow: false, noAO: true}); stands.receiveShadow = false; Object.assign(stands.userData, {always: true}); stands.visible = false;
  const nv = BODY.v.length, p = new Float32Array(folk.length * nv * 3), off = new Float32Array(folk.length * nv * 3), nrm = new Float32Array(folk.length * nv * 3), coat = new Float32Array(folk.length * nv * 3), go = new Float32Array(folk.length * nv * 3), beat = new Float32Array(folk.length * nv * 3), ix = [];
  folk.forEach((f, k) => { const c = hex(f.coat), skin = hex(0x8a5a42); BODY.v.forEach(([x, y, z, nx, ny, nz], j) => { const i = (k * nv + j) * 3; p.set(f.p, i); off.set([x * f.size, y * f.size, z * f.size], i); nrm.set([nx, ny, nz], i); coat.set(y > 1.55 ? skin : y < .8 ? shade(c, .7) : c, i); go.set(f.go, i); beat.set([f.long, f.pace, f.phase], i); }); for (const j of BODY.i) ix.push(k * nv + j); });
  const g = new THREE.BufferGeometry(); for (const [n, A] of [['position', p], ['off', off], ['normal', nrm], ['coat', coat], ['go', go], ['beat', beat]]) g.setAttribute(n, new THREE.BufferAttribute(A, 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const m = new THREE.MeshStandardNodeMaterial({roughness: 1}), b = attribute('beat', 'vec3'), way = abs(fract(tU.mul(b.y).add(b.z)).mul(2).sub(1)).mul(2).sub(1).mul(b.x), hop = abs(sin(tU.mul(5.2).add(b.z.mul(40)))).mul(.05); m.positionNode = attribute('position', 'vec3').add(attribute('off', 'vec3')).add(attribute('go', 'vec3').mul(way)).add(vec3(0, hop, 0)); m.colorNode = varying(attribute('coat', 'vec3')).mul(float(.8));
  const people = new THREE.Mesh(g, m); people.name = 'people at the night market'; people.frustumCulled = false; people.matrixAutoUpdate = false; people.visible = false; people.userData = {always: true, noAO: true}; scene.add(people);
  // the ear: the market of the nearest avenue, heard from where its lights begin
  return {meshes: [stands, people], show(on, a) { let i = 0, j = 0; if (on) { while (i < 5 && AVES[i] < a - 150) i++; j = i; while (j < 6 && AVES[j] < a + 210) j++; } stands.visible = people.visible = j > i; if (j > i) { stands.geometry.setDrawRange(first[i][0], first[j][0] - first[i][0]); people.geometry.setDrawRange(first[i][1] * BODY.i.length, (first[j][1] - first[i][1]) * BODY.i.length); } }, hear(a, o) { let v = AVES[0]; for (let k = 1; k < AVES.length; k++) if (Math.abs(AVES[k] - a) < Math.abs(v - a)) v = AVES[k]; const d = JUDAH + 34; o.x = v * D3[0] + d * N3[0]; o.z = v * D3[1] + d * N3[1]; o.y = land.ground(v, d) + 2; }};
}
