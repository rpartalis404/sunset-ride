// WHAT PEOPLE DO: every pose is a small function of time that fills in the targets of bones.js. A person = legs (stand, walk, jog, sit, crouch ...) + arms (swing, pockets, cup, leash, broom ...), so few functions make many people.
//   act(p, t)      p = {D, low, high, o (own shift in time), v (0..1, which variant), side (1: left handed), gaze, fl, fr, ...}; after it all joints of p stand in bones.js (M, O), ready for send()
// Nobody freezes: breath, weight that goes from leg to leg, eyes that wander. Whoever is free lifts a hand or nods when the rider comes by (p.greet, p.look, set by index.js).
import {J, D} from './body.js';
import {M, O, T, b, clamp, mix, ease, turn, turnOn, hang, put, half, spine, arm, hand, foot, settle, limbs} from './bones.js';
import {rnd} from '../shared/frame.js';
import {LIGHT} from '../shared/device.js';
import {FIRST as SMALL, LANTERN} from './gear.js';
const {abs, sin, cos, sqrt, max, min, atan2, floor, PI} = Math, TAU = PI * 2;
/** slow wandering between -1 and 1 */
export const drift = (t, o) => sin(t * .71 + o) * .6 + sin(t * 1.13 + o * 2.1) * .4;
/** eyes and heads do not swim, they jump and rest: a new value every `every` seconds */
const glance = (t, o, every) => { const x = t / every + o, k = floor(x), i = (o * 977 | 0) + k; return mix(rnd(i), rnd(i + 1), ease(0, .55 / every, x - k)) * 2 - 1; };
const pulse = (f, a, b, c, d) => ease(a, b, f) * (1 - ease(c, d, f)), frac = x => x - floor(x);

/* ---- head and chest follow what is interesting: p.look = 0..1, p.lookYaw = where the rider is, seen from the chest ---- */
function up(p, t) {
  const w = p.look, breath = sin(t * 1.55 + p.o * 7); b[T.cPitch] -= breath * .010; b[T.shL] += breath * .003 + p.hunch; b[T.shR] += breath * .003 + p.hunch;
  if (w > 0) { const y = clamp(p.lookYaw - b[T.cYaw], -1.35, 1.35), turnBy = y * w; b[T.cYaw] += turnBy * .22; b[T.hYaw] = mix(b[T.hYaw], b[T.cYaw] + y * .80, w); b[T.hPitch] = mix(b[T.hPitch], p.lookPitch, w); }
  b[T.hPitch] += p.nod * .30; spine(p);
}

/* ---- legs ---- */
function stand(p, t) {
  const d = p.D, S = d[D.size], k = p.o, w = drift(t * .33, k * 5) * p.easy, out = .13 + .1 * p.v, wide = (.082 + .035 * rnd(k * 97 | 0)) * S; b[0] = w * .036 * S + p.sway; b[2] = -.045 * S; b[3] = p.twist; b[4] = .02; b[5] = w * .055; b[6] = p.twist * 1.3 + w * .03; b[7] = .01 + p.stoop; b[8] = -w * .045; b[9] = b[6] + p.gaze + glance(t, k * 3.1, 4.6) * p.roam; b[10] = p.gazeUp + glance(t, k * 1.7, 3.8) * .07; b[11] = -w * .02 + glance(t, k * 2.3, 6.1) * .05;
  b[T.shL] = b[T.shR] = 0; b[T.kneeL] = b[T.kneeR] = .12; const st = (rnd(k * 131 | 0) - .5) * .10; let xl = 0, zl = 0, xr = 0, zr = 0, ul = 0, ur = 0; if (p.shy && p.sf) { const f = p.sf, c = cos(p.th), s = sin(p.th), ax = f[2] - f[0], az = f[3] - f[1], bx = f[4] - f[0], bz = f[5] - f[1]; xl = -c * ax - s * az; zl = s * ax - c * az; xr = -c * bx - s * bz; zr = s * bx - c * bz; ul = f[6]; ur = f[7]; b[5] += (xl + xr) * .10; }
  foot(1, wide + xl, p.fl + ul, .075 * S + st + zl, out, p.pl, p.pl); foot(-1, -wide + xr, p.fr + ur, .075 * S - st + zr, -out, p.pr, p.pr); settle(p, d[D.pelvis] - .006 * S - p.bent * S);
}
/* walking: p.track holds every footfall of a closed way (x, y, z, heading of the way there), p.q counts them. A foot stays exactly where it fell until the heel has risen and the toes let go */
const F = {step: 0, strike: 1, push: 2, lift: 3, lean: 4, sway: 5, hip: 6, chest: 7, arm: 8, bend: 9, low: 10, bounce: 11, stand: 12, lead: 13, dip: 14, kick: 15, apart: 16};
export const LIFT = F.lift;
export const GAIT = {   // cadence is steps a second; the rest: length of a step, toes up when it lands, heel up when it leaves, height of the swing, lean, sway, turn of hip and chest, swing of the arms, bend of the elbows, how far the knees stay bent, bounce, how long a foot stays down (in steps).
  // for a runner also: how far the body is ahead of its feet (in steps: he lands almost below himself), when he is lowest, how high the heel flies up behind, how far the free foot swings around the other leg
  brisk: {pace: 1.92, n: [.71, .33, .86, .052, .050, .016, .12, .13, .44, .42, .000, .004, 1.13]}, stroll: {pace: 1.58, n: [.58, .24, .68, .040, .020, .024, .09, .09, .24, .26, .002, .003, 1.17]}, old: {pace: 1.62, n: [.36, .07, .24, .022, .060, .024, .05, .05, .13, .52, .030, .000, 1.34]}, child: {pace: 2.45, n: [.46, .26, .72, .055, .040, .014, .13, .16, .50, .48, .004, .014, 1.14]},
  beach: {pace: 1.66, n: [.62, .16, .74, .047, .030, .024, .09, .08, .30, .30, .004, .004, 1.16]}, jog: {pace: 2.74, n: [.98, .07, .98, .050, .110, .012, .13, .20, .60, 1.62, .040, .032, .66, .22, .34, .24, .026]}, cart: {pace: 1.55, n: [.42, .10, .30, .024, .080, .018, .05, .03, 0, .5, .020, .000, 1.30]}, scoot: {pace: 2.05, n: [.56, .08, .42, .040, .13, .006, .05, .04, 0, .5, .135, .004, 1.08]},   // scoot: a child on its first bike, feet on the ground
};
const at3 = (tr, n, k) => ((k % n) + n) % n * 4;
/* stepping aside (aside.js): sh holds for the last and the next footfalls how far each of them lies beside the way (x, higher or lower, z, meters). Where a foot comes down is decided when the other one has just landed, so no planted foot ever moves. p.goal: meters along (nx, nz), p.brisk: how far one step goes; the foot that would have to cross the other goes less far */
function falls(p, j, N, o) { const h = p.sh, tr = p.track, i = (j & 7) * 4, a = at3(tr, N, j), x = tr[a] + o * p.nx, z = tr[a + 2] + o * p.nz; h[i] = o * p.nx; h[i + 1] = o ? clamp(p.ground(x, z) - tr[a + 1], -.35, .35) : 0; h[i + 2] = o * p.nz; h[i + 3] = o; }
function lay(p, k) {
  const N = p.track.length / 4, to = k + (p.gait.length > 13 ? 2 : 1); if (!p.goal && !p.shy) { p.laid = to; return; } const h = p.sh; if (p.laid > to || p.laid < k - 2) { for (let j = k - 2; j <= to; j++) falls(p, j, N, p.goal); p.laid = to; }
  while (p.laid < to) { const o = h[(p.laid & 7) * 4 + 3], j = ++p.laid, e = p.goal - o, right = e * (p.nx * cos(p.th) + p.nz * sin(p.th)) > 0, most = right === ((j & 1) === 1) ? p.brisk : p.brisk * .5; falls(p, j, N, o + clamp(e, -most, most)); }
  p.shy = p.goal !== 0; for (let j = k - 2; j <= to; j++) if (h[(j & 7) * 4 + 3]) p.shy = true; }
