// THE DOOR: looks whether this computer can show the ride, before anything big is loaded. If not, a few friendly words over the still picture instead of a black window.
import './game/pages.css';   // the first words on the page wear their own look from the first moment
const say = (title, text, button) => {
  const e = document.createElement('div'); e.id = 'sorry'; e.innerHTML = `<h2>${title}</h2><p>${text}</p>${button ? `<button type="button">${button}</button>` : ''}`;
  document.head.insertAdjacentHTML('beforeend', '<style>#sorry { position: fixed; left: 50%; bottom: 9vh; transform: translateX(-50%); box-sizing: border-box; width: min(34em, 88vw); padding: 1.5em 1.8em 1.6em; border-radius: 1.4em; font: 500 clamp(15px, 1.25vw, 20px)/1.45 var(--ui); color: var(--ink); background: rgba(38, 18, 27, .72); box-shadow: inset 0 0 0 1px rgba(255, 250, 242, .13), 0 .5em 2em rgba(24, 8, 14, .26); -webkit-backdrop-filter: blur(24px); backdrop-filter: blur(24px); } #sorry h2 { margin: 0 0 .35em; font-size: 1.4em; font-weight: 700; letter-spacing: -.015em; } #sorry p { margin: 0; } #sorry button { margin: 1.1em 0 0; padding: .6em 1.3em; border: 0; border-radius: 1.2em; font: inherit; font-weight: 600; color: #2c120a; background: #ff9a4d; cursor: pointer; } #load { display: none; }</style>');
  document.body.append(e); return e.querySelector('button');
};
const start = () => import('./main.js').catch(e => { if (!window.__game) say('The ride could not start', 'Please load the page once more. If it happens again, try a current version of Chrome or Edge on a computer.'); throw e; }), Q = new URLSearchParams(location.search);
let adapter = null; try { adapter = await navigator.gpu?.requestAdapter(); } catch { /* no */ }
const finger = navigator.maxTouchPoints > 1 && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;   // a phone or a tablet without anything to press
if (!adapter) say('This browser cannot show the ride', 'Sunset Ride draws a whole neighborhood with WebGPU. Please open this page in a current version of Chrome or Edge, on a computer.');
else if (finger && !Q.has('manual')) say('Bring a keyboard', 'Skating, surfing and riding here take arrow keys and a space bar, or a game controller. Please open this page on a computer.', 'Look around anyway').addEventListener('click', () => { document.getElementById('sorry').remove(); document.getElementById('load').style.display = 'block'; start(); });
else start();
// Visits are counted, and only at the public address (Cloudflare Web Analytics: page views and loading times). On your own computer and everywhere else nothing is sent. The number names the page, not a person.
if (/^(www\.)?sunsetride\.online$/.test(location.hostname)) { const s = document.createElement('script'); s.type = 'module'; s.src = 'https://static.cloudflareinsights.com/beacon.min.js'; s.dataset.cfBeacon = '{"token": "8686f38a77424d83a9c29790741e5204"}'; document.head.append(s); }
