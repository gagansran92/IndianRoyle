import { useState } from 'react';
import {
  Crosshair,
  Gamepad2,
  Monitor,
  RotateCcw,
  Server,
  SlidersHorizontal,
  Volume2,
  X,
} from 'lucide-react';
import {
  DEFAULT_PLAYER_SETTINGS,
  type GraphicsQuality,
  type IndianServerInfo,
  type PlayerSettings,
} from '../game/types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: PlayerSettings;
  onUpdateSettings: (next: PlayerSettings) => void;
  servers?: IndianServerInfo[];
  selectedServerId?: string;
  onSelectServerId?: (id: string) => void;
  pingMs?: number;
}

type SettingsTab = 'sensitivity' | 'controls' | 'display' | 'audio';

export function SettingsModal({
  open,
  onClose,
  settings,
  onUpdateSettings,
  servers = [],
  selectedServerId,
  onSelectServerId,
  pingMs = 16,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('sensitivity');

  if (!open) return null;

  const patch = <K extends keyof PlayerSettings>(key: K, value: PlayerSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: value });
  };

  const applyPreset = (preset: 'low' | 'medium' | 'high' | 'onetap') => {
    if (preset === 'low') {
      onUpdateSettings({
        ...settings,
        generalSensitivity: 0.65,
        redDotSensitivity: 0.7,
        adsSensitivity: 0.6,
        sniperSensitivity: 0.45,
      });
    } else if (preset === 'medium') {
      onUpdateSettings({
        ...settings,
        generalSensitivity: 1.0,
        redDotSensitivity: 1.0,
        adsSensitivity: 0.85,
        sniperSensitivity: 0.65,
      });
    } else if (preset === 'high') {
      onUpdateSettings({
        ...settings,
        generalSensitivity: 1.55,
        redDotSensitivity: 1.45,
        adsSensitivity: 1.2,
        sniperSensitivity: 0.95,
      });
    } else {
      onUpdateSettings({
        ...settings,
        generalSensitivity: 2.0,
        redDotSensitivity: 1.9,
        adsSensitivity: 1.4,
        sniperSensitivity: 1.15,
        aimAssist: 'full',
      });
    }
  };

  const handleQualityPreset = (q: GraphicsQuality) => {
    if (q === 'smooth') {
      onUpdateSettings({ ...settings, quality: 'smooth', renderScale: 0.75, shadows: false });
    } else if (q === 'standard') {
      onUpdateSettings({ ...settings, quality: 'standard', renderScale: 1.0, shadows: true });
    } else {
      onUpdateSettings({ ...settings, quality: 'ultra', renderScale: 1.4, shadows: true });
    }
  };

  const tabs: Array<{ id: SettingsTab; label: string; icon: typeof SlidersHorizontal }> = [
    { id: 'sensitivity', label: 'Sensitivity', icon: Crosshair },
    { id: 'controls', label: 'Controls & HUD', icon: Gamepad2 },
    { id: 'display', label: 'Graphics & FOV', icon: Monitor },
    { id: 'audio', label: 'Sound & Server', icon: Volume2 },
  ];

  const crosshairColors: Array<{ hex: PlayerSettings['crosshairColor']; label: string }> = [
    { hex: '#ffffff', label: 'White' },
    { hex: '#fbbf24', label: 'Gold' },
    { hex: '#22c55e', label: 'Neon' },
    { hex: '#38bdf8', label: 'Cyan' },
    { hex: '#ef4444', label: 'Red' },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-3 sm:p-5">
      <div className="flex max-h-[90vh] w-[min(780px,96vw)] flex-col overflow-hidden rounded-xl border border-amber-400/40 bg-[#0b0e14] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#101622] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-4 w-4 text-amber-400" />
            <div>
              <h2 className="font-display text-base font-black tracking-wide text-white uppercase">
                Custom Player Settings
              </h2>
              <p className="text-[11px] text-slate-400">
                Apne hisab se sensitivity, controls, HUD, graphics & audio set karo — auto-saved!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onUpdateSettings({ ...DEFAULT_PLAYER_SETTINGS })}
              className="flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/15"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
            <button
              onClick={onClose}
              aria-label="Close Settings"
              className="rounded border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:bg-red-500/25 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-white/10 bg-[#0d121c] px-4 py-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {tab === 'sensitivity' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 p-3">
                <span className="font-semibold text-slate-200">Quick Base Templates (Free to tweak below):</span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => applyPreset('low')}
                    className="rounded border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-amber-400"
                  >
                    Slow Precision
                  </button>
                  <button
                    onClick={() => applyPreset('medium')}
                    className="rounded border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-amber-400"
                  >
                    Balanced
                  </button>
                  <button
                    onClick={() => applyPreset('high')}
                    className="rounded border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-amber-400"
                  >
                    Fast Rusher
                  </button>
                  <button
                    onClick={() => applyPreset('onetap')}
                    className="rounded border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25"
                  >
                    One-Tap Headshot Pro
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    key: 'generalSensitivity' as const,
                    label: 'General Look Sensitivity',
                    desc: 'Camera turn speed while running & looking',
                  },
                  {
                    key: 'redDotSensitivity' as const,
                    label: 'Red Dot / Hipfire Sensitivity',
                    desc: 'Aim drag speed without scope',
                  },
                  {
                    key: 'adsSensitivity' as const,
                    label: '2x / Scope ADS Sensitivity',
                    desc: 'AR / SMG scope tracking speed',
                  },
                  {
                    key: 'sniperSensitivity' as const,
                    label: '4x AWM / Kar98k Scope Sensitivity',
                    desc: 'Fine sniper scope precision speed',
                  },
                ].map((item) => {
                  const val = settings[item.key];
                  return (
                    <div key={item.key} className="rounded-lg border border-white/10 bg-[#111724] p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">{item.label}</span>
                        <span className="font-mono-tabular rounded bg-amber-500/20 px-2 py-0.5 font-bold text-amber-300">
                          {Math.round(val * 100)}%
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">{item.desc}</p>
                      <input
                        type="range"
                        min={0.2}
                        max={2.5}
                        step={0.05}
                        value={val}
                        onChange={(e) => patch(item.key, Number(e.target.value))}
                        className="mt-2.5 w-full accent-amber-500"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div>
                    <div className="font-bold text-white">Invert Y-Axis Look</div>
                    <div className="text-[11px] text-slate-400">Reverse vertical mouse/touch aim</div>
                  </div>
                  <button
                    onClick={() => patch('invertY', !settings.invertY)}
                    className={`rounded px-3 py-1 font-bold ${
                      settings.invertY ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {settings.invertY ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div className="mb-1.5 font-bold text-white">Aim Assist Lock</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['off', 'precision', 'full'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => patch('aimAssist', m)}
                        className={`rounded py-1 font-bold capitalize ${
                          settings.aimAssist === m
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'controls' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div>
                    <div className="font-bold text-white">Control Layout</div>
                    <div className="text-[11px] text-slate-400">Switch PC Keyboard/Mouse or Touch HUD</div>
                  </div>
                  <button
                    onClick={() => patch('touchMode', !settings.touchMode)}
                    className={`rounded px-3 py-1 font-bold ${
                      settings.touchMode ? 'bg-amber-500 text-slate-950' : 'bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {settings.touchMode ? 'Touch HUD' : 'PC Mode'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div>
                    <div className="font-bold text-white">Auto-Sprint</div>
                    <div className="text-[11px] text-slate-400">Automatically sprint when moving forward</div>
                  </div>
                  <button
                    onClick={() => patch('autoSprint', !settings.autoSprint)}
                    className={`rounded px-3 py-1 font-bold ${
                      settings.autoSprint ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {settings.autoSprint ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div>
                    <div className="font-bold text-white">Auto-Pickup Weapons & Loot</div>
                    <div className="text-[11px] text-slate-400">Turn OFF if you prefer manual [F] looting</div>
                  </div>
                  <button
                    onClick={() => patch('autoPickup', !settings.autoPickup)}
                    className={`rounded px-3 py-1 font-bold ${
                      settings.autoPickup ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {settings.autoPickup ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div className="mb-1.5 font-bold text-white">Right-Click Scope Mode</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['toggle', 'hold'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => patch('scopeMode', m)}
                        className={`rounded py-1 font-bold capitalize ${
                          settings.scopeMode === m
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Left Fire & HUD Customization */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div className="mb-1.5 font-bold text-white">Left Fire Button (Touch HUD)</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['always', 'scope', 'off'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => patch('leftFireButton', m)}
                        className={`rounded py-1 font-bold capitalize ${
                          settings.leftFireButton === m
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div className="mb-1.5 font-bold text-white">Damage Numbers Style</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['classic', 'large', 'off'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => patch('damageNumbers', m)}
                        className={`rounded py-1 font-bold capitalize ${
                          settings.damageNumbers === m
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div className="flex justify-between">
                    <span className="font-bold text-white">HUD Button Scale</span>
                    <span className="font-mono-tabular text-amber-300">{Math.round(settings.hudScale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.25}
                    step={0.05}
                    value={settings.hudScale}
                    onChange={(e) => patch('hudScale', Number(e.target.value))}
                    className="mt-2 w-full accent-amber-500"
                  />
                </div>

                <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div className="flex justify-between">
                    <span className="font-bold text-white">HUD Transparency</span>
                    <span className="font-mono-tabular text-amber-300">{Math.round(settings.hudOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.45}
                    max={1.0}
                    step={0.05}
                    value={settings.hudOpacity}
                    onChange={(e) => patch('hudOpacity', Number(e.target.value))}
                    className="mt-2 w-full accent-amber-500"
                  />
                </div>
              </div>

              {/* Custom Crosshair Style & Color */}
              <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-white">Custom Crosshair Type & Color</div>
                    <div className="text-[11px] text-slate-400">Customize crosshair shape and color for crisp aim</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {(['classic', 'dot', 'tactical', 'circle'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => patch('crosshairStyle', st)}
                        className={`rounded px-2.5 py-1 text-[11px] font-bold capitalize ${
                          settings.crosshairStyle === st
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">Color:</span>
                  {crosshairColors.map((c) => (
                    <button
                      key={c.hex}
                      onClick={() => patch('crosshairColor', c.hex)}
                      className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold ${
                        settings.crosshairColor === c.hex
                          ? 'border-amber-400 bg-white/10 text-white'
                          : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'display' && (
            <div className="space-y-3">
              <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                <div className="mb-2 font-bold text-white">Graphics Preset (Or customize individual sliders below)</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['smooth', 'standard', 'ultra'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      onClick={() => handleQualityPreset(q)}
                      className={`rounded border py-2 font-bold capitalize ${
                        settings.quality === q
                          ? 'border-amber-400 bg-amber-500 text-slate-950'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div className="flex justify-between">
                    <span className="font-bold text-white">Camera Field of View (FOV)</span>
                    <span className="font-mono-tabular text-amber-300">{settings.fov}°</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">Wider angle lets you spot flankers across rooftops</p>
                  <input
                    type="range"
                    min={55}
                    max={85}
                    step={1}
                    value={settings.fov}
                    onChange={(e) => patch('fov', Number(e.target.value))}
                    className="mt-2 w-full accent-amber-500"
                  />
                </div>

                <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div className="flex justify-between">
                    <span className="font-bold text-white">3D Resolution Scale</span>
                    <span className="font-mono-tabular text-amber-300">{Math.round(settings.renderScale * 100)}%</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">Lower for higher FPS, raise for ultra-sharp edges</p>
                  <input
                    type="range"
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    value={settings.renderScale}
                    onChange={(e) => patch('renderScale', Number(e.target.value))}
                    className="mt-2 w-full accent-amber-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#111724] p-3">
                <div>
                  <div className="font-bold text-white">Real-Time Dynamic Shadows</div>
                  <div className="text-[11px] text-slate-400">Disable on integrated GPUs for maximum FPS</div>
                </div>
                <button
                  onClick={() => patch('shadows', !settings.shadows)}
                  className={`rounded px-3 py-1 font-bold ${
                    settings.shadows ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {settings.shadows ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          )}

          {tab === 'audio' && (
            <div className="space-y-3">
              <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">Master Combat SFX Volume</div>
                    <div className="text-[11px] text-slate-400">Gunshots, headshots, footsteps & gloo walls</div>
                  </div>
                  <span className="font-mono-tabular text-amber-300 font-bold">
                    {settings.muted ? 'MUTED' : `${Math.round(settings.sfxVolume * 100)}%`}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.sfxVolume}
                    onChange={(e) => patch('sfxVolume', Number(e.target.value))}
                    className="flex-1 accent-amber-500"
                  />
                  <button
                    onClick={() => patch('muted', !settings.muted)}
                    className={`rounded px-3 py-1 font-bold ${
                      settings.muted ? 'bg-red-500 text-white' : 'bg-emerald-500 text-slate-950'
                    }`}
                  >
                    {settings.muted ? 'Unmute' : 'Audio ON'}
                  </button>
                </div>
              </div>

              {servers.length > 0 && onSelectServerId && (
                <div className="rounded-lg border border-white/10 bg-[#111724] p-3">
                  <div className="flex items-center justify-between pb-2">
                    <div className="flex items-center gap-1.5 font-bold text-amber-400">
                      <Server className="h-4 w-4" />
                      <span>INDIA REGIONAL SERVER NODE</span>
                    </div>
                    <span className="font-mono-tabular text-emerald-400 font-semibold">{pingMs}ms RTT</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {servers.map((srv) => {
                      const active = srv.id === selectedServerId;
                      return (
                        <button
                          key={srv.id}
                          onClick={() => onSelectServerId(srv.id)}
                          className={`rounded border px-3 py-2 text-left transition-colors ${
                            active
                              ? 'border-amber-400 bg-amber-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          <div className="font-bold">{srv.name}</div>
                          <div className="font-mono-tabular text-[10px] text-slate-400">
                            {srv.city} · {srv.code} · {srv.tickRateHz}Hz
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-[#101622] px-4 py-2.5 text-xs">
          <span className="text-slate-400">All settings are saved automatically on this device.</span>
          <button
            onClick={onClose}
            className="rounded-md bg-amber-500 px-5 py-1.5 font-black tracking-wide text-slate-950 hover:bg-amber-400"
          >
            SAVE & CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
