// PAPER LANTERNS THROUGH THE WEEK, in windows and beside house doors. Monday none, Tuesday one in one window, Wednesday a few, Thursday every other house, Friday everywhere on Kirkham, 43rd Avenue and Judah.
// None hangs across a road: nobody does that here, and it would stand in front of the ocean and the sunset. On Friday the night market (market.js) glows two streets north.
//   const lanterns = makeLanterns(world);  lanterns.update(dt, w)      w.day 0 Monday .. 4 Friday, w.news, w.S.s, w.camera (main.js)
// All of it is built once. An evening is one number (dayU). Five draws: bodies near and far, glow, and the market's two.
// The bodies lie in the order of the ride in one long list each, and a picture draws only the piece of the list around the camera (drawRange).
import * as THREE from 'three/webgpu';
import {vec2, vec3, float, attribute, varying, uniform, abs, max, min, step, mix, dot, length, normalize, exp, sin, cross, fract, fwidth, clamp, smoothstep, select, positionWorld, normalWorld, cameraPosition} from 'three/tsl';
import {W, D3, N3, westOf, northOf, rnd, hex, lerp, shade} from '../shared/frame.js';
import {tU, pxU} from '../shared/base.js';
import {scene, nightU, fogMix, depthN} from '../shared/sky.js';
import {night} from './market.js';
import {FRONT} from './hooks.js';
const NEAR = 70, FAR = 330, UNIT = 2;   // meters: fine bodies, all bodies; offsets are stored as shorts of 2 m
/* ---------- 1. three shapes, one meter high, hanging down from zero ---------- */
// a corner: x y z, normal, how high up (1 top, 0 bottom, for the ribs), how near to the lamp inside, 1 paper or 0 wood
function turned(rings, sides, cap) {
  const v = [], i = [], add = (x, y, z, nx, ny, nz, core, part) => { const l = Math.hypot(nx, ny, nz) || 1; v.push([x, y, z, nx / l, ny / l, nz / l, 1 + y, core, part]); return v.length - 1; };
  rings.forEach(([t, r], k) => { const [t0, r0] = rings[Math.max(0, k - 1)], [t1, r1] = rings[Math.min(rings.length - 1, k + 1)], ny = (r1 - r0) / ((t1 - t0) || 1); for (let s = 0; s < sides; s++) { const q = (s + (k & 1) * .5 * (sides < 8)) / sides * 6.2832; add(Math.cos(q) * r, -t, Math.sin(q) * r, Math.cos(q), ny, Math.sin(q), .40 + .60 * Math.exp(-(((t - .58) / .33) ** 2)), 1); } });
  for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < sides; s++) { const a = k * sides + s, b = k * sides + (s + 1) % sides, c = a + sides, d = b + sides; i.push(a, b, d, a, d, c); }
  if (cap) for (const [y0, y1, r, up] of [[.045, -.012, rings[0][1] * 1.04, 1], [-.985, -1.045, rings.at(-1)[1] * 1.04, -1]]) { const n = 8, k = v.length; for (let s = 0; s < n; s++) { const q = s / n * 6.2832, c = Math.cos(q), d = Math.sin(q); add(c * r, y0, d * r, c, 0, d, 0, 0); add(c * r, y1, d * r, c, 0, d, 0, 0); add(c * r, up > 0 ? y0 : y1, d * r, 0, up, 0, 0, 0); } for (let s = 0; s < n; s++) { const a = k + s * 3, b = k + (s + 1) % n * 3; i.push(a, b, b + 1, a, b + 1, a + 1); if (s > 0 && s < n - 1) up > 0 ? i.push(k + 2, k + 2 + (s + 1) * 3, k + 2 + s * 3) : i.push(k + 2, k + 2 + s * 3, k + 2 + (s + 1) * 3); } }
  return {v, i};
}
// five points of folded paper, a tip on top. It faces along z
function star() { const v = [], i = [], P = Array.from({length: 10}, (_, k) => { const r = k & 1 ? .205 : .5, q = Math.PI / 2 + k * Math.PI / 5; return [Math.cos(q) * r, Math.sin(q) * r - .5, 0, k & 1 ? .70 : .30]; }); for (const s of [1, -1]) for (let k = 0; k < 10; k++) { const A = [0, -.5, s * .17, 1], B = P[k], C = P[(k + 1) % 10], [p, q, r] = s > 0 ? [A, B, C] : [A, C, B], u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); for (const c of [p, q, r]) { i.push(v.length); v.push([c[0], c[1], c[2], n[0] / l, n[1] / l, n[2] / l, .5, c[3], 1]); } } return {v, i}; }
const ball = t => .53 * Math.sqrt(1 - (2 * t - 1) ** 2 * .87), FINE = [turned([0, .09, .25, .5, .75, .91, 1].map(t => [t, ball(t)]), 10, true), turned([[0, .185], [.07, .228], [.5, .245], [.93, .228], [1, .185]], 9, true), star()], ROUGH = [turned([0, .24, .76, 1].map(t => [t, ball(t)]), 6), turned([[0, .21], [.5, .25], [1, .21]], 6), star()];
const HIGH = [.38, .54, .50];   // how high the three are
// paper by day, and the light that comes through it: white, pale yellow, soft red, sea green
const PAPER = [0xf7efe0, 0xf3dc9c, 0xd0604a, 0x8dbfa8].map(hex), WARM = [[1, .70, .37], [1, .62, .22], [1, .235, .10], [.60, .80, .42]];
const tone = r => r < .40 ? 0 : r < .70 ? 1 : r < .86 ? 2 : 3, form = r => r < .52 ? 0 : r < .82 ? 1 : 2;
/* ---------- 2. what every lantern knows ---------- */
const dayU = uniform(0);   // runs to the new evening within a second
const stateA = attribute('state', 'vec4'), showN = clamp(dayU.sub(stateA.x.mul(255)).add(1), 0, 1);   // state: the evening it comes, -, -, its own phase
const windN = (at, phase) => { const g = sin(tU.mul(.31).add(at.x.mul(.02))).mul(.35).add(.75), a = tU.mul(1.25).add(phase), b = tU.mul(2.05).add(phase.mul(1.7)); return vec2(sin(a).mul(.7).add(sin(b).mul(.3)), sin(a.mul(.83).add(1.3)).mul(.6).add(sin(b.mul(1.13)).mul(.25))).mul(g); };
/* ---------- 3. paper ---------- */
function paperMaterial(fine) {
  const m = new THREE.MeshStandardNodeMaterial({roughness: 1, side: THREE.FrontSide}), hook = attribute('position', 'vec3'), off = attribute('offset', 'vec4'), nv = attribute('normal', 'vec4'), tint = attribute('tint', 'vec4'), warm = attribute('warm', 'vec4');
  const D = length(hook.sub(cameraPosition)), keep = fine ? step(D, NEAR) : step(NEAR, D).mul(smoothstep(FAR, FAR - 40, D)), o = off.xyz.mul(UNIT).mul(showN).mul(keep), tilt = windN(hook, stateA.w.mul(31)).mul(.035); m.positionNode = hook.add(vec3(o.x.add(o.y.mul(tilt.x)), o.y, o.z.add(o.y.mul(tilt.y))));
  const paper = varying(off.w), v = varying(nv.w.mul(.5).add(.5)), core = varying(tint.a), c = varying(tint.rgb.mul(tint.rgb)), w = varying(warm.rgb.mul(warm.rgb)), ribs = varying(warm.a), lit = varying(sin(tU.mul(7.3).add(stateA.w.mul(97))).mul(sin(tU.mul(4.1).add(stateA.w.mul(53)))).mul(.05).add(1));
  const x = v.mul(10), e = abs(fract(x).sub(.5)).mul(2), seam = smoothstep(.70, .98, e).mul(ribs).mul(clamp(float(1.25).sub(fwidth(x).mul(2.2)), 0, 1)), see = positionWorld.sub(cameraPosition).div(length(positionWorld.sub(cameraPosition))), face = abs(dot(normalWorld, see));
  m.colorNode = mix(vec3(.030, .024, .022), c.mul(float(1).sub(seam.mul(.24))).mul(.92), step(.5, paper));
  // the lamp inside: strongest around the middle, weaker where one looks through the paper at a slant
  const lamp = w.mul(lit).mul(core.mul(core).mul(1.15).add(.30)).mul(face.mul(.34).add(.66)).mul(float(1).sub(seam.mul(.36))).mul(nightU.mul(.62).add(.80));
  m.emissiveNode = lamp.mul(step(.5, paper)); return m;
}
/* ---------- 4. light: a soft ball around each lantern, the pool on the wall behind it or on the road below, the market's bulbs and steam ---------- */
// how: size in meters and what it is: 0 ball, 1 a pool that lies where it lies, 2 a bulb far away, 3 steam
function glowMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide}), at = attribute('position', 'vec3'), q = attribute('q', 'vec2'), tint = attribute('tint', 'vec4'), how = attribute('how', 'vec2'), kind = k => step(abs(how.y.sub(k)), .5);
  const to = at.sub(cameraPosition), l = length(to).toVar(), V = to.div(l), right = normalize(vec3(V.z.negate(), 0, V.x)), up = cross(right, V), age = fract(tU.mul(.11).add(stateA.w.mul(7.1))), steam = kind(3), R = mix(how.x, min(how.x.mul(3), how.x.add(6)), fogMix.mul(kind(0))).mul(steam.mul(age.mul(1.6).sub(.4)).add(1)).max(l.mul(pxU).mul(kind(2).mul(1.7).add(kind(0).mul(2.2)))).mul(showN);
  const see = exp(depthN(V, l).mul(-.52)), night = nightU.mul(.62).add(.38), near = smoothstep(3, 26, l).mul(.75).add(.25);
  const ball = mix(float(.23), near.mul(.50), fogMix), power = varying(tint.a.mul(see).mul(showN).mul(night).mul(kind(0).mul(ball).add(kind(1)).add(kind(2).mul(1.9)).add(steam.mul(age.mul(float(1).sub(age)).mul(3.2))))), flat = tint.rgb.mul(tint.rgb), c = varying(mix(flat, flat.mul(flat).add(.02), fogMix.mul(kind(0)).mul(.6))), Q = varying(q), is = varying(vec3(kind(0), kind(1), kind(2)));
  m.positionNode = select(how.y.greaterThan(.5).and(how.y.lessThan(1.5)), at, at.add(right.mul(q.x).add(up.mul(q.y)).mul(R)).sub(V.mul(min(l.mul(.05), .34).mul(kind(0)))).add(vec3(age.mul(1.1), age.mul(5.2), 0).mul(steam)));
  const r = length(Q), f = max(float(1).sub(r), 0), soft = f.mul(f); m.colorNode = c.mul(power).mul(is.x.mul(soft.mul(.72).add(exp(r.mul(r).mul(-26)).mul(.55))).add(is.y.mul(soft)).add(is.z.mul(smoothstep(1, .35, r))).add(float(1).sub(is.x).sub(is.y).sub(is.z).mul(soft))); return m;
}
/* ---------- 5. all of it ---------- */
export function makeLanterns(world) {
  const {land, lamps, spots} = world, {hooks} = lamps.hang ?? {hooks: []}, L = [], cards = [], byte = x => Math.max(0, Math.min(255, Math.round(x * 255)));
  /** one lantern: the nail, the way it faces, ride meter, evening */
  const lantern = (x, y, z, nx, nz, s, day, seed, {cord = .09, big = 1, shape = form(rnd(seed * 3 + 1)), color = tone(rnd(seed * 5 + 2))} = {}) => { const high = HIGH[shape] * big * (.92 + .16 * rnd(seed * 7)), o = {x, y, z, nx, nz, s, day, cord, shape, color, high, phase: rnd(seed * 11 + 3)}; L.push(o); return o; };
  const card = (P, tint, power, s, o, size, kind, q = null) => cards.push({P, tint, power, s, day: o.day ?? 4, phase: o.phase ?? 0, size, kind, q});
  /* ---- a. windows and porches ---- */
  const N = hooks.length / 10, houses = new Map(); for (let i = 0; i < N; i++) { const h = hooks.subarray(i * 10, i * 10 + 10), id = h[6]; if (!houses.has(id)) houses.set(id, {id, side: h[9], s: h[5], list: []}); houses.get(id).list.push(h); }
  const rows = new Map(); for (const h of houses.values()) { if (!rows.has(h.side)) rows.set(h.side, []); rows.get(h.side).push(h); } for (const r of rows.values()) { r.sort((a, b) => a.s - b.s); r.forEach((h, i) => { h.day = i & 1 ? 4 : 3; }); }
  // Tuesday's one window (hooks.js has looked for it). On Wednesday its neighbors have asked where one gets them
  const only = [...houses.values()].find(h => h.list[0][7] === 3); for (const h of houses.values()) if (rnd(h.id * 13 + 5 | 0) < .055 || only && Math.abs(h.s - only.s) < 26) h.day = 2; if (only) only.day = 1;
  for (const h of houses.values()) h.list.forEach((k, i) => { const [x, y, z, nx, nz, s, , kind, wide] = k, seed = Math.round(h.id * 3 + i * 17 + 1), day = i ? 4 : h.day, rx = nz, rz = -nx, three = kind !== 1 && wide > 1.9 && day === 4 && rnd(seed * 19) < .42;
    for (const u of three ? [-.31, 0, .31] : [kind === 1 || wide < 1.5 ? 0 : (rnd(seed * 23) - .5) * .34]) { const q = seed + (u ? u > 0 ? 7 : 5 : 0), o = lantern(x + rx * u * wide, y, z + rz * u * wide, nx, nz, s, day, q, {big: three ? .78 : h === only ? 1.3 : 1, ...(h === only ? {shape: 0, color: 2} : {})}), up = y - o.cord - o.high * .5, X = x + rx * u * wide, Z = z + rz * u * wide, r = three ? .85 : 1.15, w = kind === 1 ? -.10 : -.035, T = WARM[o.color];
      card([X, up, Z], T, three ? .8 : 1, s, o, h === only ? 1.15 : .74, 0); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.c = [...(o.c ?? []), X + rx * a * r + nx * w, up + b * r - .06, Z + rz * a * r + nz * w]; card(o.c, T, kind === 1 ? .12 : h === only ? .30 : .17, s, o, r, 1); } });
  /* ---- b. the night market, two streets north ---- */
  const market = night({land, card});
  /* ---- c. lists for the graphics chip, in the order of the ride ---- */
  L.sort((a, b) => a.s - b.s); cards.sort((a, b) => a.s - b.s);
  const bodies = (forms, fine) => {
    let nv = 0, ni = 0; for (const o of L) { nv += forms[o.shape].v.length + (fine ? 4 : 0); ni += forms[o.shape].i.length + (fine ? 6 : 0); } const p = new Float32Array(nv * 3), off = new Int16Array(nv * 4), nrm = new Int8Array(nv * 4), tint = new Uint8Array(nv * 4), warm = new Uint8Array(nv * 4), state = new Uint8Array(nv * 4), ix = new Uint32Array(ni), S = new Float32Array(L.length + 1), from = new Uint32Array(L.length + 1), short = x => Math.round(x / UNIT * 32767); let v = 0, i = 0;
    L.forEach((o, k) => { const F = forms[o.shape], rx = o.nz, rz = -o.nx, C = PAPER[o.color], G = WARM[o.color], base = v; S[k] = o.s; from[k] = i; const corner = (x, y, z, nx, ny, nz, h, core, part) => { p.set([o.x, o.y, o.z], v * 3); off.set([short(x), short(y), short(z), part * 32767], v * 4); nrm.set([nx * 127, ny * 127, nz * 127, (h * 2 - 1) * 127].map(q => Math.max(-127, Math.min(127, Math.round(q)))), v * 4); tint.set([Math.sqrt(C[0]), Math.sqrt(C[1]), Math.sqrt(C[2]), core].map(byte), v * 4); warm.set([Math.sqrt(G[0]), Math.sqrt(G[1]), Math.sqrt(G[2]), o.shape === 2 ? 0 : 1].map(byte), v * 4); state.set([o.day, 0, 0, byte(o.phase)], v * 4); v++; };
      for (const [x, y, z, nx, ny, nz, h, core, part] of F.v) { const X = x * o.high, Y = y * o.high - o.cord, Z = z * o.high; corner(rx * X + o.nx * Z, Y, rz * X + o.nz * Z, rx * nx + o.nx * nz, ny, rz * nx + o.nz * nz, h, core, part); } for (const q of F.i) ix[i++] = base + q;
      if (fine) { const k = v, t = .007; for (const [a, y] of [[-t, -o.cord], [t, -o.cord], [t, .02], [-t, .02]]) corner(rx * a, y, rz * a, o.nx, 0, o.nz, .5, 0, 0); for (const q of [0, 1, 2, 0, 2, 3]) ix[i++] = k + q; } });
    S[L.length] = 1e9; from[L.length] = i; const g = new THREE.BufferGeometry(); for (const [n, A, z, norm] of [['position', p, 3, false], ['offset', off, 4, true], ['normal', nrm, 4, true], ['tint', tint, 4, true], ['warm', warm, 4, true], ['state', state, 4, true]]) g.setAttribute(n, new THREE.BufferAttribute(A, z, norm)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return add(new THREE.Mesh(g, paperMaterial(fine)), fine ? 'lanterns near' : 'lanterns far', S, from, true);
  };
  const add = (mesh, name, S, from, shaded) => { mesh.name = name; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.receiveShadow = shaded; mesh.userData = {always: true, noAO: true, S, from}; mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); scene.add(mesh); return mesh; };
  const fine = bodies(FINE, true), rough = bodies(ROUGH, false);
  const glow = (() => { const n = cards.length, p = new Float32Array(n * 12), q = new Float32Array(n * 8), tint = new Uint8Array(n * 16), state = new Uint8Array(n * 16), how = new Float32Array(n * 8), ix = new Uint32Array(n * 6), S = new Float32Array(n + 1), from = new Uint32Array(n + 1), Q = [-1, -1, 1, -1, 1, 1, -1, 1];
    cards.forEach((c, k) => { S[k] = c.s; from[k] = k * 6; for (let e = 0; e < 4; e++) { const v = k * 4 + e; for (let j = 0; j < 3; j++) p[v * 3 + j] = c.P.length > 3 ? c.P[e * 3 + j] : c.P[j]; q[v * 2] = (c.q ?? Q)[e * 2]; q[v * 2 + 1] = (c.q ?? Q)[e * 2 + 1]; tint.set([Math.sqrt(c.tint[0]), Math.sqrt(c.tint[1]), Math.sqrt(c.tint[2]), c.power].map(byte), v * 4); state.set([c.day, 0, 0, byte(c.phase)], v * 4); how[v * 2] = c.size; how[v * 2 + 1] = c.kind; } ix.set([0, 1, 2, 0, 2, 3].map(j => k * 4 + j), k * 6); }); S[n] = 1e9; from[n] = n * 6;
    const g = new THREE.BufferGeometry(); for (const [name, A, z, norm] of [['position', p, 3, false], ['q', q, 2, false], ['tint', tint, 4, true], ['state', state, 4, true], ['how', how, 2, false]]) g.setAttribute(name, new THREE.BufferAttribute(A, z, norm)); g.setIndex(new THREE.BufferAttribute(ix, 1)); const m = add(new THREE.Mesh(g, glowMaterial()), 'lantern light', S, from, false); m.renderOrder = 4; return m; })();
  /* ---- d. before every picture ---- */
  const find = (S, s) => { let a = 0, b = S.length - 1; while (a < b) { const m = a + b >> 1; if (S[m] < s) a = m + 1; else b = m; } return a; }, range = (mesh, lo, hi) => { const {S, from} = mesh.userData, a = from[find(S, lo)], b = from[find(S, hi)]; mesh.visible = b > a; mesh.geometry.setDrawRange(a, b - a); };
  const look = new THREE.Vector3(), sound = {x: 0, y: 0, z: 0, on: false, kind: 'market', v: 0}; spots?.set('night market', sound); let day = -1, now = 0;
  const update = (dt, w) => {
    // who rides up the coast on the bike sees Judah's end from the west: there the lanterns hang too
    const S = w.S, street = w.place === 'street'; if (!S) return; const ra = westOf(S.x, S.z), rd = northOf(S.x, S.z), shore = w.place === 'park' && ra > 1535 && ra < 1900 && rd > -130 && rd < 660; if (w.day !== day || !w.still) { if (day < 0 || !w.still) now = w.day; day = w.day; } now += Math.max(-dt * 2.8, Math.min(dt * 2.8, day - now)); dayU.value = now;
    const any = (street || shore) && now > .02, friday = street && now > 3.02, s = S.s ?? 0;
    if (!any) { fine.visible = rough.visible = glow.visible = false; market.show(false, 0); sound.on = false; return; }
    // where the camera is along the ride, and which way it looks: ahead it needs everything, behind it nothing
    const c = w.camera.position, a = westOf(c.x, c.z), d = northOf(c.x, c.z), at = d > 104 && a > 930 ? a + 4596.6 : d > 8 && a > 925 && a < 966 ? 5334 + d : a + 4389, E = w.camera.matrixWorld.elements, f = d > 8 && a > 925 && a < 966 ? -(E[8] * N3[0] + E[10] * N3[1]) : -(E[8] * D3[0] + E[10] * D3[1]), back = f < .55, front = f > -.55, reach = lerp(FAR, 210, w.fog);
    if (shore) { range(fine, d < 330 ? 6080 : FRONT + d - NEAR - 6, FRONT + d + NEAR + 6); range(rough, 5900, FRONT + d + FAR); range(glow, 4900, FRONT + 700); }   // Judah's end first, then the ocean front
    else { range(fine, at - (back ? NEAR + 6 : 12), at + (front ? NEAR + 6 : 12)); range(rough, at - (back ? reach : 12), at > 5950 ? FRONT + 700 : at + (front ? reach : 12)); range(glow, at - (back ? 1400 : 25), at + (front ? 1400 : 25)); } market.show(friday && (s < 3790 || w.still), a);
    // two streets over one hears it, best where an avenue opens
    sound.on = friday && s > 3040 && s < 3780; if (sound.on) market.hear(a, sound);
  };
  return world.lanterns = {update, only: only && {s: only.s, x: only.list[0][0], y: only.list[0][1], z: only.list[0][2], dark: only.list[0][7] >= 2}, meshes: [fine, rough, glow, ...market.meshes], count: {lanterns: L.length, cards: cards.length}};
}
