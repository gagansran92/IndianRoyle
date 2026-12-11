import { latLngToXZ } from './indiaGeo';

export type GraphicsQuality = 'smooth' | 'standard' | 'ultra';

export type WeaponId =
  | 'ak47'
  | 'scar'
  | 'm4a1'
  | 'groza'
  | 'mp40'
  | 'ump'
  | 'p90'
  | 'm1887'
  | 'm1014'
  | 'awm'
  | 'kar98k'
  | 'woodpecker'
  | 'm249'
  | 'deagle'
  | 'pan';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  category: 'AR' | 'SMG' | 'Shotgun' | 'Sniper' | 'Pistol' | 'Melee';
  caliber: string;
  damage: number;
  headshotMult: number;
  fireRateMs: number;
  magSize: number;
  reloadSec: number;
  range: number;
  spread: number;
  recoilKick: number;
  pellets: number;
  adsFov: number;
  isSniperScope?: boolean;
  isMelee?: boolean;
  color: string;
  accentHex: number;
  imageUrl: string;
  attachments: string[];
  description: string;
}

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  ak47: {
    id: 'ak47',
    name: 'AK-47',
    category: 'AR',
    caliber: '7.62×39mm',
    damage: 36,
    headshotMult: 2.2,
    fireRateMs: 118,
    magSize: 30,
    reloadSec: 1.9,
    range: 170,
    spread: 0.022,
    recoilKick: 0.024,
    pellets: 1,
    adsFov: 44,
    color: '#d97706',
    accentHex: 0xb45309,
    imageUrl: '/src/assets/images/weapon_ak47_ar_1795082155978.jpg',
    attachments: ['Wood Handguard', '30-Rd Steel Mag', 'Compensator'],
    description: 'High-impact 7.62mm assault rifle built for mid-range domination.',
  },
  scar: {
    id: 'scar',
    name: 'SCAR-L',
    category: 'AR',
    caliber: '5.56×45mm NATO',
    damage: 31,
    headshotMult: 2.1,
    fireRateMs: 102,
    magSize: 30,
    reloadSec: 1.7,
    range: 165,
    spread: 0.014,
    recoilKick: 0.016,
    pellets: 1,
    adsFov: 42,
    color: '#eab308',
    accentHex: 0xd9a036,
    imageUrl: '/src/assets/images/weapon_scar_ar_1795082157364.jpg',
    attachments: ['Holographic Sight', 'Vertical Foregrip', 'Tactical Stock'],
    description: 'Balanced tactical carbine with tight recoil control.',
  },
  m4a1: {
    id: 'm4a1',
    name: 'M4A1',
    category: 'AR',
    caliber: '5.56×45mm',
    damage: 29,
    headshotMult: 2.15,
    fireRateMs: 96,
    magSize: 32,
    reloadSec: 1.6,
    range: 175,
    spread: 0.012,
    recoilKick: 0.014,
    pellets: 1,
    adsFov: 40,
    color: '#38bdf8',
    accentHex: 0x0284c7,
    imageUrl: '/src/assets/images/weapon_scar_ar_1795082157364.jpg',
    attachments: ['M4 Chip Upgrade', 'Red Dot Sight', 'Extended 32-Rd Mag'],
    description: 'Ultra-stable Indian squad workhorse with pinpoint long-range tracking.',
  },
  groza: {
    id: 'groza',
    name: 'GROZA',
    category: 'AR',
    caliber: '7.62×39mm Heavy',
    damage: 39,
    headshotMult: 2.25,
    fireRateMs: 94,
    magSize: 30,
    reloadSec: 1.75,
    range: 185,
    spread: 0.014,
    recoilKick: 0.018,
    pellets: 1,
    adsFov: 40,
    color: '#a855f7',
    accentHex: 0x9333ea,
    imageUrl: '/src/assets/images/weapon_ak47_ar_1795082155978.jpg',
    attachments: ['Bullpup Suppressor', 'Heavy Barrel', 'Airdrop Core'],
    description: 'Airdrop-tier bullpup rifle combining AK punch with laser stability.',
  },
  mp40: {
    id: 'mp40',
    name: 'MP40',
    category: 'SMG',
    caliber: '9×19mm Parabellum',
    damage: 24,
    headshotMult: 1.95,
    fireRateMs: 68,
    magSize: 24,
    reloadSec: 1.45,
    range: 95,
    spread: 0.028,
    recoilKick: 0.012,
    pellets: 1,
    adsFov: 48,
    color: '#06b6d4',
    accentHex: 0x0e7490,
    imageUrl: '/src/assets/images/weapon_mp40_smg_1795082157872.jpg',
    attachments: ['Folding Stock', 'High-ROF Bolt', 'Vertical Mag'],
    description: 'Blistering close-quarters submachine gun. Unlocks Predatory Cobra EVO at Level 60!',
  },
  ump: {
    id: 'ump',
    name: 'UMP',
    category: 'SMG',
    caliber: '.45 ACP',
    damage: 27,
    headshotMult: 2.05,
    fireRateMs: 82,
    magSize: 32,
    reloadSec: 1.5,
    range: 112,
    spread: 0.018,
    recoilKick: 0.013,
    pellets: 1,
    adsFov: 45,
    color: '#f97316',
    accentHex: 0xea580c,
    imageUrl: '/src/assets/images/weapon_mp40_smg_1795082157872.jpg',
    attachments: ['Armor-Pierce Barrel', '32-Rd Polymer Mag', 'Angled Grip'],
    description: 'High armor-penetration SMG favored in Indian ranked rush squads.',
  },
  p90: {
    id: 'p90',
    name: 'P90',
    category: 'SMG',
    caliber: '5.7×28mm',
    damage: 22,
    headshotMult: 1.9,
    fireRateMs: 64,
    magSize: 50,
    reloadSec: 1.8,
    range: 105,
    spread: 0.024,
    recoilKick: 0.01,
    pellets: 1,
    adsFov: 46,
    color: '#ec4899',
    accentHex: 0xdb2777,
    imageUrl: '/src/assets/images/weapon_mp40_smg_1795082157872.jpg',
    attachments: ['50-Rd Top Magazine', 'Laser Sight', 'Compact Bullpup'],
    description: '50-round rapid-fire sprayer built to shred gloo walls and full squads.',
  },
  m1887: {
    id: 'm1887',
    name: 'M1887',
    category: 'Shotgun',
    caliber: '12-Gauge Buckshot',
    damage: 22,
    headshotMult: 1.7,
    fireRateMs: 620,
    magSize: 2,
    reloadSec: 1.6,
    range: 42,
    spread: 0.075,
    recoilKick: 0.055,
    pellets: 7,
    adsFov: 52,
    color: '#ef4444',
    accentHex: 0x991b1b,
    imageUrl: '/src/assets/images/weapon_m1887_shotgun_1795082157850.jpg',
    attachments: ['Walnut Stock', 'Twin Choke Barrel', 'Heavy Lever'],
    description: 'Iconic double-barrel one-tap shotgun. Devastating at point-blank range.',
  },
  m1014: {
    id: 'm1014',
    name: 'M1014',
    category: 'Shotgun',
    caliber: '12-Gauge Auto',
    damage: 18,
    headshotMult: 1.65,
    fireRateMs: 360,
    magSize: 6,
    reloadSec: 2.1,
    range: 36,
    spread: 0.088,
    recoilKick: 0.042,
    pellets: 6,
    adsFov: 52,
    color: '#f43f5e',
    accentHex: 0xe11d48,
    imageUrl: '/src/assets/images/weapon_m1887_shotgun_1795082157850.jpg',
    attachments: ['6-Shell Tube', 'Extended Choke', 'Tactical Stock'],
    description: 'Semi-automatic 6-round combat shotgun for relentless close-range pushes.',
  },
  awm: {
    id: 'awm',
    name: 'AWM',
    category: 'Sniper',
    caliber: '.338 Lapua Magnum',
    damage: 118,
    headshotMult: 2.6,
    fireRateMs: 1150,
    magSize: 5,
    reloadSec: 2.4,
    range: 280,
    spread: 0.002,
    recoilKick: 0.07,
    pellets: 1,
    adsFov: 18,
    isSniperScope: true,
    color: '#10b981',
    accentHex: 0x047857,
    imageUrl: '/src/assets/images/weapon_awm_sniper_1795082158316.jpg',
    attachments: ['4x Optical Scope', 'Folded Bipod', 'Muzzle Brake'],
    description: 'Bolt-action 4x scoped precision sniper rifle. One-shot headshot lethal.',
  },
  kar98k: {
    id: 'kar98k',
    name: 'Kar98k',
    category: 'Sniper',
    caliber: '7.92×57mm',
    damage: 98,
    headshotMult: 2.5,
    fireRateMs: 980,
    magSize: 5,
    reloadSec: 2.1,
    range: 255,
    spread: 0.003,
    recoilKick: 0.055,
    pellets: 1,
    adsFov: 20,
    isSniperScope: true,
    color: '#84cc16',
    accentHex: 0x65a30d,
    imageUrl: '/src/assets/images/weapon_awm_sniper_1795082158316.jpg',
    attachments: ['Biometric Scope', 'Walnut Chassis', 'Silencer'],
    description: 'Fast-handling bolt-action marksman sniper with crisp quick-scope speed.',
  },
  woodpecker: {
    id: 'woodpecker',
    name: 'Woodpecker',
    category: 'AR',
    caliber: '5.56mm Marksman',
    damage: 54,
    headshotMult: 2.45,
    fireRateMs: 220,
    magSize: 12,
    reloadSec: 1.65,
    range: 215,
    spread: 0.006,
    recoilKick: 0.028,
    pellets: 1,
    adsFov: 34,
    color: '#fb923c',
    accentHex: 0xc2410c,
    imageUrl: '/src/assets/images/weapon_scar_ar_1795082157364.jpg',
    attachments: ['Precision Barrel', '2x Marksman Lens', 'Armor-Piercing Rounds'],
    description: 'High-damage semi-auto marksman rifle built for deadly one-tap headshots.',
  },
  m249: {
    id: 'm249',
    name: 'M249',
    category: 'AR',
    caliber: '5.56mm Belt-Fed',
    damage: 28,
    headshotMult: 1.95,
    fireRateMs: 78,
    magSize: 80,
    reloadSec: 2.9,
    range: 165,
    spread: 0.025,
    recoilKick: 0.015,
    pellets: 1,
    adsFov: 44,
    color: '#facc15',
    accentHex: 0xca8a04,
    imageUrl: '/src/assets/images/weapon_ak47_ar_1795082155978.jpg',
    attachments: ['80-Rd Drum Box', 'Heavy Bipod', 'Airdrop Belt'],
    description: '80-round light machine gun that melts gloo walls and enemy jeeps.',
  },
  deagle: {
    id: 'deagle',
    name: 'Desert Eagle',
    category: 'Pistol',
    caliber: '.50 Action Express',
    damage: 48,
    headshotMult: 2.25,
    fireRateMs: 320,
    magSize: 7,
    reloadSec: 1.3,
    range: 105,
    spread: 0.018,
    recoilKick: 0.032,
    pellets: 1,
    adsFov: 48,
    color: '#94a3b8',
    accentHex: 0xcbd5e1,
    imageUrl: '/src/assets/images/weapon_deagle_pistol_1795082157851.jpg',
    attachments: ['Brushed Steel Slide', 'Heavy Frame', '7-Rd Box Mag'],
    description: 'Heavy-caliber semi-auto sidearm with crisp one-tap headshot punch.',
  },
  pan: {
    id: 'pan',
    name: 'Tactical Pan',
    category: 'Melee',
    caliber: 'Cast-Iron Plate',
    damage: 65,
    headshotMult: 1.5,
    fireRateMs: 450,
    magSize: 1,
    reloadSec: 0,
    range: 3.4,
    spread: 0,
    recoilKick: 0,
    pellets: 1,
    adsFov: 58,
    isMelee: true,
    color: '#64748b',
    accentHex: 0x334155,
    imageUrl: '/src/assets/images/weapon_pan_melee_1795082178171.jpg',
    attachments: ['Paracord Grip', 'Bullet-Deflect Base'],
    description: 'Reliable cast-iron melee finisher & rear bullet shield.',
  },
};

