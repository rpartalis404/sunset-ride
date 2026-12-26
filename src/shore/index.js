// THE BEACH: ground, sea, grass, steps, fences and the log.
//   const beach = await makeBeach(world, sheets)        sheets = the pieces that the street's worker made (shoreSheets)
import * as THREE from 'three/webgpu';
import {scene, offU} from '../shared/sky.js';
import {sandMaterial, drift} from './sand.js';
import {westOf, northOf, ss} from '../shared/frame.js';
import {makeSurf} from './surf.js';
import {dunePlants} from './plants.js';
import {shoreThings, clearOf, LOG} from './things.js';
import {seawall} from './highway.js';
export function makeBeach(world, sheets) {
  const {picture, shore, far} = world, sand = sandMaterial(), meshes = [];
  for (const p of sheets) { const g = new THREE.BufferGeometry(); for (const [n, s, norm] of [['p', 3], ['n', 3], ['st', 2], ['kd', 4, true], ['ways', 4]]) g.setAttribute({p: 'position', n: 'normal'}[n] ?? n, new THREE.BufferAttribute(p[n], s, !!norm)); g.setIndex(new THREE.BufferAttribute(p.ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...p.center), p.radius); const m = new THREE.Mesh(g, sand); m.name = 'beach'; m.receiveShadow = true; m.matrixAutoUpdate = false; if (p.level) m.userData.min = 460; else m.userData.max = 460; scene.add(m); meshes.push(m); }
  const surf = makeSurf(shore, far); picture.before.push((c, cam) => surf.update(c, cam));
  picture.before.push(c => { offU.value = ss(1650, 1790, westOf(c.x, c.z)); });   // comes and goes while one paddles, never while one stands
  const heap = drift(shore, LOG, sand); scene.add(heap);
  const plants = dunePlants(shore, clearOf), things = shoreThings(shore), highway = seawall(shore, world.roads.stairs); picture.before.push((c, cam) => { if (c.x < -1180) plants.update(c, cam); else for (const l of plants.lists) for (const m of l.meshes) m.visible = false; });
  // the sand as it is drawn around the log, for whoever walks or sits there
  const ground = (x, z) => { const a = westOf(x, z), d = northOf(x, z), y = shore.at(a, d); return a > LOG.a - 4.4 && a < LOG.a + 3.4 && d > LOG.d0 - 3.4 && d < LOG.d1 + 3.4 ? Math.max(y, heap.at(a, d)) : y; };
  things.ball.position.y = ground(things.ball.position.x, things.ball.position.z) + .026;
  return {meshes, surf, sand, plants, things, heap, highway, LOG, ground};
}
