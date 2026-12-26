// STEP 2: houses as plain boxes, a gray street, gray cars. Only for trying the feel: open the game with ?gray
import * as THREE from 'three/webgpu';
import {attribute, varying, vec3, mix, smoothstep, abs, step, float, max, fwidth, positionWorld, clamp} from 'three/tsl';
import {W, rnd} from '../shared/frame.js';
import {scene} from '../shared/sky.js';
import {pastRider, underRider} from '../shared/picture.js';
import {streetSheets} from './surface.js';
import {RK, JUDAH, RJ} from '../world/land.js';
export function grayStreet(land, lots, course, from, to) {
  const road = new THREE.MeshStandardNodeMaterial({roughness: .82}), st = varying(attribute('st', 'vec2')), k = varying(attribute('curb', 'float')), w = max(fwidth(k), .004), on = smoothstep(w.negate(), w, k), line = (x, h) => { const q = max(fwidth(x), .004); return smoothstep(float(h).add(q), float(h).sub(q), abs(x)); };
  let c = mix(vec3(.42, .40, .37), vec3(.15, .147, .143), on); const ad = abs(st.y); c = mix(c, vec3(.62, .60, .56), line(ad.sub(3.9), .05).add(line(ad.sub(5.45), .05)).clamp(0, 1).mul(step(6.2, varying(attribute('off', 'float'))))); c = mix(c, vec3(.055, .055, .058), varying(attribute('mended', 'float')).mul(on).mul(.8));
  road.colorNode = c.mul(underRider(positionWorld)); road.receivedShadowNode = shadow => shadow.mul(pastRider(positionWorld));
  for (const s of streetSheets(land, from - 260, to + 700)) {
    const g = new THREE.BufferGeometry(), n = s.p.length / 3, curb = new Float32Array(n), off = new Float32Array(n), patch = new Float32Array(n); for (let i = 0; i < n; i++) { const a = s.st[i * 2], d = s.st[i * 2 + 1]; curb[i] = land.curb(a, d); off[i] = land.outA(a); patch[i] = land.humps.some(h => a - h.a > -1.0 && a - h.a < .3 && (h.street === 'J') === (d > 100)) ? 1 : 0; }
    g.setAttribute('position', new THREE.BufferAttribute(s.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(s.n, 3)); g.setAttribute('st', new THREE.BufferAttribute(s.st, 2)); g.setAttribute('curb', new THREE.BufferAttribute(curb, 1)); g.setAttribute('off', new THREE.BufferAttribute(off, 1)); g.setAttribute('mended', new THREE.BufferAttribute(patch, 1)); g.setIndex(new THREE.BufferAttribute(s.ix, 1));
    const m = new THREE.Mesh(g, road); m.receiveShadow = true; scene.add(m);
  }
  const wall = new THREE.MeshStandardNodeMaterial({roughness: .9}); wall.colorNode = varying(attribute('tone', 'float')).mul(vec3(.60, .56, .52)); const bins = new Map();
  const face = (o, P, y0, y1, tone) => { const n = P.length, area = P.reduce((s, p, i) => { const q = P[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), L = area > 0 ? P : [...P].reverse();   // P in (x, z)
    for (let i = 0; i < n; i++) { const a = L[i], b = L[(i + 1) % n], v = o.p.length / 3, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; o.p.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); for (let k = 0; k < 4; k++) { o.n.push(nx, 0, nz); o.t.push(tone); } o.i.push(v, v + 2, v + 1, v, v + 3, v + 2); }
    const v = o.p.length / 3, tri = THREE.ShapeUtils.triangulateShape(L.map(p => new THREE.Vector2(p[0], p[1])), []); for (const p of L) { o.p.push(p[0], y1, p[1]); o.n.push(0, 1, 0); o.t.push(tone * .7); } for (const t of tri) o.i.push(v + t[0], v + t[2], v + t[1]); };
  const at = (a) => { const k = Math.floor(a / 126); if (!bins.has(k)) bins.set(k, {p: [], n: [], t: [], i: []}); return bins.get(k); };
  for (const b of lots) { if (b.ca < from - 260 || b.ca > to + 700 || b.cd < -120 || b.cd > 120) continue; const y = land.raw(b.ca, b.cd); face(at(b.ca), b.P.map(([a, d]) => { const p = W(a, d, 0); return [p[0], p[2]]; }), y - 3, y + Math.max(b.h, 5.1), .75 + .35 * rnd(b.q)); }
  const pt = {}; for (const o of course.things) { const a = o.s - 4389; if (a < from - 260 || a > to + 700) continue; course.way.point(o.s, o.side, pt); const f = [Math.sin(pt.th), -Math.cos(pt.th)], r = [Math.cos(pt.th), Math.sin(pt.th)], y = course.base(pt.x, pt.z, o.s), P = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [pt.x + f[0] * u * o.long + r[0] * v * o.wide, pt.z + f[1] * u * o.long + r[1] * v * o.wide]); face(at(a), P, y - .2, y + (o.kind === 'tree' ? 5 : o.high * .92), o.kind === 'bin' ? .3 : o.kind === 'double' ? 1.3 : .55); }
  for (const w of course.walls) for (let s = w.from; s < w.to; s += 2.5) { const a = s - 4389; if (a < from - 260 || a > to + 700 || w.high < .2) continue; const e = Math.min(s + 2.5, w.to), P = [[s, w.side - .12], [e, w.side - .12], [e, w.side + .25], [s, w.side + .25]].map(([u, v]) => { course.way.point(u, v, pt); return [pt.x, pt.z]; }), b = course.base(...P[0], s); face(at(a), P, b - .1, b + w.high, 1.5); }
  for (const o of bins.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('tone', new THREE.Float32BufferAttribute(o.t, 1)); g.setIndex(o.i); const m = new THREE.Mesh(g, wall); m.castShadow = m.receiveShadow = true; scene.add(m); }
}
