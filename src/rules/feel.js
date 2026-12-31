// The riding rules of feel.md as running code: no drawing, no packages. Port the rules, then make the game pass the same checks.
//   node reference/feel.mjs      prints every check and exits 1 if one fails (needs route.json beside it)
// The browser can import this file as it is: the checks at the end run only in Node.
// DECEMBER 25, asked for by the person this game is for: the rides stay easy, but the riders move fast, as good ones do. So the speeds here are a quarter to a third higher than in reference/feel.mjs
// (skate 10 instead of 8 on the flat, 15 instead of 12 on the steep blocks; bike 10.4 instead of 7.8, and it climbs without losing much, because the park is ridden uphill now; waves 28 % faster), carves get flatter with speed, and the air has room for harder moves. The keys are the same.
// Later that day, asked for too: W is a real sprint (17 to 26 m/s on the board), Space held longer than half a second loads a big jump (two to three meters), and the board stays where the hands leave it instead of going back to its lane.

export const STEP = 1 / 120, RAD = Math.PI / 180;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const near = (x, to, half, dt = STEP) => to + (x - to) * 2 ** (-dt / half);      // glide: half the way in `half` seconds, at any frame rate

export const TUNING = {
  rise:   {full: .45, long: 1.15, counts: .25, step: .09, higher: 4 / 3, sink: 1.6, avenue: .20, small: .12, light: .11},
  skate:  {legs: [3.2, 4.8, 8.4], cruise: 10, down: 6.2, up: 14, gain: .33, fade: .18, more: {cruise: 17.5, down: 8.6, gain: 1.15, bends: 1.22}, floor: 8, cap: 27, turn: 120, grip: 12, turnIn: .10, brake: 5, rattle: 3.5},
  bike:   {legs: [1.8, 2.7, 6.1], cruise: 10.4, down: 5.2, up: 9, gain: .35, fade: .16, more: {cruise: 16.5, down: 6.5, gain: 1.05, bends: 1.16}, floor: 7, cap: 23, turn: 150, grip: 16, turnIn: .07, brake: 4.5, rattle: 1, corner: .62, before: 3, hold: 2.2, reach: 2.3, firm: 3, pump: .9},
  ground: {asphalt: {roll: 1, grip: 1}, dirt: {roll: 1, grip: .9}, gravel: {roll: .96, grip: .75}, chips: {roll: .92, grip: .8}, grass: {roll: .85, grip: .75}, sand: {roll: .75, grip: .6}, steps: {roll: .8, grip: .8}},
  help:   {ahead: 1.5, keyed: 1.1, row: 1.1, room: .75, firm: .5, air: .5, look: [3, .5], sharp: 4, carve: 40, calm: 10.5, steep: 58, lazy: .82, tight: .78, bleed: 2.2, glide: .42, corner: {grip: 3, before: 32, after: 17, slow: 3.2, sees: 120}},
  touch:  {square: 45, hard: 6, keep: .95, least: 4, round: .9},
  air:    {street: {up: 15, down: 19}, trail: {up: 9, down: 11}, softBelow: 1.3, soft: .6, spin: 420, spinRamp: .08},
  style:  {slow: .45, spare: .05, waits: .8, most: 12},   // what the tricks are: tricks.js. As many in one jump as there is air for: each takes its own time. spare: so long before the ground everything is done. waits: a button that has waited longer than this for its turn is forgotten
  slide:  {reach: 2.5, angle: 35, side: 3.5, end: 3.0, low: 1.6, bike: 1.9},
  tow:    {pace: 10.8, wide: 3, wider: 1.4, swing: 2.2, calm: .55, sling: 4},
  roller: {bar: 1.82, high: .6, set: [3, 5]},
  waves:  [{C: 7.2, k0: .82, k1: .055, face: 1.4, wall: 2.6}, {C: 7.9, k0: .84, k1: .055, face: 2.0, wall: 3.6}, {C: 7.6, k0: .83, k1: .055, face: 1.8, wall: 3.2},
           {C: 8.2, k0: .84, k1: .055, face: 2.4, wall: 4.2, hollow: [[7.5, 7], [18.5, 5]]}, {C: 6.8, k0: .82, k1: .055, face: 1.6, wall: 2.9}],
  surf:   {climb: 1.12, whip: 1.9, legs: 3.2, turn: 3.6, heavy: 1.9, least: .64, drive: 5.5, rush: .11, stall: 6, foam: .7, back: 2.4, up: 4.0, top: 9.8, g: 14, dive: 7, low: .30, flat: -.55, lands: .56},   // lands: how high on the face a flight comes down: in front of the lip, which has pitched forward meanwhile, not behind it
  barrel: {deep: 5, opens: 1, closes: 1.5, room: 1.4, soon: 2, rush: 1.35, spit: 2.5, light: -1.3, hand: -2.5, stall: -3.4, lid: .6},
  flow:   {half: 25, hop: .02, rise: .09, crest: .15, style: .05, carve: .01, slide: .03, stumble: 1 / 3, band: [.25, .5, .75], up: 1.2, down: 3},
};

