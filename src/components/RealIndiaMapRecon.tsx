/// <reference types="google.maps" />
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APILoadingStatus,
  AdvancedMarker,
  Circle,
  Map as GoogleMap,
  Pin,
  Polygon,
  Polyline,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Map3D, MapMode, Marker3D, type Map3DRef } from '@vis.gl/react-google-maps/3d';
import { Compass, Eye, Globe, MapPin, Maximize2, Search, X } from 'lucide-react';
import {
  INDIA_OUTLINE_LATLNG,
  INDIAN_STATE_LINES_LATLNG,
  xzToLatLng,
} from '../game/indiaGeo';
import {
  DROP_ZONES,
  type DropZoneDef,
  type HudSnapshot,
  type IndiaRegionZone,
} from '../game/types';
import { useGoogleMapsConfig } from './GoogleMapsContext';
import { IndiaGeoAtlas } from './IndiaGeoAtlas';

interface RealIndiaMapReconProps {
  selectedZoneId: string;
  onSelectZoneId: (id: string) => void;
  onDeployMatch: () => void;
  compact?: boolean;
  hud?: HudSnapshot | null;
  onOpenFullMap?: () => void;
}

interface CustomPlaceTarget {
  lat: number;
  lng: number;
  label: string;
  address?: string;
}

const REGION_FILTERS: Array<{ id: 'All' | IndiaRegionZone; label: string }> = [
  { id: 'All', label: `All (${DROP_ZONES.length})` },
  { id: 'North', label: 'North' },
  { id: 'West', label: 'West' },
  { id: 'Central', label: 'Central' },
  { id: 'East', label: 'East' },
  { id: 'Northeast', label: 'Northeast' },
  { id: 'South', label: 'South' },
];

const INDIA_CENTER = { lat: 22.4, lng: 82.0 };
const INDIA_BOUNDS = {
  north: 37.1,
  south: 6.8,
  east: 97.4,
  west: 68.1,
};
const INDIA_OUTLINE_PATH = INDIA_OUTLINE_LATLNG.slice(0, -1) as Array<{
  lat: number;
  lng: number;
}>;
const STATE_BORDER_PATHS = INDIAN_STATE_LINES_LATLNG as unknown as Array<
  Array<{ lat: number; lng: number }>
>;
const HUD_ZONE_TO_METERS = 9550;

function detectWebGL2Support(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}

function isQuotaErrorMessage(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('Quota') ||
    msg.includes('429')
  );
}

function findNearestDropZone(lat: number, lng: number): DropZoneDef {
  let best = DROP_ZONES[0];
  let bestDist = Infinity;
  for (const z of DROP_ZONES) {
    const d = Math.hypot(z.lat - lat, z.lng - lng);
    if (d < bestDist) {
      bestDist = d;
      best = z;
    }
  }
  return best;
}

function MapCameraSync({
  mapId,
  targetLat,
  targetLng,
  zoomMode,
  preferTilt45,
  compact,
}: {
  mapId: string;
  targetLat: number;
  targetLng: number;
  zoomMode: 'india' | 'city' | 'houses';
  preferTilt45: boolean;
  compact?: boolean;
}) {
  const map = useMap(mapId);

  useEffect(() => {
    if (!map) return;
    if (zoomMode === 'india') {
      map.fitBounds(INDIA_BOUNDS, compact ? 4 : 10);
      map.setTilt(0);
    } else if (zoomMode === 'city') {
      map.panTo({ lat: targetLat, lng: targetLng });
      map.setZoom(preferTilt45 ? 16 : 13);
      map.setTilt(preferTilt45 ? 45 : 0);
    } else {
      map.panTo({ lat: targetLat, lng: targetLng });
      map.setZoom(18);
      map.setTilt(45);
    }
  }, [map, targetLat, targetLng, zoomMode, preferTilt45, compact]);

  return null;
}

