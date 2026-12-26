// Longitude and latitude to the world of the game: meters, x east, z south, zero where 33rd Avenue crosses Kirkham (UTM zone 10N grid).
const r = Math.PI / 180, a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), ep = e2 / (1 - e2);
export const E0 = 544758.4, N0 = 4179216.5;
export function utm(lon, lat) {
  const p = lat * r, l = (lon + 123) * r, s = Math.sin(p), c = Math.cos(p), t = Math.tan(p), n = a / Math.sqrt(1 - e2 * s * s), T = t * t, C = ep * c * c, A = l * c;
  const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - 35 * e2 ** 3 / 3072 * Math.sin(6 * p));
  return [.9996 * n * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120) + 500000, .9996 * (M + n * t * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6 / 720))];
}
export const world = (lon, lat) => { const [e, n] = utm(lon, lat); return [e - E0, N0 - n]; };
// The street frame of the Sunset: a = meters west of 33rd Avenue, d = meters north of the middle of Kirkham. East of 33rd the real street leaves the straight line by 56 cm in a kilometer,
// so the frame bends with it: Kirkham is d = 0 and Judah d = 207.3 all the way
export const D3 = [-0.998173, 0.060421], N3 = [-0.060421, -0.998173], bendAt = a => a < 0 ? -a * .00056 : 0;
export const toAD = ([x, z]) => { const a = x * D3[0] + z * D3[1]; return [a, x * N3[0] + z * N3[1] - bendAt(a)]; }, fromAD = (a, d) => { d += bendAt(a); return [a * D3[0] + d * N3[0], a * D3[1] + d * N3[1]]; };
