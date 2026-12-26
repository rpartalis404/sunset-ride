// A CONTAINER SHIP ON THE HORIZON, on its way to the Golden Gate (reference/week.md, the sea). 290 meters long and seven and a half kilometers out it is just as wide as the sun, and while somebody sits on the log it passes in front of it: for a moment it fits exactly inside.
//   const ship = makeShip({x, z})  the seat on the log       ship.update(dt, heard, sunAz, camera)  once a picture       ship.off = degrees right of the sun
import * as THREE from 'three/webgpu';
import {Fn, vec3, float, attribute, positionWorld, cameraPosition, normalize, max, mix, dot, smoothstep, uniform} from 'three/tsl';
import {scene, skyCol, dayC, sunU} from '../shared/sky.js';
import {ss, rnd, R as DEG} from '../shared/frame.js';
const FAR = 7500, DAYS = [0, 2], PACE = .11, INSIDE = 36, {sin, cos, abs, min, max: most} = Math;   // degrees a second; so many seconds after the ride has ended it stands in the middle of the sun
/** the hull and what stands on it, stern at -145, bow at 145 meters: boxes [from, to, low, high, half width, how light], the front end of the first one leans out */
function hull() {
  const P = [], C = [], I = [], box = (u0, u1, y0, y1, w, c, rake = 0) => { const k = P.length / 3; for (const [u, y, s] of [[u0, y0, -1], [u1 - rake, y0, -1], [u1, y1, -1], [u0, y1, -1], [u0, y0, 1], [u1 - rake, y0, 1], [u1, y1, 1], [u0, y1, 1]]) { P.push(u, y, s * w); C.push(c); } for (const [a, b, d, e] of [[4, 5, 6, 7], [1, 0, 3, 2], [3, 7, 6, 2], [5, 1, 2, 6], [0, 4, 7, 3]]) I.push(k + a, k + b, k + d, k + a, k + d, k + e); };
  box(-145, 146, -1, 17, 20, .72, 17); box(114, 143, 17, 22, 17, .8, 0); box(-99, -82, 17, 60, 19, 1.5); box(-98, -84, 60, 64, 24, 1.4); box(-124, -109, 17, 53, 9, 1.15); box(126, 129.5, 22, 46, 2, .9); box(-93, -90, 64, 76, 2, .9);
  // the containers stand close: seen from the side they are one long dark wall with steps along its top
  let n = 0; for (const [u0, u1, top] of [[-143, -124, 21], [-109, -99, 27], [-82, 114, 33]]) for (let u = u0; u < u1 - .5; u += 14) { const h = top * (u > 56 ? 1 - (u - 56) / 130 : 1) - 5.5 * Math.floor(rnd(n + 71) * 2.2); box(u, min(u1, u + 14), 17, 17 + most(6, h), 19, .7 + .55 * rnd(n + 5)); n++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('light', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); return g;
}
export function makeShip(seat) {
  const gone = uniform(1), m = new THREE.MeshBasicNodeMaterial({fog: false});
  m.colorNode = Fn(() => { const V = normalize(positionWorld.sub(cameraPosition)).toVar(), sky = skyCol(normalize(vec3(V.x, max(V.y, .008), V.z))).toVar(), sun = smoothstep(.9965, .9996, dot(V, sunU)), dark = sky.mul(vec3(.50, .44, .50)).mul(float(1).sub(sun.mul(.86))).add(dayC.mul(attribute('light', 'float')).mul(.05)); return mix(dark, sky, gone); })();
  const mesh = new THREE.Mesh(hull(), m); mesh.name = 'ship on the horizon'; mesh.frustumCulled = false; mesh.visible = false; mesh.userData = {always: true, noAO: true}; scene.add(mesh);
  const me = {mesh, off: -9}; let at = null;
  me.update = (dt, h, sunAz, camera) => {
    const {ride} = h, sits = ride?.mode === 'log' && ride.log ? ride.log.t : 0, sea = h.place === 'sea' && ride?.part !== 'walk' && !sits, on = DAYS.includes(h.day) && h.fog < .35 && camera.position.x < -1500; mesh.visible = on; if (!on) { at = null; return; }
    // out on the water the sun is turned from wave to wave: there the ship keeps its true place. On land it comes toward the sun from the left
    const goal = sea ? 262 : sunAz / DEG + (sunAz < 0 ? 360 : 0) + (sits - INSIDE) * PACE, step = .3 * dt; at = at === null || abs(goal - at) > 12 ? goal : at + most(-step, min(step, goal - at)); me.off = at - (sunAz / DEG + (sunAz < 0 ? 360 : 0)); gone.value = sea ? .25 : .06 + .94 * ss(12, 19, me.off);
    const b = at * DEG; mesh.position.set(seat.x + sin(b) * FAR, .7, seat.z - cos(b) * FAR); mesh.rotation.y = -b; if (me.off > 19 && !sea) mesh.visible = false;
  };
  return me;
}
