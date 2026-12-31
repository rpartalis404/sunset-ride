// ROOM FOR THE RIDER. He goes where he likes now, on the sidewalk and beside the trail too, and three times as fast as somebody runs. So whoever is on foot looks up, sees where he is heading and makes room in time: a walker sets his next steps further to one side, whoever stands takes a quick step or two, a dog hops. A foot that stands on the ground never slides.
//   const a = new Aside(folk, world)      after everybody has his place       a.update(dt, w)      before every picture, before anybody is drawn
// The riding rules learn where the nearest of them are: a dozen fixed entries in skate.moving (the street) and in park.moving (the trail; s and side as in the world, plus = right on the way down), so board and bike find their way around people even with no hands.
// How much room there is beside every sidewalk and beside the trail stands in line.js and trail.js (ROOM), measured by check.mjs --line and check-park.mjs --line.
import {westOf, northOf, clampTo, ss} from '../shared/frame.js';
import {ROOM as WALK} from './line.js';
import {ROOM as TRAIL} from './trail.js';
import {dogSit, dogStand} from './animals.js';
const {abs, max, min, sin, cos, sign, sqrt, floor, hypot, PI} = Math, OFF = -999, FEW = 12, NEED = 1.22, JUD = 207.3;
// how many seconds before he is there somebody begins to make room
const SOON = {walk: 3.6, stand: 2.4, dog: 1.25};
const digit = (t, i) => { const c = t.charCodeAt(i < 0 ? 0 : i >= t.length ? t.length - 1 : i); return c < 58 ? c - 48 : c - 87; };