function step1(p, s, k, g, n, slope) {   // the foot that fell as number k, g steps ago
  const tr = p.track, N = tr.length / 4, S = p.D[D.size], a = at3(tr, N, k), stay = n[F.stand]; let x = tr[a], y = tr[a + 1], z = tr[a + 2], yaw = tr[a + 3], pitch = 0, toes = 0, out = 0; const hb = .165 * S, sh = p.shy ? p.sh : null; if (sh) { const i = (k & 7) * 4; x += sh[i]; y += sh[i + 1]; z += sh[i + 2]; }
  if (g < .17) { pitch = -n[F.strike] * (1 - g / .17); y += hb * sin(-pitch); toes = pitch; } else if (g < stay) { const e = ease(stay * .58, stay, g); pitch = n[F.push] * e * e; toes = 0; }
  else { const f = (g - stay) / (2 - stay), c = at3(tr, N, k + 2), e = f * f * (3 - 2 * f), last = ease(.55, 1, f), i = (k + 2 & 7) * 4; x = mix(x, tr[c] + (sh ? sh[i] : 0), e); y = mix(y, tr[c + 1] + (sh ? sh[i + 1] : 0), e); z = mix(z, tr[c + 2] + (sh ? sh[i + 2] : 0), e); let dy = tr[c + 3] - yaw; dy -= TAU * Math.round(dy / TAU); yaw += dy * e; pitch = n[F.push] * (1 - ease(0, .75, f)) * (1 + .5 * sin(f * PI)) - n[F.strike] * last; toes = min(pitch, n[F.push] * ease(0, .5, f) * (1 - ease(.4, .9, f)) * .8); if (n.length > 13) { const up = ease(0, .40, f) * (1 - ease(.36, .94, f)); y += n[F.kick] * S * up; pitch += .75 * up; toes += .75 * up; out = n[F.apart] * S * sin(PI * f); } y += (n[F.lift] * sin(PI * min(1, f * 1.1)) + max(0, sin(toes)) * .08) * S + hb * sin(n[F.strike]) * last; if (p.over) { const u = 1 - 2 * f; y += p.over[a >> 2] * (1 - u * u * u * u); } }
  // from the world into the walker's own space
  const dx = x - p.x, dz = z - p.z, c = cos(p.th), q = sin(p.th); let t = p.th - yaw; t -= TAU * Math.round(t / TAU); foot(s, -c * dx - q * dz + s * out, y - p.y, q * dx - c * dz, t, pitch + slope, toes + slope);
}
function walk(p, t) {
  const tr = p.track, N = tr.length / 4, d = p.D, S = d[D.size], n = p.gait, q = p.q, k = floor(q), f = q - k, h = q + (n[F.lead] ?? 0), i = floor(h), e = h - i, A = at3(tr, N, i - 1), B = at3(tr, N, i), C = at3(tr, N, i + 1), w0 = .5 * (1 - e) * (1 - e), w1 = .5 + e * (1 - e), w2 = .5 * e * e, ct = p.mid;
  // the body follows a smooth curve through the middle of the footfalls
  const ax = ct[A >> 1], az = ct[(A >> 1) + 1], bx = ct[B >> 1], bz = ct[(B >> 1) + 1], cx = ct[C >> 1], cz = ct[(C >> 1) + 1]; p.x = ax * w0 + bx * w1 + cx * w2; p.z = az * w0 + bz * w1 + cz * w2; p.y = tr[A + 1] * w0 + tr[B + 1] * w1 + tr[C + 1] * w2; let dx = (bx - ax) * (1 - e) + (cx - bx) * e, dz = (bz - az) * (1 - e) + (cz - bz) * e;
  if (p.sh) { lay(p, k); if (p.shy) { const h = p.sh, u = (i - 1 & 7) * 4, v = (i & 7) * 4, m = (i + 1 & 7) * 4; p.ox = h[u] * w0 + h[v] * w1 + h[m] * w2; p.oz = h[u + 2] * w0 + h[v + 2] * w1 + h[m + 2] * w2; p.x += p.ox; p.z += p.oz; p.y += h[u + 1] * w0 + h[v + 1] * w1 + h[m + 1] * w2; dx += (h[v] - h[u]) * (1 - e) + (h[m] - h[v]) * e; dz += (h[v + 2] - h[u + 2]) * (1 - e) + (h[m + 2] - h[v + 2]) * e; } else p.ox = p.oz = 0; } if (dx * dx + dz * dz > 1e-8) p.th = atan2(dx, -dz); const slope = -atan2((tr[B + 1] - tr[A + 1]) * (1 - e) + (tr[C + 1] - tr[B + 1]) * e, sqrt(dx * dx + dz * dz) + .05);
  const s = k & 1 ? -1 : 1; step1(p, s, k, f, n, slope); step1(p, -s, k - 1, f + 1, n, slope);
  const c = cos(PI * f) * s, m = sin(PI * f) * s; p.stride = c;   // 1 when the left foot has just come down in front; m: weight on the left
  b[0] = m * n[F.sway] * S; b[2] = -.01 * S + n[F.lean] * .12; b[3] = -c * n[F.hip]; b[4] = n[F.lean] * .5; b[5] = m * .045; b[6] = c * n[F.chest]; b[7] = n[F.lean] + p.stoop; b[8] = -m * .03; b[9] = p.gaze + glance(t, p.o * 3.1, 4.2) * p.roam * .7; b[10] = p.gazeUp + .04 + p.stoop * .3 + glance(t, p.o * 1.7, 3.4) * .06; b[11] = 0; b[T.shL] = b[T.shR] = 0; b[T.kneeL] = b[T.kneeR] = .05;
  settle(p, d[D.pelvis] - (.004 + n[F.low]) * S + n[F.bounce] * S * -cos(TAU * (f - (n[F.dip] ?? .12))));
}
const jog = walk;
/* somebody who walks, stops at the curb and goes on: p.halt 0..1 leads from the walk to standing on the same two spots */
const kept = new Float64Array(28);
function amble(p, t) { walk(p, t); const k = p.halt; if (k <= 0) return; for (let i = 0; i < 28; i++) kept[i] = b[i]; stand(p, t); for (let i = 0; i < 28; i++) b[i] = mix(kept[i], b[i], k); }
/* sitting: p.seat = height of what one sits on. v: 0 elbows on the knees, .3 upright with hands on the thighs, .6 leaning back on the hands, .85 one leg stretched out */
const lap = {y0: 0, y1: 0, z1: 0};   // height of hip and knee, and how far ahead the knee is
function sit(p, t) {
  const d = p.D, S = d[D.size], k = p.o, v = p.v, w = drift(t * .22, k * 5), fwd = p.high === 'knees' ? .52 : p.high === 'back' ? -.30 : p.high === 'drums' ? .10 : .10, y = p.seat + .108 * S, leg = d[D.thigh] + d[D.shin]; b[0] = 0; b[1] = y; b[2] = 0; b[3] = p.twist; b[4] = fwd < 0 ? fwd * .8 : -.10 + fwd * .55; b[5] = w * .02; b[6] = p.twist * 1.4 + w * .06; b[7] = fwd + .03 * drift(t * .3, k) + p.stoop; b[8] = w * .03; b[9] = b[6] + p.gaze + glance(t, k * 3.1, 4.4) * p.roam; b[10] = p.gazeUp + (fwd > .3 ? -.02 : 0) + glance(t, k * 1.7, 3.9) * .07; b[11] = glance(t, k * 2.3, 5.3) * .06; b[T.shL] = b[T.shR] = 0; b[T.kneeL] = b[T.kneeR] = p.high === 'knees' ? .34 : .16;
  const far = clamp(d[D.thigh] * .98 + max(0, d[D.shin] * .9 - y + d[D.ankle]) * .9, .25, leg * .93), l = v > .75 ? .28 : v > .5 ? .12 : 0, tap = p.tap ? max(0, sin(t * p.tap * TAU)) * .10 : 0; { const hy = y + d[D.hip] - d[D.pelvis], dz = far + .05 - d[D.ball], dy = d[D.ankle] + p.fl - hy, q = sqrt(dz * dz + dy * dy), a = clamp((d[D.thigh] * d[D.thigh] - d[D.shin] * d[D.shin] + q * q) / (2 * q), 0, d[D.thigh]), h = sqrt(max(0, d[D.thigh] * d[D.thigh] - a * a)); lap.y0 = hy; lap.y1 = hy + (dy * a + dz * h) / q; lap.z1 = (dz * a - dy * h) / q; } foot(1, .13 * S, p.fl, far + l + .05, .16, -l * .4, -l * .4); foot(-1, -.12 * S, p.fr, far - l * .5 + .03 * (v - .5), -.18, -tap, -tap);
}
/* down on the heels, close to the ground */
function crouch(p, t) {
  const d = p.D, S = d[D.size], k = p.o, w = drift(t * .4, k * 5), y = (d[D.ankle] + .30) * S / S * lerpChild(p); b[0] = w * .02; b[1] = y; b[2] = -.14 * S; b[3] = .12; b[4] = .30; b[5] = 0; b[6] = -.10 + w * .05; b[7] = .72; b[8] = 0; b[9] = -.05 + w * .08; b[10] = .75 + glance(t, k, 3.6) * .10; b[11] = w * .05; b[T.shL] = b[T.shR] = 0; b[T.kneeL] = b[T.kneeR] = .42; foot(1, .13 * S, p.fl, .16 * S, .30, .42, 0); foot(-1, -.12 * S, p.fr, .02 * S, -.26, .62, 0);
}
const lerpChild = p => p.D[D.size] / 1;
/* slow shadow boxing: the weight goes from one bent leg to the other, the hands draw clouds */
function taichi(p, t) {
  const d = p.D, S = d[D.size], a = t * .42 + p.o * .2, w = sin(a); b[0] = w * .15 * S; b[2] = 0; b[3] = sin(a - .5) * .30; b[4] = .02; b[5] = 0; b[6] = sin(a - .35) * .62; b[7] = .03; b[8] = 0; b[9] = sin(a - .1) * .75; b[10] = .08; b[11] = 0; b[T.shL] = b[T.shR] = -.01; b[T.kneeL] = b[T.kneeR] = .22; foot(1, .27 * S, p.fl, .07, .16); foot(-1, -.27 * S, p.fr, .07, -.16); settle(p, d[D.pelvis] - (.10 + .015 * cos(a * 2)) * S);
}
/* on a bike: p.crank = angle of the pedals, p.bike = [saddle height, reach to the bars, bar height, bar half width, crank height, crank z, saddle z] */
function ride(p, t) {
  const d = p.D, S = d[D.size], B = p.bike, a = p.crank; b[0] = sin(a) * .010; b[1] = B[0] + .105 * S; b[2] = B[6]; b[3] = 0; b[4] = .16; b[5] = sin(a) * .03; b[6] = p.twist * .4; b[7] = .20 + p.stoop; b[8] = 0; b[9] = p.gaze + glance(t, p.o * 3.1, 5) * p.roam; b[10] = .02; b[11] = 0; b[T.shL] = b[T.shR] = 0; b[T.kneeL] = b[T.kneeR] = .02;
  // waiting: the left foot goes from the pedal to the ground, p.foot 0..1
  const k = ease(0, 1, p.foot); b[0] = mix(b[0], .05, k); b[1] -= .02 * k; b[T.roll] = -.06 * k;
  for (let q = 0; q < 2; q++) { const s = q ? -1 : 1, y = B[4] + cos(a + q * PI) * .165 + .012, z = B[5] + sin(a + q * PI) * .165 + .02, up = .14 + .16 * sin(a + q * PI), g = q ? 0 : k; foot(s, s * mix(.115, .30, g), mix(y, p.fl, g) + sin(g * PI) * .06, mix(z, B[5] + .10, g), .15 * g, up * (1 - g), .10 * (1 - g)); }
}

