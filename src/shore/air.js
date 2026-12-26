// THE AIR OVER THE WATER, light version: haze, the open sea far out, fog, for the big wave (src/sea/water.js) and the near sea (surf.js). The same rules as in shared/sky.js and world/far.js, written short, because a phone needs a second to translate a long program:
// down at the water there are no woods, no ocean that looms, no view from high above; the fog has no wisps here, and it is asked once for near and far together.
//   airOver(c, V, dd, q, far)      c: the water's color, a variable that is changed; V: the way there; dd: meters; q: the place in the world; far: 0 the water's own color, 1 that of the open sea (q and far may be missing: then no open sea)
import {If, float, vec2, vec3, exp, mix, normalize, dot, abs, smoothstep} from 'three/tsl';
import {D3, N3, tU} from '../shared/base.js';
import {noi} from '../shared/noise.js';
import {sunU, dayC, glintC, skyCol, fogLight, depthN, fogU, fogMix, fogP, clearU, hazeU, hazeTint} from '../shared/sky.js';
const sq = x => x.mul(x);
export function airOver(c, V, dd, q, far) {
  const rim = skyCol(normalize(vec3(V.x, .008, V.z))).toVar();   // the sky just above the horizon
  c.assign(mix(c, rim.mul(hazeTint).mul(.95), float(1).sub(exp(dd.mul(-.00026).mul(hazeU))).mul(clearU)));
  if (far) If(far.greaterThan(0), () => {
    const al = dot(q, vec2(...N3)), off = dot(q, vec2(...D3)), w = noi(vec2(al.mul(.0011), off.mul(.0046).add(tU.mul(.004)))).r.sub(.5).toVar(), up = normalize(vec3(V.x, abs(V.y).add(.20).add(w.mul(.26)), V.z)).toVar(), steep = smoothstep(.05, .42, abs(V.y)).toVar();
    const sh = normalize(sunU.xz), k = V.z.mul(sh.x).sub(V.x.mul(sh.y)).toVar(), path = exp(sq(k.div(.055)).negate()).add(exp(sq(k.div(.20)).negate()).mul(.30)).toVar(), dash = smoothstep(.44, .66, noi(vec2(al.mul(.010), off.mul(.034).add(tU.mul(.02)))).g.add(w.mul(.4))).toVar(), glint = glintC.mul(2.6).mul(path).mul(dash.mul(.95).add(.16)).mul(smoothstep(0, .06, dot(normalize(V.xz), sh))).toVar();
    const o = skyCol(up).mul(vec3(.38, .50, .54)).mul(mix(1, .17, steep)).add(mix(vec3(.010, .034, .040), vec3(.022, .050, .052).mul(dayC), steep)).toVar();
    If(fogMix.greaterThan(0), () => { o.assign(mix(o, fogLight(up).mul(vec3(.45, .51, .50)).add(rim.mul(fogP.y).mul(dash.mul(.8).add(.2).mul(smoothstep(60, 1800, dd)).mul(.8).add(path.mul(dash).mul(.35)))), fogMix)); });
    c.assign(mix(c, o.add(glint), far)); });
  fogOver(c, V, dd);
}
/** only the fog, for spray and mist */
export function fogOver(c, V, dd) { If(fogU.greaterThan(0), () => { c.assign(mix(c, fogLight(V).mul(.985), float(1).sub(exp(depthN(V, dd).negate())))); }); }
