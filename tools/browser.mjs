// The one door to Chrome. Every picture and every measurement goes through here.
//   import {withPage} from './browser.mjs';  await withPage({width, height, show: false}, async page => { ... })
// It waits its turn (a lock file), uses the installed Chrome with an empty profile and no sound, and always closes it again.
import {chromium} from 'playwright';
import {open, readFile, writeFile, unlink, stat} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadavg} from 'node:os';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// Two at a time: two places in the queue, the second only while the Mac has memory to spare, and a third while one of them only records sound (long, but it hardly draws). What measures time says {alone: true} and gets the Mac for itself.
const LOCKS = [1, 2, 3].map(k => join(ROOT, `node_modules/.sunset-browser${k > 1 ? '-' + k : ''}.lock`)), wait = ms => new Promise(r => setTimeout(r, ms));
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } }, held = [];
const spare = () => new Promise(r => execFile('/usr/bin/memory_pressure', ['-Q'], (e, out) => r(e ? 0 : +(/free percentage: (\d+)/.exec(out)?.[1] ?? 0))));

const sounds = async () => { for (const l of LOCKS.slice(0, 2)) { const pid = parseInt(await readFile(l, 'utf8').catch(() => '')) || 0; if (pid && await new Promise(r => execFile('/bin/ps', ['-o', 'command=', '-p', String(pid)], (e, out) => r(/checks\/sound\.mjs/.test(out ?? ''))))) return true; } return false; };

async function take(lock, note) {
  try { const f = await open(lock, 'wx'); await f.writeFile(process.pid + note); await f.close(); held.push(lock); return true; } catch (e) { if (e.code !== 'EEXIST') throw e; }
  const pid = parseInt(await readFile(lock, 'utf8').catch(() => '0')) || 0, age = Date.now() - ((await stat(lock).catch(() => null))?.mtimeMs ?? Date.now());
  if (pid ? !alive(pid) : age > 5000) await unlink(lock).catch(() => {});   // its owner is gone
  return false;
}
/** nobody has touched this Mac for ten minutes: then a third page may run whatever it does */
const nobody = () => new Promise(r => execFile('/usr/sbin/ioreg', ['-c', 'IOHIDSystem', '-d', '4'], (e, out) => r(+(/"HIDIdleTime" = (\d+)/.exec(out ?? '')?.[1] ?? 0) / 6e10 > 10)));
async function takeTurn(alone, limit = 40 * 60e3) {
  for (const t0 = Date.now(); ;) {
    if (alone) { if (held.includes(LOCKS[0]) || await take(LOCKS[0], ' alone')) if (held.includes(LOCKS[1]) || await take(LOCKS[1], ' alone')) if (await take(LOCKS[2], ' alone')) return; }
    else { if (await take(LOCKS[0], '')) return; const first = await readFile(LOCKS[0], 'utf8').catch(() => ''); if (first && !/alone/.test(first)) { const free = await spare(), calm = loadavg()[0] < 30;   /* the person this Mac belongs to is working on it: a second page only while there is really room */ if (calm && (free > 42 && await take(LOCKS[1], '') || free > 40 && (await sounds() || await nobody()) && await take(LOCKS[2], ''))) return; } }
    if (Date.now() - t0 > limit) throw new Error('waited forty minutes for the browser; held by process ' + await readFile(LOCKS[0], 'utf8').catch(() => '?'));
    await wait(500 + Math.random() * 400);
  }
}
// Somebody plays the game in their own Chrome (its server is port 4826): then the tests step aside, so that it runs smoothly, and what they measure is worth something. Never longer than PLAY in one go
const PLAY = 10 * 60e3, SINCE = join(ROOT, 'node_modules/.sunset-playing'), playing = () => new Promise(r => execFile('/bin/zsh', ['-c', `lsof -nP -iTCP:4826 -sTCP:ESTABLISHED 2>/dev/null | grep -q Google && ps -Ao pcpu,command | grep 'Helper (Renderer)' | grep -v grep | awk '$1 > 50 {n++} END {exit !n}'`], e => r(!e)));
async function stepAside() {
  for (let said = false; await playing(); await wait(5000)) { const since = +(await readFile(SINCE, 'utf8').catch(() => 0)) || Date.now(); if (Date.now() - since > PLAY) return; if (!said) { said = true; console.log('(the game is being played right now: this run waits until it pauses, ten minutes at most)'); await writeFile(SINCE, String(since)); } }
  await unlink(SINCE).catch(() => {});
}
const giveBack = async () => { for (const lock of held.splice(0)) if (parseInt(await readFile(lock, 'utf8').catch(() => '0')) === process.pid) await unlink(lock).catch(() => {}); };

export async function withPage({width = 1440, height = 810, dpr = 1, show = false, at = null, args = [], log = true, alone = false} = {}, work) {
  await takeTurn(alone); await stepAside().catch(() => {}); let browser;
  const stop = async code => { await browser?.close().catch(() => {}); await giveBack(); process.exit(code); };
  const onInt = () => stop(130); process.once('SIGINT', onInt); process.once('SIGTERM', onInt);
  try {
    browser = await chromium.launch({channel: 'chrome', headless: !show, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', ...(show ? [`--window-size=${width},${height + 90}`] : []), ...args]});
    const context = await browser.newContext(show ? {viewport: null} : {viewport: {width, height}, deviceScaleFactor: dpr}), page = await context.newPage(), errors = [];
    page.on('pageerror', e => { errors.push(String(e.stack ?? e).slice(0, 1500)); if (log) console.log('PAGE ERROR', errors.at(-1)); });
    page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /WebGPU|THREE|shader|WGSL/i.test(m.text()))) { errors.push(m.text().slice(0, 1500)); if (log) console.log(m.type(), errors.at(-1)); } });
    page.errors = errors;
    if (show && at) { const c = await context.newCDPSession(page), {windowId} = await c.send('Browser.getWindowForTarget'); await c.send('Browser.setWindowBounds', {windowId, bounds: {left: at[0], top: at[1], width, height: height + 90}}); await c.detach(); await new Promise(r => setTimeout(r, 600)); }   // on which display: its corner in the arrangement of the displays
    return await work(page, browser);
  } finally { process.off('SIGINT', onInt); process.off('SIGTERM', onInt); await browser?.close().catch(() => {}); await giveBack(); }
}
