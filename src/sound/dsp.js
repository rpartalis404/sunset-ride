// NOISE AND RESONANCE: the few tools every sound of the ride is made from. Plain numbers in, plain numbers out, no WebAudio, so the same code runs in the worker (maker.js) and in Node (for looking at spectrograms).
const {PI, sin, cos, exp, log, log2, sqrt, abs, min, max, floor, ceil} = Math, TAU = 2 * PI;
export const amp = db => 10 ** (db / 20), mix = (a, b, k) => a + (b - a) * k, ease = (a, b, x) => { const u = min(1, max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
// dice with a seed, so that every visit makes the very same sounds
export const dice = (a = 1) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const bell = r => sqrt(-2 * log(1 - r())) * cos(TAU * r()), between = (r, a, b) => a + (b - a) * r();

/* ---------- spectra ---------- */
const tables = new Map();
// fast Fourier transform in place; the length must be a power of two
export function fft(re, im) {
  const n = re.length; let T = tables.get(n); if (!T) { T = {c: new Float64Array(n / 2), s: new Float64Array(n / 2)}; for (let i = 0; i < n / 2; i++) { T.c[i] = cos(TAU * i / n); T.s[i] = -sin(TAU * i / n); } tables.set(n, T); }
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) { const h = len >> 1, step = n / len; for (let i = 0; i < n; i += len) for (let k = 0, w = 0; k < h; k++, w += step) { const a = i + k, b = a + h, c = T.c[w], s = T.s[w], x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
}
// a curve [[Hz, dB], ...] read at f, straight between its points over octaves. The dB count per octave: a flat curve sounds even (pink), not hissing
export function read(curve, f) { let i = 0; while (i < curve.length && curve[i][0] < f) i++; if (!i) return curve[0][1] - 9 * log2(curve[0][0] / max(f, 1)); if (i === curve.length) { const q = curve[i - 1]; return q[1] - 12 * log2(f / q[0]); } const [a, x] = curve[i - 1], [b, y] = curve[i]; return mix(x, y, log(f / a) / log(b / a)); }
// noise that repeats without a seam, its spectrum on the curve (or on a function of Hz): n samples (a power of two), two independent channels, each with an effective value of 1
export function hiss(n, rate, curve, r) {
  const re = new Float64Array(n), im = new Float64Array(n), h = n / 2; for (let k = 1; k < n; k++) { const f = (k <= h ? k : n - k) * rate / n, a = typeof curve === 'function' ? curve(f) : amp(read(curve, f)) / sqrt(f); re[k] = a * bell(r); im[k] = a * bell(r); } fft(re, im);
  return [re, im].map(x => level(Float32Array.from(x)));
}
// a slow random wander with an effective value of 1 that also repeats without a seam, holding only rhythms between lo and hi Hz
export function drift(n, rate, lo, hi, r) {
  const T = n / rate, a = max(1, ceil(lo * T)), b = max(a, floor(hi * T)), many = b - a + 1, K = Array.from({length: min(26, many)}, (_, i) => [many <= 26 ? a + i : floor(between(r, a, b + 1)), r() * TAU]), hop = max(1, floor(rate / hi / 24)), m = ceil(n / hop), P = new Float32Array(m + 1), g = sqrt(2 / K.length);
  for (let j = 0; j <= m; j++) { const u = TAU * min(1, j * hop / n); let v = 0; for (const [k, p] of K) v += sin(k * u + p); P[j] = v * g; } const o = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / hop, j = floor(x); o[i] = mix(P[j], P[j + 1], x - j); } return o;
}

/* ---------- levels and filters ---------- */
export function level(x, want = 1) { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; s = want / sqrt(s / x.length || 1); for (let i = 0; i < x.length; i++) x[i] *= s; return x; }
export function peak(x, want = 1) { let s = 0; for (let i = 0; i < x.length; i++) s = max(s, abs(x[i])); s = want / (s || 1); for (let i = 0; i < x.length; i++) x[i] *= s; return x; }
export function add(to, x, g = 1, at = 0) { const n = to.length; for (let i = 0; i < x.length; i++) { const j = at + i; if (j >= n) break; if (j >= 0) to[j] += x[i] * g; } return to; }
export function addRound(to, x, g = 1, at = 0) { const n = to.length; for (let i = 0; i < x.length; i++) to[(at + i) % n] += x[i] * g; return to; }     // past the end it goes on at the start, for loops
export function times(x, f) { for (let i = 0; i < x.length; i++) x[i] *= f(i); return x; }
// a second-order filter: 'low' | 'high' | 'band' | 'bump' (g dB at f). round: run it twice so that a loop stays a loop
export function filter(x, rate, kind, f, q = .7071, g = 0, round = false) {
  const w = TAU * min(f, rate * .49) / rate, c = cos(w), al = sin(w) / (2 * q), A = 10 ** (g / 40); let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (kind === 'low') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (kind === 'high') { b1 = -1 - c; b0 = b2 = -b1 / 2; } else if (kind === 'band') { b0 = al; b1 = 0; b2 = -al; } else { b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; let u = 0, v = 0; for (let turn = round ? 0 : 1; turn < 2; turn++) for (let i = 0; i < x.length; i++) { const y = x[i], o = b0 * y + u; u = b1 * y - a1 * o + v; v = b2 * y - a2 * o; if (turn) x[i] = o; } return x;
}
export const low = (x, rate, f, q, round) => filter(x, rate, 'low', f, q, 0, round), high = (x, rate, f, q, round) => filter(x, rate, 'high', f, q, 0, round), band = (x, rate, f, q, round) => filter(x, rate, 'band', f, q, 0, round), bump = (x, rate, f, q, g, round) => filter(x, rate, 'bump', f, q, g, round);
// rounds the highest points off, so that a knock has body and not only a needle at its start
export function round(x, hard = 2) { peak(x); const g = 1 / Math.tanh(hard); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * hard) * g; return x; }
// the last part of a single sound goes to nothing, so that it never ends in a click
export function close(x, part = .2) { const n = x.length, m = floor(n * part); for (let i = 0; i < m; i++) x[n - 1 - i] *= .5 - .5 * cos(PI * i / m); return x; }

/* ---------- things that are struck, and puffs of noise ---------- */
// something solid is struck: modes [[Hz, seconds until a third is left, loudness], ...]. touch = how long the two bodies touch, in seconds: short is hard and bright, long is soft and dull
export function strike(out, rate, at, modes, r, {touch = .0006, loud = 1, loose = .03} = {}) {
  const i0 = floor(at * rate); for (const [f0, tau0, a0] of modes) {
    const f = f0 * (1 + loose * (r() * 2 - 1)), tau = tau0 * between(r, .85, 1.15), x = 2 * f * touch, soft = abs(x - 1) < .02 ? PI / 4 : abs(cos(PI * x / 2) / (1 - x * x)), a = a0 * loud * between(r, .8, 1.2) * soft, w = TAU * f / rate, d = exp(-1 / (tau * rate)), c = 2 * d * cos(w), e = d * d, n = min(out.length - i0, ceil(tau * rate * 9));
    let y1 = 0, y2 = -a * sin(w) / d; for (let i = 0; i < n; i++) { const y = c * y1 - e * y2; if (i0 + i >= 0) out[i0 + i] += y; y2 = y1; y1 = y; }        // starts at zero: a sine that dies away
  } return out;
}
// rough things never touch just once: the first contact and a few smaller ones within a few thousandths of a second. This is what keeps wood and iron from sounding like a xylophone
export function knock(out, rate, at, modes, r, {touch = .0006, loud = 1, hits = 4, within = .004, loose = .06} = {}) { strike(out, rate, at, modes, r, {touch, loud, loose}); for (let i = 1; i < hits; i++) strike(out, rate, at + within * r() ** 1.5, modes, r, {touch: touch * between(r, .6, 1.3), loud: loud * between(r, .2, .6) * (r() < .5 ? -1 : 1), loose}); return out; }
// a puff of noise on a curve: rises within up seconds, then falls to a third every fall seconds
export function puff(rate, seconds, curve, up, fall, r, {hold = 0} = {}) { let n = 256; while (n < seconds * rate) n *= 2; const x = hiss(n, rate, curve, r)[0].subarray(0, ceil(seconds * rate)); times(x, i => { const t = i / rate; return t < up ? sin(PI / 2 * t / up) ** 2 : t < up + hold ? 1 : exp(-(t - up - hold) / fall); }); return close(x, .25); }
// a bubble closes in water: a small tone that rises while it dies
export function bubble(out, rate, at, f, tau, rise, loud) { const i0 = floor(at * rate), n = ceil(tau * rate * 6), N = out.length; let p = 0; for (let i = 0; i < n; i++) { const t = i / rate; p += TAU * f * (1 + rise * t / tau) / rate; out[(i0 + i) % N] += loud * sin(p) * exp(-t / tau) * min(1, t / .0004); } return out; }
// a throat: the harmonics of a wandering pitch, shaped by the mouth [[Hz, loudness, width in octaves], ...], hoarse where it trembles quickly
export function cry(r, rate, T, pitch, env, mouth, {rough = .3, tremble = 80, breath = .1, jitter = .012, top = 5200} = {}) {
  let N = 256; const n = ceil(T * rate); while (N < n) N *= 2; const x = new Float32Array(n), wob = drift(N, rate, 18, 95, r), am = drift(N, rate, 3, 30, r), say = f => { let a = 0; for (const [c, g, w] of mouth) a += g * exp(-((log2(f / c) / w) ** 2)); return a; }, K = floor(top / 80), P = new Float64Array(K + 1), A = new Float64Array(K + 1); let q = 0; for (let k = 1; k <= K; k++) P[k] = r() * TAU;
  for (let i = 0; i < n; i++) { const u = i / n, f = pitch(u) * (1 + jitter * wob[i]); if (i % 24 === 0) for (let k = 1; k <= K; k++) A[k] = k * f < top ? say(k * f) : 0; q += TAU * tremble * (1 + .12 * am[i]) / rate; let s = 0; for (let k = 1; k <= K && k * f < top; k++) { P[k] += TAU * k * f / rate; if (A[k] > 1e-3) s += A[k] * sin(P[k]); } x[i] = s * (1 - rough + rough * (.5 + .5 * sin(q)) * 2) * env(u); }
  if (breath) { const air = hiss(N, rate, f => f < top * 1.3 ? say(f) : 0, r)[0]; level(x); for (let i = 0; i < n; i++) x[i] += breath * air[i] * env(i / n) * (.6 + .4 * sin(q * i / n)); } return peak(x);
}
export const silence = (seconds, rate) => new Float32Array(ceil(seconds * rate));
