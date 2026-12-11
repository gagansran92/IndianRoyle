import type {
  CharacterProfile,
  EmoteId,
  EquippedSkinsMap,
  GameMode,
  GraphicsQuality,
  HudSnapshot,
  MatchResultSummary,
  PlayerSettings,
  WeaponId,
} from './types';

export type LobbyCameraPreset = 'lobby' | 'character' | 'emote' | 'armory';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onMatchEnd: (summary: MatchResultSummary) => void;
  onSendWs?: (payload: Record<string, unknown>) => void;
}

export interface IGameEngine {
  setCharacter: (profile: CharacterProfile) => void;
  setLobbyWeapon: (weaponId: WeaponId) => void;
  setEquippedSkins: (skins: EquippedSkinsMap) => void;
  setGlooSkin?: (skinId: string) => void;
  setLobbyArmor: (level: 0 | 1 | 2 | 3) => void;
  setPingMs: (ping: number) => void;
  setTouchControls: (enabled: boolean) => void;
  setSensitivity: (sens: number) => void;
  setAutoSprint: (enabled: boolean) => void;
  applyPlayerSettings: (settings: PlayerSettings) => void;
  applyGraphicsQuality: (quality: GraphicsQuality) => void;
  enterLobby: () => void;
  setLobbyModelVisible?: (visible: boolean) => void;
  setLobbyCameraPreset?: (preset: LobbyCameraPreset) => void;
  enterScoutZone: (zoneId: string) => void;
  startMatch: (options: {
    playerName: string;
    character: CharacterProfile;
    dropZoneId: string;
    gameMode?: GameMode;
    startingWeapon?: WeaponId;
    startingArmor?: 0 | 1 | 2 | 3;
    equippedSkins?: EquippedSkinsMap;
    glooSkinId?: string;
  }) => void;
  syncRemotePlayersList: (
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
  ) => void;
  upsertRemotePlayer: (p: Record<string, unknown>) => void;
  removeRemotePlayer: (playerId: string) => void;
  handleRemoteBullet: (data: {
    from: [number, number, number];
    to: [number, number, number];
  }) => void;
  handleRemoteGloo: (data: { x: number; y: number; z: number; yaw: number; skinId?: string }) => void;
  setVirtualMove: (x: number, y: number) => void;
  addVirtualLook: (dx: number, dy: number) => void;
  triggerFire: (active: boolean) => void;
  triggerAds: (active?: boolean) => void;
  triggerJump: () => void;
  triggerCrouch: () => void;
  triggerDash: () => void;
  triggerEmote: (emoteId: EmoteId) => void;
  triggerReload: () => void;
  triggerGloo: () => void;
  triggerMedkit: () => void;
  triggerGrenade: () => void;
  triggerSkill: () => void;
  triggerInteract: () => void;
  switchSlot: (slotIdx: 0 | 1 | 2) => void;
  dispose: () => void;
}
