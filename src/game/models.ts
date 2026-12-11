import * as THREE from 'three';
import {
  getBallisticArmorTexture,
  getClothBumpTexture,
  getRealisticFaceTexture,
  getSkinMicroBumpTexture,
  getUniformCamoTexture,
  getWeaponSkinTexture,
} from './textures';
import type { CharacterProfile, EmoteId, GlooSkinSpec, GunSkinSpec, WeaponId } from './types';

export interface CombatMotionParams {
  speedNorm: number;
  sprint: boolean;
  crouch: boolean;
  dash: boolean;
  grounded: boolean;
  ads: boolean;
  reloadFrac: number;
  walkPhase: number;
  time: number;
  fireKick?: number;
  hitFlinch?: number;
  dyingFrac?: number;
  strafeTilt?: number;
  parachuteSway?: number;
}

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  waistPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponMount: THREE.Group;
  parachute: THREE.Group;
  muzzlePoint: THREE.Object3D;
  setWeapon: (weaponId: WeaponId | null, skin?: GunSkinSpec) => void;
  setArmorVisual: (vestLevel: number, helmetLevel: number) => void;
  setMuzzleFlash: (intensity: number, colorHex?: number) => void;
  setEmoteAnimation: (emoteId: EmoteId | null, elapsed: number) => void;
  setCombatMotion: (opts: CombatMotionParams) => void;
  dispose: () => void;
}

export function createWeaponMesh(weaponId: WeaponId, skin?: GunSkinSpec): THREE.Group {
  const group = new THREE.Group();
  const hasSkin = Boolean(skin && skin.rarity !== 'Standard');
  const skinTex = getWeaponSkinTexture(skin);

  const darkMetal = new THREE.MeshStandardMaterial({
    color: hasSkin ? skin!.primaryHex : 0x1e293b,
    map: hasSkin ? skinTex : null,
    roughness: skin?.isEvo ? 0.2 : 0.34,
    metalness: skin?.isEvo ? 0.85 : 0.78,
    emissive: skin?.isEvo ? skin!.primaryHex : hasSkin ? skin!.primaryHex : 0x000000,
    emissiveIntensity: skin?.isEvo ? 0.35 : hasSkin ? 0.14 : 0,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: hasSkin ? 0xffffff : (skin?.accentHex ?? 0xb45309),
    map: skinTex,
    roughness: skin?.isEvo ? 0.16 : 0.28,
    metalness: skin?.isEvo ? 0.82 : 0.62,
    emissive: skin?.isEvo ? 0xff1e42 : hasSkin ? skin!.accentHex : 0x000000,
    emissiveMap: hasSkin ? skinTex : undefined,
    emissiveIntensity: skin?.isEvo ? 0.72 : hasSkin ? 0.36 : 0,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: hasSkin ? 0xffffff : 0x7c2d12,
    map: hasSkin ? skinTex : null,
    roughness: hasSkin ? 0.35 : 0.6,
    metalness: hasSkin ? 0.55 : 0.08,
    emissive: hasSkin ? skin!.primaryHex : 0x000000,
    emissiveIntensity: hasSkin ? 0.22 : 0,
  });

  const oliveMat = new THREE.MeshStandardMaterial({
    color: hasSkin ? 0xffffff : 0x365314,
    map: hasSkin ? skinTex : null,
    roughness: 0.38,
    metalness: hasSkin ? 0.55 : 0.35,
    emissive: hasSkin ? skin!.primaryHex : 0x000000,
    emissiveIntensity: hasSkin ? 0.2 : 0,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: hasSkin ? skin!.accentHex : 0xdbeafe,
    map: hasSkin ? skinTex : null,
    roughness: 0.18,
    metalness: 0.92,
    emissive: hasSkin ? skin!.accentHex : 0x000000,
    emissiveIntensity: hasSkin ? 0.28 : 0,
  });

  const addEvoAura = (zCenter: number) => {
    if (!skin || skin.rarity === 'Standard' || skin.rarity === 'Rare') return;
    const railMat = new THREE.MeshStandardMaterial({
      color: skin.accentHex,
      emissive: skin.isEvo ? 0xff1e42 : skin.accentHex,
      emissiveIntensity: skin.isEvo ? 1.1 : 0.55,
      roughness: 0.2,
    });
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.36), railMat);
    topRail.position.set(0, 0.115, zCenter);
    group.add(topRail);

    if (skin.isEvo) {
      // Predatory Cobra glowing muzzle crown & side fangs
      const fangL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.055, 0.24), railMat);
      fangL.position.set(-0.048, 0.06, zCenter + 0.06);
      const fangR = fangL.clone();
      fangR.position.x = 0.048;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 8, 16), railMat);
      halo.position.set(0, 0.06, zCenter + 0.36);
      group.add(fangL, fangR, halo);
    }
  };

  if (weaponId === 'pan') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.34, 8), woodMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.z = 0.12;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.045, 16), hasSkin ? accentMat : darkMetal);
    disc.rotation.x = Math.PI / 2;
    disc.position.z = 0.39;
    group.add(handle, disc);
    group.scale.setScalar(1.18);
    return group;
  }

  if (weaponId === 'deagle') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.082, 0.34), hasSkin ? accentMat : chromeMat);
    slide.position.set(0, 0.06, 0.13);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.14, 0.088), darkMetal);
    grip.position.set(0, -0.02, 0.02);
    grip.rotation.x = 0.22;
    group.add(slide, grip);
    addEvoAura(0.14);
    group.scale.setScalar(1.18);
    return group;
  }

  if (weaponId === 'awm' || weaponId === 'kar98k') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.12, 0.68), weaponId === 'kar98k' ? woodMat : oliveMat);
    body.position.set(0, 0.04, 0.24);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.82, 10), accentMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.072, 0.78);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.32, 10), darkMetal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.148, 0.28);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.125, 0.26), weaponId === 'kar98k' ? woodMat : oliveMat);
    stock.position.set(0, 0.02, -0.14);
    group.add(body, barrel, scope, stock);
    addEvoAura(0.32);
    group.scale.setScalar(1.2);
    return group;
  }

  if (weaponId === 'm1887' || weaponId === 'm1014') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.44), hasSkin ? accentMat : woodMat);
    receiver.position.set(0, 0.03, 0.16);
    const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 10), accentMat);
    barrel1.rotation.x = Math.PI / 2;
    barrel1.position.set(weaponId === 'm1887' ? -0.025 : 0, 0.062, 0.52);
    group.add(receiver, barrel1);
    if (weaponId === 'm1887') {
      const barrel2 = barrel1.clone();
      barrel2.position.x = 0.025;
      group.add(barrel2);
    } else {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 10), darkMetal);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(0, 0.025, 0.46);
      group.add(tube);
    }
    addEvoAura(0.24);
    group.scale.setScalar(1.22);
    return group;
  }

  if (weaponId === 'mp40' || weaponId === 'ump' || weaponId === 'p90') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(weaponId === 'p90' ? 0.088 : 0.068, 0.105, 0.44),
      hasSkin ? accentMat : darkMetal,
    );
    body.position.set(0, 0.04, 0.18);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.022, 0.3, 10), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.056, 0.5);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.23, 0.052), accentMat);
    if (weaponId === 'p90') {
      mag.position.set(0, 0.1, 0.22);
      mag.scale.set(1.4, 0.3, 4.2);
    } else {
      mag.position.set(0, -0.095, 0.24);
      mag.rotation.x = 0.1;
    }
    group.add(body, barrel, mag);
    addEvoAura(0.22);
    group.scale.setScalar(1.25);
    return group;
  }

  // AK-47 / SCAR-L / M4A1 / GROZA / Woodpecker / M249
  const isAk = weaponId === 'ak47' || weaponId === 'woodpecker';
  const receiverMat = hasSkin
    ? accentMat
    : isAk
      ? woodMat
      : new THREE.MeshStandardMaterial({ color: weaponId === 'groza' ? 0x334155 : 0xd9a036, roughness: 0.38, metalness: 0.45 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.12, 0.56), receiverMat);
  body.position.set(0, 0.04, 0.22);
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.026, weaponId === 'woodpecker' ? 0.62 : 0.48, 10),
    hasSkin ? chromeMat : darkMetal,
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.062, 0.62);
  const mag = new THREE.Mesh(
    new THREE.BoxGeometry(weaponId === 'm249' ? 0.13 : 0.048, weaponId === 'm249' ? 0.17 : 0.22, weaponId === 'm249' ? 0.13 : 0.072),
    hasSkin ? accentMat : darkMetal,
  );
  mag.position.set(0, -0.085, 0.3);
  mag.rotation.x = weaponId === 'm249' ? 0 : 0.25;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.105, 0.23), hasSkin ? darkMetal : isAk ? woodMat : darkMetal);
  stock.position.set(0, 0.02, -0.1);
  group.add(body, barrel, mag, stock);
  addEvoAura(0.28);
  group.scale.setScalar(1.22);
  return group;
}

