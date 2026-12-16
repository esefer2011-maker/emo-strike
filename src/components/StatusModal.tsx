import { DIFFICULTY_TUNING } from '../game/rules';
import type { HudSnapshot } from '../game/types';

interface StatusModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onExitToTitle: () => void;
}

export function StatusModal({
  hud,
  onResume,
  onRestart,
  onExitToTitle,
}: StatusModalProps) {
  const isPaused = hud.state === 'paused';
  const isVictory = hud.state === 'gameover' && hud.matchWinner === hud.playerTeam;
  const accuracy =
    hud.shotsFired > 0 ? Math.round((hud.shotsHit / hud.shotsFired) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 9, 7, 0.78)' }}
    >
      <div
        className="w-full max-w-md border border-[#f5c156]/40 p-7 shadow-2xl"
        style={{ backgroundColor: 'rgba(20, 17, 14, 0.96)' }}
        role="dialog"
        aria-label={isPaused ? 'Match Paused' : isVictory ? 'Match Victory' : 'Match Defeat'}
      >
        <div className="text-xs font-semibold uppercase tracking-wider text-[#f5c156] mb-1">
          {isPaused
            ? 'Match Suspended'
            : isVictory
              ? hud.playerTeam === 'ct'
                ? 'Counter-Terrorist Victory'
                : 'Terrorist Victory'
              : 'Operation Failed'}{' '}
          · {DIFFICULTY_TUNING[hud.difficulty].label}
        </div>
        <h2 className="font-display text-3xl font-bold text-[#f5efe6] mb-5">
          {isPaused
            ? 'Game Paused'
            : isVictory
              ? hud.playerTeam === 'ct'
                ? 'Compound Secured'
                : 'Target Destroyed'
              : 'Team Eliminated'}
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-6">
          <div className="p-3 border border-white/10" style={{ backgroundColor: 'rgba(28, 24, 20, 0.9)' }}>
            <div className="text-[11px] text-[#b9a890]">Score</div>
            <div className="font-mono-num text-xl font-bold text-[#f5efe6]">
              {hud.ctScore} : {hud.tScore}
            </div>
          </div>
          <div className="p-3 border border-white/10" style={{ backgroundColor: 'rgba(28, 24, 20, 0.9)' }}>
            <div className="text-[11px] text-[#b9a890]">K / D (HS)</div>
            <div className="font-mono-num text-xl font-bold text-[#f5c156]">
              {hud.kills}/{hud.deaths} <span className="text-xs text-[#d4c7b4]">({hud.headshots})</span>
            </div>
          </div>
          <div className="p-3 border border-white/10" style={{ backgroundColor: 'rgba(28, 24, 20, 0.9)' }}>
            <div className="text-[11px] text-[#b9a890]">Accuracy</div>
            <div className="font-mono-num text-xl font-bold text-[#f5efe6]">
              {accuracy}%
            </div>
          </div>
          <div className="p-3 border border-white/10" style={{ backgroundColor: 'rgba(28, 24, 20, 0.9)' }}>
            <div className="text-[11px] text-[#b9a890]">DMG G / T</div>
            <div className="font-mono-num text-lg font-bold text-[#6ee774]">
              {hud.damageGiven}<span className="text-xs text-[#fca5a5]">/{hud.damageTaken}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {isPaused ? (
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 font-display font-bold text-base bg-[#f5c156] hover:bg-[#ffd073] text-[#14110e] transition-colors cursor-pointer"
            >
              Resume Match
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="w-full py-3 font-display font-bold text-base bg-[#f5c156] hover:bg-[#ffd073] text-[#14110e] transition-colors cursor-pointer"
            >
              Play Again
            </button>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            {isPaused && (
              <button
                type="button"
                onClick={onRestart}
                className="py-2.5 text-sm font-medium border border-white/15 text-[#e5d8c5] hover:text-white hover:border-white/35 transition-colors cursor-pointer"
              >
                Restart Match
              </button>
            )}
            <button
              type="button"
              onClick={onExitToTitle}
              className={`py-2.5 text-sm font-medium border border-white/15 text-[#e5d8c5] hover:text-white hover:border-white/35 transition-colors cursor-pointer ${
                isPaused ? '' : 'col-span-2'
              }`}
            >
              Return to Title
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