/* ---- the one verb: Space down is sink, Space up is rise ---- */
// held = seconds Space was down. late = seconds since the ground began to fall away (minus: it is still ahead). lift = the upward speed the ground adds there.
// The legs give a modest jump at any moment, and a big one to whoever stays down longer. The ground gives the rest, and only to a rise that meets it.
export const legsAt = (held, legs = TUNING.skate.legs) => { const R = TUNING.rise; return held <= R.full ? mix(legs[0], legs[1], clamp(held / R.full, 0, 1)) : mix(legs[1], legs[2], clamp((held - R.full) / (R.long - R.full), 0, 1)); };
/** how much of the big jump is loaded, 0..1: for body, camera and sound */
export const loaded = held => clamp((held - TUNING.rise.full) / (TUNING.rise.long - TUNING.rise.full), 0, 1);
/** how long Space would have been down for a jump that lasts `air` seconds on the level */
export function heldFor(air, legs = TUNING.skate.legs, g = TUNING.air.street) { const R = TUNING.rise; for (let h = .12; h < R.long; h += .06) if (airTime(0, legsAt(h, legs), g) >= air) return h; return R.long; }
export function riseSpeed(held, late, lift, legs = TUNING.skate.legs) {
  const R = TUNING.rise, own = legsAt(held, legs), helped = Math.abs(late) < R.counts, inStep = Math.abs(late) < R.step;
  return {vy: (helped ? Math.hypot(own, lift) : own) * (inStep ? Math.sqrt(R.higher) : 1), inStep};
}
export const sinkPull = s => s > .008 ? TUNING.rise.sink * 9.81 * s : 0;                // extra speed per second while you are heavy on a down slope
// A trick runs from 0 to 1 in `slow` seconds, at its own pace. held: a grab, kept (at .7) as long as the key is down and there is air for the way back. Only when the ground comes sooner than it looked at the start is it a little quicker: what begins always ends before the wheels touch
export const styleStep = (k, airLeft, held = false, dt = STEP, slow = TUNING.style.slow) => { const last = airLeft - TUNING.style.spare; return held && last > .3 * slow ? Math.max(k, Math.min(.7, k + dt / slow)) : Math.min(1, k + dt * Math.max(1 / slow, (1 - k) / Math.max(last, dt))); };

