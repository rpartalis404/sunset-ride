// THE COAST FROM HIGH ABOVE, for the start picture: surf in long white lines along the whole beach from Fort Funston to the Golden Gate, wet sand that mirrors the sky, and the sun's path as real water shows it, narrow at the horizon and wider toward you.
// The sea that rolls in beside the rider (surf.js) is made for eyes a few meters above it. Seen from the tower its waves would stand up like a jagged fence, so up there this one takes over (aboveU 1), and on the flight down it hands the water back.
// Everything is painted into the plain sea (world/far.js, openSea) and into the far land; nothing here is a thing of its own.
//   aboveU                      0 on a ride, 1 in the wide picture
//   coastA(al)                  meters west (street frame) of the waterline at al meters north, from -4400 to 3500
//   surfAbove(c, al, off, foot) paints the lines of surf into the color c of the open sea.  foot: how many meters of sea, outward, one pixel holds
//   pathAbove(V)                how much of the sun a rough sea throws back in direction V, 0 to 1
//   sparkle(al, off, foot)      dashes of light that keep their size in the picture, near and far
import * as THREE from 'three/webgpu';
import {vec2, vec3, float, texture, uniform, mix, smoothstep, floor, fract, abs, max, min, clamp, exp, pow, dot, log2, exp2} from 'three/tsl';
import {tU} from '../shared/base.js';
import {noi} from '../shared/noise.js';
import {sunU, sunC, dayC} from '../shared/sky.js';
export const aboveU = uniform(0);
// the waterline, one number every 250 m from 4,250 m south of Kirkham Street to 3,250 m north of it: read from the city's own land (far.bin), the last corners rounded off
const D0 = -4500, STEP = 250, LINE = [1240, 1252, 1266, 1321, 1373, 1444, 1492, 1540, 1546, 1552, 1564, 1574, 1592, 1608, 1636, 1648, 1662, 1668, 1681, 1700, 1718, 1722, 1720, 1730, 1770, 1815, 1845, 1868, 1880, 1700, 1479, 1160, 700];
const lineT = (() => { const n = LINE.length, o = new Float32Array(n); LINE.forEach((v, i) => { const a = LINE[Math.max(0, i - 1)], b = LINE[Math.min(n - 1, i + 1)]; o[i] = v * .5 + (a + b) * .25; }); const t = new THREE.DataTexture(Uint16Array.from(o, v => THREE.DataUtils.toHalfFloat(v)), n, 1, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
export const coastA = al => texture(lineT, vec2(al.sub(D0).div(STEP).add(.5).div(LINE.length), .5)).r;
/** light on a rough sea: only those faces shine that lean just right. Many lean a little, few lean much (sigma), so the path is narrow far out, where the eye sees them flat, and spreads toward the viewer */
export const pathAbove = V => { const h = sunU.sub(V).toVar(), up = max(h.y, .012), s2 = h.x.mul(h.x).add(h.z.mul(h.z)).div(up.mul(up)); return exp(s2.div(-.085)).mul(.78).add(exp(s2.div(-.62)).mul(.22)); };
/** the same pattern at every distance: two sizes of it, each a power of two of a pixel, melt into each other */
export const sparkle = (al, off, foot) => { const l = log2(max(foot.mul(3.2), 1)).toVar(), i = floor(l), at = k => { const s = exp2(k); return noi(vec2(al.div(s.mul(46)).add(k.mul(.37)), off.div(s.mul(15)).add(tU.mul(.016)).add(k.mul(.61)))).g; }; return mix(at(i), at(i.add(1)), fract(l)); };
/** surf: crests every 170 m that wander toward the beach, each one white only where it stands over a sandbar, with a veil of foam that stays behind it. Wider than life by half, or nobody would see it from the tower */
export const surfAbove = (c, al, off, foot) => {
  const n1 = noi(vec2(al.mul(.00052), .31)).r.sub(.5), n2 = noi(vec2(al.mul(.0021), tU.mul(.0016).add(.7))).r.sub(.5), n3 = noi(vec2(al.mul(.0074), tU.mul(.003).add(.2))).r.sub(.5), o = off.sub(coastA(al)).sub(n1.mul(90)).sub(n2.mul(38)).sub(n3.mul(15)).toVar(), EVERY = 172, ph = o.div(EVERY).add(tU.mul(.021)).toVar(), id = floor(ph), u = fract(ph), out = id.sub(tU.mul(.021)).mul(EVERY);   // out: how far from the sand this crest is
  const seg = noi(vec2(al.mul(.0011).add(id.mul(.173)), id.mul(.291))).r, fine = noi(vec2(al.mul(.0125).add(id.mul(.41)), u.mul(.35).add(id.mul(.13)))).r, bar = smoothstep(940, 640, out).mul(smoothstep(-150, 0, o)), near = smoothstep(700, 90, out), breaks = smoothstep(mix(float(.47), float(.16), near), mix(float(.68), float(.46), near), seg.add(fine.sub(.5).mul(.16))).toVar();
  const w = max(foot.mul(1.15).div(EVERY), .118), crest = smoothstep(1, .30, abs(u.sub(.20)).div(w.mul(2.3).mul(pow(breaks.max(.0001), .55)).add(.004))).toVar(), veil = smoothstep(.14, .24, u).mul(exp(u.sub(.22).max(0).mul(-2.4))).mul(smoothstep(.30, .66, noi(vec2(al.mul(.0068).add(id.mul(.7)), o.mul(.021))).g)).mul(.62), run = smoothstep(62, 14, abs(o.sub(20))).mul(.86);
  const white = clamp(max(crest.mul(breaks), veil.mul(breaks.mul(.8).add(.2)).mul(smoothstep(700, 260, out))).mul(bar).max(run), 0, 1).mul(smoothstep(-26, 6, o)).mul(smoothstep(2560, 2320, al)).mul(aboveU);   // north of Point Lobos the strait begins: no surf there
  const swell = smoothstep(.55, .05, abs(u.sub(.30)).mul(2)).mul(smoothstep(1500, 500, o)).mul(smoothstep(-20, 60, o)).mul(aboveU);   // the back of a swell that has not broken yet: a soft dark line
  return mix(c.mul(float(1).sub(swell.mul(.13))), dayC.mul(vec3(1.22, 1.24, 1.22)).add(sunC.mul(vec3(.52, .45, .37))), white.mul(.96));
};
/** the beach in the color of the far land: dry sand, then a wet strip that holds the sky. o: meters from the waterline, minus = ashore */
export const sandAbove = (al, off) => { const o = off.sub(coastA(al)).add(noi(vec2(al.mul(.0021), .2)).r.sub(.5).mul(36)); return {dry: smoothstep(-172, -128, o).mul(smoothstep(24, 4, o)).mul(aboveU), wet: smoothstep(-46, -14, o).mul(smoothstep(30, 10, o)).mul(aboveU), dune: smoothstep(-232, -190, o).mul(smoothstep(-128, -160, o)).mul(aboveU)}; };
void pow; void dot; void min;
