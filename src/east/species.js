// WHICH TREE STANDS WHERE beyond the lake. The aerial picture knows the place and the height of every tree, not its kind; taken alone it made nearly all of them blue gums. In groves, some of them are the cypresses and pines that really grow there too. Places, numbers and heights stay as they are.
//   species(WOOD, meadow)      once, on the unpacked list public/bake/woods.bin, before anything is built from it (so that the far crowns, the shade and the room beside the way know it too)
import {rnd} from '../shared/frame.js';
import {vn} from '../park/craft.js';
import {SHAPES} from '../world/plants.js';
/** tree i of kind k at x, z, so far from the middle of the way → the kind it shall be */
const better = (i, k, x, z, d) => { const n = .72 * vn(x * .0135, z * .0135, 311) + .28 * vn(x * .05, z * .05, 77), q = rnd(i * 7 + 5); return n < .47 ? k : n < .60 ? d < 9.5 ? 3 : q < .62 ? 1 : 2 : d < 6 ? k : q < .6 ? 3 : 4; };   // close to the way only what is bare below
const size = (k, to) => SHAPES[k].H / SHAPES[to].H * (to === 2 ? .62 : .9);
export function species(T, land) {
  if (T.kind.mixed) return; T.kind.mixed = true;
  for (let i = 0; i < T.kind.length; i++) { const k = T.kind[i], x = T.x0 + T.x[i] / 8, z = T.z0 + T.z[i] / 8; if (!T.size[i] || k < 6 || k > 8 || x < 1790) continue; const to = better(i, k, x, z, Math.abs(land.near(x, z)[1])); if (to !== k) { T.size[i] = Math.min(170, Math.round(T.size[i] * size(k, to))); T.kind[i] = to; } } }
/** the same on the finished woods, when nobody has asked before */
export function speciesLate(trees, land) {
  if (trees.kind.mixed) return; trees.kind.mixed = true;
  for (let i = 0; i < trees.count; i++) { const k = trees.kind[i], x = trees.x[i], z = trees.z[i]; if (!trees.size[i] || k < 6 || k > 8 || x < 1790) continue; const to = better(i, k, x, z, Math.abs(land.near(x, z)[1])); if (to !== k) { trees.size[i] = Math.min(1.42, trees.size[i] * size(k, to)); trees.kind[i] = to; } } }