/* ---- speed: every slope has one it settles at ---- */
// s = sin(slope), plus is down. Smooth the slope over 6 m first.
export const settles = (s, k, more = false) => { const o = more ? k.more : k; return Math.max(k.floor, o.cruise + (s >= 0 ? o.down * (1 - Math.exp(-s / .07)) : k.up * s)); };
// The ride eases toward that speed: quickly up, slowly down, so a hill is still in your legs two blocks later. most = what the next bend allows (with W down a little more: k.more.bends)
export function rollStep(v, s, k, {more = false, less = false, sunk = false, stairs = false, most = Infinity, roll = 1, dt = STEP} = {}) {
  const to = settles(s, k, more) * roll - (stairs ? k.rattle : 0); let a = (to - v) * (v < to ? (more ? k.more : k).gain : k.fade) + (sunk ? sinkPull(s) : 0);
  if (v > most) a = Math.min(a, -1.2 * (k.before ?? TUNING.help.corner.slow)); if (less) a = -k.brake;          // S: nothing pushes, the same braking on any slope. Standing still, the rider sits down until the next key
  return clamp(v + a * dt, 0, k.cap);
}
export const mayRide = (there, meters, slow) => Math.sqrt(there * there + 2 * slow * Math.max(0, meters));   // what you may still ride this far before a bend
export const cornerSpeed = turn => clamp(14.5 - Math.abs(turn) / 20, 8, 13);            // street: turn in degrees, from route.json
export const bendSpeed = (radius, bank = 0, grip = 1, k = TUNING.bike) => { const m = k.corner * grip, b = Math.tan(bank * RAD); return Math.sqrt(9.81 * radius * (m + b) / Math.max(.2, 1 - m * b)); };   // trail

