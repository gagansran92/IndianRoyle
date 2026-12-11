import * as THREE from 'three';
import type { GunSkinSpec } from './types';

export interface ProceduralTexturePack {
  ground: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  sandstone: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  terracotta: THREE.CanvasTexture;
  brickPlaster: THREE.CanvasTexture;
  roofTiles: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  awningSaffron: THREE.CanvasTexture;
  awningTeal: THREE.CanvasTexture;
  glooHex: THREE.CanvasTexture;
  crateWood: THREE.CanvasTexture;
  tricolorFlag: THREE.CanvasTexture;
  highwaySign: THREE.CanvasTexture;
  interiorFloor: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(anisotropy, 4);
  tex.needsUpdate = true;
  return tex;
}

const weaponSkinTexCache = new Map<string, THREE.CanvasTexture>();

export function getWeaponSkinTexture(skin?: GunSkinSpec): THREE.CanvasTexture {
  const key = skin ? skin.id : 'default-steel';
  const existing = weaponSkinTexCache.get(key);
  if (existing) return existing;

  const [c, ctx] = makeCanvas(256, 128);
  const primary = skin?.primaryColor ?? '#334155';
  const accent = skin?.accentColor ?? '#cbd5e1';
  const glow = skin?.glowColor ?? accent;
  const pattern = skin?.pattern ?? 'solid';

  // Rich metallic base gradient
  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0, primary);
  grad.addColorStop(0.45, accent);
  grad.addColorStop(0.55, primary);
  grad.addColorStop(1, '#090d14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  if (pattern === 'flame') {
    for (let i = 0; i < 12; i++) {
      const fx = i * 24;
      ctx.fillStyle = i % 2 === 0 ? glow : accent;
      ctx.beginPath();
      ctx.moveTo(fx, 128);
      ctx.quadraticCurveTo(fx + 10, 44, fx + 26, 20);
      ctx.quadraticCurveTo(fx + 18, 72, fx + 28, 128);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'cobra') {
    // Bold Predatory Cobra diamond scales + gold fangs + crimson edge glow
    ctx.fillStyle = '#0f0507';
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 256; x += 20) {
        const ox = (y / 16) % 2 === 0 ? 0 : 10;
        ctx.fillStyle = (x + y) % 32 === 0 ? '#b91c1c' : '#7f1d1d';
        ctx.beginPath();
        ctx.moveTo(x + ox + 10, y);
        ctx.lineTo(x + ox + 20, y + 8);
        ctx.lineTo(x + ox + 10, y + 16);
        ctx.lineTo(x + ox, y + 8);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.lineTo(256, 24);
    ctx.moveTo(0, 104);
    ctx.lineTo(256, 104);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    for (let x = 32; x < 240; x += 52) {
      ctx.beginPath();
      ctx.moveTo(x, 38);
      ctx.lineTo(x + 12, 66);
      ctx.lineTo(x + 22, 38);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'lightning') {
    ctx.strokeStyle = glow;
    ctx.lineWidth = 5;
    for (let x = 10; x < 250; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 18, 52);
      ctx.lineTo(x + 4, 62);
      ctx.lineTo(x + 28, 128);
      ctx.stroke();
    }
  } else if (pattern === 'royal') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    for (let x = 16; x < 256; x += 36) {
      ctx.strokeRect(x, 18, 22, 92);
    }
    ctx.fillStyle = glow;
    ctx.fillRect(0, 56, 256, 14);
  } else if (pattern === 'stripes') {
    ctx.fillStyle = accent;
    for (let x = -40; x < 280; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 128);
      ctx.lineTo(x + 12, 128);
      ctx.lineTo(x + 44, 0);
      ctx.lineTo(x + 32, 0);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'camo') {
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 3 === 0 ? accent : i % 2 === 0 ? '#0f172a' : primary;
      ctx.fillRect((i * 37) % 240, (i * 29) % 112, 22 + (i % 16), 14 + (i % 12));
    }
  }

  // Metallic rail sheen
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 10, 256, 6);

  const tex = finalizeTexture(c, 1, 1, 4, true);
  weaponSkinTexCache.set(key, tex);
  return tex;
}

const characterUniformTexCache = new Map<string, THREE.CanvasTexture>();

