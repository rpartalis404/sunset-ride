// From a place in the game back to longitude and latitude (UTM zone 10N grid, WGS84), for the link to the real spot on a postcard. The way there is tools/geo.mjs.
const E0 = 544758.4, N0 = 4179216.5, a = 6378137, e2 = 6.69437999014e-3, ep = e2 / (1 - e2), k0 = .9996, {sin, cos, tan, sqrt, PI} = Math;
export function lonLat(x, z) {
  const M = (N0 - z) / k0, D0 = x + E0 - 500000, mu = M / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256)), q = (1 - sqrt(1 - e2)) / (1 + sqrt(1 - e2));
  const p = mu + (3 * q / 2 - 27 * q ** 3 / 32) * sin(2 * mu) + (21 * q * q / 16 - 55 * q ** 4 / 32) * sin(4 * mu) + 151 * q ** 3 / 96 * sin(6 * mu), C = ep * cos(p) ** 2, T = tan(p) ** 2, w = 1 - e2 * sin(p) ** 2, N = a / sqrt(w), R = a * (1 - e2) / w ** 1.5, D = D0 / (N * k0);
  const lat = p - N * tan(p) / R * (D * D / 2 - (5 + 3 * T + 10 * C - 4 * C * C - 9 * ep) * D ** 4 / 24 + (61 + 90 * T + 298 * C + 45 * T * T - 252 * ep - 3 * C * C) * D ** 6 / 720), lon = (D - (1 + 2 * T + C) * D ** 3 / 6 + (5 - 2 * C + 28 * T - 3 * C * C + 8 * ep + 24 * T * T) * D ** 5 / 120) / cos(p);
  return [-123 + lon * 180 / PI, lat * 180 / PI];
}
/** the aerial photo of this place, in a new tab */
export const realSpot = (x, z) => { const [lon, lat] = lonLat(x, z); return `https://www.google.com/maps/@?api=1&map_action=map&center=${lat.toFixed(6)}%2C${lon.toFixed(6)}&zoom=20&basemap=satellite`; };