export type SkinRarity = 'Standard' | 'Rare' | 'Epic' | 'Legendary' | 'EVO';

export interface GunSkinSpec {
  id: string;
  weaponId: WeaponId;
  name: string;
  rarity: SkinRarity;
  primaryColor: string;
  accentColor: string;
  primaryHex: number;
  accentHex: number;
  glowColor?: string;
  pattern: 'solid' | 'camo' | 'stripes' | 'flame' | 'cobra' | 'lightning' | 'royal';
  damageBonus?: number;
  fireRateBonusPct?: number;
  rangeBonus?: number;
  magBonus?: number;
  reloadReductionPct?: number;
  isEvo?: boolean;
  unlockLevel?: number;
  perks: string[];
}

export const GUN_SKINS: Record<WeaponId, GunSkinSpec[]> = {
  ak47: [
    {
      id: 'ak47-std',
      weaponId: 'ak47',
      name: 'Factory Walnut',
      rarity: 'Standard',
      primaryColor: '#475569',
      accentColor: '#9a3412',
      primaryHex: 0x475569,
      accentHex: 0x9a3412,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'ak47-draco',
      weaponId: 'ak47',
      name: 'Blue Flame Draco',
      rarity: 'Legendary',
      primaryColor: '#0f172a',
      accentColor: '#38bdf8',
      primaryHex: 0x0f172a,
      accentHex: 0x38bdf8,
      glowColor: '#38bdf8',
      pattern: 'flame',
      damageBonus: 4,
      fireRateBonusPct: 8,
      perks: ['+8% Rate of Fire', '+4 Damage', 'Azure Flame Tracer'],
    },
    {
      id: 'ak47-unicorn',
      weaponId: 'ak47',
      name: 'Flaming Red Fury',
      rarity: 'Epic',
      primaryColor: '#7f1d1d',
      accentColor: '#f59e0b',
      primaryHex: 0x7f1d1d,
      accentHex: 0xf59e0b,
      glowColor: '#f97316',
      pattern: 'flame',
      damageBonus: 5,
      magBonus: 4,
      perks: ['+5 Damage', '+4 Magazine'],
    },
  ],
  scar: [
    {
      id: 'scar-std',
      weaponId: 'scar',
      name: 'Desert Tan',
      rarity: 'Standard',
      primaryColor: '#a16207',
      accentColor: '#1e293b',
      primaryHex: 0xa16207,
      accentHex: 0x1e293b,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'scar-titan',
      weaponId: 'scar',
      name: 'Titan Striker',
      rarity: 'Legendary',
      primaryColor: '#1e293b',
      accentColor: '#eab308',
      primaryHex: 0x1e293b,
      accentHex: 0xeab308,
      glowColor: '#facc15',
      pattern: 'lightning',
      damageBonus: 3,
      fireRateBonusPct: 10,
      perks: ['+10% Rate of Fire', '+3 Damage'],
    },
    {
      id: 'scar-megalodon',
      weaponId: 'scar',
      name: 'Megalodon Alpha',
      rarity: 'Epic',
      primaryColor: '#450a0a',
      accentColor: '#ef4444',
      primaryHex: 0x450a0a,
      accentHex: 0xef4444,
      glowColor: '#ef4444',
      pattern: 'stripes',
      fireRateBonusPct: 8,
      rangeBonus: 18,
      perks: ['+8% Rate of Fire', '+18m Range'],
    },
  ],
  m4a1: [
    {
      id: 'm4a1-std',
      weaponId: 'm4a1',
      name: 'Tactical Slate',
      rarity: 'Standard',
      primaryColor: '#334155',
      accentColor: '#64748b',
      primaryHex: 0x334155,
      accentHex: 0x64748b,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'm4a1-genoss',
      weaponId: 'm4a1',
      name: 'Scorching Sands',
      rarity: 'Epic',
      primaryColor: '#78350f',
      accentColor: '#fbbf24',
      primaryHex: 0x78350f,
      accentHex: 0xfbbf24,
      glowColor: '#fbbf24',
      pattern: 'camo',
      fireRateBonusPct: 9,
      rangeBonus: 15,
      perks: ['+9% Rate of Fire', '+15m Range'],
    },
    {
      id: 'm4a1-bharat',
      weaponId: 'm4a1',
      name: 'Tiranga Vanguard',
      rarity: 'Legendary',
      primaryColor: '#14532d',
      accentColor: '#f97316',
      primaryHex: 0x14532d,
      accentHex: 0xf97316,
      glowColor: '#f97316',
      pattern: 'royal',
      damageBonus: 4,
      reloadReductionPct: 12,
      perks: ['+4 Damage', '-12% Reload Time'],
    },
  ],
  groza: [
    {
      id: 'groza-std',
      weaponId: 'groza',
      name: 'Spec-Ops Carbon',
      rarity: 'Standard',
      primaryColor: '#1f2937',
      accentColor: '#4b5563',
      primaryHex: 0x1f2937,
      accentHex: 0x4b5563,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'groza-opera',
      weaponId: 'groza',
      name: 'Great Plunder',
      rarity: 'Legendary',
      primaryColor: '#3b0764',
      accentColor: '#c084fc',
      primaryHex: 0x3b0764,
      accentHex: 0xc084fc,
      glowColor: '#a855f7',
      pattern: 'royal',
      damageBonus: 5,
      rangeBonus: 20,
      perks: ['+5 Damage', '+20m Range'],
    },
  ],
  mp40: [
    {
      id: 'mp40-std',
      weaponId: 'mp40',
      name: 'Steel Submachine',
      rarity: 'Standard',
      primaryColor: '#1e293b',
      accentColor: '#0ea5e9',
      primaryHex: 0x1e293b,
      accentHex: 0x0ea5e9,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'mp40-spade',
      weaponId: 'mp40',
      name: 'Flashing Spade',
      rarity: 'Epic',
      primaryColor: '#0f172a',
      accentColor: '#f59e0b',
      primaryHex: 0x0f172a,
      accentHex: 0xf59e0b,
      glowColor: '#f59e0b',
      pattern: 'stripes',
      damageBonus: 2,
      fireRateBonusPct: 6,
      perks: ['+2 Damage', '+6% Rate of Fire'],
    },
    {
      id: 'mp40-mech',
      weaponId: 'mp40',
      name: 'Mechanical Pup',
      rarity: 'Rare',
      primaryColor: '#083344',
      accentColor: '#22d3ee',
      primaryHex: 0x083344,
      accentHex: 0x22d3ee,
      glowColor: '#22d3ee',
      pattern: 'camo',
      magBonus: 6,
      reloadReductionPct: 10,
      perks: ['+6 Magazine', '-10% Reload Time'],
    },
    {
      id: 'mp40-evo-cobra',
      weaponId: 'mp40',
      name: 'Predatory Cobra (EVO LV.7)',
      rarity: 'EVO',
      primaryColor: '#450a0a',
      accentColor: '#fbbf24',
      primaryHex: 0x7f1d1d,
      accentHex: 0xfbbf24,
      glowColor: '#ef4444',
      pattern: 'cobra',
      damageBonus: 5,
      fireRateBonusPct: 16,
      magBonus: 8,
      reloadReductionPct: 18,
      isEvo: true,
      unlockLevel: 60,
      perks: ['LVL 60 EVO MILESTONE', '+16% Rate of Fire', '+5 Damage', '+8 Mag', 'Crimson Cobra Aura'],
    },
  ],
  ump: [
    {
      id: 'ump-std',
      weaponId: 'ump',
      name: 'Tactical Polymer',
      rarity: 'Standard',
      primaryColor: '#334155',
      accentColor: '#f97316',
      primaryHex: 0x334155,
      accentHex: 0xf97316,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'ump-booyah',
      weaponId: 'ump',
      name: 'Booyah Day Flame',
      rarity: 'Legendary',
      primaryColor: '#18181b',
      accentColor: '#facc15',
      primaryHex: 0x18181b,
      accentHex: 0xfacc15,
      glowColor: '#fbbf24',
      pattern: 'flame',
      damageBonus: 4,
      fireRateBonusPct: 9,
      perks: ['+4 Damage', '+9% Rate of Fire'],
    },
    {
      id: 'ump-cataclysm',
      weaponId: 'ump',
      name: 'Art of War',
      rarity: 'Epic',
      primaryColor: '#7c2d12',
      accentColor: '#fb923c',
      primaryHex: 0x7c2d12,
      accentHex: 0xfb923c,
      glowColor: '#f97316',
      pattern: 'stripes',
      fireRateBonusPct: 11,
      perks: ['+11% Rate of Fire', '+12m Range'],
      rangeBonus: 12,
    },
  ],
  p90: [
    {
      id: 'p90-std',
      weaponId: 'p90',
      name: 'Standard Bullpup',
      rarity: 'Standard',
      primaryColor: '#1f2937',
      accentColor: '#64748b',
      primaryHex: 0x1f2937,
      accentHex: 0x64748b,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'p90-make-it-rain',
      weaponId: 'p90',
      name: 'Tune Blaster Neon',
      rarity: 'Epic',
      primaryColor: '#500724',
      accentColor: '#f472b6',
      primaryHex: 0x500724,
      accentHex: 0xf472b6,
      glowColor: '#ec4899',
      pattern: 'lightning',
      fireRateBonusPct: 10,
      magBonus: 10,
      perks: ['+10% Rate of Fire', '+10 Magazine'],
    },
  ],
  m1887: [
    {
      id: 'm1887-std',
      weaponId: 'm1887',
      name: 'Walnut Double-Barrel',
      rarity: 'Standard',
      primaryColor: '#78350f',
      accentColor: '#475569',
      primaryHex: 0x78350f,
      accentHex: 0x475569,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'm1887-parrot',
      weaponId: 'm1887',
      name: 'Tropical Parrot',
      rarity: 'Legendary',
      primaryColor: '#065f46',
      accentColor: '#fbbf24',
      primaryHex: 0x065f46,
      accentHex: 0xfbbf24,
      glowColor: '#10b981',
      pattern: 'royal',
      damageBonus: 3,
      reloadReductionPct: 15,
      perks: ['+3 Damage/Pellet', '-15% Reload Speed'],
    },
    {
      id: 'm1887-onepunch',
      weaponId: 'm1887',
      name: 'Crimson Knockdown',
      rarity: 'Legendary',
      primaryColor: '#991b1b',
      accentColor: '#fde047',
      primaryHex: 0x991b1b,
      accentHex: 0xfde047,
      glowColor: '#ef4444',
      pattern: 'flame',
      damageBonus: 4,
      rangeBonus: 6,
      perks: ['+4 Damage/Pellet', '+6m Range'],
    },
  ],
  m1014: [
    {
      id: 'm1014-std',
      weaponId: 'm1014',
      name: 'Combat Alloy',
      rarity: 'Standard',
      primaryColor: '#1e293b',
      accentColor: '#94a3b8',
      primaryHex: 0x1e293b,
      accentHex: 0x94a3b8,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'm1014-scorpio',
      weaponId: 'm1014',
      name: 'Green Flame Scorpio',
      rarity: 'Legendary',
      primaryColor: '#052e16',
      accentColor: '#4ade80',
      primaryHex: 0x052e16,
      accentHex: 0x4ade80,
      glowColor: '#22c55e',
      pattern: 'flame',
      damageBonus: 3,
      fireRateBonusPct: 12,
      perks: ['+12% Rate of Fire', '+3 Damage/Pellet'],
    },
  ],
  awm: [
    {
      id: 'awm-std',
      weaponId: 'awm',
      name: 'Olive Military',
      rarity: 'Standard',
      primaryColor: '#365314',
      accentColor: '#1e293b',
      primaryHex: 0x365314,
      accentHex: 0x1e293b,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'awm-duke',
      weaponId: 'awm',
      name: 'Duke Swallowtail',
      rarity: 'Legendary',
      primaryColor: '#1e1b4b',
      accentColor: '#f59e0b',
      primaryHex: 0x1e1b4b,
      accentHex: 0xf59e0b,
      glowColor: '#fbbf24',
      pattern: 'royal',
      damageBonus: 12,
      fireRateBonusPct: 10,
      perks: ['+12 Damage', '+10% Bolt Speed'],
    },
    {
      id: 'awm-cheetah',
      weaponId: 'awm',
      name: 'Tinted Glacier',
      rarity: 'Epic',
      primaryColor: '#0c4a6e',
      accentColor: '#e0f2fe',
      primaryHex: 0x0c4a6e,
      accentHex: 0xe0f2fe,
      glowColor: '#38bdf8',
      pattern: 'camo',
      reloadReductionPct: 16,
      magBonus: 2,
      perks: ['-16% Reload Time', '+2 Magazine'],
    },
  ],
  kar98k: [
    {
      id: 'kar98k-std',
      weaponId: 'kar98k',
      name: 'Heritage Timber',
      rarity: 'Standard',
      primaryColor: '#78350f',
      accentColor: '#334155',
      primaryHex: 0x78350f,
      accentHex: 0x334155,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'kar98k-gold',
      weaponId: 'kar98k',
      name: 'Maharaja Gold',
      rarity: 'Epic',
      primaryColor: '#713f12',
      accentColor: '#fde047',
      primaryHex: 0x713f12,
      accentHex: 0xfde047,
      glowColor: '#facc15',
      pattern: 'royal',
      damageBonus: 10,
      rangeBonus: 25,
      perks: ['+10 Damage', '+25m Range'],
    },
  ],
  woodpecker: [
    {
      id: 'woodpecker-std',
      weaponId: 'woodpecker',
      name: 'Precision Birch',
      rarity: 'Standard',
      primaryColor: '#9a3412',
      accentColor: '#1e293b',
      primaryHex: 0x9a3412,
      accentHex: 0x1e293b,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'woodpecker-deity',
      weaponId: 'woodpecker',
      name: 'Deity Warlord',
      rarity: 'Legendary',
      primaryColor: '#4c1d95',
      accentColor: '#f59e0b',
      primaryHex: 0x4c1d95,
      accentHex: 0xf59e0b,
      glowColor: '#c084fc',
      pattern: 'royal',
      damageBonus: 6,
      fireRateBonusPct: 9,
      perks: ['+6 Damage', '+9% Fire Rate'],
    },
  ],
  m249: [
    {
      id: 'm249-std',
      weaponId: 'm249',
      name: 'Army Olive',
      rarity: 'Standard',
      primaryColor: '#3f6212',
      accentColor: '#1f2937',
      primaryHex: 0x3f6212,
      accentHex: 0x1f2937,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'm249-inferno',
      weaponId: 'm249',
      name: 'Bazaar Inferno',
      rarity: 'Epic',
      primaryColor: '#7f1d1d',
      accentColor: '#fbbf24',
      primaryHex: 0x7f1d1d,
      accentHex: 0xfbbf24,
      glowColor: '#f97316',
      pattern: 'flame',
      damageBonus: 4,
      magBonus: 20,
      perks: ['+4 Damage', '+20 Belt Capacity'],
    },
  ],
  deagle: [
    {
      id: 'deagle-std',
      weaponId: 'deagle',
      name: 'Brushed Chrome',
      rarity: 'Standard',
      primaryColor: '#94a3b8',
      accentColor: '#1e293b',
      primaryHex: 0x94a3b8,
      accentHex: 0x1e293b,
      pattern: 'solid',
      perks: ['Base Ballistics'],
    },
    {
      id: 'deagle-golden',
      weaponId: 'deagle',
      name: 'Golden Eagle',
      rarity: 'Legendary',
      primaryColor: '#ca8a04',
      accentColor: '#fef08a',
      primaryHex: 0xca8a04,
      accentHex: 0xfef08a,
      glowColor: '#fde047',
      pattern: 'royal',
      damageBonus: 6,
      rangeBonus: 15,
      perks: ['+6 Damage', '+15m Range'],
    },
  ],
  pan: [
    {
      id: 'pan-std',
      weaponId: 'pan',
      name: 'Cast Iron',
      rarity: 'Standard',
      primaryColor: '#334155',
      accentColor: '#78350f',
      primaryHex: 0x334155,
      accentHex: 0x78350f,
      pattern: 'solid',
      perks: ['Rear Bullet Deflect'],
    },
    {
      id: 'pan-watermelon',
      weaponId: 'pan',
      name: 'Bharat Championship Gold',
      rarity: 'Epic',
      primaryColor: '#ca8a04',
      accentColor: '#fbbf24',
      primaryHex: 0xca8a04,
      accentHex: 0xfbbf24,
      glowColor: '#facc15',
      pattern: 'royal',
      damageBonus: 15,
      perks: ['+15 Melee Damage', 'Golden Finish'],
    },
  ],
};

