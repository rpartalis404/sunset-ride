// THE SURFING WAVE, drawn: one sheet from the near sea to the horizon, laid out once a picture by the GPU. Lifted from reference/wave.html (sections 1, 2, 5, 6) and put under the game's own evening, fog and place.
//   const water = makeWater(light, pictures, picture, surf)      water.update(renderer)  before every picture while the sea is on    water.show(true | false)
// Everything here is written in the wave's own frame (shape.js): x toward the beach, y up, z along the crest. The meshes carry the matrix that leads into the world. Only sky, haze and fog are asked with world directions: `out()`.
import * as THREE from 'three/webgpu';
import {Fn, If, Discard, float, int, ivec2, vec2, vec3, vec4, uniform, uniformArray, texture, textureLoad, varying, varyingProperty, attributeArray, instanceIndex, positionGeometry, positionWorld, positionView, cameraPosition, cameraProjectionMatrix, transformNormalToView, frontFacing, screenUV, screenSize, screenCoordinate, uv, hash, select, mix, smoothstep, asinh, dot, cross, normalize, length, exp, max, min, sin, cos, abs, sqrt, fract, fwidth} from 'three/tsl';
import {scene, SUN, sunU, sunC, dayC, sun as lamp, sunThru, fogNow, fogC, fogU, clearU, haze, fogSee, skyNow} from '../shared/sky.js';
import {lerp, ss} from '../shared/base.js';
import {openSea} from '../world/far.js';
import {NK, NU, TABLE, SPLINE, rowOf, TIP, LIP, DRAW, PACE, LANDS, SEA, KEEP, WHOLE, CHOP, K1, CALM, ACROSS, PAST, past, now, line, base, X3, S3, wave, ahead} from './shape.js';
import {LU, MURK} from './light.js';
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
  const {r, g, b: blue} = SUNLIGHT.value.multiplyScalar(up); GLOW.value.setRGB(r * .68, g * 1.03, blue * 1.8).add(tmpC.copy(SKY.value).multiplyScalar(.13 - .13 * up));   // light that goes through the wave: the sun's, later that of the whole sky
}
/* ---------- the shape again, line by line from the same numbers ---------- */
let noiseTex, slopeTex, spriteTex, lightTex; const tableTex = new THREE.DataTexture(TABLE, NU, NK, THREE.RGBAFormat, THREE.FloatType); tableTex.needsUpdate = true;
const noise = p => texture(noiseTex, p), slopes = p => texture(slopeTex, p).sub(.5), warp = a => Math.asinh((a + 1.5) / 2), LO = warp(-70), SC = (NK - 1) / (warp(45) - LO);
const cellG = Fn(([r, u]) => {
  const y = r.clamp(0, NK - 1).toVar(), x = u.clamp(0, 1).mul(NU - 1).toVar(), j = y.floor().toInt().toVar(), i = x.floor().toInt().toVar(), sum = vec4(0).toVar();
  const w = f => SPLINE.map(([a, b, c, d]) => f.mul(d).add(c).mul(f).add(b).mul(f).add(a).div(6).toVar()), wy = w(y.fract().toVar()), wx = w(x.fract().toVar());
  for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) sum.addAssign(textureLoad(tableTex, ivec2(i.add(n - 1).clamp(0, NU - 1), j.add(m - 1).clamp(0, NK - 1))).mul(wx[n]).mul(wy[m]));
  return sum;
});
const squeezeG = a => select(a.greaterThan(-KEEP), a, select(a.greaterThan(tube.mul(-WHOLE).sub(KEEP)), a.add(KEEP).div(tube).sub(KEEP), a.add(tube.sub(1).mul(WHOLE))));
const unsqueezeG = b => select(b.greaterThan(-KEEP), b, select(b.greaterThan(-KEEP - WHOLE), b.add(KEEP).mul(tube).sub(KEEP), b.sub(tube.sub(1).mul(WHOLE))));
const rowG = a => asinh(squeezeG(a).add(1.5).div(2)).sub(LO).mul(SC), aheadG = (s, c = curl) => s.sub(c).add(sin(s.mul(.11)).mul(1.3)).add(sin(s.mul(.31).add(1)).mul(.6)).div(high);
const curlG = t => { const x = T.sub(t).mul(10).clamp(0, PAST - 1.01).toVar(), i = x.floor().toInt().toVar(); return mix(pastU.element(i), pastU.element(i.add(1)), x.fract()); };
const outAt = (x, s) => lineU.x.add(s.mul(lineU.y.add(s.mul(lineU.z.add(s.mul(lineU.w)))))).sub(ox).sub(x).mul(ACROSS);   // meters from the waterline
/** the same for a place of the world, for the near sea at the beach (shore/surf.js), which gives way along this line */
export const outWorld = q => { const a = q.x.sub(base[0]), b = q.y.sub(base[1]), s = a.mul(S3[0]).add(b.mul(S3[1])), k = a.mul(X3[0]).add(b.mul(X3[1])); return lineU.x.add(s.mul(lineU.y.add(s.mul(lineU.z.add(s.mul(lineU.w)))))).sub(k).mul(ACROSS); };
/** small waves for the near sea when the camera is down there: slopes from the same pictures as on the big wave */
export const ripple = q => slopes(q.mul(vec2(.71, .52)).add(vec2(.1, T.mul(.05)))).xy.mul(.34).add(slopes(q.mul(vec2(.17, .14)).add(vec2(T.mul(.021), .3))).xy.mul(.34)).add(slopes(q.mul(vec2(1.9, 1.4)).add(vec2(T.mul(.09), T.mul(-.05)))).xy.mul(.16));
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
/** share of sunlight reaching a point in the air: does its ray to the sun clear the crest? */
export const sunAtG = p => { const l = p.x.sub(high.mul(.3)).max(0).div(sun.x.negate().max(.05)); return max(smoothstep(-.5, .7, p.y.add(sun.y.mul(l)).sub(crestG(aheadG(p.z.add(sun.z.mul(l)))))), smoothstep(-.05, .05, sun.x)); };   // a sun that shines in from the front reaches everything
/* ---------- the sheet ---------- */
const DS = .14, FRAY = .24, center = un(0), rows = [], cols = [];   // column spacing near the lip (m), how deep its edge frays (wave heights)
for (const [from, to, n] of [[-1, 0, 16], [0, .17, 11], [.17, .53, 34], [.53, LIP, 14], [LIP, .65, 14], [.65, .82, 22], [.82, 1, 10], [1, 2, 36]]) for (let i = 0; i < n; i++) rows.push(from + (to - from) * i / n);
for (let x = -32; x < 14; x += x > -15 && x < 5 ? DS : DS * 2) cols.push(x); for (let i = 1, d = DS * 2, x = 0; i <= 69; i++) { d *= 1.105; x += d; cols.push(14 + x); cols.unshift(-32 - x); }
const NR = rows.length, COUNT = NR * cols.length, grid = attributeArray(COUNT, 'vec2'), skin = attributeArray(COUNT, 'vec4'), skinN = attributeArray(COUNT, 'vec4');
cols.forEach((x, i) => rows.forEach((v, j) => grid.value.array.set([x, v], (i * NR + j) * 2)));
/** the two columns of the sheet's net between which a place s along the crest lies: far from the break they stand meters apart (soak.js) */
export const columns = (s, o) => { const x = s - center.value; let a = 0, b = cols.length - 1; while (b - a > 1) { const m = a + b >> 1; if (cols[m] <= x) a = m; else b = m; } o[0] = cols[a] + center.value; o[1] = cols[b] + center.value; return o; };
/** where the white water piles up: 0 smooth water, 1 deep foam. a already squeezed */
const heap = (a, u) => fade(LANDS, -5.2, a).mul(fade(-46, -12, a)).mul(mix(fade(.53, .62, u), fade(.19, .29, u), fade(-5, -7, a))).mul(fade(.98, .80, u)).mul(born);
const lumpUV = (s, q, k, v) => vec2(s.mul(k), q.add(T.mul(v)).mul(k));   // lumps roll down the front
/* the rider's track: for every half meter of crest, which water was under the board. The wave then draws that line up its face and into the lip */
const TRACK = 48, track = uniformArray(new Array(TRACK).fill(1e4), 'float'), trackAt = un(-1e4), slot = k => (k % TRACK + TRACK) % TRACK; let last = null;
export function leaveTrack(s, u, t = now.t) {
  const q = wave(s, u, t)[3] - now.flow, k = Math.floor(s * 2); if (!last || Math.abs(s - last[0]) > 3) { track.array.fill(1e4); last = [s, q]; }
  const [s0, q0] = last, k0 = Math.floor(s0 * 2); for (let i = Math.min(k, k0) + 1; i <= Math.max(k, k0); i++) track.array[slot(i)] = q0 + (q - q0) * (i / 2 - s0) / ((s - s0) || 1);
  track.array[slot(s < s0 ? k : k + 1)] = q; last = [s, q]; trackAt.value = s;   // and the next one, so the line reaches the board
}
export const noTrack = () => { trackAt.value = -1e4; last = null; };

