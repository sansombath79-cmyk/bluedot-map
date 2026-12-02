import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type Unsubscribe
} from 'firebase/auth';
import {
  getDatabase,
  onValue,
  ref,
  remove,
  set,
  update,
  type Database
} from 'firebase/database';
import {
  normalizeLocationRecord,
  normalizeStationLiveStatus,
  sanitizeId,
  sanitizeTextField
} from '../core/geo';
import type {
  AuthState,
  StationLiveStatus,
  StationLocation,
  StationStatusCode
} from '../core/types';
import { getPreference, setPreference } from './native';

export const firebaseConfig = {
  apiKey: 'AIzaSyCD8TEJWTKRGt09UsulkHVbO-RDP3or5ro',
  authDomain: 'bluedot-ev-map.firebaseapp.com',
  databaseURL: 'https://bluedot-ev-map-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'bluedot-ev-map',
  storageBucket: 'bluedot-ev-map.firebasestorage.app',
  messagingSenderId: '895654718793',
  appId: '1:895654718793:web:0a38c6ec8c1e5f180f7e98'
};

export const defaultLocations: StationLocation[] = [
  {
    id: 'wh-customer-main',
    type: 'warehouse',
    truckReady: true,
    name: 'Customer Warehouse (Thanaleng Zone)',
    lat: 17.9045,
    lng: 102.7112,
    power: '-',
    connector: '-',
    note: 'Main Customer Logistics Hub',
    network: 'Blue Dot'
  }
];

const DEMO_STATUS_BASE_TS = Date.now() - 15 * 60 * 1000;

export const demoFallbackLocations: StationLocation[] = [
  ...defaultLocations,
  {
    id: 'bd-vte-phontong',
    type: 'station',
    truckReady: true,
    name: 'Blue Dot EV — Vientiane (Phontong)',
    lat: 18.0042,
    lng: 102.6185,
    power: '240 kW',
    connector: 'GB/T + CCS2',
    note: '6 Charging Guns • 24/7 Active',
    network: 'Blue Dot',
    liveStatus: {
      status: 'available',
      updatedAt: DEMO_STATUS_BASE_TS,
      note: '4/6 bays free for e-trucks',
      reportCount: 4
    }
  },
  {
    id: 'bd-phonhong',
    type: 'station',
    truckReady: false,
    name: 'PTT EV Station — Phonhong Hub',
    lat: 18.4962,
    lng: 102.4158,
    power: '120 kW',
    connector: 'CCS2 + GB/T',
    note: '4 Charging Guns • Highway 13N',
    network: 'PTT EV',
    liveStatus: {
      status: 'charging',
      updatedAt: DEMO_STATUS_BASE_TS - 8 * 60 * 1000,
      note: '2 trucks currently charging',
      reportCount: 2
    }
  },
  {
    id: 'bd-vangvieng',
    type: 'station',
    truckReady: true,
    name: 'Lao EV — Vang Vieng Express',
    lat: 18.9235,
    lng: 102.4478,
    power: '180 kW',
    connector: 'GB/T + CCS2',
    note: '4 Charging Guns • Expressway Exit',
    network: 'Lao EV',
    liveStatus: {
      status: 'available',
      updatedAt: DEMO_STATUS_BASE_TS - 4 * 60 * 1000,
      note: 'Expressway DC bays open',
      reportCount: 3
    }
  },
  {
    id: 'bd-luangprabang',
    type: 'station',
    truckReady: true,
    name: 'Blue Dot EV — Luang Prabang North',
    lat: 19.8845,
    lng: 102.1348,
    power: '240 kW',
    connector: 'GB/T + CCS2',
    note: '6 Charging Guns • Northern Hub',
    network: 'Blue Dot',
    liveStatus: {
      status: 'available',
      updatedAt: DEMO_STATUS_BASE_TS - 20 * 60 * 1000,
      note: 'All DC dispensers online',
      reportCount: 5
    }
  },
  {
    id: 'bd-oudomxay',
    type: 'station',
    truckReady: false,
    name: 'Lao EV — Oudomxay Gateway',
    lat: 20.6925,
    lng: 101.9831,
    power: '120 kW',
    connector: 'CCS2',
    note: '2 Charging Guns • Boten Corridor',
    network: 'Lao EV',
    liveStatus: {
      status: 'offline',
      updatedAt: DEMO_STATUS_BASE_TS - 45 * 60 * 1000,
      note: 'Grid maintenance until 18:00',
      reportCount: 1
    }
  },
  {
    id: 'bd-pakxan',
    type: 'station',
    truckReady: true,
    name: 'PTT EV Station — Pakxan Corridor',
    lat: 18.3885,
    lng: 103.6589,
    power: '180 kW',
    connector: 'GB/T + CCS2',
    note: '4 Charging Guns • Route 13S',
    network: 'PTT EV',
    liveStatus: {
      status: 'available',
      updatedAt: DEMO_STATUS_BASE_TS - 12 * 60 * 1000,
      note: 'CCS2 & GB/T ready',
      reportCount: 2
    }
  },
  {
    id: 'bd-thakhek',
    type: 'station',
    truckReady: true,
    name: 'Blue Dot EV — Thakhek Mekong',
    lat: 17.4271,
    lng: 104.8103,
    power: '300 kW',
    connector: 'GB/T + CCS2',
    note: '6 Charging Guns • Central Logistics',
    network: 'Blue Dot',
    liveStatus: {
      status: 'charging',
      updatedAt: DEMO_STATUS_BASE_TS - 6 * 60 * 1000,
      note: '1 bay free, 2 in use',
      reportCount: 3
    }
  },
  {
    id: 'bd-savannakhet',
    type: 'station',
    truckReady: true,
    name: 'Blue Dot EV — Savannakhet Logistics',
    lat: 16.5722,
    lng: 104.7705,
    power: '360 kW',
    connector: 'GB/T x2 + CCS2',
    note: '8 Charging Guns • E-Truck Superhub',
    network: 'Blue Dot',
    liveStatus: {
      status: 'available',
      updatedAt: DEMO_STATUS_BASE_TS - 3 * 60 * 1000,
      note: '360 kW dual-gun available',
      reportCount: 6
    }
  },
  {
    id: 'bd-pakse',
    type: 'station',
    truckReady: false,
    name: 'Partner EV — Pakse South Hub',
    lat: 15.1205,
    lng: 105.7985,
    power: '120 kW',
    connector: 'CCS2 + GB/T',
    note: '4 Charging Guns • Southern Hub',
    network: 'Other',
    liveStatus: {
      status: 'available',
      updatedAt: DEMO_STATUS_BASE_TS - 30 * 60 * 1000,
      note: 'Open 24h',
      reportCount: 1
    }
  }
];

