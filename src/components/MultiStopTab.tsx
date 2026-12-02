import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, WifiOff, X, Zap } from 'lucide-react';
import { computeMultiStopLegTelemetry } from '../core/batterySim';
import type {
  BatteryMetrics,
  BatterySimInput,
  RouteResult,
  StationLocation,
  VehiclePreset
} from '../core/types';

interface MultiStopTabProps {
  activeLocations: StationLocation[];
  tripStops: StationLocation[];
  tripRoute: RouteResult | null;
  tripBattery: BatteryMetrics | null;
  simInput: BatterySimInput;
  selectedVehicle: VehiclePreset;
  onAddStop: (loc: StationLocation) => void;
  onRemoveStop: (index: number) => void;
  onMoveStop: (index: number, direction: -1 | 1) => void;
  onClearTrip: () => void;
}

export const MultiStopTab: React.FC<MultiStopTabProps> = ({
  activeLocations,
  tripStops,
  tripRoute,
  tripBattery,
  simInput,
  selectedVehicle,
  onAddStop,
  onRemoveStop,
  onMoveStop,
  onClearTrip
}) => {
  const [chargeAtStations, setChargeAtStations] = useState(true);

  const legs = useMemo(() => {
    if (tripStops.length < 2) return [];
    return computeMultiStopLegTelemetry(
      tripStops,
      {
        batteryKwh: simInput.batteryKwh,
        rateKwhPerKm: simInput.rateKwhPerKm,
        maxDcKw: selectedVehicle.maxDcKw
      },
      simInput.startSoc,
      simInput.loadFactor,
      {
        chargeAtStations,
        targetChargeSoc: 80
      }
    );
  }, [tripStops, simInput, selectedVehicle.maxDcKw, chargeAtStations]);

  return (
    <div className="space-y-3 pb-12">
      <div className="bg-white border border-sky-200/80 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700">Tap stations to add stops</span>
          <button
            type="button"
            onClick={onClearTrip}
            className="text-xs text-rose-600 font-semibold px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 active:scale-95 transition"
          >
            Clear
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1 max-h-36 overflow-y-auto custom-scrollbar">
          {activeLocations.map((l) => {
            const cleanShort = l.name
              .replace(/^Blue\s*Dot(\s*EV)?\s*[-—]\s*/i, '')
              .split('(')[0]
              .trim();
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => onAddStop(l)}
                className={`text-xs font-semibold px-2.5 py-1.5 rounded-xl border transition active:scale-95 ${
                  l.type === 'warehouse'
                    ? 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                    : 'bg-sky-50 hover:bg-sky-100 border-sky-200 text-[#0284c7]'
                }`}
              >
                + {cleanShort}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-bold text-slate-700 px-1">
          Selected Route ({tripStops.length} stops)
        </h4>
        {tripStops.length === 0 ? (
          <div className="bg-white border border-dashed border-sky-300 rounded-2xl p-4 text-center text-xs text-slate-400">
            Tap any station above to start building a multi-stop itinerary.
          </div>
        ) : (
          <div className="space-y-2">
            {tripStops.map((stop, i) => (
              <div
                key={`${stop.id}-${i}`}
                className="flex items-center justify-between bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs shadow-2xs gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="font-mono-num w-5 h-5 rounded-full bg-sky-100 text-[#0284c7] font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span className="truncate text-slate-800 font-semibold">{stop.name}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={i === 0}
                    onClick={() => onMoveStop(i, -1)}
                    className="p-1 rounded-md text-slate-400 hover:text-[#0284c7] hover:bg-sky-50 disabled:opacity-30 transition"
                    title="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={i === tripStops.length - 1}
                    onClick={() => onMoveStop(i, 1)}
                    className="p-1 rounded-md text-slate-400 hover:text-[#0284c7] hover:bg-sky-50 disabled:opacity-30 transition"
                    title="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveStop(i)}
                    className="text-slate-400 hover:text-rose-500 p-1 transition"
                    title="Remove stop"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {tripStops.length >= 2 && tripRoute && tripBattery && (
        <div className="bg-gradient-to-br from-white via-sky-50 to-[#e0f2fe] border border-sky-300 rounded-2xl p-4 space-y-2 shadow-sm">
          <div className="flex justify-between items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[#0369a1]">Total Trip Distance</span>
              {tripRoute.isFallback && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  <WifiOff className="w-2.5 h-2.5" /> Est. Offline
                </span>
              )}
            </div>
            <span className="font-mono-num text-xl font-bold text-[#0284c7]">
              {tripRoute.km.toFixed(1)}{' '}
              <span className="text-xs font-normal text-sky-600">km</span>
            </span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-600">Est. Total Drive Time</span>
            <span className="font-mono-num text-slate-900 font-bold">{tripRoute.min} min</span>
          </div>
          <div className="flex justify-between items-center text-xs pt-2 border-t border-sky-200/70">
            <span className="text-slate-600">Est. Battery Consumption</span>
            <span className="font-mono-num text-amber-600 font-bold">
              {tripBattery.usedPct.toFixed(1)}% ({tripBattery.usedKwh.toFixed(1)} kWh)
            </span>
          </div>
        </div>
      )}

      {/* Per-Leg Telemetry Breakdown */}
      {legs.length > 0 && (
        <div className="bg-white border border-sky-200 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-display text-xs font-bold text-slate-800">
              Leg-by-Leg Telemetry ({legs.length} {legs.length === 1 ? 'leg' : 'legs'})
            </h4>
            <label className="flex items-center gap-1.5 text-[10px] font-bold text-[#0284c7] cursor-pointer bg-sky-50 px-2 py-1 rounded-lg border border-sky-200">
              <input
                type="checkbox"
                checked={chargeAtStations}
                onChange={(e) => setChargeAtStations(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#0284c7]"
              />
              <span>Auto-Charge 80%</span>
            </label>
          </div>

          <div className="space-y-2">
            {legs.map((leg) => {
              const socClass =
                leg.status === 'critical'
                  ? 'text-rose-600 bg-rose-50 border-rose-200'
                  : leg.status === 'low'
                    ? 'text-amber-600 bg-amber-50 border-amber-200'
                    : 'text-emerald-700 bg-emerald-50 border-emerald-200';
              return (
                <div
                  key={`${leg.fromId}-${leg.toId}-${leg.legIndex}`}
                  className="bg-sky-50/50 border border-sky-200/80 rounded-xl p-2.5 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800 truncate">
                      Leg {leg.legIndex + 1}: {leg.fromName.split('(')[0].trim()} →{' '}
                      {leg.toName.split('(')[0].trim()}
                    </span>
                    <span
                      className={`font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${socClass}`}
                    >
                      Arr: {leg.arrivalSoc.toFixed(0)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-mono-num">
                      ~{leg.distanceKm.toFixed(1)} km • -{leg.usedPct.toFixed(1)}% (
                      {leg.usedKwh.toFixed(1)} kWh)
                    </span>
                    {leg.chargeTimeMin > 0 && (
                      <span className="inline-flex items-center gap-1 font-mono-num font-bold text-[#0284c7]">
                        <Zap className="w-3 h-3" /> ~{leg.chargeTimeMin}m
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
