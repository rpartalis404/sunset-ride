// EVERYTHING GREEN AND LOW BEYOND THE LAKE, along the ride of rules/east.js: the plane trees of the plaza, the tea garden behind its fence, the beds before the Conservatory of Flowers, tree ferns and rhododendrons on the promenade, Hippie Hill, the surroundings of Kezar Stadium; and what belongs to it: benches, lamps, low railings.
// The buildings are landmarks.js, the people people.js, the ground and the big old trees are made elsewhere (trail/ground.js, world/woods.js). This file only says who stands where; the shapes are in grove.js (the kit), planes.js (the plaza), pines.js (the tea garden), beds.js (the Conservatory), promenade.js (JFK Drive), lawns.js (Hippie Hill and the way to the stadium).
import {eastWay} from './stone.js';
import {crowd} from './grove.js';
import {makePlaza} from './planes.js';
import {makeTea, GATE} from './pines.js';
import {makeBeds} from './beds.js';
import {makePromenade} from './promenade.js';
import {makeLawns} from './lawns.js';
import {dryMap} from '../park/meadows.js';
import {inPlaza} from './stone.js';
import {glowMesh} from '../shared/paint.js';
import {speciesLate} from './species.js';
export function makeGarden(world) {
  const {meadow, woods, picture} = world, way = eastWay(world), glow = {p: [], u: [], i: []}, halos = [], kinds = [], {trees} = woods;
  // where the meadow's tall grass does not grow: lawns that are mown, gravel, beds.   [f(x, z), x0, x1, z0, z1]
  const mown = [], wild = meadow.wild; meadow.wild = (s, d, x, z) => { for (const m of mown) if (x > m[1] && x < m[2] && z > m[3] && z < m[4] && m[0](x, z)) return 0; return world.roads.at(x, z) < .4 ? 0 : wild(s, d, x, z); };   // and never on a street or a path
  const clear = (f, x0, x1, z0, z1) => { for (let i = 0; i < trees.count; i++) if (trees.size[i] && trees.x[i] > x0 && trees.x[i] < x1 && trees.z[i] > z0 && trees.z[i] < z1 && f(trees.x[i], trees.z[i], trees.kind[i])) trees.size[i] = 0; };
  speciesLate(trees, meadow);   // blue gums, cypresses and pines in groves (species.js)
  const bowl = (x, z) => { const [u, v] = inPlaza(x, z); return Math.abs(v) < 63 && u > -112 && u < 128 && (u < 92 || Math.hypot(u - 92, v * .62) < 38); }; mown.push([bowl, 1990, 2280, -1420, -1150]); clear(bowl, 1990, 2280, -1420, -1150);
  const plaza = makePlaza(world, way, {glow, halos}); kinds.push(...plaza.kinds);
  // the tea garden: no blue gums among its pines, no meadow under its azaleas
  const garden = (x, z) => { const [s, d] = way.near(x, z); return s > 498 && s < 634 && d < -7.4 && d > -46 || Math.hypot(x - GATE[0], z - GATE[1]) < 9 || x > 1922 && x < 1964 && Math.abs(z + 1239) < 6; }; const verge = (x, z) => { const [s, d] = way.near(x, z); return s > 496 && s < 640 && d < -2.4 && d > -7.5; };   // and between road and fence a mown strip without trees
  clear((x, z, k) => k > 5 && verge(x, z) || garden(x, z) && (k > 5 || Math.hypot(x - 1945, z + 1239) < 22), 1880, 2010, -1310, -1130); mown.push([(x, z) => garden(x, z) || verge(x, z), 1880, 2010, -1310, -1130]);
  const tea = makeTea(world, way); kinds.push(...tea.kinds);
  // before the Conservatory all lawn is mown, and nothing hides the house from the road
  const valley = (x, z) => x > 2728 && x < 2900 && z > -1501 && z < -1391 || x > 2838 && x < 2945 && z > -1478 && z < -1360 && way.near(x, z)[0] < 1792; mown.push([valley, 2690, 2946, -1502, -1359]);
  const beds = makeBeds(world, way, {glow, halos}); kinds.push(...beds.kinds); for (const k of beds.kinds) k.span = [1424, 1800]; for (const m of beds.meshes) m.userData.span = [1424, 1800];
  // the verges of the promenade are mown, too. On Hippie Hill and in the meadow the grass is short: green lawn, and where the ground is dry only low straw (dry: the ground's own map, park/meadows.js)
  const dry = meadow.dry = dryMap(), verges = (x, z) => { const [s, d] = way.near(x, z); return (s > 1030 && s < 1446 || s > 1780 && s < 1968) && d > -13 && d < 21; }, low = (x, z) => { const [s, d] = way.near(x, z); return s > 1962 && s < 2342 && d > -90 && d < 34; }; mown.push([verges, 2200, 3075, -1530, -1300], [(x, z) => low(x, z) && dry(x, z) < .45, 2890, 3100, -1330, -1000], [(x, z) => { const [s, d] = way.near(x, z); return s > 2496 && s < 2606 && Math.abs(d) < 22; }, 2930, 3060, -930, -840]);
  const lawns = makeLawns(world, way, {glow, halos}), promenade = makePromenade(world, way, {glow, halos, more: lawns.bushes}); kinds.push(...promenade.kinds); for (const m of lawns.hill) m.userData.span = [1990, 2440]; for (const m of lawns.gate) m.userData.span = [2380, 2720]; for (const m of promenade.meshes) m.userData.span = [1000, 2010];
  for (const k of plaza.kinds) k.span = [588, 1012]; for (const m of plaza.meshes) m.userData.span = [588, 1012]; for (const k of tea.kinds) k.span = [400, 676]; for (const m of tea.meshes) m.userData.span = [470, 660];
  const green = crowd(kinds), meshes = [...plaza.meshes, ...tea.meshes, ...beds.meshes, ...promenade.meshes, ...lawns.hill, ...lawns.gate]; for (const m of meshes) m.userData.east = true;
  let on = false, at = 0; picture.before.push((c, cam) => { if (on) green.update(cam, at); });   // sorted right before the picture is taken: only then it is known where the visitor looks
  // userData.span: the meters of the ride between which a thing can be seen
  return world.garden = {green, meshes, plaza, tea, beds, promenade, lawns, update(dt, told) { const here = told.place === 'east'; if (here) at = told.S.s; else if (on) green.leave(); on = here; for (const m of meshes) { const w = m.userData.span; m.userData.off = !here || !!w && (at < w[0] || at > w[1]); } }};
}
