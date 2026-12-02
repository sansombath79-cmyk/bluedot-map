import {
  buildLaosDomesticCoords,
  getHaversineKm,
  routeCrossesIntoThailand
} from './geo';
import type { Coord, RouteRegion, RouteResult } from './types';

const OSRM_BASE_URL = 'https://router.project-osrm.org';
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;
const DEBOUNCE_WINDOW_MS = 300;

interface CacheEntry {
  result: RouteResult;
  timestamp: number;
}

const routeCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<RouteResult>>();

function buildRouteCacheKey(coords: Coord[], region: RouteRegion): string {
  const coordKey = coords
    .map((c) => `${Number(c.lat).toFixed(5)},${Number(c.lng).toFixed(5)}`)
    .join('|');
  return `${region}:${coordKey}`;
}

export function clearRouteCache(): void {
  routeCache.clear();
  inFlightRequests.clear();
}

export function computeFallbackRoute(coordsArray: Coord[]): RouteResult {
  let totalKm = 0;
  for (let i = 0; i < coordsArray.length - 1; i++) {
    totalKm +=
      getHaversineKm(
        coordsArray[i].lat,
        coordsArray[i].lng,
        coordsArray[i + 1].lat,
        coordsArray[i + 1].lng
      ) * 1.25;
  }
  return {
    km: totalKm,
    min: Math.round((totalKm / 45) * 60),
    geometry: {
      type: 'LineString',
      coordinates: coordsArray.map((c) => [c.lng, c.lat])
    },
    isFallback: true
  };
}

export async function queryOSRM(
  points: Coord[],
  signal?: AbortSignal
): Promise<RouteResult> {
  const coordString = points.map((c) => `${Number(c.lng)},${Number(c.lat)}`).join(';');
  const url = `${OSRM_BASE_URL}/route/v1/driving/${coordString}?overview=full&geometries=geojson`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`OSRM HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    routes?: Array<{
      distance: number;
      duration: number;
      geometry: RouteResult['geometry'];
    }>;
  };
  if (data.routes && data.routes.length > 0) {
    const r = data.routes[0];
    return {
      km: r.distance / 1000,
      min: Math.round(r.duration / 60),
      geometry: r.geometry,
      isFallback: false
    };
  }
  throw new Error('No routes returned by OSRM');
}

export interface FetchRouteOptions {
  region?: RouteRegion;
  signal?: AbortSignal;
  cacheTtlMs?: number;
}

export async function fetchRoadRoute(
  coordsArray: Coord[],
  options: FetchRouteOptions = {}
): Promise<RouteResult> {
  if (coordsArray.length < 2) {
    return computeFallbackRoute(coordsArray);
  }

  const region = options.region ?? 'laos';
  const cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
  const cacheKey = buildRouteCacheKey(coordsArray, region);

  const cached = routeCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < cacheTtlMs) {
    return cached.result;
  }

  const existingInFlight = inFlightRequests.get(cacheKey);
  if (existingInFlight && !options.signal) {
    return existingInFlight;
  }

  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const promise = (async (): Promise<RouteResult> => {
    try {
      const directRoute = await queryOSRM(coordsArray, controller.signal);
      let finalRoute = directRoute;
      if (region === 'laos' && routeCrossesIntoThailand(directRoute.geometry)) {
        const domesticCoords = buildLaosDomesticCoords(coordsArray);
        finalRoute = await queryOSRM(domesticCoords, controller.signal);
      }
      routeCache.set(cacheKey, { result: finalRoute, timestamp: Date.now() });
      return finalRoute;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw err;
      }
      const fallback = computeFallbackRoute(coordsArray);
      routeCache.set(cacheKey, { result: fallback, timestamp: Date.now() });
      return fallback;
    } finally {
      inFlightRequests.delete(cacheKey);
      if (options.signal) {
        options.signal.removeEventListener('abort', onExternalAbort);
      }
    }
  })();

  if (!options.signal) {
    inFlightRequests.set(cacheKey, promise);
  }
  return promise;
}

/**
 * Creates a debounced (300ms) + AbortController-managed route fetcher
 * so rapid UI updates cancel stale requests cleanly.
 */
export function createDebouncedRouteFetcher(debounceMs = DEBOUNCE_WINDOW_MS) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let activeController: AbortController | null = null;

  return {
    fetch(coordsArray: Coord[], options: Omit<FetchRouteOptions, 'signal'> = {}): Promise<RouteResult> {
      if (timer) clearTimeout(timer);
      if (activeController) activeController.abort();

      activeController = new AbortController();
      const signal = activeController.signal;

      return new Promise((resolve, reject) => {
        timer = setTimeout(() => {
          fetchRoadRoute(coordsArray, { ...options, signal })
            .then(resolve)
            .catch(reject);
        }, debounceMs);
      });
    },
    cancel(): void {
      if (timer) clearTimeout(timer);
      if (activeController) activeController.abort();
      timer = null;
      activeController = null;
    }
  };
}

/**
 * Batch distance/duration lookup using OSRM Table API (1 request instead of N bursts).
 * Falls back to Haversine * 1.25 when OSRM Table fails.
 */
export async function fetchDistanceMatrix(
  origin: Coord,
  destinations: Coord[],
  signal?: AbortSignal
): Promise<Array<{ km: number; min: number; isFallback: boolean }>> {
  if (destinations.length === 0) return [];

  const points = [origin, ...destinations];
  const coordString = points.map((c) => `${Number(c.lng)},${Number(c.lat)}`).join(';');
  const destIndices = destinations.map((_, i) => i + 1).join(';');
  const url = `${OSRM_BASE_URL}/table/v1/driving/${coordString}?sources=0&destinations=${destIndices}&annotations=distance,duration`;

  try {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`OSRM Table HTTP ${res.status}`);
    const data = (await res.json()) as {
      distances?: number[][];
      durations?: number[][];
    };
    const distances = data.distances?.[0];
    const durations = data.durations?.[0];
    if (!distances || !durations || distances.length !== destinations.length) {
      throw new Error('Invalid OSRM Table response');
    }
    return destinations.map((dest, idx) => {
      const d = distances[idx];
      const t = durations[idx];
      if (typeof d === 'number' && typeof t === 'number' && Number.isFinite(d)) {
        return { km: d / 1000, min: Math.round(t / 60), isFallback: false };
      }
      const approxKm = getHaversineKm(origin.lat, origin.lng, dest.lat, dest.lng) * 1.25;
      return { km: approxKm, min: Math.round((approxKm / 45) * 60), isFallback: true };
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }
    return destinations.map((dest) => {
      const approxKm = getHaversineKm(origin.lat, origin.lng, dest.lat, dest.lng) * 1.25;
      return { km: approxKm, min: Math.round((approxKm / 45) * 60), isFallback: true };
    });
  }
}
