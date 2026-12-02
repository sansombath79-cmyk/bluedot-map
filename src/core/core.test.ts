import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeBatteryMetrics,
  computeMultiStopLegTelemetry,
  ELEVATION_KWH_PER_METER,
  estimateChargeTimeMin,
  getBatteryStatusLevel,
  parseStationPowerKw
} from './batterySim';
import {
  buildLaosDomesticCoords,
  findStationsAlongGeometry,
  getHaversineKm,
  isValidLatLng,
  matchesNetworkFilter,
  normalizeLocationRecord,
  routeCrossesIntoThailand
} from './geo';
import {
  clearRouteCache,
  computeFallbackRoute,
  fetchDistanceMatrix,
  fetchRoadRoute
} from './routing';
import type { GeoJsonLineString, StationLocation } from './types';
import {
  buildStudioVehicleSVG,
  getVehiclePresetById,
  vehiclePresets
} from './vehiclePresets';

describe('vehiclePresets', () => {
  it('contains 31 presets including custom and maps all imageUrl to /vehicles/*.jpg', () => {
    expect(vehiclePresets.length).toBe(31);
    const allowedImages = new Set([
      '/vehicles/ev-truck.jpg',
      '/vehicles/ev-suv.jpg',
      '/vehicles/ev-sedan.jpg',
      '/vehicles/ev-hatchback.jpg'
    ]);
    for (const preset of vehiclePresets) {
      expect(allowedImages.has(preset.imageUrl)).toBe(true);
      expect(preset.batteryKwh).toBeGreaterThan(0);
      expect(preset.rateKwhPerKm).toBeGreaterThan(0);
    }
  });

  it('builds valid SVG fallbacks for all body types', () => {
    for (const bodyType of ['truck', 'suv', 'sedan', 'hatchback'] as const) {
      const svg = buildStudioVehicleSVG({ bodyType, accent: '#0284c7' }, false);
      expect(svg).toContain('<svg');
      expect(svg).toContain('</svg>');
    }
    const compactSvg = buildStudioVehicleSVG(getVehiclePresetById('truck-jac-q7'), true);
    expect(compactSvg).toContain('width="92"');
  });
});

