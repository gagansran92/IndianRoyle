import { useEffect, useState } from 'react';
import {
  Award,
  Box,
  Check,
  CheckCircle2,
  Coins,
  Compass,
  Copy,
  Crosshair,
  Crown,
  Flame,
  Gamepad2,
  Globe,
  Headphones,
  Home,
  Lock,
  MapPin,
  Mic,
  MicOff,
  Play,
  Search,
  Shield,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ARMOR_SETS,
  BHARAT_MISSIONS,
  CHARACTERS,
  COINS_PER_KILL,
  DROP_ZONES,
  EMOTES,
  GLOO_SKINS,
  GUN_SKINS,
  LEVEL_60_EVO_SKIN_ID,
  LEVEL_FOR_EVO_MP40,
  LEVEL_FOR_LAUGH_EMOTE,
  WEAPONS,
  getEffectiveWeaponStats,
  getEquippedSkin,
  getGlooSkin,
  isEmoteUnlocked,
  type CareerStats,
  type CharacterProfile,
  type EmoteId,
  type EmoteSpec,
  type EquippedSkinsMap,
  type GameMode,
  type IndianServerInfo,
  type LeaderboardEntry,
  type LevelProgressInfo,
  type PlayerSettings,
  type WeaponId,
} from '../game/types';
import type { LobbyCameraPreset } from '../game/engineInterface';
import type { VoiceChatState } from '../game/voiceChat';
import { GlooWallArt } from './GlooWallArt';
import { RealIndiaMapRecon } from './RealIndiaMapRecon';
import { UidSearchDrawer } from './UidSearchDrawer';
import { WeaponArt } from './WeaponArt';

export type LobbyTab = 'play' | 'characters' | 'emotes' | 'armory' | 'recon' | 'leaderboard';

type ArmoryFilter = 'ALL' | 'AR' | 'SMG' | 'Shotgun' | 'Sniper' | 'Pistol' | 'Melee';

interface LobbyScreenProps {
  activeTab: LobbyTab;
  onChangeTab: (tab: LobbyTab) => void;
  playerName: string;
  onChangePlayerName: (name: string) => void;
  playerUid: string;
  gameMode: GameMode;
  onSelectGameMode: (mode: GameMode) => void;
  selectedChar: CharacterProfile;
  onSelectChar: (char: CharacterProfile) => void;
  selectedWeapon: WeaponId;
  onSelectWeapon: (w: WeaponId) => void;
  equippedSkins: EquippedSkinsMap;
  onSelectSkin: (weaponId: WeaponId, skinId: string) => void;
  unlockedGlooSkins: string[];
  equippedGlooSkinId: string;
  onBuyGlooSkin: (skinId: string) => void;
  onSelectGlooSkin: (skinId: string) => void;
  selectedArmor: 0 | 1 | 2 | 3;
  onSelectArmor: (lv: 0 | 1 | 2 | 3) => void;
  selectedZoneId: string;
  onSelectZoneId: (id: string) => void;
  selectedEmoteId: EmoteId;
  onSelectEmote: (id: EmoteId) => void;
  servers: IndianServerInfo[];
  selectedServerId: string;
  pingMs: number;
  settings: PlayerSettings;
  onToggleTouchMode: () => void;
  onOpenSettings: () => void;
  levelInfo: LevelProgressInfo;
  coins: number;
  careerStats: CareerStats;
  claimedMissions: string[];
  onClaimMission: (missionId: string) => void;
  leaderboard: LeaderboardEntry[];
  voiceState: VoiceChatState;
  onToggleMic: () => void;
  onToggleSpeaker: () => void;
  onToggleVoiceChannel: () => void;
  onPreviewEmote?: (id: EmoteId) => void;
  onSetLobbyModelVisible?: (visible: boolean) => void;
  onSetLobbyCameraPreset?: (preset: LobbyCameraPreset) => void;
  onDeployMatch: () => void;
}

