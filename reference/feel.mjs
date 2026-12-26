// The riding rules of feel.md as running code: no drawing, no packages. Port the rules, then make the game pass the same checks.
//   node reference/feel.mjs      prints every check and exits 1 if one fails (needs route.json beside it)
// The browser can import this file as it is: the checks at the end run only in Node.

export const STEP = 1 / 120, RAD = Math.PI / 180;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const near = (x, to, half, dt = STEP) => to + (x - to) * 2 ** (-dt / half);      // glide: half the way in `half` seconds, at any frame rate

export const TUNING = {
  rise:   {full: .45, counts: .25, step: .09, higher: 4 / 3, sink: 1.6, avenue: .25, small: .15, light: .13},
  skate:  {legs: [3.2, 4.8], cruise: 8, down: 4.4, up: 14, gain: .35, fade: .18, more: {cruise: 9.5, down: 5.5, gain: .5}, floor: 6.5, cap: 15, turn: 120, grip: 10, turnIn: .10, brake: 4, rattle: 1.5},
  bike:   {legs: [1.8, 2.7], cruise: 7.8, down: 4.5, up: 12, gain: .35, fade: .16, more: {cruise: 9.2, down: 5, gain: .5}, floor: 5.5, cap: 13, turn: 150, grip: 14, turnIn: .07, brake: 3.5, rattle: .5, corner: .45, before: 2.2, hold: 2.2, wide: 1.2, pump: .9},
  ground: {asphalt: {roll: 1, grip: 1}, dirt: {roll: 1, grip: .9}, gravel: {roll: .96, grip: .75}, chips: {roll: .92, grip: .8}, grass: {roll: .85, grip: .75}, sand: {roll: .75, grip: .6}, steps: {roll: .8, grip: .8}},
  help:   {ahead: 1.5, keyed: 1.1, row: 1.1, room: .75, firm: .5, air: .5, look: [3, .5], sharp: 4, carve: 36, corner: {grip: 3, before: 25, after: 15, slow: 2.5}},
  touch:  {square: 45, hard: 6, keep: .95, least: 4, round: .9},
  air:    {street: {up: 15, down: 19}, trail: {up: 9, down: 11}, softBelow: 1.3, soft: .6, spin: 420, spinRamp: .08},
  style:  {quick: .25, slow: .45, spare: .06},
  slide:  {reach: 2.5, angle: 35, side: 3.5, end: 3.0},
  tow:    {pace: 9, wide: 3, wider: 1.4, swing: 2.2, calm: .55, sling: 3},
  roller: {bar: 1.82, high: .6, set: [3, 5]},
  waves:  [{C: 5.6, k0: .82, k1: .055, face: 1.4, wall: 2.6}, {C: 6.2, k0: .84, k1: .055, face: 2.0, wall: 3.6}, {C: 5.9, k0: .83, k1: .055, face: 1.8, wall: 3.2},
           {C: 6.4, k0: .84, k1: .055, face: 2.4, wall: 4.2, hollow: [[9, 7], [22, 5]]}, {C: 5.3, k0: .82, k1: .055, face: 1.6, wall: 2.9}],
  surf:   {turn: 3, heavy: 1.9, least: .64, drive: 1.2, stall: 5, foam: .7, back: 2.4, up: 4.0, g: 14, long: .8, low: .30, shoulder: 3.5},
  barrel: {deep: 5, opens: 1, closes: 1.5, room: 1.4, soon: 2, rush: 1.35, spit: 2.5, light: -1.3, hand: -2.5, stall: -3.4, lid: .6},
  flow:   {half: 25, hop: .02, rise: .09, style: .05, carve: .01, slide: .03, stumble: 1 / 3, band: [.25, .5, .75], up: 1.2, down: 3},
};

/* ---- the one verb: Space down is sink, Space up is rise ---- */
// held = seconds Space was down. late = seconds since the ground began to fall away (minus: it is still ahead). lift = the upward speed the ground adds there.
// The legs give a modest jump at any moment. The ground gives the rest, and only to a rise that meets it.
export function riseSpeed(held, late, lift, legs = TUNING.skate.legs) {
  const R = TUNING.rise, own = mix(...legs, clamp(held / R.full, 0, 1)), helped = Math.abs(late) < R.counts, inStep = Math.abs(late) < R.step;
  return {vy: (helped ? Math.hypot(own, lift) : own) * (inStep ? Math.sqrt(R.higher) : 1), inStep};
}
export const sinkPull = s => s > .008 ? TUNING.rise.sink * 9.81 * s : 0;                // extra speed per second while you are heavy on a down slope
// Space pressed in the air: a style if there is time for one, otherwise the knees get ready for the landing
export const styleFits = airLeft => airLeft >= TUNING.style.quick + TUNING.style.spare;
// A style that begins always ends before the wheels touch. k runs from 0 to 1. held: a grab, kept as long as the key is down and there is air
export const styleStep = (k, airLeft, held = false, dt = STEP) => { const S = TUNING.style, last = airLeft - S.spare; return held && last > .12 ? Math.min(.7, k + dt / .18) : Math.min(1, k + dt * Math.max(1 / S.slow, (1 - k) / Math.max(last, dt))); };

/* ---- speed: every slope has one it settles at ---- */
// s = sin(slope), plus is down. Smooth the slope over 6 m first.
export const settles = (s, k, more = false) => { const o = more ? k.more : k; return Math.max(k.floor, o.cruise + (s >= 0 ? o.down * (1 - Math.exp(-s / .07)) : k.up * s)); };
// The ride eases toward that speed: quickly up, slowly down, so a hill is still in your legs two blocks later. most = what the next bend allows
export function rollStep(v, s, k, {more = false, less = false, sunk = false, stairs = false, most = Infinity, roll = 1, dt = STEP} = {}) {
  const to = settles(s, k, more) * roll - (stairs ? k.rattle : 0); let a = (to - v) * (v < to ? (more ? k.more : k).gain : k.fade) + (sunk ? sinkPull(s) : 0);
  if (v > most) a = Math.min(a, -1.2 * (k.before ?? TUNING.help.corner.slow)); if (less) a = -k.brake;          // S: nothing pushes, the same braking on any slope. Standing still, the rider sits down until the next key
  return clamp(v + a * dt, 0, k.cap);
}
export const mayRide = (there, meters, slow) => Math.sqrt(there * there + 2 * slow * Math.max(0, meters));   // what you may still ride this far before a bend
export const cornerSpeed = turn => clamp(12.5 - Math.abs(turn) / 24, 7, 11);            // street: turn in degrees, from route.json
export const bendSpeed = (radius, bank = 0, grip = 1, k = TUNING.bike) => { const m = k.corner * grip, b = Math.tan(bank * RAD); return Math.sqrt(9.81 * radius * (m + b) / Math.max(.2, 1 - m * b)); };   // trail