const CACHE_KEY = 'bluedot_cached_locations_v1';
const STATUS_CACHE_KEY = 'bluedot_cached_station_statuses_v1';

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Database | null = null;

function ensureFirebase(): { app: FirebaseApp; auth: Auth; db: Database } | null {
  try {
    if (!appInstance) {
      appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    }
    if (!authInstance) {
      authInstance = getAuth(appInstance);
    }
    if (!dbInstance) {
      dbInstance = getDatabase(appInstance);
    }
    return { app: appInstance, auth: authInstance, db: dbInstance };
  } catch (err) {
    console.warn('Firebase initialization failed; running in offline/demo mode:', err);
    return null;
  }
}

export async function loadCachedLocations(): Promise<StationLocation[] | null> {
  try {
    const raw = await getPreference(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const valid = parsed
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const rec = item as Record<string, unknown>;
        return normalizeLocationRecord(String(rec.id || ''), rec);
      })
      .filter((x): x is StationLocation => x !== null);
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

export async function saveCachedLocations(locations: StationLocation[]): Promise<void> {
  try {
    await setPreference(CACHE_KEY, JSON.stringify(locations));
  } catch {
    // Ignore storage quota errors
  }
}

export interface LocationsSubscriptionOptions {
  onData: (locations: StationLocation[], meta: { isDemo: boolean; fromCache: boolean }) => void;
  onError?: (error: Error) => void;
}

export function subscribeLocations(options: LocationsSubscriptionOptions): () => void {
  let active = true;

  // Immediately hydrate from offline cache or demoFallbackLocations
  loadCachedLocations().then((cached) => {
    if (!active) return;
    if (cached && cached.length > 0) {
      options.onData(cached, { isDemo: false, fromCache: true });
    } else {
      options.onData([...demoFallbackLocations], { isDemo: true, fromCache: false });
    }
  });

  const fb = ensureFirebase();
  if (!fb) {
    return () => {
      active = false;
    };
  }

  const locationsRef = ref(fb.db, 'locations');
  const unsubscribe: Unsubscribe = onValue(
    locationsRef,
    (snapshot) => {
      if (!active) return;
      const data = snapshot.val() as Record<string, unknown> | null;
      if (!data || typeof data !== 'object') {
        options.onData([...demoFallbackLocations], { isDemo: true, fromCache: false });
        return;
      }

      const normalized: StationLocation[] = [];
      for (const [key, value] of Object.entries(data)) {
        const rec = normalizeLocationRecord(key, value);
        if (rec) normalized.push(rec);
      }

      if (normalized.length === 0) {
        options.onData([...demoFallbackLocations], { isDemo: true, fromCache: false });
        return;
      }

      void saveCachedLocations(normalized);
      options.onData(normalized, { isDemo: false, fromCache: false });
    },
    (error) => {
      if (!active) return;
      options.onError?.(error);
    }
  );

  return () => {
    active = false;
    unsubscribe();
  };
}

export function onAuthChange(callback: (state: AuthState) => void): () => void {
  const fb = ensureFirebase();
  if (!fb) {
    callback({ isAuthenticated: false, isAdmin: false, email: null, uid: null });
    return () => {};
  }

  return onAuthStateChanged(fb.auth, async (user) => {
    if (!user) {
      callback({ isAuthenticated: false, isAdmin: false, email: null, uid: null });
      return;
    }

    let isAdmin = false;
    try {
      const tokenResult = await user.getIdTokenResult();
      isAdmin = tokenResult.claims?.admin === true;
    } catch {
      isAdmin = false;
    }

    callback({
      isAuthenticated: true,
      isAdmin,
      email: user.email,
      uid: user.uid
    });
  });
}

export async function signInAdmin(email: string, password: string): Promise<AuthState> {
  const fb = ensureFirebase();
  if (!fb) {
    throw new Error('Firebase is unavailable');
  }
  const cred = await signInWithEmailAndPassword(fb.auth, email.trim(), password);
  const tokenResult = await cred.user.getIdTokenResult();
  return {
    isAuthenticated: true,
    isAdmin: tokenResult.claims?.admin === true,
    email: cred.user.email,
    uid: cred.user.uid
  };
}

export async function signOutAdmin(): Promise<void> {
  const fb = ensureFirebase();
  if (!fb) return;
  await signOut(fb.auth);
}

export function getDemoStationStatuses(): Record<string, StationLiveStatus> {
  const map: Record<string, StationLiveStatus> = {};
  for (const loc of demoFallbackLocations) {
    if (loc.liveStatus) {
      map[loc.id] = { ...loc.liveStatus };
    }
  }
  return map;
}

export async function loadCachedStationStatuses(): Promise<Record<string, StationLiveStatus>> {
  try {
    const raw = await getPreference(STATUS_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const valid: Record<string, StationLiveStatus> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      const normalized = normalizeStationLiveStatus(value);
      if (normalized) {
        valid[sanitizeId(key)] = normalized;
      }
    }
    return valid;
  } catch {
    return {};
  }
}

export async function saveCachedStationStatuses(
  statuses: Record<string, StationLiveStatus>
): Promise<void> {
  try {
    await setPreference(STATUS_CACHE_KEY, JSON.stringify(statuses));
  } catch {
    // Ignore storage quota errors
  }
}

const statusSubscribers = new Set<(statuses: Record<string, StationLiveStatus>) => void>();

function notifyStatusSubscribers(statuses: Record<string, StationLiveStatus>): void {
  for (const cb of statusSubscribers) {
    cb(statuses);
  }
}

export function subscribeStationStatuses(
  callback: (statuses: Record<string, StationLiveStatus>) => void
): () => void {
  let active = true;
  statusSubscribers.add(callback);

  loadCachedStationStatuses().then((cached) => {
    if (!active) return;
    if (Object.keys(cached).length > 0) {
      callback(cached);
    } else {
      callback(getDemoStationStatuses());
    }
  });

  const fb = ensureFirebase();
  if (!fb) {
    return () => {
      active = false;
      statusSubscribers.delete(callback);
    };
  }

  const statusesRef = ref(fb.db, 'stationStatus');
  const unsubscribe: Unsubscribe = onValue(
    statusesRef,
    (snapshot) => {
      if (!active) return;
      const data = snapshot.val() as Record<string, unknown> | null;
      if (!data || typeof data !== 'object') {
        void loadCachedStationStatuses().then((cached) => {
          if (!active) return;
          callback(Object.keys(cached).length > 0 ? cached : getDemoStationStatuses());
        });
        return;
      }

      const normalized: Record<string, StationLiveStatus> = {};
      for (const [key, value] of Object.entries(data)) {
        const status = normalizeStationLiveStatus(value);
        if (status) {
          normalized[sanitizeId(key)] = status;
        }
      }

      if (Object.keys(normalized).length === 0) {
        callback(getDemoStationStatuses());
        return;
      }

      void saveCachedStationStatuses(normalized);
      callback(normalized);
    },
    () => {
      // Keep cached/demo statuses on offline or permission error
    }
  );

  return () => {
    active = false;
    statusSubscribers.delete(callback);
    unsubscribe();
  };
}

export async function reportStationStatus(
  stationId: string,
  status: Exclude<StationStatusCode, 'unknown'>,
  note?: string
): Promise<StationLiveStatus> {
  const safeId = sanitizeId(stationId);
  const cleanNote = sanitizeTextField(note, 120, '');

  const cached = await loadCachedStationStatuses();
  const baseMap = Object.keys(cached).length > 0 ? cached : getDemoStationStatuses();
  const existing = baseMap[safeId];

  const payload: StationLiveStatus = {
    status,
    updatedAt: Date.now(),
    ...(cleanNote ? { note: cleanNote } : {}),
    reportCount: (existing?.reportCount ?? 0) + 1
  };

  const nextMap: Record<string, StationLiveStatus> = {
    ...baseMap,
    [safeId]: payload
  };
  await saveCachedStationStatuses(nextMap);
  notifyStatusSubscribers(nextMap);

  const fb = ensureFirebase();
  if (fb && fb.auth.currentUser) {
    try {
      const statusRef = ref(fb.db, `stationStatus/${safeId}`);
      await set(statusRef, payload);
    } catch (err) {
      console.warn('RTDB stationStatus write failed; kept local cached status:', err);
    }
  }

  return payload;
}

export async function saveLocation(location: StationLocation): Promise<void> {
  const fb = ensureFirebase();
  if (!fb) {
    throw new Error('Firebase is unavailable');
  }
  const clean = normalizeLocationRecord(location.id, location);
  if (!clean) {
    throw new Error('Invalid location data');
  }
  const { liveStatus: _omit, ...locationPayload } = clean;
  const itemRef = ref(fb.db, `locations/${clean.id}`);
  await set(itemRef, locationPayload);
}

export async function deleteLocation(locationId: string): Promise<void> {
  const fb = ensureFirebase();
  if (!fb) {
    throw new Error('Firebase is unavailable');
  }
  const itemRef = ref(fb.db, `locations/${locationId}`);
  await remove(itemRef);
}

export async function importLocationsBulk(
  items: Array<{ id?: string; [key: string]: unknown }>
): Promise<number> {
  const fb = ensureFirebase();
  if (!fb) {
    throw new Error('Firebase is unavailable');
  }

  const updates: Record<string, StationLocation> = {};
  let count = 0;

  for (const raw of items) {
    const candidateId = String(raw.id || `bd-imp-${Date.now()}-${count}`);
    const clean = normalizeLocationRecord(candidateId, raw);
    if (clean) {
      const { liveStatus: _omit, ...locationPayload } = clean;
      updates[`locations/${clean.id}`] = locationPayload;
      count++;
    }
  }

  if (count === 0) {
    throw new Error('No valid location records found in import payload');
  }

  await update(ref(fb.db), updates);
  return count;
}
