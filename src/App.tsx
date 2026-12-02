import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Car,
  ChevronUp,
  Compass,
  Layers,
  LocateFixed,
  Lock,
  Navigation,
  Radar,
  Route,
  Search,
  Settings2,
  Truck,
  WifiOff,
  XCircle
} from 'lucide-react';
import { AdminTab } from './components/AdminTab';
import { BrandLogo } from './components/BrandLogo';
import { MapCanvas, type ActiveTab } from './components/MapCanvas';
import {
  AdminLoginModal,
  ConfirmModal,
  CustomCoordModal,
  ReportStatusModal,
  VehicleGarageModal,
  type ConfirmDialogState
} from './components/Modals';
import { MultiStopTab } from './components/MultiStopTab';
import { NearestTab, type NearestStationRow } from './components/NearestTab';
import { RouteTab } from './components/RouteTab';
import { ToastStack, type ToastItem, type ToastType } from './components/ToastStack';
import { computeBatteryMetrics } from './core/batterySim';
import {
  findStationsAlongGeometry,
  getHaversineKm,
  matchesNetworkFilter,
  normalizeLocationRecord
} from './core/geo';
import {
  createDebouncedRouteFetcher,
  fetchDistanceMatrix,
  fetchRoadRoute
} from './core/routing';
import {
  NETWORK_OPTIONS,
  type AlongRouteStation,
  type AuthState,
  type BatterySimInput,
  type NetworkFilterOption,
  type RouteRegion,
  type RouteResult,
  type StationLiveStatus,
  type StationLocation,
  type VehicleMode,
  type VehiclePreset
} from './core/types';
import { getVehiclePresetById, vehiclePresets } from './core/vehiclePresets';
import {
  defaultLocations,
  deleteLocation,
  demoFallbackLocations,
  importLocationsBulk,
  onAuthChange,
  reportStationStatus,
  saveLocation,
  signInAdmin,
  signOutAdmin,
  subscribeLocations,
  subscribeStationStatuses
} from './services/firebase';
import { getCurrentPosition, initNativeShell } from './services/native';

type DrawerState = 'collapsed' | 'half' | 'full';

function getSnapOffsets() {
  const sheetHeight = window.innerHeight * 0.86;
  return {
    full: 0,
    half: Math.round(sheetHeight - window.innerHeight * 0.54),
    collapsed: Math.round(sheetHeight - 94)
  };
}