export class Aside {
  constructor(folk, world) {
    const {skate, park, glade} = world; this.folk = folk; this.skate = skate; this.park = park; this.pt = {}; this.lo = 0; this.hi = 0; this.last = 0; this.glad = 9; this.vd = 0; this.led = false;
    const street = this.street = [], trail = this.trail = [], made = new Map(), entries = () => Array.from({length: FEW}, () => ({s: OFF, side: 0, long: .26, wide: .26, high: 1.75, kind: 'person', thin: true, at: 0}));
    this.rules = entries(); this.rules2 = entries(); (skate.moving ??= []).push(...this.rules); if (park) (park.moving ??= []).push(...this.rules2); this.near = new Array(FEW).fill(null); this.gap = new Float64Array(FEW);
    // roughly where on the ride line somebody is; from then on it is followed from picture to picture
    const W = skate.way, meter = (x, z) => { let b = 1e9, s = 0; for (let i = 0; i < W.n; i += 6) { const e = (W.x[i] - x) ** 2 + (W.z[i] - z) ** 2; if (e < b) { b = e; s = i; } } return b < 900 ? s : -1; };
    const add = (p, kind, r, high) => { const x = p.track ? p.mid[0] : p.x, z = p.track ? p.mid[1] : p.z, inPark = !!(p.park || p.trail) || kind === 'thing' && !!glade && abs(glade.near(x, z)[1]) < 9 && meter(x, z) < 0, s = inPark ? (glade ? glade.near(x, z)[0] : -1) : meter(x, z); if (s < 0) return null; const q = {p, kind, r, high, s, d: 0, home: 0, us: 0, v: 0, goal: 0, side: 0, calm: 9, team: null, boss: null, park: inPark, x0: 0, y0: 0, z0: 0, hop: 0, at: 0, to: 0, foot: 0, step: 1, haste: false, sure: false, bent: false, lean: 0, split: 1e3, low: 0, high0: 0, loose: false, nx: 0, nz: 0, fx: 0, fz: 0, far: 1e9}; made.set(p, q); (inPark ? trail : street).push(q); return q; };
    for (const p of folk.people) {
      if (p.free || p.up || p.indoors || p.low === 'ride') continue; const walks = !!p.track, stands = !walks && p.low === 'stand' && !p.each && !p.hands && !p.trail, q = add(p, walks ? 'walk' : stands ? 'stand' : 'rest', p.low === 'sit' ? .36 : .26, p.low === 'sit' ? 1.3 : p.low === 'crouch' ? 1.0 : p.spec.child ? 1.2 : 1.75); if (!q) continue;
      if (walks) { p.sh = new Float64Array(32); const m = p.mid, n = m.length / 2; let l = 0; for (let k = 0; k < n; k++) l += hypot(m[(k + 1) % n * 2] - m[k * 2], m[(k + 1) % n * 2 + 1] - m[k * 2 + 1]); q.v = l / n * p.pace; } else if (stands) p.sf = new Float64Array(12);
    }
    for (const b of folk.beasts) { if (!b.dog) continue; if (b.owner && b.way) { b.sh = new Float64Array(12); add(b, 'leash', .22, .6); } else if (!b.way && (b.pose === dogSit || b.pose === dogStand)) add(b, 'dog', .24, .6); }
    for (const b of folk.stills) if (b.wide > 0 && b.wide < .9) add(b, 'thing', b.wide, b.tall);
    // who belongs together steps to the same side
    for (const q of made.values()) { const b = made.get(q.p.boss ?? q.p.owner ?? q.p.mate); if (b && b !== q && !b.boss) { q.boss = b; (b.team ??= [b]).push(q); } } for (const q of made.values()) q.loose = !!q.team && q.team.every(m => m.kind === 'stand' && m.p.high !== 'lead' && m.p.high !== 'leash');
  }
  /** a new ride, or a jump to another place: everybody is back where he belongs */
  calm(L) { for (let i = 0; i < L.length; i++) { const q = L[i], p = q.p; q.split = 1e3; q.goal = 0; q.side = 0; q.calm = 9; q.hop = 0; if (q.kind === 'walk') { p.goal = 0; p.shy = false; p.sh.fill(0); p.laid = -9; } else if (q.kind === 'stand' && p.shy) { if (abs(p.x - q.x0 - p.sf[0]) + abs(p.z - q.z0 - p.sf[1]) < .02) { p.x = q.x0; p.z = q.z0; p.y = q.y0; } p.shy = false; p.sf.fill(0); } else if (q.kind === 'leash') { p.goal = p.off = 0; p.shy = false; p.sh.fill(0); } else if (q.kind === 'dog' && p.shy) { p.x = q.x0; p.z = q.z0; p.y = p.ground(p.x, p.z); p.shy = false; } } }
  /** where somebody is along the line: s, and d meters to the right of it */
  find(q, C) { const W = C.way, p = q.p, o = this.pt; let s = q.s; for (let k = 0; k < 4; k++) { W.point(s, 0, o); const dx = p.x - o.x, dz = p.z - o.z, e = dx * sin(o.th) - dz * cos(o.th); q.d = dx * cos(o.th) + dz * sin(o.th); s = clampTo(s + e, 0, W.n - 2); if (abs(e) < .4) break; } q.s = s; q.nx = cos(o.th); q.nz = sin(o.th); q.fx = sin(o.th); q.fz = -cos(o.th); }
  /** from where to where across the way somebody can stand at meter s, on the side where he is: into this.lo and this.hi. d as in find */
  room(q, s, C) {
    const d = q.home, w = d < 0 ? -1 : 1; let a = 0, b = 0;
    if (C === this.park) { const t = TRAIL[w > 0 ? 'P1' : 'P-1'], i = floor(s); a = max(digit(t[0], i), digit(t[0], i + 1)) * .2; b = min(digit(t[1], i), digit(t[1], i + 1)) * .2; }
    else if (s < 2786 || s > 5330 && s < 5545 || s > 6126) { const i = min(floor(s), C.half.length - 1), h = C.half[i]; a = h + 1.1; b = min(C.reach[i] + 1.15, h + 2.95); }
    else { const p = q.p, D = northOf(p.x, p.z), J = D > 104, x = westOf(p.x, p.z) + (s - q.s), t = WALK[(J ? 'J' : 'K') + w], i = floor(x - t[0]); a = 7.6 + max(digit(t[1], i), digit(t[1], i + 1)) * .15; b = 7.6 + min(digit(t[2], i), digit(t[2], i + 1)) * .15; }
    if (this.led) a = max(a, abs(d)); /* beside the trail the rules lead the bike past on the inner side (rules/trail-ride.js: c.moving), so everybody steps out, never in */ if (w > 0) { this.lo = max(this.lo, a); this.hi = min(this.hi, b); } else { this.lo = max(this.lo, -b); this.hi = min(this.hi, -a); }
  }
  update(dt, w) {
    const inPark = w.place === 'park', on = inPark || !w.place || w.place === 'street', C = inPark ? this.park : this.skate, L = inPark ? this.trail : this.street, rules = inPark ? this.rules2 : this.rules, S = w.S, ride = w.ride; for (let k = 0; k < FEW; k++) { this.rules[k].s = OFF; this.rules2[k].s = OFF; this.near[k] = null; this.gap[k] = 1e9; }
    if (!on || !S || !C || !C.way) return; if (w.day !== this.day) { this.day = w.day; for (let i = 0; i < L.length; i++) L[i].sure = false; } const s0 = S.s, V = ride?.v ?? 0, way = w.way === -1 ? -1 : 1, jump = abs(s0 - this.last) > 30 || inPark !== this.was; this.last = s0; this.was = inPark; this.led = inPark && !!ride?.c?.moving; if (jump) { this.calm(this.street); this.calm(this.trail); }
    // where he will be: a held key takes him on across the way, without one he soon keeps his line; in the air he flies straight on
    const o = this.pt; C.way.point(clampTo(s0, 0, C.way.n - 2), 0, o); this.vd = jump ? 0 : this.vd + (V * sin(S.th - o.th) - this.vd) * (1 - Math.exp(-dt * 7)); const vd = this.vd, keyed = ride?.lean ? 1.15 : .5, air = ride?.air ? ride.airLeft ?? .4 : 0, d0 = S.d, i0 = min(floor(max(0, s0)), C.way.n - 2), left = inPark ? C.left[i0] : C.reach[i0], right = inPark ? C.right[i0] : C.reach[i0]; this.glad += dt; this.cheer(w, L);
    for (let i = 0; i < L.length; i++) {
      const q = L[i], p = q.p; if (p.gone || abs(q.s - s0) > 170) { if (q.kind === 'walk' && p.goal) p.goal = 0; continue; } const close = abs(q.s - s0) < 60 || q.goal !== 0; if (!close && (this.folk.frame + i) % 4) continue;
      /* while somebody steps aside, `across` stays the direction it was: at a corner it would turn by a right angle from one moment to the next */ const held = q.goal !== 0 || p.shy, nx = q.nx, nz = q.nz; if (q.kind !== 'rest' && q.kind !== 'thing' || !q.sure) { this.find(q, C); if (q.kind === 'rest' || q.kind === 'thing') q.sure = true; } q.bent = held && nx * q.nx + nz * q.nz < .85; if (held) { q.nx = nx; q.nz = nz; }
      // how far he is out of his own way already, and how fast he comes along it
      const off = q.kind === 'walk' ? p.shy && p.row > 0 ? p.ox * q.nx + p.oz * q.nz : 0 : q.kind === 'leash' ? p.row > 0 ? p.off : 0 : q.kind === 'stand' ? p.shy ? p.sf[0] * q.nx + p.sf[1] * q.nz : 0 : q.kind === 'dog' && p.shy ? (p.x - q.x0) * q.nx + (p.z - q.z0) * q.nz : 0; q.home = q.d - off; q.us = q.kind === 'walk' ? q.v * (sin(p.th) * q.fx - cos(p.th) * q.fz) : 0; q.far = (q.s - s0) * way;
      // the nearest dozen go to the riding rules
      const gap = q.far; if (gap > -4 && gap < 62 && abs(q.d) < (inPark ? 5.4 : (C.half[i0] ?? 7.6) + 4.4) && gap < this.gap[FEW - 1]) { let k = FEW - 1; while (k > 0 && this.gap[k - 1] > gap) { this.gap[k] = this.gap[k - 1]; this.near[k] = this.near[k - 1]; k--; } this.gap[k] = gap; this.near[k] = q; }
    }
    for (let k = 0; k < FEW; k++) { const q = this.near[k], r = rules[k]; if (!q) break; q.lean = abs(q.d - d0) < .9 && abs(q.far) < 1.2 ? q.lean + dt : 0; if (q.lean > .45) continue; /* nobody holds him fast in a narrow place */ r.s = q.s; r.side = q.d; r.long = r.wide = q.r; r.high = q.high; r.kind = q.kind === 'thing' ? 'thing' : 'person'; }
    // make room
    for (let i = 0; i < L.length; i++) {
      const q = L[i], p = q.p, moves = q.kind === 'walk' || q.kind === 'stand' || q.kind === 'dog'; if (p.gone || !moves && q.kind !== 'leash' || abs(q.far) > 130) continue;
      if (!q.boss) this.think(q, C, dt, d0, vd, keyed, air, V, way, left, right); else { q.goal = q.boss.split < 99 ? this.part(q, q.boss) : q.boss.goal; q.haste = q.boss.haste; }
      if (q.kind === 'walk') { p.nx = q.nx; p.nz = q.nz; p.goal = q.goal; p.brisk = q.haste ? .46 : .17; if (q.haste && q.goal && abs(q.goal - q.d + q.home) > .15) p.q0 += dt * p.pace * .4; /* whoever is late takes quicker steps */ } else if (q.kind === 'leash') this.trot(q, dt); else if (q.kind === 'stand') this.shuffle(q, dt); else this.hop(q, dt);
    }
  }
  /** is he coming this way? Then to the side where there is room, the shorter way first; whoever has decided stays with it */
  think(q, C, dt, d0, vd, keyed, air, V, way, left, right) {
    const speed = V - q.us * way, t = speed > .5 ? max(0, q.far) / speed : q.far < -.5 ? -1 : 9, soon = SOON[q.kind] ?? 2.4, team = q.team, n = team ? team.length : 1; q.calm += dt;
    let a = q.home, b = q.home, back = q.far; for (let k = 1; k < n; k++) { const e = team[k].home; if (!team[k].p.gone) { if (e < a) a = e; if (e > b) b = e; if (team[k].far > back) back = team[k].far; } }
    const danger = t < soon && back > -1.5, aim = clampTo(d0 + vd * clampTo(t, 0, max(keyed, air)), -left, right); q.haste = danger && t < 2.6; if (q.bent) { q.goal = q.side = 0; q.split = 1e3; return; }
    if (danger && aim > a - NEED && aim < b + NEED || q.side && danger && aim > a - NEED - .5 && aim < b + NEED + .5) {
      const u = q.kind === 'walk' ? sign(q.us) * q.v : 0; this.lo = -99; this.hi = 99; this.room(q, q.s, C); if (u) { this.room(q, q.s + u * 1.2, C); this.room(q, q.s + u * min(max(t, 0), 2.6), C); }
      // a: the member of the group furthest left, b: furthest right
      const R = min(aim + NEED + .15 - a, this.hi - b), Q = max(aim - NEED - .15 - b, this.lo - a), airR = a + R - aim, airL = aim - b - Q; let side = q.side;
      if (R < 0 && b > this.hi || Q > 0 && a < this.lo) { /* he stands outside of the free strip already: he stays, the rules steer around him */ if (!q.side) { q.goal = 0; return; } }
      const okR = airR > NEED - .25, okL = airL > NEED - .25; if (!side) side = okR && okL ? abs(R) <= abs(Q) ? 1 : -1 : okR ? 1 : okL ? -1 : airR > airL ? 1 : -1; else if (side > 0 ? !okR && airL > airR + .5 : !okL && airR > airL + .5) side = -side; if (n < 2) { const e = q.d - aim; if (t < .8 && abs(e) > .12) side = e > 0 ? 1 : -1; else if (q.kind === 'dog' && q.side) side = q.side; }   /* whoever sees him late never goes across in front of him, and a dog does not change its mind */
      if (q.loose && (q.split < 99 || !okR && !okL && t > .5)) { if (q.split > 99) { q.split = aim; q.low = this.lo; q.high0 = this.hi; } q.side = side; q.goal = this.part(q, q); q.calm = 0; return; }
      const goal = side > 0 ? max(R, 0, min(q.goal, this.hi - b)) : min(Q, 0, max(q.goal, this.lo - a)), now = q.d - q.home; if (t < .55 && abs(goal - now) > .15 && abs(q.d - aim) < 2 && (goal - now) * (q.d - aim) < 0) { q.goal = now; q.calm = 0; return; }   /* in the last moment nobody steps in front of him any more */
      q.side = side; if (abs(goal - q.goal) > .12 || !goal !== !q.goal) q.goal = goal; q.calm = 0; return;
    }
    if ((q.side || q.goal) && (q.calm > 1.1 || back < -2.5)) { q.side = 0; q.goal = 0; q.split = 1e3; }   // he is past, or went another way: back to where one was going
  }
  /** a group that finds no room together on either side opens in the middle: each of them to the side where he stands */
  part(q, boss) { const e = q.home - boss.split; return e < 0 ? min(0, max(-NEED - e, min(0, boss.low - q.home))) : max(0, min(NEED - e, max(0, boss.high0 - q.home))); }
  /** a dog on its leash runs over to the side of its owner; its paws are set in animals.js */
  trot(q, dt) { const p = q.p; if (!q.goal && !p.shy) return; if (!p.shy) { p.shy = true; p.off = 0; p.sh.fill(0); p.nx = q.nx; p.nz = q.nz; } p.nx = q.nx; p.nz = q.nz; const e = q.goal - p.off, most = (q.haste ? 1.5 : .6) * dt; p.off += clampTo(e * min(1, dt * 5), -most, most); if (!q.goal && abs(p.off) < .015) { p.off = 0; p.shy = false; } p.sink = p.ground ? clampTo(p.ground(p.x, p.z) - p.y0, -.4, .4) : 0; }
  /** whoever stands takes side steps: first the foot on that side, then the other one after it. sf: how far body, left foot and right foot are from their place, and how high each foot is */
  shuffle(q, dt) {
    const p = q.p, f = p.sf; if (!q.goal && !p.shy) return; if (!p.shy) { p.shy = true; f.fill(0); q.x0 = p.x; q.z0 = p.z; q.y0 = p.y; q.foot = 0; q.step = 1; }
    const gx = q.goal * q.nx, gz = q.goal * q.nz, quick = q.haste ? .17 : .40;
    if (q.step >= 1) {   // both feet are down: is another step needed? One foot goes toward the goal, then the other one closes up to it
      const apart = hypot(f[2] - f[4], f[3] - f[5]) > .03, la = hypot(gx - f[2], gz - f[3]), lb = hypot(gx - f[4], gz - f[5]); if (!apart && la < .05) { if (!q.goal) { p.shy = false; f.fill(0); p.x = q.x0; p.z = q.z0; p.y = q.y0; return; } }
      else { let to = 0, tz = 0; if (apart) { q.foot = la > lb ? 0 : 1; const m = 4 - q.foot * 2; to = f[m]; tz = f[m + 1]; } else { const e = min(1, (q.haste ? .56 : .32) / la); q.foot = cos(p.th) * (gx - f[2]) + sin(p.th) * (gz - f[3]) > 0 ? 1 : 0; const k = 2 + q.foot * 2; to = f[k] + (gx - f[k]) * e; tz = f[k + 1] + (gz - f[k + 1]) * e; } const k = 2 + q.foot * 2; f[8] = f[k]; f[9] = f[k + 1]; f[10] = to; f[11] = tz; q.step = 0; }
    }
    if (q.step < 1) { q.step = min(1, q.step + dt / quick); const k = 2 + q.foot * 2, e = ss(0, 1, q.step); f[k] = f[8] + (f[10] - f[8]) * e; f[k + 1] = f[9] + (f[11] - f[9]) * e; f[6 + q.foot] = q.step >= 1 ? 0 : sin(PI * q.step) * .07; }
    const bx = (f[2] + f[4]) / 2, bz = (f[3] + f[5]) / 2, k = 1 - Math.exp(-dt * 14); f[0] += (bx - f[0]) * k; f[1] += (bz - f[1]) * k; p.x = q.x0 + f[0]; p.z = q.z0 + f[1]; if (p.ground) p.y = p.ground(p.x, p.z);
  }
  /** a dog that sits or stands hops out of the way with all four paws at once, and comes back the same way when it is quiet again */
  hop(q, dt) {
    const p = q.p; if (!p.shy) { if (!q.goal) return; p.shy = true; q.x0 = p.x; q.z0 = p.z; q.hop = 0; q.at = 0; q.to = 0; }
    if (!q.hop) { if (abs(q.goal - q.at) < .1) { if (!q.goal && !q.at) { p.shy = false; p.x = q.x0; p.z = q.z0; p.y = p.ground(p.x, p.z); } return; } q.to = q.at + clampTo(q.goal - q.at, -.75, .75); if (abs(q.goal - q.to) < .1) q.to = q.goal; q.hop = 1e-4; }
    q.hop = min(1, q.hop + dt / .30); const e = q.hop, u = q.at + (q.to - q.at) * e, x = q.x0 + u * q.nx, z = q.z0 + u * q.nz; p.x = x; p.z = z; p.y = p.ground(x, z) + .15 * 4 * e * (1 - e); if (e >= 1) { q.at = q.to; q.hop = 0; p.y = p.ground(x, z); }
  }
  /** a big one was landed: the one or two nearest who see it and have a hand free throw up their arms, the others wave; then not again for a while */
  cheer(w, L) { const news = w.news; if (!news || this.glad < 12) return; for (let i = 0; i < news.length; i++) { const n = news[i]; if (n.what !== 'land' || !n.own || !((n.air ?? 0) > .95 || abs(n.spin ?? 0) > 300 || (w.ride?.tricks ?? 0) > 1)) continue; this.glad = 0; let k = 0; for (let j = 0; j < L.length && k < 2; j++) { const q = L[j], p = q.p; if (q.kind === 'thing' || q.kind === 'dog' || q.kind === 'leash' || p.gone || p.row < 0 || p.dist > 34 || !p.kindly || q.far < -6) continue; p.glad = -.12 * k++; } return; } }
}
