import React, { useEffect, useState } from 'react';
import { AlertTriangle, CarFront, MapPin, Search, ShieldCheck, X } from 'lucide-react';
import { isValidLatLng } from '../core/geo';
import type { StationLocation, StationStatusCode, VehiclePreset } from '../core/types';
import {
  GARAGE_BRAND_GROUPS,
  buildStudioVehicleSVG,
  vehiclePresets
} from '../core/vehiclePresets';

interface CustomCoordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (lat: number, lng: number) => void;
}

export const CustomCoordModal: React.FC<CustomCoordModalProps> = ({
  isOpen,
  onClose,
  onApply
}) => {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setInput('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = input.split(',').map((s) => parseFloat(s.trim()));
    if (parts.length !== 2 || !isValidLatLng(parts[0], parts[1])) {
      setError('Invalid coordinates. Use "Lat, Lng" (e.g. 17.9045, 102.7112).');
      return;
    }
    onApply(parts[0], parts[1]);
    onClose();
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[3200] bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white border border-sky-200 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4 animate-modal-pop">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-50 text-[#0284c7] border border-sky-200">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-slate-900">
                Custom Starting Point
              </h3>
              <p className="text-[11px] text-slate-500">Enter GPS coordinates (Lat, Lng)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
              Paste Coordinates (Latitude, Longitude)
            </label>
            <input
              type="text"
              required
              maxLength={60}
              autoFocus
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setError('');
              }}
              placeholder="e.g. 17.9045, 102.7112"
              className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2.5 text-sm font-mono-num text-slate-900 focus:outline-none focus:border-[#0ea5e9] focus:ring-2 focus:ring-sky-500/20"
            />
            {error && <p className="text-xs text-rose-600 mt-1.5 font-medium">{error}</p>}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#38bdf8] to-[#0284c7] hover:opacity-95 shadow-sm transition"
            >
              Apply Location
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText: string;
  danger: boolean;
  onConfirm: (() => void) | null;
}