/* ---- steering, and the help that goes with it ---- */
export const turnRate = (v, k, grip = 1) => Math.min(k.turn * RAD, k.grip * grip / Math.max(v, .1));          // radians per second
// The free strip the rider is in, [left, right] in meters from the middle of the street, between everything that stands there in the next seconds.
// d = where the rider is, off = heading minus the street's (radians, plus is right), half = how far the ground goes. things = [{at: meters ahead, side, long, wide: half sizes, row: part of a row of parked cars}]
// A gap in a row counts only if this very path meets it and the row stays open for another second. Otherwise people swing in and end on the next bumper
export function strip(d, off, v, things, half, seconds = TUNING.help.ahead) {
  const H = TUNING.help, along = v * Math.cos(off), side = v * Math.sin(off); let lo = -half, hi = half;
  for (const o of things) {
    const l = o.side - o.wide - H.room, r = o.side + o.wide + H.room;
    if (o.at + o.long < -.4 || o.at - o.long > along * (seconds + (o.row ? H.row : 0)) || l >= hi || r <= lo) continue;
    if (o.row) { const t = (o.side - d) / side, at = along * t; if (t > 0 && t < .7 && !things.some(q => q.row && q.side * o.side > 0 && q.at + q.long > at - 2 && q.at - q.long < at + Math.max(6, v))) continue; }
    if (d <= o.side ? l > lo || r >= hi : r >= hi) hi = l; else lo = r;
  }
  return [lo, hi];
}
// The steepest angle toward an edge from which the rider can still bend back in time with half the grip
export const steepest = (room, v, k) => Math.acos(clamp(1 - TUNING.help.firm * k.grip * Math.max(0, room) / (v * v), 0, 1));
// One step of steering, returns the new turn rate. lean = -1, 0, 1. aim = the turn that leads back to the line: `sharp` times the angle to a point look[0] + look[1] * v meters ahead on it.
// No key: follow aim. A key: a steady carve, 36 degrees at most. Either way the strip has the last word, softly
export function steerStep(me, lean, k, {aim = 0, free = [-99, 99], grip = 1, air = false, dt = STEP} = {}) {
  const H = TUNING.help, most = turnRate(me.v, k, grip) * (air ? H.air : 1), off = me.off / RAD;
  const wish = air ? 0 : lean ? lean * most * (lean * off < 0 ? 1 : 1 - ease(H.carve - 16, H.carve, Math.abs(off))) : aim; let want = wish;
  for (const w of [-1, 1]) {
    const room = w > 0 ? free[1] - me.d : me.d - free[0], over = me.off * w - steepest(room, me.v, k), back = room < 0 ? w * aim : -10 * over;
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

/* ---- in the air ---- */
export const fall = (vy, g = TUNING.air.street, dt = STEP) => vy - (vy > 0 ? g.up : g.down) * (Math.abs(vy) < TUNING.air.softBelow ? TUNING.air.soft : 1) * dt;
// Seconds until the wheels touch. ground(t) = its height where you will be t seconds from now: fly ahead over the real ground, every step
export function airTime(y, vy, g = TUNING.air.street, ground = () => 0) { let t = 0; const dt = 1 / 60; while (t < 6) { vy = fall(vy, g, dt); y += vy * dt; t += dt; if (y <= ground(t)) break; } return t; }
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
export function slideCatch({side, angle, t, from, to, v}) { const S = TUNING.slide; return Math.abs(side) <= S.reach && Math.abs(angle) <= S.angle && v * t > from + .5 && v * t < to - 2 && Math.abs(side / t) <= S.side ? side / t : null; }
export const sway = (t, seed = 0) => (.16 + .3 * (1 - 2 ** (-t / 2.5))) * (.62 * Math.sin(2.3 * t + seed) + .38 * Math.sin(3.7 * t + 2 * seed + 1));   // balance is a picture only, for hips and arms

/* ---- the tow: behind the neighbor's cargo bike, swinging like a water skier ---- */
// t = {d, vd}: meters beside her track. Returns t. She rides at tow.pace, faster than you would roll alone. A rise hops here too, the strap stays in your hand. Rise in the last second before the crest and you let go of it: add tow.sling to your speed
export function towStep(t, lean, sunk, dt = STEP) { const T = TUNING.tow, to = lean * T.wide * (sunk ? T.wider : 1); t.vd += (T.swing ** 2 * (to - t.d) - 2 * T.calm * T.swing * t.vd) * dt; t.d += t.vd * dt; return t; }

/* ---- the trail ---- */
// It holds you: a soft spring to your line, no overshoot. bend = 1 / radius of the trail a tenth of a second ahead (plus is right). A and D move your line `wide` meters; let go and it drifts back to the middle
export const trailTurn = (d, off, v, bend, lean = 0, k = TUNING.bike) => v * bend - 2 * k.hold * off - k.hold ** 2 * (d - lean * k.wide) / Math.max(v, 2);
// One step up and down. b = {y, vy, air}, y = height of the ground under the wheels, climb = how fast that changes. Where the ground drops away faster than you fall, you float; b.hit is how hard you touch
export function floatStep(b, y, climb, dt = STEP) { const vy = fall(b.vy, TUNING.air.trail, dt), up = b.y + (b.vy + vy) / 2 * dt; b.hit = 0; if (up > y + 1e-6) { b.y = up; b.vy = vy; b.air += dt; } else { if (b.air > .1) b.hit = climb - b.vy; b.y = y; b.vy = climb; b.air = 0; } return b; }
export const pumpGain = (v, share, k = TUNING.bike) => k.pump * (1 - v / 14) * share;    // speed from one roller. share = how much of its down side you were sunk

/* ---- the wave, in its own frame ---- */
// p = meters ahead of the curl, h = place on the face (1 is the lip, 0 is w.wall meters below it along the water), a = heading (0 along the wave, up is plus), curl = the curl's own place along the crest
export const waveStart = w => ({p: 6, h: .5, a: 0, v: w.C, turn: 0, air: 0, t: 0, curl: 0, into: 0, held: 0, up: 0, inStep: false, doing: 'trim', lost: '', done: 0});
// The hollow: how far back behind the curl the roof reaches, in meters, t seconds after a section of T seconds opened. It opens, holds, and slides shut from behind
export const roofAt = (t, T, B = TUNING.barrel) => t < 0 || t > T ? 0 : B.deep * Math.min(1, t / B.opens, (T - t) / B.closes);
export const hollowAt = (w, t) => { const B = TUNING.barrel, c = (w.hollow ?? []).find(([at, T]) => t >= at && t < at + T); return {roof: c ? roofAt(t - c[0], c[1]) : 0, closing: !!c && t - c[0] > c[1] - B.closes, soon: (w.hollow ?? []).some(([at]) => t < at && t > at - B.soon)}; };
// input = {lean: -1 drops, 1 climbs, sink: Space is down, more: W, less: S}. s.doing tells the body what it does: trim, sink, rise, lip, nose, hand
// Nobody is caught: the curl runs slower when it comes close, and the hollow lets everyone out. One way to fall: S and A held, back into the white water
export function waveStep(s, input, w, dt = STEP) {
  const B = TUNING.barrel, S = TUNING.surf, {lean = 0, sink = false, more = false, less = false} = input, {roof, closing, soon} = hollowAt(w, s.t), reach = Math.max(0, roof - B.room), inside = roof > 0 && s.p < .5; s.t += dt;
  // Space. Down: heavy, down the face for speed. Up again: a glide to the lip and a moment over it. Held longer than `long`, the place picks the style: a hand in the hollow wall, a walk to the nose on the open shoulder
  if (sink) { s.held += dt; if (s.held > .05) s.up = 0; } else if (s.held > 0) { if (s.doing !== 'nose' && s.doing !== 'hand') { s.up = 1.6; s.inStep = s.h < S.low; } s.held = 0; } s.up = Math.max(0, s.up - dt);
  s.doing = s.air > 0 ? 'lip' : sink && inside ? 'hand' : sink && s.held > S.long && s.p > (s.doing === 'nose' ? 1.5 : S.shoulder) && !soon ? 'nose' : sink ? 'sink' : s.up ? 'rise' : 'trim';
  const back = less && lean < 0 && !roof && !soon, hollow = (roof > 0 || soon) && !closing && !more, along = s.air > 0 ? .8 * s.v : s.v * Math.cos(s.a), into = s.into > S.foam;
  const deep = soon ? .6 : Math.max(-reach, s.doing === 'hand' ? B.hand : less ? B.stall : B.light);
  let chase = w.C * clamp(w.k0 + w.k1 * s.p, .5, 1.15);                                                      // the curl chases harder the further ahead you are
  if (hollow) chase = Math.max(chase, Math.min(B.rush * w.C, along + 1.2 * (s.p - deep)));                   // a hollow section runs faster, and its roof comes over you
  if (!into) chase = Math.min(chase, Math.max(.3 * w.C, along + 3 * (s.p + reach) - (closing && s.p < 0 ? B.deep / B.closes : 0)));   // and the wave waits for you, or blows you out
  s.curl += chase * dt; s.p += (along - chase) * dt; if (!into) s.p = Math.max(s.p, -reach - .6);            // draw the break at curl: the rider is at curl + p along the crest
  if (s.air > 0) { if ((s.air -= dt) <= 0) { s.h = .9; s.a = -.5; s.turn = 0; } return true; }
  const low = soon || (roof > 0 && s.p < 4), lid = low ? B.lid : .97, high = low && s.h > lid;              // near the hollow nobody stays on the upper wall, where it stands upright
  const top = 1.2 * clamp((lid - s.h) / .22, 0, 1), foot = -1.2 * clamp((s.h - .02) / .18, 0, 1), trim = clamp((.52 + .10 * Math.sin(.8 * s.t) - s.h) * 2, -.5, .5);   // hands off, the board wanders gently up and down
  const to = back ? -S.back : high ? trim : s.doing === 'rise' ? Math.min(.95, low ? top : 1) : s.doing === 'sink' ? foot : s.doing !== 'trim' ? trim : lean > 0 ? top : lean < 0 ? foot : trim;
  const most = S.turn * Math.min(1, s.v / 5) * (high ? 1.6 : to === trim ? .5 : 1) * (Math.abs(s.a) > 1.25 && Math.abs(to) < 1.25 ? 1.6 : 1); s.turn = near(s.turn, clamp((to - s.a) * 6, -most, most), .055, dt); s.a += s.turn * dt;
  const sin = Math.sin(s.a), P = s.p <= 3 ? .80 + .067 * Math.max(-3, s.p) : Math.exp(-(((s.p - 3) / 8) ** 2)), L = .60 + .40 * Math.sin(Math.PI * Math.min(1, 1.05 * s.h));
  const brake = (less && !back) || (hollow && s.p > .3 && s.v > .8 * w.C), heavy = s.doing === 'sink' && sin < 0 ? S.heavy : 1.2;
  s.v = Math.max(S.least * w.C, s.v + (-5 * sin * (sin > 0 ? .7 : heavy) + .045 * (1.2 * w.C) ** 2 * P * L - .045 * s.v * s.v - .04 * Math.abs(s.turn) * s.v + (more ? S.drive : 0) - (brake ? S.stall : 0) + (closing && s.p < 0 ? B.spit : 0)) * dt);
  s.h = clamp(s.h + s.v * sin / w.wall * dt, 0, 1);
  if (s.up && s.h > .97) { s.air = 2 * Math.max(S.up, .92 * s.v * sin) * (s.inStep ? Math.sqrt(TUNING.rise.higher) : 1) / S.g; s.last = {air: s.air, inStep: s.inStep}; s.up = 0; }   // only a rise leaves the lip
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

/* ==== checks: people who only press keys ==== */
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('feel.mjs')) {
  const {readFileSync} = await import('node:fs'); let bad = 0; const n2 = x => +x.toFixed(2), ok = (name, value, lo, hi, unit = '') => { const pass = value >= lo && value <= hi; if (!pass) bad++; console.log(`${pass ? 'pass' : 'FAIL'}  ${name}: ${n2(value)}${unit}  (${n2(lo)} to ${n2(hi)})`); };
  const seeded = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), sum = A => A.reduce((a, b) => a + b, 0), mean = A => sum(A) / (A.length || 1), most = A => Math.max(...A), least = A => Math.min(...A), nine = A => [...A].sort((a, b) => a - b)[Math.floor(A.length * .9)];
  const R = TUNING.rise, H = TUNING.help, J = JSON.parse(readFileSync(new URL('./route.json', import.meta.url))).lines, crowd = (n, f) => Array.from({length: n}, (_, i) => f(seeded(77 * (i + 1))));

  /* the players. Each returns a function of the rider and the next place where the ground falls away */
  const nobody = () => () => ({});
  const random = rnd => { let sink = false, a = 0, lean = 0, b = 0; return me => { if (me.t >= a) { sink = !sink; a = me.t + (sink ? .1 + .7 * rnd() : .3 + 2 * rnd()); } if (me.t >= b) { lean = rnd() < .5 ? 0 : rnd() < .5 ? -1 : 1; b = me.t + .3 + .9 * rnd(); } return {lean, sink}; }; };
  // aims for the right moment and misses it by `slip` seconds on average, skips some, and now and then taps a style in the air
  const inStep = (rnd, {slip = .05, every = .9, style = .4} = {}) => { let at = null, off = 0, go = false, tap = 0, wants = false; return (me, lip) => {
    if (me.air) { if (!me.styled && wants && me.airLeft > .4 && me.airLeft < .7) { me.styled = 1; tap = me.t + .06; } if (me.t < tap) return {sink: true}; } else { me.styled = 0; if (lip && lip.at !== at) wants = rnd() < style; }
    if (!lip) return {}; if (lip.at !== at) { at = lip.at; off = slip * 1.73 * (rnd() + rnd() + rnd() + rnd() - 2); go = rnd() < every; }
    const left = (lip.at - me.s) / me.v; return {sink: go && left < .6 && left > off && !(me.air && me.airLeft > .3)}; }; };

  // a way = one sample per meter of a real line: x east, y north, z height, sin = slope over 6 m, bend = 1 / radius
  const way = (line, lat, soften = 0) => { const P = [], w = {line, x: [], y: [], z: [], leg: []}, sm = A => A.map((_, i) => { let t = 0; for (let k = -2; k <= 2; k++) t += (3 - Math.abs(k)) * A[clamp(i + k, 0, A.length - 1)]; return t / 9; });
    for (const g of line.legs) { const q = g.points.map(([a, b]) => [a * 111320 * Math.cos(lat * RAD), b * 110990]), S = [0]; for (let i = 1; i < q.length; i++) S.push(S[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); q.forEach((p, i) => P.push([...p, g.starts_at_m + S[i] / S.at(-1) * g.length_m])); }
    for (let s = 0, j = 1; s <= line.length_m; s++) { while (j < P.length - 1 && P[j][2] < s) j++; const [a, b] = [P[j - 1], P[j]], f = clamp((s - a[2]) / (b[2] - a[2] || 1), 0, 1), g = line.legs.findLast(g => g.starts_at_m <= s), h = g.heights_m, u = clamp((s - g.starts_at_m) / g.length_m, 0, 1) * (h.length - 1), i = Math.min(h.length - 2, Math.floor(u)); w.x.push(mix(a[0], b[0], f)); w.y.push(mix(a[1], b[1], f)); w.z.push(mix(h[i], h[i + 1], u - i)); w.leg.push(g); }
    while (soften--) { w.x = sm(w.x); w.y = sm(w.y); w.z = sm(sm(w.z)); } const n = w.n = w.x.length, at = i => clamp(i, 0, n - 1); w.dir = (a, b) => Math.atan2(w.x[at(b)] - w.x[at(a)], w.y[at(b)] - w.y[at(a)]);
    w.sin = w.x.map((_, i) => { const g = (w.z[at(i - 3)] - w.z[at(i + 3)]) / (at(i + 3) - at(i - 3)); return g / Math.hypot(1, g); }); w.bend = sm(w.x.map((_, i) => wrap(w.dir(i, i + 2) - w.dir(i - 2, i)) / 2)); return w; };
  const curves = (T, at) => at.map(t => mean(T.map(r => r.curve[t] ?? r.curve.at(-1))).toFixed(2)).join(' '), heights = T => mean(T.flatMap(r => r.hops)), middle = T => { const A = T.flatMap(r => r.curve.slice(20)).sort((a, b) => a - b); return A[A.length >> 1]; }, perMinutes = (T, m) => sum(T.map(r => r.stumbles)) / sum(T.map(r => r.t)) * 60 * m;

  /* ---- jumps ---- */
  const jump = (v, g) => { let y = 0, t = 0, top = 0; do { v = fall(v, g); y += v * STEP; t += STEP; top = Math.max(top, y); } while (y > 0); return [top, t]; };
  for (const [name, a, g, h, t] of [['street, a tap', [.05, 9, 0], undefined, .42, .51], ['  held', [.5, 9, 0], undefined, .82, .71], ['  held, in step at an avenue, 10 m/s', [.5, 0, 2.5], undefined, 1.37, .91], ['trail, held', [.5, 9, 0, TUNING.bike.legs], TUNING.air.trail, .47, .75]]) { const j = jump(riseSpeed(...a).vy, g); ok(`${name}, height`, j[0], n2(h * .95), n2(h * 1.05), ' m'); ok('  time in the air', j[1], n2(t * .95), n2(t * 1.05), ' s'); }
  { const rnd = seeded(5), off = []; let begun = 0, ended = 0;
    for (let k = 0; k < 8000; k++) { let vy = 2.1 + 4 * rnd(), y = 1e-4, t = 0, style = -1, hold = false; const s = {angle: 0, rate: 0}, keys = [], press = .8 * rnd(), until = press + .05 + .6 * rnd(); for (let at = .3 * rnd(); at < 1.4;) { const len = .05 + .8 * rnd(); keys.push([at, at + len, rnd() < .5 ? -1 : 1]); at += len + .4 * rnd(); }
      do { const left = airTime(y, vy); spinStep(s, keys.find(q => t >= q[0] && t < q[1])?.[2] ?? 0, left); if (style < 0 && t >= press && t < press + STEP && styleFits(left)) { style = 0; begun++; } if (style >= 0 && style < 1 && (style = styleStep(style, left, t < until && t - press > .18)) >= 1) ended++; vy = fall(vy); y += vy * STEP; t += STEP; } while (y > 0);
      off.push(Math.abs(((s.angle % 180) + 270) % 180 - 90)); }
    ok('8,000 jumps with random keys, farthest from a straight landing', most(off), 0, 9, ' degrees'); ok(`  styles begun ${begun}, finished before the ground`, ended / begun * 100, 100, 100, ' %'); }
  ok('swaying on a long rail, never past half way', most(Array.from({length: 7200}, (_, i) => Math.abs(sway(i * STEP, 2)))), .2, .5);

  /* ---- the board, in two dimensions: the whole line with parked cars, posts, something in the lane, garden walls ---- */
  const W = way(J.skate, 37.76), cross = J.skate.crossings, corners = J.skate.corners, half = W.leg.map(g => /Kirkham/.test(g.street) ? 7.6 : /Judah/.test(g.street) ? 9.1 : g.stairs ? 2.2 : /Across/.test(g.street) ? 4 : 5.5), lane = W.leg.map((g, i) => /Kirkham/.test(g.street) ? 4.7 : /Judah/.test(g.street) ? 5.2 : half[i] > 5 ? 1.2 : 0), tows = [[532, 1020], [2296, 2610]];
  const lips = []; { const big = cross.map(c => c.at_m + 8).filter(s => s < W.n - 100 && W.sin[Math.round(s) + 4] > .01 && corners.every(c => Math.abs(c.at_m - s) > 12) && !tows.some(t => s > t[0] - 10 && s < t[1])); const rests = s => s > 2800 && s < 5330 && cross.filter(c => c.at_m > 2800 && c.at_m < s).length % 4 === 3; let last = 60;   // every crossing that falls away behind, and something small about every 30 m between them. Every fourth block of Kirkham rests
    for (const s of [...big, W.n - 90]) { const room = s - last - 16, n = Math.floor(room / 28); for (let k = 1; k <= n; k++) { const at = last + room * k / (n + 1); if (half[Math.floor(at)] > 5 && !rests(at) && corners.every(c => Math.abs(c.at_m - at) > 14)) lips.push({at, lift: R.small}); } if (s < W.n - 95) lips.push({at: s, lift: R.avenue, big: true}); last = s; } }
  // curbs and low walls stand at the edge of the road, behind the parked cars. So each one meant for you has a gap in the cars before it, and the line swings to 1.5 m beside it
  const walls = []; for (let s = 110, n = 0; s < W.n - 80; s += 10) { const to = s + 10 + n % 3 * 5; if (half[s] > 5 && half[to] === half[s] && s - (walls.at(-1)?.to ?? -99) > 90 && cross.every(c => c.at_m < s - 34 || c.at_m > to + 6) && corners.every(c => Math.abs(c.at_m - s) > 45) && !tows.some(t => s > t[0] - 20 && s < t[1] + 20)) { walls.push({from: s, to, side: half[s] + .1, high: n % 2 ? .45 : .15}); n++; } }
  const furnish = rnd => { const out = [], clear = s => cross.every(c => Math.abs(c.at_m - s) > 9) && corners.every(c => Math.abs(c.at_m - s) > 14), car = {long: 2.35, wide: .92, high: 1.45}, post = {long: .15, wide: .15, high: 9, thin: true}, box = {long: .3, wide: .3, high: .8};
    for (let s = 8; s < W.n - 60; s += 7.62) { const h = half[Math.floor(s)]; if (h > 5) for (const w of [-1, 1]) if (clear(s) && rnd() < .75 && !(w > 0 && walls.some(q => s > q.from - 32 && s < q.to + 4))) out.push({...car, s, side: w * (h - 1.1), row: 1}); } for (let s = 20; s < W.n - 60; s += 30) if (half[s] > 5) for (const w of [-1, 1]) out.push({...post, s, side: w * (half[s] + 1.1)});
    for (let s = 120; s < W.n - 80; s += 120 + 160 * rnd()) { const h = half[Math.floor(s)]; if (h > 5 && h < 9 && clear(s) && !tows.some(t => s > t[0] && s < t[1]) && !walls.some(w => s > w.from - 45 && s < w.to + 45)) out.push(rnd() < .6 ? {...car, s, side: h > 6 ? 4.6 : 1.6} : {...box, s, side: lane[Math.floor(s)] - .2 + 1.5 * (rnd() - .5)}); } return out.sort((a, b) => a.s - b.s); };

  const skate = (player, rnd) => {
    const K = TUNING.skate, things = furnish(rnd), f = flowStart(), me = {x: W.x[0], y: W.y[0], th: W.dir(0, 1), s: 0, d: 0, v: 0, turn: 0, off: 0, t: 0, z: 0, vy: 0, mode: 'roll', air: false, airLeft: 0, held: 0, near: []}, out = {stumbles: 0, corner: 0, side: 0, low: 99, fast: 0, hops: [], airs: [], inStep: 0, slides: 0, styles: 0, unfinished: 0, towed: 0, clock: [], curve: []};
    let first = 0, lip = 0, was = false, style = -1, swing = 0, way0 = 0, brushed = -9, t0 = 0, top = 0, own = false, goal = null, letGo = -9, strap = null;
    const leave = (vy, mine) => { me.mode = 'air'; me.air = true; me.z = Math.max(me.z, 1e-6); me.vy = vy; me.spin = {angle: 0, rate: 0}; style = -1; own = mine; t0 = me.t; top = 0; };
    while (me.s < W.n - 4 && me.t < 1500) {
      me.t += STEP; const did = [], i = Math.floor(me.s), hw = half[i]; out.clock[i] ??= me.t; let during = ''; while (first < things.length && things[first].s < me.s - 8) first++; me.near = []; for (let j = first; j < things.length && things[j].s < me.s + 40; j++) me.near.push(Object.assign(things[j], {at: things[j].s - me.s}));
      while (lips[lip] && me.s - lips[lip].at > R.counts * me.v) lip++; const L = lips[lip], late = L ? (me.s - L.at) / Math.max(me.v, 1) : 9, key = me.mode === 'stumble' || me.s > W.n - 40 ? {} : player(me, L), c = corners.find(c => me.s > c.at_m - H.corner.before && me.s < c.at_m + H.corner.after), dir = W.dir(i - 1, i + 2), g = Math.min(W.n - 2, Math.round(me.s + H.look[0] + H.look[1] * me.v)); me.off = wrap(me.th - dir);
      const pressed = key.sink && !was, released = !key.sink && was; was = !!key.sink; if (released) letGo = me.t;
      const along = () => { me.s += me.v * STEP; const k = Math.min(W.n - 2, Math.floor(me.s)), h = W.dir(k, k + 1); me.x = mix(W.x[k], W.x[k + 1], me.s - k) + Math.cos(h) * me.d; me.y = mix(W.y[k], W.y[k + 1], me.s - k) - Math.sin(h) * me.d; me.th = h; };
      const rise = (late, lift) => { const r = riseSpeed(me.held, late, lift); me.held = 0; did.push(r.inStep ? 'rise' : 'hop'); out.inStep += r.inStep; leave(r.vy, true); goal = null; for (const w of walls) { if (w.to < me.s || w.from > me.s + 20) continue; const t = comesDown(me.vy, w.high); if (t === null) break; const side = slideCatch({side: w.side - me.d, angle: me.off / RAD, t, from: w.from - me.s, to: w.to - me.s, v: me.v}); if (side !== null) { goal = {w, at: me.t + t}; break; } } };
      if (me.mode === 'stumble') { const now = stepOff(me.stopT += STEP); me.v = now.v; me.th = dir + clamp(me.aside - me.d, -1, 1) * .6; if (now.do === 'ride') me.mode = 'roll'; }
      else if (me.mode === 'tow') { during = 'wait'; me.v = near(me.v, TUNING.tow.pace, .6); towStep(strap, key.lean ?? 0, key.sink && !me.air); me.d = 1.5 + strap.d * .8;
        if (me.air) { me.airLeft = airTime(me.z, me.vy); me.vy = fall(me.vy); me.z += me.vy * STEP; if (me.z <= 0) { me.z = 0; me.air = false; out.towed++; } }
        else if (key.sink) me.held += STEP; else if (released && me.held > 0) { const r = riseSpeed(me.held, late, L ? L.lift * me.v : 0); me.held = 0; did.push(r.inStep ? 'rise' : 'hop'); if (Math.abs(late) < R.counts) lip++; me.air = true; me.vy = r.vy; me.z = 1e-6; }
        if (me.s > strap.to && !me.air) { me.mode = 'roll'; if (me.t - letGo < 1) me.v += TUNING.tow.sling; me.held = 0; } }
      else if (me.mode === 'slide') { during = 'slide'; me.v = Math.max(K.floor, rollStep(me.v, W.sin[i], K)); me.d = near(me.d, goal.w.side, .04); me.held = key.sink ? me.held + STEP : me.held; if (released && me.held > 0) rise((me.s - goal.w.to) / me.v, 0); else if (me.s >= goal.w.to) leave(TUNING.slide.end, false); }
      else {
        const free = strip(me.d, me.off, me.v, me.near, hw > 5 ? hw + 3.2 : hw - .4, key.lean ? H.keyed : H.ahead), [lo, hi] = free, by = walls.find(w => me.s > w.from - 32 && me.s < w.to), side = clamp(c ? 0 : by ? by.side - 1.5 : lane[i], Math.min(lo, hi), Math.max(lo, hi)), gd = W.dir(g - 1, g + 1), aim = H.sharp * wrap(Math.atan2(W.x[g] + Math.cos(gd) * side - me.x, W.y[g] - Math.sin(gd) * side - me.y) - me.th), lean = me.air ? 0 : key.lean ?? 0;
        me.turn = steerStep(me, lean, K, {aim, free, grip: c && Math.sign(lean || aim) === Math.sign(c.turn) ? H.corner.grip : 1, air: me.air && !c}); me.th += me.turn * STEP;
        if (!me.air) { let may = Infinity; for (const q of corners) if (q.at_m > me.s - 4 && q.at_m < me.s + 60) may = Math.min(may, mayRide(cornerSpeed(q.turn), q.at_m - me.s - 4, H.corner.slow)); me.v = rollStep(me.v, W.sin[i], K, {more: key.more, sunk: key.sink, stairs: W.leg[i].stairs, most: may});
          if (lean && lean === way0) { swing += STEP; if (swing > .5) during = 'carve'; } else { swing = 0; way0 = lean; } if (W.leg[i].stairs) during = 'wait'; if (key.sink) me.held += STEP; const tow = tows.find(t => me.s > t[0] && me.s < t[0] + 5);
          if (tow) { me.mode = 'tow'; strap = {d: 0, vd: 0, to: tow[1]}; } else if (released && me.held > 0 && !W.leg[i].stairs) { rise(late, L ? L.lift * me.v : 0); if (Math.abs(late) < R.counts) lip++; } else if (released) me.held = 0; else if (L?.big && late >= 0 && !key.sink && me.v > 7) { lip++; leave(R.light * me.v, false); } }
        else { me.airLeft = airTime(me.z, me.vy); spinStep(me.spin, key.lean ?? 0, me.airLeft); if (pressed) { if (style < 0 && styleFits(me.airLeft)) { style = 0; me.styleAt = me.t; did.push('style'); out.styles++; } else me.held = 0; } if (key.sink && (style < 0 || style >= 1)) me.held = Math.min(.3, me.held + STEP); else if (!key.sink) me.held = 0;
          if (style >= 0 && style < 1) style = styleStep(style, me.airLeft, key.sink && me.t - me.styleAt > .18); if (goal) { const want = (goal.w.side - me.d) / Math.max(goal.at - me.t, .03), push = clamp(want, -4, 4) - me.v * Math.sin(me.off); me.x += Math.cos(dir) * push * STEP; me.y -= Math.sin(dir) * push * STEP; }
          me.vy = fall(me.vy); me.z += me.vy * STEP; top = Math.max(top, me.z);
          if (goal && me.vy < 0 && me.z <= goal.w.high && me.s > goal.w.from && me.s < goal.w.to - 1 && Math.abs(me.d - goal.w.side) < .5) { me.mode = 'slide'; me.air = false; me.z = goal.w.high; out.slides++; if (own) { out.hops.push(top); out.airs.push(me.t - t0); } }
          else if (me.z <= 0) { me.z = 0; me.mode = 'roll'; me.air = false; goal = null; if (style >= 0 && style < 1) out.unfinished++; if (own) { out.hops.push(top); out.airs.push(me.t - t0); } } } }
      if (me.mode === 'slide' || me.mode === 'tow') along();
      else { me.x += Math.sin(me.th) * me.v * STEP; me.y += Math.cos(me.th) * me.v * STEP; let best = 1e9, to = me.s; for (let k = Math.max(0, i - 3); k < Math.min(W.n - 1, i + (c ? 14 : 5)); k++) { const dx = W.x[k + 1] - W.x[k], dy = W.y[k + 1] - W.y[k], q = dx * dx + dy * dy || 1, u = clamp(((me.x - W.x[k]) * dx + (me.y - W.y[k]) * dy) / q, 0, 1), ex = me.x - W.x[k] - u * dx, ey = me.y - W.y[k] - u * dy; if (ex * ex + ey * ey < best) { best = ex * ex + ey * ey; to = k + u; me.d = (ex * dy - ey * dx) / Math.sqrt(q); } } me.s = Math.max(me.s, to); { const what = c && me.s > c.at_m - 8 ? 'corner' : 'side'; out[what] = Math.max(out[what], Math.abs(me.d)); }
        const over = Math.abs(me.d) - hw - 3, w = Math.sign(me.d); if (over > 0) { const k = Math.min(W.n - 2, Math.floor(me.s)), to = w * (hw + 3); me.x = mix(W.x[k], W.x[k + 1], me.s - k) + Math.cos(dir) * to; me.y = mix(W.y[k], W.y[k + 1], me.s - k) - Math.sin(dir) * to; me.d = to; me.s += Math.max(0, Math.cos(me.off)) * me.v * STEP; if (me.off * w > 0) me.th = dir + me.off * .9; }   // house fronts
        if (me.mode !== 'stumble') for (const o of me.near) { if (me.z > o.high - .1) continue;
          if (o.row) { const w = me.d < o.side ? -1 : 1, deep = o.wide + .3 - w * (me.d - o.side); if (Math.abs(o.at) > o.long + .3 || deep <= 0) continue; const push = w * Math.min(deep, 6 * STEP); me.x += Math.cos(dir) * push; me.y -= Math.sin(dir) * push; if (me.off * w < 0) { if (me.t - brushed > .25) me.v = touch(me.v, Math.abs(me.off) / RAD, true).v; brushed = me.t; me.th = dir + me.off * .9; } continue; }   // parked cars: one smooth wall
          const x = -o.at, y = me.d - o.side, r = Math.min(TUNING.touch.round, o.long, o.wide), qx = Math.abs(x) - o.long + r, qy = Math.abs(y) - o.wide + r, a = Math.max(qx, 0), b = Math.max(qy, 0), far = Math.hypot(a, b) + Math.min(Math.max(qx, qy), 0) - r; if (far >= .3) continue;
          const len = Math.hypot(a, b), nx = (len ? a / len : +(qx > qy)) * Math.sign(x || -1), ny = (len ? b / len : +(qx <= qy)) * Math.sign(y || 1), into = -(Math.cos(me.off) * nx + Math.sin(me.off) * ny); me.x += (Math.sin(dir) * nx + Math.cos(dir) * ny) * (.3 - far); me.y += (Math.cos(dir) * nx - Math.sin(dir) * ny) * (.3 - far); if (into <= 0) continue;
          const hit = touch(me.v, Math.asin(Math.min(1, into)) / RAD, o.thin); if (hit.stop) { out.stumbles++; did.push('stumble'); const l = o.side - o.wide - .8, r = o.side + o.wide + .8; Object.assign(me, {mode: 'stumble', stopT: 0, z: 0, air: false, held: 0, aside: Math.abs(l) < Math.abs(r) ? l : r}); goal = null; break; } if (me.t - brushed > .25) me.v = hit.v; brushed = me.t; me.th = dir + Math.atan2(Math.sin(me.off) + into * ny, Math.cos(me.off) + into * nx); } }
      flowStep(f, did, during); if (me.t > out.curve.length) out.curve.push(f.value); if (!out.k0 && me.s > 2800) out.k0 = me.t; if (!out.k1 && me.s > 5330) out.k1 = me.t; if (me.t > 8 && me.mode === 'roll') out.low = Math.min(out.low, me.v); out.fast = Math.max(out.fast, me.v); }
    return Object.assign(out, {t: me.t, done: me.s >= W.n - 5}); };
  for (const [grade, a, b] of [[-10, 6.6, 8.1], [0, 8, 9.5], [5, 10.2, 12.3], [14.5, 11.8, 14.3]]) { const g = Math.sin(Math.atan(grade / 100)); ok(`street, speed on a ${grade} % slope`, settles(g, TUNING.skate), a - .1, a + .1, ' m/s'); ok('  with W', settles(g, TUNING.skate, true), b - .1, b + .1, ' m/s'); }
  for (const [name, k, g] of [['street, flat', TUNING.skate, 0], ['street, steepest block', TUNING.skate, .143], ['trail, on a slope', TUNING.bike, .1]]) { let v = 10, s = 0; while (v > 0 && s < 9) { v = rollStep(v, g, k, {less: true}); s += STEP; } ok(`S held, ${name}: from 10 m/s to a stand`, s, 2, 3.2, ' s'); }
  const none = crowd(3, rnd => skate(nobody(), rnd)), thumb = crowd(6, rnd => skate(random(rnd), rnd)), good = crowd(4, rnd => skate(inStep(rnd), rnd)), all = [...none, ...thumb, ...good];
  ok('street, rides that arrive', all.filter(r => r.done).length, all.length, all.length); ok('nobody, tower to log', mean(none.map(r => r.t)) / 60, 10.5, 12.5, ' min'); ok('  stumbles', sum(none.map(r => r.stumbles)), 0, 0); ok('  slowest', least(none.map(r => r.low)), 6, 9, ' m/s'); ok('  fastest', most(none.map(r => r.fast)), 10.5, 13, ' m/s'); ok('  farthest from the line in corners', most(none.map(r => r.corner)), 0, 3, ' m');
  ok('random thumb, tower to log', mean(thumb.map(r => r.t)) / 60, 9.5, 12.5, ' min'); ok('  stumbles in three minutes', perMinutes(thumb, 3), 0, 1); ok('  flow, middle of the ride', middle(thumb), .3, .7); ok('thumb in step, tower to log', mean(good.map(r => r.t)) / 60, 9.5, 12.5, ' min'); ok('  stumbles in three minutes', perMinutes(good, 3), 0, .5); ok('  fastest', most(good.map(r => r.fast)), 12, 15, ' m/s');
  ok('  its jumps against the random ones', heights(good) / heights(thumb), 1.34, 2.5, ' times as high'); ok('  average height', heights(good), .9, 1.4, ' m'); ok('  slides on walls and rails, random thumb and thumb in step', mean([...thumb, ...good].map(r => r.slides)), 2, 60); ok('  styles cut off by the ground', sum(all.map(r => r.unfinished)), 0, 0); ok('  flow, middle of the ride', middle(good), .7, 1); ok('  best flow in the ride', mean(good.map(r => most(r.curve))), .75, 1);
  console.log(`      flow after 30 60 120 240 480 s   nobody ${curves(none, [30, 60, 120, 240, 480])}   random ${curves(thumb, [30, 60, 120, 240, 480])}   in step ${curves(good, [30, 60, 120, 240, 480])}`);
  console.log(`      Kirkham, an avenue every ${(mean(none.map(r => r.k1 - r.k0)) / 27).toFixed(1)} s with no key, every ${(mean(good.map(r => r.k1 - r.k0)) / 27).toFixed(1)} s in step`);
  console.log(`      a ride in step: ${mean(good.map(r => r.hops.length)).toFixed(0)} jumps, ${mean(good.map(r => r.inStep)).toFixed(0)} in step, ${mean(good.map(r => r.styles)).toFixed(0)} styles, ${mean(good.map(r => r.slides)).toFixed(0)} slides.   a random one: ${mean(thumb.map(r => r.hops.length)).toFixed(0)} jumps, ${mean(thumb.map(r => r.inStep)).toFixed(0)} in step, ${heights(thumb).toFixed(2)} m high`);

  { const C = none[0].clock, when = s => C[Math.min(C.length - 1, Math.round(s))] ?? when(s + 1), T = [0, ...lips.map(l => l.at), W.n - 90].map(when); let far = 0, where = 0; T.forEach((t, i) => { if (i && t - T[i - 1] > far) { far = t - T[i - 1]; where = [0, ...lips.map(l => l.at)][i - 1]; } }); ok(`street, longest wait for something to meet, from ${Math.round(where)} m`, far, 3, 25, ' s'); }

  /* ---- the tow ---- */
  const swing = (lean, sunk) => { const t = {d: 0, vd: 0}; let far = 0; for (let k = 0; k < 480; k++) { towStep(t, lean, sunk); far = Math.max(far, t.d); } for (let k = 0; k < 480; k++) towStep(t, 0, false); return [far, Math.abs(t.d)]; };
  ok('hops while towed, thumb in step', mean(good.map(r => r.towed)), 10, 40);
  ok('the tow, D held: swings out', swing(1, false)[0], 3, 3.8, ' m'); ok('  sunk as well', swing(1, true)[0], 4.2, 5.2, ' m'); ok('  let go, four seconds later beside her track by', swing(1, true)[1], 0, .2, ' m');

  /* ---- the bike, on the park's own line: bends and slopes are the real ones, the rollers are ours: 16 m apart, 0.6 m high, three to five in a set ---- */
  const K = TUNING.bike, P = way(J.park, 37.768, 2), what = P.leg.map(g => g.stairs ? 'steps' : /asphalt/.test(g.surface) ? 'asphalt' : /chips/.test(g.surface) ? 'chips' : /gravel|compacted/.test(g.surface) ? 'gravel' : /sand/.test(g.surface) ? 'sand' : 'dirt'), at = (A, s) => { const i = clamp(Math.floor(s), 0, P.n - 2); return mix(A[i], A[i + 1], clamp(s - i, 0, 1)); }, radius = i => 1 / Math.max(1e-6, Math.abs(P.bend[clamp(i, 0, P.n - 1)])), banked = i => { const r = radius(i); return what[i] === 'asphalt' ? 0 : r < 8 ? 20 : r < 15 ? 15 : r < 30 ? 8 : 0; };
  const A = TUNING.roller.high / 2, sets = [];
  const roller = s => sets.find(q => s >= q.s && s < q.to), bump = s => { const q = roller(s); return q ? (q.low ? A / 2 : A) * (1 - Math.cos(2 * Math.PI * (s - q.s) / q.gap)) : 0; }, ground = s => at(P.z, s) + bump(s); let climbs = [];
  const trail = (player, rnd) => { const me = {s: 0, d: 0, off: 0, v: 0, turn: 0, t: 0, air: false, airLeft: 0, held: 0}, b = {y: ground(0), vy: 0, air: 0, hit: 0}, f = flowStart(), out = {side: 0, low: 99, fast: 0, floats: 0, hits: [0], hops: [], airs: [], inStep: 0, styles: 0, unfinished: 0, back: 0, stumbles: 0, curve: [], pace: []}, press = player; let lip = 0, was = false, style = -1, own = false, top = 0, share = 0, y0 = b.y, swing = 0, way0 = 0;
    while (me.s < P.n - 3 && me.t < 1500) { me.t += STEP; const did = [], i = Math.floor(me.s), g = TUNING.ground[what[i]]; let during = P.leg[i].stairs ? 'wait' : ''; out.pace[i] = me.v; while (climbs[lip] && me.s - climbs[lip].at > R.counts * me.v) lip++; const L = climbs[lip], late = L ? (me.s - L.at) / Math.max(me.v, 1) : 9, key = me.s < P.n - 40 ? press(me, L) : {}, pressed = key.sink && !was, released = !key.sink && was; was = !!key.sink;
      let may = Infinity; for (let m = 0; m < 26; m++) { const j = Math.min(P.n - 1, i + m); if (radius(j) < 60) may = Math.min(may, mayRide(bendSpeed(radius(j), banked(j), TUNING.ground[what[j]].grip), m - 1, K.before)); } me.v = rollStep(me.v, P.sin[i], K, {more: key.more, sunk: key.sink && !b.air, stairs: P.leg[i].stairs, most: may, roll: g.roll});
      const lim = turnRate(me.v, K, g.grip); me.turn = near(me.turn, clamp(trailTurn(me.d, me.off, me.v, at(P.bend, me.s + .1 * me.v), key.lean ?? 0), -lim, lim), K.turnIn); me.off += (me.turn - me.v * at(P.bend, me.s)) * STEP; me.d += me.v * Math.sin(me.off) * STEP; me.s += me.v * Math.cos(me.off) * STEP;
      const q = roller(me.s), u = q ? (me.s - q.s) % q.gap / q.gap : 0; if (q && u > .5) { if (key.sink && !b.air) share += 2 * me.v * STEP / q.gap; } else if (share) { me.v += pumpGain(me.v, Math.min(1, share)); share = 0; }
      const y = ground(me.s), climb = (y - y0) / STEP, airWas = b.air; if (key.sink) me.held = b.air ? Math.min(.3, me.held + STEP) : me.held + STEP;
      if (!b.air && released && me.held > 0) { const r = riseSpeed(me.held, late, 0, K.legs); b.vy = Math.max(climb, 0) + r.vy; b.y = y + 1e-4; own = true; top = 0; style = -1; did.push(r.inStep ? 'rise' : 'hop'); out.inStep += r.inStep; if (Math.abs(late) < R.counts) lip++; } if (!key.sink) me.held = 0;
      floatStep(b, y, climb); y0 = y; me.air = b.air > 0; if (me.air) { me.airLeft = airTime(b.y, b.vy, TUNING.air.trail, t => ground(me.s + me.v * t)); top = Math.max(top, b.y - y); if (pressed && style < 0 && styleFits(me.airLeft)) { style = 0; me.styleAt = me.t; did.push('style'); out.styles++; } if (style >= 0 && style < 1) style = styleStep(style, me.airLeft, key.sink && me.t - me.styleAt > .18); }
      if (airWas && !b.air) { if (own) { out.hops.push(top); out.airs.push(airWas); if (q && u > .5) out.back++; } else if (airWas > .12) out.floats++; if (airWas > .12) out.hits.push(b.hit); if (style >= 0 && style < 1) out.unfinished++; own = false; }
      if (key.lean && key.lean === way0) { swing += STEP; if (swing > .5) during = 'carve'; } else { swing = 0; way0 = key.lean; } flowStep(f, did, during); if (me.t > out.curve.length) out.curve.push(f.value); out.side = Math.max(out.side, Math.abs(me.d)); out.fast = Math.max(out.fast, me.v); if (me.t > 8) out.low = Math.min(out.low, me.v); }
    return Object.assign(out, {t: me.t, done: me.s >= P.n - 4}); };
  // rollers: three to five in a set, then a rest. One roller lasts one bar of the trail's tune at the speed the trail gives there: about 15 m on the flat, 19 m on a slope. climbs = the steepest place of each: rise there and you come down on the back side
  const pace = trail(nobody()).pace; for (let s = 60; s < P.n - 110; s += 5) { const n = 3 + sets.length % 3, gap = TUNING.roller.bar * (pace[s + 20] ?? 8); if ((!sets.length || s > sets.at(-1).to + 45) && Array.from({length: Math.ceil(n * gap)}, (_, k) => s + k).every(i => radius(i) > 28 && !/asphalt|sand|steps/.test(what[i]))) sets.push({s, n, gap, to: s + n * gap}); }
  // where bends or roads leave no room for a set, one low hump by itself about every hundred meters: a root, a log, the back of a small bridge
  { const full = [{to: 10}, ...sets, {s: P.n - 70}]; for (let k = 1; k < full.length; k++) for (let s = full[k - 1].to + 80; s < full[k].s - 90; s += 5) { const gap = TUNING.roller.bar * (pace[Math.floor(s)] ?? 8); if (Array.from({length: Math.ceil(gap)}, (_, j) => Math.floor(s) + j).every(i => radius(i) > 16 && !/sand|steps/.test(what[i]))) { sets.push({s, n: 1, gap, to: s + gap, low: true}); s += gap + 80; } } sets.sort((a, b) => a.s - b.s); }
  climbs = sets.flatMap(q => Array.from({length: q.n}, (_, k) => ({at: q.s + q.gap * (k + .25)})));
  const still = [trail(nobody())], loose = crowd(4, rnd => trail(random(rnd))), tight = crowd(4, rnd => trail(inStep(rnd)));
  { const T = [0]; for (let s = 0; s < P.n; s++) T.push(T[s] + 1 / Math.max(1, still[0].pace[s] ?? 6)); const C = [0, ...climbs.map(c => c.at), P.n - 60]; let far = 0, where = 0; C.forEach((c, i) => { const w = i && T[Math.floor(c)] - T[Math.floor(C[i - 1])]; if (w > far) { far = w; where = C[i - 1]; } }); ok(`trail, longest wait for something to meet, from ${Math.round(where)} m`, far, 3, 25, ' s'); }
  ok('trail, rides that arrive', [...still, ...loose, ...tight].filter(r => r.done).length, 9, 9); ok(`nobody, ${J.park.length_m} m with ${sets.filter(q => !q.low).length} sets of rollers and ${sets.filter(q => q.low).length} single humps`, still[0].t / 60, 10.5, 12.5, ' min'); ok('  farthest from the middle', still[0].side, 0, .3, ' m'); ok('  slowest, in the tightest bend', still[0].low, 4.3, 6.5, ' m/s'); ok('  fastest', still[0].fast, 9.5, 12, ' m/s'); ok('  wheels off the ground by themselves', still[0].floats, 0, 3, ' times');
  ok('random thumb, farthest from the middle', most(loose.map(r => r.side)), 0, 1.6, ' m'); ok('  flow, middle of the ride', middle(loose), .25, .7); ok('thumb in step, its jumps against the random ones', heights(tight) / heights(loose), 1.34, 3, ' times as high'); ok('  average height', heights(tight), .8, 1.7, ' m'); ok('  time in the air', mean(tight.flatMap(r => r.airs)), .8, 1.3, ' s'); ok('  comes down on the back side of the roller', sum(tight.map(r => r.back)) / sum(tight.map(r => r.hops.length)) * 100, 75, 100, ' %'); ok('  nine touches in ten are softer than', nine(tight.flatMap(r => r.hits)), 0, 6.5, ' m/s'); ok('  styles cut off by the ground', sum([...loose, ...tight].map(r => r.unfinished)), 0, 0); ok('  flow, middle of the ride', middle(tight), .45, 1); ok('  best flow in the ride', mean(tight.map(r => most(r.curve))), .75, 1);
  console.log(`      flow after 30 60 120 240 480 s   random ${curves(loose, [30, 60, 120, 240, 480])}   in step ${curves(tight, [30, 60, 120, 240, 480])}.   a ride in step: ${mean(tight.map(r => r.hops.length)).toFixed(0)} jumps, ${mean(tight.map(r => r.inStep)).toFixed(0)} in step, ${mean(tight.map(r => r.styles)).toFixed(0)} styles, ${(mean(tight.map(r => r.t)) / 60).toFixed(1)} min`);

  /* ---- the five waves, each 220 m of beach ---- */
  const surfing = (w, player, rnd) => { const s = waveStart(w), f = flowStart(), out = {hops: [], airs: [], low: [], high: [], inside: 0, under: 0, doing: {}, h: [1, 0], v: [], curve: []}; let last = 0, was = ''; while (s.curl < 220 && s.t < 60) { if (!waveStep(s, player(s), w)) break; const did = []; if (s.air > 0 && !last) { out.airs.push(s.last.air); const up = TUNING.surf.g * s.last.air ** 2 / 8; out.hops.push(up); (s.last.inStep ? out.low : out.high).push(up); did.push(s.last.inStep ? 'rise' : 'hop'); } last = s.air > 0 ? 1 : 0; const roof = hollowAt(w, s.t).roof; if (roof && s.p < 0) { out.inside += STEP; out.under = Math.max(out.under, s.h); } if (s.doing !== was && /nose|hand/.test(s.doing)) did.push('style'); was = s.doing; out.doing[s.doing] = (out.doing[s.doing] ?? 0) + STEP; out.h = [Math.min(out.h[0], s.h), Math.max(out.h[1], s.h)]; out.v.push(s.v); flowStep(f, did, roof && s.p < 0 ? 'slide' : ''); if (s.t > out.curve.length) out.curve.push(f.value); } return Object.assign(out, {t: s.t, lost: s.lost, stumbles: +(s.lost === 'white water')}); };
  const anything = rnd => { const p = random(rnd); let less = false, more = false, a = 0; return s => { if (s.t >= a) { const q = rnd(); less = q < .1; more = q > .8; a = s.t + .4 + 1.2 * rnd(); } return {...p(s), less, more}; }; };
  const pumping = (rnd, slip = .08) => { let sink = false, next = 1, aim = .15; return s => { if (!sink && s.t > next && s.h > .4 && !(s.air > 0)) { sink = true; aim = .12 + slip * rnd(); } else if (sink && s.h < aim) { sink = false; next = s.t + 2.4 + .8 * rnd(); } return {sink}; }; };
  const five = TUNING.waves, each = (n, f) => five.map(w => crowd(n, rnd => surfing(w, f(rnd), rnd))), flat = A => A.flat(), HELD = [{}, {sink: true}, {lean: 1}, {lean: -1}, {more: true}, {more: true, lean: 1}, {more: true, lean: -1}, {sink: true, lean: 1}, {sink: true, lean: -1}, {sink: true, more: true}];
  const quiet = each(1, nobody), wild = each(40, anything), pump = each(20, pumping), hold = each(1, () => () => ({sink: true}));
  ok('waves, one key held all the way, or none: waves lost', sum(HELD.map(k => flat(each(1, () => () => k)).filter(r => r.lost).length)), 0, 0); ok('  length of a ride, shortest', least(flat(quiet).map(r => r.t)), 28, 42, ' s'); ok('  longest', most(flat(quiet).map(r => r.t)), 32, 46, ' s'); ok('  nobody, place on the face, lowest', least(flat(quiet).map(r => r.h[0])), .3, .5); ok('  highest', most(flat(quiet).map(r => r.h[1])), .5, .75);
  ok('  random keys, falls', flat(wild).filter(r => r.stumbles).length / flat(wild).length * 100, 0, 5, ' %'); ok('  S and A held, back into the white water after', mean(flat(each(1, () => () => ({less: true, lean: -1}))).map(r => r.lost === 'white water' ? r.t : 99)), 1.2, 4, ' s'); ok('  S held, sits down after', mean(flat(each(1, () => () => ({less: true}))).map(r => r.lost === 'sat down' ? r.t : 99)), 1.4, 2, ' s');
  ok('  sinking and rising: time over the lip, shortest', least(flat(pump).flatMap(r => r.airs)), .55, 1, ' s'); ok('    longest', most(flat(pump).flatMap(r => r.airs)), .7, 1.6, ' s'); ok('    a rise from the foot of the wave against one from half way', mean(flat(wild).flatMap(r => r.low)) / mean(flat(wild).flatMap(r => r.high)), 1.3, 3, ' times as high'); ok('    lips in one wave', mean(flat(pump).map(r => r.airs.length)), 4, 12); ok('  Space held: seconds on the nose', mean(hold.filter((_, i) => i !== 3).flat().map(r => r.doing.nose ?? 0)), 5, 40, ' s');
  ok('  the hollow wave, nobody: seconds inside', mean(quiet[3].map(r => r.inside)), 5, 11, ' s'); ok('    with a hand in the wall', mean(hold[3].map(r => r.doing.hand ?? 0)), 4, 12, ' s'); ok('    random keys, caught inside', wild[3].filter(r => r.stumbles).length, 0, 1); ok('    highest place on the face under the roof, any keys', Math.max(...[...quiet[3], ...wild[3], ...pump[3], ...hold[3]].map(r => r.under)), .3, .85);
  console.log(`      speeds, nobody: ${quiet.map(q => mean(q[0].v).toFixed(1)).join(' ')} m/s    lengths: ${quiet.map(q => q[0].t.toFixed(0)).join(' ')} s    flow at the end of a wave, pumping: ${pump.map(q => mean(q.map(r => r.curve.at(-1))).toFixed(2)).join(' ')}`);

  /* ---- flow ---- */
  const settle = every => { const f = flowStart(); for (let t = 0; t < 300; t += STEP) flowStep(f, Math.floor(t / every) !== Math.floor((t - STEP) / every) ? ['rise'] : []); return f.value; };
  ok('flow, one rise in step every 10 s, after five minutes', settle(10), .27, .45); ok('  every 4 s', settle(4), .75, .95);
  console.log(bad ? `\n${bad} failed` : '\nAll checks pass.'); process.exit(bad ? 1 : 0);
}