/* ---- steering, and the help that goes with it ---- */
export const turnRate = (v, k, grip = 1) => Math.min(k.turn * RAD, k.grip * grip / Math.max(v, .1));          // radians per second
// The free strip the rider is in, [left, right] in meters from the middle of the street, between everything that stands there in the next seconds.
// d = where the rider is, off = heading minus the street's (radians, plus is right), half = how far the ground goes. things = [{at: meters ahead, side, long, wide: half sizes, row: part of a row of parked cars}]
// A gap in a row counts only if this very path meets it and the row stays open for another second. Otherwise people swing in and end on the next bumper
const SHUT = Array.from({length: 48}, () => [0, 0]);   // what is closed ahead, from left to right, where it overlaps in one piece
export function strip(d, off, v, things, half, seconds = TUNING.help.ahead, left = half) {
  const H = TUNING.help, along = v * Math.cos(off), side = v * Math.sin(off), see = seconds + .08 * Math.abs(side), at = d + side * .3; let n = 0;
  for (const o of things) {
    let l = o.side - o.wide - H.room, r = o.side + o.wide + H.room;
    if (o.at + o.long < -.4 || o.at - o.long > along * (see + (o.row ? H.row : 0)) || l >= half || r <= -left) continue;
    if (o.row) { const t = (o.side - d) / side, at = along * t; if (t > 0 && t < .7 && !things.some(q => q.row && q.side * o.side > 0 && q.at + q.long > at - 2 && q.at - q.long < at + Math.max(6, v))) continue; }
    let k = 0; while (k < n && SHUT[k][1] < l) k++; let m = k; while (m < n && SHUT[m][0] <= r) { l = Math.min(l, SHUT[m][0]); r = Math.max(r, SHUT[m][1]); m++; }   // k..m-1 grow together with it
    if (m > k) { const q = SHUT[k]; q[0] = l; q[1] = r; for (let e = m; e < n; e++) { SHUT[k + 1 + e - m][0] = SHUT[e][0]; SHUT[k + 1 + e - m][1] = SHUT[e][1]; } n -= m - k - 1; } else if (n < SHUT.length) { for (let e = n; e > k; e--) { SHUT[e][0] = SHUT[e - 1][0]; SHUT[e][1] = SHUT[e - 1][1]; } SHUT[k][0] = l; SHUT[k][1] = r; n++; }
  }
  // the gap the rider is heading for; straight at something: around it on the nearer side, rather toward the middle of the street
  let lo = -left, hi = half; for (let k = 0; k < n; k++) { const [l, r] = SHUT[k]; if (r <= at) { lo = Math.max(lo, r); continue; } if (l >= at) { hi = Math.min(hi, l); break; } const a = l > -left + .1 ? at - l + .25 * Math.abs(l) : 1e9, b = r < half - .1 ? r - at + .25 * Math.abs(r) : 1e9; if (a <= b) { hi = Math.min(hi, l); break; } lo = Math.max(lo, r); }
  return lo < hi ? [lo, hi] : [hi, lo];
}
// The steepest angle toward an edge from which the rider can still bend back in time with half the grip
export const steepest = (room, v, k, firm = TUNING.help.firm) => Math.acos(clamp(1 - firm * k.grip * Math.max(0, room) / (v * v), 0, 1));
// How far across the street a held key takes you, in degrees: 36 while you cruise, less and less at speed, so that you cross it just as calmly
export const carveAt = (v, hill = 0) => mix(TUNING.help.carve * clamp(TUNING.help.calm / Math.max(v, 1), .55, 1), TUNING.help.steep * clamp(15 / Math.max(v, 1), .6, 1), hill);
/** how much of a hill the street is here, 0..1, for the skateboard. On a hill one swings across the whole lane, deep and low, and every turn takes speed away (bleed); on a gentle stretch it is a long, lazy S that keeps it. So real riders do it: REVIEW.md, 47 */
export const hilly = s => ease(.045, .115, s);
// One step of steering, returns the new turn rate. lean = -1, 0, 1. aim = the turn that leads back to the line: `sharp` times the angle to a point look[0] + look[1] * v meters ahead on it.
// No key: follow aim. A key: a steady carve, carveAt(v) at most. Either way the strip has the last word, softly
export function steerStep(me, lean, k, {aim = 0, free = [-99, 99], grip = 1, air = false, hill = -1, dt = STEP} = {}) {
  const H = TUNING.help, slope = Math.max(0, hill), most = turnRate(me.v, k, grip) * (air ? H.air : 1), off = me.off / RAD, far = carveAt(me.v, slope) * (hill < 0 ? 1 : mix(.95, 1, slope)), hand = hill < 0 ? 1 : mix(H.lazy, 1, slope), firm = mix(H.firm, H.tight, slope);   // hill: -1 where there is no such difference (the trail)
  const wish = air ? 0 : lean ? lean * most * hand * (lean * off < 0 ? 1 : 1 - ease(far * .55, far, Math.abs(off))) : aim; let want = wish;
  for (const w of [-1, 1]) {
    const room = w > 0 ? free[1] - me.d : me.d - free[0], over = me.off * w - steepest(room, me.v, k, firm), back = room < 0 ? w * aim : -10 * over;
    if (room < 0 || over > (air ? 0 : -.1)) want = w * Math.min(w * want, back);
  }
  return near(me.turn, clamp(want, -most, most), k.turnIn, dt);
}
// Touching something. angle = degrees between your way and its surface. Only a square, fast hit stops the ride, everything else slides along.
// thin = a post or a young tree: a hand goes out and the rider swings past, it never stops anyone.
// A row of parked cars is one smooth wall along the street, gaps and bumpers included: take the angle to the street. No carve is steeper than 36 degrees, so a row stops nobody either.
// What is left is whatever stands in the road by itself: a double-parked car, a bin. Round its corners by 0.9 m
export function touch(v, angle, thin = false) { const T = TUNING.touch, a = angle * RAD, stop = !thin && angle >= T.square && v * Math.sin(a) >= T.hard; return {stop, v: stop ? 0 : Math.max(Math.min(v, T.least), v * Math.cos(a) * T.keep)}; }
// The stumble, one second: step off, three quick steps past the thing, hop back on
export const stepOff = t => t < .15 ? {do: 'step off', v: 3} : t < .75 ? {do: 'run', step: 1 + Math.floor((t - .15) / .2), v: 3.6} : t < 1 ? {do: 'hop on', v: mix(3.6, 6.5, (t - .75) / .25)} : {do: 'ride', v: 6.5};

/* ---- what the rider adds by himself: easy hands, fast feet. None of it needs a key of its own, none of it can go wrong ---- */
//   manual 0..1   after a landed move he rolls on two wheels for a moment, until a key or the next edge
//   drift -1..1   a carve held at speed, or a sharp bend: the tail slides, he hangs into the turn (plus is right)
//   tuck 0..1     downhill with W: small and low, out of the wind. Fast and downhill with no key at all: the same, after a moment
//   drive 0..1    W is down and does something: he pushes, again and again; on the bike the legs work hard. Which of the two, tuck or drive, says the slope (downhill)
//   tweak 0..1    a grab held on: it gets bigger
export const flourish = o => Object.assign(o, {manual: 0, drift: 0, tuck: 0, drive: 0, tweak: 0, hill: 0, falls: false, flair: 0, alone: 0, tricks: 0, again: false, slow: TUNING.style.slow});
const S4 = {manual: [.09, .06], drift: [.13, .09], tuck: [.28, .10], drive: [.06, .08], tweak: [.13, .06]};
export const flourishStep = (o, name, to, dt = STEP) => { const [on, off] = S4[name], v = near(o[name], to, Math.abs(to) > Math.abs(o[name]) ? on : off, dt); o[name] = Math.abs(v) < 1e-3 && !to ? 0 : v; };