const BEARDED_CHARACTERS = new Set(['veer', 'rana', 'kabir', 'vikram']);
const FEMALE_CHARACTERS = new Set(['kavya', 'meera', 'zoya', 'roshni']);

let cachedSapiPlateGeo: THREE.ExtrudeGeometry | null = null;
function getSapiPlateGeometry(): THREE.ExtrudeGeometry {
  if (cachedSapiPlateGeo) return cachedSapiPlateGeo;
  const shape = new THREE.Shape();
  // Shooter's cut hexagonal SAPI ballistic plate silhouette
  shape.moveTo(-0.085, 0.145);
  shape.lineTo(0.085, 0.145);
  shape.lineTo(0.138, 0.045);
  shape.lineTo(0.132, -0.145);
  shape.lineTo(-0.132, -0.145);
  shape.lineTo(-0.138, 0.045);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.011,
    bevelThickness: 0.01,
  });
  geo.center();
  cachedSapiPlateGeo = geo;
  return geo;
}

function buildTricolorPatchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ff9933';
  ctx.fillRect(0, 0, 96, 21);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 21, 96, 22);
  ctx.fillStyle = '#138808';
  ctx.fillRect(0, 43, 96, 21);
  ctx.strokeStyle = '#000080';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(48, 32, 7.5, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
let cachedTricolorPatch: THREE.CanvasTexture | null = null;
function getTricolorPatch(): THREE.CanvasTexture {
  if (!cachedTricolorPatch) cachedTricolorPatch = buildTricolorPatchTexture();
  return cachedTricolorPatch;
}

export function createCharacterRig(profile: CharacterProfile): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const waistPivot = new THREE.Group();
  waistPivot.position.y = 0.94;
  bodyPivot.add(waistPivot);
  root.add(bodyPivot);

  const isFemale = FEMALE_CHARACTERS.has(profile.id);
  const hasBeard = BEARDED_CHARACTERS.has(profile.id);

  const uniformTex = getUniformCamoTexture(profile.primaryColor, profile.secondaryColor);
  const clothBump = getClothBumpTexture();
  const skinBump = getSkinMicroBumpTexture();
  const faceTex = getRealisticFaceTexture(profile.skinColor, hasBeard);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: profile.skinColor,
    bumpMap: skinBump,
    bumpScale: 0.0035,
    roughness: 0.54,
    metalness: 0.02,
    sheen: 0.16,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xffd2b8),
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: faceTex,
    bumpMap: skinBump,
    bumpScale: 0.0025,
    roughness: 0.48,
    metalness: 0.02,
    sheen: 0.14,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(0xffd2b8),
  });
  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: uniformTex,
    bumpMap: clothBump,
    bumpScale: 0.012,
    roughness: 0.72,
    metalness: 0.06,
    sheen: 0.36,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color(0xe2e8f0),
  });
  const solidAccentMat = new THREE.MeshPhysicalMaterial({
    color: profile.primaryColor,
    bumpMap: clothBump,
    bumpScale: 0.009,
    roughness: 0.56,
    metalness: 0.14,
    sheen: 0.28,
    sheenRoughness: 0.75,
  });
  const secondaryMat = new THREE.MeshPhysicalMaterial({
    color: profile.secondaryColor,
    map: uniformTex,
    bumpMap: clothBump,
    bumpScale: 0.012,
    roughness: 0.74,
    metalness: 0.08,
    sheen: 0.32,
    sheenRoughness: 0.82,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    bumpMap: clothBump,
    bumpScale: 0.008,
    roughness: 0.66,
    metalness: 0.18,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x222329,
    bumpMap: clothBump,
    bumpScale: 0.007,
    roughness: 0.46,
    metalness: 0.26,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44a,
    roughness: 0.26,
    metalness: 0.85,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x141215,
    roughness: 0.82,
    metalness: 0.04,
  });

  // =========================================================================
  // ANATOMICAL LEGS (Sculpted Quad/Calf Lathe, Tactical Kneepad & Lug Boots)
  // =========================================================================
  const thighProfile = [
    new THREE.Vector2(0.0, -0.4),
    new THREE.Vector2(0.064, -0.39),
    new THREE.Vector2(0.075, -0.27),
    new THREE.Vector2(0.095, -0.14),
    new THREE.Vector2(0.096, -0.02),
    new THREE.Vector2(0.0, 0.0),
  ];
  const calfProfile = [
    new THREE.Vector2(0.0, -0.73),
    new THREE.Vector2(0.052, -0.72),
    new THREE.Vector2(0.064, -0.61),
    new THREE.Vector2(0.076, -0.52),
    new THREE.Vector2(0.068, -0.42),
    new THREE.Vector2(0.0, -0.41),
  ];
  const thighGeo = new THREE.LatheGeometry(thighProfile, 14);
  const calfGeo = new THREE.LatheGeometry(calfProfile, 14);

  const hipOffset = isFemale ? 0.112 : 0.12;
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * hipOffset, 0.88, 0);

    const thigh = new THREE.Mesh(thighGeo, secondaryMat);
    thigh.scale.set(0.95, 1, 1.06);
    thigh.castShadow = true;

    const cargoPocket = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.145, 0.105), leatherMat);
    cargoPocket.position.set(side * 0.084, -0.21, 0.006);
    const pocketFlap = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.108), darkMat);
    pocketFlap.position.set(side * 0.085, -0.15, 0.006);

    // Thigh holster strap on right leg
    if (side === 1) {
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.089, 0.085, 0.028, 14), darkMat);
      strap.scale.set(0.98, 1, 1.08);
      strap.position.set(0, -0.19, 0);
      leg.add(strap);
    }

    // Hard-shell tactical kneepad + rear strap
    const kneeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.066, 12, 8, -0.9, 1.8, 0.35, 1.6),
      leatherMat,
    );
    kneeCap.rotation.y = Math.PI / 2;
    kneeCap.position.set(0, -0.41, 0.025);
    kneeCap.castShadow = true;
    const kneeBand = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.066, 0.042, 12), darkMat);
    kneeBand.position.set(0, -0.41, 0);

    const shin = new THREE.Mesh(calfGeo, secondaryMat);
    shin.scale.set(0.96, 1, 1.05);
    shin.castShadow = true;

    // Sculpted Combat Boot: Padded Shaft + Foot Vamp + Lace Rib + Heel + Lug Sole
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.058, 0.125, 12), darkMat);
    bootShaft.position.set(0, -0.755, 0.006);
    const bootUpper = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.072, 0.235), darkMat);
    bootUpper.position.set(0, -0.822, 0.046);
    bootUpper.castShadow = true;
    const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), darkMat);
    bootToe.scale.set(1.0, 0.65, 1.28);
    bootToe.position.set(0, -0.825, 0.135);
    const laceRib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.11), leatherMat);
    laceRib.position.set(0, -0.79, 0.065);
    laceRib.rotation.x = 0.42;
    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.026, 0.275), leatherMat);
    bootSole.position.set(0, -0.865, 0.058);
    const bootHeel = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.032, 0.085), leatherMat);
    bootHeel.position.set(0, -0.858, -0.036);

    leg.add(
      thigh,
      cargoPocket,
      pocketFlap,
      kneeCap,
      kneeBand,
      shin,
      bootShaft,
      bootUpper,
      bootToe,
      laceRib,
      bootSole,
      bootHeel,
    );
    return leg;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // =========================================================================
  // ANATOMICAL TORSO (Sculpted Lathe Torso + Tactical Rig & Belt)
  // =========================================================================
  const torsoWidthScale = isFemale ? 0.96 : 1.09;
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.168, 0.16, 14), secondaryMat);
  pelvis.scale.set(torsoWidthScale, 1, 0.72);
  pelvis.position.y = 0.89;
  pelvis.castShadow = true;

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.188, 0.065, 14), leatherMat);
  belt.scale.set(torsoWidthScale, 1, 0.74);
  belt.position.y = 0.96;
  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.056, 0.025), brassMat);
  beltBuckle.position.set(0, 0.96, 0.142);
  bodyPivot.add(beltBuckle);

  for (const px of [-0.135, 0.135]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.095, 0.065), darkMat);
    pouch.position.set(px, 0.96, 0.138);
    bodyPivot.add(pouch);
  }

  const torsoProfile = isFemale
    ? [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.165, 0.02),
        new THREE.Vector2(0.148, 0.16),
        new THREE.Vector2(0.195, 0.34),
        new THREE.Vector2(0.205, 0.48),
        new THREE.Vector2(0.148, 0.55),
        new THREE.Vector2(0.072, 0.57),
        new THREE.Vector2(0.0, 0.57),
      ]
    : [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.172, 0.02),
        new THREE.Vector2(0.164, 0.16),
        new THREE.Vector2(0.214, 0.34),
        new THREE.Vector2(0.232, 0.48),
        new THREE.Vector2(0.162, 0.55),
        new THREE.Vector2(0.076, 0.57),
        new THREE.Vector2(0.0, 0.57),
      ];
  const chest = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 16), primaryMat);
  chest.scale.set(torsoWidthScale, 1, 0.67);
  chest.position.y = 0.02;
  chest.castShadow = true;

  // Mandibular collar seam + light tactical chest rig + Tricolor shoulder patch
  const shirtCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.11, 0.055, 14), solidAccentMat);
  shirtCollar.position.set(0, 0.56, 0);

  const rigChest = new THREE.Mesh(new THREE.CylinderGeometry(0.198, 0.178, 0.25, 14), leatherMat);
  rigChest.scale.set(torsoWidthScale * 0.96, 1, 0.68);
  rigChest.position.set(0, 0.31, 0.015);
  const rigStrapL = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.12, 0.145), darkMat);
  rigStrapL.position.set(-0.115 * torsoWidthScale, 0.49, 0.006);
  const rigStrapR = rigStrapL.clone();
  rigStrapR.position.x = 0.115 * torsoWidthScale;
  const chestPtt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.072, 0.028), darkMat);
  chestPtt.position.set(-0.105 * torsoWidthScale, 0.42, 0.132);
  const knifeSheath = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.145, 0.028), leatherMat);
  knifeSheath.position.set(0.115 * torsoWidthScale, 0.36, 0.132);
  knifeSheath.rotation.z = -0.18;
  const knifeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.07, 8), brassMat);
  knifeHandle.position.set(0.13 * torsoWidthScale, 0.44, 0.134);
  knifeHandle.rotation.z = -0.18;
  const radioWhip = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.009, 0.3, 6), darkMat);
  radioWhip.position.set(-0.185, 0.6, -0.085);

  const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.2, 0.095, 14), primaryMat);
  shoulders.scale.set(torsoWidthScale * 1.03, 1, 0.58);
  shoulders.position.y = 0.505;
  shoulders.castShadow = true;

  const shoulderFlagPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(0.068, 0.044),
    new THREE.MeshStandardMaterial({ map: getTricolorPatch(), roughness: 0.62 }),
  );
  shoulderFlagPatch.position.set(torsoWidthScale * 0.238, 0.495, 0.01);
  shoulderFlagPatch.rotation.y = Math.PI / 2;

  // Compact tactical assault pack
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.115), darkMat);
  backpack.position.set(0, 0.32, -0.175);
  backpack.castShadow = true;
  const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.04), leatherMat);
  packPocket.position.set(0, 0.24, -0.238);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, 0.145, 14), skinMat);
  neck.position.y = 0.595;

  // =========================================================================
  // SCULPTED 3D HUMAN HEAD (3D Eyes + Eyelids + Nose + Jaw + Hairstyles)
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.745, 0);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.138, 22, 18), skinMat);
  cranium.scale.set(0.9, 1.09, 0.96);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Curved face mask facing +Z: phi=0 sits on -X in SphereGeometry, so +PI/2 puts -X onto +Z
  const faceMask = new THREE.Mesh(
    new THREE.SphereGeometry(0.1402, 24, 18, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.17, Math.PI * 0.66),
    faceMat,
  );
  faceMask.scale.set(0.9, 1.09, 0.96);
  faceMask.rotation.y = Math.PI / 2;
  headGroup.add(faceMask);

  // Sculpted 3D Eyebrows & Brow Ridge
  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.022, 0.032), skinMat);
  browRidge.position.set(0, 0.038, 0.116);
  for (const side of [-1, 1]) {
    const browHair = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.009, 0.016), hairMat);
    browHair.position.set(side * 0.044, 0.041, 0.129);
    browHair.rotation.z = -side * 0.09;
    browHair.rotation.y = side * 0.22;
    headGroup.add(browHair);
  }

  // Sculpted 3D Eyes (Sclera, Dark Umber Iris, Pupil, Glossy Cornea & Blinking Eyelids)
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.22 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x3b2213, roughness: 0.18 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.12 });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.24,
  });

  const eyelids: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.041, 0.017, 0.115);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), scleraMat);
    eyeball.scale.set(1.02, 0.86, 0.9);
    const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, 12), irisMat);
    iris.rotation.x = Math.PI / 2;
    iris.position.z = 0.0138;
    const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.0045, 10), pupilMat);
    pupil.rotation.x = Math.PI / 2;
    pupil.position.z = 0.0144;
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.0166, 12, 10), corneaMat);
    cornea.scale.set(1.02, 0.86, 0.9);

    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0175, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      skinMat,
    );
    upperLid.scale.set(1.08, 0.92, 0.96);
    upperLid.rotation.x = -0.78;
    eyelids.push(upperLid);

    eyePivot.add(eyeball, iris, pupil, cornea, upperLid);
    headGroup.add(eyePivot);
  }

  // Nose bridge + sculpted tip + cheek planes + defined jawline & ears
  const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.048, 10), skinMat);
  noseBridge.position.set(0, 0.009, 0.131);
  noseBridge.rotation.x = -0.24;

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 10, 8), skinMat);
  noseTip.scale.set(1.04, 0.85, 1.15);
  noseTip.position.set(0, -0.013, 0.142);

  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), skinMat);
  cheekL.scale.set(1.08, 0.75, 0.65);
  cheekL.position.set(-0.056, -0.018, 0.104);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.056;

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.056, 0.088), skinMat);
  jaw.position.set(0, -0.088, 0.048);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), skinMat);
  chin.scale.set(0.98, 0.78, 0.95);
  chin.position.set(0, -0.098, 0.072);

  // 3D Sculpted Beard & Mustache for bearded male soldiers
  if (hasBeard) {
    const beardJaw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.094, 0.068, 0.072, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
      hairMat,
    );
    beardJaw.scale.set(1.02, 1, 1.18);
    beardJaw.position.set(0, -0.086, 0.038);
    const chinBeard = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), hairMat);
    chinBeard.scale.set(0.96, 0.78, 0.96);
    chinBeard.position.set(0, -0.102, 0.074);
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.011, 0.022), hairMat);
    stache.position.set(0, -0.034, 0.127);
    headGroup.add(beardJaw, chinBeard, stache);
  }

  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), skinMat);
  earL.scale.set(0.42, 1.15, 0.76);
  earL.position.set(-0.123, -0.004, -0.008);
  const earInnerL = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), leatherMat);
  earInnerL.scale.set(0.35, 0.85, 0.55);
  earInnerL.position.set(-0.127, -0.004, -0.004);
  const earR = earL.clone();
  earR.position.x = 0.123;
  const earInnerR = earInnerL.clone();
  earInnerR.position.x = 0.127;

  // Emote spoken-voice wave ring around operator's collar/head
  const voiceWaveMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
  });
  const voiceWaveRing = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 24), voiceWaveMat);
  voiceWaveRing.rotation.x = Math.PI / 2;
  voiceWaveRing.position.set(0, -0.14, 0.04);
  voiceWaveRing.visible = false;

  headGroup.add(
    browRidge,
    noseBridge,
    noseTip,
    cheekL,
    cheekR,
    jaw,
    chin,
    earL,
    earInnerL,
    earR,
    earInnerR,
    voiceWaveRing,
  );

  // Distinct 3D Sculpted Hairstyles per character
  if (profile.headgear !== 'turban') {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.142, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
    );
    hair.scale.set(0.915, 1.09, 0.975);
    hair.position.set(0, 0.016, -0.01);
    hair.rotation.x = -0.24;
    headGroup.add(hair);

    if (profile.id === 'veer' || profile.id === 'vikram') {
      // Swept textured commando hair crest
      for (let t = -2; t <= 2; t++) {
        const lock = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.095), hairMat);
        lock.position.set(t * 0.025, 0.132 - Math.abs(t) * 0.008, 0.032);
        lock.rotation.x = -0.25;
        lock.rotation.z = t * -0.08;
        headGroup.add(lock);
      }
    } else if (profile.id === 'kavya') {
      // Sleek high ponytail + side-swept bangs
      const bangsL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.044, 0.038), hairMat);
      bangsL.position.set(-0.056, 0.092, 0.098);
      bangsL.rotation.z = 0.28;
      const bangsR = bangsL.clone();
      bangsR.position.x = 0.056;
      bangsR.rotation.z = -0.28;
      const ponytail = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.018, 0.21, 10), hairMat);
      ponytail.position.set(0, -0.025, -0.165);
      ponytail.rotation.x = 0.42;
      headGroup.add(bangsL, bangsR, ponytail);
    } else if (isFemale) {
      // Tactical side-parted locks + low braided bun
      const backBun = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), hairMat);
      backBun.scale.set(0.95, 1.05, 1.12);
      backBun.position.set(0, 0.01, -0.148);
      for (const side of [-1, 1]) {
        const strand = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.09, 0.042), hairMat);
        strand.position.set(side * 0.114, 0.018, 0.054);
        strand.rotation.z = side * 0.14;
        headGroup.add(strand);
      }
      headGroup.add(backBun);
    }
  }

  // Snug headgear calibrated tightly to r=0.138 head radius (zero floating gaps)
  if (profile.headgear === 'bandana') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.136, 0.138, 0.052, 18), solidAccentMat);
    band.scale.set(0.92, 1, 0.99);
    band.position.set(0, 0.068, -0.004);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), solidAccentMat);
    knot.position.set(0, 0.062, -0.142);
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.09, 0.014), solidAccentMat);
    tailL.position.set(-0.018, 0.018, -0.15);
    tailL.rotation.set(0.24, 0, 0.18);
    const tailR = tailL.clone();
    tailR.position.x = 0.018;
    tailR.rotation.z = -0.18;
    headGroup.add(band, knot, tailL, tailR);
  } else if (profile.headgear === 'visor') {
    const visorGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.137, 0.137, 0.036, 18, 1, true, -0.82, 1.64),
      new THREE.MeshPhysicalMaterial({
        color: 0xf59e0b,
        roughness: 0.12,
        metalness: 0.72,
        clearcoat: 1,
        side: THREE.DoubleSide,
      }),
    );
    visorGlass.position.set(0, 0.024, 0.008);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.02), darkMat);
    bridge.position.set(0, 0.024, 0.144);
    headGroup.add(visorGlass, bridge);
  } else if (profile.headgear === 'beret') {
    const beretCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.132, 0.064, 18), solidAccentMat);
    beretCrown.scale.set(0.96, 1, 1.0);
    beretCrown.position.set(0.018, 0.114, -0.006);
    beretCrown.rotation.z = -0.18;
    const beretBand = new THREE.Mesh(new THREE.CylinderGeometry(0.134, 0.134, 0.022, 18), darkMat);
    beretBand.scale.set(0.93, 1, 0.99);
    beretBand.position.set(0, 0.082, -0.004);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.032, 0.012), brassMat);
    crest.position.set(-0.03, 0.115, 0.128);
    headGroup.add(beretCrown, beretBand, crest);
  } else if (profile.headgear === 'turban') {
    const turbanMat = new THREE.MeshPhysicalMaterial({
      color: profile.primaryColor,
      bumpMap: clothBump,
      bumpScale: 0.01,
      roughness: 0.65,
      sheen: 0.35,
    });
    const wrapBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.148, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
      turbanMat,
    );
    wrapBase.scale.set(0.96, 1.08, 1.02);
    wrapBase.position.y = 0.036;
    const foldL = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.026, 8, 18), turbanMat);
    foldL.rotation.x = Math.PI / 2 - 0.22;
    foldL.rotation.y = 0.28;
    foldL.position.set(0, 0.066, 0.006);
    const foldR = foldL.clone();
    foldR.rotation.y = -0.28;
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.036, 0.014), brassMat);
    badge.position.set(0, 0.094, 0.148);
    headGroup.add(wrapBase, foldL, foldR, badge);
  } else if (profile.headgear === 'scarf') {
    const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.125, 0.095, 16), solidAccentMat);
    scarf.position.set(0, -0.115, 0.006);
    const goggleStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.138, 0.032, 16), darkMat);
    goggleStrap.scale.set(0.92, 1, 0.99);
    goggleStrap.position.set(0, 0.072, -0.004);
    const goggleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.048, 0.046), darkMat);
    goggleFrame.position.set(0, 0.074, 0.124);
    const goggleLens = new THREE.Mesh(
      new THREE.BoxGeometry(0.172, 0.038, 0.049),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, metalness: 0.72, roughness: 0.16, clearcoat: 1 }),
    );
    goggleLens.position.set(0, 0.074, 0.126);
    headGroup.add(scarf, goggleStrap, goggleFrame, goggleLens);
  } else if (profile.headgear === 'headset') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), hairMat);
    bun.position.set(0, 0.018, -0.148);
    const cupMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.32 });
    const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.032, 12), cupMat);
    cupL.rotation.z = Math.PI / 2;
    cupL.position.set(-0.134, 0.002, -0.006);
    const cupR = cupL.clone();
    cupR.position.x = 0.134;
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.013, 6, 18, Math.PI), solidAccentMat);
    headband.position.set(0, 0.012, -0.006);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.115), darkMat);
    boom.position.set(-0.11, -0.048, 0.056);
    boom.rotation.y = 0.25;
    headGroup.add(bun, cupL, cupR, headband, boom);
  } else {
    const tacticalCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.143, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      secondaryMat,
    );
    tacticalCap.scale.set(0.92, 1.04, 0.99);
    tacticalCap.position.set(0, 0.025, -0.004);
    const capBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.136, 0.142, 0.014, 14, 1, false, -0.78, 1.56),
      darkMat,
    );
    capBrim.position.set(0, 0.054, 0.064);
    capBrim.rotation.x = 0.14;
    headGroup.add(tacticalCap, capBrim);
  }

  // =========================================================================
  // ANATOMICAL ARMS (Deltoid + Tapered Sleeve + Forearm + Fingered Glove)
  // =========================================================================
  const upperArmGeo = new THREE.CylinderGeometry(0.068, 0.056, 0.25, 12);
  const forearmGeo = new THREE.CylinderGeometry(0.055, 0.043, 0.24, 12);

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    const shoulderX = (isFemale ? 0.265 : 0.3) * side;
    arm.position.set(shoulderX, 0.5, 0);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 10), primaryMat);
    deltoid.scale.set(0.96, 1.08, 0.96);
    deltoid.castShadow = true;

    const upperSleeve = new THREE.Mesh(upperArmGeo, primaryMat);
    upperSleeve.position.y = -0.125;
    upperSleeve.castShadow = true;

    const elbowPad = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), leatherMat);
    elbowPad.scale.set(0.9, 1.05, 0.95);
    elbowPad.position.set(0, -0.25, -0.012);

    const sleeveCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.028, 12), solidAccentMat);
    sleeveCuff.position.y = -0.245;

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.y = -0.36;
    forearm.castShadow = true;

    if (side === -1) {
      const tacWatch = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.024, 12), darkMat);
      tacWatch.position.y = -0.455;
      arm.add(tacWatch);
    }

    // Multi-part tactical glove (palm, knuckle guard, thumb, finger curl)
    const glove = new THREE.Group();
    glove.position.set(0, -0.49, 0.008);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.088, 0.078), darkMat);
    palm.castShadow = true;
    const knuckleBar = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.024, 0.042), leatherMat);
    knuckleBar.position.set(0, 0.012, 0.028);
    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.044, 0.062), darkMat);
    fingers.position.set(0, -0.052, 0.01);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.052, 0.032), darkMat);
    thumb.position.set(-side * 0.038, -0.012, 0.028);
    thumb.rotation.z = side * 0.35;
    glove.add(palm, knuckleBar, fingers, thumb);

    arm.add(deltoid, upperSleeve, elbowPad, sleeveCuff, forearm, glove);
    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(-0.04, -0.49, 0.12);
  weaponMount.rotation.x = -Math.PI / 2;
  rightArm.add(weaponMount);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.07, 0.92);
  weaponMount.add(muzzlePoint);

  // 3D Muzzle Flash Starburst attached directly to weapon muzzle
  const muzzleFlashGroup = new THREE.Group();
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const flashCore = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), flashMat);
  const flashFinA = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.075), flashMat);
  const flashFinB = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.28), flashMat);
  const flashCone = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 6), flashMat);
  flashCone.rotation.x = Math.PI / 2;
  flashCone.position.z = 0.1;
  muzzleFlashGroup.add(flashCore, flashFinA, flashFinB, flashCone);
  muzzleFlashGroup.visible = false;
  muzzlePoint.add(muzzleFlashGroup);

  const setMuzzleFlash = (intensity: number, colorHex = 0xfde047) => {
    if (intensity <= 0.02) {
      muzzleFlashGroup.visible = false;
      return;
    }
    muzzleFlashGroup.visible = true;
    muzzleFlashGroup.rotation.z += 0.9;
    const sc = 0.65 + intensity * 0.95;
    muzzleFlashGroup.scale.set(sc, sc, sc * 1.15);
    flashMat.color.setHex(colorHex);
    flashMat.opacity = Math.min(1, 0.45 + intensity * 0.55);
  };

  // =========================================================================
  // REALISTIC COMPOSITE BALLISTIC ARMORS (Level 1 / Level 2 / Level 3)
  // =========================================================================
  const armorVestGroup = new THREE.Group();
  waistPivot.add(armorVestGroup);

  const armorHelmetGroup = new THREE.Group();
  headGroup.add(armorHelmetGroup);

  const setArmorVisual = (vestLevel: number, helmetLevel: number) => {
    armorVestGroup.clear();
    armorHelmetGroup.clear();

    if (vestLevel >= 1) {
      const lvl = Math.min(3, Math.max(1, vestLevel)) as 1 | 2 | 3;
      const armorTex = getBallisticArmorTexture(lvl);
      const vestMat = new THREE.MeshPhysicalMaterial({
        map: armorTex,
        bumpMap: clothBump,
        bumpScale: 0.014,
        roughness: lvl === 3 ? 0.42 : 0.56,
        metalness: lvl === 3 ? 0.35 : 0.18,
        sheen: 0.22,
        sheenRoughness: 0.78,
      });
      const ceramicMat = new THREE.MeshStandardMaterial({
        color: lvl === 3 ? 0x1e1b2e : lvl === 2 ? 0x1e293b : 0x334155,
        map: armorTex,
        roughness: 0.32,
        metalness: lvl === 3 ? 0.58 : 0.44,
      });
      const trimColor = lvl === 3 ? 0xa855f7 : lvl === 2 ? 0x38bdf8 : 0x94a3b8;
      const trimMat = new THREE.MeshStandardMaterial({
        color: trimColor,
        roughness: 0.32,
        metalness: 0.72,
      });

      // Contoured Kevlar / Cordura chest wrap hugging the torso
      const carrierShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.222, 0.2, 0.33, 16),
        vestMat,
      );
      carrierShell.scale.set(torsoWidthScale * 1.04, 1, 0.72);
      carrierShell.position.set(0, 0.315, 0.01);
      carrierShell.castShadow = true;
      armorVestGroup.add(carrierShell);

      // Shoulder retention straps + metallic quick-release buckles
      for (const sx of [-0.125, 0.125]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.1, 0.16), leatherMat);
        strap.position.set(sx, 0.515, 0.008);
        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.028, 0.032), trimMat);
        buckle.position.set(sx, 0.475, 0.095);
        armorVestGroup.add(strap, buckle);
      }

      // Utility chest pouches (Lv.1 has 2 compact pouches)
      if (lvl === 1) {
        for (const px of [-0.075, 0.075]) {
          const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.09, 0.042), leatherMat);
          pouch.position.set(px, 0.25, 0.16);
          armorVestGroup.add(pouch);
        }
      }

      // Lv.2 & Lv.3: Beveled Shooter's-Cut Ceramic SAPI Plates + Side Cummerbund + Triple Rifle Mags + Radio
      if (lvl >= 2) {
        const plateGeo = getSapiPlateGeometry();
        const frontPlate = new THREE.Mesh(plateGeo, ceramicMat);
        frontPlate.scale.set(torsoWidthScale * 0.98, 1.02, 1.0);
        frontPlate.position.set(0, 0.33, 0.155);
        frontPlate.castShadow = true;

        const backPlate = new THREE.Mesh(plateGeo, ceramicMat);
        backPlate.scale.set(torsoWidthScale * 0.98, 1.02, 1.0);
        backPlate.position.set(0, 0.33, -0.145);
        backPlate.castShadow = true;

        // Triple Rifle Magazine Pouches along lower front plate
        for (const mx of [-0.082, 0, 0.082]) {
          const magPouch = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.115, 0.045), vestMat);
          magPouch.position.set(mx, 0.23, 0.185);
          const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.032), darkMat);
          magTop.position.set(mx, 0.295, 0.185);
          armorVestGroup.add(magPouch, magTop);
        }

        // Chest PTT Radio + Indian Tricolor Velcro Patch
        const radio = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.095, 0.034), darkMat);
        radio.position.set(-0.118, 0.39, 0.165);
        const flagPatch = new THREE.Mesh(
          new THREE.PlaneGeometry(0.072, 0.046),
          new THREE.MeshStandardMaterial({ map: getTricolorPatch(), roughness: 0.65 }),
        );
        flagPatch.position.set(0.042, 0.405, 0.182);

        // Side Cummerbund soft-armor pouches
        for (const side of [-1, 1]) {
          const cumm = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.15, 0.22), vestMat);
          cumm.position.set(side * (torsoWidthScale * 0.225), 0.24, 0);
          armorVestGroup.add(cumm);
        }

        armorVestGroup.add(frontPlate, backPlate, radio, flagPatch);
      }

      // Lv.3 NSG Heavy Ballistic: Neck Collar Guard, Articulated Shoulder Pauldrons & Groin Flap
      if (lvl >= 3) {
        const neckCollar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.128, 0.165, 0.075, 16, 1, true, -Math.PI * 0.72, Math.PI * 1.44),
          ceramicMat,
        );
        neckCollar.rotation.y = Math.PI;
        neckCollar.position.set(0, 0.56, 0.006);

        // Articulated curved shoulder pauldrons
        for (const side of [-1, 1]) {
          const pauldron = new THREE.Mesh(
            new THREE.CylinderGeometry(0.115, 0.125, 0.15, 12, 1, false, -0.85, 1.7),
            ceramicMat,
          );
          pauldron.position.set(side * (torsoWidthScale * 0.245), 0.455, 0);
          pauldron.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;
          pauldron.rotation.z = side * 0.22;
          pauldron.castShadow = true;

          const trimEdge = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.13, 0.155), trimMat);
          trimEdge.position.set(side * (torsoWidthScale * 0.305), 0.455, 0);
          trimEdge.rotation.z = side * 0.22;
          armorVestGroup.add(pauldron, trimEdge);
        }

        // Pelvic ballistic groin flap
        const groinFlap = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.135, 0.032), ceramicMat);
        groinFlap.position.set(0, 0.095, 0.165);
        groinFlap.rotation.x = -0.14;

        // Heavy upper chest accent bar
        const chestCrest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.02), trimMat);
        chestCrest.position.set(0, 0.44, 0.176);

        armorVestGroup.add(neckCollar, groinFlap, chestCrest);
      }
    }

    if (helmetLevel >= 1) {
      const hLvl = Math.min(3, Math.max(1, helmetLevel)) as 1 | 2 | 3;
      const armorTex = getBallisticArmorTexture(hLvl);
      const helmColor = hLvl === 3 ? 0x161a24 : hLvl === 2 ? 0x22303f : 0x3b4438;
      const helmMat = new THREE.MeshPhysicalMaterial({
        color: helmColor,
        map: armorTex,
        bumpMap: clothBump,
        bumpScale: 0.01,
        roughness: hLvl === 3 ? 0.3 : 0.44,
        metalness: hLvl === 3 ? 0.56 : 0.36,
        clearcoat: hLvl === 3 ? 0.45 : 0.15,
      });

      const shellRadius = hLvl === 3 ? 0.162 : hLvl === 2 ? 0.158 : 0.154;
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(shellRadius, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        helmMat,
      );
      shell.scale.set(0.95, 1.06, 1.02);
      shell.position.set(0, 0.03, -0.005);
      shell.castShadow = true;

      // Flared brow rim & tactical chinstrap
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(shellRadius * 0.96, 0.012, 8, 22),
        darkMat,
      );
      rim.rotation.x = Math.PI / 2;
      rim.scale.set(0.95, 1.02, 1);
      rim.position.set(0, 0.044, -0.005);

      const chinStrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.115, 0.008, 6, 16, Math.PI),
        leatherMat,
      );
      chinStrap.rotation.x = Math.PI + 0.36;
      chinStrap.rotation.y = Math.PI / 2;
      chinStrap.position.set(0, -0.042, 0.032);

      armorHelmetGroup.add(shell, rim, chinStrap);

      // Lv.2 OPS-CORE FAST High-Cut: ARC Side Rails + Rear Counterweight + Forehead Goggles
      if (hLvl >= 2) {
        const railMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.72 });
        for (const side of [-1, 1]) {
          const arcRail = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.028, 0.145), railMat);
          arcRail.position.set(side * 0.148, 0.05, -0.01);
          armorHelmetGroup.add(arcRail);
        }
        const counterweight = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.056, 0.044), darkMat);
        counterweight.position.set(0, 0.055, -0.158);
        const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.048, 0.024), railMat);
        shroud.position.set(0, 0.095, 0.145);
        const goggles = new THREE.Mesh(
          new THREE.BoxGeometry(0.19, 0.046, 0.042),
          new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, metalness: 0.68, roughness: 0.14, clearcoat: 1 }),
        );
        goggles.position.set(0, 0.068, 0.145);
        armorHelmetGroup.add(counterweight, shroud, goggles);
      }

      // Lv.3 NSG Heavy Ballistic: Hinged Face Visor Shield + Dual NVG Tubes + Comms Cups
      if (hLvl >= 3) {
        const visorFrame = new THREE.Mesh(
          new THREE.CylinderGeometry(0.156, 0.156, 0.024, 18, 1, true, -0.95, 1.9),
          darkMat,
        );
        visorFrame.position.set(0, 0.052, 0.01);
        const visorGlass = new THREE.Mesh(
          new THREE.CylinderGeometry(0.154, 0.148, 0.105, 18, 1, true, -0.9, 1.8),
          new THREE.MeshPhysicalMaterial({
            color: 0x38bdf8,
            emissive: 0x1e1b4b,
            emissiveIntensity: 0.24,
            roughness: 0.1,
            metalness: 0.45,
            transparent: true,
            opacity: 0.56,
            clearcoat: 1,
            side: THREE.DoubleSide,
          }),
        );
        visorGlass.position.set(0, -0.008, 0.012);

        const nvgBridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.048), darkMat);
        nvgBridge.position.set(0, 0.125, 0.165);
        const lensMat = new THREE.MeshStandardMaterial({
          color: 0xc084fc,
          emissive: 0x9333ea,
          emissiveIntensity: 0.52,
          roughness: 0.14,
          metalness: 0.4,
        });
        for (const nx of [-0.04, 0.04]) {
          const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.065, 10), darkMat);
          tube.rotation.x = Math.PI / 2;
          tube.position.set(nx, 0.115, 0.185);
          const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 10), lensMat);
          optic.rotation.x = Math.PI / 2;
          optic.position.set(nx, 0.115, 0.218);
          armorHelmetGroup.add(tube, optic);
        }

        for (const side of [-1, 1]) {
          const earCup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.032, 12), darkMat);
          earCup.rotation.z = Math.PI / 2;
          earCup.position.set(side * 0.148, -0.002, -0.008);
          armorHelmetGroup.add(earCup);
        }

        armorHelmetGroup.add(visorFrame, visorGlass, nvgBridge);
      }
    }
  };

  // Parachute Canopy
  const parachute = new THREE.Group();
  parachute.position.set(0, 2.3, 0);
  parachute.visible = false;
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
    new THREE.MeshStandardMaterial({
      color: profile.primaryColor,
      roughness: 0.65,
      side: THREE.DoubleSide,
    }),
  );
  canopy.position.y = 1.6;
  const chuteRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.58, 0.04, 6, 16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
  );
  chuteRim.rotation.x = Math.PI / 2;
  chuteRim.position.y = 1.78;
  parachute.add(canopy, chuteRim);

  waistPivot.add(
    chest,
    shirtCollar,
    rigChest,
    rigStrapL,
    rigStrapR,
    chestPtt,
    knifeSheath,
    knifeHandle,
    radioWhip,
    shoulders,
    shoulderFlagPatch,
    backpack,
    packPocket,
    neck,
    headGroup,
    leftArm,
    rightArm,
  );
  bodyPivot.add(leftLeg, rightLeg, pelvis, belt, parachute);

  const resetTransforms = () => {
    bodyPivot.position.set(0, 0, 0);
    bodyPivot.rotation.set(0, 0, 0);
    waistPivot.position.set(0, 0.94, 0);
    waistPivot.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);
    leftArm.rotation.set(0, 0, 0);
    rightArm.rotation.set(0, 0, 0);
    leftLeg.rotation.set(0, 0, 0);
    rightLeg.rotation.set(0, 0, 0);
    weaponMount.position.set(-0.04, -0.49, 0.12);
    weaponMount.rotation.set(-Math.PI / 2, 0, 0);
    parachute.rotation.set(0, 0, 0);
    voiceWaveRing.visible = false;
  };

  const setEmoteAnimation = (emoteId: EmoteId | null, elapsed: number) => {
    resetTransforms();
    if (!emoteId) return;

    voiceWaveRing.visible = true;
    const pulse = 1 + Math.abs(Math.sin(elapsed * 9.5)) * 0.45;
    voiceWaveRing.scale.set(pulse, pulse, 1);
    voiceWaveMat.opacity = 0.35 + Math.abs(Math.sin(elapsed * 9.5)) * 0.55;

    if (emoteId === 'laugh') {
      const c = Math.sin(elapsed * 11.5);
      const b = Math.abs(Math.sin(elapsed * 5.8));
      bodyPivot.position.y = b * 0.08;
      waistPivot.rotation.x = -0.22 + c * 0.14;
      waistPivot.rotation.z = Math.sin(elapsed * 5.8) * 0.09;
      headGroup.rotation.x = -0.42 + c * 0.18;
      headGroup.rotation.y = Math.sin(elapsed * 4.2) * 0.25;
      leftArm.rotation.set(-0.85, 0.35, 0.45);
      rightArm.rotation.set(-0.65 - b * 0.55, -0.2, -0.25);
      leftLeg.rotation.x = -0.18;
      rightLeg.rotation.x = 0.12;
      return;
    }

    if (emoteId === 'salute') {
      waistPivot.rotation.x = -0.05;
      rightArm.rotation.set(-2.35, -0.35, 0.35);
      leftArm.rotation.set(0.05, 0, 0.14);
      headGroup.rotation.x = -0.08;
      return;
    }

    if (emoteId === 'flex') {
      const p = Math.sin(elapsed * 4.5);
      bodyPivot.position.y = Math.abs(p) * 0.04;
      leftArm.rotation.set(-1.35, 0.3, -1.15 - p * 0.15);
      rightArm.rotation.set(-1.35, -0.3, 1.15 + p * 0.15);
      waistPivot.rotation.y = p * 0.25;
      headGroup.rotation.y = p * 0.2;
      return;
    }

    if (emoteId === 'bhangra') {
      const beat = elapsed * 8.5;
      bodyPivot.position.y = Math.abs(Math.sin(beat)) * 0.16;
      waistPivot.rotation.z = Math.sin(beat * 0.5) * 0.16;
      leftArm.rotation.set(-2.45 + Math.sin(beat) * 0.35, 0.2, -0.55);
      rightArm.rotation.set(-2.45 - Math.sin(beat) * 0.35, -0.2, 0.55);
      leftLeg.rotation.x = Math.max(0, Math.sin(beat)) * -0.7;
      rightLeg.rotation.x = Math.max(0, -Math.sin(beat)) * -0.7;
      headGroup.rotation.z = Math.sin(beat * 0.5) * 0.18;
      return;
    }

    if (emoteId === 'namaste') {
      const bow = Math.sin(elapsed * 2.5) * 0.5 + 0.5;
      waistPivot.rotation.x = 0.22 * bow;
      headGroup.rotation.x = 0.28 * bow;
      leftArm.rotation.set(-1.05, 0.58, 0.12);
      rightArm.rotation.set(-1.05, -0.58, -0.12);
      return;
    }

    if (emoteId === 'pushups') {
      const rep = (Math.sin(elapsed * 5.2) + 1) * 0.5;
      bodyPivot.position.y = 0.28 + rep * 0.22;
      bodyPivot.rotation.x = 1.25;
      leftArm.rotation.set(-1.35, 0, -0.25);
      rightArm.rotation.set(-1.35, 0, 0.25);
      headGroup.rotation.x = -0.9;
      return;
    }

    const sway = Math.sin(elapsed * 5.5);
    bodyPivot.position.y = 0.06 + Math.abs(sway) * 0.06;
    waistPivot.rotation.y = sway * 0.45;
    leftArm.rotation.set(-1.8, 0.4, -0.45);
    rightArm.rotation.set(-1.6, -0.2, 0.35);
    headGroup.rotation.y = -sway * 0.3;
  };

  const setCombatMotion = ({
    speedNorm,
    sprint,
    crouch,
    dash,
    grounded,
    ads,
    reloadFrac,
    walkPhase,
    time,
    fireKick = 0,
    hitFlinch = 0,
    dyingFrac = 0,
    strafeTilt = 0,
    parachuteSway,
  }: CombatMotionParams) => {
    resetTransforms();

    if (dyingFrac > 0) {
      const ease = 1 - Math.pow(1 - Math.min(1, dyingFrac), 2);
      bodyPivot.position.y = -ease * 0.68;
      bodyPivot.rotation.x = ease * 1.48;
      bodyPivot.rotation.z = ease * 0.26;
      waistPivot.rotation.x = ease * 0.22;
      headGroup.rotation.x = -ease * 0.3;
      leftArm.rotation.set(-0.4 * ease, 0.2, -0.95 * ease);
      rightArm.rotation.set(-0.55 * ease, -0.2, 0.85 * ease);
      leftLeg.rotation.x = -0.22 * ease;
      rightLeg.rotation.x = 0.18 * ease;
      muzzleFlashGroup.visible = false;
      return;
    }

    if (parachuteSway !== undefined && parachute.visible) {
      const sw = Math.sin(parachuteSway * 1.6);
      bodyPivot.rotation.z = sw * 0.14;
      bodyPivot.rotation.x = 0.12;
      parachute.rotation.z = sw * 0.1;
      leftLeg.rotation.x = -0.35 + Math.sin(parachuteSway * 2.4) * 0.16;
      rightLeg.rotation.x = -0.18 - Math.sin(parachuteSway * 2.4) * 0.16;
      leftArm.rotation.set(-2.35, 0.2, -0.35);
      rightArm.rotation.set(-2.35, -0.2, 0.35);
      return;
    }

    if (dash) {
      bodyPivot.position.y = -0.48;
      bodyPivot.rotation.x = 0.48;
      waistPivot.rotation.x = -0.25;
      leftLeg.rotation.x = -1.15;
      rightLeg.rotation.x = 0.85;
      leftArm.rotation.set(0.45, 0, -0.25);
      rightArm.rotation.set(-0.95, 0.1, 0.15);
      return;
    }

    if (!grounded) {
      bodyPivot.position.y = 0.08;
      waistPivot.rotation.x = 0.14;
      leftLeg.rotation.x = -0.75;
      rightLeg.rotation.x = 0.35;
      leftArm.rotation.set(-0.65, 0.15, -0.35);
      rightArm.rotation.set(-1.05, 0.1, 0.12);
      return;
    }

    const applyCombatOverlays = () => {
      if (strafeTilt !== 0) {
        waistPivot.rotation.z += -strafeTilt * 0.11;
      }
      if (fireKick > 0.01) {
        rightArm.rotation.x -= fireKick * 0.26;
        leftArm.rotation.x -= fireKick * 0.16;
        waistPivot.rotation.x -= fireKick * 0.07;
        weaponMount.position.z = 0.12 - fireKick * 0.085;
      }
      if (hitFlinch > 0.01) {
        waistPivot.rotation.x -= hitFlinch * 0.34;
        waistPivot.rotation.z += hitFlinch * 0.15;
        headGroup.rotation.x -= hitFlinch * 0.38;
      }
    };

    if (crouch) {
      bodyPivot.position.y = -0.34;
      waistPivot.rotation.x = 0.18;
      const swing = Math.sin(walkPhase) * 0.35 * speedNorm;
      leftLeg.rotation.x = -0.58 + swing;
      rightLeg.rotation.x = -0.58 - swing;
      leftArm.rotation.set(-0.95, 0.35, 0);
      rightArm.rotation.set(-1.18, -0.08, 0);
      applyCombatOverlays();
      return;
    }

    const strideAmp = sprint ? 0.92 : 0.6;
    const armSwing = Math.sin(walkPhase) * strideAmp * speedNorm;
    leftLeg.rotation.x = armSwing;
    rightLeg.rotation.x = -armSwing;

    if (reloadFrac > 0) {
      const magPull = Math.sin(reloadFrac * Math.PI);
      rightArm.rotation.set(-1.15 - magPull * 0.22, 0.25, 0.18);
      leftArm.rotation.set(-1.2 - magPull * 0.58, 0.45, -0.1);
      waistPivot.rotation.y = magPull * 0.2;
      headGroup.rotation.x = 0.14 * magPull;
      applyCombatOverlays();
      return;
    }

    if (ads) {
      waistPivot.rotation.y = -0.14;
      rightArm.rotation.set(-1.54, 0.06, 0.05);
      leftArm.rotation.set(-1.42, 0.46, 0);
      headGroup.rotation.y = 0.1;
      applyCombatOverlays();
      return;
    }

    if (sprint && speedNorm > 0.35) {
      waistPivot.rotation.x = 0.24;
      waistPivot.rotation.y = Math.cos(walkPhase) * 0.08 * speedNorm;
      bodyPivot.position.y = Math.abs(Math.sin(walkPhase)) * 0.075;
      rightArm.rotation.set(-0.85 - armSwing * 0.32, 0.08, 0.12);
      leftArm.rotation.set(0.35 + armSwing * 0.78, 0, -0.18);
      headGroup.rotation.x = -0.12;
      applyCombatOverlays();
      return;
    }

    const idleBreath = Math.sin(time * 2.2) * 0.025;
    const blinkCycle = time % 3.8;
    const blinkAmt = blinkCycle < 0.14 ? Math.sin((blinkCycle / 0.14) * Math.PI) : 0;
    for (const lid of eyelids) {
      lid.rotation.x = -0.78 + blinkAmt * 1.12;
    }

    waistPivot.rotation.x = idleBreath + speedNorm * 0.08;
    waistPivot.rotation.y = Math.cos(walkPhase) * 0.045 * speedNorm + (speedNorm < 0.05 ? Math.sin(time * 0.75) * 0.05 : 0);
    bodyPivot.position.y = Math.abs(Math.sin(walkPhase)) * 0.035 * speedNorm;
    if (speedNorm < 0.05) {
      headGroup.rotation.y = Math.sin(time * 0.85) * 0.085;
      headGroup.rotation.x = Math.sin(time * 1.3) * 0.03;
    }
    rightArm.rotation.set(-1.22 + idleBreath, 0.06, 0.06);
    leftArm.rotation.set(-0.92 - armSwing * 0.48, 0.32, 0);
    applyCombatOverlays();
  };

  let currentWeaponMesh: THREE.Group | null = null;
  const setWeapon = (weaponId: WeaponId | null, skin?: GunSkinSpec) => {
    if (currentWeaponMesh) {
      weaponMount.remove(currentWeaponMesh);
      currentWeaponMesh.traverse((obj) => {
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
      currentWeaponMesh = null;
    }
    if (weaponId) {
      currentWeaponMesh = createWeaponMesh(weaponId, skin);
      weaponMount.add(currentWeaponMesh);
    }
  };

  setWeapon('ak47');

  const dispose = () => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });
  };

  return {
    root,
    bodyPivot,
    waistPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponMount,
    parachute,
    muzzlePoint,
    setWeapon,
    setArmorVisual,
    setMuzzleFlash,
    setEmoteAnimation,
    setCombatMotion,
    dispose,
  };
}

