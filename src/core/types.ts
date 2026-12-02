export type LocationType = 'station' | 'warehouse';

export type StationStatusCode = 'available' | 'charging' | 'offline' | 'unknown';

export interface StationLiveStatus {
  status: StationStatusCode;
  updatedAt: number;
  note?: string;
  reportCount?: number;
}

export const NETWORK_OPTIONS = ['All', 'Blue Dot', 'PTT EV', 'Lao EV', 'Other'] as const;
export type NetworkFilterOption = (typeof NETWORK_OPTIONS)[number];

export interface Coord {
  lat: number;
  lng: number;
}

export interface StationLocation {
  id: string;
  type: LocationType;
  truckReady: boolean;
  name: string;
  lat: number;
  lng: number;
  power: string;
  connector: string;
  note: string;
  network?: string;
  liveStatus?: StationLiveStatus;
}

export type VehicleBodyType = 'truck' | 'suv' | 'sedan' | 'hatchback';
export type VehicleMode = 'all' | 'truck' | 'standard';

export interface VehiclePreset {
  id: string;
  brand: string;
  filterGroup: string;
  bodyType: VehicleBodyType;
  accent: string;
  name: string;
  subtitle: string;
  batteryKwh: number;
  motorKw: number;
  maxDcKw: number;
  rateKwhPerKm: number;
  imageUrl: string;
}

export type RouteRegion = 'laos' | 'cross';

export interface GeoJsonLineString {
  type: 'LineString';
  coordinates: [number, number][];
}

export interface RouteResult {
  km: number;
  min: number;
  geometry: GeoJsonLineString;
  isFallback: boolean;
}

export interface AlongRouteStation {
  station: StationLocation;
  offRouteKm: number;
  kmFromStart: number;
}

export interface BatterySimInput {
  batteryKwh: number;
  rateKwhPerKm: number;
  loadFactor: number;
  startSoc: number;
  elevationGainM?: number;
}

export type BatteryStatusLevel = 'healthy' | 'low' | 'critical';

export interface BatteryMetrics {
  batteryKwh: number;
  effectiveRate: number;
  elevationKwh?: number;
  usedKwh: number;
  usedPct: number;
  startSoc: number;
  remainSoc: number;
  status: BatteryStatusLevel;
}

export interface MultiStopWaypoint extends Coord {
  id?: string;
  name?: string;
  type?: LocationType;
  power?: string;
  elevationGainM?: number;
  legDistanceKm?: number;
  targetChargeSoc?: number;
}

export interface MultiStopLegOptions {
  roadFactor?: number;
  targetChargeSoc?: number;
  chargeAtStations?: boolean;
}

export interface MultiStopLegTelemetry {
  legIndex: number;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  distanceKm: number;
  usedKwh: number;
  usedPct: number;
  departureSoc: number;
  arrivalSoc: number;
  cumulativeArrivalSoc: number;
  chargeTimeMin: number;
  status: BatteryStatusLevel;
}

export interface AuthState {
  isAuthenticated: boolean;
  isAdmin: boolean;
  email: string | null;
  uid: string | null;
}