/** the slope of the last quarter of a second, so that no swell in the road counts, and whether it goes downhill enough to make oneself small */
export const downhill = (o, slope, dt = STEP) => { o.hill = near(o.hill, slope, .25, dt); return o.falls = o.hill > (o.falls ? .022 : .034); };

/* ---- in the air ---- */
export const fall = (vy, g = TUNING.air.street, dt = STEP) => vy - (vy > 0 ? g.up : g.down) * (Math.abs(vy) < TUNING.air.softBelow ? TUNING.air.soft : 1) * dt;
// Seconds until the wheels touch. ground(t) = its height where you will be t seconds from now: fly ahead over the real ground, every step. climb: how fast the ground itself rises or falls away under you; whoever still leaves it faster than that touches nothing (on the long stairs the edge of the next step is in the way for a moment, and every jump there began with the look of a landing)
export function airTime(y, vy, g = TUNING.air.street, ground = () => 0, climb = Infinity) { let t = 0; const dt = 1 / 60; while (t < 6) { vy = fall(vy, g, dt); y += vy * dt; t += dt; if (y <= ground(t) && vy < climb + .5) break; } return t; }
// Turning, s = {angle, rate} in degrees. A held key turns on only while the next half turn can still be finished. Let go, and past 45 degrees it goes on, before that it comes back. Every landing is straight
export function spinStep(s, lean, airLeft, dt = STEP) {
  const A = TUNING.air, most = 2 * A.spin / A.spinRamp * dt, next = lean * 180 * Math.floor(lean * s.angle / 180 + 1.05); let to = lean * A.spin;
  if (!lean || Math.abs(next - s.angle) > A.spin * (airLeft - .08)) { const way = Math.sign(s.rate) || 1, goal = way * 180 * Math.floor((way * (s.angle + s.rate * .04) + 135) / 180); to = clamp((goal - s.angle) / Math.max(airLeft * .6, .03), -1.3 * A.spin, 1.3 * A.spin); }
  s.rate += clamp(to - s.rate, -most, most); s.angle += s.rate * dt; return s;
}

/* ---- coming down on a rail, a curb, a garden wall ---- */
// Seconds until a jump comes down to something `high`, or null if it never gets above it
export function comesDown(vy, high, g = TUNING.air.street) { let y = 0, t = 0, over = false; const dt = 1 / 120; while (t < 3) { vy = fall(vy, g, dt); y += vy * dt; t += dt; if (y > high + .05) over = true; else if (vy < 0 && y <= high) return over ? t : null; } return null; }
// Asked once, at the rise. side = meters to the thing's line, angle = degrees between your way and it, t = seconds until you come down to its height, from / to = how far ahead it begins and ends, v = speed.
// Returns the sideways speed that brings you down on it, or null. You stay on by yourself; sink and rise to hop off early
export function slideCatch({side, angle, t, from, to, v, reach = TUNING.slide.reach}) { const S = TUNING.slide, there = side - v * Math.sin(angle * RAD) * t; return Math.min(Math.abs(side), Math.abs(there)) <= reach && Math.abs(angle) <= S.angle && v * t > from + .5 && v * t < to - 2 && Math.abs(side / t) <= S.side ? side / t : null; }
export const sway = (t, seed = 0) => (.16 + .3 * (1 - 2 ** (-t / 2.5))) * (.62 * Math.sin(2.3 * t + seed) + .38 * Math.sin(3.7 * t + 2 * seed + 1));   // balance is a picture only, for hips and arms

