import { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Copy,
  Crosshair,
  Search,
  Shield,
  Swords,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  CHARACTERS,
  WEAPONS,
  getGlooSkin,
  type IndianServerInfo,
  type PublicPlayerProfile,
  type WeaponId,
} from '../game/types';

interface UidSearchDrawerProps {
  ownUid: string;
  ownName: string;
  ownLevel: number;
  servers: IndianServerInfo[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function UidSearchDrawer({
  ownUid,
  ownName,
  ownLevel,
  servers,
  open: controlledOpen,
  onOpenChange,
}: UidSearchDrawerProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultProfile, setResultProfile] = useState<PublicPlayerProfile | null>(null);
  const [directory, setDirectory] = useState<PublicPlayerProfile[]>([]);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);

  const loadDirectory = async () => {
    try {
      const res = await fetch('/api/players');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.players)) {
          setDirectory(data.players);
        }
      }
    } catch {
      // Ignore offline errors
    }
  };

  useEffect(() => {
    if (open) {
      void loadDirectory();
    }
  }, [open]);

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopiedUid(uid);
      window.setTimeout(() => setCopiedUid(null), 1600);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  const handleSearchUid = async (targetUidRaw?: string) => {
    const clean = (targetUidRaw ?? query).replace(/\D/g, '').slice(0, 10);
    if (targetUidRaw !== undefined) {
      setQuery(clean);
    }
    if (!/^\d{10}$/.test(clean)) {
      setErrorMsg('Please enter an exact 10-digit numeric UID.');
      setResultProfile(null);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/players/uid/${clean}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setErrorMsg(
          typeof errData.error === 'string'
            ? errData.error
            : `No player found with UID ${clean}`,
        );
        setResultProfile(null);
      } else {
        const data = await res.json();
        const foundProfile = data.profile ?? data.player;
        if (foundProfile) {
          setResultProfile(foundProfile as PublicPlayerProfile);
        } else {
          setErrorMsg(`No player found with UID ${clean}`);
          setResultProfile(null);
        }
      }
    } catch {
      setErrorMsg('Server connection error while searching UID.');
      setResultProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const inspectedChar = resultProfile
    ? CHARACTERS.find((c) => c.id === resultProfile.characterId) ?? CHARACTERS[0]
    : null;
  const inspectedServer = resultProfile
    ? servers.find((s) => s.id === resultProfile.regionId) ?? servers[0]
    : null;
  const inspectedWeapon =
    resultProfile && resultProfile.selectedWeaponId in WEAPONS
      ? WEAPONS[resultProfile.selectedWeaponId as WeaponId]
      : WEAPONS.ak47;
  const inspectedGloo = resultProfile ? getGlooSkin(resultProfile.equippedGlooSkinId) : null;

  return (
    <>
      {/* Side-docked handle explicitly labeled "SEARCH UID" */}
      <div className="pointer-events-auto fixed top-1/2 right-0 z-40 -translate-y-1/2">
        <button
          onClick={() => setOpen(true)}
          aria-label="SEARCH UID"
          title="SEARCH UID — 10-Digit Player ID Lookup"
          className="flex flex-col items-center gap-2 rounded-l-xl border-2 border-r-0 border-amber-400 bg-gradient-to-b from-amber-500 via-orange-500 to-amber-600 px-2.5 py-4 text-slate-950 shadow-[-6px_0_26px_rgba(245,158,11,0.55)] hover:brightness-110 transition-all"
        >
          <Search className="h-4 w-4 shrink-0 stroke-[2.75]" />
          <span
            className="text-[11px] font-black tracking-widest uppercase whitespace-nowrap"
            style={{ writingMode: 'vertical-rl' }}
          >
            SEARCH UID
          </span>
        </button>
      </div>

      {/* Slide-over Side Panel Drawer */}
      {open && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex justify-end bg-black/70">
          <div className="flex h-full w-[min(420px,94vw)] flex-col border-l border-amber-400/40 bg-[#0b0e14] shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-white/10 bg-[#121824] px-4 py-3">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-amber-400" />
                <div>
                  <h2 className="font-display text-sm font-black tracking-wider text-white uppercase">
                    SEARCH UID
                  </h2>
                  <p className="text-[10px] text-slate-400">
                    10-Digit Numeric UID Player Inspector
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:bg-red-500/25 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Own Unique 10-Digit UID Card */}
              <div className="rounded-xl border border-amber-400/35 bg-[#151a26] p-3">
                <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-amber-400 uppercase">
                  <span>Your Unique Player UID</span>
                  <span>LV.{ownLevel}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">{ownName}</div>
                    <div className="font-mono-tabular text-base font-black tracking-widest text-amber-300">
                      {ownUid}
                    </div>
                  </div>
                  <button
                    onClick={() => void handleCopyUid(ownUid)}
                    className="flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500 hover:text-slate-950"
                  >
                    {copiedUid === ownUid ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy UID</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Search Input Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSearchUid();
                }}
                className="space-y-2"
              >
                <label className="block text-[11px] font-bold tracking-wider text-slate-300 uppercase">
                  Search 10-Digit UID
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={query}
                    onChange={(e) => setQuery(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="e.g. 1048295731"
                    className="font-mono-tabular flex-1 rounded-lg border border-white/15 bg-[#111622] px-3 py-2 text-sm font-bold tracking-wider text-white outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-black tracking-wider text-slate-950 hover:bg-amber-400 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>{loading ? 'Finding...' : 'Search'}</span>
                  </button>
                </div>
                {errorMsg && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-300">
                    {errorMsg}
                  </div>
                )}
              </form>

              {/* Searched Player ID Inspection Card */}
              {resultProfile && inspectedChar && (
                <div className="rounded-xl border border-amber-400/50 bg-gradient-to-b from-[#171d2c] to-[#0e131d] p-4 shadow-lg">
                  <div className="flex items-start gap-3">
                    <img
                      src={inspectedChar.portraitUrl}
                      alt={resultProfile.playerName}
                      referrerPolicy="no-referrer"
                      className="h-16 w-14 shrink-0 rounded-lg border-2 border-amber-400 object-cover object-top"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-display text-base font-black text-white">
                          {resultProfile.playerName}
                        </span>
                        <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                          LV.{resultProfile.level}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <span className="font-mono-tabular text-xs font-bold tracking-wider text-amber-300">
                          UID: {resultProfile.uid}
                        </span>
                        <button
                          onClick={() => void handleCopyUid(resultProfile.uid)}
                          className="text-slate-400 hover:text-amber-300"
                          title="Copy UID"
                        >
                          {copiedUid === resultProfile.uid ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-300">
                        <span className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5">
                          <UserCheck className="h-3 w-3 text-amber-400" />
                          {inspectedChar.name}
                        </span>
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                          {inspectedServer?.name ?? resultProfile.regionId}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Career Combat Stats Grid */}
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-white/10 bg-black/30 p-2">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Swords className="h-3 w-3 text-amber-400" />
                        <span>Eliminations</span>
                      </div>
                      <div className="font-mono-tabular mt-0.5 text-sm font-black text-white">
                        {resultProfile.kills.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-black/30 p-2">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Trophy className="h-3 w-3 text-emerald-400" />
                        <span>BOOYAHs / Wins</span>
                      </div>
                      <div className="font-mono-tabular mt-0.5 text-sm font-black text-emerald-300">
                        {resultProfile.booyahs.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-black/30 p-2">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Award className="h-3 w-3 text-sky-400" />
                        <span>Matches / DMG</span>
                      </div>
                      <div className="font-mono-tabular mt-0.5 text-sm font-black text-white">
                        {resultProfile.matchesPlayed} · {resultProfile.damage.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-black/30 p-2">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Coins className="h-3 w-3 text-amber-400" />
                        <span>Coins</span>
                      </div>
                      <div className="font-mono-tabular mt-0.5 text-sm font-black text-amber-300">
                        {resultProfile.coins.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Equipped Loadout */}
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/35 px-3 py-2 text-[11px]">
                    <span className="flex items-center gap-1.5 text-slate-200">
                      <Crosshair className="h-3.5 w-3.5 text-amber-400" />
                      <strong>{inspectedWeapon.name}</strong>
                    </span>
                    {inspectedGloo && (
                      <span className="flex items-center gap-1 text-sky-300">
                        <Shield className="h-3.5 w-3.5" />
                        <span>{inspectedGloo.name}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Registered Bharat Players Directory (Tap to Inspect) */}
              <div>
                <div className="mb-2 flex items-center justify-between text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-amber-400" />
                    Registered Players ({directory.length})
                  </span>
                  <button
                    onClick={() => void loadDirectory()}
                    className="text-[10px] text-amber-400 hover:underline"
                  >
                    Refresh
                  </button>
                </div>
                <div className="space-y-1.5">
                  {directory.map((p) => {
                    const ch = CHARACTERS.find((c) => c.id === p.characterId) ?? CHARACTERS[0];
                    const isOwn = p.uid === ownUid;
                    return (
                      <button
                        key={p.uid}
                        onClick={() => void handleSearchUid(p.uid)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                          resultProfile?.uid === p.uid
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-white/10 bg-[#121722] hover:border-amber-400/45 hover:bg-white/5'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <img
                            src={ch.portraitUrl}
                            alt={p.playerName}
                            referrerPolicy="no-referrer"
                            className="h-9 w-8 shrink-0 rounded border border-white/15 object-cover object-top"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-white truncate">
                              <span className="truncate">{p.playerName}</span>
                              {isOwn && (
                                <span className="rounded bg-emerald-500/20 px-1 text-[9px] text-emerald-300">
                                  YOU
                                </span>
                              )}
                            </div>
                            <div className="font-mono-tabular text-[10px] text-amber-300">
                              UID: {p.uid}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 text-[10px]">
                          <div className="font-bold text-slate-200">LV.{p.level}</div>
                          <div className="font-mono-tabular text-slate-400">{p.kills} Kills</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
