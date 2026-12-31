// EVERYTHING YOU HEAR. The band (band.js, a copy of reference/band/band.js, never edited here) and all other sounds, which are made from noise and resonance in a worker (make.js), mixed in mix.js.
//   const sound = new Sound(); (gets ready by itself while the page loads; with ?manual only on prepare() or wake()) sound.wake() inside the first key or click; await sound.place('street', evening); sound.begin(); sound.update(dt, w) once per picture; sound.finish() ends the tune early.
//   sound.on (key M) switches only the band; sound.muted everything (game/mute.js); sound.music and sound.effects are volumes 0..1 (.8 is how it was mixed).
//   w (one object, always the same one): {place: 'street'|'park'|'sea', day: 0..4, ride, news, S, course, body, camera, hour, fog, still, paused, spots, wind}
//     day   picks the tune the evening begins with; when it changes, the band fades over to it. After that one tune follows the other like on a record
//     ride  the riding rules: s meters, d meters beside the line, v m/s, air, sink, lean, turn, mode, flow.felt; at sea those of surf-ride.js: part, p, high, curl, rs, rx, born, hollow, white, fell, out()
//     news  what happened since the last picture: {what, ...}; besides the news of the rules: 'finish' (last lines now), 'gone' (for one breath every sound is gone)
//     S     smooth state for drawing: x y z th s    body  the drawn rider (body.s: push, power, arms; body.shore, body.tread: rest, last; body.treating): when a foot pushes, the legs turn, a hand goes into the water, a foot comes down, a can is opened    hour  height of the sun in degrees    wind 0..1, .35 if missing
//     cheer 0..1 somebody in the crowd of the concert wants to cheer    best true at the end of a ride that was better than all before    won   the last counted chain of tricks {times}, another object for every one (src/rules/score.js)
//     the sound itself writes stageBeat: the beat of the tune on the stage beyond the lake (-9: nobody plays), the same into spots 'concert' (beat, null when nobody plays), and into spots 'drum circle' what the drummers play (heard, rate: beats a second)
//     spots things that make a noise by themselves: Map name -> {x, y, z, on, kind, v, loud, ring}. kind: see KINDS in world.js. v = m/s (else taken from its way), loud = 1 is normal, ring: count it up and it rings, barks, honks once. A train may also count its bell and say how far its doors are open (doors 0..1)
import {Band} from './band.js';
import {Desk, Dial, clamp, ss, glide} from './mix.js';
import {Wheels} from './wheels.js';
import {World} from './world.js';
import {Circle} from './circle.js';
import {W} from '../shared/frame.js';
import {LIGHT, has} from '../shared/device.js';
import {again, stop} from '../shared/again.js';
const {abs, min, max} = Math, NOW = () => performance.now();
// what is made first, what can wait
const FIRST = {street: ['pop', 'land', 'clack', 'rough', 'hum', 'grit', 'silk', 'catch', 'push', 'hall', 'street', 'wind', 'surf', 'scrape', 'iron', 'curb', 'step', 'shuff', 'slap', 'brush', 'stairs', 'sand', 'wood', 'roof', 'tin'], park: ['hop', 'thup', 'dirt', 'gravel', 'chips', 'bump', 'ticks', 'chain', 'knob', 'hall', 'woods', 'leaves', 'wind', 'brake', 'leaf', 'brush', 'stairs', 'sand', 'boards', 'tunnel', 'step', 'shuff', 'clack', 'slap', 'curb', 'wood', 'iron', 'roof', 'tin', 'scrape'], sea: ['surf', 'wind', 'hall', 'step', 'shuff', 'wade', 'foam', 'stroke', 'rush', 'crush', 'lap', 'plunge', 'under', 'bubbles', 'fan', 'breath', 'tube', 'barrel', 'slap', 'wings']},
  THEN = ['raven', 'leaves', 'city', 'gull', 'wave', 'horn', 'drip', 'sparrow', 'crickets', 'rail', 'motor', 'mains', 'joint', 'gong', 'doors', 'car', 'voices', 'bark', 'owl', 'frog', 'parrots', 'bison', 'sealion', 'honk', 'oar', 'mill', 'chime', 'flutter', 'can', 'gulp', 'breath', 'tin', 'foil', 'bite'];
// what is heard only beyond the lake is made last of all
const EAST = ['bowl', 'crowd', 'cheer', 'applause', 'clap', 'whistle', 'laugh', 'call', 'trickle', 'bamboo'];
// the band's hall is 2.4 seconds of chance; the worker makes it, so that the page does not stop for it. On a stage the crowd has its say between two tunes (breath: seconds)
const NOTES = 'notes.opus', SHORT = {hall: 1.5, bowl: 2}; let hall = null; class Players extends Band {
  _hall() { return hall; }
  /* one list of files after the other: a place that is left again at once must not mix up what comes next */
  load(...a) { if (LIGHT && hall && !this.hall.buffer) this.hall.buffer = hall; const go = () => super.load(...a); return this.busy = (this.busy ?? Promise.resolve()).then(go, go); }
  _begin(q, at, seam) { return super._begin(q, this.breath && q.rest ? at + this.breath : at, seam); }
  // unpacked, a recording is a hundred times as large as its file. The light version unpacks it at 32 kHz instead of 48, the rider's notes at 24, and fetches a piece only when it is about to be played: 57 MB become 26. (Not in band.js: every build takes that one from reference/band as it is)
  _buffer(file) {
    if (!LIGHT || !globalThis.OfflineAudioContext) return super._buffer(file); const had = this.buffers.get(file); if (had) return had;
    const e = this.line[this.line.length - 1], is = q => !!q && this._sec(q)?.file === file; if (!(file === NOTES || is(this.start) || e && (is(this.asked) || this.ctx.currentTime > e.end - 18 && is(this._next(e))))) return {promise: Promise.resolve()};
    const p = {promise: fetch(this.base + file).then(r => { if (!r.ok) throw Error(file + ' ' + r.status); return r.arrayBuffer(); }).then(a => new OfflineAudioContext(2, 1, file === NOTES ? 24000 : 32000).decodeAudioData(a)).then(b => p.buffer = b).catch(e => { this.buffers.delete(file); this.trouble = e; })}; this.buffers.set(file, p); return p;
  }
}

