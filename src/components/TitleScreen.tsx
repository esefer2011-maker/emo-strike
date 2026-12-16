import { DIFFICULTY_TUNING, MAP_LIST } from '../game/rules';
import type { CareerStats, Difficulty, GameMode, MapId, TeamSide } from '../game/types';

interface TitleScreenProps {
  mode: GameMode;
  difficulty: Difficulty;
  playerTeam: TeamSide;
  mapId: MapId;
  career: CareerStats;
  onSelectMode: (mode: GameMode) => void;
  onSelectDifficulty: (difficulty: Difficulty) => void;
  onSelectTeam: (team: TeamSide) => void;
  onSelectMap: (mapId: MapId) => void;
  onStart: (mode: GameMode) => void;
}

const DIFFICULTIES: Difficulty[] = ['recruit', 'veteran', 'elite'];

export function TitleScreen({
  mode,
  difficulty,
  playerTeam,
  mapId,
  career,
  onSelectMode,
  onSelectDifficulty,
  onSelectTeam,
  onSelectMap,
  onStart,
}: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Asymmetric Left Scrim leaving 60%+ live 3D compound flyover open on the right */}
      <div
        className="absolute inset-y-0 left-0 w-full max-w-2xl pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(14,12,10,0.92) 0%, rgba(14,12,10,0.74) 62%, rgba(14,12,10,0) 100%)',
        }}
      />

      <div className="relative z-10 flex flex-col justify-center flex-1 px-8 sm:px-14 max-w-2xl pointer-events-auto">
        {/* Custom Inline SVG Tactical Crest + Title Lockup */}
        <div className="mb-3.5">
          <svg
            viewBox="0 0 380 96"
            className="w-full max-w-[330px] h-auto mb-2"
            role="img"
            aria-label="Strike 1.6 Emblem"
          >
            <g fill="none" stroke="#f5c156" strokeWidth="2.5">
              <circle cx="38" cy="48" r="24" />
              <circle cx="38" cy="48" r="8" strokeWidth="2" />
              <line x1="38" y1="14" x2="38" y2="32" />
              <line x1="38" y1="64" x2="38" y2="82" />
              <line x1="4" y1="48" x2="22" y2="48" />
              <line x1="54" y1="48" x2="72" y2="48" />
            </g>
            <path d="M84 22 L92 14 L366 14 L366 78 L84 78 Z" fill="rgba(26, 22, 18, 0.85)" stroke="rgba(245, 193, 86, 0.35)" strokeWidth="1.5" />
            <text
              x="102"
              y="55"
              fill="#f5efe6"
              fontFamily="'Chakra Petch', sans-serif"
              fontWeight="700"
              fontSize="36"
              letterSpacing="2"
            >
              STRIKE <tspan fill="#f5c156">1.6</tspan>
            </text>
            <text
              x="104"
              y="70"
              fill="#c5b49b"
              fontFamily="'Plus Jakarta Sans', sans-serif"
              fontWeight="600"
              fontSize="10"
              letterSpacing="2.4"
            >
              {mapId.toUpperCase()} · {playerTeam === 'ct' ? 'CT SQUAD' : 'T RAIDERS'} · PURE 3D
            </text>
          </svg>
          <p className="text-sm text-[#d4c7b4] leading-relaxed max-w-md">
            CT &amp; Terrorist C4 operations, 4 pure-3D arenas, Molotov &amp; smoke tactics, explosive barrels, and a 16-item tactical armory.
          </p>
        </div>

        {/* Tactical Map Selector */}
        <div className="mb-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#b9a890] mb-1.5">
            Tactical Map
          </div>
          <div
            className="grid grid-cols-2 sm:inline-flex sm:flex-wrap p-1 gap-1 border border-[#f5c156]/25"
            style={{ backgroundColor: 'rgba(20, 17, 14, 0.88)' }}
          >
            {MAP_LIST.map((m) => {
              const selected = mapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`map-select-${m.id}`}
                  onClick={() => onSelectMap(m.id)}
                  className={`px-3 py-1.5 text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-[#f5c156] text-[#14110e]'
                      : 'text-[#d8cbb8] hover:text-white'
                  }`}
                >
                  <div className="font-display text-xs font-bold tracking-wider">{m.label}</div>
                  <div className={`text-[11px] ${selected ? 'text-[#2b2319] font-medium' : 'text-[#9e8f7a]'}`}>
                    {m.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Faction Side + Operation Format + Bot Difficulty */}
        <div className="flex flex-wrap gap-3.5 mb-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#b9a890] mb-1.5">
              Faction
            </div>
            <div
              className="inline-flex p-1 border border-[#f5c156]/25"
              style={{ backgroundColor: 'rgba(20, 17, 14, 0.88)' }}
            >
              <button
                type="button"
                data-testid="team-select-ct"
                onClick={() => onSelectTeam('ct')}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  playerTeam === 'ct'
                    ? 'bg-[#38bdf8] text-[#0f172a] font-semibold'
                    : 'text-[#d8cbb8] hover:text-white'
                }`}
              >
                CT Defuse
              </button>
              <button
                type="button"
                data-testid="team-select-t"
                onClick={() => onSelectTeam('t')}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  playerTeam === 't'
                    ? 'bg-[#f87171] text-[#140c0c] font-semibold'
                    : 'text-[#d8cbb8] hover:text-white'
                }`}
              >
                T Plant C4
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#b9a890] mb-1.5">
              Operation Format
            </div>
            <div
              className="inline-flex p-1 border border-[#f5c156]/25"
              style={{ backgroundColor: 'rgba(20, 17, 14, 0.88)' }}
            >
              <button
                type="button"
                onClick={() => onSelectMode('match')}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  mode === 'match'
                    ? 'bg-[#f5c156] text-[#14110e] font-semibold'
                    : 'text-[#d8cbb8] hover:text-white'
                }`}
              >
                5-Round Match
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('survival')}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  mode === 'survival'
                    ? 'bg-[#f5c156] text-[#14110e] font-semibold'
                    : 'text-[#d8cbb8] hover:text-white'
                }`}
              >
                Endless Waves
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#b9a890] mb-1.5">
              Bot Skill
            </div>
            <div
              className="inline-flex p-1 border border-[#f5c156]/25"
              style={{ backgroundColor: 'rgba(20, 17, 14, 0.88)' }}
            >
              {DIFFICULTIES.map((diff) => {
                const selected = difficulty === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    data-testid={`difficulty-select-${diff}`}
                    onClick={() => onSelectDifficulty(diff)}
                    className={`px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#7dd3fc] text-[#0f172a] font-semibold'
                        : 'text-[#d8cbb8] hover:text-white'
                    }`}
                  >
                    {DIFFICULTY_TUNING[diff].label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Primary Action CTA + Persistent Career Stats */}
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={() => onStart(mode)}
            className="px-7 py-3 text-base font-display font-bold tracking-wide bg-[#f5c156] hover:bg-[#ffd073] text-[#14110e] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c156]"
          >
            Deploy to Match
          </button>

          {(career.matchesPlayed > 0 || career.totalKills > 0) && (
            <div
              className="px-3.5 py-2 border border-white/10 font-mono-num text-xs text-[#e5d8c5] flex items-center gap-3"
              style={{ backgroundColor: 'rgba(20, 17, 14, 0.85)' }}
              data-testid="career-stats-strip"
            >
              <span>Wins {career.matchesWon}/{career.matchesPlayed}</span>
              <span aria-hidden="true">·</span>
              <span>Kills {career.totalKills}</span>
              <span aria-hidden="true">·</span>
              <span>HS {career.totalHeadshots}</span>
              <span aria-hidden="true">·</span>
              <span>C4 {career.bombsDefused + career.bombsPlanted}</span>
            </div>
          )}
        </div>
      </div>

      {/* Single Readable Control Hint Bar */}
      <div className="relative z-10 px-8 sm:px-14 pb-4 pointer-events-none">
        <div
          className="inline-block px-3.5 py-2 border border-[#f5c156]/20"
          style={{ backgroundColor: 'rgba(14, 12, 10, 0.86)' }}
        >
          <p className="text-xs text-[#e5d8c5] tracking-wide">
            WASD Move · Space Jump · Ctrl Crouch · Mouse Shoot · RMB Scope/Heavy Knife · 1-7 Weapons &amp; Molotov · G Drop · E Plant/Defuse/Pickup · K Crosshair · Z Radio · Tab Score · B Buy
          </p>
        </div>
      </div>
    </div>
  );
}