/* ---- to music. p.beat = beats so far (the same for all: src/east/concert.js), p.late = so many beats behind or ahead, p.per = beats for one sway there and back, p.swing = how much of the body goes along (0..1.3) ---- */
const now = (p, t) => (p.beat ?? t * 1.72) * p.tempo + p.late;
/** on the spot: the weight goes from leg to leg, the knees give on every beat, the free heel comes up */
function groove(p, t) {
  const d = p.D, S = d[D.size], a = p.swing, k = p.o, B = now(p, t), x = B / p.per * TAU + k, w = sin(x) * .92 + sin(x * 3) * .08, dip = .5 + .5 * cos(B * TAU), wide = (.098 + .045 * rnd(k * 97 | 0)) * S, st = (rnd(k * 131 | 0) - .5) * .12, hl = max(0, -w - .1) * .46 * a, hr = max(0, w - .1) * .46 * a;
  b[0] = w * .052 * a * S; b[2] = -.035 * S; b[3] = p.twist + w * .11 * a; b[4] = .03; b[5] = w * .08 * a; b[6] = p.twist - w * .11 * a + .05 * drift(t * .4, k); b[7] = .03 + p.stoop + .04 * dip * a; b[8] = -w * .065 * a; b[9] = b[6] + p.gaze + glance(t, k * 3.1, 5.2) * p.roam; b[10] = p.gazeUp + .08 * dip * a + glance(t, k * 1.7, 4.1) * .05; b[11] = w * .08 * a;
  b[T.shL] = -w * .012 * a; b[T.shR] = w * .012 * a; b[T.kneeL] = b[T.kneeR] = .16; foot(1, wide, p.fl, .065 * S + st, .15, p.pl + hl, p.pl); foot(-1, -wide, p.fr, .065 * S - st, -.15, p.pr + hr, p.pr); settle(p, d[D.pelvis] - (.012 + .024 * dip * a) * S - p.bent * S);
}
/** with steps: on every beat one foot is lifted and set down again, so that somebody can wander around his place (p.x0, p.z0, p.wander meters) and turn (p.spin radians a beat) and no standing foot ever slides */
const at = {x: 0, z: 0, th: 0}, roams = (p, q) => { const o = p.o; at.x = p.x0 + p.wander * (.7 * sin(q * .23 + o) + .5 * sin(q * .11 + o * 3)); at.z = p.z0 + p.wander * (.7 * cos(q * .19 + o * 2) + .5 * sin(q * .13 + o)); at.th = p.th0 + p.spin * q + .45 * sin(q * .17 + o * 5); };
const sole = {x: 0, z: 0, th: 0}, stands2 = (p, n, s, wide) => { roams(p, n + 1.15); const c = cos(at.th), q = sin(at.th), u = s * wide * (1 + .35 * sin(n * 1.3 + p.o)), v = .03 + .05 * sin(n * .9 + p.o * 2); sole.x = at.x - c * u + q * v; sole.z = at.z - q * u - c * v; sole.th = at.th; };
function dance(p, t) {
  const d = p.D, S = d[D.size], a = p.swing, B = now(p, t) + p.o * 6.3, k = floor(B), f = B - k, even = (k & 1) === 0 ? 1 : -1, w = -sin(PI * f) * even, dip = .5 + .5 * cos(B * TAU), wide = .125 * S; roams(p, B); p.x = at.x; p.z = at.z; p.th = at.th; const c = cos(p.th), q = sin(p.th);
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, moves = s === even, n = moves ? k - 2 : k - 1; stands2(p, n, s, wide); let x = sole.x, z = sole.z, th = sole.th, y = 0, up = 0; if (moves) { const e = ease(.08, .62, f), h = sin(PI * min(1, f / .62)); stands2(p, k, s, wide); x = mix(x, sole.x, e); z = mix(z, sole.z, e); th = mix(th, sole.th, e); y = .055 * h * h * a * S; up = .55 * h * a; } const dx = x - p.x, dz = z - p.z; foot(s, -c * dx - q * dz, y, q * dx - c * dz, p.th - th + s * .14, up, up * .5); }
  b[0] = w * .055 * a * S; b[2] = -.03 * S; b[3] = w * .20 * a; b[4] = .03; b[5] = w * .09 * a; b[6] = -w * .17 * a + .12 * sin(B * .39 + p.o); b[7] = .02 + .05 * dip * a; b[8] = -w * .09 * a; b[9] = b[6] + p.gaze + .25 * sin(B * .31 + p.o * 2); b[10] = p.gazeUp - .06 + .08 * dip * a + .10 * sin(B * .21 + p.o * 4); b[11] = w * .10 * a + .06 * sin(B * .27 + p.o); b[T.shL] = -w * .016 * a; b[T.shR] = w * .016 * a; b[T.kneeL] = b[T.kneeR] = .18; settle(p, d[D.pelvis] - (.014 + .026 * dip * a) * S);
}
/** on a blanket, the legs crossed */
function mat(p, t) {
  const d = p.D, S = d[D.size], a = p.swing, k = p.o, B = now(p, t), w = sin(B / p.per * TAU + k), dip = .5 + .5 * cos(B * TAU), fwd = .06 + .10 * p.v; b[0] = w * .012 * a; b[1] = p.seat + .105 * S; b[2] = 0; b[3] = p.twist; b[4] = -.12 + fwd * .5; b[5] = w * .03 * a; b[6] = p.twist * 1.4 + w * .07 * a; b[7] = fwd + p.stoop + .03 * dip * a; b[8] = w * .07 * a; b[9] = b[6] + p.gaze + glance(t, k * 3.1, 4.6) * p.roam; b[10] = p.gazeUp - .05 + .06 * dip * a + glance(t, k * 1.7, 3.9) * .07; b[11] = w * .05 * a; b[T.shL] = b[T.shR] = 0; b[T.kneeL] = b[T.kneeR] = 2.35;
  foot(1, -.12 * S, p.fl + .012, .26 * S, -1.2, .10, 0); foot(-1, .13 * S, p.fr + .02, .20 * S, 1.2, .10, 0);
}
/** a child on somebody's shoulders: its seat is the neck of p.mate (index.js: neck). HIGH is .60 above the feet it does not stand on */
export const PERCH = .60;
function perch(p, t) {
  const S = p.D[D.size], a = p.swing, B = now(p, t), w = sin(B / p.per * TAU + p.o), dip = .5 + .5 * cos(B * TAU); b[0] = 0; b[1] = PERCH; b[2] = -.02; b[3] = 0; b[4] = .05; b[5] = -w * .04 * a; b[6] = w * .10 * a; b[7] = .10 + .05 * dip * a; b[8] = -w * .08 * a; b[9] = b[6] + p.gaze + glance(t, p.o * 3.1, 4.6) * p.roam; b[10] = p.gazeUp + .05 + .06 * dip * a; b[11] = w * .07 * a; b[T.shL] = b[T.shR] = 0; b[T.kneeL] = b[T.kneeR] = .25;
  foot(1, .105, PERCH - .40 * S, .225 * S, .1, .35, .2); foot(-1, -.105, PERCH - .40 * S, .225 * S, -.1, .35, .2);
}
/** on roller skates: one foot carries and glides, the other one pushes out to the side and comes back. p.lean = into the curve, p.push = beats for one push there and back */
function skate(p, t) {
  const d = p.D, S = d[D.size], a = p.swing, B = now(p, t), w = sin(B / p.per * TAU + p.o), l = max(0, -w), r = max(0, w), dip = .5 + .5 * cos(B * TAU), one = (s, k) => foot(s, s * (.085 + .27 * k * k) * S, .045 * sin(PI * min(1, k * 1.05)) * (k < .98 ? 1 : 0) * .5, (.06 - .24 * k) * S, s * (.10 + .45 * k) + p.toe, .10 * k, 0);
  b[0] = w * .075 * S; b[2] = -.07 * S; b[3] = -w * .16 * a; b[4] = .14; b[5] = w * .05; b[6] = w * .20 * a + p.twist; b[7] = .12 + .05 * dip * a + p.stoop; b[8] = -w * .08 * a; b[9] = b[6] + p.gaze + .15 * sin(B * .23 + p.o); b[10] = -.03 + .06 * dip * a; b[11] = w * .06 * a; b[T.shL] = b[T.shR] = 0; b[T.kneeL] = b[T.kneeR] = .10; one(1, l); one(-1, r); settle(p, d[D.pelvis] - (.055 + .03 * dip * a) * S); b[T.roll] += p.lean;
}

