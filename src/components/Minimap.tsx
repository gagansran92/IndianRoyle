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
} from '../game/indiaGeo';
import { DROP_ZONES, HIGHWAY_CONNECTIONS, type HudSnapshot } from '../game/types';

interface MinimapProps {
  hud: HudSnapshot;
  size?: number;
  showRegionLabels?: boolean;
  onClick?: () => void;
}

export function Minimap({ hud, size = 152, showRegionLabels = false, onClick }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = size / 400; // Map spans -200..200
    const toMap = (v: number) => (v + 200) * scale;

    ctx.clearRect(0, 0, size, size);

    // Arabian Sea, Indian Ocean & Bay of Bengal background
    const seaGrad = ctx.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size * 0.72);
    seaGrad.addColorStop(0, '#0e4c6b');
    seaGrad.addColorStop(1, '#07273b');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, size, size);

    // Neighboring islands (Sri Lanka, Andaman & Nicobar, Lakshadweep)
    ctx.fillStyle = '#3b593c';
    ctx.strokeStyle = 'rgba(212, 163, 106, 0.7)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    SRI_LANKA_XZ.forEach(([ix, iz], idx) =>
      idx === 0 ? ctx.moveTo(toMap(ix), toMap(iz)) : ctx.lineTo(toMap(ix), toMap(iz)),
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (const [ax, az, ar] of [...ANDAMAN_ISLANDS_XZ, ...LAKSHADWEEP_ISLANDS_XZ]) {
      ctx.beginPath();
      ctx.arc(toMap(ax), toMap(az), Math.max(1.2, ar * scale), 0, Math.PI * 2);
      ctx.fill();
    }

    // Shallow coastal shelf glow around India coastline
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = showRegionLabels ? 11 : 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    INDIA_OUTLINE_XZ.forEach(([ix, iz], idx) => {
      if (idx === 0) ctx.moveTo(toMap(ix), toMap(iz));
      else ctx.lineTo(toMap(ix), toMap(iz));
    });
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Real Geo-Accurate India Landmass with Multi-Biome Topographic Relief
    ctx.save();
    ctx.beginPath();
    INDIA_OUTLINE_XZ.forEach(([ix, iz], idx) => {
      if (idx === 0) ctx.moveTo(toMap(ix), toMap(iz));
      else ctx.lineTo(toMap(ix), toMap(iz));
    });
    ctx.closePath();
    ctx.clip();

    const landGrad = ctx.createLinearGradient(0, toMap(-175), 0, toMap(170));
    landGrad.addColorStop(0, '#94a3b8');    // Himalayan foothills
    landGrad.addColorStop(0.22, '#4a7039'); // Indo-Gangetic fertile plains
    landGrad.addColorStop(0.55, '#596b3d'); // Central India
    landGrad.addColorStop(0.85, '#4b6538'); // Coastal south
    ctx.fillStyle = landGrad;
    ctx.fillRect(0, 0, size, size);

    const fillBiome = (pts: ReadonlyArray<readonly [number, number]>, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      pts.forEach(([bx, bz], idx) =>
        idx === 0 ? ctx.moveTo(toMap(bx), toMap(bz)) : ctx.lineTo(toMap(bx), toMap(bz)),
      );
      ctx.closePath();
      ctx.fill();
    };
    fillBiome(THAR_DESERT_XZ, 'rgba(217, 169, 98, 0.72)');
    fillBiome(DECCAN_PLATEAU_XZ, 'rgba(138, 111, 70, 0.56)');
    fillBiome(NORTHEAST_FOREST_XZ, 'rgba(42, 98, 52, 0.68)');
    fillBiome(HIMALAYA_RIDGE_XZ, 'rgba(226, 232, 240, 0.82)');

    // Western Ghats mountain spine shading
    ctx.strokeStyle = 'rgba(45, 74, 34, 0.65)';
    ctx.lineWidth = showRegionLabels ? 5 : 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    WESTERN_GHATS_XZ.forEach(([gx, gz], idx) =>
      idx === 0 ? ctx.moveTo(toMap(gx), toMap(gz)) : ctx.lineTo(toMap(gx), toMap(gz)),
    );
    ctx.stroke();

    // Real Internal Indian State Borders
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.52)';
    ctx.lineWidth = showRegionLabels ? 1.1 : 0.8;
    ctx.setLineDash([3, 2]);
    for (const borderLine of INDIAN_STATE_LINES_XZ) {
      ctx.beginPath();
      borderLine.forEach(([bx, bz], idx) =>
        idx === 0 ? ctx.moveTo(toMap(bx), toMap(bz)) : ctx.lineTo(toMap(bx), toMap(bz)),
      );
      ctx.stroke();
    }
    ctx.restore();

    // All 28 States + UTs Labels (Full name on [M] map, crisp state codes on 152px corner minimap)
    ctx.fillStyle = showRegionLabels ? 'rgba(255, 251, 235, 0.72)' : 'rgba(255, 251, 235, 0.5)';
    ctx.font = showRegionLabels
      ? `bold ${Math.max(7, Math.round(size * 0.019))}px sans-serif`
      : 'bold 5.5px sans-serif';
    ctx.textAlign = 'center';
    for (const reg of INDIAN_REGIONS) {
      ctx.fillText(showRegionLabels ? reg.name : reg.code, toMap(reg.x), toMap(reg.z));
    }
    ctx.textAlign = 'left';
    ctx.restore();

    // India Border Outline
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = showRegionLabels ? 2.2 : 1.65;
    ctx.beginPath();
    INDIA_OUTLINE_XZ.forEach(([ix, iz], idx) => {
      if (idx === 0) ctx.moveTo(toMap(ix), toMap(iz));
      else ctx.lineTo(toMap(ix), toMap(iz));
    });
    ctx.closePath();
    ctx.stroke();

    // Major Indian Rivers
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineCap = 'round';
    const drawRiver = (pts: ReadonlyArray<readonly [number, number]>, lw: number) => {
      ctx.lineWidth = lw;
      ctx.beginPath();
      pts.forEach(([rx, rz], idx) =>
        idx === 0 ? ctx.moveTo(toMap(rx), toMap(rz)) : ctx.lineTo(toMap(rx), toMap(rz)),
      );
      ctx.stroke();
    };
    drawRiver(GANGA_RIVER_XZ, showRegionLabels ? 2.2 : 1.4);
    drawRiver(YAMUNA_RIVER_XZ, showRegionLabels ? 1.5 : 0.9);
    drawRiver(BRAHMAPUTRA_RIVER_XZ, showRegionLabels ? 1.8 : 1.1);
    drawRiver(GODAVARI_RIVER_XZ, showRegionLabels ? 1.5 : 1.0);
    drawRiver(NARMADA_RIVER_XZ, showRegionLabels ? 1.3 : 0.9);
    drawRiver(KRISHNA_RIVER_XZ, showRegionLabels ? 1.3 : 0.85);
    drawRiver(KAVERI_RIVER_XZ, showRegionLabels ? 1.2 : 0.8);

    // National Highways connecting Indian states via DROP_ZONES
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
    ctx.lineWidth = showRegionLabels ? 1.4 : 0.9;
    for (const [idA, idB] of HIGHWAY_CONNECTIONS) {
      const a = DROP_ZONES.find((d) => d.id === idA);
      const b = DROP_ZONES.find((d) => d.id === idB);
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(toMap(a.x), toMap(a.z));
      ctx.lineTo(toMap(b.x), toMap(b.z));
      ctx.stroke();
    }

    // All 31 Indian State Drop Zone Pins
    ctx.font = 'bold 7.5px sans-serif';
    for (const z of DROP_ZONES) {
      const zx = toMap(z.x);
      const zz = toMap(z.z);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.95)';
      const pinHalf = showRegionLabels ? 2.2 : 1.5;
      ctx.fillRect(zx - pinHalf, zz - pinHalf, pinHalf * 2, pinHalf * 2);
      if (showRegionLabels) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.92)';
        ctx.fillText(z.stateCode, zx + 3.5, zz + 2.5);
      }
    }

    // Dashed Amber Plane Flight Path Vector during Plane Phase
    if (hud.phase === 'plane') {
      const fX = Math.sin(hud.playerYaw);
      const fZ = Math.cos(hud.playerYaw);
      const backX = toMap(hud.playerX - fX * 140);
      const backZ = toMap(hud.playerZ - fZ * 140);
      const aheadX = toMap(hud.playerX + fX * 220);
      const aheadZ = toMap(hud.playerZ + fZ * 220);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.92)';
      ctx.lineWidth = showRegionLabels ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.moveTo(backX, backZ);
      ctx.lineTo(aheadX, aheadZ);
      ctx.stroke();
      ctx.restore();
    }

    // Next Safe Zone (dashed white)
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
    ctx.lineWidth = showRegionLabels ? 2.0 : 1.25;
    ctx.beginPath();
    ctx.arc(toMap(hud.nextZoneX), toMap(hud.nextZoneZ), hud.nextZoneRadius * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Active Blue Safe Zone
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = showRegionLabels ? 2.6 : 1.75;
    ctx.beginPath();
    ctx.arc(toMap(hud.zoneCenterX), toMap(hud.zoneCenterZ), hud.zoneRadius * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Blips (vehicles & gunfire)
    for (const b of hud.minimapBlips) {
      const bx = toMap(b.x);
      const bz = toMap(b.z);
      if (b.kind === 'vehicle') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(bx - 2, bz - 2, 4, 4);
      } else if (b.kind === 'enemy_fire') {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(bx, bz, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'human') {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(bx, bz, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player Marker + Heading Arrow
    const px = toMap(hud.playerX);
    const pz = toMap(hud.playerZ);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-hud.playerYaw + Math.PI);
    ctx.fillStyle = '#f97316';
    const arrowScale = showRegionLabels ? 1.45 : 1;
    ctx.beginPath();
    ctx.moveTo(0, -6 * arrowScale);
    ctx.lineTo(4.5 * arrowScale, 4.5 * arrowScale);
    ctx.lineTo(0, 2.5 * arrowScale);
    ctx.lineTo(-4.5 * arrowScale, 4.5 * arrowScale);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }, [hud, size, showRegionLabels]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      onClick={onClick}
      className={`rounded-lg border border-white/15 bg-[#07273b] shadow-md block ${
        onClick ? 'cursor-pointer hover:border-amber-400/70' : ''
      }`}
    />
  );
}