export class Sound {
  // for tests: ctx and to = an own context and an own place to send everything to (then nothing runs by itself: call tick() every 50 ms of sound), like = another Sound whose finished pieces are used again
  constructor({ctx = null, to, base = './band/', like = null} = {}) {
    Object.assign(this, {ctx: null, desk: null, base, _on: true, _music: .8, _effects: .8, wanted: '', evening: 0, state: 'none', due: false, auto: true, last: false, news: {inStep: false}, jobs: [], raw: [], asked: new Set(), s0: null, part: -1, lean: 0, quiet: false, calm: 1, seen: 0, silent: false, near: 0, still: 0}); this.test = !!ctx; this.breathe = 0; this.gig = null; this.won = null; this.best = false;
    if (ctx) { this.ctx = ctx; if (like) Object.assign(this, {rides: like.rides, asked: like.asked, got: like.got, made: true}); this._build(to); while (this.jobs.length) this.jobs.shift()(); if (like) { this.desk.store = like.desk.store; for (const k in this.desk.rooms) this.desk.rooms[k].c.buffer = this.desk.store.get(k)?.[0] ?? null; this.kezar.bowl.buffer = this.desk.store.get('bowl')?.[0] ?? null; for (const b of this.bands) Object.assign(b, {tunes: like.band.tunes, tab: like.band.tab, notes: like.band.notes}); } }
    else if (!/[?&]manual/.test(location.search)) this.prepare();
  }
  // resolves when the maker has delivered everything it was asked for
  ready() { return new Promise(r => { const look = () => this.made && !this.raw.length && !this.jobs.length ? r(this) : setTimeout(look, 20); look(); }); }
  get on() { return this._on; } set on(v) { this._on = !!v; this._levels(); }
  get music() { return this._music; } set music(v) { this._music = clamp(v, 0, 1); this._levels(); }
  /** everything off and on again, the volumes stay as they are (game/mute.js) */
  get muted() { return !!this._muted; } set muted(v) { v = !!v; if (v === !!this._muted) return; this._muted = v; this.desk?.mute(v); }
  get effects() { return this._effects; } set effects(v) { this._effects = clamp(v, 0, 1); this._levels(); }

