// ONE PICTURE MELTS INTO THE NEXT, as in a film: the last picture lies on top while the world under it changes, then it fades. For the jump from the park to the tower's hill, and from one evening to the next.
//   const cut = new Cut()      cut.ready(canvas) once behind the opening      cut.take(canvas) right after a picture was drawn      then change the world, and cut.melt(seconds)
export class Cut {
  /** hidden: what may be done while the paper lies over the picture */
  constructor(hidden = () => {}) { this.hidden = hidden; const c = this.paper = document.createElement('canvas'); Object.assign(c.style, {position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', opacity: '0', visibility: 'hidden'}); document.body.insertBefore(c, document.body.querySelector('canvas')?.nextSibling ?? null); this.ink = c.getContext('2d', {alpha: false}); this.t = -1; this.long = 1; this.wait = 0; }
  size(from) { const w = Math.round(innerWidth * Math.min(1.5, devicePixelRatio)), h = Math.round(innerHeight * Math.min(1.5, devicePixelRatio)); if (this.paper.width !== w || this.paper.height !== h) { this.paper.width = w; this.paper.height = h; } void from; }
  /** the very first copy of a picture takes long: once behind the opening */
  ready(from) { this.size(from); try { this.ink.drawImage(from, 0, 0, this.paper.width, this.paper.height); } catch { /* the first real one will do it */ } }
  take(from) { this.size(from); this.ink.drawImage(from, 0, 0, this.paper.width, this.paper.height); this.paper.style.visibility = 'visible'; this.paper.style.opacity = '1'; this.t = 0; this.long = 1e9; this.wait = 2; this.hidden(); }
  /** the new picture may show itself now */
  melt(seconds = .7) { if (this.t >= 0) this.long = seconds; }
  get on() { return this.t >= 0; }
  /** once per picture, in real seconds. The two first pictures of the new world stay hidden: they may have taken a little longer */
  step(dt) { if (this.t < 0 || this.long > 1e8) return; if (this.wait > 0) { this.wait--; return; } this.t += dt; const k = Math.min(1, this.t / this.long); this.paper.style.opacity = String(1 - k * k * (3 - 2 * k)); if (k >= 1) { this.t = -1; this.paper.style.visibility = 'hidden'; } }
}
