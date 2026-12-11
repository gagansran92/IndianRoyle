import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  Circle,
  Map as GoogleMap,
  Polygon,
  Polyline,
  useMap,
} from '@vis.gl/react-google-maps';
import { Crosshair, Maximize2 } from 'lucide-react';
import {
  INDIA_OUTLINE_LATLNG,
  INDIAN_STATE_LINES_LATLNG,
  xzToLatLng,
} from '../game/indiaGeo';
import type { HudSnapshot } from '../game/types';

interface LiveSatelliteMinimapProps {
  hud: HudSnapshot;
  onClick?: () => void;
}

const MINIMAP_GAME_TO_METERS = 9550;
const INDIA_CENTER = { lat: 22.4, lng: 82.0 };
const INDIA_OUTLINE_PATH = INDIA_OUTLINE_LATLNG.slice(0, -1) as Array<{
  lat: number;
  lng: number;
}>;
const STATE_BORDER_PATHS = INDIAN_STATE_LINES_LATLNG as unknown as Array<
  Array<{ lat: number; lng: number }>
>;

function SatelliteCameraTracker({
  lat,
  lng,
  zoom,
}: {
  lat: number;
  lng: number;
  zoom: number;
}) {
  const map = useMap('hud-satellite-minimap');
  const lastUpdateRef = useRef<{ lat: number; lng: number; zoom: number; ts: number }>({
    lat: 0,
    lng: 0,
    zoom: 0,
    ts: 0,
  });

  useEffect(() => {
    if (!map) return;
    const now = performance.now();
    const prev = lastUpdateRef.current;
    const moved = Math.hypot(lat - prev.lat, lng - prev.lng);
    if (prev.ts === 0 || zoom !== prev.zoom || (moved > 0.0025 && now - prev.ts > 350)) {
      lastUpdateRef.current = { lat, lng, zoom, ts: now };
      map.panTo({ lat, lng });
      if (map.getZoom() !== zoom) {
        map.setZoom(zoom);
      }
    }
  }, [map, lat, lng, zoom]);

  return null;
}

export function LiveSatelliteMinimap({ hud, onClick }: LiveSatelliteMinimapProps) {
  const [showFullIndia, setShowFullIndia] = useState(false);

  const playerCoords = useMemo(
    () => xzToLatLng(hud.playerX, hud.playerZ),
    [hud.playerX, hud.playerZ],
  );
  const zoneCenter = useMemo(
    () => xzToLatLng(hud.zoneCenterX, hud.zoneCenterZ),
    [hud.zoneCenterX, hud.zoneCenterZ],
  );
  const nextZoneCenter = useMemo(
    () => xzToLatLng(hud.nextZoneX, hud.nextZoneZ),
    [hud.nextZoneX, hud.nextZoneZ],
  );
  const planePath = useMemo(() => {
    if (hud.phase !== 'plane') return null;
    const fX = Math.sin(hud.playerYaw);
    const fZ = Math.cos(hud.playerYaw);
    return [
      xzToLatLng(hud.playerX - fX * 140, hud.playerZ - fZ * 140),
      xzToLatLng(hud.playerX + fX * 220, hud.playerZ + fZ * 220),
    ];
  }, [hud.phase, hud.playerX, hud.playerZ, hud.playerYaw]);

  const targetZoom =
    showFullIndia || hud.phase === 'plane'
      ? 4
      : hud.phase === 'parachute'
        ? 7
        : 9;
  const trackLat = targetZoom <= 4 ? INDIA_CENTER.lat : playerCoords.lat;
  const trackLng = targetZoom <= 4 ? INDIA_CENTER.lng : playerCoords.lng;
  const headingDeg = Math.round((-hud.playerYaw * 180) / Math.PI + 180);

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) onClick();
      }}
      className="relative h-[164px] w-[192px] overflow-hidden rounded-lg border border-amber-400/45 bg-[#07273b] shadow-lg cursor-pointer hover:border-amber-300"
    >
      <GoogleMap
        id="hud-satellite-minimap"
        mapId="DEMO_MAP_ID"
        mapTypeId="hybrid"
        defaultCenter={INDIA_CENTER}
        defaultZoom={targetZoom}
        disableDefaultUI
        gestureHandling="none"
        clickableIcons={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        <SatelliteCameraTracker lat={trackLat} lng={trackLng} zoom={targetZoom} />

        {/* Real India Perimeter & State Borders */}
        <Polygon
          paths={INDIA_OUTLINE_PATH}
          strokeColor="#f59e0b"
          strokeOpacity={0.95}
          strokeWeight={1.8}
          fillColor="#f59e0b"
          fillOpacity={0.04}
          clickable={false}
        />
        {STATE_BORDER_PATHS.map((line, idx) => (
          <Polyline
            key={idx}
            path={line}
            strokeColor="#fde68a"
            strokeOpacity={0.62}
            strokeWeight={0.9}
            clickable={false}
          />
        ))}

        {/* Next Safe Zone */}
        <Circle
          center={nextZoneCenter}
          radius={Math.max(1200, hud.nextZoneRadius * MINIMAP_GAME_TO_METERS)}
          strokeColor="#f8fafc"
          strokeOpacity={0.75}
          strokeWeight={1.4}
          fillOpacity={0}
          clickable={false}
        />

        {/* Current Blue Safe Zone */}
        <Circle
          center={zoneCenter}
          radius={Math.max(1500, hud.zoneRadius * MINIMAP_GAME_TO_METERS)}
          strokeColor="#38bdf8"
          strokeOpacity={0.92}
          strokeWeight={2}
          fillColor="#38bdf8"
          fillOpacity={0.08}
          clickable={false}
        />

        {/* Plane Flight Path */}
        {planePath && (
          <Polyline
            path={planePath}
            strokeColor="#fbbf24"
            strokeOpacity={0.95}
            strokeWeight={2.2}
            clickable={false}
          />
        )}

        <AdvancedMarker position={playerCoords}>
          <div
            className="flex h-4 w-4 items-center justify-center rounded-full border border-white bg-orange-500 shadow"
            style={{ transform: `rotate(${headingDeg}deg)` }}
          >
            <div className="h-0 w-0 border-x-[3px] border-b-[6px] border-x-transparent border-b-white" />
          </div>
        </AdvancedMarker>
      </GoogleMap>

      {/* Icon-only Zoom Toggle (India-wide vs Sector) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setShowFullIndia((prev) => !prev);
        }}
        className={`absolute top-1.5 right-1.5 z-10 rounded border p-1 transition-colors ${
          showFullIndia
            ? 'border-amber-300 bg-amber-500 text-slate-950'
            : 'border-white/20 bg-[#0b0e14]/82 text-amber-300 hover:bg-amber-500/25'
        }`}
      >
        {showFullIndia ? (
          <Crosshair className="h-3 w-3" />
        ) : (
          <Maximize2 className="h-3 w-3" />
        )}
      </button>
    </div>
  );
}
