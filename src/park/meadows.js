// WHERE THE GROUND OF THE PARK IS DRY IN SEPTEMBER: the bison's meadow, the field of the dogs, the archers' field. The painted map of the far world (public/bake/land.jpg, made after the aerial photo) is pale there instead of green;
// the ground's shader reads the same map with the same rule (parkMap in src/world/far.js), this is the answer for the plants.      dryMap() → (x, z) => 0 green .. 1 dry
import {Fn, float, vec3, attribute, varying, positionWorld, mix, smoothstep, max, dot, normalize, uniform} from 'three/tsl';
import {landT, parkMap} from '../world/far.js';
import {scene, KEY} from '../shared/sky.js';
/* Beyond the floor of the woods, 126 m from the trail, the painted map goes on, and to a sun as low as ours it is a flat gray sheet: so the archers' field and its hill lay behind the lawn like canvas. Two rules for all open ground of the park, for the last meters of the floor and for the map behind them, so that the one runs into the other.   L = parkMap(p) */
const openAt = (p, L) => smoothstep(.09, .19, L.map.r).mul(smoothstep(6, 18, p.z.add(1360).add(p.x.add(1680).mul(.0578)))).mul(smoothstep(6, 18, p.z.add(530).add(p.x.add(1640).mul(.064)).negate())).mul(smoothstep(-1598, -1586, p.x));
/** the color: grass at the end of summer, olive and straw, where the photo is only pale; not on asphalt */
export const straw = (p, L) => mix(vec3(1), vec3(.86, .95, .52), openAt(p, L).mul(L.bare.oneMinus()).mul(smoothstep(.80, .92, L.map.b.div(max(L.map.r, .01))).mul(smoothstep(.24, .18, L.map.r)).oneMinus()));
/** the light: grass stands up and catches a grazing sun, as the floor does (receivedShadowNode in src/trail/ground.js); the dark ground under trees does not */
export function sunlitMeadows() { const key = uniform(KEY), done = new Set(), p = positionWorld, L = parkMap(p); scene.traverse(o => { const m = o.material; if (o.name !== 'far ground' || done.has(m)) return; done.add(m); const N = varying(attribute('normal', 'vec3')); m.colorNode = m.colorNode.mul(straw(p, L)); m.receivedShadowNode = Fn(([s]) => s.mul(mix(float(1), mix(float(2.7), float(1), smoothstep(.12, .42, dot(normalize(N), key))), openAt(p, L)))); }); }
const X0 = -2456, Z0 = -2888, S = 4, I0 = 180, J0 = 325, W = 890, H = 295;   // the frame of that picture, and the part of it that is the park
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** the park between Fulton Street, Lincoln Way and the Beach Chalet */
export const inPark = (x, z) => ss(6, 18, z + 1360 + (x + 1680) * .0578) * ss(6, 18, -(z + 530 + (x + 1640) * .064)) * ss(-1598, -1586, x);
export function dryMap() {
  const img = landT?.image; if (!img?.width) { console.warn('no painted map for the dry meadows'); return () => 0; }
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, -I0, -J0); const d = g.getImageData(0, 0, W, H).data, o = new Float32Array(W * H), lin = Float32Array.from({length: 256}, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  for (let i = 0; i < W * H; i++) { const r = lin[d[i * 4]], b = lin[d[i * 4 + 2]]; o[i] = ss(.50, .68, b / Math.max(.01, r)) * ss(.17, .25, r); }
  return (x, z) => { const u = (x - X0) / S - .5 - I0, v = (z - Z0) / S - .5 - J0, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return 0; const a = u - i, b = v - j, k = j * W + i; return ((o[k] * (1 - a) + o[k + 1] * a) * (1 - b) + (o[k + W] * (1 - a) + o[k + W + 1] * a) * b) * inPark(x, z); };
}
/** Marx Meadow, a long strip of lawn between the trees south of meters 2,050 to 2,180, as the aerial photo shows it: nothing with a trunk stands on it */
const MARX = [[509, -1326], [540, -1341], [575, -1359], [600, -1375], [615, -1382], [630, -1380], [645, -1376], [646, -1354], [637, -1347], [617, -1346], [605, -1349], [590, -1346], [582, -1340], [580, -1331], [567, -1327], [555, -1322], [541, -1317], [534, -1307], [517, -1301], [512, -1290], [512, -1275], [495, -1287], [491, -1305], [495, -1312]];
export const MARX_BOX = [488, 650, -1385, -1272], onMarx = (x, z) => { let c = false; for (let i = 0, j = MARX.length - 1; i < MARX.length; j = i++) if (MARX[i][1] > z !== MARX[j][1] > z && x < (MARX[j][0] - MARX[i][0]) * (z - MARX[i][1]) / (MARX[j][1] - MARX[i][1]) + MARX[i][0]) c = !c; return c; };
