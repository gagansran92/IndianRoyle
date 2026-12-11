import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gameAudio } from './audio';
import type { EngineCallbacks, IGameEngine, LobbyCameraPreset } from './engineInterface';
import {
  buildIndianBattleground,
  groundHeightAt,
  surfaceHeightAt,
  type AabbCollider,
  type IndianMapResult,
  type VehicleObject,
} from './mapBuilder';
import {
  createArmorLootMesh,
  createCharacterRig,
  createGlooWallMesh,
  createPlaneMesh,
  createWeaponMesh,
  type CharacterRig,
} from './models';
import { createProceduralTextures, type ProceduralTexturePack } from './textures';
import { clampInsideIndia, pointInIndia } from './indiaGeo';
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

export type EngineMode = 'lobby' | 'scout' | 'match';

interface LootPickup {
  id: string;
  kind: 'weapon' | 'armor' | 'medkit' | 'gloo' | 'grenade';
  weaponId?: WeaponId;
  armorLevel?: number;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
}

interface ActiveGlooWall {
  id: string;
  mesh: THREE.Group;
  collider: AabbCollider;
  hp: number;
  maxHp: number;
  spawnAge: number;
}

interface BulletTracer {
  line: THREE.Line;
  life: number;
}

interface ActiveGrenade {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fuse: number;
  ownerName: string;
  isPlayer: boolean;
}

interface ExplosionFx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface ImpactParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  grow: boolean;
}

interface BotActor {
  id: string;
  name: string;
  team: 'ally' | 'enemy';
  profile: CharacterProfile;
  rig: CharacterRig;
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  weaponId: WeaponId;
  fireCooldown: number;
  moveAngle: number;
  aiTimer: number;
  hasDeployedGloo: boolean;
  parachuteTimer: number;
  walkPhase: number;
  fireKick: number;
  muzzleFlash: number;
  hitFlinch: number;
  dyingTimer: number;
}

interface RemoteHumanActor {
  id: string;
  name: string;
  rig: CharacterRig;
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  yaw: number;
  targetYaw: number;
  crouch: boolean;
  hp: number;
  alive: boolean;
  weaponId: WeaponId;
  walkPhase: number;
}

export interface RemoteSyncPayload {
  x: number;
  y: number;
  z: number;
  yaw: number;
  crouch: boolean;
  hp: number;
  alive: boolean;
  weaponId: WeaponId;
  inVehicle: boolean;
}

// Pre-allocated math helpers & shared particle geometries outside render loop (zero GC)
const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _lookDesired = new THREE.Vector3();
const _sparkGeo = new THREE.BoxGeometry(0.085, 0.085, 0.085);
const _smokeGeo = new THREE.SphereGeometry(0.16, 6, 5);

const ALLY_NAMES = ['Arjun_SQ', 'Kabir_SQ', 'Diya_SQ'];

const BOT_NAMES = [
  'Arjun_OP', 'DesiSniper', 'PunjabiSher', 'Karan_FF', 'MumbaiKing',
  'Rohan99', 'VikramX', 'SuryaStrike', 'AnanyaPro', 'DelhiRaider',
  'JaipurFox', 'GhatHunter', 'Tejas_IN', 'ChaiShot', 'BazaarBoss',
  'TigerPB03', 'Neha_Clutch', 'ShivaHead', 'Aakash_BR', 'Lakshay_07',
  'RudraViper', 'Simran_Ace', 'Dev_Booyah',
];

const BR_ZONE_PHASES = [
  { waitSec: BR_ZONE_START_WAIT_SEC, shrinkSec: 180, targetRadius: 125, dps: 3 },
  { waitSec: 240, shrinkSec: 150, targetRadius: 75, dps: 7 },
  { waitSec: 180, shrinkSec: 120, targetRadius: 38, dps: 13 },
  { waitSec: 150, shrinkSec: 120, targetRadius: 12, dps: 22 },
];

const CS_ZONE_PHASES = [
  { waitSec: 75, shrinkSec: 45, targetRadius: 30, dps: 6 },
  { waitSec: 55, shrinkSec: 40, targetRadius: 18, dps: 12 },
  { waitSec: 45, shrinkSec: 40, targetRadius: 8, dps: 22 },
];

