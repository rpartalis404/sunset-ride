// THE LIGHT VERSION'S SKY. In the full version every material works out for itself which color the sky and the fog have in its direction. That is half of each drawing program, and an iPhone needs about a second to translate one.
// Here the sky is worked out by plain script instead, a few lines a picture, into one small table; a material only looks up its direction there. And the soft light that comes from the whole sky is six colors: from left, right, above, below, ahead, behind.
//   const t = airTable({to, away, halo, sun, fog, place, day, share, env, fill}) with the uniforms of sky.js; env(), fill(): how strong the reflected sky is, and the soft light from above and below      t.sky(direction), t.fog(direction)  nodes: the clear sky, the light inside the fog
//   t.soft(normal)  a node: the light of the whole sky on a surface that looks this way                 t.all()  everything anew, at a jump      t.step()  once a picture: the next lines
// The columns of the table run from the sun's side (0) to the far side (1), dense near the sun; the lines from the horizon up, dense near the horizon: there is all the color. The sky is the same on both sides of the sun.
import * as THREE from 'three/webgpu';
import {uniform, texture, vec2, vec3, dot, normalize, sqrt, clamp, smoothstep, step, mix, renderGroup} from 'three/tsl';
const W = 128, H = 64, LINES = 6, sat = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, E = [0, .045, .13, .32, .75];
export function airTable(u) {
  const half = THREE.DataUtils.toHalfFloat, D = new Uint16Array(W * H * 2 * 4).fill(half(1)), T = new THREE.DataTexture(D, W, H * 2, THREE.RGBAFormat, THREE.HalfFloatType); T.minFilter = T.magFilter = THREE.LinearFilter; T.generateMipmaps = false; T.needsUpdate = true; T.name = 'the table of the sky';
  const cos = Float64Array.from({length: W}, (_, i) => 1 - 2 * (i / (W - 1)) ** 4), sunny = cos.map(w => sat(w * .5 + .5) ** 1.6), west = cos.map(w => sat(w * .5 + .5) ** 2), high = Float64Array.from({length: H}, (_, j) => (j / (H - 1)) ** 2);
  const a = [0, 0, 0], b = [0, 0, 0], o = [0, 0, 0], ramp = (S, y, q) => { const c = S[0].value; q[0] = c.r; q[1] = c.g; q[2] = c.b; for (let i = 1; i < 5; i++) { const k = ss(E[i - 1], E[i], y), d = S[i].value; q[0] += (d.r - q[0]) * k; q[1] += (d.g - q[1]) * k; q[2] += (d.b - q[2]) * k; } };
  const glow = m => m > 0 ? m ** 9 * .18 + (m > .9 ? m ** 60 * .62 : 0) + (m > .98 ? m ** 700 * 1.3 : 0) : 0, warm = m => { if (m <= 0) return 0; const m8 = m ** 8, m32 = m8 ** 4; return m8 * .17 + m32 * .15 + m32 ** 8 * .12; };
  // the light inside the fog (sky.js, fogLight), without the drifting pattern of the lid
  const mist = (y, s2, m, q) => { const F = u.fog, k = ss(0, .6, Math.max(y, 0)), lid = u.place.value.y * ss(-.01, .05, y), rim = Math.exp(-13 * Math.max(y, 0)) * s2 * s2 * .6, up = 1 + u.place.value.z * (Math.max(y, 0) * .5 + .35), w = warm(m) * (1 - u.place.value.y); for (let c = 0; c < 3; c++) { const n = 'rgb'[c], low = F[1].value[n] + (F[0].value[n] - F[1].value[n]) * s2; let v = low + (F[2].value[n] - low) * k + F[5].value[n] * w; if (lid) { const l = F[3].value[n] * 1.07; v += (l + (F[4].value[n] - l) * rim - v) * lid; } q[c] = v * up; } };
  const line = j => {
    const s = u.sun.value, l0 = Math.hypot(s.x, s.z), top = j >= H, y = high[top ? j - H : j], l = Math.sqrt(1 - y * y); let k = j * W * 4;
    if (!top) { ramp(u.away, y, a); ramp(u.to, y, b); const h = u.halo.value; for (let i = 0; i < W; i++, k += 4) { const t = sunny[i], g = glow(l * cos[i] * l0 + y * s.y); D[k] = half(a[0] + (b[0] - a[0]) * t + h.r * g); D[k + 1] = half(a[1] + (b[1] - a[1]) * t + h.g * g); D[k + 2] = half(a[2] + (b[2] - a[2]) * t + h.b * g); } }
    else for (let i = 0; i < W; i++, k += 4) { mist(y, west[i], l * cos[i] * l0 + y * s.y, o); D[k] = half(o[0]); D[k + 1] = half(o[1]); D[k + 2] = half(o[2]); }
  };
  /* the soft light: sixty-four directions of the quiet sky of the reflections (sky.js, neutralSky: most of its color taken out, warm ground below), gathered into six colors */
  const N = 64, way = Array.from({length: N}, (_, i) => { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), t = i * 2.39996; return [Math.cos(t) * r, y, Math.sin(t) * r]; }), six = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], share = six.map(q => way.map(d => Math.max(0, d[0] * q[0] + d[1] * q[1] + d[2] * q[2]))), sum = share.map(l => l.reduce((p, v) => p + v, 0)), soft = six.map(() => uniform(new THREE.Vector3()).setGroup(renderGroup)), sunSide = uniform(new THREE.Vector2(1, 0)).setGroup(renderGroup);
  const gather = () => {
    const s = u.sun.value, l0 = Math.hypot(s.x, s.z) || 1, f = u.share.value, G = u.day.value; sunSide.value.set(s.x / l0, s.z / l0); for (const q of soft) q.value.set(0, 0, 0);
    for (let i = 0; i < N; i++) {
      const [x, y, z] = way[i], r = Math.hypot(x, z) || 1, w = (x * s.x + z * s.z) / (r * l0), m = x * s.x + y * s.y + z * s.z, h = Math.max(y, 0), t = sat(w * .5 + .5) ** 1.6; ramp(u.away, h, a); ramp(u.to, h, b); const g = glow(m), H0 = u.halo.value; o[0] = a[0] + (b[0] - a[0]) * t + H0.r * g; o[1] = a[1] + (b[1] - a[1]) * t + H0.g * g; o[2] = a[2] + (b[2] - a[2]) * t + H0.b * g;
      if (f > 0) { mist(y, sat(w * .5 + .5) ** 2, m, a); for (let c = 0; c < 3; c++) o[c] += (a[c] - o[c]) * f; }
      const gray = o[0] * .32 + o[1] * .5 + o[2] * .18, k = ss(.02, -.10, y); o[0] += (gray - o[0]) * .68; o[1] += (gray * .93 - o[1]) * .68; o[2] += (gray * .86 - o[2]) * .68; o[0] += (.34 * G.r - o[0]) * k; o[1] += (.25 * G.g - o[1]) * k; o[2] += (.19 * G.b - o[2]) * k;
      for (let q = 0; q < 6; q++) { const v = share[q][i] / sum[q]; if (v) { const S = soft[q].value; S.x += o[0] * v; S.y += o[1] * v; S.z += o[2] * v; } }
    }
  };
  /* the bounce light of the full version, warm road below and pale haze above, is folded into the same six colors */
  const strong = uniform(.45).setGroup(renderGroup), add = () => { const e = strong.value = u.env(), F = u.fill(), k = F.intensity / Math.PI, up = F.color, low = F.groundColor; soft.forEach((q, i) => { const s = i === 2 ? 1 : i === 3 ? 0 : .5, v = q.value; v.x = v.x * e + (low.r + (up.r - low.r) * s) * k; v.y = v.y * e + (low.g + (up.g - low.g) * s) * k; v.z = v.z * e + (low.b + (up.b - low.b) * s) * k; }); };
  let next = 0, turn = 0;
  const at = (d, low) => { const w = dot(normalize(vec2(d.x, d.z)), sunSide).mul(-.5).add(.5), x = sqrt(sqrt(clamp(w, 0, 1))), y = sqrt(clamp(d.y, 0, 1)); return texture(T, vec2(x.mul((W - 1) / W).add(.5 / W), y.mul((H - 1) / (H * 2)).add((low + .5) / (H * 2)))).level(0).rgb; };
  return {
    texture: T, strong,   // how strong the sky shows in what is smooth
    sky: d => at(vec3(d).toVar(), 0), fog: d => { const v = vec3(d).toVar(); return at(v, H).mul(smoothstep(0, .6, v.y.negate()).mul(-.22).add(1)); },
    soft: n => { const q = n.mul(n), s = step(0, n); return mix(soft[1], soft[0], s.x).mul(q.x).add(mix(soft[3], soft[2], s.y).mul(q.y)).add(mix(soft[5], soft[4], s.z).mul(q.z)); },
    all() { for (let j = 0; j < H * 2; j++) line(j); gather(); add(); T.needsUpdate = true; },
    step() { for (let i = 0; i < LINES; i++) { line(next); next = (next + 1) % (u.share.value > 0 ? H * 2 : H); } if (++turn % 4 === 0) T.needsUpdate = true; if (turn % 24 === 0) { gather(); add(); } },
  };
}
