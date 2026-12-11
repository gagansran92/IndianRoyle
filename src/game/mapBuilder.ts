import * as THREE from 'three';
import {
  ANDAMAN_ISLANDS_XZ,
  BRAHMAPUTRA_RIVER_XZ,
  GANGA_RIVER_XZ,
  GODAVARI_RIVER_XZ,
  INDIAN_STATE_LINES_XZ,
  INDIA_OUTLINE_XZ,
  KAVERI_RIVER_XZ,
  KRISHNA_RIVER_XZ,
  LAKSHADWEEP_ISLANDS_XZ,
  NARMADA_RIVER_XZ,
  SRI_LANKA_XZ,
  YAMUNA_RIVER_XZ,
  distanceToGanga,
  distanceToIndiaBorder,
  pointInIndia,
} from './indiaGeo';
import { createJeepMesh, createTukTukMesh } from './models';
import type { ProceduralTexturePack } from './textures';
import { DROP_ZONES, HIGHWAY_CONNECTIONS, type WeaponId } from './types';

const cityCoords = (id: string): [number, number] => {
  const z = DROP_ZONES.find((d) => d.id === id) ?? DROP_ZONES[0];
  return [z.x, z.z];
};

export interface AabbCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  blocksBullets: boolean;
  blocksMovement: boolean;
}

export interface WalkableSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  heightFn: (x: number, z: number) => number;
}

export interface VehicleObject {
  id: string;
  kind: 'tuktuk' | 'jeep';
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  maxSpeed: number;
  driverId: string | null;
}

export interface LootSpawnPoint {
  x: number;
  y: number;
  z: number;
  preferredKind?: 'weapon' | 'armor' | 'medkit' | 'gloo' | 'grenade';
  preferredWeapon?: WeaponId;
}

export interface IndianMapResult {
  group: THREE.Group;
  colliders: AabbCollider[];
  walkableSurfaces: WalkableSurface[];
  vehicles: VehicleObject[];
  lootSpawns: LootSpawnPoint[];
  animatedFlags: THREE.Mesh[];
  oceanMesh: THREE.Mesh;
  dispose: () => void;
}

export function groundHeightAt(x: number, z: number): number {
  const inside = pointInIndia(x, z);
  const borderDist = distanceToIndiaBorder(x, z);

  // Coastline & Ocean shelf outside real India silhouette
  if (!inside) {
    return -Math.min(3.5, 0.35 + borderDist * 0.14);
  }

  // City plazas flattened cleanly for architecture
  let weight = 1;
  let jaipurFortHill = 0;
  for (const dz of DROP_ZONES) {
    const d = Math.hypot(x - dz.x, z - dz.z);
    if (d < 24) {
      weight = Math.min(weight, Math.max(0, (d - 12) / 12));
    }
    if (dz.id === 'jaipur' && d < 22) {
      jaipurFortHill = 1.6 * (1 - Math.max(0, (d - 12) / 10));
    }
  }

  // Ganga River bed depression across northern plains toward Bay of Bengal
  const gangaDist = distanceToGanga(x, z);
  let riverDip = 0;
  if (gangaDist < 12) {
    const t = 1 - gangaDist / 12;
    riverDip = -2.2 * t * t;
  }

  // Himalayan elevation in far north (Ladakh/Kashmir/Uttarakhand)
  let himalaya = 0;
  if (z < -100) {
    const t = Math.min(1, (-100 - z) / 55);
    himalaya = t * t * 14 + Math.sin(x * 0.09) * Math.cos(z * 0.08) * 3.5 * t;
  }

  // Gentle Indian hills / Deccan plateau undulations
  const hills =
    Math.sin(x * 0.028) * Math.cos(z * 0.028) * 1.9 +
    Math.sin(x * 0.06 + 1.1) * Math.sin(z * 0.05) * 0.75;

  const coastBlend = Math.min(1, borderDist / 10);
  return (hills * weight + himalaya + jaipurFortHill) * coastBlend + riverDip;
}

export function surfaceHeightAt(
  x: number,
  z: number,
  currentY: number,
  surfaces: WalkableSurface[],
): number {
  let best = groundHeightAt(x, z);
  for (const s of surfaces) {
    if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
      const h = s.heightFn(x, z);
      if (h > best && h <= currentY + 1.45) {
        best = h;
      }
    }
  }
  return best;
}

