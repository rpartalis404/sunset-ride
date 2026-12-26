// The four test riders: people who only press keys. Each is a function (me, lip) => {lean, sink, ...}, asked 120 times a second.
export const nobody = () => () => ({});
export const random = rnd => { let sink = false, a = 0, lean = 0, b = 0; return me => { if (me.t >= a) { sink = !sink; a = me.t + (sink ? .1 + .7 * rnd() : .3 + 2 * rnd()); } if (me.t >= b) { lean = rnd() < .5 ? 0 : rnd() < .5 ? -1 : 1; b = me.t + .3 + .9 * rnd(); } return {lean, sink}; }; };
// presses everything: long and short sinks, W for seconds at a time, every trick button with and without a direction
export const wild = rnd => { let sink = false, a = 0, lean = 0, b = 0, more = false, c = 0, trick = -1, e = 0; return me => { if (me.t >= a) { sink = !sink; a = me.t + (sink ? .1 + 1.5 * rnd() ** 1.3 : .3 + 1.6 * rnd()); } if (me.t >= b) { lean = rnd() < .45 ? 0 : rnd() < .5 ? -1 : 1; b = me.t + .3 + 1.1 * rnd(); } if (me.t >= c) { more = rnd() < .5; c = me.t + 1 + 4 * rnd(); }
  if (me.t >= e) { trick = trick < 0 && rnd() < (me.air ? .8 : .12) ? Math.floor(rnd() * 4) : -1; e = me.t + (trick < 0 ? .05 + .25 * rnd() : .05 + .7 * rnd() ** 2); } return {lean, sink, more, trick}; }; };
// W all the way, nothing else; and the same with big loaded jumps wherever the road falls away
export const fast = () => () => ({more: true});
export const big = rnd => { let at = null, go = 0; return (me, lip) => { if (lip && lip.at !== at) { at = lip.at; go = rnd() < .5; } const left = lip ? (lip.at - me.s) / Math.max(me.v, 1) : 9; return {more: true, sink: !me.air && !!go && left < 1.3 && left > .03}; }; };
// aims for the right moment and misses it by `slip` seconds on average, skips some, and now and then taps a style in the air
export const inStep = (rnd, {slip = .05, every = .9, style = .4} = {}) => { let at = null, off = 0, go = false, tap = 0, wants = false; return (me, lip) => {
  if (me.air) { if (!me.styled && wants && me.airLeft > .4 && me.airLeft < .7) { me.styled = 1; tap = me.t + .06; } if (me.t < tap) return {sink: true}; } else { me.styled = 0; if (lip && lip.at !== at) wants = rnd() < style; }
  if (!lip) return {}; if (lip.at !== at) { at = lip.at; off = slip * 1.73 * (rnd() + rnd() + rnd() + rnd() - 2); go = rnd() < every; }
  const left = (lip.at - me.s) / me.v; return {sink: go && left < .6 && left > off && !(me.air && me.airLeft > .3)}; }; };

// the same people on a wave: `me` is the surf ride
export const surf = {nobody, random: rnd => { const p = random(rnd); let less = false, more = false, a = 0; return me => { if (me.t >= a) { const q = rnd(); less = q < .1; more = q > .8; a = me.t + .4 + 1.2 * rnd(); } return {...p(me), less, more}; }; },
  wild: rnd => { const p = wild(rnd); let less = false, a = 0; return me => { if (me.t >= a) { less = rnd() < .08; a = me.t + .4 + 1.2 * rnd(); } return {...p(me), less}; }; }, fast, trick: b => () => me => ({more: me.t % 7 < 3.5, trick: me.t % 2.6 < .9 ? b : -1, lean: [0, -1, 1, 0][Math.floor(me.t / 2.6) % 4]}),
  // down to the foot of the wave and up again, over and over, one bar of the sea's tune each time
  inStep: (rnd, slip = .08) => { let sink = false, next = 1, aim = .15; return me => { if (me.part !== 'wave' || me.mode !== 'wave') { sink = false; next = me.t + 1; return {}; } if (!sink && me.t > next && me.h > .4 && !me.air) { sink = true; aim = .12 + slip * rnd(); } else if (sink && me.h < aim) { sink = false; next = me.t + 2.4 + .8 * rnd(); } return {sink}; }; }};

// the curious one, the fourth of the test riders: meets every small wonder of a ride and does what it asks for. rows: {id, act, at, from, to: meters of this ride, done(): it has answered}, in the order of the ride
//   sits down where one has to be quiet or turn around, rolls softly where people move slowly, rises just before everything else; rolls on as soon as it has its answer
export const visitor = rows => { let quiet = 0; return me => { quiet = Math.max(0, quiet - 1 / 120); if (quiet) return {more: true}; for (const r of rows) { if (me.s < r.from || me.s > r.to || r.done()) continue;
  if (r.act === 'sit') return me.s > r.at ? {less: true} : {}; if (r.act === 'soft') { if (me.s > r.at - 34 && me.v > 4) return {less: true}; continue; } if (r.act === 'rise') { const left = (r.at - me.s) / Math.max(6, me.v), early = r.early ?? 1.75; if (left < early + .85 && left > early) return {sink: true}; } }
  if (me.still) { quiet = .5; return {more: true}; } return {}; }; };
// at sea it bends down when pelicans pass, swings up and down beside the dolphins, and keeps its hands still for the seal
export const visitorAtSea = life => { let sink = 0, last = 0; return me => { if (life.pelicans.near && life.near(life.pelicans) < 7) return {sink: true}; if (me.part !== 'wave' || me.mode !== 'wave' || !life.dolphins.near || life.dolphins.found) { sink = 0; return {}; } if (!sink && me.t > last + 3.2 && me.h > .4) sink = me.t; if (sink && (me.h < .16 || me.t > sink + 1.6)) { sink = 0; last = me.t; } return {sink: !!sink}; }; };