/* ---- the tow: behind the neighbor's cargo bike, swinging like a water skier ---- */
// t = {d, vd}: meters beside her track. Returns t. She rides at tow.pace, faster than you would roll alone. A rise hops here too, the strap stays in your hand. Rise in the last second before the crest and you let go of it: add tow.sling to your speed
export function towStep(t, lean, sunk, dt = STEP) { const T = TUNING.tow, to = lean * T.wide * (sunk ? T.wider : 1); t.vd += (T.swing ** 2 * (to - t.d) - 2 * T.calm * T.swing * t.vd) * dt; t.d += t.vd * dt; return t; }

/* ---- the trail ---- */
// It holds you: a soft spring to your line, no overshoot. bend = 1 / radius of the trail a tenth of a second ahead (plus is right). line = meters from the middle where you want to be: A and D move it (lineStep), as far as trees, water and walls leave room
export const trailTurn = (d, off, v, bend, line = 0, hold = TUNING.bike.hold) => v * bend - 2 * hold * off - hold ** 2 * (d - line) / Math.max(v, 2);
/** where the line goes in one step. A key: always `reach` meters ahead of you to that side. No key: it stays where you left it. Beside the tread the ground is rough, so after a moment it comes back onto its edge; and after a long while with no hands at all, slowly, to the middle */
export function lineStep(me, lean, room, half, k = TUNING.bike, dt = STEP) {
  if (lean) { me.line = clamp(me.d + lean * k.reach, room[0], room[1]); me.loose = 0; } else { if (me.loose === 0) me.line = me.d + me.v * Math.sin(me.off) * TUNING.help.glide; me.loose += dt; const e = Math.max(.15, half - .3); if (me.loose > .7 && Math.abs(me.line) > e) me.line = near(me.line, Math.sign(me.line) * e, 1.1, dt); if (me.loose > 7) me.line = near(me.line, 0, 3.5, dt); me.line = clamp(me.line, room[0], room[1]); }
  return me.line; }
// One step up and down. b = {y, vy, air}, y = height of the ground under the wheels, climb = how fast that changes. Where the ground drops away faster than you fall, you float; b.hit is how hard you touch
export function floatStep(b, y, climb, dt = STEP) { const vy = fall(b.vy, TUNING.air.trail, dt), up = b.y + (b.vy + vy) / 2 * dt; b.hit = 0; if (up > y + 1e-6) { b.y = up; b.vy = vy; b.air += dt; } else { if (b.air > .1) b.hit = climb - b.vy; b.y = y; b.vy = climb; b.air = 0; } return b; }
export const pumpGain = (v, share, k = TUNING.bike) => k.pump * (1 - v / 18) * share;    // speed from one roller. share = how much of its down side you were sunk