export function createArmorLootMesh(level: number): THREE.Group {
  const lvl = Math.min(3, Math.max(1, level)) as 1 | 2 | 3;
  const group = new THREE.Group();
  const armorTex = getBallisticArmorTexture(lvl);
  const clothBump = getClothBumpTexture();
  const trimHex = lvl === 3 ? 0xa855f7 : lvl === 2 ? 0x38bdf8 : 0x94a3b8;

  const carrierMat = new THREE.MeshStandardMaterial({
    map: armorTex,
    bumpMap: clothBump,
    bumpScale: 0.012,
    roughness: 0.45,
    metalness: 0.32,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    roughness: 0.25,
    metalness: 0.72,
    emissive: trimHex,
    emissiveIntensity: 0.18,
  });

  // Mini SAPI ballistic plate carrier
  const plateGeo = getSapiPlateGeometry();
  const frontPlate = new THREE.Mesh(plateGeo, carrierMat);
  frontPlate.scale.set(1.25, 1.25, 1.8);
  frontPlate.position.set(0, -0.02, 0);
  frontPlate.castShadow = true;

  const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.14), carrierMat);
  strapL.position.set(-0.11, 0.17, 0);
  const strapR = strapL.clone();
  strapR.position.x = 0.11;

  const accentBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.08), trimMat);
  accentBar.position.set(0, 0.06, 0.045);

  // Sculpted mini tactical helmet perched atop plate carrier
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.56),
    carrierMat,
  );
  helmet.position.set(0, 0.22, 0);
  helmet.rotation.x = -0.18;

  const visorBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.147, 0.147, 0.034, 12, 1, true, -0.85, 1.7),
    trimMat,
  );
  visorBand.position.set(0, 0.24, 0.01);
  visorBand.rotation.x = -0.18;

  group.add(frontPlate, strapL, strapR, accentBar, helmet, visorBand);
  return group;
}

