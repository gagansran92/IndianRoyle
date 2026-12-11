import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Smile, X } from 'lucide-react';
import { GameHUD } from './components/GameHUD';
import { GoogleMapsRootProvider } from './components/GoogleMapsContext';
import { LobbyScreen, type LobbyTab } from './components/LobbyScreen';
import { MatchResultModal } from './components/MatchResultModal';
import { SettingsModal } from './components/SettingsModal';
import { WeaponArt } from './components/WeaponArt';
import { BattleEngine } from './game/BattleEngine';
import { Canvas2DEngine } from './game/Canvas2DEngine';
import type { EngineCallbacks, IGameEngine } from './game/engineInterface';
import { gameAudio } from './game/audio';
import {
  BHARAT_MISSIONS,
  CHARACTERS,
  COINS_PER_KILL,
  DEFAULT_PLAYER_SETTINGS,
  DROP_ZONES,
  GLOO_SKINS,
  GUN_SKINS,
  LEVEL_60_EVO_SKIN_ID,
  LEVEL_FOR_EVO_MP40,
  LEVEL_FOR_LAUGH_EMOTE,
  computeLevelFromTotalXp,
  generateRandom10DigitUid,
  isEmoteUnlocked,
  totalXpForLevel,
  type CareerStats,
  type CharacterProfile,
  type EmoteId,
  type EquippedSkinsMap,
  type GameMode,
  type HudSnapshot,
  type IndianServerInfo,
  type LeaderboardEntry,
  type MatchResultSummary,
  type PlayerSettings,
  type WeaponId,
} from './game/types';
import { VoiceChatManager, type VoiceChatState } from './game/voiceChat';

const SETTINGS_STORAGE_KEY = 'indus_fire_settings_v1';
const SKINS_STORAGE_KEY = 'indus_fire_skins_v1';
const PROGRESSION_STORAGE_KEY = 'indus_fire_progression_v1';

interface StoredProgression {
  clientToken: string;
  uid: string;
  totalXp: number;
  coins: number;
  careerStats: CareerStats;
  claimedMissions: string[];
  selectedEmoteId: EmoteId;
  unlockedGlooSkins: string[];
  equippedGlooSkinId: string;
}

function loadStoredSettings(): PlayerSettings {
  const defaultTouch =
    typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches : false;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_PLAYER_SETTINGS, touchMode: defaultTouch, ...JSON.parse(raw) };
    }
  } catch {
    // Ignore storage read issues
  }
  return { ...DEFAULT_PLAYER_SETTINGS, touchMode: defaultTouch };
}

function loadStoredSkins(): EquippedSkinsMap {
  try {
    const raw = window.localStorage.getItem(SKINS_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as EquippedSkinsMap;
    }
  } catch {
    // Ignore storage read issues
  }
  return {};
}

function loadStoredProgression(): StoredProgression {
  const defaultToken = `c-${Math.random().toString(36).slice(2, 11)}`;
  const defaultUid = generateRandom10DigitUid();
  const fallback: StoredProgression = {
    clientToken: defaultToken,
    uid: defaultUid,
    totalXp: totalXpForLevel(48),
    coins: 500,
    careerStats: {
      matchesPlayed: 0,
      totalKills: 0,
      totalHeadshots: 0,
      totalBooyahs: 0,
      totalDamage: 0,
    },
    claimedMissions: [],
    selectedEmoteId: 'salute',
    unlockedGlooSkins: ['gloo-std'],
    equippedGlooSkinId: 'gloo-std',
  };
  try {
    const raw = window.localStorage.getItem(PROGRESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredProgression>;
      const unlockedGloo = Array.isArray(parsed.unlockedGlooSkins)
        ? Array.from(new Set(['gloo-std', ...parsed.unlockedGlooSkins]))
        : fallback.unlockedGlooSkins;
      const equippedGloo =
        typeof parsed.equippedGlooSkinId === 'string' && unlockedGloo.includes(parsed.equippedGlooSkinId)
          ? parsed.equippedGlooSkinId
          : 'gloo-std';
      const clientToken =
        typeof parsed.clientToken === 'string' && parsed.clientToken.trim().length > 0
          ? parsed.clientToken.trim()
          : defaultToken;
      const uid =
        typeof parsed.uid === 'string' && /^\d{10}$/.test(parsed.uid)
          ? parsed.uid
          : defaultUid;
      return {
        clientToken,
        uid,
        totalXp: typeof parsed.totalXp === 'number' ? parsed.totalXp : fallback.totalXp,
        coins: typeof parsed.coins === 'number' ? parsed.coins : fallback.coins,
        careerStats: { ...fallback.careerStats, ...(parsed.careerStats ?? {}) },
        claimedMissions: Array.isArray(parsed.claimedMissions) ? parsed.claimedMissions : [],
        selectedEmoteId: parsed.selectedEmoteId ?? 'salute',
        unlockedGlooSkins: unlockedGloo,
        equippedGlooSkinId: equippedGloo,
      };
    }
  } catch {
    // Ignore storage read issues
  }
  return fallback;
}

