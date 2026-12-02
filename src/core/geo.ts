import {
  NETWORK_OPTIONS,
  type AlongRouteStation,
  type Coord,
  type GeoJsonLineString,
  type StationLiveStatus,
  type StationLocation,
  type StationStatusCode
} from './types';

export const laosCorridorAnchors: Coord[] = [
  { lat: 20.6925, lng: 101.9831 },
  { lat: 19.8845, lng: 102.1348 },
  { lat: 18.9235, lng: 102.4478 },
  { lat: 17.9934, lng: 102.6247 },
  { lat: 18.3885, lng: 103.6589 },
  { lat: 18.1169, lng: 104.2721 },
  { lat: 17.4271, lng: 104.8103 },
  { lat: 16.6762, lng: 104.9901 },
  { lat: 15.64, lng: 105.8049 },
  { lat: 15.1205, lng: 105.7985 }
];

export function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function sanitizeId(rawId: unknown): string {
  const cleaned = String(rawId || '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 64);
  return cleaned || `bd-${Date.now()}`;
}

export function sanitizeTextField(val: unknown, maxLen: number, fallback = ''): string {
  const trimmed = String(val || '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

const VALID_STATUS_CODES: ReadonlySet<StationStatusCode> = new Set([
  'available',
  'charging',
  'offline',
  'unknown'
]);

const KNOWN_NETWORKS: ReadonlySet<string> = new Set(
  NETWORK_OPTIONS.filter((opt) => opt !== 'All' && opt !== 'Other').map((opt) => opt.toLowerCase())
);

export function normalizeStationLiveStatus(raw: unknown): StationLiveStatus | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const rec = raw as Record<string, unknown>;
  const rawStatus = typeof rec.status === 'string' ? (rec.status.trim().toLowerCase() as StationStatusCode) : undefined;
  if (!rawStatus || !VALID_STATUS_CODES.has(rawStatus)) return undefined;

  const rawUpdatedAt = Number(rec.updatedAt);
  const updatedAt = Number.isFinite(rawUpdatedAt) && rawUpdatedAt >= 0 ? rawUpdatedAt : Date.now();
  const note = sanitizeTextField(rec.note, 120, '');
  const rawCount = rec.reportCount;
  const reportCount =
    typeof rawCount === 'number' && Number.isFinite(rawCount) && rawCount >= 0
      ? Math.floor(rawCount)
      : undefined;

  return {
    status: rawStatus,
    updatedAt,
    ...(note ? { note } : {}),
    ...(reportCount !== undefined ? { reportCount } : {})
  };
}

export function matchesNetworkFilter(
  loc: Pick<StationLocation, 'network'>,
  networkFilter: string
): boolean {
  const filter = (networkFilter || '').trim();
  if (!filter || filter.toLowerCase() === 'all') return true;

  const locNetwork = sanitizeTextField(loc.network, 40, 'Blue Dot');
  const lowerLoc = locNetwork.toLowerCase();
  const lowerFilter = filter.toLowerCase();

  if (lowerFilter === 'other') {
    return !KNOWN_NETWORKS.has(lowerLoc);
  }
  return lowerLoc === lowerFilter;
}

export function normalizeLocationRecord(key: string, raw: unknown): StationLocation | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const lat = parseFloat(String(record.lat));
  const lng = parseFloat(String(record.lng));
  if (!isValidLatLng(lat, lng)) return null;

  const safeId = sanitizeId(key || record.id);
  const safeType = record.type === 'warehouse' ? 'warehouse' : 'station';
  const safeName = sanitizeTextField(record.name, 100);
  if (!safeName) return null;

  const safeNetwork = sanitizeTextField(record.network, 40, 'Blue Dot');
  const safeLiveStatus = normalizeStationLiveStatus(record.liveStatus);

  return {
    id: safeId,
    type: safeType,
    truckReady: record.truckReady === true,
    name: safeName,
    lat,
    lng,
    power: sanitizeTextField(record.power, 40, safeType === 'warehouse' ? '-' : '120 kW'),
    connector: sanitizeTextField(record.connector, 50, safeType === 'warehouse' ? '-' : 'GB/T + CCS2'),
    note: sanitizeTextField(record.note, 150, ''),
    network: safeNetwork,
    ...(safeLiveStatus ? { liveStatus: safeLiveStatus } : {})
  };
}

export function getHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function routeCrossesIntoThailand(geometry: GeoJsonLineString | null | undefined): boolean {
  if (!geometry || !Array.isArray(geometry.coordinates)) return false;
  for (let i = 0; i < geometry.coordinates.length; i += 3) {
    const lng = geometry.coordinates[i][0];
    const lat = geometry.coordinates[i][1];
    if (lat < 17.93 && lat > 14.3 && lng < 104.15) return true;
    if (lat <= 17.45 && lat > 16.55 && lng < 104.73) return true;
    if (lat <= 16.55 && lat > 15.15 && lng < 104.95) return true;
    if (lat <= 15.15 && lat > 14.3 && lng < 105.75) return true;
  }
  return false;
}

export function buildLaosDomesticCoords(coordsArray: Coord[]): Coord[] {
  if (coordsArray.length < 2) return [...coordsArray];
  const expanded: Coord[] = [];
  for (let i = 0; i < coordsArray.length - 1; i++) {
    const a = coordsArray[i];
    const b = coordsArray[i + 1];
    expanded.push(a);

    const goingSouth = a.lat > b.lat;
    const minLat = Math.min(a.lat, b.lat);
    const maxLat = Math.max(a.lat, b.lat);

    const midAnchors = laosCorridorAnchors
      .filter((anc) => anc.lat < maxLat - 0.15 && anc.lat > minLat + 0.15)
      .sort((p1, p2) => (goingSouth ? p2.lat - p1.lat : p1.lat - p2.lat));

    midAnchors.forEach((anc) => expanded.push(anc));
  }
  expanded.push(coordsArray[coordsArray.length - 1]);
  return expanded;
}

export function findStationsAlongGeometry(
  geometry: GeoJsonLineString | null | undefined,
  stations: StationLocation[],
  excludedIds: Set<string>,
  maxCorridorKm = 8.0
): AlongRouteStation[] {
  if (!geometry || !Array.isArray(geometry.coordinates) || geometry.coordinates.length < 2) {
    return [];
  }

  const coords = geometry.coordinates;
  const activeStations = stations.filter((l) => l.type === 'station' && !excludedIds.has(l.id));

  const cumKm: number[] = [0];
  for (let i = 1; i < coords.length; i++) {
    const segKm = getHaversineKm(coords[i - 1][1], coords[i - 1][0], coords[i][1], coords[i][0]);
    cumKm.push(cumKm[i - 1] + segKm);
  }

  const found: AlongRouteStation[] = [];

  activeStations.forEach((st) => {
    let minDistKm = Infinity;
    let bestAlongKm = 0;

    for (let i = 0; i < coords.length - 1; i++) {
      const lat1 = coords[i][1];
      const lng1 = coords[i][0];
      const lat2 = coords[i + 1][1];
      const lng2 = coords[i + 1][0];

      const cosLat = Math.cos((((lat1 + lat2) / 2) * Math.PI) / 180);
      const ax = lng1 * cosLat;
      const ay = lat1;
      const bx = lng2 * cosLat;
      const by = lat2;
      const px = st.lng * cosLat;
      const py = st.lat;

      const abx = bx - ax;
      const aby = by - ay;
      const abLenSq = abx * abx + aby * aby;
      let t = 0;
      if (abLenSq > 0) {
        t = ((px - ax) * abx + (py - ay) * aby) / abLenSq;
        t = Math.max(0, Math.min(1, t));
      }

      const projLng = lng1 + t * (lng2 - lng1);
      const projLat = lat1 + t * (lat2 - lat1);
      const distKm = getHaversineKm(st.lat, st.lng, projLat, projLng);

      if (distKm < minDistKm) {
        minDistKm = distKm;
        const segLen = cumKm[i + 1] - cumKm[i];
        bestAlongKm = cumKm[i] + t * segLen;
      }
    }

    if (minDistKm <= maxCorridorKm) {
      found.push({
        station: st,
        offRouteKm: minDistKm,
        kmFromStart: bestAlongKm
      });
    }
  });

  return found.sort((a, b) => a.kmFromStart - b.kmFromStart);
}