export type EquippedSkinsMap = Partial<Record<WeaponId, string>>;

export function getEquippedSkin(weaponId: WeaponId, equippedSkins?: EquippedSkinsMap): GunSkinSpec {
  const list = GUN_SKINS[weaponId];
  const chosenId = equippedSkins?.[weaponId];
  return list.find((s) => s.id === chosenId) ?? list[0];
}

export function getEffectiveWeaponStats(weaponId: WeaponId, equippedSkins?: EquippedSkinsMap): WeaponSpec {
  const base = WEAPONS[weaponId];
  const skin = getEquippedSkin(weaponId, equippedSkins);
  return {
    ...base,
    damage: base.damage + (skin.damageBonus ?? 0),
    fireRateMs: skin.fireRateBonusPct
      ? Math.max(45, Math.round(base.fireRateMs * (1 - skin.fireRateBonusPct / 100)))
      : base.fireRateMs,
    range: base.range + (skin.rangeBonus ?? 0),
    magSize: base.magSize + (skin.magBonus ?? 0),
    reloadSec: skin.reloadReductionPct
      ? Math.max(0.5, Number((base.reloadSec * (1 - skin.reloadReductionPct / 100)).toFixed(2)))
      : base.reloadSec,
    accentHex: skin.accentHex,
    color: skin.accentColor,
  };
}

