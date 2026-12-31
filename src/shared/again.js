// WHEN THE LINE DROPS FOR A MOMENT. Every file of the game is asked for through here, in the page and in its workers: what does not come is asked for again, after half a second, after one and a half, after four, and then every five seconds until it is there. A line on which nothing has moved for fifteen seconds counts as dropped, too.
// So a gap in the network costs a few seconds and nothing else. It is never taken for a weakness of the device (decide.js), because it does not get as far as that; and when it lasts, the page says so in one quiet line (entry.js: __net).
//   await again(ask)     ask(moved, signal) brings something or throws.  moved(): a piece of it has come.  An error from stop(e) is not the line's: it goes on to the caller at once.  quiet: nobody is told
//   tell(more, bad)     so many more files are on their way, so many more do not come. The page counts both; a worker sends it there
const WAIT = [500, 1500, 4000, 5000], SILENT = 15e3, asks = new Map(), now = () => performance.now(); let last = 0, said = 0, clock = 0;
export const stop = e => Object.assign(e ?? new Error('no reason given'), {stop: true}), tell = (more, bad = 0) => { if (typeof document !== 'undefined') globalThis.__net?.(more, bad); else globalThis.postMessage?.({what: 'net', net: [more, bad]}); };
const moved = () => { last = now(); if (last - said > 1000) { said = last; tell(0); } };
export async function again(ask, quiet = false) {
  for (let n = 0, bad = false; ; n++) {
    const c = new AbortController(); asks.set(c, now()); clock ||= setInterval(() => { for (const [c, from] of asks) if (now() - Math.max(from, last) > SILENT) c.abort(); }, 1000);   // one piece of any file is enough: on a slow line the others wait for their turn
    try { const it = await ask(moved, c.signal); if (bad) tell(0, -1); return it; }
    catch (e) { if (e?.stop) { if (bad) tell(0, -1); throw e; } if (!bad && !quiet && (n > 2 || c.signal.aborted)) { bad = true; tell(0, 1); } }
    finally { asks.delete(c); if (!asks.size) { clearInterval(clock); clock = 0; } }
    await new Promise(r => setTimeout(r, WAIT[Math.min(n, 3)]));
  }
}
