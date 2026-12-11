import { gameAudio } from './audio';
import type { EngineCallbacks, IGameEngine } from './engineInterface';
import {
  ANDAMAN_ISLANDS_XZ,
  BRAHMAPUTRA_RIVER_XZ,
  DECCAN_PLATEAU_XZ,
  GANGA_RIVER_XZ,
  GODAVARI_RIVER_XZ,
  HIMALAYA_RIDGE_XZ,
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
  clampInsideIndia,
  latLngToXZ,
  pointInIndia,
} from './indiaGeo';
import {
  ARMOR_SETS,
  BR_MATCH_DURATION_SEC,
  BR_ZONE_START_WAIT_SEC,
  CHARACTERS,
  COINS_PER_KILL,
  CS_MATCH_DURATION_SEC,
  DEFAULT_PLAYER_SETTINGS,
  DROP_ZONES,
  EMOTES,
  GUN_SKINS,
  HIGHWAY_CONNECTIONS,
  WEAPONS,
  getEffectiveWeaponStats,
  getEquippedSkin,
  getGlooSkin,
  type CharacterProfile,
  type EmoteId,
  type EquippedSkinsMap,
  type FloatingDamage,
  type GameMode,
  type GraphicsQuality,
  type HudSnapshot,
  type KillFeedItem,
  type MatchResultSummary,
  type MinimapBlip,
  type PlayerSettings,
  type SquadMemberHud,
  type WeaponId,
  type WeaponSlotState,
} from './types';

interface Obstacle3D {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  roofColor: string;
  wallSun: string;
  wallShade: string;
  minY?: number;
  collides?: boolean;
  isInteriorFloor?: boolean;
  awningColor?: string;
  hasDome?: boolean;
  pitchedRoof?: boolean;
  isMonument?: boolean;
  label?: string;
}

interface Vehicle3D {
  id: string;
  kind: 'tuktuk' | 'jeep';
  x: number;
  z: number;
  yaw: number;
  speed: number;
  maxSpeed: number;
  driverId: string | null;
}

interface Loot3D {
  id: string;
  kind: 'weapon' | 'armor' | 'medkit' | 'gloo' | 'grenade';
  weaponId?: WeaponId;
  armorLevel?: number;
  x: number;
  z: number;
  collected: boolean;
}

interface Gloo3D {
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  skinId?: string;
}

interface Tracer3D {
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  color: string;
  life: number;
}

interface Grenade3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuse: number;
  ownerName: string;
  isPlayer: boolean;
}

interface Bot3D {
  id: string;
  name: string;
  team: 'ally' | 'enemy';
  color: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  weaponId: WeaponId;
  fireCooldown: number;
  moveAngle: number;
  aiTimer: number;
  hasGloo: boolean;
  walkPhase: number;
  muzzleFlashTimer: number;
  hitFlinchTimer: number;
  dyingTimer: number;
  fireKick: number;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity: number;
}

interface RemoteHuman3D {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  yaw: number;
  crouch: boolean;
  hp: number;
  alive: boolean;
  weaponId: WeaponId;
  walkPhase: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface CamPt {
  tx: number;
  ty: number;
  tz: number;
}

interface RenderQueueItem {
  depth: number;
  draw: () => void;
}

const BOT_NAMES = [
  'Arjun_OP', 'DesiSniper', 'PunjabiSher', 'Karan_FF', 'MumbaiKing',
  'Rohan99', 'VikramX', 'SuryaStrike', 'AnanyaPro', 'DelhiRaider',
  'JaipurFox', 'GhatHunter', 'Tejas_IN', 'ChaiShot', 'BazaarBoss',
  'TigerPB03', 'Neha_Clutch', 'ShivaHead', 'Aakash_BR', 'Lakshay_07',
  'RudraViper', 'Simran_Ace', 'Dev_Booyah',
];

const ALLY_NAMES = ['Vikram_IN', 'Kabir_OP', 'Roshni_GG'];

const BR_ZONE_PHASES = [
  { waitSec: BR_ZONE_START_WAIT_SEC, shrinkSec: 90, targetRadius: 125, dps: 3 },
  { waitSec: 90, shrinkSec: 60, targetRadius: 75, dps: 7 },
  { waitSec: 60, shrinkSec: 45, targetRadius: 38, dps: 13 },
  { waitSec: 45, shrinkSec: 35, targetRadius: 12, dps: 22 },
];

const CS_ZONE_PHASES = [
  { waitSec: 40, shrinkSec: 35, targetRadius: 24, dps: 8 },
  { waitSec: 30, shrinkSec: 25, targetRadius: 8, dps: 16 },
];

export class Canvas2DEngine implements IGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  private mode: 'lobby' | 'scout' | 'match' = 'lobby';
  private frameId = 0;
  private destroyed = false;
  private lastTime = performance.now();
  private hudAccum = 0;
  private netAccum = 0;

  private selectedChar: CharacterProfile = CHARACTERS[0];
  private selectedLobbyWeapon: WeaponId = 'ak47';
  private equippedSkins: EquippedSkinsMap = {};
  private equippedGlooSkinId = 'gloo-std';
  private selectedLobbyArmor: 0 | 1 | 2 | 3 = 2;
  private dropZone = DROP_ZONES[0];
  private playerName = 'Survivor';
  private pingMs = 18;
  private touchControlsEnabled = false;

  // 3D Match State
  private matchPhase: 'plane' | 'parachute' | 'combat' | 'ended' = 'plane';
  private px = 0;
  private py = 0;
  private pz = 0;
  private pvy = 0;
  private pYaw = 0;
  private pPitch = 0.14;
  private grounded = true;
  private isCrouching = false;
  private isSprinting = false;
  private isAds = false;
  private walkPhase = 0;

  private altitude = 86;
  private planeProgress = 0;
  private planeStart = { x: -165, z: -120 };
  private planeEnd = { x: 165, z: 120 };

  private hp = 200;
  private maxHp = 200;
  private ep = 60;
  private maxEp = 200;
  private vestLevel = 0;
  private vestHp = 0;
  private vestMaxHp = 0;
  private helmetLevel = 0;
  private helmetHp = 0;
  private helmetMaxHp = 0;

  private slots: [WeaponSlotState, WeaponSlotState, WeaponSlotState] = [
    { weaponId: null, ammoInMag: 0, reserveAmmo: 0 },
    { weaponId: null, ammoInMag: 0, reserveAmmo: 0 },
    { weaponId: 'deagle', ammoInMag: 7, reserveAmmo: 28 },
  ];
  private activeSlot: 0 | 1 | 2 = 2;
  private glooWallsCount = 1;
  private medkitsCount = 2;
  private grenadesCount = 1;

  private fireCooldown = 0;
  private isReloading = false;
  private reloadTimer = 0;
  private reloadDuration = 1.5;
  private isHealing = false;
  private healTimer = 0;
  private healDuration = 3.0;
  private skillCooldownLeft = 0;
  private skillActiveLeft = 0;
  private dashTimer = 0;
  private dashCooldownLeft = 0;
  private dashYaw = 0;
  private activeEmoteId: EmoteId | null = null;
  private activeEmoteTimer = 0;
  private activeEmoteElapsed = 0;
  private lobbyEmoteId: EmoteId | null = null;
  private lobbyEmoteTimer = 0;
  private lobbyEmoteElapsed = 0;
  private recoilOffset = 0;
  private hitMarker: 'none' | 'body' | 'headshot' = 'none';
  private hitMarkerTimer = 0;
  private drivenVehicle: Vehicle3D | null = null;

  private gameMode: GameMode = 'br';
  private matchTimeLimitSec = BR_MATCH_DURATION_SEC;
  private kills = 0;
  private headshots = 0;
  private damageDealt = 0;
  private survivalSec = 0;
  private totalCombatants = 24;
  private eliminatedBy: string | null = null;

  // Zone
  private zonePhaseIdx = 0;
  private zoneShrinking = false;
  private zoneTimer = BR_ZONE_PHASES[0].waitSec;
  private zoneCenterX = -10;
  private zoneCenterZ = 0;
  private zoneRadius = 195;
  private zoneStartX = -10;
  private zoneStartZ = 0;
  private zoneStartRadius = 195;
  private nextZoneX = -15;
  private nextZoneZ = -8;
  private nextZoneRadius = BR_ZONE_PHASES[0].targetRadius;
  private zoneDmgAccum = 0;

  // World objects
  private obstacles: Obstacle3D[] = [];
  private vehicles: Vehicle3D[] = [];
  private loots: Loot3D[] = [];
  private gloos: Gloo3D[] = [];
  private tracers: Tracer3D[] = [];
  private grenades: Grenade3D[] = [];
  private explosions: Array<{ x: number; y: number; z: number; life: number }> = [];
  private particles: Particle3D[] = [];
  private bots: Bot3D[] = [];
  private remoteHumans = new Map<string, RemoteHuman3D>();
  private killFeed: KillFeedItem[] = [];
  private floatingDamages: FloatingDamage[] = [];
  private fireBlips: Array<{ x: number; z: number; ttl: number }> = [];
  private trees: Array<{ x: number; z: number; scale: number }> = [];

  // Input & Camera
  private keys: Record<string, boolean> = {};
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private isFiringInput = false;
  private pointerLocked = false;
  private isDraggingLook = false;
  private lastMouseX = -1;
  private lastMouseY = -1;
  private scoutYaw = 0.6;
  private mouseSensitivity = 1.0;
  private autoSprintEnabled = false;
  private playerSettings: PlayerSettings = { ...DEFAULT_PLAYER_SETTINGS };
  private muzzleFlashTimer = 0;
  private playerFireKick = 0;
  private playerHitFlinch = 0;
  private cameraShake = 0;
  private imageCache = new Map<string, HTMLImageElement>();
  private recentKillText: string | null = null;
  private recentKillTimer = 0;
  private lobbyYaw = 0;
  private isDraggingLobby = false;
  private lobbyModelVisible = true;
  private houseLootAnchors: Array<{ x: number; z: number }> = [];

  // Active 3D Camera frame values
  private camX = 0;
  private camY = 3;
  private camZ = -5;
  private camYaw = 0;
  private camPitch = 0.14;
  private camFocal = 520;
  private sinYaw = 0;
  private cosYaw = 1;
  private sinPitch = 0;
  private cosPitch = 1;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.canvas = document.createElement('canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('2D Canvas unavailable');
    this.ctx = ctx;

    this.preloadAssets();
    this.resizeCanvas();
    this.buildStaticMapData();
    this.bindEvents();
    this.startLoop();
  }

  private getCachedImage(url: string): HTMLImageElement | null {
    let img = this.imageCache.get(url);
    if (!img) {
      img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = url;
      this.imageCache.set(url, img);
    }
    return img.complete && img.naturalWidth > 0 ? img : null;
  }

  private preloadAssets() {
    this.getCachedImage('/src/assets/images/bharat_royale_backdrop_1795080541828.jpg');
    for (const c of CHARACTERS) {
      this.getCachedImage(c.fullBodyUrl);
      this.getCachedImage(c.portraitUrl);
    }
    for (const w of Object.values(WEAPONS)) {
      this.getCachedImage(w.imageUrl);
    }
    for (const a of ARMOR_SETS) {
      this.getCachedImage(a.imageUrl);
    }
  }

  private buildStaticMapData() {
    const c = (id: string): [number, number] => {
      const z = DROP_ZONES.find((d) => d.id === id) ?? DROP_ZONES[0];
      return [z.x, z.z];
    };
    const [amx, amz] = c('amritsar');
    const [dlx, dlz] = c('delhi');
    const [jpx, jpz] = c('jaipur');
    const [vrx, vrz] = c('varanasi');
    const [klx, klz] = c('kolkata');
    const [mbx, mbz] = c('mumbai');
    const [bgx, bgz] = c('bengaluru');
    const [cnx, cnz] = c('chennai');
    const [ngx, ngz] = latLngToXZ(21.14, 79.08);

    this.obstacles = [];
    this.houseLootAnchors = [];

    const addEnterableHouse = (
      x: number,
      z: number,
      w: number,
      h: number,
      d: number,
      roofColor: string,
      wallSun: string,
      wallShade: string,
      opts?: {
        awningColor?: string;
        hasDome?: boolean;
        pitchedRoof?: boolean;
        label?: string;
      },
    ) => {
      const roomH = Math.max(3.8, h);
      const wt = 0.44;
      const doorW = Math.min(2.7, w * 0.42);
      const doorH = Math.min(2.65, roomH - 0.75);
      const sideW = Math.max(0.8, (w - doorW) * 0.5);

      // Walkable interior terrazzo floor + indoor Armory/Gloo anchor
      this.obstacles.push({
        x,
        z,
        w: w - 0.15,
        h: 0.14,
        d: d - 0.15,
        roofColor: '#cbd5e1',
        wallSun: '#94a3b8',
        wallShade: '#64748b',
        collides: false,
        isInteriorFloor: true,
      });
      this.houseLootAnchors.push({ x, z });

      // Left & Right side walls
      this.obstacles.push(
        { x: x - w * 0.5 + wt * 0.5, z, w: wt, h: roomH, d, roofColor, wallSun, wallShade },
        { x: x + w * 0.5 - wt * 0.5, z, w: wt, h: roomH, d, roofColor, wallSun, wallShade },
      );

      // Front wall split with central open doorway + lintel above door
      const frontZ = z + d * 0.5 - wt * 0.5;
      this.obstacles.push(
        { x: x - w * 0.5 + sideW * 0.5, z: frontZ, w: sideW, h: roomH, d: wt, roofColor, wallSun, wallShade },
        { x: x + w * 0.5 - sideW * 0.5, z: frontZ, w: sideW, h: roomH, d: wt, roofColor, wallSun, wallShade },
        { x, z: frontZ, w: doorW, h: roomH, d: wt, minY: doorH, roofColor, wallSun, wallShade },
      );

      // Rear wall (pass-through rear door for larger houses)
      const rearZ = z - d * 0.5 + wt * 0.5;
      if (w >= 7.2) {
        this.obstacles.push(
          { x: x - w * 0.5 + sideW * 0.5, z: rearZ, w: sideW, h: roomH, d: wt, roofColor, wallSun, wallShade },
          { x: x + w * 0.5 - sideW * 0.5, z: rearZ, w: sideW, h: roomH, d: wt, roofColor, wallSun, wallShade },
          { x, z: rearZ, w: doorW, h: roomH, d: wt, minY: doorH, roofColor, wallSun, wallShade },
        );
      } else {
        this.obstacles.push({ x, z: rearZ, w, h: roomH, d: wt, roofColor, wallSun, wallShade });
      }

      // Elevated Roof / Terrace ceiling slab so players walk underneath
      this.obstacles.push({
        x,
        z,
        w: w + 0.25,
        h: roomH,
        d: d + 0.25,
        minY: roomH - 0.34,
        roofColor,
        wallSun,
        wallShade,
        awningColor: opts?.awningColor,
        hasDome: opts?.hasDome,
        pitchedRoof: opts?.pitchedRoof,
        label: opts?.label,
      });
    };

    // Flagship Indian Monuments (Solid) + Enterable City Houses
    // Amritsar
    addEnterableHouse(amx, amz - 9, 11, 5.5, 8, '#fef3c7', '#f5e6cc', '#cbb594', { hasDome: true, label: 'Amritsar Golden Citadel' });
    addEnterableHouse(amx - 10, amz + 6, 8, 4.5, 8, '#d6a46f', '#f2e4cc', '#bfa684', { awningColor: '#f59e0b' });
    addEnterableHouse(amx + 10, amz + 6, 7.5, 4.2, 7, '#e2d3b8', '#f8efe0', '#c2b093');
    addEnterableHouse(amx + 14, amz - 7, 7.6, 4.4, 7, '#f3e5cd', '#f5ebd8', '#b8ad98', { awningColor: '#16a34a' });

    // New Delhi
    this.obstacles.push(
      { x: dlx - 5.2, z: dlz, w: 2.8, h: 9.5, d: 3.0, roofColor: '#d9a46d', wallSun: '#c89b6e', wallShade: '#8c6643', isMonument: true },
      { x: dlx + 5.2, z: dlz, w: 2.8, h: 9.5, d: 3.0, roofColor: '#d9a46d', wallSun: '#c89b6e', wallShade: '#8c6643', isMonument: true, label: 'India Gate · New Delhi' },
      { x: dlx, z: dlz - 17, w: 16, h: 4.8, d: 2.4, roofColor: '#c26d53', wallSun: '#b95843', wallShade: '#883a2c', isMonument: true, label: 'Lal Qila (Red Fort)' },
    );
    addEnterableHouse(dlx - 14, dlz - 11, 9, 5.6, 8, '#d98a7c', '#eed7c5', '#b89480', { awningColor: '#f97316' });
    addEnterableHouse(dlx + 14, dlz - 11, 9, 6.2, 8, '#f3e5cd', '#f4ebdb', '#b6aa94', { awningColor: '#0ea5e9' });
    addEnterableHouse(dlx - 14, dlz + 11, 9, 4.8, 8, '#f3e5cd', '#f2e8d7', '#b2a691', { awningColor: '#0ea5e9' });
    addEnterableHouse(dlx + 14, dlz + 11, 9, 5.4, 8, '#d98a7c', '#edd6c8', '#b38d7c', { awningColor: '#f97316' });
    addEnterableHouse(dlx, dlz + 16, 8.5, 4.6, 7.2, '#f5efe6', '#f6efe2', '#b8b0a2', { awningColor: '#16a34a' });

    // Agra Taj Mahal
    addEnterableHouse(-2, -45, 11, 6.2, 11, '#f8fafc', '#f1f5f9', '#cbd5e1', { hasDome: true, label: 'Agra Taj Mahal' });
    addEnterableHouse(12, -43, 7.6, 4.4, 7, '#f3e5cd', '#f8efe0', '#c2b093', { awningColor: '#f59e0b' });

    // Jaipur
    this.obstacles.push(
      { x: jpx - 14, z: jpz, w: 4, h: 6.2, d: 22, roofColor: '#dbb082', wallSun: '#d8a87e', wallShade: '#9c714d', isMonument: true, label: 'Jaipur Hawa & Qila' },
      { x: jpx + 14, z: jpz, w: 4, h: 6.2, d: 22, roofColor: '#dbb082', wallSun: '#d8a87e', wallShade: '#9c714d', isMonument: true },
      { x: jpx, z: jpz - 13, w: 22, h: 6.2, d: 4, roofColor: '#dbb082', wallSun: '#d8a87e', wallShade: '#9c714d', isMonument: true },
      { x: jpx - 13, z: jpz + 13, w: 5.2, h: 9.0, d: 5.2, roofColor: '#d98a7c', wallSun: '#de9a8a', wallShade: '#995c50', hasDome: true },
      { x: jpx + 13, z: jpz + 13, w: 5.2, h: 9.0, d: 5.2, roofColor: '#d98a7c', wallSun: '#de9a8a', wallShade: '#995c50', hasDome: true },
    );
    addEnterableHouse(jpx, jpz + 3, 9.0, 4.8, 8.0, '#d98a7c', '#eed7c5', '#b89480', { awningColor: '#f97316' });

    // Varanasi
    addEnterableHouse(vrx - 15, vrz - 10, 8.5, 5.6, 8.5, '#dbb082', '#e6c69c', '#a6825c', { hasDome: true, label: 'Varanasi Kashi Ghat' });
    addEnterableHouse(vrx + 12, vrz - 9, 8.0, 4.6, 7.2, '#f3e5cd', '#f4ebdb', '#b6aa94', { awningColor: '#f59e0b' });
    this.obstacles.push({ x: vrx, z: vrz, w: 24, h: 1.6, d: 7.2, roofColor: '#cbd5e1', wallSun: '#94a3b8', wallShade: '#64748b', isMonument: true });

    // Kolkata
    this.obstacles.push(
      { x: klx - 6, z: klz - 2, w: 1.8, h: 9.2, d: 1.8, roofColor: '#94a3b8', wallSun: '#64748b', wallShade: '#475569', isMonument: true, label: 'Howrah Bridge · Kolkata' },
      { x: klx + 6, z: klz - 2, w: 1.8, h: 9.2, d: 1.8, roofColor: '#94a3b8', wallSun: '#64748b', wallShade: '#475569', isMonument: true },
    );
    addEnterableHouse(klx - 8, klz - 9, 9.5, 5.4, 7.5, '#d98a7c', '#f3e5cd', '#b89f82', { awningColor: '#0284c7' });
    addEnterableHouse(klx + 9, klz + 8, 9.5, 5.0, 7.5, '#f3e5cd', '#f5ebd8', '#b8ad98', { awningColor: '#f59e0b' });
    addEnterableHouse(klx - 10, klz + 9, 7.8, 4.4, 7.0, '#cbd5e1', '#f5efe6', '#b8b0a2');

    // Central India Nagpur
    addEnterableHouse(ngx - 8, ngz - 4, 8, 4.8, 7, '#dbb082', '#efe0c8', '#b09a7c', { label: 'Nagpur Hub' });
    addEnterableHouse(ngx + 8, ngz + 5, 8, 4.5, 7, '#f3e5cd', '#f3e8d6', '#b3a58e', { awningColor: '#f97316' });

    // Mumbai
    this.obstacles.push(
      { x: mbx - 4, z: mbz - 1, w: 2.2, h: 7.2, d: 2.4, roofColor: '#d9a46d', wallSun: '#c89b6e', wallShade: '#8c6643', isMonument: true, label: 'Gateway of India · Mumbai' },
      { x: mbx + 4, z: mbz - 1, w: 2.2, h: 7.2, d: 2.4, roofColor: '#d9a46d', wallSun: '#c89b6e', wallShade: '#8c6643', isMonument: true },
    );
    addEnterableHouse(mbx - 8, mbz - 10, 10, 6.4, 8.5, '#f3e5cd', '#f6efe2', '#b9b09f', { awningColor: '#0ea5e9' });
    addEnterableHouse(mbx + 11, mbz - 7, 9.5, 6.8, 8.5, '#dbb082', '#f2e4cc', '#b39d7e', { awningColor: '#f59e0b' });
    addEnterableHouse(mbx + 1, mbz + 12, 12, 5.6, 7.5, '#d98a7c', '#efdad0', '#b28f83');
    addEnterableHouse(mbx - 12, mbz + 9, 7.8, 4.6, 7.0, '#f3e5cd', '#f5ebd8', '#b8ad98');

    // Bengaluru
    addEnterableHouse(bgx, bgz - 12, 19, 6.4, 7.5, '#f3e5cd', '#f6efe3', '#b6ae9e', { hasDome: true, label: 'Bengaluru Vidhana' });
    addEnterableHouse(bgx - 12, bgz + 3, 7.5, 4.8, 11, '#dbb082', '#f0e1ca', '#ad9779', { awningColor: '#0284c7' });
    addEnterableHouse(bgx + 12, bgz + 3, 7.5, 4.8, 11, '#dbb082', '#f0e1ca', '#ad9779', { awningColor: '#f59e0b' });

    // Chennai
    addEnterableHouse(cnx, cnz - 9, 10, 6.8, 7.5, '#f3e5cd', '#f6efe0', '#b5ab96', { awningColor: '#0284c7', hasDome: true, label: 'Chennai Marina' });
    addEnterableHouse(cnx + 10, cnz + 6, 8, 4.6, 7, '#b45309', '#f8f2e7', '#c2b9a7', { pitchedRoof: true });
    addEnterableHouse(cnx - 10, cnz + 7, 7.6, 4.4, 7, '#f3e5cd', '#f5efe6', '#b8b0a2');

    // Add Enterable Residential Houses across ALL Remaining 23 Indian States & UTs
    const flagshipIds = new Set(['amritsar', 'delhi', 'jaipur', 'varanasi', 'kolkata', 'mumbai', 'bengaluru', 'chennai']);
    const hillZoneIds = new Set(['jk', 'ladakh', 'hp', 'uk', 'sikkim', 'arunachal', 'meghalaya', 'nagaland', 'manipur', 'mizoram']);
    const coastalZoneIds = new Set(['goa', 'kerala', 'odisha', 'ap', 'assam', 'tripura']);
    const housePalettes = [
      { roof: '#cbd5e1', sun: '#f5efe6', shade: '#b8b0a2', awning: '#0ea5e9' },
      { roof: '#d99b66', sun: '#f4e3cc', shade: '#b89a78', awning: '#f97316' },
      { roof: '#b96b57', sun: '#f5e8de', shade: '#ba9f92', awning: '#16a34a' },
    ];

    DROP_ZONES.forEach((dz, idx) => {
      if (flagshipIds.has(dz.id)) return;
      const isHill = hillZoneIds.has(dz.id);
      const isCoastal = coastalZoneIds.has(dz.id);
      const offsets: Array<[number, number, number, number, number]> = [
        [-8, -7, 8.0, 5.4, 7.0],
        [8, -6, 7.2, 4.4, 6.8],
        [-6, 8, 7.6, 4.2, 6.4],
      ];
      offsets.forEach(([ox, oz, w, h, d], j) => {
        const hx = dz.x + ox;
        const hz = dz.z + oz;
        if (!pointInIndia(hx, hz)) return;
        const pal = housePalettes[(idx + j) % housePalettes.length];
        addEnterableHouse(
          hx,
          hz,
          w,
          h,
          d,
          isHill ? '#9a3412' : isCoastal ? '#b45309' : pal.roof,
          pal.sun,
          pal.shade,
          {
            awningColor: j === 0 ? pal.awning : undefined,
            pitchedRoof: isHill || (isCoastal && j % 2 === 0),
            label: j === 0 ? `${dz.stateName} Town` : undefined,
          },
        );
      });
    });

    // Highway Roadside Village Compounds
    const highwayOutposts: Array<[number, number]> = [
      [-12, -25],
      [-28, 12],
      [6, 32],
      [-22, 68],
      [35, -35],
      [58, -18],
    ];
    highwayOutposts.forEach(([hx, hz], idx) => {
      if (!pointInIndia(hx, hz)) return;
      const pal = housePalettes[idx % housePalettes.length];
      addEnterableHouse(hx, hz, 7.4, 4.4, 6.6, pal.roof, pal.sun, pal.shade, { awningColor: pal.awning });
    });

    this.trees = [];
    for (let i = 0; i < 150; i++) {
      const ang = (i * 2.39996) % (Math.PI * 2);
      const rad = 14 + ((i * 23.7) % 162);
      const tx = -10 + Math.cos(ang) * rad;
      const tz = Math.sin(ang) * rad;
      if (!pointInIndia(tx, tz)) continue;
      if (this.obstacles.some((o) => Math.abs(tx - o.x) < o.w + 4 && Math.abs(tz - o.z) < o.d + 4)) continue;
      this.trees.push({ x: tx, z: tz, scale: 0.9 + (i % 4) * 0.22 });
    }
  }

