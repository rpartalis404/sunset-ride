// WHERE THE SURF RIDE RUNS: from the sand in front of the Dutch Windmill, out behind the bars, five waves south, and in again at Judah. Plain numbers; the wave itself is src/sea/shape.js.
//   const c = seaCourse(shore)      sets the wave's place in the world (shape.base, shape.line)      c.end meters of beach to ride      c.at(m) -> which part of the shore this is
import {W, westOf, northOf, lerp} from '../shared/frame.js';
import {TUNING} from './feel.js';
import * as sea from '../sea/shape.js';
export const OUT = 150, LAST = 116, LENGTH = 220, FIRST = 6;    // meters from the waterline while riding, where the last wave has brought you, meters of break to every wave, how far ahead of the curl a wave begins
/** how tall each wave is drawn, trough to crest: a little more than the face the rules ride on, as a low camera sees it */
export const TALL = [1.65, 2.4, 2.15, 2.95, 1.95], PIPE = [.52, .64, .58, .68, .54];   // PIPE: how deep a barrel each one has behind you anyway (1 = 5.6 wave heights). A lip two meters up needs more than half a second to come down, and the break runs seven meters a second: so it lands four to five meters behind the place where it began to throw
/** how far south of its true place the sun stands during each wave, in degrees (minus: north): right behind the lip, as the camera in front of the wave sees it, so that falling water and spray glow. The hollow one looks straight down the line */
export const TURN = [-16, -14, -18, 75, -16];
export const START = 1436, HOME = 212;                          // meters north of Kirkham: the sand in front of the Dutch Windmill, the beach below the log
// what lies ashore, by meters north of Kirkham: said once as it comes by
export const SHORE = [[1436, 'Ocean Beach, the Dutch Windmill'], [1180, 'the Beach Chalet'], [900, 'the dark end of the park'], [690, 'the Murphy Windmill'], [610, 'Lincoln Way'], [400, 'Irving Street'], [230, 'Judah Street']];
export function seaCourse(shore) {
  const {X3, S3, base, line, ACROSS} = sea, p0 = W(shore.line(START) + OUT, START, 0); base[0] = p0[0] - S3[0] * FIRST; base[1] = p0[2] - S3[1] * FIRST;
  // the waterline as the wave's frame sees it, a cubic through all of it (least squares)
  const A = [0, 1, 2, 3].map(() => new Float64Array(5)), k = 1e-3; for (let d = HOME - 130; d < START + 90; d += 4) { const q = W(shore.line(d), d, 0), x = (q[0] - base[0]) * X3[0] + (q[2] - base[1]) * X3[1], s = ((q[0] - base[0]) * S3[0] + (q[2] - base[1]) * S3[1]) * k, P = [1, s, s * s, s * s * s]; for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) A[i][j] += P[i] * P[j]; A[i][4] += P[i] * x; } }
  for (let i = 0; i < 4; i++) { let m = i; for (let r = i + 1; r < 4; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r; [A[i], A[m]] = [A[m], A[i]]; for (let r = 0; r < 4; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c < 5; c++) A[r][c] -= f * A[i][c]; } } for (let i = 0; i < 4; i++) line[i] = A[i][4] / A[i][i] * k ** i;
  const waves = TUNING.waves.map((w, i) => ({...w, tall: TALL[i], pipe: PIPE[i]})), whole = waves.length * LENGTH, wide = s => lerp(OUT, LAST, Math.min(1, Math.max(0, (s - (whole - LENGTH)) / LENGTH)));
  return {name: 'sea', waves, whole, end: START - HOME, n: START - HOME, shore,
    /** how far in the wave's zero line lies when the break stands at s, so that the rider keeps his distance from the beach */
    ox: s => sea.lineOf(s) - wide(s) / ACROSS, west: westOf, north: northOf, sand: (x, z) => shore.at(westOf(x, z), northOf(x, z)),
    base: () => sea.SEA, rise: () => 0};
}
