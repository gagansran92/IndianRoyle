import { useEffect, useRef, useState } from 'react';
import {
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  Globe,
  Headphones,
  Heart,
  Lock,
  LogOut,
  Map as MapIcon,
  Mic,
  MicOff,
  RotateCw,
  Shield,
  Skull,
  SlidersHorizontal,
  Smile,
  Target,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type { IGameEngine } from '../game/engineInterface';
import {
  COINS_PER_KILL,
  EMOTES,
  WEAPONS,
  getEquippedSkin,
  isEmoteUnlocked,
  type CharacterProfile,
  type EmoteId,
  type EquippedSkinsMap,
  type HudSnapshot,
  type PlayerSettings,
} from '../game/types';
import type { VoiceChatState } from '../game/voiceChat';
import { useGoogleMapsConfig } from './GoogleMapsContext';
import { LiveSatelliteMinimap } from './LiveSatelliteMinimap';
import { Minimap } from './Minimap';
import { RealIndiaMapRecon } from './RealIndiaMapRecon';
import { WeaponArt } from './WeaponArt';

function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
}

interface GameHUDProps {
  hud: HudSnapshot;
  character?: CharacterProfile;
  selectedZoneId?: string;
  playerLevel?: number;
  playerUid?: string;
  selectedEmoteId?: EmoteId;
  engine: IGameEngine | null;
  settings: PlayerSettings;
  equippedSkins: EquippedSkinsMap;
  voiceState: VoiceChatState;
  quotaExceeded?: boolean;
  onToggleTouchMode: () => void;
  onToggleAutoSprint: () => void;
  onToggleMute: () => void;
  onToggleMic: () => void;
  onToggleSpeaker: () => void;
  onToggleVoiceChannel: () => void;
  onOpenSettings: () => void;
  onExitMatch: () => void;
}