export function makeWater(light, pictures, picture) {
  [noiseTex, slopeTex, spriteTex] = pictures.map((d, i) => { const t = new THREE.DataTexture(d, 512, 512); if (i < 2) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; } t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = t.needsUpdate = true; return t; });
  lightTex = new THREE.DataTexture(light.data, LU, NK, THREE.RGBAFormat, THREE.HalfFloatType); lightTex.minFilter = lightTex.magFilter = THREE.LinearFilter; lightTex.needsUpdate = true;
  const layWater = [
    Fn(() => {   // first every point
      const g = grid.element(instanceIndex), s = g.x.add(center).toVar(), u = g.y.toVar(), a = squeezeG(aheadG(s)).toVar(), p = waveG(s, u, T, curl).toVar(), w = heap(a, u).toVar(), lump = float(0).toVar(), push = vec2(0).toVar();
      If(w.greaterThan(.001), () => {   // white water swells outward in rounded lumps
        lump.assign(noise(lumpUV(s, p.w, .085, 2.6)).level(1).r.mul(.66).add(noise(lumpUV(s, p.w, .19, 1.2)).level(1.5).r.mul(.34)).sub(.3).mul(w)); push.assign(normalize(vec2(p.x.sub(high.mul(.2)), p.y.add(high.mul(.3)))).mul(lump).mul(min(1.25, high.mul(.55))));
      });
      const near = abs(u.sub(LIP)), flying = fade(.1, -.8, a).mul(fade(-2.9, -2.2, a)).mul(born).toVar();
      If(near.lessThan(.09).and(flying.greaterThan(.001)), () => {   // tongues of water reach out along the lip's flight. lump: -1 at the very edge, 0 where the lip is whole
        const droop = a.oneMinus().mul(.4).add(.14).clamp(0, 1.4), dir = vec2(cos(droop), sin(droop).negate()).toVar(), reach = noise(vec2(s.mul(.045), .31)).level(1.5).g.mul(.5).add(noise(vec2(s.mul(.22), .77)).level(3.6).g.mul(.5)).sub(.5).mul(.25).add(noise(vec2(s.mul(.085), .53)).level(2.2).r.sub(.45).mul(.30)).mul(flying).mul(high).toVar();
        push.assign(dir.mul(reach).mul(exp(sq(near.div(.021)).negate())));
        lump.assign(dot(waveG(s, float(LIP), T, curl).xy.sub(p.xy).sub(push), dir).add(reach).div(flying.mul(high).mul(FRAY)).clamp(0, 1).sub(1));
      });
      skin.element(instanceIndex).assign(vec4(p.xy.add(push), p.zw)); skinN.element(instanceIndex).w.assign(lump);
    })().compute(COUNT),
    Fn(() => {   // then normals from the neighbors, so lumps and tongues are lit too
      const k = instanceIndex.toInt(), j = k.mod(NR).toVar(), i = k.div(NR).toVar(), at = (i, j) => skin.element(i.mul(NR).add(j)).xyz;
      skinN.element(instanceIndex).xyz.assign(normalize(cross(at(i, j.add(1).min(NR - 1)).sub(at(i, j.sub(1).max(0))), at(i.add(1).min(cols.length - 1), j).sub(at(i.sub(1).max(0), j)))));
    })().compute(COUNT)];
  const M = new THREE.MeshBasicNodeMaterial({side: THREE.DoubleSide, fog: false}); M.lights = false;   // its inner side shows through the frayed lip. No lights, or ambient occlusion darkens the reflections too
  const skinA = skin.toAttribute(), normA = skinN.toAttribute(), vP = varying(skinA.xyz, 'vWaveP'), vN = varying(normA.xyz, 'vWaveN'), vW = varying(vec4(squeezeG(aheadG(skinA.z)), grid.toAttribute().y, skinA.w, normA.w), 'vWaveW');
  M.positionNode = skinA.xyz.sub(vec3(0, smoothstep(98, 80, outAt(skinA.x, skinA.z)).mul(.75), 0)); M.normalNode = transformNormalToView(normalize(vN)); const skyW = d => skyNow(normalize(out(d)));
  M.colorNode = Fn(builder => {
    const a = vW.x, u = vW.y, q = vW.z, lump = vW.w, P = vP, s = P.z, off = outAt(P.x, P.z).toVar(); Discard(off.lessThan(72));   // toward the beach the near sea lies on top and takes over, grain by grain; this one slips under it and ends there
    const E = eye.sub(P).toVar(), dist = length(E).toVar(), V = E.div(dist).toVar(), D = V.negate(), N0 = normalize(vN).mul(select(frontFacing, 1, -1)).toVar();
    const lit = texture(lightTex, vec2(u.add(.5).div(1.6).mul(LU - 1).add(.5).div(LU), asinh(a.add(1.5).div(2)).sub(LO).mul(SC).add(.5).div(NK))).toVar(), stood = born.mul(fade(60, 120, off)); lit.assign(mix(vec4(1, 1, 0, 0), lit, stood)); const open = lit.g, look = dot(D, sun).max(0).toVar();
    const m = vec2(s, q.sub(flow)).toVar(), face = fade(.16, .26, u).mul(fade(.80, .60, u)).mul(fade(34, 8, a)).mul(born).toVar();   // m sticks to the water as it is drawn into the wave
    const tile = (x, y, shift = 0) => noise(m.mul(vec2(x, y)).add(shift));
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
    const trail = fade(0, .7, since.sub(age)).mul(fade(.62, .72, u)).mul(exp(age.mul(-.15))).mul(patch.mul(.25).add(.9)).mul(born), wash = fade(.1, .8, since).mul(fade(.30, .16, u)).mul(fade(-.12, .10, u)).mul(.5).mul(born);
    const ti = trackAt.sub(s).mul(2).toVar(), at = n => { const k = s.mul(2).floor().add(n); return track.element(k.sub(k.div(TRACK).floor().mul(TRACK)).toInt()); }, along = mix(at(0), at(1), s.mul(2).fract());
    const wake = fade(-.8, 1, ti).mul(fade(TRACK - 6, 8, ti)).mul(exp(sq(m.y.sub(along).div(ti.max(0).mul(.022).add(.14))).negate())).mul(front);
    const drawn = max(fade(-6, -2, a).mul(fade(13, 2, a)).mul(fade(.10, .28, u)).mul(front).mul(fade(.15, .75, patch).mul(.26).add(.2)).mul(born), lip.mul(.7)).toVar();
    const falls = fade(1.5, -.7, a).mul(fade(-6.5, -4, a)).mul(born), feathers = fade(3.2, .6, a).mul(born).mul(.42), crumbs = float(0).toVar();   // the edge of the lip crumbles: a ragged white band, a hand wide where the wave only feathers, a meter where it falls
    If(falls.add(feathers).greaterThan(.01).and(abs(u.sub(LIP)).lessThan(.2)), () => { const teeth = tile(.13, .21, .7).r.mul(.75).add(tile(.47, .62, .2).r.mul(.45)); crumbs.assign(fade(-.035, .02, teeth.mul(mix(.045, .13, falls)).sub(abs(u.sub(LIP).sub(.012)))).mul(falls.mul(.9).add(feathers).min(1))); });
    const cover = [trail, wash, flecks, ball.mul(.9), wake.mul(.85), crumbs.mul(1.1)].reduce((x, y) => max(x, y), w.mul(1.2)).toVar(), web = float(0).toVar(), long = float(0).toVar();
    If(cover.greaterThan(.06), () => { web.assign(tile(.15, .1).b.mul(.62).add(tile(.43, .29, .4).b.mul(.42))); });
    If(drawn.greaterThan(.06), () => { long.assign(tile(.23, .036, .6).b.mul(.68).add(tile(.71, .12).b.mul(.36))); });
    const over = (l, c, k) => smoothstep(0, k, l.sub(c.oneMinus())).mul(fade(.04, .16, c)), thin = max(over(web, cover, .10), over(long, drawn, .12)).toVar(), thick = max(over(web, cover, .6), over(long, drawn, .7)).toVar();
    c.addAssign(hex(0x4f8a84).mul(SKY).mul(open.mul(.5).add(through.y.mul(.35))).mul(over(web.add(.2), cover, .6)).mul(.5));   // air bubbles under the foam make the water around it milky
    If(thin.greaterThan(.004), () => {
      const Lu = lumpUV(s, q, .21, 2.6).toVar(), ao = builder.context.ao ? float(builder.context.ao) : 1, Nf = bump(slopes(Lu).zw.mul(w).mul(2.4).add(r3)).toVar();
      thin.mulAssign(mix(smoothstep(.1, .75, tile(1.1, .27, .3).b.add(thick.mul(.35))), 1, max(w, wake)));   // fine lace, or streaks close to the camera look out of focus
      const pit = mix(thick.mul(.3).add(.7), fade(-.1, .45, lump).mul(.6).add(.4).mul(noise(Lu).r.mul(.7).add(.42)), w);   // hollows between the lumps are darker
      const sunny = dot(Nf, sun).mul(.75).add(.25).max(0).mul(direct.mul(.95).add(through.y.mul(.16))), rim = look.pow(3).mul(exp(water.mul(-1.1))).mul(Nf.y.max(0).oneMinus()).mul(.8);
      c.assign(mix(c, SUNLIGHT.mul(1.5).mul(sunny.add(rim)).add(mix(SHADE, SKYLIGHT, Nf.y.mul(.5).add(.5)).mul(open.mul(.8).add(.2)).mul(ao)).add(skyW(D).mul(sheer).mul(.45)).mul(pit).mul(.92), thin.mul(thick.mul(.55).add(.4).add(w.mul(.05)))));
    });
    // the air between, by the same rules as everywhere, and far out the open sea
    const wV = positionWorld.sub(cameraPosition).div(dist).toVar();
    If(clearU.greaterThan(0), () => { c.assign(mix(c, haze(c), clearU)); }); If(fogU.greaterThan(0), () => { const f = fogSee(wV, dist).toVar(); c.assign(mix(c, f.rgb, f.a)); });
    const far = smoothstep(340, 1100, dist).toVar(); If(far.greaterThan(0), () => { c.assign(mix(c, openSea(wV, dist, positionWorld.xz), far)); });
    return c;
  })();
  // the edge of the lip thins out into threads, or it looks cut from paper. It is drawn twice: the solid part with depth, so it hides the spray behind it, then the rest blended over what is there
  const fray = Fn(() => { const m = vec2(vP.z, vW.z.sub(flow)), thread = noise(m.mul(vec2(.23, .036)).add(.6)).b.mul(.5).add(noise(m.mul(vec2(.71, .12))).b.mul(.5)); return smoothstep(0, .4, thread.add(vW.w.min(0).add(1).mul(1.5)).sub(1)); })(), SOLID = .96;
  const lipM = M.clone(), edgeM = M.clone(); lipM.opacityNode = edgeM.opacityNode = fray; lipM.alphaTest = SOLID; edgeM.transparent = true; edgeM.depthWrite = false; edgeM.maskNode = fray.greaterThan(.02).and(fray.lessThanEqual(SOLID));
  const main = [], lip = []; for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < NR - 1; j++) { const a = i * NR + j, b = a + 1, c = a + NR; (cols[i] > -6 && cols[i] < 12 && rows[j] > .53 && rows[j] < .68 ? lip : main).push(a, b, c, b, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3)); g.setIndex(main.concat(lip)); g.addGroup(0, main.length, 0); g.addGroup(main.length, lip.length, 1); g.addGroup(main.length, lip.length, 2);
  const mesh = new THREE.Mesh(g, [M, lipM, edgeM]), all = [mesh]; mesh.name = 'wave'; mesh.layers.enable(1);
  /* ---------- spray. Stateless: a sprite's path is a formula of (its number, time), so any moment can be drawn directly ---------- */
  // depth behind a sprite: the farther of two samples, or edges get a dark outline
  const P10 = cameraProjectionMatrix.element(int(2)).element(int(2)), P14 = cameraProjectionMatrix.element(int(3)).element(int(2)), depth = picture.debug().pre.getTextureNode('depth'), zAt = d => P14.negate().div(depth.sample(screenUV.add(vec2(d, d * .7).div(screenSize))).r.add(P10)), sceneZ = min(zAt(.8), zAt(-.8));
  let families = 0; const power = un(1);
  const spray = ({count, life, a, u, kick, spread, ride = 0, wind, drag, size, row, alpha = .8, soft = .2, near = 4, cap = .13, lit = 0}) => {
    const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes = quad.attributes; g.instanceCount = count;
    const mat = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false});   // without forceSinglePass every sprite is drawn twice
    const thin = row[0] > 1, id = families++, v = (type, name) => varyingProperty(type, 'v' + name + id), vA = v('vec4', 'Age'), vS = v('vec3', 'Sun'), vU = v('vec3', 'Up'), vT = v('vec2', 'Tex');
    mat.positionNode = Fn(() => {
      const beat = T.div(life).add(hash(instanceIndex.add(id * 65537))).toVar(), old = beat.fract().toVar(), r = k => hash(instanceIndex.mul(16).add(k).add(beat.floor().toUint().mul(100003)).add(id * 7919)), time = old.mul(life).toVar();
      // born on the wave at time t0, then thrown, slowed by the air and carried by the wind
      const t0 = T.sub(time).toVar(), c0 = curlG(t0).toVar(), s0 = c0.add(unsqueezeG(mix(a[0], a[1], r(1))).mul(high)).toVar(), u0 = mix(u[0], u[1], r(2)).toVar(), p0 = waveG(s0, u0, t0, c0).xyz.toVar();
      const v0 = vec3(...kick, 0).add(vec3(r(3), r(4), r(5)).sub(.5).mul(2).mul(vec3(...spread))).mul(power.mul(.5).add(.5)).toVar(); if (ride) v0.addAssign(waveG(s0, u0, t0.add(.04), curlG(t0.add(.04))).xyz.sub(p0).div(.04).mul(ride));
      const air = vec3(...wind, 0), decay = exp(time.mul(-drag)).toVar(), p = p0.add(air.mul(time)).add(v0.sub(air).mul(decay.oneMinus()).div(drag)).toVar(), vel = air.add(v0.sub(air).mul(decay)).toVar();
      // a card that faces the camera: wisps and droplets stretch along their flight, billows tumble and fray with age
      const e = eye.sub(p).toVar(), far = length(e).toVar(); e.divAssign(far);
      const flat = vel.sub(e.mul(dot(vel, e))).toVar(), speed = length(flat).max(.01).toVar(), y0 = flat.div(speed).toVar(), x0 = cross(y0, e).toVar(), spin = (thin ? float(0) : r(9).mul(6.283).add(old.mul(r(10).sub(.5)))).toVar();
      const X = x0.mul(cos(spin)).add(y0.mul(sin(spin))).toVar(), Y = y0.mul(cos(spin)).sub(x0.mul(sin(spin))).toVar(), shown = smoothstep(near * .3, near * 1.7, far).mul(step1(r(13), power)).mul(fade(.3, .9, born)).toVar();
      const sz = select(shown.lessThan(.03), 0, min(mix(size[0], size[1], old.pow(.7)).mul(r(6).mul(.9).add(.55)).mul(power.mul(.4).add(.6)), far.mul(cap))).toVar();   // big sprites close to the camera are what costs, so they shrink there
      vA.assign(vec4(old, sunAtG(p), fade(0, .1, old).mul(fade(1, .5, old)).mul(shown).mul(alpha).mul(r(8).mul(.6).add(.4)), far)); vS.assign(vec3(dot(sun, X), dot(sun, Y), dot(sun, e))); vU.assign(vec3(X.y, Y.y, e.y));
      vT.assign(uv().add(vec2(r(7).mul(4).floor(), row[0]).add(vec2(0, row[1] > row[0] ? r(11).mul(row[1] - row[0] + 1).floor() : 0))).div(4));
      return p.add(X.mul(positionGeometry.x.mul(sz))).add(Y.mul(positionGeometry.y.mul(sz.add(speed.mul(thin ? .05 : 0)))));
    })();
    paint(mat, {vA, vS, vU, vT, thin, soft, lit}); const m = new THREE.Mesh(g, mat); m.renderOrder = id - 1.5; m.name = 'spray'; all.push(m); return m;   // the first two rows blow out to sea behind the lip, so they are drawn before its thin edge
  };
  const step1 = (r, p) => smoothstep(-.02, .06, p.mul(1.06).sub(r)), paint = (mat, {vA, vS, vU, vT, thin, soft, lit}) => {
    const shape = Fn(() => {
      const t = texture(spriteTex, vT).toVar(), n = normalize(vec3(t.xy.mul(2).sub(1).mul(1.2).add(uv().sub(.5).mul(1.3)), .6)).toVar(), d = (thin ? t.z : smoothstep(vA.x.mul(.72), vA.x.mul(.72).add(.55), t.z)).toVar();
      const wrap = dot(n, vS).mul(.55).add(.45).max(0), back = vS.z.negate().max(0).pow(4).mul(thin ? 1.5 : 1);   // thin edges burn gold when the sun is behind them
      const c = SUNLIGHT.mul(vA.y).mul(wrap.mul(wrap).mul(vS.z.smoothstep(0, .8).mul(-.95).add(1.9)).add(back.mul(d.oneMinus().mul(1.5).add(.35)))).add(mix(SHADE, SKYLIGHT, dot(n, vU).mul(.55).add(.5))).add(GLOW.mul(lit)).mul(.94).toVar();
      If(fogU.greaterThan(0), () => { const f = fogSee(positionWorld.sub(cameraPosition).div(vA.w), vA.w).toVar(); c.assign(mix(c, f.rgb, f.a)); });
      return vec4(c, d.mul(vA.z).mul(positionView.z.sub(sceneZ).div(soft).clamp(0, 1)));   // fades out where it meets a surface, so no hard edges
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
    burst: {count: 1500, life: 1.15, a: [-3.4, -5.4], u: [.575, .66], kick: [1.8, 3.8], spread: [2, 2.2, 1.5], wind: [-2, -5.5], drag: 1.3, size: [.45, 1.7], row: [0, 1], alpha: .72, soft: .5},
    spout: {count: 1500, life: 1.25, a: [-2.1, -6], u: [.575, .64], kick: [2, 5.2], spread: [2.8, 2.6, 2], wind: [-3, -8.5], drag: .8, size: [.3, 1], row: [3, 3]},
    roller: {count: 1700, life: 1.2, a: [-4.4, -26], u: [.46, .72], kick: [1.2, 1.5], spread: [1, 1.1, .8], wind: [-1.5, -3.5], drag: 1.6, size: [.45, 1.3], row: [0, 1], alpha: .7, soft: .4},
  };
  for (const k in SPRAY) spray(SPRAY[k]);
  for (const m of all) { m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.userData = {noAO: true, always: true}; m.visible = false; scene.add(m); }
  const mat = new THREE.Matrix4(), X = V3(X3[0], 0, X3[1]), Y = V3(0, 1, 0), Z = V3(S3[0], 0, S3[1]), at = V3(); let on = false;
  return {meshes: all, light, skin, on: () => on, power, step1, paint, sceneZ, spriteTex, eye, sun, COUNT,
    show(yes) { on = yes; for (const m of all) m.visible = yes; },
    /** after shape.now has been set for this picture, and the camera placed */
    update(renderer, camera, ms = 1) {
      Object.assign(T, {value: now.t}); high.value = now.high; curl.value = now.curl; tube.value = now.tube; ox.value = now.ox; flow.value = now.flow; born.value = now.born; lineU.value.set(...line); for (let i = 0; i < PAST; i++) pastU.array[i] = past[i];
      at.set(base[0] + X3[0] * now.ox, SEA, base[1] + X3[1] * now.ox); mat.makeBasis(X, Y, Z).setPosition(at); for (const m of all) { m.matrix.copy(mat); m.matrixWorld.copy(mat); }
      const c = camera.position, dx = c.x - at.x, dz = c.z - at.z; eye.value.set(dx * X3[0] + dz * X3[1], c.y - SEA, dx * S3[0] + dz * S3[1]); sun.value.set(SUN.x * X3[0] + SUN.z * X3[1], SUN.y, SUN.x * S3[0] + SUN.z * S3[1]);
      if (light.bake(sun.value.toArray(), ms)) lightTex.needsUpdate = true;
      center.value = Math.round((now.curl - 7.5) / DS / 2) * DS * 2; for (const k of layWater) renderer.compute(k);
    }};
}