export function createGlooWallMesh(glooTexture: THREE.Texture, skin?: GlooSkinSpec): THREE.Group {
  const group = new THREE.Group();
  const primaryHex = skin?.primaryHex ?? 0x7dd3fc;
  const accentHex = skin?.accentHex ?? 0xe0f2fe;
  const emissiveHex = skin?.emissiveHex ?? 0x0284c7;
  const isSpecial = Boolean(skin && skin.rarity !== 'Standard');

  const mainMat = new THREE.MeshStandardMaterial({
    map: glooTexture,
    color: primaryHex,
    roughness: isSpecial ? 0.18 : 0.22,
    metalness: isSpecial ? 0.42 : 0.3,
    emissive: emissiveHex,
    emissiveIntensity: skin?.rarity === 'EVO' ? 0.48 : isSpecial ? 0.34 : 0.24,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.22,
    metalness: 0.68,
    emissive: emissiveHex,
    emissiveIntensity: isSpecial ? 0.28 : 0.12,
  });

  const centerPanel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.35, 0.28), mainMat);
  centerPanel.position.y = 1.175;
  centerPanel.castShadow = true;
  centerPanel.receiveShadow = true;

  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.24), mainMat);
  leftWing.position.set(-1.5, 1.075, 0.28);
  leftWing.rotation.y = 0.42;
  leftWing.castShadow = true;

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.24), mainMat);
  rightWing.position.set(1.5, 1.075, 0.28);
  rightWing.rotation.y = -0.42;
  rightWing.castShadow = true;

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.34), trimMat);
  topBar.position.y = 2.36;

  // Vertical armored trim pillars on wing joints + glowing front crest stripe
  const leftRib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.32), trimMat);
  leftRib.position.set(-1.08, 1.12, 0.04);
  const rightRib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.32), trimMat);
  rightRib.position.set(1.08, 1.12, 0.04);

  const centerCrest = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.32), trimMat);
  centerCrest.position.set(0, 1.25, 0);

  group.add(centerPanel, leftWing, rightWing, topBar, leftRib, rightRib, centerCrest);

  // Special Saffron / White / Green Tiranga bands
  if (skin?.pattern === 'tricolor') {
    const saffronBand = new THREE.Mesh(
      new THREE.BoxGeometry(2.16, 0.68, 0.31),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3, emissive: 0xea580c, emissiveIntensity: 0.25 }),
    );
    saffronBand.position.set(0, 1.92, 0);
    const greenBand = new THREE.Mesh(
      new THREE.BoxGeometry(2.16, 0.68, 0.31),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.3, emissive: 0x15803d, emissiveIntensity: 0.22 }),
    );
    greenBand.position.set(0, 0.44, 0);
    group.add(saffronBand, greenBand);
  }

  return group;
}

