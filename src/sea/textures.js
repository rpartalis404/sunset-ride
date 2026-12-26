// Three pictures for the water, 512 x 512, worked out once: noise (r rounded lumps, g ripples, b foam lace, a large patches), its slopes, and an atlas of 16 spray sprites.
// Lifted from reference/wave.html, section 2. Plain JavaScript: it runs in a worker (src/sea/worker.js) while the title is on.
const clampJ = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { x = clampJ((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const rnd = (a => () => { a = Math.imul(a ^ a >>> 15, a | 1); a ^= a + Math.imul(a ^ a >>> 7, a | 61); return ((a ^ a >>> 14) >>> 0) / 4294967296; })(20260922);
export function bakeTextures() {
  const n = 512, wrap = (i, m) => (i % m + m) % m, soft = f => f * f * f * (f * (f * 6 - 15) + 10), lerp = (a, b, f) => a + (b - a) * f;
  const perlin = m => {
    const g = Float32Array.from({ length: m * m }, () => rnd() * 6.2832), G = (i, j, x, y) => { const a = g[wrap(j, m) * m + wrap(i, m)]; return Math.cos(a) * x + Math.sin(a) * y; };
    return (x, y) => { x *= m; y *= m; const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, s = soft(f), t = soft(h); return lerp(lerp(G(i, j, f, h), G(i + 1, j, f - 1, h), s), lerp(G(i, j + 1, f, h - 1), G(i + 1, j + 1, f - 1, h - 1), s), t); };
  };
  const fbm = (gain, ...sizes) => { const g = sizes.map(perlin); return (x, y) => { let a = 1, s = 0; for (const f of g) { s += a * f(x, y); a *= gain; } return s; }; };
  const cells = (m, wall) => {   // distance to the nearest of m x m points; with wall, the gap to the second nearest: zero between cells, where foam lace runs
    const p = Array.from({ length: m * m }, () => [rnd(), rnd(), .62 + .75 * rnd()]);
    return (x, y) => { x *= m; y *= m; const i = Math.floor(x), j = Math.floor(y); let d = 9, e = 9; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const c = p[wrap(j + b, m) * m + wrap(i + a, m)], r = Math.hypot(i + a + c[0] - x, j + b + c[1] - y) / c[2]; if (r < d) { e = d; d = r; } else if (r < e) e = r; } return wall ? e - d : d; };
  };
  const ripple = fbm(.6, 7, 13, 27, 53, 101), patch = fbm(.55, 4, 9, 19, 41), wA = fbm(.5, 8, 19, 41), wB = fbm(.5, 8, 19, 41), c1 = cells(8, 1), c2 = cells(17, 1), c3 = cells(41, 1), b1 = cells(6), b2 = cells(15), b3 = cells(37), puff = d => Math.sqrt(Math.max(0, 1 - d * d * .8));
  const f = [0, 1, 2, 3].map(() => new Float32Array(n * n));   // r rounded lumps, g ripples, b foam lace, a large patches
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k++) {
    const u = x / n, v = y / n, W = wA(u, v), p = u + W * .05, q = v + wB(u, v) * .05;
    f[0][k] = .56 * puff(b1(p, q)) + .29 * puff(b2(p, q)) + .15 * puff(b3(u, v)); f[1][k] = ripple(u, v); f[3][k] = patch(u, v);
    f[2][k] = -Math.min(c1(p, q) + .1, c2(p, q) * 1.25 + .16 + W * .25, c3(p, q) * 1.6 + .34 + W * .5) + .1 * f[1][k];
  }
  // lace and patches are ranked, so "cover" below is the share of water under foam; the others are stretched to 0..1
  f.forEach((g, c) => {
    const o = Float32Array.from(g).sort(), N = n * n, lo = o[N * .004 | 0], hi = o[N * .996 | 0], a = o[0], z = o[N - 1], lut = [];
    for (let k = 0, i = 0; k <= 4096; k++) { while (i < N - 1 && o[i] < a + (z - a) * k / 4096) i++; lut[k] = i / N; }
    for (let k = 0; k < N; k++) g[k] = c < 2 ? clampJ((g[k] - lo) / (hi - lo), 0, 1) : lut[(g[k] - a) / (z - a) * 4096 | 0];
  });
  const A = new Uint8Array(n * n * 4), S = new Uint8Array(n * n * 4), slope = (g, x, y, k) => [[1, 0], [0, 1]].map(([i, j]) => clampJ(.5 + (g[wrap(y + j, n) * n + wrap(x + i, n)] - g[wrap(y - j, n) * n + wrap(x - i, n)]) * k, 0, 1) * 255);
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) { A.set(f.map(g => g[k / 4] * 255), k); S.set([...slope(f[1], x, y, 4), ...slope(f[0], x, y, 2)], k); }
  // sprites: rg = bump normal, b = thickness. Rows: billows, torn billows, wisps, clusters of droplets
  const t = 128, D = new Uint8Array(n * n * 4).fill(128);   // below: blobs, spread, smallest, range, crispness, thickness, tearing
  [[120, .6, .06, .24, 7, .9, .35], [170, .76, .025, .16, 9, 1.5, .7], [0], [80, .86, .01, .012, 0, 1.6, 0]].forEach(([count, spread, least, range, crisp, thick, tear], row) => {
    for (let col = 0; col < 4; col++) {
      const [W, K, X, Y] = f.map(() => new Float32Array(t * t)), long = row === 3 ? 2.6 : 1, px = v => clampJ(Math.round((v * .5 + .5) * t), 0, t);
      for (let i = 0; i < count; i++) {
        const a = rnd() * 6.2832, q = Math.sqrt(rnd()), r = least + range * rnd() * (row < 2 ? 1.1 - q : 1), cx = Math.cos(a) * q * spread, cy = Math.sin(a) * q * spread, cz = Math.sqrt(1 - q * q) * spread * rnd();
        for (let y = px(cy - r * long); y < px(cy + r * long); y++) for (let x = px(cx - r); x < px(cx + r); x++) {
          const dx = ((x + .5) / t * 2 - 1 - cx) / r, dy = ((y + .5) / t * 2 - 1 - cy) / r / long, h = 1 - dx * dx - dy * dy; if (h <= 0) continue;
          const k = y * t + x, e = h * Math.exp(crisp * (cz + r * Math.sqrt(h))); W[k] += h; K[k] += e; X[k] += dx * e; Y[k] += dy * e;
        }
      }
      for (let y = 0, k = 0; y < t; y++) for (let x = 0; x < t; x++, k++) {
        const o = (row * t + y) * n + col * t + x, R = Math.hypot(x / t * 2 - 1, y / t * 2 - 1), core = Math.max(0, 1 - R), rag = 1 - tear + tear * ease(.15, .75, f[0][o] * .35 + f[1][o] * .65);
        const w = row === 2 ? 3 * ease(.35, 1, f[1][o] * .45 + f[3][o] * .32 + core * .3) * core ** 1.3 : W[k] * thick * rag;
        D.set([128 + X[k] / (K[k] || 1) * 125, 128 + Y[k] / (K[k] || 1) * 125, (1 - Math.exp(-w)) * ease(1, .7, R) * 255, 255], o * 4);
      }
    }
  });
  return [A, S, D];
}