describe('batterySim', () => {
  it('computes usedKwh, usedPct, remainSoc, and status accurately', () => {
    const metrics = computeBatteryMetrics(100, {
      batteryKwh: 282,
      rateKwhPerKm: 1.15,
      loadFactor: 1.0,
      startSoc: 100
    });
    expect(metrics.usedKwh).toBeCloseTo(115, 4);
    expect(metrics.usedPct).toBeCloseTo((115 / 282) * 100, 3);
    expect(metrics.remainSoc).toBeCloseTo(100 - (115 / 282) * 100, 3);
    expect(metrics.status).toBe('healthy');
  });

  it('flags low (<25%) and critical (<10%) battery levels', () => {
    expect(getBatteryStatusLevel(30)).toBe('healthy');
    expect(getBatteryStatusLevel(20)).toBe('low');
    expect(getBatteryStatusLevel(5)).toBe('critical');
  });

  it('estimates DC fast-charge duration and parses station kW strings', () => {
    expect(parseStationPowerKw('240 kW')).toBe(240);
    expect(parseStationPowerKw('-')).toBe(120);
    const mins = estimateChargeTimeMin(100, 20, 80, 240, 150);
    // 60 kWh needed at 150 * 0.85 = 127.5 kW => ~28 min
    expect(mins).toBeGreaterThan(25);
    expect(mins).toBeLessThan(35);
  });

  it('applies optional elevationGainM penalty scaled by loadFactor with 0 default', () => {
    const flat = computeBatteryMetrics(50, {
      batteryKwh: 100,
      rateKwhPerKm: 0.2,
      loadFactor: 1.2,
      startSoc: 90
    });
    expect(flat.elevationKwh).toBe(0);
    expect(flat.usedKwh).toBeCloseTo(12, 4);

    const climbed = computeBatteryMetrics(50, {
      batteryKwh: 100,
      rateKwhPerKm: 0.2,
      loadFactor: 1.2,
      startSoc: 90,
      elevationGainM: 500
    });
    const expectedElevKwh = 500 * ELEVATION_KWH_PER_METER * 1.2;
    expect(climbed.elevationKwh).toBeCloseTo(expectedElevKwh, 4);
    expect(climbed.usedKwh).toBeCloseTo(12 + expectedElevKwh, 4);
    expect(climbed.remainSoc).toBeLessThan(flat.remainSoc);

    const negativeElev = computeBatteryMetrics(50, {
      batteryKwh: 100,
      rateKwhPerKm: 0.2,
      loadFactor: 1.2,
      startSoc: 90,
      elevationGainM: -200
    });
    expect(negativeElev.elevationKwh).toBe(0);
    expect(negativeElev.usedKwh).toBeCloseTo(flat.usedKwh, 4);
  });

  it('computes multi-stop leg telemetry with cumulative SoC and charge times', () => {
    const vehicle = getVehiclePresetById('truck-jac-q7');
    expect(computeMultiStopLegTelemetry([], vehicle, 90, 1.0)).toEqual([]);
    expect(
      computeMultiStopLegTelemetry(
        [{ id: 'only', name: 'Only Stop', lat: 17.9, lng: 102.7 }],
        vehicle,
        90,
        1.0
      )
    ).toEqual([]);

    const stops: StationLocation[] = [
      {
        id: 'wh-vte',
        type: 'warehouse',
        truckReady: true,
        name: 'Vientiane Warehouse',
        lat: 17.9045,
        lng: 102.7112,
        power: '-',
        connector: '-',
        note: ''
      },
      {
        id: 'st-vv',
        type: 'station',
        truckReady: true,
        name: 'Vang Vieng DC',
        lat: 18.9235,
        lng: 102.4478,
        power: '180 kW',
        connector: 'CCS2',
        note: ''
      },
      {
        id: 'wh-lp',
        type: 'warehouse',
        truckReady: true,
        name: 'Luang Prabang Depot',
        lat: 19.8845,
        lng: 102.1348,
        power: '-',
        connector: '-',
        note: ''
      }
    ];

    const legs = computeMultiStopLegTelemetry(stops, vehicle, 95, 1.0);
    expect(legs).toHaveLength(2);
    expect(legs[0].legIndex).toBe(0);
    expect(legs[0].fromId).toBe('wh-vte');
    expect(legs[0].toId).toBe('st-vv');
    expect(legs[0].distanceKm).toBeGreaterThan(100);
    expect(legs[0].departureSoc).toBe(95);
    expect(legs[0].arrivalSoc).toBeCloseTo(95 - legs[0].usedPct, 4);
    expect(legs[0].cumulativeArrivalSoc).toBeCloseTo(legs[0].arrivalSoc, 4);
    // Arriving above 80% or below 80% depends on truck rate; verify non-negative chargeTimeMin
    expect(legs[0].chargeTimeMin).toBeGreaterThanOrEqual(0);

    // Second leg departs at leg 0 arrivalSoc when chargeAtStations is false
    expect(legs[1].departureSoc).toBeCloseTo(legs[0].arrivalSoc, 4);
    expect(legs[1].cumulativeArrivalSoc).toBeCloseTo(
      95 - legs[0].usedPct - legs[1].usedPct,
      4
    );
    // Warehouse destination does not estimate public DC charging time
    expect(legs[1].chargeTimeMin).toBe(0);

    // With chargeAtStations: true and low starting SoC, leg 1 recharges at Vang Vieng
    const chargedLegs = computeMultiStopLegTelemetry(stops, vehicle, 50, 1.0, {
      chargeAtStations: true,
      targetChargeSoc: 80
    });
    expect(chargedLegs[0].chargeTimeMin).toBeGreaterThan(0);
    expect(chargedLegs[1].departureSoc).toBe(80);
    expect(chargedLegs[1].arrivalSoc).toBeCloseTo(80 - chargedLegs[1].usedPct, 4);
    expect(chargedLegs[1].cumulativeArrivalSoc).toBeCloseTo(
      50 - chargedLegs[0].usedPct - chargedLegs[1].usedPct,
      4
    );
  });
});