export function GameHUD({
  hud,
  character,
  selectedZoneId = 'delhi',
  playerLevel = 48,
  selectedEmoteId = 'salute',
  engine,
  settings,
  equippedSkins,
  voiceState,
  quotaExceeded = false,
  onToggleTouchMode,
  onToggleAutoSprint,
  onToggleMute,
  onToggleMic,
  onToggleSpeaker,
  onOpenSettings,
  onExitMatch,
}: GameHUDProps) {
  const { mapsReady, quotaExceeded: contextQuotaExceeded } = useGoogleMapsConfig();
  const [showFullMap, setShowFullMap] = useState(false);
  const [showEmoteWheel, setShowEmoteWheel] = useState(false);
  const [cleanView, setCleanView] = useState(false);
  const [fullMapMode, setFullMapMode] = useState<'tactical' | 'google'>('google');
  const [minimapMode, setMinimapMode] = useState<'satellite' | 'radar'>('satellite');
  const [mapFocusCityId, setMapFocusCityId] = useState(selectedZoneId);
  const touchMode = settings.touchMode;
  const muted = settings.muted;
  const autoSprint = settings.autoSprint;
  const canShowSatelliteMinimap = mapsReady && !quotaExceeded && !contextQuotaExceeded;

  useEffect(() => {
    setMapFocusCityId(selectedZoneId);
  }, [selectedZoneId]);

  const triggerSelectedOrEmote = (emoteId: EmoteId) => {
    if (!isEmoteUnlocked(emoteId, playerLevel)) return;
    engine?.triggerEmote(emoteId);
    setShowEmoteWheel(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        setShowFullMap((prev) => !prev);
      } else if (e.code === 'KeyB' && hud.phase === 'combat') {
        setShowEmoteWheel((prev) => !prev);
      } else if (e.code === 'Escape') {
        if (showFullMap) setShowFullMap(false);
        if (showEmoteWheel) setShowEmoteWheel(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showFullMap, showEmoteWheel, hud.phase]);

  // Virtual joystick tracking
  const joyOrigin = useRef<{ x: number; y: number; id: number } | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const lookTouch = useRef<{ x: number; y: number; id: number } | null>(null);
  const fireDrag = useRef<{ x: number; y: number; id: number } | null>(null);

  const handleJoyStart = (e: React.TouchEvent) => {
    const t = e.changedTouches[0];
    if (!t) return;
    joyOrigin.current = { x: t.clientX, y: t.clientY, id: t.identifier };
  };

  const handleJoyMove = (e: React.TouchEvent) => {
    if (!joyOrigin.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyOrigin.current.id) {
        const dx = t.clientX - joyOrigin.current.x;
        const dy = t.clientY - joyOrigin.current.y;
        const maxR = 42;
        const dist = Math.hypot(dx, dy);
        const clamped = dist > maxR ? maxR / dist : 1;
        const nx = (dx * clamped) / maxR;
        const ny = (dy * clamped) / maxR;
        setJoyKnob({ x: dx * clamped, y: dy * clamped });
        engine?.setVirtualMove(nx, ny);
      }
    }
  };

  const handleJoyEnd = () => {
    joyOrigin.current = null;
    setJoyKnob({ x: 0, y: 0 });
    engine?.setVirtualMove(0, 0);
  };

  const handleLookStart = (e: React.TouchEvent) => {
    const t = e.changedTouches[0];
    if (!t) return;
    lookTouch.current = { x: t.clientX, y: t.clientY, id: t.identifier };
  };

  const handleLookMove = (e: React.TouchEvent) => {
    if (!lookTouch.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouch.current.id) {
        const dx = t.clientX - lookTouch.current.x;
        const dy = t.clientY - lookTouch.current.y;
        lookTouch.current.x = t.clientX;
        lookTouch.current.y = t.clientY;
        engine?.addVirtualLook(dx * 1.4, dy * 1.4);
      }
    }
  };

  const handleLookEnd = () => {
    lookTouch.current = null;
  };

  const handleFireTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    if (t) {
      fireDrag.current = { x: t.clientX, y: t.clientY, id: t.identifier };
    }
    engine?.triggerFire(true);
  };

  const handleFireTouchMove = (e: React.TouchEvent) => {
    if (!fireDrag.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === fireDrag.current.id) {
        const dx = t.clientX - fireDrag.current.x;
        const dy = t.clientY - fireDrag.current.y;
        fireDrag.current.x = t.clientX;
        fireDrag.current.y = t.clientY;
        engine?.addVirtualLook(dx * 1.35, dy * 1.35);
      }
    }
  };

  const handleFireTouchEnd = () => {
    fireDrag.current = null;
    engine?.triggerFire(false);
  };

  const spreadPx = Math.min(26, 6 + hud.crosshairSpread * 160);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none">
      {/* Touch Look Zone across right half when Touch Mode active */}
      {touchMode && (
        <div
          className="pointer-events-auto absolute inset-y-0 right-0 left-1/3 z-0"
          onTouchStart={handleLookStart}
          onTouchMove={handleLookMove}
          onTouchEnd={handleLookEnd}
        />
      )}

      {/* 4x AWM Sniper Scope Overlay (Pure optical reticle, zero text) */}
      {hud.isSniperScoped && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center bg-black/75">
          <div className="relative h-[min(78vw,78vh)] w-[min(78vw,78vh)] rounded-full border-4 border-slate-900 shadow-[0_0_0_9999px_rgba(0,0,0,0.92)]">
            <div className="absolute inset-x-0 top-1/2 h-px bg-emerald-400/80" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-emerald-400/80" />
            <div className="absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500" />
          </div>
        </div>
      )}

      {/* Subtle Blue Zone edge vignette (no text) */}
      {hud.outsideZone && hud.phase === 'combat' && (
        <div className="pointer-events-none fixed inset-0 border-4 border-sky-500/40" />
      )}

      {/* TOP-LEFT: Pure Minimap + Numeric Zone Timer + Micro Squad HP Bars (Zero prose) */}
      {!cleanView && (
        <div className="pointer-events-auto absolute top-2.5 left-2.5 z-20 flex flex-col gap-1.5">
          <div className="flex flex-col gap-1">
            {!showFullMap && canShowSatelliteMinimap && minimapMode === 'satellite' ? (
              <LiveSatelliteMinimap hud={hud} onClick={() => setShowFullMap(true)} />
            ) : (
              <Minimap hud={hud} onClick={() => setShowFullMap(true)} />
            )}
            <div className="flex items-center gap-1">
              <div className="flex flex-1 items-center justify-between rounded border border-white/15 bg-[#0b0e14]/82 px-2 py-0.5 text-[11px]">
                <span className="flex items-center gap-1 font-mono-tabular font-bold text-sky-300">
                  <Shield className="h-3 w-3" />
                  {formatClock(hud.zoneTimerSec)}
                </span>
                <button
                  onClick={() => setShowFullMap(true)}
                  className="text-amber-300 hover:text-amber-200"
                >
                  <MapIcon className="h-3.5 w-3.5" />
                </button>
              </div>
              {canShowSatelliteMinimap && (
                <button
                  onClick={() =>
                    setMinimapMode((m) => (m === 'satellite' ? 'radar' : 'satellite'))
                  }
                  className="rounded border border-white/15 bg-[#0b0e14]/82 p-1 text-sky-300 hover:bg-sky-500/20"
                >
                  <Globe className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {hud.squadMembers && hud.squadMembers.length > 0 && (
            <div className="flex w-36 flex-col gap-1 rounded border border-white/10 bg-[#0b0e14]/75 px-2 py-1.5">
              {hud.squadMembers.map((m, idx) => {
                const hpPct = m.maxHp > 0 ? Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100)) : 0;
                return (
                  <div key={m.id} className="flex items-center gap-1.5">
                    <span className="font-mono-tabular w-2.5 text-[9px] font-bold text-amber-300">
                      {idx + 1}
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded bg-slate-800">
                      <div
                        className={`h-full transition-all duration-150 ${m.alive ? 'bg-emerald-400' : 'bg-red-500/60'}`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* FULL INDIA MAP MODAL ([M] KEY) */}
      {showFullMap && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="flex h-[min(640px,90vh)] w-[min(980px,95vw)] flex-col gap-3 rounded-xl border border-amber-400/35 bg-[#0b0e14]/96 p-4 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <MapIcon className="h-4 w-4 text-amber-400" />
                <span className="font-display text-base font-bold text-white">
                  INDIA MAP
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <button
                  onClick={() => setFullMapMode('google')}
                  className={`flex items-center gap-1 rounded-md px-3 py-1 font-semibold ${
                    fullMapMode === 'google'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  Satellite
                </button>
                <button
                  onClick={() => setFullMapMode('tactical')}
                  className={`rounded-md px-3 py-1 font-semibold ${
                    fullMapMode === 'tactical'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  Radar
                </button>
                <button
                  onClick={() => setShowFullMap(false)}
                  className="ml-2 rounded-md border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:bg-red-500/25 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {fullMapMode === 'tactical' ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 overflow-auto">
                <Minimap hud={hud} size={420} showRegionLabels />
              </div>
            ) : (
              <div className="flex-1 min-h-0">
                <RealIndiaMapRecon
                  selectedZoneId={mapFocusCityId}
                  onSelectZoneId={setMapFocusCityId}
                  onDeployMatch={() => setShowFullMap(false)}
                  hud={hud}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOP-RIGHT: Icon + Numeric Counters Only & Icon Buttons (Zero text clutter) */}
      <div className="pointer-events-auto absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0b0e14]/82 px-2.5 py-1.5">
        {!cleanView && (
          <div className="flex items-center gap-2.5 pr-1 text-xs">
            <span className="flex items-center gap-1 font-mono-tabular font-bold text-white">
              <Users className="h-3.5 w-3.5 text-emerald-400" />
              {hud.aliveCount}
            </span>
            <span className="flex items-center gap-1 font-mono-tabular font-bold text-amber-400">
              <Skull className="h-3.5 w-3.5" />
              {hud.kills}
            </span>
            <span className="flex items-center gap-1 font-mono-tabular font-bold text-amber-300">
              <Coins className="h-3.5 w-3.5" />
              +{hud.coinsEarned ?? hud.kills * COINS_PER_KILL}
            </span>
            <span className="flex items-center gap-1 font-mono-tabular font-bold text-slate-200">
              <Clock className="h-3.5 w-3.5 text-sky-400" />
              {formatClock(hud.matchRemainingSec)}
            </span>
          </div>
        )}

        <div className={`flex items-center gap-1 ${!cleanView ? 'border-l border-white/10 pl-1.5' : ''}`}>
          {!cleanView && (
            <>
              <button
                onClick={onToggleMic}
                className={`rounded p-1.5 transition-colors ${
                  voiceState.micEnabled
                    ? voiceState.localSpeaking
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                {voiceState.micEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
              </button>
              <button
                onClick={onToggleSpeaker}
                className={`rounded p-1.5 ${
                  voiceState.speakerMuted
                    ? 'bg-red-500/25 text-red-300'
                    : 'bg-white/10 text-sky-300 hover:bg-white/20'
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onToggleTouchMode}
                className={`rounded p-1.5 ${
                  touchMode ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                <Gamepad2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onToggleMute}
                className="rounded bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                onClick={onOpenSettings}
                className="rounded bg-amber-500/20 p-1.5 text-amber-300 hover:bg-amber-500 hover:text-slate-950"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            onClick={() => setCleanView((prev) => !prev)}
            className="rounded bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
          >
            {cleanView ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={onExitMatch}
            className="rounded bg-red-500/20 p-1.5 text-red-300 hover:bg-red-500/35"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* CENTER CROSSHAIR ONLY (Pure reticle + hitmarker, zero text) */}
      {hud.phase === 'combat' && !hud.isSniperScoped && !hud.inVehicle && (() => {
        const chColor = hud.aimingAtEnemy ? '#ef4444' : settings.crosshairColor;
        return (
          <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
            <div className="relative h-16 w-16">
              {settings.crosshairStyle !== 'dot' && settings.crosshairStyle !== 'circle' && (
                <>
                  <span
                    className="absolute top-1/2 left-1/2 h-0.5 w-2.5 -translate-y-1/2 transition-colors"
                    style={{ backgroundColor: chColor, transform: `translate(${spreadPx}px, -50%)` }}
                  />
                  <span
                    className="absolute top-1/2 left-1/2 h-0.5 w-2.5 -translate-y-1/2 transition-colors"
                    style={{ backgroundColor: chColor, transform: `translate(calc(-100% - ${spreadPx}px), -50%)` }}
                  />
                  <span
                    className="absolute top-1/2 left-1/2 h-2.5 w-0.5 -translate-x-1/2 transition-colors"
                    style={{ backgroundColor: chColor, transform: `translate(-50%, ${spreadPx}px)` }}
                  />
                  <span
                    className="absolute top-1/2 left-1/2 h-2.5 w-0.5 -translate-x-1/2 transition-colors"
                    style={{ backgroundColor: chColor, transform: `translate(-50%, calc(-100% - ${spreadPx}px))` }}
                  />
                </>
              )}

              {(settings.crosshairStyle === 'tactical' || settings.crosshairStyle === 'circle') && (
                <span
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-all"
                  style={{
                    borderColor: chColor,
                    width: `${Math.max(18, spreadPx * 2 + 6)}px`,
                    height: `${Math.max(18, spreadPx * 2 + 6)}px`,
                    opacity: 0.78,
                  }}
                />
              )}

              <span
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all"
                style={{
                  backgroundColor: hud.aimingAtEnemy ? '#ef4444' : settings.crosshairStyle === 'dot' ? chColor : '#fbbf24',
                  width: hud.aimingAtEnemy || settings.crosshairStyle === 'dot' ? '7px' : '4px',
                  height: hud.aimingAtEnemy || settings.crosshairStyle === 'dot' ? '7px' : '4px',
                  boxShadow: hud.aimingAtEnemy ? '0 0 8px #ef4444' : undefined,
                }}
              />

              {hud.hitMarker !== 'none' && (
                <div
                  className={`absolute inset-0 flex items-center justify-center font-bold ${
                    hud.hitMarker === 'headshot' ? 'text-amber-400 scale-125' : 'text-red-500'
                  }`}
                >
                  <Crosshair className="h-6 w-6 rotate-45" />
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Numeric Damage Popups ONLY */}
      {settings.damageNumbers !== 'off' &&
        hud.floatingDamages.map((dmg) => (
          <div
            key={dmg.id}
            className={`pointer-events-none font-mono-tabular fixed z-30 -translate-x-1/2 font-bold ${
              settings.damageNumbers === 'large'
                ? dmg.headshot
                  ? 'text-3xl text-amber-400'
                  : 'text-xl text-white'
                : dmg.headshot
                  ? 'text-xl text-amber-400'
                  : 'text-base text-white'
            }`}
            style={{ left: dmg.x, top: dmg.y, opacity: Math.max(0, 1 - dmg.age / 0.75) }}
          >
            {dmg.amount}
          </div>
        ))}

      {/* Plane Eject Icon Button (Bottom-Right corner only, ZERO center text!) */}
      {hud.phase === 'plane' && !cleanView && (
        <div className="pointer-events-auto fixed right-6 bottom-24 z-30">
          <button
            onClick={() => engine?.triggerInteract()}
            className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-300 bg-gradient-to-br from-amber-500 to-orange-600 text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.55)] hover:brightness-110 active:scale-95"
          >
            <ChevronDown className="h-8 w-8 stroke-[2.8]" />
          </button>
        </div>
      )}

      {/* Subtle Reload / Heal Progress Strip (NO text!) */}
      {(hud.isReloading || hud.isHealing) && !cleanView && (
        <div className="pointer-events-none fixed bottom-28 left-1/2 z-20 w-36 -translate-x-1/2 overflow-hidden rounded-full bg-black/60 p-0.5">
          <div
            className={`h-1.5 rounded-full transition-all ${hud.isHealing ? 'bg-emerald-400' : 'bg-amber-400'}`}
            style={{
              width: `${Math.min(100, (hud.isHealing ? hud.healProgress : hud.reloadProgress) * 100)}%`,
            }}
          />
        </div>
      )}

      {/* BOTTOM-CENTER: Pure Icon + Number HUD (Zero words on screen!) */}
      {!cleanView && (
        <div
          className="pointer-events-auto fixed bottom-2.5 left-1/2 z-20 flex flex-col items-center gap-1.5 origin-bottom"
          style={{
            transform: `translateX(-50%) scale(${settings.hudScale})`,
            opacity: settings.hudOpacity,
          }}
        >
          {/* Emote Wheel (only appears when user presses [B] or Emote icon) */}
          {showEmoteWheel && hud.phase === 'combat' && (
            <div className="w-[min(460px,92vw)] rounded-xl border border-amber-400/50 bg-[#0b0e14]/96 p-2.5 shadow-2xl">
              <div className="mb-1.5 flex items-center justify-between">
                <Smile className="h-4 w-4 text-amber-300" />
                <button
                  onClick={() => setShowEmoteWheel(false)}
                  className="rounded border border-white/15 bg-white/5 p-1 text-slate-300 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {EMOTES.map((em) => {
                  const unlocked = isEmoteUnlocked(em.id, playerLevel);
                  const isSelected = em.id === selectedEmoteId;
                  return (
                    <button
                      key={em.id}
                      disabled={!unlocked}
                      onClick={() => triggerSelectedOrEmote(em.id)}
                      className={`flex flex-col items-center justify-center rounded-lg border p-2 transition-colors ${
                        unlocked
                          ? isSelected
                            ? 'border-amber-400 bg-amber-500/20 text-white'
                            : 'border-white/15 bg-white/5 text-white hover:border-amber-400/60'
                          : 'border-white/5 bg-black/50 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <span className="text-lg">{em.cueText}</span>
                      {!unlocked && <Lock className="mt-0.5 h-3 w-3 text-rose-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Compact Icon-Only Action Strip */}
          {hud.phase === 'combat' && (
            <div className="flex items-center justify-center gap-1.5">
              {hud.interactPrompt && (
                <button
                  onClick={() => engine?.triggerInteract()}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400 bg-amber-500 text-slate-950 shadow-lg active:scale-95"
                >
                  <Car className="h-4 w-4" />
                </button>
              )}

              <button
                onClick={() => engine?.triggerGloo()}
                style={hud.equippedGlooSkinColor ? { borderColor: hud.equippedGlooSkinColor } : undefined}
                className="flex h-8 items-center gap-1 rounded-lg border border-sky-400/65 bg-sky-500/20 px-2 text-xs font-bold text-sky-200 hover:bg-sky-400 hover:text-slate-950"
              >
                <Shield
                  className="h-3.5 w-3.5"
                  style={hud.equippedGlooSkinColor ? { color: hud.equippedGlooSkinColor } : undefined}
                />
                <span className="font-mono-tabular text-white">{hud.glooWalls}</span>
              </button>

              <button
                onClick={() => engine?.triggerMedkit()}
                className="flex h-8 items-center gap-1 rounded-lg border border-emerald-400/40 bg-[#0b0e14]/85 px-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
              >
                <Heart className="h-3.5 w-3.5" />
                <span className="font-mono-tabular text-white">{hud.medkits}</span>
              </button>

              <button
                onClick={() => engine?.triggerGrenade()}
                className="flex h-8 items-center gap-1 rounded-lg border border-red-400/40 bg-[#0b0e14]/85 px-2 text-xs font-bold text-red-300 hover:bg-red-500/20"
              >
                <Flame className="h-3.5 w-3.5" />
                <span className="font-mono-tabular text-white">{hud.grenades}</span>
              </button>

              <button
                onClick={() => engine?.triggerDash()}
                disabled={(hud.dashCooldownLeft ?? 0) > 0}
                className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-bold ${
                  hud.isDashing
                    ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                    : (hud.dashCooldownLeft ?? 0) > 0
                      ? 'border-white/10 bg-[#0b0e14]/75 text-slate-500'
                      : 'border-cyan-400/45 bg-[#0b0e14]/85 text-cyan-300 hover:bg-cyan-500/20'
                }`}
              >
                <Wind className="h-3.5 w-3.5" />
                {(hud.dashCooldownLeft ?? 0) > 0 && (
                  <span className="font-mono-tabular text-[10px]">{hud.dashCooldownLeft}</span>
                )}
              </button>

              <button
                onClick={() => engine?.triggerSkill()}
                disabled={hud.skillCooldownLeft > 0}
                className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-bold ${
                  hud.skillActiveLeft > 0
                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                    : hud.skillCooldownLeft > 0
                      ? 'border-white/10 bg-[#0b0e14]/75 text-slate-500'
                      : 'border-amber-400/45 bg-[#0b0e14]/85 text-amber-300 hover:bg-amber-500/20'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                {hud.skillCooldownLeft > 0 && (
                  <span className="font-mono-tabular text-[10px]">{hud.skillCooldownLeft}</span>
                )}
              </button>

              <button
                onClick={() => setShowEmoteWheel((prev) => !prev)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                  showEmoteWheel || hud.activeEmoteId
                    ? 'border-rose-400 bg-rose-500 text-white'
                    : 'border-rose-400/45 bg-[#0b0e14]/85 text-rose-300 hover:bg-rose-500/20'
                }`}
              >
                <Smile className="h-3.5 w-3.5" />
              </button>

              {!touchMode && (
                <>
                  <button
                    onClick={() => engine?.triggerAds()}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                      hud.isAds
                        ? 'border-amber-400 bg-amber-500 text-slate-950'
                        : 'border-white/15 bg-[#0b0e14]/85 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    <Target className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => engine?.triggerReload()}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#0b0e14]/85 text-slate-200 hover:bg-white/15"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          )}

          {/* Bottom Bar: Portrait + HP/EP/Armor Bars + Weapon Silhouettes & Ammo Counts ONLY */}
          <div className="flex items-center justify-center gap-2.5 rounded-xl border border-white/12 bg-[#0b0e14]/86 px-3 py-2">
            {character?.portraitUrl && (
              <img
                src={character.portraitUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="hidden sm:block h-11 w-10 rounded-lg border border-amber-400/45 object-cover object-top"
              />
            )}

            {/* Armor / EP / HP Numeric & Bar Stack */}
            <div className="w-40">
              <div className="grid grid-cols-2 gap-1.5">
                <div className="flex items-center gap-1">
                  <Shield className="h-2.5 w-2.5 text-sky-400 shrink-0" />
                  <div className="h-1 flex-1 overflow-hidden rounded bg-slate-800">
                    <div
                      className="h-full bg-sky-400 transition-all duration-150"
                      style={{
                        width: `${hud.vestLevel > 0 && hud.vestMaxHp > 0 ? Math.min(100, (hud.vestHp / hud.vestMaxHp) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Shield className="h-2.5 w-2.5 text-purple-400 shrink-0" />
                  <div className="h-1 flex-1 overflow-hidden rounded bg-slate-800">
                    <div
                      className="h-full bg-purple-400 transition-all duration-150"
                      style={{
                        width: `${hud.helmetLevel > 0 && hud.helmetMaxHp > 0 ? Math.min(100, (hud.helmetHp / hud.helmetMaxHp) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-1 h-1 w-full overflow-hidden rounded bg-slate-800">
                <div
                  className="h-full bg-amber-400 transition-all duration-150"
                  style={{ width: `${(hud.ep / hud.maxEp) * 100}%` }}
                />
              </div>

              <div className="mt-1 flex items-center gap-1.5">
                <div className="h-2 flex-1 overflow-hidden rounded bg-slate-800">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hud.hp > 70 ? 'bg-emerald-400' : 'bg-red-500'
                    }`}
                    style={{ width: `${(hud.hp / hud.maxHp) * 100}%` }}
                  />
                </div>
                <span className="font-mono-tabular text-xs font-bold text-white">
                  {hud.hp}
                </span>
              </div>
            </div>

            {/* 3 Weapon Silhouettes + Ammo Counts (Zero words) */}
            <div className="flex items-center gap-1.5">
              {hud.slots.map((slot, idx) => {
                const spec = slot.weaponId ? WEAPONS[slot.weaponId] : null;
                const skin = slot.weaponId ? getEquippedSkin(slot.weaponId, equippedSkins) : null;
                const isActive = hud.activeSlot === idx;
                const skinGlow = skin ? skin.glowColor ?? skin.accentColor : '#f59e0b';
                return (
                  <button
                    key={idx}
                    onClick={() => engine?.switchSlot(idx as 0 | 1 | 2)}
                    style={
                      isActive && skin
                        ? {
                            borderColor: skinGlow,
                            boxShadow: `0 0 12px ${skinGlow}40`,
                          }
                        : undefined
                    }
                    className={`relative flex items-center gap-1.5 overflow-hidden rounded-lg border px-2 py-1 transition-colors ${
                      isActive
                        ? 'bg-amber-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {skin && (
                      <span
                        className="absolute inset-x-0 bottom-0 h-0.5"
                        style={{ backgroundColor: skinGlow }}
                      />
                    )}
                    {spec && skin && slot.weaponId ? (
                      <WeaponArt
                        weaponId={slot.weaponId}
                        skin={skin}
                        compact
                        className="h-8 w-11 shrink-0 rounded border border-white/15"
                      />
                    ) : (
                      <div className="h-8 w-11 shrink-0 rounded border border-white/5 bg-black/30" />
                    )}
                    <div className="font-mono-tabular text-[11px] font-bold text-amber-300">
                      {spec ? (spec.isMelee ? '∞' : `${slot.ammoInMag}/${slot.reserveAmmo}`) : `${idx + 1}`}
                    </div>
                  </button>
                );
              })}
            </div>

            {hud.inVehicle && (
              <span className="font-mono-tabular text-xs font-bold text-amber-300">
                {hud.vehicleSpeedKmh}
              </span>
            )}
          </div>
        </div>
      )}

      {/* MOBILE / TOUCH CONTROLS OVERLAY (Icon-only buttons, zero text) */}
      {touchMode && !cleanView && (
        <>
          <div
            className="pointer-events-auto fixed bottom-28 left-5 z-30 flex flex-col items-start gap-2.5 origin-bottom-left"
            style={{ transform: `scale(${settings.hudScale})`, opacity: settings.hudOpacity }}
          >
            <div className="flex items-center gap-2">
              <button
                onClick={onToggleAutoSprint}
                className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                  autoSprint
                    ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                    : 'border-white/25 bg-[#0b0e14]/85 text-slate-200'
                }`}
              >
                <Wind className="h-4 w-4" />
              </button>
              {(settings.leftFireButton === 'always' ||
                (settings.leftFireButton === 'scope' && hud.isAds)) && (
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    engine?.triggerFire(true);
                  }}
                  onPointerUp={() => engine?.triggerFire(false)}
                  onPointerCancel={() => engine?.triggerFire(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/80 bg-amber-500/25 text-amber-200 active:bg-amber-500 active:text-slate-950"
                >
                  <Crosshair className="h-5 w-5" />
                </button>
              )}
            </div>

            <div
              className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/25 bg-black/45"
              onTouchStart={handleJoyStart}
              onTouchMove={handleJoyMove}
              onTouchEnd={handleJoyEnd}
            >
              <div
                className="h-11 w-11 rounded-full bg-amber-400/85 shadow-lg"
                style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
              />
            </div>
          </div>

          <div
            className="pointer-events-auto fixed right-5 bottom-28 z-30 grid grid-cols-3 gap-2 origin-bottom-right"
            style={{ transform: `scale(${settings.hudScale})`, opacity: settings.hudOpacity }}
          >
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                engine?.triggerGloo();
              }}
              style={hud.equippedGlooSkinColor ? { borderColor: hud.equippedGlooSkinColor } : undefined}
              className="flex h-11 w-12 flex-col items-center justify-center rounded-full border-2 border-sky-300 bg-sky-500/30 text-[10px] font-black text-sky-100 active:scale-90"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{hud.glooWalls}</span>
            </button>
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                engine?.triggerDash();
              }}
              disabled={(hud.dashCooldownLeft ?? 0) > 0}
              className={`flex h-11 w-12 items-center justify-center rounded-full border ${
                hud.isDashing
                  ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                  : (hud.dashCooldownLeft ?? 0) > 0
                    ? 'border-white/15 bg-[#0b0e14]/70 text-slate-500'
                    : 'border-cyan-400/60 bg-[#0b0e14]/85 text-cyan-300'
              }`}
            >
              {(hud.dashCooldownLeft ?? 0) > 0 ? (
                <span className="font-mono-tabular text-xs font-bold">{hud.dashCooldownLeft}</span>
              ) : (
                <Wind className="h-4 w-4" />
              )}
            </button>
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                setShowEmoteWheel((prev) => !prev);
              }}
              className="flex h-11 w-12 items-center justify-center rounded-full border border-rose-400/60 bg-[#0b0e14]/85 text-rose-300"
            >
              <Smile className="h-4 w-4" />
            </button>
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                if (settings.scopeMode === 'hold') {
                  engine?.triggerAds(true);
                } else {
                  engine?.triggerAds();
                }
              }}
              onPointerUp={() => {
                if (settings.scopeMode === 'hold') {
                  engine?.triggerAds(false);
                }
              }}
              onPointerCancel={() => {
                if (settings.scopeMode === 'hold') {
                  engine?.triggerAds(false);
                }
              }}
              className={`flex h-11 w-12 items-center justify-center rounded-full border ${
                hud.isAds
                  ? 'border-amber-300 bg-amber-500 text-slate-950'
                  : 'border-white/25 bg-[#0b0e14]/85 text-white'
              }`}
            >
              <Target className="h-4 w-4" />
            </button>
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                engine?.triggerJump();
              }}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#0b0e14]/85 text-white active:bg-amber-500"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                engine?.triggerCrouch();
              }}
              className={`flex h-12 w-12 items-center justify-center rounded-full border ${
                hud.isCrouching
                  ? 'border-amber-300 bg-amber-500 text-slate-950'
                  : 'border-white/25 bg-[#0b0e14]/85 text-white'
              }`}
            >
              <ChevronDown className="h-5 w-5" />
            </button>
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                engine?.triggerReload();
              }}
              className="col-span-1 flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#0b0e14]/85 text-white active:bg-amber-500"
            >
              <RotateCw className="h-4 w-4" />
            </button>
            <button
              onTouchStart={handleFireTouchStart}
              onTouchMove={handleFireTouchMove}
              onTouchEnd={handleFireTouchEnd}
              onMouseDown={() => engine?.triggerFire(true)}
              onMouseUp={() => engine?.triggerFire(false)}
              className="col-span-2 flex h-14 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500 text-slate-950 shadow-lg active:scale-95"
            >
              <Crosshair className="h-6 w-6" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
