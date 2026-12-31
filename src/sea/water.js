// THE SURFING WAVE, drawn: one sheet from the near sea to the horizon, laid out once a picture by the GPU. Lifted from reference/wave.html (sections 1, 2, 5, 6) and put under the game's own evening, fog and place.
//   const water = makeWater(light, pictures, picture, surf)      water.update(renderer)  before every picture while the sea is on    water.show(true | false)
// Everything here is written in the wave's own frame (shape.js): x toward the beach, y up, z along the crest. The meshes carry the matrix that leads into the world. Only sky, haze and fog are asked with world directions: `out()`.
import * as THREE from 'three/webgpu';
import {Fn, If, Loop, Discard, attribute, float, int, ivec2, vec2, vec3, vec4, uniform, uniformArray, texture, textureLoad, varying, varyingProperty, attributeArray, instanceIndex, positionGeometry, positionWorld, positionView, cameraPosition, cameraProjectionMatrix, transformNormalToView, frontFacing, screenUV, screenSize, screenCoordinate, uv, hash, select, mix, smoothstep, asinh, dot, cross, normalize, length, exp, max, min, sin, cos, abs, sqrt, fract, fwidth} from 'three/tsl';
import {scene, SUN, sunU, sunC, dayC, sun as lamp, sunThru, fogNow, fogC, fogU, clearU, haze, fogSee, skyNow} from '../shared/sky.js';
import {lerp, ss} from '../shared/base.js';
import {openSea} from '../world/far.js';
import {airOver, fogOver} from '../shore/air.js';
import {NK, NU, TABLE, SPLINE, rowOf, TIP, LIP, DRAW, PACE, LANDS, SEA, KEEP, WHOLE, CHOP, K1, CALM, ACROSS, PAST, past, now, line, base, X3, S3, wave, ahead} from './shape.js';
import {LU, MURK} from './light.js';
import {GL, LIGHT} from '../shared/device.js';
/* ---------- numbers handed over once a picture ---------- */
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), un = v => uniform(v), T = un(0), high = un(2), curl = un(0), tube = un(.2), ox = un(0), flow = un(0), born = un(1), lineU = uniform(new THREE.Vector4()), pastU = uniformArray(new Array(PAST).fill(0), 'float');
export const U = {T, high, curl, tube, ox, flow, born};
const eye = uniform(V3()), sun = uniform(V3(-1, .1, 0));         // camera and sun as the wave sees them
export const out = d => vec3(d.x.mul(X3[0]).add(d.z.mul(S3[0])), d.y, d.x.mul(X3[1]).add(d.z.mul(S3[1])));   // a direction of the wave in the world
const sq = x => x.mul(x), fade = (a, b, x) => a < b ? smoothstep(a, b, x) : smoothstep(b, a, x).oneMinus();   // sq, because pow() of a negative number is undefined on the GPU. fade: 0 at a, 1 at b, in either direction
/* ---------- the light on it: the rows of the game's evening once more, as water needs them: height of the sun's top edge, sunlight, light of the sky ---------- */
const ROWS = [[8, [1, .72, .42], [1.05, 1.05, 1.08]], [5, [1, .58, .25], [1, 1, 1]], [2.5, [1, .43, .15], [.92, .88, .96]], [0, [1, .25, .08], [.66, .62, .80]], [-3, [1, .25, .08], [.34, .36, .55]]];
const col = () => uniform(new THREE.Color(0)), SUNLIGHT = col(), SKY = col(), GLOW = col(), hex = h => vec3(...new THREE.Color(h).toArray()), SKYLIGHT = SKY.mul(hex(0xc0c0e2)), SHADE = SKY.mul(hex(0x666a98)), tmpC = new THREE.Color(), silver = new THREE.Color();
export const WET = {SUNLIGHT, SKY, GLOW, SKYLIGHT, SHADE};
export function waterLight(at) {
  let i = 0; while (i < ROWS.length - 2 && at < ROWS[i + 1][0]) i++; const [a, b] = [ROWS[i], ROWS[i + 1]], k = Math.min(1, Math.max(0, (a[0] - at) / (a[0] - b[0]))), put = (u, n) => u.value.setRGB(...a[n].map((x, c) => lerp(x, b[n][c], k))), up = ss(0, 2.5, at) * (fogNow.f ? sunThru.value : 1);
  put(SUNLIGHT, 1); put(SKY, 2); if (fogNow.g) SKY.value.lerp(silver.copy(fogC[2].value).multiplyScalar(1.25), fogNow.g);   // under the lid the light comes from everywhere
  { const g = fogNow.g || 0; FOAM.value.set(1.38 - .10 * g, 1.25 + .12 * g, 1.11 - .15 * g); }
  const {r, g, b: blue} = SUNLIGHT.value.multiplyScalar(up); GLOW.value.setRGB(r * .68, g * 1.03, blue * 1.8).add(tmpC.copy(SKY.value).multiplyScalar(.13 - .13 * up));   // light that goes through the wave: the sun's, later that of the whole sky
}
/* ---------- the shape again, line by line from the same numbers ---------- */
let noiseTex, slopeTex, spriteTex, lightTex; const tableTex = new THREE.DataTexture(TABLE, NU, NK, THREE.RGBAFormat, THREE.FloatType); tableTex.needsUpdate = true;
const noise = p => texture(noiseTex, p), slopes = p => texture(slopeTex, p).sub(.5), warp = a => Math.asinh((a + 1.5) / 2), LO = warp(-70), SC = (NK - 1) / (warp(45) - LO);
const cellG = Fn(([r, u]) => {
  const y = r.clamp(0, NK - 1).toVar(), x = u.clamp(0, 1).mul(NU - 1).toVar(), j = y.floor().toInt().toVar(), i = x.floor().toInt().toVar(), sum = vec4(0).toVar();
  if (LIGHT) {   // the same sum of sixteen places, as a loop: a shorter program
    const cubic = f => vec4(f.oneMinus().pow3(), f.mul(3).sub(6).mul(f).mul(f).add(4), f.mul(-3).add(3).mul(f).add(3).mul(f).add(1), f.pow3()).div(6).toVar(), wy = cubic(y.fract().toVar()), wx = cubic(x.fract().toVar());
    Loop({start: 0, end: 16, type: 'int'}, ({i: k}) => { const m = k.div(4).toVar(), n = k.sub(m.mul(4)).toVar(); sum.addAssign(textureLoad(tableTex, ivec2(i.add(n).sub(1).clamp(0, NU - 1), j.add(m).sub(1).clamp(0, NK - 1))).mul(wx.element(n)).mul(wy.element(m))); });
    return sum;
  }
  const w = f => SPLINE.map(([a, b, c, d]) => f.mul(d).add(c).mul(f).add(b).mul(f).add(a).div(6).toVar()), wy = w(y.fract().toVar()), wx = w(x.fract().toVar());
  for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) sum.addAssign(textureLoad(tableTex, ivec2(i.add(n - 1).clamp(0, NU - 1), j.add(m - 1).clamp(0, NK - 1))).mul(wx[n]).mul(wy[m]));
  return sum;
});
const squeezeG = a => select(a.greaterThan(-KEEP), a, select(a.greaterThan(tube.mul(-WHOLE).sub(KEEP)), a.add(KEEP).div(tube).sub(KEEP), a.add(tube.sub(1).mul(WHOLE))));
const unsqueezeG = b => select(b.greaterThan(-KEEP), b, select(b.greaterThan(-KEEP - WHOLE), b.add(KEEP).mul(tube).sub(KEEP), b.sub(tube.sub(1).mul(WHOLE))));
const rowG = a => asinh(squeezeG(a).add(1.5).div(2)).sub(LO).mul(SC), aheadG = (s, c = curl) => s.sub(c).add(sin(s.mul(.11)).mul(1.3)).add(sin(s.mul(.31).add(1)).mul(.6)).div(high);
/** the place along the crest that lies `d` meters ahead of the break standing at c. The break runs unevenly (shape.js: uneven): without that all spray stood up to two meters beside the lip it came from */
const unevenG = s => sin(s.mul(.11)).mul(1.3).add(sin(s.mul(.31).add(1)).mul(.6)), placeG = (c, d) => { const to = c.add(d).toVar(), s = to.sub(unevenG(to)).toVar(); s.assign(to.sub(unevenG(s))); s.assign(to.sub(unevenG(s))); return s; };
const curlG = t => { const x = T.sub(t).mul(10).clamp(0, PAST - 1.01).toVar(), i = x.floor().toInt().toVar(); return mix(pastU.element(i), pastU.element(i.add(1)), x.fract()); };
const outAt = (x, s) => lineU.x.add(s.mul(lineU.y.add(s.mul(lineU.z.add(s.mul(lineU.w)))))).sub(ox).sub(x).mul(ACROSS);   // meters from the waterline
/** the same for a place of the world, for the near sea at the beach (shore/surf.js), which gives way along this line */
export const outWorld = q => { const a = q.x.sub(base[0]), b = q.y.sub(base[1]), s = a.mul(S3[0]).add(b.mul(S3[1])), k = a.mul(X3[0]).add(b.mul(X3[1])); return lineU.x.add(s.mul(lineU.y.add(s.mul(lineU.z.add(s.mul(lineU.w)))))).sub(k).mul(ACROSS); };
/** small waves for the near sea when the camera is down there: slopes from the same pictures as on the big wave */
/* the light version looks up two of the three */
export const ripple = q => LIGHT ? slopes(q.mul(vec2(.71, .52)).add(vec2(.1, T.mul(.05)))).xy.mul(.42).add(slopes(q.mul(vec2(.17, .14)).add(vec2(T.mul(.021), .3))).xy.mul(.36)) : slopes(q.mul(vec2(.71, .52)).add(vec2(.1, T.mul(.05)))).xy.mul(.34).add(slopes(q.mul(vec2(.17, .14)).add(vec2(T.mul(.021), .3))).xy.mul(.34)).add(slopes(q.mul(vec2(1.9, 1.4)).add(vec2(T.mul(.09), T.mul(-.05)))).xy.mul(.16));
/** the same for a corner that is moved by them (soak.js): there the picture's step of detail has to be named */
export const rippleAt = q => { const at = (x, y, l, t) => texture(slopeTex, q.mul(vec2(x, y)).add(t)).level(l).sub(.5).xy; return at(.71, .52, 3.2, vec2(.1, T.mul(.05))).mul(.34).add(at(.17, .14, 1.5, vec2(T.mul(.021), .3)).mul(.34)).add(at(1.9, 1.4, 4.4, vec2(T.mul(.09), T.mul(-.05))).mul(.16)); };
/** rings that run out from the surfer who sits in the water, around body and board (soak.js sets them): slope of the water at e, seen from the seat; b leads from the seat to the nose. ring(q): the same for a place of the world */
const ringSlope = (e, b) => { const d = e.sub(b.mul(dot(e, b).div(dot(b, b).max(.01)).clamp(0, 1))).toVar(), r = length(d).max(.02).toVar(); return d.div(r).mul(sin(r.mul(15).sub(T.mul(6.6))).mul(exp(r.mul(-1.15))).mul(smoothstep(.08, .36, r)).mul(.34).mul(ring.k)); };
export const ring = q => ringSlope(q.sub(ring.world.xy), ring.world.zw); ring.k = un(0); ring.at = uniform(new THREE.Vector4(0, 0, 1, 0)); ring.world = uniform(new THREE.Vector4(0, 0, 1, 0));
const seaG = Fn(([x, s, t]) => {
  const far = fade(-16, -58, x).sub(1).mul(born).add(1).mul(fade(-900, -300, x)), p = cos(x.mul(K1).add(sin(s.mul(.012)).mul(.35).mul(fade(0, -170, x)))).mul(.5).add(.5).toVar();
  const chop = CHOP.reduce((h, [a, kx, ks, w]) => h.add(sin(x.add(flow).mul(kx).add(s.mul(ks)).add(t.mul(w))).mul(a)), float(0));
  return far.mul(p.mul(p).mul(p).mul(sin(s.mul(.021).add(x.mul(.013))).mul(.4).add(1.15)).sub(.25)).add(fade(16, 30, x).mul(-.8).mul(born).add(1).mul(chop));
});
export const waveG = Fn(([s, u, t, c]) => {
  const a = aheadG(s, c).toVar(), p = cellG(rowG(a), u).toVar(), run = exp(max(u.negate(), 0).mul(2.6)).sub(1).mul(30).sub(exp(max(u.sub(1), 0).mul(5.6)).sub(1).mul(14)).toVar();
  const h = sin(s.mul(.047)).mul(.05).add(sin(s.mul(.13).add(2)).mul(.03)).add(1).mul(high).mul(fade(20, 110, a).mul(-.9).add(1)).toVar(), x = p.x.mul(h).add(run).toVar();
  return vec4(x, p.y.mul(h).mul(born).add(seaG(x, s, t).mul(fade(.03, .3, p.y).mul(-.85).mul(born).add(1))).mul(fade(...CALM, outAt(x, s))), s, p.z.mul(h).sub(run));
}, {s: 'float', u: 'float', t: 'float', c: 'float', return: 'vec4'});
const crestG = a => textureLoad(tableTex, ivec2(0, rowG(a).round().toInt().clamp(0, NK - 1))).w.mul(high).mul(born);
/** the board as the water feels it: its middle, the way it points, its right side (all in the wave's frame), which rail cuts in (1 the right one, -1 the left), how much it is in the water, how hard it turns, how round its way is (one over meters, plus to the right). jets.js sets it */
export const DECK = {o: uniform(V3()), f: uniform(V3(0, 0, 1)), r: uniform(V3(-1, 0, 0)), side: un(1), k: un(0), hard: un(0), bend: un(0)};
/** WHITE WATER: more air than water, so light goes in everywhere and comes out everywhere. Bright and soft, blue-gray only deep between the clumps; where the sun gets over the crest into it, it glows. N0: the net's own upright, Nf: with the clumps on it, clump 0..1: how high on one, lump: how far the net itself bulges */
const FOAM = uniform(new THREE.Vector3(1.38, 1.25, 1.11));   // what the sky does to it: it takes the light of the whole evening, not only the blue above. In the fog, where all light is gray, it turned violet: there it is drawn toward white (waterLight)
const snow = (P, N0, Nf, clump, lump, look) => {
  const sunAir = sunAtG(P.add(N0.mul(.35))), pit = fade(.60, .18, clump.mul(.62).add(lump.mul(.55))), warm = dot(Nf, sun).mul(.5).add(.5).max(0).mul(.52).add(look.mul(look).mul(.22)).add(.06);
  return mix(SHADE, SKYLIGHT, Nf.y.mul(.36).add(.68).clamp(0, 1)).mul(FOAM).add(SUNLIGHT.mul(sunAir).mul(warm).mul(1.35)).mul(mix(vec3(1), vec3(.66, .73, .86), pit.mul(.85)));
};
/** share of sunlight reaching a point in the air: does its ray to the sun clear the crest? */
export const sunAtG = p => { const l = p.x.sub(high.mul(.3)).max(0).div(sun.x.negate().max(.05)); return max(smoothstep(-.5, .7, p.y.add(sun.y.mul(l)).sub(crestG(aheadG(p.z.add(sun.z.mul(l)))))), smoothstep(-.05, .05, sun.x)); };   // a sun that shines in from the front reaches everything
/* ---------- the sheet ---------- */
const DS = LIGHT ? .32 : .14, FRAY = .24, center = un(0), rows = [], cols = [];   // column spacing near the lip (m), how deep its edge frays (wave heights)
// how many rows each piece of the profile gets: flat water behind, its foot, the face, the lip twice, the back, its end, flat water in front. The light version has a quarter of the corners
const PARTS = LIGHT ? [8, 6, 16, 7, 7, 11, 5, 14] : [16, 11, 34, 14, 14, 22, 10, 36], EDGES = [-1, 0, .17, .53, LIP, .65, .82, 1, 2]; export const FLAT = [PARTS[0], PARTS[7]];   // FLAT: rows of the two flat pieces (soak.js)
PARTS.forEach((n, k) => { const from = EDGES[k], to = EDGES[k + 1]; for (let i = 0; i < n; i++) rows.push(from + (to - from) * i / n); }); const [TAIL, GROW] = LIGHT ? [37, 1.2] : [69, 1.105];
for (let x = -32; x < 14; x += x > -15 && x < 5 ? DS : DS * 2) cols.push(x); for (let i = 1, d = DS * 2, x = 0; i <= TAIL; i++) { d *= GROW; x += d; cols.push(14 + x); cols.unshift(-32 - x); }
const NR = rows.length, COUNT = NR * cols.length, grid = attributeArray(COUNT, 'vec2'), skin = attributeArray(COUNT, 'vec4'), skinN = attributeArray(COUNT, 'vec4');
cols.forEach((x, i) => rows.forEach((v, j) => grid.value.array.set([x, v], (i * NR + j) * 2)));
/** the two columns of the sheet's net between which a place s along the crest lies: far from the break they stand meters apart (soak.js) */
export const columns = (s, o) => { const x = s - center.value; let a = 0, b = cols.length - 1; while (b - a > 1) { const m = a + b >> 1; if (cols[m] <= x) a = m; else b = m; } o[0] = cols[a] + center.value; o[1] = cols[b] + center.value; return o; };
/** where the white water piles up: 0 smooth water, 1 deep foam. a already squeezed. Where the lip has just landed it lies only at the foot of the fallen sheet; from there it climbs up in front of it, and three wave heights further back it has swallowed everything */
const climb = a => fade(-2.2, -5.6, a).mul(.215).add(.605), base0 = a => mix(.585, .25, fade(-3.7, -5.3, a)), heap = (a, u) => { const top = climb(a).toVar(); return fade(LANDS + .1, -3.2, a).mul(fade(-46, -12, a)).mul(mix(fade(.545, .585, u), fade(.17, .25, u), fade(-3.4, -4.8, a))).mul(mix(smoothstep(top.sub(.045), top.add(.03), u).oneMinus(), fade(.98, .80, u), fade(-5.4, -7, a))).mul(born); };
/** the lip on its way down and the sheet that hangs behind it: clear water, seen against the light. 1 on its outer side */
const sheet = (a, u) => fade(.45, -.35, a).mul(fade(-7, -5, a)).mul(fade(.585, .60, u)).mul(fade(.82, .74, u)).mul(born);
const foamUV = (s, x, y, k, v) => vec2(s.mul(k), y.sub(x).add(T.mul(v)).mul(k));   // where on a cloud of white water: up its front and over its top in even steps, whatever the water below is doing (told along the water's own skin the clumps were drawn out like folded cloth). They tumble forward and down; layers of two speeds slide over each other, so it boils
const pulse = (s, t) => smoothstep(.30, .82, noise(vec2(s.mul(.052), t.mul(.11))).level(1).r);   // the lip hits the water in sections, one after the other, each with another weight: 0 a soft one, 1 a heavy one
/* the rider's track: for every half meter of crest, which water was under the board. The wave then draws that line up its face and into the lip */
const TRACK = 48, track = uniformArray(new Array(TRACK).fill(1e4), 'float'), trackAt = un(-1e4), slot = k => (k % TRACK + TRACK) % TRACK; let last = null;
export function leaveTrack(s, u, t = now.t) {
  const q = wave(s, u, t)[3] - now.flow, k = Math.floor(s * 2); if (!last || Math.abs(s - last[0]) > 3) { track.array.fill(1e4); last = [s, q]; }
  const [s0, q0] = last, k0 = Math.floor(s0 * 2); for (let i = Math.min(k, k0) + 1; i <= Math.max(k, k0); i++) track.array[slot(i)] = q0 + (q - q0) * (i / 2 - s0) / ((s - s0) || 1);
  track.array[slot(s < s0 ? k : k + 1)] = q; last = [s, q]; trackAt.value = s;   // and the next one, so the line reaches the board
}
export const noTrack = () => { trackAt.value = -1e4; last = null; };