describe('geo & Laos corridor logic', () => {
  it('validates coordinates and normalizes location records safely', () => {
    expect(isValidLatLng(17.9045, 102.7112)).toBe(true);
    expect(isValidLatLng(95, 102)).toBe(false);
    expect(normalizeLocationRecord('bad', { name: 'No Coords' })).toBeNull();

    const normalized = normalizeLocationRecord('bd test!', {
      type: 'station',
      truckReady: true,
      name: '  Vientiane Hub  ',
      lat: '18.0042',
      lng: '102.6185',
      power: '240 kW'
    });
    expect(normalized).not.toBeNull();
    expect(normalized?.id).toBe('bd-test-');
    expect(normalized?.name).toBe('Vientiane Hub');
    expect(normalized?.truckReady).toBe(true);
    expect(normalized?.network).toBe('Blue Dot');
  });

  it('normalizes network (default Blue Dot, max 40 chars) and optional liveStatus', () => {
    const longNetwork = 'A'.repeat(55);
    const ptt = normalizeLocationRecord('st-ptt', {
      type: 'station',
      name: 'PTT Phonhong',
      lat: 18.4962,
      lng: 102.4158,
      network: '  PTT EV  ',
      liveStatus: {
        status: 'charging',
        updatedAt: 1700000000000,
        note: '  2 trucks plugged in  ',
        reportCount: 3
      }
    });
    expect(ptt?.network).toBe('PTT EV');
    expect(ptt?.liveStatus).toEqual({
      status: 'charging',
      updatedAt: 1700000000000,
      note: '2 trucks plugged in',
      reportCount: 3
    });

    const truncated = normalizeLocationRecord('st-long', {
      type: 'station',
      name: 'Long Network',
      lat: 18.0,
      lng: 102.6,
      network: longNetwork,
      liveStatus: {
        status: 'bogus-status',
        updatedAt: 123
      }
    });
    expect(truncated?.network).toHaveLength(40);
    expect(truncated?.liveStatus).toBeUndefined();
  });

  it('filters stations by network with matchesNetworkFilter', () => {
    const blueDotDefault = { network: undefined };
    const ptt = { network: 'PTT EV' };
    const lao = { network: 'Lao EV' };
    const custom = { network: 'EVolt Laos' };

    expect(matchesNetworkFilter(blueDotDefault, 'All')).toBe(true);
    expect(matchesNetworkFilter(ptt, 'All')).toBe(true);
    expect(matchesNetworkFilter(blueDotDefault, 'Blue Dot')).toBe(true);
    expect(matchesNetworkFilter(ptt, 'PTT EV')).toBe(true);
    expect(matchesNetworkFilter(ptt, 'Blue Dot')).toBe(false);
    expect(matchesNetworkFilter(lao, 'Lao EV')).toBe(true);
    expect(matchesNetworkFilter(custom, 'Other')).toBe(true);
    expect(matchesNetworkFilter(blueDotDefault, 'Other')).toBe(false);
    expect(matchesNetworkFilter(ptt, 'Other')).toBe(false);
  });

  it('calculates Haversine distance between Vientiane and Luang Prabang', () => {
    const km = getHaversineKm(17.9045, 102.7112, 19.8845, 102.1348);
    expect(km).toBeGreaterThan(215);
    expect(km).toBeLessThan(240);
  });

  it('detects Thailand border crossing and injects Laos domestic corridor anchors', () => {
    const crossingGeometry: GeoJsonLineString = {
      type: 'LineString',
      coordinates: [
        [102.7112, 17.9045],
        [102.9, 17.1], // crosses west into Thailand
        [104.7705, 16.5722]
      ]
    };
    expect(routeCrossesIntoThailand(crossingGeometry)).toBe(true);

    const domesticGeometry: GeoJsonLineString = {
      type: 'LineString',
      coordinates: [
        [102.6185, 18.0042],
        [103.6589, 18.3885],
        [104.8103, 17.4271],
        [104.7705, 16.5722]
      ]
    };
    expect(routeCrossesIntoThailand(domesticGeometry)).toBe(false);

    const expanded = buildLaosDomesticCoords([
      { lat: 20.6925, lng: 101.9831 },
      { lat: 15.1205, lng: 105.7985 }
    ]);
    expect(expanded.length).toBeGreaterThan(2);
    // Should be ordered north-to-south when going south
    expect(expanded[1].lat).toBeGreaterThan(expanded[expanded.length - 2].lat);
  });

  it('finds stations along route geometry within corridor', () => {
    const routeGeo: GeoJsonLineString = {
      type: 'LineString',
      coordinates: [
        [102.7112, 17.9045],
        [102.6185, 18.0042],
        [102.4478, 18.9235]
      ]
    };
    const stations: StationLocation[] = [
      {
        id: 'wh-1',
        type: 'warehouse',
        truckReady: true,
        name: 'WH',
        lat: 17.9045,
        lng: 102.7112,
        power: '-',
        connector: '-',
        note: ''
      },
      {
        id: 'st-on-route',
        type: 'station',
        truckReady: true,
        name: 'Vang Vieng',
        lat: 18.9235,
        lng: 102.4478,
        power: '180 kW',
        connector: 'CCS2',
        note: ''
      },
      {
        id: 'st-far',
        type: 'station',
        truckReady: true,
        name: 'Pakse',
        lat: 15.1205,
        lng: 105.7985,
        power: '120 kW',
        connector: 'CCS2',
        note: ''
      }
    ];
    const found = findStationsAlongGeometry(routeGeo, stations, new Set(['wh-1']));
    expect(found.length).toBe(1);
    expect(found[0].station.id).toBe('st-on-route');
    expect(found[0].offRouteKm).toBeLessThan(0.1);
  });
});

