// THE FIRST MOMENT. The menu comes up at once (game/door.js), then a look at what this device can carry (shared/decide.js), then the game is fetched: everything, or in the light version only one ride. If nothing works, a few friendly words over the still picture instead of a black window.
import './game/pages.css';   // the first words on the page wear their own look from the first moment
import {decide, failed, webgl2} from './shared/decide.js';
import {online} from './shared/online.js';
import {again, stop} from './shared/again.js';
import {Door} from './game/door.js';
const Q = new URLSearchParams(location.search), TESTS = Q.has('manual'), STRAIGHT = TESTS || Q.has('place');   // tests, and ?place=park, go straight in without a menu
// Every start leaves a trace in this browser: how far it came and what went wrong. If a phone runs out of memory the page simply disappears, and only this tells the next start (and check.html) about it
const TRY = 'sunset.try', t0 = performance.now(), trace = {step: 'start', how: 'full', err: ''}, keep = () => { try { localStorage.setItem(TRY, JSON.stringify(trace)); } catch { /* a private window */ } };
window.__trace = (step, err = '') => { window.__alive?.(); trace.step = step; if (err && !trace.err) trace.err = String(err).slice(0, 400); trace.ms = Math.round(performance.now() - t0); trace.at = Date.now(); online.step(step, trace.how, trace.ms, trace.err); keep(); };
addEventListener('error', e => { if (trace.step !== 'open') window.__trace(trace.step, e.message + ' ' + (e.filename ?? '').split('/').pop() + ':' + e.lineno); }); addEventListener('unhandledrejection', e => { if (trace.step !== 'open') window.__trace(trace.step, e.reason?.message ?? e.reason); });
let life = performance.now(); window.__alive = () => { life = performance.now(); };   // every sign of progress
/* Files on their way, and files that do not come although they were asked for again and again (shared/again.js; the workers tell it, too). As long as one is on its way, silence is the line's fault and not the device's (trace.line: decide.js reads it at the next start) */
let coming = 0, missing = 0; const gap = on => { const w = document.querySelector('.when'), e = w?.querySelector('.gap'); if (!w || on === !!e) return; if (on) w.insertAdjacentHTML('beforeend', '<b class="gap" role="status">The connection dropped. Trying again</b>'); else e.remove(); };
window.__net = (more, bad = 0) => { coming += more; missing += bad; window.__alive(); gap(missing > 0); if (trace.line !== coming > 0) { trace.line = coming > 0; keep(); } };
addEventListener('pagehide', () => { if (!/^(open|chip lost|no chip)$/.test(trace.step)) window.__trace('left'); });   // somebody closed it while it was loading: that says nothing about the device
const why = () => trace.err ? `<small style="display:block;margin-top:.8em;opacity:.6;font-size:.78em;word-break:break-word">At "${trace.step}": ${trace.err.replace(/</g, '&lt;').slice(0, 220)}</small>` : '';
const say = (title, text, button) => {
  document.getElementById('sorry')?.remove(); const e = document.createElement('div'); e.id = 'sorry'; e.innerHTML = `<h2>${title}</h2><p>${text}</p>${button ? `<button type="button">${button}</button>` : ''}`;
  document.head.insertAdjacentHTML('beforeend', '<style>#sorry { position: fixed; z-index: 60; left: 50%; bottom: 9vh; transform: translateX(-50%); box-sizing: border-box; width: min(34em, 88vw); padding: 1.5em 1.8em 1.6em; border-radius: 1.4em; font: 500 clamp(15px, 1.25vw, 20px)/1.45 var(--ui); color: var(--ink); background: rgba(38, 18, 27, .82); box-shadow: inset 0 0 0 1px rgba(255, 250, 242, .13), 0 .5em 2em rgba(24, 8, 14, .26); -webkit-backdrop-filter: blur(24px); backdrop-filter: blur(24px); } #sorry h2 { margin: 0 0 .35em; font-size: 1.4em; font-weight: 700; letter-spacing: -.015em; } #sorry p { margin: 0; } #sorry button { margin: 1.1em 0 0; min-height: 44px; padding: .6em 1.3em; border: 0; border-radius: 1.2em; font: inherit; font-weight: 600; color: #2c120a; background: #ff9a4d; cursor: pointer; }</style>');
  document.body.append(e); return e.querySelector('button');
};
/* Something broke before the game came to life: the graphics chip gave up, an error, or nothing moved for a minute and a half. Then the page starts again by itself with the next simpler version (decide.js); only when there is none left it says so */
let over = false; const nextVersion = (err, stop, own = true) => {   // own: it is the device. If it was the line, nothing is written down against the device, and the page begins anew as soon as somebody answers
  if (over) return; over = true; window.__trace(trace.step, err); console.error(err); if (TESTS || Q.has('full') || Q.has('light')) { if (stop) throw stop; return; }
  let tries = 9; try { tries = +(sessionStorage.getItem('sunset.tries') || 0) + 1; sessionStorage.setItem('sunset.tries', tries); } catch { /* a private window: do not go round in circles */ }
  if ((!own || failed(trace.how)) && tries < 4) { try { if (device.only && door?.wants) sessionStorage.setItem('sunset.go', JSON.stringify(door.wants)); } catch { /* then the menu comes up */ } window.__trace('left'); if (own) return location.reload(); gap(true); return void again(() => fetch('./', {cache: 'no-store'})).then(() => location.reload()); }
  document.getElementById('start')?.style.setProperty('display', 'none'); say('The ride could not start', 'Please load the page once more. If it happens again, try a current version of Chrome, Edge or Safari.' + why(), 'Try again').addEventListener('click', () => location.reload());
};
/** the game itself, asked for again like every other file; for a browser that remembers the failure, under another name. (Until its first word it counts as on its way: main.js) */
const MAIN = document.querySelector('link[rel=modulepreload][href*="/main-"]')?.href, bring = () => { let n = 0; window.__net(1); return again(() => (n++ < 2 || !MAIN ? import('./main.js') : import(/* @vite-ignore */ MAIN + '?' + n)).catch(async e => { if (!/dynamically imported|module script|preload CSS/i.test(e?.message)) throw stop(e); if (MAIN && (await fetch(MAIN, {method: 'HEAD'})).status === 404) throw stop(Object.assign(e, {gone: true})); throw e; })); };
const fetchGame = () => {
  window.__alive(); const watch = setInterval(() => { if (trace.step === 'open' || trace.step === 'ready' || over) return clearInterval(watch); const quiet = performance.now() - life; if (document.hidden) window.__alive(); else if (quiet > (coming > 0 ? 6e4 : 9e4)) nextVersion('nothing moved for a minute', null, !coming); else if (coming > 0 && quiet > 25e3) gap(true); }, 3000);
  return bring().catch(e => { if (window.__game) throw e; nextVersion(e?.message ?? e, e, !e?.gone); }); };
