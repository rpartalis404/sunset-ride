// Places along the trail, for everything that is built: meters along (s) and to the right (d) → the world.
import {across} from './craft.js';
/** where people and other things of the game may meet the park's own. th = compass heading in radians (0 north, plus to the right), y = height of the world
 *  PAVILION  the open house on the lake's east shore (src/park/pavilion.js): its middle, its floor, and the round stone stool in the middle where somebody sits and plays, looking up at the trail. seat.y = top of the stool, feet stand on floor */
export const PAVILION = {x: 1602, z: -1031, floor: 90.92, seat: {x: 1602, z: -1031, y: 91.37, floor: 90.92, th: -1.083}};
/** COURT  the gravel of the petanque court: middle, th = the direction the balls are thrown (u), long and wide = its edges along and across (meters, across = to the right)
 *  BASKETS  the two far disc golf baskets [x, z]; the near one at 2,345 belongs to the thrower (src/folk/moments.js)
 *  GARDEN  the round flower garden below the Dutch Windmill, r = how far it reaches */
export const COURT = {x: -584.09, z: -1317.54, th: 1.234, long: [-7.4, 10.6], wide: [-2.5, 2.7]}, BASKETS = [[711, -1341], [397, -1378]], GARDEN = {x: -1535, z: -1226, r: 11.6};
/** BENCHES  every bench beside the trail, {meter: [meters beside the middle (plus = to the right on the way down), where the sitter looks in degrees, counted from the way down: -90 = to the left]}. src/park/small.js builds them, the people sit down on them */
export const BENCHES = {15: [-3.0, -40], 213: [-4.2, -80], 283: [4.4, -95], 741: [3.9, -90], 905: [-9.1, -90], 962: [-9.7, -90], 1604: [3.9, -90], 1652: [3.8, -85], 1708: [4.3, -120], 2936: [-4.2, -95], 2972: [-4.3, -80], 3342: [4.5, -90], 3476: [4.5, -88], 3846: [-4.9, -85], 3893: [-4.8, -95], 4458: [4.3, 70], 4632: [-4.3, 95], 4818: [4.2, -90]};
/** which way the ride goes: 1 = its meters grow (down to the sea), -1 = they fall (from the sea back up to the hill). Missing means 1 */
export const onward = heard => heard.way === -1 ? -1 : 1;
export function along(world) {
  const {park, glade} = world, w = park.way, p = {};
  const xz = (s, d) => { w.point(s, d, p); return [p.x, p.z]; }, line = s => w.at(w.y, s), th = s => { w.point(s, 0, p); return p.th; }, ground = (x, z) => glade.ground(x, z);
  /** a point in the world: y counts from the line's own height, or with abs = 1 from zero */
  const at = (s, d, y = 0, abs) => { w.point(s, d, p); return [p.x, abs ? y : line(s) + y, p.z]; };
  /** a point on the ground, y above it */
  const on = (s, d, y = 0) => { w.point(s, d, p); return [p.x, glade.ground(p.x, p.z) + y, p.z]; };
  /** a frame across the trail: u right, y up from the ground (or from the height given), w toward the rider who comes */
  const gate = (s, d = 0, y = null) => { w.point(s, d, p); return across(p.x, y ?? glade.ground(p.x, p.z), p.z, p.th); };
  return {xz, line, th, at, on, gate, ground, half: s => w.at(park.half, s), near: (x, z) => { const e = glade.near(x, z); return [e[0], e[1]]; }};
}