export class BattleEngine implements IGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private quality: GraphicsQuality = 'standard';

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private muzzleLight: THREE.PointLight;
  private skyDomeMesh: THREE.Mesh;
  private skyUniforms: { uTime: { value: number }; uSunDir: { value: THREE.Vector3 } };
  private textures: ProceduralTexturePack;
  private envTexture: THREE.Texture | null = null;

  private orbitControls: OrbitControls;
  private mode: EngineMode = 'lobby';
  private frameId = 0;
  private destroyed = false;
  private lastTime = performance.now();
  private hudEmitAccum = 0;
  private netSyncAccum = 0;

  // Lobby showcase objects
  private lobbyGroup = new THREE.Group();
  private lobbyRig: CharacterRig | null = null;
  private lobbyHoloRing: THREE.Mesh | null = null;
  private lobbyModelVisible = true;
  private lobbyCameraPreset: LobbyCameraPreset = 'lobby';
  private lobbyCamTargetGoal = new THREE.Vector3(0, 1.26, 0);
  private lobbyCamPosGoal = new THREE.Vector3(0.46, 1.64, 3.35);
  private lobbyCamLerpTimer = 0;
  private selectedChar: CharacterProfile = CHARACTERS[0];
  private selectedLobbyWeapon: WeaponId = 'ak47';
  private equippedSkins: EquippedSkinsMap = {};
  private equippedGlooSkinId = 'gloo-std';
  private selectedLobbyArmor: 0 | 1 | 2 | 3 = 2;

  // Match world & state
  private mapResult: IndianMapResult | null = null;
  private matchGroup = new THREE.Group();
  private playerRig: CharacterRig | null = null;
  private planeMesh: THREE.Group | null = null;
  private zoneWallMesh: THREE.Mesh | null = null;

  private gameMode: GameMode = 'br';
  private matchTimeLimitSec = BR_MATCH_DURATION_SEC;
  private matchPhase: 'plane' | 'parachute' | 'combat' | 'ended' = 'plane';
  private dropZone = DROP_ZONES[0];
  private playerName = 'Survivor';
  private pingMs = 18;

  // Player state
  private px = 0;
  private py = 80;
  private pz = 0;
  private pvx = 0;
  private pvy = 0;
  private pvz = 0;
  private pYaw = 0;
  private pPitch = 0.15;
  private grounded = false;
  private isCrouching = false;
  private isSprinting = false;
  private isAds = false;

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
  private walkPhase = 0;
  private recoilOffset = 0;
  private playerFireKick = 0;
  private playerMuzzleFlash = 0;
  private playerHitFlinch = 0;
  private playerStrafeTilt = 0;
  private cameraShake = 0;
  private camDampedPos = new THREE.Vector3();
  private camDampedInit = false;
  private hitMarker: 'none' | 'body' | 'headshot' = 'none';
  private hitMarkerTimer = 0;
  private recentKillText: string | null = null;
  private recentKillTimer = 0;
  private drivenVehicle: VehicleObject | null = null;

  // Plane flight
  private planeStart = new THREE.Vector3(-190, 96, -150);
  private planeEnd = new THREE.Vector3(190, 96, 150);
  private planeProgress = 0;

  // Stats
  private kills = 0;
  private headshots = 0;
  private damageDealt = 0;
  private survivalSec = 0;
  private totalCombatants = 24;
  private eliminatedBy: string | null = null;

  // Zone state
  private zonePhaseIdx = 0;
  private zoneShrinking = false;
  private zoneTimer = BR_ZONE_PHASES[0].waitSec;
  private zoneCenterX = 0;
  private zoneCenterZ = 0;
  private zoneRadius = 195;
  private zoneStartX = 0;
  private zoneStartZ = 0;
  private zoneStartRadius = 195;
  private nextZoneX = 12;
  private nextZoneZ = -10;
  private nextZoneRadius = BR_ZONE_PHASES[0].targetRadius;
  private zoneDamageAccum = 0;

  // Entities
  private bots: BotActor[] = [];
  private remoteHumans = new Map<string, RemoteHumanActor>();
  private lootPickups: LootPickup[] = [];
  private activeGlooWalls: ActiveGlooWall[] = [];
  private tracers: BulletTracer[] = [];
  private activeGrenades: ActiveGrenade[] = [];
  private explosions: ExplosionFx[] = [];
  private impactParticles: ImpactParticle[] = [];
  private killFeed: KillFeedItem[] = [];
  private floatingDamages: FloatingDamage[] = [];
  private fireBlips: Array<{ x: number; z: number; ttl: number }> = [];

  // Input state
  private keys: Record<string, boolean> = {};
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private isFiringInput = false;
  private pointerLocked = false;
  private touchControlsEnabled = false;
  private mouseSensitivity = 1.0;
  private autoSprintEnabled = false;
  private playerSettings: PlayerSettings = { ...DEFAULT_PLAYER_SETTINGS };
  private isDraggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    const canvas = document.createElement('canvas');
    let usingAntialias = true;
    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: true,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      });
      if (!gl) {
        usingAntialias = false;
        gl = canvas.getContext('webgl2', {
          alpha: false,
          antialias: false,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        });
      }
    } catch {
      gl = null;
    }

    if (!gl) {
      throw new Error('WEBGL2_UNAVAILABLE');
    }

    this.isSoftwareGl = (() => {
      try {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      antialias: usingAntialias && !this.isSoftwareGl,
      powerPreference: 'default',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xc59b78);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xd7b38e, 0.0028);

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.15, 700);
    this.camera.position.set(0, 2.4, 5.2);

    // Procedural Atmospheric Sky Dome (Golden horizon -> Azure zenith + Solar halo + Drifting clouds)
    this.skyUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(70, 110, 55).normalize() },
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vWorldDir;
        uniform float uTime;
        uniform vec3 uSunDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 3; i++) {
            v += amp * noise2(p);
            p *= 2.05;
            amp *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, -0.15, 1.0);

          vec3 zenith = vec3(0.11, 0.28, 0.54);
          vec3 midSky = vec3(0.38, 0.61, 0.84);
          vec3 horizon = vec3(0.92, 0.74, 0.55);

          vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.34, max(0.0, h)));
          col = mix(col, zenith, smoothstep(0.28, 0.88, max(0.0, h)));

          // Solar disc + atmospheric scattering halo
          float sunDot = max(dot(dir, uSunDir), 0.0);
          col += vec3(1.0, 0.78, 0.45) * pow(sunDot, 10.0) * 0.32;
          col += vec3(1.0, 0.94, 0.80) * smoothstep(0.9965, 0.9992, sunDot) * 0.95;

          // Drifting upper atmosphere clouds
          if (dir.y > 0.03) {
            vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.45 + vec2(uTime * 0.014, uTime * 0.007);
            float c = fbm(cloudUv);
            float cloudMask = smoothstep(0.52, 0.82, c) * smoothstep(0.03, 0.22, dir.y);
            vec3 cloudCol = mix(vec3(0.98, 0.94, 0.88), vec3(1.0, 0.84, 0.64), pow(sunDot, 3.0));
            col = mix(col, cloudCol, cloudMask * 0.68);
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDomeMesh = new THREE.Mesh(new THREE.SphereGeometry(460, 24, 16), skyMat);
    this.skyDomeMesh.frustumCulled = false;
    this.scene.add(this.skyDomeMesh);

    // Mandatory studio environment reflection
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    // Warm Golden-Hour Indian Daylight Rig
    this.hemiLight = new THREE.HemisphereLight(0xffe4b5, 0x475569, 0.72);
    this.scene.add(this.hemiLight);

    this.muzzleLight = new THREE.PointLight(0xfbbf24, 0, 8, 2);
    this.scene.add(this.muzzleLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
    this.keyLight.position.set(70, 110, 55);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 10;
    this.keyLight.shadow.camera.far = 280;
    const d = 95;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    this.orbitControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbitControls.enableDamping = !this.isSoftwareGl;
    this.orbitControls.dampingFactor = 0.06;
    this.orbitControls.maxPolarAngle = Math.PI * 0.48;
    this.orbitControls.minDistance = 1.6;
    this.orbitControls.maxDistance = 85;
    this.orbitControls.addEventListener('start', () => {
      this.lobbyCamLerpTimer = 0;
    });

    this.scene.add(this.lobbyGroup);
    this.scene.add(this.matchGroup);
    this.matchGroup.visible = false;

    this.buildLobbyScene();
    this.applyGraphicsQuality(this.quality);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private buildLobbyHouseGroup(
    width: number,
    height: number,
    depth: number,
    wallTex: THREE.Texture,
    wallTint: number,
    withSecondStory: boolean,
  ): THREE.Group {
    const house = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({
      color: wallTint,
      map: wallTex,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.06,
      roughness: 0.82,
      metalness: 0.04,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.03,
      roughness: 0.65,
      metalness: 0.06,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      map: this.textures.roofTiles,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.07,
      roughness: 0.72,
      metalness: 0.08,
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, roughness: 0.75, metalness: 0.04 });
    const warmWindowMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    const darkDoorMat = new THREE.MeshStandardMaterial({
      color: 0x1e130c,
      emissive: 0x92400e,
      emissiveIntensity: 0.24,
      roughness: 0.85,
    });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.55, 0.28, depth + 0.55), trimMat);
    plinth.position.y = 0.14;
    plinth.receiveShadow = true;

    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
    body.position.y = 0.28 + height * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;

    // Corner Sandstone Pilasters
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.24, height + 0.08, 0.24), trimMat);
        pilaster.position.set(sx * (width * 0.5 - 0.06), 0.28 + height * 0.5, sz * (depth * 0.5 - 0.06));
        house.add(pilaster);
      }
    }

    // Front Doorway Frame & Recessed Threshold + Porch Steps
    const doorW = Math.min(1.35, width * 0.26);
    const doorH = Math.min(2.1, height * 0.68);
    const doorRecess = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.14), darkDoorMat);
    doorRecess.position.set(0, 0.28 + doorH * 0.5, depth * 0.5 + 0.02);

    const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.34, 0.18, 0.26), woodMat);
    doorFrameTop.position.set(0, 0.28 + doorH + 0.06, depth * 0.5 + 0.08);

    const step = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.7, 0.15, 0.65), trimMat);
    step.position.set(0, 0.075, depth * 0.5 + 0.36);
    house.add(step);

    // Verandah Porch Pillars
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, height * 0.85, 10), trimMat);
      col.position.set(side * (width * 0.36), 0.28 + height * 0.42, depth * 0.5 + 0.55);
      house.add(col);
    }
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.16, 0.9), roofMat);
    porchRoof.position.set(0, 0.28 + height * 0.84, depth * 0.5 + 0.42);

    // Warm Windows with Mullions & Sills
    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.86, 0.1), warmWindowMat);
      win.position.set(side * (width * 0.31), 0.28 + height * 0.55, depth * 0.5 + 0.03);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.18), trimMat);
      sill.position.set(side * (width * 0.31), 0.28 + height * 0.55 - 0.46, depth * 0.5 + 0.06);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 0.12), woodMat);
      bar.position.set(side * (width * 0.31), 0.28 + height * 0.55, depth * 0.5 + 0.04);
      house.add(win, sill, bar);
    }

    // Sloped Mangalore Clay-Tile Roof Overhang
    const roofBaseY = 0.28 + height;
    const roofEave = new THREE.Mesh(new THREE.BoxGeometry(width + 0.72, 0.22, depth + 0.72), trimMat);
    roofEave.position.y = roofBaseY + 0.11;

    const pitchedCap = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(width, depth) * 0.74, 1.45, 4),
      roofMat,
    );
    pitchedCap.rotation.y = Math.PI / 4;
    pitchedCap.position.y = roofBaseY + 0.92;
    pitchedCap.castShadow = true;

    house.add(plinth, body, doorRecess, doorFrameTop, porchRoof, roofEave, pitchedCap);

    if (withSecondStory) {
      const upperW = width * 0.74;
      const upperH = height * 0.72;
      const upperD = depth * 0.72;
      const upperBody = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, upperD), wallMat);
      upperBody.position.set(0, roofBaseY + upperH * 0.5 + 0.1, -0.2);
      upperBody.castShadow = true;
      const upperWin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.1), warmWindowMat);
      upperWin.position.set(0, roofBaseY + upperH * 0.55, -0.2 + upperD * 0.5 + 0.03);
      const upperParapet = new THREE.Mesh(new THREE.BoxGeometry(upperW + 0.36, 0.26, upperD + 0.36), trimMat);
      upperParapet.position.set(0, roofBaseY + upperH + 0.2, -0.2);
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.65, 12),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }),
      );
      tank.position.set(upperW * 0.28, roofBaseY + upperH + 0.62, -0.4);
      house.add(upperBody, upperWin, upperParapet, tank);
    }

    return house;
  }

  private buildLobbyScene() {
    this.lobbyGroup.clear();
    const sandstoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.08,
      roughness: 0.78,
      metalness: 0.05,
    });
    const goldTrim = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.32,
      metalness: 0.75,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x9b876d,
      map: this.textures.interiorFloor,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.04,
      roughness: 0.82,
      metalness: 0.06,
    });
    const outerEarthMat = new THREE.MeshStandardMaterial({
      map: this.textures.ground,
      bumpMap: this.textures.terrainBump,
      bumpScale: 0.2,
      roughness: 0.92,
    });

    const courtyard = new THREE.Mesh(new THREE.CircleGeometry(10.5, 42), floorMat);
    courtyard.rotation.x = -Math.PI / 2;
    courtyard.position.y = 0.01;
    courtyard.receiveShadow = true;

    const ground = new THREE.Mesh(new THREE.CircleGeometry(36, 40), outerEarthMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;

    const podiumBase = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.55, 0.36, 24), sandstoneMat);
    podiumBase.position.y = 0.18;
    podiumBase.receiveShadow = true;

    const podiumTop = new THREE.Mesh(
      new THREE.CylinderGeometry(2.05, 2.08, 0.04, 24),
      new THREE.MeshStandardMaterial({ map: this.textures.interiorFloor, roughness: 0.55 }),
    );
    podiumTop.position.y = 0.38;
    podiumTop.receiveShadow = true;

    // Soft contact shadow directly under player's boots
    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 24),
      new THREE.MeshBasicMaterial({ color: 0x090b10, transparent: true, opacity: 0.42 }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.405;

    const podiumRing = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.055, 8, 40), goldTrim);
    podiumRing.rotation.x = Math.PI / 2;
    podiumRing.position.y = 0.38;

    const saffronHoloRing = new THREE.Mesh(
      new THREE.RingGeometry(2.58, 2.72, 48),
      new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, transparent: true, opacity: 0.62 }),
    );
    saffronHoloRing.rotation.x = -Math.PI / 2;
    saffronHoloRing.position.y = 0.03;
    this.lobbyHoloRing = saffronHoloRing;

    // 3-Point Studio Character Lighting Rig (Warm Key, Cool Fill, Heroic Amber Rim)
    const studioKey = new THREE.PointLight(0xfff1dc, 4.8, 12, 1.4);
    studioKey.position.set(1.9, 2.9, 2.6);
    const studioFill = new THREE.PointLight(0x93c5fd, 2.4, 12, 1.5);
    studioFill.position.set(-2.4, 2.0, 2.2);
    const studioRim = new THREE.PointLight(0xfbbf24, 4.2, 11, 1.4);
    studioRim.position.set(-1.1, 2.8, -2.3);

    // Background Vaulted India Gate Sandstone Archway + Chhatri Canopy
    for (const side of [-1, 1]) {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.45, 1.25), sandstoneMat);
      plinth.position.set(side * 3.4, 0.225, -5.8);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.2, 0.95), sandstoneMat);
      pillar.position.set(side * 3.4, 2.8, -5.8);
      pillar.castShadow = true;
      this.lobbyGroup.add(plinth, pillar);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.05, 1.15), sandstoneMat);
    lintel.position.set(0, 5.55, -5.8);
    const domeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      goldTrim,
    );
    domeCap.position.set(0, 6.1, -5.8);

    // 3D Textured Indian Havelis & Bungalows framing the Courtyard
    const leftHaveliHouse = this.buildLobbyHouseGroup(4.8, 3.2, 4.4, this.textures.sandstone, 0xfff3e0, true);
    leftHaveliHouse.position.set(-6.8, 0, -2.6);
    leftHaveliHouse.rotation.y = 0.52;

    const rightBungalowHouse = this.buildLobbyHouseGroup(4.6, 3.0, 4.2, this.textures.brickPlaster, 0xffffff, false);
    rightBungalowHouse.position.set(6.8, 0, -2.5);
    rightBungalowHouse.rotation.y = -0.52;

    const backTownHouse = this.buildLobbyHouseGroup(4.2, 2.8, 3.8, this.textures.terracotta, 0xffece8, true);
    backTownHouse.position.set(-4.6, 0, -8.5);
    backTownHouse.rotation.y = 0.2;

    // Sculpted Multi-Frond Indian Coconut Palms in Lobby Courtyard
    const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7, side: THREE.DoubleSide });
    const lobbyFrondGeo = new THREE.PlaneGeometry(0.38, 1.25, 1, 4);
    const lfPos = lobbyFrondGeo.attributes.position;
    for (let i = 0; i < lfPos.count; i++) {
      const fy = lfPos.getY(i) + 0.625;
      const t = fy / 1.25;
      lfPos.setZ(i, t * t * -0.44);
      lfPos.setX(i, lfPos.getX(i) * (1 - t * 0.6));
    }
    lobbyFrondGeo.translate(0, 0.625, 0);
    lobbyFrondGeo.computeVertexNormals();

    for (const [tx, tz] of [[-4.1, -0.4], [4.1, -0.4]]) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 3.1, 8), palmTrunkMat);
      trunk.position.y = 1.55;
      trunk.rotation.z = tx < 0 ? 0.08 : -0.08;
      tree.add(trunk);
      const topX = tx < 0 ? -0.14 : 0.14;
      for (let f = 0; f < 6; f++) {
        const frond = new THREE.Mesh(lobbyFrondGeo, leafMat);
        frond.position.set(topX, 3.05, 0);
        frond.rotation.order = 'YXZ';
        frond.rotation.y = (f / 6) * Math.PI * 2 + 0.25;
        frond.rotation.x = 1.05;
        tree.add(frond);
      }
      tree.position.set(tx, 0, tz);
      this.lobbyGroup.add(tree);
    }

    this.lobbyGroup.add(
      ground,
      courtyard,
      podiumBase,
      podiumTop,
      contactShadow,
      podiumRing,
      saffronHoloRing,
      studioKey,
      studioFill,
      studioRim,
      lintel,
      domeCap,
      leftHaveliHouse,
      rightBungalowHouse,
      backTownHouse,
    );
    this.refreshLobbyCharacter();
    this.setLobbyCameraPreset('lobby', true);
  }

  private refreshLobbyCharacter() {
    if (this.lobbyRig) {
      this.lobbyGroup.remove(this.lobbyRig.root);
      this.lobbyRig.dispose();
      this.lobbyRig = null;
    }
    this.lobbyRig = createCharacterRig(this.selectedChar);
    this.lobbyRig.root.position.set(0, 0.4, 0);
    this.lobbyRig.setWeapon(this.selectedLobbyWeapon, getEquippedSkin(this.selectedLobbyWeapon, this.equippedSkins));
    this.lobbyRig.setArmorVisual(this.selectedLobbyArmor, this.selectedLobbyArmor);
    // Hero aim pose
    this.lobbyRig.rightArm.rotation.x = -0.75;
    this.lobbyRig.leftArm.rotation.x = -0.55;
    this.lobbyRig.leftArm.rotation.z = -0.25;
    this.lobbyRig.root.visible = this.lobbyModelVisible;
    this.lobbyGroup.add(this.lobbyRig.root);
  }

  public setLobbyModelVisible(visible: boolean) {
    this.lobbyModelVisible = visible;
    if (this.lobbyRig) {
      this.lobbyRig.root.visible = visible;
    }
  }

  public setLobbyCameraPreset(preset: LobbyCameraPreset, immediate = false) {
    this.lobbyCameraPreset = preset;
    if (this.mode !== 'lobby') return;

    if (preset === 'character') {
      this.lobbyCamTargetGoal.set(0.02, 1.48, 0.02);
      this.lobbyCamPosGoal.set(0.42, 1.66, 2.38);
      this.orbitControls.minDistance = 1.5;
      this.orbitControls.maxDistance = 5.5;
      this.orbitControls.autoRotateSpeed = 0.42;
    } else if (preset === 'emote') {
      this.lobbyCamTargetGoal.set(0, 1.28, 0);
      this.lobbyCamPosGoal.set(0.18, 1.58, 3.15);
      this.orbitControls.minDistance = 1.8;
      this.orbitControls.maxDistance = 6.5;
      this.orbitControls.autoRotateSpeed = 0.35;
    } else if (preset === 'armory') {
      this.lobbyCamTargetGoal.set(0.12, 1.32, 0.06);
      this.lobbyCamPosGoal.set(0.84, 1.54, 2.68);
      this.orbitControls.minDistance = 1.6;
      this.orbitControls.maxDistance = 5.5;
      this.orbitControls.autoRotateSpeed = 0.45;
    } else {
      this.lobbyCamTargetGoal.set(0, 1.26, 0);
      this.lobbyCamPosGoal.set(0.46, 1.64, 3.35);
      this.orbitControls.minDistance = 1.8;
      this.orbitControls.maxDistance = 8.0;
      this.orbitControls.autoRotateSpeed = 0.52;
    }

    if (immediate) {
      this.orbitControls.target.copy(this.lobbyCamTargetGoal);
      this.camera.position.copy(this.lobbyCamPosGoal);
      this.orbitControls.update();
      this.lobbyCamLerpTimer = 0;
    } else {
      this.lobbyCamLerpTimer = 0.65;
    }
  }

  public setCharacter(profile: CharacterProfile) {
    this.selectedChar = profile;
    if (this.mode === 'lobby') {
      this.refreshLobbyCharacter();
    }
  }

  public setLobbyWeapon(weaponId: WeaponId) {
    this.selectedLobbyWeapon = weaponId;
    if (this.lobbyRig) {
      this.lobbyRig.setWeapon(weaponId, getEquippedSkin(weaponId, this.equippedSkins));
    }
  }

  public setEquippedSkins(skins: EquippedSkinsMap) {
    this.equippedSkins = { ...skins };
    if (this.lobbyRig) {
      this.lobbyRig.setWeapon(this.selectedLobbyWeapon, getEquippedSkin(this.selectedLobbyWeapon, this.equippedSkins));
    }
    if (this.playerRig && this.mode === 'match') {
      const wid = this.slots[this.activeSlot].weaponId;
      this.playerRig.setWeapon(wid, wid ? getEquippedSkin(wid, this.equippedSkins) : undefined);
    }
  }

  public setGlooSkin(skinId: string) {
    this.equippedGlooSkinId = skinId;
  }

  public setLobbyArmor(level: 0 | 1 | 2 | 3) {
    this.selectedLobbyArmor = level;
    if (this.lobbyRig) {
      this.lobbyRig.setArmorVisual(level, level);
    }
  }

  public setPingMs(ping: number) {
    this.pingMs = ping;
  }

  public setTouchControls(enabled: boolean) {
    this.touchControlsEnabled = enabled;
    this.playerSettings.touchMode = enabled;
  }

  public setSensitivity(sens: number) {
    this.mouseSensitivity = THREE.MathUtils.clamp(sens, 0.2, 2.5);
    this.playerSettings.generalSensitivity = this.mouseSensitivity;
  }

  public setAutoSprint(enabled: boolean) {
    this.autoSprintEnabled = enabled;
    this.playerSettings.autoSprint = enabled;
  }

  public applyPlayerSettings(settings: PlayerSettings) {
    this.playerSettings = { ...settings };
    this.mouseSensitivity = THREE.MathUtils.clamp(settings.generalSensitivity, 0.2, 2.5);
    this.autoSprintEnabled = settings.autoSprint;
    this.touchControlsEnabled = settings.touchMode;
    this.quality = settings.quality;
    if (!this.isSoftwareGl) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, Math.max(0.6, settings.renderScale)));
      this.renderer.shadowMap.enabled = settings.shadows;
      this.camera.far = settings.quality === 'smooth' ? 360 : settings.quality === 'standard' ? 500 : 650;
      this.camera.updateProjectionMatrix();
    }
  }

  public applyGraphicsQuality(quality: GraphicsQuality) {
    this.quality = quality;
    this.playerSettings.quality = quality;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.camera.far = 420;
      this.camera.updateProjectionMatrix();
      return;
    }
    if (quality === 'smooth') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.camera.far = 360;
    } else if (quality === 'standard') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.camera.far = 500;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.camera.far = 650;
    }
    this.camera.updateProjectionMatrix();
  }

  public enterLobby() {
    this.cleanupMatch();
    this.mode = 'lobby';
    this.lobbyGroup.visible = true;
    this.matchGroup.visible = false;
    this.orbitControls.enabled = true;
    this.orbitControls.autoRotate = !this.isSoftwareGl;
    this.setLobbyCameraPreset(this.lobbyCameraPreset, true);
    this.refreshLobbyCharacter();
    this.exitPointerLock();
  }

  private ensureMapBuilt() {
    if (!this.mapResult) {
      this.mapResult = buildIndianBattleground(this.textures);
      this.matchGroup.add(this.mapResult.group);
    }
  }

  public enterScoutZone(zoneId: string) {
    this.cleanupMatch(true);
    this.ensureMapBuilt();
    this.mode = 'scout';
    this.lobbyGroup.visible = false;
    this.matchGroup.visible = true;

    this.orbitControls.enabled = true;
    this.orbitControls.autoRotate = !this.isSoftwareGl;

    if (zoneId === 'india-overview') {
      this.orbitControls.autoRotateSpeed = 0.45;
      this.orbitControls.minDistance = 26;
      this.orbitControls.maxDistance = 320;
      this.orbitControls.target.set(-4, 0, -4);
      this.camera.position.set(0, 210, 145);
      this.orbitControls.update();
      this.exitPointerLock();
      return;
    }

    const zone = DROP_ZONES.find((z) => z.id === zoneId) ?? DROP_ZONES[0];
    this.dropZone = zone;
    const ty = groundHeightAt(zone.x, zone.z);

    this.orbitControls.autoRotateSpeed = 1.0;
    this.orbitControls.minDistance = 12;
    this.orbitControls.maxDistance = 95;
    this.orbitControls.target.set(zone.x, ty + 3.2, zone.z);
    this.camera.position.set(
      zone.x + zone.scoutCamOffset[0],
      ty + zone.scoutCamOffset[1],
      zone.z + zone.scoutCamOffset[2],
    );
    this.orbitControls.update();
    this.exitPointerLock();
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
    this.cleanupMatch(true);
    this.ensureMapBuilt();

    if (options.equippedSkins) {
      this.equippedSkins = { ...options.equippedSkins };
    }
    if (options.glooSkinId) {
      this.equippedGlooSkinId = options.glooSkinId;
    }

    this.gameMode = options.gameMode === 'cs' ? 'cs' : 'br';
    this.matchTimeLimitSec = this.gameMode === 'cs' ? CS_MATCH_DURATION_SEC : BR_MATCH_DURATION_SEC;

    this.mode = 'match';
    this.lobbyGroup.visible = false;
    this.matchGroup.visible = true;
    this.orbitControls.enabled = false;
    this.orbitControls.autoRotate = false;

    this.selectedChar = options.character;
    this.playerName = options.playerName || 'Survivor';
    this.dropZone = DROP_ZONES.find((z) => z.id === options.dropZoneId) ?? DROP_ZONES[0];

    const startArmorLv = options.startingArmor ?? this.selectedLobbyArmor ?? (this.gameMode === 'cs' ? 2 : 0);
    const effectiveArmorLv = this.gameMode === 'cs' && startArmorLv === 0 ? 2 : startArmorLv;
    const armorDef = effectiveArmorLv > 0 ? ARMOR_SETS.find((a) => a.level === effectiveArmorLv) : undefined;

    // Reset player stats & apply equipped Armory ballistic kit
    this.hp = 200;
    this.maxHp = 200;
    this.ep = this.gameMode === 'cs' ? 120 : 60;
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

    const chosenWeapon = options.startingWeapon ?? this.selectedLobbyWeapon ?? 'ak47';
    if (this.gameMode === 'cs' && (chosenWeapon === 'deagle' || chosenWeapon === 'pan')) {
      const scarSpec = getEffectiveWeaponStats('scar', this.equippedSkins);
      const sideSpec = getEffectiveWeaponStats(chosenWeapon, this.equippedSkins);
      this.slots = [
        { weaponId: 'scar', ammoInMag: scarSpec.magSize, reserveAmmo: scarSpec.magSize * 4, skinId: getEquippedSkin('scar', this.equippedSkins).id },
        { weaponId: null, ammoInMag: 0, reserveAmmo: 0 },
        { weaponId: chosenWeapon, ammoInMag: sideSpec.magSize, reserveAmmo: sideSpec.isMelee ? 0 : sideSpec.magSize * 4, skinId: getEquippedSkin(chosenWeapon, this.equippedSkins).id },
      ];
      this.activeSlot = 0;
    } else if (chosenWeapon === 'deagle' || chosenWeapon === 'pan') {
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
          reserveAmmo: primSpec.magSize * (this.gameMode === 'cs' ? 4 : 2),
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

    this.glooWallsCount = this.selectedChar.id === 'meera' ? 4 : 3;
    this.medkitsCount = this.gameMode === 'cs' ? 3 : 2;
    this.grenadesCount = this.gameMode === 'cs' ? 2 : 1;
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
    this.walkPhase = 0;
    this.playerFireKick = 0;
    this.playerMuzzleFlash = 0;
    this.playerHitFlinch = 0;
    this.playerStrafeTilt = 0;
    this.cameraShake = 0;
    this.camDampedInit = false;
    this.drivenVehicle = null;
    this.killFeed = [];
    this.floatingDamages = [];
    this.fireBlips = [];

    const activeZones = this.gameMode === 'cs' ? CS_ZONE_PHASES : BR_ZONE_PHASES;
    this.zonePhaseIdx = 0;
    this.zoneShrinking = false;
    this.zoneTimer = activeZones[0].waitSec;
    if (this.gameMode === 'cs') {
      this.zoneCenterX = this.dropZone.x;
      this.zoneCenterZ = this.dropZone.z;
      this.zoneRadius = 46;
      this.nextZoneX = this.dropZone.x;
      this.nextZoneZ = this.dropZone.z;
      this.nextZoneRadius = activeZones[0].targetRadius;
    } else {
      this.zoneCenterX = -10;
      this.zoneCenterZ = 0;
      this.zoneRadius = 195;
      this.nextZoneX = -15 + (Math.random() - 0.5) * 35;
      this.nextZoneZ = (Math.random() - 0.5) * 35;
      this.nextZoneRadius = activeZones[0].targetRadius;
    }

    // 3D Zone Barrier Cylinder
    const zoneGeo = new THREE.CylinderGeometry(1, 1, 75, 48, 1, true);
    const zoneMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.zoneWallMesh = new THREE.Mesh(zoneGeo, zoneMat);
    this.zoneWallMesh.position.set(this.zoneCenterX, 32, this.zoneCenterZ);
    this.zoneWallMesh.scale.set(this.zoneRadius, 1, this.zoneRadius);
    this.matchGroup.add(this.zoneWallMesh);

    // Player 3D Rig with equipped Armory weapon skin & ballistic armor
    this.playerRig = createCharacterRig(this.selectedChar);
    const activeWid = this.slots[this.activeSlot].weaponId;
    this.playerRig.setWeapon(activeWid, activeWid ? getEquippedSkin(activeWid, this.equippedSkins) : undefined);
    this.playerRig.setArmorVisual(this.vestLevel, this.helmetLevel);
    this.matchGroup.add(this.playerRig.root);

    this.spawnLootPickups();

    if (this.gameMode === 'cs') {
      // 4v4 Clash Squad: direct combat deployment around selected Drop Zone!
      const [spawnX, spawnZ] = this.findSafeGroundPoint(this.dropZone.x - 13, this.dropZone.z - 8);
      this.px = spawnX;
      this.pz = spawnZ;
      this.py = surfaceHeightAt(this.px, this.pz, 0, this.mapResult?.walkableSurfaces ?? []);
      this.grounded = true;
      this.pYaw = Math.atan2(this.dropZone.x + 13 - this.px, this.dropZone.z + 8 - this.pz);
      this.pPitch = 0.08;
      this.matchPhase = 'combat';
      this.playerRig.root.position.set(this.px, this.py, this.pz);
      this.playerRig.root.rotation.y = this.pYaw;

      this.spawnSquadAndEnemies('cs');
    } else {
      // BR Mode: 40m match, Zone waits 20m, 4-player team (Player + 3 Allies vs 20 Enemies)
      const dirX = 1;
      const dirZ = (this.dropZone.z - -60) / 180;
      const norm = Math.hypot(dirX, dirZ) || 1;
      const ux = dirX / norm;
      const uz = dirZ / norm;
      this.planeStart.set(this.dropZone.x - ux * 165, 92, this.dropZone.z - uz * 165);
      this.planeEnd.set(this.dropZone.x + ux * 165, 92, this.dropZone.z + uz * 165);
      this.planeProgress = 0.08;

      this.planeMesh = createPlaneMesh();
      this.matchGroup.add(this.planeMesh);
      this.matchPhase = 'plane';

      this.px = this.planeStart.x;
      this.py = this.planeStart.y;
      this.pz = this.planeStart.z;
      this.pYaw = Math.atan2(ux, uz);
      this.pPitch = 0.28;

      this.spawnSquadAndEnemies('br');
    }

    this.totalCombatants = 1 + this.bots.length + this.remoteHumans.size;
    this.emitHud();
  }

  private findSafeGroundPoint(targetX: number, targetZ: number): [number, number] {
    const [cx, cz] = clampInsideIndia(targetX, targetZ);
    if (!this.collidesHorizontal(cx, 0, cz, 0.6)) return [cx, cz];
    for (let r = 2; r <= 12; r += 2) {
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const [tx, tz] = clampInsideIndia(cx + Math.cos(ang) * r, cz + Math.sin(ang) * r);
        if (!this.collidesHorizontal(tx, 0, tz, 0.6)) return [tx, tz];
      }
    }
    return [cx, cz];
  }

  private spawnLootPickups() {
    if (!this.mapResult) return;
    const weaponPool: WeaponId[] = [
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

    this.mapResult.lootSpawns.forEach((sp, i) => {
      const kind = sp.preferredKind ?? (i % 4 === 0 ? 'weapon' : i % 4 === 1 ? 'armor' : i % 4 === 2 ? 'gloo' : 'medkit');
      const weaponId =
        kind === 'weapon'
          ? sp.preferredWeapon ?? weaponPool[i % weaponPool.length]
          : undefined;
      const armorLevel = kind === 'armor' ? ((i % 3) + 1) : undefined;

      const mesh = this.createLootMesh(kind, weaponId, armorLevel);
      mesh.position.set(sp.x, sp.y + 0.35, sp.z);
      this.matchGroup.add(mesh);

      this.lootPickups.push({
        id: `loot-${i}`,
        kind,
        weaponId,
        armorLevel,
        x: sp.x,
        y: sp.y,
        z: sp.z,
        mesh,
        collected: false,
      });
    });

    // Extra scattered loot strictly inside India landmass
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2;
      const rad = 18 + (i % 5) * 26;
      const lx = Math.cos(ang) * rad;
      const lz = Math.sin(ang) * rad;
      if (!pointInIndia(lx, lz)) continue;
      const ly = Math.max(0, groundHeightAt(lx, lz));
      const kind: LootPickup['kind'] =
        i % 5 === 0 ? 'weapon' : i % 5 === 1 ? 'medkit' : i % 5 === 2 ? 'gloo' : i % 5 === 3 ? 'armor' : 'grenade';
      const weaponId = kind === 'weapon' ? weaponPool[i % weaponPool.length] : undefined;
      const armorLevel = kind === 'armor' ? ((i % 3) + 1) : undefined;
      const mesh = this.createLootMesh(kind, weaponId, armorLevel);
      mesh.position.set(lx, ly + 0.35, lz);
      this.matchGroup.add(mesh);

      this.lootPickups.push({
        id: `loot-ex-${i}`,
        kind,
        weaponId,
        armorLevel,
        x: lx,
        y: ly,
        z: lz,
        mesh,
        collected: false,
      });
    }
  }

  private createLootMesh(kind: LootPickup['kind'], weaponId?: WeaponId, armorLevel?: number): THREE.Group {
    const g = new THREE.Group();
    const colorMap: Record<LootPickup['kind'], number> = {
      weapon: weaponId ? WEAPONS[weaponId].accentHex : 0xf59e0b,
      armor: armorLevel === 3 ? 0xa855f7 : armorLevel === 2 ? 0x3b82f6 : 0x94a3b8,
      medkit: 0x22c55e,
      gloo: 0x06b6d4,
      grenade: 0xef4444,
    };
    const col = colorMap[kind];

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.58, 16),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.28;

    let itemMesh: THREE.Object3D;
    if (kind === 'armor') {
      itemMesh = createArmorLootMesh(armorLevel ?? 1);
      itemMesh.position.y = 0.04;
    } else if (kind === 'weapon' && weaponId) {
      const gun = createWeaponMesh(weaponId, getEquippedSkin(weaponId, this.equippedSkins));
      gun.scale.setScalar(0.62);
      gun.position.set(0, 0.04, -0.14);
      itemMesh = gun;
    } else if (kind === 'medkit') {
      const kit = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.3, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }),
      );
      const crossMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.25 });
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.04), crossMat);
      c1.position.set(0, 0.16, 0);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.22), crossMat);
      c2.position.set(0, 0.16, 0);
      kit.add(box, c1, c2);
      itemMesh = kit;
    } else if (kind === 'gloo') {
      const pod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 0.42, 6),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.38,
          roughness: 0.22,
          metalness: 0.4,
        }),
      );
      itemMesh = pod;
    } else {
      const frag = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8),
        new THREE.MeshStandardMaterial({
          color: 0x3f6212,
          emissive: 0x991b1b,
          emissiveIntensity: 0.22,
          roughness: 0.45,
          metalness: 0.45,
        }),
      );
      itemMesh = frag;
    }

    g.add(ring, itemMesh);
    return g;
  }

  private spawnSquadAndEnemies(mode: GameMode) {
    const weaponChoices: WeaponId[] = ['ak47', 'scar', 'mp40', 'm1887', 'deagle', 'groza', 'ump', 'awm'];
    const allyOffsets: Array<[number, number]> = [
      [-10, -4],
      [-16, -9],
      [-11, -13],
    ];

    // Spawn 3 AI Squad Allies (4-Player Team!)
    for (let i = 0; i < 3; i++) {
      const profile = CHARACTERS[(i + 1) % CHARACTERS.length];
      const rig = createCharacterRig(profile);
      const weaponId = weaponChoices[i % weaponChoices.length];
      const weaponSkins = GUN_SKINS[weaponId] ?? [];
      rig.setWeapon(weaponId, weaponSkins[i % Math.max(1, weaponSkins.length)]);
      rig.setArmorVisual(2, 2);

      // Emerald Ally Squad Ring under feet
      const allyRing = new THREE.Mesh(
        new THREE.RingGeometry(0.48, 0.64, 24),
        new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide }),
      );
      allyRing.rotation.x = -Math.PI / 2;
      allyRing.position.y = 0.05;
      rig.root.add(allyRing);

      let bx: number;
      let bz: number;
      let by: number;
      let chute = 0;
      if (mode === 'cs') {
        [bx, bz] = this.findSafeGroundPoint(this.dropZone.x + allyOffsets[i][0], this.dropZone.z + allyOffsets[i][1]);
        by = Math.max(0, groundHeightAt(bx, bz));
        rig.parachute.visible = false;
      } else {
        [bx, bz] = this.findSafeGroundPoint(this.dropZone.x + (i - 1) * 7, this.dropZone.z + 6 + i * 3);
        by = Math.max(0, groundHeightAt(bx, bz)) + 24 + i * 5;
        rig.parachute.visible = true;
        chute = 0.5 + i * 0.35;
      }

      rig.root.position.set(bx, by, bz);
      this.matchGroup.add(rig.root);

      this.bots.push({
        id: `ally-${i}`,
        name: ALLY_NAMES[i],
        team: 'ally',
        profile,
        rig,
        x: bx,
        y: by,
        z: bz,
        vy: 0,
        yaw: 0,
        hp: 200,
        maxHp: 200,
        alive: true,
        weaponId,
        fireCooldown: 0.5 + Math.random() * 0.5,
        moveAngle: Math.random() * Math.PI * 2,
        aiTimer: Math.random(),
        hasDeployedGloo: false,
        parachuteTimer: chute,
        walkPhase: Math.random() * Math.PI * 2,
        fireKick: 0,
        muzzleFlash: 0,
        hitFlinch: 0,
        dyingTimer: 0,
      });
    }

    // Spawn Enemies: 4 enemies in CS (4v4), or 20 enemies in BR (24 total)
    const enemyCount = mode === 'cs' ? 4 : Math.max(4, 20 - this.remoteHumans.size);
    const csEnemyOffsets: Array<[number, number]> = [
      [11, 5],
      [15, 9],
      [10, 12],
      [17, 4],
    ];

    for (let i = 0; i < enemyCount; i++) {
      const profile = CHARACTERS[(i + 3) % CHARACTERS.length];
      const rig = createCharacterRig(profile);
      const weaponId = weaponChoices[(i + 2) % weaponChoices.length];
      const weaponSkins = GUN_SKINS[weaponId] ?? [];
      const botSkin = weaponSkins.length > 0 ? weaponSkins[i % weaponSkins.length] : undefined;
      rig.setWeapon(weaponId, botSkin);

      let bx: number;
      let bz: number;
      let by: number;
      let chute = 0;
      if (mode === 'cs') {
        const off = csEnemyOffsets[i % csEnemyOffsets.length];
        [bx, bz] = this.findSafeGroundPoint(this.dropZone.x + off[0], this.dropZone.z + off[1]);
        by = Math.max(0, groundHeightAt(bx, bz));
        rig.setArmorVisual(2, 2);
        rig.parachute.visible = false;
      } else {
        const zone = DROP_ZONES[(i + 2) % DROP_ZONES.length];
        const angle = (i * 2.4) % (Math.PI * 2);
        const spread = 10 + (i % 5) * 11;
        [bx, bz] = clampInsideIndia(zone.x + Math.cos(angle) * spread, zone.z + Math.sin(angle) * spread);
        by = Math.max(0, groundHeightAt(bx, bz)) + 26 + (i % 4) * 10;
        const botArmorLv = i % 3;
        rig.setArmorVisual(botArmorLv, botArmorLv);
        rig.parachute.visible = true;
        chute = 0.4 + (i % 6) * 0.45;
      }

      rig.root.position.set(bx, by, bz);
      this.matchGroup.add(rig.root);

      this.bots.push({
        id: `bot-${i}`,
        name: BOT_NAMES[i % BOT_NAMES.length],
        team: 'enemy',
        profile,
        rig,
        x: bx,
        y: by,
        z: bz,
        vy: 0,
        yaw: Math.random() * Math.PI * 2,
        hp: mode === 'cs' ? 185 : 150,
        maxHp: mode === 'cs' ? 185 : 150,
        alive: true,
        weaponId,
        fireCooldown: 0.6 + Math.random(),
        moveAngle: Math.random() * Math.PI * 2,
        aiTimer: Math.random() * 2,
        hasDeployedGloo: false,
        parachuteTimer: chute,
        walkPhase: Math.random() * Math.PI * 2,
        fireKick: 0,
        muzzleFlash: 0,
        hitFlinch: 0,
        dyingTimer: 0,
      });
    }
  }

  private cleanupMatch(keepMap = false) {
    if (this.playerRig) {
      this.matchGroup.remove(this.playerRig.root);
      this.playerRig.dispose();
      this.playerRig = null;
    }
    if (this.planeMesh) {
      this.matchGroup.remove(this.planeMesh);
      this.planeMesh = null;
    }
    if (this.zoneWallMesh) {
      this.matchGroup.remove(this.zoneWallMesh);
      this.zoneWallMesh.geometry.dispose();
      (this.zoneWallMesh.material as THREE.Material).dispose();
      this.zoneWallMesh = null;
    }
    for (const bot of this.bots) {
      this.matchGroup.remove(bot.rig.root);
      bot.rig.dispose();
    }
    this.bots = [];

    for (const lp of this.lootPickups) {
      this.matchGroup.remove(lp.mesh);
    }
    this.lootPickups = [];

    for (const gw of this.activeGlooWalls) {
      this.matchGroup.remove(gw.mesh);
    }
    this.activeGlooWalls = [];

    for (const tr of this.tracers) {
      this.matchGroup.remove(tr.line);
      tr.line.geometry.dispose();
    }
    this.tracers = [];

    for (const gr of this.activeGrenades) {
      this.matchGroup.remove(gr.mesh);
    }
    this.activeGrenades = [];

    for (const ex of this.explosions) {
      this.matchGroup.remove(ex.mesh);
      ex.mesh.geometry.dispose();
      (ex.mesh.material as THREE.Material).dispose();
    }
    this.explosions = [];

    for (const pt of this.impactParticles) {
      this.matchGroup.remove(pt.mesh);
      (pt.mesh.material as THREE.Material).dispose();
    }
    this.impactParticles = [];
    this.muzzleLight.intensity = 0;

    if (!keepMap && this.mapResult) {
      this.matchGroup.remove(this.mapResult.group);
      this.mapResult.dispose();
      this.mapResult = null;
    }
  }

  // =========================================================================
  // REMOTE MULTIPLAYER WEBSOCKET HANDLERS
  // =========================================================================
  public syncRemotePlayersList(players: Array<{ id: string; name: string; characterId: string; x: number; y: number; z: number; yaw: number; hp: number; alive: boolean; weaponId: string }>) {
    for (const p of players) {
      this.upsertRemotePlayer(p);
    }
  }

  public upsertRemotePlayer(p: {
    id?: string;
    playerId?: string;
    name?: string;
    characterId?: string;
    x?: number;
    y?: number;
    z?: number;
    yaw?: number;
    crouch?: boolean;
    hp?: number;
    alive?: boolean;
    weaponId?: string;
  }) {
    const id = p.id || p.playerId;
    if (!id) return;
    let actor = this.remoteHumans.get(id);
    if (!actor) {
      const profile = CHARACTERS.find((c) => c.id === p.characterId) ?? CHARACTERS[1];
      const rig = createCharacterRig(profile);
      const wid = (p.weaponId as WeaponId) || 'ak47';
      rig.setWeapon(wid);
      this.matchGroup.add(rig.root);
      actor = {
        id,
        name: p.name || 'Player',
        rig,
        x: Number(p.x) || 0,
        y: Number(p.y) || 0,
        z: Number(p.z) || 0,
        targetX: Number(p.x) || 0,
        targetY: Number(p.y) || 0,
        targetZ: Number(p.z) || 0,
        yaw: Number(p.yaw) || 0,
        targetYaw: Number(p.yaw) || 0,
        crouch: Boolean(p.crouch),
        hp: Number(p.hp) ?? 200,
        alive: p.alive !== false,
        weaponId: wid,
        walkPhase: 0,
      };
      this.remoteHumans.set(id, actor);
    } else {
      actor.targetX = Number(p.x) ?? actor.targetX;
      actor.targetY = Number(p.y) ?? actor.targetY;
      actor.targetZ = Number(p.z) ?? actor.targetZ;
      actor.targetYaw = Number(p.yaw) ?? actor.targetYaw;
      actor.crouch = Boolean(p.crouch);
      actor.hp = Number(p.hp) ?? actor.hp;
      actor.alive = p.alive !== false;
      actor.rig.root.visible = actor.alive;
      if (p.weaponId && p.weaponId !== actor.weaponId) {
        actor.weaponId = p.weaponId as WeaponId;
        actor.rig.setWeapon(actor.weaponId);
      }
    }
  }

  public removeRemotePlayer(playerId: string) {
    const actor = this.remoteHumans.get(playerId);
    if (actor) {
      this.matchGroup.remove(actor.rig.root);
      actor.rig.dispose();
      this.remoteHumans.delete(playerId);
    }
  }

  public handleRemoteBullet(data: { from: [number, number, number]; to: [number, number, number] }) {
    if (this.mode !== 'match' || !data.from || !data.to) return;
    this.spawnTracer(
      new THREE.Vector3(data.from[0], data.from[1], data.from[2]),
      new THREE.Vector3(data.to[0], data.to[1], data.to[2]),
      0xfbbf24,
    );
  }

  public handleRemoteGloo(data: { x: number; y: number; z: number; yaw: number; skinId?: string }) {
    if (this.mode !== 'match') return;
    this.spawnGlooAt(data.x, data.y, data.z, data.yaw, data.skinId ?? 'gloo-std');
  }

  // =========================================================================
  // PLAYER INPUT CONTROLS (PC + MOBILE TOUCH PARITY)
  // =========================================================================
  public requestPointerLock() {
    if (this.mode === 'match' && !this.touchControlsEnabled && document.pointerLockElement !== this.renderer.domElement) {
      try {
        const res = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Pointer lock may be blocked in sandboxed iframes; drag-look fallback handles aiming
          });
        }
      } catch {
        // Fallback to drag-look seamlessly
      }
    }
  }

  public exitPointerLock() {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
  }

  public setVirtualMove(x: number, y: number) {
    this.virtualMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.virtualMoveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public addVirtualLook(dx: number, dy: number) {
    const activeId = this.slots[this.activeSlot].weaponId;
    const activeSpec = activeId ? WEAPONS[activeId] : null;
    const scopeSens = !this.isAds
      ? this.playerSettings.redDotSensitivity
      : activeSpec?.isSniperScope
        ? this.playerSettings.sniperSensitivity
        : this.playerSettings.adsSensitivity;
    const baseScale = this.isAds ? 0.0024 : 0.0044;
    const sens = baseScale * this.playerSettings.generalSensitivity * scopeSens;
    const ySign = this.playerSettings.invertY ? -1 : 1;
    this.pYaw -= dx * sens;
    this.pPitch = THREE.MathUtils.clamp(this.pPitch + dy * sens * ySign, -0.55, 0.92);
  }

  public triggerFire(active: boolean) {
    this.isFiringInput = active;
    if (active && this.mode === 'match' && this.matchPhase === 'combat') {
      this.tryFirePlayerWeapon();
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
    if (this.mode !== 'match') return;
    if (this.matchPhase === 'plane') {
      this.ejectFromPlane();
      return;
    }
    if (this.matchPhase === 'parachute') {
      return;
    }
    if (this.grounded && !this.drivenVehicle) {
      this.pvy = this.skillActiveLeft > 0 && this.selectedChar.id === 'veer' ? 11.2 : 9.0;
      this.grounded = false;
      this.isCrouching = false;
    }
  }

  public triggerCrouch() {
    if (this.matchPhase === 'combat' && !this.drivenVehicle) {
      this.isCrouching = !this.isCrouching;
    }
  }

  public triggerReload() {
    if (this.matchPhase !== 'combat' || this.isReloading) return;
    const slot = this.slots[this.activeSlot];
    if (!slot.weaponId) return;
    const spec = getEffectiveWeaponStats(slot.weaponId, this.equippedSkins);
    if (spec.isMelee || slot.ammoInMag >= spec.magSize || slot.reserveAmmo <= 0) return;

    this.isReloading = true;
    this.isAds = false;
    this.reloadDuration = spec.reloadSec;
    this.reloadTimer = spec.reloadSec;
    gameAudio.playReload();
  }

  public triggerGloo() {
    if (this.matchPhase !== 'combat' || this.glooWallsCount <= 0 || this.drivenVehicle) return;
    this.glooWallsCount--;
    let dist = 2.35;
    for (const candidate of [2.35, 1.85, 1.45]) {
      const tx = this.px + Math.sin(this.pYaw) * candidate;
      const tz = this.pz + Math.cos(this.pYaw) * candidate;
      if (!this.collidesHorizontal(tx, this.py, tz, 0.32)) {
        dist = candidate;
        break;
      }
    }
    const gx = this.px + Math.sin(this.pYaw) * dist;
    const gz = this.pz + Math.cos(this.pYaw) * dist;
    const gy = surfaceHeightAt(gx, gz, this.py, this.mapResult?.walkableSurfaces ?? []);
    this.spawnGlooAt(gx, gy, gz, this.pYaw, this.equippedGlooSkinId);
    gameAudio.playGlooDeploy();
    this.callbacks.onSendWs?.({
      type: 'gloo_deployed',
      x: gx,
      y: gy,
      z: gz,
      yaw: this.pYaw,
      skinId: this.equippedGlooSkinId,
    });
  }

  public triggerMedkit() {
    if (this.matchPhase !== 'combat' || this.isHealing || this.medkitsCount <= 0 || this.hp >= this.maxHp) return;
    this.isHealing = true;
    this.isAds = false;
    this.healTimer = this.healDuration;
  }

  public triggerGrenade() {
    if (this.matchPhase !== 'combat' || this.grenadesCount <= 0) return;
    this.grenadesCount--;
    const gMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4, emissive: 0x991b1b }),
    );
    const startPos = new THREE.Vector3(this.px, this.py + 1.55, this.pz);
    gMesh.position.copy(startPos);
    this.matchGroup.add(gMesh);

    const throwDir = new THREE.Vector3(
      Math.sin(this.pYaw) * Math.cos(this.pPitch),
      Math.sin(-this.pPitch) + 0.45,
      Math.cos(this.pYaw) * Math.cos(this.pPitch),
    ).normalize();

    this.activeGrenades.push({
      mesh: gMesh,
      pos: startPos,
      vel: throwDir.multiplyScalar(22),
      fuse: 2.1,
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
      this.playerRig?.setArmorVisual(this.vestLevel, this.helmetLevel);
    } else if (this.selectedChar.id === 'vikram') {
      const slot = this.slots[this.activeSlot];
      if (slot.weaponId) {
        const spec = getEffectiveWeaponStats(slot.weaponId, this.equippedSkins);
        slot.ammoInMag = spec.magSize;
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
      this.ejectFromPlane();
      return;
    }
    if (this.matchPhase !== 'combat') return;

    // Exit vehicle
    if (this.drivenVehicle) {
      this.drivenVehicle.driverId = null;
      this.drivenVehicle.speed = 0;
      this.px += Math.cos(this.drivenVehicle.yaw) * 2.2;
      this.pz -= Math.sin(this.drivenVehicle.yaw) * 2.2;
      this.py = groundHeightAt(this.px, this.pz);
      this.drivenVehicle = null;
      if (this.playerRig) this.playerRig.root.visible = true;
      return;
    }

    // Enter nearby vehicle
    if (this.mapResult) {
      for (const veh of this.mapResult.vehicles) {
        if (!veh.driverId && Math.hypot(veh.x - this.px, veh.z - this.pz) < 4.5) {
          this.drivenVehicle = veh;
          veh.driverId = 'player';
          this.isAds = false;
          if (this.playerRig) this.playerRig.root.visible = false;
          gameAudio.playPickup();
          return;
        }
      }
    }

    // Manual Loot pickup
    const nearest = this.findNearestLoot(3.8);
    if (nearest) {
      this.collectLoot(nearest, true);
    }
  }

  public switchSlot(slotIdx: 0 | 1 | 2) {
    if (this.activeSlot === slotIdx) return;
    this.activeSlot = slotIdx;
    this.isReloading = false;
    this.isAds = false;
    const wid = this.slots[slotIdx].weaponId;
    this.playerRig?.setWeapon(wid, wid ? getEquippedSkin(wid, this.equippedSkins) : undefined);
  }

  private ejectFromPlane() {
    if (this.matchPhase !== 'plane') return;
    this.matchPhase = 'parachute';
    this.pvy = -6;
    if (this.playerRig) {
      this.playerRig.parachute.visible = true;
    }
  }

  // =========================================================================
  // CORE LOOP & UPDATE
  // =========================================================================
  private startLoop() {
    const tick = () => {
      if (this.destroyed) return;
      const now = performance.now();
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number) {
    const nowSec = performance.now() * 0.001;
    this.skyUniforms.uTime.value = nowSec;
    this.skyDomeMesh.position.copy(this.camera.position);

    if (this.matchGroup.visible && this.mapResult) {
      if (this.mapResult.oceanMesh) {
        this.mapResult.oceanMesh.position.y = -0.34 + Math.sin(nowSec * 1.4) * 0.08;
      }
      for (let f = 0; f < this.mapResult.animatedFlags.length; f++) {
        const flag = this.mapResult.animatedFlags[f];
        flag.rotation.y = Math.sin(nowSec * 3.8 + f * 1.3) * 0.14;
        flag.rotation.z = Math.cos(nowSec * 5.1 + f) * 0.04;
      }
    }

    if (this.mode === 'lobby' || this.mode === 'scout') {
      if (this.mode === 'lobby') {
        if (this.lobbyCamLerpTimer > 0) {
          this.lobbyCamLerpTimer = Math.max(0, this.lobbyCamLerpTimer - dt);
          const alpha = 1 - Math.exp(-8 * dt);
          this.orbitControls.target.lerp(this.lobbyCamTargetGoal, alpha);
          this.camera.position.lerp(this.lobbyCamPosGoal, alpha);
        }
        if (this.lobbyHoloRing) {
          this.lobbyHoloRing.rotation.z = nowSec * 0.45;
        }
      }
      this.orbitControls.update();
      if (this.mode === 'lobby' && this.lobbyRig) {
        if (this.lobbyEmoteId && this.lobbyEmoteTimer > 0) {
          this.lobbyEmoteTimer -= dt;
          this.lobbyEmoteElapsed += dt;
          this.lobbyRig.setEmoteAnimation(this.lobbyEmoteId, this.lobbyEmoteElapsed);
          if (this.lobbyEmoteTimer <= 0) {
            this.lobbyEmoteId = null;
          }
        } else {
          this.lobbyRig.setCombatMotion({
            speedNorm: 0,
            sprint: false,
            crouch: false,
            dash: false,
            grounded: true,
            ads: false,
            reloadFrac: 0,
            walkPhase: 0,
            time: nowSec,
          });
        }
      }
      return;
    }
    if (this.mode !== 'match') return;

    this.survivalSec += dt;
    if (this.matchPhase !== 'ended' && this.survivalSec >= this.matchTimeLimitSec) {
      const allyAlive = (this.hp > 0 ? 1 : 0) + this.bots.filter((b) => b.alive && b.team === 'ally').length;
      const enemyAlive = this.bots.filter((b) => b.alive && b.team === 'enemy').length + Array.from(this.remoteHumans.values()).filter((r) => r.alive).length;
      this.endMatch(allyAlive >= enemyAlive && this.hp > 0);
      return;
    }

    if (this.hitMarkerTimer > 0) {
      this.hitMarkerTimer -= dt;
      if (this.hitMarkerTimer <= 0) this.hitMarker = 'none';
    }
    if (this.recentKillTimer > 0) {
      this.recentKillTimer -= dt;
      if (this.recentKillTimer <= 0) this.recentKillText = null;
    }
    this.recoilOffset = THREE.MathUtils.damp(this.recoilOffset, 0, 12, dt);
    this.playerFireKick = THREE.MathUtils.damp(this.playerFireKick, 0, 16, dt);
    this.playerHitFlinch = THREE.MathUtils.damp(this.playerHitFlinch, 0, 12, dt);
    this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 14, dt);
    if (this.playerMuzzleFlash > 0) {
      this.playerMuzzleFlash = Math.max(0, this.playerMuzzleFlash - dt);
    }
    const activeSlotWeapon = this.slots[this.activeSlot].weaponId;
    const flashNorm = this.playerMuzzleFlash > 0 ? this.playerMuzzleFlash / 0.075 : 0;
    const flashColor = activeSlotWeapon ? WEAPONS[activeSlotWeapon].accentHex : 0xfbbf24;
    this.playerRig?.setMuzzleFlash(flashNorm, flashColor);
    if (!this.isSoftwareGl && flashNorm > 0 && this.playerRig && !this.drivenVehicle) {
      this.playerRig.muzzlePoint.getWorldPosition(_vec3);
      this.muzzleLight.position.copy(_vec3);
      this.muzzleLight.color.setHex(flashColor);
      this.muzzleLight.intensity = flashNorm * 5.2;
    } else {
      this.muzzleLight.intensity = 0;
    }

    // Update floating damages
    this.floatingDamages = this.floatingDamages
      .map((d) => ({ ...d, y: d.y - 38 * dt, age: d.age + dt }))
      .filter((d) => d.age < 0.75);

    // Update fire blips
    this.fireBlips = this.fireBlips
      .map((b) => ({ ...b, ttl: b.ttl - dt }))
      .filter((b) => b.ttl > 0);

    // Update phase
    if (this.matchPhase === 'plane') {
      this.updatePlanePhase(dt);
    } else if (this.matchPhase === 'parachute') {
      this.updateParachutePhase(dt);
    } else if (this.matchPhase === 'combat') {
      this.updateCombatPhase(dt);
    }

    // Fast Gloo Wall pop-in scale animation (0.055s snap)
    for (const gw of this.activeGlooWalls) {
      if (gw.spawnAge < 0.06) {
        gw.spawnAge = Math.min(0.06, gw.spawnAge + dt);
        const t = gw.spawnAge / 0.06;
        gw.mesh.scale.set(0.85 + t * 0.15, 0.25 + t * 0.75, 0.85 + t * 0.15);
      }
    }

    // Update bots, remote humans, loot, tracers, grenades, explosions, particles, zone
    this.updateZone(dt);
    this.updateBots(dt);
    this.updateRemoteHumans(dt);
    this.updateLootVisuals(dt);
    this.updateTracers(dt);
    this.updateGrenades(dt);
    this.updateExplosions(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);

    // Throttled HUD update (~15 Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.066) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    // Throttled WebSocket sync (~15 Hz)
    this.netSyncAccum += dt;
    if (this.netSyncAccum >= 0.066 && this.matchPhase !== 'ended') {
      this.netSyncAccum = 0;
      const wid = this.slots[this.activeSlot].weaponId ?? 'deagle';
      this.callbacks.onSendWs?.({
        type: 'player_update',
        x: Number(this.px.toFixed(2)),
        y: Number(this.py.toFixed(2)),
        z: Number(this.pz.toFixed(2)),
        yaw: Number(this.pYaw.toFixed(3)),
        crouch: this.isCrouching,
        hp: Math.round(this.hp),
        alive: this.hp > 0,
        weaponId: wid,
        inVehicle: Boolean(this.drivenVehicle),
      });
    }
  }

  private updatePlanePhase(dt: number) {
    this.planeProgress += dt * 0.048;
    _vec3.lerpVectors(this.planeStart, this.planeEnd, Math.min(1, this.planeProgress));
    this.px = _vec3.x;
    this.py = _vec3.y;
    this.pz = _vec3.z;
    if (this.planeMesh) {
      this.planeMesh.position.copy(_vec3);
      this.planeMesh.lookAt(this.planeEnd);
      this.planeMesh.rotateZ(Math.sin(performance.now() * 0.0022) * 0.055);
      const props = this.planeMesh.userData.propellers as THREE.Object3D[] | undefined;
      if (props) {
        for (const prop of props) {
          prop.rotation.z += dt * 32;
        }
      }
    }
    if (this.playerRig) {
      this.playerRig.root.visible = false;
    }
    if (this.planeProgress >= 0.92) {
      this.ejectFromPlane();
    }
  }

  private updateParachutePhase(dt: number) {
    // Keep plane flying away
    if (this.planeMesh && this.planeProgress < 1.2) {
      this.planeProgress += dt * 0.05;
      _vec3.lerpVectors(this.planeStart, this.planeEnd, this.planeProgress);
      this.planeMesh.position.copy(_vec3);
      const props = this.planeMesh.userData.propellers as THREE.Object3D[] | undefined;
      if (props) {
        for (const prop of props) prop.rotation.z += dt * 32;
      }
    }

    const forwardInput = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0) - this.virtualMoveY;
    const strafeInput = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0) + this.virtualMoveX;

    const glideSpeed = 24;
    const sinY = Math.sin(this.pYaw);
    const cosY = Math.cos(this.pYaw);
    this.px += (sinY * forwardInput - cosY * strafeInput) * glideSpeed * dt;
    this.pz += (cosY * forwardInput + sinY * strafeInput) * glideSpeed * dt;

    [this.px, this.pz] = clampInsideIndia(
      THREE.MathUtils.clamp(this.px, -175, 175),
      THREE.MathUtils.clamp(this.pz, -175, 175),
    );

    const dropSpeed = this.keys['KeyW'] || this.virtualMoveY < -0.2 ? 20 : 14;
    this.py -= dropSpeed * dt;

    const floorY = surfaceHeightAt(this.px, this.pz, this.py, this.mapResult?.walkableSurfaces ?? []);
    if (this.py <= floorY) {
      this.py = floorY;
      this.grounded = true;
      this.matchPhase = 'combat';
      if (this.playerRig) {
        this.playerRig.root.visible = true;
        this.playerRig.parachute.visible = false;
      }
      if (this.planeMesh) {
        this.planeMesh.visible = false;
      }
    } else if (this.playerRig) {
      this.playerRig.root.visible = true;
      this.playerRig.root.position.set(this.px, this.py, this.pz);
      this.playerRig.root.rotation.y = this.pYaw;
      this.playerRig.setCombatMotion({
        speedNorm: 0,
        sprint: false,
        crouch: false,
        dash: false,
        grounded: false,
        ads: false,
        reloadFrac: 0,
        walkPhase: 0,
        time: performance.now() * 0.001,
        parachuteSway: performance.now() * 0.0022,
      });
    }
  }

  private updateCombatPhase(dt: number) {
    if (this.hp <= 0) return;

    // Cooldowns & timers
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

    // EP passive conversion to HP
    if (this.ep > 0 && this.hp < this.maxHp) {
      const conv = Math.min(this.ep, 2.5 * dt);
      this.ep -= conv;
      this.hp = Math.min(this.maxHp, this.hp + conv);
    }

    // Reloading
    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        const slot = this.slots[this.activeSlot];
        if (slot.weaponId) {
          const mag = WEAPONS[slot.weaponId].magSize;
          const needed = mag - slot.ammoInMag;
          const take = Math.min(needed, slot.reserveAmmo);
          slot.ammoInMag += take;
          slot.reserveAmmo -= take;
        }
      }
    }

    // Healing Medkit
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

    // Vehicle driving vs on-foot movement
    if (this.drivenVehicle) {
      this.updateVehicleDriving(dt);
    } else {
      this.updateOnFootMovement(dt);
    }

    // Auto-fire for hold-down trigger
    if (this.isFiringInput && !this.drivenVehicle) {
      this.tryFirePlayerWeapon();
    }

    // Auto-Loot nearby items (if enabled in settings)
    if (this.playerSettings.autoPickup) {
      const autoPick = this.findNearestLoot(2.1);
      if (autoPick) {
        this.collectLoot(autoPick, false);
      }
    }
  }

  private updateVehicleDriving(dt: number) {
    const veh = this.drivenVehicle!;
    const throttle = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0) - this.virtualMoveY;
    const steer = (this.keys['KeyA'] ? 1 : 0) - (this.keys['KeyD'] ? 1 : 0) - this.virtualMoveX;

    if (Math.abs(throttle) > 0.05) {
      veh.speed = THREE.MathUtils.clamp(veh.speed + throttle * 18 * dt, -8, veh.maxSpeed);
    } else {
      veh.speed = THREE.MathUtils.damp(veh.speed, 0, 3.2, dt);
    }

    if (Math.abs(veh.speed) > 0.4) {
      const turnDir = veh.speed >= 0 ? 1 : -1;
      veh.yaw += steer * 2.1 * turnDir * dt;
    }

    const nx = THREE.MathUtils.clamp(veh.x + Math.sin(veh.yaw) * veh.speed * dt, -184, 184);
    const nz = THREE.MathUtils.clamp(veh.z + Math.cos(veh.yaw) * veh.speed * dt, -184, 184);
    if (!this.collidesHorizontal(nx, veh.y, nz, 1.35)) {
      veh.x = nx;
      veh.z = nz;
    } else {
      veh.speed *= -0.25;
    }

    veh.y = surfaceHeightAt(veh.x, veh.z, veh.y, this.mapResult?.walkableSurfaces ?? []);
    veh.mesh.position.set(veh.x, veh.y, veh.z);
    veh.mesh.rotation.y = veh.yaw;
    veh.mesh.rotation.x = THREE.MathUtils.damp(veh.mesh.rotation.x, THREE.MathUtils.clamp(-throttle * 0.045, -0.06, 0.06), 10, dt);
    veh.mesh.rotation.z = THREE.MathUtils.damp(veh.mesh.rotation.z, steer * (Math.abs(veh.speed) / veh.maxSpeed) * 0.075, 10, dt);

    const wheels = veh.mesh.userData.wheels as THREE.Object3D[] | undefined;
    if (wheels && Math.abs(veh.speed) > 0.05) {
      for (const w of wheels) {
        w.rotation.x += veh.speed * dt * 2.3;
      }
    }

    this.px = veh.x;
    this.py = veh.y;
    this.pz = veh.z;

    // Ramming bots at speed
    if (Math.abs(veh.speed) > 9) {
      for (const bot of this.bots) {
        if (!bot.alive) continue;
        if (Math.hypot(bot.x - veh.x, bot.z - veh.z) < 2.2) {
          this.damageBot(bot, 95, false, veh.kind === 'tuktuk' ? 'Auto-Rickshaw' : 'Patrol Jeep');
        }
      }
    }
  }

  private updateOnFootMovement(dt: number) {
    // Arrow keys camera rotation fallback for laptop/trackpad players
    const keyTurn = (this.keys['ArrowRight'] ? 1 : 0) - (this.keys['ArrowLeft'] ? 1 : 0);
    const keyPitch = (this.keys['ArrowDown'] ? 1 : 0) - (this.keys['ArrowUp'] ? 1 : 0);
    if (keyTurn !== 0) this.pYaw -= keyTurn * 2.2 * this.mouseSensitivity * dt;
    if (keyPitch !== 0) {
      this.pPitch = THREE.MathUtils.clamp(this.pPitch + keyPitch * 1.3 * this.mouseSensitivity * dt, -0.55, 0.92);
    }

    const forwardInput = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0) - this.virtualMoveY;
    const strafeInput = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0) + this.virtualMoveX;
    this.isSprinting =
      (Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']) || (this.autoSprintEnabled && forwardInput > 0.55)) &&
      forwardInput > 0.2 &&
      !this.isAds &&
      !this.isCrouching;

    let moveSpeed = 7.4;
    if (this.isSprinting) moveSpeed = 10.6;
    if (this.isCrouching) moveSpeed = 4.6;
    if (this.isAds) moveSpeed = 4.8;
    if (this.skillActiveLeft > 0 && this.selectedChar.id === 'veer') moveSpeed *= 1.35;
    if (this.skillActiveLeft > 0 && this.selectedChar.id === 'zoya') moveSpeed *= 1.25;

    const sinY = Math.sin(this.pYaw);
    const cosY = Math.cos(this.pYaw);

    let dx = sinY * forwardInput - cosY * strafeInput;
    let dz = cosY * forwardInput + sinY * strafeInput;
    const mag = Math.hypot(dx, dz);
    if (mag > 1) {
      dx /= mag;
      dz /= mag;
    }

    if (mag > 0.35 && this.activeEmoteId) {
      this.activeEmoteId = null;
      this.activeEmoteTimer = 0;
    }

    if (mag > 0.1 && this.isHealing) {
      if (this.isSprinting) this.isHealing = false;
    }

    if (this.dashTimer > 0) {
      this.pvx = Math.sin(this.dashYaw) * 19.5;
      this.pvz = Math.cos(this.dashYaw) * 19.5;
    } else {
      this.pvx = dx * moveSpeed;
      this.pvz = dz * moveSpeed;
    }

    const nextX = THREE.MathUtils.clamp(this.px + this.pvx * dt, -175, 175);
    if (pointInIndia(nextX, this.pz) && !this.collidesHorizontal(nextX, this.py, this.pz, 0.42)) {
      this.px = nextX;
    }
    const nextZ = THREE.MathUtils.clamp(this.pz + this.pvz * dt, -175, 175);
    if (pointInIndia(this.px, nextZ) && !this.collidesHorizontal(this.px, this.py, nextZ, 0.42)) {
      this.pz = nextZ;
    }

    // Gravity & floor snapping
    this.pvy -= 24 * dt;
    this.py += this.pvy * dt;
    const floorY = surfaceHeightAt(this.px, this.pz, this.py, this.mapResult?.walkableSurfaces ?? []);
    if (this.py <= floorY) {
      this.py = floorY;
      this.pvy = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    // Expanded player 3D rig kinematics & emotes
    if (this.playerRig) {
      this.playerRig.root.position.set(this.px, this.py, this.pz);
      this.playerRig.root.rotation.y = this.pYaw;

      const speedNorm = Math.min(1, mag);
      this.playerStrafeTilt = THREE.MathUtils.damp(this.playerStrafeTilt, strafeInput, 10, dt);
      this.walkPhase += dt * (this.isSprinting ? 14 : 9.5) * Math.max(0.2, speedNorm);
      if (this.activeEmoteId && this.activeEmoteTimer > 0) {
        this.playerRig.setEmoteAnimation(this.activeEmoteId, this.activeEmoteElapsed);
      } else {
        const reloadFrac = this.isReloading && this.reloadDuration > 0
          ? 1 - this.reloadTimer / this.reloadDuration
          : 0;
        this.playerRig.setCombatMotion({
          speedNorm,
          sprint: this.isSprinting,
          crouch: this.isCrouching,
          dash: this.dashTimer > 0,
          grounded: this.grounded,
          ads: this.isAds,
          reloadFrac,
          walkPhase: this.walkPhase,
          time: performance.now() * 0.001,
          fireKick: this.playerFireKick,
          hitFlinch: this.playerHitFlinch,
          strafeTilt: this.playerStrafeTilt,
        });
      }
    }
  }

  private collidesHorizontal(x: number, y: number, z: number, radius: number): boolean {
    const allColliders = this.mapResult?.colliders ?? [];
    for (const c of allColliders) {
      if (!c.blocksMovement) continue;
      if (y + 0.35 >= c.maxY || y + 1.85 <= c.minY) continue;
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
        return true;
      }
    }
    for (const gw of this.activeGlooWalls) {
      const c = gw.collider;
      if (y + 0.35 >= c.maxY || y + 1.85 <= c.minY) continue;
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  private tryFirePlayerWeapon() {
    if (this.fireCooldown > 0 || this.isReloading) return;
    const slot = this.slots[this.activeSlot];
    if (!slot.weaponId) return;
    const spec = getEffectiveWeaponStats(slot.weaponId, this.equippedSkins);

    if (!spec.isMelee && slot.ammoInMag <= 0) {
      this.triggerReload();
      return;
    }

    if (!spec.isMelee) {
      slot.ammoInMag--;
    }
    this.activeEmoteId = null;
    this.activeEmoteTimer = 0;
    this.isHealing = false;
    this.fireCooldown = spec.fireRateMs / 1000;
    this.recoilOffset = Math.min(0.18, this.recoilOffset + spec.recoilKick);
    this.playerFireKick = 1.0;
    this.playerMuzzleFlash = 0.075;
    this.cameraShake = Math.min(0.18, this.cameraShake + (spec.isMelee ? 0.025 : 0.045));
    this.pPitch = THREE.MathUtils.clamp(this.pPitch - spec.recoilKick * 0.4, -0.55, 0.92);

    gameAudio.playGunshot(spec.id);
    this.fireBlips.push({ x: this.px, z: this.pz, ttl: 1.0 });

    // Camera center ray for aim target (with optional Free Fire Aim Assist)
    _rayOrigin.copy(this.camera.position);
    this.camera.getWorldDirection(_dir);
    if (this.playerSettings.aimAssist !== 'off' && !spec.isMelee) {
      const maxCone = this.playerSettings.aimAssist === 'full' ? 0.095 : 0.045;
      const pull = this.playerSettings.aimAssist === 'full' ? 0.68 : 0.38;
      let bestCos = Math.cos(maxCone);
      let assistTarget: THREE.Vector3 | null = null;
      for (const bot of this.bots) {
        if (!bot.alive || bot.team === 'ally') continue;
        const toBot = new THREE.Vector3(bot.x - _rayOrigin.x, bot.y + 1.32 - _rayOrigin.y, bot.z - _rayOrigin.z);
        const dist = toBot.length();
        if (dist > spec.range || dist < 1.5) continue;
        toBot.divideScalar(dist);
        const dot = _dir.dot(toBot);
        if (dot > bestCos) {
          bestCos = dot;
          assistTarget = toBot;
        }
      }
      if (assistTarget) {
        _dir.lerp(assistTarget, pull).normalize();
      }
    }

    // Determine muzzle origin
    const muzzleWorld = new THREE.Vector3(this.px, this.py + (this.isCrouching ? 1.1 : 1.45), this.pz);
    if (this.playerRig) {
      this.playerRig.muzzlePoint.getWorldPosition(muzzleWorld);
    }

    const zoyaSpreadBoost = this.skillActiveLeft > 0 && this.selectedChar.id === 'zoya' ? 0.45 : 1.0;
    for (let p = 0; p < spec.pellets; p++) {
      const spreadScale = (this.isAds ? spec.spread * 0.35 : spec.spread) * zoyaSpreadBoost;
      const aimDir = _dir.clone();
      aimDir.x += (Math.random() - 0.5) * spreadScale;
      aimDir.y += (Math.random() - 0.5) * spreadScale;
      aimDir.z += (Math.random() - 0.5) * spreadScale;
      aimDir.normalize();

      const hit = this.raycastBullet(_rayOrigin, aimDir, spec.range, 'player', 'ally');
      const endPoint = hit.point;
      this.spawnTracer(muzzleWorld, endPoint, spec.accentHex);

      this.callbacks.onSendWs?.({
        type: 'bullet_fired',
        from: [muzzleWorld.x, muzzleWorld.y, muzzleWorld.z],
        to: [endPoint.x, endPoint.y, endPoint.z],
      });

      if (hit.gloo) {
        this.damageGloo(hit.gloo, spec.damage);
        this.spawnImpactParticles(endPoint, 'spark', 4);
      } else if (hit.bot) {
        let dmgMult = this.skillActiveLeft > 0 && this.selectedChar.id === 'rana' ? 1.22 : 1.0;
        if (
          this.skillActiveLeft > 0 &&
          this.selectedChar.id === 'vikram' &&
          (spec.category === 'SMG' || spec.category === 'Shotgun' || spec.category === 'Melee')
        ) {
          dmgMult *= 1.28;
        }
        const rawDmg = Math.round(spec.damage * (hit.isHeadshot ? spec.headshotMult : 1) * dmgMult);
        this.damageBot(hit.bot, rawDmg, hit.isHeadshot, spec.name);
        this.spawnImpactParticles(endPoint, hit.isHeadshot ? 'headshot' : 'hit', hit.isHeadshot ? 8 : 5);
        this.showDamagePopup(endPoint, rawDmg, hit.isHeadshot);
        this.hitMarker = hit.isHeadshot ? 'headshot' : 'body';
        this.hitMarkerTimer = 0.2;
        gameAudio.playHit(hit.isHeadshot);
      } else {
        this.spawnImpactParticles(endPoint, 'dust', 3);
      }
    }

    if (!spec.isMelee && slot.ammoInMag === 0 && slot.reserveAmmo > 0) {
      this.triggerReload();
    }
  }

  private raycastBullet(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist: number,
    shooterId: string,
    shooterTeam: 'ally' | 'enemy' = 'enemy',
  ): {
    point: THREE.Vector3;
    bot?: BotActor;
    gloo?: ActiveGlooWall;
    isPlayerHit?: boolean;
    isHeadshot: boolean;
  } {
    let bestDist = maxDist;
    let hitBot: BotActor | undefined;
    let hitGloo: ActiveGlooWall | undefined;
    let isPlayerHit = false;
    let isHeadshot = false;

    // 1. Static map AABB colliders
    const colliders = this.mapResult?.colliders ?? [];
    for (const c of colliders) {
      if (!c.blocksBullets) continue;
      const t = this.rayIntersectAabb(origin, dir, c);
      if (t !== null && t < bestDist) {
        bestDist = t;
      }
    }

    // 2. Active Gloo Walls
    for (const gw of this.activeGlooWalls) {
      const t = this.rayIntersectAabb(origin, dir, gw.collider);
      if (t !== null && t < bestDist) {
        bestDist = t;
        hitGloo = gw;
        hitBot = undefined;
        isPlayerHit = false;
      }
    }

    // 3. Bots (Head sphere + Body capsule AABB; skip friendly fire on same team)
    for (const bot of this.bots) {
      if (!bot.alive || bot.id === shooterId || bot.team === shooterTeam) continue;
      const headCenter = _vec3B.set(bot.x, bot.y + 1.72, bot.z);
      const tHead = this.rayIntersectSphere(origin, dir, headCenter, 0.26);
      if (tHead !== null && tHead < bestDist) {
        bestDist = tHead;
        hitBot = bot;
        hitGloo = undefined;
        isHeadshot = true;
        continue;
      }
      const bodyBox: AabbCollider = {
        minX: bot.x - 0.36,
        maxX: bot.x + 0.36,
        minY: bot.y,
        maxY: bot.y + 1.55,
        minZ: bot.z - 0.36,
        maxZ: bot.z + 0.36,
        blocksBullets: true,
        blocksMovement: true,
      };
      const tBody = this.rayIntersectAabb(origin, dir, bodyBox);
      if (tBody !== null && tBody < bestDist) {
        bestDist = tBody;
        hitBot = bot;
        hitGloo = undefined;
        isHeadshot = false;
      }
    }

    // 4. Player hit check (only when enemy shoots)
    if (shooterId !== 'player' && shooterTeam !== 'ally' && this.hp > 0 && !this.drivenVehicle) {
      const playerHead = _vec3C.set(this.px, this.py + (this.isCrouching ? 1.35 : 1.72), this.pz);
      const tPHead = this.rayIntersectSphere(origin, dir, playerHead, 0.24);
      if (tPHead !== null && tPHead < bestDist) {
        bestDist = tPHead;
        isPlayerHit = true;
        hitBot = undefined;
        hitGloo = undefined;
        isHeadshot = true;
      } else {
        const pBox: AabbCollider = {
          minX: this.px - 0.35,
          maxX: this.px + 0.35,
          minY: this.py,
          maxY: this.py + (this.isCrouching ? 1.2 : 1.55),
          minZ: this.pz - 0.35,
          maxZ: this.pz + 0.35,
          blocksBullets: true,
          blocksMovement: true,
        };
        const tPBody = this.rayIntersectAabb(origin, dir, pBox);
        if (tPBody !== null && tPBody < bestDist) {
          bestDist = tPBody;
          isPlayerHit = true;
          hitBot = undefined;
          hitGloo = undefined;
          isHeadshot = false;
        }
      }
    }

    const point = origin.clone().addScaledVector(dir, bestDist);
    return { point, bot: hitBot, gloo: hitGloo, isPlayerHit, isHeadshot };
  }

  private rayIntersectAabb(origin: THREE.Vector3, dir: THREE.Vector3, box: AabbCollider): number | null {
    let tmin = -Infinity;
    let tmax = Infinity;

    const invX = dir.x !== 0 ? 1 / dir.x : 1e9;
    const t1 = (box.minX - origin.x) * invX;
    const t2 = (box.maxX - origin.x) * invX;
    tmin = Math.max(tmin, Math.min(t1, t2));
    tmax = Math.min(tmax, Math.max(t1, t2));

    const invY = dir.y !== 0 ? 1 / dir.y : 1e9;
    const t3 = (box.minY - origin.y) * invY;
    const t4 = (box.maxY - origin.y) * invY;
    tmin = Math.max(tmin, Math.min(t3, t4));
    tmax = Math.min(tmax, Math.max(t3, t4));

    const invZ = dir.z !== 0 ? 1 / dir.z : 1e9;
    const t5 = (box.minZ - origin.z) * invZ;
    const t6 = (box.maxZ - origin.z) * invZ;
    tmin = Math.max(tmin, Math.min(t5, t6));
    tmax = Math.min(tmax, Math.max(t5, t6));

    if (tmax < 0 || tmin > tmax) return null;
    return tmin >= 0 ? tmin : tmax;
  }

  private rayIntersectSphere(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    center: THREE.Vector3,
    radius: number,
  ): number | null {
    const ocx = origin.x - center.x;
    const ocy = origin.y - center.y;
    const ocz = origin.z - center.z;
    const b = ocx * dir.x + ocy * dir.y + ocz * dir.z;
    const c = ocx * ocx + ocy * ocy + ocz * ocz - radius * radius;
    const disc = b * b - c;
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc);
    return t >= 0 ? t : null;
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3, colorHex: number) {
    const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geo, mat);
    this.matchGroup.add(line);
    this.tracers.push({ line, life: 0.08 });
  }

  private spawnImpactParticles(
    pos: THREE.Vector3,
    kind: 'spark' | 'dust' | 'hit' | 'headshot' | 'explosion',
    count: number,
  ) {
    if (this.impactParticles.length > 90) return;
    const colorMap: Record<typeof kind, number> = {
      spark: 0x38bdf8,
      dust: 0xd6b484,
      hit: 0xf97316,
      headshot: 0xef4444,
      explosion: 0xfbbf24,
    };
    const isSmoke = kind === 'dust' || kind === 'explosion';
    const baseGeo = isSmoke ? _smokeGeo : _sparkGeo;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: kind === 'explosion' && i % 2 === 0 ? 0xf97316 : colorMap[kind],
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(baseGeo, mat);
      mesh.position.copy(pos);
      const speedScale = kind === 'explosion' ? 9.5 : 4.8;
      const vx = (Math.random() - 0.5) * speedScale;
      const vy = (Math.random() * 0.8 + 0.3) * speedScale * 0.7;
      const vz = (Math.random() - 0.5) * speedScale;
      const maxLife = kind === 'explosion' ? 0.52 : 0.3;
      this.matchGroup.add(mesh);
      this.impactParticles.push({
        mesh,
        vel: new THREE.Vector3(vx, vy, vz),
        life: maxLife,
        maxLife,
        gravity: isSmoke ? 3.5 : 14,
        grow: isSmoke,
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.impactParticles.length - 1; i >= 0; i--) {
      const pt = this.impactParticles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.matchGroup.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.impactParticles.splice(i, 1);
        continue;
      }
      pt.vel.y -= pt.gravity * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      const frac = 1 - pt.life / pt.maxLife;
      const mat = pt.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - frac);
      if (pt.grow) {
        pt.mesh.scale.setScalar(1 + frac * 2.2);
      } else {
        pt.mesh.scale.setScalar(1 - frac * 0.55);
      }
    }
  }

  private showDamagePopup(worldPos: THREE.Vector3, amount: number, headshot: boolean) {
    _vec3.copy(worldPos).project(this.camera);
    if (_vec3.z > 1) return;
    const sx = ((_vec3.x + 1) / 2) * this.container.clientWidth;
    const sy = ((-_vec3.y + 1) / 2) * this.container.clientHeight;
    this.floatingDamages.push({
      id: `dmg-${Date.now()}-${Math.random()}`,
      x: sx,
      y: sy,
      amount,
      headshot,
      age: 0,
    });
  }

  private spawnGlooAt(x: number, y: number, z: number, yaw: number, skinId = this.equippedGlooSkinId) {
    const glooSkin = getGlooSkin(skinId);
    const mesh = createGlooWallMesh(this.textures.glooHex, glooSkin);
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    mesh.scale.set(0.85, 0.25, 0.85);
    this.matchGroup.add(mesh);

    const maxHp = (this.selectedChar.id === 'meera' ? 630 : 450) + glooSkin.hpBonus;
    const halfX = Math.abs(Math.cos(yaw)) * 1.9 + Math.abs(Math.sin(yaw)) * 0.45;
    const halfZ = Math.abs(Math.sin(yaw)) * 1.9 + Math.abs(Math.cos(yaw)) * 0.45;

    this.activeGlooWalls.push({
      id: `gw-${Date.now()}-${Math.random()}`,
      mesh,
      hp: maxHp,
      maxHp,
      spawnAge: 0,
      collider: {
        minX: x - halfX,
        maxX: x + halfX,
        minY: y,
        maxY: y + 2.4,
        minZ: z - halfZ,
        maxZ: z + halfZ,
        blocksBullets: true,
        blocksMovement: true,
      },
    });
  }

  private damageGloo(gw: ActiveGlooWall, dmg: number) {
    gw.hp -= dmg;
    if (gw.hp <= 0) {
      this.matchGroup.remove(gw.mesh);
      this.activeGlooWalls = this.activeGlooWalls.filter((w) => w !== gw);
    }
  }

  private damageBot(bot: BotActor, amount: number, headshot: boolean, weaponName: string, killerName = this.playerName) {
    if (!bot.alive) return;
    bot.hp -= amount;
    bot.hitFlinch = 1.0;
    if (killerName === this.playerName) {
      this.damageDealt += amount;
    }

    // Tactical bot deploys a Gloo Wall when hit below 65 HP!
    if (bot.hp > 0 && bot.hp < 65 && !bot.hasDeployedGloo) {
      bot.hasDeployedGloo = true;
      const gx = bot.x + Math.sin(bot.yaw) * 2.1;
      const gz = bot.z + Math.cos(bot.yaw) * 2.1;
      const gy = surfaceHeightAt(gx, gz, bot.y, this.mapResult?.walkableSurfaces ?? []);
      this.spawnGlooAt(gx, gy, gz, bot.yaw, 'gloo-std');
    }

    if (bot.hp <= 0) {
      bot.hp = 0;
      bot.alive = false;
      bot.dyingTimer = 0.65;
      bot.rig.setMuzzleFlash(0);

      // Eliminated enemy drops Weapon + Gloo Wall Pack + Ballistic Armory!
      const dropWeapon = this.createLootMesh('weapon', bot.weaponId);
      dropWeapon.position.set(bot.x, bot.y + 0.35, bot.z);
      this.matchGroup.add(dropWeapon);
      this.lootPickups.push({
        id: `death-w-${bot.id}`,
        kind: 'weapon',
        weaponId: bot.weaponId,
        x: bot.x,
        y: bot.y,
        z: bot.z,
        mesh: dropWeapon,
        collected: false,
      });

      const gxDrop = bot.x + 0.85;
      const gzDrop = bot.z + 0.45;
      const dropGloo = this.createLootMesh('gloo');
      dropGloo.position.set(gxDrop, bot.y + 0.35, gzDrop);
      this.matchGroup.add(dropGloo);
      this.lootPickups.push({
        id: `death-g-${bot.id}`,
        kind: 'gloo',
        x: gxDrop,
        y: bot.y,
        z: gzDrop,
        mesh: dropGloo,
        collected: false,
      });

      const axDrop = bot.x - 0.85;
      const azDrop = bot.z - 0.45;
      const armorLv = Math.random() > 0.45 ? 3 : 2;
      const dropArmor = this.createLootMesh('armor', undefined, armorLv);
      dropArmor.position.set(axDrop, bot.y + 0.35, azDrop);
      this.matchGroup.add(dropArmor);
      this.lootPickups.push({
        id: `death-a-${bot.id}`,
        kind: 'armor',
        armorLevel: armorLv,
        x: axDrop,
        y: bot.y,
        z: azDrop,
        mesh: dropArmor,
        collected: false,
      });

      if (killerName === this.playerName) {
        this.kills++;
        if (headshot) this.headshots++;
        this.recentKillText = headshot
          ? `HEADSHOT · ${bot.name} (+${COINS_PER_KILL} COINS!)`
          : `ELIMINATED · ${bot.name} (+${COINS_PER_KILL} COINS)`;
        this.recentKillTimer = 2.4;
      }

      this.pushKillFeed(killerName, bot.name, weaponName, headshot, killerName === this.playerName);
      this.checkMatchVictory();
    }
  }

  private damagePlayer(amount: number, headshot: boolean, attackerName: string, weaponName: string) {
    if (this.hp <= 0 || this.matchPhase !== 'combat') return;

    let finalDmg = amount;
    if (headshot && this.helmetLevel > 0 && this.helmetHp > 0) {
      const armorDef = ARMOR_SETS.find((a) => a.level === this.helmetLevel);
      const pct = (armorDef?.headReductionPct ?? 35) / 100;
      const absorb = Math.min(this.helmetHp, amount * pct);
      this.helmetHp -= absorb;
      finalDmg -= absorb;
      if (this.helmetHp <= 0) {
        this.helmetLevel = 0;
        this.helmetHp = 0;
        this.helmetMaxHp = 0;
        this.playerRig?.setArmorVisual(this.vestLevel, this.helmetLevel);
      }
    } else if (!headshot && this.vestLevel > 0 && this.vestHp > 0) {
      const armorDef = ARMOR_SETS.find((a) => a.level === this.vestLevel);
      const pct = (armorDef?.bodyReductionPct ?? 30) / 100;
      const absorb = Math.min(this.vestHp, amount * pct);
      this.vestHp -= absorb;
      finalDmg -= absorb;
      if (this.vestHp <= 0) {
        this.vestLevel = 0;
        this.vestHp = 0;
        this.vestMaxHp = 0;
        this.playerRig?.setArmorVisual(this.vestLevel, this.helmetLevel);
      }
    }

    if (this.skillActiveLeft > 0 && this.selectedChar.id === 'kabir') {
      finalDmg *= 0.75;
    }
    this.playerHitFlinch = 1.0;
    this.cameraShake = Math.min(0.24, this.cameraShake + 0.085);
    this.hp = Math.max(0, this.hp - Math.round(finalDmg));
    if (this.hp <= 0) {
      this.eliminatedBy = attackerName;
      this.pushKillFeed(attackerName, this.playerName, weaponName, headshot, true);
      this.endMatch(false);
    }
  }

  private pushKillFeed(killer: string, victim: string, weapon: string, headshot: boolean, isPlayerInvolved: boolean) {
    this.killFeed = [
      {
        id: `kf-${Date.now()}-${Math.random()}`,
        killer,
        victim,
        weapon,
        headshot,
        isPlayerInvolved,
        time: Date.now(),
      },
      ...this.killFeed,
    ].slice(0, 5);
  }

  private checkMatchVictory() {
    const aliveEnemyBots = this.bots.filter((b) => b.alive && b.team === 'enemy').length;
    const aliveHumans = Array.from(this.remoteHumans.values()).filter((r) => r.alive).length;
    if (aliveEnemyBots + aliveHumans === 0 && this.hp > 0 && this.matchPhase !== 'ended') {
      this.endMatch(true);
    }
  }

  private endMatch(booyah: boolean) {
    this.matchPhase = 'ended';
    this.isFiringInput = false;
    this.isAds = false;
    this.exitPointerLock();

    const aliveEnemyBots = this.bots.filter((b) => b.alive && b.team === 'enemy').length;
    const aliveHumans = Array.from(this.remoteHumans.values()).filter((r) => r.alive).length;
    const rank = booyah ? 1 : aliveEnemyBots + aliveHumans + 1;

    if (booyah) {
      gameAudio.playBooyah();
    }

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

  private updateBots(dt: number) {
    const activeZones = this.gameMode === 'cs' ? CS_ZONE_PHASES : BR_ZONE_PHASES;
    const zoneDps = activeZones[Math.min(this.zonePhaseIdx, activeZones.length - 1)].dps;
    const nowSec = performance.now() * 0.001;

    for (const bot of this.bots) {
      if (!bot.alive) {
        if (bot.dyingTimer > 0) {
          bot.dyingTimer -= dt;
          const frac = 1 - Math.max(0, bot.dyingTimer) / 0.65;
          bot.rig.setCombatMotion({
            speedNorm: 0,
            sprint: false,
            crouch: false,
            dash: false,
            grounded: true,
            ads: false,
            reloadFrac: 0,
            walkPhase: bot.walkPhase,
            time: nowSec,
            dyingFrac: frac,
          });
          if (bot.dyingTimer <= 0) {
            this.matchGroup.remove(bot.rig.root);
          }
        }
        continue;
      }

      bot.fireKick = THREE.MathUtils.damp(bot.fireKick, 0, 15, dt);
      bot.hitFlinch = THREE.MathUtils.damp(bot.hitFlinch, 0, 12, dt);
      if (bot.muzzleFlash > 0) {
        bot.muzzleFlash = Math.max(0, bot.muzzleFlash - dt);
      }
      bot.rig.setMuzzleFlash(
        bot.muzzleFlash > 0 ? bot.muzzleFlash / 0.075 : 0,
        bot.team === 'ally' ? 0x10b981 : 0xfbbf24,
      );

      // Parachute descent phase for bots
      if (bot.parachuteTimer > 0) {
        bot.parachuteTimer -= dt;
        const floorY = groundHeightAt(bot.x, bot.z);
        if (bot.y > floorY) {
          bot.y = Math.max(floorY, bot.y - 12 * dt);
          bot.rig.root.position.set(bot.x, bot.y, bot.z);
          bot.rig.setCombatMotion({
            speedNorm: 0,
            sprint: false,
            crouch: false,
            dash: false,
            grounded: false,
            ads: false,
            reloadFrac: 0,
            walkPhase: bot.walkPhase,
            time: nowSec,
            parachuteSway: nowSec * 1.8 + bot.walkPhase,
          });
          if (bot.y <= floorY) {
            bot.rig.parachute.visible = false;
            bot.parachuteTimer = 0;
          }
          continue;
        }
      }
      bot.rig.parachute.visible = false;

      // Zone pull: if outside safe zone, move inward
      const distFromZone = Math.hypot(bot.x - this.zoneCenterX, bot.z - this.zoneCenterZ);
      if (distFromZone > this.zoneRadius) {
        bot.hp -= zoneDps * dt;
        if (bot.hp <= 0) {
          this.damageBot(bot, 999, false, 'Safe Zone', 'Blue Zone');
          continue;
        }
      }

      // Find nearest opposing target (Allies never target player or allies; Enemies target player or allies)
      let targetX = 0;
      let targetY = 0;
      let targetZ = 0;
      let targetDist = this.gameMode === 'cs' ? 95 : 68;
      let targetKind: 'none' | 'player' | 'bot' = 'none';
      let targetBot: BotActor | null = null;

      if (bot.team === 'enemy' && this.matchPhase === 'combat' && this.hp > 0) {
        const dp = Math.hypot(this.px - bot.x, this.pz - bot.z);
        if (dp < targetDist) {
          targetDist = dp;
          targetX = this.px;
          targetY = this.py + 1.3;
          targetZ = this.pz;
          targetKind = 'player';
        }
      }

      for (const other of this.bots) {
        if (!other.alive || other === bot || other.team === bot.team) continue;
        const db = Math.hypot(other.x - bot.x, other.z - bot.z);
        if (db < targetDist * 0.92) {
          targetDist = db;
          targetX = other.x;
          targetY = other.y + 1.3;
          targetZ = other.z;
          targetKind = 'bot';
          targetBot = other;
        }
      }

      bot.aiTimer -= dt;
      if (bot.aiTimer <= 0) {
        bot.aiTimer = 1.2 + Math.random() * 1.4;
        if (distFromZone > this.zoneRadius * 0.82) {
          bot.moveAngle = Math.atan2(this.zoneCenterX - bot.x, this.zoneCenterZ - bot.z);
        } else if (bot.team === 'ally' && this.matchPhase === 'combat') {
          const distToPlayer = Math.hypot(this.px - bot.x, this.pz - bot.z);
          if (distToPlayer > 18) {
            bot.moveAngle = Math.atan2(this.px - bot.x, this.pz - bot.z);
          } else if (targetKind === 'bot' && targetDist > 16) {
            bot.moveAngle = Math.atan2(targetX - bot.x, targetZ - bot.z);
          } else {
            bot.moveAngle += (Math.random() - 0.5) * 1.8;
          }
        } else if (this.gameMode === 'cs' && targetKind !== 'none' && targetDist > 15) {
          bot.moveAngle = Math.atan2(targetX - bot.x, targetZ - bot.z) + (Math.random() - 0.5) * 0.45;
        } else {
          bot.moveAngle += (Math.random() - 0.5) * 1.9;
        }
      }

      // Move bot smoothly around obstacles & through house doorways
      const speed = targetKind !== 'none' && targetDist < 18 ? 3.2 : 5.0;
      let moved = false;
      for (const offset of [0, 0.55, -0.55, 1.15, -1.15]) {
        const tryAng = bot.moveAngle + offset;
        const nx = THREE.MathUtils.clamp(bot.x + Math.sin(tryAng) * speed * dt, -182, 182);
        const nz = THREE.MathUtils.clamp(bot.z + Math.cos(tryAng) * speed * dt, -182, 182);
        if (pointInIndia(nx, nz) && !this.collidesHorizontal(nx, bot.y, nz, 0.4)) {
          bot.x = nx;
          bot.z = nz;
          bot.moveAngle = tryAng;
          moved = true;
          break;
        }
      }
      if (!moved) {
        bot.moveAngle += 1.65;
      }

      bot.y = surfaceHeightAt(bot.x, bot.z, bot.y, this.mapResult?.walkableSurfaces ?? []);
      bot.yaw = targetKind !== 'none'
        ? Math.atan2(targetX - bot.x, targetZ - bot.z)
        : bot.moveAngle;

      bot.rig.root.position.set(bot.x, bot.y, bot.z);
      bot.rig.root.rotation.y = bot.yaw;

      bot.walkPhase += dt * (moved ? (speed > 4.2 ? 11.5 : 8.2) : 1.5);
      bot.rig.setCombatMotion({
        speedNorm: moved ? 0.88 : 0,
        sprint: moved && speed > 4.2,
        crouch: false,
        dash: false,
        grounded: true,
        ads: targetKind !== 'none',
        reloadFrac: 0,
        walkPhase: bot.walkPhase,
        time: nowSec,
        fireKick: bot.fireKick,
        hitFlinch: bot.hitFlinch,
      });

      // Shoot at opposing target
      bot.fireCooldown -= dt;
      if (targetKind !== 'none' && bot.fireCooldown <= 0 && this.matchPhase === 'combat') {
        const spec = WEAPONS[bot.weaponId];
        bot.fireCooldown = (spec.fireRateMs / 1000) * (bot.team === 'ally' ? 2.4 + Math.random() * 1.6 : 2.6 + Math.random() * 2.2);
        bot.fireKick = 1.0;
        bot.muzzleFlash = 0.075;

        const muzzle = _vec3.set(bot.x, bot.y + 1.4, bot.z);
        bot.rig.muzzlePoint.getWorldPosition(muzzle);
        const dir = _dir.set(targetX - muzzle.x, targetY - muzzle.y, targetZ - muzzle.z).normalize();
        dir.x += (Math.random() - 0.5) * 0.14;
        dir.y += (Math.random() - 0.5) * 0.09;
        dir.z += (Math.random() - 0.5) * 0.14;
        dir.normalize();

        const hit = this.raycastBullet(muzzle, dir, Math.min(spec.range, 72), bot.id, bot.team);
        this.spawnTracer(muzzle, hit.point, bot.team === 'ally' ? 0x10b981 : 0xfbbf24);
        this.spawnImpactParticles(hit.point, hit.bot || hit.isPlayerHit ? 'hit' : hit.gloo ? 'spark' : 'dust', 3);
        this.fireBlips.push({ x: bot.x, z: bot.z, ttl: 0.7 });

        if (hit.gloo) {
          this.damageGloo(hit.gloo, spec.damage * 0.6);
        } else if (hit.isPlayerHit && bot.team === 'enemy') {
          this.damagePlayer(Math.round(spec.damage * 0.42), hit.isHeadshot, bot.name, spec.name);
        } else if (hit.bot && hit.bot.team !== bot.team) {
          this.damageBot(hit.bot, Math.round(spec.damage * 0.75), hit.isHeadshot, spec.name, bot.name);
        }
      }
    }
  }

  private updateRemoteHumans(dt: number) {
    const alpha = 1 - Math.exp(-12 * dt);
    const nowSec = performance.now() * 0.001;
    for (const actor of this.remoteHumans.values()) {
      if (!actor.alive) continue;
      const moveDist = Math.hypot(actor.targetX - actor.x, actor.targetZ - actor.z);
      actor.x = THREE.MathUtils.lerp(actor.x, actor.targetX, alpha);
      actor.y = THREE.MathUtils.lerp(actor.y, actor.targetY, alpha);
      actor.z = THREE.MathUtils.lerp(actor.z, actor.targetZ, alpha);
      actor.yaw = actor.targetYaw;
      actor.rig.root.position.set(actor.x, actor.y, actor.z);
      actor.rig.root.rotation.y = actor.yaw;
      const moving = moveDist > 0.05;
      actor.walkPhase += dt * (moving ? 10.5 : 1.5);
      actor.rig.setCombatMotion({
        speedNorm: moving ? 0.9 : 0,
        sprint: moveDist > 0.32,
        crouch: actor.crouch,
        dash: false,
        grounded: true,
        ads: false,
        reloadFrac: 0,
        walkPhase: actor.walkPhase,
        time: nowSec,
      });
    }
  }

  private findNearestLoot(maxDist: number): LootPickup | null {
    let best: LootPickup | null = null;
    let bestD = maxDist;
    for (const lp of this.lootPickups) {
      if (lp.collected) continue;
      const d = Math.hypot(lp.x - this.px, lp.z - this.pz) + Math.abs(lp.y - this.py) * 0.6;
      if (d < bestD) {
        bestD = d;
        best = lp;
      }
    }
    return best;
  }

  private collectLoot(lp: LootPickup, manual: boolean) {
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
      if (
        lp.armorLevel > this.vestLevel ||
        lp.armorLevel > this.helmetLevel ||
        this.vestHp < armorDef.vestHp * 0.65
      ) {
        this.vestLevel = Math.max(this.vestLevel, lp.armorLevel);
        const vestDef = ARMOR_SETS.find((a) => a.level === this.vestLevel) ?? armorDef;
        this.vestMaxHp = vestDef.vestHp;
        this.vestHp = vestDef.vestHp;

        this.helmetLevel = Math.max(this.helmetLevel, lp.armorLevel);
        const helmDef = ARMOR_SETS.find((a) => a.level === this.helmetLevel) ?? armorDef;
        this.helmetMaxHp = helmDef.helmetHp;
        this.helmetHp = helmDef.helmetHp;

        this.playerRig?.setArmorVisual(this.vestLevel, this.helmetLevel);
        lp.collected = true;
      } else {
        return;
      }
    } else if (lp.kind === 'weapon' && lp.weaponId) {
      const spec = getEffectiveWeaponStats(lp.weaponId, this.equippedSkins);
      const skinId = getEquippedSkin(lp.weaponId, this.equippedSkins).id;
      // Check if already carried -> add ammo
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
        const replaceSlot = this.activeSlot === 2 ? 0 : this.activeSlot;
        this.slots[replaceSlot] = { weaponId: lp.weaponId, ammoInMag: spec.magSize, reserveAmmo: spec.magSize * 3, skinId };
        this.switchSlot(replaceSlot as 0 | 1);
        lp.collected = true;
      } else {
        return;
      }
    }

    if (lp.collected) {
      this.matchGroup.remove(lp.mesh);
      gameAudio.playPickup();
    }
  }

  private updateLootVisuals(dt: number) {
    const nowSec = performance.now() * 0.001;
    for (let i = 0; i < this.lootPickups.length; i++) {
      const lp = this.lootPickups[i];
      if (!lp.collected) {
        lp.mesh.children[1].rotation.y += dt * 1.9;
        lp.mesh.position.y = lp.y + 0.35 + Math.sin(nowSec * 3.1 + i * 0.8) * 0.09;
      }
    }
  }

  private updateTracers(dt: number) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.matchGroup.remove(tr.line);
        tr.line.geometry.dispose();
        (tr.line.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      }
    }
  }

  private updateGrenades(dt: number) {
    for (let i = this.activeGrenades.length - 1; i >= 0; i--) {
      const gr = this.activeGrenades[i];
      gr.fuse -= dt;
      gr.vel.y -= 20 * dt;
      gr.pos.addScaledVector(gr.vel, dt);
      const floor = groundHeightAt(gr.pos.x, gr.pos.z) + 0.18;
      if (gr.pos.y <= floor) {
        gr.pos.y = floor;
        gr.vel.y = Math.abs(gr.vel.y) * 0.4;
        gr.vel.x *= 0.6;
        gr.vel.z *= 0.6;
      }
      gr.mesh.position.copy(gr.pos);

      if (gr.fuse <= 0) {
        this.explodeGrenade(gr);
        this.matchGroup.remove(gr.mesh);
        this.activeGrenades.splice(i, 1);
      }
    }
  }

  private explodeGrenade(gr: ActiveGrenade) {
    gameAudio.playExplosion();
    this.spawnImpactParticles(gr.pos, 'explosion', 12);
    this.cameraShake = Math.min(0.32, this.cameraShake + 0.2);
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.75 }),
    );
    sphere.position.copy(gr.pos);
    this.matchGroup.add(sphere);
    this.explosions.push({ mesh: sphere, life: 0.38, maxLife: 0.38 });

    const blastRadius = 10.5;
    for (const bot of this.bots) {
      if (!bot.alive || (gr.isPlayer && bot.team === 'ally')) continue;
      const d = Math.hypot(bot.x - gr.pos.x, bot.z - gr.pos.z);
      if (d < blastRadius) {
        const dmg = Math.round(145 * (1 - d / blastRadius));
        this.damageBot(bot, dmg, false, 'Frag Grenade', gr.ownerName);
        if (gr.isPlayer) this.showDamagePopup(new THREE.Vector3(bot.x, bot.y + 1.4, bot.z), dmg, false);
      }
    }
    const dp = Math.hypot(this.px - gr.pos.x, this.pz - gr.pos.z);
    if (dp < blastRadius && this.matchPhase === 'combat') {
      const dmg = Math.round(110 * (1 - dp / blastRadius));
      this.damagePlayer(dmg, false, gr.ownerName, 'Frag Grenade');
    }
  }

  private updateExplosions(dt: number) {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.life -= dt;
      const t = 1 - Math.max(0, ex.life / ex.maxLife);
      const sc = 1 + t * 8.5;
      ex.mesh.scale.setScalar(sc);
      (ex.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.75;
      if (ex.life <= 0) {
        this.matchGroup.remove(ex.mesh);
        ex.mesh.geometry.dispose();
        (ex.mesh.material as THREE.Material).dispose();
        this.explosions.splice(i, 1);
      }
    }
  }

  private updateZone(dt: number) {
    if (this.matchPhase !== 'combat') return;
    const activeZones = this.gameMode === 'cs' ? CS_ZONE_PHASES : BR_ZONE_PHASES;
    const phaseDef = activeZones[Math.min(this.zonePhaseIdx, activeZones.length - 1)];
    this.zoneTimer -= dt;

    if (!this.zoneShrinking && this.zoneTimer <= 0) {
      this.zoneShrinking = true;
      this.zoneTimer = phaseDef.shrinkSec;
      this.zoneStartX = this.zoneCenterX;
      this.zoneStartZ = this.zoneCenterZ;
      this.zoneStartRadius = this.zoneRadius;
    } else if (this.zoneShrinking) {
      const t = 1 - Math.max(0, this.zoneTimer) / phaseDef.shrinkSec;
      this.zoneCenterX = THREE.MathUtils.lerp(this.zoneStartX, this.nextZoneX, t);
      this.zoneCenterZ = THREE.MathUtils.lerp(this.zoneStartZ, this.nextZoneZ, t);
      this.zoneRadius = THREE.MathUtils.lerp(this.zoneStartRadius, this.nextZoneRadius, t);

      if (this.zoneTimer <= 0) {
        this.zoneShrinking = false;
        if (this.zonePhaseIdx < activeZones.length - 1) {
          this.zonePhaseIdx++;
          const nextDef = activeZones[this.zonePhaseIdx];
          this.zoneTimer = nextDef.waitSec;
          if (this.gameMode === 'cs') {
            this.nextZoneX = this.dropZone.x;
            this.nextZoneZ = this.dropZone.z;
          } else {
            this.nextZoneX = THREE.MathUtils.clamp(this.zoneCenterX + (Math.random() - 0.5) * 28, -90, 90);
            this.nextZoneZ = THREE.MathUtils.clamp(this.zoneCenterZ + (Math.random() - 0.5) * 28, -90, 90);
          }
          this.nextZoneRadius = nextDef.targetRadius;
        } else {
          this.zoneTimer = 99;
        }
      }
    }

    if (this.zoneWallMesh) {
      this.zoneWallMesh.position.set(this.zoneCenterX, 32, this.zoneCenterZ);
      this.zoneWallMesh.scale.set(this.zoneRadius, 1, this.zoneRadius);
      (this.zoneWallMesh.material as THREE.MeshBasicMaterial).opacity =
        0.18 + Math.sin(performance.now() * 0.0025) * 0.05;
    }

    // Apply Blue Zone tick damage to player
    const dist = Math.hypot(this.px - this.zoneCenterX, this.pz - this.zoneCenterZ);
    if (dist > this.zoneRadius) {
      this.zoneDamageAccum += phaseDef.dps * dt;
      if (this.zoneDamageAccum >= 1) {
        const whole = Math.floor(this.zoneDamageAccum);
        this.zoneDamageAccum -= whole;
        this.hp = Math.max(0, this.hp - whole);
        if (this.hp <= 0) {
          this.eliminatedBy = 'Blue Safe Zone';
          this.pushKillFeed('Blue Zone', this.playerName, 'Storm', false, true);
          this.endMatch(false);
        }
      }
    }
  }

  private updateCamera(dt: number) {
    const slot = this.slots[this.activeSlot];
    const spec = slot.weaponId ? WEAPONS[slot.weaponId] : WEAPONS.deagle;

    let targetFov = 62;
    if (this.matchPhase === 'plane') {
      targetFov = 74;
      _camDesired.set(this.px - 26, this.py + 46, this.pz - 28);
      this.camera.position.lerp(_camDesired, 1 - Math.exp(-5 * dt));
      this.camera.lookAt(this.px + 14, 2, this.pz + 14);
      this.camDampedInit = false;
    } else if (this.matchPhase === 'parachute') {
      targetFov = 66;
      const backX = -Math.sin(this.pYaw) * 6.5;
      const backZ = -Math.cos(this.pYaw) * 6.5;
      _camDesired.set(this.px + backX, this.py + 4.2, this.pz + backZ);
      this.camera.position.lerp(_camDesired, 1 - Math.exp(-10 * dt));
      this.camera.lookAt(this.px, this.py + 1.5, this.pz);
      this.camDampedInit = false;
    } else if (this.drivenVehicle) {
      targetFov = 68;
      const v = this.drivenVehicle;
      _camDesired.set(
        v.x - Math.sin(v.yaw) * 7.8,
        v.y + 3.6,
        v.z - Math.cos(v.yaw) * 7.8,
      );
      this.camera.position.lerp(_camDesired, 1 - Math.exp(-7 * dt));
      this.camera.lookAt(v.x, v.y + 1.3, v.z);
      this.camDampedInit = false;
    } else {
      const baseFov = this.playerSettings.fov || 64;
      targetFov = this.isAds ? spec.adsFov : this.dashTimer > 0 ? baseFov + 11 : this.isSprinting ? baseFov + 5 : baseFov;
      const camDist = this.isAds ? (spec.isSniperScope ? 0.2 : 1.75) : this.activeEmoteId ? 4.3 : 3.5;
      const shoulder = this.isAds && spec.isSniperScope ? 0 : 0.62;
      const eyeH = this.dashTimer > 0 ? 1.12 : this.isCrouching ? 1.25 : 1.65;

      const sinY = Math.sin(this.pYaw);
      const cosY = Math.cos(this.pYaw);
      const cosP = Math.cos(this.pPitch);
      const sinP = Math.sin(this.pPitch);

      const moveHoriz = Math.hypot(this.pvx, this.pvz);
      const moveRatio = this.grounded ? Math.min(1, moveHoriz / 8.5) : 0;
      const bobAmp = this.isAds ? 0.014 : this.isSprinting ? 0.055 : 0.03;
      const walkBobY = Math.sin(this.walkPhase * 2) * bobAmp * moveRatio;
      const walkBobX = Math.cos(this.walkPhase) * bobAmp * 0.55 * moveRatio;
      const shakeX = (Math.random() - 0.5) * this.cameraShake;
      const shakeY = (Math.random() - 0.5) * this.cameraShake;

      const camX = this.px - sinY * cosP * camDist - cosY * (shoulder + walkBobX) + shakeX;
      const camY = Math.max(groundHeightAt(this.px, this.pz) + 0.5, this.py + eyeH + sinP * camDist + walkBobY + shakeY);
      const camZ = this.pz - cosY * cosP * camDist + sinY * (shoulder + walkBobX);
      _camDesired.set(camX, camY, camZ);

      if (!this.camDampedInit || this.isAds) {
        this.camDampedPos.copy(_camDesired);
        this.camDampedInit = true;
      } else {
        const dampRate = 22;
        this.camDampedPos.x = THREE.MathUtils.damp(this.camDampedPos.x, _camDesired.x, dampRate, dt);
        this.camDampedPos.y = THREE.MathUtils.damp(this.camDampedPos.y, _camDesired.y, dampRate, dt);
        this.camDampedPos.z = THREE.MathUtils.damp(this.camDampedPos.z, _camDesired.z, dampRate, dt);
      }

      this.camera.position.copy(this.camDampedPos);
      _lookDesired.set(
        this.px + sinY * cosP * 28 - cosY * shoulder * 0.2 + shakeX * 0.4,
        this.py + eyeH - sinP * 28 + walkBobY * 0.4 + shakeY * 0.4,
        this.pz + cosY * cosP * 28 + sinY * shoulder * 0.2,
      );
      this.camera.lookAt(_lookDesired);
    }

    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
      this.camera.updateProjectionMatrix();
    }

    // Keep shadow frustum centered near player
    this.keyLight.position.set(this.px + 65, this.py + 100, this.pz + 50);
    this.keyLight.target.position.set(this.px, this.py, this.pz);
  }

  private emitHud() {
    const allyBots = this.bots.filter((b) => b.team === 'ally');
    const enemyBots = this.bots.filter((b) => b.team === 'enemy');
    const aliveBots = this.bots.filter((b) => b.alive).length;
    const aliveHumans = Array.from(this.remoteHumans.values()).filter((r) => r.alive).length;
    const aliveCount = (this.hp > 0 ? 1 : 0) + aliveBots + aliveHumans;

    const allyAliveCount = (this.hp > 0 ? 1 : 0) + allyBots.filter((b) => b.alive).length;
    const allyTotal = 1 + allyBots.length;
    const enemyAliveCount = enemyBots.filter((b) => b.alive).length + aliveHumans;
    const enemyTotal = enemyBots.length + this.remoteHumans.size;

    const squadMembers: SquadMemberHud[] = [
      {
        id: 'player',
        name: this.playerName,
        hp: Math.round(this.hp),
        maxHp: this.maxHp,
        alive: this.hp > 0,
        team: 'ally',
        isLocalPlayer: true,
      },
      ...allyBots.map((b) => ({
        id: b.id,
        name: b.name,
        hp: Math.round(Math.max(0, b.hp)),
        maxHp: b.maxHp,
        alive: b.alive,
        team: 'ally' as const,
      })),
    ];

    let interactPrompt: string | null = null;
    if (this.matchPhase === 'plane') {
      interactPrompt = `Eject over ${this.dropZone.name}`;
    } else if (this.matchPhase === 'combat') {
      if (this.drivenVehicle) {
        interactPrompt = `Exit ${this.drivenVehicle.kind === 'tuktuk' ? 'Auto-Rickshaw' : 'Patrol Jeep'}`;
      } else {
        if (this.mapResult) {
          for (const veh of this.mapResult.vehicles) {
            if (!veh.driverId && Math.hypot(veh.x - this.px, veh.z - this.pz) < 4.5) {
              interactPrompt = `Drive ${veh.kind === 'tuktuk' ? 'Auto-Rickshaw' : 'Patrol Jeep'}`;
              break;
            }
          }
        }
        if (!interactPrompt) {
          const lp = this.findNearestLoot(3.8);
          if (lp) {
            const label =
              lp.kind === 'weapon' && lp.weaponId
                ? WEAPONS[lp.weaponId].name
                : lp.kind === 'armor'
                  ? `Level ${lp.armorLevel} Armor`
                  : lp.kind === 'gloo'
                    ? 'Gloo Wall'
                    : lp.kind === 'medkit'
                      ? 'Medkit'
                      : 'Frag Grenade';
            interactPrompt = `Pick up ${label}`;
          }
        }
      }
    }

    const activeSpec = this.slots[this.activeSlot].weaponId
      ? WEAPONS[this.slots[this.activeSlot].weaponId!]
      : null;

    const minimapBlips: MinimapBlip[] = [];
    for (const fb of this.fireBlips) {
      minimapBlips.push({ x: fb.x, z: fb.z, kind: 'enemy_fire' });
    }
    if (this.mapResult) {
      for (const veh of this.mapResult.vehicles) {
        minimapBlips.push({ x: veh.x, z: veh.z, kind: 'vehicle' });
      }
    }
    for (const rh of this.remoteHumans.values()) {
      if (rh.alive) minimapBlips.push({ x: rh.x, z: rh.z, kind: 'human' });
    }

    const distFromZone = Math.hypot(this.px - this.zoneCenterX, this.pz - this.zoneCenterZ);

    let aimingAtEnemy = false;
    if (this.matchPhase === 'combat' && !this.drivenVehicle) {
      this.camera.getWorldDirection(_dir);
      const res = this.raycastBullet(this.camera.position, _dir, 140, 'player', 'ally');
      aimingAtEnemy = Boolean(res.bot && res.bot.team === 'enemy');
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
      allyAliveCount,
      allyTotal,
      enemyAliveCount,
      enemyTotal,
      squadMembers,
      kills: this.kills,
      coinsEarned: this.kills * COINS_PER_KILL,
      headshots: this.headshots,
      damageDealt: Math.round(this.damageDealt),
      survivalSec: Math.round(this.survivalSec),
      matchTimeLimitSec: this.matchTimeLimitSec,
      matchRemainingSec: Math.max(0, Math.ceil(this.matchTimeLimitSec - this.survivalSec)),
      slots: [
        { ...this.slots[0] },
        { ...this.slots[1] },
        { ...this.slots[2] },
      ],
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
      outsideZone: distFromZone > this.zoneRadius,
      playerX: this.px,
      playerZ: this.pz,
      playerYaw: this.pYaw,
      planeProgress: this.planeProgress,
      planeX: this.px,
      planeZ: this.pz,
      altitude: Math.max(0, Math.round(this.py - groundHeightAt(this.px, this.pz))),
      interactPrompt,
      hitMarker: this.hitMarker,
      aimingAtEnemy,
      recentKillText: this.recentKillText,
      crosshairSpread: (activeSpec?.spread ?? 0.02) + this.recoilOffset,
      killFeed: this.killFeed,
      floatingDamages: this.floatingDamages,
      minimapBlips,
      pointerLocked: this.pointerLocked,
      pingMs: this.pingMs,
      onlineHumans: this.remoteHumans.size + 1,
      booyah: this.matchPhase === 'ended' && this.hp > 0,
      rank: aliveCount,
      eliminatedBy: this.eliminatedBy,
    });
  }

  // =========================================================================
  // DOM & WINDOW EVENTS
  // =========================================================================
  private onResize = () => {
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.mode !== 'match') return;
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
    this.keys[e.code] = true;

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        this.triggerJump();
        break;
      case 'KeyC':
        this.triggerCrouch();
        break;
      case 'KeyR':
        this.triggerReload();
        break;
      case 'KeyG':
        this.triggerGloo();
        break;
      case 'KeyH':
        this.triggerMedkit();
        break;
      case 'KeyQ':
        this.triggerGrenade();
        break;
      case 'KeyE':
      case 'KeyV':
        this.triggerSkill();
        break;
      case 'KeyX':
        this.triggerDash();
        break;
      case 'KeyF':
        this.triggerInteract();
        break;
      case 'Digit1':
        this.switchSlot(0);
        break;
      case 'Digit2':
        this.switchSlot(1);
        break;
      case 'Digit3':
        this.switchSlot(2);
        break;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.mode !== 'match') return;
    if (this.pointerLocked) {
      this.addVirtualLook(e.movementX, e.movementY);
      return;
    }
    if (this.isDraggingLook) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.addVirtualLook(dx * 1.25, dy * 1.25);
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.mode !== 'match') return;
    if (e.target !== this.renderer.domElement) return;
    this.isDraggingLook = true;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    if (!this.touchControlsEnabled && !this.pointerLocked) {
      this.requestPointerLock();
    }
    if (e.button === 0) {
      this.triggerFire(true);
    } else if (e.button === 2) {
      this.triggerAds(true);
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    this.isDraggingLook = false;
    if (e.button === 0) {
      this.triggerFire(false);
    } else if (e.button === 2) {
      this.triggerAds(false);
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.mode === 'match') e.preventDefault();
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
  }

  public dispose() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);

    this.cleanupMatch(false);
    if (this.lobbyRig) this.lobbyRig.dispose();
    this.textures.dispose();
    this.envTexture?.dispose();
    this.orbitControls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
