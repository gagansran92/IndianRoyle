import { useEffect, useRef } from 'react';
import {
  ANDAMAN_ISLANDS_XZ,
  BRAHMAPUTRA_RIVER_XZ,
  DECCAN_PLATEAU_XZ,
  GANGA_RIVER_XZ,
  GODAVARI_RIVER_XZ,
  HIMALAYA_RIDGE_XZ,
  INDIAN_REGIONS,
  INDIAN_STATE_LINES_XZ,
  INDIA_OUTLINE_XZ,
  KAVERI_RIVER_XZ,
  KRISHNA_RIVER_XZ,
  LAKSHADWEEP_ISLANDS_XZ,
  NARMADA_RIVER_XZ,
  NORTHEAST_FOREST_XZ,
  SRI_LANKA_XZ,
  THAR_DESERT_XZ,
  WESTERN_GHATS_XZ,
  YAMUNA_RIVER_XZ,
  latLngToXZ,
  xzToLatLng,
} from '../game/indiaGeo';
import {
  DROP_ZONES,
  HIGHWAY_CONNECTIONS,
  type DropZoneDef,
  type HudSnapshot,
} from '../game/types';

interface IndiaGeoAtlasProps {
  activeZone: DropZoneDef;
  visibleZones: DropZoneDef[];
  zoomMode: 'india' | 'city' | 'houses';
  mapStyle: 'hybrid' | 'terrain' | 'roadmap' | '3d';
  compact?: boolean;
  hud?: HudSnapshot | null;
  onSelectZone: (zoneId: string) => void;
}

