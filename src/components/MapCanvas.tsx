import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, MousePointerClick, Tag } from 'lucide-react';
import type { AlongRouteStation, GeoJsonLineString, StationLocation } from '../core/types';
import { BLUE_DOT_LOGO_SVG_URI } from './BrandLogo';

export type ActiveTab = 'warehouse' | 'p2p' | 'trip' | 'pins';

interface MapCanvasProps {
  visibleLocations: StationLocation[];
  alongStations: AlongRouteStation[];
  routeGeometry: GeoJsonLineString | null;
  currentTab: ActiveTab;
  isAdmin: boolean;
  mapPickMode: boolean;
  canAddP2PStop: boolean;
  hideLegendOnMobile: boolean;
  focusTarget: { lat: number; lng: number; zoom: number; openPopupId?: string; ts: number } | null;
  fitBoundsTrigger: { locations: StationLocation[]; ts: number } | null;
  onMapClickPick: (lat: number, lng: number) => void;
  onMapBackgroundClick: () => void;
  onFocusRouteFromWarehouse: (stationId: string) => void;
  onAddP2PWaypoint: (stationId: string) => void;
  onEditPinFromPopup: (stationId: string) => void;
  onReportStatus: (station: StationLocation) => void;
}

function createMarkerIcon(loc: StationLocation, isPassBy: boolean): L.DivIcon {
  const isWh = loc.type === 'warehouse';
  const isTruck = loc.truckReady === true;
  const bg = isWh ? '#f59e0b' : '#ffffff';
  const border = isWh
    ? '#ffffff'
    : isPassBy
      ? '#10b981'
      : isTruck
        ? '#0284c7'
        : '#38bdf8';
  const ring = isWh
    ? 'rgba(245, 158, 11, 0.35)'
    : isPassBy
      ? 'rgba(16, 185, 129, 0.35)'
      : isTruck
        ? 'rgba(2, 132, 199, 0.32)'
        : 'rgba(56, 189, 248, 0.35)';

  const innerHtml = isWh
    ? '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z"/><path d="M6 18h12"/><path d="M6 14h12"/></svg>'
    : `<img src="/brand-logo.jpg" alt="Blue Dot EV" onerror="this.onerror=null; this.src='${BLUE_DOT_LOGO_SVG_URI}';" style="width:28px; height:28px; object-fit:cover; border-radius:50%;" />`;

  return L.divIcon({
    className: 'custom-pin',
    html: `<div style="background:${bg}; width:34px; height:34px; border-radius:50%; display:flex; align-items:center; justify-content:center; border:3px solid ${border}; box-shadow:0 0 0 4px ${ring}, 0 4px 12px rgba(15,23,42,0.22); overflow:hidden;">${innerHtml}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17]
  });
}

export const MapCanvas: React.FC<MapCanvasProps> = ({
  visibleLocations,
  alongStations,
  routeGeometry,
  currentTab,
  isAdmin,
  mapPickMode,
  canAddP2PStop,
  hideLegendOnMobile,
  focusTarget,
  fitBoundsTrigger,
  onMapClickPick,
  onMapBackgroundClick,
  onFocusRouteFromWarehouse,
  onAddP2PWaypoint,
  onEditPinFromPopup,
  onReportStatus
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const markerObjectsRef = useRef<Map<string, L.Marker>>(new Map());
  const streetsLayerRef = useRef<L.TileLayer | null>(null);
  const hybridLayerRef = useRef<L.TileLayer | null>(null);

  const [showLabels, setShowLabels] = useState(true);
  const [isHybrid, setIsHybrid] = useState(false);

  // Keep latest callbacks in refs for Leaflet click handlers
  const callbacksRef = useRef({
    isAdmin,
    mapPickMode,
    onMapClickPick,
    onMapBackgroundClick,
    onFocusRouteFromWarehouse,
    onAddP2PWaypoint,
    onEditPinFromPopup,
    onReportStatus
  });
  callbacksRef.current = {
    isAdmin,
    mapPickMode,
    onMapClickPick,
    onMapBackgroundClick,
    onFocusRouteFromWarehouse,
    onAddP2PWaypoint,
    onEditPinFromPopup,
    onReportStatus
  };

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, { zoomControl: true }).setView([18.2, 103.5], 6);
    const streets = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      attribution: '&copy; Google Maps'
    });
    const hybrid = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      attribution: '&copy; Google Maps'
    });

    const markers = L.layerGroup().addTo(map);
    const route = L.layerGroup().addTo(map);
    streets.addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const cb = callbacksRef.current;
      if (cb.isAdmin && cb.mapPickMode) {
        cb.onMapClickPick(e.latlng.lat, e.latlng.lng);
        return;
      }
      cb.onMapBackgroundClick();
    });

    mapRef.current = map;
    streetsLayerRef.current = streets;
    hybridLayerRef.current = hybrid;
    markersLayerRef.current = markers;
    routeLayerRef.current = route;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Toggle Street / Satellite tile layers
  useEffect(() => {
    const map = mapRef.current;
    const streets = streetsLayerRef.current;
    const hybrid = hybridLayerRef.current;
    if (!map || !streets || !hybrid) return;

    if (isHybrid) {
      if (map.hasLayer(streets)) map.removeLayer(streets);
      if (!map.hasLayer(hybrid)) hybrid.addTo(map);
    } else {
      if (map.hasLayer(hybrid)) map.removeLayer(hybrid);
      if (!map.hasLayer(streets)) streets.addTo(map);
    }
  }, [isHybrid]);

  // Render markers & XSS-safe DOM popups
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    markerObjectsRef.current.clear();

    const alongMap = new Map(alongStations.map((a) => [a.station.id, a]));

    visibleLocations.forEach((loc) => {
      const passByInfo = currentTab === 'p2p' ? alongMap.get(loc.id) : undefined;
      const isPassBy = Boolean(passByInfo);
      const marker = L.marker([loc.lat, loc.lng], { icon: createMarkerIcon(loc, isPassBy) });

      if (showLabels) {
        const shortName = loc.name
          .replace(/^Blue\s*Dot(\s*EV)?\s*[-—]\s*/i, '')
          .split('(')[0]
          .trim();
        const labelText =
          isPassBy && passByInfo
            ? `${shortName} (${passByInfo.kmFromStart.toFixed(0)} km)`
            : shortName;
        marker.bindTooltip(labelText, {
          permanent: true,
          direction: 'bottom',
          offset: [0, 14],
          className: isPassBy ? 'station-label-along' : 'station-label'
        });
      }

      // Build XSS-safe DOM node for Leaflet popup
      const wrapper = document.createElement('div');
      wrapper.className = 'min-w-[225px] space-y-1.5 p-1';

      const badge = document.createElement('span');
      if (loc.type === 'warehouse') {
        badge.className =
          'inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200';
        badge.textContent = 'Warehouse / Hub';
      } else if (isPassBy && passByInfo) {
        badge.className =
          'inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200';
        badge.textContent = `ALONG ROUTE • ${passByInfo.kmFromStart.toFixed(1)} KM`;
      } else if (loc.truckReady) {
        badge.className =
          'inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-sky-100 text-[#0284c7] border border-sky-200';
        badge.textContent = 'E-TRUCK STATION';
      } else {
        badge.className =
          'inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-cyan-50 text-[#0891b2] border border-cyan-200';
        badge.textContent = 'STANDARD EV STATION';
      }
      wrapper.appendChild(badge);

      const title = document.createElement('h3');
      title.className = 'font-bold text-sm text-slate-900 leading-snug pt-0.5';
      title.textContent = loc.name;
      wrapper.appendChild(title);

      if (loc.type === 'station') {
        const metaRow = document.createElement('div');
        metaRow.className = 'flex items-center gap-1.5 flex-wrap pt-0.5';

        const netBadge = document.createElement('span');
        netBadge.className =
          'text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200';
        netBadge.textContent = loc.network || 'Blue Dot';
        metaRow.appendChild(netBadge);

        const st = loc.liveStatus?.status;
        const stBadge = document.createElement('span');
        if (st === 'charging') {
          stBadge.className =
            'text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200';
          stBadge.textContent = '● In Use';
        } else if (st === 'offline') {
          stBadge.className =
            'text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200';
          stBadge.textContent = '● Offline';
        } else {
          stBadge.className =
            'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200';
          stBadge.textContent = '● Available';
        }
        metaRow.appendChild(stBadge);
        wrapper.appendChild(metaRow);

        const specs = document.createElement('div');
        specs.className = 'flex justify-between text-xs pt-1.5 border-t border-sky-100';
        const pwr = document.createElement('span');
        pwr.className = 'font-mono-num text-[#0284c7] font-bold';
        pwr.textContent = loc.power;
        const conn = document.createElement('span');
        conn.className = 'text-emerald-600 font-semibold';
        conn.textContent = loc.connector;
        specs.appendChild(pwr);
        specs.appendChild(conn);
        wrapper.appendChild(specs);
      }

      if (loc.note) {
        const note = document.createElement('p');
        note.className = 'text-xs text-slate-500';
        note.textContent = loc.note;
        wrapper.appendChild(note);
      }

      if (loc.type === 'station') {
        const reportBtn = document.createElement('button');
        reportBtn.type = 'button';
        reportBtn.className =
          'mt-1.5 w-full bg-sky-50 hover:bg-sky-100 text-[#0284c7] border border-sky-200 text-xs font-semibold py-1.5 px-3 rounded-xl transition';
        reportBtn.textContent = '⚑ Report Live Status';
        reportBtn.onclick = () => callbacksRef.current.onReportStatus(loc);
        wrapper.appendChild(reportBtn);
      }

      if (loc.type === 'station' && currentTab === 'warehouse') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'mt-2 w-full bg-gradient-to-r from-[#38bdf8] to-[#0284c7] text-white text-xs font-semibold py-2 px-3 rounded-xl transition shadow-sm';
        btn.textContent = 'Show Route on Map';
        btn.onclick = () => callbacksRef.current.onFocusRouteFromWarehouse(loc.id);
        wrapper.appendChild(btn);
      } else if (isPassBy && canAddP2PStop) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'mt-2 w-full bg-emerald-600 text-white text-xs font-semibold py-2 px-3 rounded-xl transition shadow-sm';
        btn.textContent = '+ Add as Stop on Route';
        btn.onclick = () => callbacksRef.current.onAddP2PWaypoint(loc.id);
        wrapper.appendChild(btn);
      }

      if (isAdmin) {
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className =
          'mt-1.5 w-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold py-1.5 px-3 rounded-xl transition';
        editBtn.textContent = 'Edit Pin (Admin)';
        editBtn.onclick = () => callbacksRef.current.onEditPinFromPopup(loc.id);
        wrapper.appendChild(editBtn);
      }

      const gmaps = document.createElement('a');
      gmaps.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${loc.lat},${loc.lng}`)}`;
      gmaps.target = '_blank';
      gmaps.rel = 'noopener noreferrer';
      gmaps.className =
        'block text-center mt-1.5 w-full bg-sky-50 hover:bg-sky-100 text-[#0284c7] text-xs font-semibold py-2 px-3 rounded-xl border border-sky-200 transition';
      gmaps.textContent = 'Navigate in Google Maps ↗';
      wrapper.appendChild(gmaps);

      marker.bindPopup(wrapper);
      layer.addLayer(marker);
      markerObjectsRef.current.set(loc.id, marker);
    });
  }, [visibleLocations, alongStations, currentTab, showLabels, isAdmin, canAddP2PStop]);

  // Draw route geometry
  useEffect(() => {
    const map = mapRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !routeLayer) return;

    routeLayer.clearLayers();
    if (!routeGeometry || routeGeometry.coordinates.length < 2) return;

    const outline = L.geoJSON(routeGeometry as unknown as GeoJSON.GeoJsonObject, {
      style: { color: '#ffffff', weight: 8, opacity: 0.78 }
    });
    const line = L.geoJSON(routeGeometry as unknown as GeoJSON.GeoJsonObject, {
      style: { color: '#0284c7', weight: 5, opacity: 0.95 }
    });

    routeLayer.addLayer(outline);
    routeLayer.addLayer(line);
    const bounds = line.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [55, 55] });
    }
  }, [routeGeometry]);

  // Focus target (e.g. search result or admin edit)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTarget) return;
    map.setView([focusTarget.lat, focusTarget.lng], focusTarget.zoom);
    if (focusTarget.openPopupId) {
      const marker = markerObjectsRef.current.get(focusTarget.openPopupId);
      if (marker) {
        setTimeout(() => marker.openPopup(), 240);
      }
    }
  }, [focusTarget]);

  // Fit bounds when requested
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !fitBoundsTrigger || fitBoundsTrigger.locations.length === 0) return;
    const bounds = L.latLngBounds(fitBoundsTrigger.locations.map((l) => [l.lat, l.lng]));
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [45, 45] });
    }
  }, [fitBoundsTrigger]);

  return (
    <main className="w-full h-full md:flex-1 relative order-1 md:order-2">
      <div ref={mapContainerRef} id="map" className="h-full w-full z-[1]" />

      {/* Glassmorphic Map Layer & Label Controls */}
      <div className="absolute top-[72px] md:top-3 right-3 z-[1000] flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setShowLabels((s) => !s)}
          className="bg-white/90 backdrop-blur-md hover:bg-white border border-sky-200 text-slate-800 px-3 py-2 rounded-xl text-xs font-semibold shadow-lg shadow-sky-900/10 flex items-center gap-2 active:scale-95 transition"
        >
          <Tag className="w-3.5 h-3.5 text-[#0ea5e9]" />
          <span>{showLabels ? 'Labels: On' : 'Labels: Off'}</span>
        </button>
        <button
          type="button"
          onClick={() => setIsHybrid((h) => !h)}
          className="bg-white/90 backdrop-blur-md hover:bg-white border border-sky-200 text-slate-800 px-3 py-2 rounded-xl text-xs font-semibold shadow-lg shadow-sky-900/10 flex items-center gap-2 active:scale-95 transition"
        >
          <Layers className="w-3.5 h-3.5 text-[#0284c7]" />
          <span>{isHybrid ? 'Satellite' : 'Street'}</span>
        </button>
      </div>

      {/* Floating Admin Map-Pick Banner */}
      {isAdmin && mapPickMode && (
        <div className="absolute top-[72px] md:top-3 left-3 right-36 z-[1000] bg-gradient-to-r from-[#38bdf8] to-[#0284c7] text-white font-semibold text-xs px-3.5 py-2.5 rounded-xl shadow-lg flex items-center gap-2">
          <MousePointerClick className="w-4 h-4 shrink-0" />
          <span>Tap anywhere on the map to pick Lat/Lng coordinates</span>
        </div>
      )}

      {/* Compact Legend */}
      <div
        className={`fixed md:absolute bottom-[106px] md:bottom-4 left-3 z-[1000] bg-white/95 backdrop-blur-md border border-sky-200 text-slate-700 rounded-xl px-3 py-1.5 text-[10px] md:text-[11px] font-medium flex items-center gap-3 shadow-md transition-opacity duration-200 ${
          hideLegendOnMobile ? 'opacity-0 pointer-events-none md:opacity-100 md:pointer-events-auto' : ''
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
          <span>Hub</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0284c7] inline-block" />
          <span>E-Truck</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#38bdf8] inline-block" />
          <span>EV</span>
        </div>
        {currentTab === 'p2p' && alongStations.length > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
            <span>Pass-by</span>
          </div>
        )}
      </div>
    </main>
  );
};
