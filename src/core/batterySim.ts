import { getHaversineKm } from './geo';
import type {
  BatteryMetrics,
  BatterySimInput,
  BatteryStatusLevel,
  MultiStopLegOptions,
  MultiStopLegTelemetry,
  MultiStopWaypoint,
  VehiclePreset
} from './types';

/**
 * Base potential-energy climb penalty in kWh per meter of elevation gain,
 * scaled by `loadFactor` (representing vehicle mass/payload multiplier).
 */
export const ELEVATION_KWH_PER_METER = 0.008;

export function getBatteryStatusLevel(remainSoc: number): BatteryStatusLevel {
  if (remainSoc < 10) return 'critical';
  if (remainSoc < 25) return 'low';
  return 'healthy';
}

export function computeBatteryMetrics(distanceKm: number, input: BatterySimInput): BatteryMetrics {
  const batteryKwh = Number.isFinite(input.batteryKwh) && input.batteryKwh >= 1
    ? Math.min(5000, input.batteryKwh)
    : 100;
  const baseRate = Number.isFinite(input.rateKwhPerKm) && input.rateKwhPerKm >= 0.01
    ? Math.min(20, input.rateKwhPerKm)
    : 0.18;
  const factor = Number.isFinite(input.loadFactor) && input.loadFactor > 0
    ? input.loadFactor
    : 1.0;
  const startSoc = Number.isFinite(input.startSoc)
    ? Math.min(100, Math.max(1, input.startSoc))
    : 100;

  const effectiveRate = baseRate * factor;
  const safeDist = Number.isFinite(distanceKm) ? Math.max(0, distanceKm) : 0;
  const safeElevationGainM =
    Number.isFinite(input.elevationGainM) && (input.elevationGainM ?? 0) > 0
      ? (input.elevationGainM as number)
      : 0;
  const elevationKwh = safeElevationGainM * ELEVATION_KWH_PER_METER * factor;
  const usedKwh = safeDist * effectiveRate + elevationKwh;
  const usedPct = (usedKwh / batteryKwh) * 100;
  const remainSoc = startSoc - usedPct;

  return {
    batteryKwh,
    effectiveRate,
    elevationKwh,
    usedKwh,
    usedPct,
    startSoc,
    remainSoc,
    status: getBatteryStatusLevel(remainSoc)
  };
}

/**
 * Estimate DC fast-charge duration (minutes) from current SoC to target SoC (default 80%).
 * Accounts for station power, vehicle max DC acceptance, and a realistic 0.85 charging curve factor.
 */
export function estimateChargeTimeMin(
  batteryKwh: number,
  currentSocPct: number,
  targetSocPct: number,
  stationPowerKw: number,
  vehicleMaxDcKw: number
): number {
  const clampedStart = Math.max(0, Math.min(100, currentSocPct));
  const clampedTarget = Math.max(clampedStart, Math.min(100, targetSocPct));
  if (clampedTarget <= clampedStart) return 0;

  const kwhNeeded = ((clampedTarget - clampedStart) / 100) * Math.max(1, batteryKwh);
  const effectivePowerKw = Math.max(7, Math.min(stationPowerKw || 120, vehicleMaxDcKw || 150) * 0.85);
  return Math.round((kwhNeeded / effectivePowerKw) * 60);
}

export function parseStationPowerKw(powerStr: string): number {
  const match = String(powerStr || '').match(/(\d+(?:\.\d+)?)/);
  if (!match) return 120;
  const parsed = parseFloat(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 120;
}

/**
 * Compute per-leg distance, SoC consumption, arrival SoC, cumulative arrival SoC,
 * and estimated DC fast-charge duration for a sequence of multi-stop waypoints.
 */
export function computeMultiStopLegTelemetry(
  stops: MultiStopWaypoint[],
  vehicle: Pick<VehiclePreset, 'batteryKwh' | 'rateKwhPerKm' | 'maxDcKw'>,
  startSoc = 100,
  loadFactor = 1.0,
  options: MultiStopLegOptions = {}
): MultiStopLegTelemetry[] {
  if (!Array.isArray(stops) || stops.length < 2) {
    return [];
  }

  const roadFactor =
    Number.isFinite(options.roadFactor) && (options.roadFactor ?? 0) > 0
      ? (options.roadFactor as number)
      : 1.25;
  const defaultTargetSoc =
    Number.isFinite(options.targetChargeSoc)
      ? Math.min(100, Math.max(10, options.targetChargeSoc as number))
      : 80;
  const chargeAtStations = options.chargeAtStations === true;

  const initialSoc = Number.isFinite(startSoc)
    ? Math.min(100, Math.max(1, startSoc))
    : 100;
  const safeLoadFactor =
    Number.isFinite(loadFactor) && loadFactor > 0 ? loadFactor : 1.0;

  let currentSoc = initialSoc;
  let cumulativeUsedPct = 0;
  const legs: MultiStopLegTelemetry[] = [];

  for (let i = 0; i < stops.length - 1; i++) {
    const from = stops[i];
    const to = stops[i + 1];

    const distanceKm =
      Number.isFinite(to.legDistanceKm) && (to.legDistanceKm ?? -1) >= 0
        ? (to.legDistanceKm as number)
        : getHaversineKm(from.lat, from.lng, to.lat, to.lng) * roadFactor;

    const metrics = computeBatteryMetrics(distanceKm, {
      batteryKwh: vehicle.batteryKwh,
      rateKwhPerKm: vehicle.rateKwhPerKm,
      loadFactor: safeLoadFactor,
      startSoc: currentSoc,
      elevationGainM: to.elevationGainM ?? 0
    });

    cumulativeUsedPct += metrics.usedPct;
    const cumulativeArrivalSoc = initialSoc - cumulativeUsedPct;
    const arrivalSoc = currentSoc - metrics.usedPct;

    const targetSoc = Number.isFinite(to.targetChargeSoc)
      ? Math.min(100, Math.max(10, to.targetChargeSoc as number))
      : defaultTargetSoc;

    const isChargingStop = to.type !== 'warehouse';
    const chargeTimeMin = isChargingStop
      ? estimateChargeTimeMin(
          metrics.batteryKwh,
          arrivalSoc,
          targetSoc,
          parseStationPowerKw(to.power ?? '120 kW'),
          vehicle.maxDcKw
        )
      : 0;

    legs.push({
      legIndex: i,
      fromId: from.id ?? `stop-${i}`,
      fromName: from.name ?? `Stop ${i + 1}`,
      toId: to.id ?? `stop-${i + 1}`,
      toName: to.name ?? `Stop ${i + 2}`,
      distanceKm,
      usedKwh: metrics.usedKwh,
      usedPct: metrics.usedPct,
      departureSoc: currentSoc,
      arrivalSoc,
      cumulativeArrivalSoc,
      chargeTimeMin,
      status: getBatteryStatusLevel(arrivalSoc)
    });

    currentSoc =
      chargeAtStations && isChargingStop && arrivalSoc < targetSoc
        ? targetSoc
        : arrivalSoc;
  }

  return legs;
}
