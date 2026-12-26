import type { ShipmentStatus } from '@/types';

/**
 * Route-progress model for the tracking map.
 *
 * The shipment's position is always expressed as a distance ALONG the road
 * geometry returned by the existing OpenRouteService route (/api/route), never as
 * a straight line between origin and destination.
 *
 * Today the position is derived from the shipment's status, its stored `progress`
 * and its timeline (source: 'status'). When real vehicle GPS is added later, pass a
 * `gps` fix to `resolveTrackingPosition` — it is snapped onto the same route
 * (source: 'gps') and the map/marker code does not need to change.
 */

export type LatLng = [number, number];

export interface RouteGeometry {
  points: LatLng[];
  /** cumulative distance in metres at each point */
  cumulative: number[];
  /** total route length in metres */
  total: number;
}

export interface GpsFix {
  lat: number;
  lng: number;
  timestamp: string;
}

export interface TrackingPosition {
  /** 0–1 fraction of the route completed */
  progress: number;
  /** metres travelled along the route geometry */
  distanceAlongRoute: number;
  lat: number;
  lng: number;
  /** degrees clockwise from north */
  bearing: number;
  status: ShipmentStatus;
  lastUpdated: string | null;
  source: 'status' | 'gps';
  /** true when the shipment has finished moving (delivered / returned / cancelled) */
  isFinal: boolean;
}

const EARTH_RADIUS = 6371000;
const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