export default function App() {
  // Data & Auth state
  const [cloudLocations, setCloudLocations] = useState<StationLocation[]>(demoFallbackLocations);
  const [localCustomWarehouses, setLocalCustomWarehouses] = useState<StationLocation[]>([]);
  const [isDemoNetwork, setIsDemoNetwork] = useState(true);
  const [isFromCache, setIsFromCache] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isAdmin: false,
    email: null,
    uid: null
  });
  const isAdmin = authState.isAuthenticated;

  // Navigation & Filters
  const [currentTab, setCurrentTab] = useState<ActiveTab>('warehouse');
  const [vehicleMode, setVehicleMode] = useState<VehicleMode>('all');
  const [networkFilter, setNetworkFilter] = useState<NetworkFilterOption>('All');
  const [routeRegion, setRouteRegion] = useState<RouteRegion>('laos');
  const [stationStatuses, setStationStatuses] = useState<Record<string, StationLiveStatus>>({});
  const [reportingStation, setReportingStation] = useState<StationLocation | null>(null);

  // Nearest Tab state
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('wh-customer-main');
  const [nearestRows, setNearestRows] = useState<NearestStationRow[]>([]);
  const [isLoadingMatrix, setIsLoadingMatrix] = useState(false);

  // Route & Simulator state
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('truck-jac-q7');
  const [isCustomVehicle, setIsCustomVehicle] = useState(false);
  const [simInput, setSimInput] = useState<BatterySimInput>({
    batteryKwh: 282,
    rateKwhPerKm: 1.15,
    loadFactor: 1.0,
    startSoc: 100,
    elevationGainM: 0
  });
  const [motorKw, setMotorKw] = useState<number>(360);
  const [p2pOriginId, setP2pOriginId] = useState<string>('bd-vte-phontong');
  const [p2pDestId, setP2pDestId] = useState<string>('bd-luangprabang');
  const [p2pWaypoints, setP2pWaypoints] = useState<string[]>([]);
  const [p2pRoute, setP2pRoute] = useState<RouteResult | null>(null);
  const [alongStations, setAlongStations] = useState<AlongRouteStation[]>([]);

  // Multi-stop Trip state
  const [tripStops, setTripStops] = useState<StationLocation[]>([]);
  const [tripRoute, setTripRoute] = useState<RouteResult | null>(null);

  // Map state
  const [activeRouteGeometry, setActiveRouteGeometry] = useState<RouteResult['geometry'] | null>(
    null
  );
  const [focusTarget, setFocusTarget] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    openPopupId?: string;
    ts: number;
  } | null>(null);
  const [fitBoundsTrigger, setFitBoundsTrigger] = useState<{
    locations: StationLocation[];
    ts: number;
  } | null>(null);

  // Admin state
  const [mapPickMode, setMapPickMode] = useState(false);
  const [editingLocation, setEditingLocation] = useState<StationLocation | null>(null);
  const [pickedCoords, setPickedCoords] = useState<{
    lat: number;
    lng: number;
    ts: number;
  } | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Modals & Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [isCustomCoordOpen, setIsCustomCoordOpen] = useState(false);
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);
  const [isGarageOpen, setIsGarageOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState>({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    danger: true,
    onConfirm: null
  });

  // Mobile Bottom Sheet physics state
  const [drawerState, setDrawerState] = useState<DrawerState>('collapsed');
  const [sheetTranslateY, setSheetTranslateY] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? getSnapOffsets().collapsed : 0
  );
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const sheetDragRef = useRef({
    active: false,
    startY: 0,
    startTranslateY: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    currentY: 0
  });
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);
  const listPullRef = useRef({ startY: 0, pulling: false });

  // Debounced route fetchers
  const p2pFetcherRef = useRef(createDebouncedRouteFetcher(300));
  const tripFetcherRef = useRef(createDebouncedRouteFetcher(300));

  const notify = useCallback((message: string, type: ToastType = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Init Capacitor Native Shell + Firebase subscriptions
  useEffect(() => {
    void initNativeShell();

    const unsubLocations = subscribeLocations({
      onData: (locs, meta) => {
        const stationCount = locs.filter((l) => l.type === 'station').length;
        if (locs.length <= 1 && stationCount === 0) {
          setCloudLocations([...demoFallbackLocations]);
          setIsDemoNetwork(true);
        } else {
          setCloudLocations(locs);
          setIsDemoNetwork(meta.isDemo);
        }
        setIsFromCache(meta.fromCache);
      },
      onError: () => {
        setIsDemoNetwork(true);
      }
    });

    const unsubAuth = onAuthChange((state) => {
      setAuthState(state);
      if (!state.isAuthenticated) {
        setMapPickMode(false);
        setCurrentTab((prev) => (prev === 'pins' ? 'warehouse' : prev));
      }
    });

    const unsubStatuses = subscribeStationStatuses((statuses) => {
      setStationStatuses(statuses);
    });

    return () => {
      unsubLocations();
      unsubAuth();
      unsubStatuses();
      p2pFetcherRef.current.cancel();
      tripFetcherRef.current.cancel();
    };
  }, []);

  // Sync mobile sheet position on resize
  const applyDrawerSnap = useCallback((state: DrawerState) => {
    setDrawerState(state);
    if (typeof window === 'undefined' || window.innerWidth >= 768) return;
    const snaps = getSnapOffsets();
    const y = state === 'full' ? snaps.full : state === 'half' ? snaps.half : snaps.collapsed;
    sheetDragRef.current.currentY = y;
    setIsDraggingSheet(false);
    setSheetTranslateY(y);
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 768) {
        applyDrawerSnap(drawerState);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [drawerState, applyDrawerSnap]);

  // Derived lists (merge live community status into locations)
  const enrichedCloudLocations = useMemo(
    () =>
      cloudLocations.map((loc) => ({
        ...loc,
        liveStatus: stationStatuses[loc.id] ?? loc.liveStatus
      })),
    [cloudLocations, stationStatuses]
  );

  const allStations = useMemo(
    () => enrichedCloudLocations.filter((l) => l.type === 'station'),
    [enrichedCloudLocations]
  );
  const truckCount = useMemo(
    () => allStations.filter((l) => l.truckReady === true).length,
    [allStations]
  );
  const standardCount = useMemo(
    () => allStations.filter((l) => l.truckReady !== true).length,
    [allStations]
  );

  const activeLocations = useMemo(() => {
    const combined = [...localCustomWarehouses, ...enrichedCloudLocations];
    return combined.filter((l) => {
      if (l.type === 'warehouse') return true;
      if (!matchesNetworkFilter(l, networkFilter)) return false;
      if (vehicleMode === 'all') return true;
      if (vehicleMode === 'truck') return l.truckReady === true;
      return l.truckReady !== true;
    });
  }, [localCustomWarehouses, enrichedCloudLocations, vehicleMode, networkFilter]);

  const warehouses = useMemo(
    () => activeLocations.filter((l) => l.type === 'warehouse'),
    [activeLocations]
  );

  const stations = useMemo(
    () => activeLocations.filter((l) => l.type === 'station'),
    [activeLocations]
  );

  // Keep valid selections when activeLocations changes
  useEffect(() => {
    if (warehouses.length > 0 && !warehouses.some((w) => w.id === selectedWarehouseId)) {
      setSelectedWarehouseId(warehouses[0].id);
    }
    if (activeLocations.length > 0) {
      if (!activeLocations.some((l) => l.id === p2pOriginId)) {
        setP2pOriginId((stations[0] || activeLocations[0]).id);
      }
      if (!activeLocations.some((l) => l.id === p2pDestId)) {
        setP2pDestId((stations[3] || stations[1] || activeLocations[0]).id);
      }
    }
  }, [warehouses, stations, activeLocations, selectedWarehouseId, p2pOriginId, p2pDestId]);

  // Nearest tab: fetchDistanceMatrix (batch OSRM Table API)
  useEffect(() => {
    const wh = warehouses.find((w) => w.id === selectedWarehouseId) || warehouses[0];
    if (!wh || stations.length === 0) {
      setNearestRows([]);
      return;
    }

    const controller = new AbortController();
    // Immediately render Haversine estimates sorted nearest first
    const approxSorted = [...stations]
      .map((st) => {
        const approxKm = getHaversineKm(wh.lat, wh.lng, st.lat, st.lng) * 1.25;
        return {
          station: st,
          km: approxKm,
          min: Math.round((approxKm / 45) * 60),
          isFallback: true
        };
      })
      .sort((a, b) => a.km - b.km);
    setNearestRows(approxSorted);

    setIsLoadingMatrix(true);
    fetchDistanceMatrix(
      { lat: wh.lat, lng: wh.lng },
      approxSorted.map((r) => ({ lat: r.station.lat, lng: r.station.lng })),
      controller.signal
    )
      .then((matrix) => {
        if (controller.signal.aborted) return;
        const merged = approxSorted
          .map((row, idx) => ({
            station: row.station,
            km: matrix[idx]?.km ?? row.km,
            min: matrix[idx]?.min ?? row.min,
            isFallback: matrix[idx]?.isFallback ?? true
          }))
          .sort((a, b) => a.km - b.km);
        setNearestRows(merged);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingMatrix(false);
      });

    return () => controller.abort();
  }, [warehouses, stations, selectedWarehouseId]);

  // Route tab: debounced route calculation + along-route detection
  useEffect(() => {
    const origin = activeLocations.find((l) => l.id === p2pOriginId);
    const dest = activeLocations.find((l) => l.id === p2pDestId);
    if (!origin || !dest) {
      setP2pRoute(null);
      setAlongStations([]);
      if (currentTab === 'p2p') setActiveRouteGeometry(null);
      return;
    }

    const seq: StationLocation[] = [origin];
    p2pWaypoints.forEach((wpId) => {
      const wp = activeLocations.find((l) => l.id === wpId);
      if (wp) seq.push(wp);
    });
    seq.push(dest);

    const uniqueSeq = seq.filter((pt, i) => i === 0 || pt.id !== seq[i - 1].id);
    if (uniqueSeq.length < 2) {
      setP2pRoute({
        km: 0,
        min: 0,
        geometry: { type: 'LineString', coordinates: [] },
        isFallback: false
      });
      setAlongStations([]);
      if (currentTab === 'p2p') {
        setActiveRouteGeometry(null);
        setFocusTarget({ lat: origin.lat, lng: origin.lng, zoom: 14, ts: Date.now() });
      }
      return;
    }

    let cancelled = false;
    p2pFetcherRef.current
      .fetch(
        uniqueSeq.map((pt) => ({ lat: pt.lat, lng: pt.lng })),
        { region: routeRegion }
      )
      .then((res) => {
        if (cancelled) return;
        setP2pRoute(res);
        const excluded = new Set([p2pOriginId, p2pDestId, ...p2pWaypoints]);
        const along = findStationsAlongGeometry(res.geometry, stations, excluded);
        setAlongStations(along);
        if (currentTab === 'p2p') {
          setActiveRouteGeometry(res.geometry);
        }
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
      });

    return () => {
      cancelled = true;
    };
  }, [activeLocations, stations, p2pOriginId, p2pDestId, p2pWaypoints, routeRegion, currentTab]);

  // Multi-Stop Trip tab: debounced route calculation
  useEffect(() => {
    if (tripStops.length < 2) {
      setTripRoute(null);
      if (currentTab === 'trip') {
        setActiveRouteGeometry(null);
        if (tripStops.length === 1) {
          setFocusTarget({
            lat: tripStops[0].lat,
            lng: tripStops[0].lng,
            zoom: 14,
            ts: Date.now()
          });
        }
      }
      return;
    }

    let cancelled = false;
    tripFetcherRef.current
      .fetch(
        tripStops.map((s) => ({ lat: s.lat, lng: s.lng })),
        { region: routeRegion }
      )
      .then((res) => {
        if (cancelled) return;
        setTripRoute(res);
        if (currentTab === 'trip') {
          setActiveRouteGeometry(res.geometry);
        }
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
      });

    return () => {
      cancelled = true;
    };
  }, [tripStops, routeRegion, currentTab]);

  // Selected vehicle & battery metrics
  const selectedVehicle = useMemo(
    () => getVehiclePresetById(selectedVehicleId),
    [selectedVehicleId]
  );

  const p2pBatteryMetrics = useMemo(
    () => computeBatteryMetrics(p2pRoute?.km ?? 0, simInput),
    [p2pRoute, simInput]
  );

  const tripBatteryMetrics = useMemo(
    () => (tripRoute ? computeBatteryMetrics(tripRoute.km, simInput) : null),
    [tripRoute, simInput]
  );

  // Visible map markers by tab
  const visibleMapLocations = useMemo(() => {
    if (currentTab === 'p2p') {
      const alongIds = alongStations.map((a) => a.station.id);
      const selectedIds = new Set([p2pOriginId, p2pDestId, ...p2pWaypoints, ...alongIds]);
      return activeLocations.filter((l) => selectedIds.has(l.id));
    }
    if (currentTab === 'trip') {
      const selectedIds = new Set(tripStops.map((s) => s.id));
      return activeLocations.filter((l) => selectedIds.has(l.id));
    }
    return activeLocations;
  }, [currentTab, activeLocations, p2pOriginId, p2pDestId, p2pWaypoints, alongStations, tripStops]);

  // Handlers
  const handleSelectVehicle = (v: VehiclePreset) => {
    setSelectedVehicleId(v.id);
    setIsCustomVehicle(v.id === 'custom');
    if (v.id !== 'custom') {
      setSimInput((prev) => ({
        ...prev,
        batteryKwh: v.batteryKwh,
        rateKwhPerKm: v.rateKwhPerKm
      }));
      setMotorKw(v.motorKw);
    }
  };

  const handleCycleVehicle = (step: -1 | 1) => {
    const idx = vehiclePresets.findIndex((v) => v.id === selectedVehicleId);
    const nextIdx = (idx + step + vehiclePresets.length) % vehiclePresets.length;
    handleSelectVehicle(vehiclePresets[nextIdx]);
  };

  const handleVehicleModeChange = (mode: VehicleMode) => {
    setVehicleMode(mode);
    if (mode === 'truck') handleSelectVehicle(getVehiclePresetById('truck-jac-q7'));
    else if (mode === 'standard') handleSelectVehicle(getVehiclePresetById('byd-atto3'));
    setTripStops([]);
    setP2pWaypoints([]);
    setAlongStations([]);
    setActiveRouteGeometry(null);
  };

  const switchTab = (tab: ActiveTab) => {
    setCurrentTab(tab);
    setActiveRouteGeometry(null);
    if (tab === 'p2p' && p2pRoute) {
      setActiveRouteGeometry(p2pRoute.geometry);
    } else if (tab === 'trip' && tripRoute) {
      setActiveRouteGeometry(tripRoute.geometry);
    } else if (tab === 'warehouse' || tab === 'pins') {
      setFitBoundsTrigger({ locations: activeLocations, ts: Date.now() });
    }
  };

  const handleMobileTabTap = (tab: ActiveTab) => {
    const wasSame = currentTab === tab;
    switchTab(tab);
    if (window.innerWidth < 768) {
      if (drawerState === 'collapsed') applyDrawerSnap('half');
      else if (wasSame) applyDrawerSnap('collapsed');
    }
  };

  const handleUseMyGPS = async () => {
    try {
      const pos = await getCurrentPosition();
      const gpsId = 'wh-my-gps';
      const gpsLoc: StationLocation = {
        id: gpsId,
        type: 'warehouse',
        truckReady: true,
        name: 'My Current Location (GPS)',
        lat: pos.lat,
        lng: pos.lng,
        power: '-',
        connector: '-',
        note: 'Live Mobile GPS Coordinates'
      };
      setLocalCustomWarehouses((prev) => {
        const filtered = prev.filter((l) => l.id !== gpsId);
        return [gpsLoc, ...filtered];
      });
      setSelectedWarehouseId(gpsId);
      setFocusTarget({ lat: pos.lat, lng: pos.lng, zoom: 14, ts: Date.now() });
      notify('GPS location updated!', 'success');
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : 'Unable to retrieve GPS location. Please allow Location permissions.',
        'warning'
      );
    }
  };

  const handleFocusRouteFromWarehouse = async (stationId: string) => {
    const wh = warehouses.find((w) => w.id === selectedWarehouseId) || warehouses[0];
    const st = activeLocations.find((l) => l.id === stationId);
    if (!wh || !st) return;
    const route = await fetchRoadRoute([wh, st], { region: routeRegion });
    setActiveRouteGeometry(route.geometry);
    applyDrawerSnap('collapsed');
  };

  const handleAddSpecificP2PWaypoint = (stationId: string) => {
    if (p2pWaypoints.length >= 4) {
      notify('Maximum 4 intermediate stops allowed.', 'warning');
      return;
    }
    if (p2pWaypoints.includes(stationId)) {
      notify('This station is already in your route stops.', 'info');
      return;
    }
    setP2pWaypoints((prev) => [...prev, stationId]);
    notify('Charging stop added to route!', 'success');
  };

  const handleAdminAuthClick = () => {
    if (isAdmin) {
      setConfirmState({
        isOpen: true,
        title: 'Sign Out of Admin Mode?',
        message: 'You will return to read-only driver telemetry mode.',
        confirmText: 'Sign Out',
        danger: false,
        onConfirm: () => {
          void signOutAdmin();
          notify('Signed out from Admin Mode.', 'info');
        }
      });
      return;
    }
    setIsAdminLoginOpen(true);
  };

  // Search results
  const searchMatches = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return [];
    return cloudLocations
      .filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          (l.note && l.note.toLowerCase().includes(q)) ||
          (l.power && l.power.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [cloudLocations, searchQuery]);

  const handleSelectSearchResult = (loc: StationLocation) => {
    setSearchQuery(loc.name);
    setSearchFocused(false);
    applyDrawerSnap('collapsed');
    if (currentTab !== 'warehouse') switchTab('warehouse');
    setFocusTarget({ lat: loc.lat, lng: loc.lng, zoom: 15, openPopupId: loc.id, ts: Date.now() });
  };

  // Mobile sheet drag handlers
  const startSheetDrag = (clientY: number) => {
    if (window.innerWidth >= 768) return;
    sheetDragRef.current = {
      active: true,
      startY: clientY,
      startTranslateY: sheetDragRef.current.currentY || getSnapOffsets().collapsed,
      lastY: clientY,
      lastTime: performance.now(),
      velocityY: 0,
      currentY: sheetDragRef.current.currentY
    };
    setIsDraggingSheet(true);
  };

  const moveSheetDrag = (clientY: number) => {
    const d = sheetDragRef.current;
    if (!d.active) return;
    const now = performance.now();
    const dt = now - d.lastTime;
    if (dt > 0) d.velocityY = (clientY - d.lastY) / dt;
    d.lastY = clientY;
    d.lastTime = now;

    const snaps = getSnapOffsets();
    const nextY = Math.max(0, Math.min(snaps.collapsed, d.startTranslateY + (clientY - d.startY)));
    d.currentY = nextY;
    setSheetTranslateY(nextY);
  };

  const endSheetDrag = () => {
    const d = sheetDragRef.current;
    if (!d.active) return;
    d.active = false;
    const snaps = getSnapOffsets();

    if (d.velocityY < -0.35) {
      applyDrawerSnap(d.currentY > snaps.half + 20 ? 'half' : 'full');
      return;
    }
    if (d.velocityY > 0.35) {
      applyDrawerSnap(d.currentY < snaps.half - 20 ? 'half' : 'collapsed');
      return;
    }

    const distFull = Math.abs(d.currentY - snaps.full);
    const distHalf = Math.abs(d.currentY - snaps.half);
    const distCollapsed = Math.abs(d.currentY - snaps.collapsed);
    const minDist = Math.min(distFull, distHalf, distCollapsed);
    if (minDist === distFull) applyDrawerSnap('full');
    else if (minDist === distHalf) applyDrawerSnap('half');
    else applyDrawerSnap('collapsed');
  };

  const listModeLabel =
    vehicleMode === 'all'
      ? 'All Stations'
      : vehicleMode === 'truck'
        ? 'E-Truck Only'
        : 'Standard EV Only';

  return (
    <div className="bg-[#f4fbff] text-slate-800 h-[100dvh] flex flex-col overflow-hidden relative">
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      {/* Desktop Header (Bright Sky-Blue EV Telemetry Aesthetic) */}
      <header className="hidden md:flex bg-gradient-to-r from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] px-5 py-2.5 items-center justify-between gap-4 z-30 shrink-0 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo className="w-10 h-10 rounded-full object-contain bg-white p-0.5 shadow-sm ring-2 ring-white/70 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display font-extrabold text-base text-white tracking-wide truncate">
                BLUE DOT EV
              </h1>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/40 flex items-center gap-1.5 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-200 animate-pulse" />
                <span>{isDemoNetwork ? 'DEMO TELEMETRY' : 'LIVE TELEMETRY'}</span>
              </span>
              {isFromCache && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-300/25 text-white border border-amber-200/50 shrink-0">
                  CACHED
                </span>
              )}
            </div>
            <p className="text-[11px] text-sky-50/95 truncate">
              Laos Nationwide EV &amp; E-Truck Charging Network • Route &amp; SoC Planner
            </p>
          </div>
        </div>

        {/* Desktop Station Search Bar */}
        <div className="relative flex-1 max-w-xs">
          <div className="bg-white/95 rounded-xl px-3 py-1.5 flex items-center gap-2 shadow-sm border border-white/60">
            <Search className="w-4 h-4 text-[#0284c7] shrink-0" />
            <input
              type="text"
              maxLength={80}
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search BlueDot station..."
              className="w-full bg-transparent text-xs text-slate-800 placeholder-slate-400 font-medium focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchFocused(false);
                }}
                className="text-slate-400 hover:text-slate-700"
              >
                <XCircle className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {searchFocused && searchQuery.trim() && (
            <div className="hidden md:block absolute top-full left-0 right-0 mt-1.5 bg-white border border-sky-200 rounded-2xl shadow-xl max-h-64 overflow-y-auto custom-scrollbar divide-y divide-sky-100 z-[2000]">
              {searchMatches.length === 0 ? (
                <div className="px-3.5 py-3 text-xs text-slate-500 text-center">
                  No matching BlueDot stations found
                </div>
              ) : (
                searchMatches.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelectSearchResult(loc)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-sky-50 flex items-center justify-between gap-2 transition"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            loc.type === 'warehouse'
                              ? 'bg-amber-500'
                              : loc.truckReady
                                ? 'bg-[#0284c7]'
                                : 'bg-[#38bdf8]'
                          }`}
                        />
                        <span className="text-xs font-bold text-slate-800 truncate">
                          {loc.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate pl-3.5">
                        {loc.power} • {loc.connector}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-[#0284c7] border border-sky-200 shrink-0">
                      View
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleUseMyGPS()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/20 hover:bg-white/30 active:scale-95 text-white border border-white/40 backdrop-blur-sm transition"
          >
            <LocateFixed className="w-4 h-4" />
            <span>My GPS</span>
          </button>

          <button
            type="button"
            onClick={handleAdminAuthClick}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold active:scale-95 shadow-sm transition ${
              isAdmin
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white text-[#0284c7] hover:bg-sky-50'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{isAdmin ? 'Admin ON' : 'Admin'}</span>
          </button>
        </div>
      </header>

      {/* Modals */}
      <CustomCoordModal
        isOpen={isCustomCoordOpen}
        onClose={() => setIsCustomCoordOpen(false)}
        onApply={(lat, lng) => {
          const customId = `wh-custom-${Date.now()}`;
          setLocalCustomWarehouses((prev) => [
            {
              id: customId,
              type: 'warehouse',
              truckReady: true,
              name: `Custom Point (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
              lat,
              lng,
              power: '-',
              connector: '-',
              note: 'Temporary User Location'
            },
            ...prev
          ]);
          setSelectedWarehouseId(customId);
          setFocusTarget({ lat, lng, zoom: 13, ts: Date.now() });
          notify('Custom starting coordinates applied.', 'success');
        }}
      />

      <ConfirmModal
        state={confirmState}
        onClose={() => setConfirmState((prev) => ({ ...prev, isOpen: false }))}
      />

      <AdminLoginModal
        isOpen={isAdminLoginOpen}
        onClose={() => setIsAdminLoginOpen(false)}
        onLogin={async (email, password) => {
          await signInAdmin(email, password);
          switchTab('pins');
          applyDrawerSnap('half');
          notify('Signed in as Admin.', 'success');
        }}
      />

      <VehicleGarageModal
        isOpen={isGarageOpen}
        selectedVehicleId={selectedVehicleId}
        onSelect={handleSelectVehicle}
        onClose={() => setIsGarageOpen(false)}
      />

      <ReportStatusModal
        station={reportingStation}
        onClose={() => setReportingStation(null)}
        onSubmit={async (stationId, status, note) => {
          await reportStationStatus(stationId, status, note);
          notify('Station live status updated. Thank you!', 'success');
        }}
      />

      {/* Offline Status Banner */}
      {isOffline && (
        <div className="bg-amber-500 text-slate-950 text-[11px] font-bold px-3 py-1.5 flex items-center justify-center gap-2 z-30 shrink-0 shadow-xs">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline Mode — Using cached stations &amp; estimated Haversine distances</span>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* Mobile Floating Top Search Bar */}
        <div className="md:hidden fixed top-3 left-3 right-3 z-[1200] space-y-1.5">
          <div className="bg-white/95 backdrop-blur-md border border-sky-200/90 rounded-2xl shadow-lg px-2.5 py-1.5 flex items-center gap-2">
            <BrandLogo className="w-7 h-7 rounded-full object-contain shrink-0" />
            <div className="flex-1 relative min-w-0">
              <input
                type="text"
                maxLength={80}
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search BlueDot station..."
                className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 font-medium focus:outline-none pr-6"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchFocused(false);
                  }}
                  className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleUseMyGPS()}
              className="p-2 rounded-xl bg-sky-50 active:bg-sky-100 text-[#0284c7] border border-sky-200/80 shrink-0"
              title="My GPS"
            >
              <LocateFixed className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleAdminAuthClick}
              className={`px-2.5 py-2 rounded-xl text-xs font-bold shrink-0 shadow-xs ${
                isAdmin ? 'bg-amber-400 text-slate-950' : 'bg-[#0284c7] text-white'
              }`}
            >
              {isAdmin ? 'ON' : 'Admin'}
            </button>
          </div>

          {searchFocused && searchQuery.trim() && (
            <div className="bg-white/98 backdrop-blur-md border border-sky-200 rounded-2xl shadow-xl max-h-60 overflow-y-auto custom-scrollbar divide-y divide-sky-100">
              {searchMatches.length === 0 ? (
                <div className="px-3.5 py-3 text-xs text-slate-500 text-center">
                  No matching BlueDot stations found
                </div>
              ) : (
                searchMatches.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelectSearchResult(loc)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-sky-50 active:bg-sky-100 flex items-center justify-between gap-2 transition"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            loc.type === 'warehouse'
                              ? 'bg-amber-500'
                              : loc.truckReady
                                ? 'bg-[#0284c7]'
                                : 'bg-[#38bdf8]'
                          }`}
                        />
                        <span className="text-xs font-bold text-slate-800 truncate">
                          {loc.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate pl-3.5">
                        {loc.power} • {loc.connector}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-[#0284c7] border border-sky-200 shrink-0">
                      View
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Leaflet Map Canvas */}
        <MapCanvas
          visibleLocations={visibleMapLocations}
          alongStations={alongStations}
          routeGeometry={activeRouteGeometry}
          currentTab={currentTab}
          isAdmin={isAdmin}
          mapPickMode={mapPickMode}
          canAddP2PStop={p2pWaypoints.length < 4}
          hideLegendOnMobile={drawerState !== 'collapsed'}
          focusTarget={focusTarget}
          fitBoundsTrigger={fitBoundsTrigger}
          onMapClickPick={(lat, lng) => {
            setPickedCoords({ lat, lng, ts: Date.now() });
            switchTab('pins');
            applyDrawerSnap('half');
            notify(`Picked coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`, 'info');
          }}
          onMapBackgroundClick={() => {
            setSearchFocused(false);
            if (window.innerWidth < 768 && drawerState !== 'collapsed') {
              applyDrawerSnap('collapsed');
            }
          }}
          onFocusRouteFromWarehouse={(id) => void handleFocusRouteFromWarehouse(id)}
          onAddP2PWaypoint={handleAddSpecificP2PWaypoint}
          onEditPinFromPopup={(id) => {
            const target = enrichedCloudLocations.find((l) => l.id === id);
            if (target) {
              setEditingLocation(target);
              switchTab('pins');
              applyDrawerSnap('half');
            }
          }}
          onReportStatus={(station) => setReportingStation(station)}
        />

        {/* 60fps GPU-Accelerated Slide-Up Bottom Sheet (Mobile) / Left Sidebar (Desktop) */}
        <aside
          id="controlPanel"
          style={
            typeof window !== 'undefined' && window.innerWidth < 768
              ? { transform: `translate3d(0, ${sheetTranslateY}px, 0)` }
              : undefined
          }
          className={`fixed md:static bottom-0 left-0 right-0 md:w-[460px] bg-white border-t md:border-t-0 md:border-r border-sky-200/90 flex flex-col z-[1150] shrink-0 rounded-t-3xl md:rounded-none shadow-[0_-10px_30px_rgba(14,165,233,0.18)] md:shadow-none order-2 md:order-1 ${
            isDraggingSheet ? 'is-dragging' : ''
          }`}
        >
          {/* Swipeable Drag Handle Bar (Mobile Only) */}
          <div
            id="sheetDragZone"
            onTouchStart={(e) => startSheetDrag(e.touches[0].clientY)}
            onTouchMove={(e) => moveSheetDrag(e.touches[0].clientY)}
            onTouchEnd={endSheetDrag}
            onTouchCancel={endSheetDrag}
            className="md:hidden pt-2.5 pb-1.5 px-4 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing select-none shrink-0 bg-white rounded-t-3xl"
          >
            <div className="w-11 h-1.5 rounded-full bg-sky-200 mb-1.5" />
            <div className="w-full flex items-center justify-between text-[11px] text-slate-400 font-semibold">
              <span>
                {drawerState === 'collapsed'
                  ? 'Swipe up or tap a tab below'
                  : drawerState === 'half'
                    ? 'Swipe up for full list or down for map'
                    : 'Swipe down to view full map'}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (drawerState === 'collapsed') applyDrawerSnap('half');
                  else if (drawerState === 'half') applyDrawerSnap('full');
                  else applyDrawerSnap('collapsed');
                }}
                className="text-[#0284c7] font-bold flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-sky-50 active:bg-sky-100"
              >
                <span>
                  {drawerState === 'collapsed'
                    ? 'Expand'
                    : drawerState === 'half'
                      ? 'Full'
                      : 'Map'}
                </span>
                <ChevronUp
                  className={`w-3.5 h-3.5 transition-transform duration-300 ${
                    drawerState === 'full' ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Primary Function Tabs */}
          <div
            id="tabGrid"
            onTouchStart={(e) => startSheetDrag(e.touches[0].clientY)}
            onTouchMove={(e) => moveSheetDrag(e.touches[0].clientY)}
            onTouchEnd={endSheetDrag}
            onTouchCancel={endSheetDrag}
            className={`grid ${
              isAdmin ? 'grid-cols-4' : 'grid-cols-3'
            } border-b border-sky-100 bg-white text-xs font-semibold shrink-0 px-2 pt-1`}
          >
            <button
              type="button"
              onClick={() => handleMobileTabTap('warehouse')}
              className={`py-2.5 px-1 border-b-2 flex items-center justify-center gap-1.5 min-h-[44px] transition-colors ${
                currentTab === 'warehouse'
                  ? 'border-[#0ea5e9] text-[#0284c7] font-bold'
                  : 'border-transparent text-slate-600 hover:text-[#0284c7]'
              }`}
            >
              <Radar className="w-4 h-4 text-[#0ea5e9]" />
              <span>Nearest</span>
            </button>
            <button
              type="button"
              onClick={() => handleMobileTabTap('p2p')}
              className={`py-2.5 px-1 border-b-2 flex items-center justify-center gap-1.5 min-h-[44px] transition-colors ${
                currentTab === 'p2p'
                  ? 'border-[#0ea5e9] text-[#0284c7] font-bold'
                  : 'border-transparent text-slate-600 hover:text-[#0284c7]'
              }`}
            >
              <Navigation className="w-4 h-4 text-[#0ea5e9]" />
              <span>Route</span>
            </button>
            <button
              type="button"
              onClick={() => handleMobileTabTap('trip')}
              className={`py-2.5 px-1 border-b-2 flex items-center justify-center gap-1.5 min-h-[44px] transition-colors ${
                currentTab === 'trip'
                  ? 'border-[#0ea5e9] text-[#0284c7] font-bold'
                  : 'border-transparent text-slate-600 hover:text-[#0284c7]'
              }`}
            >
              <Route className="w-4 h-4 text-[#0ea5e9]" />
              <span>Multi-Stop</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleMobileTabTap('pins')}
                className={`py-2.5 px-1 border-b-2 flex items-center justify-center gap-1.5 min-h-[44px] transition-colors ${
                  currentTab === 'pins'
                    ? 'border-[#0ea5e9] text-[#0284c7] font-bold'
                    : 'border-transparent text-amber-600'
                }`}
              >
                <Settings2 className="w-4 h-4" />
                <span>Admin</span>
              </button>
            )}
          </div>

          {/* Expandable Drawer Body */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Vehicle Filter & Route Region Bar */}
            <div className="px-3.5 py-2.5 bg-white border-b border-sky-100 shrink-0 space-y-2">
              <div className="grid grid-cols-3 gap-1 bg-sky-50/90 p-1 rounded-xl border border-sky-200/70">
                <button
                  type="button"
                  onClick={() => handleVehicleModeChange('all')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-1.5 rounded-lg text-xs transition-all ${
                    vehicleMode === 'all'
                      ? 'font-bold bg-gradient-to-r from-[#38bdf8] to-[#0284c7] text-white shadow-sm'
                      : 'font-semibold text-slate-600 hover:text-[#0284c7]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">All ({allStations.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleVehicleModeChange('truck')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-1.5 rounded-lg text-xs transition-all ${
                    vehicleMode === 'truck'
                      ? 'font-bold bg-gradient-to-r from-[#38bdf8] to-[#0284c7] text-white shadow-sm'
                      : 'font-semibold text-slate-600 hover:text-[#0284c7]'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Truck ({truckCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleVehicleModeChange('standard')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-1.5 rounded-lg text-xs transition-all ${
                    vehicleMode === 'standard'
                      ? 'font-bold bg-gradient-to-r from-[#38bdf8] to-[#0284c7] text-white shadow-sm'
                      : 'font-semibold text-slate-600 hover:text-[#0284c7]'
                  }`}
                >
                  <Car className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">EV ({standardCount})</span>
                </button>
              </div>

              {/* Country / Corridor Routing Toggle */}
              <div className="flex items-center justify-between bg-sky-50/60 border border-sky-200/80 rounded-xl px-2.5 py-1.5">
                <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[#0284c7]" /> Corridor Mode
                </span>
                <div className="grid grid-cols-2 gap-1 bg-white p-0.5 rounded-lg border border-sky-200/80 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setRouteRegion('laos')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      routeRegion === 'laos'
                        ? 'bg-[#0284c7] text-white shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    🇱🇦 Laos Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setRouteRegion('cross')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      routeRegion === 'cross'
                        ? 'bg-[#0284c7] text-white shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    🇱🇦🇹🇭 Cross-Border
                  </button>
                </div>
              </div>

              {/* Multi-Network Filter Pill Strip */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pt-0.5">
                {NETWORK_OPTIONS.map((net) => {
                  const active = networkFilter === net;
                  return (
                    <button
                      key={net}
                      type="button"
                      onClick={() => setNetworkFilter(net)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 border transition-all ${
                        active
                          ? 'bg-[#0284c7] text-white border-[#0284c7] shadow-2xs'
                          : 'bg-sky-50/70 text-slate-600 border-sky-200/80 hover:bg-sky-100'
                      }`}
                    >
                      {net === 'All' ? 'All Networks' : net}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Tab Panels */}
            <div
              ref={scrollAreaRef}
              onTouchStart={(e) => {
                listPullRef.current = { startY: e.touches[0].clientY, pulling: false };
              }}
              onTouchMove={(e) => {
                if (window.innerWidth >= 768) return;
                const y = e.touches[0].clientY;
                const dy = y - listPullRef.current.startY;
                const scrollTop = scrollAreaRef.current?.scrollTop ?? 0;
                if (scrollTop <= 0 && dy > 8 && !listPullRef.current.pulling) {
                  listPullRef.current.pulling = true;
                  startSheetDrag(y);
                }
                if (listPullRef.current.pulling) moveSheetDrag(y);
              }}
              onTouchEnd={() => {
                if (listPullRef.current.pulling) {
                  listPullRef.current.pulling = false;
                  endSheetDrag();
                }
              }}
              className="flex-1 overflow-y-auto p-3.5 custom-scrollbar space-y-3 bg-[#f7fcff] overscroll-contain"
            >
              {currentTab === 'warehouse' && (
                <NearestTab
                  warehouses={warehouses}
                  selectedWarehouseId={selectedWarehouseId}
                  onSelectWarehouse={setSelectedWarehouseId}
                  onOpenCustomCoord={() => setIsCustomCoordOpen(true)}
                  listModeLabel={listModeLabel}
                  rows={nearestRows}
                  isLoadingMatrix={isLoadingMatrix}
                  onSelectStationRoute={(id) => void handleFocusRouteFromWarehouse(id)}
                  onReportStatus={(station) => setReportingStation(station)}
                />
              )}

              {currentTab === 'p2p' && (
                <RouteTab
                  selectedVehicle={selectedVehicle}
                  isCustomVehicle={isCustomVehicle}
                  simInput={simInput}
                  motorKw={motorKw}
                  onChangeSimInput={(next) => {
                    setIsCustomVehicle(true);
                    if (typeof next.motorKw === 'number') setMotorKw(next.motorKw);
                    setSimInput((prev) => ({
                      batteryKwh: next.batteryKwh ?? prev.batteryKwh,
                      rateKwhPerKm: next.rateKwhPerKm ?? prev.rateKwhPerKm,
                      loadFactor: next.loadFactor ?? prev.loadFactor,
                      startSoc: next.startSoc ?? prev.startSoc,
                      elevationGainM: next.elevationGainM ?? prev.elevationGainM ?? 0
                    }));
                  }}
                  onCycleVehicle={handleCycleVehicle}
                  onOpenGarage={() => setIsGarageOpen(true)}
                  activeLocations={activeLocations}
                  originId={p2pOriginId}
                  destId={p2pDestId}
                  waypoints={p2pWaypoints}
                  onChangeOrigin={setP2pOriginId}
                  onChangeDest={setP2pDestId}
                  onAddWaypoint={() => {
                    if (p2pWaypoints.length >= 4) return;
                    const defaultPick =
                      alongStations[0]?.station ||
                      stations[Math.min(p2pWaypoints.length + 1, stations.length - 1)] ||
                      activeLocations[0];
                    if (defaultPick) setP2pWaypoints((prev) => [...prev, defaultPick.id]);
                  }}
                  onAddSpecificWaypoint={handleAddSpecificP2PWaypoint}
                  onUpdateWaypoint={(idx, id) =>
                    setP2pWaypoints((prev) => prev.map((w, i) => (i === idx ? id : w)))
                  }
                  onRemoveWaypoint={(idx) =>
                    setP2pWaypoints((prev) => prev.filter((_, i) => i !== idx))
                  }
                  onSwapEnds={() => {
                    setP2pOriginId(p2pDestId);
                    setP2pDestId(p2pOriginId);
                    setP2pWaypoints((prev) => [...prev].reverse());
                  }}
                  routeRegion={routeRegion}
                  p2pRoute={p2pRoute}
                  batteryMetrics={p2pBatteryMetrics}
                  alongStations={alongStations}
                  onFocusStationOnMap={(st) => {
                    setFocusTarget({ lat: st.lat, lng: st.lng, zoom: 13, ts: Date.now() });
                    applyDrawerSnap('collapsed');
                  }}
                />
              )}

              {currentTab === 'trip' && (
                <MultiStopTab
                  activeLocations={activeLocations}
                  tripStops={tripStops}
                  tripRoute={tripRoute}
                  tripBattery={tripBatteryMetrics}
                  simInput={simInput}
                  selectedVehicle={selectedVehicle}
                  onAddStop={(loc) => setTripStops((prev) => [...prev, loc])}
                  onRemoveStop={(idx) =>
                    setTripStops((prev) => prev.filter((_, i) => i !== idx))
                  }
                  onMoveStop={(idx, dir) => {
                    setTripStops((prev) => {
                      const next = [...prev];
                      const target = idx + dir;
                      if (target < 0 || target >= next.length) return prev;
                      [next[idx], next[target]] = [next[target], next[idx]];
                      return next;
                    });
                  }}
                  onClearTrip={() => {
                    setTripStops([]);
                    setActiveRouteGeometry(null);
                  }}
                />
              )}

              {currentTab === 'pins' && isAdmin && (
                <AdminTab
                  cloudLocations={cloudLocations}
                  editingLocation={editingLocation}
                  pickedCoords={pickedCoords}
                  mapPickMode={mapPickMode}
                  onToggleMapPick={() => {
                    setMapPickMode((prev) => {
                      const next = !prev;
                      if (next) applyDrawerSnap('collapsed');
                      return next;
                    });
                  }}
                  onCancelEdit={() => setEditingLocation(null)}
                  onStartEdit={(loc) => {
                    setEditingLocation(loc);
                    scrollAreaRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    setFocusTarget({ lat: loc.lat, lng: loc.lng, zoom: 15, ts: Date.now() });
                  }}
                  onSaveLocation={async (loc, isEdit) => {
                    try {
                      await saveLocation(loc);
                      notify(isEdit ? 'Station updated live!' : 'New station added live!', 'success');
                    } catch (err) {
                      notify(
                        'Database write failed: ' +
                          (err instanceof Error ? err.message : 'Unknown error'),
                        'error'
                      );
                      throw err;
                    }
                  }}
                  onDeleteLocation={(loc) => {
                    setConfirmState({
                      isOpen: true,
                      title: 'Delete Station?',
                      message: `Permanently remove "${loc.name}" from the live Firebase database?`,
                      confirmText: 'Delete Station',
                      danger: true,
                      onConfirm: () => {
                        void deleteLocation(loc.id)
                          .then(() => notify('Station deleted.', 'success'))
                          .catch((err) =>
                            notify(
                              'Delete failed: ' +
                                (err instanceof Error ? err.message : 'Unknown error'),
                              'error'
                            )
                          );
                      }
                    });
                  }}
                  onQuickToggleTruckReady={async (loc) => {
                    try {
                      const updated: StationLocation = { ...loc, truckReady: !loc.truckReady };
                      await saveLocation(updated);
                      notify(
                        updated.truckReady
                          ? 'Updated to E-Truck Ready'
                          : 'Updated to Standard EV',
                        'success'
                      );
                    } catch (err) {
                      notify(
                        'Update failed: ' +
                          (err instanceof Error ? err.message : 'Unknown error'),
                        'error'
                      );
                    }
                  }}
                  onClearDatabase={() => {
                    setConfirmState({
                      isOpen: true,
                      title: 'Clear All Stations?',
                      message:
                        'This will remove all stations from Firebase and keep only the main Warehouse.',
                      confirmText: 'Clear Database',
                      danger: true,
                      onConfirm: () => {
                        void Promise.all(
                          cloudLocations
                            .filter((l) => l.id !== defaultLocations[0].id)
                            .map((l) => deleteLocation(l.id))
                        )
                          .then(() => notify('Database reset to Warehouse only.', 'success'))
                          .catch((err) =>
                            notify(
                              'Reset failed: ' +
                                (err instanceof Error ? err.message : 'Unknown error'),
                              'error'
                            )
                          );
                      }
                    });
                  }}
                  onExportJson={() => {
                    const blob = new Blob([JSON.stringify(cloudLocations, null, 2)], {
                      type: 'application/json'
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'bluedot-ev-backup.json';
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                    notify('Backup JSON downloaded.', 'success');
                  }}
                  onImportJson={(file) => {
                    if (file.size > 2 * 1024 * 1024) {
                      notify('File too large. Maximum allowed JSON size is 2 MB.', 'error');
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = async (ev) => {
                      try {
                        const parsed = JSON.parse(String(ev.target?.result || '')) as unknown;
                        if (!Array.isArray(parsed)) {
                          notify('Invalid JSON structure: expected an array of stations.', 'error');
                          return;
                        }
                        const validItems = parsed
                          .map((item, idx) =>
                            item && typeof item === 'object'
                              ? normalizeLocationRecord(
                                  String((item as Record<string, unknown>).id || `bd-${idx}`),
                                  item
                                )
                              : null
                          )
                          .filter((x): x is StationLocation => x !== null);
                        if (validItems.length === 0) {
                          notify('No valid station records found in the JSON file.', 'warning');
                          return;
                        }
                        const count = await importLocationsBulk(
                          validItems.map((v) => ({ ...v }))
                        );
                        notify(`Imported ${count} stations!`, 'success');
                      } catch (err) {
                        notify(
                          'Import failed: ' +
                            (err instanceof Error ? err.message : 'Invalid JSON format'),
                          'error'
                        );
                      }
                    };
                    reader.readAsText(file);
                  }}
                  onFillWithGPS={async () => {
                    try {
                      return await getCurrentPosition();
                    } catch {
                      notify('Unable to read GPS location. Please allow permission.', 'warning');
                      return null;
                    }
                  }}
                  onNotify={notify}
                  onFocusCoords={(lat, lng, zoom) =>
                    setFocusTarget({ lat, lng, zoom, ts: Date.now() })
                  }
                />
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