/* ---- arms ---- */
const onFoot = p => p.low === 'walk' || p.low === 'amble';
const free = (p, s, t, more = 0) => arm(p, s, .04 + .03 * drift(t * .5, p.o + s), p.hang + more, .22 + .04 * drift(t * .4, p.o * 2 + s), .5);
const HIGH = {
  easy(p, t) { free(p, 1, t); free(p, -1, t); },
  swing(p, t) { if (p.low !== 'walk' && p.low !== 'jog') return HIGH.easy(p, t); const n = p.gait, a = n[F.arm] * p.stride, e = n[F.bend]; arm(p, 1, -a + .04, p.hang, e + max(0, -a) * .5, .35); arm(p, -1, a + .04, p.hang, e + max(0, a) * .5, .35); },
  // hands in the pockets of a jacket
  pockets(p, t) { const g = p.fat, S = p.D[D.size]; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; hand(p, s, J.belly, s * .162 * g * S, -.030 * S + p.stride * s * -.008, .118 * g * S, -s * .55, 0, .85, .25, 0, 0); } },
  // both hands in the one pocket on the belly of a hoodie
  belly(p, t) { const g = p.fat, S = p.D[D.size]; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; hand(p, s, J.belly, s * .115 * g * S, -.005 * S, .150 * g * S, -s * .45, .25, .85, 0, 0, s * .5); } },
  crossed(p, t) { const S = p.D[D.size], g = p.fat; hand(p, 1, J.chest, -.085 * S, .070 * S, (.150 * g + .030) * S, -.25, .85, .45, -.75, 0, 0); hand(p, -1, J.chest, .070 * S, .030 * S, (.150 * g + .012) * S, .25, .85, .45, -.75, 0, 0); },
  hips(p, t) { const S = p.D[D.size], g = p.fat; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; hand(p, s, J.pelvis, s * .185 * g * S, .035 * S, .02 * S, -s * .75, .1, .65, -.5, s * .9, 0); } },
  // a cup: held before the chest, now and then a sip. The other hand talks or rests
  cup(p, t) {
    const S = p.D[D.size], s = p.side; cupHand(p, s, onFoot(p) ? 0 : sipping(p, t, 7.5, 4), S);
    if (p.talks) { const on = ease(-.1, .5, sin(t * .37 + p.o * 9)); arm(p, -s, .30 + .30 * on * drift(t * 2.6, p.o), .16 + p.hang * .5, .7 + on * (.7 + .35 * drift(t * 3.1, p.o * 2)), .55 - .5 * on, 0, -s * on * .6); } else pocket(p, -s, S);
  },
  talk(p, t) { const on = ease(-.2, .4, sin(t * .41 + p.o * 9)); for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; arm(p, s, .18 + .22 * on * (1 + drift(t * 2.4, p.o + q)), p.hang, .55 + on * (.75 + .35 * drift(t * 2.9, p.o * 2 + q)), .45 - .2 * on, 0, -s * on * .5); } },
  leash(p, t) { const S = p.D[D.size], s = p.side; hand(p, s, J.chest, s * (.20 + p.hang * .3) * S, -.17 * S, .20 * S, -s * .3, .5, .8, .1, 0, 0); propAt(J.A, s > 0 ? T.armL : T.armR, 0, -.145, .02, 0, 0, 0); if (onFoot(p)) { const n = p.gait, a = n[F.arm] * p.stride * -s; arm(p, -s, -a + .04, p.hang, n[F.bend] + max(0, -a) * .5, .35); } else pocket(p, -s, S); },
  // a child's hand in mine, or mine in a grown-up's: p.hold = height of the hands over the ground
  lead(p, t) { const s = p.side; clasp(p, s); if (onFoot(p)) { const n = p.gait, a = n[F.arm] * p.stride * -s; arm(p, -s, -a + .04, p.hang, n[F.bend], .35); } else free(p, -s, t); },
  // a surfboard under the arm, on its edge: the upper rail in the armpit, the arm outside, the hand around the lower rail
  board(p, t) { const S = p.D[D.size], s = p.side, sw = onFoot(p) ? p.stride * .02 : 0, g = p.fat; hand(p, s, J.belly, s * (.26 * g + .055) * S, -.17 * S, (.05 + sw) * S, -s * .55, .1, .8, .1, 0, s * .55); prop(J.A, J.belly, s * (.20 * g + .025) * S, -.030 * S, (.10 + sw) * S, 0, -.03 + sw, s * .10); const n = p.gait; if (onFoot(p)) { const a = n[F.arm] * p.stride * -s; arm(p, -s, -a + .04, p.hang, n[F.bend] + max(0, -a) * .5, .35); } else free(p, -s, t); },
  // the long one on the head, one hand up on each side
  boardUp(p, t) { const S = p.D[D.size], y = p.D[D.eye] - p.D[D.head] + .155; prop(J.A, J.head, 0, y, .02, 0, -.05 + .012 * sin(t * 3.2), PI / 2); for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; hand(p, s, J.head, s * .27, y - .035, .06, -s * .2, .9, -.1, 0, 0, 0); } },
  bag(p, t) { const S = p.D[D.size], s = p.side; HIGH.swing(p, t); const sw = p.stride * .05; hand(p, s, J.chest, s * (.215 + p.hang * .25) * S, -.42 * S, (.03 - s * sw) * S, -s * .2, .1, 1); propAt(J.A, s > 0 ? T.armL : T.armR, 0, -.10, 0, 0, -p.stride * .06, 0); },
  // pushing a cart: both hands on its bar
  cart(p, t) { const S = p.D[D.size]; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; hand(p, s, -1, s * .165, .93, .36 * S, -s * .35, .5, .8, .15, s * 1.3, 0); } prop(J.A, -1, 0, 0, .40 * S, 0, p.lean, 0); prop(J.B, -1, 0, .055, .40 * S + .06, 0, p.roll, 0); prop(J.C, -1, 0, .055, .40 * S + .40, 0, p.roll, 0); },
  broom(p, t) {   // two hands on the stick, pulling sand toward the street in short strokes
    const S = p.D[D.size], f = frac(t / 1.9 + p.o), pull = f < .55 ? ease(0, .55, f) : 1 - ease(.55, 1, f), lift = f > .55 ? sin((f - .55) / .45 * PI) * .09 : 0, bx = mix(-.42, .34, pull), bz = mix(.66, .56, pull); stick(p, bx, p.fr + lift + .02, bz, mix(-.02, .14, pull), 1.24 * S, .20, .50, .10, S);
  },
  lean(p, t) { const S = p.D[D.size], w = drift(t * .3, p.o) * .015; stick(p, .02 + w, p.fr + .02, .40, .03 + w, 1.16 * S, .26, .02, .055, S); },
  // watering: one hand aims, the other holds the hose at the hip
  hose(p, t) { const S = p.D[D.size], a = drift(t * .6, p.o) * .30, s = p.side; hand(p, s, J.chest, s * .12 + a * .16, -.12 * S, .33 * S, -s * .3, .6, .7, .05, 0, 0); hand(p, -s, J.belly, -s * .23 * S, -.10 * S, .08 * S, s * .4, .2, .9); propAt(J.A, s > 0 ? T.armL : T.armR, a * 1.2, -.02, .10, a, .10 + .06 * drift(t * .9, p.o + 3), 0); propAt(J.B, s > 0 ? T.armR : T.armL, 0, -.06, .0, 0, 0, 0); prop(J.C, -1, p.reel[0], p.reel[1], p.reel[2], 0, 0, 0); },
  // drawing on the ground with the right hand, the left on the knee
  chalk(p, t) { const S = p.D[D.size], a = t * 1.9 + p.o, on = ease(-.5, -.1, sin(t * .23 + p.o)), x = -.16 + .15 * sin(a * .6) * on, z = .46 + .07 * sin(a * 1.7) * on; hand(p, -1, -1, x * S, .115 * S + p.fr + (1 - on) * .10, z * S, .3, .7, .4, -.35, 0, 0); hand(p, 1, -1, .20 * S, .43 * S, .30 * S, -.4, .6, .6, .4, .6, 0); propAt(J.A, T.armR, .015, -.105, .03, 0, .5, 0); },
  knees(p, t) { const S = p.D[D.size], w = .015 * drift(t * .5, p.o); for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; hand(p, s, -1, s * .035 * S, b[1] + (.09 + (q ? .02 : 0)) * S + w, p.D[D.thigh] * .92 + .10 * S, -s * .5, .75, .3, .1, 0, -s * .35); } },
  thighs(p, t) { const S = p.D[D.size]; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; const f = .50 + .06 * s * p.v; hand(p, s, -1, s * .148 * S, mix(lap.y0, lap.y1, f) + .102 * S, lap.z1 * f, -s * .4, .5, .75, .16, s * 1.2, 0); } },
  back(p, t) { const S = p.D[D.size]; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; hand(p, s, -1, s * .25 * S, p.seat + .06, -.27 * S, s * -.1, -.1, 1, -1.2, 0, 0); } },
  hug(p, t) { const S = p.D[D.size]; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; hand(p, s, -1, -s * .03 * S, b[1] + .10 * S, p.D[D.thigh] * .95 + .16 * S, -s * .3, .7, .5, .1, 0, 0); } },
  sitCup(p, t) { const S = p.D[D.size], s = p.side; cupHand(p, s, sipping(p, t, 8, 4), S); hand(p, -s, -1, -s * .148 * S, mix(lap.y0, lap.y1, .5) + .102 * S, lap.z1 * .5, s * .4, .5, .75, .16, -s * 1.2, 0); if (p.flask) prop(J.B, -1, p.flask, p.seat + .131, -.04, .4, 0, 0); },   /* a steel bottle on the bench beside him */
  // the ball: three bounces, a look, the throw, and it comes back. p.hoop = where the ring is, seen from the child
  hoop(p, t) {
    const S = p.D[D.size], f = frac(t / 7 + p.o) * 7, h = p.hoop, r = J.B * 3; let bx, by, bz, hx = .13, hy = .72 * S, hz = .32, up2 = 0;
    if (f < 2.4) { const g = frac(f / .8); bx = -.22; bz = .34; by = mix(.12, .72 * S, (2 * g - 1) * (2 * g - 1)); hx = -.22; hy = max(by + .10, .62 * S) + .02; hz = .28; } else if (f < 3.7) { const e = ease(2.4, 3.1, f) * (1 - .35 * ease(3.1, 3.35, f)) + .35 * ease(3.4, 3.7, f); up2 = e; bx = mix(-.22, -.02, min(1, e * 2)); by = mix(.72, 1.42, e) * S; bz = mix(.34, .26, e); hx = bx; hy = by; hz = bz; }
    else { const g = f - 3.7; if (g < 1.05) { const e = g / 1.05; bx = mix(-.02, h[0], e); bz = mix(.30, h[2], e); by = 1.50 * S + (h[1] + .05 - 1.50 * S) * e + 4.905 * 1.05 * 1.05 * (e - e * e); } else { const g2 = g - 1.05, e = min(1, g2 / 1.7), fall = h[1] - 4.905 * g2 * g2, u = g2 - .72; bx = mix(h[0], -.22, e); bz = mix(h[2] - .1, .34, e); by = g2 < .72 ? max(.12, fall) : .12 + max(0, 3.6 * u - 4.905 * u * u); if (u > .73) by = .12 + max(0, 3.55 * (u - .73) - 4.905 * (u - .73) * (u - .73)); } up2 = 1 - ease(3.9, 4.6, f); hx = .10; hy = mix(.80, 1.45, up2) * S; hz = .30; }
    prop(J.B, -1, bx, by, bz, 0, t * 3, 0); if (f < 2.4) { hand(p, -1, -1, hx, hy, hz, .2, .6, .7, -.3, -1.3, 0); free(p, 1, t, .2); } else { hand(p, 1, -1, hx + .10, hy, hz, -.3, .6, .6, -.3, 0, 0); hand(p, -1, -1, hx - .10, hy, hz, .3, .6, .6, -.3, 0, 0); } p.busy = 1;
  },
  guitar(p, t) { strings(p, t, .20, .33, .30); }, bass(p, t) { strings(p, t, .12, .46, .24); },
  drums(p, t) {   // hat with the right, snare with the left on two and four: p.beat = beats so far. Below zero she counts in, stick on stick; p.still 1: the hands lie on her knees
    const S = p.D[D.size], k = p.beat ?? t * 1.9, e = frac(k * 2), s = frac(k / 2 + .25), h1 = hit(e), h2 = hit(s), h = hit(frac(k)), c = k < 0 ? ease(0, .4, -k) : 0, r = p.still;
    stickHand(p, -1, among(.20, -.05, -.17, c, r), among(.86 + .10 * h1, 1.10, .64, c, r), among(.52, .40, .33, c, r), S, J.A, among(.15 - .55 * h1, -.62, .22, c, r)); stickHand(p, 1, among(.10, .06 + .05 * h, .17, c, r), among(.74 + .20 * h2, 1.10 + .10 * h, .64, c, r), among(.40, .40, .33, c, r), S, J.B, among(.20 - .9 * h2, -.62 - .35 * h, .22, c, r)); p.busy = 1;
  },
  keys(p, t) { const S = p.D[D.size], k = p.beat ?? t * 1.9, on = 1 - p.still; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1, d = drift(k * (.6 + q * .5), q * 3 + p.o); hand(p, s, -1, s * .20 + d * .10 * on, .80 + .018 * sin(k * TAU * (q ? 1 : .5)) * on, .42, -s * .2, .6, .7, .15, s * 1.4, 0); } p.busy = 1; },
  // a fiddle with two strings stands on the left thigh, the bow goes across it: p.bow = how far it has moved (moments.js), else by itself
  fiddle(p, t) { const S = p.D[D.size], w = sin(p.beat ?? t * 1.1 + p.o), x = .10 * S, y = b[1] + .085 * S, z = p.D[D.thigh] * .50, v = .010 * sin(t * 5.3); prop(J.A, -1, x, y, z, -.12, -.10, -.05); prop(J.B, -1, x + .02 + .17 * w, y + .150, z + .085, PI / 2 - .10, 0, .05); hand(p, 1, -1, x + .045, y + .52 + v, z - .015, -.35, .55, .75, -.25, -.5, 0); hand(p, -1, -1, x + .02 + .17 * w - .37, y + .150, z + .055, .3, .5, .8, .15, -1.0, 0); p.busy = 1; },
  clouds(p, t) { const S = p.D[D.size], a = t * .42 + p.o * .2; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1, u = a * 1 + q * PI, x = cos(u) * .26 + s * .06, y = .17 + sin(u) * .20; hand(p, s, J.chest, x * S, y * S, (.36 + .05 * sin(u)) * S, -s * .35, .75, .5, -.35 + .3 * sin(u), s * (.6 + .5 * cos(u)), 0); } p.busy = 1; },
  // a steel boule leaves the right hand: p.tt = seconds since the swing began (moments.js), below zero he only holds it. It is let go at BOULE.go
  throws(p, t) { const f = p.tt < 0 ? 0 : p.tt, back = ease(0, .62, f) * (1 - ease(.66, .92, f)), go = ease(.66, .94, f) * (1 - ease(1.5, 2.5, f)); arm(p, -1, .10 - .95 * back + 1.70 * go, p.hang + .06, .16 + .18 * back + .15 * go, .3); if (back + go < .1) pocket(p, 1, p.D[D.size]); else free(p, 1, t, .22 * (back + go)); propAt(J.A, T.armR, 0, -.155, .02 + .05 * go, 0, 0, 0); p.busy = 1; },
  // a disc thrown backhand: across the body to the other side, then the whole back opens. p.tt as above, let go at DISC.go. The disc itself is joint A until then. p.left: with the left hand, everything mirrored
  drive(p, t) {
    const S = p.D[D.size], m = p.left ? -1 : 1, f = p.tt, back = ease(.05, .85, f) * (1 - ease(.95, 1.16, f)), go = ease(.95, 1.18, f) * (1 - ease(1.7, 3.0, f)), rest = 1 - min(1, back + go), idle = .02 * sin(t * 2.1 + p.o); const x = -.17 * rest + .44 * back - .66 * go, y = (-.13 + idle) * rest + .02 * back + .11 * go, z = .27 * rest + .24 * back + .20 * go; hand(p, -m, J.chest, m * x * S, y * S, z * S, m * (.25 + .4 * go), .75, .55 - .3 * back, -.1, m * (.35 * rest - .5 * back), m * (.5 * back - .5 * go)); arm(p, m, .15 + .30 * go - .45 * back, p.hang + .12 + .30 * go, .5 + .3 * rest, .4);
    const k = p.left ? T.armL : T.armR, X = b[k], Y = b[k + 1], Z = b[k + 2]; put(J.A, X + m * (.06 * rest + .11 * back - .10 * go) * S, Y - .035, Z + (.12 * rest + .05 * back + .06 * go) * S); turn(J.A, 0, .10 * rest, m * (-.18 * back + .25 * go)); p.busy = 1;
  },
  cap(p, t) { free(p, 1, t); pocket(p, -1, p.D[D.size]); },
  // the box with two levers before the belly, both thumbs on it
  remote(p, t) { const S = p.D[D.size], w = .006 * sin(t * 1.7 + p.o); prop(J.A, J.belly, 0, .115 * S, (.215 * p.fat + .10) * S, w * 3, -.42, 0); for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; hand(p, s, J.belly, s * .118 * S, (.100 + s * w) * S, (.215 * p.fat + .035) * S, -s * .35, .55, .8, .25, s * .9, s * .2); } p.busy = 1; },
  // field glasses: up at the eyes for a while, then down before the chest
  glasses(p, t) {
    const S = p.D[D.size], k = looks(p, t), ey = p.D[D.eye] - p.D[D.head]; prop(J.A, J.chest, 0, -.02 * S, .255 * S, 0, .95, 0); const o = J.A * 3, x = O[o], y = O[o + 1], z = O[o + 2]; if (k > .001) { prop(J.A, J.head, 0, ey + .004, .158, 0, .95 * (1 - ease(.35, 1, k)), 0); const bow = sin(k * PI) * .05; O[o] = mix(x, O[o], k); O[o + 1] = mix(y, O[o + 1], k); O[o + 2] = mix(z, O[o + 2], k) + bow; }
    const m = J.A * 9; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1, u = s * .072, v = -.055, w = -.012; hand(p, s, -1, O[o] + M[m] * u + M[m + 3] * v + M[m + 6] * w, O[o + 1] + M[m + 1] * u + M[m + 4] * v + M[m + 7] * w, O[o + 2] + M[m + 2] * u + M[m + 5] * v + M[m + 8] * w, -s * .55, .75, .35, -.25, s * .3, 0); } p.busy = 1;
  },
  // a book on the lap; now and then a page is turned
  read(p, t) {
    const S = p.D[D.size], f = frac(t / 13 + p.o) * 13, turns = ease(0, 1.1, f - 1), y = b[1] + .245 * S + .004 * sin(t * 1.4), z = p.D[D.thigh] * .60 + .02; prop(J.A, -1, 0, y, z, 0, -.62, 0); const m = J.A * 9, at = (u, v, w, q) => O[J.A * 3 + q] + M[m + q] * u + M[m + 3 + q] * v + M[m + 6 + q] * w; put(J.B, at(0, .004, 0, 0), at(0, .004, 0, 1), at(0, .004, 0, 2)); turn(J.B, 0, -.62, 0); turnOn(J.B, J.A, 0, 0, PI * .90 * (1 - turns) + .30 * turns); if (f < .5 || f > 3) turnOn(J.B, J.A, 0, 0, .29);
    const r = f > .3 && f < 2.6 ? ease(.3, .9, f) * (1 - ease(2.1, 2.6, f)) : 0, a = PI * (1 - turns); hand(p, 1, -1, at(.150, -.020, -.055, 0), at(.150, -.020, -.055, 1), at(.150, -.020, -.055, 2), -.45, .55, .7, .1, .9, 0); hand(p, -1, -1, mix(at(-.150, -.020, -.055, 0), at(.12 * cos(a), .03 + .09 * sin(a), -.03, 0), r), mix(at(-.150, -.020, -.055, 1), at(.12 * cos(a), .03 + .09 * sin(a), -.03, 1), r), mix(at(-.150, -.020, -.055, 2), at(.12 * cos(a), .03 + .09 * sin(a), -.03, 2), r), .45, .55, .7, .1, -.9, 0); p.busy = 1;
  },
  // a pad on the left arm, the pencil in the right hand: a few quick strokes, then a look at the thing itself, once in a while along the raised pencil
  sketch(p, t) {
    const S = p.D[D.size], sits = p.low === 'sit', f = frac(t / 9 + p.o) * 9, eyes = up2(p, t), far = ease(6.2, 6.9, f) * (1 - ease(8.2, 8.9, f)), x = .075 * S, y = sits ? b[1] + .27 * S : O[J.chest * 3 + 1] - .13 * S, z = sits ? p.D[D.thigh] * .62 : .31 * S; prop(J.A, -1, x, y, z, .22, -.62, .10); const m = J.A * 9, at = (u, v, w, q) => O[J.A * 3 + q] + M[m + q] * u + M[m + 3 + q] * v + M[m + 6 + q] * w, on = 1 - eyes, u = -.03 + .05 * sin(t * 1.3 + p.o) + .018 * sin(t * 9) * on, w = .01 + .05 * sin(t * .83) + .014 * sin(t * 11.3) * on, v = .012 + .03 * eyes;
    hand(p, 1, -1, at(.02, -.045, -.10, 0), at(.02, -.045, -.10, 1), at(.02, -.045, -.10, 2), -.5, .55, .6, .1, 1.3, 0); const px = mix(at(u, v, w, 0), -.10 * S, far), py = mix(at(u, v, w, 1), O[J.head * 3 + 1] + .05 * S, far), pz = mix(at(u, v, w, 2), .56 * S, far); put(J.B, px, py, pz); turn(J.B, .5 - .5 * far, -.2 + .75 * far, -.25 * (1 - far)); hand(p, -1, -1, px - .045, py + mix(.045, -.085, far), pz - mix(.085, .035, far), .4, .7, .5, -.15, -.3, 0); p.busy = 1;
  },
  // a lantern of paper on a stick before the walker: it hangs straight and swings with the steps
  lantern(p, t) {
    const S = p.D[D.size], s = p.side, walks = onFoot(p), n = p.gait, k = min(1, p.lift), sw = walks ? p.stride * .10 : 0; hand(p, s, J.chest, s * (.19 + p.hang * .25 + .07 * max(0, p.out)) * S, (-.16 + .16 * k) * S, (.27 + .02 * k - .05 * max(0, p.out)) * S, -s * .3, .6, .7, -.1, 0, 0); const q = s > 0 ? T.armL : T.armR, tip = -.42 - .30 * p.lift + .02 * sin(t * 1.9 + p.o), yaw = s * p.out, L = p.long, x = b[q], y = b[q + 1] - .055, z = b[q + 2] + .045; put(J.A, x, y, z); turn(J.A, yaw, tip, 0); put(J.B, x + sin(yaw) * cos(tip) * L, y - sin(tip) * L, z + cos(yaw) * cos(tip) * L); turn(J.B, t * .2 + p.o, sw + .06 * sin(t * 2.3 + p.o * 3), .09 * sin(t * 1.7 + p.o * 5) + sw * .4);
    if (p.holds2) clasp(p, -s); else if (walks) { const a = n[F.arm] * p.stride * -s; arm(p, -s, -a + .04, p.hang, n[F.bend] + max(0, -a) * .5, .35); } else pocket(p, -s, S);
  },
  // the first bike: a child between two wheels, its feet do the rest
  firstBike(p, t) { const S = p.D[D.size] / .70, z = .125 * S, steer = .05 * sin(t * 1.1 + p.o) + p.stride * .03; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; hand(p, s, -1, s * .150, SMALL.bar[0] + .035, z + SMALL.bar[1] - .035 - s * steer * .15, -s * .5, .6, .65, .2, s * 1.2, 0); } prop(J.A, -1, 0, 0, z, 0, 0, p.stride * .02); prop(J.C, -1, 0, SMALL.r, z + SMALL.front, 0, p.roll, p.stride * .02); prop(J.D, -1, 0, SMALL.r, z + SMALL.back, 0, p.roll, p.stride * .02); p.busy = 1; },
  // at the back of the van: a jug tipped over the feet, then over the head
  rinse(p, t) { const S = p.D[D.size], f = frac(t / 11 + p.o) * 11, hi = pulse(f, 4.2, 5.4, 8.2, 9.4), y = p.D[D.eye] - p.D[D.head]; hand(p, -1, hi > .5 ? J.head : J.chest, hi > .5 ? -.12 : -.10, hi > .5 ? y + .26 : -.02, hi > .5 ? .10 : .34, .3, .8, .4, 0, 0, 0); if (hi > .5) hand(p, 1, J.head, .10, y + .10, .06, -.3, .8, .3); else free(p, 1, t, .1); prop2(J.A, T.armR, 0, -.09, .02, 0, 1.0 + .5 * sin(t * .8), 0); p.busy = 1; },
  bars(p, t) { const B = p.bike; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1; hand(p, s, -1, s * B[3], B[2] + .03, B[1] - .02, -s * .45, .45, .75, .2, s * 1.25, 0); } p.busy = 1; },
  // one hand on the bar, the other holds a strap out behind
  strap(p, t) { const B = p.bike, S = p.D[D.size]; hand(p, 1, -1, B[3], B[2] + .03, B[1] - .02, -.45, .45, .75, .2, 1.25, 0); const e = p.end; hand(p, -1, -1, -.34 + .10 * (e[0] + .3), B[0] + .20 + .10 * (e[1] - .9), B[6] - .30, .2, -.1, 1, -.5, 0, 0); propAt(J.A, T.armR, 0, -.150, -.02, 0, 0, 0); prop(J.B, -1, e[0], e[1], e[2], 0, 0, 0); p.busy = 1; },
  // both hands somewhere for good: p.hands = [left x y z, right x y z] beside the person
  holds(p, t) { const h = p.hands, w = .008 * drift(t * .5, p.o); for (let q = 0; q < 2; q++) { const s = q ? -1 : 1, k = q * 3; hand(p, s, -1, h[k], h[k + 1] + w, h[k + 2], -s * .3, .4, .8, .1, 0, 0); } p.busy = p.side > 0 ? 0 : 1; },
  /* both arms up in the air, they sway like grass */
  up(p, t) { const S = p.D[D.size], B = now(p, t), x = B / p.per * TAU + p.o, w = sin(x), H = J.head * 3, c = cos(b[T.cYaw]), n = sin(b[T.cYaw]); for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, u = (s * (.17 + .07 * sin(x * .5 + s + p.o)) + .15 * w * p.swing) * S, y = (.285 + .055 * sin(x + s * .8)) * S, v = (.05 + .05 * sin(x * .5 + s * 2)) * S; hand(p, s, -1, O[H] + c * u + n * v, O[H + 1] + y, O[H + 2] - n * u + c * v, -c * s * .7 + n * .4, .45, n * s * .7 + c * .4, .30 * w * p.swing, 0, .2 * sin(x + s)); b[i ? T.palmR : T.palmL] = .8; b[i ? T.yawR : T.yawL] = s * .3; } },
  /* arms out to the sides, they go up and down like slow wings */
  float(p, t) { const S = p.D[D.size], B = now(p, t), x = B / p.per * TAU + p.o; for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, e = sin(x + s * .9), g = sin(x - .7 + s * .9); hand(p, s, J.chest, s * (.455 - .04 * e * e) * S, (.165 + .15 * e * p.swing + p.lift * .15) * S, (.15 + .05 * sin(x * .5 + p.o)) * S, -s * .15, .75, .55, .12 - .42 * g * p.swing, s * .5, 0); } },
  /* claps on two and four; p.v over one half: above the head */
  claps(p, t) { const S = p.D[D.size], B = now(p, t), c = abs(frac((B - 1) / 2) * 2 - 1), k = min(1, (1 - c) * 2.6), e = k * k * (3 - 2 * k), H = J.head * 3, high = p.v > .5; for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, u = s * (.030 + .13 * e) * S; if (high) hand(p, s, -1, O[H] + u, O[H + 1] + (.27 - .03 * e) * S, O[H + 2] + .10 * S, -s * .7, .45, .5, -.1, 0, 0); else hand(p, s, J.chest, u, (.065 - .02 * e) * S, .31 * S, -s * .35, .85, .3, -.3, 0, 0); } },
  /* one arm up, it goes with the beat; the other one in the pocket */
  fist(p, t) { const S = p.D[D.size], s = p.side, B = now(p, t), k = .5 + .5 * cos(B * TAU), H = J.head * 3; hand(p, s, -1, O[H] + s * (.25 + .04 * sin(B * PI + p.o)) * S, O[H + 1] + (.20 + .08 * k * p.swing) * S, O[H + 2] + .06 * S, -s * .6, .6, .4, .12 * k, 0, 0); b[s > 0 ? T.palmL : T.palmR] = .7; b[s > 0 ? T.yawL : T.yawR] = 0; pocket(p, -s, S); },
  /* an arm around the shoulders of somebody at p.side, p.apart meters away */
  hug2(p, t) { const S = p.D[D.size], s = p.side; hand(p, s, -1, s * (p.apart + .11), p.hold, -.10 * S, 0, -.2, 1, .1, s * .6, 0); if (p.cups) { cupHand(p, -s, sipping(p, t, 9, 5), S); } else free(p, -s, t, .02); },
  /* hands on the shins of the child on his shoulders */
  carries(p, t) { const S = p.D[D.size]; for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; hand(p, s, J.chest, s * .120 * S, .175 * S, .165 * S, -s * .6, .75, .35, -.3, 0, 0); } p.busy = 1; },
  /* flat hands on a drum between the knees: left and right in turn, two for every beat, a stronger one on the first */
  handdrum(p, t) { const S = p.D[D.size], B = now(p, t) * 2 + p.hit, top = p.seat + p.drumUp; for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, f = frac((B + i) / 2) * 2, up = f < .35 ? f / .35 : f < 1.5 ? 1 - .45 * ease(.35, 1.5, f) : .55 * (1 - ease(1.5, 2, f)), rest = p.still; hand(p, s, -1, s * (.085 + .02 * up) * S, top + .035 + .15 * up * (1 - rest) * (.7 + .5 * p.swing), (.30 - .03 * up) * S, -s * .55, .6, .6, .30 - .35 * up * (1 - rest), s * 1.35, 0); } p.busy = 1; },
  /* a tambourine beside the head */
  tambour(p, t) { const S = p.D[D.size], s = p.side, B = now(p, t), k = abs(sin(B * PI)); hand(p, s, J.chest, s * (.27 + .05 * k) * S, (.22 + .03 * k) * S, .22 * S, -s * .4, .8, .3, .3 * sin(B * TAU * 2), 0, 0); propAt(J.A, s > 0 ? T.armL : T.armR, s * .02, .03, .03, s * .5, .25 * sin(B * TAU * 2), .2); free(p, -s, t, .1); },
  /* a flower is held out to whoever comes by (p.gives 0..1), a basket with more hangs on the other arm. p.palmYaw = where he is. Once it is taken the hand stays open and empty for a moment */
  offers(p, t) { const S = p.D[D.size], s = p.side, g = p.gives, y = p.palmYaw - b[T.cYaw] * .5, k = s > 0 ? T.armL : T.armR, r = mix(.24, .47, g) * S, u = s * .17 * S * (1 - .6 * g) + sin(y) * r * g, v = mix(.24 * S, cos(y) * r + .04, g); hand(p, s, J.chest, u, mix(-.02, .16, g) * S + .008 * sin(t * 2.2), v, -s * .35, .75, .5, -.25 * g, -s * .4 * g, 0); if (p.has > .5) { put(J.A, b[k] - s * .012, b[k + 1] + .03, b[k + 2] + .055); turn(J.A, y * g, .55 - .1 * g, s * -.12); } else put(J.A, 0, -400, 0); hand(p, -s, J.chest, -s * .22 * S, -.02 * S, .20 * S, s * .3, .5, .8, 0, 0, 0); propAt(J.B, s > 0 ? T.armR : T.armL, -s * .02, -.31, -.05, 0, 0, .06 * sin(t * 1.3)); p.busy = 1; },
  /* a balloon on a string: it pulls up and sways */
  balloon(p, t) { const S = p.D[D.size], s = p.side, k = s > 0 ? T.armL : T.armR; hand(p, s, J.chest, s * .20 * S, .04 * S, .22 * S, -s * .35, .7, .6, 0, 0, 0); put(J.A, b[k], b[k + 1] + .02, b[k + 2] + .05); turn(J.A, 0, 0, 0); put(J.B, b[k] + .11 * sin(t * .73 + p.o), b[k + 1] + 1.02 + .02 * sin(t * 1.3), b[k + 2] + .05 + .09 * cos(t * .57 + p.o)); turn(J.B, 0, .10 * cos(t * .57 + p.o), -.12 * sin(t * .73 + p.o)); free(p, -s, t); },
  /* soap bubbles: the ring goes into the bottle, up to the mouth, and there it stays for a long soft breath */
  blows(p, t) { const S = p.D[D.size], s = p.side, f = frac(t / 5.5 + p.o) * 5.5, e = ease(.5, 1.3, f) * (1 - ease(4.6, 5.4, f)), y = p.D[D.eye] - p.D[D.head], k = s > 0 ? T.armL : T.armR, h = s > 0 ? T.armR : T.armL; hand(p, -s, J.chest, -s * .10 * S, -.03 * S, .26 * S, s * .35, .75, .6, 0, 0, 0); hand(p, s, J.head, s * .055, y - .115, .20, -s * .3, .85, .35, 0, 0, 0); const X = b[h] + s * .03, Y = b[h + 1] + .10, Z = b[h + 2] + .03; b[k] = mix(X, b[k], e); b[k + 1] = mix(Y, b[k + 1], e); b[k + 2] = mix(Z, b[k + 2], e); propAt(J.A, k, -s * .03, .0, .045, 0, mix(1.9, .1, e), 0); propAt(J.B, h, s * .035, -.055, .045, 0, 0, 0); p.busy = 1; },
  phone(p, t) { const S = p.D[D.size], s = p.side; hand(p, s, J.chest, s * .07 * S, .0, .27 * S, -s * .3, .7, .6, .1, 0, 0); propAt(J.A, s > 0 ? T.armL : T.armR, -s * .03, .02, .045, 0, 0, 0); pocket(p, -s, S); },
};
/** a value between playing, counting in (c) and resting (r) */
const among = (play, count, rest, c, r) => { const v = play + (count - play) * c; return v + (rest - v) * r; };
const hit = f => f < .12 ? 1 - ease(0, .12, f) : ease(.2, .8, f);   // up in the air, down on the beat
/** the glasses are up for two thirds of the time, but never while the rider is close */
/* hand in hand: the arm of the tall one (p.leads) hangs a little away from him, the palm to the back, the fingers half closed. The small one (p.mate = the tall one) lays its hand into that hollow (index.js: palm) wherever it is just now, along its own forearm, the palm forward against his, the elbow low. A child whose other hand is only held out keeps it at p.hold */
function clasp(p, s) {
  const m = p.mate; if (p.leads) { arm(p, s, .05 + (onFoot(p) ? .07 * p.stride * -s : 0), max(.17, p.hang) + .05, .20, .25, .05, -s * 1.25, 0); return; }
  if (m && m.row > 0 && m.leads) {
    const dx = m.hx - p.x, dz = m.hz - p.z, c = cos(p.th), q = sin(p.th), X = -c * dx - q * dz, Y = m.hy - p.y, Z = q * dx - c * dz, j = (s > 0 ? J.shL : J.shR) * 3, l1 = p.D[D.upper], l2 = p.D[D.fore], k = .074 * p.D[D.size]; let ux = s, uy = 0, uz = 0, x = 0, y = 0, z = 0;   /* u: where the forearm points; bones.js: limb does the same sum */
    for (let i = 0; i < 3; i++) { x = X - ux * k; y = Y - uy * k; z = Z - uz * k; let nx = x - O[j], ny = y - O[j + 1], nz = z - O[j + 2], d = sqrt(nx * nx + ny * ny + nz * nz) || 1e-6; nx /= d; ny /= d; nz /= d; d = clamp(d, abs(l1 - l2) + .02, (l1 + l2) * .9985); const t = .8 * ny + .5 * nz, fx = -t * nx, fy = .8 - t * ny, fz = .5 - t * nz, f = 1 / (sqrt(fx * fx + fy * fy + fz * fz) || 1e-6), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(0, l1 * l1 - a * a)) * f; ux = (nx * (d - a) + fx * h) / l2; uy = (ny * (d - a) + fy * h) / l2; uz = (nz * (d - a) + fz * h) / l2; }
    hand(p, s, -1, x, y, z, 0, .8, .5, 0, 0, 0); b[s > 0 ? T.palmL : T.palmR] = 1; b[s > 0 ? T.yawL : T.yawR] = 0;
  } else hand(p, s, -1, s * p.apart, p.hold, .03 + .05 * p.stride * -s, -s * .1, .2, 1);
}
const looks = (p, t) => { const f = frac(t / 12 + p.o) * 12; return ease(.4, 1.3, f) * (1 - ease(8.2, 9.0, f)) * (1 - ease(.3, .8, p.look)); }, up2 = (p, t) => { const f = frac(t / 9 + p.o) * 9; return min(1, ease(2.6, 2.9, f) * (1 - ease(4.0, 4.3, f)) + ease(6.2, 6.6, f) * (1 - ease(8.4, 8.9, f)) + p.look); };
const pocket = (p, s, S) => hand(p, s, J.belly, s * .165 * p.fat * S, -.035 * S, .112 * p.fat * S, -s * .55, 0, .85, .25, 0, 0);
function cupHand(p, s, sip, S) { const y = p.D[D.eye] - p.D[D.head], c = J.chest * 9, h = J.head * 9, C = J.chest * 3, H = J.head * 3, k = s > 0 ? T.armL : T.armR; hand(p, s, J.chest, s * .095 * S, -.015 * S, .275 * S, -s * .35, .75, .6, 0, 0, 0); const x0 = b[k], y0 = b[k + 1], z0 = b[k + 2]; if (sip > 0) { hand(p, s, J.head, s * .075, y - .115, .175, -s * .3, .85, .4, .1, 0, 0); b[k] = mix(x0, b[k], sip); b[k + 1] = mix(y0, b[k + 1], sip); b[k + 2] = mix(z0, b[k + 2], sip); } propAt(J.A, k, -s * .035, -.075, .045, 0, -.75 * ease(.7, 1, sip), 0); }
/** a thing in the space of a joint (of < 0: of the person) */
export function prop(j, of, x, y, z, yaw, pitch, roll) { if (of < 0) { put(j, x, y, z); turn(j, yaw, pitch, roll); } else { hang(j, of, x, y, z); turnOn(j, of, yaw, pitch, roll); } }
/** a thing near a wrist but upright in the world: a cup does not spill */
function propAt(j, k, x, y, z, yaw, pitch, roll) { put(j, b[k] + x, b[k + 1] + y + .075, b[k + 2] + z); turn(j, yaw, pitch, roll); }
const prop2 = propAt;
/** both hands on a stick: foot of the stick, how far it tips to the side, length, where along it the hands are */
function stick(p, x, y, z, tip, len, lowHand, topHand, back, S) {
  const tx = tip * .5 - .02, ty = y + len * .93, tz = back + .12, dx = tx - x, dy = ty - y, dz = tz - z, l = 1 / sqrt(dx * dx + dy * dy + dz * dz), j = J.A * 9; put(J.A, x, y, z); M[j + 3] = dx * l; M[j + 4] = dy * l; M[j + 5] = dz * l; let ux = 1 - M[j + 3] * M[j + 3], uy = -M[j + 3] * M[j + 4], uz = -M[j + 3] * M[j + 5]; const q = 1 / sqrt(ux * ux + uy * uy + uz * uz); ux *= q; uy *= q; uz *= q; M[j] = ux; M[j + 1] = uy; M[j + 2] = uz; M[j + 6] = uy * M[j + 5] - uz * M[j + 4]; M[j + 7] = uz * M[j + 3] - ux * M[j + 5]; M[j + 8] = ux * M[j + 4] - uy * M[j + 3];
  const a = len * (1 - lowHand - topHand), c = len * (1 - topHand * .12); hand(p, -1, -1, x + dx * l * c - .02, y + dy * l * c, z + dz * l * c - .02, .5, .6, .6, .2, -1.0, 0); hand(p, 1, -1, x + dx * l * a + .03, y + dy * l * a, z + dz * l * a - .02, -.5, .5, .7, .2, .6, 0); p.busy = 1;
}
function stickHand(p, s, x, y, z, S, j, tip) { hand(p, s, -1, x, y, z, -s * .4, .6, .7, -.1, s * 1.3, 0); const k = s > 0 ? T.armL : T.armR; put(j, b[k], b[k + 1], b[k + 2] + .05); turn(j, s * -.35, tip, 0); }
/** a guitar or a bass on its strap: neck up to the left, the right hand strums */
function strings(p, t, lift, reach, body) { const S = p.D[D.size], k = p.beat ?? t * 1.9, st = sin(k * TAU) * (1 - p.still) - .7 * p.still, n = .16 + .05 * drift(k * .25, p.o * 3); prop(J.A, J.belly, -.03, .02, .185 * p.fat, 0, -.06, .30 + lift); const c = J.A * 3, m = J.A * 9; const at = (x, y, z, q) => O[c + q] + M[m + q] * x + M[m + 3 + q] * y + M[m + 6 + q] * z; const u = reach + n; hand(p, 1, -1, at(u, -.035, .02, 0), at(u, -.035, .02, 1), at(u, -.035, .02, 2) + .015, -.5, .6, .5, .5, -.5, 0); const r = -.06, v = .055 + .05 * st; hand(p, -1, -1, at(r - .05, v + .06, .05, 0), at(r - .05, v + .06, .05, 1), at(r - .05, v + .06, .05, 2) + .02, .5, .6, .4, .5, -.3, 0); p.busy = 1; }
/* what the arms ask of head and back, before those are set */
const sipping = (p, t, a, c) => pulse(frac(t / (a + c * p.v) + p.o * 3), .02, .11, .20, .30), tipBack = e => { b[T.hPitch] -= .20 * ease(.6, 1, e); };
const FIRST = {
  cup: (p, t) => { if (p.low !== 'walk') tipBack(sipping(p, t, 7.5, 4)); }, sitCup: (p, t) => tipBack(sipping(p, t, 8, 4)), phone: () => { b[T.hPitch] += .42; b[T.cPitch] += .04; },
  hoop: (p, t) => { const f = frac(t / 7 + p.o) * 7; b[T.hPitch] -= .38 * ease(2.4, 3.0, f) * (1 - ease(5.0, 5.8, f)); b[T.y] -= .07 * pulse(f, 2.7, 3.1, 3.3, 3.55) * p.D[D.size]; b[T.cPitch] += .10 * pulse(f, 2.7, 3.1, 3.3, 3.55); },
  drums: (p, t) => { b[T.hPitch] += .10 + .06 * hit(frac(p.beat ?? t * 1.9)); }, guitar: (p, t) => { b[T.hPitch] += .16 + .05 * sin((p.beat ?? t * 1.9) * TAU); }, bass: (p, t) => { b[T.hPitch] += .10 + .06 * sin((p.beat ?? t * 1.9) * TAU); }, keys: () => { b[T.hPitch] += .22; b[T.cPitch] += .08; }, fiddle: (p, t) => { b[T.hPitch] += .16; b[T.hRoll] -= .10 + .05 * sin(t * .7 + p.o); b[T.hYaw] += .12; b[T.cYaw] += .05 * sin(p.beat ?? t * 1.1 + p.o); },
  rinse: (p, t) => { const f = frac(t / 11 + p.o) * 11, hi = pulse(f, 4.2, 5.4, 8.2, 9.4); b[T.cPitch] += .26 * (1 - hi); b[T.hPitch] += .42; }, broom: (p, t) => { const f = frac(t / 1.9 + p.o), pull = f < .55 ? ease(0, .55, f) : 1 - ease(.55, 1, f); b[T.cYaw] += mix(-.24, .26, pull); b[T.yaw] += mix(-.10, .12, pull); b[T.cPitch] += .17; b[T.hPitch] += .34; }, lean: () => { b[T.cPitch] += .10; b[T.hPitch] -= .06; },
  hose: () => { b[T.hPitch] += .26; }, cart: () => { b[T.cPitch] += .05; }, throws: p => { const f = p.tt < 0 ? 0 : p.tt, back = ease(0, .62, f) * (1 - ease(.66, .92, f)), go = ease(.66, .94, f) * (1 - ease(1.5, 2.5, f)); b[T.cYaw] += -.28 * back + .25 * go; b[T.cPitch] += .26 * back + .10 * go; b[T.y] -= (.09 * back + .03 * go) * p.D[D.size]; b[T.hPitch] -= .10 * back; },
  drive: p => { const f = p.tt, m = p.left ? -1 : 1, back = ease(.05, .85, f) * (1 - ease(.95, 1.16, f)), go = ease(.92, 1.16, f) * (1 - ease(1.7, 3.0, f)), y0 = b[T.cYaw]; b[T.yaw] += m * (.45 * back - .35 * go); b[T.cYaw] += m * (1.05 * back - .75 * go); b[T.cPitch] += .10 * back + .06 * go; b[T.y] -= .05 * back * p.D[D.size]; b[T.hYaw] = p.gaze + (b[T.hYaw] - y0) * .3; },
  remote: () => { b[T.cPitch] += .03; }, glasses: (p, t) => { b[T.hPitch] += .10 * (1 - looks(p, t)); b[T.hYaw] = mix(b[T.hYaw], p.gaze + .25 * drift(t * .25, p.o), looks(p, t)); b[T.hPitch] = mix(b[T.hPitch], p.gazeUp, looks(p, t)); }, read: () => { b[T.hPitch] += .46; b[T.cPitch] += .04; }, sketch: (p, t) => { b[T.hPitch] = mix(b[T.hPitch] + .52, p.gazeUp, up2(p, t)); b[T.hYaw] = mix(b[T.cYaw] + .05, p.gaze, up2(p, t)); }, firstBike: () => { b[T.hPitch] -= .10; b[T.cPitch] += .10; },
};
const LOW = {stand, walk, jog, amble, sit, crouch, taichi, ride, groove, dance, mat, perch, skate};

