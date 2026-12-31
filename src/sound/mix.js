// THE DESK: the store of finished sounds, dials that only move when something really changed, loops, voices for single sounds, rooms, and the master with its limiter.
// Nothing here builds anything while riding, except the one small source that the browser wants for every single sound.
const {abs, min, max, random, floor, tanh} = Math;
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, glide = (a, b, tau, dt) => a + (b - a) * (1 - Math.exp(-dt / tau));
// a dial on a node: near = the share it must change by before the browser is told, least = the same as a number. A value that is no number is ignored, it must never stop the game
export class Dial {
  constructor(desk, param, v = 0, tau = .04, near = .03, least = 1e-4) { this.desk = desk; this.p = param; this.v = v; this.tau = tau; this.near = near; this.least = least; if (param) param.value = v; }
  to(v, tau = this.tau) { const d = abs(v - this.v); if (!(d < 1e9) || d < this.least && v !== 0 || d === 0 || d < this.near * max(abs(v), abs(this.v))) return; this.v = v; this.p?.setTargetAtTime(v, this.desk.now, tau); }
}
// a sound that goes on: it runs (silently, if nobody wants it) as long as its place is being ridden
import {LIGHT} from '../shared/device.js';
export class Loop {
  constructor(desk, name, to, tau = .03) { this.desk = desk; this.name = name; this.g = desk.gain(0, to); this.level = new Dial(desk, this.g.gain, 0, tau); this.pace = new Dial(desk, null, 1, .03, .004); this.src = null; this.want = false; desk.loops.push(this); }
  run() { this.want = true; const s = this.desk.store.get(this.name); if (this.src || !s) return; const n = this.src = this.desk.ctx.createBufferSource(); n.buffer = s[0]; n.loop = true; n.playbackRate.value = this.pace.v; this.pace.p = n.playbackRate; n.connect(this.g); n.start(0, random() * s[0].duration); }
  rest() { this.want = false; this.level.to(0, .05); if (this.src) { this.src.stop(this.desk.now + .4); this.src = null; this.pace.p = null; } }
  to(level, pace) { this.level.to(level); if (pace !== undefined) this.pace.to(max(.04, pace)); }
}
// n voices for single sounds: each has its own loudness, its own dullness and its own place between left and right
export class Voices {
  constructor(desk, n, to) { this.desk = desk; this.all = Array.from({length: n}, () => { const pan = desk.pan(0, to), low = desk.filter('lowpass', 20000, .5, 0, pan), g = desk.gain(0, low); return {g, low, pan, src: null, until: 0, x: 0, y: 0, z: 0, loud: 0, far: 0, dull: 0, wide: 1}; }); }
  // plays a finished sound now (or at a later moment); without a free voice it is left out
  play(name, loud, at = 0, rate = 1, pan = 0, dull = 20000, which = -1) {
    const d = this.desk, set = d.store.get(name), now = d.now; if (!set || !(loud > 1e-4) || !d.awake) return null; let v = null; for (const q of this.all) if (q.until < now) { v = q; break; } if (!v) return null;
    const k = which >= 0 ? which % set.length : set.length < 2 ? 0 : (set.last = ((set.last ?? 0) + 1 + floor(random() * (set.length - 1))) % set.length), b = set[k] ?? set[0]; if (!b) return null; if (v.src) v.src.disconnect();
    const n = v.src = d.ctx.createBufferSource(), t = max(at || 0, now); n.buffer = b; n.playbackRate.value = rate = rate || 1; n.connect(v.g); v.g.gain.cancelScheduledValues(0); v.g.gain.value = loud; v.pan.pan.cancelScheduledValues(0); v.pan.pan.value = clamp(pan || 0, -1, 1); v.low.frequency.cancelScheduledValues(0); v.low.frequency.value = min(dull || 20000, 20000); n.start(t); v.until = t + b.duration / rate + .02; v.loud = loud; v.far = 0; return v;
  }
  hush() { for (const v of this.all) if (v.until > this.desk.now) v.g.gain.setTargetAtTime(0, this.desk.now, .05); }
}
const OUT = .5 / 1.2928;   // how loud the master is
export class Desk {
  constructor(ctx, to = ctx.destination) {
    this.ctx = ctx; this.now = ctx.currentTime; this.store = new Map(); this.loops = []; this.awake = true;
    // the master: a little headroom, one low-pass for diving under water, a soft limiter (Chrome lifts everything by 1.2928 behind these settings: measured, and taken back), and behind it a curve that no peak can leave
    const clip = this.clip = ctx.createWaveShaper(), curve = new Float32Array(4097); for (let i = 0; i <= 4096; i++) { const x = (i / 2048 - 1) * 2, a = abs(x); curve[i] = Math.sign(x) * (a < .7 ? a : .7 + .27 * tanh((a - .7) / .27)); } clip.curve = curve; clip.connect(to);
    this.trim = this.gain(OUT, clip); const lim = this.limiter = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 5; lim.ratio.value = 9; lim.attack.value = .002; lim.release.value = .16; lim.connect(this.trim); this.head = this.gain(.86, lim); this.wet = this.filter('lowpass', 20000, .5, 0, this.head); this.under = new Dial(this, this.wet.frequency, 20000, .08, .02);
    // three ways in: what the rider does, what the world does (its single things apart: only they have an echo), and the band
    this.effects = this.gain(1, this.filter('highpass', 42, .7, 0, this.wet)); this.loud = new Dial(this, this.effects.gain, 1, .08); this.ride = this.gain(1, this.effects); this.world = this.gain(1, this.effects); this.points = this.gain(1, this.world); this.near = new Dial(this, this.ride.gain, 1, .1); this.wide = new Dial(this, this.world.gain, 1, .1); this.music = this.gain(1, this.wet); this.bandAt = new Dial(this, this.music.gain, 1, .1);
    // what is heard under water goes around that low-pass; level() moves both ways in together
    this.low = this.gain(1, lim); this.lowAt = new Dial(this, this.low.gain, 1, .08);
    // rooms: the fronts of the houses, the trunks of a wood, a tunnel, a hollow wave, the bowl of a stadium. Each hears the rider and the world and gives a little back
    this.toRoom = this.gain(1); this.ride.connect(this.toRoom); this.some = this.gain(.9, this.toRoom); this.points.connect(this.some); this.rooms = {}; this.back = this.gain(1, this.wet); this.backAt = new Dial(this, this.back.gain, 1, .08); for (const k of ['street', 'woods', 'tunnel', 'barrel', 'bowl']) { const c = ctx.createConvolver(); c.normalize = false; const g = this.gain(0, this.back); c.connect(g); this.rooms[k] = {c, open: false, wet: new Dial(this, g.gain, 0, .15)}; }
  }
  /** everything off: the band, the ride, the world and what still echoes. A short ramp, or it clicks. once: before anything was heard */
  mute(off, once = false) { const g = this.trim.gain, v = off ? 0 : OUT; if (once) g.value = v; else g.setTargetAtTime(v, this.ctx.currentTime, .025); }
  level(v, tau) { this.loud.to(v, tau); this.lowAt.to(v, tau); this.backAt.to(v, tau); }
  gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  filter(type, f, q = .7, g = 0, to) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = type === 'lowpass' || type === 'highpass' ? 20 * Math.log10(q) : q; b.gain.value = g; if (to) b.connect(to); return b; }
  pan(v, to) { const p = this.ctx.createStereoPanner(); p.pan.value = v; if (to) p.connect(to); return p; }
  // a finished sound comes in from the maker: version k of a name
  take({name, k, of, rate, ch}) {
    const b = this.ctx.createBuffer(ch.length, ch[0].length, rate); ch.forEach((c, i) => b.copyToChannel(c, i)); let s = this.store.get(name); if (!s) this.store.set(name, s = Array(of).fill(null)); s[k] = b;
    if (this.rooms[name] && (!LIGHT || this.rooms[name].open)) this.rooms[name].c.buffer = b; for (const l of this.loops) if (l.name === name && l.want) l.run();
  }
  // a room that nobody listens to is not even asked. Safari needs 9 MB for each second of an echo: in the light version only a room in which somebody is right now has one
  room(name, wet) { const r = this.rooms[name]; if (wet > 0 && !r.open) { if (LIGHT) r.c.buffer = this.store.get(name)?.[0] ?? null; this.toRoom.connect(r.c); r.open = true; } r.wet.to(wet); if (!wet && r.open && (r.shut ??= this.now + 3) < this.now) { this.toRoom.disconnect(r.c); r.open = false; r.shut = undefined; if (LIGHT) r.c.buffer = null; } if (wet) r.shut = undefined; }
}