export function IndiaGeoAtlas({
  activeZone,
  visibleZones,
  zoomMode,
  mapStyle,
  compact = false,
  hud = null,
  onSelectZone,
}: IndiaGeoAtlasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const render = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(180, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Compute camera center & scale in [-190..190] India XZ coordinates
      const focusCoords =
        zoomMode === 'india'
          ? latLngToXZ(22.2, 82.2)
          : ([activeZone.x, activeZone.z] as const);
      const spanXZ = zoomMode === 'houses' ? 42 : zoomMode === 'city' ? 95 : 375;
      const pxScale = Math.min(w, h) / spanXZ;
      const cx = w / 2;
      const cy = h / 2;
      const toX = (x: number) => cx + (x - focusCoords[0]) * pxScale;
      const toY = (z: number) => cy + (z - focusCoords[1]) * pxScale;

      // Arabian Sea, Indian Ocean & Bay of Bengal
      const seaGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(w, h) * 0.72);
      if (mapStyle === 'roadmap') {
        seaGrad.addColorStop(0, '#0f3654');
        seaGrad.addColorStop(1, '#081e33');
      } else {
        seaGrad.addColorStop(0, '#0c4e6e');
        seaGrad.addColorStop(1, '#062033');
      }
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle latitude/longitude graticule grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = -160; gx <= 160; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(toX(gx), 0);
        ctx.lineTo(toX(gx), h);
        ctx.stroke();
      }
      for (let gz = -160; gz <= 160; gz += 40) {
        ctx.beginPath();
        ctx.moveTo(0, toY(gz));
        ctx.lineTo(w, toY(gz));
        ctx.stroke();
      }

      // Sri Lanka & Indian Islands
      ctx.fillStyle = mapStyle === 'roadmap' ? '#334155' : '#3a563b';
      ctx.strokeStyle = 'rgba(212, 163, 106, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      SRI_LANKA_XZ.forEach(([sx, sz], idx) =>
        idx === 0 ? ctx.moveTo(toX(sx), toY(sz)) : ctx.lineTo(toX(sx), toY(sz)),
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (const [ax, az, ar] of [...ANDAMAN_ISLANDS_XZ, ...LAKSHADWEEP_ISLANDS_XZ]) {
        ctx.beginPath();
        ctx.arc(toX(ax), toY(az), Math.max(1.8, ar * pxScale * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }

      // Coastal glow
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      INDIA_OUTLINE_XZ.forEach(([ix, iz], idx) =>
        idx === 0 ? ctx.moveTo(toX(ix), toY(iz)) : ctx.lineTo(toX(ix), toY(iz)),
      );
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // India Landmass Clip + Multi-Biome Fill
      ctx.save();
      ctx.beginPath();
      INDIA_OUTLINE_XZ.forEach(([ix, iz], idx) =>
        idx === 0 ? ctx.moveTo(toX(ix), toY(iz)) : ctx.lineTo(toX(ix), toY(iz)),
      );
      ctx.closePath();
      ctx.clip();

      if (mapStyle === 'roadmap') {
        const roadLand = ctx.createLinearGradient(0, toY(-170), 0, toY(170));
        roadLand.addColorStop(0, '#1e293b');
        roadLand.addColorStop(0.5, '#172536');
        roadLand.addColorStop(1, '#1e293b');
        ctx.fillStyle = roadLand;
        ctx.fillRect(0, 0, w, h);
      } else {
        const landGrad = ctx.createLinearGradient(0, toY(-175), 0, toY(170));
        landGrad.addColorStop(0, '#94a3b8');
        landGrad.addColorStop(0.24, '#4e773c');
        landGrad.addColorStop(0.55, '#627341');
        landGrad.addColorStop(0.88, '#4e6839');
        ctx.fillStyle = landGrad;
        ctx.fillRect(0, 0, w, h);

        const fillBiome = (pts: ReadonlyArray<readonly [number, number]>, color: string) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          pts.forEach(([bx, bz], idx) =>
            idx === 0 ? ctx.moveTo(toX(bx), toY(bz)) : ctx.lineTo(toX(bx), toY(bz)),
          );
          ctx.closePath();
          ctx.fill();
        };
        fillBiome(THAR_DESERT_XZ, 'rgba(217, 169, 98, 0.72)');
        fillBiome(DECCAN_PLATEAU_XZ, 'rgba(138, 111, 70, 0.56)');
        fillBiome(NORTHEAST_FOREST_XZ, 'rgba(42, 98, 52, 0.68)');
        fillBiome(HIMALAYA_RIDGE_XZ, 'rgba(226, 232, 240, 0.85)');

        ctx.strokeStyle = 'rgba(45, 74, 34, 0.65)';
        ctx.lineWidth = Math.max(3, pxScale * 3.5);
        ctx.lineCap = 'round';
        ctx.beginPath();
        WESTERN_GHATS_XZ.forEach(([gx, gz], idx) =>
          idx === 0 ? ctx.moveTo(toX(gx), toY(gz)) : ctx.lineTo(toX(gx), toY(gz)),
        );
        ctx.stroke();
      }

      // Internal State Borders
      ctx.save();
      ctx.strokeStyle =
        mapStyle === 'roadmap' ? 'rgba(251, 191, 36, 0.68)' : 'rgba(255, 251, 235, 0.68)';
      ctx.lineWidth = compact ? 1.1 : 1.4;
      ctx.setLineDash(mapStyle === 'roadmap' ? [] : [4, 3]);
      for (const line of INDIAN_STATE_LINES_XZ) {
        ctx.beginPath();
        line.forEach(([bx, bz], idx) =>
          idx === 0 ? ctx.moveTo(toX(bx), toY(bz)) : ctx.lineTo(toX(bx), toY(bz)),
        );
        ctx.stroke();
      }
      ctx.restore();

      // Rivers
      const drawRiver = (pts: ReadonlyArray<readonly [number, number]>, lw: number) => {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        pts.forEach(([rx, rz], idx) =>
          idx === 0 ? ctx.moveTo(toX(rx), toY(rz)) : ctx.lineTo(toX(rx), toY(rz)),
        );
        ctx.stroke();
      };
      drawRiver(GANGA_RIVER_XZ, compact ? 1.4 : 2.1);
      drawRiver(YAMUNA_RIVER_XZ, compact ? 1.0 : 1.5);
      drawRiver(BRAHMAPUTRA_RIVER_XZ, compact ? 1.2 : 1.8);
      drawRiver(GODAVARI_RIVER_XZ, compact ? 1.0 : 1.5);
      drawRiver(NARMADA_RIVER_XZ, compact ? 1.0 : 1.4);
      drawRiver(KRISHNA_RIVER_XZ, compact ? 1.0 : 1.4);
      drawRiver(KAVERI_RIVER_XZ, compact ? 0.9 : 1.2);

      // State Names
      ctx.fillStyle = 'rgba(255, 251, 235, 0.72)';
      ctx.font = compact ? 'bold 7px sans-serif' : 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      for (const reg of INDIAN_REGIONS) {
        ctx.fillText(compact && zoomMode === 'india' ? reg.code : reg.name, toX(reg.x), toY(reg.z));
      }
      ctx.textAlign = 'left';
      ctx.restore();

      // National Highway Lines
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
      ctx.lineWidth = 1.2;
      for (const [idA, idB] of HIGHWAY_CONNECTIONS) {
        const a = DROP_ZONES.find((d) => d.id === idA);
        const b = DROP_ZONES.find((d) => d.id === idB);
        if (!a || !b) continue;
        ctx.beginPath();
        ctx.moveTo(toX(a.x), toY(a.z));
        ctx.lineTo(toX(b.x), toY(b.z));
        ctx.stroke();
      }

      // India National Perimeter Border
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = compact ? 2 : 2.6;
      ctx.beginPath();
      INDIA_OUTLINE_XZ.forEach(([ix, iz], idx) =>
        idx === 0 ? ctx.moveTo(toX(ix), toY(iz)) : ctx.lineTo(toX(ix), toY(iz)),
      );
      ctx.closePath();
      ctx.stroke();

      // Active Match Overlay (Safe Zone, Next Safe Zone, Player GPS)
      if (hud) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(toX(hud.nextZoneX), toY(hud.nextZoneZ), hud.nextZoneRadius * pxScale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(toX(hud.zoneCenterX), toY(hud.zoneCenterZ), hud.zoneRadius * pxScale, 0, Math.PI * 2);
        ctx.stroke();

        const px = toX(hud.playerX);
        const py = toY(hud.playerZ);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-hud.playerYaw + Math.PI);
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(6, 6);
        ctx.lineTo(0, 3);
        ctx.lineTo(-6, 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }

      // State & City Drop Zone Pins
      const visibleIds = new Set(visibleZones.map((z) => z.id));
      for (const z of DROP_ZONES) {
        const zx = toX(z.x);
        const zy = toY(z.z);
        const isSel = z.id === activeZone.id;
        const inFilter = visibleIds.has(z.id);
        ctx.fillStyle = isSel ? '#f59e0b' : inFilter ? '#fbbf24' : '#64748b';
        ctx.beginPath();
        ctx.arc(zx, zy, isSel ? 6 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = isSel ? 2 : 1;
        ctx.stroke();

        if (isSel || (!compact && inFilter && zoomMode !== 'india')) {
          ctx.font = 'bold 10px sans-serif';
          const tw = ctx.measureText(z.stateName).width;
          ctx.fillStyle = isSel ? '#f59e0b' : 'rgba(11, 14, 20, 0.88)';
          ctx.fillRect(zx + 8, zy - 8, tw + 8, 16);
          ctx.fillStyle = isSel ? '#0f172a' : '#ffffff';
          ctx.fillText(z.stateName, zx + 12, zy + 4);
        }
      }

      // Selected Sector Circle
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toX(activeZone.x), toY(activeZone.z), zoomMode === 'india' ? 12 : 24, 0, Math.PI * 2);
      ctx.stroke();
    };

    render();
    const ro = new ResizeObserver(render);
    ro.observe(container);
    return () => ro.disconnect();
  }, [activeZone, visibleZones, zoomMode, mapStyle, compact, hud]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const focusCoords =
      zoomMode === 'india'
        ? latLngToXZ(22.2, 82.2)
        : ([activeZone.x, activeZone.z] as const);
    const spanXZ = zoomMode === 'houses' ? 42 : zoomMode === 'city' ? 95 : 375;
    const pxScale = Math.min(rect.width, rect.height) / spanXZ;
    const clickX = focusCoords[0] + (e.clientX - rect.left - cx) / pxScale;
    const clickZ = focusCoords[1] + (e.clientY - rect.top - cy) / pxScale;
    const { lat, lng } = xzToLatLng(clickX, clickZ);

    let nearest = DROP_ZONES[0];
    let bestDist = Infinity;
    for (const z of DROP_ZONES) {
      const d = Math.hypot(z.lat - lat, z.lng - lng);
      if (d < bestDist) {
        bestDist = d;
        nearest = z;
      }
    }
    onSelectZone(nearest.id);
  };

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden rounded-lg bg-[#062033]">
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className="block h-full w-full cursor-pointer"
      />
      <div className="pointer-events-none absolute top-2 left-2 rounded border border-amber-400/40 bg-[#0b0e14]/88 px-2 py-0.5 text-[10px] font-bold text-amber-300">
        BHARAT GEO ATLAS · ALL 31 STATES &amp; UTs
      </div>
    </div>
  );
}