  public setCharacter(profile: CharacterProfile) {
    this.selectedChar = profile;
  }

  public setLobbyWeapon(weaponId: WeaponId) {
    this.selectedLobbyWeapon = weaponId;
  }

  public setEquippedSkins(skins: EquippedSkinsMap) {
    this.equippedSkins = { ...skins };
  }

  public setGlooSkin(skinId: string) {
    this.equippedGlooSkinId = skinId;
  }

  public setLobbyArmor(level: 0 | 1 | 2 | 3) {
    this.selectedLobbyArmor = level;
  }

  public setPingMs(ping: number) {
    this.pingMs = ping;
  }

  public setTouchControls(enabled: boolean) {
    this.touchControlsEnabled = enabled;
    this.playerSettings.touchMode = enabled;
  }

  public setSensitivity(sens: number) {
    this.mouseSensitivity = Math.max(0.2, Math.min(2.5, sens));
    this.playerSettings.generalSensitivity = this.mouseSensitivity;
  }

  public setAutoSprint(enabled: boolean) {
    this.autoSprintEnabled = enabled;
    this.playerSettings.autoSprint = enabled;
  }

  public applyPlayerSettings(settings: PlayerSettings) {
    this.playerSettings = { ...settings };
    this.mouseSensitivity = Math.max(0.2, Math.min(2.5, settings.generalSensitivity));
    this.autoSprintEnabled = settings.autoSprint;
    this.touchControlsEnabled = settings.touchMode;
  }

  public applyGraphicsQuality(quality: GraphicsQuality) {
    this.playerSettings.quality = quality;
  }

  public setLobbyModelVisible(visible: boolean) {
    this.lobbyModelVisible = visible;
  }

  public enterLobby() {
    this.mode = 'lobby';
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
  }

  public enterScoutZone(zoneId: string) {
    this.mode = 'scout';
    this.dropZone = DROP_ZONES.find((z) => z.id === zoneId) ?? DROP_ZONES[0];
  }

  private findSafeGroundPoint(cx: number, cz: number, radius: number): [number, number] {
    for (let attempt = 0; attempt < 22; attempt++) {
      const ang = (attempt / 22) * Math.PI * 2;
      const dist = attempt === 0 ? 0 : (0.35 + (attempt % 4) * 0.2) * radius;
      const [tx, tz] = clampInsideIndia(cx + Math.cos(ang) * dist, cz + Math.sin(ang) * dist);
      if (!this.collidesHorizontal(tx, 0, tz, 0.7)) {
        return [tx, tz];
      }
    }
    return clampInsideIndia(cx, cz);
  }

  public startMatch(options: {
    playerName: string;
    character: CharacterProfile;
    dropZoneId: string;
    gameMode?: GameMode;
    startingWeapon?: WeaponId;
    startingArmor?: 0 | 1 | 2 | 3;
    equippedSkins?: EquippedSkinsMap;
    glooSkinId?: string;
  }) {
    if (options.equippedSkins) {
      this.equippedSkins = { ...options.equippedSkins };
    }
    if (options.glooSkinId) {
      this.equippedGlooSkinId = options.glooSkinId;
    }
    this.mode = 'match';
    this.gameMode = options.gameMode ?? 'br';
    const isCs = this.gameMode === 'cs';
    this.matchTimeLimitSec = isCs ? CS_MATCH_DURATION_SEC : BR_MATCH_DURATION_SEC;

    this.selectedChar = options.character;
    this.playerName = options.playerName || 'Survivor';
    this.dropZone = DROP_ZONES.find((z) => z.id === options.dropZoneId) ?? DROP_ZONES[0];

    const startArmorLv = options.startingArmor ?? this.selectedLobbyArmor ?? 0;
    const armorDef = startArmorLv > 0 ? ARMOR_SETS.find((a) => a.level === startArmorLv) : undefined;

    this.hp = 200;
    this.ep = 60;
    this.vestLevel = armorDef ? armorDef.level : 0;
    this.vestHp = armorDef ? armorDef.vestHp : 0;
    this.vestMaxHp = armorDef ? armorDef.vestHp : 0;
    this.helmetLevel = armorDef ? armorDef.level : 0;
    this.helmetHp = armorDef ? armorDef.helmetHp : 0;
    this.helmetMaxHp = armorDef ? armorDef.helmetHp : 0;
    this.kills = 0;
    this.headshots = 0;
    this.damageDealt = 0;
    this.survivalSec = 0;
    this.eliminatedBy = null;
    this.pvy = 0;
    this.grounded = true;
    this.muzzleFlashTimer = 0;
    this.recoilOffset = 0;
    this.isAds = false;
    this.isCrouching = false;
    this.recentKillText = null;
    this.recentKillTimer = 0;

    const chosenWeapon = options.startingWeapon ?? this.selectedLobbyWeapon ?? 'ak47';
    if (chosenWeapon === 'deagle' || chosenWeapon === 'pan') {
      const sideSpec = getEffectiveWeaponStats(chosenWeapon, this.equippedSkins);
      this.slots = [
        { weaponId: null, ammoInMag: 0, reserveAmmo: 0 },
        { weaponId: null, ammoInMag: 0, reserveAmmo: 0 },
        {
          weaponId: chosenWeapon,
          ammoInMag: sideSpec.magSize,
          reserveAmmo: sideSpec.isMelee ? 0 : sideSpec.magSize * 4,
          skinId: getEquippedSkin(chosenWeapon, this.equippedSkins).id,
        },
      ];
      this.activeSlot = 2;
    } else {
      const primSpec = getEffectiveWeaponStats(chosenWeapon, this.equippedSkins);
      const deagleSpec = getEffectiveWeaponStats('deagle', this.equippedSkins);
      this.slots = [
        {
          weaponId: chosenWeapon,
          ammoInMag: primSpec.magSize,
          reserveAmmo: primSpec.magSize * 3,
          skinId: getEquippedSkin(chosenWeapon, this.equippedSkins).id,
        },
        { weaponId: null, ammoInMag: 0, reserveAmmo: 0 },
        {
          weaponId: 'deagle',
          ammoInMag: deagleSpec.magSize,
          reserveAmmo: deagleSpec.magSize * 4,
          skinId: getEquippedSkin('deagle', this.equippedSkins).id,
        },
      ];
      this.activeSlot = 0;
    }

    this.glooWallsCount = this.selectedChar.id === 'meera' ? 4 : isCs ? 4 : 3;
    this.medkitsCount = 2;
    this.grenadesCount = isCs ? 2 : 1;
    this.healDuration = this.selectedChar.id === 'meera' ? 1.8 : 3.0;
    this.isReloading = false;
    this.isHealing = false;
    this.skillCooldownLeft = 0;
    this.skillActiveLeft = 0;
    this.dashTimer = 0;
    this.dashCooldownLeft = 0;
    this.activeEmoteId = null;
    this.activeEmoteTimer = 0;
    this.activeEmoteElapsed = 0;
    this.drivenVehicle = null;
    this.gloos = [];
    this.tracers = [];
    this.grenades = [];
    this.explosions = [];
    this.particles = [];
    this.playerFireKick = 0;
    this.playerHitFlinch = 0;
    this.cameraShake = 0;
    this.killFeed = [];
    this.floatingDamages = [];
    this.fireBlips = [];

    const phases = isCs ? CS_ZONE_PHASES : BR_ZONE_PHASES;
    this.zonePhaseIdx = 0;
    this.zoneShrinking = false;
    this.zoneTimer = phases[0].waitSec;
    if (isCs) {
      this.zoneCenterX = this.dropZone.x;
      this.zoneCenterZ = this.dropZone.z;
      this.zoneRadius = 46;
      this.nextZoneX = this.dropZone.x;
      this.nextZoneZ = this.dropZone.z;
      this.nextZoneRadius = phases[0].targetRadius;
    } else {
      this.zoneCenterX = -10;
      this.zoneCenterZ = 0;
      this.zoneRadius = 195;
      this.nextZoneX = -15 + (Math.random() - 0.5) * 35;
      this.nextZoneZ = (Math.random() - 0.5) * 35;
      this.nextZoneRadius = phases[0].targetRadius;
    }

    this.planeStart = { x: this.dropZone.x - 115, z: this.dropZone.z - 90 };
    this.planeEnd = { x: this.dropZone.x + 115, z: this.dropZone.z + 90 };
    this.planeProgress = 0.08;
    if (isCs) {
      const [sx, sz] = this.findSafeGroundPoint(this.dropZone.x - 16, this.dropZone.z, 6);
      this.px = sx;
      this.pz = sz;
      this.py = 0;
      this.altitude = 0;
      this.grounded = true;
      this.pYaw = Math.atan2(this.dropZone.x - sx, this.dropZone.z - sz);
      this.pPitch = 0.08;
      this.matchPhase = 'combat';
    } else {
      this.px = this.planeStart.x;
      this.pz = this.planeStart.z;
      this.py = 86;
      this.altitude = 86;
      this.pYaw = Math.atan2(this.planeEnd.x - this.planeStart.x, this.planeEnd.z - this.planeStart.z);
      this.pPitch = 0.24;
      this.matchPhase = 'plane';
    }

    const cityLoc = (id: string) => DROP_ZONES.find((d) => d.id === id) ?? DROP_ZONES[0];
    const vDelhi = clampInsideIndia(cityLoc('delhi').x + 12, cityLoc('delhi').z + 18);
    const vMumbai = clampInsideIndia(cityLoc('mumbai').x + 10, cityLoc('mumbai').z - 12);
    const vJaipur = clampInsideIndia(cityLoc('jaipur').x + 20, cityLoc('jaipur').z + 10);
    const vChennai = clampInsideIndia(cityLoc('chennai').x - 14, cityLoc('chennai').z - 8);
    const vKolkata = clampInsideIndia(cityLoc('kolkata').x - 15, cityLoc('kolkata').z + 12);

    this.vehicles = [
      { id: 'v0', kind: 'tuktuk', x: vDelhi[0], z: vDelhi[1], yaw: 0.8, speed: 0, maxSpeed: 19, driverId: null },
      { id: 'v1', kind: 'tuktuk', x: vMumbai[0], z: vMumbai[1], yaw: -0.5, speed: 0, maxSpeed: 19, driverId: null },
      { id: 'v2', kind: 'jeep', x: vJaipur[0], z: vJaipur[1], yaw: 0.4, speed: 0, maxSpeed: 24, driverId: null },
      { id: 'v3', kind: 'jeep', x: vChennai[0], z: vChennai[1], yaw: -1.2, speed: 0, maxSpeed: 24, driverId: null },
      { id: 'v4', kind: 'tuktuk', x: vKolkata[0], z: vKolkata[1], yaw: 0.2, speed: 0, maxSpeed: 19, driverId: null },
    ];

    const weaponsList: WeaponId[] = [
      'ak47',
      'scar',
      'm4a1',
      'groza',
      'mp40',
      'ump',
      'p90',
      'm1887',
      'm1014',
      'awm',
      'kar98k',
      'woodpecker',
      'm249',
      'deagle',
    ];
    this.loots = [];
    for (let i = 0; i < 46; i++) {
      const ang = (i / 46) * Math.PI * 2;
      const rad = 14 + (i % 5) * 28;
      const [lx, lz] = clampInsideIndia(-10 + Math.cos(ang) * rad, Math.sin(ang) * rad);
      const kind: Loot3D['kind'] =
        i % 4 === 0 ? 'weapon' : i % 4 === 1 ? 'armor' : i % 4 === 2 ? 'gloo' : i % 5 === 0 ? 'grenade' : 'medkit';
      this.loots.push({
        id: `l-${i}`,
        kind,
        weaponId: kind === 'weapon' ? weaponsList[i % weaponsList.length] : undefined,
        armorLevel: kind === 'armor' ? ((i % 3) + 1) : undefined,
        x: lx,
        z: lz,
        collected: false,
      });
    }

    // Spawn indoor Gloo Walls, Ballistic Armor & Weapons inside EVERY enterable house!
    this.houseLootAnchors.forEach((anchor, idx) => {
      const [wx, wz] = clampInsideIndia(anchor.x - 1.1, anchor.z - 0.6);
      const [gx, gz] = clampInsideIndia(anchor.x + 1.1, anchor.z + 0.5);
      const [ax, az] = clampInsideIndia(anchor.x, anchor.z + 1.15);
      this.loots.push(
        { id: `hw-${idx}`, kind: 'weapon', weaponId: weaponsList[idx % weaponsList.length], x: wx, z: wz, collected: false },
        { id: `hg-${idx}`, kind: 'gloo', x: gx, z: gz, collected: false },
        { id: `ha-${idx}`, kind: 'armor', armorLevel: idx % 3 === 0 ? 3 : 2, x: ax, z: az, collected: false },
      );
    });

    // Also place guaranteed hot-drop loot right inside the selected Drop Zone!
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const [lx, lz] = clampInsideIndia(this.dropZone.x + Math.cos(ang) * 7, this.dropZone.z + Math.sin(ang) * 7);
      this.loots.push({
        id: `lz-${i}`,
        kind: i === 0 ? 'weapon' : i === 1 ? 'armor' : i === 2 ? 'gloo' : i === 3 ? 'medkit' : 'weapon',
        weaponId: i === 0 ? 'scar' : i === 4 ? 'awm' : undefined,
        armorLevel: i === 1 ? 3 : undefined,
        x: lx,
        z: lz,
        collected: false,
      });
    }

    // Spawn 4-Player Team (Local Player + 3 AI Allies) & Enemies
    this.bots = [];
    const allyWeapons: WeaponId[] = ['ak47', 'mp40', 'scar'];
    for (let a = 0; a < 3; a++) {
      const [ax, az] = isCs
        ? this.findSafeGroundPoint(this.dropZone.x - 15, this.dropZone.z + (a - 1) * 5, 5)
        : this.findSafeGroundPoint(this.dropZone.x + (a - 1) * 6, this.dropZone.z + 4, 8);
      const hpMax = isCs ? 200 : 180;
      this.bots.push({
        id: `ally-${a}`,
        name: ALLY_NAMES[a],
        team: 'ally',
        color: '#22c55e',
        x: ax,
        y: 0,
        z: az,
        yaw: Math.atan2(this.dropZone.x - ax, this.dropZone.z - az),
        hp: hpMax,
        maxHp: hpMax,
        alive: true,
        weaponId: allyWeapons[a % allyWeapons.length],
        fireCooldown: 0.7 + Math.random() * 0.5,
        moveAngle: Math.random() * Math.PI * 2,
        aiTimer: Math.random(),
        hasGloo: false,
        walkPhase: Math.random() * 6,
        muzzleFlashTimer: 0,
        hitFlinchTimer: 0,
        dyingTimer: 0,
        fireKick: 0,
      });
    }