export function buildIndianBattleground(textures: ProceduralTexturePack): IndianMapResult {
  const group = new THREE.Group();
  const colliders: AabbCollider[] = [];
  const walkableSurfaces: WalkableSurface[] = [];
  const vehicles: VehicleObject[] = [];
  const lootSpawns: LootSpawnPoint[] = [];
  const animatedFlags: THREE.Mesh[] = [];

  const addBoxCollider = (
    cx: number,
    baseY: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    blocksMovement = true,
    blocksBullets = true,
  ) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minY: baseY,
      maxY: baseY + h,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      blocksMovement,
      blocksBullets,
    });
  };

  // 1. High-Detail Geo-Accurate India Terrain Mesh with Biome Vertex Colors & Soil Bump
  const terrainGeo = new THREE.PlaneGeometry(460, 460, 128, 128);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const vy = groundHeightAt(vx, vz);
    pos.setY(i, vy);

    const inside = pointInIndia(vx, vz);
    const borderD = distanceToIndiaBorder(vx, vz);
    if (!inside || vy < -0.25) {
      // Coastal sand / sea floor
      c.setHex(0xdfc18a);
    } else if (borderD < 5.5) {
      // Sandy beach transition
      c.setHex(0xd6b880);
    } else if (vz < -126 && vy > 6.2) {
      // Himalayan snow ridge
      c.setHex(0xf1f5f9);
    } else if (vz < -104 && vy > 2.5) {
      // Himalayan rocky slopes
      c.setHex(0x787b82);
    } else if (vx < -52 && vz < -8) {
      // Rajasthan Thar Sandstone / Desert Dunes
      c.setHex(0xd6a66c);
    } else if (vx > 18 && vz < 14) {
      // Lush Indo-Gangetic Plains & Assam
      c.setHex(0x5e8645);
    } else if (vz > 35) {
      // Deccan Plateau & Coastal South
      c.setHex(0x886f49);
    } else {
      // Central India agricultural plateau
      c.setHex(0x8d8254);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: textures.ground,
    bumpMap: textures.terrainBump,
    bumpScale: 0.35,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 2. Arabian Sea, Indian Ocean & Bay of Bengal Water Plane + Ganga River Channel
  const oceanGeo = new THREE.PlaneGeometry(540, 540, 1, 1);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0c6b8a,
    roughness: 0.2,
    metalness: 0.35,
    transparent: true,
    opacity: 0.86,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(0, -0.55, 0);
  group.add(oceanMesh);

  // 2b. 3D Ganga & Yamuna Flowing River Channels across Northern Plains
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.22,
    metalness: 0.3,
    transparent: true,
    opacity: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const addRiverChain = (pts: ReadonlyArray<readonly [number, number]>, width: number) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const cx = (x1 + x2) / 2;
      const cz = (z1 + z2) / 2;
      const len = Math.hypot(x2 - x1, z2 - z1);
      const rotY = Math.atan2(x2 - x1, z2 - z1);
      const rg = new THREE.PlaneGeometry(width, len + 1.2, 1, 14);
      rg.rotateX(-Math.PI / 2);
      const p = rg.attributes.position;
      const cos = Math.cos(rotY);
      const sin = Math.sin(rotY);
      for (let k = 0; k < p.count; k++) {
        const lx = p.getX(k);
        const lz = p.getZ(k);
        const wx = cx + lx * cos + lz * sin;
        const wz = cz - lx * sin + lz * cos;
        p.setY(k, Math.max(-0.45, groundHeightAt(wx, wz)) + 0.05);
      }
      rg.computeVertexNormals();
      const rm = new THREE.Mesh(rg, riverMat);
      rm.position.set(cx, 0, cz);
      rm.rotation.y = rotY;
      group.add(rm);
    }
  };
  addRiverChain(GANGA_RIVER_XZ, 5.2);
  addRiverChain(YAMUNA_RIVER_XZ, 3.6);
  addRiverChain(BRAHMAPUTRA_RIVER_XZ, 4.4);
  addRiverChain(GODAVARI_RIVER_XZ, 3.8);
  addRiverChain(NARMADA_RIVER_XZ, 3.4);
  addRiverChain(KRISHNA_RIVER_XZ, 3.4);
  addRiverChain(KAVERI_RIVER_XZ, 3.0);

  // 2c. 3D India National Perimeter Shoreline Highlight & Internal State Border Ribbons
  const addTerrainRibbonChain = (
    pts: ReadonlyArray<readonly [number, number]>,
    width: number,
    mat: THREE.Material,
    yLift: number,
    closed = false,
  ) => {
    const count = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < count; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[(i + 1) % pts.length];
      const cx = (x1 + x2) / 2;
      const cz = (z1 + z2) / 2;
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.05) continue;
      const rotY = Math.atan2(x2 - x1, z2 - z1);
      const rg = new THREE.PlaneGeometry(width, len + width * 0.4, 1, Math.max(4, Math.ceil(len / 4)));
      rg.rotateX(-Math.PI / 2);
      const p = rg.attributes.position;
      const cos = Math.cos(rotY);
      const sin = Math.sin(rotY);
      for (let k = 0; k < p.count; k++) {
        const lx = p.getX(k);
        const lz = p.getZ(k);
        const wx = cx + lx * cos + lz * sin;
        const wz = cz - lx * sin + lz * cos;
        p.setY(k, Math.max(-0.25, groundHeightAt(wx, wz)) + yLift);
      }
      rg.computeVertexNormals();
      const rm = new THREE.Mesh(rg, mat);
      rm.position.set(cx, 0, cz);
      rm.rotation.y = rotY;
      group.add(rm);
    }
  };

  const indiaPerimeterMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const stateBorderMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.62,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  addTerrainRibbonChain(INDIA_OUTLINE_XZ, 1.65, indiaPerimeterMat, 0.18, true);
  for (const stateLine of INDIAN_STATE_LINES_XZ) {
    addTerrainRibbonChain(stateLine, 1.05, stateBorderMat, 0.14, false);
  }

  // 2d. 3D Neighboring Landmarks (Sri Lanka, Andaman & Nicobar, Lakshadweep Islands)
  const islandLandMat = new THREE.MeshStandardMaterial({
    color: 0x4b7444,
    roughness: 0.88,
    metalness: 0.03,
  });
  const islandShoreMat = new THREE.MeshStandardMaterial({
    color: 0xd6b880,
    roughness: 0.9,
    metalness: 0.02,
  });
  if (SRI_LANKA_XZ.length >= 3) {
    const slShape = new THREE.Shape();
    SRI_LANKA_XZ.forEach(([sx, sz], idx) => {
      if (idx === 0) slShape.moveTo(sx, -sz);
      else slShape.lineTo(sx, -sz);
    });
    slShape.closePath();
    const slGeo = new THREE.ExtrudeGeometry(slShape, {
      depth: 1.5,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.7,
      bevelSegments: 2,
    });
    slGeo.rotateX(-Math.PI / 2);
    const slMesh = new THREE.Mesh(slGeo, islandLandMat);
    slMesh.position.set(0, -0.65, 0);
    slMesh.receiveShadow = true;
    group.add(slMesh);
  }

  for (const [ix, iz, ir] of [...ANDAMAN_ISLANDS_XZ, ...LAKSHADWEEP_ISLANDS_XZ]) {
    const shore = new THREE.Mesh(
      new THREE.CylinderGeometry(ir * 0.95, ir * 1.25, 0.75, 10),
      islandShoreMat,
    );
    shore.position.set(ix, -0.25, iz);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(ir * 0.65, ir * 0.9, 0.55, 10),
      islandLandMat,
    );
    cap.position.set(ix, 0.25, iz);
    group.add(shore, cap);
  }

  // 3. Indian National Highway Network (Golden Quadrilateral & NH-44) + Milestone Stones
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    roughness: 0.84,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const nhStoneMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });
  const nhBaseMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const makeRoadStrip = (x1: number, z1: number, x2: number, z2: number, width: number) => {
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const len = Math.hypot(x2 - x1, z2 - z1);
    const rotY = Math.atan2(x2 - x1, z2 - z1);
    const g = new THREE.PlaneGeometry(width, len, 1, 24);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i);
      const lz = p.getZ(i);
      const wx = cx + lx * cos + lz * sin;
      const wz = cz - lx * sin + lz * cos;
      p.setY(i, Math.max(-0.2, groundHeightAt(wx, wz)) + 0.08);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, roadMat);
    m.position.set(cx, 0, cz);
    m.rotation.y = rotY;
    m.receiveShadow = true;
    group.add(m);

    // Classic Indian yellow-top NH kilometer stone near highway midpoint
    if (len > 36 && pointInIndia(cx, cz)) {
      const sy = Math.max(0, groundHeightAt(cx + 4.4, cz));
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.3), nhBaseMat);
      base.position.set(cx + 4.4, sy + 0.25, cz);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.3), nhStoneMat);
      top.position.set(cx + 4.4, sy + 0.65, cz);
      group.add(base, top);
    }
  };

  for (const [idA, idB] of HIGHWAY_CONNECTIONS) {
    const [x1, z1] = cityCoords(idA);
    const [x2, z2] = cityCoords(idB);
    makeRoadStrip(x1, z1, x2, z2, 6.8);
  }

  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: textures.sandstone,
    bumpMap: textures.stoneBump,
    bumpScale: 0.08,
    roughness: 0.84,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    map: textures.terracotta,
    bumpMap: textures.stoneBump,
    bumpScale: 0.07,
    roughness: 0.8,
  });
  const plasterCreamMat = new THREE.MeshStandardMaterial({
    map: textures.brickPlaster,
    bumpMap: textures.stoneBump,
    bumpScale: 0.05,
    roughness: 0.86,
  });
  const roofTilesMat = new THREE.MeshStandardMaterial({
    map: textures.roofTiles,
    bumpMap: textures.stoneBump,
    bumpScale: 0.09,
    roughness: 0.8,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.75 });
  const domeGoldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.65 });
  const awning1Mat = new THREE.MeshStandardMaterial({ map: textures.awningSaffron, roughness: 0.8 });
  const awning2Mat = new THREE.MeshStandardMaterial({ map: textures.awningTeal, roughness: 0.8 });
  const crateMat = new THREE.MeshStandardMaterial({ map: textures.crateWood, roughness: 0.75 });

  const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.55 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.4 });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.25 });
  const balconyRailMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.7 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8f5ee, roughness: 0.35, metalness: 0.08 });
  const pinkSandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xd9736a,
    bumpMap: textures.stoneBump,
    bumpScale: 0.07,
    roughness: 0.78,
  });
  const steelTrussMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.72 });
  const flagMat = new THREE.MeshStandardMaterial({ map: textures.tricolorFlag, roughness: 0.55, side: THREE.DoubleSide });
  const nhSignMat = new THREE.MeshStandardMaterial({ map: textures.highwaySign, roughness: 0.4 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.75 });
  const interiorFloorMat = new THREE.MeshStandardMaterial({ map: textures.interiorFloor, roughness: 0.62 });
  const ceilingLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const addTricolorFlagpole = (fx: number, fz: number, poleH = 9.5) => {
    const baseY = Math.max(0, groundHeightAt(fx, fz));
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 0.7, 8), marbleMat);
    plinth.position.set(fx, baseY + 0.35, fz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, poleH, 8), poleMat);
    pole.position.set(fx, baseY + poleH / 2 + 0.5, fz);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0, 6, 2), flagMat);
    banner.position.set(fx + 1.65, baseY + poleH - 0.65, fz);
    animatedFlags.push(banner);
    group.add(plinth, pole, banner);
  };

  const addHighwayGantry = (gx: number, gz: number, rotY = 0) => {
    const gy = Math.max(0, groundHeightAt(gx, gz));
    const gGroup = new THREE.Group();
    gGroup.position.set(gx, gy, gz);
    gGroup.rotation.y = rotY;
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.2, 8), steelTrussMat);
    postL.position.set(-4.6, 3.1, 0);
    const postR = postL.clone();
    postR.position.x = 4.6;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.35, 0.35), steelTrussMat);
    beam.position.set(0, 6.1, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.9, 0.22), nhSignMat);
    board.position.set(0, 5.4, 0);
    gGroup.add(postL, postR, beam, board);
    group.add(gGroup);
    addBoxCollider(gx - Math.cos(rotY) * 4.6, gy, gz + Math.sin(rotY) * 4.6, 0.7, 6.0, 0.7, true, true);
    addBoxCollider(gx + Math.cos(rotY) * 4.6, gy, gz - Math.sin(rotY) * 4.6, 0.7, 6.0, 0.7, true, true);
  };

  const addChaiDhabaStall = (sx: number, sz: number, useTeal = false) => {
    const sy = Math.max(0, groundHeightAt(sx, sz));
    const stall = new THREE.Group();
    stall.position.set(sx, sy, sz);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.4), plankFallbackMat(crateMat));
    counter.position.set(0, 0.55, 0);
    for (const px of [-1.45, 1.45]) {
      for (const pz of [-0.6, 0.6]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 6), poleMat);
        leg.position.set(px, 1.35, pz);
        stall.add(leg);
      }
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 2.2), useTeal ? awning2Mat : awning1Mat);
    roof.position.set(0, 2.75, 0);
    roof.rotation.x = 0.14;
    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.35, 8), domeGoldMat);
    kettle.position.set(-0.6, 1.28, 0);
    stall.add(counter, roof, kettle);
    group.add(stall);
    addBoxCollider(sx, sy, sz, 3.2, 1.2, 1.4, true, true);
  };
  function plankFallbackMat(m: THREE.Material) { return m; }

  const addWalkableBuilding = (
    cx: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    wallMat: THREE.Material,
    awningMat?: THREE.Material,
    addRampSide?: 'north' | 'south' | 'east' | 'west',
    pitchedRoof = false,
  ) => {
    const baseY = Math.max(0, groundHeightAt(cx, cz));
    const bGroup = new THREE.Group();
    bGroup.position.set(cx, baseY, cz);

    // Narrow fort ramparts remain solid walkable walls; full houses (w>=4.8 & d>=4.8) are HOLLOW & ENTERABLE
    const isHollowHouse = w >= 4.8 && d >= 4.8;
    const roomH = isHollowHouse ? Math.max(3.7, h) : h;

    // Concrete foundation plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.24, d + 0.45), plinthMat);
    plinth.position.y = 0.12;
    plinth.receiveShadow = true;
    bGroup.add(plinth);

    if (!isHollowHouse) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, roomH, d), wallMat);
      body.position.y = roomH / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      bGroup.add(body);
      addBoxCollider(cx, baseY, cz, w, roomH, d, true, true);
    } else {
      // Interior polished terrazzo floor
      const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(w - 0.36, 0.08, d - 0.36), interiorFloorMat);
      floorMesh.position.y = 0.22;
      floorMesh.receiveShadow = true;
      bGroup.add(floorMesh);

      // Warm overhead interior room lamp
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.45), ceilingLightMat);
      lamp.position.set(0, roomH - 0.18, 0);
      bGroup.add(lamp);

      // Corner wooden tactical table inside room
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.75), crateMat);
      table.position.set(-w * 0.28, 0.58, -d * 0.26);
      bGroup.add(table);

      const wallT = 0.36;
      const doorH = 2.65;
      const doorW = Math.min(2.7, w * 0.42);
      const lintelH = Math.max(0.45, roomH - doorH);

      // Left & Right solid side walls
      const leftWallMesh = new THREE.Mesh(new THREE.BoxGeometry(wallT, roomH, d), wallMat);
      leftWallMesh.position.set(-w / 2 + wallT / 2, roomH / 2, 0);
      leftWallMesh.castShadow = true;
      leftWallMesh.receiveShadow = true;
      const rightWallMesh = leftWallMesh.clone();
      rightWallMesh.position.x = w / 2 - wallT / 2;
      bGroup.add(leftWallMesh, rightWallMesh);
      addBoxCollider(cx - w / 2 + wallT / 2, baseY, cz, wallT, roomH, d, true, true);
      addBoxCollider(cx + w / 2 - wallT / 2, baseY, cz, wallT, roomH, d, true, true);

      // Front wall (+Z) split around open walk-through doorway + overhead header lintel
      const wingW = Math.max(0.45, (w - wallT * 2 - doorW) / 2);
      const fLeftX = -w / 2 + wallT + wingW / 2;
      const fRightX = w / 2 - wallT - wingW / 2;

      const fLeftMesh = new THREE.Mesh(new THREE.BoxGeometry(wingW, roomH, wallT), wallMat);
      fLeftMesh.position.set(fLeftX, roomH / 2, d / 2 - wallT / 2);
      fLeftMesh.castShadow = true;
      fLeftMesh.receiveShadow = true;
      const fRightMesh = fLeftMesh.clone();
      fRightMesh.position.x = fRightX;
      const fLintel = new THREE.Mesh(new THREE.BoxGeometry(doorW, lintelH, wallT), wallMat);
      fLintel.position.set(0, doorH + lintelH / 2, d / 2 - wallT / 2);
      bGroup.add(fLeftMesh, fRightMesh, fLintel);

      addBoxCollider(cx + fLeftX, baseY, cz + d / 2 - wallT / 2, wingW, roomH, wallT, true, true);
      addBoxCollider(cx + fRightX, baseY, cz + d / 2 - wallT / 2, wingW, roomH, wallT, true, true);
      addBoxCollider(cx, baseY + doorH, cz + d / 2 - wallT / 2, doorW, lintelH + 0.15, wallT, true, true);

      // Teak open doorframe jambs on front doorway
      for (const s of [-1, 1]) {
        const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, wallT + 0.1), doorWoodMat);
        jamb.position.set(s * (doorW / 2 - 0.05), doorH / 2, d / 2 - wallT / 2);
        bGroup.add(jamb);
      }

      // Back wall (-Z): open rear doorway too on houses >= 7.2m wide so players & bots can enter/exit both sides!
      if (w >= 7.2) {
        const bLeftMesh = fLeftMesh.clone();
        bLeftMesh.position.z = -d / 2 + wallT / 2;
        const bRightMesh = fRightMesh.clone();
        bRightMesh.position.z = -d / 2 + wallT / 2;
        const bLintel = fLintel.clone();
        bLintel.position.z = -d / 2 + wallT / 2;
        bGroup.add(bLeftMesh, bRightMesh, bLintel);
        addBoxCollider(cx + fLeftX, baseY, cz - d / 2 + wallT / 2, wingW, roomH, wallT, true, true);
        addBoxCollider(cx + fRightX, baseY, cz - d / 2 + wallT / 2, wingW, roomH, wallT, true, true);
        addBoxCollider(cx, baseY + doorH, cz - d / 2 + wallT / 2, doorW, lintelH + 0.15, wallT, true, true);
        for (const s of [-1, 1]) {
          const bJamb = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, wallT + 0.1), doorWoodMat);
          bJamb.position.set(s * (doorW / 2 - 0.05), doorH / 2, -d / 2 + wallT / 2);
          bGroup.add(bJamb);
        }
      } else {
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, roomH, wallT), wallMat);
        backWall.position.set(0, roomH / 2, -d / 2 + wallT / 2);
        backWall.castShadow = true;
        backWall.receiveShadow = true;
        bGroup.add(backWall);
        addBoxCollider(cx, baseY, cz - d / 2 + wallT / 2, w, roomH, wallT, true, true);
      }

      // Walkable Interior Terrazzo Floor Surface
      walkableSurfaces.push({
        minX: cx - w / 2 + 0.28,
        maxX: cx + w / 2 - 0.28,
        minZ: cz - d / 2 + 0.28,
        maxZ: cz + d / 2 - 0.28,
        heightFn: () => baseY + 0.24,
      });

      // Roof / Ceiling overhead collider (lets player stand inside at y=baseY+0.24 with full headroom!)
      addBoxCollider(cx, baseY + roomH - 0.25, cz, w, 0.58, d, true, true);

      // Guaranteed Indoor Armory + Gloo Wall loot right inside the house
      lootSpawns.push(
        { x: cx - w * 0.17, y: baseY + 0.26, z: cz + 0.35, preferredKind: 'gloo' },
        { x: cx + w * 0.17, y: baseY + 0.26, z: cz - 0.35, preferredKind: 'armor' },
        { x: cx, y: baseY + 0.26, z: cz - d * 0.12, preferredKind: 'weapon' },
      );
    }

    // Roof slab + parapet rim OR Mangalore clay sloped gable roof
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.28, d + 0.34), darkTrimMat);
    roofCap.position.y = roomH + 0.14;
    roofCap.receiveShadow = true;
    bGroup.add(roofCap);

    if (pitchedRoof) {
      const gTier1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.6, d + 0.8), roofTilesMat);
      gTier1.position.y = roomH + 0.55;
      const gTier2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.65, d * 0.68), roofTilesMat);
      gTier2.position.y = roomH + 1.18;
      const gTier3 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.48, d * 0.34), roofTilesMat);
      gTier3.position.y = roomH + 1.72;
      bGroup.add(gTier1, gTier2, gTier3);
    } else if (w >= 5 && d >= 5) {
      const parapetF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.48, 0.22), balconyRailMat);
      parapetF.position.set(0, roomH + 0.48, d / 2);
      const parapetB = parapetF.clone();
      parapetB.position.z = -d / 2;
      bGroup.add(parapetF, parapetB);

      const mumty = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.45, 1.9), wallMat);
      mumty.position.set(-w * 0.22, roomH + 0.95, -d * 0.2);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 1.0, 10), tankMat);
      tank.position.set(w * 0.24, roomH + 0.78, -d * 0.22);
      const dishStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.65, 6), frameMat);
      dishStem.position.set(w * 0.28, roomH + 0.58, d * 0.2);
      const dishCup = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.14, 0.16, 10), dishMat);
      dishCup.position.set(w * 0.28, roomH + 0.92, d * 0.2);
      dishCup.rotation.x = 0.65;
      bGroup.add(mumty, tank, dishStem, dishCup);
    }

    if (w >= 5 && d >= 5) {
      if (roomH >= 4.7) {
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.18, d + 0.36), balconyRailMat);
        cornice.position.y = roomH * 0.52;
        bGroup.add(cornice);

        if (!addRampSide || addRampSide !== 'south') {
          const balcSlab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.18, 1.35), balconyRailMat);
          balcSlab.position.set(0, roomH * 0.52, d / 2 + 0.65);
          const balcRail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.65, 0.12), frameMat);
          balcRail.position.set(0, roomH * 0.52 + 0.42, d / 2 + 1.28);
          for (const colX of [-w * 0.27, w * 0.27]) {
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, roomH * 0.52, 0.24), balconyRailMat);
            col.position.set(colX, roomH * 0.26, d / 2 + 1.15);
            bGroup.add(col);
          }
          bGroup.add(balcSlab, balcRail);
        }
      }

      // Framed glass windows + chhajja sunshades on all 4 exterior wings (clear of center doorways)
      const winXs = [-w * 0.34, w * 0.34];
      const winYs = roomH >= 5.0 ? [1.85, roomH * 0.72] : [1.8];
      for (const wy of winYs) {
        for (const wx of winXs) {
          for (const sideZ of [-1, 1]) {
            const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 0.12), frameMat);
            frame.position.set(wx, wy, sideZ * (d / 2 + 0.04));
            const pane = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.72, 0.14), glassMat);
            pane.position.set(wx, wy, sideZ * (d / 2 + 0.05));
            const chhajja = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.36), plinthMat);
            chhajja.position.set(wx, wy + 0.52, sideZ * (d / 2 + 0.18));
            bGroup.add(frame, pane, chhajja);
          }
        }
        for (const sideX of [-1, 1]) {
          const sFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 1.3), frameMat);
          sFrame.position.set(sideX * (w / 2 + 0.04), wy, 0);
          const sPane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 1.05), glassMat);
          sPane.position.set(sideX * (w / 2 + 0.05), wy, 0);
          const sChhajja = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 1.5), plinthMat);
          sChhajja.position.set(sideX * (w / 2 + 0.18), wy + 0.52, 0);
          bGroup.add(sFrame, sPane, sChhajja);
        }
      }

      // Low entry threshold step outside front doorway (open walk-in!)
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.75), plinthMat);
      step.position.set(0, 0.09, d / 2 + 0.36);
      bGroup.add(step);

      // Bazaar shop shutter bay on solid right wing when awning is present
      if (awningMat) {
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, 2.0, 0.14), shutterMat);
        shutter.position.set(w * 0.34, 1.04, d / 2 + 0.05);
        bGroup.add(shutter);
      }

      // Low compound courtyard wall + open gate pillars
      if (!awningMat && !addRampSide && w >= 7 && d >= 6) {
        const compZ = d / 2 + 2.1;
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(w * 0.32, 1.05, 0.25), wallMat);
        leftWall.position.set(-w * 0.36, 0.52, compZ);
        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(w * 0.32, 1.05, 0.25), wallMat);
        rightWall.position.set(w * 0.36, 0.52, compZ);
        const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.45, 0.42), plinthMat);
        pillarL.position.set(-1.55, 0.72, compZ);
        const pillarR = pillarL.clone();
        pillarR.position.x = 1.55;
        bGroup.add(leftWall, rightWall, pillarL, pillarR);
      }
    }

    if (awningMat) {
      const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, 0.12, 2.2), awningMat);
      awning.position.set(0, 2.9, d / 2 + 1.0);
      awning.rotation.x = 0.24;
      bGroup.add(awning);
    }

    walkableSurfaces.push({
      minX: cx - w / 2 - 0.3,
      maxX: cx + w / 2 + 0.3,
      minZ: cz - d / 2 - 0.3,
      maxZ: cz + d / 2 + 0.3,
      heightFn: () => baseY + roomH + 0.25,
    });

    if (addRampSide) {
      const rampLen = roomH * 1.9;
      const rampW = 2.4;
      const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(rampW, 0.35, rampLen), sandstoneMat);
      const angle = Math.atan2(roomH + 0.25, rampLen);
      if (addRampSide === 'south') {
        rampMesh.position.set(w * 0.35, roomH / 2, d / 2 + rampLen * 0.45);
        rampMesh.rotation.x = angle;
        walkableSurfaces.push({
          minX: cx + w * 0.35 - rampW / 2,
          maxX: cx + w * 0.35 + rampW / 2,
          minZ: cz + d / 2,
          maxZ: cz + d / 2 + rampLen * 0.9,
          heightFn: (_x, z) => {
            const t = 1 - Math.min(1, Math.max(0, (z - (cz + d / 2)) / (rampLen * 0.9)));
            return baseY + t * (roomH + 0.25);
          },
        });
      } else if (addRampSide === 'north') {
        rampMesh.position.set(-w * 0.35, roomH / 2, -d / 2 - rampLen * 0.45);
        rampMesh.rotation.x = -angle;
        walkableSurfaces.push({
          minX: cx - w * 0.35 - rampW / 2,
          maxX: cx - w * 0.35 + rampW / 2,
          minZ: cz - d / 2 - rampLen * 0.9,
          maxZ: cz - d / 2,
          heightFn: (_x, z) => {
            const t = Math.min(1, Math.max(0, (z - (cz - d / 2 - rampLen * 0.9)) / (rampLen * 0.9)));
            return baseY + t * (roomH + 0.25);
          },
        });
      } else if (addRampSide === 'east') {
        rampMesh.rotation.y = Math.PI / 2;
        rampMesh.position.set(w / 2 + rampLen * 0.45, roomH / 2, 0);
        rampMesh.rotation.z = -angle;
        walkableSurfaces.push({
          minX: cx + w / 2,
          maxX: cx + w / 2 + rampLen * 0.9,
          minZ: cz - rampW / 2,
          maxZ: cz + rampW / 2,
          heightFn: (x) => {
            const t = 1 - Math.min(1, Math.max(0, (x - (cx + w / 2)) / (rampLen * 0.9)));
            return baseY + t * (roomH + 0.25);
          },
        });
      }
      bGroup.add(rampMesh);
    }

    group.add(bGroup);
    lootSpawns.push({ x: cx, y: baseY + roomH + 0.35, z: cz, preferredKind: 'weapon' });
  };

  const addCrateCluster = (cx: number, cz: number, count = 2) => {
    const baseY = Math.max(0, groundHeightAt(cx, cz));
    for (let i = 0; i < count; i++) {
      const ox = cx + (i % 2) * 1.9;
      const oz = cz + Math.floor(i / 2) * 1.9;
      const size = 1.45;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), crateMat);
      mesh.position.set(ox, baseY + size / 2, oz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      addBoxCollider(ox, baseY, oz, size, size, size, true, true);
    }
  };

  // =========================================================================
  // CITY 1: NEW DELHI — VAULTED INDIA GATE & KARTAVYA BAZAAR
  // =========================================================================
  const buildVaultedArchway = (
    gx: number,
    baseY: number,
    gz: number,
    halfSpan: number,
    pierW: number,
    pierH: number,
    depth: number,
    mat: THREE.Material,
  ) => {
    const archGroup = new THREE.Group();
    archGroup.position.set(gx, baseY, gz);

    // Sculpted piers with stepped base plinths & impost caps
    for (const s of [-1, 1]) {
      const px = s * halfSpan;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(pierW + 0.65, 1.0, depth + 0.6), plinthMat);
      plinth.position.set(px, 0.5, 0);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(pierW, pierH, depth), mat);
      pier.position.set(px, pierH / 2 + 0.4, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(pierW + 0.4, 0.45, depth + 0.4), darkTrimMat);
      cap.position.set(px, pierH + 0.2, 0);
      archGroup.add(plinth, pier, cap);
    }

    // Semicircular vaulted arch wall cutout using ExtrudeGeometry
    const innerR = halfSpan - pierW / 2;
    const outerHalfW = halfSpan + pierW / 2;
    const archShape = new THREE.Shape();
    archShape.moveTo(-outerHalfW, 0);
    archShape.lineTo(-innerR, 0);
    archShape.absarc(0, 0, innerR, Math.PI, 0, true);
    archShape.lineTo(outerHalfW, 0);
    archShape.lineTo(outerHalfW, innerR + 2.4);
    archShape.lineTo(-outerHalfW, innerR + 2.4);
    archShape.closePath();

    const archGeo = new THREE.ExtrudeGeometry(archShape, { depth, bevelEnabled: false });
    archGeo.translate(0, 0, -depth / 2);
    const archWall = new THREE.Mesh(archGeo, mat);
    archWall.position.y = pierH - innerR * 0.45;
    archWall.castShadow = true;
    archWall.receiveShadow = true;

    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(outerHalfW * 2 + 1.0, 0.65, depth + 0.8),
      darkTrimMat,
    );
    cornice.position.y = pierH - innerR * 0.45 + innerR + 2.65;
    const attic = new THREE.Mesh(new THREE.BoxGeometry(outerHalfW * 2 + 0.3, 1.35, depth + 0.25), mat);
    attic.position.y = cornice.position.y + 0.95;

    archGroup.add(archWall, cornice, attic);
    return { archGroup, roofY: attic.position.y + 0.68 };
  };

  const [dx, dz] = cityCoords('delhi');
  const dBase = groundHeightAt(dx, dz);
  const { archGroup: indiaGate, roofY: igRoofY } = buildVaultedArchway(dx, dBase, dz, 5.2, 2.7, 7.6, 2.9, sandstoneMat);
  // Central Chhatri canopy atop India Gate + Amar Jawan Jyoti Memorial Flame
  for (const [cxOff, czOff] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.6, 8), sandstoneMat);
    col.position.set(cxOff, igRoofY + 0.8, czOff);
    indiaGate.add(col);
  }
  const chhatriDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    domeGoldMat,
  );
  chhatriDome.position.set(0, igRoofY + 1.6, 0);
  const jyotiPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 0.55, 8), darkTrimMat);
  jyotiPlinth.position.set(0, 0.28, 0);
  const jyotiFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.72, 8),
    new THREE.MeshBasicMaterial({ color: 0xf97316 }),
  );
  jyotiFlame.position.set(0, 0.92, 0);
  indiaGate.add(chhatriDome, jyotiPlinth, jyotiFlame);
  group.add(indiaGate);
  addBoxCollider(dx - 5.2, dBase, dz, 2.7, 8.5, 2.9);
  addBoxCollider(dx + 5.2, dBase, dz, 2.7, 8.5, 2.9);

  // Tricolor Flag at India Gate & Red Fort Sandstone Battlement Wall
  addTricolorFlagpole(dx, dz + 5.5, 11.5);
  const redFortWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.8, 2.2), sandstoneMat);
  redFortWall.position.set(dx, dBase + 2.4, dz - 17);
  group.add(redFortWall);
  addBoxCollider(dx, dBase, dz - 17, 16, 4.8, 2.2);
  addChaiDhabaStall(dx - 7.5, dz + 5.5, false);

  // NH-44 Overhead Highway Gantries on Delhi-Jaipur & Delhi-Varanasi routes
  addHighwayGantry(dx - 16, dz + 6, 0.52);
  addHighwayGantry(dx + 14, dz + 8, -0.68);

  // =========================================================================
  // AGRA LANDMARK — WHITE MARBLE TAJ DOME & 4 MINARETS (Delhi-Varanasi Corridor)
  // =========================================================================
  const tajX = -2;
  const tajZ = -45;
  const tajY = Math.max(0, groundHeightAt(tajX, tajZ));
  const tajPlinth = new THREE.Mesh(new THREE.BoxGeometry(15, 1.4, 15), marbleMat);
  tajPlinth.position.set(tajX, tajY + 0.7, tajZ);
  const tajHall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.2, 9.6), marbleMat);
  tajHall.position.set(tajX, tajY + 3.9, tajZ);
  const tajDome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), marbleMat);
  tajDome.position.set(tajX, tajY + 7.2, tajZ);
  const tajFinial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.8, 8), domeGoldMat);
  tajFinial.position.set(tajX, tajY + 11.0, tajZ);
  group.add(tajPlinth, tajHall, tajDome, tajFinial);
  addBoxCollider(tajX, tajY, tajZ, 10, 6.8, 10);
  for (const [mxOff, mzOff] of [[-6.2, -6.2], [6.2, -6.2], [-6.2, 6.2], [6.2, 6.2]]) {
    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 8.6, 10), marbleMat);
    minaret.position.set(tajX + mxOff, tajY + 5.0, tajZ + mzOff);
    const minCap = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), domeGoldMat);
    minCap.position.set(tajX + mxOff, tajY + 9.4, tajZ + mzOff);
    group.add(minaret, minCap);
    addBoxCollider(tajX + mxOff, tajY, tajZ + mzOff, 1.3, 8.6, 1.3);
  }
  walkableSurfaces.push({
    minX: tajX - 7.5,
    maxX: tajX + 7.5,
    minZ: tajZ - 7.5,
    maxZ: tajZ + 7.5,
    heightFn: () => tajY + 1.4,
  });

  addWalkableBuilding(dx - 13, dz - 10, 9, 4.6, 8, terracottaMat, awning1Mat, 'south');
  addWalkableBuilding(dx + 13, dz - 10, 9, 4.8, 8, plasterCreamMat, awning2Mat, 'south');
  addWalkableBuilding(dx - 13, dz + 10, 9, 4.4, 8, plasterCreamMat, awning2Mat, 'north');
  addWalkableBuilding(dx + 13, dz + 10, 9, 5.0, 8, terracottaMat, awning1Mat, 'north');
  addWalkableBuilding(dx - 24, dz, 8, 4.6, 7.5, plasterCreamMat, undefined, undefined);
  addWalkableBuilding(dx + 24, dz, 8, 4.8, 7.5, sandstoneMat, awning1Mat, undefined);
  addCrateCluster(dx, dz + 6, 2);
  lootSpawns.push(
    { x: dx, y: dBase + 0.2, z: dz, preferredKind: 'weapon', preferredWeapon: 'mp40' },
    { x: dx - 6, y: dBase + 0.2, z: dz - 4, preferredKind: 'weapon', preferredWeapon: 'm1887' },
    { x: dx + 6, y: dBase + 0.2, z: dz + 4, preferredKind: 'gloo' },
    { x: dx, y: dBase + 0.2, z: dz - 12, preferredKind: 'medkit' },
  );

  // =========================================================================
  // CITY 2: JAIPUR — AMER QILA & HAWA FORT
  // =========================================================================
  const [jx, jz] = cityCoords('jaipur');
  const jBase = groundHeightAt(jx, jz);
  addWalkableBuilding(jx - 13, jz, 3.6, 5.6, 22, pinkSandstoneMat, undefined, 'east');
  addWalkableBuilding(jx + 13, jz, 3.6, 5.6, 22, pinkSandstoneMat, undefined, 'north');
  addWalkableBuilding(jx, jz - 13, 22, 5.6, 3.6, pinkSandstoneMat, undefined, 'south');
  addWalkableBuilding(jx - 7, jz + 10, 7.6, 4.6, 7.2, pinkSandstoneMat, awning1Mat, undefined);
  addWalkableBuilding(jx + 7, jz + 10, 7.6, 4.8, 7.2, plasterCreamMat, undefined, undefined);
  addTricolorFlagpole(jx, jz + 5, 9.5);
  addChaiDhabaStall(jx - 5, jz + 6, true);
  for (const side of [-1, 1]) {
    const tx = jx + side * 13;
    const tz = jz + 13;
    const ty = groundHeightAt(tx, tz);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 9.0, 8), terracottaMat);
    tower.position.set(tx, ty + 4.5, tz);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.3, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), domeGoldMat);
    dome.position.set(tx, ty + 9.4, tz);
    group.add(tower, dome);
    addBoxCollider(tx, ty, tz, 5.2, 9.0, 5.2);
  }
  addCrateCluster(jx - 3, jz - 2, 3);
  lootSpawns.push(
    { x: jx, y: jBase + 0.2, z: jz, preferredKind: 'weapon', preferredWeapon: 'awm' },
    { x: jx - 6, y: jBase + 0.2, z: jz + 4, preferredKind: 'armor' },
    { x: jx + 6, y: jBase + 0.2, z: jz - 4, preferredKind: 'gloo' },
  );

  // =========================================================================
  // CITY 3: VARANASI — DASHASHWAMEDH GHAT & GANGA SETU
  // =========================================================================
  const [vx, vz] = cityCoords('varanasi');
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 });
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(30, 0.7, 7.6), bridgeMat);
  bridgeDeck.position.set(vx, 1.35, vz);
  bridgeDeck.castShadow = true;
  bridgeDeck.receiveShadow = true;
  group.add(bridgeDeck);
  for (const rz of [-3.4, 3.4]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(30, 1.0, 0.42), sandstoneMat);
    rail.position.set(vx, 2.15, vz + rz);
    group.add(rail);
    addBoxCollider(vx, 1.7, vz + rz, 30, 1.0, 0.42);
  }
  walkableSurfaces.push({
    minX: vx - 15,
    maxX: vx + 15,
    minZ: vz - 3.8,
    maxZ: vz + 3.8,
    heightFn: () => 1.7,
  });
  addWalkableBuilding(vx - 19, vz - 10, 8, 4.2, 8, sandstoneMat, undefined, 'south');
  addWalkableBuilding(vx - 19, vz + 9, 8, 4.4, 7.5, plasterCreamMat, awning2Mat, undefined);
  addWalkableBuilding(vx + 16, vz + 9, 8, 4.4, 7.5, terracottaMat, undefined, undefined);
  const ghatDome = new THREE.Mesh(new THREE.SphereGeometry(2.3, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), domeGoldMat);
  ghatDome.position.set(vx - 19, Math.max(0, groundHeightAt(vx - 19, vz - 10)) + 4.8, vz - 10);
  // Stepped Kashi Temple Shikhar Spire
  const vBase = Math.max(0, groundHeightAt(vx + 16, vz - 9));
  const shikhar1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 5.2), sandstoneMat);
  shikhar1.position.set(vx + 16, vBase + 1.8, vz - 9);
  const shikhar2 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.2, 4), domeGoldMat);
  shikhar2.position.set(vx + 16, vBase + 6.2, vz - 9);
  shikhar2.rotation.y = Math.PI / 4;
  group.add(ghatDome, shikhar1, shikhar2);
  addBoxCollider(vx + 16, vBase, vz - 9, 5.2, 6.0, 5.2);
  addTricolorFlagpole(vx + 12, vz + 6, 8.5);
  lootSpawns.push(
    { x: vx, y: 1.8, z: vz, preferredKind: 'weapon', preferredWeapon: 'ak47' },
    { x: vx - 16, y: Math.max(0, groundHeightAt(vx - 16, vz + 4)) + 0.2, z: vz + 4, preferredKind: 'medkit' },
    { x: vx + 16, y: Math.max(0, groundHeightAt(vx + 16, vz)) + 0.2, z: vz, preferredKind: 'gloo' },
  );

  // =========================================================================
  // CITY 4: MUMBAI — MARINE DRIVE & VAULTED GATEWAY OF INDIA
  // =========================================================================
  const [mx, mz] = cityCoords('mumbai');
  const mBase = Math.max(0, groundHeightAt(mx, mz));
  const { archGroup: gatewayArch, roofY: gwRoofY } = buildVaultedArchway(mx, mBase, mz - 1, 4.0, 2.2, 6.2, 2.4, sandstoneMat);
  for (const [tx, tz] of [[-4.8, -1.0], [4.8, -1.0], [-1.8, -1.0], [1.8, -1.0]]) {
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.6, 8), sandstoneMat);
    turret.position.set(tx, gwRoofY + 0.8, tz);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), domeGoldMat);
    cup.position.set(tx, gwRoofY + 1.55, tz);
    gatewayArch.add(turret, cup);
  }
  group.add(gatewayArch);
  addBoxCollider(mx - 4.0, mBase, mz - 1, 2.2, 7.2, 2.4);
  addBoxCollider(mx + 4.0, mBase, mz - 1, 2.2, 7.2, 2.4);
  addTricolorFlagpole(mx - 10, mz + 3, 9.0);
  addChaiDhabaStall(mx + 6, mz + 5, false);
  addWalkableBuilding(mx - 6, mz - 9, 9, 4.5, 8, plasterCreamMat, awning2Mat, 'east');
  addWalkableBuilding(mx + 9, mz - 7, 9, 4.8, 8, sandstoneMat, awning1Mat, 'south');
  addWalkableBuilding(mx, mz + 10, 11, 4.2, 7, terracottaMat, awning1Mat, 'north');
  addWalkableBuilding(mx - 16, mz + 2, 8, 4.6, 7.5, plasterCreamMat, awning2Mat, undefined);
  addWalkableBuilding(mx + 16, mz + 6, 8, 4.8, 7.5, sandstoneMat, undefined, undefined);
  addCrateCluster(mx, mz + 3, 3);
  lootSpawns.push(
    { x: mx, y: mBase + 0.2, z: mz + 2, preferredKind: 'weapon', preferredWeapon: 'scar' },
    { x: mx - 5, y: Math.max(0, groundHeightAt(mx - 5, mz + 4)) + 0.2, z: mz + 4, preferredKind: 'armor' },
    { x: mx + 6, y: Math.max(0, groundHeightAt(mx + 6, mz + 4)) + 0.2, z: mz + 4, preferredKind: 'grenade' },
  );

  // =========================================================================
  // CITY 5: BENGALURU — VIDHANA STRONGHOLD
  // =========================================================================
  const [bx, bz] = cityCoords('bengaluru');
  const bBase = Math.max(0, groundHeightAt(bx, bz));
  addWalkableBuilding(bx, bz - 11, 18, 5.4, 7, plasterCreamMat, undefined, 'south');
  addWalkableBuilding(bx - 11, bz + 2, 7, 4.6, 11, sandstoneMat, awning2Mat, 'east');
  addWalkableBuilding(bx + 11, bz + 2, 7, 4.6, 11, sandstoneMat, awning1Mat, 'north');
  addWalkableBuilding(bx, bz + 13, 9, 4.6, 7.2, terracottaMat, undefined, undefined);
  const vidhanaDome = new THREE.Mesh(new THREE.SphereGeometry(2.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), domeGoldMat);
  vidhanaDome.position.set(bx, bBase + 6.0, bz - 11);
  group.add(vidhanaDome);
  addTricolorFlagpole(bx, bz + 2, 9.0);
  addCrateCluster(bx, bz + 5, 2);
  lootSpawns.push(
    { x: bx, y: bBase + 0.2, z: bz, preferredKind: 'weapon', preferredWeapon: 'scar' },
    { x: bx - 5, y: bBase + 0.2, z: bz - 2, preferredKind: 'armor' },
    { x: bx + 5, y: bBase + 0.2, z: bz - 2, preferredKind: 'grenade' },
  );

  // =========================================================================
  // CITY 6: AMRITSAR — GOLDEN CITADEL
  // =========================================================================
  const [ax, az] = cityCoords('amritsar');
  const aBase = Math.max(0, groundHeightAt(ax, az));
  addWalkableBuilding(ax, az - 9, 10, 4.6, 7, plasterCreamMat, undefined, 'south');
  const goldenDome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), domeGoldMat);
  goldenDome.position.set(ax, aBase + 5.1, az - 9);
  group.add(goldenDome);
  addTricolorFlagpole(ax + 6, az - 2, 9.5);
  addChaiDhabaStall(ax + 6, az + 5, false);
  addWalkableBuilding(ax - 9, az + 5, 7, 4.0, 8, sandstoneMat, awning1Mat, 'east');
  addWalkableBuilding(ax + 11, az + 6, 8, 4.4, 7.5, terracottaMat, undefined, undefined);
  addCrateCluster(ax + 5, az + 2, 2);
  lootSpawns.push(
    { x: ax, y: aBase + 0.2, z: az + 2, preferredKind: 'weapon', preferredWeapon: 'ak47' },
    { x: ax - 4, y: aBase + 0.2, z: az + 4, preferredKind: 'armor' },
  );

  // =========================================================================
  // CITY 7: KOLKATA — HOWRAH SETU CANTILEVER ARCH & HOOGHLY DOCK
  // =========================================================================
  const [kx, kz] = cityCoords('kolkata');
  const kBase = Math.max(0, groundHeightAt(kx, kz));
  for (const s of [-1, 1]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.3, 9.4, 1.4), steelTrussMat);
    pylon.position.set(kx + s * 6.5, kBase + 4.7, kz - 2);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 0.45), steelTrussMat);
    strut.position.set(kx + s * 3.8, kBase + 5.8, kz - 2);
    strut.rotation.z = s * 0.62;
    group.add(pylon, strut);
    addBoxCollider(kx + s * 6.5, kBase, kz - 2, 1.5, 9.4, 1.5);
  }
  const trussSpan = new THREE.Mesh(new THREE.BoxGeometry(14.6, 1.1, 1.1), steelTrussMat);
  trussSpan.position.set(kx, kBase + 8.8, kz - 2);
  const deckSpan = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.45, 2.8), steelTrussMat);
  deckSpan.position.set(kx, kBase + 1.8, kz - 2);
  group.add(trussSpan, deckSpan);
  addTricolorFlagpole(kx, kz + 6, 9.0);
  addWalkableBuilding(kx - 7, kz - 8, 9, 4.4, 7, terracottaMat, awning2Mat, 'south');
  addWalkableBuilding(kx + 7, kz + 7, 9, 4.6, 7, plasterCreamMat, awning1Mat, 'north');
  addWalkableBuilding(kx - 15, kz + 4, 8, 4.5, 7, plasterCreamMat, undefined, undefined);
  addCrateCluster(kx, kz + 1, 2);
  lootSpawns.push(
    { x: kx, y: kBase + 0.2, z: kz + 3, preferredKind: 'weapon', preferredWeapon: 'm1887' },
    { x: kx + 4, y: kBase + 0.2, z: kz - 2, preferredKind: 'gloo' },
  );

  // =========================================================================
  // CITY 8: CHENNAI — MARINA COAST
  // =========================================================================
  const [cxCity, czCity] = cityCoords('chennai');
  const cBase = Math.max(0, groundHeightAt(cxCity, czCity));
  addWalkableBuilding(cxCity - 4, czCity - 8, 9, 5.0, 7, plasterCreamMat, awning2Mat, 'south');
  addWalkableBuilding(cxCity + 9, czCity + 5, 8, 4.6, 7.2, terracottaMat, undefined, undefined, true);
  addWalkableBuilding(cxCity - 12, czCity + 6, 8, 4.4, 7.2, sandstoneMat, awning1Mat, undefined);
  addTricolorFlagpole(cxCity + 6, czCity - 2, 9.0);
  addCrateCluster(cxCity - 5, czCity + 4, 2);
  lootSpawns.push(
    { x: cxCity - 2, y: cBase + 0.2, z: czCity + 2, preferredKind: 'weapon', preferredWeapon: 'mp40' },
    { x: cxCity + 3, y: cBase + 0.2, z: czCity, preferredKind: 'medkit' },
  );

  // =========================================================================
  // ALL REMAINING 23 INDIAN STATES & UTs: MORE ENTERABLE TOWN HOUSES + LOOT
  // =========================================================================
  const flagshipIds = new Set(['delhi', 'jaipur', 'varanasi', 'mumbai', 'bengaluru', 'amritsar', 'kolkata', 'chennai']);
  const pitchedStates = new Set(['jk', 'ladakh', 'hp', 'uk', 'sikkim', 'arunachal', 'meghalaya', 'nagaland', 'manipur', 'mizoram', 'goa', 'kerala', 'tripura']);
  DROP_ZONES.forEach((dz, idx) => {
    if (flagshipIds.has(dz.id)) return;
    const isPitched = pitchedStates.has(dz.id);
    const townSpecs: Array<[number, number, number, number, number, boolean]> = [
      [-8, -7, 8.2, 5.0, 7.2, true],
      [8, -6, 7.6, 4.4, 7.0, false],
      [-7, 8, 7.8, 4.6, 7.0, false],
    ];
    townSpecs.forEach(([ox, oz, w, h, d, hasAwning], j) => {
      const hx = dz.x + ox;
      const hz = dz.z + oz;
      if (!pointInIndia(hx, hz)) return;
      const mat =
        (idx + j) % 3 === 0 ? plasterCreamMat : (idx + j) % 3 === 1 ? sandstoneMat : terracottaMat;
      addWalkableBuilding(
        hx,
        hz,
        w,
        h,
        d,
        mat,
        hasAwning ? awning1Mat : undefined,
        j === 0 ? 'south' : undefined,
        isPitched,
      );
    });
    const base = Math.max(0, groundHeightAt(dz.x, dz.z));
    lootSpawns.push(
      { x: dz.x, y: base + 0.2, z: dz.z, preferredKind: 'weapon', preferredWeapon: idx % 2 === 0 ? 'ak47' : 'scar' },
      { x: dz.x + 3, y: base + 0.2, z: dz.z - 2, preferredKind: idx % 2 === 0 ? 'armor' : 'gloo' },
    );
  });

  // Central India / Highway Roadside Enterable Village Compounds
  const highwayVillages: Array<[number, number, boolean]> = [
    [-32, 10, false],
    [-18, -16, false],
    [-54, -8, true],
    [-25, 35, true],
    [18, -14, false],
    [-46, 22, false],
  ];
  highwayVillages.forEach(([vx0, vz0, pitched], i) => {
    if (pointInIndia(vx0, vz0)) {
      addWalkableBuilding(vx0, vz0, 8.2, 4.4, 7.2, i % 2 === 0 ? sandstoneMat : plasterCreamMat, awning1Mat, undefined, pitched);
      addCrateCluster(vx0 + 6, vz0 + 4, 2);
      const vy = Math.max(0, groundHeightAt(vx0 + 5, vz0 - 2));
      lootSpawns.push(
        { x: vx0 + 5, y: vy + 0.2, z: vz0 - 2, preferredKind: 'gloo' },
        { x: vx0 - 5, y: vy + 0.2, z: vz0 + 2, preferredKind: 'armor' },
      );
    }
  });

  // =========================================================================
  // INSTANCED INDIAN FOLIAGE (Neem/Banyan Inland + Coconut Palms Coastal!)
  // =========================================================================
  const treePositions: [number, number, number][] = [];
  const palmPositions: [number, number, number][] = [];
  for (let i = 0; i < 140; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const radius = 16 + ((i * 21.3) % 155);
    const tx = -30 + Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    if (!pointInIndia(tx, tz) || distanceToIndiaBorder(tx, tz) < 7) continue;
    if (distanceToGanga(tx, tz) < 10) continue;
    if (DROP_ZONES.some((dz2) => Math.hypot(tx - dz2.x, tz - dz2.z) < 20)) continue;
    if (tz > 18 || distanceToIndiaBorder(tx, tz) < 18) {
      palmPositions.push([tx, tz, 0.9 + (i % 4) * 0.16]);
    } else {
      treePositions.push([tx, tz, 0.85 + (i % 5) * 0.14]);
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 4.0, 7);
  trunkGeo.translate(0, 2.0, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, Math.max(1, treePositions.length));
  trunkInst.castShadow = true;

  const crownGeo = new THREE.DodecahedronGeometry(2.3, 1);
  crownGeo.translate(0, 4.7, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x2f6b2f, roughness: 0.85 });
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, Math.max(1, treePositions.length));
  crownInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  treePositions.forEach(([tx, tz, sc], idx) => {
    const ty = Math.max(0, groundHeightAt(tx, tz));
    dummy.position.set(tx, ty, tz);
    dummy.rotation.set(0, idx * 1.1, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    crownInst.setMatrixAt(idx, dummy.matrix);
    tint.setHSL(0.28 + (idx % 4) * 0.015, 0.48, 0.32 + (idx % 3) * 0.05);
    crownInst.setColorAt(idx, tint);
    addBoxCollider(tx, ty, tz, 0.9, 3.8, 0.9, true, true);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  group.add(trunkInst, crownInst);

  // Coastal Indian Coconut Palms (Curved Trunks + Radial Arching Fronds)
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5836, roughness: 0.88 });
  const palmLeafMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.76,
    side: THREE.DoubleSide,
  });
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72 });
  const frondGeo = new THREE.PlaneGeometry(0.75, 2.35, 1, 5);
  const fPos = frondGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const fy = fPos.getY(i) + 1.175;
    const t = fy / 2.35;
    // Arch outward and droop gracefully at tips
    fPos.setZ(i, t * t * -0.78);
    fPos.setX(i, fPos.getX(i) * (1 - t * 0.65));
  }
  frondGeo.translate(0, 1.175, 0);
  frondGeo.computeVertexNormals();

  palmPositions.forEach(([px, pz, sc], idx) => {
    const py = Math.max(0, groundHeightAt(px, pz));
    const palmGroup = new THREE.Group();
    palmGroup.position.set(px, py, pz);
    const lean = Math.sin(idx) * 0.14;

    const lowerSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * sc, 0.28 * sc, 2.9 * sc, 7), palmTrunkMat);
    lowerSeg.position.set(0, 1.45 * sc, 0);
    lowerSeg.rotation.z = lean * 0.6;
    const upperSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * sc, 0.19 * sc, 2.7 * sc, 7), palmTrunkMat);
    upperSeg.position.set(-Math.sin(lean * 0.6) * 0.55 * sc, 4.05 * sc, 0);
    upperSeg.rotation.z = lean * 1.1;
    palmGroup.add(lowerSeg, upperSeg);

    const crownY = 5.3 * sc;
    const crownX = -Math.sin(lean * 0.9) * 0.95 * sc;
    for (let f = 0; f < 6; f++) {
      const frondMesh = new THREE.Mesh(frondGeo, palmLeafMat);
      frondMesh.position.set(crownX, crownY, 0);
      frondMesh.rotation.order = 'YXZ';
      frondMesh.rotation.y = (f / 6) * Math.PI * 2 + (idx % 3) * 0.35;
      frondMesh.rotation.x = 1.08;
      frondMesh.scale.setScalar(sc);
      palmGroup.add(frondMesh);
    }
    const nuts = new THREE.Mesh(new THREE.SphereGeometry(0.24 * sc, 6, 5), coconutMat);
    nuts.position.set(crownX, crownY - 0.12 * sc, 0);
    palmGroup.add(nuts);

    group.add(palmGroup);
    addBoxCollider(px, py, pz, 0.7, 4.5, 0.7, true, true);
  });

  // =========================================================================
  // DRIVEABLE INDIAN VEHICLES (Across Indian Cities)
  // =========================================================================
  const vehiclePlacements: Array<{ kind: 'tuktuk' | 'jeep'; x: number; z: number; yaw: number }> = [
    { kind: 'tuktuk', x: dx - 8, z: dz + 14, yaw: 0.8 },
    { kind: 'tuktuk', x: mx + 6, z: mz - 12, yaw: -0.5 },
    { kind: 'tuktuk', x: vx - 8, z: vz + 12, yaw: 1.5 },
    { kind: 'jeep', x: jx + 12, z: jz + 10, yaw: 0.4 },
    { kind: 'jeep', x: bx + 10, z: bz - 14, yaw: -1.2 },
  ];

  vehiclePlacements.forEach((vp, i) => {
    const mesh = vp.kind === 'tuktuk' ? createTukTukMesh() : createJeepMesh();
    const y = Math.max(0, groundHeightAt(vp.x, vp.z));
    mesh.position.set(vp.x, y, vp.z);
    mesh.rotation.y = vp.yaw;
    group.add(mesh);
    vehicles.push({
      id: `veh-${i}`,
      kind: vp.kind,
      mesh,
      x: vp.x,
      y,
      z: vp.z,
      yaw: vp.yaw,
      speed: 0,
      maxSpeed: vp.kind === 'jeep' ? 24 : 19,
      driverId: null,
    });
  });

  const dispose = () => {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material.dispose();
        }
      }
    });
  };

  return {
    group,
    colliders,
    walkableSurfaces,
    vehicles,
    lootSpawns,
    animatedFlags,
    oceanMesh,
    dispose,
  };
}