/* ---- a hand up for the rider: from wherever it is, out in front of the body, to the side of the head and above the eyes, so that it covers no face from any side; the open palm looks between him and the camera behind him. Two or three easy waves. A child has a big head: its arm goes further up and out ---- */
function greet(p, t) {
  const k = p.greet; if (k <= .002) return; const s = p.busy ? 0 : p.waves || -p.side; if (!s) return; const q = s > 0 ? T.armL : T.armR, x = b[q], y = b[q + 1], z = b[q + 2], fx = b[q + 3], fy = b[q + 4], fz = b[q + 5], hb = b[q + 6], ht = b[q + 7], hs = b[q + 8], S = p.D[D.size], w = sin(p.waveT * 9.5) * ease(.7, 1, k), bow = sin(k * PI) * .10;
  const H = J.head * 3, c = cos(b[T.cYaw]), n = sin(b[T.cYaw]), kid = S < .86, dx = s * ((kid ? .46 : .39) + .055 * w) * S, dz = .02 * S; hand(p, s, -1, O[H] + c * dx + n * dz, O[H + 1] + ((kid ? .21 : .15) + .235 * (p.high1 - 1)) * S, O[H + 2] - n * dx + c * dz, -c * s * .35 + n * .25, .85, n * s * .35 + c * .25, w * .36, 0, 0); b[s > 0 ? T.palmL : T.palmR] = k; b[s > 0 ? T.yawL : T.yawR] = p.palmYaw; b[q] = mix(x, b[q], k) + s * bow * .5; b[q + 1] = mix(y, b[q + 1], k); b[q + 2] = mix(z, b[q + 2], k) + bow; b[q + 3] = mix(fx, b[q + 3], k); b[q + 4] = mix(fy, b[q + 4], k); b[q + 5] = mix(fz, b[q + 5], k); b[q + 6] = mix(hb, b[q + 6], k); b[q + 7] = mix(ht, b[q + 7], k); b[q + 8] = mix(hs, b[q + 8], k);
}
/** the cap goes up for the rider: p.doff runs 0..1 in about three seconds. Hand to the peak, cap up and a small bow, cap back on, hand home. The cap is joint D (gear.js: looseCap) */
function lifts(p) {
  const f = p.doff, k = ease(0, .17, f) * (1 - ease(.82, 1, f)), up = ease(.17, .34, f) * (1 - ease(.64, .82, f)), S = p.D[D.size], y = p.D[D.eye] - p.D[D.head]; prop(J.D, J.head, -.11 * up, .25 * up, .06 * up, .25 * up, -.34 * up, .22 * up); if (k <= .002) return; const q = T.armR, x0 = b[q], y0 = b[q + 1], z0 = b[q + 2], fx = b[q + 3], fy = b[q + 4], fz = b[q + 5], hb = b[q + 6], ht = b[q + 7], bow = sin(k * PI) * .07;
  hand(p, -1, J.head, -.055 - .12 * up, y + .015 + .25 * up, .195 + .05 * up, .55, .75, .15, -.35, -.35, 0); b[q] = mix(x0, b[q], k) - bow * .6; b[q + 1] = mix(y0, b[q + 1], k); b[q + 2] = mix(z0, b[q + 2], k) + bow; b[q + 3] = mix(fx, b[q + 3], k); b[q + 4] = mix(fy, b[q + 4], k); b[q + 5] = mix(fz, b[q + 5], k); b[q + 6] = mix(hb, b[q + 6], k); b[q + 7] = mix(ht, b[q + 7], k);
}
/** both arms up: the chains have rung */
function cheers(p, t) { const k = p.cheer, S = p.D[D.size]; for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, q = i ? T.armR : T.armL; if (p.arms && p.arms !== s) continue; const w = .05 * sin(t * 8.5 + i * 1.3) * k, x0 = b[q], y0 = b[q + 1], z0 = b[q + 2], fx = b[q + 3], fy = b[q + 4], fz = b[q + 5], hb = b[q + 6], ht = b[q + 7], hs = b[q + 8], bow = sin(k * PI) * .16; hand(p, s, J.chest, s * (.27 + w) * S, .60 * S, .10 * S, -s * .3, .75, .35, 0, 0, w); b[q] = mix(x0, b[q], k) + s * bow * .5; b[q + 1] = mix(y0, b[q + 1], k); b[q + 2] = mix(z0, b[q + 2], k) + bow; b[q + 3] = mix(fx, b[q + 3], k); b[q + 4] = mix(fy, b[q + 4], k); b[q + 5] = mix(fz, b[q + 5], k); b[q + 6] = mix(hb, b[q + 6], k); b[q + 7] = mix(ht, b[q + 7], k); b[q + 8] = mix(hs, b[q + 8], k); } }
export function act(p, t) { p.busy = 0; b[T.palmL] = b[T.palmR] = 0; LOW[p.low](p, t); FIRST[p.high]?.(p, t); if (p.doff > 0) { const w = ease(.20, .40, p.doff) * (1 - ease(.62, .85, p.doff)); b[T.hPitch] += .22 * w; b[T.cPitch] += .17 * w; } up(p, t); HIGH[p.high](p, t); if (p.cheer > .002) cheers(p, t); else greet(p, t); if (p.capped) lifts(p); limbs(p); }
export const DISC = {go: 1.12}, BOULE = {go: .90};   // when the hand opens, in seconds after the swing has begun
/** everything a pose may ask of a person, so that all people have the same shape and the numbers stay fast */
export const person0 = () => ({swing: .8, late: 0, per: 4, tempo: 1, spin: 0, wander: 0, x0: 0, z0: 0, th0: 0, toe: 0, hit: 0, drumUp: 0, cups: false, gives: 0, has: 1, carries: null, D: null, low: 'stand', high: 'easy', o: 0, v: 0, side: -1, easy: 1, twist: 0, sway: 0, stoop: 0, gaze: 0, gazeUp: 0, roam: .5, hunch: 0, bent: 0, hang: .12, fat: 1, fl: 0, fr: 0, pl: 0, pr: 0, seat: .45, tap: 0, talks: 0, look: 0, lookYaw: 0, lookPitch: 0, palmYaw: 0, nod: 0, greet: 0, waveT: 0, waves: 0, high1: 1, busy: 0, stride: 0, q: 0, gait: null, track: null, mid: null, x: 0, y: 0, z: 0, th: 0, hold: .7, apart: .3, lean: 0, roll: 0, reel: null, hoop: null, bike: null, crank: 0, beat: null, doff: 0, capped: false, cheer: 0, tt: -1, lift: 0, out: -.10, long: LANTERN.long, holds2: false, sees: 19, hails: 14, end: null, hands: null, foot: 0, halt: 0, at: 0, stop: -1, u: null, step: 0, wide: 0, aside: 0, free: false, up: false, slope: 0, flask: 0, mate: null, leads: 0, hx: 0, hy: 0, hz: 0, left: false, boss: null, sh: null, sf: null, shy: false, still: 0, laid: -9, goal: 0, brisk: .3, nx: 0, nz: 0, ox: 0, oz: 0, glad: 9, arms: 0});

