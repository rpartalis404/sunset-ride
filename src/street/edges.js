// THE EDGES OF THE TWO LONG STAIRS (the steps themselves: steps.js): on every step a light, worn nose, and behind it the dark strip that outdoor stairs have in California. From the ride one looks down almost as steeply as the flights fall, so ten meters ahead a step is two pixels high. Lines that are finer than the picture turn into crawling rings.
// So every line knows how high a step is on the screen: where that is less than about five pixels, the lines shrink back into the edge and take the tone around them, and only every second, fourth, eighth step keeps its own. The front of a landing always keeps it, and far away it grows a little, or it would break into dashes. steps.js paints the front of every tread in the mean tone of nose and strip, so nothing gets lighter or darker where the lines end.
import * as THREE from 'three/webgpu';
import {attribute, vec3, float, varying, cameraPosition, length, cross, smoothstep, clamp, mix, select, exp2} from 'three/tsl';
import {scene} from '../shared/sky.js';
import {pxU} from '../shared/base.js';
import {slim} from '../shared/paint.js';
import {NOSE, STRIP, MEAN, DROP} from './stair.js';
const {sin, cos} = Math;
const edgeM = () => {
  const P = attribute('position', 'vec3'), B = attribute('back', 'vec3'), q = attribute('q', 'vec3'), V = P.sub(cameraPosition), l = length(V);   // back: unit way up the stairs (x, z), y: how deep a tread is. q: meters behind the edge, how many steps share a line (0: each, 1: every second ...), 1 on the strip
  const high = length(cross(vec3(B.x.mul(B.y), float(DROP), B.z.mul(B.y)), V)).div(l.mul(l).mul(pxU)), rest = q.y.greaterThan(5), full = select(rest, clamp(l.mul(pxU).div(.028), 1, 2.4), smoothstep(3.8, 7, high.mul(exp2(q.y)))).toVar();
  const m = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide, roughness: .93}); m.positionNode = P.add(vec3(B.x, 0, B.z).mul(q.x.mul(full))); m.colorNode = mix(vec3(...MEAN), mix(vec3(...NOSE), vec3(...STRIP), varying(q.z)), varying(clamp(full, 0, 1))); return m; };
/** one small mesh for each of the stairs */
export function stairEdges(course) {
  const way = course.way, at = {}; let mat = null;
  for (const [k, F] of course.steps.entries()) {
    const T = F.treads, h = course.half[Math.round((F.from + F.to) / 2)], small = T.filter(t => t.s1 - t.s0 <= .6), deep = small.reduce((a, t) => a + t.s1 - t.s0, 0) / small.length, p = [], b = [], q = [], ix = []; let run = 0;
    T.forEach((t, i) => {
      if (!(i < T.length - 1 && t.y0 === t.y1 && T[i + 1].y0 < t.y1 - .01)) return; run = t.s1 - t.s0 > .6 ? 0 : run + 1; let share = 0; if (!run) share = 6; else while (share < 4 && !(run >> share & 1)) share++;
      const y = t.y1 + (t.y0 === T[0].y0 ? .009 : .003); way.point(t.s1, 0, at); const bx = -sin(at.th), bz = cos(at.th);
      for (const [o0, o1, inset, dark] of [[0, .026, 0, 0], [.030, .086, .05, 1]]) { const n = p.length / 3; for (const [d, o] of [[-h + inset, o1], [h - inset, o1], [h - inset, o0], [-h + inset, o0]]) { way.point(t.s1, d, at); p.push(at.x, y, at.z); b.push(bx, deep, bz); q.push(o, share, dark); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); } });
    const g = new THREE.BufferGeometry(), f = (name, a) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(a), 3)); f('position', p); f('back', b); f('q', q); f('normal', p.map((_, i) => i % 3 === 1 ? 1 : 0)); g.setIndex(new THREE.BufferAttribute(Uint16Array.from(ix), 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat ??= edgeM()); m.name = 'edges of the stairs ' + (k + 1); m.receiveShadow = true; m.userData = {max: 180, noAO: true}; m.matrixAutoUpdate = false; scene.add(m); slim(m); }
}