export function LobbyScreen({
  activeTab,
  onChangeTab,
  playerName,
  onChangePlayerName,
  playerUid,
  gameMode,
  onSelectGameMode,
  selectedChar,
  onSelectChar,
  selectedWeapon,
  onSelectWeapon,
  equippedSkins,
  onSelectSkin,
  unlockedGlooSkins,
  equippedGlooSkinId,
  onBuyGlooSkin,
  onSelectGlooSkin,
  selectedArmor,
  onSelectArmor,
  selectedZoneId,
  onSelectZoneId,
  selectedEmoteId,
  onSelectEmote,
  servers,
  selectedServerId,
  pingMs,
  settings,
  onToggleTouchMode,
  onOpenSettings,
  levelInfo,
  coins,
  careerStats,
  claimedMissions,
  onClaimMission,
  leaderboard,
  voiceState,
  onToggleMic,
  onToggleSpeaker,
  onToggleVoiceChannel,
  onPreviewEmote,
  onSetLobbyModelVisible,
  onSetLobbyCameraPreset,
  onDeployMatch,
}: LobbyScreenProps) {
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [armorySubTab, setArmorySubTab] = useState<'weapons' | 'gloo' | 'armor'>('weapons');
  const [weaponFilter, setWeaponFilter] = useState<ArmoryFilter>('ALL');
  const [reconMode, setReconMode] = useState<'satellite' | 'terrain3d'>('satellite');
  const [lobbyCamCloseUp, setLobbyCamCloseUp] = useState(false);
  const [activeLobbyEmote, setActiveLobbyEmote] = useState<EmoteSpec | null>(null);
  const [inspectedEmoteId, setInspectedEmoteId] = useState<EmoteId>(selectedEmoteId);
  const [inspectedGlooSkinId, setInspectedGlooSkinId] = useState<string>(equippedGlooSkinId);
  const [copiedOwnUid, setCopiedOwnUid] = useState(false);
  const [showUidSearch, setShowUidSearch] = useState(false);

  const handleCopyOwnUid = async () => {
    try {
      await navigator.clipboard.writeText(playerUid);
      setCopiedOwnUid(true);
      window.setTimeout(() => setCopiedOwnUid(false), 1600);
    } catch {
      // Clipboard blocked in frame
    }
  };

  useEffect(() => {
    setInspectedGlooSkinId(equippedGlooSkinId);
  }, [equippedGlooSkinId]);

  useEffect(() => {
    const show3d =
      activeTab === 'play' ||
      activeTab === 'characters' ||
      activeTab === 'emotes' ||
      (activeTab === 'armory' && armorySubTab === 'armor');
    onSetLobbyModelVisible?.(show3d);

    if (activeTab === 'characters') {
      onSetLobbyCameraPreset?.('character');
    } else if (activeTab === 'emotes') {
      onSetLobbyCameraPreset?.('emote');
    } else if (activeTab === 'armory' && armorySubTab === 'armor') {
      onSetLobbyCameraPreset?.('armory');
    } else if (activeTab === 'play') {
      onSetLobbyCameraPreset?.(lobbyCamCloseUp ? 'character' : 'lobby');
    }
  }, [activeTab, armorySubTab, lobbyCamCloseUp, onSetLobbyModelVisible, onSetLobbyCameraPreset]);

  useEffect(() => {
    if (!activeLobbyEmote) return;
    const t = window.setTimeout(() => setActiveLobbyEmote(null), activeLobbyEmote.durationSec * 1000);
    return () => window.clearTimeout(t);
  }, [activeLobbyEmote]);

  const playLobbyEmote = (emote: EmoteSpec) => {
    setActiveLobbyEmote(emote);
    onPreviewEmote?.(emote.id);
    if (isEmoteUnlocked(emote.id, levelInfo.level)) {
      onSelectEmote(emote.id);
    }
  };

  const activeServer = servers.find((s) => s.id === selectedServerId) ?? servers[0];
  const activeZone = DROP_ZONES.find((z) => z.id === selectedZoneId) ?? DROP_ZONES[0];
  const activeWeaponSpec = getEffectiveWeaponStats(selectedWeapon, equippedSkins);
  const activeWeaponSkin = getEquippedSkin(selectedWeapon, equippedSkins);
  const activeWeaponSkins = GUN_SKINS[selectedWeapon];
  const equippedGlooSkin = getGlooSkin(equippedGlooSkinId);
  const inspectedGlooSkin = getGlooSkin(inspectedGlooSkinId);
  const activeArmorSpec = ARMOR_SETS.find((a) => a.level === selectedArmor) ?? null;
  const mp40EvoSkin = GUN_SKINS.mp40.find((s) => s.id === LEVEL_60_EVO_SKIN_ID) ?? GUN_SKINS.mp40[0];
  const touchMode = settings.touchMode;
  const claimableMissionsCount = BHARAT_MISSIONS.filter(
    (m) => m.check(careerStats) && !claimedMissions.includes(m.id),
  ).length;

  const railItems: Array<{ id: LobbyTab; label: string; icon: typeof Home }> = [
    { id: 'play', label: 'LOBBY', icon: Home },
    { id: 'characters', label: 'CHARACTER', icon: UserCheck },
    { id: 'emotes', label: 'EMOTES', icon: Smile },
    { id: 'armory', label: 'ARMORY', icon: Crosshair },
    { id: 'recon', label: '3D INDIA MAP', icon: Globe },
    { id: 'leaderboard', label: 'RANKING', icon: Trophy },
  ];

  const damagePct = Math.min(100, Math.round((activeWeaponSpec.damage / 120) * 100));
  const rofPct = activeWeaponSpec.isMelee
    ? 45
    : Math.min(100, Math.round((130 / Math.max(65, activeWeaponSpec.fireRateMs)) * 100));
  const rangePct = Math.min(100, Math.round((activeWeaponSpec.range / 280) * 100));
  const accuracyPct = Math.min(100, Math.max(15, Math.round((1 - activeWeaponSpec.spread * 10) * 100)));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden select-none">
      {/* FREE FIRE MAX TOP BAR: Profile Crest & Level 60 Tracker (Left) + Custom Settings (Right) */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-b border-amber-400/20 bg-gradient-to-b from-[#0b0e14]/95 to-[#0b0e14]/82 px-3 py-2 sm:px-5">
        {/* Top-Left Player Profile Banner */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => onChangeTab('characters')}
            title="Switch Operator"
            className="relative shrink-0 overflow-hidden rounded-md border-2 border-amber-400 bg-slate-900 hover:border-amber-300"
          >
            <img
              src={selectedChar.portraitUrl}
              alt={selectedChar.name}
              referrerPolicy="no-referrer"
              className="h-12 w-11 object-cover object-top"
            />
            <span className="font-mono-tabular absolute right-0 bottom-0 left-0 bg-black/85 text-center text-[9px] font-bold text-amber-300">
              LV.{levelInfo.level}
            </span>
          </button>

          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={playerName}
                maxLength={18}
                onChange={(e) => onChangePlayerName(e.target.value)}
                aria-label="Player Callsign"
                className="w-32 sm:w-40 rounded border border-white/15 bg-white/5 px-2 py-0.5 text-sm font-bold tracking-wide text-white outline-none focus:border-amber-400"
              />
              <button
                onClick={() => setShowLevelModal(true)}
                className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-gradient-to-r from-amber-500/20 to-red-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 hover:border-amber-300"
              >
                <Crown className="h-3 w-3 text-amber-400" />
                <span>
                  {levelInfo.evoUnlocked
                    ? 'LV.60 EVO UNLOCKED'
                    : `LV.${levelInfo.level}/60 · MP40 EVO`}
                </span>
                {claimableMissionsCount > 0 && (
                  <span className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-black text-white">
                    {claimableMissionsCount}
                  </span>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
              <button
                onClick={() => void handleCopyOwnUid()}
                title="Click to Copy 10-Digit UID"
                className="font-mono-tabular inline-flex items-center gap-1 rounded border border-amber-400/35 bg-amber-500/12 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/25"
              >
                <span>UID: {playerUid}</span>
                {copiedOwnUid ? (
                  <Check className="h-2.5 w-2.5 text-emerald-400" />
                ) : (
                  <Copy className="h-2.5 w-2.5 text-amber-300" />
                )}
              </button>
              <button
                onClick={() => setShowUidSearch(true)}
                className="inline-flex items-center gap-1 rounded border border-amber-400 bg-amber-500 px-2 py-0.5 text-[10px] font-black tracking-wider text-slate-950 hover:bg-amber-400 whitespace-nowrap"
              >
                <Search className="h-2.5 w-2.5 stroke-[2.75]" />
                <span>SEARCH UID</span>
              </button>
              <span className="font-mono-tabular text-emerald-400 font-semibold">
                {activeServer?.name ?? 'Mumbai Central'} · {pingMs}ms
              </span>
              <span className="text-slate-600">|</span>
              <button
                onClick={() => setShowLevelModal(true)}
                className="flex items-center gap-1.5 text-[10px] text-slate-300 hover:text-amber-300"
              >
                <span>XP {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp}</span>
                <span className="inline-block h-1.5 w-16 overflow-hidden rounded bg-slate-800">
                  <span
                    className="block h-full bg-amber-400"
                    style={{ width: `${levelInfo.progressPct}%` }}
                  />
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Top-Right Voice Mic, Currencies, Controls Mode & Custom Settings */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Live Voice Chat Mic + Speaker + Squad/All Channel */}
          <div className="relative flex items-center gap-1 rounded border border-white/15 bg-[#101622] p-0.5 text-[11px]">
            <button
              onClick={onToggleMic}
              title={voiceState.micEnabled ? 'Turn Mic OFF' : 'Turn Mic ON to Talk'}
              className={`flex items-center gap-1 rounded px-2 py-1 font-bold transition-colors whitespace-nowrap ${
                voiceState.micEnabled
                  ? voiceState.localSpeaking
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {voiceState.micEnabled ? (
                <Mic className="h-3.5 w-3.5" />
              ) : (
                <MicOff className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span>{voiceState.micEnabled ? 'Mic ON' : 'Mic OFF'}</span>
            </button>

            <button
              onClick={onToggleVoiceChannel}
              title="Switch Voice Channel between Squad and All"
              className="rounded border border-white/10 bg-white/5 px-1.5 py-1 text-[10px] font-bold uppercase text-amber-300 hover:bg-white/10"
            >
              {voiceState.channel === 'squad' ? 'Squad' : 'All'}
            </button>

            <button
              onClick={onToggleSpeaker}
              title={voiceState.speakerMuted ? 'Unmute Voice Speaker' : 'Mute Voice Speaker'}
              className={`rounded p-1 transition-colors ${
                voiceState.speakerMuted
                  ? 'bg-red-500/20 text-red-300'
                  : 'text-sky-300 hover:bg-white/10'
              }`}
            >
              {voiceState.speakerMuted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Headphones className="h-3.5 w-3.5" />
              )}
            </button>

            {voiceState.activeSpeakers.length > 0 && (
              <span className="hidden lg:inline-block rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                {voiceState.activeSpeakers[0].name} speaking
              </span>
            )}

            {voiceState.error && (
              <span className="absolute top-full right-0 mt-1 rounded border border-red-400/50 bg-[#1a0c10] px-2 py-1 text-[10px] font-semibold text-red-300 whitespace-nowrap shadow-lg">
                {voiceState.error}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <div className="hidden xl:flex items-center gap-1.5 rounded border border-sky-400/35 bg-[#101827] px-2.5 py-1">
              <span className="inline-block h-2.5 w-2.5 rotate-45 bg-sky-400" />
              <span className="font-mono-tabular font-bold text-white">1,250</span>
            </div>
            <div
              title={`Har 1 Kill par +${COINS_PER_KILL} Coins milenge!`}
              className="flex items-center gap-1.5 rounded border border-amber-400/45 bg-[#19150d] px-2.5 py-1"
            >
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono-tabular font-bold text-amber-300">
                {coins.toLocaleString()}
              </span>
              <span className="hidden sm:inline text-[9px] font-bold text-emerald-400">
                +{COINS_PER_KILL}/Kill
              </span>
            </div>
          </div>

          <button
            onClick={onToggleTouchMode}
            className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              touchMode
                ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">{touchMode ? 'Touch HUD' : 'PC Controls'}</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 rounded border border-amber-400/45 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500 hover:text-slate-950 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Settings</span>
          </button>

          <div className="hidden md:flex flex-col items-end pl-1 leading-tight">
            <span className="font-display text-sm font-black tracking-wider text-amber-400 whitespace-nowrap">
              INDUS FIRE
            </span>
            <span className="text-[9px] font-bold tracking-widest text-slate-400 uppercase whitespace-nowrap">
              BHARAT ROYALE
            </span>
          </div>
        </div>
      </header>

      {/* Level 60 MP40 Evo Milestone & Bharat Missions Modal */}
      {showLevelModal && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5">
          <div className="flex max-h-[90vh] w-[min(740px,95vw)] flex-col overflow-hidden rounded-xl border border-amber-400/45 bg-[#0b0e14] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#1a0d0a] to-[#0e1522] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Award className="h-5 w-5 text-amber-400" />
                <div>
                  <h2 className="font-display text-base font-black tracking-wide text-white uppercase">
                    Level Progression & MP40 Evo Reward
                  </h2>
                  <p className="text-[11px] text-amber-300/90">
                    Level 60 par MP40 Predatory Cobra EVO Skin unlock hogi!
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowLevelModal(false)}
                className="rounded border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:bg-red-500/25 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              {/* Level 50 Laugh Emote + Level 60 MP40 Evo Milestone Showcase */}
              <div className="rounded-xl border border-rose-500/40 bg-gradient-to-r from-[#240a14] via-[#130e1c] to-[#0b0e14] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white">
                        LEVEL 50 FREE EMOTE
                      </span>
                      <span className="font-bold text-rose-300">
                        {levelInfo.laughEmoteUnlocked
                          ? 'UNLOCKED!'
                          : `${Math.max(0, LEVEL_FOR_LAUGH_EMOTE - levelInfo.level)} Levels Left`}
                      </span>
                    </div>
                    <h3 className="font-display mt-1 text-base font-black text-white">
                      Hasna Taunt (LOL) — Free Laughing Emote 😂
                    </h3>
                    <p className="text-[11px] text-slate-300">
                      Level jaise-jaise increase hota hai, free Emotes unlock hote hain — Level 50 par iconic Laughing Emote milta hai!
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setInspectedEmoteId('laugh');
                      setShowLevelModal(false);
                      onChangeTab('emotes');
                    }}
                    className="rounded-md border border-rose-400/50 bg-rose-500/20 px-3 py-1.5 text-[11px] font-bold text-rose-200 hover:bg-rose-500 hover:text-white whitespace-nowrap shrink-0"
                  >
                    View Emote Vault
                  </button>
                </div>

                {/* 7-Step Level Emote Ladder */}
                <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
                  {EMOTES.map((em) => {
                    const unlocked = isEmoteUnlocked(em.id, levelInfo.level);
                    return (
                      <div
                        key={em.id}
                        className={`rounded border px-2 py-1.5 text-[10px] ${
                          unlocked
                            ? 'border-emerald-400/40 bg-emerald-500/12 text-white'
                            : 'border-white/10 bg-black/40 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span style={{ color: em.accentColor }}>LV.{em.unlockLevel}</span>
                          <span>{unlocked ? 'OPEN' : 'LOCK'}</span>
                        </div>
                        <div className="mt-0.5 truncate font-semibold">{em.name}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-red-500/40 bg-gradient-to-br from-[#1f0909] via-[#120b14] to-[#0b0e14] p-4 sm:grid-cols-[240px_1fr]">
                <WeaponArt weaponId="mp40" skin={mp40EvoSkin} className="h-32 rounded-lg border border-amber-400/50" />
                <div className="flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-black text-amber-200">
                        LEVEL 60 REWARD
                      </span>
                      <span className="font-bold text-amber-300">
                        {levelInfo.evoUnlocked ? 'UNLOCKED!' : `${Math.max(0, LEVEL_FOR_EVO_MP40 - levelInfo.level)} Levels Left`}
                      </span>
                    </div>
                    <h3 className="font-display mt-1 text-lg font-black text-white">
                      MP40 — {mp40EvoSkin.name}
                    </h3>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {mp40EvoSkin.perks.map((p) => (
                        <span
                          key={p}
                          className="rounded border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-white">Current Level: LV.{levelInfo.level} / 60</span>
                      <span className="font-mono-tabular text-amber-300">
                        {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to LV.{levelInfo.level + 1}
                      </span>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 transition-all"
                        style={{
                          width: `${Math.min(100, Math.round((levelInfo.level / LEVEL_FOR_EVO_MP40) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>

                  {levelInfo.evoUnlocked && (
                    <button
                      onClick={() => {
                        onSelectWeapon('mp40');
                        onSelectSkin('mp40', LEVEL_60_EVO_SKIN_ID);
                        setShowLevelModal(false);
                        onChangeTab('armory');
                      }}
                      className="rounded-md bg-gradient-to-r from-amber-500 to-red-500 px-4 py-2 text-xs font-black tracking-wider text-slate-950 hover:brightness-110"
                    >
                      EQUIP MP40 PREDATORY COBRA EVO
                    </button>
                  )}
                </div>
              </div>

              {/* Career Stats */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-lg border border-white/10 bg-[#111724] p-2.5">
                  <div className="text-[10px] text-slate-400">Matches</div>
                  <div className="font-mono-tabular text-base font-black text-white">{careerStats.matchesPlayed}</div>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#111724] p-2.5">
                  <div className="text-[10px] text-slate-400">Eliminations</div>
                  <div className="font-mono-tabular text-base font-black text-amber-400">{careerStats.totalKills}</div>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#111724] p-2.5">
                  <div className="text-[10px] text-slate-400">Headshots</div>
                  <div className="font-mono-tabular text-base font-black text-red-400">{careerStats.totalHeadshots}</div>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#111724] p-2.5">
                  <div className="text-[10px] text-slate-400">BOOYAHs</div>
                  <div className="font-mono-tabular text-base font-black text-emerald-400">{careerStats.totalBooyahs}</div>
                </div>
              </div>

              {/* Bharat Missions */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-bold text-white uppercase tracking-wider">
                    Bharat XP Missions (Play Matches to Level Up Fast)
                  </span>
                  <span className="text-[11px] text-slate-400">Every match also grants Combat + Rank XP</span>
                </div>
                <div className="space-y-2">
                  {BHARAT_MISSIONS.map((mission) => {
                    const completed = mission.check(careerStats);
                    const claimed = claimedMissions.includes(mission.id);
                    return (
                      <div
                        key={mission.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#111724] p-3"
                      >
                        <div>
                          <div className="font-bold text-white">{mission.title}</div>
                          <div className="text-[11px] text-slate-400">{mission.desc}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular rounded border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                            +{mission.xpReward} XP
                          </span>
                          {claimed ? (
                            <span className="rounded bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300">
                              Claimed
                            </span>
                          ) : completed ? (
                            <button
                              onClick={() => onClaimMission(mission.id)}
                              className="rounded bg-amber-500 px-3 py-1 text-[11px] font-black text-slate-950 hover:bg-amber-400"
                            >
                              CLAIM XP
                            </button>
                          ) : (
                            <span className="rounded bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-400">
                              In Progress
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN BODY: Left Vertical Free Fire MAX Menu Rail + Active View */}
      <div className="relative flex flex-1 min-h-0 flex-col md:flex-row">
        {/* Mobile Top Navigation Strip */}
        <nav className="pointer-events-auto flex md:hidden items-center gap-1 overflow-x-auto border-b border-white/10 bg-[#0b0e14]/90 px-2 py-1.5">
          {railItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeTab(item.id)}
                className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-bold whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setShowUidSearch(true)}
            className="flex items-center gap-1 rounded border border-amber-400 bg-amber-500/20 px-2 py-1 text-[11px] font-black text-amber-300 whitespace-nowrap shrink-0"
          >
            <Search className="h-3.5 w-3.5" />
            <span>SEARCH UID</span>
          </button>
        </nav>

        {/* Desktop Left Vertical Free Fire MAX Menu Rail */}
        <aside className="pointer-events-auto hidden md:flex w-24 shrink-0 flex-col justify-center gap-2 border-r border-white/10 bg-gradient-to-r from-[#0b0e14]/92 to-[#0b0e14]/65 px-2 py-4">
          {railItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeTab(item.id)}
                className={`group flex flex-col items-center justify-center gap-1 rounded-md border py-2.5 px-1 transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-amber-400 bg-gradient-to-b from-amber-500/30 to-orange-600/25 text-amber-300 shadow-lg'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-amber-400/45 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-amber-400' : 'text-slate-300 group-hover:text-amber-300'}`} />
                <span className="text-[10px] font-bold tracking-wider">{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setShowUidSearch(true)}
            className="group flex flex-col items-center justify-center gap-1 rounded-md border border-amber-400/70 bg-gradient-to-b from-amber-500/25 to-orange-600/20 py-2.5 px-1 text-amber-300 transition-all hover:bg-amber-500 hover:text-slate-950 whitespace-nowrap shrink-0"
          >
            <Search className="h-5 w-5" />
            <span className="text-[10px] font-black tracking-wider">SEARCH UID</span>
          </button>
        </aside>

        {/* CENTER & RIGHT CONTENT AREA */}
        <div className="relative flex-1 min-h-0 overflow-hidden">
          {/* PLAY TAB (FREE FIRE MAX LOBBY + PHOTOREALISTIC HUMAN OPERATOR STAGE) */}
          {activeTab === 'play' && (
            <div className="pointer-events-none flex h-full w-full flex-col justify-between gap-3 overflow-y-auto p-3 md:block md:overflow-visible md:p-0">
              {/* CENTER LIVE 3D CHARACTER STAGE CONTROLS */}
              <div className="pointer-events-none relative mx-auto flex w-full max-w-[340px] flex-col items-center md:absolute md:inset-y-2 md:left-[28%] md:w-[320px] md:-translate-x-1/4 md:justify-end md:pb-5">
                {/* 3D Camera Framing Switcher */}
                <div className="pointer-events-auto mb-2 flex items-center gap-1 rounded-md border border-white/15 bg-[#0b0e14]/88 p-0.5 text-[10px]">
                  <button
                    onClick={() => setLobbyCamCloseUp(false)}
                    className={`flex items-center gap-1 rounded px-2.5 py-1 font-bold transition-colors ${
                      !lobbyCamCloseUp
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Box className="h-3 w-3" />
                    3D Full Body
                  </button>
                  <button
                    onClick={() => setLobbyCamCloseUp(true)}
                    className={`flex items-center gap-1 rounded px-2.5 py-1 font-bold transition-colors ${
                      lobbyCamCloseUp
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <UserCheck className="h-3 w-3" />
                    3D Close-Up
                  </button>
                </div>

                <div className="pointer-events-none flex w-full flex-col items-center justify-end md:min-h-[340px]">
                  {activeLobbyEmote && (
                    <div
                      className="mb-auto mt-2 rounded-xl border-2 px-3.5 py-1.5 text-center shadow-[0_0_24px_rgba(245,158,11,0.45)]"
                      style={{
                        borderColor: activeLobbyEmote.accentColor,
                        backgroundColor: '#0b0e14f2',
                      }}
                    >
                      <div className="flex items-center justify-center gap-1.5 text-xs font-black tracking-wide text-white">
                        <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                        <span>{activeLobbyEmote.cueText}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] font-bold text-amber-300">
                        "{activeLobbyEmote.spokenLine}"
                      </div>
                    </div>
                  )}

                  <div className="mt-auto flex items-center gap-2 rounded-md border border-amber-400/35 bg-[#070a10]/88 px-3 py-1 shadow-lg">
                    <span
                      className="text-[10px] font-black tracking-wider uppercase"
                      style={{ color: selectedChar.accentCss }}
                    >
                      {selectedChar.unitBadge} · {selectedChar.name}
                    </span>
                    <span className="text-[10px] text-slate-400">·</span>
                    <span className="text-[10px] font-semibold text-amber-300">
                      Drag to Rotate 3D Character
                    </span>
                  </div>
                </div>

                {/* Quick Lobby Emote Triggers */}
                <div className="pointer-events-auto mt-2 flex flex-wrap items-center justify-center gap-1 rounded-lg border border-white/12 bg-[#0b0e14]/90 px-2 py-1.5">
                  {EMOTES.slice(0, 5).map((em) => {
                    const unlocked = isEmoteUnlocked(em.id, levelInfo.level);
                    return (
                      <button
                        key={em.id}
                        onClick={() => {
                          if (unlocked) {
                            playLobbyEmote(em);
                          } else {
                            setInspectedEmoteId(em.id);
                            onChangeTab('emotes');
                          }
                        }}
                        title={unlocked ? em.name : `Unlocks at Level ${em.unlockLevel}`}
                        className={`flex items-center gap-1 rounded px-2 py-1 text-[10px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                          activeLobbyEmote?.id === em.id
                            ? 'bg-amber-500 text-slate-950'
                            : unlocked
                              ? 'bg-white/10 text-slate-100 hover:bg-amber-500/25'
                              : 'bg-black/40 text-slate-400 hover:text-rose-300'
                        }`}
                      >
                        {!unlocked && <Lock className="h-2.5 w-2.5 text-rose-400" />}
                        <span>{em.id === 'laugh' ? 'Laugh LV.50' : em.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                  <button
                    onClick={() => onChangeTab('emotes')}
                    className="rounded border border-amber-400/40 bg-amber-500/15 px-2 py-1 text-[10px] font-bold text-amber-300 hover:bg-amber-500 hover:text-slate-950"
                  >
                    All Emotes
                  </button>
                </div>
              </div>

              {/* Bottom-Left Equipped Loadout Stack */}
              <div className="pointer-events-auto flex flex-col gap-2 md:absolute md:bottom-4 md:left-4 md:w-72">
                {/* Active Skill Card */}
                <button
                  onClick={() => onChangeTab('characters')}
                  className="flex items-center gap-2.5 rounded-md border border-white/15 bg-[#0b0e14]/88 p-2.5 text-left hover:border-amber-400/60 transition-colors"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-amber-400/45 bg-amber-500/15 text-amber-400">
                    <Flame className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold tracking-wider text-amber-400 uppercase">
                      Active Skill · {selectedChar.name}
                    </div>
                    <div className="text-xs font-bold text-white truncate">
                      {selectedChar.skillName}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {selectedChar.skillDesc}
                    </div>
                  </div>
                </button>

                {/* Weapon + Gloo Skin + Armor Mini Cards */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => {
                      setArmorySubTab('weapons');
                      onChangeTab('armory');
                    }}
                    className="flex flex-col overflow-hidden rounded-md border border-white/15 bg-[#0b0e14]/88 text-left hover:border-amber-400/60 transition-colors"
                  >
                    <WeaponArt weaponId={selectedWeapon} skin={activeWeaponSkin} compact className="h-12 w-full" />
                    <div className="p-1.5">
                      <div className="text-[8px] font-bold text-amber-400 uppercase truncate">
                        {activeWeaponSkin.isEvo ? 'EVO SKIN' : activeWeaponSkin.name}
                      </div>
                      <div className="text-[11px] font-bold text-white truncate">{activeWeaponSpec.name}</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setArmorySubTab('gloo');
                      onChangeTab('armory');
                    }}
                    className="flex flex-col overflow-hidden rounded-md border border-sky-400/35 bg-[#0b0e14]/88 text-left hover:border-sky-400 transition-colors"
                  >
                    <GlooWallArt skin={equippedGlooSkin} compact className="h-12 w-full" />
                    <div className="p-1.5">
                      <div className="text-[8px] font-bold text-sky-400 uppercase truncate">
                        Gloo Skin
                      </div>
                      <div className="text-[11px] font-bold text-white truncate">{equippedGlooSkin.name}</div>
                    </div>
                  </button>

                  <div className="flex flex-col justify-between rounded-md border border-white/15 bg-[#0b0e14]/88 p-1.5 text-left">
                    <button
                      onClick={() => {
                        setArmorySubTab('armor');
                        onChangeTab('armory');
                      }}
                      className="flex w-full items-center justify-between text-left hover:opacity-90"
                    >
                      <div>
                        <div className="text-[8px] font-bold text-sky-400 uppercase">3D Armor</div>
                        <div className="text-[11px] font-bold text-white truncate">
                          {activeArmorSpec ? `Lv.${activeArmorSpec.level}` : 'None'}
                        </div>
                      </div>
                      <Shield className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                    </button>
                    <div className="mt-1 grid grid-cols-4 gap-0.5">
                      {([0, 1, 2, 3] as const).map((lv) => {
                        const active = selectedArmor === lv;
                        return (
                          <button
                            key={lv}
                            onClick={() => onSelectArmor(lv)}
                            className={`rounded py-0.5 text-[9px] font-black transition-colors ${
                              active
                                ? 'bg-sky-400 text-slate-950'
                                : 'bg-white/8 text-slate-300 hover:bg-white/15'
                            }`}
                          >
                            {lv === 0 ? '0' : `L${lv}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Top-Right: Real India Google Satellite Map Card */}
              <div className="pointer-events-auto h-[310px] w-full shrink-0 md:absolute md:top-3 md:right-12 md:h-[340px] md:w-[min(435px,36vw)]">
                <RealIndiaMapRecon
                  selectedZoneId={selectedZoneId}
                  onSelectZoneId={onSelectZoneId}
                  onDeployMatch={onDeployMatch}
                  compact
                  onOpenFullMap={() => onChangeTab('recon')}
                />
              </div>

              {/* Bottom-Right: BR & CS Mode Selector + State Selector + Giant Glowing START Button */}
              <div className="pointer-events-auto flex flex-col gap-2 md:absolute md:right-12 md:bottom-4 md:w-[min(350px,32vw)]">
                {/* BR vs CS Game Mode Selector */}
                <div className="grid grid-cols-2 gap-1.5 rounded-md border border-white/15 bg-[#0b0e14]/92 p-1">
                  <button
                    onClick={() => onSelectGameMode('br')}
                    className={`flex flex-col items-start rounded px-2.5 py-1.5 text-left transition-colors ${
                      gameMode === 'br'
                        ? 'border border-amber-400 bg-gradient-to-r from-amber-500/25 to-orange-500/20 text-white'
                        : 'border border-transparent bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between text-xs font-black tracking-wide">
                      <span className={gameMode === 'br' ? 'text-amber-300' : 'text-white'}>
                        BR SQUAD
                      </span>
                      <Users className="h-3.5 w-3.5 text-amber-400" />
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-300">
                      40m · Zone 20m · 4 Players Team
                    </div>
                  </button>

                  <button
                    onClick={() => onSelectGameMode('cs')}
                    className={`flex flex-col items-start rounded px-2.5 py-1.5 text-left transition-colors ${
                      gameMode === 'cs'
                        ? 'border border-sky-400 bg-gradient-to-r from-sky-500/25 to-cyan-500/20 text-white'
                        : 'border border-transparent bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between text-xs font-black tracking-wide">
                      <span className={gameMode === 'cs' ? 'text-sky-300' : 'text-white'}>
                        CS 4 vs 4
                      </span>
                      <Swords className="h-3.5 w-3.5 text-sky-400" />
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-300">
                      5m Match · 4v4 Clash Squad
                    </div>
                  </button>
                </div>

                {/* India Map Selector Card */}
                <button
                  onClick={() => onChangeTab('recon')}
                  className="flex items-center justify-between gap-3 rounded-md border border-amber-400/45 bg-gradient-to-r from-[#131924]/95 to-[#1f170f]/95 px-3.5 py-2 text-left hover:border-amber-300 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-amber-400 uppercase">
                      <MapPin className="h-3 w-3" />
                      <span>
                        {gameMode === 'br'
                          ? `BR BATTLE ROYALE · ${DROP_ZONES.length} STATES`
                          : `CS 4v4 ARENA · ${activeZone.stateName.toUpperCase()}`}
                      </span>
                    </div>
                    <div className="font-display mt-0.5 text-base font-bold text-white truncate">
                      {activeZone.stateName} — {activeZone.cityState.split(',')[0]}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">
                      {gameMode === 'br'
                        ? '4-Player Squad · 40 Min · Zone @ 20 Min'
                        : '5 Min Clash · 4 vs 4 Direct Combat'}
                    </div>
                  </div>
                  <Globe className="h-5 w-5 shrink-0 text-amber-400" />
                </button>

                {/* Giant Glowing START Button */}
                <button
                  onClick={onDeployMatch}
                  className="flex w-full items-center justify-center gap-2.5 rounded-md border-2 border-amber-300 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400 py-3.5 text-lg font-black tracking-widest text-slate-950 shadow-[0_0_28px_rgba(245,158,11,0.45)] hover:brightness-110 active:scale-[0.99] transition-all whitespace-nowrap shrink-0"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>{gameMode === 'br' ? 'START BR' : 'START CS 4v4'}</span>
                </button>
              </div>
            </div>
          )}

          {/* CHARACTERS TAB — Live Interactive 3D Character Center Stage */}
          {activeTab === 'characters' && (
            <div className="pointer-events-none flex h-full flex-col justify-between gap-3 p-3 sm:p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="pointer-events-auto w-[min(365px,100%)] rounded-xl border border-amber-400/35 bg-[#0b0e14]/90 p-3.5 shadow-xl">
                  <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2">
                    <div>
                      <div className="text-[10px] font-bold tracking-wider text-amber-400 uppercase">
                        3D OPERATOR · {selectedChar.unitBadge} · {selectedChar.origin}
                      </div>
                      <h2 className="font-display text-xl font-bold text-white">
                        {selectedChar.name} — {selectedChar.role}
                      </h2>
                    </div>
                    <span className="flex items-center gap-1 rounded border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 shrink-0">
                      <CheckCircle2 className="h-3 w-3" />
                      Active
                    </span>
                  </div>

                  <div className="mt-2.5 rounded-lg border border-white/10 bg-white/5 p-2.5 text-xs">
                    <div className="font-semibold text-amber-300">
                      Tactical Skill: {selectedChar.skillName}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300">{selectedChar.skillDesc}</p>
                    <div className="font-mono-tabular mt-2 flex flex-wrap gap-3 text-[10px] text-slate-400">
                      <span>Cooldown: {selectedChar.cooldownSec}s</span>
                      <span>Duration: {selectedChar.durationSec}s</span>
                      <span>
                        Kit: {activeWeaponSpec.name} +{' '}
                        {activeArmorSpec ? `Lv.${activeArmorSpec.level}` : 'Base'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => onSetLobbyCameraPreset?.('character')}
                      className="rounded-md border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25"
                    >
                      Face Close-Up
                    </button>
                    <button
                      onClick={() => onSetLobbyCameraPreset?.('lobby')}
                      className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/15"
                    >
                      Full Body 3D
                    </button>
                    <button
                      onClick={onDeployMatch}
                      className="ml-auto rounded-md bg-amber-500 px-4 py-1.5 text-xs font-black tracking-wider text-slate-950 hover:bg-amber-400"
                    >
                      START MATCH
                    </button>
                  </div>
                </div>

                <div className="pointer-events-none hidden md:flex items-center gap-2 rounded-md border border-amber-400/30 bg-[#0b0e14]/82 px-3 py-1.5 text-[11px] font-semibold text-amber-300">
                  <Box className="h-3.5 w-3.5" />
                  <span>Drag 3D Character to Inspect 360°</span>
                </div>
              </div>

              <div className="pointer-events-auto mx-auto grid w-[min(980px,100%)] grid-cols-2 gap-2 sm:grid-cols-4">
                {CHARACTERS.map((ch) => {
                  const active = ch.id === selectedChar.id;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => onSelectChar(ch)}
                      className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/22'
                          : 'border-white/12 bg-[#0b0e14]/90 hover:bg-white/10'
                      }`}
                    >
                      <img
                        src={ch.portraitUrl}
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        className="h-12 w-10 shrink-0 rounded border border-white/15 object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 text-xs">
                          <span className="font-bold text-white truncate">{ch.name}</span>
                          <span className="text-[9px] font-bold text-amber-400 shrink-0">
                            {ch.unitBadge}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-400 truncate">
                          {ch.role} · {ch.origin}
                        </div>
                        <div className="mt-0.5 text-[10px] font-medium text-amber-300 truncate">
                          {ch.skillName}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* EMOTES VAULT TAB — Live 3D Character Performs Emotes Center Stage */}
          {activeTab === 'emotes' && (() => {
            const inspected = EMOTES.find((e) => e.id === inspectedEmoteId) ?? EMOTES[0];
            const inspectedUnlocked = isEmoteUnlocked(inspected.id, levelInfo.level);
            const isEquippedQuick = selectedEmoteId === inspected.id;
            return (
              <div className="pointer-events-none flex h-full flex-col justify-between gap-3 p-3 sm:p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="pointer-events-auto w-[min(380px,100%)] rounded-xl border border-amber-400/35 bg-[#0b0e14]/90 p-3.5 shadow-xl">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                      <div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase">
                          <span style={{ color: inspected.accentColor }}>{inspected.hindiTag}</span>
                          <span className="text-slate-500">·</span>
                          <span className="text-amber-300">
                            {inspected.id === 'laugh'
                              ? 'LV.50 LAUGH MILESTONE'
                              : `FREE AT LV.${inspected.unlockLevel}`}
                          </span>
                        </div>
                        <h2 className="font-display text-xl font-bold text-white">
                          {inspected.name}
                        </h2>
                      </div>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-bold ${
                          inspectedUnlocked
                            ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {inspectedUnlocked
                          ? isEquippedQuick
                            ? 'Equipped [B]'
                            : 'Unlocked'
                          : `LV.${inspected.unlockLevel}`}
                      </span>
                    </div>

                    {activeLobbyEmote?.id === inspected.id && (
                      <div
                        className="mt-2 rounded-lg border px-3 py-1.5 text-xs font-bold text-white"
                        style={{
                          borderColor: inspected.accentColor,
                          backgroundColor: '#111622',
                        }}
                      >
                        <div className="flex items-center gap-1.5">
                          <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                          <span>{inspected.cueText}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-amber-300">
                          "{inspected.spokenLine}"
                        </div>
                      </div>
                    )}

                    <p className="mt-2 text-[11px] leading-relaxed text-slate-300">{inspected.description}</p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => playLobbyEmote(inspected)}
                        className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
                      >
                        <Smile className="h-3.5 w-3.5" />
                        Play 3D Emote
                      </button>

                      {inspectedUnlocked ? (
                        <button
                          onClick={() => onSelectEmote(inspected.id)}
                          disabled={isEquippedQuick}
                          className={`rounded-md border px-3 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 ${
                            isEquippedQuick
                              ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                              : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                          }`}
                        >
                          {isEquippedQuick ? 'Quick Slot [B]' : 'Equip [B]'}
                        </button>
                      ) : (
                        <button
                          onClick={() => setShowLevelModal(true)}
                          className="rounded-md border border-rose-400/50 bg-rose-500/15 px-3 py-1.5 text-[11px] font-bold text-rose-200 hover:bg-rose-500/30 whitespace-nowrap shrink-0"
                        >
                          Reach LV.{inspected.unlockLevel}
                        </button>
                      )}

                      <button
                        onClick={() => onChangeTab('play')}
                        className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
                      >
                        Lobby
                      </button>
                    </div>
                  </div>

                  <div className="pointer-events-none hidden md:flex items-center gap-2 rounded-md border border-amber-400/30 bg-[#0b0e14]/82 px-3 py-1.5 text-[11px] font-semibold text-amber-300">
                    <Smile className="h-3.5 w-3.5" />
                    <span>3D Emote Stage · Drag to Rotate {selectedChar.name}</span>
                  </div>
                </div>

                {/* All 7 Free Level-Unlocked Emotes */}
                <div className="pointer-events-auto mx-auto grid w-[min(980px,100%)] grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {EMOTES.map((em) => {
                    const unlocked = isEmoteUnlocked(em.id, levelInfo.level);
                    const active = em.id === inspected.id;
                    const isQuick = em.id === selectedEmoteId;
                    const isLaughMilestone = em.id === 'laugh';
                    return (
                      <button
                        key={em.id}
                        onClick={() => {
                          setInspectedEmoteId(em.id);
                          playLobbyEmote(em);
                        }}
                        className={`flex flex-col justify-between rounded-lg border p-2.5 text-left transition-all ${
                          active
                            ? 'border-amber-400 bg-amber-500/20'
                            : isLaughMilestone
                              ? 'border-rose-400/45 bg-[#1b0b12]/90 hover:border-rose-300'
                              : 'border-white/12 bg-[#0b0e14]/90 hover:bg-white/10'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 text-[9px] font-black uppercase">
                            <span style={{ color: em.accentColor }}>LV.{em.unlockLevel}</span>
                            {unlocked ? (
                              <span className="text-emerald-300">
                                {isQuick ? 'EQP' : 'FREE'}
                              </span>
                            ) : (
                              <Lock className="h-3 w-3 text-rose-400" />
                            )}
                          </div>
                          <div className="mt-1 text-xs font-bold text-white truncate">{em.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">{em.hindiTag}</div>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between border-t border-white/10 pt-1 text-[9px] font-semibold">
                          <span className="text-amber-300 truncate">{em.cueText}</span>
                          <span className="text-slate-400 shrink-0">{em.durationSec}s</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* ARMORY TAB (ALL 15 FREE FIRE INDIAN GUNS + SKINS + LEVEL 60 MP40 EVO) */}
          {activeTab === 'armory' && (
            <div
              className={
                armorySubTab === 'armor'
                  ? 'pointer-events-none flex h-full flex-col justify-between gap-3 p-3 sm:p-4'
                  : 'pointer-events-auto flex h-full flex-col justify-between gap-3 overflow-y-auto p-3 sm:p-4'
              }
            >
              <div
                className={
                  armorySubTab === 'armor'
                    ? 'pointer-events-auto w-[min(360px,100%)] rounded-xl border border-sky-400/35 bg-[#0b0e14]/90 p-3.5'
                    : 'mx-auto w-[min(980px,100%)] rounded-xl border border-amber-400/30 bg-[#0b0e14]/94 p-4'
                }
              >
                {armorySubTab === 'weapons' ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[310px_1fr]">
                      <div className="relative overflow-hidden rounded-lg border border-amber-400/35 bg-black">
                        <WeaponArt weaponId={selectedWeapon} skin={activeWeaponSkin} className="h-44 w-full" />
                        <div className="flex items-center justify-between border-t border-white/10 bg-[#0b0e14]/95 px-3 py-1.5 text-[11px] font-semibold">
                          <span className="text-amber-300">
                            {activeWeaponSpec.category} · {activeWeaponSpec.caliber}
                          </span>
                          <span className="text-slate-300 truncate">{activeWeaponSkin.name}</span>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h2 className="font-display text-xl font-bold text-white">
                              {activeWeaponSpec.name}{' '}
                              <span className="text-sm font-semibold text-amber-300">
                                — {activeWeaponSkin.name}
                              </span>
                            </h2>
                            <p className="mt-0.5 text-slate-400">{activeWeaponSpec.description}</p>
                          </div>
                          <span className="flex items-center gap-1 rounded border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 shrink-0">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Equipped for Drop
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-1">
                          <div>
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-400">Damage ({activeWeaponSpec.damage})</span>
                              <span className="font-mono-tabular text-amber-300">
                                HS {activeWeaponSpec.headshotMult}x
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded bg-slate-800">
                              <div className="h-full bg-amber-400" style={{ width: `${damagePct}%` }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-400">Fire Rate</span>
                              <span className="font-mono-tabular text-sky-300">
                                {activeWeaponSpec.fireRateMs}ms
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded bg-slate-800">
                              <div className="h-full bg-sky-400" style={{ width: `${rofPct}%` }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-400">Range</span>
                              <span className="font-mono-tabular text-emerald-300">
                                {activeWeaponSpec.range}m
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded bg-slate-800">
                              <div className="h-full bg-emerald-400" style={{ width: `${rangePct}%` }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-400">Mag / Reload</span>
                              <span className="font-mono-tabular text-slate-200">
                                {activeWeaponSpec.magSize} rds · {activeWeaponSpec.reloadSec}s
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded bg-slate-800">
                              <div className="h-full bg-purple-400" style={{ width: `${accuracyPct}%` }} />
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-slate-300">
                          <span className="text-slate-400">Attachments:</span>
                          {activeWeaponSpec.attachments.map((att) => (
                            <span
                              key={att}
                              className="rounded border border-white/12 bg-white/5 px-2 py-0.5"
                            >
                              {att}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Gun Skins Selector for Selected Weapon */}
                    <div className="border-t border-white/10 pt-3">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 font-bold text-amber-300 uppercase tracking-wider">
                          <Sparkles className="h-3.5 w-3.5" />
                          {activeWeaponSpec.name} Gun Skins ({activeWeaponSkins.length})
                        </span>
                        {selectedWeapon === 'mp40' && !levelInfo.evoUnlocked && (
                          <button
                            onClick={() => setShowLevelModal(true)}
                            className="rounded border border-red-400/50 bg-red-500/15 px-2.5 py-0.5 text-[11px] font-bold text-red-200 hover:bg-red-500/25"
                          >
                            Predatory Cobra EVO unlocks at LV.60 (Current LV.{levelInfo.level})
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {activeWeaponSkins.map((skin) => {
                          const isEquipped = activeWeaponSkin.id === skin.id;
                          const isLocked =
                            typeof skin.unlockLevel === 'number' && levelInfo.level < skin.unlockLevel;
                          return (
                            <button
                              key={skin.id}
                              onClick={() => {
                                if (isLocked) {
                                  setShowLevelModal(true);
                                } else {
                                  onSelectSkin(selectedWeapon, skin.id);
                                }
                              }}
                              className={`flex flex-col overflow-hidden rounded-lg border text-left transition-all ${
                                isEquipped
                                  ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_16px_rgba(245,158,11,0.22)]'
                                  : isLocked
                                    ? 'border-red-500/35 bg-[#190c0e]/90 hover:border-red-400/70'
                                    : 'border-white/12 bg-white/5 hover:border-white/30 hover:bg-white/10'
                              }`}
                            >
                              <WeaponArt weaponId={selectedWeapon} skin={skin} className="h-20 w-full" />
                              <div className="flex flex-1 flex-col justify-between p-2 text-[11px]">
                                <div>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-bold text-white truncate">{skin.name}</span>
                                    {isLocked && <Lock className="h-3.5 w-3.5 shrink-0 text-red-400" />}
                                  </div>
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {skin.perks.slice(0, 2).map((pk) => (
                                      <span
                                        key={pk}
                                        className="rounded bg-black/45 px-1.5 py-0.5 text-[9px] font-semibold text-slate-300"
                                      >
                                        {pk}
                                      </span>
                                    ))}
                                  </div>
                                </div>

                                <div className="mt-2 font-bold">
                                  {isLocked ? (
                                    <span className="text-red-300">
                                      LOCKED · REACH LV.{skin.unlockLevel}
                                    </span>
                                  ) : isEquipped ? (
                                    <span className="text-emerald-300">EQUIPPED</span>
                                  ) : (
                                    <span className="text-amber-300">TAP TO EQUIP</span>
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : armorySubTab === 'gloo' ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-[310px_1fr]">
                    <div className="relative overflow-hidden rounded-lg border border-sky-400/40 bg-black">
                      <GlooWallArt skin={inspectedGlooSkin} className="h-44 w-full" />
                      <div className="flex items-center justify-between border-t border-white/10 bg-[#0b0e14]/95 px-3 py-1.5 text-[11px] font-semibold">
                        <span className="text-sky-300">
                          {inspectedGlooSkin.hpBonus > 0 ? `+${inspectedGlooSkin.hpBonus} Shield HP` : 'Base 450 HP'}
                        </span>
                        <span className="font-mono-tabular text-amber-300">
                          {inspectedGlooSkin.priceCoins === 0
                            ? 'FREE DEFAULT'
                            : `${inspectedGlooSkin.priceCoins.toLocaleString()} COINS`}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-bold tracking-wider text-sky-400 uppercase">
                            GLOO WALL SKIN · {inspectedGlooSkin.rarity}
                          </div>
                          <h2 className="font-display text-xl font-bold text-white">
                            {inspectedGlooSkin.name}
                          </h2>
                          <p className="mt-0.5 text-slate-400">{inspectedGlooSkin.description}</p>
                        </div>
                        <div className="flex items-center gap-1.5 rounded border border-amber-400/45 bg-[#19150d] px-2.5 py-1 text-[11px] font-bold text-amber-300 shrink-0">
                          <Coins className="h-3.5 w-3.5 text-amber-400" />
                          <span className="font-mono-tabular">{coins.toLocaleString()} Coins</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
                          <div className="text-[11px] text-slate-400">Wall Durability</div>
                          <div className="font-mono-tabular font-bold text-white">
                            {450 + inspectedGlooSkin.hpBonus} HP
                            {inspectedGlooSkin.hpBonus > 0 && (
                              <span className="ml-1.5 text-emerald-400">(+{inspectedGlooSkin.hpBonus})</span>
                            )}
                          </div>
                        </div>
                        <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
                          <div className="text-[11px] text-slate-400">Unlock Source</div>
                          <div className="font-bold text-amber-300">
                            {inspectedGlooSkin.priceCoins === 0
                              ? 'Unlocked by Default'
                              : `${inspectedGlooSkin.priceCoins.toLocaleString()} Coins (+${COINS_PER_KILL}/Kill)`}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {equippedGlooSkinId === inspectedGlooSkin.id ? (
                          <span className="flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-4 py-2 text-xs font-black text-emerald-300">
                            <CheckCircle2 className="h-4 w-4" />
                            EQUIPPED FOR BATTLE
                          </span>
                        ) : unlockedGlooSkins.includes(inspectedGlooSkin.id) ? (
                          <button
                            onClick={() => onSelectGlooSkin(inspectedGlooSkin.id)}
                            className="rounded-lg bg-sky-400 px-5 py-2 text-xs font-black tracking-wider text-slate-950 hover:bg-sky-300"
                          >
                            EQUIP THIS GLOO SKIN
                          </button>
                        ) : coins >= inspectedGlooSkin.priceCoins ? (
                          <button
                            onClick={() => onBuyGlooSkin(inspectedGlooSkin.id)}
                            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2 text-xs font-black tracking-wider text-slate-950 shadow-lg hover:brightness-110"
                          >
                            <Coins className="h-4 w-4" />
                            UNLOCK & EQUIP ({inspectedGlooSkin.priceCoins.toLocaleString()} COINS)
                          </button>
                        ) : (
                          <div className="flex items-center gap-2 rounded-lg border border-rose-400/45 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-200">
                            <Lock className="h-3.5 w-3.5 text-rose-400" />
                            Need {(inspectedGlooSkin.priceCoins - coins).toLocaleString()} More Coins (1 Kill = {COINS_PER_KILL} Coins)
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-bold tracking-wider text-sky-400 uppercase">
                          3D BALLISTIC ARMOR · DRAG CHARACTER TO ROTATE
                        </div>
                        <h2 className="font-display text-lg font-bold text-white">
                          {activeArmorSpec ? activeArmorSpec.name : 'Unarmored Base Uniform'}
                        </h2>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {activeArmorSpec
                            ? `${activeArmorSpec.nijRating} — ${activeArmorSpec.description}`
                            : 'Select Level 1, 2, or 3 Ballistic Armor below to inspect in 3D.'}
                        </p>
                      </div>
                    </div>

                    {activeArmorSpec && (
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <div className="rounded-lg border border-white/10 bg-white/5 p-2">
                          <div className="text-[10px] text-slate-400">Body Plate Vest</div>
                          <div className="font-semibold text-white truncate">{activeArmorSpec.vestName}</div>
                          <div className="font-mono-tabular mt-0.5 text-[11px] text-sky-300">
                            -{activeArmorSpec.bodyReductionPct}% DMG · {activeArmorSpec.vestHp} HP
                          </div>
                        </div>
                        <div className="rounded-lg border border-white/10 bg-white/5 p-2">
                          <div className="text-[10px] text-slate-400">Ballistic Helmet</div>
                          <div className="font-semibold text-white truncate">{activeArmorSpec.helmetName}</div>
                          <div className="font-mono-tabular mt-0.5 text-[11px] text-purple-300">
                            -{activeArmorSpec.headReductionPct}% HS · {activeArmorSpec.helmetHp} HP
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="pointer-events-auto mx-auto w-[min(980px,100%)] rounded-xl border border-white/12 bg-[#0b0e14]/92 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setArmorySubTab('weapons')}
                      className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        armorySubTab === 'weapons'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                      All Free Fire Guns ({Object.keys(WEAPONS).length})
                    </button>
                    <button
                      onClick={() => setArmorySubTab('gloo')}
                      className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        armorySubTab === 'gloo'
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <Shield className="h-3.5 w-3.5" />
                      Gloo Wall Skins ({GLOO_SKINS.length})
                    </button>
                    <button
                      onClick={() => setArmorySubTab('armor')}
                      className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        armorySubTab === 'armor'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <Shield className="h-3.5 w-3.5" />
                      Ballistic Armor (Lv.1–3)
                    </button>

                    {armorySubTab === 'weapons' &&
                      (['ALL', 'AR', 'SMG', 'Shotgun', 'Sniper', 'Pistol', 'Melee'] as ArmoryFilter[]).map(
                        (cat) => (
                          <button
                            key={cat}
                            onClick={() => setWeaponFilter(cat)}
                            className={`rounded px-2 py-1 text-[11px] font-bold transition-colors ${
                              weaponFilter === cat
                                ? 'bg-white/20 text-amber-300 border border-amber-400/50'
                                : 'bg-white/5 text-slate-400 hover:text-white'
                            }`}
                          >
                            {cat}
                          </button>
                        ),
                      )}
                  </div>

                  <div className="flex items-center gap-2">
                    {armorySubTab === 'armor' && selectedArmor > 0 && (
                      <button
                        onClick={() => onSelectArmor(0)}
                        className="rounded border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/10"
                      >
                        Unequip Armor
                      </button>
                    )}
                    <button
                      onClick={() => onChangeTab('play')}
                      className="rounded bg-white/10 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/20"
                    >
                      Back to Lobby
                    </button>
                  </div>
                </div>

                <div className="mt-3">
                  {armorySubTab === 'weapons' ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                      {(Object.keys(WEAPONS) as WeaponId[])
                        .filter((wid) => weaponFilter === 'ALL' || WEAPONS[wid].category === weaponFilter)
                        .map((wid) => {
                          const w = WEAPONS[wid];
                          const skin = getEquippedSkin(wid, equippedSkins);
                          const active = wid === selectedWeapon;
                          return (
                            <button
                              key={wid}
                              onClick={() => onSelectWeapon(wid)}
                              className={`flex flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                                active
                                  ? 'border-amber-400 bg-amber-500/20'
                                  : 'border-white/10 bg-white/5 hover:bg-white/10'
                              }`}
                            >
                              <WeaponArt weaponId={wid} skin={skin} compact className="h-14 w-full" />
                              <div className="p-1.5">
                                <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-white">
                                  <span className="truncate">{w.name}</span>
                                  {wid === 'mp40' && (
                                    <span className="rounded bg-red-600/80 px-1 text-[8px] font-black text-amber-200">
                                      EVO
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-amber-300 truncate">
                                  {w.category} · {skin.name}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  ) : armorySubTab === 'gloo' ? (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                      {GLOO_SKINS.map((gSkin) => {
                        const isUnlocked = unlockedGlooSkins.includes(gSkin.id);
                        const isEquipped = equippedGlooSkinId === gSkin.id;
                        const isSelected = inspectedGlooSkinId === gSkin.id;
                        const canAfford = coins >= gSkin.priceCoins;
                        return (
                          <button
                            key={gSkin.id}
                            onClick={() => {
                              setInspectedGlooSkinId(gSkin.id);
                              if (isUnlocked) {
                                onSelectGlooSkin(gSkin.id);
                              }
                            }}
                            className={`flex flex-col overflow-hidden rounded-lg border text-left transition-all ${
                              isEquipped
                                ? 'border-emerald-400 bg-emerald-500/15 shadow-[0_0_16px_rgba(16,185,129,0.22)]'
                                : isSelected
                                  ? 'border-sky-400 bg-sky-500/15'
                                  : isUnlocked
                                    ? 'border-white/15 bg-white/5 hover:border-white/30'
                                    : canAfford
                                      ? 'border-amber-400/45 bg-amber-500/10 hover:border-amber-300'
                                      : 'border-white/10 bg-black/50 hover:border-white/25'
                            }`}
                          >
                            <GlooWallArt skin={gSkin} compact className="h-20 w-full" />
                            <div className="flex flex-1 flex-col justify-between p-2 text-[11px]">
                              <div>
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-bold text-white truncate">{gSkin.name}</span>
                                  {!isUnlocked && <Lock className="h-3 w-3 shrink-0 text-amber-400" />}
                                </div>
                                <div className="mt-0.5 flex items-center justify-between text-[9px] text-slate-400">
                                  <span>{gSkin.rarity}</span>
                                  <span className="text-sky-300 font-semibold">
                                    {gSkin.hpBonus > 0 ? `+${gSkin.hpBonus} HP` : 'Standard'}
                                  </span>
                                </div>
                              </div>

                              <div className="mt-2 font-mono-tabular text-[10px] font-black">
                                {isEquipped ? (
                                  <span className="text-emerald-300">EQUIPPED</span>
                                ) : isUnlocked ? (
                                  <span className="text-sky-300">OWNED · EQUIP</span>
                                ) : (
                                  <span className={canAfford ? 'text-amber-300' : 'text-rose-300'}>
                                    {gSkin.priceCoins.toLocaleString()} COINS
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                      {ARMOR_SETS.map((armor) => {
                        const active = selectedArmor === armor.level;
                        return (
                          <button
                            key={armor.level}
                            onClick={() => onSelectArmor(armor.level)}
                            className={`flex items-center gap-3 rounded-lg border p-2.5 text-left transition-colors ${
                              active
                                ? 'border-amber-400 bg-amber-500/18'
                                : 'border-white/10 bg-white/5 hover:bg-white/10'
                            }`}
                          >
                            <img
                              src={armor.imageUrl}
                              alt={armor.name}
                              referrerPolicy="no-referrer"
                              className="h-14 w-14 shrink-0 rounded-md border border-white/15 object-cover"
                            />
                            <div className="min-w-0 flex-1 text-xs">
                              <div className="font-bold text-white truncate">
                                Lv.{armor.level} {armor.vestName}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                                {armor.helmetName} · {armor.nijRating}
                              </div>
                              <div className="font-mono-tabular mt-1 text-[11px] text-sky-300">
                                Body -{armor.bodyReductionPct}% · Head -{armor.headReductionPct}%
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* RECON TAB: FULL REAL INDIA MAP & 3D INDIA BATTLEFIELD */}
          {activeTab === 'recon' && (
            <div className="flex h-full flex-col justify-between p-2.5 sm:p-4">
              <div className="pointer-events-auto mx-auto flex flex-wrap items-center gap-2 rounded-lg border border-white/12 bg-[#0b0e14]/92 p-1 text-xs">
                <button
                  onClick={() => setReconMode('satellite')}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    reconMode === 'satellite'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  Google Satellite & 360°
                </button>
                <button
                  onClick={() => {
                    setReconMode('terrain3d');
                    onSelectZoneId(selectedZoneId);
                  }}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    reconMode === 'terrain3d'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5" />
                  3D India Map
                </button>
                <button
                  onClick={() => {
                    setReconMode('terrain3d');
                    onSelectZoneId('india-overview');
                  }}
                  className="flex items-center gap-1.5 rounded-md border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 font-semibold text-sky-200 hover:bg-sky-500/25 transition-colors whitespace-nowrap shrink-0"
                >
                  <Globe className="h-3.5 w-3.5 text-sky-400" />
                  Full India 3D View
                </button>
              </div>

              {reconMode === 'satellite' ? (
                <div className="pointer-events-auto mx-auto my-2 w-[min(1120px,100%)] flex-1 min-h-0">
                  <RealIndiaMapRecon
                    selectedZoneId={selectedZoneId}
                    onSelectZoneId={onSelectZoneId}
                    onDeployMatch={onDeployMatch}
                  />
                </div>
              ) : (
                <div className="pointer-events-none relative flex-1">
                  <div className="pointer-events-auto mt-3 w-80 rounded-xl border border-white/12 bg-[#0b0e14]/90 p-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
                      <Compass className="h-4 w-4" />
                      <span>360° 3D India Landmark · Drag to Orbit</span>
                    </div>
                    <h2 className="font-display mt-1 text-lg font-bold text-white">
                      {activeZone.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-300">
                      {activeZone.subtitle} · {activeZone.cityState}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {activeZone.description}
                    </p>
                    <div className="font-mono-tabular mt-3 border-t border-white/10 pt-2.5 text-xs text-slate-300">
                      {activeZone.lat.toFixed(4)}°N, {activeZone.lng.toFixed(4)}°E · {activeZone.lootTier} Loot
                    </div>
                  </div>
                </div>
              )}

              <div className="pointer-events-auto mx-auto flex w-[min(1120px,100%)] flex-wrap items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#0b0e14]/92 p-2.5">
                <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-1">
                  <span className="shrink-0 rounded border border-amber-400/35 bg-amber-500/15 px-2 py-1 text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                    All States ({DROP_ZONES.length})
                  </span>
                  {DROP_ZONES.map((z) => {
                    const active = z.id === selectedZoneId;
                    return (
                      <button
                        key={z.id}
                        onClick={() => onSelectZoneId(z.id)}
                        className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'border-amber-400 bg-amber-500/25 font-bold text-white'
                            : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span className="font-bold text-amber-400">{z.stateCode}</span>
                        <span>{z.stateName}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => onChangeTab('play')}
                    className="rounded border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap shrink-0"
                  >
                    Back to Lobby
                  </button>
                  <button
                    onClick={onDeployMatch}
                    className="rounded bg-amber-500 px-4 py-1.5 text-xs font-black tracking-wider text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
                  >
                    START AT {activeZone.stateName.toUpperCase()}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LEADERBOARD TAB */}
          {activeTab === 'leaderboard' && (
            <div className="pointer-events-auto mx-auto mt-6 w-[min(920px,94%)] rounded-xl border border-amber-400/25 bg-[#0b0e14]/94 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
                <div>
                  <h2 className="font-display flex items-center gap-2 text-xl font-bold text-white">
                    <Trophy className="h-5 w-5 text-amber-400" />
                    Bharat Royale Hall of Survivors
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Verified match records across Mumbai, Delhi NCR, Bengaluru, and Chennai nodes
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="font-mono-tabular text-xs text-slate-300">
                    {activeServer?.name ?? 'Mumbai Central'} · {pingMs}ms
                  </div>
                  <button
                    onClick={() => onChangeTab('play')}
                    className="rounded border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    Back to Lobby
                  </button>
                </div>
              </div>

              <div className="mt-4 max-h-[55vh] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-slate-400">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Player</th>
                      <th className="py-2 pr-3 font-medium">Server</th>
                      <th className="py-2 pr-3 font-medium">Operator</th>
                      <th className="py-2 pr-3 font-medium">Rank</th>
                      <th className="py-2 pr-3 font-medium">Kills</th>
                      <th className="py-2 pr-3 font-medium">Headshots</th>
                      <th className="py-2 font-medium">Damage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {leaderboard.map((entry) => {
                      const srv = servers.find((s) => s.id === entry.regionId);
                      const ch = CHARACTERS.find((c) => c.id === entry.characterId);
                      return (
                        <tr key={entry.id} className="text-slate-200">
                          <td className="py-2.5 pr-3 font-semibold text-white">
                            {entry.playerName}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-400">
                            {srv?.code ?? entry.regionId}
                          </td>
                          <td className="py-2.5 pr-3">{ch?.name ?? entry.characterId}</td>
                          <td className="font-mono-tabular py-2.5 pr-3">
                            {entry.booyah ? (
                              <span className="font-bold text-amber-400">#1 BOOYAH</span>
                            ) : (
                              <span>#{entry.rank}</span>
                            )}
                          </td>
                          <td className="font-mono-tabular py-2.5 pr-3 font-bold text-white">
                            {entry.kills}
                          </td>
                          <td className="font-mono-tabular py-2.5 pr-3">{entry.headshots}</td>
                          <td className="font-mono-tabular py-2.5">{entry.damage}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Side-docked SEARCH UID Drawer */}
      <UidSearchDrawer
        ownUid={playerUid}
        ownName={playerName}
        ownLevel={levelInfo.level}
        servers={servers}
        open={showUidSearch}
        onOpenChange={setShowUidSearch}
      />
    </div>
  );
}