export interface PlayerSettings {
  generalSensitivity: number;
  redDotSensitivity: number;
  adsSensitivity: number;
  sniperSensitivity: number;
  invertY: boolean;
  aimAssist: 'off' | 'precision' | 'full';
  autoSprint: boolean;
  autoPickup: boolean;
  leftFireButton: 'always' | 'scope' | 'off';
  scopeMode: 'toggle' | 'hold';
  quality: GraphicsQuality;
  renderScale: number;
  fov: number;
  shadows: boolean;
  damageNumbers: 'classic' | 'large' | 'off';
  crosshairStyle: 'classic' | 'dot' | 'tactical' | 'circle';
  crosshairColor: '#ffffff' | '#fbbf24' | '#22c55e' | '#38bdf8' | '#ef4444';
  hudScale: number;
  hudOpacity: number;
  sfxVolume: number;
  muted: boolean;
  touchMode: boolean;
}

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  generalSensitivity: 1.0,
  redDotSensitivity: 1.0,
  adsSensitivity: 0.85,
  sniperSensitivity: 0.65,
  invertY: false,
  aimAssist: 'precision',
  autoSprint: false,
  autoPickup: true,
  leftFireButton: 'always',
  scopeMode: 'toggle',
  quality: 'standard',
  renderScale: 1.0,
  fov: 64,
  shadows: true,
  damageNumbers: 'classic',
  crosshairStyle: 'classic',
  crosshairColor: '#ffffff',
  hudScale: 1.0,
  hudOpacity: 0.92,
  sfxVolume: 0.85,
  muted: false,
  touchMode: false,
};

export const LEVEL_60_EVO_SKIN_ID = 'mp40-evo-cobra';
export const LEVEL_FOR_EVO_MP40 = 60;
export const LEVEL_FOR_LAUGH_EMOTE = 50;
export const COINS_PER_KILL = 40;

export type GlooSkinPattern =
  | 'hex'
  | 'tiger'
  | 'tricolor'
  | 'holi'
  | 'sandstone'
  | 'ice'
  | 'lightning'
  | 'peacock'
  | 'obsidian'
  | 'flame'
  | 'cyber'
  | 'cobra';

export interface GlooSkinSpec {
  id: string;
  name: string;
  rarity: SkinRarity;
  priceCoins: number;
  primaryColor: string;
  accentColor: string;
  glowColor: string;
  primaryHex: number;
  accentHex: number;
  emissiveHex: number;
  pattern: GlooSkinPattern;
  hpBonus: number;
  description: string;
}

export const GLOO_SKINS: GlooSkinSpec[] = [
  {
    id: 'gloo-std',
    name: 'Cryo Hex Standard',
    rarity: 'Standard',
    priceCoins: 0,
    primaryColor: '#38bdf8',
    accentColor: '#e0f2fe',
    glowColor: '#7dd3fc',
    primaryHex: 0x7dd3fc,
    accentHex: 0xe0f2fe,
    emissiveHex: 0x0284c7,
    pattern: 'hex',
    hpBonus: 0,
    description: 'Standard-issue holographic blue cryo barrier.',
  },
  {
    id: 'gloo-tiger',
    name: 'Saffron Bagh Shield',
    rarity: 'Rare',
    priceCoins: 400,
    primaryColor: '#ea580c',
    accentColor: '#1e293b',
    glowColor: '#fb923c',
    primaryHex: 0xea580c,
    accentHex: 0x1e293b,
    emissiveHex: 0x9a3412,
    pattern: 'tiger',
    hpBonus: 20,
    description: 'Bengal tiger stripe tactical shield infused with saffron alloy.',
  },
  {
    id: 'gloo-tricolor',
    name: 'Tiranga Bharat Wall',
    rarity: 'Rare',
    priceCoins: 700,
    primaryColor: '#16a34a',
    accentColor: '#f97316',
    glowColor: '#ffffff',
    primaryHex: 0xf8fafc,
    accentHex: 0xf97316,
    emissiveHex: 0x15803d,
    pattern: 'tricolor',
    hpBonus: 30,
    description: 'Patriotic Saffron, White & Ashoka Green reinforced defense barrier.',
  },
  {
    id: 'gloo-holi',
    name: 'Holi Gulal Neon',
    rarity: 'Rare',
    priceCoins: 1000,
    primaryColor: '#db2777',
    accentColor: '#facc15',
    glowColor: '#f472b6',
    primaryHex: 0xdb2777,
    accentHex: 0xfacc15,
    emissiveHex: 0xa21caf,
    pattern: 'holi',
    hpBonus: 40,
    description: 'Vibrant magenta & festival gold splash coat that blinds enemy sights.',
  },
  {
    id: 'gloo-sandstone',
    name: 'Jaipur Hawa Bastion',
    rarity: 'Epic',
    priceCoins: 1350,
    primaryColor: '#b45309',
    accentColor: '#fde68a',
    glowColor: '#f59e0b',
    primaryHex: 0xc26d3a,
    accentHex: 0xfde68a,
    emissiveHex: 0x92400e,
    pattern: 'sandstone',
    hpBonus: 55,
    description: 'Carved Rajput red-sandstone fortress slab with brass rivets.',
  },
  {
    id: 'gloo-ice',
    name: 'Himalayan Glaze Ice',
    rarity: 'Epic',
    priceCoins: 1700,
    primaryColor: '#06b6d4',
    accentColor: '#f0f9ff',
    glowColor: '#67e8f9',
    primaryHex: 0x22d3ee,
    accentHex: 0xf0f9ff,
    emissiveHex: 0x0e7490,
    pattern: 'ice',
    hpBonus: 65,
    description: 'Sub-zero Siachen glacier crystal plate with high bullet deflection.',
  },
  {
    id: 'gloo-lightning',
    name: 'Naga Vajra Storm',
    rarity: 'Epic',
    priceCoins: 2100,
    primaryColor: '#4f46e5',
    accentColor: '#38bdf8',
    glowColor: '#818cf8',
    primaryHex: 0x4338ca,
    accentHex: 0x38bdf8,
    emissiveHex: 0x3730a3,
    pattern: 'lightning',
    hpBonus: 80,
    description: 'Electrified indigo thunder barrier crackling with high-voltage arcs.',
  },
  {
    id: 'gloo-peacock',
    name: 'Mayur Royal Plume',
    rarity: 'Legendary',
    priceCoins: 2500,
    primaryColor: '#0f766e',
    accentColor: '#fbbf24',
    glowColor: '#2dd4bf',
    primaryHex: 0x0f766e,
    accentHex: 0xfbbf24,
    emissiveHex: 0x115e59,
    pattern: 'peacock',
    hpBonus: 95,
    description: 'Iridescent emerald & gold peacock-feather armor forged for champions.',
  },
  {
    id: 'gloo-obsidian',
    name: 'Kali Obsidian Gold',
    rarity: 'Legendary',
    priceCoins: 2900,
    primaryColor: '#18181b',
    accentColor: '#facc15',
    glowColor: '#eab308',
    primaryHex: 0x18181b,
    accentHex: 0xfacc15,
    emissiveHex: 0x854d0e,
    pattern: 'obsidian',
    hpBonus: 110,
    description: 'Matte volcanic obsidian shield inlaid with 24K Bharat gold trim.',
  },
  {
    id: 'gloo-flame',
    name: 'Diwali Agni Inferno',
    rarity: 'Legendary',
    priceCoins: 3300,
    primaryColor: '#b91c1c',
    accentColor: '#fb923c',
    glowColor: '#f97316',
    primaryHex: 0xb91c1c,
    accentHex: 0xfb923c,
    emissiveHex: 0xea580c,
    pattern: 'flame',
    hpBonus: 125,
    description: 'Molten firestorm wall radiating blazing embers across the battlefield.',
  },
  {
    id: 'gloo-cyber',
    name: 'Garuda Cyber Core',
    rarity: 'Legendary',
    priceCoins: 3700,
    primaryColor: '#7e22ce',
    accentColor: '#22d3ee',
    glowColor: '#c084fc',
    primaryHex: 0x6b21a8,
    accentHex: 0x22d3ee,
    emissiveHex: 0x9333ea,
    pattern: 'cyber',
    hpBonus: 140,
    description: 'Futuristic Bengaluru tech-grid plasma wall with neon cyan circuits.',
  },
  {
    id: 'gloo-cobra',
    name: 'Predatory Cobra EVO',
    rarity: 'EVO',
    priceCoins: 4000,
    primaryColor: '#7f1d1d',
    accentColor: '#fbbf24',
    glowColor: '#ef4444',
    primaryHex: 0x7f1d1d,
    accentHex: 0xfbbf24,
    emissiveHex: 0xdc2626,
    pattern: 'cobra',
    hpBonus: 150,
    description: 'Apex crimson cobra fang fortress — maximum durability and EVO intimidation aura!',
  },
];

export function getGlooSkin(skinId?: string | null): GlooSkinSpec {
  return GLOO_SKINS.find((s) => s.id === skinId) ?? GLOO_SKINS[0];
}

export type EmoteId =
  | 'salute'
  | 'flex'
  | 'bhangra'
  | 'namaste'
  | 'laugh'
  | 'pushups'
  | 'cobra';

export interface EmoteSpec {
  id: EmoteId;
  name: string;
  hindiTag: string;
  unlockLevel: number;
  durationSec: number;
  cueText: string;
  spokenLine: string;
  accentColor: string;
  description: string;
}

