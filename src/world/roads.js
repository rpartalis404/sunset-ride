// THE ROADS OF THE PARK AND THE BEACH, from the open street map: one picture that knows at every meter how far the next road is, so that asphalt, paint and gutters lie exactly on any ground, and plants keep away from them.
//   const roads = makeRoads(R)        R = the unpacked public/bake/roads.bin
//   roads.at(x, z) -> meters outside the asphalt, below 0 on it          roads.wayAt(x, z) -> {name, kind, half, th, e} of the road there or null
//   roadSkin(xz, noise) for materials -> {on, tar, off}: how much asphalt, its color, meters outside
import * as THREE from 'three/webgpu';
import {vec2, vec3, float, texture, mix, smoothstep, step, abs, max, min, fract, fwidth, select, dot} from 'three/tsl';
import {noi} from '../shared/noise.js';
import {dist} from '../shared/sky.js';
export const EARTH = 6;   // kind 6: a path of bare earth between the trees (painted by src/park/branches.js), kind 5: asphalt without lines
export const X0 = -1800, Z0 = -1730; const W = 5220, H = 1260, REACH = 7.5, data = new Uint8Array(W * H * 4);
export const roadT = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.UnsignedByteType); roadT.magFilter = roadT.minFilter = THREE.LinearFilter; roadT.generateMipmaps = false; for (let i = 0; i < data.length; i += 4) data[i] = 255; roadT.needsUpdate = true;
// red = meters outside the edge (-8 to 8), green = meters across from the middle (-4 to 4), blue = kind, alpha = half the width
export function makeRoads(R) {
  const best = new Float32Array(W * H).fill(99), who = new Uint16Array(W * H), {hypot, min, max, floor, ceil, round} = Math, ways = R.ways.map(w => ({...w, p: w.p.map(v => v / 4)}));
  ways.forEach((w, id) => { const {p, half} = w, r = half + REACH; for (let i = 0; i < p.length - 2; i += 2) { const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, q = dx * dx + dz * dz || 1, l = Math.sqrt(q), i0 = max(0, ceil(min(ax, ax + dx) - r - X0 - .5)), i1 = min(W - 1, floor(max(ax, ax + dx) + r - X0 - .5)), j0 = max(0, ceil(min(az, az + dz) - r - Z0 - .5)), j1 = min(H - 1, floor(max(az, az + dz) + r - Z0 - .5));
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = X0 + k + .5 - ax, z = Z0 + j + .5 - az; let t = (x * dx + z * dz) / q; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - t * dx, ez = z - t * dz, d = hypot(ex, ez), sd = d - half, o = j * W + k; if (sd >= best[o]) continue; best[o] = sd; who[o] = id + 1; const e = ((z * dx - x * dz) / l < 0 ? -1 : 1) * d, c = o * 4; data[c] = max(0, min(255, round((sd + 8) * 15.9375))); data[c + 1] = max(0, min(255, round((e + 4) * 31.875))); data[c + 2] = w.kind * 40; data[c + 3] = round(half * 25); } } });
  roadT.needsUpdate = true;
  const at = (x, z) => { const u = x - X0 - .5, v = z - Z0 - .5; if (u < 0 || v < 0 || u >= W - 1 || v >= H - 1) return 9; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = (j * W + i) * 4, n = k + W * 4; return ((data[k] * (1 - a) + data[k + 4] * a) * (1 - b) + (data[n] * (1 - a) + data[n + 4] * a) * b) / 15.9375 - 8; };
  const wayAt = (x, z) => { const i = floor(x - X0), j = floor(z - Z0); if (i < 0 || j < 0 || i >= W || j >= H) return null; const w = ways[who[j * W + i] - 1]; if (!w) return null; let b = 1e9, out = null; const {p} = w; for (let k = 0; k < p.length - 2; k += 2) { const dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1], q = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - p[k]) * dx + (z - p[k + 1]) * dz) / q)), ex = x - p[k] - t * dx, ez = z - p[k + 1] - t * dz, d = ex * ex + ez * ez; if (d < b) { b = d; out = {name: w.name, kind: w.kind, half: w.half, th: Math.atan2(dx, -dz), e: Math.sqrt(d) * (ez * dx - ex * dz < 0 ? -1 : 1), x: p[k] + t * dx, z: p[k + 1] + t * dz}; } } return out; };
  return {ways, stairs: R.stairs, gates: R.gates.map(v => v / 10), at, wayAt};
}
/** The stones in asphalt and the grains in concrete, seen up to 26 m ahead: 1 = even, below it pores, above it pale stones. Two layers turned against each other, so that nothing repeats */
export const grit = (q, k = .8) => { const v = noi(q.mul(.43)).g.add(noi(vec2(q.x.mul(.71).add(q.y.mul(.55)), q.y.mul(.71).sub(q.x.mul(.55)))).g).sub(1); return mix(float(1), v.mul(k).add(1).add(smoothstep(.22, .46, v).mul(k * .5)), smoothstep(26, 5, dist)); };
/** Asphalt and concrete stay gray. A late evening is pink above and violet beside the sun, and a road that takes all of it goes maroon in the light and purple in the shade.
    So part of that color is taken back after the light has fallen, most of all where green is missing. k = a node: 1 on asphalt, less on concrete, 0 elsewhere */