function IndiaPlaceSearch({
  compact,
  onSelectPlace,
}: {
  compact?: boolean;
  onSelectPlace: (target: CustomPlaceTarget) => void;
}) {
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    setSuggestions([]);
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!placesLib) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }
        setLoading(true);
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          includedRegionCodes: ['in'],
          sessionToken: sessionTokenRef.current,
        });
        if (!cancelled) {
          setSuggestions(res.suggestions ?? []);
          setOpen((res.suggestions ?? []).length > 0);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) setLoading(false);
        if (isQuotaErrorMessage(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, query]);

  const handleChooseSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion,
  ) => {
    const prediction = suggestion.placePrediction;
    if (!prediction) return;
    try {
      const place = prediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location'],
      });
      if (place.location) {
        const label =
          place.displayName ||
          prediction.mainText?.text ||
          prediction.text.text ||
          'India Sector';
        onSelectPlace({
          lat: place.location.lat(),
          lng: place.location.lng(),
          label,
          address: place.formattedAddress ?? undefined,
        });
        setQuery(label);
      }
      resetSession();
    } catch (err) {
      if (isQuotaErrorMessage(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
    }
  };

  return (
    <div className={`relative ${compact ? 'w-44 sm:w-52' : 'w-full sm:w-72'}`}>
      <div className="flex items-center gap-1.5 rounded-md border border-white/15 bg-[#111622] px-2 py-1 text-xs focus-within:border-amber-400">
        <Search className="h-3.5 w-3.5 shrink-0 text-amber-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          placeholder="Search Indian city, town, colony..."
          className="w-full bg-transparent text-[11px] text-white placeholder:text-slate-400 focus:outline-none"
        />
        {loading ? (
          <span className="text-[10px] text-amber-300">...</span>
        ) : (
          query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                resetSession();
              }}
              aria-label="Clear India search"
              className="text-slate-400 hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          )
        )}
      </div>

      {open && suggestions.length > 0 && (
        <ul className="absolute right-0 left-0 z-50 mt-1 max-h-56 overflow-y-auto rounded-lg border border-amber-400/35 bg-[#0b0e14]/98 py-1 shadow-2xl">
          {suggestions.map((s, idx) => {
            const primary = s.placePrediction?.mainText?.text || s.placePrediction?.text.text;
            const secondary = s.placePrediction?.secondaryText?.text;
            return (
              <li key={s.placePrediction?.placeId || idx}>
                <button
                  type="button"
                  onClick={() => void handleChooseSuggestion(s)}
                  className="flex w-full items-start gap-2 px-2.5 py-1.5 text-left text-[11px] hover:bg-amber-500/15"
                >
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-white">{primary}</div>
                    {secondary && (
                      <div className="truncate text-[10px] text-slate-400">{secondary}</div>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function StreetViewPanel({
  zone,
  customCoords,
}: {
  zone: DropZoneDef;
  customCoords: { lat: number; lng: number; label?: string } | null;
}) {
  const panoRef = useRef<HTMLDivElement | null>(null);
  const panoInstanceRef = useRef<{
    setPano: (pano: string) => void;
    setPov: (pov: { heading: number; pitch: number }) => void;
    setVisible: (visible: boolean) => void;
  } | null>(null);
  const streetViewLib = useMapsLibrary('streetView');
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [locationLabel, setLocationLabel] = useState<string>(zone.name);

  useEffect(() => {
    if (!streetViewLib || !panoRef.current) return;

    if (!panoInstanceRef.current) {
      panoInstanceRef.current = new streetViewLib.StreetViewPanorama(panoRef.current, {
        addressControl: false,
        showRoadLabels: true,
        motionTracking: false,
        motionTrackingControl: false,
        fullscreenControl: false,
        enableCloseButton: false,
      });
    }

    const svService = new streetViewLib.StreetViewService();
    const target = customCoords
      ? { lat: customCoords.lat, lng: customCoords.lng }
      : { lat: zone.lat, lng: zone.lng };
    let cancelled = false;
    setStatus('loading');

    const loadPanorama = async (radius: number) => {
      try {
        const res = await svService.getPanorama({
          location: target,
          radius,
          preference: streetViewLib.StreetViewPreference.BEST,
          source: streetViewLib.StreetViewSource.OUTDOOR,
        });
        if (cancelled) return true;
        const panoId = res.data.location?.pano;
        if (panoId && panoInstanceRef.current) {
          panoInstanceRef.current.setPano(panoId);
          panoInstanceRef.current.setPov({
            heading: zone.streetViewHeading,
            pitch: zone.streetViewPitch,
          });
          panoInstanceRef.current.setVisible(true);
          setLocationLabel(
            res.data.location?.shortDescription ||
              res.data.location?.description ||
              customCoords?.label ||
              zone.name,
          );
          setStatus('ready');
          return true;
        }
        return false;
      } catch (err) {
        if (isQuotaErrorMessage(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        return false;
      }
    };

    (async () => {
      const ok1 = await loadPanorama(1500);
      if (!ok1 && !cancelled) {
        const ok2 = await loadPanorama(5000);
        if (!ok2 && !cancelled) {
          setStatus('unavailable');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    streetViewLib,
    zone.id,
    zone.lat,
    zone.lng,
    zone.name,
    zone.streetViewHeading,
    zone.streetViewPitch,
    customCoords,
  ]);

  return (
    <div className="relative h-full min-h-[220px] w-full overflow-hidden rounded-lg border border-white/12 bg-[#080c12]">
      <div ref={panoRef} className="h-full w-full" />

      <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2 rounded-md border border-white/15 bg-[#0b0e14]/88 px-2.5 py-1.5 text-xs text-slate-200">
        <Compass className="h-3.5 w-3.5 text-amber-400" />
        <span className="font-semibold text-white">360° Street View</span>
        <span className="text-slate-400">· {locationLabel}</span>
      </div>

      {status === 'loading' && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0b0e14]/75 text-xs text-slate-300">
          Loading 360° India Street View imagery...
        </div>
      )}

      {status === 'unavailable' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0b0e14]/90 p-4 text-center">
          <Eye className="h-6 w-6 text-amber-400" />
          <div className="mt-2 text-xs font-semibold text-white">
            No Street View Panorama Near Selected Pin
          </div>
          <p className="mt-1 max-w-xs text-[11px] text-slate-400">
            Click any Indian state pin or road on the India map to view its 360° Street View.
          </p>
        </div>
      )}
    </div>
  );
}

export function RealIndiaMapRecon({
  selectedZoneId,
  onSelectZoneId,
  onDeployMatch,
  compact = false,
  hud = null,
  onOpenFullMap,
}: RealIndiaMapReconProps) {
  const { apiKey, keyChecked, apiStatus, quotaExceeded } = useGoogleMapsConfig();
  const [mapType, setMapType] = useState<'hybrid' | 'terrain' | 'roadmap' | '3d'>('hybrid');
  const [zoomMode, setZoomMode] = useState<'india' | 'city' | 'houses'>('india');
  const [regionFilter, setRegionFilter] = useState<'All' | IndiaRegionZone>('All');
  const [showStreetView, setShowStreetView] = useState<boolean>(false);
  const [customTarget, setCustomTarget] = useState<CustomPlaceTarget | null>(null);
  const [map3dFailed, setMap3dFailed] = useState(false);
  const map3dRef = useRef<Map3DRef | null>(null);
  const hasWebGL2 = useMemo(() => detectWebGL2Support(), []);

  const showFallbackAtlas =
    !apiKey ||
    quotaExceeded ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;

  const canRenderMap3D = !showFallbackAtlas && hasWebGL2 && !map3dFailed;

  const activeZone = DROP_ZONES.find((z) => z.id === selectedZoneId) ?? DROP_ZONES[0];
  const visibleZones =
    regionFilter === 'All'
      ? DROP_ZONES
      : DROP_ZONES.filter((z) => z.regionZone === regionFilter);

  const focusLat = customTarget?.lat ?? activeZone.lat;
  const focusLng = customTarget?.lng ?? activeZone.lng;
  const focusLabel = customTarget?.label ?? activeZone.stateName;

  const liveOverlay = useMemo(() => {
    if (!hud) return null;
    const playerCoords = xzToLatLng(hud.playerX, hud.playerZ);
    const zoneCenter = xzToLatLng(hud.zoneCenterX, hud.zoneCenterZ);
    const nextZoneCenter = xzToLatLng(hud.nextZoneX, hud.nextZoneZ);
    const fX = Math.sin(hud.playerYaw);
    const fZ = Math.cos(hud.playerYaw);
    const planePath =
      hud.phase === 'plane'
        ? [
            xzToLatLng(hud.playerX - fX * 140, hud.playerZ - fZ * 140),
            xzToLatLng(hud.playerX + fX * 220, hud.playerZ + fZ * 220),
          ]
        : null;
    return {
      playerCoords,
      zoneCenter,
      zoneRadiusM: Math.max(2000, hud.zoneRadius * HUD_ZONE_TO_METERS),
      nextZoneCenter,
      nextZoneRadiusM: Math.max(1500, hud.nextZoneRadius * HUD_ZONE_TO_METERS),
      planePath,
      headingDeg: Math.round((-hud.playerYaw * 180) / Math.PI + 180),
    };
  }, [hud]);

  const handleSelectCity = (id: string) => {
    setCustomTarget(null);
    onSelectZoneId(id);
  };

  const handleSearchPlaceSelect = (place: CustomPlaceTarget) => {
    const nearest = findNearestDropZone(place.lat, place.lng);
    setCustomTarget(place);
    onSelectZoneId(nearest.id);
    setZoomMode('houses');
    if (!compact) setShowStreetView(true);
  };

  // Sync Photorealistic 3D Earth Camera when state, search pin, or zoom mode changes
  useEffect(() => {
    if (mapType !== '3d' || !canRenderMap3D || !map3dRef.current) return;
    const range = zoomMode === 'houses' ? 480 : zoomMode === 'city' ? 2800 : 1950000;
    const tilt = zoomMode === 'india' ? 18 : 65;
    map3dRef.current.flyCameraTo({
      endCamera: {
        center: {
          lat: zoomMode === 'india' ? INDIA_CENTER.lat : focusLat,
          lng: zoomMode === 'india' ? INDIA_CENTER.lng : focusLng,
          altitude: 0,
        },
        range,
        tilt,
        heading: zoomMode === 'india' ? 0 : 18,
      },
      durationMillis: 1100,
    });
  }, [mapType, canRenderMap3D, focusLat, focusLng, zoomMode]);

  if (!keyChecked) {
    return (
      <div className="flex h-full min-h-[220px] w-full items-center justify-center rounded-xl border border-white/12 bg-[#0b0e14]/92 text-xs text-slate-300">
        Loading Real India Map...
      </div>
    );
  }

  const googleMapId = compact ? 'lobby-india-map' : 'full-india-map';

  return (
    <div className="flex h-full w-full flex-col gap-2 rounded-xl border border-white/12 bg-[#0b0e14]/94 p-2.5 sm:p-3">
      {/* Recon Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-display font-bold tracking-wide text-amber-400">
            {compact ? 'REAL INDIA MAP · ALL STATES' : 'REAL INDIA MAP (ALL 28 STATES + UTs)'}
          </span>
          {!compact && (
            <span className="text-slate-400">
              · {focusLabel} ({focusLat.toFixed(3)}°N, {focusLng.toFixed(3)}°E)
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {!showFallbackAtlas && (
            <IndiaPlaceSearch compact={compact} onSelectPlace={handleSearchPlaceSelect} />
          )}

          {/* Direct India | City | Houses Zoom Pills */}
          <div className="flex items-center rounded border border-white/15 bg-white/5 p-0.5">
            {(
              [
                { id: 'india', label: 'India' },
                { id: 'city', label: 'City' },
                { id: 'houses', label: 'Houses' },
              ] as const
            ).map((zm) => (
              <button
                key={zm.id}
                onClick={() => setZoomMode(zm.id)}
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  zoomMode === zm.id
                    ? 'bg-sky-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {zm.label}
              </button>
            ))}
          </div>

          {!compact && !showFallbackAtlas && (
            <button
              onClick={() => setShowStreetView((v) => !v)}
              className={`flex items-center gap-1 rounded border px-2 py-1 font-medium whitespace-nowrap shrink-0 ${
                showStreetView
                  ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                  : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <Eye className="h-3 w-3" />
              {showStreetView ? 'Hide 360°' : '360° View'}
            </button>
          )}

          <div className="flex items-center rounded border border-white/15 bg-white/5 p-0.5">
            {(
              [
                { id: 'hybrid', label: 'Satellite' },
                { id: '3d', label: '3D Map' },
                { id: 'roadmap', label: 'States' },
                { id: 'terrain', label: 'Terrain' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                onClick={() => {
                  if (mode.id === '3d') {
                    setMap3dFailed(false);
                    if (zoomMode === 'india' && compact) {
                      setZoomMode('city');
                    }
                  }
                  setMapType(mode.id);
                }}
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mapType === mode.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {compact && onOpenFullMap ? (
            <button
              onClick={onOpenFullMap}
              className="flex items-center gap-1 rounded bg-amber-500 px-2.5 py-1 font-bold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <Maximize2 className="h-3 w-3" />
              Full Map
            </button>
          ) : (
            <button
              onClick={onDeployMatch}
              className="rounded bg-amber-500 px-3 py-1 font-bold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              {hud ? 'Back to Match' : `Drop ${activeZone.stateName}`}
            </button>
          )}
        </div>
      </div>

      {/* Region Filters (Full View) */}
      {!compact && (
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 text-[10px]">
          {REGION_FILTERS.map((rf) => {
            const active = regionFilter === rf.id;
            return (
              <button
                key={rf.id}
                onClick={() => setRegionFilter(rf.id)}
                className={`rounded border px-2 py-0.5 font-bold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-sky-400 bg-sky-500/25 text-sky-200'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {rf.label}
              </button>
            );
          })}
        </div>
      )}

      {/* All 31 Indian States Selector Strip */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5 text-[10px]">
        {visibleZones.map((z) => {
          const active = z.id === activeZone.id && !customTarget;
          return (
            <button
              key={z.id}
              onClick={() => {
                handleSelectCity(z.id);
                if (!compact) setZoomMode('city');
              }}
              className={`rounded border px-2 py-0.5 font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-amber-400 bg-amber-500 text-slate-950'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className={active ? 'font-black' : 'text-amber-400'}>{z.stateCode}</span>{' '}
              <span>{z.stateName}</span>
            </button>
          );
        })}
      </div>

      {/* Real Google Map (with India Perimeter + State Borders + 3D Earth) or Geo-Atlas Fallback */}
      <div
        className={`grid flex-1 gap-3 min-h-0 ${
          compact || !showStreetView || showFallbackAtlas
            ? 'grid-cols-1 grid-rows-[1fr]'
            : 'grid-cols-1 md:grid-cols-2'
        }`}
      >
        <div className="relative h-full min-h-[200px] w-full overflow-hidden rounded-lg border border-white/12">
          {showFallbackAtlas ? (
            <IndiaGeoAtlas
              activeZone={activeZone}
              visibleZones={visibleZones}
              zoomMode={zoomMode}
              mapStyle={mapType}
              compact={compact}
              hud={hud}
              onSelectZone={(id) => {
                handleSelectCity(id);
                if (!compact) setZoomMode('city');
              }}
            />
          ) : mapType === '3d' && canRenderMap3D ? (
            <Map3D
              ref={map3dRef}
              id={compact ? 'lobby-india-map-3d' : 'recon-india-map-3d'}
              mode={MapMode.HYBRID}
              defaultCenter={{
                lat: zoomMode === 'india' ? INDIA_CENTER.lat : focusLat,
                lng: zoomMode === 'india' ? INDIA_CENTER.lng : focusLng,
                altitude: 0,
              }}
              defaultRange={zoomMode === 'houses' ? 480 : zoomMode === 'city' ? 2800 : 1950000}
              defaultTilt={zoomMode === 'india' ? 18 : 65}
              defaultHeading={zoomMode === 'india' ? 0 : 18}
              gestureHandling="GREEDY"
              onError={() => setMap3dFailed(true)}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              {DROP_ZONES.map((z) => {
                const isSelected = z.id === activeZone.id && !customTarget;
                return (
                  <Marker3D
                    key={z.id}
                    position={{ lat: z.lat, lng: z.lng, altitude: 60 }}
                    label={z.stateName}
                    onClick={() => {
                      handleSelectCity(z.id);
                      setZoomMode('houses');
                    }}
                  >
                    <Pin
                      background={isSelected ? '#f59e0b' : '#0f172a'}
                      borderColor={isSelected ? '#ffffff' : '#f59e0b'}
                      glyphColor={isSelected ? '#0f172a' : '#f59e0b'}
                    />
                  </Marker3D>
                );
              })}

              {customTarget && (
                <Marker3D
                  position={{ lat: customTarget.lat, lng: customTarget.lng, altitude: 50 }}
                  label={customTarget.label}
                >
                  <Pin background="#38bdf8" borderColor="#ffffff" glyphColor="#0f172a" />
                </Marker3D>
              )}

              {liveOverlay && (
                <Marker3D
                  position={{
                    lat: liveOverlay.playerCoords.lat,
                    lng: liveOverlay.playerCoords.lng,
                    altitude: 80,
                  }}
                  label="YOU"
                >
                  <Pin background="#f97316" borderColor="#ffffff" glyphColor="#ffffff" />
                </Marker3D>
              )}
            </Map3D>
          ) : (
            <GoogleMap
              id={googleMapId}
              mapId="DEMO_MAP_ID"
              mapTypeId={mapType === '3d' ? 'hybrid' : mapType}
              defaultCenter={INDIA_CENTER}
              defaultZoom={compact ? 4 : 5}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              fullscreenControl={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
              onClick={(ev) => {
                if (ev.detail?.latLng) {
                  const lat = ev.detail.latLng.lat;
                  const lng = ev.detail.latLng.lng;
                  const nearest = findNearestDropZone(lat, lng);
                  setCustomTarget({ lat, lng, label: `Near ${nearest.stateName}` });
                  onSelectZoneId(nearest.id);
                  if (!compact) setShowStreetView(true);
                }
              }}
            >
              <MapCameraSync
                mapId={googleMapId}
                targetLat={focusLat}
                targetLng={focusLng}
                zoomMode={zoomMode}
                preferTilt45={mapType === '3d'}
                compact={compact}
              />

              {/* Real India Geographic National Perimeter */}
              <Polygon
                paths={INDIA_OUTLINE_PATH}
                strokeColor="#f59e0b"
                strokeOpacity={0.95}
                strokeWeight={compact ? 2.1 : 2.8}
                fillColor="#f59e0b"
                fillOpacity={0.04}
                clickable={false}
              />

              {/* All Internal Indian State & UT Borders */}
              {STATE_BORDER_PATHS.map((line, idx) => (
                <Polyline
                  key={idx}
                  path={line}
                  strokeColor="#fde68a"
                  strokeOpacity={0.72}
                  strokeWeight={compact ? 1 : 1.4}
                  clickable={false}
                />
              ))}

              {/* Live Match Safe Zone, Next Zone & Plane Path when opened via [M] */}
              {liveOverlay && (
                <>
                  <Circle
                    center={liveOverlay.nextZoneCenter}
                    radius={liveOverlay.nextZoneRadiusM}
                    strokeColor="#f8fafc"
                    strokeOpacity={0.8}
                    strokeWeight={1.8}
                    fillOpacity={0}
                    clickable={false}
                  />
                  <Circle
                    center={liveOverlay.zoneCenter}
                    radius={liveOverlay.zoneRadiusM}
                    strokeColor="#38bdf8"
                    strokeOpacity={0.95}
                    strokeWeight={2.4}
                    fillColor="#38bdf8"
                    fillOpacity={0.09}
                    clickable={false}
                  />
                  {liveOverlay.planePath && (
                    <Polyline
                      path={liveOverlay.planePath}
                      strokeColor="#fbbf24"
                      strokeOpacity={0.95}
                      strokeWeight={2.8}
                      clickable={false}
                    />
                  )}
                </>
              )}

              {/* Active Drop Zone / Search Tactical Perimeter */}
              <Circle
                center={{ lat: focusLat, lng: focusLng }}
                radius={zoomMode === 'india' ? 85000 : zoomMode === 'city' ? 2200 : 180}
                strokeColor="#38bdf8"
                strokeOpacity={0.9}
                strokeWeight={2}
                fillColor="#38bdf8"
                fillOpacity={0.12}
              />

              {/* Custom India Search / Clicked Location Marker */}
              {customTarget && (
                <AdvancedMarker position={{ lat: customTarget.lat, lng: customTarget.lng }} zIndex={80}>
                  <Pin background="#38bdf8" borderColor="#ffffff" glyphColor="#0f172a" />
                </AdvancedMarker>
              )}

              {/* Live Player GPS Marker */}
              {liveOverlay && (
                <AdvancedMarker position={liveOverlay.playerCoords} zIndex={95}>
                  <div
                    className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-orange-500 shadow-lg"
                    style={{ transform: `rotate(${liveOverlay.headingDeg}deg)` }}
                  >
                    <div className="h-0 w-0 border-x-[3.5px] border-b-[7px] border-x-transparent border-b-white" />
                  </div>
                </AdvancedMarker>
              )}

              {/* All 31 Indian States & UTs Advanced Markers */}
              {DROP_ZONES.map((z) => {
                const isSelected = z.id === activeZone.id && !customTarget;
                const inFilter = regionFilter === 'All' || z.regionZone === regionFilter;
                const showLabelChip =
                  isSelected ||
                  (!compact && (zoomMode !== 'india' || regionFilter !== 'All') && inFilter);
                return (
                  <AdvancedMarker
                    key={z.id}
                    position={{ lat: z.lat, lng: z.lng }}
                    zIndex={isSelected ? 50 : inFilter ? 10 : 1}
                    onClick={() => {
                      handleSelectCity(z.id);
                      if (!compact) setZoomMode('houses');
                    }}
                  >
                    {showLabelChip ? (
                      <div
                        title={`${z.stateName} — ${z.cityState}`}
                        className={`flex items-center gap-0.5 rounded border font-bold shadow-md transition-transform ${
                          isSelected
                            ? 'scale-105 border-white bg-amber-500 px-1.5 py-0.5 text-[10px] text-slate-950'
                            : 'border-amber-400/80 bg-[#0b0e14]/90 px-1.5 py-0.5 text-[9px] text-white hover:border-amber-300'
                        }`}
                      >
                        <MapPin className="h-2.5 w-2.5 shrink-0" />
                        <span className="whitespace-nowrap">{z.stateName}</span>
                      </div>
                    ) : (
                      <div
                        title={`${z.stateName} (${z.stateCode}) — ${z.cityState}`}
                        className={`h-2.5 w-2.5 rounded-full border shadow-sm transition-transform hover:scale-150 ${
                          inFilter
                            ? 'border-white bg-amber-400'
                            : 'border-white/40 bg-slate-500/70'
                        }`}
                      />
                    )}
                  </AdvancedMarker>
                );
              })}
            </GoogleMap>
          )}

          <div className="pointer-events-none absolute bottom-2 left-2 rounded border border-white/15 bg-[#0b0e14]/88 px-2 py-0.5 text-[10px] text-slate-300">
            {compact
              ? `Drop: ${focusLabel} (${activeZone.cityState})`
              : mapType === '3d' && canRenderMap3D
                ? '3D Earth: Drag to orbit & tilt real Indian buildings · Click Houses to zoom in'
                : 'Search any Indian city/village, click Houses for 45° view, or click roads for 360°'}
          </div>
        </div>

        {!compact && showStreetView && !showFallbackAtlas && (
          <div className="h-[230px] md:h-full w-full min-h-0">
            <StreetViewPanel zone={activeZone} customCoords={customTarget} />
          </div>
        )}
      </div>
    </div>
  );
}