export const EMOTES: EmoteSpec[] = [
  {
    id: 'salute',
    name: 'Jai Hind Salute',
    hindiTag: 'जय हिन्द सलामी',
    unlockLevel: 1,
    durationSec: 2.6,
    cueText: 'JAI HIND!',
    spokenLine: 'Jai Hind! Bharat Mata ki Jai, squad ready hai!',
    accentColor: '#f97316',
    description: 'Crisp Para-SF military salute with spoken Jai Hind battle cry.',
  },
  {
    id: 'flex',
    name: 'Para-SF Victory Flex',
    hindiTag: 'दमखम फ्लेक्स',
    unlockLevel: 15,
    durationSec: 2.8,
    cueText: 'FULL POWER!',
    spokenLine: 'Asli taqat yahan hai! Full power commando style!',
    accentColor: '#eab308',
    description: 'Double-bicep commando flex with confident Hindi voice taunt.',
  },
  {
    id: 'bhangra',
    name: 'Punjab Bhangra Bounce',
    hindiTag: 'भांगड़ा जोश',
    unlockLevel: 30,
    durationSec: 3.1,
    cueText: 'CHAK DE!',
    spokenLine: 'Chak de phatte! Bhangra paao, jeet apni hai shera!',
    accentColor: '#22c55e',
    description: 'High-energy Punjabi Bhangra dhol beat & celebration voice.',
  },
  {
    id: 'namaste',
    name: 'Bharat Namaste',
    hindiTag: 'नमस्ते भारत',
    unlockLevel: 45,
    durationSec: 2.6,
    cueText: 'NAMASTE 🙏',
    spokenLine: 'Namaste dosto! Maidan mein sabka swagat hai!',
    accentColor: '#38bdf8',
    description: 'Respectful folded-hands warrior bow with warm Hindi greeting.',
  },
  {
    id: 'laugh',
    name: 'Hasna Taunt (LOL)',
    hindiTag: 'हँसी इमोट · LV.50',
    unlockLevel: 50,
    durationSec: 3.3,
    cueText: 'HAHAHA! 😂',
    spokenLine: 'Hahaha! Kya hua bhai, nishana chook gaya? Ha ha ha!',
    accentColor: '#f43f5e',
    description: 'Level 50 laughing taunt emote with real laugh SFX & Hindi voice line!',
  },
  {
    id: 'pushups',
    name: 'Commando Push-Ups',
    hindiTag: 'कमांडो पुश-अप्स',
    unlockLevel: 55,
    durationSec: 3.2,
    cueText: 'JAWAN FIT!',
    spokenLine: 'Ek, do, teen! Asli commando kabhi thakta nahi!',
    accentColor: '#a855f7',
    description: 'Rapid tactical warm-up drop and push-up cadence count.',
  },
  {
    id: 'cobra',
    name: 'Cobra EVO Swagger',
    hindiTag: 'कोबरा ईवो स्वैग',
    unlockLevel: 60,
    durationSec: 3.1,
    cueText: 'COBRA EVO 🐍',
    spokenLine: 'Predatory Cobra EVO taiyaar hai, ab Booyah pakka!',
    accentColor: '#ef4444',
    description: 'Legendary Level 60 crimson aura pose paired with Cobra voice.',
  },
];

export function isEmoteUnlocked(emoteId: EmoteId, level: number): boolean {
  const spec = EMOTES.find((e) => e.id === emoteId);
  return spec ? level >= spec.unlockLevel : false;
}

export function xpRequiredForLevel(level: number): number {
  return 600 + level * 45;
}

export function totalXpForLevel(level: number): number {
  let sum = 0;
  for (let lv = 1; lv < level; lv++) {
    sum += xpRequiredForLevel(lv);
  }
  return sum;
}

export interface LevelProgressInfo {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
  evoUnlocked: boolean;
  laughEmoteUnlocked: boolean;
}

export function computeLevelFromTotalXp(totalXp: number): LevelProgressInfo {
  let lv = 1;
  let rem = Math.max(0, Math.floor(totalXp));
  while (lv < 100) {
    const req = xpRequiredForLevel(lv);
    if (rem < req) {
      return {
        level: lv,
        currentLevelXp: rem,
        nextLevelXp: req,
        progressPct: Math.min(100, Math.round((rem / req) * 100)),
        evoUnlocked: lv >= LEVEL_FOR_EVO_MP40,
        laughEmoteUnlocked: lv >= LEVEL_FOR_LAUGH_EMOTE,
      };
    }
    rem -= req;
    lv++;
  }
  return {
    level: 100,
    currentLevelXp: 1,
    nextLevelXp: 1,
    progressPct: 100,
    evoUnlocked: true,
    laughEmoteUnlocked: true,
  };
}

export interface BharatMissionDef {
  id: string;
  title: string;
  desc: string;
  xpReward: number;
  check: (stats: CareerStats) => boolean;
}

export interface CareerStats {
  matchesPlayed: number;
  totalKills: number;
  totalHeadshots: number;
  totalBooyahs: number;
  totalDamage: number;
}

export const BHARAT_MISSIONS: BharatMissionDef[] = [
  {
    id: 'm-first-drop',
    title: 'Bharat Paratrooper',
    desc: 'Play 1 Battle Royale match anywhere in India',
    xpReward: 1800,
    check: (s) => s.matchesPlayed >= 1,
  },
  {
    id: 'm-hunter-3',
    title: 'Bazaar Rusher',
    desc: 'Score 3 total eliminations across matches',
    xpReward: 2400,
    check: (s) => s.totalKills >= 3,
  },
  {
    id: 'm-headshot-2',
    title: 'One-Tap Sharpshooter',
    desc: 'Land 2 headshots in Battle Royale',
    xpReward: 2600,
    check: (s) => s.totalHeadshots >= 2,
  },
  {
    id: 'm-damage-1500',
    title: 'Heavy Firepower',
    desc: 'Deal 1,500 cumulative combat damage',
    xpReward: 2800,
    check: (s) => s.totalDamage >= 1500,
  },
  {
    id: 'm-booyah-1',
    title: 'Bharat BOOYAH Champion',
    desc: 'Achieve Rank #1 BOOYAH in any Indian state',
    xpReward: 4500,
    check: (s) => s.totalBooyahs >= 1,
  },
];


export interface ArmorSetSpec {
  level: 1 | 2 | 3;
  name: string;
  vestName: string;
  helmetName: string;
  nijRating: string;
  vestHp: number;
  helmetHp: number;
  bodyReductionPct: number;
  headReductionPct: number;
  colorCss: string;
  accentHex: number;
  imageUrl: string;
  description: string;
}

export const ARMOR_SETS: ArmorSetSpec[] = [
  {
    level: 1,
    name: 'Level 1 Patrol Kit',
    vestName: 'Kevlar Soft Body Vest',
    helmetName: 'PASGT Steel Helmet',
    nijRating: 'NIJ Level II',
    vestHp: 145,
    helmetHp: 115,
    bodyReductionPct: 28,
    headReductionPct: 30,
    colorCss: '#94a3b8',
    accentHex: 0x64748b,
    imageUrl: '/src/assets/images/armor_ballistic_set_1795081403170.jpg',
    description: 'Standard lightweight aramid patrol vest and combat helmet against SMG & pistol rounds.',
  },
  {
    level: 2,
    name: 'Level 2 Para-SF Plate Carrier',
    vestName: 'MOLLE Ceramic Chest Rig',
    helmetName: 'MICH-2000 Tactical Helmet',
    nijRating: 'NIJ Level III+',
    vestHp: 190,
    helmetHp: 150,
    bodyReductionPct: 42,
    headReductionPct: 45,
    colorCss: '#38bdf8',
    accentHex: 0x0284c7,
    imageUrl: '/src/assets/images/armor_ballistic_set_1795081403170.jpg',
    description: 'Para-Commando modular trauma carrier with side plates and reinforced composite helmet.',
  },
  {
    level: 3,
    name: 'Level 3 NSG Heavy Ballistic',
    vestName: 'Boron-Carbide Strike Armor',
    helmetName: 'NVG Armored Visor Helmet',
    nijRating: 'NIJ Level IV',
    vestHp: 235,
    helmetHp: 185,
    bodyReductionPct: 56,
    headReductionPct: 60,
    colorCss: '#c084fc',
    accentHex: 0x7e22ce,
    imageUrl: '/src/assets/images/armor_ballistic_set_1795081403170.jpg',
    description: 'Elite special forces heavy ceramic rig with pauldron plates and dual-tube NVG visor.',
  },
];

export interface CharacterProfile {
  id: 'veer' | 'kavya' | 'rana' | 'meera' | 'kabir' | 'zoya' | 'vikram' | 'roshni';
  name: string;
  unitBadge: string;
  role: string;
  origin: string;
  skillName: string;
  skillDesc: string;
  cooldownSec: number;
  durationSec: number;
  primaryColor: number;
  secondaryColor: number;
  skinColor: number;
  accentCss: string;
  headgear: 'bandana' | 'visor' | 'beret' | 'helmet' | 'turban' | 'scarf' | 'headset';
  portraitUrl: string;
  fullBodyUrl: string;
}

