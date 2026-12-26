// WHAT THE WORLD IS TOLD ABOUT A RIDE. The streets and the trail count their meters from the hill down to the sea; the bike rides them the other way. People, trains, animals, lanterns and the small wonders always hear
// the world's own meters, and in `way` which way the rider goes: 1 = they grow, -1 = they fall. Body, camera and sound get the ride as it is (its meters always grow).
//   const told = tellWorld(heard)       told.now(place)   once per picture: the same object, with place, ride, S, course and way of the ride that is on
//   lift(course, s) → meters of the ride for a place of the world          s = the world's meters
export const lift = (course, s) => course.here ? course.here(s) : s;
/** the same ride seen from the world: everything is read through, only the meters are turned around */
const facing = (p, c) => { const side = c.side ?? 0, turned = o => Object.create(o, {s: {get: () => c.there(o.s), enumerable: true}, d: {get: () => -side - o.d, enumerable: true}}); return {place: c.world.kind === 'board' ? 'street' : p.name, ride: turned(p.ride), S: turned(p.runner.shown), course: c.world, way: -1}; };
export function tellWorld(heard) {
  const told = Object.create(heard), seen = new Map(); Object.assign(told, {place: '', ride: null, S: null, course: null, way: 1});
  /** how a place looks from the world */
  told.of = p => { let q = seen.get(p); if (!q) seen.set(p, q = p.course.turned === -1 ? facing(p, p.course) : {place: p.name, ride: p.ride, S: p.runner.shown, course: p.course, way: 1}); return q; };
  told.now = p => { const q = told.of(p); told.place = q.place; told.ride = q.ride; told.S = q.S; told.course = q.course; told.way = q.way; return told; };
  return told;
}