/* ---- the wave, in its own frame ---- */
// p = meters ahead of the curl, h = place on the face (1 is the lip, 0 is w.wall meters below it along the water), a = heading (0 along the wave, up is plus), curl = the curl's own place along the crest
export const waveStart = w => ({p: 6, h: .5, a: 0, v: w.C, turn: 0, air: 0, t: 0, curl: 0, into: 0, held: 0, up: 0, inStep: false, doing: 'trim', lost: '', done: 0});
// The hollow: how far back behind the curl the roof reaches, in meters, t seconds after a section of T seconds opened. It opens, holds, and slides shut from behind
export const roofAt = (t, T, B = TUNING.barrel) => t < 0 || t > T ? 0 : B.deep * Math.min(1, t / B.opens, (T - t) / B.closes);
export const hollowAt = (w, t) => { const B = TUNING.barrel, c = (w.hollow ?? []).find(([at, T]) => t >= at && t < at + T); return {roof: c ? roofAt(t - c[0], c[1]) : 0, closing: !!c && t - c[0] > c[1] - B.closes, soon: (w.hollow ?? []).some(([at]) => t < at && t > at - B.soon)}; };
// input = {lean: -1 drops, 1 climbs, sink: Space is down, more: W, less: S, aim: a heading that a trick asks for, quick: how much harder it turns}. s.doing tells the body what it does: trim, sink, rise, lip, hand
// The board stays at the height where the hands left it, for a while; A held leads out onto the flat water in front of the wave, as far as `flat` (h below 0)
// Nobody is caught: the curl runs slower when it comes close, and the hollow lets everyone out. One way to fall: S and A held, back into the white water
export function waveStep(s, input, w, dt = STEP) {
  const B = TUNING.barrel, S = TUNING.surf, {lean = 0, sink = false, more = false, less = false} = input, {roof, closing, soon} = hollowAt(w, s.t), reach = Math.max(0, roof - B.room), inside = roof > 0 && s.p < .5; s.t += dt;
  // Space. Down: heavy, down the face for speed. Up again: a glide to the lip and into the air, higher the longer it was down. In the hollow it is a hand in the wall
  // Once let go, the board is on its way: pressing again on the way up does not turn it back, and what is pressed in the air only gets ready for the landing
  if (s.air > 0) s.held = sink ? Math.min(.3, s.held + dt) : 0; else if (s.up > 0) s.held = 0; else if (sink) s.held += dt; else if (s.held > 0) { if (s.doing !== 'hand') { s.up = 1.6; s.inStep = s.h < S.low; s.load = loaded(s.held); s.pressed = s.held; } s.held = 0; } s.up = Math.max(0, s.up - dt);
  s.doing = s.air > 0 ? 'lip' : s.up ? 'rise' : sink && inside ? 'hand' : sink ? 'sink' : 'trim';
  const back = less && lean < 0 && !roof && !soon, hollow = (roof > 0 || soon) && !closing && !more, along = s.air > 0 ? .8 * s.v : s.v * Math.cos(s.a), into = s.into > S.foam;
  const deep = soon ? .6 : Math.max(-reach, s.doing === 'hand' ? B.hand : less ? B.stall : B.light);
  let chase = w.C * (clamp(w.k0 + w.k1 * s.p, .5, 1.15) + (more ? S.rush * clamp(s.p - 5, 0, 8) : 0));       // the curl chases harder the further ahead you are, and hardest whoever sprints (W)
  if (hollow) chase = Math.max(chase, Math.min(B.rush * w.C, along + 1.2 * (s.p - deep)));                   // a hollow section runs faster, and its roof comes over you
  if (!into) chase = Math.min(chase, Math.max(.3 * w.C, along + 3 * (s.p + reach) - (closing && s.p < 0 ? B.deep / B.closes : 0)));   // and the wave waits for you, or blows you out
  s.curl += chase * dt; s.p += (along - chase) * dt; if (!into) s.p = Math.max(s.p, Math.min(-reach - .6, s.p + 4 * dt));   // (at 4 m/s, or whoever turns back out of the white water jumps forward) draw the break at curl: the rider is at curl + p along the crest
  if (s.air > 0) { if ((s.air -= dt) <= 0) { s.h = S.lands; s.a = -.5; s.turn = 0; } return true; }
  const low = soon || (roof > 0 && s.p < 4), lid = low ? B.lid : .97, high = low && s.h > lid;              // near the hollow nobody stays on the upper wall, where it stands upright
  if (lean) { s.line = s.h; s.loose = 0; } else { s.loose = (s.loose ?? 9) + dt; if (s.loose > 1.6 || roof > 0 || soon || s.up || sink) s.line = near(s.line ?? .52, .52, s.loose > 1.6 ? 1.4 : .4, dt); }   // where the hands left it it stays a while
  const out = lean < 0 && !low ? S.flat : .02, top = 1.2 * clamp((lid - s.h) / .22, 0, 1), foot = -1.2 * clamp((s.h - out) / .18, 0, 1), trim = clamp(((s.line ?? .52) + .10 * Math.sin(.8 * s.t) - s.h) * 2, -.5, .5);   // hands off, the board wanders gently up and down
  const to = input.aim !== undefined && !low ? (input.aim > 0 ? Math.min(input.aim, Math.max(top, input.aim > 1.6 ? input.aim : 0)) : Math.max(input.aim, foot)) : back ? -S.back : high ? trim : s.doing === 'rise' ? low ? Math.min(.95, top) : S.climb : s.doing === 'sink' ? foot : s.doing !== 'trim' ? trim : lean > 0 ? top : lean < 0 ? foot : trim;
  const most = S.turn * Math.min(1, s.v / 5) * (high ? 1.6 : to === trim ? .5 : 1) * (Math.abs(s.a) > 1.25 && Math.abs(to) < 1.25 ? 1.6 : 1) * (input.aim !== undefined ? input.quick ?? 1.6 : s.up && !low ? S.whip : 1); s.turn = near(s.turn, clamp((to - s.a) * (s.up && !low ? 9 : 6), -most, most), s.up && !low ? .035 : .055, dt); s.a += s.turn * dt;
  const sin = Math.sin(s.a), P = s.p <= 3 ? .80 + .067 * Math.max(-3, s.p) : Math.exp(-(((s.p - 3) / 8) ** 2)), L = s.h < 0 ? .60 + .5 * s.h : .60 + .40 * Math.sin(Math.PI * Math.min(1, 1.05 * s.h));   // out on the flat water nothing pushes
  const brake = (less && !back) || (hollow && s.p > .3 && s.v > .8 * w.C), heavy = s.doing === 'sink' && sin < 0 ? S.heavy : 1.2;
  s.v = Math.max(S.least * w.C, s.v + (-S.dive * sin * (sin > 0 ? .7 : heavy) + .045 * (1.2 * w.C) ** 2 * P * L - .045 * s.v * s.v - .04 * Math.abs(s.turn) * s.v + (more ? S.drive : 0) - (brake ? S.stall : 0) + (closing && s.p < 0 ? B.spit : 0)) * dt);
  s.h = clamp(s.h + (s.v * sin + (s.up && !low && sin > 0 ? S.legs * sin : 0)) / w.wall * dt, S.flat, 1);   // on the way up the legs push along: the lip is there half a second after the thumb has let go
  if (s.up && s.h > .97) { s.air = 2 * Math.min(S.top, Math.max(S.up, .92 * s.v * sin + (s.boost ?? 0)) * (.72 + .76 * (s.load ?? 0)) * (s.inStep ? Math.sqrt(TUNING.rise.higher) : 1)) / S.g; s.last = {air: s.air, inStep: s.inStep}; s.up = 0; s.boost = 0; }   // only a rise leaves the lip
  s.into = s.p < .5 - reach && back && s.a < -1.35 ? s.into + dt : Math.max(0, s.into - 2 * dt); if (s.into > S.foam + .3) s.lost = 'white water';
  s.done = less && !back && !inside && !soon ? s.done + dt : 0; if (s.done > 1.5) s.lost = 'sat down';       // S held: let the wave go and sit on the board
  return !s.lost;
}

