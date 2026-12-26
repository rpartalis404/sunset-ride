// AN OLD DOOR ON THE DUNE. From Wednesday on it leans there on a piece of driftwood, left of the path, and nobody says a word about it. Its place and its slope are the rules' (src/rules/course.js: door).
//   const door = makeDoor(course)      door.show(day)   0 Monday .. 4 Friday
import * as THREE from 'three/webgpu';
import {hex, shade} from '../shared/base.js';
import {scene} from '../shared/sky.js';
import {picture} from '../shared/picture.js';
import {Kit, bx, post, frame} from '../shared/kit.js';
import {kitMesh, movingM} from '../shared/paint.js';
import {driftwood} from './things.js';
export function makeDoor(course) {
  const q = course.door, a = course.way.point(q.from, q.side, {}), b = course.way.point(q.to, q.side, {}), long = q.to - q.from, y0 = course.base(a.x, a.z, q.from), y1 = course.base(b.x, b.z, q.to) + q.high;
  // lying flat: x to the left, y out of its face, z from the lower edge to the upper one
  const K = new Kit(), F = frame([0, 0, 0], [1, 0, 0], [0, 0, 1]), paint = hex(0x7f9c94), deep = shade(paint, .72), edge = hex(0xa88f6d), iron = hex(0x5c5650), brass = hex(0xa8854a), w = .43, box = (u0, u1, y0, y1, w0, w1, c, m = 2) => bx(K, F, u0, u1, y0, y1, w0 * long / 2.1, w1 * long / 2.1, c, m);
  box(-w, w, -.040, -.008, 0, 2.1, edge); box(-w + .004, w - .004, -.008, -.006, .004, 2.096, deep);
  for (const s of [-1, 1]) box(Math.min(s * w, s * .305), Math.max(s * w, s * .305), -.008, .002, 0, 2.1, paint); for (const [w0, w1] of [[0, .25], [.93, 1.09], [1.96, 2.1]]) box(-.305, .305, -.008, .002, w0, w1, paint); box(-.05, .05, -.008, .002, 1.09, 1.96, paint);   // stiles and rails: one wide panel below, two tall ones above
  for (const [u0, u1, w0, w1] of [[-.27, .27, .285, .895], [-.27, -.085, 1.125, 1.925], [.085, .27, 1.125, 1.925]]) box(u0, u1, -.008, -.002, w0, w1, shade(paint, .92));
  box(.335, .395, .001, .004, .93, 1.12, iron); post(K, frame([.365, 0, 1.03 * long / 2.1], [1, 0, 0], [0, 0, 1]), .012, .012, 0, .035, brass, 2, 8); post(K, frame([.365, .035, 1.03 * long / 2.1], [1, 0, 0], [0, 0, 1]), .026, .020, 0, .024, brass, 2, 10); for (const z of [.28, 1.75]) box(-w - .004, -w + .05, -.030, .004, z, z + .09, iron);
  const lean = new THREE.Group(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(b.x - a.x, y1 - y0, b.z - a.z).normalize(); X.crossVectors(Y.set(0, 1, 0), Z).normalize(); Y.crossVectors(Z, X); lean.matrix.makeBasis(X, Y, Z).setPosition(a.x, y0, a.z); lean.matrix.decompose(lean.position, lean.quaternion, lean.scale); scene.add(lean);
  const door = kitMesh(K.pack(), {name: 'old door', mat: movingM, into: lean});
  // the piece of driftwood below its upper end
  const D = driftwood(), at = (z, u, y) => [a.x + (b.x - a.x) * z / long + X.x * u, y, a.z + (b.z - a.z) * z / long + X.z * u], top = z => y0 + (y1 - y0) * z / long, z = long - .22, r = (top(z) - course.base(...((p) => [p[0], p[2], q.to])(at(z, 0, 0))) - .045) / 2 + .02;
  D.trunk([-.98, -.5, 0, .45, .83].map((u, i) => [...at(z + .05 * Math.sin(i * 1.9), u, top(z) - .045 - r), r * (1.04 - .05 * i)]), {sides: 9, seed: 417}); const log = D.done('driftwood under the door');
  const parts = [door, log]; let on = false; lean.updateMatrixWorld(true); for (const m of parts) { m.userData = {always: true}; m.visible = false; m.layers.enable(1); m.castShadow = true; }
  picture.before.push(c => { const near = on && (c.x - a.x) ** 2 + (c.z - a.z) ** 2 < 170 ** 2; for (const m of parts) m.visible = near; });
  return {parts, show(day) { on = q.on = day >= 2; }};
}
