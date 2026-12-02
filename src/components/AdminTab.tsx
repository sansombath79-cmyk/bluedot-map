import React, { useEffect, useState } from 'react';
import { Download, LocateFixed, Pencil, Trash2, Upload } from 'lucide-react';
import { isValidLatLng, sanitizeId, sanitizeTextField } from '../core/geo';
import type { LocationType, StationLocation } from '../core/types';

interface AdminTabProps {
  cloudLocations: StationLocation[];
  editingLocation: StationLocation | null;
  pickedCoords: { lat: number; lng: number; ts: number } | null;
  mapPickMode: boolean;
  onToggleMapPick: () => void;
  onCancelEdit: () => void;
  onStartEdit: (loc: StationLocation) => void;
  onSaveLocation: (loc: StationLocation, isEdit: boolean) => Promise<void>;
  onDeleteLocation: (loc: StationLocation) => void;
  onQuickToggleTruckReady: (loc: StationLocation) => Promise<void>;
  onClearDatabase: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onFillWithGPS: () => Promise<{ lat: number; lng: number } | null>;
  onNotify: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  onFocusCoords: (lat: number, lng: number, zoom: number) => void;
}

export const AdminTab: React.FC<AdminTabProps> = ({
  cloudLocations,
  editingLocation,
  pickedCoords,
  mapPickMode,
  onToggleMapPick,
  onCancelEdit,
  onStartEdit,
  onSaveLocation,
  onDeleteLocation,
  onQuickToggleTruckReady,
  onClearDatabase,
  onExportJson,
  onImportJson,
  onFillWithGPS,
  onNotify,
  onFocusCoords
}) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<LocationType>('station');
  const [truckReady, setTruckReady] = useState(true);
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [quickCoords, setQuickCoords] = useState('');
  const [power, setPower] = useState('');
  const [connector, setConnector] = useState('');
  const [note, setNote] = useState('');
  const [network, setNetwork] = useState('Blue Dot');
  const [saving, setSaving] = useState(false);

  const [filterMode, setFilterMode] = useState<'all' | 'truck' | 'standard'>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (editingLocation) {
      setName(editingLocation.name);
      setType(editingLocation.type);
      setTruckReady(editingLocation.truckReady === true);
      setLat(String(editingLocation.lat));
      setLng(String(editingLocation.lng));
      setPower(editingLocation.power === '-' ? '' : editingLocation.power);
      setConnector(editingLocation.connector === '-' ? '' : editingLocation.connector);
      setNote(editingLocation.note || '');
      setNetwork(editingLocation.network || 'Blue Dot');
    } else {
      setName('');
      setType('station');
      setTruckReady(true);
      setLat('');
      setLng('');
      setQuickCoords('');
      setPower('');
      setConnector('');
      setNote('');
      setNetwork('Blue Dot');
    }
  }, [editingLocation]);

  useEffect(() => {
    if (pickedCoords) {
      setLat(pickedCoords.lat.toFixed(6));
      setLng(pickedCoords.lng.toFixed(6));
    }
  }, [pickedCoords]);

  const applyQuickCoords = () => {
    const parts = quickCoords
      .trim()
      .split(',')
      .map((s) => parseFloat(s.trim()));
    if (parts.length !== 2 || !isValidLatLng(parts[0], parts[1])) {
      onNotify('Invalid coordinates. Please paste as: 17.9934, 102.6247', 'error');
      return;
    }
    setLat(parts[0].toFixed(6));
    setLng(parts[1].toFixed(6));
    setQuickCoords('');
    onFocusCoords(parts[0], parts[1], 15);
    onNotify('Coordinates applied to form.', 'success');
  };

  const handleGpsFill = async () => {
    const pos = await onFillWithGPS();
    if (pos) {
      setLat(pos.lat.toFixed(6));
      setLng(pos.lng.toFixed(6));
      onFocusCoords(pos.lat, pos.lng, 16);
      onNotify('Current GPS coordinates applied!', 'success');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = sanitizeTextField(name, 100);
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);
    if (!safeName) {
      onNotify('Please enter a valid Station Name.', 'warning');
      return;
    }
    if (!isValidLatLng(parsedLat, parsedLng)) {
      onNotify('Invalid GPS coordinates. Latitude -90..90, Longitude -180..180.', 'error');
      return;
    }

    const id = editingLocation ? sanitizeId(editingLocation.id) : `bd-${Date.now()}`;
    const locData: StationLocation = {
      id,
      type,
      truckReady,
      name: safeName,
      lat: parseFloat(parsedLat.toFixed(6)),
      lng: parseFloat(parsedLng.toFixed(6)),
      power: sanitizeTextField(power, 40, type === 'warehouse' ? '-' : '120 kW'),
      connector: sanitizeTextField(connector, 50, type === 'warehouse' ? '-' : 'GB/T + CCS2'),
      note: sanitizeTextField(note, 150, ''),
      network: sanitizeTextField(network, 40, 'Blue Dot')
    };

    setSaving(true);
    try {
      await onSaveLocation(locData, Boolean(editingLocation));
      onCancelEdit();
      onFocusCoords(locData.lat, locData.lng, 14);
    } finally {
      setSaving(false);
    }
  };

  const q = search.toLowerCase().trim();
  const filtered = cloudLocations.filter((l) => {
    const matchesQuery =
      l.name.toLowerCase().includes(q) ||
      (l.note && l.note.toLowerCase().includes(q)) ||
      (l.power && l.power.toLowerCase().includes(q));
    if (!matchesQuery) return false;
    if (filterMode === 'truck') return l.type === 'station' && l.truckReady === true;
    if (filterMode === 'standard') return l.type === 'station' && l.truckReady !== true;
    return true;
  });

  return (
    <div className="space-y-3 pb-14">
      <form
        onSubmit={handleSubmit}
        className={`bg-white border-2 rounded-2xl p-3.5 space-y-3 shadow-xs transition-all ${
          editingLocation ? 'border-[#0ea5e9] bg-sky-50/30' : 'border-sky-200'
        }`}
      >
        <div className="flex items-center justify-between border-b border-sky-100 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0ea5e9] shrink-0" />
            <h4 className="font-display text-xs font-bold text-slate-800 truncate">
              {editingLocation ? `Editing: ${editingLocation.name}` : 'Add New Station'}
            </h4>
          </div>
          {editingLocation && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="text-xs font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 shrink-0"
            >
              ✕ Cancel Edit
            </button>
          )}
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-600 block mb-1">
            Station Name (ชื่อสถานี)
          </label>
          <input
            type="text"
            required
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., PTT Phontong"
            className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 font-semibold focus:outline-none focus:border-[#0ea5e9]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">Category</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value === 'warehouse' ? 'warehouse' : 'station')}
              className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-2.5 py-2.5 text-xs text-slate-800 font-semibold"
            >
              <option value="station">EV Charging Station</option>
              <option value="warehouse">Warehouse / Hub</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              Vehicle Support
            </label>
            <label className="flex items-center justify-between bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2.5 text-xs font-bold text-[#0284c7] cursor-pointer">
              <span>E-Truck Ready</span>
              <input
                type="checkbox"
                checked={truckReady}
                onChange={(e) => setTruckReady(e.target.checked)}
                className="w-4 h-4 accent-[#0ea5e9]"
              />
            </label>
          </div>
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-600 block mb-1">
            Charging Network (เครือข่ายสถานี)
          </label>
          <div className="flex gap-1.5">
            <select
              value={['Blue Dot', 'PTT EV', 'Lao EV'].includes(network) ? network : 'Other'}
              onChange={(e) => setNetwork(e.target.value)}
              className="flex-1 bg-sky-50/50 border border-sky-200 rounded-xl px-2.5 py-2 text-xs text-slate-800 font-semibold"
            >
              <option value="Blue Dot">Blue Dot</option>
              <option value="PTT EV">PTT EV</option>
              <option value="Lao EV">Lao EV</option>
              <option value="Other">Other / Partner</option>
            </select>
            <input
              type="text"
              maxLength={40}
              value={network}
              onChange={(e) => setNetwork(e.target.value)}
              placeholder="Network name"
              className="flex-1 bg-sky-50/50 border border-sky-200 rounded-xl px-2.5 py-2 text-xs text-slate-900 font-medium"
            />
          </div>
        </div>

        <div className="bg-sky-50/70 border border-sky-200/80 rounded-xl p-2.5 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-[#0369a1]">
              Coordinates (พิกัด GPS)
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleGpsFill}
                className="px-2 py-1 rounded-lg bg-white border border-sky-200 text-[#0284c7] font-semibold text-[10px] flex items-center gap-1 shadow-2xs"
              >
                <LocateFixed className="w-3 h-3" /> My GPS
              </button>
              <button
                type="button"
                onClick={onToggleMapPick}
                className={`px-2 py-1 rounded-lg font-semibold text-[10px] shadow-2xs transition ${
                  mapPickMode ? 'bg-amber-400 text-slate-950' : 'bg-[#0ea5e9] text-white'
                }`}
              >
                {mapPickMode ? 'Pick Map: ON' : 'Pick Map: OFF'}
              </button>
            </div>
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              maxLength={60}
              value={quickCoords}
              onChange={(e) => setQuickCoords(e.target.value)}
              placeholder="Paste Google Maps: 17.9934, 102.6247"
              className="flex-1 bg-white border border-sky-200 rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-slate-800 focus:outline-none focus:border-[#0ea5e9]"
            />
            <button
              type="button"
              onClick={applyQuickCoords}
              className="px-2.5 py-1.5 rounded-lg bg-[#0284c7] text-white text-xs font-semibold shrink-0"
            >
              Apply
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="any"
              min="-90"
              max="90"
              required
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="Latitude"
              className="w-full bg-white border border-sky-200 rounded-lg px-2.5 py-2 font-mono-num text-xs text-slate-900 font-medium"
            />
            <input
              type="number"
              step="any"
              min="-180"
              max="180"
              required
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="Longitude"
              className="w-full bg-white border border-sky-200 rounded-lg px-2.5 py-2 font-mono-num text-xs text-slate-900 font-medium"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold text-slate-600">Power (กำลังไฟ)</label>
            <div className="flex gap-1">
              {['40 kW', '120 kW', '180 kW', '400 kW'].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPower(val)}
                  className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-sky-100 text-[#0284c7]"
                >
                  {val.replace(' ', '')}
                </button>
              ))}
            </div>
          </div>
          <input
            type="text"
            maxLength={40}
            value={power}
            onChange={(e) => setPower(e.target.value)}
            placeholder="e.g., 180 kW"
            className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold text-slate-600">
              Connector (หัวชาร์จ)
            </label>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setConnector('GB/T + CCS2')}
                className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-sky-100 text-[#0284c7]"
              >
                GB/T + CCS2
              </button>
              <button
                type="button"
                onClick={() => setConnector('GB/T + GB/T')}
                className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-sky-100 text-[#0284c7]"
              >
                GB/T x2
              </button>
            </div>
          </div>
          <input
            type="text"
            maxLength={50}
            value={connector}
            onChange={(e) => setConnector(e.target.value)}
            placeholder="e.g., GB/T + CCS2"
            className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold text-slate-600">
              Guns / Notes (จำนวนหัวชาร์จ)
            </label>
            <div className="flex gap-1">
              {[2, 4, 6, 8].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNote(`${n} Charging Guns`)}
                  className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-sky-100 text-[#0284c7]"
                >
                  {n} Guns
                </button>
              ))}
            </div>
          </div>
          <input
            type="text"
            maxLength={150}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., 4 Charging Guns"
            className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-gradient-to-r from-[#38bdf8] to-[#0284c7] active:opacity-90 disabled:opacity-60 text-white font-bold py-3 rounded-xl text-sm shadow-md"
        >
          {saving
            ? 'Saving...'
            : editingLocation
              ? 'Update Station Now'
              : 'Save & Publish Live'}
        </button>
      </form>

      {/* Manage Stations List */}
      <div className="bg-white border border-sky-200/80 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between">
          <h4 className="font-display text-xs font-bold text-slate-800">
            Manage Stations ({cloudLocations.length})
          </h4>
          <button
            type="button"
            onClick={onClearDatabase}
            className="text-[11px] font-semibold text-rose-600 hover:underline"
          >
            Clear All
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 bg-sky-50 p-1 rounded-xl border border-sky-100 text-[11px] font-semibold">
          {(['all', 'truck', 'standard'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setFilterMode(m)}
              className={`py-1.5 rounded-lg transition ${
                filterMode === m ? 'bg-[#0ea5e9] text-white' : 'text-slate-600'
              }`}
            >
              {m === 'all' ? 'All' : m === 'truck' ? 'E-Truck' : 'Standard'}
            </button>
          ))}
        </div>

        <input
          type="text"
          maxLength={80}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search station name to edit..."
          className="w-full bg-sky-50/50 border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#0ea5e9]"
        />

        <div className="space-y-2">
          {filtered.map((l) => (
            <div
              key={l.id}
              className="bg-sky-50/50 border border-sky-200/80 rounded-xl p-2.5 text-xs space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-bold ${
                        l.type === 'warehouse'
                          ? 'text-amber-500'
                          : l.truckReady
                            ? 'text-[#0284c7]'
                            : 'text-[#38bdf8]'
                      }`}
                    >
                      ●
                    </span>
                    <span className="text-slate-900 font-bold truncate">{l.name}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {l.power} • {l.connector} {l.note ? `• ${l.note}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onStartEdit(l)}
                    className="bg-white border border-sky-200 text-[#0284c7] px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 shadow-2xs"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteLocation(l)}
                    className="bg-white border border-rose-200 text-rose-500 p-1.5 rounded-lg shadow-2xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {l.type === 'station' && (
                <div className="flex items-center justify-between pt-1.5 border-t border-sky-100">
                  <span className="text-[10px] text-slate-500 font-mono-num">
                    {l.lat.toFixed(4)}, {l.lng.toFixed(4)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void onQuickToggleTruckReady(l)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition ${
                      l.truckReady
                        ? 'bg-[#0284c7] text-white'
                        : 'bg-white text-slate-600 border border-sky-200'
                    }`}
                  >
                    {l.truckReady ? '✓ E-Truck Ready' : 'Standard EV (Tap for Truck)'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Backup & Import */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={onExportJson}
          className="bg-white hover:bg-sky-50 text-slate-700 font-semibold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 border border-sky-200 shadow-xs transition"
        >
          <Download className="w-3.5 h-3.5 text-[#0ea5e9]" /> Backup JSON
        </button>
        <label className="bg-white hover:bg-sky-50 text-slate-700 font-semibold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 border border-sky-200 shadow-xs cursor-pointer transition">
          <Upload className="w-3.5 h-3.5 text-emerald-500" /> Import JSON
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportJson(file);
              e.target.value = '';
            }}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );
};