export function haversine(a: LatLng, b: LatLng) {
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function bearingBetween(a: LatLng, b: LatLng) {
  const φ1 = toRad(a[0]);
  const φ2 = toRad(b[0]);
  const Δλ = toRad(b[1] - a[1]);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function buildRouteGeometry(points: LatLng[]): RouteGeometry | null {
  // Drop consecutive duplicates (zero-length segments break bearings)
  const clean = points.filter(
    (p, i) => i === 0 || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1]
  );
  if (clean.length < 2) return null;
  const cumulative = [0];
  for (let i = 1; i < clean.length; i++) {
    cumulative.push(cumulative[i - 1] + haversine(clean[i - 1], clean[i]));
  }
  return { points: clean, cumulative, total: cumulative[cumulative.length - 1] };
}

/** Binary search for the segment containing distance `d`. */
function segmentIndexAt(geom: RouteGeometry, d: number) {
  let lo = 0;
  let hi = geom.cumulative.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (geom.cumulative[mid] <= d) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Interpolated point on the route geometry at `distance` metres from the start. */
export function pointAtDistance(geom: RouteGeometry, distance: number) {
  const d = Math.max(0, Math.min(geom.total, distance));
  const i = segmentIndexAt(geom, d);
  const a = geom.points[i];
  const b = geom.points[Math.min(i + 1, geom.points.length - 1)];
  const segLen = geom.cumulative[i + 1] - geom.cumulative[i] || 1;
  const t = (d - geom.cumulative[i]) / segLen;
  const lat = a[0] + (b[0] - a[0]) * t;
  const lng = a[1] + (b[1] - a[1]) * t;
  return { lat, lng, segmentIndex: i };
}

/**
 * Direction of travel at `distance`, smoothed by looking slightly ahead/behind
 * along the route so the marker doesn't twitch on tiny polyline segments.
 */
export function bearingAtDistance(geom: RouteGeometry, distance: number) {
  const window = Math.max(30, Math.min(800, geom.total * 0.004));
  const from = pointAtDistance(geom, Math.max(0, Math.min(distance, geom.total - window) - window / 2));
  const to = pointAtDistance(geom, Math.min(geom.total, Math.max(distance, window) + window / 2));
  return bearingBetween([from.lat, from.lng], [to.lat, to.lng]);
}

/** Portion of the route already travelled, ending exactly at `distance`. */
export function routeUntil(geom: RouteGeometry, distance: number): LatLng[] {
  const p = pointAtDistance(geom, distance);
  return [...geom.points.slice(0, p.segmentIndex + 1), [p.lat, p.lng]];
}

/** Snaps an arbitrary lat/lng (e.g. a GPS fix) to the nearest point on the route. */
export function projectOntoRoute(geom: RouteGeometry, lat: number, lng: number) {
  let best = { distance: 0, offset: Infinity };
  const cosLat = Math.cos(toRad(lat));
  for (let i = 0; i < geom.points.length - 1; i++) {
    const [aLat, aLng] = geom.points[i];
    const [bLat, bLng] = geom.points[i + 1];
    // Local equirectangular projection is accurate enough for snapping
    const ax = aLng * cosLat, ay = aLat;
    const bx = bLng * cosLat, by = bLat;
    const px = lng * cosLat, py = lat;
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy || 1e-12;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    const proj: LatLng = [aLat + (bLat - aLat) * t, aLng + (bLng - aLng) * t];
    const offset = haversine(proj, [lat, lng]);
    if (offset < best.offset) {
      best = {
        distance: geom.cumulative[i] + (geom.cumulative[i + 1] - geom.cumulative[i]) * t,
        offset,
      };
    }
  }
  return best;
}

/**
 * Fraction of the route each status occupies. The marker sits inside its
 * status' band; it can only move forward within the band, never skip ahead
 * of what the shipment's status says.
 */
const STATUS_BANDS: Record<ShipmentStatus, [number, number]> = {
  shipment_created: [0, 0],
  package_received: [0.02, 0.02],
  sorting_facility: [0.04, 0.08],
  in_transit: [0.1, 0.6],
  delayed: [0.1, 0.6],
  customs_clearance: [0.6, 0.7],
  local_distribution_center: [0.7, 0.85],
  out_for_delivery: [0.85, 0.97],
  delivered: [1, 1],
  returned: [0, 0],
  cancelled: [0, 0],
};

/** Statuses during which the package is actually moving between stops. */
const MOVING: ShipmentStatus[] = [
  'sorting_facility',
  'in_transit',
  'customs_clearance',
  'local_distribution_center',
  'out_for_delivery',
];

export interface StatusProgressInput {
  status: ShipmentStatus;
  /** shipment.progress (0–100), maintained by the existing simulation */
  storedProgress?: number | null;
  /** when the shipment entered its current status */
  statusSince?: string | null;
  estimatedDelivery?: string | null;
  now?: number;
}

/**
 * Converts the shipment's existing status data into a 0–1 route fraction.
 * Within a moving status the marker advances based on the time elapsed since the
 * status began versus the estimated delivery date — an estimate, not GPS.
 */
export function statusToProgress({
  status,
  storedProgress,
  statusSince,
  estimatedDelivery,
  now = Date.now(),
}: StatusProgressInput) {
  const [lo, hi] = STATUS_BANDS[status] ?? [0, 0];
  if (lo === hi) return lo;

  let fraction = lo;
  if (storedProgress != null && storedProgress > 0) {
    fraction = Math.max(fraction, Math.min(hi, storedProgress / 100));
  }

  if (MOVING.includes(status) && statusSince && estimatedDelivery) {
    const start = new Date(statusSince).getTime();
    const end = new Date(estimatedDelivery).getTime();
    if (end > start) {
      const t = Math.max(0, Math.min(1, (now - start) / (end - start)));
      fraction = Math.max(fraction, lo + (hi - lo) * t);
    }
  }

  return Math.max(lo, Math.min(hi, fraction));
}

export interface ResolvePositionInput extends StatusProgressInput {
  geometry: RouteGeometry;
  lastUpdated?: string | null;
  /** Real vehicle GPS, when available. Takes precedence over status-derived progress. */
  gps?: GpsFix | null;
}

/** Max distance (m) a GPS fix may be from the route and still be snapped onto it. */
const GPS_SNAP_TOLERANCE = 2000;

export function resolveTrackingPosition(input: ResolvePositionInput): TrackingPosition {
  const { geometry, status, gps } = input;
  const isFinal = status === 'delivered' || status === 'returned' || status === 'cancelled';

  let distance: number;
  let source: TrackingPosition['source'] = 'status';
  let lastUpdated = input.lastUpdated ?? null;

  if (gps && !isFinal) {
    const snapped = projectOntoRoute(geometry, gps.lat, gps.lng);
    if (snapped.offset <= GPS_SNAP_TOLERANCE) {
      distance = snapped.distance;
      source = 'gps';
      lastUpdated = gps.timestamp;
    } else {
      distance = statusToProgress(input) * geometry.total;
    }
  } else {
    distance = statusToProgress(input) * geometry.total;
  }

  const point = pointAtDistance(geometry, distance);
  return {
    progress: geometry.total ? distance / geometry.total : 0,
    distanceAlongRoute: distance,
    lat: point.lat,
    lng: point.lng,
    bearing: bearingAtDistance(geometry, distance),
    status,
    lastUpdated,
    source,
    isFinal,
  };
}