export function createTukTukMesh(): THREE.Group {
  const group = new THREE.Group();
  const greenBody = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45, metalness: 0.25 });
  const yellowTop = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55, metalness: 0.1 });
  const blackRubber = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.05 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.15,
    transparent: true,
    opacity: 0.55,
  });

  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.65, 2.7), greenBody);
  lowerHull.position.y = 0.62;
  lowerHull.castShadow = true;

  const frontNose = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.85), greenBody);
  frontNose.position.set(0, 0.78, 1.25);
  frontNose.castShadow = true;

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.95, 2.15), yellowTop);
  canopy.position.set(0, 1.48, -0.15);
  canopy.castShadow = true;

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.58, 0.08), glass);
  windshield.position.set(0, 1.42, 0.96);
  windshield.rotation.x = -0.18;

  const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10), chrome);
  headlight.rotation.x = Math.PI / 2;
  headlight.position.set(0, 0.88, 1.7);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12);
  const frontW = new THREE.Mesh(wheelGeo, blackRubber);
  frontW.rotation.z = Math.PI / 2;
  frontW.position.set(0, 0.32, 1.32);

  const rearL = new THREE.Mesh(wheelGeo, blackRubber);
  rearL.rotation.z = Math.PI / 2;
  rearL.position.set(-0.78, 0.32, -0.95);

  const rearR = new THREE.Mesh(wheelGeo, blackRubber);
  rearR.rotation.z = Math.PI / 2;
  rearR.position.set(0.78, 0.32, -0.95);

  group.add(lowerHull, frontNose, canopy, windshield, headlight, frontW, rearL, rearR);
  group.userData.wheels = [frontW, rearL, rearR];
  return group;
}