describe('routing (cache, AbortController, fallback flag)', () => {
  beforeEach(() => {
    clearRouteCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('caches OSRM route responses and sets isFallback: false', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        routes: [
          {
            distance: 150000,
            duration: 7200,
            geometry: {
              type: 'LineString',
              coordinates: [
                [102.6185, 18.0042],
                [102.4478, 18.9235]
              ]
            }
          }
        ]
      })
    });
    vi.stubGlobal('fetch', mockFetch);

    const pts = [
      { lat: 18.0042, lng: 102.6185 },
      { lat: 18.9235, lng: 102.4478 }
    ];
    const first = await fetchRoadRoute(pts, { region: 'laos' });
    const second = await fetchRoadRoute(pts, { region: 'laos' });

    expect(first.isFallback).toBe(false);
    expect(first.km).toBe(150);
    expect(first.min).toBe(120);
    expect(second).toEqual(first);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('returns explicit isFallback: true when OSRM fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));
    const pts = [
      { lat: 17.9045, lng: 102.7112 },
      { lat: 18.9235, lng: 102.4478 }
    ];
    const res = await fetchRoadRoute(pts, { region: 'cross' });
    expect(res.isFallback).toBe(true);
    expect(res.km).toBeGreaterThan(0);
    expect(res.geometry.coordinates.length).toBe(2);
  });

  it('computes fallback route directly and supports OSRM Table fallback', async () => {
    const direct = computeFallbackRoute([
      { lat: 17.9045, lng: 102.7112 },
      { lat: 18.0042, lng: 102.6185 }
    ]);
    expect(direct.isFallback).toBe(true);

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('429')));
    const matrix = await fetchDistanceMatrix(
      { lat: 17.9045, lng: 102.7112 },
      [{ lat: 18.0042, lng: 102.6185 }]
    );
    expect(matrix.length).toBe(1);
    expect(matrix[0].isFallback).toBe(true);
    expect(matrix[0].km).toBeGreaterThan(10);
  });
});