  /* ---------- getting ready: everything in small pieces, so that the picture never waits ---------- */
  // while the page still loads: starting the audio device stops a page for a fifth of a second and every long echo for a hundredth, so all of it gets ready now and sleeps. The first key only has to wake it
  prepare() {
    if (this.ctx || this.mute) return; try { this.ctx = new AudioContext({latencyHint: 'interactive', sampleRate: 48000}); } catch (e) { this.mute = true; console.warn('no sound on this computer:', e.message ?? e); return; } this._build(); this._ask(this.wanted || 'street'); if (this.wanted) this.jobs.push(() => { this.place(this.wanted, this.evening); });
    document.addEventListener('visibilitychange', () => { if (!this.called) return; if (document.hidden) { this._calm(0); setTimeout(() => document.hidden && this.ctx.suspend(), 350); } else { this.ctx.resume(); this._calm(this.paused ? .3 : 1); } }); this.clock = setInterval(() => this._watch(), 100); this._work();
  }
  // inside the first key or click (and harmless in every other)
  wake() { this.prepare(); this.called = true; if (this.ctx && this.ctx.state !== 'running' && !document.hidden) this.ctx.resume(); }
  /** the shutter of a small camera: two soft ticks, a leaf spring between them */
  click() { const c = this.ctx, d = this.desk; if (!d || c.state !== 'running') return; if (!this.shut) { const R = 48000, b = this.shut = c.createBuffer(1, Math.round(R * .16), R), x = b.getChannelData(0); for (const [at, loud, f] of [[.001, 1, 1], [.062, .62, .78]]) for (let i = Math.round(at * R), t = 0; i < x.length; i++, t += 1 / R) x[i] += loud * (.55 * Math.sin(2 * Math.PI * 2350 * f * t) * Math.exp(-t / .0028) + .40 * Math.sin(2 * Math.PI * 940 * f * t) * Math.exp(-t / .0060) + .30 * (Math.random() * 2 - 1) * Math.exp(-t / .0032)) * Math.min(1, t / .0004); } const n = c.createBufferSource(); n.buffer = this.shut; n.connect(this.finger ??= d.gain(.20, d.effects)); n.start(); }
  _build(to) {
    this.jobs.push(() => { this.desk = new Desk(this.ctx, to); this.desk.loud.v = this.desk.lowAt.v = -1; if (this._muted) this.desk.mute(true, true); }, () => this._band(0), () => this._band(1), () => { this.wheels = new Wheels(this.desk); }, () => { this.world = new World(this.desk); this.world.band = this.band; this.circle = new Circle(this.desk, this.world, this.base); }, () => {
      const d = this.desk, side = d.pan(0, d.music), box = d.filter('lowpass', 3000, .6, 0, side), deep = d.filter('peaking', 130, 1, 2.5, box); this.box = d.gain(0, deep); side.connect(d.toRoom); this.garage = {side: new Dial(d, side.pan, 0, .08, 0, .01), dull: new Dial(d, box.frequency, 3000, .1, .04), loud: new Dial(d, this.box.gain, 0, .1), x: 0, y: 0, z: 0}; this._levels(); }, () => {
      const d = this.desk, side = d.pan(0, d.music), lid = d.filter('lowpass', 11000, .5, 0, d.gain(.60, side)); lid.connect(d.gain(.36, d.music)); this.dune = {in: d.gain(.80, lid), side: new Dial(d, side.pan, 0, .15, 0, .01), dull: new Dial(d, lid.frequency, 11000, .15, .04)}; }, () => {
      // the stage in the stadium: two lids one on the other (from far away only the bass gets through), its place between left and right, and what the bowl of the stadium gives back
      const d = this.desk, side = d.pan(0, d.music), round = d.pan(0, d.music), bowl = this.ctx.createConvolver(); bowl.normalize = false; bowl.connect(round); const top = d.filter('lowpass', 170, .62), lid = d.filter('lowpass', 170, .62, 0, top), body = d.filter('peaking', 86, .8, 5, lid), send = d.gain(0, bowl), way = d.gain(0, body); top.connect(d.gain(.60, side)); top.connect(d.gain(.36, d.music)); top.connect(send);
      this.kezar = {in: way, bowl, loud: new Dial(d, way.gain, 0, .12, .02), lid: new Dial(d, lid.frequency, 170, .2, .03), top: new Dial(d, top.frequency, 170, .2, .03), body: new Dial(d, body.gain, 5, .3, 0, .2), send: new Dial(d, send.gain, 0, .2), side: new Dial(d, side.pan, 0, .15, 0, .01), round: new Dial(d, round.pan, 0, .15, 0, .01)}; });
  }
  _band(k) { const b = new Players(this.ctx, {base: this.base, to: this.desk.music, timer: !this.test, rides: this.rides}); (this.bands ??= [])[k] = b; b.volume = this._music; this.band ??= b; }
  // the maker's list: first what this place needs, then the rest
  _ask(place) {
    if (!this.maker) { try { this.maker = new Worker(new URL('./maker.js', import.meta.url), {type: 'module'}); this.maker.onmessage = e => this._take(e.data); if (LIGHT) this.maker.postMessage({few: 3}); this.maker.onerror = () => { this.maker = {postMessage: L => this._make(L)}; const L = [...this.asked].filter(n => !this.got?.has(n)); this._make(L); }; } catch { this.maker = {postMessage: L => this._make(L)}; } }
    const L = [...FIRST[place] ?? [], ...THEN, ...has('street') ? FIRST.street : [], ...has('park') ? FIRST.park : [], ...has('sea') ? FIRST.sea : [], ...has('park') ? EAST : []].filter(n => !this.asked.has(n) && this.asked.add(n)); if (L.length) { this.made = false; this.maker.postMessage(L); }
  }
  // no worker here? then one sound after the other on the page itself, with pauses
  async _make(L) { const {make, RECIPES, versions} = await again(() => import('./make.js'), true); for (const name of L) for (let k = 0, of = versions(name, LIGHT ? 3 : 99); k < of; k++) { this._take({name, k, of, rate: RECIPES[name].rate, ch: make(name, k)}); await new Promise(r => setTimeout(r, 30)); } this._take({done: L.length}); }
  _take(q) { if (q.done) { this.made = true; if (LIGHT && this.maker?.terminate) { this.maker.terminate(); this.maker = {postMessage: L => this._make(L)}; } return; } (this.got ??= new Set()).add(q.name); if (this.test && this.desk) return this._put(q); this.raw.push(q); this._work(); }
  _put(q) { if (LIGHT && SHORT[q.name]) q.ch = q.ch.map(c => { const n = Math.floor(SHORT[q.name] * q.rate), fade = .4 * q.rate, d = c.slice(0, n); for (let i = Math.floor(n - fade); i < n; i++) d[i] *= (n - i) / fade; return d; });   /* Safari needs 9 MB for each second of an echo: in the light version they are shorter, and only there while somebody hears them */
    if (q.name === 'hall') { hall = this.ctx.createBuffer(2, q.ch[0].length, q.rate); q.ch.forEach((c, i) => hall.copyToChannel(c, i)); for (const b of this.bands) this.test ? b.hall.buffer = hall : this.jobs.push(() => { if (!LIGHT || b === this.band || b.list) b.hall.buffer = hall; }); } else this.desk.take(q); if (q.name === 'bowl' && !LIGHT) { const set = () => { this.kezar.bowl.buffer = this.desk.store.get('bowl')[0]; }; this.test ? set() : this.jobs.push(set); } }
  // one piece of work, then the picture gets its turn
  _work() { if (this.busy || !this.ctx || !this.jobs.length && !this.raw.length) return; this.busy = true; setTimeout(() => { const t = NOW(); do { if (this.jobs.length) this.jobs.shift()(); else this._put(this.raw.shift()); } while (NOW() - t < 1.5 && (this.jobs.length || this.raw.length)); this.busy = false; this._work(); }, 4); }
  _levels() { if (!this.desk) return; const m = this._music * this.calm; for (const b of this.bands ?? []) if (!b.leaving) { const v = m * (b.share ?? 1); if (b._volume !== v) b.volume = v; if (b._on !== this._on) b.on = this._on; } this.desk.effectsAt = this._effects / .8 * (this._on && this.state === 'playing' && !this.quiet ? 1 : 1.25) * this.calm; this.desk.level(this.desk.effectsAt, .1); }