export function createJeepMesh(): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x4d5d3b, roughness: 0.5, metalness: 0.3 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.35 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.15,
    transparent: true,
    opacity: 0.55,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.72, 3.85), bodyMat);
  chassis.position.y = 0.76;
  chassis.castShadow = true;

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.78, 2.0), bodyMat);
  cabin.position.set(0, 1.48, -0.35);
  cabin.castShadow = true;

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.55, 0.08), glassMat);
  windshield.position.set(0, 1.45, 0.68);
  windshield.rotation.x = -0.22;

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, 0.25), trimMat);
  bumper.position.set(0, 0.55, 1.98);

  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 12), wheelMat);
  spare.rotation.x = Math.PI / 2;
  spare.position.set(0, 1.0, -2.0);

  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12);
  const wheelPositions: [number, number, number][] = [
    [-0.98, 0.42, 1.25],
    [0.98, 0.42, 1.25],
    [-0.98, 0.42, -1.25],
    [0.98, 0.42, -1.25],
  ];
  for (const [wx, wy, wz] of wheelPositions) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, wy, wz);
    wheels.push(w);
    group.add(w);
  }

  group.add(chassis, cabin, windshield, bumper, spare);
  group.userData.wheels = wheels;
  return group;
}

export function createPlaneMesh(): THREE.Group {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.5 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, metalness: 0.3 });
  const propMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.6 });

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.4, 15, 12), hullMat);
  fuselage.rotation.x = Math.PI / 2;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.4, 12), stripeMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 9.2;
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 1.8), glassMat);
  cockpit.position.set(0, 1.15, 7.1);
  const wings = new THREE.Mesh(new THREE.BoxGeometry(18, 0.35, 3.2), hullMat);
  wings.position.set(0, 0.6, 1.0);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 2.4), stripeMat);
  tailFin.position.set(0, 2.2, -6.2);
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.25, 1.8), hullMat);
  hTail.position.set(0, 1.0, -6.5);

  const propellers: THREE.Group[] = [];
  for (const sx of [-4.6, 4.6]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.2, 8), stripeMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx, 0.3, 1.8);
    const propGroup = new THREE.Group();
    propGroup.position.set(sx, 0.3, 2.95);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 0.06), propMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.06), propMat);
    propGroup.add(blade1, blade2);
    propellers.push(propGroup);
    group.add(pod, propGroup);
  }

  group.add(fuselage, nose, cockpit, wings, tailFin, hTail);
  group.userData.propellers = propellers;
  return group;
}
