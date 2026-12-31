// WHICH VERSION FOR THIS DEVICE? The door (entry.js) asks this in the first moment, before anything big is loaded. No three.js here. What was decided is read everywhere else from device.js.
// Whoever knows better decides: ?full, ?light, ?gl, ?gpu in the address, or the switch in the settings (localStorage 'sunset.version': 'full', 'light' or nothing).
const Q = new URLSearchParams(globalThis.location?.search ?? ''), keep = k => { try { return globalThis.localStorage?.getItem(k); } catch { return null; } };
/** a finger is the first thing one points with here: phones and tablets, also with a pen beside them */
export const TOUCH = Q.has('touch') || (globalThis.navigator?.maxTouchPoints ?? 0) > 1 && !!globalThis.matchMedia?.('(pointer: coarse)').matches;
/** Safari's engine, which every browser on an iPhone and iPad has. Under WebGPU it translates one drawing program after the other, about 0.4 s each on an M1; under WebGL 2 sixteen of them take one second together. So there WebGL comes first */
export const SAFARI = globalThis.navigator?.vendor === 'Apple Computer, Inc.', CHROMIUM = /Chrom(e|ium)\/\d/.test(globalThis.navigator?.userAgent ?? '') && !SAFARI;
/** how the last start on this device went: {step, how, err}. step 'open': it came to life. 'left': somebody closed the page before that */
export const BEFORE = (() => { try { return JSON.parse(keep('sunset.try') || 'null'); } catch { return null; } })();
/* Three versions, one simpler than the other: 'full', 'light', and 'light gl' (light, drawn with the older WebGL 2). Which of them did not come to life on this device is remembered until the game itself changes: then the name of the first script on the page changes, too */
const BUILD = (globalThis.document?.querySelector('script[type=module][src]')?.src ?? '').split('/').pop(), FAILS = 'sunset.fails', put = (k, v) => { try { globalThis.localStorage?.setItem(k, v); } catch { /* a private window */ } };
const fails = (() => { let f = null; try { f = JSON.parse(keep(FAILS) || 'null'); } catch { /* nothing */ } return f?.build === BUILD ? f : {build: BUILD}; })();
/** the two light versions in the order in which this device tries them */
let chain = ['light', 'light gl'];
/** this version does not work here: the next start takes the next one. Says whether there is another one */
export const failed = how => { fails[how] = 1; put(FAILS, JSON.stringify(fails)); return chain.some(h => !fails[h]); };
if (BEFORE?.build === BUILD && !BEFORE.line && !/^(open|left|no chip)$/.test(BEFORE.step ?? 'open')) failed(BEFORE.how);   // the last start ended in the middle of it, and nobody could write down why: most likely the memory ran out. (line: files were still on their way then. That says nothing about the device)
/** the light version did not get through either: now it begins only when somebody presses Ride */
export const CAREFUL = !!(fails.light || fails['light gl']);
/** adapter: what WebGPU answered, or null. Returns {gl: draw with WebGL 2, light: the light version, why} */
export function decide(adapter) {
  const n = globalThis.navigator ?? {}, i = adapter?.info ?? {}, gl = Q.has('gl') || !adapter, name = `${i.vendor ?? ''} ${i.architecture ?? ''} ${i.description ?? ''}`.toLowerCase(), chosen = keep('sunset.version');
  // Intel chips of 2013 to 2015 answer to WebGPU but fall over under it, and a MacBook that has a second, stronger chip uses that one only for WebGL. So there WebGL comes first, too
  const older = !gl && (SAFARI || /intel.*gen-[78]\b/.test(name)) && !Q.has('gpu'); chain = gl ? ['light gl'] : older ? ['light gl', 'light'] : ['light', 'light gl'];
  const is = (light, why) => { const how = light ? chain.find(h => !fails[h]) ?? chain.at(-1) : 'full'; return {gl: light ? how === 'light gl' : gl, light, why, how, build: BUILD}; };
  if (Q.has('full')) return is(false, 'asked for'); if (Q.has('light')) return is(true, 'asked for'); if (chosen && !(chosen === 'full' && fails.full)) return is(chosen === 'light', 'chosen');
  const why = TOUCH ? 'a phone or tablet' : gl ? 'no WebGPU' : !CHROMIUM ? 'not Chrome or Edge' : adapter.isFallbackAdapter || i.isFallbackAdapter || /swiftshader|llvmpipe|software/.test(name) ? 'no graphics chip' : /intel|gen-[5-9]|gen-1[01]|kepler|maxwell|gcn-[1-4]|terascale/.test(name) ? 'an older graphics chip' : (n.deviceMemory ?? 8) < 8 ? 'little memory' : (n.hardwareConcurrency ?? 8) < 6 ? 'few cores' : fails.full ? 'the full version did not get through' : '';
  return is(!!why, why);
}
/** is there anything to draw with at all? */
export const webgl2 = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
