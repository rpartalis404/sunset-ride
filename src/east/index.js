// THE PARK BEYOND THE LAKE: what stands and lives along the ride of rules/east.js, from the tea garden to the concert in Kezar Stadium. The ground, the roads and the big trees are made elsewhere (trail/ground.js, world/roads.js, world/woods.js); this file only calls the parts.
//   const parts = makeEast(world)      parts.update(dt, told) once per picture
import {makeLandmarks} from './landmarks.js';
import {makeGarden} from './garden.js';
import {makeLightshow} from './lightshow.js';
import {makeConcert} from './concert.js';
import {makePeople} from './people.js';
export function makeEast(world) {
  const list = []; for (const [name, make] of [['landmarks', makeLandmarks], ['garden', makeGarden], ['concert', makeConcert], ['people', makePeople], ['light', makeLightshow]]) { try { const p = make(world); if (p?.update) list.push(p); } catch (e) { console.error('beyond the lake, ' + name + ' left out: ' + (e.stack ?? e)); } }
  return {update(dt, told) { for (const p of list) p.update(dt, told); }};
}