interface ConfirmModalProps {
  state: ConfirmDialogState;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ state, onClose }) => {
  if (!state.isOpen) return null;

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[3300] bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white border border-sky-200 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4 animate-modal-pop">
        <div className="flex items-start gap-3">
          <div
            className={`p-2.5 rounded-xl border shrink-0 ${
              state.danger
                ? 'bg-rose-50 text-rose-600 border-rose-200'
                : 'bg-sky-50 text-[#0284c7] border-sky-200'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm text-slate-900">{state.title}</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{state.message}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const cb = state.onConfirm;
              onClose();
              cb?.();
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm transition ${
              state.danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#0284c7] hover:bg-sky-700'
            }`}
          >
            {state.confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onLogin
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setError('');
      setSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    setError('');
    try {
      await onLogin(email.trim(), password);
      onClose();
    } catch (err) {
      setError('Login failed: ' + (err instanceof Error ? err.message : 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[3000] bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white border border-sky-200 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4 animate-modal-pop">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-50 text-[#0284c7] border border-sky-200">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-slate-900">
                Admin Authentication
              </h3>
              <p className="text-[11px] text-slate-500">Sign in to manage live station pins</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3" autoComplete="off">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
              Admin Email
            </label>
            <input
              type="email"
              required
              maxLength={120}
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@bluedotev.la"
              className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0ea5e9]"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
              Password
            </label>
            <input
              type="password"
              required
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0ea5e9]"
            />
          </div>
          {error && (
            <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-gradient-to-r from-[#38bdf8] to-[#0284c7] hover:opacity-95 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl text-sm transition shadow-md"
          >
            {submitting ? 'Signing in...' : 'Sign In as Admin'}
          </button>
        </form>
      </div>
    </div>
  );
};

interface VehicleGarageModalProps {
  isOpen: boolean;
  selectedVehicleId: string;
  onSelect: (vehicle: VehiclePreset) => void;
  onClose: () => void;
}

export const VehicleGarageModal: React.FC<VehicleGarageModalProps> = ({
  isOpen,
  selectedVehicleId,
  onSelect,
  onClose
}) => {
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('All');

  if (!isOpen) return null;

  const q = search.toLowerCase().trim();
  const filtered = vehiclePresets.filter((v) => {
    const matchesBrand = brandFilter === 'All' || v.filterGroup === brandFilter;
    if (!matchesBrand) return false;
    if (!q) return true;
    return (
      v.name.toLowerCase().includes(q) ||
      v.brand.toLowerCase().includes(q) ||
      v.subtitle.toLowerCase().includes(q)
    );
  });

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[3100] bg-slate-950/50 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
    >
      <div className="bg-white border border-sky-200 rounded-t-3xl md:rounded-3xl w-full max-w-lg max-h-[86dvh] flex flex-col shadow-2xl overflow-hidden animate-modal-pop">
        {/* Modal Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#f0f9ff] to-white border-b border-sky-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-100 text-[#0284c7]">
              <CarFront className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-slate-900">
                Select EV / E-Truck Model
              </h3>
              <p className="text-[11px] text-slate-500">
                Choose your vehicle for real-world battery telemetry
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Brand Filter Chips */}
        <div className="p-3 bg-white border-b border-sky-100 space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              maxLength={60}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brand or model (Audi, VW, Toyota, BYD, JAC...)"
              className="w-full bg-sky-50/70 border border-sky-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#0ea5e9]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {GARAGE_BRAND_GROUPS.map((group) => {
              const active = brandFilter === group;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => setBrandFilter(group)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold shrink-0 transition ${
                    active
                      ? 'bg-[#0284c7] text-white shadow-xs'
                      : 'bg-sky-50 text-slate-600 hover:bg-sky-100 border border-sky-200/70'
                  }`}
                >
                  {group}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Model Cards */}
        <div className="flex-1 overflow-y-auto p-3 custom-scrollbar space-y-2 bg-[#f7fcff]">
          {filtered.length === 0 ? (
            <div className="bg-white border border-sky-200 rounded-2xl p-6 text-center text-xs text-slate-500">
              No matching vehicle models found.
            </div>
          ) : (
            filtered.map((v) => {
              const isSelected = v.id === selectedVehicleId;
              const estRange = Math.round(v.batteryKwh / v.rateKwhPerKm);
              const fallbackSvgEncoded = encodeURIComponent(buildStudioVehicleSVG(v, true));
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    onSelect(v);
                    onClose();
                  }}
                  className={`w-full text-left bg-white hover:bg-sky-50/70 active:scale-[0.99] border-2 ${
                    isSelected ? 'border-[#0284c7] bg-sky-50/40' : 'border-sky-100'
                  } rounded-2xl p-2.5 flex items-center gap-3 shadow-2xs transition`}
                >
                  <div className="w-24 h-14 rounded-xl bg-white border border-sky-100 flex items-center justify-center shrink-0 overflow-hidden p-1">
                    {v.imageUrl ? (
                      <img
                        src={v.imageUrl}
                        alt={v.name}
                        onError={(e) => {
                          const img = e.currentTarget;
                          img.onerror = null;
                          img.src = `data:image/svg+xml;utf8,${fallbackSvgEncoded}`;
                        }}
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    ) : (
                      <div
                        dangerouslySetInnerHTML={{ __html: buildStudioVehicleSVG(v, true) }}
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-sky-100 text-[#0284c7]">
                        {v.brand}
                      </span>
                      <span className="font-mono-num text-[10px] font-bold text-slate-400">
                        ~{estRange} km
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
                      {v.name}
                    </div>
                    <div className="font-mono-num text-[11px] text-slate-500 font-medium truncate">
                      {v.batteryKwh} kWh • {v.motorKw} kW • {v.rateKwhPerKm} kWh/km
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-[#0284c7] text-white flex items-center justify-center text-xs font-bold shrink-0">
                      ✓
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

interface ReportStatusModalProps {
  station: StationLocation | null;
  onClose: () => void;
  onSubmit: (
    stationId: string,
    status: Exclude<StationStatusCode, 'unknown'>,
    note?: string
  ) => Promise<void>;
}

export const ReportStatusModal: React.FC<ReportStatusModalProps> = ({
  station,
  onClose,
  onSubmit
}) => {
  const [status, setStatus] = useState<Exclude<StationStatusCode, 'unknown'>>('available');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (station) {
      const current = station.liveStatus?.status;
      setStatus(
        current === 'charging' || current === 'offline' ? current : 'available'
      );
      setNote('');
      setSubmitting(false);
    }
  }, [station]);

  if (!station) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(station.id, status, note.trim() || undefined);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[3250] bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white border border-sky-200 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4 animate-modal-pop">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm text-slate-900 truncate">
              Report Station Status
            </h3>
            <p className="text-[11px] text-[#0284c7] font-semibold truncate">
              {station.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {
                  id: 'available',
                  label: 'Available',
                  activeCls: 'bg-emerald-500 text-white border-emerald-600 shadow-sm',
                  idleCls: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                },
                {
                  id: 'charging',
                  label: 'In Use',
                  activeCls: 'bg-amber-500 text-white border-amber-600 shadow-sm',
                  idleCls: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                },
                {
                  id: 'offline',
                  label: 'Offline',
                  activeCls: 'bg-rose-600 text-white border-rose-700 shadow-sm',
                  idleCls: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatus(opt.id)}
                className={`py-2.5 px-2 rounded-xl border text-xs font-bold transition ${
                  status === opt.id ? opt.activeCls : opt.idleCls
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
              Quick Note (optional, max 120 chars)
            </label>
            <input
              type="text"
              maxLength={120}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., 2 guns free, fast DC working well"
              className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0ea5e9]"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#38bdf8] to-[#0284c7] hover:opacity-95 disabled:opacity-60 shadow-sm transition"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
