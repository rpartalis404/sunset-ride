// THE SHORE AS A SURFER SEES IT, from Point Lobos to Fort Funston. What only the eye on the water needs is built here; ground, seawall, dunes and houses belong to everybody.
//   const afar = makeAfar(world)          afar.update(dt, w) before every picture, w as for the sound
import {westOf, northOf} from '../shared/base.js';
import {SHAPES} from '../world/plants.js';
import {parkEdge, BELT, skyline, groves} from './cypress.js';
import {duneAfar} from './dune.js';
import {strollers} from './strollers.js';
import {northEnd} from './north.js';
import {southEnd} from './south.js';
// where the surfer waits between two waves [a, d, y], and what must stand free above the trees: middle of the cap, the hub, tips of the sails
const EYES = [[1965, 1434, 4.3], [1952, 1182, 4.1], [1940, 934, 1.8], [1949, 703, 4.1]], CAPS = [[1552, 1242, 27.5, 17, 2], [1485, 640, 28.5, 17, 3]].map(([x, z, y, r, k]) => ({a: westOf(-x, -z), d: northOf(-x, -z), y, r, k}));
export function makeAfar(world) {
  const {shore} = world, edge = parkEdge(shore), dune = duneAfar(shore), folk = strollers(shore), north = northEnd(), south = southEnd(), sea = [...edge, ...folk], all = [...edge, ...dune, ...folk, ...north.meshes, ...south]; for (const m of sea) m.userData.off = true;
  // the far boxes that stand where the flats of the north are built now fold up
  for (const o of world.scene.children) if (o.name === 'buildings' && o.geometry.attributes.b0) { const p = o.geometry.attributes.b0, size = o.geometry.attributes.b1; for (let i = 0; i < p.count; i++) { const a = westOf(p.getX(i), p.getZ(i)), d = northOf(p.getX(i), p.getZ(i)); if (a > 1420 && a < 1600 && d > 1445 && d < 1852 && north.lots.some(q => a > q[0] - 3 && a < q[1] + 3 && d > q[2] - 3 && d < q[3] + 3)) size.setXYZ(i, 0, 0, 0); } }
  // at sea the belt stands where on the bike ride single trees stand beside the trail, and nothing grows in front of the two windmills. The change happens in the cut between two rides, never in sight
  let trees = null, own = null, on = false;
  const hides = (a, d, y, r, h) => CAPS.some(c => EYES.some(e => { if (Math.abs(e[1] - c.d) > 420) return false; const u = (e[0] - a) / (e[0] - c.a); if (u < .5 || u > .985) return false; const at = e[1] + (c.d - e[1]) * u, low = e[2] + (c.y - 14 - e[2]) * u, high = e[2] + (c.y + 9 - e[2]) * u; return Math.abs(at - d) < r + 7 && y + h > low && y + h * .35 < high; }));
  const pick = T => { const o = []; for (let i = 0; i < T.count; i++) { const q = T.kind[i]; if (q > 8 || !T.size[i]) continue; const a = westOf(T.x[i], T.z[i]), d = northOf(T.x[i], T.z[i]); if (a > (q > 2 && q !== 5 ? 1320 : BELT.a0) && a < BELT.a1 && d > BELT.d0 && d < BELT.d1 || a > 1380 && a < 1572 && hides(a, d, T.y[i], SHAPES[q].R * T.size[i] * .8, SHAPES[q].H * T.size[i])) o.push(i); } return o; };
  // the woods are planted after us: at the first picture, still behind the opening, the high trees behind the belt get the form that the long lens needs
  const ready = () => { const T = world.woods?.trees; if (!T || trees) return; const gone = pick(T), high = skyline(T, shore, EYES, new Set(gone)), G = groves(T, high); G.userData.off = !on; G.userData.always = true; G.visible = on; sea.push(G); all.push(G); trees = [...gone, ...high]; own = trees.map(i => T.size[i]); };
  const plant = want => { const T = world.woods?.trees; if (!T) return; ready(); trees.forEach((i, k) => { if (want) own[k] = T.size[i] || own[k]; T.size[i] = want ? 0 : own[k]; }); world.woods.again?.(); };
  return {edge, get trees() { return trees?.length ?? 0; }, count: () => all.map(m => [m.name, (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 * (Number.isFinite(m.geometry.instanceCount) ? m.geometry.instanceCount : 1)]), update(dt, w) { if (!trees) ready(); const want = w.place === 'sea'; if (want === on) return; on = want; for (const m of sea) { m.userData.off = !want; if (m.userData.always) m.visible = want; } plant(want); }};
}