export const CHARACTERS: CharacterProfile[] = [
  {
    id: 'veer',
    name: 'Veer',
    unitBadge: 'PARA-SF 9',
    role: 'Vanguard Rusher',
    origin: 'Jaipur, RJ',
    skillName: 'Vayu Surge',
    skillDesc: 'Grants +35% sprint speed and jump boost for 6s.',
    cooldownSec: 22,
    durationSec: 6,
    primaryColor: 0xc2410c,
    secondaryColor: 0x1e293b,
    skinColor: 0xc58c5c,
    accentCss: '#f97316',
    headgear: 'bandana',
    portraitUrl: '/src/assets/images/char_veer_portrait_1795081403619.jpg',
    fullBodyUrl: '/src/assets/images/char_veer_full_1795082177956.jpg',
  },
  {
    id: 'kavya',
    name: 'Kavya',
    unitBadge: 'GARUD MED',
    role: 'Combat Medic',
    origin: 'Chandigarh, PB',
    skillName: 'Prana Aura',
    skillDesc: 'Restores +48 HP and +30 EP over 8s in combat.',
    cooldownSec: 26,
    durationSec: 8,
    primaryColor: 0x991b1b,
    secondaryColor: 0x334155,
    skinColor: 0xd49c73,
    accentCss: '#ef4444',
    headgear: 'visor',
    portraitUrl: '/src/assets/images/char_kavya_portrait_1795081404686.jpg',
    fullBodyUrl: '/src/assets/images/char_kavya_full_1795082176830.jpg',
  },
  {
    id: 'rana',
    name: 'Rana',
    unitBadge: 'MARCOS',
    role: 'Armor Breaker',
    origin: 'Jodhpur, RJ',
    skillName: 'Sher-e-Hind',
    skillDesc: 'Activates +22% weapon damage & armor pierce for 7s.',
    cooldownSec: 24,
    durationSec: 7,
    primaryColor: 0x365314,
    secondaryColor: 0x451a03,
    skinColor: 0xb97c4d,
    accentCss: '#84cc16',
    headgear: 'beret',
    portraitUrl: '/src/assets/images/char_rana_portrait_1795081404620.jpg',
    fullBodyUrl: '/src/assets/images/char_rana_full_1795082176293.jpg',
  },
  {
    id: 'meera',
    name: 'Meera',
    unitBadge: 'NSG TACT',
    role: 'Gloo Tactician',
    origin: 'Bengaluru, KA',
    skillName: 'Himachal Shield',
    skillDesc: 'Deploys +2 Gloo Walls immediately & faster Medkits.',
    cooldownSec: 28,
    durationSec: 1,
    primaryColor: 0x0f172a,
    secondaryColor: 0x0369a1,
    skinColor: 0xcf9468,
    accentCss: '#38bdf8',
    headgear: 'helmet',
    portraitUrl: '/src/assets/images/char_meera_portrait_1795081404498.jpg',
    fullBodyUrl: '/src/assets/images/char_meera_full_1795082177499.jpg',
  },
  {
    id: 'kabir',
    name: 'Kabir',
    unitBadge: 'PARA-SF 21',
    role: 'Heavy Bastion',
    origin: 'Amritsar, PB',
    skillName: 'Jawan Bastion',
    skillDesc: 'Repairs +65 Vest Armor & cuts incoming damage by 25% for 7s.',
    cooldownSec: 25,
    durationSec: 7,
    primaryColor: 0x3f6212,
    secondaryColor: 0x1c1917,
    skinColor: 0xbd8355,
    accentCss: '#fbbf24',
    headgear: 'turban',
    portraitUrl: '/src/assets/images/char_kabir_sikh_1795256755721.jpg',
    fullBodyUrl: '/src/assets/images/char_kabir_sikh_1795256755721.jpg',
  },
  {
    id: 'zoya',
    name: 'Zoya',
    unitBadge: 'MARCOS RECON',
    role: 'Desert Sniper',
    origin: 'Lucknow, UP',
    skillName: 'Garuda Recon',
    skillDesc: 'Boosts sprint speed +25% and tightens hipfire & scope precision for 7s.',
    cooldownSec: 23,
    durationSec: 7,
    primaryColor: 0x785d3b,
    secondaryColor: 0x292524,
    skinColor: 0xd19a6e,
    accentCss: '#eab308',
    headgear: 'scarf',
    portraitUrl: '/src/assets/images/char_zoya_sniper_1795256756805.jpg',
    fullBodyUrl: '/src/assets/images/char_zoya_sniper_1795256756805.jpg',
  },
  {
    id: 'vikram',
    name: 'Vikram',
    unitBadge: 'GORKHA 1/9',
    role: 'Close Assault',
    origin: 'Darjeeling, WB',
    skillName: 'Gorkha Fury',
    skillDesc: 'Deals +28% SMG/Shotgun punch & instant magazine refill for 6s.',
    cooldownSec: 24,
    durationSec: 6,
    primaryColor: 0x7f1d1d,
    secondaryColor: 0x1e293b,
    skinColor: 0xb67a4c,
    accentCss: '#f43f5e',
    headgear: 'beret',
    portraitUrl: '/src/assets/images/char_vikram_gorkha_1795256757668.jpg',
    fullBodyUrl: '/src/assets/images/char_vikram_gorkha_1795256757668.jpg',
  },
  {
    id: 'roshni',
    name: 'Roshni',
    unitBadge: 'MED-COMMS 4',
    role: 'Field Support',
    origin: 'Kochi, KL',
    skillName: 'Kaveri Pulse',
    skillDesc: 'Instantly restores +35 HP & +65 EP surge for non-stop combat.',
    cooldownSec: 25,
    durationSec: 4,
    primaryColor: 0x0f766e,
    secondaryColor: 0x0f172a,
    skinColor: 0xc2865a,
    accentCss: '#14b8a6',
    headgear: 'headset',
    portraitUrl: '/src/assets/images/char_roshni_cyber_1795256756744.jpg',
    fullBodyUrl: '/src/assets/images/char_roshni_cyber_1795256756744.jpg',
  },
];

export type IndiaRegionZone = 'North' | 'West' | 'Central' | 'East' | 'Northeast' | 'South';

export interface DropZoneDef {
  id: string;
  name: string;
  stateName: string;
  stateCode: string;
  regionZone: IndiaRegionZone;
  cityState: string;
  subtitle: string;
  x: number;
  z: number;
  lat: number;
  lng: number;
  streetViewHeading: number;
  streetViewPitch: number;
  lootTier: 'High' | 'Hot Drop' | 'Balanced' | 'Tactical';
  description: string;
  scoutCamOffset: [number, number, number];
}

const makeDropZone = (
  base: Omit<DropZoneDef, 'x' | 'z'>,
): DropZoneDef => {
  const [x, z] = latLngToXZ(base.lat, base.lng);
  return { ...base, x, z };
};