/** picture.js calls this when the graphics chip is gone. While riding that happens to a phone that was put away for a while: the light version then goes on by itself where it was, as soon as somebody looks at it again */
window.__lost = (what = '') => {
  if (trace.step !== 'open' && trace.step !== 'ready') return nextVersion('the graphics chip gave up. ' + what); if (over) return; over = true; const soon = performance.now() - opened < 2e4; window.__trace('chip lost', what); if (soon && !document.hidden) failed(trace.how);
  const back = () => { const g = window.__game?.where?.(); try { if (g && device.light) sessionStorage.setItem('sunset.go', JSON.stringify(g)); } catch { /* the menu */ } location.reload(); };
  if (device.light || soon) { if (!document.hidden) return back(); document.addEventListener('visibilitychange', () => { if (!document.hidden) back(); }); return; }
  say('The picture is gone', 'The graphics of this device stopped, probably because another program needed them.', 'Start again').addEventListener('click', back);
};
let opened = 0; window.__opened = () => { opened = performance.now(); gap(false); try { sessionStorage.removeItem('sunset.tries'); } catch { /* fine */ } };
const door = STRAIGHT ? null : window.__door = new Door();
let adapter = null; try { adapter = await navigator.gpu?.requestAdapter({powerPreference: 'high-performance'}) ?? null; } catch { /* no */ }
const version = decide(adapter), device = window.__device = {gl: version.gl, light: version.light, why: version.why, only: null, at: null}; Object.assign(trace, {how: version.how, build: version.build});
if (version.gl && !webgl2()) { window.__trace('no chip'); document.getElementById('start')?.style.setProperty('display', 'none'); say('This browser cannot show the ride', 'Sunset Ride draws a whole neighborhood and needs a graphics chip for it. Please open this page in a current version of Chrome, Edge or Safari.'); }
else if (!door) { window.__trace('chip'); fetchGame(); }
else {
  door.load = where => { if (where) { device.only = where.ride; device.at = where.at ?? null; } window.__trace('chip'); fetchGame(); }; door.version(version);
  // a light version that waits for the choice (the last start did not get through): what every ride needs is fetched in the meantime, quietly
  if (version.light && !device.only) setTimeout(() => { for (const f of ['street', 'lines', 'far', 'hill', 'park', 'woods', 'shore', 'upper', 'roads', 'east', 'seen']) fetch(`./bake/${f}.bin`, {priority: 'low'}).catch(() => {}); }, 900);
}
// Visits are counted, and only at the public address (Cloudflare Web Analytics: page views and loading times). On your own computer and everywhere else nothing is sent. The number names the page, not a person. What a ride tells the game's own server: shared/online.js.
if (/^(www\.)?sunsetride\.online$/.test(location.hostname)) { const s = document.createElement('script'); s.type = 'module'; s.src = 'https://static.cloudflareinsights.com/beacon.min.js'; s.dataset.cfBeacon = '{"token": "8686f38a77424d83a9c29790741e5204"}'; document.head.append(s); }