/* ---- flow: a quiet number, 0 to 1. Nobody ever sees it ---- */
export const flowStart = () => ({value: 0, felt: 0});
// did = what just happened: 'hop' (any rise), 'rise' (one in step), 'style', 'stumble'. during = what lasts: 'carve' (a long clean one), 'slide' (also inside the wave), 'wait' (paddling, sitting, a pause: nothing fades)
export function flowStep(f, did = [], during = '', dt = STEP) {
  const F = TUNING.flow; if (during !== 'wait') f.value = f.value * 2 ** (-dt / F.half) + (during ? F[during] * dt : 0);
  for (const what of did) f.value = what === 'stumble' ? f.value * (1 - F.stumble) : f.value + F[what]; f.value = Math.min(1, f.value);
  f.felt = near(f.felt, f.value, f.value > f.felt ? F.up : F.down, dt); return f;       // everything you hear and see follows `felt`
}
export const flowGives = (f, opening = false) => { const [a, b, c] = TUNING.flow.band.map(at => opening ? 1 : ease(at - .06, at + .06, f)); return {drums: a, rhythm: b, lead: c, birds: opening ? ease(.69, .81, f) : c, wind: mix(.4, 1, f), loose: f, dust: mix(.5, 1, f)}; };   // opening = the first half minute of a new stretch: the whole band plays, however you ride. Organ, bass and a shaker always play, and the organ always hums the tune