export const keepGray = (m, k) => { const lit = m.setupLighting; m.setupLighting = function (b) { const c = vec3(lit.call(this, b)).toVar(), q = mix(c, vec3(dot(c, vec3(.28, .60, .12))), float(k).mul(.35)).toVar(), pink = max(q.r.add(q.b).mul(.5).sub(q.g), 0).mul(k).mul(.6); return q.add(vec3(-.4, .5, -.4).mul(pink)).max(0); }; return m; };
const line = (x, c, w, soft) => smoothstep(w.add(soft), w.sub(soft.mul(.6)), abs(x.sub(c)));
/** asphalt with its paint. n1, n2 soft noise, n3 fine noise, s0 the soil picture */
export function roadSkin(q, {n1, n2, n3, grain}) {
  const T = texture(roadT, vec2(q.x.sub(X0).div(W), q.y.sub(Z0).div(H))), off = T.r.mul(16).sub(8), e = T.g.mul(8).sub(4), kind = T.b.mul(255 / 40).add(.5).floor(), half = T.a.mul(10.2), px = fwidth(q.x).add(fwidth(q.y)).mul(.55).max(.012), is = k => step(abs(kind.sub(k)), .5);
  const soil = step(EARTH - .5, kind), soft = px.add(.05).add(soil.mul(.20)), on = smoothstep(soft, soft.negate(), off.add(n3.sub(.5).mul(soil.mul(.45).add(.10))).add(n2.sub(.5).mul(soil.mul(.8))));
  const crack = smoothstep(.011, .003, abs(noi(q.mul(.17)).r.sub(.5))).mul(smoothstep(.44, .60, n1)).mul(smoothstep(.10, .03, px)), seam = smoothstep(.05, .02, abs(e.sub(1.9).add(n2.sub(.5).mul(.12)))).mul(.18);
  let tar = mix(vec3(.112, .110, .110), vec3(.198, .192, .184), n2.mul(.55).add(n1.mul(.45))).mul(grain.mul(.34).add(.82)).mul(grit(q)).mul(crack.mul(-.42).add(1)).mul(seam.oneMinus());
  tar = tar.mul(smoothstep(.45, .2, abs(abs(e).sub(half.mul(.42)))).mul(-.09).add(1));   // two darker tracks where the wheels run
  const worn = smoothstep(.22, .50, noi(q.mul(.31)).g.mul(.55).add(n3.mul(.45))), w = float(.052), thin = smoothstep(.55, .10, px);
  const yellow = max(line(e, float(.13), w, px.mul(.7)), line(e, float(-.13), w, px.mul(.7))).mul(is(1)).mul(step(off, -2.2)), wide = step(5, half), lane = select(half.greaterThan(5), abs(e).sub(1.65), e), run = select(kind.greaterThan(2.5), q.x, q.y), dash = step(fract(run.div(12)), .28);
  const cityWay = max(is(2), is(3)), white = max(line(lane, float(0), w, px.mul(.7)).mul(dash), line(off, float(-.32), w, px.mul(.7))).mul(cityWay).mul(step(off, -.1)), stall = line(fract(q.y.div(2.75)).sub(.5).mul(2.75), float(0), w, px.mul(.7)).mul(step(-5.2, off)).mul(step(off, -.15)).mul(is(4)).mul(step(5, half));
  tar = mix(tar, vec3(.52, .505, .475), max(white, stall).mul(worn).mul(thin).mul(.80)); tar = mix(tar, vec3(.50, .33, .075), yellow.mul(worn).mul(thin).mul(.78)); void wide; void min;
  return {on, tar, off, kind, soil};
}