export function getUniformCamoTexture(primaryHex: number, secondaryHex: number): THREE.CanvasTexture {
  const key = `${primaryHex.toString(16)}-${secondaryHex.toString(16)}`;
  const existing = characterUniformTexCache.get(key);
  if (existing) return existing;

  const [c, ctx] = makeCanvas(256, 256);
  const pCol = `#${primaryHex.toString(16).padStart(6, '0')}`;
  const sCol = `#${secondaryHex.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = pCol;
  ctx.fillRect(0, 0, 256, 256);

  // Organic Indian Para-SF multi-terrain tactical camo patches
  for (let i = 0; i < 140; i++) {
    const x = (i * 67) % 244;
    const y = (i * 43) % 244;
    ctx.fillStyle =
      i % 4 === 0
        ? sCol
        : i % 3 === 0
          ? 'rgba(12,16,22,0.28)'
          : i % 2 === 0
            ? 'rgba(255,255,255,0.06)'
            : 'rgba(65,58,42,0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + (i % 14), 5 + (i % 9), (i % 6) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine ripstop nylon cross-hatch grid
  ctx.strokeStyle = 'rgba(0,0,0,0.14)';
  ctx.lineWidth = 1;
  for (let p = 0; p < 256; p += 8) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }

  // Heavy double-needle seam stitching
  ctx.strokeStyle = 'rgba(240,245,255,0.16)';
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.5;
  for (const sy of [48, 128, 208]) {
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(256, sy);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const tex = finalizeTexture(c, 1, 1, 4, true);
  characterUniformTexCache.set(key, tex);
  return tex;
}

let cachedClothBump: THREE.CanvasTexture | null = null;
export function getClothBumpTexture(): THREE.CanvasTexture {
  if (cachedClothBump) return cachedClothBump;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const alt = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = alt ? '#a2a2a2' : '#5e5e5e';
      ctx.fillRect(x, y, 3, 3);
    }
  }
  cachedClothBump = finalizeTexture(c, 4, 4, 4, false);
  return cachedClothBump;
}

const armorTexCache = new Map<number, THREE.CanvasTexture>();
export function getBallisticArmorTexture(level: 1 | 2 | 3): THREE.CanvasTexture {
  const existing = armorTexCache.get(level);
  if (existing) return existing;

  const [c, ctx] = makeCanvas(256, 256);
  const bg = level === 3 ? '#151923' : level === 2 ? '#1c2b3a' : '#2e382e';
  const strap = level === 3 ? '#0b0e14' : level === 2 ? '#121c26' : '#202620';
  const accent = level === 3 ? '#a855f7' : level === 2 ? '#38bdf8' : '#94a3b8';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // 1000D Cordura / Boron-Carbide ballistic micro-weave
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      if (((x + y) / 4) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.045)';
        ctx.fillRect(x, y, 2, 2);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        ctx.fillRect(x + 2, y + 2, 2, 2);
      }
    }
  }

  // Horizontal PALS / MOLLE webbing bands + bar-tack stitching
  for (let y = 26; y < 240; y += 34) {
    ctx.fillStyle = strap;
    ctx.fillRect(0, y, 256, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, y, 256, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, y + 14, 256, 2);
    for (let x = 20; x < 256; x += 32) {
      ctx.fillStyle = accent;
      ctx.fillRect(x, y + 2, 3, 12);
    }
  }

  // Level 3 boron-carbide hex ceramic overlay
  if (level === 3) {
    ctx.strokeStyle = 'rgba(192,132,252,0.22)';
    ctx.lineWidth = 1.5;
    for (let y = 16; y < 256; y += 28) {
      for (let x = 16; x < 256; x += 28) {
        const ox = (y / 28) % 2 === 0 ? 0 : 14;
        ctx.strokeRect(x + ox - 8, y - 8, 16, 16);
      }
    }
  }

  // Subtle corner edge wear
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 248);

  const tex = finalizeTexture(c, 1, 1, 4, true);
  armorTexCache.set(level, tex);
  return tex;
}

let cachedSkinBump: THREE.CanvasTexture | null = null;
export function getSkinMicroBumpTexture(): THREE.CanvasTexture {
  if (cachedSkinBump) return cachedSkinBump;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1800; i++) {
    const x = (i * 47) % 128;
    const y = (i * 83) % 128;
    ctx.fillStyle = i % 2 === 0 ? '#8c8c8c' : '#737373';
    ctx.fillRect(x, y, 1, 1);
  }
  cachedSkinBump = finalizeTexture(c, 2, 2, 2, false);
  return cachedSkinBump;
}

const faceTexCache = new Map<string, THREE.CanvasTexture>();

export function getRealisticFaceTexture(skinHex: number, hasBeard: boolean): THREE.CanvasTexture {
  const key = `v3-${skinHex.toString(16)}-${hasBeard ? 'b' : 'c'}`;
  const existing = faceTexCache.get(key);
  if (existing) return existing;

  const [c, ctx] = makeCanvas(512, 512);
  const r = (skinHex >> 16) & 255;
  const g = (skinHex >> 8) & 255;
  const b = skinHex & 255;
  const clampC = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const rgb = (dr: number, dg: number, db: number, a = 1) =>
    `rgba(${clampC(r + dr)},${clampC(g + dg)},${clampC(b + db)},${a})`;

  ctx.fillStyle = rgb(0, 0, 0);
  ctx.fillRect(0, 0, 512, 512);

  // Subtle subsurface scattering & forehead/cheek warmth + temple/jaw AO
  const cheekGlow = ctx.createRadialGradient(256, 248, 28, 256, 260, 236);
  cheekGlow.addColorStop(0, rgb(24, 13, 7, 0.44));
  cheekGlow.addColorStop(0.56, rgb(0, 0, 0, 0));
  cheekGlow.addColorStop(1, rgb(-54, -46, -38, 0.58));
  ctx.fillStyle = cheekGlow;
  ctx.fillRect(0, 0, 512, 512);

  // Forehead highlight & jawline contour
  const foreheadGlow = ctx.createRadialGradient(256, 148, 12, 256, 148, 92);
  foreheadGlow.addColorStop(0, rgb(20, 14, 10, 0.34));
  foreheadGlow.addColorStop(1, rgb(0, 0, 0, 0));
  ctx.fillStyle = foreheadGlow;
  ctx.fillRect(150, 70, 212, 160);

  // Cheekbone blush & warm midtone scatter
  for (const cx of [175, 337]) {
    const blush = ctx.createRadialGradient(cx, 282, 6, cx, 282, 62);
    blush.addColorStop(0, 'rgba(182, 82, 66, 0.24)');
    blush.addColorStop(1, 'rgba(182, 82, 66, 0)');
    ctx.fillStyle = blush;
    ctx.fillRect(cx - 64, 218, 128, 128);
  }

  // Subtle organic skin pores & micro-freckles
  for (let i = 0; i < 620; i++) {
    const px = 120 + ((i * 73) % 272);
    const py = 110 + ((i * 119) % 280);
    ctx.fillStyle = i % 2 === 0 ? rgb(-18, -16, -14, 0.14) : rgb(18, 12, 8, 0.12);
    ctx.fillRect(px, py, 2, 2);
  }

  // Eye socket soft anatomical depth (pairs cleanly with sculpted 3D eyeballs)
  for (const ex of [200, 312]) {
    const socket = ctx.createRadialGradient(ex, 222, 10, ex, 222, 52);
    socket.addColorStop(0, rgb(-52, -46, -38, 0.58));
    socket.addColorStop(0.55, rgb(-28, -24, -20, 0.32));
    socket.addColorStop(1, rgb(0, 0, 0, 0));
    ctx.fillStyle = socket;
    ctx.fillRect(ex - 54, 168, 108, 108);
  }

  // Natural thick textured eyebrows with individual hair strokes
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const bx = 256 + side * 56;
    ctx.strokeStyle = 'rgba(20, 16, 14, 0.82)';
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(bx - side * 30, 184);
    ctx.quadraticCurveTo(bx + side * 4, 171, bx + side * 35, 185);
    ctx.stroke();

    ctx.strokeStyle = '#110e0d';
    ctx.lineWidth = 1.6;
    for (let s = -24; s <= 28; s += 5) {
      ctx.beginPath();
      ctx.moveTo(bx + side * s, 185 - (1 - Math.abs(s) / 34) * 7);
      ctx.lineTo(bx + side * (s + 4), 178 - (1 - Math.abs(s) / 34) * 7);
      ctx.stroke();
    }
  }

  // Crisp eyelid crease & lash shadow around recessed 3D eyes
  for (const ex of [200, 312]) {
    ctx.strokeStyle = rgb(-66, -58, -50, 0.88);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ex - 26, 211);
    ctx.quadraticCurveTo(ex, 196, ex + 26, 211);
    ctx.stroke();

    // Soft sclera backing in case viewed at extreme glancing angle
    ctx.fillStyle = '#e7eaee';
    ctx.beginPath();
    ctx.moveTo(ex - 23, 220);
    ctx.quadraticCurveTo(ex, 207, ex + 23, 220);
    ctx.quadraticCurveTo(ex, 231, ex - 23, 220);
    ctx.closePath();
    ctx.fill();

    // Rich dark brown iris with limbal ring
    ctx.fillStyle = '#24140b';
    ctx.beginPath();
    ctx.arc(ex, 220, 11.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a2a16';
    ctx.beginPath();
    ctx.arc(ex, 220, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, 220, 5.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 3.2, 216.5, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Upper & subtle lower lash line
    ctx.strokeStyle = '#111114';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(ex - 24, 220);
    ctx.quadraticCurveTo(ex, 206, ex + 24, 220);
    ctx.stroke();
    ctx.strokeStyle = rgb(-45, -40, -35, 0.55);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ex - 20, 222);
    ctx.quadraticCurveTo(ex, 231, ex + 20, 222);
    ctx.stroke();
  }

  // Nose bridge highlight + philtrum + nostril shadows
  const noseHighlight = ctx.createLinearGradient(256, 208, 256, 288);
  noseHighlight.addColorStop(0, rgb(28, 20, 14, 0.42));
  noseHighlight.addColorStop(0.7, rgb(16, 10, 6, 0.2));
  noseHighlight.addColorStop(1, rgb(-34, -32, -28, 0.48));
  ctx.fillStyle = noseHighlight;
  ctx.beginPath();
  ctx.roundRect(247, 212, 18, 76, 9);
  ctx.fill();

  ctx.fillStyle = rgb(-80, -70, -60, 0.74);
  ctx.beginPath();
  ctx.ellipse(243, 286, 6, 3.8, 0.25, 0, Math.PI * 2);
  ctx.ellipse(269, 286, 6, 3.8, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Philtrum shadow
  ctx.strokeStyle = rgb(-28, -26, -24, 0.45);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(252, 294);
  ctx.lineTo(251, 320);
  ctx.moveTo(260, 294);
  ctx.lineTo(261, 320);
  ctx.stroke();

  // Groomed stubble / full beard shadow when bearded
  if (hasBeard) {
    const beardGrad = ctx.createLinearGradient(256, 288, 256, 448);
    beardGrad.addColorStop(0, 'rgba(18, 16, 16, 0.62)');
    beardGrad.addColorStop(0.5, 'rgba(14, 13, 14, 0.88)');
    beardGrad.addColorStop(1, 'rgba(14, 13, 14, 0.95)');
    ctx.fillStyle = beardGrad;
    ctx.beginPath();
    ctx.moveTo(144, 268);
    ctx.quadraticCurveTo(162, 418, 256, 438);
    ctx.quadraticCurveTo(350, 418, 368, 268);
    ctx.lineTo(334, 308);
    ctx.quadraticCurveTo(256, 355, 178, 308);
    ctx.closePath();
    ctx.fill();

    // Trim mustache above lip
    ctx.fillStyle = 'rgba(15, 13, 14, 0.94)';
    ctx.beginPath();
    ctx.moveTo(210, 316);
    ctx.quadraticCurveTo(256, 302, 302, 316);
    ctx.quadraticCurveTo(256, 325, 210, 316);
    ctx.fill();
  }

  // Natural upper & lower lips with subtle center highlight
  ctx.fillStyle = rgb(-36, -46, -44, 0.92);
  ctx.beginPath();
  ctx.moveTo(221, 330);
  ctx.quadraticCurveTo(244, 320, 256, 325);
  ctx.quadraticCurveTo(268, 320, 291, 330);
  ctx.quadraticCurveTo(256, 335, 221, 330);
  ctx.fill();

  ctx.fillStyle = rgb(-10, -30, -30, 0.88);
  ctx.beginPath();
  ctx.moveTo(224, 332);
  ctx.quadraticCurveTo(256, 350, 288, 332);
  ctx.quadraticCurveTo(256, 337, 224, 332);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 225, 210, 0.22)';
  ctx.beginPath();
  ctx.ellipse(256, 338, 12, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = rgb(-78, -72, -66, 0.88);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 331);
  ctx.quadraticCurveTo(256, 336, 292, 331);
  ctx.stroke();

  const tex = finalizeTexture(c, 1, 1, 4, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  faceTexCache.set(key, tex);
  return tex;
}

export function createProceduralTextures(maxAnisotropy = 4): ProceduralTexturePack {
  // 1. Indian Earth, Farmland Patches & Grass Terrain
  const [gCanvas, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#8b734b';
  gCtx.fillRect(0, 0, 256, 256);
  gCtx.strokeStyle = 'rgba(78, 92, 46, 0.22)';
  gCtx.lineWidth = 2;
  for (let x = 0; x < 256; x += 64) {
    gCtx.strokeRect(x, 0, 64, 128);
    gCtx.strokeRect(x, 128, 64, 128);
  }
  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1.5 + Math.random() * 5.5;
    gCtx.fillStyle =
      Math.random() > 0.45
        ? 'rgba(101, 122, 62, 0.36)'
        : Math.random() > 0.5
          ? 'rgba(168, 134, 82, 0.34)'
          : 'rgba(92, 72, 44, 0.28)';
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();
  }
  const ground = finalizeTexture(gCanvas, 32, 32, maxAnisotropy);

  // 2. Rajputana Sandstone Masonry
  const [sCanvas, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#c89b6e';
  sCtx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    for (let x = -32; x < 256; x += 64) {
      const shade = (Math.random() - 0.5) * 22;
      sCtx.fillStyle = `rgb(${202 + shade}, ${152 + shade}, ${106 + shade})`;
      sCtx.fillRect(x + offset + 2, r * rowH + 2, 60, rowH - 4);
    }
  }
  sCtx.strokeStyle = 'rgba(96, 66, 38, 0.48)';
  sCtx.lineWidth = 2;
  for (let r = 0; r <= rows; r++) {
    sCtx.beginPath();
    sCtx.moveTo(0, r * rowH);
    sCtx.lineTo(256, r * rowH);
    sCtx.stroke();
  }
  const sandstone = finalizeTexture(sCanvas, 2, 2, maxAnisotropy);

  // 3. Jaipur Terracotta Pink Masonry with Lime-Plaster Arches
  const [tCanvas, tCtx] = makeCanvas(256, 256);
  tCtx.fillStyle = '#c9786b';
  tCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    tCtx.fillStyle = y % 64 === 0 ? 'rgba(255,244,230,0.16)' : 'rgba(130,52,44,0.18)';
    tCtx.fillRect(0, y, 256, 4);
  }
  for (let x = 16; x < 256; x += 64) {
    tCtx.strokeStyle = 'rgba(255, 240, 224, 0.48)';
    tCtx.lineWidth = 3;
    tCtx.strokeRect(x, 24, 32, 48);
    tCtx.strokeRect(x, 152, 32, 48);
  }
  const terracotta = finalizeTexture(tCanvas, 2, 2, maxAnisotropy);

  // 4. Weathered Indian Painted Plaster & Red Brick Base Course
  const [bpC, bp] = makeCanvas(256, 256);
  bp.fillStyle = '#f2e5ce';
  bp.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    bp.fillStyle = Math.random() > 0.5 ? 'rgba(180,155,120,0.12)' : 'rgba(255,252,245,0.16)';
    bp.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 8, 3 + Math.random() * 6);
  }
  bp.fillStyle = '#a44a3f';
  bp.fillRect(0, 196, 256, 60);
  bp.strokeStyle = 'rgba(235, 220, 200, 0.45)';
  bp.lineWidth = 1.5;
  for (let y = 196; y < 256; y += 15) {
    bp.beginPath();
    bp.moveTo(0, y);
    bp.lineTo(256, y);
    bp.stroke();
    const off = ((y - 196) / 15) % 2 === 0 ? 0 : 16;
    for (let x = off; x < 256; x += 32) {
      bp.beginPath();
      bp.moveTo(x, y);
      bp.lineTo(x, y + 15);
      bp.stroke();
    }
  }
  const brickPlaster = finalizeTexture(bpC, 2, 1, maxAnisotropy);

  // 5. Mangalore Clay Sloped Roof Tiles
  const [rtC, rt] = makeCanvas(256, 256);
  rt.fillStyle = '#9a3412';
  rt.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    for (let x = 0; x < 256; x += 24) {
      const shade = (Math.random() - 0.5) * 18;
      rt.fillStyle = `rgb(${164 + shade}, ${58 + shade * 0.6}, ${22 + shade * 0.4})`;
      rt.fillRect(x + 1, y + 1, 21, 21);
      rt.fillStyle = 'rgba(0,0,0,0.22)';
      rt.fillRect(x, y + 21, 24, 3);
    }
  }
  const roofTiles = finalizeTexture(rtC, 3, 2, maxAnisotropy);

  // 6. Indian Highway Asphalt
  const [aCanvas, aCtx] = makeCanvas(256, 256);
  aCtx.fillStyle = '#2d3138';
  aCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    aCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
    aCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  aCtx.fillStyle = '#eab308';
  aCtx.fillRect(124, 16, 8, 92);
  aCtx.fillRect(124, 144, 8, 92);
  aCtx.fillStyle = 'rgba(241, 245, 249, 0.7)';
  aCtx.fillRect(10, 0, 5, 256);
  aCtx.fillRect(241, 0, 5, 256);
  const asphalt = finalizeTexture(aCanvas, 1, 14, maxAnisotropy);

  // 7. Bazaar Awnings (Chai / Dhaba Saffron-White & Teal-White)
  const [aw1C, aw1] = makeCanvas(128, 128);
  for (let x = 0; x < 128; x += 32) {
    aw1.fillStyle = (x / 32) % 2 === 0 ? '#ea580c' : '#fef3c7';
    aw1.fillRect(x, 0, 32, 128);
  }
  const awningSaffron = finalizeTexture(aw1C, 2, 1, maxAnisotropy);

  const [aw2C, aw2] = makeCanvas(128, 128);
  for (let x = 0; x < 128; x += 32) {
    aw2.fillStyle = (x / 32) % 2 === 0 ? '#0d9488' : '#f8fafc';
    aw2.fillRect(x, 0, 32, 128);
  }
  const awningTeal = finalizeTexture(aw2C, 2, 1, maxAnisotropy);

  // 8. Gloo Wall Hex Ice Texture
  const [glC, gl] = makeCanvas(256, 256);
  const grad = gl.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.5, '#0284c7');
  grad.addColorStop(1, '#0c4a6e');
  gl.fillStyle = grad;
  gl.fillRect(0, 0, 256, 256);
  gl.strokeStyle = 'rgba(224, 242, 254, 0.55)';
  gl.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      gl.strokeRect(x + ((y / 32) % 2) * 16, y, 28, 28);
    }
  }
  const glooHex = finalizeTexture(glC, 2, 1, maxAnisotropy);

  // 9. Military Supply Crate
  const [crC, cr] = makeCanvas(128, 128);
  cr.fillStyle = '#4d5d3b';
  cr.fillRect(0, 0, 128, 128);
  cr.strokeStyle = '#29331e';
  cr.lineWidth = 8;
  cr.strokeRect(4, 4, 120, 120);
  cr.beginPath();
  cr.moveTo(8, 8);
  cr.lineTo(120, 120);
  cr.stroke();
  cr.fillStyle = '#f59e0b';
  cr.fillRect(42, 54, 44, 20);
  const crateWood = finalizeTexture(crC, 1, 1, maxAnisotropy);

  // 10. Indian Tricolor Flag Banner with Ashoka Chakra
  const [tfC, tf] = makeCanvas(256, 160);
  tf.fillStyle = '#ff9933';
  tf.fillRect(0, 0, 256, 53);
  tf.fillStyle = '#ffffff';
  tf.fillRect(0, 53, 256, 54);
  tf.fillStyle = '#138808';
  tf.fillRect(0, 107, 256, 53);
  tf.strokeStyle = '#000080';
  tf.lineWidth = 3;
  tf.beginPath();
  tf.arc(128, 80, 20, 0, Math.PI * 2);
  tf.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    tf.beginPath();
    tf.moveTo(128, 80);
    tf.lineTo(128 + Math.cos(a) * 19, 80 + Math.sin(a) * 19);
    tf.stroke();
  }
  const tricolorFlag = finalizeTexture(tfC, 1, 1, maxAnisotropy);

  // 11. Indian Green NH Highway Overhead Signboard
  const [hsC, hs] = makeCanvas(512, 128);
  hs.fillStyle = '#065f46';
  hs.fillRect(0, 0, 512, 128);
  hs.strokeStyle = '#f8fafc';
  hs.lineWidth = 6;
  hs.strokeRect(8, 8, 496, 112);
  hs.fillStyle = '#fde047';
  hs.font = 'bold 28px sans-serif';
  hs.textAlign = 'center';
  hs.fillText('NH-44 · भारत राजमार्ग', 256, 48);
  hs.fillStyle = '#ffffff';
  hs.font = 'bold 26px sans-serif';
  hs.fillText('DELHI  ↑   JAIPUR  ←   MUMBAI  →', 256, 94);
  const highwaySign = finalizeTexture(hsC, 1, 1, maxAnisotropy);

  // 12. Interior Indian Marble / Terrazzo Floor Tiles for Enterable Houses
  const [ifC, ifCtx] = makeCanvas(256, 256);
  ifCtx.fillStyle = '#d6cfc2';
  ifCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const shade = ((x / 64 + y / 64) % 2) * 14;
      ifCtx.fillStyle = `rgb(${216 - shade}, ${208 - shade}, ${194 - shade})`;
      ifCtx.fillRect(x + 2, y + 2, 60, 60);
    }
  }
  ifCtx.strokeStyle = 'rgba(100, 90, 76, 0.42)';
  ifCtx.lineWidth = 2;
  for (let p = 0; p <= 256; p += 64) {
    ifCtx.beginPath();
    ifCtx.moveTo(p, 0);
    ifCtx.lineTo(p, 256);
    ifCtx.moveTo(0, p);
    ifCtx.lineTo(256, p);
    ifCtx.stroke();
  }
  const interiorFloor = finalizeTexture(ifC, 2, 2, maxAnisotropy);

  // 13. Terrain Micro-Soil / Pebble Linear Bump Map
  const [tbC, tbCtx] = makeCanvas(256, 256);
  tbCtx.fillStyle = '#808080';
  tbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 4.5;
    const v = 96 + Math.floor(Math.random() * 68);
    tbCtx.fillStyle = `rgba(${v},${v},${v},0.42)`;
    tbCtx.beginPath();
    tbCtx.arc(x, y, r, 0, Math.PI * 2);
    tbCtx.fill();
  }
  const terrainBump = finalizeTexture(tbC, 32, 32, maxAnisotropy, false);

  // 14. Sandstone / Brick Mortar Linear Bump Map
  const [sbC, sbCtx] = makeCanvas(256, 256);
  sbCtx.fillStyle = '#929292';
  sbCtx.fillRect(0, 0, 256, 256);
  const bRows = 8;
  const bRowH = 256 / bRows;
  for (let r = 0; r < bRows; r++) {
    const offset = (r % 2) * 32;
    for (let x = -32; x < 256; x += 64) {
      const v = 148 + Math.floor((Math.random() - 0.5) * 28);
      sbCtx.fillStyle = `rgb(${v},${v},${v})`;
      sbCtx.fillRect(x + offset + 3, r * bRowH + 3, 58, bRowH - 6);
    }
  }
  sbCtx.strokeStyle = '#383838';
  sbCtx.lineWidth = 3;
  for (let r = 0; r <= bRows; r++) {
    sbCtx.beginPath();
    sbCtx.moveTo(0, r * bRowH);
    sbCtx.lineTo(256, r * bRowH);
    sbCtx.stroke();
  }
  const stoneBump = finalizeTexture(sbC, 2, 2, maxAnisotropy, false);

  return {
    ground,
    sandstone,
    terracotta,
    brickPlaster,
    roofTiles,
    asphalt,
    awningSaffron,
    awningTeal,
    glooHex,
    crateWood,
    tricolorFlag,
    highwaySign,
    interiorFloor,
    terrainBump,
    stoneBump,
    dispose: () => {
      ground.dispose();
      sandstone.dispose();
      terracotta.dispose();
      brickPlaster.dispose();
      roofTiles.dispose();
      asphalt.dispose();
      awningSaffron.dispose();
      awningTeal.dispose();
      glooHex.dispose();
      crateWood.dispose();
      tricolorFlag.dispose();
      highwaySign.dispose();
      interiorFloor.dispose();
      terrainBump.dispose();
      stoneBump.dispose();
    },
  };
}
