import { Award, Coins, Crown, Home, RotateCcw, Smile } from 'lucide-react';
import {
  COINS_PER_KILL,
  LEVEL_FOR_EVO_MP40,
  LEVEL_FOR_LAUGH_EMOTE,
  type IndianServerInfo,
  type LevelProgressInfo,
  type MatchResultSummary,
} from '../game/types';

interface MatchResultModalProps {
  result: MatchResultSummary;
  server: IndianServerInfo | undefined;
  xpEarned: number;
  coinsEarned: number;
  totalCoins: number;
  levelInfo: LevelProgressInfo;
  justUnlockedEvo: boolean;
  justUnlockedLaugh: boolean;
  onPlayAgain: () => void;
  onReturnLobby: () => void;
}

export function MatchResultModal({
  result,
  server,
  xpEarned,
  coinsEarned,
  totalCoins,
  levelInfo,
  justUnlockedEvo,
  justUnlockedLaugh,
  onPlayAgain,
  onReturnLobby,
}: MatchResultModalProps) {
  const mins = Math.floor(result.survivalSec / 60);
  const secs = result.survivalSec % 60;
  const hsRate = result.kills > 0 ? Math.round((result.headshots / result.kills) * 100) : 0;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070a0f]/88 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#10151e] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400">
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-black tracking-wider uppercase ${
                  result.gameMode === 'cs'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                }`}
              >
                {result.gameMode === 'cs' ? 'CS · 4v4 Clash Squad' : 'BR · 4-Man Squad'}
              </span>
              <span>{server ? `${server.name} · ${server.code}` : 'India Server'}</span>
            </div>
            <h2
              className={`font-display mt-1 text-3xl font-bold tracking-wide ${
                result.booyah ? 'text-amber-400' : 'text-slate-100'
              }`}
            >
              {result.booyah ? (result.gameMode === 'cs' ? 'VICTORY!' : 'BOOYAH!') : 'Match Finished'}
            </h2>
            {!result.booyah && result.eliminatedBy && (
              <p className="mt-0.5 text-xs text-red-300">
                Eliminated by {result.eliminatedBy}
              </p>
            )}
          </div>

          <div className="text-right">
            <div className="text-xs text-slate-400">Rank</div>
            <div className="font-mono-tabular flex items-center gap-1.5 text-2xl font-bold text-white">
              {result.booyah && <Award className="h-5 w-5 text-amber-400" />}
              <span>
                #{result.rank} / {result.totalCombatants}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="text-xs text-slate-400">Eliminations</div>
            <div className="font-mono-tabular mt-1 text-xl font-bold text-amber-400">
              {result.kills}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="text-xs text-slate-400">Headshots</div>
            <div className="font-mono-tabular mt-1 text-xl font-bold text-white">
              {result.headshots} <span className="text-xs text-slate-400">({hsRate}%)</span>
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="text-xs text-slate-400">Damage</div>
            <div className="font-mono-tabular mt-1 text-xl font-bold text-white">
              {result.damage}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="text-xs text-slate-400">Survived</div>
            <div className="font-mono-tabular mt-1 text-xl font-bold text-white">
              {mins}:{secs.toString().padStart(2, '0')}
            </div>
          </div>
        </div>

        {/* Coins Reward Breakdown (40 Coins per Kill) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/45 bg-[#1b150c] px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/20 text-amber-300">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <div className="font-bold text-white">
                Match Coins Earned:{' '}
                <span className="font-mono-tabular text-amber-300">
                  +{coinsEarned.toLocaleString()}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                {result.kills} Kills × {COINS_PER_KILL} Coins = {coinsEarned.toLocaleString()} Coins
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400 uppercase">Total Balance</div>
            <div className="font-mono-tabular text-base font-black text-amber-300">
              {totalCoins.toLocaleString()}
            </div>
          </div>
        </div>

        {/* XP, Level 50 Laughing Emote & Level 60 MP40 Evo Progress */}
        <div className="mt-3 rounded-xl border border-amber-400/35 bg-[#161b26] p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-bold text-white">
              <Crown className="h-4 w-4 text-amber-400" />
              <span>Level {levelInfo.level}</span>
              <span className="font-mono-tabular rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                +{xpEarned} XP
              </span>
            </div>
            <span className="text-[11px] font-semibold text-amber-300">
              {levelInfo.evoUnlocked
                ? 'MP40 Predatory Cobra EVO Unlocked!'
                : !levelInfo.laughEmoteUnlocked
                  ? `${LEVEL_FOR_LAUGH_EMOTE - levelInfo.level} Levels to Laugh Emote · ${LEVEL_FOR_EVO_MP40 - levelInfo.level} to EVO`
                  : `${LEVEL_FOR_EVO_MP40 - levelInfo.level} Levels to MP40 EVO`}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-red-500 transition-all"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
          {justUnlockedLaugh && (
            <div className="mt-2 flex items-center gap-1.5 rounded border border-rose-400/50 bg-rose-500/20 px-2.5 py-1.5 font-bold text-rose-200">
              <Smile className="h-4 w-4 shrink-0 text-rose-300" />
              <span>Level 50 Complete — Free Laughing Emote (Hasna Taunt LOL) Unlocked!</span>
            </div>
          )}
          {justUnlockedEvo && (
            <div className="mt-2 rounded border border-red-400/50 bg-red-500/20 px-2.5 py-1.5 font-bold text-amber-200">
              CONGRATULATIONS! Level 60 Complete — MP40 Predatory Cobra EVO Skin Unlocked in Armory!
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            onClick={onReturnLobby}
            className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <Home className="h-4 w-4" />
            Return to Lobby
          </button>
          <button
            onClick={onPlayAgain}
            className="flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
