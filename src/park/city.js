// THE CITY FAR AWAY. The finely built houses, streets and lamps of the skate ride stand 1,100 m and more south of the trail, behind rows of plain houses and all the trees. While the ride is in the woods the plain boxes
// of the map stand in for them, as they do for somebody who looks down from the tower's hill (world/far.js, plainFar): from here nobody can tell them apart, and they need a hundredth of the triangles (at 640 m
// 780,000 less). Everything changes in the tunnel below the Murphy Windmill, where leaves close the view. The trees along those streets sleep from there to the last tunnel under the summit.
import {scene} from '../shared/sky.js';
import {hideBand, plainStreets} from '../world/far.js';
const SEA = 5108, SUMMIT = 160, HILL = 790;   // meters along the trail; and how far east the camera must be before the hill's houses are looked after here (west of x 770 plainFar does it)
export function makeCity() {
  let glows = null, hill = null, trees = null, plain = false, high = false, bare = false;
  const swap = (list, band, to) => { for (const m of list) m.userData.off = to; hideBand(band, !to); }, set = (a, b, c) => { if (a !== plain) { plain = a; plainStreets('park', a ? 2 : 0); for (const m of glows) m.userData.off = a; } if (b !== high || b && hill.length && !hill[0].userData.off) swap(hill, 2, high = b); if (c !== bare) { bare = c; for (const [m, mask] of trees) m.layers.mask = c ? 0 : mask; } };
  return {get off() { return plain; }, wake() { if (glows) set(false, false, false); }, update({S, camera}) {
    if (!glows) { glows = []; hill = []; trees = []; scene.traverse(o => { if (!o.isMesh) return; if (o.name === 'lantern glow' && o.userData.max === 260) glows.push(o); else if (/^houses U/.test(o.name)) hill.push(o); else if (/^street trees /.test(o.name)) trees.push([o, o.layers.mask]); }); }
    const c = camera.position, by = Math.abs(c.x - S.x) + Math.abs(c.z - S.z) < 24 && c.y - S.y < 9; set(by && S.s < SEA, by && c.x > HILL, by && S.s < SEA && S.s > SUMMIT); }};   // plainFar may have switched them on again since. A camera that has left the rider (the title, a picture from the air) sees everything
}