// what the board does to the wall: a dark strip under it, a lip of white along the rail that cuts in, a heap at the tail, and from there the wake
const cuts = (c, P, N0, look, noiseAt) => If(DECK.k.greaterThan(.01), () => {
  const e = P.sub(DECK.o).toVar(), z = dot(e, DECK.f).toVar(), x = dot(e, DECK.r).toVar(); const by0 = DECK.k.mul(fade(.60, .28, abs(dot(e, cross(DECK.f, DECK.r))))).toVar(); If(abs(z.add(.9)).lessThan(3).and(abs(x).lessThan(1.6)).and(by0.greaterThan(.01)), () => {
    const n = noiseAt(vec2(P.z.mul(.55), P.y.sub(P.x).add(T.mul(1.6)).mul(.55))).r.toVar(), half = sqrt(max(sq(z.mul(.93)).oneMinus(), 0)).mul(.27), out = abs(x).sub(half).toVar(), hard = DECK.hard, by = select(x.greaterThan(0), DECK.side, DECK.side.negate()).mul(.36).add(.64);
    c.mulAssign(fade(.46, 0, out).mul(fade(1.22, .85, abs(z))).mul(select(x.greaterThan(0), float(.25), float(.52))).mul(by0).oneMinus());
    const b = z.negate().sub(.72).toVar(), rim = fade(hard.mul(.16).add(.17), .02, out.add(n.sub(.5).mul(.16))).mul(fade(.62, -.1, z)).mul(fade(-1.25, -.9, z)).mul(by), wake = fade(b.max(0).mul(.17).add(.17), b.max(0).mul(.05).add(.02), abs(x.sub(z.mul(z).mul(DECK.bend).mul(.5))).add(n.sub(.5).mul(b.max(0).mul(.12).add(.12)))).mul(fade(0, .22, b)).mul(fade(1.25, .25, b));   // short: from there on the water draws it up the wall (the track)
    c.assign(mix(c, snow(P, N0, N0, n, n.mul(.6), look), max(rim, wake).mul(n.mul(.5).add(.62)).clamp(0, .96).mul(by0)));
  }); });