/* ---- a way for a walker: footfalls on both sides of a line of points, every one on the real ground ---- */
/** centers: [[x, z], ...] one per step along a closed way (an even number), wide: half the distance between the feet, ground(x, z), S: the walker's size, g: his gait.
    A foot that would land half on a curb lands a little earlier or later; over[k] = how much higher the swing from footfall k has to go so that it clears the edge */
export function makeTrack(centers, wide, ground, S = 1, g = null) {
  const n = centers.length, tr = new Float64Array(n * 4), mid = new Float64Array(n * 2), over = new Float32Array(n);
  const whole = (x, z, fx, fz) => { const y = ground(x, z); return abs(ground(x + fx * .10 * S, z + fz * .10 * S) - y) < .035 && abs(ground(x - fx * .18 * S, z - fz * .18 * S) - y) < .045; };
  const even = LIGHT && ground.even === true;   /* a trail has no curbs: in the light version every foot simply stands where it falls */
  for (let k = 0; k < n; k++) { const a = centers[(k + n - 1) % n], c = centers[(k + 1) % n], [x, z] = centers[k], th = atan2(c[0] - a[0], -(c[1] - a[1])), s = k & 1 ? -1 : 1, fx = sin(th), fz = -cos(th); let X = x - cos(th) * s * wide, Z = z - sin(th) * s * wide; if (!even && !whole(X, Z, fx, fz)) for (let i = 1; i <= 24; i++) { const o = (i & 1 ? 1 : -1) * ((i + 1) >> 1) * .02; if (whole(X + fx * o, Z + fz * o, fx, fz)) { X += fx * o; Z += fz * o; break; } } tr.set([X, ground(X, Z), Z, th - s * .09], k * 4); mid.set([x, z], k * 2); }
  if (g && !ground.even) for (let k = 0; k < n; k++) {   /* on the trail in the park not one of 39,000 steps ever needed it */ const a = k * 4, c = (k + 2) % n * 4, dx = tr[c] - tr[a], dz = tr[c + 2] - tr[a + 2], l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; let need = 0, near = abs(tr[c + 1] - tr[a + 1]) > .03; /* first a quick look: a level step over level ground needs nothing */ for (let f = .10; f < .96 && !near; f += .095) { const e = f * f * (3 - 2 * f); near = ground(tr[a] + dx * e, tr[a + 2] + dz * e) - mix(tr[a + 1], tr[c + 1], e) > .010; } near ||= ground(tr[c] + fx * .10 * S, tr[c + 2] + fz * .10 * S) - tr[c + 1] > .010; if (!near) { over[k] = 0; continue; } for (let f = .06; f < .97; f += .04) { const e = f * f * (3 - 2 * f), x = tr[a] + dx * e, z = tr[a + 2] + dz * e, y = mix(tr[a + 1], tr[c + 1], e) + g[F.lift] * sin(PI * min(1, f * 1.1)) * S, u = 1 - 2 * f, top = max(ground(x, z), ground(x + fx * .10 * S, z + fz * .10 * S), f > .5 ? ground(x - fx * .15 * S, z - fz * .15 * S) : -1e9); need = max(need, (top - y) / (1 - u * u * u * u)); } over[k] = need > .025 ? min(need + .014, .24) : 0; }
  return {tr, mid, over};
}