export const DROP_ZONES: DropZoneDef[] = [
  makeDropZone({
    id: 'delhi',
    name: 'New Delhi — India Gate',
    stateName: 'Delhi NCR',
    stateCode: 'DL',
    regionZone: 'North',
    cityState: 'New Delhi, DL',
    subtitle: 'Kartavya Path & Central Bazaar',
    lat: 28.6129,
    lng: 77.2295,
    streetViewHeading: 270,
    streetViewPitch: 4,
    lootTier: 'Hot Drop',
    description: 'Northern heartland featuring sandstone war arch, broad boulevards, and close-quarters SMG stalls.',
    scoutCamOffset: [38, 22, 42],
  }),
  makeDropZone({
    id: 'amritsar',
    name: 'Punjab — Amritsar Citadel',
    stateName: 'Punjab',
    stateCode: 'PB',
    regionZone: 'North',
    cityState: 'Amritsar, PB',
    subtitle: 'Punjab Plains & GT Road',
    lat: 31.6200,
    lng: 74.8765,
    streetViewHeading: 45,
    streetViewPitch: 5,
    lootTier: 'High',
    description: 'Punjab frontier citadel with marble courtyards, sarovar causeway, and heavy AR armor caches.',
    scoutCamOffset: [38, 22, 40],
  }),
  makeDropZone({
    id: 'jk',
    name: 'Jammu & Kashmir — Dal Lake',
    stateName: 'Jammu & Kashmir',
    stateCode: 'JK',
    regionZone: 'North',
    cityState: 'Srinagar, JK',
    subtitle: 'Kashmir Valley Ridge',
    lat: 34.0837,
    lng: 74.7973,
    streetViewHeading: 120,
    streetViewPitch: 5,
    lootTier: 'High',
    description: 'Alpine valley lakefront with mountain sniper vantage ridges and tactical supply crates.',
    scoutCamOffset: [38, 24, 38],
  }),
  makeDropZone({
    id: 'ladakh',
    name: 'Ladakh — Leh Shanti Stupa',
    stateName: 'Ladakh',
    stateCode: 'LA',
    regionZone: 'North',
    cityState: 'Leh, LA',
    subtitle: 'Himalayan High Altitude',
    lat: 34.1526,
    lng: 77.5771,
    streetViewHeading: 85,
    streetViewPitch: 4,
    lootTier: 'Tactical',
    description: 'High-altitude Ladakh plateau with monastery fortresses and long-range AWM sightlines.',
    scoutCamOffset: [40, 25, 40],
  }),
  makeDropZone({
    id: 'hp',
    name: 'Himachal Pradesh — Shimla Ridge',
    stateName: 'Himachal Pradesh',
    stateCode: 'HP',
    regionZone: 'North',
    cityState: 'Shimla, HP',
    subtitle: 'Pine Hills & Mall Road',
    lat: 31.1048,
    lng: 77.1734,
    streetViewHeading: 160,
    streetViewPitch: 5,
    lootTier: 'Balanced',
    description: 'Pine-clad Himalayan ridge compounds with elevated wooden verandahs and SMG loot.',
    scoutCamOffset: [36, 22, 38],
  }),
  makeDropZone({
    id: 'uk',
    name: 'Uttarakhand — Rishikesh Ganga',
    stateName: 'Uttarakhand',
    stateCode: 'UK',
    regionZone: 'North',
    cityState: 'Dehradun, UK',
    subtitle: 'Garhwal Foothills & River',
    lat: 30.3165,
    lng: 78.0322,
    streetViewHeading: 70,
    streetViewPitch: 4,
    lootTier: 'Balanced',
    description: 'Shivalik valley outpost guarding the upper Ganga gorge and suspension crossing.',
    scoutCamOffset: [36, 22, 38],
  }),
  makeDropZone({
    id: 'hr',
    name: 'Haryana — Kurukshetra Hub',
    stateName: 'Haryana',
    stateCode: 'HR',
    regionZone: 'North',
    cityState: 'Kurukshetra, HR',
    subtitle: 'GT Highway & Plains',
    lat: 29.9695,
    lng: 76.8783,
    streetViewHeading: 200,
    streetViewPitch: 4,
    lootTier: 'Hot Drop',
    description: 'Open Grand Trunk plains with armored patrol jeeps and fast-rotation roadside warehouses.',
    scoutCamOffset: [36, 22, 36],
  }),
  makeDropZone({
    id: 'jaipur',
    name: 'Rajasthan — Jaipur Amer Qila',
    stateName: 'Rajasthan',
    stateCode: 'RJ',
    regionZone: 'West',
    cityState: 'Jaipur, RJ',
    subtitle: 'Aravalli Fort & Watchtowers',
    lat: 26.9855,
    lng: 75.8513,
    streetViewHeading: 145,
    streetViewPitch: 8,
    lootTier: 'High',
    description: 'Elevated Rajputana ramparts overlooking Thar ridges with heavy AWM sniper crates and Level 3 armor.',
    scoutCamOffset: [42, 26, 44],
  }),
  makeDropZone({
    id: 'gj',
    name: 'Gujarat — Sabarmati Front',
    stateName: 'Gujarat',
    stateCode: 'GJ',
    regionZone: 'West',
    cityState: 'Ahmedabad, GJ',
    subtitle: 'Western Corridor & Coast',
    lat: 23.0225,
    lng: 72.5714,
    streetViewHeading: 95,
    streetViewPitch: 4,
    lootTier: 'Balanced',
    description: 'Western industrial riverfront and walled pols stocked with SCAR-L carbines and gloo walls.',
    scoutCamOffset: [38, 22, 38],
  }),
  makeDropZone({
    id: 'mumbai',
    name: 'Maharashtra — Mumbai Marine Drive',
    stateName: 'Maharashtra',
    stateCode: 'MH',
    regionZone: 'West',
    cityState: 'Mumbai, MH',
    subtitle: 'Konkan Coast & Chaupal Dock',
    lat: 18.9438,
    lng: 72.8231,
    streetViewHeading: 205,
    streetViewPitch: 2,
    lootTier: 'Balanced',
    description: 'Arabian Sea promenade with coastal highway vehicles, climbable seafront blocks, and balanced loot.',
    scoutCamOffset: [40, 22, 42],
  }),
  makeDropZone({
    id: 'ga',
    name: 'Goa — Panaji Mandovi Bay',
    stateName: 'Goa',
    stateCode: 'GA',
    regionZone: 'West',
    cityState: 'Panaji, GA',
    subtitle: 'Konkan Palm Coast',
    lat: 15.4909,
    lng: 73.8278,
    streetViewHeading: 260,
    streetViewPitch: 3,
    lootTier: 'Balanced',
    description: 'Coastal fort headland and palm-lined harbor docks ideal for flank rotations.',
    scoutCamOffset: [36, 20, 36],
  }),
  makeDropZone({
    id: 'varanasi',
    name: 'Uttar Pradesh — Varanasi Ghat',
    stateName: 'Uttar Pradesh',
    stateCode: 'UP',
    regionZone: 'Central',
    cityState: 'Varanasi, UP',
    subtitle: 'Sacred River Crossing & Setu',
    lat: 25.3069,
    lng: 83.0106,
    streetViewHeading: 110,
    streetViewPitch: 3,
    lootTier: 'Tactical',
    description: 'Concrete river bridge spanning the eastern Ganga channel with stepped ghats and temple chhatri cover.',
    scoutCamOffset: [44, 22, 44],
  }),
  makeDropZone({
    id: 'mp',
    name: 'Madhya Pradesh — Bhopal Lake',
    stateName: 'Madhya Pradesh',
    stateCode: 'MP',
    regionZone: 'Central',
    cityState: 'Bhopal, MP',
    subtitle: 'Heart of India Plateau',
    lat: 23.2599,
    lng: 77.4126,
    streetViewHeading: 140,
    streetViewPitch: 4,
    lootTier: 'Hot Drop',
    description: 'Central Bharat crossroads connecting all safe zones with high-density armor & vehicle spawns.',
    scoutCamOffset: [38, 22, 38],
  }),
  makeDropZone({
    id: 'cg',
    name: 'Chhattisgarh — Raipur Bastion',
    stateName: 'Chhattisgarh',
    stateCode: 'CG',
    regionZone: 'Central',
    cityState: 'Raipur, CG',
    subtitle: 'Eastern Deccan Forest',
    lat: 21.2514,
    lng: 81.6296,
    streetViewHeading: 65,
    streetViewPitch: 4,
    lootTier: 'Tactical',
    description: 'Dense central forest sector with concealed sniper perches and supply drops.',
    scoutCamOffset: [36, 22, 36],
  }),
  makeDropZone({
    id: 'br',
    name: 'Bihar — Patna Ganga Setu',
    stateName: 'Bihar',
    stateCode: 'BR',
    regionZone: 'East',
    cityState: 'Patna, BR',
    subtitle: 'Magadha Riverfront',
    lat: 25.5941,
    lng: 85.1376,
    streetViewHeading: 90,
    streetViewPitch: 4,
    lootTier: 'Hot Drop',
    description: 'Major Ganga crossing bridge and riverfront warehouses packed with AK-47 crates.',
    scoutCamOffset: [38, 22, 38],
  }),
  makeDropZone({
    id: 'jh',
    name: 'Jharkhand — Ranchi Plateau',
    stateName: 'Jharkhand',
    stateCode: 'JH',
    regionZone: 'East',
    cityState: 'Ranchi, JH',
    subtitle: 'Chota Nagpur Hills',
    lat: 23.3441,
    lng: 85.3096,
    streetViewHeading: 130,
    streetViewPitch: 4,
    lootTier: 'Balanced',
    description: 'Mineral plateau compound with sturdy stone bunkers and mid-range AR skirmishes.',
    scoutCamOffset: [36, 22, 36],
  }),
  makeDropZone({
    id: 'kolkata',
    name: 'West Bengal — Kolkata Howrah',
    stateName: 'West Bengal',
    stateCode: 'WB',
    regionZone: 'East',
    cityState: 'Kolkata, WB',
    subtitle: 'Hooghly Dock & Bengal Delta',
    lat: 22.5851,
    lng: 88.3468,
    streetViewHeading: 190,
    streetViewPitch: 4,
    lootTier: 'Hot Drop',
    description: 'Eastern delta steel truss crossing and colonial warehouse blocks packed with shotguns and gloo walls.',
    scoutCamOffset: [40, 22, 42],
  }),
  makeDropZone({
    id: 'od',
    name: 'Odisha — Puri Jagannath Coast',
    stateName: 'Odisha',
    stateCode: 'OD',
    regionZone: 'East',
    cityState: 'Bhubaneswar, OD',
    subtitle: 'Kalinga Bay Shore',
    lat: 20.2961,
    lng: 85.8245,
    streetViewHeading: 175,
    streetViewPitch: 4,
    lootTier: 'High',
    description: 'Eastern temple spires and coastal delta fortresses rich in Level 3 ballistic gear.',
    scoutCamOffset: [38, 22, 38],
  }),
  makeDropZone({
    id: 'sk',
    name: 'Sikkim — Gangtok Ridge',
    stateName: 'Sikkim',
    stateCode: 'SK',
    regionZone: 'Northeast',
    cityState: 'Gangtok, SK',
    subtitle: 'Kanchenjunga Crest',
    lat: 27.3389,
    lng: 88.6065,
    streetViewHeading: 40,
    streetViewPitch: 6,
    lootTier: 'Tactical',
    description: 'Steep Himalayan hill town guarding the Siliguri-Northeast mountain corridor.',
    scoutCamOffset: [36, 22, 36],
  }),
  makeDropZone({
    id: 'as',
    name: 'Assam — Guwahati Brahmaputra',
    stateName: 'Assam',
    stateCode: 'AS',
    regionZone: 'Northeast',
    cityState: 'Guwahati, AS',
    subtitle: 'Brahmaputra River Valley',
    lat: 26.1445,
    lng: 91.7362,
    streetViewHeading: 85,
    streetViewPitch: 4,
    lootTier: 'High',
    description: 'Mighty Brahmaputra valley stronghold and river port controlling all Seven Sisters routes.',
    scoutCamOffset: [38, 22, 38],
  }),
  makeDropZone({
    id: 'ar',
    name: 'Arunachal Pradesh — Itanagar',
    stateName: 'Arunachal Pradesh',
    stateCode: 'AR',
    regionZone: 'Northeast',
    cityState: 'Itanagar, AR',
    subtitle: 'Eastern Himalayan Dawn',
    lat: 27.0844,
    lng: 93.6053,
    streetViewHeading: 110,
    streetViewPitch: 5,
    lootTier: 'Tactical',
    description: 'Misty eastern mountain fort overlooking dense forest valleys and sniper drops.',
    scoutCamOffset: [36, 22, 36],
  }),
  makeDropZone({
    id: 'ml',
    name: 'Meghalaya — Shillong Peak',
    stateName: 'Meghalaya',
    stateCode: 'ML',
    regionZone: 'Northeast',
    cityState: 'Shillong, ML',
    subtitle: 'Khasi Hills Plateau',
    lat: 25.5788,
    lng: 91.8933,
    streetViewHeading: 150,
    streetViewPitch: 4,
    lootTier: 'Balanced',
    description: 'Cloud-swept plateau town with pine hills and elevated defensive stone terraces.',
    scoutCamOffset: [36, 22, 36],
  }),
  makeDropZone({
    id: 'nl',
    name: 'Nagaland — Kohima Ridge',
    stateName: 'Nagaland',
    stateCode: 'NL',
    regionZone: 'Northeast',
    cityState: 'Kohima, NL',
    subtitle: 'Naga Hills Garrison',
    lat: 25.6751,
    lng: 94.1086,
    streetViewHeading: 210,
    streetViewPitch: 5,
    lootTier: 'Tactical',
    description: 'Historic hill-crest ridge with close-cover bunkers and high-tier tactical crates.',
    scoutCamOffset: [36, 22, 36],
  }),
  makeDropZone({
    id: 'mn',
    name: 'Manipur — Imphal Loktak',
    stateName: 'Manipur',
    stateCode: 'MN',
    regionZone: 'Northeast',
    cityState: 'Imphal, MN',
    subtitle: 'Eastern Valley Basin',
    lat: 24.8170,
    lng: 93.9368,
    streetViewHeading: 75,
    streetViewPitch: 4,
    lootTier: 'Balanced',
    description: 'Open valley basin surrounded by hills with fast gloo wall & SMG combat.',
    scoutCamOffset: [36, 22, 36],
  }),
  makeDropZone({
    id: 'mz',
    name: 'Mizoram — Aizawl Crest',
    stateName: 'Mizoram',
    stateCode: 'MZ',
    regionZone: 'Northeast',
    cityState: 'Aizawl, MZ',
    subtitle: 'Lushai Hilltop',
    lat: 23.7271,
    lng: 92.7176,
    streetViewHeading: 185,
    streetViewPitch: 4,
    lootTier: 'Balanced',
    description: 'Multi-tiered hilltop town with tight flank alleys and shotgun rush corners.',
    scoutCamOffset: [36, 22, 36],
  }),
  makeDropZone({
    id: 'tr',
    name: 'Tripura — Agartala Ujjayanta',
    stateName: 'Tripura',
    stateCode: 'TR',
    regionZone: 'Northeast',
    cityState: 'Agartala, TR',
    subtitle: 'Royal Palace Gardens',
    lat: 23.8315,
    lng: 91.2868,
    streetViewHeading: 10,
    streetViewPitch: 4,
    lootTier: 'Balanced',
    description: 'Palace courtyard compound with symmetrical colonnade cover and medkit caches.',
    scoutCamOffset: [36, 22, 36],
  }),
  makeDropZone({
    id: 'tg',
    name: 'Telangana — Hyderabad Charminar',
    stateName: 'Telangana',
    stateCode: 'TG',
    regionZone: 'South',
    cityState: 'Hyderabad, TG',
    subtitle: 'Deccan Arch & Tech Hub',
    lat: 17.3850,
    lng: 78.4867,
    streetViewHeading: 330,
    streetViewPitch: 5,
    lootTier: 'Hot Drop',
    description: 'Four-minaret old city bazaar and Deccan boulders loaded with heavy ARs and armor.',
    scoutCamOffset: [38, 22, 38],
  }),
  makeDropZone({
    id: 'ap',
    name: 'Andhra Pradesh — Vizag Coast',
    stateName: 'Andhra Pradesh',
    stateCode: 'AP',
    regionZone: 'South',
    cityState: 'Vijayawada, AP',
    subtitle: 'Krishna Delta & Bay Shore',
    lat: 16.5062,
    lng: 80.6480,
    streetViewHeading: 120,
    streetViewPitch: 4,
    lootTier: 'Balanced',
    description: 'Coastal highway delta with naval harbor containers and patrol vehicle spawns.',
    scoutCamOffset: [38, 22, 38],
  }),
  makeDropZone({
    id: 'bengaluru',
    name: 'Karnataka — Bengaluru Vidhana',
    stateName: 'Karnataka',
    stateCode: 'KA',
    regionZone: 'South',
    cityState: 'Bengaluru, KA',
    subtitle: 'Deccan Peninsula Stronghold',
    lat: 12.9794,
    lng: 77.5912,
    streetViewHeading: 90,
    streetViewPitch: 6,
    lootTier: 'High',
    description: 'Southern Deccan citadel surrounded by neem avenues, multi-wing palace verandahs, and tactical rigs.',
    scoutCamOffset: [40, 24, 40],
  }),
  makeDropZone({
    id: 'kl',
    name: 'Kerala — Kochi Backwaters',
    stateName: 'Kerala',
    stateCode: 'KL',
    regionZone: 'South',
    cityState: 'Kochi, KL',
    subtitle: 'Malabar Harbor Coast',
    lat: 9.9312,
    lng: 76.2673,
    streetViewHeading: 240,
    streetViewPitch: 3,
    lootTier: 'Balanced',
    description: 'Malabar coastal fort and palm-shaded spice docks with ambush corridors.',
    scoutCamOffset: [38, 22, 38],
  }),
  makeDropZone({
    id: 'chennai',
    name: 'Tamil Nadu — Chennai Marina',
    stateName: 'Tamil Nadu',
    stateCode: 'TN',
    regionZone: 'South',
    cityState: 'Chennai, TN',
    subtitle: 'Coromandel Shore & Lighthouse',
    lat: 13.0500,
    lng: 80.2824,
    streetViewHeading: 15,
    streetViewPitch: 3,
    lootTier: 'Balanced',
    description: 'Bay of Bengal coastal strip with sandy dunes, harbor towers, and rapid-rotate tuk-tuk spawns.',
    scoutCamOffset: [38, 22, 38],
  }),
];

