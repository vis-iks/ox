import { type LngLat, haversineDistance } from './geo';

/** WGS84's equatorial radius, metres: the sphere areas are measured on. */
const AREA_RADIUS_M = 6_378_137;
const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/**
 * The area a ring encloses on the sphere, m² (Chamberlain & Duquette, the formula turf and
 * OpenLayers use; within a fraction of a percent of PostGIS's spheroid at city scale). The ring
 * may be open or closed.
 */
export function ringArea(ring: readonly LngLat[]): number {
  const points = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring;
  const count = points.length;
  if (count < 3) return 0;
  let total = 0;
  for (let index = 0; index < count; index += 1) {
    const before = points[index];
    const middle = points[(index + 1) % count];
    const after = points[(index + 2) % count];
    total += (radians(after[0]) - radians(before[0])) * Math.sin(radians(middle[1]));
  }
  return Math.abs((total * AREA_RADIUS_M * AREA_RADIUS_M) / 2);
}

// WGS84.
const WGS84_A = 6_378_137;
const WGS84_F = 1 / 298.257223563;
const WGS84_B = WGS84_A * (1 - WGS84_F);

/**
 * The distance between two points on the WGS84 spheroid, metres (Vincenty's inverse formula) to
 * the millimetre, as PostGIS measures. Falls back to the sphere for nearly antipodal points, where the
 * iteration does not settle.
 */
export function geodesicDistance(a: LngLat, b: LngLat): number {
  const L = radians(b[0] - a[0]);
  const U1 = Math.atan((1 - WGS84_F) * Math.tan(radians(a[1])));
  const U2 = Math.atan((1 - WGS84_F) * Math.tan(radians(b[1])));
  const [sinU1, cosU1, sinU2, cosU2] = [Math.sin(U1), Math.cos(U1), Math.sin(U2), Math.cos(U2)];
  let lambda = L;
  for (let iteration = 0; iteration < 100; iteration += 1) {
    const [sinLambda, cosLambda] = [Math.sin(lambda), Math.cos(lambda)];
    const sinSigma = Math.hypot(cosU2 * sinLambda, cosU1 * sinU2 - sinU1 * cosU2 * cosLambda);
    if (sinSigma === 0) return 0;
    const cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosLambda;
    const sigma = Math.atan2(sinSigma, cosSigma);
    const sinAlpha = (cosU1 * cosU2 * sinLambda) / sinSigma;
    const cos2Alpha = 1 - sinAlpha * sinAlpha;
    const cos2SigmaM = cos2Alpha === 0 ? 0 : cosSigma - (2 * sinU1 * sinU2) / cos2Alpha;
    const C = (WGS84_F / 16) * cos2Alpha * (4 + WGS84_F * (4 - 3 * cos2Alpha));
    const previous = lambda;
    lambda = L + (1 - C) * WGS84_F * sinAlpha * (sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM)));
    if (Math.abs(lambda - previous) < 1e-12) {
      const u2 = (cos2Alpha * (WGS84_A * WGS84_A - WGS84_B * WGS84_B)) / (WGS84_B * WGS84_B);
      const A = 1 + (u2 / 16384) * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)));
      const B = (u2 / 1024) * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
      const deltaSigma =
        B * sinSigma * (cos2SigmaM + (B / 4) * (cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM) - (B / 6) * cos2SigmaM * (-3 + 4 * sinSigma * sinSigma) * (-3 + 4 * cos2SigmaM * cos2SigmaM)));
      return WGS84_B * A * (sigma - deltaSigma);
    }
  }
  return haversineDistance(a, b);
}

/** A polyline's length on the spheroid, metres. */
export function lineLength(points: readonly LngLat[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) total += geodesicDistance(points[index - 1], points[index]);
  return total;
}

/** An area for display: m² below a hectare, hectares below a square kilometre, then km². */
export function areaParts(squareMetres: number): { readonly value: number; readonly unit: 'm2' | 'ha' | 'km2' } {
  if (squareMetres < 10_000) return { value: Math.round(squareMetres), unit: 'm2' };
  if (squareMetres < 1_000_000) return { value: Math.round(squareMetres / 100) / 100, unit: 'ha' };
  const km2 = squareMetres / 1_000_000;
  return { value: km2 < 10 ? Math.round(km2 * 100) / 100 : Math.round(km2 * 10) / 10, unit: 'km2' };
}

/** "640 m", "1.2 km" in `locale`: whole metres below a kilometre, one decimal up to 10 km. */
export function formatDistance(metres: number, locale?: string): string {
  const km = metres >= 1000;
  const value = km ? metres / 1000 : metres;
  return new Intl.NumberFormat(locale, { style: 'unit', unit: km ? 'kilometer' : 'meter', maximumFractionDigits: km && value < 10 ? 1 : 0 }).format(value);
}

/** "870 m²", "2.35 ha", "12.4 km²" in `locale`. */
export function formatArea(squareMetres: number, locale?: string): string {
  const { value, unit } = areaParts(squareMetres);
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value)} ${{ m2: 'm²', ha: 'ha', km2: 'km²' }[unit]}`;
}
