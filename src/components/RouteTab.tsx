import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  BatteryCharging,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  PlusCircle,
  WifiOff,
  Zap
} from 'lucide-react';
import {
  computeBatteryMetrics,
  estimateChargeTimeMin,
  parseStationPowerKw
} from '../core/batterySim';
import type {
  AlongRouteStation,
  BatteryMetrics,
  BatterySimInput,
  RouteRegion,
  RouteResult,
  StationLocation,
  VehiclePreset
} from '../core/types';
import { buildStudioVehicleSVG } from '../core/vehiclePresets';

interface RouteTabProps {
  selectedVehicle: VehiclePreset;
  isCustomVehicle: boolean;
  simInput: BatterySimInput;
  motorKw: number;
  onChangeSimInput: (next: Partial<BatterySimInput> & { motorKw?: number }) => void;
  onCycleVehicle: (step: -1 | 1) => void;
  onOpenGarage: () => void;
  activeLocations: StationLocation[];
  originId: string;
  destId: string;
  waypoints: string[];
  onChangeOrigin: (id: string) => void;
  onChangeDest: (id: string) => void;
  onAddWaypoint: () => void;
  onAddSpecificWaypoint: (stationId: string) => void;
  onUpdateWaypoint: (index: number, id: string) => void;
  onRemoveWaypoint: (index: number) => void;
  onSwapEnds: () => void;
  routeRegion: RouteRegion;
  p2pRoute: RouteResult | null;
  batteryMetrics: BatteryMetrics;
  alongStations: AlongRouteStation[];
  onFocusStationOnMap: (station: StationLocation) => void;
}