export function makeWater(light, pictures, picture) {
  [noiseTex, slopeTex, spriteTex] = pictures.map((d, i) => { const t = new THREE.DataTexture(d, 512, 512); if (i < 2) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LIGHT ? 2 : 4; } t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = t.needsUpdate = true; return t; });
  lightTex = new THREE.DataTexture(light.data, LU, NK, THREE.RGBAFormat, THREE.HalfFloatType); lightTex.minFilter = lightTex.magFilter = THREE.LinearFilter; lightTex.needsUpdate = true;
  /** the point of the sheet at s along the crest and u on the profile, with everything that swells and frays: {p: x, y, s, q before the push, push, lump} */
  const point = (s, u) => {
      const a = squeezeG(aheadG(s)).toVar(), p = waveG(s, u, T, curl).toVar(), w = heap(a, u).toVar(), lump = float(0).toVar(), push = vec2(0).toVar();
      If(w.greaterThan(.001), () => {   // white water swells outward in rounded clumps of many sizes. Where the lip has just come down it leaps up, here more, there less: sections of it hit the water one after the other
        const boom = fade(-2.2, -3.1, a).mul(fade(-8, -4.4, a)).toVar(), foot = smoothstep(0, .30, p.y.div(high)).toVar();   // the foot stays on the water
        lump.assign(noise(foamUV(s, p.x, p.y, .088, 1.5)).level(1).r.mul(.60).add(noise(foamUV(s, p.x, p.y, .20, 2.9).add(.37)).level(1.5).r.mul(.40)));
        push.assign(normalize(vec2(p.x.sub(high.mul(.2)), p.y.add(high.mul(.3)))).mul(lump.sub(.28)).mul(w).mul(high.min(2.6)).mul(boom.mul(pulse(s, T)).mul(.12).add(.11)).mul(foot)); lump.mulAssign(w);
      });
      const near = abs(u.sub(LIP)), flying = fade(.1, -.8, a).mul(fade(-2.9, -2.2, a)).mul(born).toVar();
      If(near.lessThan(.09).and(flying.greaterThan(.001)), () => {   // tongues of water reach out along the lip's flight. lump: -1 at the very edge, 0 where the lip is whole
        const droop = a.oneMinus().mul(.4).add(.14).clamp(0, 1.4), dir = vec2(cos(droop), sin(droop).negate()).toVar(), reach = noise(vec2(s.mul(.050), .31)).level(1.5).g.sub(.5).mul(.34).add(noise(vec2(s.mul(.105), .53)).level(2.4).r.sub(.45).mul(.44)).max(-.05).mul(flying).mul(high).toVar();
        push.assign(dir.mul(reach).mul(exp(sq(near.div(.021)).negate())));
        lump.assign(dot(waveG(s, float(LIP), T, curl).xy.sub(p.xy).sub(push), dir).add(reach).div(flying.mul(high).mul(FRAY)).clamp(0, 1).sub(1));
      });
      return {p, push, lump};
  };
  const SELF = GL || LIGHT, layWater = SELF ? [] : [
    Fn(() => {   // first every point
      const g = grid.element(instanceIndex), s = g.x.add(center).toVar(), u = g.y.toVar(), {p, push, lump} = point(s, u);
      skin.element(instanceIndex).assign(vec4(p.xy.add(push), p.zw)); skinN.element(instanceIndex).w.assign(lump);
    })().compute(COUNT),
    Fn(() => {   // then normals from the neighbors, so lumps and tongues are lit too
      const k = instanceIndex.toInt(), j = k.mod(NR).toVar(), i = k.div(NR).toVar(), at = (i, j) => skin.element(i.mul(NR).add(j)).xyz;
      skinN.element(instanceIndex).xyz.assign(normalize(cross(at(i, j.add(1).min(NR - 1)).sub(at(i, j.sub(1).max(0))), at(i.add(1).min(cols.length - 1), j).sub(at(i.sub(1).max(0), j)))));
    })().compute(COUNT)];
  const M = new THREE.MeshBasicNodeMaterial({side: THREE.DoubleSide, fog: false}); M.lights = false;   // its inner side shows through the frayed lip. No lights, or ambient occlusion darkens the reflections too
  // WebGL cannot read a neighbor out of a buffer that it has just worked out: there every corner of the net works out itself and its four neighbors. The light version does so everywhere, with two neighbors: two programs less to translate at the start
  const here = SELF ? (() => {
    const spot = Fn(([s, u]) => { const {p, push, lump} = point(s, u); return vec4(p.xy.add(push), p.w, lump); }, {s: 'float', u: 'float', return: 'vec4'}), at = positionGeometry, gap = attribute('gap', 'vec4');
    const s = at.x.add(center), u = at.y, whole = spot(s, u).toVar(), on = (ds, du) => { const q = spot(s.add(ds), u.add(du)); return vec3(q.xy, s.add(ds)); };
    return {skin: vec4(whole.xy, s, whole.z), norm: vec4(normalize(LIGHT ? cross(on(0, gap.w).sub(vec3(whole.xy, s)), on(gap.y, 0).sub(vec3(whole.xy, s))) : cross(on(0, gap.w).sub(on(0, gap.z.negate())), on(gap.y, 0).sub(on(gap.x.negate(), 0)))), whole.w), u};
  })() : {skin: skin.toAttribute(), norm: skinN.toAttribute(), u: grid.toAttribute().y};
  const skinA = here.skin, normA = here.norm, vP = varying(skinA.xyz, 'vWaveP'), vN = varying(normA.xyz, 'vWaveN'), vW = varying(vec4(squeezeG(aheadG(skinA.z)), here.u, skinA.w, normA.w), 'vWaveW');
  M.positionNode = skinA.xyz.sub(vec3(0, smoothstep(98, 80, outAt(skinA.x, skinA.z)).mul(.75), 0)); M.normalNode = transformNormalToView(normalize(vN)); const skyW = d => skyNow(normalize(out(d)));
  M.colorNode = Fn(builder => {
    const a = vW.x, u = vW.y, q = vW.z, lump = vW.w, P = vP, s = P.z, off = outAt(P.x, P.z).toVar(); Discard(off.lessThan(72));   // toward the beach the near sea lies on top and takes over, grain by grain; this one slips under it and ends there
    const E = eye.sub(P).toVar(), dist = length(E).toVar(), V = E.div(dist).toVar(), D = V.negate(), N0 = normalize(vN).mul(select(frontFacing, 1, -1)).toVar();
    const lit = texture(lightTex, vec2(u.add(.5).div(1.6).mul(LU - 1).add(.5).div(LU), asinh(a.add(1.5).div(2)).sub(LO).mul(SC).add(.5).div(NK))).toVar(), stood = born.mul(fade(60, 120, off)); lit.assign(mix(vec4(1, 1, 0, 0), lit, stood)); const open = lit.g, look = dot(D, sun).max(0).toVar();
    const m = vec2(s, q.sub(flow)).toVar(), face = fade(.16, .26, u).mul(fade(.80, .60, u)).mul(fade(34, 8, a)).mul(born).toVar();   // m sticks to the water as it is drawn into the wave
    const tile = (x, y, shift = 0) => noise(m.mul(vec2(x, y)).add(shift));
    If(dist.lessThan(1.5).and(u.greaterThan(.5)).and(u.lessThan(.84)), () => { Discard(tile(3.1, 2.3, .3).r.mul(.9).add(.6).mul(fade(.50, .56, u)).mul(fade(.84, .74, u)).greaterThan(dist)); });   // falling water that comes nearer to the eye than an arm's length turns into drops
    // ripples
    const Ts = normalize(vec3(0, 0, 1).sub(N0.mul(N0.z))).toVar(), Tq = cross(Ts, N0).toVar(), bump = g => N0.sub(Ts.mul(g.x)).sub(Tq.mul(g.y)).normalize();
    const r3 = slopes(m.mul(vec2(.71, .52)).add(vec2(.1, T.mul(.05)))).xy.toVar(), sl = slopes(m.mul(vec2(.047, .041))).xy.mul(.4).add(slopes(m.mul(vec2(.17, .14)).add(vec2(T.mul(.021), .3))).xy.mul(.4)).add(r3.mul(.42)).mul(mix(1, .42, face)).toVar();
    If(ring.k.greaterThan(.01), () => { const e = vec2(P.x.sub(ring.at.x), s.sub(ring.at.y)).toVar(), r = length(e).toVar(); If(r.lessThan(4.5), () => { const g = ringSlope(e, ring.at.zw).mul(smoothstep(4.5, 3, r)).toVar(); sl.mulAssign(smoothstep(.3, 1.9, r).mul(.45).add(.55)); sl.addAssign(vec2(g.y, g.x.negate())); }); });   // beside the body the water lies calmer, and rings run out
    const N = bump(sl).toVar(), nv = dot(N, V).clamp(.03, 1).toVar();
    // light that came through the wave: red dies first, so thin water glows gold, then jade, then bottle green. Streaks run up the face
    const water = lit.r.max(1e-6).log().mul(-1 / MURK).mul(high).add(select(frontFacing, 0, 1)).toVar(); If(face.greaterThan(.01), () => { water.mulAssign(mix(1, tile(.21, .04).a.mul(.66).add(tile(.66, .11, .2).g.mul(.44)).add(.45), face)); });
    const deep = max(water, fade(-.3, .1, dot(N0, sun)));   // where the sun shines on the water, not through it, light goes in and comes back out: a meter of water at least
    const through = exp(vec3(1.8, .64, .86).mul(deep).negate()).toVar(), direct = exp(water.mul(-3.2)).toVar(), glow = GLOW.mul(through.mul(.82).add(through.y.mul(.13))).mul(look.pow(4).mul(1.15).add(.3));
    const streak = mix(1, tile(.5, .05, .4).g.mul(1.5).add(.25), face), body = SKY.mul(vec3(.017, .042, .038).mul(open).add(vec3(.005, .016, .016)).mul(face.mul(.5).add(1)).mul(streak)).add(glow.mul(mix(.06, 1, face))).toVar();
    const sheer = fade(.06, .004, abs(u.sub(LIP))).mul(fade(.7, -.6, a)).mul(fade(-3.3, -2.3, a)).mul(streak.clamp(.3, 1)).mul(born).toVar(); body.assign(mix(body, skyW(D).mul(vec3(.9, .85, .85)).add(glow.mul(.4)), sheer.mul(.7)));   // the lip is thin at its edge: the sky behind it shines through
    // reflections, only from the part of the sky this point can really see
    const R0 = D.reflect(N).toVar(), R = normalize(vec3(R0.x, abs(R0.y).add(.02).add(fade(22, 88, dist).mul(smoothstep(.75, 1, nv.oneMinus())).mul(.075)), R0.z)).toVar(), seen = vec3(lit.b, sqrt(lit.b.mul(lit.b).add(lit.a.mul(lit.a)).oneMinus().max(0)), lit.a), cone = open.mul(1.35).oneMinus().clamp(-.6, 1).toVar();
    const c = mix(body, mix(body.mul(1.5).add(.004), skyW(R), smoothstep(cone.sub(.35), cone.add(.35), dot(R, seen))), nv.oneMinus().pow(5).mul(.92).add(.02).mul(select(frontFacing, 1, 0))).toVar();
    // sun glitter: a lobe that widens with distance, as single ripples drop below a pixel
    const nh = dot(N, normalize(V.add(sun))).max(0), w2 = fade(4, 160, dist).mul(.011).add(.002), c2 = nh.mul(nh).max(.02);
    c.addAssign(SUNLIGHT.mul(exp(c2.oneMinus().div(c2).div(w2).negate()).div(w2.mul(c2).mul(c2)).mul(.02).min(12)).mul(direct));
    // foam: cover says how much, a lace pattern decides where; "drawn" is foam pulled into threads by the rising water
    const w = heap(a, u).toVar(), since = float(LANDS).sub(a).mul(high).div(PACE).toVar(), age = q.sub(high).max(0).div(DRAW), patch = tile(.027, .021).a.toVar(), front = fade(.72, .60, u);   // since = seconds since the lip landed here
    const lip = fade(1.2, -.6, a).mul(fade(-7, -5, a)).mul(fade(.075, 0, abs(u.sub(.605)))).mul(born), ball = fade(-3.2, -5.2, a).mul(front).mul(fade(.12, .24, u)).mul(born), flecks = fade(.45, .95, patch).mul(.3).mul(fade(150, 50, dist));
    const hangs = sheet(a, u).toVar(), trail = fade(0, .7, since.sub(age)).mul(fade(.62, .72, u)).mul(exp(age.mul(-.15))).mul(patch.mul(.25).add(.9)).mul(hangs.oneMinus()).mul(born), wash = fade(.1, .8, since).mul(fade(.30, .16, u)).mul(fade(-.12, .10, u)).mul(.5).mul(born);
    const ti = trackAt.sub(s).mul(2).toVar(), at = n => { const k = s.mul(2).floor().add(n); return track.element(k.sub(k.div(TRACK).floor().mul(TRACK)).toInt()); }, along = mix(at(0), at(1), s.mul(2).fract());
    const wake = fade(-.8, 1, ti).mul(fade(TRACK - 6, 8, ti)).mul(exp(sq(m.y.sub(along).div(ti.max(0).mul(.022).add(.14))).negate())).mul(front);
    const drawn = max(fade(-6, -2, a).mul(fade(13, 2, a)).mul(fade(.10, .28, u)).mul(front).mul(fade(.15, .75, patch).mul(.26).add(.2)).mul(born), max(lip.mul(.7).mul(hangs.mul(-.6).add(1)), hangs.mul(patch.mul(.22).add(.16)))).toVar();
    const falls = fade(1.5, -.7, a).mul(fade(-6.5, -4, a)).mul(born), feathers = fade(3.2, .6, a).mul(born).mul(.42), crumbs = float(0).toVar();   // the edge of the lip crumbles: a ragged white band, a hand wide where the wave only feathers, a meter where it falls
    If(falls.add(feathers).greaterThan(.01).and(abs(u.sub(LIP)).lessThan(.2)), () => { const teeth = tile(.13, .21, .7).r.mul(.75).add(tile(.47, .62, .2).r.mul(.45)); crumbs.assign(fade(-.035, .02, teeth.mul(mix(.045, .062, falls)).sub(abs(u.sub(LIP).sub(.012)))).mul(falls.mul(.9).add(feathers).min(1))); });
    const cover = [trail, wash, flecks.mul(hangs.oneMinus()), ball.mul(.9), wake.mul(.85), crumbs.mul(1.1)].reduce((x, y) => max(x, y), w.mul(1.2)).toVar(), web = float(0).toVar(), long = float(0).toVar();
    If(cover.greaterThan(.06), () => { web.assign(tile(.15, .1).b.mul(.62).add(tile(.43, .29, .4).b.mul(.42))); });
    If(drawn.greaterThan(.06), () => { long.assign(tile(.23, .036, .6).b.mul(.68).add(tile(.71, .12).b.mul(.36))); });
    const over = (l, c, k) => smoothstep(0, k, l.sub(c.oneMinus())).mul(fade(.04, .16, c)), thin = max(over(web, cover, .10), over(long, drawn, .12)).toVar(), thick = max(over(web, cover, .6), over(long, drawn, .7)).toVar();
    c.addAssign(hex(0x4f8a84).mul(SKY).mul(open.mul(.5).add(through.y.mul(.35))).mul(over(web.add(.2), cover, .6)).mul(.5));   // air bubbles under the foam make the water around it milky
    const fluff = float(0).toVar(), clump = float(0).toVar(), Lu = foamUV(s, P.x, P.y, .21, 2.6).toVar(), Lv = foamUV(s, P.x, P.y, .49, 3.6).add(.3).toVar();   // fluff: solid white water, where nothing of the sea below shows. clump: how high one stands on the clumps
    If(w.greaterThan(.02), () => { clump.assign(noise(Lu).r.mul(.55).add(noise(Lv).r.mul(.45))); fluff.assign(smoothstep(.16, .46, w.add(noise(vec2(s.mul(.31), u.mul(4.4).sub(T.mul(.3)))).r.sub(.5).mul(.40)))); thin.assign(max(thin, fluff)); thick.assign(max(thick, fluff)); });
    If(thin.greaterThan(.004), () => {
      const ao = builder.context.ao ? float(builder.context.ao) : 1, Nf = bump(slopes(Lu).zw.mul(1.0).add(slopes(Lv).zw.mul(.35)).mul(fluff).add(r3.mul(fluff.mul(-.7).add(1)))).toVar();
      thin.mulAssign(mix(smoothstep(.1, .75, tile(1.1, .27, .3).b.add(thick.mul(.35))), 1, max(max(w, fluff), wake)));   // fine lace, or streaks close to the camera look out of focus
      const sunny = dot(Nf, sun).mul(.75).add(.25).max(0).mul(direct.mul(.95).add(through.y.mul(.16))), rim = look.pow(3).mul(exp(water.mul(-1.1))).mul(Nf.y.max(0).oneMinus()).mul(.8);
      const lace = SUNLIGHT.mul(1.5).mul(sunny.add(rim)).add(mix(SHADE, SKYLIGHT, Nf.y.mul(.5).add(.5)).mul(open.mul(.8).add(.2)).mul(ao)).add(skyW(D).mul(sheer).mul(.45)).mul(thick.mul(.3).add(.7)).mul(.92);
      c.assign(mix(c, mix(lace, snow(P, N0, Nf, clump, lump, look), fluff), mix(thin.mul(thick.mul(.55).add(.4)), 1, fluff)));
    });
    cuts(c, P, N0, look, noise);
    // the air between, by the same rules as everywhere, and far out the open sea
    const wV = positionWorld.sub(cameraPosition).div(dist).toVar();
    If(clearU.greaterThan(0), () => { c.assign(mix(c, haze(c), clearU)); }); If(fogU.greaterThan(0), () => { const f = fogSee(wV, dist).toVar(); c.assign(mix(c, f.rgb, f.a)); });
    const far = smoothstep(340, 1100, dist).toVar(); If(far.greaterThan(0), () => { c.assign(mix(c, openSea(wV, dist, positionWorld.xz), far)); });
    return c;
  })();
  /* THE LIGHT VERSION of the same water: the same light through the wave, the same foam in the same places, with a third of the pictures to look things up in: two sizes of ripples instead of four, less grain in the foam, no rings around the surfer */
  if (LIGHT) M.colorNode = Fn(() => {
    const a = vW.x, u = vW.y, q = vW.z, lump = vW.w, P = vP, s = P.z, off = outAt(P.x, P.z).toVar(); Discard(off.lessThan(72));
    const E = eye.sub(P).toVar(), dist = length(E).toVar(), V = E.div(dist).toVar(), D = V.negate(), N0 = normalize(vN).mul(select(frontFacing, 1, -1)).toVar();
    const lit = texture(lightTex, vec2(u.add(.5).div(1.6).mul(LU - 1).add(.5).div(LU), asinh(a.add(1.5).div(2)).sub(LO).mul(SC).add(.5).div(NK))).toVar(), stood = born.mul(fade(60, 120, off)); lit.assign(mix(vec4(1, 1, 0, 0), lit, stood)); const open = lit.g, look = dot(D, sun).max(0).toVar();
    const m = vec2(s, q.sub(flow)).toVar(), face = fade(.16, .26, u).mul(fade(.80, .60, u)).mul(fade(34, 8, a)).mul(born).toVar(), mx = m.dFdx().toVar(), my = m.dFdy().toVar(), up = P.y.sub(P.x).toVar(), fx = vec2(s, up).dFdx().toVar(), fy = vec2(s, up).dFdy().toVar(), tile = (x, y, shift = 0) => noise(m.mul(vec2(x, y)).add(shift)).grad(mx.mul(vec2(x, y)), my.mul(vec2(x, y)));   // how much of the picture one pixel covers is said aloud: inside an If Safari guesses it wrong and pulls the foam into long lines
    If(dist.lessThan(1.5).and(u.greaterThan(.5)).and(u.lessThan(.84)), () => { Discard(tile(3.1, 2.3, .3).r.mul(.9).add(.6).mul(fade(.50, .56, u)).mul(fade(.84, .74, u)).greaterThan(dist)); });
    const Ts = normalize(vec3(0, 0, 1).sub(N0.mul(N0.z))).toVar(), Tq = cross(Ts, N0).toVar(), bump = g => N0.sub(Ts.mul(g.x)).sub(Tq.mul(g.y)).normalize();
    const r3 = slopes(m.mul(vec2(.71, .52)).add(vec2(.1, T.mul(.05)))).xy.toVar(), N = bump(slopes(m.mul(vec2(.15, .125)).add(vec2(T.mul(.021), .3))).xy.mul(.62).add(r3.mul(.46)).mul(mix(1, .42, face))).toVar(), nv = dot(N, V).clamp(.03, 1).toVar(), streaks = tile(.23, .042, .1).toVar();
    If(lump.lessThan(0), () => { Discard(tile(.13, .030, .6).a.mul(.62).add(tile(.42, .085).g.mul(.38)).add(lump.add(1).mul(1.5)).lessThan(1.2)); });   // the edge of the lip thins out into threads
    const water = lit.r.max(1e-6).log().mul(-1 / MURK).mul(high).add(select(frontFacing, 0, 1)).mul(mix(1, streaks.a.mul(.66).add(streaks.g.mul(.44)).add(.45), face)).toVar(), deep = max(water, fade(-.3, .1, dot(N0, sun)));
    const through = exp(vec3(1.8, .64, .86).mul(deep).negate()).toVar(), direct = exp(water.mul(-3.2)).toVar(), glow = GLOW.mul(through.mul(.82).add(through.y.mul(.13))).mul(look.pow(4).mul(1.15).add(.3)), streak = mix(1, streaks.g.mul(1.5).add(.25), face);
    const body = SKY.mul(vec3(.017, .042, .038).mul(open).add(vec3(.005, .016, .016)).mul(face.mul(.5).add(1)).mul(streak)).add(glow.mul(mix(.06, 1, face))).toVar();
    const sheer = fade(.06, .004, abs(u.sub(LIP))).mul(fade(.7, -.6, a)).mul(fade(-3.3, -2.3, a)).mul(streak.clamp(.3, 1)).mul(born).toVar();
    const R0 = D.reflect(N).toVar(), R = normalize(vec3(R0.x, abs(R0.y).add(.02).add(fade(22, 88, dist).mul(smoothstep(.75, 1, nv.oneMinus())).mul(.075)), R0.z)).toVar(), seen = vec3(lit.b, sqrt(lit.b.mul(lit.b).add(lit.a.mul(lit.a)).oneMinus().max(0)), lit.a), cone = open.mul(1.35).oneMinus().clamp(-.6, 1).toVar();
    const sky = skyW(mix(R, D, smoothstep(0, .2, sheer))).toVar(); body.assign(mix(body, sky.mul(vec3(.9, .85, .85)).add(glow.mul(.4)), sheer.mul(.7)));   // one look at the sky: where the lip is thin what stands behind it, everywhere else what the water mirrors
    const c = mix(body, mix(body.mul(1.5).add(.004), sky, smoothstep(cone.sub(.35), cone.add(.35), dot(R, seen))), nv.oneMinus().pow(5).mul(.92).add(.02).mul(select(frontFacing, 1, 0))).toVar();
    const nh = dot(N, normalize(V.add(sun))).max(0), w2 = fade(4, 160, dist).mul(.011).add(.002), c2 = nh.mul(nh).max(.02); c.addAssign(SUNLIGHT.mul(exp(c2.oneMinus().div(c2).div(w2).negate()).div(w2.mul(c2).mul(c2)).mul(.02).min(12)).mul(direct));
    // foam: how much of it is worked out exactly as in the full version, so it lies in the same places
    const w = heap(a, u).toVar(), since = float(LANDS).sub(a).mul(high).div(PACE).toVar(), age = q.sub(high).max(0).div(DRAW), patch = tile(.027, .021).a.toVar(), front = fade(.72, .60, u);
    const lip = fade(1.2, -.6, a).mul(fade(-7, -5, a)).mul(fade(.075, 0, abs(u.sub(.605)))).mul(born), ball = fade(-3.2, -5.2, a).mul(front).mul(fade(.12, .24, u)).mul(born), flecks = fade(.45, .95, patch).mul(.3).mul(fade(150, 50, dist));
    const hangs = sheet(a, u).toVar(), trail = fade(0, .7, since.sub(age)).mul(fade(.62, .72, u)).mul(exp(age.mul(-.15))).mul(patch.mul(.25).add(.9)).mul(hangs.oneMinus()).mul(born), wash = fade(.1, .8, since).mul(fade(.30, .16, u)).mul(fade(-.12, .10, u)).mul(.5).mul(born);
    const ti = trackAt.sub(s).mul(2).toVar(), wake = float(0).toVar(); If(ti.greaterThan(-1).and(ti.lessThan(TRACK - 6)), () => { const at = n => { const k = s.mul(2).floor().add(n); return track.element(k.sub(k.div(TRACK).floor().mul(TRACK)).toInt()); }, along = mix(at(0), at(1), s.mul(2).fract()); wake.assign(fade(-.8, 1, ti).mul(fade(TRACK - 6, 8, ti)).mul(exp(sq(m.y.sub(along).div(ti.max(0).mul(.022).add(.14))).negate())).mul(front)); });
    const drawn = max(fade(-6, -2, a).mul(fade(13, 2, a)).mul(fade(.10, .28, u)).mul(front).mul(fade(.15, .75, patch).mul(.26).add(.2)).mul(born), max(lip.mul(.7).mul(hangs.mul(-.6).add(1)), hangs.mul(patch.mul(.22).add(.16)))).toVar();
    const falls = fade(1.5, -.7, a).mul(fade(-6.5, -4, a)).mul(born), feathers = fade(3.2, .6, a).mul(born).mul(.42), crumbs = float(0).toVar();
    If(falls.add(feathers).greaterThan(.01).and(abs(u.sub(LIP)).lessThan(.2)), () => { const teeth = tile(.17, .26, .7).r.mul(1.2); crumbs.assign(fade(-.035, .02, teeth.mul(mix(.045, .062, falls)).sub(abs(u.sub(LIP).sub(.012)))).mul(falls.mul(.9).add(feathers).min(1))); });
    const cover = [trail, wash, flecks.mul(hangs.oneMinus()), ball.mul(.9), wake.mul(.85), crumbs.mul(1.1)].reduce((x, y) => max(x, y), w.mul(1.2)).toVar(), web = float(0).toVar(), long = float(0).toVar();
    If(cover.greaterThan(.06), () => { web.assign(tile(.15, .1).b.mul(.62).add(tile(.43, .29, .4).b.mul(.42))); }); If(drawn.greaterThan(.06), () => { long.assign(streaks.b.mul(.68).add(tile(.71, .12).b.mul(.36))); });
    const over = (l, c, k) => smoothstep(0, k, l.sub(c.oneMinus())).mul(fade(.04, .16, c)), thin = max(over(web, cover, .10), over(long, drawn, .12)).toVar(), thick = max(over(web, cover, .6), over(long, drawn, .7)).toVar();
    c.addAssign(hex(0x4f8a84).mul(SKY).mul(open.mul(.5).add(through.y.mul(.35))).mul(over(web.add(.2), cover, .6)).mul(.5));
    const fluff = float(0).toVar(), clump = float(0).toVar(), Lu = foamUV(s, P.x, P.y, .24, 2.6).toVar(), part = t => texture(t, Lu).grad(fx.mul(.24), fy.mul(.24));
    If(w.greaterThan(.02), () => { clump.assign(part(noiseTex).r); fluff.assign(smoothstep(.16, .46, w.add(noise(vec2(s.mul(.31), u.mul(4.4).sub(T.mul(.3)))).level(1).r.sub(.5).mul(.40)))); thin.assign(max(thin, fluff)); thick.assign(max(thick, fluff)); });
    If(thin.greaterThan(.004), () => {
      const Nf = bump(part(slopeTex).sub(.5).zw.mul(1.2).mul(fluff).add(r3.mul(fluff.mul(-.7).add(1)))).toVar(); thin.mulAssign(mix(smoothstep(.1, .75, tile(1.1, .27, .3).b.add(thick.mul(.35))), 1, max(max(w, fluff), wake)));
      const sunny = dot(Nf, sun).mul(.75).add(.25).max(0).mul(direct.mul(.95).add(through.y.mul(.16))), rim = look.pow(3).mul(exp(water.mul(-1.1))).mul(Nf.y.max(0).oneMinus()).mul(.8);
      const lace = SUNLIGHT.mul(1.5).mul(sunny.add(rim)).add(mix(SHADE, SKYLIGHT, Nf.y.mul(.5).add(.5)).mul(open.mul(.8).add(.2))).add(sky.mul(sheer).mul(.45)).mul(thick.mul(.3).add(.7)).mul(.92);
      c.assign(mix(c, mix(lace, snow(P, N0, Nf, clump, lump, look), fluff), mix(thin.mul(thick.mul(.55).add(.4)), 1, fluff)));
    });
    cuts(c, P, N0, look, q => noise(q).level(1));
    airOver(c, positionWorld.sub(cameraPosition).div(dist).toVar(), dist, positionWorld.xz, smoothstep(340, 1100, dist)); return c;
  })();
  // the edge of the lip thins out into threads, or it looks cut from paper. It is drawn twice: the solid part with depth, so it hides the spray behind it, then the rest blended over what is there
  const fray = Fn(() => { const m = vec2(vP.z, vW.z.sub(flow)), thread = noise(m.mul(vec2(.13, .030)).add(.6)).a.mul(.62).add(noise(m.mul(vec2(.42, .085))).g.mul(.38)); return smoothstep(0, .5, thread.add(vW.w.min(0).add(1).mul(1.5)).sub(1)); })(), SOLID = .96;
  const lipM = M.clone(), edgeM = M.clone(); lipM.opacityNode = edgeM.opacityNode = fray; lipM.alphaTest = SOLID; edgeM.transparent = true; edgeM.depthWrite = false; edgeM.maskNode = fray.greaterThan(.02).and(fray.lessThanEqual(SOLID));
  const main = [], lip = [], BAND = SELF ? 12 : NR; for (let j0 = 0; j0 < NR - 1; j0 += BAND) for (let i = 0; i < cols.length - 1; i++) for (let j = j0; j < Math.min(NR - 1, j0 + BAND); j++) {   /* in bands of a few rows: then the chip still knows the corners of the column before and does not work them out again */ const a = i * NR + j, b = a + 1, c = a + NR; (cols[i] > -6 && cols[i] < 12 && rows[j] > .53 && rows[j] < .68 ? lip : main).push(a, b, c, b, c + 1, c); }
  const net = new Float32Array(COUNT * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(net, 3)); g.setIndex(main.concat(lip));
  if (SELF) { const far = new Float32Array(COUNT * 4); cols.forEach((x, i) => rows.forEach((v, j) => { const k = i * NR + j; net[k * 3] = x; net[k * 3 + 1] = v; far.set([x - cols[Math.max(0, i - 1)], cols[Math.min(cols.length - 1, i + 1)] - x || (LIGHT ? x - cols[i - 1] : 0), v - rows[Math.max(0, j - 1)], rows[Math.min(NR - 1, j + 1)] - v || (LIGHT ? v - rows[j - 1] : 0)], k * 4); })); g.setAttribute('gap', new THREE.BufferAttribute(far, 4)); }   // where the neighbors are: before and after along the crest, before and after on the profile
  if (!LIGHT) { g.addGroup(0, main.length, 0); g.addGroup(main.length, lip.length, 1); g.addGroup(main.length, lip.length, 2); }   // the light version draws the lip once, with the rest
  const mesh = new THREE.Mesh(g, LIGHT ? M : [M, lipM, edgeM]), all = [mesh]; mesh.name = 'wave'; mesh.layers.enable(1);
  /* ---------- spray. Stateless: a sprite's path is a formula of (its number, time), so any moment can be drawn directly ---------- */
  // depth behind a sprite: the farther of two samples, or edges get a dark outline
  const at0 = LIGHT ? null : 1, P10 = cameraProjectionMatrix.element(int(2)).element(int(2)), P14 = cameraProjectionMatrix.element(int(3)).element(int(2)), depth = at0 && picture.debug().pre.getTextureNode('depth'), unit = picture.renderer.reversedDepthBuffer || picture.renderer.coordinateSystem === THREE.WebGPUCoordinateSystem, zAt = d => { const z = depth.sample(screenUV.add(vec2(d, d * .7).div(screenSize))).r; return P14.negate().div((unit ? z : z.mul(2).sub(1)).add(P10)); }, sceneZ = at0 && min(zAt(.8), zAt(-.8));   // the light version draws no depth of its own before the picture: there a card simply gets thin toward the level of the sea
  let families = 0; const power = un(1);
  const spray = ({count, life, a, u, kick, spread, ride = 0, wind, drag, size, row, alpha = .8, soft = .2, near = 4, cap = .13, lit = 0, climbs = 0, beats = 0, white = 0, front = 0}) => {   // front: so many wave heights before the sheet they are born, or it would hide them
    const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes = quad.attributes; g.instanceCount = count;
    const mat = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false});   // without forceSinglePass every sprite is drawn twice
    const thin = row[0] > 1, id = families++, v = (type, name) => varyingProperty(type, 'v' + name + id), vA = v('vec4', 'Age'), vS = v('vec3', 'Sun'), vU = v('vec3', 'Up'), vT = v('vec2', 'Tex');
    mat.positionNode = Fn(() => {
      const beat = T.div(life).add(hash(instanceIndex.add(id * 65537))).toVar(), old = beat.fract().toVar(), r = k => hash(instanceIndex.mul(16).add(k).add(beat.floor().toUint().mul(100003)).add(id * 7919)), time = old.mul(life).toVar();
      // born on the wave at time t0, then thrown, slowed by the air and carried by the wind
      const t0 = T.sub(time).toVar(), c0 = curlG(t0).toVar(), a0 = mix(a[0], a[1], climbs ? r(1).pow(1.35) : r(1)).toVar(), s0 = placeG(c0, unsqueezeG(a0).mul(high)), u0 = mix(float(u[0]), climbs ? climb(a0).min(u[1]) : float(u[1]), r(2)).toVar(), p0 = waveG(s0, u0, t0, c0).xyz.toVar(), hit = (beats ? pulse(s0, t0) : float(1)).toVar();   // climbs: only as far up the fallen sheet as the white water has come. beats: thrown harder where a heavy piece of the lip came down
      const young = float(1).toVar(), v0 = vec3(...kick, 0).add(vec3(r(3), r(4), r(5)).sub(.5).mul(2).mul(vec3(...spread))).mul(power.mul(.5).add(.5)).toVar(); if (climbs) { const top = climb(squeezeG(aheadG(s0))).min(u[1]); const q = point(s0, mix(base0(squeezeG(aheadG(s0))), top, r(2).pow(.75).mul(old.mul(-.40).add(1)))); p0.assign(vec3(q.p.xy.add(q.push), s0)); young.assign(fade(-1.75, -3.1, squeezeG(aheadG(s0)).add(r(12).sub(.5).mul(.7)))); }   /* these sit on the white wall and tumble down it. Thrown and left alone they were swallowed: its front comes forward at two meters a second */ if (front) p0.addAssign(vec3(r(14).mul(.9).add(.25), r(15).mul(.55), 0).mul(high).mul(front)); if (beats) { p0.addAssign(waveG(s0, u0, t0.add(.05), curlG(t0.add(.05))).xyz.sub(p0).div(.05).mul(time).mul(.75)); } if (beats) v0.mulAssign(hit.mul(1.05).add(.55).mul(sqrt(high.div(2.2)))); if (ride) v0.addAssign(waveG(s0, u0, t0.add(.04), curlG(t0.add(.04))).xyz.sub(p0).div(.04).mul(ride));
      const air = vec3(...wind, 0), decay = exp(time.mul(-drag)).toVar(), p = p0.add(air.mul(time)).add(v0.sub(air).mul(decay.oneMinus()).div(drag)).toVar(), vel = air.add(v0.sub(air).mul(decay)).toVar();
      // a card that faces the camera: wisps and droplets stretch along their flight, billows tumble and fray with age
      const e = eye.sub(p).toVar(), far = length(e).toVar(); e.divAssign(far);
      const flat = vel.sub(e.mul(dot(vel, e))).toVar(), speed = length(flat).max(.01).toVar(), y0 = flat.div(speed).toVar(), x0 = cross(y0, e).toVar(), spin = (thin ? float(0) : r(9).mul(6.283).add(old.mul(r(10).sub(.5)))).toVar();
      const X = x0.mul(cos(spin)).add(y0.mul(sin(spin))).toVar(), Y = y0.mul(cos(spin)).sub(x0.mul(sin(spin))).toVar(), shown = smoothstep(near * .3, near * 1.7, far).mul(step1(r(13), power)).mul(fade(.3, .9, born)).toVar();
      const sz = select(shown.lessThan(.03), 0, min(mix(size[0], size[1], old.pow(white ? .55 : .7)).mul(white ? r(6).pow(2.4).mul(1.5).add(.55) : r(6).mul(.9).add(.55)).mul(power.mul(.4).add(.6)).mul(young.mul(.75).add(.25)), far.mul(cap))).toVar();   // big sprites close to the camera are what costs, so they shrink there
      vA.assign(vec4(old, sunAtG(p), fade(0, .1, old).mul(fade(1, .5, old)).mul(shown).mul(alpha).mul(r(8).mul(.6).add(.4)).mul(beats ? hit.mul(.5).add(.5) : 1).mul(young), far)); vS.assign(vec3(dot(sun, X), dot(sun, Y), dot(sun, e))); vU.assign(vec3(X.y, Y.y, e.y));
      vT.assign(uv().add(vec2(r(7).mul(4).floor(), row[0]).add(vec2(0, row[1] > row[0] ? r(11).mul(row[1] - row[0] + 1).floor() : 0))).div(4));
      return p.add(X.mul(positionGeometry.x.mul(sz))).add(Y.mul(positionGeometry.y.mul(sz.add(speed.mul(thin ? .05 : 0)))));
    })();
    paint(mat, {vA, vS, vU, vT, thin, soft, lit, white}); const m = new THREE.Mesh(g, mat); m.renderOrder = id - 1.5; m.name = 'spray'; all.push(m); return m;   // the first two rows blow out to sea behind the lip, so they are drawn before its thin edge
  };
  /** the light version: every kind of spray in ONE mesh and one program. What sets them apart stands in a list of numbers */
  const sprayAll = kinds => {
    const L = Object.values(kinds), n = L.reduce((s, o) => s + o.count, 0), C = uniformArray(L.flatMap(({life, a, u, kick, spread, ride = 0, wind, drag, size, row, alpha = .8, soft = .2, near = 4, cap = .13, lit = 0, climbs = 0, beats = 0, white = 0, front = 0}) => [[life, drag, alpha, Math.max(soft * 1.4, .1) - .2], [...a, ...u], [...kick, ride, lit], [...spread, near], [...wind, ...size], [...row, cap, row[0] > 1 ? 1 : 0], [climbs, beats, front, white]].map(v => new THREE.Vector4(...v))), 'vec4');
    const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), of = new Float32Array(n); let at = 0; L.forEach((o, i) => { of.fill(i * 7, at, at += o.count); }); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv); g.setAttribute('kind', new THREE.InstancedBufferAttribute(of, 1)); g.instanceCount = n;
    const mat = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false}), v = name => varyingProperty('vec4', 'v' + name + 'All'), vA = v('Age'), vS = v('Sun'), vU = v('Up'), vT = v('Tex');
    mat.positionNode = Fn(() => {
      const k0 = attribute('kind', 'float').toInt().toVar(), [c0, c1, c2, c3, c4, c5, c6] = [0, 1, 2, 3, 4, 5, 6].map(i => C.element(k0.add(i)).toVar()), life = c0.x, drag = c0.y, beat = T.div(life).add(hash(instanceIndex)).toVar(), old = beat.fract().toVar(), seed = instanceIndex.mul(16).add(beat.floor().toUint().mul(100003)).toVar(), r = k => hash(seed.add(k)), time = old.mul(life).toVar();
      const t0 = T.sub(time).toVar(), b0 = curlG(t0).toVar(), a0 = mix(c1.x, c1.y, r(1).pow(c6.x.mul(.35).add(1))).toVar(), s0 = placeG(b0, unsqueezeG(a0).mul(high)), u0 = mix(c1.z, mix(c1.w, climb(a0).min(c1.w), c6.x), r(2)).toVar(), p0 = waveG(s0, u0, t0, b0).xyz.toVar(), hit = mix(float(1), pulse(s0, t0), c6.y).toVar(), young = float(1).toVar(), v0 = vec3(c2.xy, 0).add(vec3(r(3), r(4), r(5)).sub(.5).mul(2).mul(c3.xyz)).mul(power.mul(.5).add(.5)).mul(mix(float(1), hit.mul(1.05).add(.55).mul(sqrt(high.div(2.2))), c6.y)).toVar(); If(c6.x.greaterThan(.5), () => { const now0 = squeezeG(aheadG(s0)).toVar(); const q = point(s0, mix(base0(now0), climb(now0).min(c1.w), r(2).pow(.75).mul(old.mul(-.40).add(1)))); p0.assign(vec3(q.p.xy.add(q.push), s0)); young.assign(fade(-1.75, -3.1, now0.add(r(12).sub(.5).mul(.7)))); }); If(c6.y.greaterThan(.5), () => { p0.addAssign(waveG(s0, u0, t0.add(.05), curlG(t0.add(.05))).xyz.sub(p0).div(.05).mul(time).mul(.75)); }); p0.addAssign(vec3(r(14).mul(.9).add(.25), r(15).mul(.55), 0).mul(high).mul(c6.z));
      If(c2.z.greaterThan(0), () => { v0.addAssign(waveG(s0, u0, t0.add(.04), curlG(t0.add(.04))).xyz.sub(p0).div(.04).mul(c2.z)); });
      const air = vec3(c4.xy, 0), decay = exp(time.mul(drag.negate())).toVar(), p = p0.add(air.mul(time)).add(v0.sub(air).mul(decay.oneMinus()).div(drag)).toVar(), vel = air.add(v0.sub(air).mul(decay)).toVar(), thin = c5.w;
      return card({p, vel, old, thin, spin: r(9).mul(6.283).add(old.mul(r(10).sub(.5))).mul(thin.oneMinus()), long: .05, vA, vS, vU, vT}, far => {
        const shown = smoothstep(c3.w.mul(.3), c3.w.mul(1.7), far).mul(step1(r(13), power)).mul(fade(.3, .9, born)).toVar(), size = select(shown.lessThan(.03), 0, min(mix(c4.z, c4.w, old.pow(.65)).mul(mix(r(6).mul(.9).add(.55), r(6).pow(2.4).mul(1.5).add(.55), c6.w)).mul(power.mul(.4).add(.6)).mul(young.mul(.75).add(.25)), far.mul(c5.z)));
        return {size, alpha: fade(0, .1, old).mul(fade(1, .5, old)).mul(shown).mul(c0.z).mul(r(8).mul(.6).add(.4)).mul(mix(float(1), hit.mul(.5).add(.5), c6.y)).mul(young), lit: c2.w, soft: c0.w, white: c6.w, tex: vec2(r(7).mul(4).floor(), c5.x.add(r(11).mul(c5.y.sub(c5.x).add(1)).floor()))}; });
    })();
    paintAll(mat, {vA, vS, vU, vT}); const m = new THREE.Mesh(g, mat); m.renderOrder = 1; m.name = 'spray'; all.push(m); return m;
  };
  /** a card at p that faces the camera and stretches along its flight (what the full version does kind by kind). more(meters to the eye) says how large it is, how dense, which picture */
  const card = ({p, vel, old, thin, spin, long, vA, vS, vU, vT, alive = 1}, more) => {
    const e = eye.sub(p).toVar(), far = length(e).toVar(); e.divAssign(far); const flat = vel.sub(e.mul(dot(vel, e))).toVar(), speed = length(flat).max(.01).toVar(), y0 = flat.div(speed).toVar(), x0 = cross(y0, e).toVar(), sn = sin(spin).toVar(), cs = cos(spin).toVar(), X = x0.mul(cs).add(y0.mul(sn)).toVar(), Y = y0.mul(cs).sub(x0.mul(sn)).toVar(), {size, alpha, lit, soft, tex, white = 0} = more(far), sz = size.toVar();
    vA.assign(vec4(old, sunAtG(p), alpha, far)); vS.assign(vec4(dot(sun, X), dot(sun, Y), dot(sun, e), thin)); vU.assign(vec4(X.y, Y.y, e.y, lit)); vT.assign(vec4(uv().add(tex).div(4), soft, white));
    return p.add(X.mul(positionGeometry.x.mul(sz))).add(Y.mul(positionGeometry.y.mul(sz.add(speed.mul(thin).mul(long).mul(alive)))));
  };
  const paintAll = (mat, {vA, vS, vU, vT}) => {
    const shape = Fn(() => {
      const t = texture(spriteTex, vT.xy).toVar(), n = normalize(vec3(t.xy.mul(2).sub(1).mul(1.2).add(uv().sub(.5).mul(1.3)), .6)).toVar(), d = mix(smoothstep(vA.x.mul(.72), vA.x.mul(.72).add(.55), t.z), t.z, vS.w).toVar(), wrap = dot(n, vS.xyz).mul(.55).add(.45).max(0), back = sq(sq(vS.z.negate().max(0))).mul(vS.w.mul(.5).add(1));
      const c = SUNLIGHT.mul(vA.y).mul(wrap.mul(wrap).mul(vS.z.smoothstep(0, .8).mul(-.95).add(1.9)).add(back.mul(d.oneMinus().mul(1.5).add(.35)))).add(mix(SHADE, SKYLIGHT, dot(n, vU.xyz).mul(.55).add(vT.w.mul(.1).add(.5))).mul(mix(vec3(1), FOAM, vT.w))).add(GLOW.mul(vU.w)).mul(.94).toVar();
      fogOver(c, positionWorld.sub(cameraPosition).div(vA.w).toVar(), vA.w);
      return vec4(c, d.mul(vA.z).mul(smoothstep(.5, .33, length(uv().sub(.5))).max(vT.w.oneMinus())).mul(smoothstep(-.35, vT.z, positionWorld.y.sub(SEA))));   // thins out toward the level of the sea
    })();
    mat.outputNode = shape;
  };
  const step1 = (r, p) => smoothstep(-.02, .06, p.mul(1.06).sub(r)), paint = (mat, {vA, vS, vU, vT, thin, soft, lit, white = 0}) => {
    const shape = Fn(() => {
      const t = (white ? texture(spriteTex, vT).bias(.8) : texture(spriteTex, vT)).toVar(), n = normalize(vec3(t.xy.mul(2).sub(1).mul(1.2).add(uv().sub(.5).mul(1.3)), white ? .8 : .6)).toVar(), d = (thin ? t.z : smoothstep(vA.x.mul(.72), vA.x.mul(.72).add(.55), t.z)).toVar();
      const wrap = dot(n, vS).mul(.55).add(.45).max(0), back = vS.z.negate().max(0).pow(4).mul(thin ? 1.5 : 1);   // thin edges burn gold when the sun is behind them
      const c = SUNLIGHT.mul(vA.y).mul(wrap.mul(wrap).mul(vS.z.smoothstep(0, .8).mul(-.95).add(1.9)).add(back.mul(d.oneMinus().mul(1.5).add(.35)))).add(white ? mix(SHADE, SKYLIGHT, dot(n, vU).mul(.45).add(.60)).mul(FOAM) : mix(SHADE, SKYLIGHT, dot(n, vU).mul(.55).add(.5))).add(GLOW.mul(lit)).mul(.94).toVar();
      If(fogU.greaterThan(0), () => { const f = fogSee(positionWorld.sub(cameraPosition).div(vA.w), vA.w).toVar(); c.assign(mix(c, f.rgb, f.a)); });
      const whole = white ? smoothstep(.5, .33, length(uv().sub(.5))) : 1;   // round, or a cloud that fills its card shows the card
      return vec4(c, d.mul(vA.z).mul(whole).mul(positionView.z.sub(sceneZ).div(soft).clamp(0, 1)));   // fades out where it meets a surface, so no hard edges
    })();
    mat.colorNode = shape.rgb; mat.opacityNode = shape.a;
  };
  /* a = wave heights ahead of the break, u = place on the profile; kick, spread, wind in m/s; ride = share of the water's own speed; size = meters when young and old;
     row = sprite rows; soft = meters over which it melts into a surface; near = meters from the camera where it thins out; cap = largest size as a share of that distance; lit = light that reaches it through the lip */
  const SPRAY = {
    mist: {count: 640, life: 2.6, a: [2.4, -5], u: [.60, .72], kick: [-1.5, 1.6], spread: [1, 1.1, .8], wind: [-6.5, .25], drag: 1.6, size: [.7, 3.6], row: [2, 2], alpha: .52, soft: 1.2},
    plume: {count: 1300, life: 1.2, a: [1.6, -4], u: [.59, .68], kick: [-1, 2.2], spread: [1.2, 1.4, .7], wind: [-7, -2.5], drag: 1.5, size: [.35, .9], row: [3, 3], alpha: .7, near: 5},
    fringe: {count: 1500, life: .7, a: [.5, -2.5], u: [.57, .605], kick: [.3, .5], spread: [1, 1, .6], wind: [-4, -5], drag: 1.7, size: [.2, .7], row: [2, 3], ride: .92, alpha: .42, soft: .15, near: 2.5, cap: .09, lit: .3},
    beads: {count: 2400, life: .8, a: [.2, -2.6], u: [.574, .6], kick: [.5, -.1], spread: [1, .9, .5], wind: [-2, -7], drag: 1.1, size: [.14, .4], row: [3, 3], ride: .95, alpha: .85, soft: .1, near: 2.5, cap: .05, lit: .5},
    // the crash. boil: clouds that swell up where the lip has just landed and climb in front of the fallen sheet; roller: the clumps that tumble on behind it; burst and spout: what a heavy piece of the lip throws up, clouds and drops
    boil: {count: 680, life: 1.15, a: [-1.45, -2.9], u: [.585, .80], climbs: 1, front: .26, kick: [.5, .7], spread: [.8, .9, .5], wind: [-.4, -.6], drag: 1.9, size: [.40, 1.7], row: [0, 1], alpha: 1, soft: .14, cap: .30, white: 1},
    roller: {count: 2300, life: 1.35, a: [-4.6, -27], u: [.585, .80], climbs: 1, front: .26, kick: [.5, .6], spread: [.8, .8, .6], wind: [-.4, -.7], drag: 1.6, size: [.50, 1.6], row: [0, 1], alpha: 1, soft: .16, cap: .28, white: 1},
    burst: {count: 1300, life: 1.45, a: [-1.7, -3.2], u: [.577, .62], beats: 1, front: .15, kick: [1.6, 4.6], spread: [1.6, 2.0, 1.4], wind: [-2.4, -5.2], drag: 1.3, size: [.35, 2.0], row: [0, 1], alpha: .9, soft: .4, cap: .28, white: 1},
    spout: {count: 1600, life: 1.35, a: [-1.5, -3.8], u: [.575, .62], beats: 1, kick: [1.8, 5.6], spread: [2.6, 2.6, 1.9], wind: [-3, -8.5], drag: .8, size: [.3, 1], row: [3, 3]},
  };
  if (LIGHT) { delete SPRAY.fringe; delete SPRAY.spout; Object.assign(SPRAY.mist, {count: 190}); Object.assign(SPRAY.plume, {count: 320, size: [.45, 1.15]}); Object.assign(SPRAY.beads, {count: 640, size: [.17, .5], a: [.4, -2.6]}); Object.assign(SPRAY.boil, {count: 220, size: [.6, 2.2]}); Object.assign(SPRAY.burst, {count: 400, size: [.5, 2.5]}); Object.assign(SPRAY.roller, {count: 640, size: [.8, 2.2]}); }
  if (LIGHT) sprayAll(SPRAY); else for (const k in SPRAY) spray(SPRAY[k]);
  for (const m of all) { m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.userData = {noAO: true, always: true}; m.visible = false; scene.add(m); }
  const mat = new THREE.Matrix4(), X = V3(X3[0], 0, X3[1]), Y = V3(0, 1, 0), Z = V3(S3[0], 0, S3[1]), at = V3(); let on = false;
  return {meshes: all, light, skin, on: () => on, power, step1, paint, card, paintAll, sceneZ, spriteTex, eye, sun, COUNT,
    show(yes) { on = yes; for (const m of all) m.visible = yes; },
    /** after shape.now has been set for this picture, and the camera placed */
    update(renderer, camera, ms = LIGHT ? .35 : 1) {
      Object.assign(T, {value: now.t}); high.value = now.high; curl.value = now.curl; tube.value = now.tube; ox.value = now.ox; flow.value = now.flow; born.value = now.born; lineU.value.set(...line); for (let i = 0; i < PAST; i++) pastU.array[i] = past[i];
      at.set(base[0] + X3[0] * now.ox, SEA, base[1] + X3[1] * now.ox); mat.makeBasis(X, Y, Z).setPosition(at); for (const m of all) { m.matrix.copy(mat); m.matrixWorld.copy(mat); }
      const c = camera.position, dx = c.x - at.x, dz = c.z - at.z; eye.value.set(dx * X3[0] + dz * X3[1], c.y - SEA, dx * S3[0] + dz * S3[1]); sun.value.set(SUN.x * X3[0] + SUN.z * X3[1], SUN.y, SUN.x * S3[0] + SUN.z * S3[1]);
      if (light.bake(sun.value.toArray(), ms)) lightTex.needsUpdate = true;
      center.value = Math.round((now.curl - 7.5) / DS / 2) * DS * 2; for (const k of layWater) renderer.compute(k);
    }};
}