    const enemyCount = isCs ? 4 : Math.max(4, 20 - this.remoteHumans.size);
    for (let i = 0; i < enemyCount; i++) {
      const [bx, bz] = isCs
        ? this.findSafeGroundPoint(this.dropZone.x + 18, this.dropZone.z + (i - 1.5) * 6, 5)
        : (() => {
            const z = DROP_ZONES[i % DROP_ZONES.length];
            const ang = (i * 2.4) % (Math.PI * 2);
            const r = 10 + (i % 5) * 11;
            return this.findSafeGroundPoint(z.x + Math.cos(ang) * r, z.z + Math.sin(ang) * r, 8);
          })();
      const hpMax = isCs ? 200 : 150;
      this.bots.push({
        id: `bot-${i}`,
        name: BOT_NAMES[i % BOT_NAMES.length],
        team: 'enemy',
        color: CHARACTERS[i % CHARACTERS.length].accentCss,
        x: bx,
        y: 0,
        z: bz,
        yaw: Math.random() * Math.PI * 2,
        hp: hpMax,
        maxHp: hpMax,
        alive: true,
        weaponId: weaponsList[i % weaponsList.length],
        fireCooldown: 0.9 + Math.random(),
        moveAngle: Math.random() * Math.PI * 2,
        aiTimer: Math.random() * 2,
        hasGloo: false,
        walkPhase: Math.random() * 6,
        muzzleFlashTimer: 0,
        hitFlinchTimer: 0,
        dyingTimer: 0,
        fireKick: 0,
      });
    }
    this.totalCombatants = 1 + this.bots.length + this.remoteHumans.size;
    this.emitHud();
  }

  public syncRemotePlayersList(
    players: Array<{
      id: string;
      name: string;
      characterId: string;
      x: number;
      y: number;
      z: number;
      yaw: number;
      hp: number;
      alive: boolean;
      weaponId: string;
    }>,
  ) {
    for (const p of players) {
      this.upsertRemotePlayer(p as unknown as Record<string, unknown>);
    }
  }

  public upsertRemotePlayer(p: Record<string, unknown>) {
    const id = String(p.id || p.playerId || '');
    if (!id) return;
    const existing = this.remoteHumans.get(id);
    if (!existing) {
      this.remoteHumans.set(id, {
        id,
        name: String(p.name || 'Player'),
        x: Number(p.x) || 0,
        y: Number(p.y) || 0,
        z: Number(p.z) || 0,
        targetX: Number(p.x) || 0,
        targetY: Number(p.y) || 0,
        targetZ: Number(p.z) || 0,
        yaw: Number(p.yaw) || 0,
        crouch: Boolean(p.crouch),
        hp: Number(p.hp) ?? 200,
        alive: p.alive !== false,
        weaponId: (p.weaponId as WeaponId) || 'ak47',
        walkPhase: 0,
      });
    } else {
      existing.targetX = Number(p.x) ?? existing.targetX;
      existing.targetY = Number(p.y) ?? existing.targetY;
      existing.targetZ = Number(p.z) ?? existing.targetZ;
      existing.yaw = Number(p.yaw) ?? existing.yaw;
      existing.crouch = Boolean(p.crouch);
      existing.hp = Number(p.hp) ?? existing.hp;
      existing.alive = p.alive !== false;
    }
  }

  public removeRemotePlayer(playerId: string) {
    this.remoteHumans.delete(playerId);
  }

  public handleRemoteBullet(data: { from: [number, number, number]; to: [number, number, number] }) {
    if (this.mode !== 'match' || !data.from || !data.to) return;
    this.tracers.push({
      x1: data.from[0],
      y1: data.from[1],
      z1: data.from[2],
      x2: data.to[0],
      y2: data.to[1],
      z2: data.to[2],
      color: '#fbbf24',
      life: 0.1,
    });
  }

  public handleRemoteGloo(data: { x: number; y: number; z: number; yaw: number; skinId?: string }) {
    if (this.mode !== 'match') return;
    const gSkin = getGlooSkin(data.skinId ?? 'gloo-std');
    const maxHp = 450 + gSkin.hpBonus;
    this.gloos.push({ x: data.x, z: data.z, yaw: data.yaw, hp: maxHp, maxHp, skinId: gSkin.id });
  }

  public setVirtualMove(x: number, y: number) {
    this.virtualMoveX = Math.max(-1, Math.min(1, x));
    this.virtualMoveY = Math.max(-1, Math.min(1, y));
  }

  public addVirtualLook(dx: number, dy: number) {
    const activeId = this.slots[this.activeSlot].weaponId;
    const activeSpec = activeId ? WEAPONS[activeId] : null;
    const scopeSens = !this.isAds
      ? this.playerSettings.redDotSensitivity
      : activeSpec?.isSniperScope
        ? this.playerSettings.sniperSensitivity
        : this.playerSettings.adsSensitivity;
    const ySign = this.playerSettings.invertY ? -1 : 1;
    const sens = 0.0046 * this.playerSettings.generalSensitivity * scopeSens;
    this.pYaw -= dx * sens;
    this.pPitch = Math.max(-0.48, Math.min(0.78, this.pPitch + dy * 0.85 * sens * ySign));
  }

  public triggerFire(active: boolean) {
    this.isFiringInput = active;
    if (active && this.mode === 'match' && this.matchPhase === 'combat') {
      this.tryFire();
    }
  }

  public triggerAds(active?: boolean) {
    if (this.playerSettings.scopeMode === 'toggle') {
      if (active === false) return;
      if (active === true) {
        this.isAds = !this.isAds;
        return;
      }
    }
    this.isAds = active !== undefined ? active : !this.isAds;
  }

  public triggerJump() {
    if (this.matchPhase === 'plane') {
      this.matchPhase = 'parachute';
      this.pPitch = 0.55;
    } else if (this.matchPhase === 'combat' && this.grounded && !this.drivenVehicle) {
      this.pvy = 8.4;
      this.grounded = false;
      this.isCrouching = false;
    }
  }

  public triggerCrouch() {
    if (this.matchPhase === 'combat') this.isCrouching = !this.isCrouching;
  }

  public triggerReload() {
    if (this.matchPhase !== 'combat' || this.isReloading) return;
    const slot = this.slots[this.activeSlot];
    if (!slot.weaponId) return;
    const spec = getEffectiveWeaponStats(slot.weaponId, this.equippedSkins);
    if (spec.isMelee || slot.ammoInMag >= spec.magSize || slot.reserveAmmo <= 0) return;
    this.isReloading = true;
    this.reloadDuration = spec.reloadSec;
    this.reloadTimer = spec.reloadSec;
    gameAudio.playReload();
  }

  public triggerGloo() {
    if (this.matchPhase !== 'combat' || this.glooWallsCount <= 0 || this.drivenVehicle) return;
    let gx = this.px + Math.sin(this.pYaw) * 2.15;
    let gz = this.pz + Math.cos(this.pYaw) * 2.15;
    for (const d of [2.35, 1.85, 1.45]) {
      const tx = this.px + Math.sin(this.pYaw) * d;
      const tz = this.pz + Math.cos(this.pYaw) * d;
      if (!this.collidesHorizontal(tx, this.py, tz, 0.45)) {
        gx = tx;
        gz = tz;
        break;
      }
    }
    this.glooWallsCount--;
    const gSkin = getGlooSkin(this.equippedGlooSkinId);
    const maxHp = (this.selectedChar.id === 'meera' ? 630 : 450) + gSkin.hpBonus;
    this.gloos.push({ x: gx, z: gz, yaw: this.pYaw, hp: maxHp, maxHp, skinId: gSkin.id });
    gameAudio.playGlooDeploy();
    this.callbacks.onSendWs?.({ type: 'gloo_deployed', x: gx, y: 0, z: gz, yaw: this.pYaw, skinId: gSkin.id });
  }

  public triggerMedkit() {
    if (this.matchPhase !== 'combat' || this.isHealing || this.medkitsCount <= 0 || this.hp >= this.maxHp) return;
    this.isHealing = true;
    this.healTimer = this.healDuration;
  }

  public triggerGrenade() {
    if (this.matchPhase !== 'combat' || this.grenadesCount <= 0) return;
    this.grenadesCount--;
    const cosP = Math.cos(this.pPitch);
    const fx = Math.sin(this.pYaw) * cosP;
    const fy = -Math.sin(this.pPitch) + 0.35;
    const fz = Math.cos(this.pYaw) * cosP;
    this.grenades.push({
      x: this.px + Math.sin(this.pYaw) * 0.8,
      y: this.py + 1.5,
      z: this.pz + Math.cos(this.pYaw) * 0.8,
      vx: fx * 19,
      vy: fy * 14,
      vz: fz * 19,
      fuse: 1.8,
      ownerName: this.playerName,
      isPlayer: true,
    });
  }

  public triggerSkill() {
    if (this.matchPhase !== 'combat' || this.skillCooldownLeft > 0) return;
    this.skillCooldownLeft = this.selectedChar.cooldownSec;
    this.skillActiveLeft = this.selectedChar.durationSec;
    gameAudio.playPickup();
    if (this.selectedChar.id === 'meera') {
      this.glooWallsCount += 2;
      this.triggerGloo();
    } else if (this.selectedChar.id === 'kavya') {
      this.ep = Math.min(this.maxEp, this.ep + 30);
    } else if (this.selectedChar.id === 'kabir') {
      if (this.vestLevel === 0) {
        this.vestLevel = 2;
        this.vestMaxHp = ARMOR_SETS[1].vestHp;
        this.vestHp = ARMOR_SETS[1].vestHp;
      } else {
        this.vestHp = Math.min(this.vestMaxHp || 220, this.vestHp + 65);
      }
    } else if (this.selectedChar.id === 'vikram') {
      const slot = this.slots[this.activeSlot];
      if (slot.weaponId) {
        slot.ammoInMag = getEffectiveWeaponStats(slot.weaponId, this.equippedSkins).magSize;
      }
    } else if (this.selectedChar.id === 'roshni') {
      this.hp = Math.min(this.maxHp, this.hp + 35);
      this.ep = Math.min(this.maxEp, this.ep + 65);
    }
  }

  public triggerDash() {
    if (this.mode !== 'match' || this.matchPhase !== 'combat' || this.drivenVehicle) return;
    if (this.dashCooldownLeft > 0 || this.dashTimer > 0) return;
    this.dashTimer = 0.42;
    this.dashCooldownLeft = 2.8;
    this.dashYaw = this.pYaw;
    this.isCrouching = false;
    this.isAds = false;
    this.activeEmoteId = null;
    this.activeEmoteTimer = 0;
    gameAudio.playPickup();
  }

  public triggerEmote(emoteId: EmoteId) {
    const spec = EMOTES.find((e) => e.id === emoteId);
    if (!spec) return;
    if (this.mode === 'lobby') {
      this.lobbyEmoteId = emoteId;
      this.lobbyEmoteTimer = spec.durationSec;
      this.lobbyEmoteElapsed = 0;
      gameAudio.playEmoteVoice(emoteId, spec.spokenLine, this.selectedChar.id);
      return;
    }
    if (this.mode === 'match' && this.matchPhase === 'combat' && !this.drivenVehicle) {
      this.activeEmoteId = emoteId;
      this.activeEmoteTimer = spec.durationSec;
      this.activeEmoteElapsed = 0;
      this.isAds = false;
      this.isFiringInput = false;
      this.isCrouching = false;
      gameAudio.playEmoteVoice(emoteId, spec.spokenLine, this.selectedChar.id);
      this.emitHud();
    }
  }

  public triggerInteract() {
    if (this.matchPhase === 'plane') {
      this.matchPhase = 'parachute';
      this.pPitch = 0.55;
      return;
    }
    if (this.matchPhase !== 'combat') return;

    if (this.drivenVehicle) {
      this.drivenVehicle.driverId = null;
      this.drivenVehicle.speed = 0;
      this.drivenVehicle = null;
      return;
    }

    for (const v of this.vehicles) {
      if (!v.driverId && Math.hypot(v.x - this.px, v.z - this.pz) < 4.5) {
        this.drivenVehicle = v;
        v.driverId = 'player';
        gameAudio.playPickup();
        return;
      }
    }

    const nearest = this.findNearestLoot(4.0);
    if (nearest) this.collectLoot(nearest, true);
  }

  public switchSlot(slotIdx: 0 | 1 | 2) {
    this.activeSlot = slotIdx;
    this.isReloading = false;
    this.isAds = false;
  }

  private findNearestLoot(maxDist: number): Loot3D | null {
    let best: Loot3D | null = null;
    let bestD = maxDist;
    for (const l of this.loots) {
      if (l.collected) continue;
      const d = Math.hypot(l.x - this.px, l.z - this.pz);
      if (d < bestD) {
        bestD = d;
        best = l;
      }
    }
    return best;
  }

  private collectLoot(lp: Loot3D, manual: boolean) {
    if (lp.collected) return;
    if (lp.kind === 'medkit') {
      if (this.medkitsCount >= 6) return;
      this.medkitsCount++;
      lp.collected = true;
    } else if (lp.kind === 'gloo') {
      if (this.glooWallsCount >= 10) return;
      this.glooWallsCount = Math.min(10, this.glooWallsCount + 2);
      lp.collected = true;
    } else if (lp.kind === 'grenade') {
      if (this.grenadesCount >= 4) return;
      this.grenadesCount++;
      lp.collected = true;
    } else if (lp.kind === 'armor' && lp.armorLevel) {
      const armorDef = ARMOR_SETS.find((a) => a.level === lp.armorLevel) ?? ARMOR_SETS[0];
      if (lp.armorLevel > this.vestLevel || lp.armorLevel > this.helmetLevel || this.vestHp < armorDef.vestHp * 0.65) {
        this.vestLevel = Math.max(this.vestLevel, lp.armorLevel);
        const vestDef = ARMOR_SETS.find((a) => a.level === this.vestLevel) ?? armorDef;
        this.vestMaxHp = vestDef.vestHp;
        this.vestHp = vestDef.vestHp;

        this.helmetLevel = Math.max(this.helmetLevel, lp.armorLevel);
        const helmDef = ARMOR_SETS.find((a) => a.level === this.helmetLevel) ?? armorDef;
        this.helmetMaxHp = helmDef.helmetHp;
        this.helmetHp = helmDef.helmetHp;
        lp.collected = true;
      }
    } else if (lp.kind === 'weapon' && lp.weaponId) {
      const spec = getEffectiveWeaponStats(lp.weaponId, this.equippedSkins);
      const skinId = getEquippedSkin(lp.weaponId, this.equippedSkins).id;
      const existingIdx = this.slots.findIndex((s) => s.weaponId === lp.weaponId);
      if (existingIdx !== -1) {
        this.slots[existingIdx].reserveAmmo += spec.magSize * 2;
        lp.collected = true;
      } else if (!this.slots[0].weaponId) {
        this.slots[0] = { weaponId: lp.weaponId, ammoInMag: spec.magSize, reserveAmmo: spec.magSize * 3, skinId };
        this.switchSlot(0);
        lp.collected = true;
      } else if (!this.slots[1].weaponId) {
        this.slots[1] = { weaponId: lp.weaponId, ammoInMag: spec.magSize, reserveAmmo: spec.magSize * 3, skinId };
        this.switchSlot(1);
        lp.collected = true;
      } else if (manual) {
        const idx = this.activeSlot === 2 ? 0 : this.activeSlot;
        this.slots[idx] = { weaponId: lp.weaponId, ammoInMag: spec.magSize, reserveAmmo: spec.magSize * 3, skinId };
        this.switchSlot(idx as 0 | 1);
        lp.collected = true;
      }
    }
    if (lp.collected) gameAudio.playPickup();
  }

  private collidesHorizontal(x: number, y: number, z: number, radius: number): boolean {
    for (const o of this.obstacles) {
      if (o.collides === false) continue;
      const oMinY = o.minY ?? 0;
      if (y >= o.h || y + 1.8 <= oMinY) continue;
      if (x + radius > o.x - o.w / 2 && x - radius < o.x + o.w / 2 && z + radius > o.z - o.d / 2 && z - radius < o.z + o.d / 2) {
        return true;
      }
    }
    for (const g of this.gloos) {
      if (Math.hypot(x - g.x, z - g.z) < radius + 1.4 && y < 2.4) return true;
    }
    return false;
  }

  private rayHitsObstacle(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number): number {
    let closest = maxDist;
    for (const o of this.obstacles) {
      if (o.collides === false) continue;
      if (Math.abs(o.x - ox) > maxDist + o.w && Math.abs(o.z - oz) > maxDist + o.d) continue;
      const minX = o.x - o.w / 2;
      const maxX = o.x + o.w / 2;
      const minY = o.minY ?? 0;
      const maxY = o.h;
      const minZ = o.z - o.d / 2;
      const maxZ = o.z + o.d / 2;

      const t1 = (minX - ox) / (dx || 1e-6);
      const t2 = (maxX - ox) / (dx || 1e-6);
      const t3 = (minY - oy) / (dy || 1e-6);
      const t4 = (maxY - oy) / (dy || 1e-6);
      const t5 = (minZ - oz) / (dz || 1e-6);
      const t6 = (maxZ - oz) / (dz || 1e-6);

      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));
      if (tmax >= 0 && tmin <= tmax && tmin > 0.3 && tmin < closest) {
        closest = tmin;
      }
    }
    return closest;
  }

  private tryFire() {
    if (this.fireCooldown > 0 || this.isReloading) return;
    const slot = this.slots[this.activeSlot];
    if (!slot.weaponId) return;
    const spec = getEffectiveWeaponStats(slot.weaponId, this.equippedSkins);
    if (!spec.isMelee && slot.ammoInMag <= 0) {
      this.triggerReload();
      return;
    }
    if (!spec.isMelee) slot.ammoInMag--;
    this.activeEmoteId = null;
    this.activeEmoteTimer = 0;
    this.isHealing = false;
    this.fireCooldown = spec.fireRateMs / 1000;
    this.muzzleFlashTimer = 0.08;
    this.playerFireKick = 1.0;
    this.cameraShake = Math.min(0.18, this.cameraShake + (spec.isMelee ? 0.02 : 0.045));
    this.recoilOffset = Math.min(0.08, this.recoilOffset + spec.recoilKick);
    gameAudio.playGunshot(spec.id);
    this.fireBlips.push({ x: this.px, z: this.pz, ttl: 1.0 });

    const muzzleX = this.px + Math.sin(this.pYaw) * 0.6;
    const muzzleY = this.py + (this.isCrouching ? 1.05 : 1.48);
    const muzzleZ = this.pz + Math.cos(this.pYaw) * 0.6;

    // Crosshair world aim ray from camera
    const cosP = Math.cos(this.camPitch);
    const aimDirX = Math.sin(this.camYaw) * cosP;
    const aimDirY = -Math.sin(this.camPitch);
    const aimDirZ = Math.cos(this.camYaw) * cosP;
    const targetDist = 55;
    const aimPointX = this.camX + aimDirX * targetDist;
    const aimPointY = this.camY + aimDirY * targetDist;
    const aimPointZ = this.camZ + aimDirZ * targetDist;

    let baseDx = aimPointX - muzzleX;
    let baseDy = aimPointY - muzzleY;
    let baseDz = aimPointZ - muzzleZ;
    const baseLen = Math.hypot(baseDx, baseDy, baseDz) || 1;
    baseDx /= baseLen;
    baseDy /= baseLen;
    baseDz /= baseLen;

    if (this.playerSettings.aimAssist !== 'off' && !spec.isMelee) {
      const maxCone = this.playerSettings.aimAssist === 'full' ? 0.095 : 0.045;
      const pull = this.playerSettings.aimAssist === 'full' ? 0.65 : 0.35;
      let bestCos = Math.cos(maxCone);
      let tx = 0;
      let ty = 0;
      let tz = 0;
      let found = false;
      for (const bot of this.bots) {
        if (!bot.alive || bot.team === 'ally') continue;
        const dx = bot.x - muzzleX;
        const dy = bot.y + 1.3 - muzzleY;
        const dz = bot.z - muzzleZ;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > spec.range || dist < 1.5) continue;
        const dot = (baseDx * dx + baseDy * dy + baseDz * dz) / dist;
        if (dot > bestCos) {
          bestCos = dot;
          tx = dx / dist;
          ty = dy / dist;
          tz = dz / dist;
          found = true;
        }
      }
      if (found) {
        baseDx += (tx - baseDx) * pull;
        baseDy += (ty - baseDy) * pull;
        baseDz += (tz - baseDz) * pull;
        const l2 = Math.hypot(baseDx, baseDy, baseDz) || 1;
        baseDx /= l2;
        baseDy /= l2;
        baseDz /= l2;
      }
    }

    const zoyaSpreadBoost = this.skillActiveLeft > 0 && this.selectedChar.id === 'zoya' ? 0.45 : 1.0;
    for (let p = 0; p < spec.pellets; p++) {
      const spreadScale = (this.isAds ? spec.spread * 0.35 : spec.spread * 1.15) * zoyaSpreadBoost;
      const sx = baseDx + (Math.random() - 0.5) * spreadScale;
      const sy = baseDy + (Math.random() - 0.5) * spreadScale * 0.7;
      const sz = baseDz + (Math.random() - 0.5) * spreadScale;
      const sLen = Math.hypot(sx, sy, sz) || 1;
      const dx = sx / sLen;
      const dy = sy / sLen;
      const dz = sz / sLen;

      const wallDist = this.rayHitsObstacle(muzzleX, muzzleY, muzzleZ, dx, dy, dz, spec.range);
      let bestDist = wallDist;
      let hitBot: Bot3D | null = null;
      let hitHeadshot = false;
      let hitY = muzzleY + dy * bestDist;

      // Check Gloo Wall hits
      let hitGloo: Gloo3D | null = null;
      for (const gl of this.gloos) {
        const gx = gl.x - muzzleX;
        const gz = gl.z - muzzleZ;
        const proj = gx * dx + gz * dz;
        if (proj <= 0.3 || proj > bestDist) continue;
        const hitX = muzzleX + dx * proj;
        const hitZ = muzzleZ + dz * proj;
        const gY = muzzleY + dy * proj;
        if (gY >= 0 && gY <= 2.6 && Math.hypot(hitX - gl.x, hitZ - gl.z) < 1.9) {
          bestDist = proj;
          hitGloo = gl;
        }
      }

      for (const bot of this.bots) {
        if (!bot.alive || bot.team === 'ally') continue;
        const bx = bot.x - muzzleX;
        const bz = bot.z - muzzleZ;
        const horizLen = Math.hypot(dx, dz) || 1;
        const proj = (bx * dx + bz * dz) / (horizLen * horizLen);
        if (proj <= 0.4 || proj > bestDist) continue;
        const ix = muzzleX + dx * proj;
        const iz = muzzleZ + dz * proj;
        const iy = muzzleY + dy * proj;
        const perpHoriz = Math.hypot(ix - bot.x, iz - bot.z);
        if (perpHoriz < 0.78 && iy >= bot.y - 0.1 && iy <= bot.y + 1.95) {
          bestDist = proj;
          hitBot = bot;
          hitGloo = null;
          hitY = iy;
          hitHeadshot = iy >= bot.y + 1.38 && perpHoriz < 0.48;
        }
      }

      const endX = muzzleX + dx * bestDist;
      const endY = muzzleY + dy * bestDist;
      const endZ = muzzleZ + dz * bestDist;

      if (hitBot) {
        let mult = this.skillActiveLeft > 0 && this.selectedChar.id === 'rana' ? 1.22 : 1.0;
        if (
          this.skillActiveLeft > 0 &&
          this.selectedChar.id === 'vikram' &&
          (spec.category === 'SMG' || spec.category === 'Shotgun' || spec.category === 'Melee')
        ) {
          mult *= 1.28;
        }
        const dmg = Math.round(spec.damage * (hitHeadshot ? spec.headshotMult : 1) * mult);
        this.damageBot(hitBot, dmg, hitHeadshot, spec.name);
        this.spawnParticles(endX, endY, endZ, hitHeadshot ? '#ef4444' : '#f97316', hitHeadshot ? 7 : 4, 5, 13);
        this.hitMarker = hitHeadshot ? 'headshot' : 'body';
        this.hitMarkerTimer = 0.22;
        gameAudio.playHit(hitHeadshot);

        const screenPt = this.projectWorldPoint(hitBot.x, hitY + 0.3, hitBot.z);
        if (screenPt) {
          this.floatingDamages.push({
            id: `d-${Date.now()}-${Math.random()}`,
            x: screenPt.sx,
            y: screenPt.sy - 14,
            amount: dmg,
            headshot: hitHeadshot,
            age: 0,
          });
        }
      } else if (hitGloo) {
        this.spawnParticles(endX, endY, endZ, '#38bdf8', 4, 4.5, 12);
        hitGloo.hp -= spec.damage;
        if (hitGloo.hp <= 0) {
          this.gloos = this.gloos.filter((g) => g !== hitGloo);
        }
      } else {
        this.spawnParticles(endX, endY, endZ, '#d6b484', 3, 3.6, 8);
      }

      this.tracers.push({
        x1: muzzleX,
        y1: muzzleY,
        z1: muzzleZ,
        x2: endX,
        y2: endY,
        z2: endZ,
        color: spec.color,
        life: 0.08,
      });
      this.callbacks.onSendWs?.({
        type: 'bullet_fired',
        from: [muzzleX, muzzleY, muzzleZ],
        to: [endX, endY, endZ],
      });
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    color: string,
    count: number,
    speed: number,
    gravity: number,
  ) {
    if (this.particles.length > 80) return;
    for (let i = 0; i < count; i++) {
      const life = 0.25 + Math.random() * 0.2;
      this.particles.push({
        x,
        y,
        z,
        vx: (Math.random() - 0.5) * speed,
        vy: (Math.random() * 0.7 + 0.25) * speed,
        vz: (Math.random() - 0.5) * speed,
        life,
        maxLife: life,
        color,
        size: 0.1 + Math.random() * 0.08,
        gravity,
      });
    }
  }

  private damageBot(bot: Bot3D, amount: number, headshot: boolean, weaponName: string, killerName = this.playerName) {
    if (!bot.alive) return;
    bot.hp -= amount;
    bot.hitFlinchTimer = 0.26;
    if (killerName === this.playerName) this.damageDealt += amount;

    if (bot.hp > 0 && bot.hp < 65 && !bot.hasGloo) {
      bot.hasGloo = true;
      this.gloos.push({ x: bot.x + Math.sin(bot.yaw) * 2.2, z: bot.z + Math.cos(bot.yaw) * 2.2, yaw: bot.yaw, hp: 450, maxHp: 450 });
    }

    if (bot.hp <= 0) {
      bot.alive = false;
      bot.dyingTimer = 0.65;
      this.loots.push(
        { id: `db-${bot.id}`, kind: 'weapon', weaponId: bot.weaponId, x: bot.x, z: bot.z, collected: false },
        { id: `dbg-${bot.id}`, kind: 'gloo', x: bot.x + 0.85, z: bot.z + 0.45, collected: false },
        { id: `dba-${bot.id}`, kind: 'armor', armorLevel: Math.random() > 0.45 ? 3 : 2, x: bot.x - 0.85, z: bot.z - 0.45, collected: false },
      );
      if (killerName === this.playerName) {
        this.kills++;
        if (headshot) this.headshots++;
        this.recentKillText = headshot
          ? `HEADSHOT · ${bot.name} (+${COINS_PER_KILL} COINS!)`
          : `ELIMINATED · ${bot.name} (+${COINS_PER_KILL} COINS)`;
        this.recentKillTimer = 2.4;
      }
      this.pushKillFeed(killerName, bot.name, weaponName, headshot, killerName === this.playerName);
      this.checkVictory();
    }
  }

  private damagePlayer(amount: number, headshot: boolean, attacker: string, weapon: string) {
    if (this.hp <= 0 || this.matchPhase !== 'combat') return;
    let finalDmg = amount;
    if (headshot && this.helmetLevel > 0 && this.helmetHp > 0) {
      const def = ARMOR_SETS.find((a) => a.level === this.helmetLevel);
      const absorb = Math.min(this.helmetHp, amount * ((def?.headReductionPct ?? 35) / 100));
      this.helmetHp -= absorb;
      finalDmg -= absorb;
      if (this.helmetHp <= 0) {
        this.helmetLevel = 0;
        this.helmetMaxHp = 0;
      }
    } else if (!headshot && this.vestLevel > 0 && this.vestHp > 0) {
      const def = ARMOR_SETS.find((a) => a.level === this.vestLevel);
      const absorb = Math.min(this.vestHp, amount * ((def?.bodyReductionPct ?? 30) / 100));
      this.vestHp -= absorb;
      finalDmg -= absorb;
      if (this.vestHp <= 0) {
        this.vestLevel = 0;
        this.vestMaxHp = 0;
      }
    }
    if (this.skillActiveLeft > 0 && this.selectedChar.id === 'kabir') {
      finalDmg *= 0.75;
    }
    this.playerHitFlinch = 0.28;
    this.cameraShake = Math.min(0.24, this.cameraShake + 0.08);
    this.hp = Math.max(0, this.hp - Math.round(finalDmg));
    if (this.hp <= 0) {
      this.eliminatedBy = attacker;
      this.pushKillFeed(attacker, this.playerName, weapon, headshot, true);
      this.endMatch(false);
    }
  }

  private pushKillFeed(killer: string, victim: string, weapon: string, headshot: boolean, isPlayerInvolved: boolean) {
    this.killFeed = [
      { id: `kf-${Date.now()}-${Math.random()}`, killer, victim, weapon, headshot, isPlayerInvolved, time: Date.now() },
      ...this.killFeed,
    ].slice(0, 5);
  }

  private checkVictory() {
    const aliveEnemies = this.bots.filter((b) => b.alive && b.team === 'enemy').length;
    const aliveHumans = Array.from(this.remoteHumans.values()).filter((r) => r.alive).length;
    if (aliveEnemies + aliveHumans === 0 && this.hp > 0 && this.matchPhase !== 'ended') {
      this.endMatch(true);
    }
  }

  private endMatch(booyah: boolean) {
    this.matchPhase = 'ended';
    this.isFiringInput = false;
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
    const aliveEnemies = this.bots.filter((b) => b.alive && b.team === 'enemy').length;
    const aliveHumans = Array.from(this.remoteHumans.values()).filter((r) => r.alive).length;
    const rank = booyah ? 1 : aliveEnemies + aliveHumans + 1;
    if (booyah) gameAudio.playBooyah();
    this.emitHud();
    this.callbacks.onMatchEnd({
      gameMode: this.gameMode,
      booyah,
      rank,
      totalCombatants: this.totalCombatants,
      kills: this.kills,
      headshots: this.headshots,
      damage: Math.round(this.damageDealt),
      survivalSec: Math.round(this.survivalSec),
      eliminatedBy: this.eliminatedBy,
    });
  }

  private startLoop() {
    const tick = () => {
      if (this.destroyed) return;
      const now = performance.now();
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private update(dt: number) {
    if (this.mode === 'lobby') {
      if (!this.isDraggingLobby) {
        this.lobbyYaw += dt * 0.45;
      }
      if (this.lobbyEmoteTimer > 0) {
        this.lobbyEmoteTimer -= dt;
        this.lobbyEmoteElapsed += dt;
        if (this.lobbyEmoteTimer <= 0) this.lobbyEmoteId = null;
      }
      return;
    }
    if (this.mode === 'scout') {
      this.scoutYaw += dt * 0.38;
      return;
    }
    if (this.mode !== 'match') return;

    this.survivalSec += dt;
    if (this.matchPhase !== 'ended' && this.matchTimeLimitSec - this.survivalSec <= 0) {
      const aliveAllies = (this.hp > 0 ? 1 : 0) + this.bots.filter((b) => b.alive && b.team === 'ally').length;
      const aliveEnemies = this.bots.filter((b) => b.alive && b.team === 'enemy').length;
      if (this.gameMode === 'cs') {
        if (aliveAllies > aliveEnemies) {
          this.endMatch(true);
        } else {
          this.eliminatedBy = 'Time Expired (4v4 Clash)';
          this.endMatch(false);
        }
      } else {
        if (aliveEnemies === 0 && this.hp > 0) {
          this.endMatch(true);
        } else {
          this.eliminatedBy = 'Match Time Limit (40:00)';
          this.endMatch(false);
        }
      }
      return;
    }

    this.recoilOffset *= Math.exp(-12 * dt);
    this.playerFireKick *= Math.exp(-16 * dt);
    this.playerHitFlinch = Math.max(0, this.playerHitFlinch - dt);
    this.cameraShake *= Math.exp(-14 * dt);
    if (this.recentKillTimer > 0) {
      this.recentKillTimer -= dt;
      if (this.recentKillTimer <= 0) {
        this.recentKillText = null;
      }
    }
    if (this.hitMarkerTimer > 0) {
      this.hitMarkerTimer -= dt;
      if (this.hitMarkerTimer <= 0) this.hitMarker = 'none';
    }
    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy -= pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
    }

    this.floatingDamages = this.floatingDamages
      .map((d) => ({ ...d, y: d.y - 38 * dt, age: d.age + dt }))
      .filter((d) => d.age < 0.75);
    this.fireBlips = this.fireBlips.map((b) => ({ ...b, ttl: b.ttl - dt })).filter((b) => b.ttl > 0);

    // Arrow keys smooth camera rotation in all match phases
    const arrowTurn = (this.keys['ArrowRight'] ? 1 : 0) - (this.keys['ArrowLeft'] ? 1 : 0);
    const arrowPitch = (this.keys['ArrowDown'] ? 1 : 0) - (this.keys['ArrowUp'] ? 1 : 0);
    if (arrowTurn !== 0) this.pYaw -= arrowTurn * 2.4 * this.mouseSensitivity * dt;
    if (arrowPitch !== 0) {
      this.pPitch = Math.max(-0.45, Math.min(0.75, this.pPitch + arrowPitch * 1.4 * this.mouseSensitivity * dt));
    }

    if (this.matchPhase === 'plane') {
      this.planeProgress += dt * 0.048;
      this.px = this.planeStart.x + (this.planeEnd.x - this.planeStart.x) * this.planeProgress;
      this.pz = this.planeStart.z + (this.planeEnd.z - this.planeStart.z) * this.planeProgress;
      this.py = 86;
      this.altitude = 86;
      this.pYaw = Math.atan2(this.planeEnd.x - this.planeStart.x, this.planeEnd.z - this.planeStart.z);
      if (this.planeProgress >= 0.9) {
        this.matchPhase = 'parachute';
        this.pPitch = 0.52;
      }
    } else if (this.matchPhase === 'parachute') {
      const forwardIn = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0) - this.virtualMoveY;
      const strafeIn = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0) + this.virtualMoveX;
      const sinY = Math.sin(this.pYaw);
      const cosY = Math.cos(this.pYaw);
      const nx = Math.max(-175, Math.min(175, this.px + (sinY * forwardIn - cosY * strafeIn) * 24 * dt));
      const nz = Math.max(-175, Math.min(175, this.pz + (cosY * forwardIn + sinY * strafeIn) * 24 * dt));
      [this.px, this.pz] = clampInsideIndia(nx, nz);

      const dive = this.keys['KeyW'] || this.virtualMoveY < -0.2 ? 22 : 14;
      this.py -= dive * dt;
      this.altitude = Math.max(0, this.py);
      if (this.py <= 0) {
        this.py = 0;
        this.altitude = 0;
        this.grounded = true;
        this.pPitch = 0.12;
        this.matchPhase = 'combat';
      }
    } else if (this.matchPhase === 'combat') {
      if (this.fireCooldown > 0) this.fireCooldown -= dt;
      if (this.dashCooldownLeft > 0) this.dashCooldownLeft = Math.max(0, this.dashCooldownLeft - dt);
      if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - dt);
      if (this.activeEmoteTimer > 0) {
        this.activeEmoteTimer -= dt;
        this.activeEmoteElapsed += dt;
        if (this.activeEmoteTimer <= 0) {
          this.activeEmoteId = null;
          this.activeEmoteTimer = 0;
        }
      }
      if (this.skillCooldownLeft > 0) this.skillCooldownLeft = Math.max(0, this.skillCooldownLeft - dt);
      if (this.skillActiveLeft > 0) {
        this.skillActiveLeft = Math.max(0, this.skillActiveLeft - dt);
        if (this.selectedChar.id === 'kavya' || this.selectedChar.id === 'roshni') {
          this.hp = Math.min(this.maxHp, this.hp + 6 * dt);
        }
      }
      if (this.ep > 0 && this.hp < this.maxHp) {
        const conv = Math.min(this.ep, 2.2 * dt);
        this.ep -= conv;
        this.hp = Math.min(this.maxHp, this.hp + conv);
      }
      if (this.isReloading) {
        this.reloadTimer -= dt;
        if (this.reloadTimer <= 0) {
          this.isReloading = false;
          const slot = this.slots[this.activeSlot];
          if (slot.weaponId) {
            const take = Math.min(WEAPONS[slot.weaponId].magSize - slot.ammoInMag, slot.reserveAmmo);
            slot.ammoInMag += take;
            slot.reserveAmmo -= take;
          }
        }
      }
      if (this.isHealing) {
        this.healTimer -= dt;
        if (this.healTimer <= 0) {
          this.isHealing = false;
          if (this.medkitsCount > 0) {
            this.medkitsCount--;
            this.hp = Math.min(this.maxHp, this.hp + 75);
            gameAudio.playPickup();
          }
        }
      }

      if (this.drivenVehicle) {
        const v = this.drivenVehicle;
        const thr = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0) - this.virtualMoveY;
        const str = (this.keys['KeyA'] ? 1 : 0) - (this.keys['KeyD'] ? 1 : 0) - this.virtualMoveX;
        v.speed = Math.max(-8, Math.min(v.maxSpeed, v.speed + thr * 18 * dt));
        if (Math.abs(thr) < 0.05) v.speed *= Math.exp(-3.2 * dt);
        if (Math.abs(v.speed) > 0.3) v.yaw += str * 2.1 * (v.speed >= 0 ? 1 : -1) * dt;

        const nx = Math.max(-180, Math.min(180, v.x + Math.sin(v.yaw) * v.speed * dt));
        const nz = Math.max(-180, Math.min(180, v.z + Math.cos(v.yaw) * v.speed * dt));
        if (pointInIndia(nx, nz) && !this.collidesHorizontal(nx, 0, nz, 1.3)) {
          v.x = nx;
          v.z = nz;
        } else {
          v.speed *= -0.25;
        }
        this.px = v.x;
        this.pz = v.z;
        this.py = 0;
        this.pYaw = v.yaw;

        if (Math.abs(v.speed) > 9) {
          for (const bot of this.bots) {
            if (!bot.alive) continue;
            if (Math.hypot(bot.x - v.x, bot.z - v.z) < 2.2) {
              this.damageBot(bot, 95, false, v.kind === 'tuktuk' ? 'Auto-Rickshaw' : 'Patrol Jeep');
            }
          }
        }
      } else {
        const forwardIn = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0) - this.virtualMoveY;
        const strafeIn = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0) + this.virtualMoveX;
        this.isSprinting =
          (Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']) || (this.autoSprintEnabled && forwardIn > 0.55)) &&
          forwardIn > 0.2 &&
          !this.isAds &&
          !this.isCrouching;

        let speed = 7.6;
        if (this.isSprinting) speed = 10.8;
        if (this.isCrouching) speed = 4.6;
        if (this.isAds) speed = 4.8;
        if (this.skillActiveLeft > 0 && this.selectedChar.id === 'veer') speed *= 1.35;
        if (this.skillActiveLeft > 0 && this.selectedChar.id === 'zoya') speed *= 1.25;

        const sinY = Math.sin(this.pYaw);
        const cosY = Math.cos(this.pYaw);
        let dx = sinY * forwardIn - cosY * strafeIn;
        let dz = cosY * forwardIn + sinY * strafeIn;
        const mag = Math.hypot(dx, dz);
        if (mag > 1) {
          dx /= mag;
          dz /= mag;
        }

        if (mag > 0.35 && this.activeEmoteId) {
          this.activeEmoteId = null;
          this.activeEmoteTimer = 0;
        }

        if (this.dashTimer > 0) {
          this.walkPhase += dt * 16;
          const ddx = Math.sin(this.dashYaw);
          const ddz = Math.cos(this.dashYaw);
          const nx = Math.max(-175, Math.min(175, this.px + ddx * 19.5 * dt));
          if (pointInIndia(nx, this.pz) && !this.collidesHorizontal(nx, this.py, this.pz, 0.44)) this.px = nx;
          const nz = Math.max(-175, Math.min(175, this.pz + ddz * 19.5 * dt));
          if (pointInIndia(this.px, nz) && !this.collidesHorizontal(this.px, this.py, nz, 0.44)) this.pz = nz;
        } else if (mag > 0.05) {
          this.walkPhase += dt * (this.isSprinting ? 14 : 9.5);
          if (this.isSprinting && this.isHealing) this.isHealing = false;

          const nx = Math.max(-175, Math.min(175, this.px + dx * speed * dt));
          if (pointInIndia(nx, this.pz) && !this.collidesHorizontal(nx, this.py, this.pz, 0.44)) {
            this.px = nx;
          }
          const nz = Math.max(-175, Math.min(175, this.pz + dz * speed * dt));
          if (pointInIndia(this.px, nz) && !this.collidesHorizontal(this.px, this.py, nz, 0.44)) {
            this.pz = nz;
          }
        }

        this.pvy -= 24 * dt;
        this.py += this.pvy * dt;
        if (this.py <= 0) {
          this.py = 0;
          this.pvy = 0;
          this.grounded = true;
        }

        if (this.isFiringInput) this.tryFire();
        if (this.playerSettings.autoPickup) {
          const autoLoot = this.findNearestLoot(2.2);
          if (autoLoot) this.collectLoot(autoLoot, false);
        }
      }
    }

    // Update Zone (BR: Zone starts shrinking after 20 min; CS: fast 4v4 clash)
    if (this.matchPhase === 'combat') {
      const phases = this.gameMode === 'cs' ? CS_ZONE_PHASES : BR_ZONE_PHASES;
      const pDef = phases[Math.min(this.zonePhaseIdx, phases.length - 1)];
      this.zoneTimer -= dt;
      if (!this.zoneShrinking && this.zoneTimer <= 0) {
        this.zoneShrinking = true;
        this.zoneTimer = pDef.shrinkSec;
        this.zoneStartX = this.zoneCenterX;
        this.zoneStartZ = this.zoneCenterZ;
        this.zoneStartRadius = this.zoneRadius;
      } else if (this.zoneShrinking) {
        const t = 1 - Math.max(0, this.zoneTimer) / pDef.shrinkSec;
        this.zoneCenterX = this.zoneStartX + (this.nextZoneX - this.zoneStartX) * t;
        this.zoneCenterZ = this.zoneStartZ + (this.nextZoneZ - this.zoneStartZ) * t;
        this.zoneRadius = this.zoneStartRadius + (this.nextZoneRadius - this.zoneStartRadius) * t;
        if (this.zoneTimer <= 0) {
          this.zoneShrinking = false;
          if (this.zonePhaseIdx < phases.length - 1) {
            this.zonePhaseIdx++;
            this.zoneTimer = phases[this.zonePhaseIdx].waitSec;
            this.nextZoneRadius = phases[this.zonePhaseIdx].targetRadius;
          }
        }
      }
      if (Math.hypot(this.px - this.zoneCenterX, this.pz - this.zoneCenterZ) > this.zoneRadius) {
        this.zoneDmgAccum += pDef.dps * dt;
        if (this.zoneDmgAccum >= 1) {
          const w = Math.floor(this.zoneDmgAccum);
          this.zoneDmgAccum -= w;
          this.hp = Math.max(0, this.hp - w);
          if (this.hp <= 0) {
            this.eliminatedBy = 'Blue Safe Zone';
            this.endMatch(false);
          }
        }
      }
    }

    // Update Allies & Enemy Bots
    for (const bot of this.bots) {
      if (!bot.alive) {
        if (bot.dyingTimer > 0) {
          bot.dyingTimer = Math.max(0, bot.dyingTimer - dt);
        }
        continue;
      }
      if (bot.muzzleFlashTimer > 0) bot.muzzleFlashTimer = Math.max(0, bot.muzzleFlashTimer - dt);
      if (bot.hitFlinchTimer > 0) bot.hitFlinchTimer = Math.max(0, bot.hitFlinchTimer - dt);
      bot.fireKick *= Math.exp(-15 * dt);

      bot.aiTimer -= dt;
      if (bot.aiTimer <= 0) {
        bot.aiTimer = 1.4 + Math.random() * 1.2;
        const dZone = Math.hypot(bot.x - this.zoneCenterX, bot.z - this.zoneCenterZ);
        if (bot.team === 'ally') {
          const dPlayer = Math.hypot(this.px - bot.x, this.pz - bot.z);
          if (dPlayer > 14 && this.matchPhase === 'combat') {
            bot.moveAngle = Math.atan2(this.px - bot.x, this.pz - bot.z);
          } else if (dZone > this.zoneRadius * 0.85) {
            bot.moveAngle = Math.atan2(this.zoneCenterX - bot.x, this.zoneCenterZ - bot.z);
          } else {
            bot.moveAngle += (Math.random() - 0.5) * 1.6;
          }
        } else {
          bot.moveAngle =
            dZone > this.zoneRadius * 0.85
              ? Math.atan2(this.zoneCenterX - bot.x, this.zoneCenterZ - bot.z)
              : this.gameMode === 'cs'
                ? Math.atan2(this.px - bot.x, this.pz - bot.z) + (Math.random() - 0.5) * 0.9
                : bot.moveAngle + (Math.random() - 0.5) * 1.8;
        }
      }

      if (bot.team === 'ally') {
        let nearestEnemy: Bot3D | null = null;
        let nearestDist = 48;
        for (const e of this.bots) {
          if (!e.alive || e.team !== 'enemy') continue;
          const d = Math.hypot(e.x - bot.x, e.z - bot.z);
          if (d < nearestDist) {
            nearestDist = d;
            nearestEnemy = e;
          }
        }
        bot.yaw =
          nearestEnemy && this.matchPhase === 'combat'
            ? Math.atan2(nearestEnemy.x - bot.x, nearestEnemy.z - bot.z)
            : bot.moveAngle;

        let movedBot = false;
        for (const offset of [0, 0.55, -0.55, 1.15, -1.15]) {
          const ang = bot.moveAngle + offset;
          const bnx = bot.x + Math.sin(ang) * 4.8 * dt;
          const bnz = bot.z + Math.cos(ang) * 4.8 * dt;
          if (pointInIndia(bnx, bnz) && !this.collidesHorizontal(bnx, 0, bnz, 0.45)) {
            bot.x = bnx;
            bot.z = bnz;
            if (offset !== 0) bot.moveAngle = ang;
            bot.walkPhase += dt * 8.0;
            movedBot = true;
            break;
          }
        }
        if (!movedBot) bot.moveAngle += 1.5;

        bot.fireCooldown -= dt;
        if (this.matchPhase === 'combat' && nearestEnemy && bot.fireCooldown <= 0) {
          bot.fireCooldown = 1.0 + Math.random() * 0.8;
          bot.muzzleFlashTimer = 0.08;
          bot.fireKick = 1.0;
          const spec = WEAPONS[bot.weaponId];
          const bdx = (nearestEnemy.x - bot.x) / (nearestDist || 1);
          const bdz = (nearestEnemy.z - bot.z) / (nearestDist || 1);
          const wallBlock = this.rayHitsObstacle(bot.x, 1.4, bot.z, bdx, 0, bdz, nearestDist);
          if (wallBlock >= nearestDist - 0.5) {
            this.tracers.push({ x1: bot.x, y1: 1.4, z1: bot.z, x2: nearestEnemy.x, y2: nearestEnemy.y + 1.3, z2: nearestEnemy.z, color: '#38bdf8', life: 0.08 });
            this.spawnParticles(nearestEnemy.x, nearestEnemy.y + 1.2, nearestEnemy.z, '#f97316', 3, 4, 12);
            if (Math.random() < 0.42) {
              this.damageBot(nearestEnemy, Math.round(spec.damage * 0.48), false, spec.name, bot.name);
            }
          }
        }
      } else {
        // Enemy Bot AI: fights Player or nearest Ally
        let bestDist = this.hp > 0 ? Math.hypot(this.px - bot.x, this.pz - bot.z) : Infinity;
        let targetKind: 'player' | 'ally' = 'player';
        let targetAlly: Bot3D | null = null;
        for (const a of this.bots) {
          if (!a.alive || a.team !== 'ally') continue;
          const d = Math.hypot(a.x - bot.x, a.z - bot.z);
          if (d < bestDist) {
            bestDist = d;
            targetKind = 'ally';
            targetAlly = a;
          }
        }

        const tx = targetKind === 'ally' && targetAlly ? targetAlly.x : this.px;
        const ty = targetKind === 'ally' && targetAlly ? targetAlly.y : this.py;
        const tz = targetKind === 'ally' && targetAlly ? targetAlly.z : this.pz;

        if (this.matchPhase === 'combat' && bestDist < 46) {
          bot.yaw = Math.atan2(tx - bot.x, tz - bot.z);
        } else {
          bot.yaw = bot.moveAngle;
        }

        let movedBot = false;
        for (const offset of [0, 0.55, -0.55, 1.15, -1.15]) {
          const ang = bot.moveAngle + offset;
          const bnx = bot.x + Math.sin(ang) * 4.2 * dt;
          const bnz = bot.z + Math.cos(ang) * 4.2 * dt;
          if (pointInIndia(bnx, bnz) && !this.collidesHorizontal(bnx, 0, bnz, 0.45)) {
            bot.x = bnx;
            bot.z = bnz;
            if (offset !== 0) bot.moveAngle = ang;
            bot.walkPhase += dt * 7.5;
            movedBot = true;
            break;
          }
        }
        if (!movedBot) {
          bot.moveAngle += 1.5;
        }

        bot.fireCooldown -= dt;
        if (this.matchPhase === 'combat' && bestDist < 46 && bot.fireCooldown <= 0) {
          bot.fireCooldown = 1.15 + Math.random();
          bot.muzzleFlashTimer = 0.08;
          bot.fireKick = 1.0;
          const spec = WEAPONS[bot.weaponId];
          const bdx = (tx - bot.x) / (bestDist || 1);
          const bdz = (tz - bot.z) / (bestDist || 1);
          const wallBlock = this.rayHitsObstacle(bot.x, 1.4, bot.z, bdx, 0, bdz, bestDist);
          if (wallBlock >= bestDist - 0.5) {
            this.tracers.push({ x1: bot.x, y1: 1.4, z1: bot.z, x2: tx, y2: ty + 1.3, z2: tz, color: '#fbbf24', life: 0.08 });
            this.spawnParticles(tx, ty + 1.2, tz, '#f97316', 3, 4, 12);
            if (Math.random() < 0.34) {
              if (targetKind === 'ally' && targetAlly) {
                this.damageBot(targetAlly, Math.round(spec.damage * 0.34), false, spec.name, bot.name);
              } else {
                this.damagePlayer(Math.round(spec.damage * 0.34), false, bot.name, spec.name);
              }
            }
          }
        }
      }
    }

    // Remote Humans interpolation
    for (const r of this.remoteHumans.values()) {
      const dist = Math.hypot(r.targetX - r.x, r.targetZ - r.z);
      r.x += (r.targetX - r.x) * Math.min(1, 10 * dt);
      r.y += (r.targetY - r.y) * Math.min(1, 10 * dt);
      r.z += (r.targetZ - r.z) * Math.min(1, 10 * dt);
      if (dist > 0.05) r.walkPhase += dt * 10;
    }

    // Update Tracers & Grenades
    this.tracers = this.tracers.map((t) => ({ ...t, life: t.life - dt })).filter((t) => t.life > 0);
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vy -= 20 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      if (g.y <= 0.2) {
        g.y = 0.2;
        g.vy = Math.abs(g.vy) * 0.4;
        g.vx *= 0.65;
        g.vz *= 0.65;
      }
      if (g.fuse <= 0) {
        gameAudio.playExplosion();
        this.spawnParticles(g.x, g.y + 0.3, g.z, '#fbbf24', 12, 9.5, 11);
        this.cameraShake = Math.min(0.32, this.cameraShake + 0.18);
        this.explosions.push({ x: g.x, y: g.y, z: g.z, life: 0.38 });
        for (const bot of this.bots) {
          if (bot.alive && (!g.isPlayer || bot.team === 'enemy') && Math.hypot(bot.x - g.x, bot.z - g.z) < 11) {
            this.damageBot(bot, 125, false, 'Frag Grenade', g.ownerName);
          }
        }
        this.grenades.splice(i, 1);
      }
    }
    this.explosions = this.explosions.map((e) => ({ ...e, life: e.life - dt })).filter((e) => e.life > 0);

    this.hudAccum += dt;
    if (this.hudAccum >= 0.066) {
      this.hudAccum = 0;
      this.emitHud();
    }

    this.netAccum += dt;
    if (this.netAccum >= 0.066 && this.matchPhase !== 'ended') {
      this.netAccum = 0;
      this.callbacks.onSendWs?.({
        type: 'player_update',
        x: Number(this.px.toFixed(2)),
        y: Number(this.py.toFixed(2)),
        z: Number(this.pz.toFixed(2)),
        yaw: Number(this.pYaw.toFixed(3)),
        crouch: this.isCrouching,
        hp: Math.round(this.hp),
        alive: this.hp > 0,
        weaponId: this.slots[this.activeSlot].weaponId ?? 'deagle',
        inVehicle: Boolean(this.drivenVehicle),
      });
    }
  }

  // =========================================================================
  // 3D CAMERA & PERSPECTIVE PROJECTION ENGINE (NO WEBGL REQUIRED)
  // =========================================================================
  private updateCameraFrame(w: number, h: number) {
    let fovDeg = 64;
    if (this.mode === 'scout') {
      const dist = 34;
      this.camX = this.dropZone.x + Math.sin(this.scoutYaw) * dist;
      this.camY = 17;
      this.camZ = this.dropZone.z + Math.cos(this.scoutYaw) * dist;
      this.camYaw = Math.atan2(this.dropZone.x - this.camX, this.dropZone.z - this.camZ);
      this.camPitch = 0.36;
      fovDeg = 58;
    } else if (this.matchPhase === 'plane') {
      const fX = Math.sin(this.pYaw);
      const fZ = Math.cos(this.pYaw);
      this.camX = this.px - fX * 42;
      this.camY = 152;
      this.camZ = this.pz - fZ * 42;
      this.camYaw = this.pYaw;
      this.camPitch = 0.74;
      fovDeg = 76;
    } else if (this.matchPhase === 'parachute') {
      this.camX = this.px - Math.sin(this.pYaw) * 8.5;
      this.camY = this.py + 5.2;
      this.camZ = this.pz - Math.cos(this.pYaw) * 8.5;
      this.camYaw = this.pYaw;
      this.camPitch = Math.max(0.28, this.pPitch);
      fovDeg = 68;
    } else if (this.drivenVehicle) {
      const v = this.drivenVehicle;
      this.camX = v.x - Math.sin(v.yaw) * 8.2;
      this.camY = 3.8;
      this.camZ = v.z - Math.cos(v.yaw) * 8.2;
      this.camYaw = v.yaw;
      this.camPitch = 0.22;
      fovDeg = 68;
    } else {
      const slot = this.slots[this.activeSlot];
      const spec = slot.weaponId ? WEAPONS[slot.weaponId] : WEAPONS.deagle;
      const baseFov = this.playerSettings.fov || 64;
      fovDeg = this.isAds ? spec.adsFov : this.dashTimer > 0 ? baseFov + 11 : this.isSprinting ? baseFov + 5 : baseFov;
      const camDist = this.isAds ? (spec.isSniperScope ? 0.25 : 1.9) : this.activeEmoteId ? 4.4 : 3.7;
      const shoulder = this.isAds && spec.isSniperScope ? 0 : 0.62;
      const eyeH = this.dashTimer > 0 ? 1.15 : this.isCrouching ? 1.3 : 1.75;

      const sinY = Math.sin(this.pYaw);
      const cosY = Math.cos(this.pYaw);
      const cosP = Math.cos(this.pPitch);
      const sinP = Math.sin(this.pPitch);

      const moveHoriz = this.grounded && !this.drivenVehicle && (this.keys['KeyW'] || this.keys['KeyS'] || this.keys['KeyA'] || this.keys['KeyD'] || Math.hypot(this.virtualMoveX, this.virtualMoveY) > 0.1) ? 1 : 0;
      const bobAmp = this.isAds ? 0.015 : this.isSprinting ? 0.06 : 0.032;
      const walkBobY = Math.sin(this.walkPhase * 2) * bobAmp * moveHoriz;
      const walkBobX = Math.cos(this.walkPhase) * bobAmp * 0.55 * moveHoriz;
      const shakeX = (Math.random() - 0.5) * this.cameraShake;
      const shakeY = (Math.random() - 0.5) * this.cameraShake;

      this.camX = this.px - sinY * cosP * camDist - cosY * (shoulder + walkBobX) + shakeX;
      this.camY = this.py + eyeH + sinP * camDist * 0.72 + walkBobY + shakeY;
      this.camZ = this.pz - cosY * cosP * camDist + sinY * (shoulder + walkBobX);
      this.camYaw = this.pYaw + shakeX * 0.05;
      this.camPitch = this.pPitch - this.recoilOffset + shakeY * 0.05;
    }

    this.sinYaw = Math.sin(this.camYaw);
    this.cosYaw = Math.cos(this.camYaw);
    this.sinPitch = Math.sin(this.camPitch);
    this.cosPitch = Math.cos(this.camPitch);
    this.camFocal = (h * 0.5) / Math.tan((fovDeg * Math.PI) / 360);
  }

  private toCamSpace(wx: number, wy: number, wz: number): CamPt {
    const dx = wx - this.camX;
    const dy = wy - this.camY;
    const dz = wz - this.camZ;
    const tx = dx * -this.cosYaw + dz * this.sinYaw;
    const tz0 = dx * this.sinYaw + dz * this.cosYaw;
    const tz = tz0 * this.cosPitch - dy * this.sinPitch;
    const ty = dy * this.cosPitch + tz0 * this.sinPitch;
    return { tx, ty, tz };
  }

  private projectCamPt(p: CamPt, hw: number, hh: number): { sx: number; sy: number } {
    return {
      sx: hw + (p.tx / p.tz) * this.camFocal,
      sy: hh - (p.ty / p.tz) * this.camFocal,
    };
  }

  private projectWorldPoint(wx: number, wy: number, wz: number): { sx: number; sy: number; tz: number } | null {
    const c = this.toCamSpace(wx, wy, wz);
    if (c.tz < 0.4) return null;
    const hw = this.canvas.width * 0.5;
    const hh = this.canvas.height * 0.5;
    const s = this.projectCamPt(c, hw, hh);
    return { sx: s.sx, sy: s.sy, tz: c.tz };
  }

  private clipNearPoly(pts: CamPt[], nearZ = 0.5): CamPt[] {
    if (pts.length === 0) return [];
    const out: CamPt[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const aIn = a.tz >= nearZ;
      const bIn = b.tz >= nearZ;
      if (aIn && bIn) {
        out.push(b);
      } else if (aIn && !bIn) {
        const t = (nearZ - a.tz) / (b.tz - a.tz || -1e-6);
        out.push({ tx: a.tx + (b.tx - a.tx) * t, ty: a.ty + (b.ty - a.ty) * t, tz: nearZ });
      } else if (!aIn && bIn) {
        const t = (nearZ - a.tz) / (b.tz - a.tz || 1e-6);
        out.push({ tx: a.tx + (b.tx - a.tx) * t, ty: a.ty + (b.ty - a.ty) * t, tz: nearZ });
        out.push(b);
      }
    }
    return out;
  }

  private clipNearSeg(a: CamPt, b: CamPt, nearZ = 0.5): [CamPt, CamPt] | null {
    const aIn = a.tz >= nearZ;
    const bIn = b.tz >= nearZ;
    if (!aIn && !bIn) return null;
    if (aIn && bIn) return [a, b];
    const t = (nearZ - a.tz) / (b.tz - a.tz || 1e-6);
    const mid: CamPt = { tx: a.tx + (b.tx - a.tx) * t, ty: a.ty + (b.ty - a.ty) * t, tz: nearZ };
    return aIn ? [a, mid] : [mid, b];
  }

  private drawWorldPoly(worldPts: Vec3[], fillStyle: string | CanvasGradient, strokeStyle?: string, lineWidth = 1) {
    const camPts = worldPts.map((p) => this.toCamSpace(p.x, p.y, p.z));
    const clipped = this.clipNearPoly(camPts, 0.5);
    if (clipped.length < 3) return;
    const hw = this.canvas.width * 0.5;
    const hh = this.canvas.height * 0.5;
    const ctx = this.ctx;
    ctx.beginPath();
    clipped.forEach((cp, idx) => {
      const s = this.projectCamPt(cp, hw, hh);
      if (idx === 0) ctx.moveTo(s.sx, s.sy);
      else ctx.lineTo(s.sx, s.sy);
    });
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  private drawWorldPolyline(pts: ReadonlyArray<readonly [number, number]>, y: number, color: string, widthPx: number, dashed = false) {
    const ctx = this.ctx;
    const hw = this.canvas.width * 0.5;
    const hh = this.canvas.height * 0.5;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dashed) ctx.setLineDash([7, 6]);
    for (let i = 0; i < pts.length - 1; i++) {
      const ca = this.toCamSpace(pts[i][0], y, pts[i][1]);
      const cb = this.toCamSpace(pts[i + 1][0], y, pts[i + 1][1]);
      const seg = this.clipNearSeg(ca, cb, 0.5);
      if (!seg) continue;
      const sa = this.projectCamPt(seg[0], hw, hh);
      const sb = this.projectCamPt(seg[1], hw, hh);
      ctx.beginPath();
      ctx.moveTo(sa.sx, sa.sy);
      ctx.lineTo(sb.sx, sb.sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawBox3D(
    cx: number,
    baseY: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    roofColor: string,
    wallSun: string,
    wallShade: string,
    yaw = 0,
    strokeColor = 'rgba(20,15,10,0.45)',
  ) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const hw = w * 0.5;
    const hd = d * 0.5;
    const rot = (lx: number, ly: number, lz: number): Vec3 => ({
      x: cx + lx * cos + lz * sin,
      y: baseY + ly,
      z: cz - lx * sin + lz * cos,
    });

    const b0 = rot(-hw, 0, -hd);
    const b1 = rot(hw, 0, -hd);
    const b2 = rot(hw, 0, hd);
    const b3 = rot(-hw, 0, hd);

    const t0 = rot(-hw, h, -hd);
    const t1 = rot(hw, h, -hd);
    const t2 = rot(hw, h, hd);
    const t3 = rot(-hw, h, hd);

    // Backface-culled walls + top roof sorted by face center distance
    const faces: Array<{ pts: Vec3[]; color: string; normal: Vec3 }> = [
      { pts: [t0, t1, t2, t3], color: roofColor, normal: { x: 0, y: 1, z: 0 } },
      { pts: [b0, b1, t1, t0], color: wallShade, normal: { x: -sin, y: 0, z: -cos } },
      { pts: [b2, b3, t3, t2], color: wallSun, normal: { x: sin, y: 0, z: cos } },
      { pts: [b1, b2, t2, t1], color: wallSun, normal: { x: cos, y: 0, z: -sin } },
      { pts: [b3, b0, t0, t3], color: wallShade, normal: { x: -cos, y: 0, z: sin } },
    ];

    const visible = faces
      .filter((f) => {
        const mid = f.pts[0];
        const vx = this.camX - mid.x;
        const vy = this.camY - mid.y;
        const vz = this.camZ - mid.z;
        return vx * f.normal.x + vy * f.normal.y + vz * f.normal.z > 0;
      })
      .map((f) => {
        const mx = (f.pts[0].x + f.pts[2].x) * 0.5;
        const my = (f.pts[0].y + f.pts[2].y) * 0.5;
        const mz = (f.pts[0].z + f.pts[2].z) * 0.5;
        return { ...f, distSq: (mx - this.camX) ** 2 + (my - this.camY) ** 2 + (mz - this.camZ) ** 2 };
      })
      .sort((a, b) => b.distSq - a.distSq);

    for (const f of visible) {
      this.drawWorldPoly(f.pts, f.color, strokeColor, 1);
    }
  }

  private drawSoldier3D(
    x: number,
    y: number,
    z: number,
    yaw: number,
    suitColor: string,
    vestLevel: number,
    helmetLevel: number,
    muzzleFlash: boolean,
    withParachute: boolean,
    crouch: boolean,
    walkPhase: number,
    label?: string,
    hpPct?: number,
    gunPrimaryColor = '#334155',
    gunAccentColor = '#0f172a',
    isEvoGun = false,
    emoteId: EmoteId | null = null,
    emoteElapsed = 0,
    isDashing = false,
    headgear: CharacterProfile['headgear'] = 'helmet',
    portraitUrl?: string,
    fireKick = 0,
    hitFlinch = 0,
    dyingFrac = 0,
  ) {
    const emoteBounce =
      emoteId === 'laugh'
        ? Math.abs(Math.sin(emoteElapsed * 6)) * 0.14
        : emoteId === 'bhangra'
          ? Math.abs(Math.sin(emoteElapsed * 8)) * 0.22
          : 0;
    const collapseDrop = dyingFrac > 0 ? dyingFrac * 0.85 : 0;
    const baseY = Math.max(0, y + emoteBounce - collapseDrop);
    const legH = dyingFrac > 0 ? 0.28 : isDashing ? 0.42 : crouch ? 0.45 : 0.74;
    const torsoH = dyingFrac > 0 ? 0.34 : isDashing ? 0.48 : crouch ? 0.52 : 0.66;
    const vestCol = vestLevel >= 3 ? '#c084fc' : vestLevel === 2 ? '#38bdf8' : vestLevel === 1 ? '#64748b' : suitColor;
    const helmCol =
      helmetLevel >= 3
        ? '#7e22ce'
        : helmetLevel === 2
          ? '#0284c7'
          : headgear === 'turban'
            ? '#f59e0b'
            : headgear === 'beret'
              ? '#b91c1c'
              : '#1f2937';

    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const stride = dyingFrac > 0 ? 0.1 : isDashing ? 0.28 : Math.sin(walkPhase) * 0.2;
    const flinchShift = hitFlinch > 0 ? Math.sin(hitFlinch * Math.PI) * 0.12 : 0;

    // Articulated Legs + Tactical Kneepads + Combat Boots
    this.drawBox3D(x - cos * 0.16 + sin * stride, baseY, z + sin * 0.16 + cos * stride, 0.23, legH, 0.23, '#1e293b', '#1e293b', '#0f172a', yaw);
    this.drawBox3D(x + cos * 0.16 - sin * stride, baseY, z - sin * 0.16 - cos * stride, 0.23, legH, 0.23, '#1e293b', '#0f172a', '#0f172a', yaw);
    this.drawBox3D(x - cos * 0.16 + sin * stride, baseY, z + sin * 0.16 + cos * stride, 0.25, 0.15, 0.28, '#111827', '#18181b', '#09090b', yaw);
    this.drawBox3D(x + cos * 0.16 - sin * stride, baseY, z - sin * 0.16 - cos * stride, 0.25, 0.15, 0.28, '#111827', '#18181b', '#09090b', yaw);

    // Torso & Layered Ballistic Armor Carrier
    const tx = x - sin * (flinchShift + dyingFrac * 0.45);
    const tz = z - cos * (flinchShift + dyingFrac * 0.45);
    this.drawBox3D(tx, baseY + legH, tz, 0.62, torsoH, 0.34, hitFlinch > 0.1 ? '#ef4444' : suitColor, suitColor, '#1e293b', yaw);
    if (vestLevel >= 1) {
      this.drawBox3D(tx, baseY + legH + 0.08, tz, 0.66, torsoH * 0.82, 0.4, vestCol, '#1e293b', '#0f172a', yaw);
      if (vestLevel >= 2) {
        this.drawBox3D(tx + sin * 0.14, baseY + legH + 0.14, tz + cos * 0.14, 0.44, torsoH * 0.68, 0.14, vestCol, '#334155', '#0f172a', yaw);
      }
      if (vestLevel >= 3) {
        this.drawBox3D(tx - cos * 0.38, baseY + legH + torsoH * 0.72, tz + sin * 0.38, 0.2, 0.2, 0.26, '#c084fc', '#1e1b4b', '#0f172a', yaw);
        this.drawBox3D(tx + cos * 0.38, baseY + legH + torsoH * 0.72, tz - sin * 0.38, 0.2, 0.2, 0.26, '#c084fc', '#1e1b4b', '#0f172a', yaw);
        this.drawBox3D(tx, baseY + legH + torsoH - 0.02, tz, 0.38, 0.14, 0.34, '#1e1b4b', '#a855f7', '#0f172a', yaw);
      }
    }
    // Backpack
    this.drawBox3D(tx - sin * 0.24, baseY + legH + 0.08, tz - cos * 0.24, 0.42, 0.46, 0.18, '#334155', '#1e293b', '#0f172a', yaw);

    // Animated Arms for Emotes vs Combat
    const armRaise =
      emoteId === 'bhangra'
        ? 0.65 + Math.sin(emoteElapsed * 8) * 0.18
        : emoteId === 'laugh'
          ? 0.15 + Math.abs(Math.sin(emoteElapsed * 9)) * 0.25
          : emoteId === 'flex'
            ? 0.45
            : fireKick * 0.08;
    this.drawBox3D(tx - cos * 0.38, baseY + legH + torsoH * 0.35 + armRaise, tz + sin * 0.38, 0.16, 0.44, 0.16, suitColor, '#d9a47b', '#0f172a', yaw);
    this.drawBox3D(tx + cos * 0.38, baseY + legH + torsoH * 0.35 + armRaise, tz - sin * 0.38, 0.16, 0.44, 0.16, suitColor, '#d9a47b', '#0f172a', yaw);

    // Equipped Gun + High-Contrast Multi-Tone Skin Finish + Recoil Kick
    const kickDist = fireKick * 0.14;
    const gunX = tx + sin * (0.48 - kickDist) - cos * 0.26;
    const gunY = baseY + legH + torsoH * 0.64 + fireKick * 0.06;
    const gunZ = tz + cos * (0.48 - kickDist) + sin * 0.26;
    this.drawBox3D(gunX, gunY, gunZ, 0.16, 0.19, 1.05, gunAccentColor, gunPrimaryColor, gunAccentColor, yaw, isEvoGun ? '#fde047' : gunAccentColor);
    this.drawBox3D(gunX, gunY + 0.14, gunZ, 0.08, 0.07, 0.65, '#fde047', gunAccentColor, gunPrimaryColor, yaw);

    if (muzzleFlash || isEvoGun) {
      const mPt = this.projectWorldPoint(tx + sin * 1.05 - cos * 0.26, gunY + 0.08, tz + cos * 1.05 + sin * 0.26);
      if (mPt) {
        const r = Math.max(4, ((muzzleFlash ? 0.42 : 0.22) / mPt.tz) * this.camFocal);
        this.ctx.fillStyle = muzzleFlash ? (isEvoGun ? '#ef4444' : '#fde047') : 'rgba(239,68,68,0.65)';
        this.ctx.beginPath();
        this.ctx.arc(mPt.sx, mPt.sy, r, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    // Human Head & Ballistic Helmet + Visor
    const headBaseY = baseY + legH + torsoH;
    this.drawBox3D(tx, headBaseY, tz, 0.34, 0.36, 0.34, helmCol, '#d49a73', '#9e6b4a', yaw);
    if (helmetLevel >= 2) {
      this.drawBox3D(tx, headBaseY + 0.22, tz, 0.38, 0.18, 0.38, helmCol, '#1e293b', '#0f172a', yaw);
    }
    if (helmetLevel >= 3) {
      this.drawBox3D(tx + sin * 0.14, headBaseY + 0.12, tz + cos * 0.14, 0.34, 0.14, 0.12, '#38bdf8', '#c084fc', '#1e1b4b', yaw);
    }
    if (portraitUrl && dyingFrac === 0) {
      const faceImg = this.getCachedImage(portraitUrl);
      const facePt = this.projectWorldPoint(tx, headBaseY + 0.2, tz);
      if (faceImg && facePt && facePt.tz < 55) {
        const faceR = Math.max(4, (0.24 / facePt.tz) * this.camFocal);
        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.ellipse(facePt.sx, facePt.sy, faceR * 0.88, faceR, 0, 0, Math.PI * 2);
        this.ctx.clip();
        this.ctx.drawImage(faceImg, facePt.sx - faceR, facePt.sy - faceR * 1.1, faceR * 2, faceR * 2.3);
        this.ctx.restore();
        this.ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.ellipse(facePt.sx, facePt.sy, faceR * 0.88, faceR, 0, 0, Math.PI * 2);
        this.ctx.stroke();
      }
    }
    if (headgear === 'turban') {
      this.drawBox3D(tx, headBaseY + 0.26, tz, 0.42, 0.2, 0.42, '#f59e0b', '#d97706', '#92400e', yaw);
    }

    // Voice Sound Waves when Speaking an Emote
    if (emoteId) {
      const voicePt = this.projectWorldPoint(tx, headBaseY + 0.24, tz);
      if (voicePt && voicePt.tz < 50) {
        const pulse = (emoteElapsed * 3) % 1;
        this.ctx.save();
        this.ctx.strokeStyle = `rgba(251, 191, 36, ${0.85 * (1 - pulse)})`;
        this.ctx.lineWidth = 1.6;
        for (let k = 0; k < 2; k++) {
          const wr = 10 + k * 7 + pulse * 8;
          this.ctx.beginPath();
          this.ctx.arc(voicePt.sx, voicePt.sy, wr, -0.5, 0.5);
          this.ctx.stroke();
          this.ctx.beginPath();
          this.ctx.arc(voicePt.sx, voicePt.sy, wr, Math.PI - 0.5, Math.PI + 0.5);
          this.ctx.stroke();
        }
        this.ctx.restore();
      }
    }

    // 3D Parachute Canopy
    if (withParachute) {
      const pTop = baseY + 3.4;
      const p1 = this.projectWorldPoint(tx - cos * 0.25, baseY + 1.4, tz + sin * 0.25);
      const p2 = this.projectWorldPoint(tx + cos * 0.25, baseY + 1.4, tz - sin * 0.25);
      const cL = this.projectWorldPoint(tx - cos * 2.1, pTop, tz + sin * 2.1);
      const cR = this.projectWorldPoint(tx + cos * 2.1, pTop, tz - sin * 2.1);
      const cTop = this.projectWorldPoint(tx, pTop + 0.8, tz);
      if (p1 && p2 && cL && cR && cTop) {
        const ctx = this.ctx;
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(cL.sx, cL.sy);
        ctx.moveTo(p2.sx, p2.sy);
        ctx.lineTo(cR.sx, cR.sy);
        ctx.stroke();

        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(cL.sx, cL.sy);
        ctx.quadraticCurveTo(cTop.sx, cTop.sy - 14, cR.sx, cR.sy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Clean HP bar only in match (zero floating text over gameplay; keep lobby/scout labels)
    const showTextLabels = this.mode !== 'match';
    const emoteSpec = showTextLabels && emoteId ? EMOTES.find((e) => e.id === emoteId) : undefined;
    const emoteCue = emoteSpec ? `${emoteSpec.cueText} "${emoteSpec.spokenLine}"` : undefined;
    if ((showTextLabels && (label || emoteCue)) || (hpPct !== undefined && hpPct < 1 && dyingFrac === 0)) {
      const headPt = this.projectWorldPoint(tx, baseY + legH + torsoH + 0.85, tz);
      if (headPt && headPt.tz < 70) {
        const ctx = this.ctx;
        if (emoteCue) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
          ctx.font = 'bold 11px sans-serif';
          const tw = ctx.measureText(emoteCue).width + 16;
          ctx.fillRect(headPt.sx - tw / 2, headPt.sy - 36, tw, 22);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(headPt.sx - tw / 2, headPt.sy - 36, tw, 22);
          ctx.fillStyle = '#fef3c7';
          ctx.textAlign = 'center';
          ctx.fillText(emoteCue, headPt.sx, headPt.sy - 21);
          ctx.textAlign = 'left';
        }
        if (hpPct !== undefined && hpPct < 1 && dyingFrac === 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.7)';
          ctx.fillRect(headPt.sx - 20, headPt.sy - 10, 40, 5);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(headPt.sx - 20, headPt.sy - 10, 40 * Math.max(0, hpPct), 5);
        }
        if (showTextLabels && label) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(label, headPt.sx, headPt.sy - 14);
          ctx.textAlign = 'left';
        }
      }
    }
  }

  private render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (this.mode === 'lobby') {
      this.renderLobbyShowcase(ctx, w, h);
      return;
    }

    this.updateCameraFrame(w, h);

    // 1. Golden-Hour Indian Sky & Sun Horizon
    const horizonPt = this.toCamSpace(
      this.camX + this.sinYaw * 500,
      0,
      this.camZ + this.cosYaw * 500,
    );
    const horizonY = Math.max(-h * 0.5, Math.min(h * 1.4, h * 0.5 - (horizonPt.ty / Math.max(1, horizonPt.tz)) * this.camFocal));

    const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(40, horizonY));
    skyGrad.addColorStop(0, '#1e3a5f');
    skyGrad.addColorStop(0.55, '#c27849');
    skyGrad.addColorStop(1, '#fcd34d');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, Math.max(0, horizonY + 4));

    // Soft Drifting Indian Sky Clouds
    if (horizonY > 24) {
      const tCloud = performance.now() * 0.000015;
      ctx.fillStyle = 'rgba(255, 248, 235, 0.24)';
      for (let i = 0; i < 6; i++) {
        const ang = (i * 1.05 + tCloud - this.camYaw) % (Math.PI * 2);
        const cx = ((ang / (Math.PI * 2) + 1.5) % 1) * w;
        const cy = horizonY * (0.24 + (i % 3) * 0.17);
        const cw = 72 + (i % 3) * 34;
        ctx.beginPath();
        ctx.ellipse(cx, cy, cw, 14, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - cw * 0.4, cy + 4, cw * 0.55, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + cw * 0.4, cy + 3, cw * 0.6, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Glowing Indian Sun on Horizon
    const sunPt = this.projectWorldPoint(this.camX + 260, 125, this.camZ + 220);
    if (sunPt && sunPt.sy < horizonY + 30) {
      const sunGrad = ctx.createRadialGradient(sunPt.sx, sunPt.sy, 6, sunPt.sx, sunPt.sy, 72);
      sunGrad.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
      sunGrad.addColorStop(0.35, 'rgba(251, 191, 36, 0.55)');
      sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunPt.sx, sunPt.sy, 72, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant Himalayan / Western Ghats Horizon Silhouettes + Mist
    if (horizonY > 0 && horizonY < h) {
      ctx.fillStyle = 'rgba(71, 56, 48, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 2);
      for (let sx = 0; sx <= w + 60; sx += 48) {
        const ang = (sx / w) * 1.4 + this.camYaw;
        const mh = 12 + Math.abs(Math.sin(ang * 3.1) * 22 + Math.cos(ang * 7.2) * 10);
        ctx.lineTo(sx, horizonY - mh);
      }
      ctx.lineTo(w, horizonY + 2);
      ctx.closePath();
      ctx.fill();

      const mistGrad = ctx.createLinearGradient(0, horizonY - 22, 0, horizonY + 28);
      mistGrad.addColorStop(0, 'rgba(253, 224, 171, 0)');
      mistGrad.addColorStop(0.5, 'rgba(253, 224, 171, 0.22)');
      mistGrad.addColorStop(1, 'rgba(253, 224, 171, 0)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, horizonY - 22, w, 50);
    }

    // 2. Arabian Sea, Indian Ocean & Bay of Bengal Base below Horizon + Tide Shimmer
    const seaTop = Math.max(0, horizonY);
    const seaGrad = ctx.createLinearGradient(0, seaTop, 0, h);
    seaGrad.addColorStop(0, '#0c5b7d');
    seaGrad.addColorStop(1, '#072a40');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, seaTop, w, h - seaTop);

    const tWave = performance.now() * 0.002;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const wy = seaTop + ((i + 1) / 9) * (h - seaTop) * 0.72;
      const wx = ((Math.sin(tWave + i * 1.4) * 0.35 + 0.5) * w) % w;
      ctx.beginPath();
      ctx.moveTo(wx - 45, wy);
      ctx.lineTo(wx + 45, wy);
      ctx.stroke();
    }

    // 3. 3D Projected Sri Lanka & Island Landmasses
    this.drawWorldPoly(
      SRI_LANKA_XZ.map(([x, z]) => ({ x, y: 0, z })),
      '#4f6d3d',
      '#e5be85',
      1.2,
    );
    for (const [ax, az, ar] of [...ANDAMAN_ISLANDS_XZ, ...LAKSHADWEEP_ISLANDS_XZ]) {
      const p = this.projectWorldPoint(ax, 0, az);
      if (p && p.tz > 1) {
        ctx.fillStyle = '#4f6d3d';
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, Math.max(2, (ar / p.tz) * this.camFocal * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. 3D Projected Real India Landmass with Coastal Shelf & Authentic Regional Biomes
    // Shallow turquoise coastline halo
    this.drawWorldPolyline(
      [...INDIA_OUTLINE_XZ, INDIA_OUTLINE_XZ[0]],
      -0.02,
      'rgba(56, 189, 248, 0.35)',
      this.matchPhase === 'plane' ? 7 : 12,
    );

    const indiaGrad = ctx.createLinearGradient(0, Math.max(0, horizonY), 0, h);
    indiaGrad.addColorStop(0, '#4f6f3b');
    indiaGrad.addColorStop(0.5, '#59743f');
    indiaGrad.addColorStop(1, '#6f613d');
    this.drawWorldPoly(
      INDIA_OUTLINE_XZ.map(([x, z]) => ({ x, y: 0, z })),
      indiaGrad,
      '#e5c490',
      2.6,
    );

    // Distinct Indian Geographic Biomes (Himalayas, Thar Desert, Deccan Plateau, Northeast Forests)
    this.drawWorldPoly(
      THAR_DESERT_XZ.map(([x, z]) => ({ x, y: 0.01, z })),
      'rgba(214, 165, 96, 0.72)',
    );
    this.drawWorldPoly(
      DECCAN_PLATEAU_XZ.map(([x, z]) => ({ x, y: 0.01, z })),
      'rgba(128, 102, 66, 0.55)',
    );
    this.drawWorldPoly(
      NORTHEAST_FOREST_XZ.map(([x, z]) => ({ x, y: 0.01, z })),
      'rgba(39, 92, 46, 0.65)',
    );
    this.drawWorldPoly(
      HIMALAYA_RIDGE_XZ.map(([x, z]) => ({ x, y: 0.02, z })),
      'rgba(226, 232, 240, 0.78)',
    );
    this.drawWorldPolyline(
      WESTERN_GHATS_XZ,
      0.02,
      'rgba(38, 72, 34, 0.65)',
      this.matchPhase === 'plane' ? 5 : 10,
    );

    // 5. Real Internal Indian State Borders & Major Indian Rivers with Sandy Riverbanks
    for (const borderLine of INDIAN_STATE_LINES_XZ) {
      this.drawWorldPolyline(borderLine, 0.02, 'rgba(255, 251, 235, 0.25)', 1.0, true);
    }
    const drawNaturalRiver = (pts: ReadonlyArray<readonly [number, number]>, widthPx: number) => {
      this.drawWorldPolyline(pts, 0.02, 'rgba(214, 180, 128, 0.55)', widthPx + 3.5);
      this.drawWorldPolyline(pts, 0.03, '#0284c7', widthPx);
      this.drawWorldPolyline(pts, 0.035, 'rgba(125, 211, 252, 0.45)', Math.max(1, widthPx * 0.4));
    };
    drawNaturalRiver(GANGA_RIVER_XZ, this.matchPhase === 'plane' ? 3.5 : 6.5);
    drawNaturalRiver(YAMUNA_RIVER_XZ, this.matchPhase === 'plane' ? 2.4 : 4.5);
    drawNaturalRiver(BRAHMAPUTRA_RIVER_XZ, this.matchPhase === 'plane' ? 2.8 : 5.0);
    drawNaturalRiver(GODAVARI_RIVER_XZ, this.matchPhase === 'plane' ? 2.4 : 4.0);
    drawNaturalRiver(NARMADA_RIVER_XZ, this.matchPhase === 'plane' ? 2.0 : 3.5);
    drawNaturalRiver(KRISHNA_RIVER_XZ, this.matchPhase === 'plane' ? 2.0 : 3.5);
    drawNaturalRiver(KAVERI_RIVER_XZ, this.matchPhase === 'plane' ? 1.8 : 3.0);

    // 6. Golden Quadrilateral & All-India National Highways with Road Shoulders & Center Markings
    for (const [idA, idB] of HIGHWAY_CONNECTIONS) {
      const a = DROP_ZONES.find((d) => d.id === idA);
      const b = DROP_ZONES.find((d) => d.id === idB);
      if (!a || !b) continue;
      this.drawWorldPolyline([[a.x, a.z], [b.x, b.z]], 0.035, '#94856e', this.matchPhase === 'plane' ? 4.4 : 9.2);
      this.drawWorldPolyline([[a.x, a.z], [b.x, b.z]], 0.04, '#334155', this.matchPhase === 'plane' ? 3.0 : 6.8);
      this.drawWorldPolyline([[a.x, a.z], [b.x, b.z]], 0.05, 'rgba(250, 204, 21, 0.72)', 1.1, true);
    }

    // 6b. Dashed Amber Flight Path on India Terrain during Plane Drop
    if (this.matchPhase === 'plane' || this.matchPhase === 'parachute') {
      this.drawWorldPolyline(
        [
          [this.planeStart.x, this.planeStart.z],
          [this.planeEnd.x, this.planeEnd.z],
        ],
        0.12,
        'rgba(251, 191, 36, 0.88)',
        3.2,
        true,
      );
    }

    // 7. Paved Indian City Plazas & Natural Ground Texture Patches (instead of artificial grid lines)
    for (const dz of DROP_ZONES) {
      const d2 = (dz.x - this.camX) ** 2 + (dz.z - this.camZ) ** 2;
      if (d2 > 140 * 140) continue;
      const r = 13;
      this.drawWorldPoly(
        [
          { x: dz.x - r, y: 0.03, z: dz.z - r },
          { x: dz.x + r, y: 0.03, z: dz.z - r },
          { x: dz.x + r, y: 0.03, z: dz.z + r },
          { x: dz.x - r, y: 0.03, z: dz.z + r },
        ],
        'rgba(100, 92, 78, 0.62)',
        'rgba(217, 169, 98, 0.45)',
        1.2,
      );
    }
    if (this.matchPhase === 'combat' || this.matchPhase === 'parachute' || this.mode === 'scout') {
      const step = 14;
      const cx = Math.round(this.camX / step) * step;
      const cz = Math.round(this.camZ / step) * step;
      for (let gx = cx - 56; gx <= cx + 56; gx += step) {
        for (let gz = cz - 56; gz <= cz + 56; gz += step) {
          if (!pointInIndia(gx, gz)) continue;
          const seed = Math.abs(Math.sin(gx * 12.9898 + gz * 78.233));
          if (seed > 0.45) {
            const p = this.projectWorldPoint(gx + (seed - 0.5) * 6, 0.02, gz);
            if (p && p.tz > 2 && p.tz < 85) {
              const pr = Math.max(2, (2.4 / p.tz) * this.camFocal);
              ctx.fillStyle = seed > 0.72 ? 'rgba(62, 102, 42, 0.34)' : 'rgba(120, 98, 62, 0.28)';
              ctx.beginPath();
              ctx.ellipse(p.sx, p.sy, pr * 1.4, pr * 0.55, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }

    // 8. 3D Depth-Sorted World Entities (Buildings, Landmarks, Trees, Vehicles, Loot, Gloo, Bots, Player)
    const queue: RenderQueueItem[] = [];
    const maxDrawDistSq = this.matchPhase === 'plane' ? 280 * 280 : 145 * 145;
    const distSqToCam = (wx: number, wy: number, wz: number) =>
      (wx - this.camX) ** 2 + (wy - this.camY) ** 2 + (wz - this.camZ) ** 2;

    // Obstacles, Hollow Enterable Indian Houses & Landmarks
    for (const o of this.obstacles) {
      const midY = ((o.minY ?? 0) + o.h) * 0.5;
      const d2 = distSqToCam(o.x, midY, o.z);
      if (d2 > maxDrawDistSq) continue;
      queue.push({
        depth: d2,
        draw: () => {
          if (o.isInteriorFloor) {
            this.drawWorldPoly(
              [
                { x: o.x - o.w * 0.5, y: 0.06, z: o.z - o.d * 0.5 },
                { x: o.x + o.w * 0.5, y: 0.06, z: o.z - o.d * 0.5 },
                { x: o.x + o.w * 0.5, y: 0.06, z: o.z + o.d * 0.5 },
                { x: o.x - o.w * 0.5, y: 0.06, z: o.z + o.d * 0.5 },
              ],
              '#cbd5e1',
              '#64748b',
              1,
            );
            return;
          }

          const oMinY = o.minY ?? 0;
          if (oMinY > 0.5) {
            // Elevated doorway lintel or house roof slab
            this.drawBox3D(o.x, oMinY, o.z, o.w, o.h - oMinY, o.d, o.roofColor, o.wallSun, o.wallShade, 0, 'rgba(30,20,10,0.35)');
            if (o.w > 4 && o.d > 4) {
              if (o.pitchedRoof) {
                this.drawBox3D(o.x, o.h, o.z, o.w + 0.6, 0.6, o.d + 0.6, o.roofColor, '#9a3412', '#7c2d12');
                this.drawBox3D(o.x, o.h + 0.6, o.z, o.w * 0.62, 0.7, o.d * 0.62, '#b45309', '#9a3412', '#7c2d12');
              } else if (d2 < 85 * 85) {
                this.drawBox3D(o.x - o.w * 0.22, o.h, o.z - o.d * 0.2, 1.5, 1.1, 1.5, o.roofColor, o.wallSun, o.wallShade);
                this.drawBox3D(o.x + o.w * 0.24, o.h, o.z - o.d * 0.2, 0.85, 0.9, 0.85, '#1e293b', '#0f172a', '#090d14');
              }
            }
          } else {
            if (d2 < 95 * 95 && (o.isMonument || o.w >= 2.2)) {
              const shOff = 1.3;
              this.drawWorldPoly(
                [
                  { x: o.x - o.w * 0.5 + shOff, y: 0.03, z: o.z - o.d * 0.5 + shOff },
                  { x: o.x + o.w * 0.5 + shOff, y: 0.03, z: o.z - o.d * 0.5 + shOff },
                  { x: o.x + o.w * 0.5 + shOff, y: 0.03, z: o.z + o.d * 0.5 + shOff },
                  { x: o.x - o.w * 0.5 + shOff, y: 0.03, z: o.z + o.d * 0.5 + shOff },
                ],
                'rgba(10, 12, 16, 0.26)',
              );
            }
            this.drawBox3D(o.x, 0, o.z, o.w, o.h, o.d, o.roofColor, o.wallSun, o.wallShade, 0, 'rgba(30,20,10,0.35)');
          }

          if (o.awningColor) {
            this.drawBox3D(o.x, 2.85, o.z + o.d * 0.5 + 0.85, o.w * 0.65, 0.22, 1.7, o.awningColor, o.awningColor, o.awningColor);
          }
          if (o.hasDome) {
            this.drawBox3D(o.x, o.h + 0.35, o.z, o.w * 0.42, 1.8, o.d * 0.42, '#fbbf24', '#f59e0b', '#b45309');
            this.drawBox3D(o.x, o.h + 2.15, o.z, o.w * 0.22, 1.1, o.d * 0.22, '#fde68a', '#fbbf24', '#d97706');
          }
          if (o.label && this.mode !== 'match' && d2 < 120 * 120) {
            const p = this.projectWorldPoint(o.x, o.h + (o.hasDome ? 4.1 : o.pitchedRoof ? 2.6 : 1.9), o.z);
            if (p) {
              ctx.fillStyle = '#fef3c7';
              ctx.font = 'bold 11px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(o.label, p.sx, p.sy);
              ctx.textAlign = 'left';
            }
          }
        },
      });
    }

    // India Gate Top Arch Lintel (New Delhi)
    const delhiZone = DROP_ZONES.find((z) => z.id === 'delhi');
    if (delhiZone) {
      const d2 = distSqToCam(delhiZone.x, 9, delhiZone.z);
      if (d2 < maxDrawDistSq) {
        queue.push({
          depth: d2,
          draw: () => {
            this.drawBox3D(delhiZone.x, 9.2, delhiZone.z, 14.5, 2.8, 3.2, '#e5b884', '#d9a46d', '#9c724b');
            this.drawBox3D(delhiZone.x, 12.0, delhiZone.z, 3.2, 1.4, 3.2, '#fbbf24', '#f59e0b', '#b45309');
          },
        });
      }
    }

    // 3D Trees
    for (const tr of this.trees) {
      const d2 = distSqToCam(tr.x, 2, tr.z);
      if (d2 > 110 * 110) continue;
      queue.push({
        depth: d2,
        draw: () => {
          if (d2 < 75 * 75) {
            const r = 1.6 * tr.scale;
            this.drawWorldPoly(
              [
                { x: tr.x - r + 0.7, y: 0.03, z: tr.z - r + 0.7 },
                { x: tr.x + r + 0.7, y: 0.03, z: tr.z - r + 0.7 },
                { x: tr.x + r + 0.7, y: 0.03, z: tr.z + r + 0.7 },
                { x: tr.x - r + 0.7, y: 0.03, z: tr.z + r + 0.7 },
              ],
              'rgba(10, 14, 10, 0.25)',
            );
          }
          this.drawBox3D(tr.x, 0, tr.z, 0.55 * tr.scale, 3.2 * tr.scale, 0.55 * tr.scale, '#5c4033', '#6b4a3a', '#432d22');
          this.drawBox3D(tr.x, 2.8 * tr.scale, tr.z, 3.1 * tr.scale, 2.4 * tr.scale, 3.1 * tr.scale, '#3f7a36', '#2d5a27', '#1e421b');
          this.drawBox3D(tr.x, 4.9 * tr.scale, tr.z, 1.9 * tr.scale, 1.3 * tr.scale, 1.9 * tr.scale, '#4d8c42', '#3f7a36', '#2d5a27');
        },
      });
    }

    // 3D Loot Crates
    if (this.mode === 'match' && this.matchPhase !== 'plane') {
      const pulse = Math.sin(performance.now() * 0.005) * 0.14;
      for (const l of this.loots) {
        if (l.collected) continue;
        const d2 = distSqToCam(l.x, 0.5, l.z);
        if (d2 > 75 * 75) continue;
        const col =
          l.kind === 'weapon' ? '#f59e0b' : l.kind === 'gloo' ? '#06b6d4' : l.kind === 'medkit' ? '#22c55e' : l.kind === 'grenade' ? '#ef4444' : '#a855f7';
        queue.push({
          depth: d2,
          draw: () => {
            this.drawBox3D(l.x, 0.3 + pulse, l.z, 0.62, 0.44, 0.62, col, col, '#1e293b');
          },
        });
      }
    }

    // 3D Skinned Gloo Walls
    for (const g of this.gloos) {
      const d2 = distSqToCam(g.x, 1.2, g.z);
      if (d2 > maxDrawDistSq) continue;
      const gSkin = getGlooSkin(g.skinId);
      queue.push({
        depth: d2,
        draw: () => {
          this.drawBox3D(g.x, 0, g.z, 3.8, 2.4, 0.45, gSkin.glowColor, gSkin.primaryColor, gSkin.accentColor, g.yaw, gSkin.accentColor);
          this.drawBox3D(g.x, 2.38, g.z, 3.9, 0.18, 0.5, gSkin.accentColor, gSkin.accentColor, gSkin.primaryColor, g.yaw, gSkin.glowColor);
          if (gSkin.pattern === 'tricolor') {
            this.drawBox3D(g.x, 1.6, g.z, 3.82, 0.72, 0.48, '#f97316', '#f97316', '#ea580c', g.yaw);
            this.drawBox3D(g.x, 0.0, g.z, 3.82, 0.72, 0.48, '#16a34a', '#16a34a', '#15803d', g.yaw);
          }
        },
      });
    }

    // 3D Vehicles (Tuk-Tuk & Patrol Jeep)
    for (const v of this.vehicles) {
      const d2 = distSqToCam(v.x, 1.0, v.z);
      if (d2 > maxDrawDistSq) continue;
      queue.push({
        depth: d2,
        draw: () => {
          if (d2 < 90 * 90) {
            this.drawWorldPoly(
              [
                { x: v.x - 1.2, y: 0.04, z: v.z - 1.9 },
                { x: v.x + 1.2, y: 0.04, z: v.z - 1.9 },
                { x: v.x + 1.2, y: 0.04, z: v.z + 1.9 },
                { x: v.x - 1.2, y: 0.04, z: v.z + 1.9 },
              ],
              'rgba(0, 0, 0, 0.32)',
            );
          }
          if (v.kind === 'tuktuk') {
            this.drawBox3D(v.x, 0.25, v.z, 1.5, 0.85, 2.6, '#16a34a', '#facc15', '#ca8a04', v.yaw);
            this.drawBox3D(v.x, 1.1, v.z - 0.15, 1.4, 0.85, 1.9, '#15803d', '#22c55e', '#166534', v.yaw);
          } else {
            this.drawBox3D(v.x, 0.35, v.z, 1.95, 0.8, 3.6, '#4d5d3b', '#3f4f2f', '#2a351f', v.yaw);
            this.drawBox3D(v.x, 1.15, v.z - 0.25, 1.75, 0.78, 2.0, '#64748b', '#4d5d3b', '#334155', v.yaw);
          }
        },
      });
    }

    // 3D Allied & Enemy Bots (including dying collapse animation)
    if (this.mode === 'match') {
      for (let bi = 0; bi < this.bots.length; bi++) {
        const b = this.bots[bi];
        if (!b.alive && b.dyingTimer <= 0) continue;
        const d2 = distSqToCam(b.x, 1.0, b.z);
        if (d2 > 125 * 125) continue;
        const bSkins = GUN_SKINS[b.weaponId] ?? [];
        const bSkin = bSkins.length > 0 ? bSkins[bi % bSkins.length] : undefined;
        const bChar = CHARACTERS[bi % CHARACTERS.length];
        const dyingFrac = !b.alive ? 1 - b.dyingTimer / 0.65 : 0;
        queue.push({
          depth: d2,
          draw: () => {
            if (b.alive && b.team === 'ally') {
              this.drawWorldPoly(
                [
                  { x: b.x - 0.65, y: 0.04, z: b.z - 0.65 },
                  { x: b.x + 0.65, y: 0.04, z: b.z - 0.65 },
                  { x: b.x + 0.65, y: 0.04, z: b.z + 0.65 },
                  { x: b.x - 0.65, y: 0.04, z: b.z + 0.65 },
                ],
                'rgba(34, 197, 94, 0.38)',
                '#4ade80',
                1.5,
              );
            }
            this.drawSoldier3D(
              b.x,
              b.y,
              b.z,
              b.yaw,
              b.team === 'ally' ? '#16a34a' : b.color,
              b.team === 'ally' ? 2 : 1,
              b.team === 'ally' ? 2 : 1,
              b.muzzleFlashTimer > 0,
              false,
              false,
              b.walkPhase,
              undefined,
              b.alive ? b.hp / b.maxHp : 0,
              bSkin?.primaryColor,
              bSkin?.accentColor,
              Boolean(bSkin?.isEvo),
              null,
              0,
              false,
              bChar.headgear,
              bChar.portraitUrl,
              b.fireKick,
              b.hitFlinchTimer > 0 ? b.hitFlinchTimer / 0.26 : 0,
              dyingFrac,
            );
          },
        });
      }

      // Remote Human Players
      for (const r of this.remoteHumans.values()) {
        if (!r.alive) continue;
        const d2 = distSqToCam(r.x, 1.0, r.z);
        if (d2 > 135 * 135) continue;
        queue.push({
          depth: d2,
          draw: () => {
            this.drawSoldier3D(r.x, r.y, r.z, r.yaw, '#38bdf8', 2, 2, false, false, r.crouch, r.walkPhase, undefined, r.hp / 200);
          },
        });
      }

      // Player Character or Cargo Plane
      if (this.matchPhase === 'plane') {
        const d2 = distSqToCam(this.px, this.py, this.pz);
        queue.push({
          depth: d2,
          draw: () => {
            const pAngle = Math.atan2(this.planeEnd.x - this.planeStart.x, this.planeEnd.z - this.planeStart.z);
            const rollBob = Math.sin(performance.now() * 0.004) * 0.35;
            this.drawBox3D(this.px, this.py + rollBob, this.pz, 2.2, 2.0, 9.5, '#f8fafc', '#cbd5e1', '#64748b', pAngle);
            this.drawBox3D(this.px, this.py + 0.6 + rollBob, this.pz, 13.5, 0.35, 2.4, '#e2e8f0', '#94a3b8', '#475569', pAngle);
            this.drawBox3D(this.px - Math.sin(pAngle) * 4.2, this.py + 1.8 + rollBob, this.pz - Math.cos(pAngle) * 4.2, 0.4, 2.2, 1.6, '#f97316', '#ea580c', '#9a3412', pAngle);
            // Animated spinning twin propellers
            const pSin = Math.sin(pAngle);
            const pCos = Math.cos(pAngle);
            const bladeRot = performance.now() * 0.035;
            for (const side of [-3.4, 3.4]) {
              const prPt = this.projectWorldPoint(this.px + pCos * side + pSin * 1.4, this.py + 0.6 + rollBob, this.pz - pSin * side + pCos * 1.4);
              if (prPt) {
                const prR = Math.max(5, (0.95 / prPt.tz) * this.camFocal);
                ctx.save();
                ctx.translate(prPt.sx, prPt.sy);
                ctx.rotate(bladeRot);
                ctx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-prR, 0);
                ctx.lineTo(prR, 0);
                ctx.moveTo(0, -prR);
                ctx.lineTo(0, prR);
                ctx.stroke();
                ctx.restore();
              }
            }
          },
        });
      } else if (!this.drivenVehicle && !(this.isAds && WEAPONS[this.slots[this.activeSlot].weaponId ?? 'deagle']?.isSniperScope)) {
        const d2 = distSqToCam(this.px, this.py + 1.0, this.pz);
        const activeWid = this.slots[this.activeSlot].weaponId;
        const activeSkin = activeWid ? getEquippedSkin(activeWid, this.equippedSkins) : null;
        queue.push({
          depth: d2,
          draw: () => {
            this.drawSoldier3D(
              this.px,
              this.py,
              this.pz,
              this.pYaw,
              this.selectedChar.accentCss,
              this.vestLevel,
              this.helmetLevel,
              this.muzzleFlashTimer > 0,
              this.matchPhase === 'parachute',
              this.isCrouching,
              this.walkPhase,
              undefined,
              undefined,
              activeSkin?.primaryColor,
              activeSkin?.accentColor,
              Boolean(activeSkin?.isEvo),
              this.activeEmoteId,
              this.activeEmoteElapsed,
              this.dashTimer > 0,
              this.selectedChar.headgear,
              this.selectedChar.portraitUrl,
              this.playerFireKick,
              this.playerHitFlinch > 0 ? this.playerHitFlinch / 0.28 : 0,
              0,
            );
          },
        });
      }
    }

    // Sort back-to-front by camera distance squared and render all 3D entities!
    queue.sort((a, b) => b.depth - a.depth);
    for (const item of queue) {
      item.draw();
    }

    // 9. Clean Glowing Drop Zone Beacons during Plane & Parachute Drop (Zero text labels!)
    if (this.matchPhase === 'plane' || this.matchPhase === 'parachute') {
      const pulse = 0.7 + Math.sin(performance.now() * 0.006) * 0.3;
      for (const dz of DROP_ZONES) {
        const pt = this.projectWorldPoint(dz.x, 3, dz.z);
        if (!pt || pt.tz > 290) continue;
        const isSelected = dz.id === this.dropZone.id;
        ctx.save();
        ctx.fillStyle = isSelected ? `rgba(245, 158, 11, ${0.9 * pulse})` : 'rgba(248, 250, 252, 0.55)';
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, isSelected ? 6 : 3, 0, Math.PI * 2);
        ctx.fill();
        if (isSelected) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, 11 + pulse * 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 10. 3D Safe Zone Energy Storm Wall
    const segs = 32;
    for (let i = 0; i < segs; i++) {
      const a1 = (i / segs) * Math.PI * 2;
      const a2 = ((i + 1) / segs) * Math.PI * 2;
      const x1 = this.zoneCenterX + Math.cos(a1) * this.zoneRadius;
      const z1 = this.zoneCenterZ + Math.sin(a1) * this.zoneRadius;
      const x2 = this.zoneCenterX + Math.cos(a2) * this.zoneRadius;
      const z2 = this.zoneCenterZ + Math.sin(a2) * this.zoneRadius;
      if (Math.hypot((x1 + x2) * 0.5 - this.camX, (z1 + z2) * 0.5 - this.camZ) < 220) {
        this.drawWorldPoly(
          [
            { x: x1, y: 0, z: z1 },
            { x: x2, y: 0, z: z2 },
            { x: x2, y: 26, z: z2 },
            { x: x1, y: 26, z: z1 },
          ],
          'rgba(56, 189, 248, 0.14)',
          'rgba(56, 189, 248, 0.45)',
          1,
        );
      }
    }

    // 11. 3D Bullet Tracers, Grenades & Explosions
    const hw = w * 0.5;
    const hh = h * 0.5;
    for (const tr of this.tracers) {
      const seg = this.clipNearSeg(this.toCamSpace(tr.x1, tr.y1, tr.z1), this.toCamSpace(tr.x2, tr.y2, tr.z2), 0.45);
      if (!seg) continue;
      const sa = this.projectCamPt(seg[0], hw, hh);
      const sb = this.projectCamPt(seg[1], hw, hh);
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sa.sx, sa.sy);
      ctx.lineTo(sb.sx, sb.sy);
      ctx.stroke();
    }
    for (const gr of this.grenades) {
      const gp = this.projectWorldPoint(gr.x, gr.y, gr.z);
      if (gp) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(gp.sx, gp.sy, Math.max(3, (0.25 / gp.tz) * this.camFocal), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const ex of this.explosions) {
      const ep = this.projectWorldPoint(ex.x, ex.y + 1, ex.z);
      if (ep) {
        const rad = Math.max(12, ((1 - ex.life / 0.38) * 7.5 / ep.tz) * this.camFocal);
        ctx.fillStyle = `rgba(249, 115, 22, ${Math.min(0.8, ex.life * 2)})`;
        ctx.beginPath();
        ctx.arc(ep.sx, ep.sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const pt of this.particles) {
      const pp = this.projectWorldPoint(pt.x, pt.y, pt.z);
      if (pp) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        const r = Math.max(2, (pt.size / pp.tz) * this.camFocal * (0.5 + alpha * 0.8));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pp.sx, pp.sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private renderLobbyShowcase(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const bgImg = this.getCachedImage('/src/assets/images/bharat_royale_backdrop_1795080541828.jpg');
    if (bgImg) {
      const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
      const viewRatio = w / h;
      let dw = w;
      let dh = h;
      let dx = 0;
      let dy = 0;
      if (viewRatio > imgRatio) {
        dh = w / imgRatio;
        dy = (h - dh) * 0.35;
      } else {
        dw = h * imgRatio;
        dx = (w - dw) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.58;
      ctx.drawImage(bgImg, dx, dy, dw, dh);
      ctx.restore();
    }

    const grad = ctx.createRadialGradient(w * 0.48, h * 0.44, 30, w * 0.48, h * 0.5, Math.max(w, h) * 0.75);
    grad.addColorStop(0, 'rgba(68, 40, 23, 0.28)');
    grad.addColorStop(0.55, 'rgba(17, 19, 28, 0.72)');
    grad.addColorStop(1, 'rgba(9, 12, 18, 0.94)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const nowSec = performance.now() * 0.001;
    const swayX = Math.sin(this.lobbyYaw) * 14;
    const centerX = w < 768 ? w * 0.5 : w * 0.47;

    ctx.save();
    ctx.translate(centerX, h * 0.50);

    // Free Fire MAX Glowing Concentric Holo Podium Rings
    const podY = 148;
    const outerGrad = ctx.createRadialGradient(0, podY, 20, 0, podY, 195);
    outerGrad.addColorStop(0, 'rgba(245, 158, 11, 0.35)');
    outerGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.14)');
    outerGrad.addColorStop(1, 'rgba(11, 14, 20, 0)');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.ellipse(0, podY, 205, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer Cyan Holo Ring with Rotating Tick Arcs
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([18, 10]);
    ctx.lineDashOffset = -this.lobbyYaw * 42;
    ctx.beginPath();
    ctx.ellipse(0, podY, 172, 38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner Saffron-Gold Podium Ring
    ctx.fillStyle = 'rgba(18, 22, 32, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, podY, 134, 29, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, podY, 112, 22, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle Floating Sunset Embers around Operator
    for (let i = 0; i < 16; i++) {
      const ang = nowSec * 0.55 + i * 0.9;
      const ex = Math.cos(ang) * (110 + (i % 4) * 28);
      const ey = podY - 25 - ((nowSec * 28 + i * 31) % 280);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.55)' : 'rgba(56, 189, 248, 0.45)';
      ctx.beginPath();
      ctx.arc(ex, ey, 1.8 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.lobbyModelVisible) {
      // Configure miniature 3D perspective camera so 3D Houses + 3D Character render live even without WebGL
      ctx.restore();
      const prevCam = {
        x: this.camX,
        y: this.camY,
        z: this.camZ,
        yaw: this.camYaw,
        pitch: this.camPitch,
        focal: this.camFocal,
      };
      this.camX = 0.6;
      this.camY = 2.1;
      this.camZ = -4.9;
      this.camYaw = -0.12;
      this.camPitch = 0.14;
      this.sinYaw = Math.sin(this.camYaw);
      this.cosYaw = Math.cos(this.camYaw);
      this.sinPitch = Math.sin(this.camPitch);
      this.cosPitch = Math.cos(this.camPitch);
      this.camFocal = (h * 0.5) / Math.tan((48 * Math.PI) / 360);

      // Courtyard floor
      this.drawWorldPoly(
        [
          { x: -12, y: 0, z: -2 },
          { x: 12, y: 0, z: -2 },
          { x: 12, y: 0, z: 16 },
          { x: -12, y: 0, z: 16 },
        ],
        'rgba(30, 41, 59, 0.55)',
        'rgba(245, 158, 11, 0.25)',
        1,
      );

      // 3D Indian Houses around the Lobby Showcase!
      // Left 2-Story Jaipur Haveli
      this.drawBox3D(-4.6, 0, 5.2, 3.6, 3.1, 3.2, '#b45309', '#f3e5cd', '#bfa584', 0.2);
      this.drawBox3D(-4.6, 3.1, 5.2, 3.2, 1.8, 2.8, '#9a3412', '#d98a7c', '#9c6256', 0.2);
      this.drawBox3D(-4.6, 0, 3.6, 1.1, 1.9, 0.25, '#451a03', '#78350f', '#451a03', 0.2);
      this.drawBox3D(-4.6, 2.0, 3.3, 2.2, 0.2, 1.0, '#f59e0b', '#d97706', '#92400e', 0.2);

      // Right Coastal Villa House
      this.drawBox3D(4.6, 0, 5.4, 3.4, 2.6, 3.0, '#0284c7', '#f8fafc', '#cbd5e1', -0.2);
      this.drawBox3D(4.6, 2.6, 5.4, 3.8, 0.55, 3.4, '#b45309', '#9a3412', '#7c2d12', -0.2);
      this.drawBox3D(4.6, 0, 3.9, 1.05, 1.8, 0.25, '#451a03', '#78350f', '#451a03', -0.2);

      // Rear Townhouse + Sandstone Arch
      this.drawBox3D(0.0, 0, 8.8, 4.8, 3.0, 2.6, '#94a3b8', '#e2e8f0', '#94a3b8', 0);
      this.drawBox3D(-2.0, 0, 6.2, 0.9, 3.8, 0.9, '#d9a46d', '#c89b6e', '#8c6643', 0);
      this.drawBox3D(2.0, 0, 6.2, 0.9, 3.8, 0.9, '#d9a46d', '#c89b6e', '#8c6643', 0);
      this.drawBox3D(0.0, 3.8, 6.2, 5.2, 0.9, 1.0, '#e5b884', '#d9a46d', '#9c724b', 0);

      // Live 3D Character on Podium
      const lobbySkin = getEquippedSkin(this.selectedLobbyWeapon, this.equippedSkins);
      this.drawSoldier3D(
        0,
        0.1,
        0.35,
        Math.PI + this.lobbyYaw,
        this.selectedChar.accentCss,
        this.selectedLobbyArmor,
        this.selectedLobbyArmor,
        false,
        false,
        false,
        0,
        `${this.selectedChar.name.toUpperCase()} · 3D CHARACTER`,
        undefined,
        lobbySkin.primaryColor,
        lobbySkin.accentColor,
        Boolean(lobbySkin.isEvo),
        this.lobbyEmoteId,
        this.lobbyEmoteElapsed,
        false,
        this.selectedChar.headgear,
        this.selectedChar.portraitUrl,
      );

      this.camX = prevCam.x;
      this.camY = prevCam.y;
      this.camZ = prevCam.z;
      this.camYaw = prevCam.yaw;
      this.camPitch = prevCam.pitch;
      this.camFocal = prevCam.focal;
      return;
    }

    ctx.restore();
  }

  private emitHud() {
    const aliveAllies = (this.hp > 0 ? 1 : 0) + this.bots.filter((b) => b.alive && b.team === 'ally').length;
    const allyTotal = 1 + this.bots.filter((b) => b.team === 'ally').length;
    const aliveEnemies = this.bots.filter((b) => b.alive && b.team === 'enemy').length;
    const enemyTotal = this.bots.filter((b) => b.team === 'enemy').length + this.remoteHumans.size;
    const aliveHumans = Array.from(this.remoteHumans.values()).filter((r) => r.alive).length;
    const aliveCount = aliveAllies + aliveEnemies + aliveHumans;

    const squadMembers: SquadMemberHud[] = [
      {
        id: 'local-player',
        name: this.playerName,
        hp: Math.round(this.hp),
        maxHp: this.maxHp,
        alive: this.hp > 0,
        team: 'ally',
        isLocalPlayer: true,
      },
      ...this.bots
        .filter((b) => b.team === 'ally')
        .map((b) => ({
          id: b.id,
          name: b.name,
          hp: Math.max(0, Math.round(b.hp)),
          maxHp: b.maxHp,
          alive: b.alive,
          team: 'ally' as const,
        })),
    ];

    let interactPrompt: string | null = null;
    if (this.matchPhase === 'plane') interactPrompt = `Eject over ${this.dropZone.name}`;
    else if (this.matchPhase === 'combat') {
      if (this.drivenVehicle) interactPrompt = 'Exit Vehicle';
      else {
        const v = this.vehicles.find((vh) => !vh.driverId && Math.hypot(vh.x - this.px, vh.z - this.pz) < 4.5);
        if (v) interactPrompt = `Drive ${v.kind === 'tuktuk' ? 'Auto-Rickshaw' : 'Patrol Jeep'}`;
        else {
          const lp = this.findNearestLoot(4.0);
          if (lp) interactPrompt = `Pick up ${lp.weaponId ? WEAPONS[lp.weaponId].name : lp.kind}`;
        }
      }
    }

    const minimapBlips: MinimapBlip[] = this.fireBlips.map((b) => ({ x: b.x, z: b.z, kind: 'enemy_fire' as const }));
    for (const v of this.vehicles) minimapBlips.push({ x: v.x, z: v.z, kind: 'vehicle' });

    const activeSpec = this.slots[this.activeSlot].weaponId ? WEAPONS[this.slots[this.activeSlot].weaponId!] : null;

    let aimingAtEnemy = false;
    if (this.matchPhase === 'combat' && !this.drivenVehicle) {
      const cosP = Math.cos(this.camPitch);
      const rdx = Math.sin(this.camYaw) * cosP;
      const rdy = -Math.sin(this.camPitch);
      const rdz = Math.cos(this.camYaw) * cosP;
      for (const bot of this.bots) {
        if (!bot.alive || bot.team === 'ally') continue;
        const bx = bot.x - this.camX;
        const by = bot.y + 1.0 - this.camY;
        const bz = bot.z - this.camZ;
        const dist = bx * rdx + by * rdy + bz * rdz;
        if (dist <= 1.2 || dist >= 140) continue;
        const ix = this.camX + rdx * dist;
        const iy = this.camY + rdy * dist;
        const iz = this.camZ + rdz * dist;
        const perp = Math.hypot(ix - bot.x, iz - bot.z);
        if (perp < 0.85 && iy >= bot.y && iy <= bot.y + 1.95) {
          aimingAtEnemy = true;
          break;
        }
      }
    }

    const activeWeaponId = this.slots[this.activeSlot].weaponId;
    const activeSkin = activeWeaponId ? getEquippedSkin(activeWeaponId, this.equippedSkins) : null;
    const glooSkin = getGlooSkin(this.equippedGlooSkinId);
    const activeEmoteSpec = this.activeEmoteId ? EMOTES.find((e) => e.id === this.activeEmoteId) ?? null : null;

    this.callbacks.onHudUpdate({
      phase: this.matchPhase,
      gameMode: this.gameMode,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      ep: Math.round(this.ep),
      maxEp: this.maxEp,
      vestLevel: this.vestLevel,
      vestHp: Math.round(this.vestHp),
      vestMaxHp: this.vestMaxHp,
      helmetLevel: this.helmetLevel,
      helmetHp: Math.round(this.helmetHp),
      helmetMaxHp: this.helmetMaxHp,
      aliveCount,
      totalCombatants: this.totalCombatants,
      allyAliveCount: aliveAllies,
      allyTotal,
      enemyAliveCount: aliveEnemies + aliveHumans,
      enemyTotal,
      squadMembers,
      kills: this.kills,
      coinsEarned: this.kills * COINS_PER_KILL,
      headshots: this.headshots,
      damageDealt: Math.round(this.damageDealt),
      survivalSec: Math.round(this.survivalSec),
      matchTimeLimitSec: this.matchTimeLimitSec,
      matchRemainingSec: Math.max(0, Math.ceil(this.matchTimeLimitSec - this.survivalSec)),
      slots: [{ ...this.slots[0] }, { ...this.slots[1] }, { ...this.slots[2] }],
      activeSlot: this.activeSlot,
      glooWalls: this.glooWallsCount,
      medkits: this.medkitsCount,
      grenades: this.grenadesCount,
      isReloading: this.isReloading,
      reloadProgress: this.isReloading ? 1 - this.reloadTimer / this.reloadDuration : 0,
      isHealing: this.isHealing,
      healProgress: this.isHealing ? 1 - this.healTimer / this.healDuration : 0,
      isAds: this.isAds,
      isSniperScoped: Boolean(this.isAds && activeSpec?.isSniperScope),
      isCrouching: this.isCrouching,
      isDashing: this.dashTimer > 0,
      dashCooldownLeft: Math.ceil(this.dashCooldownLeft),
      activeEmoteId: this.activeEmoteId,
      activeEmoteLabel: activeEmoteSpec?.name ?? null,
      activeEmoteCue: activeEmoteSpec?.cueText ?? null,
      activeEmoteLine: activeEmoteSpec?.spokenLine ?? null,
      activeWeaponSkinName: activeSkin?.name ?? null,
      activeWeaponSkinColor: activeSkin?.accentColor ?? null,
      equippedGlooSkinName: glooSkin.name,
      equippedGlooSkinColor: glooSkin.glowColor,
      inVehicle: Boolean(this.drivenVehicle),
      vehicleSpeedKmh: this.drivenVehicle ? Math.round(Math.abs(this.drivenVehicle.speed) * 3.6) : 0,
      skillCooldownLeft: Math.ceil(this.skillCooldownLeft),
      skillActiveLeft: Math.ceil(this.skillActiveLeft),
      skillName: this.selectedChar.skillName,
      zonePhase: this.zonePhaseIdx + 1,
      zoneShrinking: this.zoneShrinking,
      zoneTimerSec: Math.max(0, Math.ceil(this.zoneTimer)),
      zoneCenterX: this.zoneCenterX,
      zoneCenterZ: this.zoneCenterZ,
      zoneRadius: this.zoneRadius,
      nextZoneX: this.nextZoneX,
      nextZoneZ: this.nextZoneZ,
      nextZoneRadius: this.nextZoneRadius,
      outsideZone: Math.hypot(this.px - this.zoneCenterX, this.pz - this.zoneCenterZ) > this.zoneRadius,
      playerX: this.px,
      playerZ: this.pz,
      playerYaw: this.pYaw,
      planeProgress: this.planeProgress,
      planeX: this.px,
      planeZ: this.pz,
      altitude: Math.max(0, Math.round(this.altitude)),
      interactPrompt,
      hitMarker: this.hitMarker,
      aimingAtEnemy,
      recentKillText: this.recentKillText,
      crosshairSpread: activeSpec?.spread ?? 0.02,
      killFeed: this.killFeed,
      floatingDamages: this.floatingDamages,
      minimapBlips,
      pointerLocked: this.pointerLocked,
      pingMs: this.pingMs,
      onlineHumans: this.remoteHumans.size + 1,
      booyah: this.matchPhase === 'ended' && this.hp > 0,
      rank: aliveEnemies + aliveHumans + 1,
      eliminatedBy: this.eliminatedBy,
    });
  }

  private resizeCanvas = () => {
    this.canvas.width = Math.max(this.container.clientWidth, 320);
    this.canvas.height = Math.max(this.container.clientHeight, 240);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.mode !== 'match') return;
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
    this.keys[e.code] = true;
    if (e.code === 'Space') this.triggerJump();
    else if (e.code === 'KeyC') this.triggerCrouch();
    else if (e.code === 'KeyR') this.triggerReload();
    else if (e.code === 'KeyG') this.triggerGloo();
    else if (e.code === 'KeyH') this.triggerMedkit();
    else if (e.code === 'KeyQ') this.triggerGrenade();
    else if (e.code === 'KeyE' || e.code === 'KeyV') this.triggerSkill();
    else if (e.code === 'KeyX') this.triggerDash();
    else if (e.code === 'KeyF') this.triggerInteract();
    else if (e.code === 'Digit1') this.switchSlot(0);
    else if (e.code === 'Digit2') this.switchSlot(1);
    else if (e.code === 'Digit3') this.switchSlot(2);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.canvas;
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.mode === 'lobby') {
      if (this.isDraggingLobby) {
        const dx = this.lastMouseX === -1 ? 0 : e.clientX - this.lastMouseX;
        this.lastMouseX = e.clientX;
        this.lobbyYaw += dx * 0.012;
      }
      return;
    }
    if (this.mode !== 'match' || this.matchPhase === 'ended') return;
    if (this.pointerLocked) {
      this.addVirtualLook(e.movementX * 0.55, e.movementY * 0.5);
      return;
    }
    if (this.lastMouseX === -1) {
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      return;
    }
    const dx = e.clientX - this.lastMouseX;
    const dy = e.clientY - this.lastMouseY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    if (this.isDraggingLook || !this.touchControlsEnabled) {
      this.addVirtualLook(dx * 0.8, dy * 0.65);
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.mode === 'lobby' && e.button === 0) {
      this.isDraggingLobby = true;
      this.lastMouseX = e.clientX;
      return;
    }
    if (this.mode !== 'match' || e.target !== this.canvas) return;
    if (!this.touchControlsEnabled && !this.pointerLocked && this.matchPhase === 'combat') {
      try {
        this.canvas.requestPointerLock?.();
      } catch {
        // Iframe restriction fallback uses mouse-move/drag look
      }
    }
    if (e.button === 0) {
      this.isDraggingLook = true;
      this.triggerFire(true);
    } else if (e.button === 2) {
      this.triggerAds(true);
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.isDraggingLobby = false;
      this.isDraggingLook = false;
      this.triggerFire(false);
    } else if (e.button === 2) {
      this.triggerAds(false);
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.mode === 'match') e.preventDefault();
  };

  private bindEvents() {
    window.addEventListener('resize', this.resizeCanvas);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  public dispose() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
    window.removeEventListener('resize', this.resizeCanvas);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    if (this.canvas.parentNode === this.container) {
      this.container.removeChild(this.canvas);
    }
  }
}