export const RouteTab: React.FC<RouteTabProps> = ({
  selectedVehicle,
  isCustomVehicle,
  simInput,
  motorKw,
  onChangeSimInput,
  onCycleVehicle,
  onOpenGarage,
  activeLocations,
  originId,
  destId,
  waypoints,
  onChangeOrigin,
  onChangeDest,
  onAddWaypoint,
  onAddSpecificWaypoint,
  onUpdateWaypoint,
  onRemoveWaypoint,
  onSwapEnds,
  routeRegion,
  p2pRoute,
  batteryMetrics,
  alongStations,
  onFocusStationOnMap
}) => {
  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo');
  const [photoFailed, setPhotoFailed] = useState(false);
  const [photoLoaded, setPhotoLoaded] = useState(false);

  // 3D stage state
  const [rotX, setRotX] = useState(10);
  const [rotY, setRotY] = useState(-22);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isDragging3D, setIsDragging3D] = useState(false);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, baseY: -22, baseX: 10 });

  useEffect(() => {
    setPhotoFailed(false);
    setPhotoLoaded(false);
  }, [selectedVehicle.id, selectedVehicle.imageUrl]);

  useEffect(() => {
    if (!isSpinning || viewMode !== '3d') return;
    let rafId = 0;
    const step = () => {
      setRotY((prev) => (prev + 0.7) % 360);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isSpinning, viewMode]);

  const estRange = Math.round(
    simInput.batteryKwh / Math.max(0.05, simInput.rateKwhPerKm)
  );
  const regionTag = routeRegion === 'laos' ? '🇱🇦 Laos' : '🇱🇦🇹🇭 Cross-Border';
  const legLabel =
    waypoints.length > 0
      ? `${regionTag} • Via ${waypoints.length} Stop${waypoints.length > 1 ? 's' : ''}`
      : `${regionTag} • Direct`;

  const clampedBar = Math.max(0, Math.min(100, batteryMetrics.remainSoc));

  // Estimate charge time to 80% at the first along-route station (or 180 kW fallback)
  const firstAlongPower =
    alongStations.length > 0 ? parseStationPowerKw(alongStations[0].station.power) : 180;
  const estChargeMin =
    batteryMetrics.remainSoc < 25
      ? estimateChargeTimeMin(
          simInput.batteryKwh,
          Math.max(0, batteryMetrics.remainSoc),
          80,
          firstAlongPower,
          selectedVehicle.maxDcKw
        )
      : 0;

  return (
    <div className="space-y-3 pb-12">
      {/* Interactive Vehicle Showroom & Battery Simulator Card */}
      <div className="bg-white border border-sky-200 rounded-2xl p-3.5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-sky-50 text-[#0ea5e9] border border-sky-200/80 shrink-0">
              <BatteryCharging className="w-4 h-4" />
            </div>
            <h4 className="font-display text-xs font-bold text-slate-800 truncate">
              Vehicle &amp; Battery Simulator
            </h4>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="grid grid-cols-2 bg-sky-50 p-0.5 rounded-lg border border-sky-200 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setIsSpinning(false);
                  setViewMode('photo');
                }}
                className={`px-2 py-1 rounded-md transition-all ${
                  viewMode === 'photo'
                    ? 'bg-[#0284c7] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-[#0284c7]'
                }`}
              >
                Photo
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`px-2 py-1 rounded-md transition-all ${
                  viewMode === '3d'
                    ? 'bg-[#0284c7] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-[#0284c7]'
                }`}
              >
                3D Model
              </button>
            </div>
            <span className="font-mono-num text-[10px] font-bold px-2 py-1 rounded-lg bg-sky-50 text-[#0284c7] border border-sky-200">
              {motorKw} kW
            </span>
          </div>
        </div>

        {/* White Studio Configurator Stage */}
        <div className="relative rounded-2xl overflow-hidden border border-sky-200 bg-gradient-to-b from-white via-white to-sky-50/90 text-slate-900 shadow-sm">
          <div className="relative flex items-center justify-between px-3.5 pt-2.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[#0284c7]">
              {isCustomVehicle
                ? 'CUSTOM • CONFIGURED'
                : `${selectedVehicle.brand.toUpperCase()} • ${selectedVehicle.filterGroup.toUpperCase()}`}
            </span>
            <span className="font-mono-num text-[10px] font-bold text-slate-500">
              Range: ~{estRange} km
            </span>
          </div>

          {viewMode === 'photo' ? (
            <div
              key={selectedVehicle.id}
              onClick={onOpenGarage}
              className="relative cursor-pointer px-4 py-2 flex items-center justify-center min-h-[140px] group animate-vehicle-stage"
            >
              {!photoLoaded && !photoFailed && selectedVehicle.imageUrl && (
                <div className="absolute inset-x-8 inset-y-3 rounded-xl photo-shimmer pointer-events-none" />
              )}
              {selectedVehicle.imageUrl && !photoFailed ? (
                <img
                  src={selectedVehicle.imageUrl}
                  alt={selectedVehicle.name}
                  onLoad={() => setPhotoLoaded(true)}
                  onError={() => {
                    setPhotoFailed(true);
                    setPhotoLoaded(true);
                  }}
                  className="w-full max-h-[128px] object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div
                  dangerouslySetInnerHTML={{
                    __html: buildStudioVehicleSVG(selectedVehicle, false)
                  }}
                />
              )}
            </div>
          ) : (
            <div
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                setIsSpinning(false);
                setIsDragging3D(true);
                dragRef.current = {
                  active: true,
                  startX: e.clientX,
                  startY: e.clientY,
                  baseY: rotY,
                  baseX: rotX
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!dragRef.current.active) return;
                const dx = e.clientX - dragRef.current.startX;
                const dy = e.clientY - dragRef.current.startY;
                setRotY(dragRef.current.baseY + dx * 0.65);
                setRotX(Math.max(-25, Math.min(30, dragRef.current.baseX - dy * 0.35)));
              }}
              onPointerUp={() => {
                dragRef.current.active = false;
                setIsDragging3D(false);
              }}
              onPointerCancel={() => {
                dragRef.current.active = false;
                setIsDragging3D(false);
              }}
              className="relative px-4 pt-2 pb-2 flex flex-col items-center justify-center min-h-[140px] select-none cursor-grab active:cursor-grabbing stage-3d-perspective"
            >
              <div className="relative w-full flex items-center justify-center py-1">
                <div className="absolute bottom-1 w-48 h-6 rounded-[100%] border border-sky-300/70 bg-sky-100/60 shadow-[0_4px_18px_rgba(14,165,233,0.2)] pointer-events-none" />
                <div
                  className={`stage-3d-model flex items-center justify-center ${isDragging3D ? 'is-dragging' : ''}`}
                  style={{ transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)` }}
                  dangerouslySetInnerHTML={{
                    __html: buildStudioVehicleSVG(selectedVehicle, false)
                  }}
                />
              </div>
              <div className="flex items-center justify-center gap-1 mt-1 z-10">
                <button
                  type="button"
                  onClick={() => {
                    setIsSpinning(false);
                    setRotX(10);
                    setRotY(-24);
                  }}
                  className="px-2 py-0.5 rounded-md bg-white hover:bg-sky-50 text-[9px] font-bold text-slate-700 border border-sky-200 shadow-2xs transition"
                >
                  3/4 Front
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSpinning(false);
                    setRotX(4);
                    setRotY(0);
                  }}
                  className="px-2 py-0.5 rounded-md bg-white hover:bg-sky-50 text-[9px] font-bold text-slate-700 border border-sky-200 shadow-2xs transition"
                >
                  Side
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSpinning(false);
                    setRotX(12);
                    setRotY(24);
                  }}
                  className="px-2 py-0.5 rounded-md bg-white hover:bg-sky-50 text-[9px] font-bold text-slate-700 border border-sky-200 shadow-2xs transition"
                >
                  Rear 3/4
                </button>
                <button
                  type="button"
                  onClick={() => setIsSpinning((s) => !s)}
                  className="px-2 py-0.5 rounded-md bg-sky-50 hover:bg-sky-100 text-[9px] font-bold text-[#0284c7] border border-sky-200 shadow-2xs transition"
                >
                  {isSpinning ? '⏸ Stop' : '↻ Spin'}
                </button>
              </div>
            </div>
          )}

          {/* Previous / Select Model / Next Controls */}
          <div className="relative px-3 pb-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onCycleVehicle(-1)}
              className="p-2 rounded-xl bg-sky-50 hover:bg-sky-100 active:scale-90 text-[#0284c7] border border-sky-200 transition shrink-0"
              title="Previous Vehicle"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenGarage}
              className="flex-1 bg-white text-slate-900 hover:bg-sky-50/70 active:scale-[0.99] rounded-xl px-3 py-2 flex items-center justify-between gap-2 border border-sky-200 shadow-xs transition min-w-0"
            >
              <div className="text-left min-w-0">
                <div className="text-xs font-extrabold text-slate-900 truncate">
                  {isCustomVehicle ? 'Custom Vehicle Specs' : selectedVehicle.name}
                </div>
                <div className="text-[10px] font-semibold text-[#0284c7] truncate">
                  {simInput.batteryKwh} kWh • Max DC {selectedVehicle.maxDcKw} kW •{' '}
                  {simInput.rateKwhPerKm} kWh/km
                </div>
              </div>
              <span className="text-[10px] font-bold bg-sky-100 text-[#0284c7] px-2 py-1 rounded-lg shrink-0 flex items-center gap-0.5">
                Garage <ChevronsUpDown className="w-3 h-3" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onCycleVehicle(1)}
              className="p-2 rounded-xl bg-sky-50 hover:bg-sky-100 active:scale-90 text-[#0284c7] border border-sky-200 transition shrink-0"
              title="Next Vehicle"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Fine-Tune Specs */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-sky-50/50 border border-sky-200/80 rounded-xl p-2 focus-within:border-[#0ea5e9] transition">
            <label className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
              Battery (kWh)
            </label>
            <input
              type="number"
              step="0.1"
              min="5"
              max="2000"
              value={simInput.batteryKwh}
              onChange={(e) =>
                onChangeSimInput({ batteryKwh: parseFloat(e.target.value) || 100 })
              }
              className="w-full bg-transparent font-mono-num text-xs font-bold text-[#0284c7] focus:outline-none mt-0.5"
            />
          </div>
          <div className="bg-sky-50/50 border border-sky-200/80 rounded-xl p-2 focus-within:border-[#0ea5e9] transition">
            <label className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
              Motor (kW)
            </label>
            <input
              type="number"
              step="1"
              min="5"
              max="3000"
              value={motorKw}
              onChange={(e) =>
                onChangeSimInput({ motorKw: parseFloat(e.target.value) || 0 })
              }
              className="w-full bg-transparent font-mono-num text-xs font-bold text-slate-800 focus:outline-none mt-0.5"
            />
          </div>
          <div className="bg-sky-50/50 border border-sky-200/80 rounded-xl p-2 focus-within:border-[#0ea5e9] transition">
            <label className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
              kWh / km
            </label>
            <input
              type="number"
              step="0.01"
              min="0.05"
              max="10"
              value={simInput.rateKwhPerKm}
              onChange={(e) =>
                onChangeSimInput({ rateKwhPerKm: parseFloat(e.target.value) || 0.18 })
              }
              className="w-full bg-transparent font-mono-num text-xs font-bold text-slate-800 focus:outline-none mt-0.5"
            />
          </div>
        </div>

        {/* Starting SoC % Slider + Load/Terrain Condition */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="bg-sky-50/50 border border-sky-200/80 rounded-xl px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Start SoC
              </span>
              <div className="flex items-center gap-0.5">
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={simInput.startSoc}
                  onChange={(e) =>
                    onChangeSimInput({
                      startSoc: Math.max(1, Math.min(100, parseFloat(e.target.value) || 100))
                    })
                  }
                  className="w-11 text-right bg-white border border-sky-200 rounded-md px-1.5 py-0.5 font-mono-num text-xs font-bold text-[#0284c7]"
                />
                <span className="text-xs font-bold text-slate-500">%</span>
              </div>
            </div>
            <input
              type="range"
              min="5"
              max="100"
              value={simInput.startSoc}
              onChange={(e) =>
                onChangeSimInput({ startSoc: parseFloat(e.target.value) || 100 })
              }
              className="w-full ev-slider"
            />
          </div>
          <div className="bg-sky-50/50 border border-sky-200/80 rounded-xl px-3 py-2 flex flex-col justify-center">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Terrain &amp; Load
            </label>
            <select
              value={simInput.loadFactor.toFixed(2)}
              onChange={(e) =>
                onChangeSimInput({ loadFactor: parseFloat(e.target.value) || 1.0 })
              }
              className="bg-white border border-sky-200 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-700 focus:outline-none focus:border-[#0ea5e9]"
            >
              <option value="0.90">Eco / Flat (-10%)</option>
              <option value="1.00">Normal / Half Load</option>
              <option value="1.25">Mountain / Full Load (+25%)</option>
            </select>
          </div>
        </div>

        {/* Elevation Climb Gain (m) */}
        <div className="bg-sky-50/50 border border-sky-200/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 shrink-0">
              Climb Gain (m)
            </span>
            <div className="flex items-center gap-1">
              {[0, 400, 900].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeSimInput({ elevationGainM: m })}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition ${
                    (simInput.elevationGainM ?? 0) === m
                      ? 'bg-[#0284c7] text-white'
                      : 'bg-white text-slate-600 border border-sky-200 hover:bg-sky-100'
                  }`}
                >
                  {m === 0 ? 'Flat' : `+${m}m`}
                </button>
              ))}
            </div>
          </div>
          <input
            type="number"
            min="0"
            max="6000"
            step="50"
            value={simInput.elevationGainM ?? 0}
            onChange={(e) =>
              onChangeSimInput({
                elevationGainM: Math.max(0, parseFloat(e.target.value) || 0)
              })
            }
            className="w-16 text-right bg-white border border-sky-200 rounded-md px-1.5 py-0.5 font-mono-num text-xs font-bold text-[#0284c7]"
          />
        </div>
      </div>

      {/* Origin / Stops / Destination Card */}
      <div className="bg-white border border-sky-200/80 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
        <div>
          <label className="text-[11px] font-bold text-[#0284c7] flex items-center gap-1.5 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Origin (จุดเริ่มต้น)
          </label>
          <select
            value={originId}
            onChange={(e) => onChangeOrigin(e.target.value)}
            className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 font-semibold focus:outline-none focus:border-[#0ea5e9]"
          >
            {activeLocations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        {waypoints.length > 0 && (
          <div className="space-y-2">
            {waypoints.map((wpId, idx) => (
              <div
                key={`wp-${idx}`}
                className="bg-sky-50/80 border border-sky-200 rounded-xl p-2 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-[#0369a1]">
                    Stop #{idx + 1}
                  </label>
                  <button
                    type="button"
                    onClick={() => onRemoveWaypoint(idx)}
                    className="text-rose-500 text-xs font-bold px-1.5"
                  >
                    ✕ Remove
                  </button>
                </div>
                <select
                  value={wpId}
                  onChange={(e) => onUpdateWaypoint(idx, e.target.value)}
                  className="w-full bg-white border border-sky-200 rounded-lg px-2.5 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:border-[#0ea5e9]"
                >
                  {activeLocations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            disabled={waypoints.length >= 4}
            onClick={onAddWaypoint}
            className="py-2 px-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-[#0284c7] border border-sky-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[#0ea5e9]" /> Add Stop ({waypoints.length}/4)
          </button>
          <button
            type="button"
            onClick={onSwapEnds}
            className="py-2 px-2.5 rounded-xl bg-white hover:bg-sky-50 active:scale-95 text-slate-700 border border-sky-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#0ea5e9]" /> Swap Ends
          </button>
        </div>

        <div>
          <label className="text-[11px] font-bold text-[#0284c7] flex items-center gap-1.5 mb-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> Destination (จุดหมายปลายทาง)
          </label>
          <select
            value={destId}
            onChange={(e) => onChangeDest(e.target.value)}
            className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 font-semibold focus:outline-none focus:border-[#0ea5e9]"
          >
            {activeLocations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Distance + Battery Percentage Simulation Result Card */}
      <div className="bg-gradient-to-br from-white via-sky-50 to-[#e0f2fe] border border-sky-300 rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between border-b border-sky-200/70 pb-3">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#0369a1]">
                Distance ({legLabel})
              </p>
              {p2pRoute?.isFallback && (
                <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  <WifiOff className="w-2.5 h-2.5" /> Est. Offline
                </span>
              )}
            </div>
            <div className="font-mono-num text-2xl font-bold text-[#0284c7] mt-0.5">
              {p2pRoute ? p2pRoute.km.toFixed(1) : '--'}{' '}
              <span className="text-xs font-medium text-sky-600">km</span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Est. Drive:{' '}
              <span className="font-bold text-slate-800">
                {p2pRoute ? `${p2pRoute.min} min` : '-- min'}
              </span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Battery Used
            </p>
            <div className="font-mono-num text-2xl font-bold text-amber-600 mt-0.5">
              {batteryMetrics.usedPct.toFixed(1)}
              <span className="text-sm">%</span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Energy:{' '}
              <span className="font-mono-num font-bold text-slate-800">
                {batteryMetrics.usedKwh.toFixed(1)}
              </span>{' '}
              kWh
              {(batteryMetrics.elevationKwh ?? 0) > 0 && (
                <span className="text-[10px] text-[#0284c7] font-semibold ml-1">
                  (+{(batteryMetrics.elevationKwh ?? 0).toFixed(1)} climb)
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">Arrival Battery Remaining</span>
            <span
              className={`font-mono-num font-bold ${
                batteryMetrics.status === 'critical'
                  ? 'text-rose-600'
                  : batteryMetrics.status === 'low'
                    ? 'text-amber-600'
                    : 'text-emerald-700'
              }`}
            >
              {batteryMetrics.remainSoc.toFixed(1)}%
              {batteryMetrics.status === 'critical'
                ? ' (Recharge Required)'
                : batteryMetrics.status === 'low'
                  ? ' (Low Reserve)'
                  : ''}
            </span>
          </div>
          <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-sky-200 relative">
            <div
              className={`h-full transition-all duration-500 ease-out relative battery-sheen ${
                batteryMetrics.status === 'critical'
                  ? 'bg-rose-500'
                  : batteryMetrics.status === 'low'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
              }`}
              style={{ width: `${clampedBar}%` }}
            />
          </div>

          {estChargeMin > 0 && (
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#0369a1] bg-sky-100/70 border border-sky-200 rounded-xl px-3 py-1.5">
              <span className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-[#0284c7]" /> Est. Top-up to 80% ({firstAlongPower} kW DC)
              </span>
              <span className="font-mono-num font-bold">~{estChargeMin} min</span>
            </div>
          )}

          {batteryMetrics.status === 'critical' && (
            <div className="text-[11px] font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 mt-1 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>
                Battery insufficient for single-charge trip! Add a charging stop below.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Stations Passed Along the Route */}
      {alongStations.length > 0 && (
        <div className="bg-white border border-emerald-200 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
              <h4 className="font-display text-xs font-bold text-slate-800">
                Stations Along Route ({alongStations.length})
              </h4>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              Pass-by SoC
            </span>
          </div>

          <div className="space-y-2">
            {alongStations.map((item) => {
              const passMetrics = computeBatteryMetrics(item.kmFromStart, simInput);
              const socColor =
                passMetrics.remainSoc < 15
                  ? 'text-rose-600'
                  : passMetrics.remainSoc < 30
                    ? 'text-amber-600'
                    : 'text-emerald-700';

              return (
                <div
                  key={item.station.id}
                  className="flex items-center justify-between bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3 py-2 text-xs gap-2"
                >
                  <div
                    className="min-w-0 flex-1 cursor-pointer"
                    onClick={() => onFocusStationOnMap(item.station)}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num text-[10px] font-bold bg-emerald-600 text-white px-1.5 py-0.5 rounded shrink-0">
                        {item.kmFromStart.toFixed(0)} km
                      </span>
                      <span className="font-bold text-slate-800 truncate">
                        {item.station.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {item.station.power} • Pass SoC:{' '}
                      <span className={`font-mono-num font-bold ${socColor}`}>
                        {passMetrics.remainSoc.toFixed(0)}%
                      </span>
                    </p>
                  </div>
                  {waypoints.length < 4 && (
                    <button
                      type="button"
                      onClick={() => onAddSpecificWaypoint(item.station.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-700 font-bold text-[11px] shrink-0 active:bg-emerald-100 transition"
                    >
                      + Stop
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