export const HIGHWAY_CONNECTIONS: ReadonlyArray<readonly [string, string]> = [
  ['jk', 'amritsar'],
  ['amritsar', 'hr'],
  ['hr', 'delhi'],
  ['delhi', 'jaipur'],
  ['delhi', 'varanasi'],
  ['varanasi', 'br'],
  ['br', 'kolkata'],
  ['kolkata', 'od'],
  ['od', 'ap'],
  ['ap', 'chennai'],
  ['chennai', 'bengaluru'],
  ['bengaluru', 'kl'],
  ['bengaluru', 'tg'],
  ['tg', 'mp'],
  ['mp', 'jaipur'],
  ['jaipur', 'gj'],
  ['gj', 'mumbai'],
  ['mumbai', 'ga'],
  ['ga', 'bengaluru'],
  ['br', 'as'],
  ['as', 'ar'],
];

export interface IndianServerInfo {
  id: string;
  name: string;
  city: string;
  code: string;
  datacenter: string;
  baseLatencyOffsetMs: number;
  tickRateHz: number;
  activePlayers: number;
  status: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  regionId: string;
  characterId: string;
  rank: number;
  kills: number;
  headshots: number;
  damage: number;
  survivalSec: number;
  booyah: boolean;
  timestamp: number;
}

export interface WeaponSlotState {
  weaponId: WeaponId | null;
  ammoInMag: number;
  reserveAmmo: number;
  skinId?: string;
}

export interface KillFeedItem {
  id: string;
  killer: string;
  victim: string;
  weapon: string;
  headshot: boolean;
  isPlayerInvolved: boolean;
  time: number;
}

export interface FloatingDamage {
  id: string;
  x: number;
  y: number;
  amount: number;
  headshot: boolean;
  age: number;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'enemy_fire' | 'vehicle' | 'airdrop' | 'human';
}

export type GameMode = 'br' | 'cs';

export const BR_MATCH_DURATION_SEC = 40 * 60; // 40 minutes
export const BR_ZONE_START_WAIT_SEC = 20 * 60; // Zone starts after 20 minutes
export const CS_MATCH_DURATION_SEC = 5 * 60; // 5 minutes 4v4 Clash Squad

export function generateRandom10DigitUid(): string {
  const first = 1 + Math.floor(Math.random() * 9);
  let rest = '';
  for (let i = 0; i < 9; i++) {
    rest += Math.floor(Math.random() * 10).toString();
  }
  return `${first}${rest}`;
}

export interface SquadMemberHud {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  team: 'ally' | 'enemy';
  isLocalPlayer?: boolean;
}

export interface PublicPlayerProfile {
  uid: string;
  playerName: string;
  characterId: string;
  level: number;
  coins: number;
  regionId: string;
  kills: number;
  booyahs: number;
  matchesPlayed: number;
  damage: number;
  selectedWeaponId: string;
  equippedGlooSkinId: string;
  lastSeen: number;
}

export type VoiceChannel = 'squad' | 'all';

export interface VoiceSpeakerInfo {
  id: string;
  uid: string;
  name: string;
  channel: VoiceChannel;
}

export interface HudSnapshot {
  phase: 'plane' | 'parachute' | 'combat' | 'ended';
  gameMode: GameMode;
  hp: number;
  maxHp: number;
  ep: number;
  maxEp: number;
  vestLevel: number;
  vestHp: number;
  vestMaxHp: number;
  helmetLevel: number;
  helmetHp: number;
  helmetMaxHp: number;
  aliveCount: number;
  totalCombatants: number;
  allyAliveCount: number;
  allyTotal: number;
  enemyAliveCount: number;
  enemyTotal: number;
  squadMembers: SquadMemberHud[];
  kills: number;
  headshots: number;
  damageDealt: number;
  survivalSec: number;
  matchTimeLimitSec: number;
  matchRemainingSec: number;
  slots: [WeaponSlotState, WeaponSlotState, WeaponSlotState];
  activeSlot: 0 | 1 | 2;
  glooWalls: number;
  medkits: number;
  grenades: number;
  isReloading: boolean;
  reloadProgress: number;
  isHealing: boolean;
  healProgress: number;
  isAds: boolean;
  isSniperScoped: boolean;
  isCrouching: boolean;
  inVehicle: boolean;
  vehicleSpeedKmh: number;
  skillCooldownLeft: number;
  skillActiveLeft: number;
  skillName: string;
  zonePhase: number;
  zoneShrinking: boolean;
  zoneTimerSec: number;
  zoneCenterX: number;
  zoneCenterZ: number;
  zoneRadius: number;
  nextZoneX: number;
  nextZoneZ: number;
  nextZoneRadius: number;
  outsideZone: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  planeProgress: number;
  planeX: number;
  planeZ: number;
  altitude: number;
  interactPrompt: string | null;
  hitMarker: 'none' | 'body' | 'headshot';
  aimingAtEnemy: boolean;
  recentKillText: string | null;
  crosshairSpread: number;
  killFeed: KillFeedItem[];
  floatingDamages: FloatingDamage[];
  minimapBlips: MinimapBlip[];
  pointerLocked: boolean;
  pingMs: number;
  onlineHumans: number;
  booyah: boolean;
  rank: number;
  eliminatedBy: string | null;
  activeEmoteId?: EmoteId | null;
  activeEmoteLabel?: string | null;
  activeEmoteCue?: string | null;
  activeEmoteLine?: string | null;
  isDashing?: boolean;
  dashCooldownLeft?: number;
  activeWeaponSkinName?: string | null;
  activeWeaponSkinColor?: string | null;
  equippedGlooSkinName?: string | null;
  equippedGlooSkinColor?: string | null;
  coinsEarned?: number;
}

export interface MatchResultSummary {
  gameMode: GameMode;
  booyah: boolean;
  rank: number;
  totalCombatants: number;
  kills: number;
  headshots: number;
  damage: number;
  survivalSec: number;
  eliminatedBy: string | null;
}
