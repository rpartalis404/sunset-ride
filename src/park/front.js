// THE PARK AS A SURFER SEES IT, for the light version at sea (shared/device.js). Nobody builds the park there, but its edge is the horizon: the closed belt of cypresses, the two windmills above it and the
// Beach Chalet between them. In the full version all this comes from shore/afar.js and from makePark.
//   const front = makeFront(world)          (the sails turn by themselves)
import {scene} from '../shared/sky.js';
import {parkEdge} from '../shore/cypress.js';
import {mill, DUTCH, MURPHY} from './mills.js';
import {makeChalet} from './chalet.js';
export function makeFront(world) {
  const {glade: land, shore, picture} = world, edge = parkEdge(shore); for (const o of [DUTCH, MURPHY]) o.y = land.raw(o.x, o.z);
  const dutch = mill(DUTCH), murphy = mill(MURPHY), chalet = makeChalet(land.ground); for (const m of [chalet.pool].flat()) if (m) scene.remove(m);   // the light of its lamps on the lawn: too far to see
  const all = [...edge, ...[dutch.body, dutch.sails, murphy.body, murphy.sails, chalet.meshes].flat(2).filter(Boolean)]; for (const m of all) { m.castShadow = false; m.userData.max = 0; }
  let last = -1; picture.before.push((c, cam, t) => { const dt = last < 0 ? 0 : Math.min(.1, Math.max(0, t - last)); last = t; if (dt > 0) { dutch.update(dt, .38); murphy.update(dt, .32); } });
  return {edge, dutch, murphy, chalet, meshes: all, update() {}};
}
