import React from 'react';
import { Flag, MapPin, WifiOff } from 'lucide-react';
import type { StationLocation, StationStatusCode } from '../core/types';

function getStatusBadgeMeta(status?: StationStatusCode) {
  switch (status) {
    case 'charging':
      return {
        label: 'In Use',
        cls: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500'
      };
    case 'offline':
      return {
        label: 'Offline',
        cls: 'bg-rose-50 text-rose-700 border-rose-200',
        dot: 'bg-rose-500'
      };
    case 'unknown':
      return {
        label: 'Unknown',
        cls: 'bg-slate-100 text-slate-600 border-slate-200',
        dot: 'bg-slate-400'
      };
    case 'available':
    default:
      return {
        label: 'Available',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500'
      };
  }
}

export interface NearestStationRow {
  station: StationLocation;
  km: number;
  min: number;
  isFallback: boolean;
}

interface NearestTabProps {
  warehouses: StationLocation[];
  selectedWarehouseId: string;
  onSelectWarehouse: (id: string) => void;
  onOpenCustomCoord: () => void;
  listModeLabel: string;
  rows: NearestStationRow[];
  isLoadingMatrix: boolean;
  onSelectStationRoute: (stationId: string) => void;
  onReportStatus: (station: StationLocation) => void;
}

export const NearestTab: React.FC<NearestTabProps> = ({
  warehouses,
  selectedWarehouseId,
  onSelectWarehouse,
  onOpenCustomCoord,
  listModeLabel,
  rows,
  isLoadingMatrix,
  onSelectStationRoute,
  onReportStatus
}) => {
  const hasAnyFallback = rows.some((r) => r.isFallback);

  return (
    <div className="space-y-3">
      <div className="bg-white border border-sky-200/80 rounded-2xl p-3 space-y-2 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> Starting Origin
          </label>
          <button
            type="button"
            onClick={onOpenCustomCoord}
            className="text-[11px] font-semibold text-[#0284c7] flex items-center gap-1 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 rounded-lg border border-sky-200 active:scale-95 transition"
          >
            <MapPin className="w-3 h-3" /> Custom Lat/Lng
          </button>
        </div>
        <select
          value={selectedWarehouseId}
          onChange={(e) => onSelectWarehouse(e.target.value)}
          className="w-full bg-sky-50/60 border border-sky-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 font-semibold focus:outline-none focus:border-[#0ea5e9]"
        >
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between px-1 gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <h3 className="text-xs font-bold text-slate-700 truncate">
            {listModeLabel} (Nearest First)
          </h3>
          {hasAnyFallback && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
              <WifiOff className="w-2.5 h-2.5" /> Est. Offline
            </span>
          )}
        </div>
        <span className="text-[11px] font-semibold text-[#0ea5e9] shrink-0">
          {isLoadingMatrix ? 'Calculating...' : 'Tap card for map route'}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="bg-white border border-sky-200 rounded-2xl p-5 text-center text-xs text-slate-500 shadow-xs">
          No stations available for this filter.
        </div>
      ) : (
        <div className="space-y-2.5 pb-12">
          {rows.map((item, idx) => {
            const stMeta = getStatusBadgeMeta(item.station.liveStatus?.status);
            const networkName = item.station.network || 'Blue Dot';
            return (
              <div
                key={item.station.id}
                onClick={() => onSelectStationRoute(item.station.id)}
                className="group cursor-pointer bg-white hover:border-sky-300 hover:shadow-md active:scale-[0.99] border border-sky-200/80 rounded-2xl p-3 transition shadow-xs"
              >
                <div className="flex justify-between items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-[11px] font-bold bg-sky-100 text-[#0284c7] px-2 py-0.5 rounded-md shrink-0">
                        #{idx + 1}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 truncate group-hover:text-[#0284c7] transition-colors">
                        {item.station.name}
                      </h4>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${stMeta.cls}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${stMeta.dot}`} />{' '}
                        {stMeta.label}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {networkName}
                      </span>
                      {item.station.truckReady ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-[#0284c7] border border-sky-200">
                          E-TRUCK
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-50 text-[#0891b2] border border-cyan-200">
                          STANDARD EV
                        </span>
                      )}
                      <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {item.station.power}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 truncate">
                        {item.station.connector}
                      </span>
                    </div>
                    {item.station.liveStatus?.note && (
                      <p className="text-[10px] text-slate-500 mt-1 truncate">
                        Note: {item.station.liveStatus.note}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0 pl-3 border-l border-sky-100 flex flex-col items-end gap-1">
                    <div className="font-mono-num text-base font-bold text-[#0284c7]">
                      {item.isFallback ? '~' : ''}
                      {item.km.toFixed(1)}{' '}
                      <span className="text-[11px] font-sans font-normal text-slate-500">km</span>
                    </div>
                    <div className="font-mono-num text-[11px] font-medium text-slate-500">
                      ~{item.min} min
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReportStatus(item.station);
                      }}
                      className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284c7] border border-sky-200 transition"
                      title="Report live charger status"
                    >
                      <Flag className="w-2.5 h-2.5" /> Report
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