const DEFAULT_SERVERS: IndianServerInfo[] = [
  {
    id: 'in-west',
    name: 'Mumbai Central',
    city: 'Mumbai, MH',
    code: 'IN-WEST-01',
    datacenter: 'Navi Mumbai Edge',
    baseLatencyOffsetMs: 14,
    tickRateHz: 60,
    activePlayers: 1,
    status: 'online',
  },
  {
    id: 'in-north',
    name: 'New Delhi NCR',
    city: 'New Delhi, DL',
    code: 'IN-NORTH-01',
    datacenter: 'Noida Sector-62',
    baseLatencyOffsetMs: 19,
    tickRateHz: 60,
    activePlayers: 0,
    status: 'online',
  },
  {
    id: 'in-south',
    name: 'Bengaluru Tech',
    city: 'Bengaluru, KA',
    code: 'IN-SOUTH-01',
    datacenter: 'Whitefield Core',
    baseLatencyOffsetMs: 17,
    tickRateHz: 60,
    activePlayers: 0,
    status: 'online',
  },
  {
    id: 'in-east',
    name: 'Chennai Coast',
    city: 'Chennai, TN',
    code: 'IN-EAST-01',
    datacenter: 'Ambattur Hub',
    baseLatencyOffsetMs: 22,
    tickRateHz: 60,
    activePlayers: 0,
    status: 'online',
  },
];

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<IGameEngine | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const voiceRef = useRef<VoiceChatManager | null>(null);
  const playerIdRef = useRef<string>(`p-${Math.random().toString(36).slice(2, 9)}`);

  const [engineReady, setEngineReady] = useState(true);
  const [screenMode, setScreenMode] = useState<'lobby' | 'match'>('lobby');
  const [lobbyTab, setLobbyTab] = useState<LobbyTab>('play');
  const [gameMode, setGameMode] = useState<GameMode>('br');

  const [playerName, setPlayerName] = useState('Veer_IN');
  const [selectedChar, setSelectedChar] = useState<CharacterProfile>(CHARACTERS[0]);
  const [selectedWeapon, setSelectedWeapon] = useState<WeaponId>('ak47');
  const [selectedArmor, setSelectedArmor] = useState<0 | 1 | 2 | 3>(2);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(DROP_ZONES[0].id);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const [servers, setServers] = useState<IndianServerInfo[]>(DEFAULT_SERVERS);
  const [selectedServerId, setSelectedServerId] = useState<string>('in-west');
  const [pingMs, setPingMs] = useState<number>(16);

  const [settings, setSettings] = useState<PlayerSettings>(loadStoredSettings);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [equippedSkins, setEquippedSkins] = useState<EquippedSkinsMap>(loadStoredSkins);
  const [progression, setProgression] = useState<StoredProgression>(loadStoredProgression);
  const [voiceState, setVoiceState] = useState<VoiceChatState>({
    micEnabled: false,
    speakerMuted: false,
    channel: 'squad',
    localSpeaking: false,
    activeSpeakers: [],
    error: null,
  });
  const [lastMatchXp, setLastMatchXp] = useState(0);
  const [lastMatchCoins, setLastMatchCoins] = useState(0);
  const [justUnlockedEvo, setJustUnlockedEvo] = useState(false);
  const [justUnlockedLaugh, setJustUnlockedLaugh] = useState(false);
  const [showEvoUnlockPopup, setShowEvoUnlockPopup] = useState(false);
  const [showLaughUnlockPopup, setShowLaughUnlockPopup] = useState(false);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [matchResult, setMatchResult] = useState<MatchResultSummary | null>(null);

  const levelInfo = computeLevelFromTotalXp(progression.totalXp);
  const mp40EvoSkin = GUN_SKINS.mp40.find((s) => s.id === LEVEL_60_EVO_SKIN_ID) ?? GUN_SKINS.mp40[0];

  const selectedServerRef = useRef(selectedServerId);
  selectedServerRef.current = selectedServerId;
  const serversRef = useRef(servers);
  serversRef.current = servers;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;
  const uidRef = useRef(progression.uid);
  uidRef.current = progression.uid;
  const selectedCharRef = useRef(selectedChar);
  selectedCharRef.current = selectedChar;
  const selectedArmorRef = useRef(selectedArmor);
  selectedArmorRef.current = selectedArmor;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const equippedSkinsRef = useRef(equippedSkins);
  equippedSkinsRef.current = equippedSkins;
  const equippedGlooSkinRef = useRef(progression.equippedGlooSkinId);
  equippedGlooSkinRef.current = progression.equippedGlooSkinId;

  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  // Persist & apply PlayerSettings live to audio and game engine
  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
    gameAudio.setMuted(settings.muted);
    gameAudio.setVolume(settings.sfxVolume);
    engineRef.current?.applyPlayerSettings(settings);
  }, [settings]);

  // Persist & apply EquippedSkinsMap live
  useEffect(() => {
    try {
      window.localStorage.setItem(SKINS_STORAGE_KEY, JSON.stringify(equippedSkins));
    } catch {
      // Ignore storage errors
    }
    engineRef.current?.setEquippedSkins(equippedSkins);
  }, [equippedSkins]);

  // Persist progression & sync equipped Gloo skin
  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(progression));
    } catch {
      // Ignore storage errors
    }
    engineRef.current?.setGlooSkin?.(progression.equippedGlooSkinId);
  }, [progression]);

  const fetchServerData = useCallback(async () => {
    try {
      const [srvRes, lbRes] = await Promise.all([
        fetch('/api/servers'),
        fetch('/api/leaderboard'),
      ]);
      if (srvRes.ok) {
        const data = await srvRes.json();
        if (Array.isArray(data.servers) && data.servers.length > 0) {
          setServers(data.servers);
        }
      }
      if (lbRes.ok) {
        const lbData = await lbRes.json();
        if (Array.isArray(lbData.entries)) {
          setLeaderboard(lbData.entries);
        }
      }
    } catch {
      // Keep defaults if offline
    }
  }, []);

  useEffect(() => {
    fetchServerData();
  }, [fetchServerData]);

  // Initialize live VoiceChatManager once and wire WebSocket audio sender
  useEffect(() => {
    const manager = new VoiceChatManager();
    voiceRef.current = manager;
    manager.setIdentity(uidRef.current, playerNameRef.current.trim() || 'Veer_IN');
    manager.setSender((payload) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
      }
    });
    const unsub = manager.subscribe(setVoiceState);
    return () => {
      unsub();
      manager.dispose();
      voiceRef.current = null;
    };
  }, []);

  useEffect(() => {
    voiceRef.current?.setIdentity(progression.uid, playerName.trim() || 'Veer_IN');
  }, [progression.uid, playerName]);

  // Register & sync unique 10-digit player UID profile with backend
  useEffect(() => {
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/players/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientToken: progression.clientToken,
            preferredUid: progression.uid,
            playerName: playerName.trim() || 'Veer_IN',
            characterId: selectedChar.id,
            level: levelInfo.level,
            totalXp: progression.totalXp,
            coins: progression.coins,
            regionId: selectedServerId,
            kills: progression.careerStats.totalKills,
            booyahs: progression.careerStats.totalBooyahs,
            matchesPlayed: progression.careerStats.matchesPlayed,
            damage: progression.careerStats.totalDamage,
            selectedWeaponId: selectedWeapon,
            equippedGlooSkinId: progression.equippedGlooSkinId,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { profile?: { uid?: string } };
        const canonicalUid = data?.profile?.uid;
        if (typeof canonicalUid === 'string' && /^\d{10}$/.test(canonicalUid)) {
          setProgression((prev) => (prev.uid === canonicalUid ? prev : { ...prev, uid: canonicalUid }));
        }
      } catch {
        // Offline fallback preserves local 10-digit UID
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [
    progression.clientToken,
    progression.uid,
    progression.totalXp,
    progression.coins,
    progression.careerStats.totalKills,
    progression.careerStats.totalBooyahs,
    progression.careerStats.matchesPlayed,
    progression.careerStats.totalDamage,
    progression.equippedGlooSkinId,
    playerName,
    selectedChar.id,
    levelInfo.level,
    selectedServerId,
    selectedWeapon,
  ]);

  // WebSocket live Indian Server connection + RTT ping measurement + voice relay
  useEffect(() => {
    let closed = false;
    let pingInterval = 0;
    let reconnectTimer = 0;

    const connect = () => {
      if (closed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'identify',
            playerId: playerIdRef.current,
            uid: uidRef.current,
            regionId: selectedServerRef.current,
            name: playerNameRef.current.trim() || 'Veer_IN',
            characterId: selectedCharRef.current.id,
          }),
        );
        ws.send(JSON.stringify({ type: 'ping', clientTime: performance.now() }));
        pingInterval = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping', clientTime: performance.now() }));
          }
        }, 3000);
      };

      ws.onmessage = (evt) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(evt.data));
        } catch {
          return;
        }
        const type = String(msg.type || '');
        if (type === 'pong') {
          const rtt = Math.max(2, Math.round(performance.now() - Number(msg.clientTime || performance.now())));
          const srv = serversRef.current.find((s) => s.id === selectedServerRef.current);
          const totalPing = rtt + (srv?.baseLatencyOffsetMs ?? 14);
          setPingMs(totalPing);
          engineRef.current?.setPingMs(totalPing);
        } else if (type === 'room_joined' && Array.isArray(msg.players)) {
          engineRef.current?.syncRemotePlayersList(msg.players);
        } else if (type === 'player_joined' && msg.player) {
          engineRef.current?.upsertRemotePlayer(msg.player as Record<string, unknown>);
        } else if (type === 'player_update') {
          engineRef.current?.upsertRemotePlayer(msg);
        } else if (type === 'player_left' && msg.playerId) {
          engineRef.current?.removeRemotePlayer(String(msg.playerId));
        } else if (type === 'bullet_fired') {
          engineRef.current?.handleRemoteBullet(msg as unknown as { from: [number, number, number]; to: [number, number, number] });
        } else if (type === 'gloo_deployed') {
          engineRef.current?.handleRemoteGloo(msg as unknown as { x: number; y: number; z: number; yaw: number });
        } else if (type === 'voice_audio') {
          voiceRef.current?.receiveRemoteAudio(
            msg as Parameters<VoiceChatManager['receiveRemoteAudio']>[0],
          );
        }
      };

      ws.onclose = () => {
        clearInterval(pingInterval);
        if (!closed) {
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      };
    };

    connect();
    return () => {
      closed = true;
      clearInterval(pingInterval);
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  useEffect(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'identify',
          playerId: playerIdRef.current,
          uid: progression.uid,
          regionId: selectedServerId,
          name: playerName.trim() || 'Veer_IN',
          characterId: selectedChar.id,
        }),
      );
    }
  }, [progression.uid, selectedServerId, playerName, selectedChar.id]);

  // Initialize isolated Three.js BattleEngine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engineCallbacks: EngineCallbacks = {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onMatchEnd: async (summary) => {
        const earnedXp =
          450 +
          summary.kills * 220 +
          summary.headshots * 110 +
          Math.floor(summary.damage / 8) +
          (summary.booyah ? 1400 : Math.max(0, (24 - summary.rank) * 45));

        const earnedCoins = summary.kills * COINS_PER_KILL;
        setLastMatchXp(earnedXp);
        setLastMatchCoins(earnedCoins);
        setProgression((prev) => {
          const prevLevel = computeLevelFromTotalXp(prev.totalXp).level;
          const nextXp = prev.totalXp + earnedXp;
          const nextLevel = computeLevelFromTotalXp(nextXp).level;
          const unlockedEvoNow = prevLevel < LEVEL_FOR_EVO_MP40 && nextLevel >= LEVEL_FOR_EVO_MP40;
          const unlockedLaughNow = prevLevel < LEVEL_FOR_LAUGH_EMOTE && nextLevel >= LEVEL_FOR_LAUGH_EMOTE;
          setJustUnlockedEvo(unlockedEvoNow);
          setJustUnlockedLaugh(unlockedLaughNow);
          if (unlockedEvoNow) {
            setShowEvoUnlockPopup(true);
            gameAudio.playLevelUp();
          } else if (unlockedLaughNow) {
            setShowLaughUnlockPopup(true);
            gameAudio.playLevelUp();
          }
          return {
            ...prev,
            totalXp: nextXp,
            coins: prev.coins + earnedCoins,
            careerStats: {
              matchesPlayed: prev.careerStats.matchesPlayed + 1,
              totalKills: prev.careerStats.totalKills + summary.kills,
              totalHeadshots: prev.careerStats.totalHeadshots + summary.headshots,
              totalBooyahs: prev.careerStats.totalBooyahs + (summary.booyah ? 1 : 0),
              totalDamage: prev.careerStats.totalDamage + summary.damage,
            },
          };
        });

        setMatchResult(summary);
        try {
          await fetch('/api/matches', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              playerName: playerNameRef.current,
              regionId: selectedServerRef.current,
              characterId: selectedCharRef.current.id,
              rank: summary.rank,
              kills: summary.kills,
              headshots: summary.headshots,
              damage: summary.damage,
              survivalSec: summary.survivalSec,
              booyah: summary.booyah,
            }),
          });
          fetchServerData();
        } catch {
          // Non-blocking
        }
      },
      onSendWs: (payload) => {
        const ws = wsRef.current;
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(payload));
        }
      },
    };

    try {
      const engine = new BattleEngine(container, engineCallbacks);
      engine.applyPlayerSettings(settingsRef.current);
      engine.setEquippedSkins(equippedSkinsRef.current);
      engine.setGlooSkin?.(equippedGlooSkinRef.current);
      engine.setLobbyArmor(selectedArmorRef.current);
      engineRef.current = engine;
    } catch {
      try {
        const fallbackEngine = new Canvas2DEngine(container, engineCallbacks);
        fallbackEngine.applyPlayerSettings(settingsRef.current);
        fallbackEngine.setEquippedSkins(equippedSkinsRef.current);
        fallbackEngine.setGlooSkin?.(equippedGlooSkinRef.current);
        fallbackEngine.setLobbyArmor(selectedArmorRef.current);
        engineRef.current = fallbackEngine;
      } catch {
        setEngineReady(false);
      }
    }

    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [fetchServerData]);

  const handleChangeTab = (tab: LobbyTab) => {
    setLobbyTab(tab);
    if (tab === 'recon') {
      engineRef.current?.enterScoutZone(selectedZoneId);
    } else if (lobbyTab === 'recon') {
      engineRef.current?.enterLobby();
    }
  };

  const handleSelectChar = (ch: CharacterProfile) => {
    setSelectedChar(ch);
    engineRef.current?.setCharacter(ch);
  };

  const handleSelectWeapon = (w: WeaponId) => {
    setSelectedWeapon(w);
    engineRef.current?.setLobbyWeapon(w);
  };

  const handleSelectSkin = (weaponId: WeaponId, skinId: string) => {
    if (skinId === LEVEL_60_EVO_SKIN_ID && !levelInfo.evoUnlocked) {
      return;
    }
    setEquippedSkins((prev) => ({ ...prev, [weaponId]: skinId }));
  };

  const handleBuyGlooSkin = (skinId: string) => {
    const skin = GLOO_SKINS.find((s) => s.id === skinId);
    if (!skin) return;
    setProgression((prev) => {
      if (prev.unlockedGlooSkins.includes(skinId)) {
        return { ...prev, equippedGlooSkinId: skinId };
      }
      if (prev.coins < skin.priceCoins) {
        return prev;
      }
      gameAudio.playLevelUp();
      return {
        ...prev,
        coins: prev.coins - skin.priceCoins,
        unlockedGlooSkins: [...prev.unlockedGlooSkins, skinId],
        equippedGlooSkinId: skinId,
      };
    });
  };

  const handleSelectGlooSkin = (skinId: string) => {
    setProgression((prev) => {
      if (!prev.unlockedGlooSkins.includes(skinId)) return prev;
      return { ...prev, equippedGlooSkinId: skinId };
    });
  };

  const handleSelectArmor = (lv: 0 | 1 | 2 | 3) => {
    setSelectedArmor(lv);
    engineRef.current?.setLobbyArmor(lv);
  };

  const handleSelectZoneId = (id: string) => {
    if (id === 'india-overview') {
      if (lobbyTab === 'recon') {
        engineRef.current?.enterScoutZone('india-overview');
      }
      return;
    }
    setSelectedZoneId(id);
    if (lobbyTab === 'recon') {
      engineRef.current?.enterScoutZone(id);
    }
  };

  const handleSelectEmote = (emoteId: EmoteId) => {
    if (!isEmoteUnlocked(emoteId, levelInfo.level)) return;
    setProgression((prev) => ({ ...prev, selectedEmoteId: emoteId }));
  };

  const handleClaimMission = (missionId: string) => {
    const mission = BHARAT_MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;
    setProgression((prev) => {
      if (prev.claimedMissions.includes(missionId) || !mission.check(prev.careerStats)) {
        return prev;
      }
      const prevLevel = computeLevelFromTotalXp(prev.totalXp).level;
      const nextXp = prev.totalXp + mission.xpReward;
      const nextLevel = computeLevelFromTotalXp(nextXp).level;
      if (prevLevel < LEVEL_FOR_EVO_MP40 && nextLevel >= LEVEL_FOR_EVO_MP40) {
        setShowEvoUnlockPopup(true);
        gameAudio.playLevelUp();
      } else if (prevLevel < LEVEL_FOR_LAUGH_EMOTE && nextLevel >= LEVEL_FOR_LAUGH_EMOTE) {
        setShowLaughUnlockPopup(true);
        gameAudio.playLevelUp();
      }
      return {
        ...prev,
        totalXp: nextXp,
        claimedMissions: [...prev.claimedMissions, missionId],
      };
    });
  };

  const handleToggleTouchMode = () => {
    setSettings((prev) => ({ ...prev, touchMode: !prev.touchMode }));
  };

  const handleToggleAutoSprint = () => {
    setSettings((prev) => ({ ...prev, autoSprint: !prev.autoSprint }));
  };

  const handleToggleMute = () => {
    setSettings((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const handleDeployMatch = () => {
    setMatchResult(null);
    setJustUnlockedEvo(false);
    setJustUnlockedLaugh(false);
    setScreenMode('match');
    engineRef.current?.startMatch({
      playerName: playerName.trim() || 'Survivor',
      character: selectedChar,
      dropZoneId: selectedZoneId,
      startingWeapon: selectedWeapon,
      startingArmor: selectedArmor,
      equippedSkins,
      glooSkinId: progression.equippedGlooSkinId,
      gameMode,
    });

    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'join_room',
          regionId: selectedServerId,
          playerId: playerIdRef.current,
          uid: progression.uid,
          name: playerName.trim() || 'Survivor',
          characterId: selectedChar.id,
          weaponId: selectedWeapon,
          gameMode,
        }),
      );
    }
  };

  const handleReturnLobby = () => {
    if (!matchResult && hud && hud.kills > 0) {
      const earlyCoins = hud.kills * COINS_PER_KILL;
      setProgression((prev) => ({
        ...prev,
        coins: prev.coins + earlyCoins,
        careerStats: {
          ...prev.careerStats,
          totalKills: prev.careerStats.totalKills + hud.kills,
          totalHeadshots: prev.careerStats.totalHeadshots + hud.headshots,
        },
      }));
    }
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'leave_room' }));
    }
    setMatchResult(null);
    setHud(null);
    setScreenMode('lobby');
    setLobbyTab('play');
    engineRef.current?.enterLobby();
    engineRef.current?.setLobbyArmor(selectedArmorRef.current);
    engineRef.current?.setEquippedSkins(equippedSkinsRef.current);
    engineRef.current?.setGlooSkin?.(equippedGlooSkinRef.current);
  };

  const activeServer = servers.find((s) => s.id === selectedServerId);

  return (
    <GoogleMapsRootProvider>
      <div className="relative h-full w-full overflow-hidden bg-[#0b0e14]">
        {/* Google Maps Platform Case A Demo Key Quota Banner */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Stylized Backdrop Fallback behind WebGL Canvas */}
      <img
        src="/src/assets/images/bharat_royale_backdrop_1795080541828.jpg"
        alt="Indian sandstone fort battleground"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-35"
      />

      {/* Dedicated Isolated Viewport Container */}
      {engineReady ? (
        <div ref={mountRef} className="fixed inset-0 z-10 h-full w-full" />
      ) : (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/75 p-6 text-center">
          <div className="max-w-md rounded-xl border border-white/15 bg-[#10151e] p-6">
            <h1 className="font-display text-2xl font-bold text-amber-400">INDUS FIRE</h1>
            <p className="mt-2 text-sm text-slate-300">
              WebGL hardware context is currently unavailable in this browser session. Enable WebGL to enter the 3D battleground.
            </p>
          </div>
        </div>
      )}

      {/* Lobby UI Overlay */}
      {screenMode === 'lobby' && (
        <LobbyScreen
          activeTab={lobbyTab}
          onChangeTab={handleChangeTab}
          playerName={playerName}
          onChangePlayerName={setPlayerName}
          playerUid={progression.uid}
          gameMode={gameMode}
          onSelectGameMode={setGameMode}
          selectedChar={selectedChar}
          onSelectChar={handleSelectChar}
          selectedWeapon={selectedWeapon}
          onSelectWeapon={handleSelectWeapon}
          equippedSkins={equippedSkins}
          onSelectSkin={handleSelectSkin}
          unlockedGlooSkins={progression.unlockedGlooSkins}
          equippedGlooSkinId={progression.equippedGlooSkinId}
          onBuyGlooSkin={handleBuyGlooSkin}
          onSelectGlooSkin={handleSelectGlooSkin}
          selectedArmor={selectedArmor}
          onSelectArmor={handleSelectArmor}
          selectedZoneId={selectedZoneId}
          onSelectZoneId={handleSelectZoneId}
          selectedEmoteId={progression.selectedEmoteId}
          onSelectEmote={handleSelectEmote}
          servers={servers}
          selectedServerId={selectedServerId}
          pingMs={pingMs}
          settings={settings}
          onToggleTouchMode={handleToggleTouchMode}
          onOpenSettings={() => setShowSettingsModal(true)}
          levelInfo={levelInfo}
          coins={progression.coins}
          careerStats={progression.careerStats}
          claimedMissions={progression.claimedMissions}
          onClaimMission={handleClaimMission}
          leaderboard={leaderboard}
          voiceState={voiceState}
          onToggleMic={() => voiceRef.current?.toggleMic()}
          onToggleSpeaker={() => voiceRef.current?.toggleSpeakerMuted()}
          onToggleVoiceChannel={() => voiceRef.current?.toggleChannel()}
          onPreviewEmote={(emoteId) => engineRef.current?.triggerEmote(emoteId)}
          onSetLobbyModelVisible={(visible) => engineRef.current?.setLobbyModelVisible?.(visible)}
          onSetLobbyCameraPreset={(preset) => engineRef.current?.setLobbyCameraPreset?.(preset)}
          onDeployMatch={handleDeployMatch}
        />
      )}

      {/* Live Battle Royale Match HUD */}
      {screenMode === 'match' && hud && (
        <GameHUD
          hud={hud}
          character={selectedChar}
          selectedZoneId={selectedZoneId}
          playerLevel={levelInfo.level}
          playerUid={progression.uid}
          selectedEmoteId={progression.selectedEmoteId}
          engine={engineRef.current}
          settings={settings}
          equippedSkins={equippedSkins}
          voiceState={voiceState}
          quotaExceeded={quotaExceeded}
          onToggleTouchMode={handleToggleTouchMode}
          onToggleAutoSprint={handleToggleAutoSprint}
          onToggleMute={handleToggleMute}
          onToggleMic={() => voiceRef.current?.toggleMic()}
          onToggleSpeaker={() => voiceRef.current?.toggleSpeakerMuted()}
          onToggleVoiceChannel={() => voiceRef.current?.toggleChannel()}
          onOpenSettings={() => setShowSettingsModal(true)}
          onExitMatch={handleReturnLobby}
        />
      )}

      {/* Post-Match BOOYAH / Eliminated Modal */}
      {screenMode === 'match' && matchResult && (
        <MatchResultModal
          result={matchResult}
          server={activeServer}
          xpEarned={lastMatchXp}
          coinsEarned={lastMatchCoins}
          totalCoins={progression.coins}
          levelInfo={levelInfo}
          justUnlockedEvo={justUnlockedEvo}
          justUnlockedLaugh={justUnlockedLaugh}
          onPlayAgain={handleDeployMatch}
          onReturnLobby={handleReturnLobby}
        />
      )}

      {/* Full Customizable Player Settings Modal (Lobby & In-Match) */}
      <SettingsModal
        open={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        settings={settings}
        onUpdateSettings={setSettings}
        servers={servers}
        selectedServerId={selectedServerId}
        onSelectServerId={setSelectedServerId}
        pingMs={pingMs}
      />

      {/* Level 50 Free Laughing Emote Unlock Ceremony */}
      {showLaughUnlockPopup && (
        <div className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-rose-400 bg-gradient-to-b from-[#2b0918] via-[#140a16] to-[#0b0e14] p-5 text-center shadow-[0_0_50px_rgba(244,63,94,0.45)]">
            <div className="flex justify-end">
              <button
                onClick={() => setShowLaughUnlockPopup(false)}
                className="rounded border border-white/15 bg-white/5 p-1 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-rose-400">
              <Smile className="h-7 w-7" />
            </div>
            <div className="mt-2 text-xs font-black tracking-widest text-rose-400 uppercase">
              LEVEL 50 MILESTONE REACHED!
            </div>
            <h2 className="font-display mt-1 text-2xl font-black text-white">
              Hasna Taunt (LOL) 😂
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Badhai ho! Level 50 par aapka Free Laughing Emote unlock ho gaya hai — Lobby aur Battle me [B] dabakar use karein!
            </p>
            <img
              src={selectedChar.fullBodyUrl}
              alt={selectedChar.name}
              referrerPolicy="no-referrer"
              className="mx-auto mt-3 h-40 w-32 rounded-xl border border-rose-400/50 object-cover object-top"
            />
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button
                onClick={() => {
                  setProgression((prev) => ({ ...prev, selectedEmoteId: 'laugh' }));
                  setShowLaughUnlockPopup(false);
                }}
                className="flex-1 rounded-lg bg-gradient-to-r from-rose-500 to-amber-500 py-2.5 text-xs font-black tracking-wider text-slate-950 hover:brightness-110"
              >
                EQUIP LAUGH EMOTE NOW
              </button>
              <button
                onClick={() => setShowLaughUnlockPopup(false)}
                className="rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level 60 MP40 Predatory Cobra EVO Unlock Ceremony */}
      {showEvoUnlockPopup && (
        <div className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-[#2b0909] via-[#130a12] to-[#0b0e14] p-5 text-center shadow-[0_0_50px_rgba(239,68,68,0.45)]">
            <div className="flex justify-end">
              <button
                onClick={() => setShowEvoUnlockPopup(false)}
                className="rounded border border-white/15 bg-white/5 p-1 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
              <Award className="h-7 w-7" />
            </div>
            <div className="mt-2 text-xs font-black tracking-widest text-red-400 uppercase">
              LEVEL 60 MILESTONE REACHED!
            </div>
            <h2 className="font-display mt-1 text-2xl font-black text-white">
              MP40 Predatory Cobra EVO
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Aapne Level 60 complete kar liya hai! MP40 ki EVO gun skin ab aapke Armory me unlock ho chuki hai.
            </p>
            <WeaponArt
              weaponId="mp40"
              skin={mp40EvoSkin}
              className="mt-4 h-36 w-full rounded-xl border border-amber-400/50"
            />
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button
                onClick={() => {
                  setSelectedWeapon('mp40');
                  setEquippedSkins((prev) => ({ ...prev, mp40: LEVEL_60_EVO_SKIN_ID }));
                  engineRef.current?.setLobbyWeapon('mp40');
                  setShowEvoUnlockPopup(false);
                }}
                className="flex-1 rounded-lg bg-gradient-to-r from-amber-500 to-red-500 py-2.5 text-xs font-black tracking-wider text-slate-950 hover:brightness-110"
              >
                EQUIP MP40 EVO SKIN NOW
              </button>
              <button
                onClick={() => setShowEvoUnlockPopup(false)}
                className="rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </GoogleMapsRootProvider>
  );
}