  /* ---------- the band ---------- */
  // another place: the old tune fades, the new one is fetched meanwhile. evening 0..4 (heard.day) picks the tune it begins with (tune: another one than that), the others follow
  async place(name, evening = 0, tune = evening) {
    this.wanted = name; this.evening = this.plays = evening; this.coming = ''; this.stage = null; this._strike(); if (!this.ctx) return; this._ask(name); if (!this.world) { this.jobs.push(() => this.place(name, evening)); this._work(); return; } const job = this.job = (this.job ?? 0) + 1; this.wheels.enter(name); this.world.enter(name);
    const old = this.band; if (old.line.length || old.live) { this._leave(old); this.band = this.bands[old === this.bands[0] ? 1 : 0]; if (this.band.leaving) this._gone(this.band); } const b = this.band; this.world.band = b; this.state = 'loading'; this.last = false; this.quiet = false; b.asked = null; b._rail = null; b.rides ??= this.rides; b.tunes = old.tunes; b.tab ??= old.tab; b.notes ??= old.notes;
    try { await again(async () => { if (job !== this.job) return; b.trouble = null; await b.load(name, {tune}).catch(e => { throw e instanceof TypeError ? e : stop(e); }); if (b.trouble instanceof TypeError) throw b.trouble; }, true); /* (a TypeError is the line: then the band comes a little later) */ } catch (e) { if (job === this.job) { this.state = 'none'; console.warn('the band cannot play here:', e.message ?? e); } return; } this.rides = b.rides; if (job !== this.job) return; this.state = 'ready'; if (this.due) this._play();
  }
  /** the next place is near: the resting band fetches and unpacks its first tune now, so that the change has no gap */
  soon(name, evening = 0) { const b = this.bands?.[this.band === this.bands[0] ? 1 : 0], what = name + evening; if (!this.world || !b || b.leaving || b.line.length || b.live || this.coming === what || this.wanted === name) return; this.coming = what; b.rides ??= this.rides; b.tunes = this.band.tunes; b.tab ??= this.band.tab; b.notes ??= this.band.notes; b.load(name, {tune: evening}).catch(() => { this.coming = ''; }); }
  // a ride begins. While the band still plays it just plays on
  begin({again = false} = {}) { this.due = true; if (!this.ctx) return; if (this.state === 'ready') this._play(); else if (this.state === 'over' || again && this.state === 'playing') this.place(this.wanted, this.evening); }
  _play(at) { this.due = false; this.last = false; this.state = 'playing'; this.part = -1; this._open(this.band, at); this._levels(); }
  _open(b, at) { b.dry.gain.cancelScheduledValues(0); b.dry.gain.value = 1; b.quiet = false; b.garage(0, null, b._day); b._volume = this._music * this.calm * (b.share ?? 1); b._on = this._on; b.out.gain.cancelScheduledValues(0); b.out.gain.value = b._on ? b._volume * (1 - .2 * b._fog) : 0; b.play(at); }
  // another evening while one rides: over to its own first tune. In the last lines or at rest it only counts for the next ride
  _day(day) { this.evening = day; if (this.last || this.state === 'over' || this.state === 'none') return; if (this.state === 'playing') this.due = true; this.place(this.wanted, day); }
  // half a minute before the log: the last lines, then silence until the next begin()
  finish() { if (this.state !== 'playing' || this.last) return; this.last = true; if (this.quiet) this._hush(false); this.band.finish(); }
  // the last note should ring out while the rider sits down, but the last lines can only begin on every fourth bar line (so it is up to two bars early or late): is it the turn of the coming one? The band begins a piece four seconds before it is heard: only inside the newest one or at its end something can still change, and the file needs a second
  _ends(left, r, place) {
    const b = this.band, now = this.desk.now, e = b.line[b.line.length - 1], sits = place === 'sea' ? ashore(r) : aroundTheLog(left, r.v, LAST[this.way?.gate ? 'hill' : place] ?? LAST.street); if (!e) return sits < 30; const there = now + sits + .5, out = e.t.sections.find(q => q.name === 'out'), long = e.t.fade ?? (out ? out.seconds - e.t.edge : 12), next = b._line(e, now + .3, 4), inside = next && next < e.end - 1.5, line = inside ? next : e.end, bar = e.t.bars[e.s.bar + 1] - e.t.bars[e.s.bar];
    return line > now + (inside ? 1.2 : 5) && line + long + 2 * bar >= there;
  }
  _leave(b) { const t = this.ctx.currentTime; b.out.gain.cancelScheduledValues(t); b.out.gain.setTargetAtTime(0, t, .5); b.leaving = t + 2.2; if (this.garage && b.at) { b.garageOut.disconnect(); b.at = null; } }
  _gone(b) { b.share = 1; b.breath = 0; if (b.there) { b.there = false; b.out.disconnect(); b.out.connect(this.desk.music); } for (const e of b.line) for (const [n] of e.nodes) try { n.stop(); } catch {} b.line = []; b.live = false; b.ended = false; b.asked = null; b.leaving = 0; b.ringing = []; b._rail = null; for (const f of b.buffers.keys()) if (f !== 'notes.opus') b.buffers.delete(f); if (LIGHT && b !== this.band) b.hall.buffer = null; }
  _hush(on) { if (this.quiet === on) return; this.quiet = on; this.band.hush(on); this._levels(); }
  /* the last evening: the four play their own song on the dune beside the log (world.spots 'garage', stage: 1 somebody comes to the log, 2 they want to play). The resting player gets it ready; four clicks of the sticks, and it is heard from where they stand, however one turns the head. beat goes back to the people, so that hands and drums move with what one hears */
  _stage(w) {
    const g = w.spots?.get('garage'), t = this.ctx.currentTime; if (!g) return; let q = this.stage; if (!g.stage || w.place === 'park') { g.beat = null; if (q) { this.stage = null; if (q.t0) { this._leave(q.b); this.state = 'over'; } } return; }
    if (!q) { const old = this.band, b = this.bands[old === this.bands[0] ? 1 : 0]; if (b.live || b.leaving || b.line.length) this._gone(b); this.coming = ''; b.asked = null; b._rail = null; b.rides ??= this.rides ?? old.rides; b.tunes = old.tunes; b.tab ??= old.tab; b.notes ??= old.notes; q = this.stage = {b, ready: false, t0: 0, beat: .55}; b.load('street', {tune: 0}).then(() => { q.ready = true; }, e => { q.dead = true; console.warn('the band on the dune cannot play:', e.message ?? e); }); }
    if (q.dead) { g.beat = null; return; } const b = q.b;
    if (!q.t0) { if (g.stage < 2 || !q.ready) { g.beat = -9; return; } const T = b.tunes[b.list[b.start.tune]], old = this.band; q.beat = (T.bars[1] - T.bars[0]) / 4; q.t0 = t + .25 + 4 * q.beat; if (old.live || old.line.length) this._leave(old); this.band = this.world.band = b; this.quiet = false; b.out.disconnect(); b.out.connect(this.dune.in); b.there = true; this._play(q.t0); for (let k = 0; k < 4; k++) this._sticks(q.t0 - (4 - k) * q.beat, k, this.dune.in); }
    const o = this.world, h = t < q.t0 ? null : b.now(t); g.beat = h ? (h.bar + h.phase) * 4 : (t - q.t0) / q.beat; b.flow = .6; b.fog = w.fog * .35; o.hear(g.x, g.y, g.z); this.dune.side.to(o.side * .85); this.dune.dull.to(11000 * (1 - .5 * max(0, o.back)));
  }
  /* THE CONCERT in Kezar Stadium, where the bike's ride beyond the lake ends (rules/east.js). The resting player is the band on the stage, and it has been playing for a while when one comes over Hippie Hill. From there on the wind brings its bass, and the ride's own tune draws back until it is gone at the carousel; behind the wall of the stadium one knows the tune; through the gate it opens. It plays on through the whole break, tune after tune, and between them the crowd claps. The rider's own notes then come from the stage, too.
     beat goes to the people and the light show: w.stageBeat (and spots 'concert', beat), -9 when nobody plays */
  _concert(w) {
    const s = w.S?.s ?? w.ride.s, t = this.ctx.currentTime, K = this.kezar, o = this.world; let q = this.gig; if (w.course?.id !== 'east' || w.place !== 'park' || q && s < 1300) { if (q) { const on = q.on; w.stageBeat = -9; this._strike(); if (on) { this.due = w.course?.id !== 'east'; this.place('park', this.evening, this.evening + 1); } } return; }   // the bus drives up to the tower: the ride's band is back at once, with the other one of its two tunes
    this.circle.update(w, s, q?.on ? null : this.band); const open = ss(2550, 2612, s);
    // the ride's own tune draws back. Whoever lands beyond the carousel (the page of places) never hears it: there the player that just got ready for the ride goes onto the stage at once
    if (!q?.on && !q?.dead) { const v = s < 1500 ? 1 : 1 - ss(2060, 2305, s), x = this.band; if (abs(v - (x.share ?? 1)) > .015 || !v && x.share !== 0) { x.share = v; this._levels(); } }
    if (!q) { const here = s > 2305, old = this.band, b = here ? old : this.bands[old === this.bands[0] ? 1 : 0], rides = this.rides ?? old.rides; w.stageBeat = -9; if (s < 1500 || !rides || b.leaving) { if (here) o.crowd(w, s, open, true); return; } if (LIGHT && K && !K.bowl.buffer) K.bowl.buffer = this.desk.store.get('bowl')?.[0] ?? null; this.circle.fetch(this.ctx); if (here) { this.job = (this.job ?? 0) + 1; this.due = false; this.state = 'loading'; } if (b.live || b.line.length) this._gone(b); this.coming = ''; b.asked = null; b._rail = null; b.rides = {...rides, stage: STAGE}; b.tunes = old.tunes; b.tab ??= old.tab; b.notes ??= old.notes; q = this.gig = {b, ready: false, dead: false, on: false, t0: 0, over: null, count: null, clapAt: 0, next: false}; this._hire(b, s).then(() => { q.ready = true; }, e => { q.dead = true; console.warn('the band on the stage cannot play:', e.message ?? e); }); }
    const b = q.b; if (q.dead) return; if (!q.t0) { if (!q.ready || s < 2045) { if (s > 2305) o.crowd(w, s, open, true); return; } q.t0 = t + .15; b.share = 1; b.breath = BREATH; b.fog = w.fog * .3; b.flow = .7; b.out.disconnect(); b.out.connect(K.in); b.there = true; if (s < 2305) { K.lid.to(150, .01); K.top.to(150, .01); } this._open(b, q.t0); if (s > 2305) { const g = b.out.gain, v = g.value; g.cancelScheduledValues(0); g.setValueAtTime(0, t); g.setTargetAtTime(v, q.t0, .5); } }
    if (!q.on && s > 2305) { const old = this.band; if (old !== b) { this.job = (this.job ?? 0) + 1; this.due = false; if (old.live || old.line.length) this._leave(old); } this.band = o.band = b; q.on = true; this.quiet = false; this.last = false; this.state = 'playing'; this._levels(); }
    // how much of it gets here: how loud, how dull, how much echo, how much the wind takes away (HEARD), and from where
    let i = 0; while (i < HEARD.length - 2 && HEARD[i + 1][0] < s) i++; const A = HEARD[i], B = HEARD[i + 1], k = clamp((s - A[0]) / (B[0] - A[0]), 0, 1), f = A[2] * (B[2] / A[2]) ** k * (1 - .25 * w.fog); o.hear(STAND.x, STAND.y, STAND.z);
    K.loud.to(10 ** ((A[1] + (B[1] - A[1]) * k) / 20) * (1 - (A[4] + (B[4] - A[4]) * k) * (1 - ss(.22, .68, o.gust)))); K.lid.to(f * (1 - .3 * open * max(0, o.back))); K.top.to(f); K.body.to(5 * (1 - open)); K.send.to(A[3] + (B[3] - A[3]) * k); K.side.to(o.side * .85); K.round.to(o.side * .8 * (1 - open));
    // a tune is over: the crowd. A breath, four clicks of the sticks, and the next one begins
    const e = b._here(t), n = b.line[b.line.length - 1], h = t >= q.t0 && t < e.end ? b.now(t) : null, beat = h ? (h.bar + h.phase) * 4 : -9; w.stageBeat = beat; { const g = w.spots?.get('concert'); if (g) g.beat = h ? beat : null; } if (e.last && t > e.end - 3.6 && q.over !== e) { q.over = e; o.applaud(); } if (n !== e && n.rest && q.count !== n) { const long = (n.t.bars[1] - n.t.bars[0]) / 4; if (t > n.at - 4 * long - .3) { q.count = n; for (let j = 0; j < 4; j++) this._sticks(n.at - (4 - j) * long, j, K.in); } }
    // where the tune comes back to its bright part they clap along on two and four
    if (h && h.section === 'B2' && s > 2400) for (let j = 1; j < 4; j += 2) { const x = h.start + h.length * j / 4; if (x > t + .02 && x < t + .14 && x > q.clapAt + .2) { q.clapAt = x; let from = 1e9, to = 0; for (const p of e.t.sections) if (p.name === 'B2') { from = min(from, p.bar); to = max(to, p.bar + p.bars); } o.clap(x, (h.bar + j / 4 - from) / (to - from)); } }
    o.crowd(w, s, open, !h); if (w.ride.log?.name === 'concert' && !q.next) { const x = this.bands.find(x => x !== b); if (!x.leaving && !x.line.length) { q.next = true; x.rides ??= b.rides; x.tunes = b.tunes; x.tab ??= b.tab; x.notes ??= b.notes; x.load('park', {tune: this.evening + 1}).catch(() => {}); } }   // for the way up the hill
  }
  // they are in the middle of a tune: the bright part (B2), when the drums are back, begins while one rolls down Kezar Drive, and its end comes a while after the rider sat down
  async _hire(b, s) { const id = STAGE[this.evening % STAGE.length], T = b.tunes[id] ??= await b._json(id + '.json'), wait = max(4, (2430 - max(2045, s)) / 9.8), to = T.bars[T.sections.find(q => q.name === 'B2').bar]; let k = 0; for (let i = 0; i < T.sections.length; i++) if (to - T.bars[T.sections[i].bar] >= wait) k = i; await b.load('stage', {tune: this.evening, section: k}); }
  /** a ride better than all before: one warm chord, strummed softly on the guitar of the band, in the harmony of its last lines */
  _chord(b) { if (!b.tab || !b.notes || !b.line.length) return; const at = b._can() ? b._grid(b.tunes[b._here().t.id].beat, .06) : this.ctx.currentTime + .1, h = b.now(at + .001); if (!h) return; const keep = b.ringing, l = h.chord, from = l.length > 6 ? 1 : 0; b.ringing = []; b._note(h.root, at, .30, {low: true, hold: 2.5}); for (let i = 0; i < 4 && from + i < l.length; i++) { b.ringing = []; b._note(l[from + i], at + .03 + .036 * i, .25 - .025 * i); } b.ringing = keep; }
  /** the stage is struck: whoever still plays there fades */
  _strike() { const q = this.gig; if (!q) return; this.gig = null; q.b.breath = 0; this.kezar.loud.to(0, .7); /* so that the next concert begins from nothing */ if (q.b !== this.band && (q.b.live || q.b.line.length)) this._leave(q.b); for (const b of this.bands) b.share = 1; this.world?.crowdGone(); }
  _sticks(at, k, to) { const c = this.ctx, R = c.sampleRate, TAU = Math.PI * 2; if (!this.wood) { const b = this.wood = c.createBuffer(1, Math.round(R * .09), R), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) { const t = i / R; x[i] = (.60 * Math.sin(TAU * 2480 * t) * Math.exp(-t / .010) + .40 * Math.sin(TAU * 3710 * t + .6) * Math.exp(-t / .006) + .32 * Math.sin(TAU * 1290 * t) * Math.exp(-t / .014) + .25 * (Math.random() * 2 - 1) * Math.exp(-t / .0016)) * min(1, t / .0004); } } const n = c.createBufferSource(), v = c.createGain(); n.buffer = this.wood; n.playbackRate.value = 1 + .015 * Math.sin(k * 5); v.gain.value = (.20 + .03 * k) * (this._on ? this._music * this.calm : 0); n.connect(v).connect(to); n.start(at); }
  // by hand in tests, else the bands tick by themselves
  tick() { for (const b of this.bands ?? []) if (this.test) b.tick(); this._bands(); }
  _bands() { if (!this.band) return; const t = this.ctx.currentTime; for (const b of this.bands ?? []) if (b.leaving && t > b.leaving) this._gone(b); const b = this.band; if (this.state === 'playing' && b.ended && (b.line.at(-1)?.end ?? 0) < t) { this.state = 'over'; this._levels(); } }
  // nobody calls update() any more (a pause, a picture that hangs): the wheels must not hum on, and the band steps back
  _watch() { this._bands(); if (this.desk && !this.silent && this.seen && !document.hidden && NOW() - this.seen > 450) { this.silent = true; this._calm(.3); this.desk.level(0, .08); } }
  _calm(v) { if (this.calm === v) return; this.calm = v; this._levels(); }

  /* ---------- once per picture ---------- */
  // whatever goes wrong in here, the ride goes on; it is said once
  update(dt, w) { try { this._update(dt, w); } catch (e) { if (!this.trouble) console.error('sound:', this.trouble = e); } }
  _update(dt, w) {
    if (!this.garage || !w.ride || !this.test && this.ctx.state !== 'running') return; const d = this.desk, r = w.ride; d.now = this.ctx.currentTime; this.seen = NOW(); if (this.silent) { this.silent = false; this._calm(w.paused ? .3 : 1); this._levels(); }
    if (w.paused !== this.paused) { this.paused = w.paused; this._calm(w.paused ? .3 : 1); d.near.to(w.paused ? 0 : 1); }
    this.world.update(dt, w); if (!w.paused) { const S = w.S ?? r; this.world.hear(S.x, S.y, S.z); this.wheels.pan = this.world.side * .8; this.wheels.ear = w.camera.position; this.wheels.close = r.log?.name === 'concert' ? 1.35 : .55 + .45 * min(1, this.world.beds.surf.level.v / .3); /* small sounds in the hand: beside the sea, and more so in front of a stage, a hand has to be louder than on the quiet hill under the tower */ d.near.to(this.world.far > 14 ? (14 / this.world.far) ** 1.1 : 1); this.wheels.update(dt, w); }
    if (this.breathe) { this.breathe -= dt; if (this.breathe <= 0) { this.breathe = 0; d.level(d.effectsAt, .5); this.band._set(); } }
    this._stage(w); this._concert(w); this._play_along(dt, w, r);
  }
  // the table in reference/engine.md: what the ride tells the band
  _play_along(dt, w, r) {
    const b = this.band, c = w.course, s = w.S?.s ?? r.s, jump = this.s0 === null || abs(s - this.s0) > 30, back = this.s0 !== null && s < this.s0 - 100; this.s0 = s; const street = w.place === 'street', sea = w.place === 'sea', left = (c?.end ?? 1e9) + (c?.after ?? 0) - s, day = w.day ?? w.evening ?? 0; const show = this.gig?.on; if (day !== this.evening && w.place === this.wanted) this._day(day); if (this.stage?.t0) return;
    if (c !== this.way) { if (this.way && jump && this.state === 'playing' && !this.last && !show && w.place === this.wanted) b.turn(); this.way = c; }   /* the bike flies from one hill to the next: the tune goes along */
    if (jump) { this.part = -1; if (back && left > 300) { if (this.state === 'over') this.begin(); else if (this.last && this.state === 'playing') { if (b.ended || this.plays !== this.evening) { this.due = true; this.place(this.wanted, this.evening); } else { b.asked = null; this.last = false; } } } }
    if (w.best !== this.best) { this.best = w.best; if (w.best && !show && this._on) this._chord(b); }
    if (this.auto && this.state === 'ready' && !this.due && (sea ? r.part !== 'sand' : r.v > .3) && !r.ended && !w.paused) this._play(); if (this.state !== 'playing') return;
    b.flow = show ? .7 : r.flow?.felt ?? .4; b.fog = w.fog * (show ? .3 : 1); this.lean = glide(this.lean, r.air ? 0 : r.lean ?? 0, .09, dt); b.bend(this.lean);
    // three different things in one chain, and it is counted: one very soft note of the guitar on the next beat, no more. Less than that is only a number in the corner
    if (w.won !== this.won) { this.won = w.won; if (w.won && w.won.times >= 2 && b._can()) { const at = b._grid(b.tunes[b._here().t.id].beat, .03), h = b.now(at + .001); if (h) { const keep = b.ringing; b.ringing = []; b._note(h.chord[h.chord.length * .7 | 0], at, .17); b.ringing = keep; } } }
    // a new part of the way, a new part of the tune
    const P = c?.stretches; if (P) { let k = this.part < 0 ? P.length - 1 : this.part; if (this.part < 0) while (k > 0 && P[k].at_m > s) k--; else while (k + 1 < P.length && P[k + 1].at_m <= s) k++; if (this.part >= 0 && k !== this.part && !this.last && !show) b.turn(); this.part = k; }
    for (let i = 0; i < w.news.length; i++) { const n = w.news[i]; switch (n.what) {
      case 'rise': this.news.inStep = !!n.inStep; b.rise(this.news); break; case 'style': b.style(); break; case 'slide': b.rail(true); break; case 'slide off': b.rail(false); break; case 'land': b.land(n.hit ?? 0); break; case 'stumble': b.rail(false); b.stumble(); break;
      case 'crossing': if (street && s > 2782 && s < 6200 && /Avenue|Boulevard|Highway/.test(n.street ?? '')) b.avenue(); break; case 'wave': if (!this.last) b.turn(); break; case 'finish': if (!show) this.finish(); break;
      case 'stone': { const o = this.world, c = b.live ? b.now()?.chord : null; o.hear(n.x, n.y, n.z); o.at(o.things, 'chime', .16 / (1 + 4 / (1 + o.far)) /* right under the wheels it must not ring louder than the band */, n.x, n.y, n.z, 8, {rate: c ? 2 ** ((c[n.note * c.length >> 3] + 12 - 88) / 12) : n.rate, top: 12000}); break; }
      case 'gone': case 'doorway': this.breathe = 1.3; this.desk.level(0, .05); b.out.gain.setTargetAtTime(0, this.desk.now, .05); break; } }
    if (b._rail && r.mode !== 'slide' && r.mode !== 'rail') b.rail(false);
    // the long stairs of the hill and the hollow of a wave are quiet
    const steps = street && s > 1331 && s < 1484, hollow = r.hollow ?? 0; if (steps || hollow > .45) this._hush(true); else if (this.quiet && !steps && hollow < .25) this._hush(false);
    if (!this.last && c?.id !== 'east' && (sea ? r.part === 'in' || r.part === 'walk' : left < 480) && (this.look = (this.look ?? 0) + 1) % 12 === 0 && this._ends(left, r, w.place)) this.finish();
    // 27th Avenue: this evening's players stand in the garage. On the last evening they are not there; spots may put them on the dune
    const g = this.garage, own = w.spots?.get('garage'); let near = 0; if (own && own.on !== false) { this.world.hear(own.x, own.y, own.z); near = 1 - ss(26, own.reach ?? 189, this.world.far); } else if (!own && street && day < 4 && s > 3600 && s < 4050) { this.world.hear(GARAGE[0], this.world.y - 1, GARAGE[2]); near = 1 - ss(26, 189, this.world.far); }
    if (near > 0) { const o = this.world; g.side.to(o.side); g.dull.to(clamp(3300 / (1 + o.far / 120), 700, 3300) * (1 - .3 * w.fog)); g.loud.to(this._on ? this._music * this.calm * .78 / (1 + (max(0, o.far - 4) / 34) ** 1.25) : 0); } if (near > 0 || this.near > 0) b.garage(near, this.box, day); this.near = near; if (!near) g.loud.to(0, .3);
  }
}
// seconds until the rider sits (measured in the game). On wheels the last steps and the sand take their own time: meters, seconds from there, seconds of walking after the last meter; before them the speed of this moment and the usual one count half each. From the sea: 22 seconds in with the last wave, 4 up the beach, then the picture melts and he is twelve meters before the log
const LAST = {street: [130, 23.3, 7.5, 11.4], hill: [30, 17.4, 11.2, 9.3]};
const aroundTheLog = (left, v, [m, T, walk, usual]) => left > m ? T + (left - m) / ((v + usual) / 2) : walk + (T - walk) * left / m;
const ashore = r => r.part === 'in' ? max(0, 22.4 - r.pt) + 17.5 : r.pt < 4.3 ? 17.5 - r.pt : max(0, Math.hypot(r.c.west(r.wx, r.wz) - r.goal[0], r.c.north(r.wx, r.wz) - r.goal[1]) - 3.2) / 1.5 + 7.3;
// the band on the stage of Kezar Stadium: the middle of the loudspeakers in the world; which tune one hears first on which evening (Monday the dreamiest; the others follow like on a record); the seconds between two tunes
const STAND = {x: 3155, y: 83, z: -847}, STAGE = ['sea', 'street2', 'street3', 'sea2', 'street'], BREATH = 8.2;
// ride meters beyond the lake: how loud (dB), up to which pitch (Hz), how much echo, how much of it the wind takes away. The crest of Hippie Hill, the meadow, the carousel, Kezar Drive, the wall, the gate, the track
const HEARD = [[2045, -60, 150, .40, .9], [2098, -19.5, 165, .40, .88], [2200, -17, 190, .38, .8], [2335, -15, 240, .36, .6], [2440, -12.5, 420, .32, .35], [2520, -11, 640, .27, .15], [2552, -10.5, 800, .25, .05], [2580, -5.8, 3800, .17, 0], [2612, -3.8, 9500, .13, 0], [2660, -2.8, 17500, .10, 0]];
const GARAGE = W(-559.5, 21.8, 0);                                                       // the middle of the four who play there (src/folk/known.js: band.home)
