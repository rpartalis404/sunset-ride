// THE ONES WHO CROSS KIRKHAM. Parked cars hide the sidewalks, but the middle of the road is always open: far ahead somebody walks over the street, dark against the light, and is across before the rider comes.
//   const c = new Crossing(folk, world, a, from, [{spec, gait, high, props, ...pose}, ...])      a: meters west of 33rd, from: 1 = from the north side to the south, -1 the other way
//   c.update(dt, w)      before every picture: decides, walks, and tells the riding rules where they are (skate.moving) and the cars (c.on, c.a, c.d)
// They come from behind the corner house and disappear behind the next one. Somebody goes only when there is time to be across before the rider is there: from the left all the way to the right curb, from the right past the lane and the bikes on the other side. Whoever has no time stands at the curb and lets him pass. If he comes faster than they thought, they hurry when that is enough; else they stop short of his line, and take a step back (or forward) when it leads over their toes.
import {GAIT, LIFT} from './poses.js';
import {D} from './body.js';
import {D3, N3, bendAt, clampTo} from '../shared/frame.js';
const {abs, max, min, cos, sin, atan2, exp, PI} = Math, HIDE = 20.5, CURB = 8.35, END = 27, STEPS = 170, OFF = -999;
export class Crossing {
  constructor(folk, world, a, from, who) {
    this.a = a; this.from = from; this.pace = world.skate.pace; this.d = from * HIDE; this.on = false; this.land = world.land; this.X = a + 4389.2; this.state = 0; this.last = OFF; this.long = 0; this.still = 0; this.v = 1.25; this.tempo = 1; this.rush = 1; this.back = 0; this.waits = false;
    // the direction of the way in the world, and what a step costs
    const D0 = bendAt(a); this.x0 = a * D3[0] + D0 * N3[0]; this.z0 = a * D3[1] + D0 * N3[1]; this.dx = -from * N3[0]; this.dz = -from * N3[1]; this.th = atan2(this.dx, -this.dz);
    this.team = who.map(({spec, gait = 'stroll', high = 'swing', props = [], aside = 0, ...pose}) => { const p = folk.add(spec, {low: 'amble', high, ...pose, gone: true}, props), S = p.D[D.size], g = GAIT[gait]; p.gait = g.n; p.pace = g.pace * 1.14 / Math.sqrt(S); p.step = g.n[0] * S * 1.08; p.wide = .078 * S; p.aside = aside; p.track = new Float64Array(STEPS * 4); p.mid = new Float64Array(STEPS * 2); p.u = new Float64Array(STEPS); p.fell = new Float64Array(STEPS); p.over = new Float32Array(STEPS); p.at = 1; p.halt = 0; p.stop = -1; p.free = true; p.sf = new Float64Array(12); p.q2 = {p, goal: 0, haste: true, nx: this.dx, nz: this.dz, x0: 0, y0: 0, z0: 0, foot: 0, step: 1}; p.each = p => { p.q = p.at; }; return p; });
    const slow = this.team.reduce((q, p) => min(q, p.pace * p.step), 9); for (const p of this.team) p.step = slow / p.pace;   // friends keep together
    this.folk = folk; this.v = slow; this.rule = {s: OFF, side: 0, long: .35 + .3 * (who.length - 1), wide: .35, high: 1.75, kind: 'person', thin: true, at: 0}; world.skate.moving?.push(this.rule);
  }
  /** in how many seconds the rider, now at meter s with speed V, has come `way` meters further. His speed goes toward the one of the street there (course.pace), plus `more` if he pushes */
  eta(s, way, V, more) { if (way <= 0) return way / max(V, 5); const P = this.pace, n = P.length - 1; let v = max(V, 4), t = 0; for (let u = 0; u < way; u += 6) { const to = P[min(n, Math.floor(s + u))] + more, dt = 6 / v; v = max(4, v + (to - v) * min(1, dt * (to > v ? .33 + .06 * more : .18))); t += min(6, way - u) / v; } return t; }
  /** the ground u meters along p's own line: friends walk side by side, on a hill one of them is higher */
  high(p, u) { return this.land.ground(this.a + p.aside * this.from, this.from * (HIDE - u)); }
  /** does a whole sole find room there, or would it hang over the curb? */
  whole(p, u, S) { const y = this.high(p, u); return abs(this.high(p, u + .10 * S) - y) < .035 && abs(this.high(p, u - .18 * S) - y) < .045; }
  /** how much higher the swing from footfall i goes so that it clears the curb (poses.js: makeTrack does the same for all others) */
  rise(p, i, S) {
    const tr = p.track, y0 = tr[i * 4 + 1], y1 = tr[i * 4 + 9], u0 = p.fell[i], u1 = p.fell[i + 2], lift = p.gait[LIFT] * S; if (abs(y1 - y0) < .04) return 0; let need = 0;
    for (let f = .06; f < .97; f += .04) { const e = f * f * (3 - 2 * f), u = u0 + (u1 - u0) * e, q = 1 - 2 * f, top = max(this.high(p, u), max(this.high(p, u + .10 * S), f > .5 ? this.high(p, u - .15 * S) : -1e9)); need = max(need, (top - y0 - (y1 - y0) * e - lift * sin(PI * min(1, f * 1.1))) / (1 - q * q * q * q)); }
    return need > .025 ? min(need + .014, .24) : 0;
  }
  /** writes the footfalls of p from number k on, beginning at u meters of the way. The way is straight, so a step is only a place on it */
  lay(p, k, u) {
    const from = this.from, half = p.wide, tr = p.track, S = p.D[D.size]; for (let i = k; i < STEPS; i++) {
      const s = i & 1 ? -1 : 1, x0 = this.x0 + from * HIDE * N3[0] + this.dx * u - this.dz * p.aside, z0 = this.z0 + from * HIDE * N3[1] + this.dz * u + this.dx * p.aside; let v = u;
      if (abs(abs(HIDE - u) - 7.8) < .8 && !this.whole(p, u, S)) { for (let n = 1; n <= 28; n++) { v = u + (n & 1 ? 1 : -1) * ((n + 1) >> 1) * .02; if (this.whole(p, v, S)) break; if (n === 28) v = u; } }
      p.u[i] = u; p.fell[i] = v; p.mid[i * 2] = x0; p.mid[i * 2 + 1] = z0; tr[i * 4] = x0 + this.dx * (v - u) - cos(this.th) * s * half; tr[i * 4 + 1] = this.high(p, v); tr[i * 4 + 2] = z0 + this.dz * (v - u) - sin(this.th) * s * half; tr[i * 4 + 3] = this.th - s * .09; u += p.step;
    }
    for (let i = max(0, k - 2); i < STEPS - 2; i++) p.over[i] = this.rise(p, i, S);
  }
  start(u) { for (const p of this.team) { p.gone = false; p.shy = false; p.sf.fill(0); p.q2.step = 1; p.q2.goal = 0; p.at = 1.02; p.halt = 0; p.stop = -1; this.lay(p, 0, u - p.step); } this.long = u; }
  /** the way ends at the line for now, or as soon as they can stand when that is nearer: the step under way stays as it is, a later one falls on the line, the last beside it */
  stop(line) { for (const p of this.team) { let i = Math.floor(p.at) + 2; while (p.u[i] < line - p.step * .6 && i < STEPS - 3) i++; const u = max(line, p.u[i - 1]); this.lay(p, i, u); this.lay(p, i + 1, u); p.stop = i + 1; } }
  /** he comes. to: meters from them to his line, along their own way. Do they get across before him (this.rush: how much quicker), or do they wait? And when he comes right over their toes: this.back = the step to the side */
  meets(away, V, side, vd) {
    this.rush = 1; if (!(away > -1.4 && away < V * 3.4)) { this.back = 0; return false; } const t = max(0, away) / max(V, 3), to = (side + vd * min(t, .55) - this.d) * -this.from, R = 1.2; if (V < 1) { this.back = 0; return to > -.2 && to < 2.2 && away < 4; }
    if (this.waits) { if (t > .16) this.back = to >= R || to <= -R ? 0 : to > (this.back > 0 ? .35 : -.35) ? max(-1.4, to - R) : min(1.4, to + R); return true; }   // in the last moment nobody jumps to and fro any more
    this.back = 0; if (to < -R) { this.rush = 1.25; return false; } const need = (to + R + .25) / (this.v * max(t, .05)); if (need < 1.8) { this.rush = max(1, need); return false; } return to - R - 1.5 < this.v * this.tempo * .12;
  }
  /** does a car stand or creep right in front of their feet? Then they wait in the road as well */
  blocked() { const cars = this.folk.traffic?.cars; if (!cars) return false; for (let i = 0; i < cars.length; i++) { const c = cars[i]; if (!c.on || !c.dir) continue; const far = (this.a - c.a) * c.dir; if (far < -3.6 || far > 3.6 + c.v * 1.3) continue; const to = (c.d - this.d) * -this.from; if (to > 1 && to < 2.9) return true; } return false; }
  update(dt, w) {
    const ride = w.ride, S = w.S, s = S?.s ?? 0, V = ride?.v ?? 8, away = this.X - s, street = !w.place || w.place === 'street', line = HIDE - CURB, wide = 2 * CURB;
    if (!street || abs(s - this.last) > 25) { this.state = 0; this.on = false; this.rule.s = OFF; for (const p of this.team) p.gone = true; this.last = street ? s : OFF; if (street && away > 14 && away < 190) { this.state = 2; this.start(line - 1); this.stop(line); for (const p of this.team) { p.at = p.stop - .02; p.halt = 1; } this.long = line; } this.place(0); return; }
    this.last = s; if (this.state === 0 && (away < 0 || away > 460)) return; const clear = this.from > 0 ? CURB + 4.2 : wide, spare = this.from > 0 ? 1.6 : 2.2, push = max(0, V - this.pace[Math.floor(max(0, min(s, this.pace.length - 1)))] - 1), comes = this.eta(s, away, V, push), time = this.eta(s, away, V, max(push, 2.6)), need = clear / (this.v * 1.2) + spare * .8;   // comes: when he will be here, time: when he could be
    if (this.state === 0) { const all = (line + clear) / this.v + spare, soon = this.eta(s, away, V, .8); if (soon < all && soon > all - 4) { this.start(0); this.state = 1; } else return; }
    this.still = V < .5 ? this.still + dt : 0;
    // the last look before the curb: is there time?
    if (this.state === 1 && this.long > line - 1.5) { if (away < -4 || time > need + (line - this.long) / (this.v * 1.2) || this.still > 3 && away > 9) this.state = 3; else { this.stop(line); this.state = 2; } }
    if (this.state === 2 && this.team[0].at >= this.team[0].stop - .03 && (away < -5 || time > need + .4 || this.still > 3 && away > 9)) { this.state = 3; for (const p of this.team) p.stop = -1; }
    if (this.state === 3) { const comes = this.meets(away, V, S.d, V * sin(ride?.off ?? 0)), wait = comes || this.blocked() || this.team[0].shy; this.waits = comes; if (wait && this.team[0].stop < 0) this.stop(this.long); else if (!wait && this.team[0].stop > 0) for (const p of this.team) p.stop = -1; } else { this.waits = false; this.rush = 1; this.back = 0; }
    // a little faster or slower, so that they are across two seconds before him: near enough to be seen, never in his way
    const left = (line + clear - this.long) / this.v, tempo = left > 0 && away > 0 && this.state !== 2 ? clampTo(left / max(comes - spare, .4), .84, 1.32) : 1; { const to = max(tempo, this.rush); this.tempo += (to - this.tempo) * (1 - exp(-dt * (this.rush > 1 ? 7 : 2))); } const hurry = this.tempo; let last = 1e9;
    for (let i = 0; i < this.team.length; i++) {
      const p = this.team[i], end = p.stop > 0 ? p.stop - .02 : STEPS - 4, slow = p.stop > 0 && p.at > p.stop - 1 ? 1 : 0; p.halt += (slow - p.halt) * (1 - exp(-dt * (slow ? 7 : 6))); if (p.halt < .002) p.halt = 0; p.at = min(end, p.at + dt * p.pace * hurry * (1 - (slow ? 0 : p.halt) * .7)); const k = Math.floor(p.at), f = p.at - k, u = p.u[k] * (1 - f) + p.u[min(STEPS - 1, k + 1)] * f; if (u < last) last = u;
    }
    this.long = last; const back = this.back; if (last > HIDE + END - 1) { this.state = 0; this.on = false; this.rule.s = OFF; for (const p of this.team) p.gone = true; this.last = s; return; }
    this.place(); if (this.state === 3) for (const p of this.team) { const q = p.q2; if (p.halt > .9 || p.shy) { q.goal = back; this.folk.aside?.shuffle(q, dt); } }
    if (this.team[0].shy && this.rule.s > 0) this.rule.side = this.d - this.from * this.team[0].sf[0] * this.dx - this.from * this.team[0].sf[1] * this.dz;
  }
  /** where they are now, for the drawing, for the rules of riding and for the cars. The body is half a step behind the foot that swings (poses.js: walk): the same place in the pictures between two poses, else the shade under them flickers */
  place() {
    const u = this.long, d = this.d = this.from * (HIDE - u); this.on = this.state === 3 && abs(d) < CURB + .4; this.rule.s = this.on && abs(d) < 7.8 ? this.X : OFF; this.rule.side = d;
    for (let i = 0; i < this.team.length; i++) { const p = this.team[i], q = max(0, p.at - .5), k = Math.floor(q), f = q - k, j = min(STEPS - 1, k + 1); p.x = p.mid[k * 2] * (1 - f) + p.mid[j * 2] * f; p.z = p.mid[k * 2 + 1] * (1 - f) + p.mid[j * 2 + 1] * f; p.y = p.track[k * 4 + 1] * (1 - f) + p.track[j * 4 + 1] * f; p.th = this.th; }
  }
}
