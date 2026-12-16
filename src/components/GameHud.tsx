import { Crosshair, Flame, Pause, Radio, ShoppingBag, Volume2, VolumeX } from 'lucide-react';
import type { MinimapBox } from '../game/mapBuilder';
import { WEAPONS } from '../game/rules';
import type { BombSiteId, CrosshairPreset, HudSnapshot, SquadOrder, TeamSide, Vec3Like, WeaponSlot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  minimap: {
    playerX: number;
    playerZ: number;
    playerYaw: number;
    boxes: MinimapBox[];
    bots: Array<{ x: number; z: number; alive: boolean; team: TeamSide; hasC4?: boolean }>;
    bombPlanted: boolean;
    bombDropped: boolean;
    plantedSite: BombSiteId | null;
    bombPosition: Vec3Like;
    bombSites: Record<BombSiteId, Vec3Like>;
  };
  onPause: () => void;
  onToggleMute: () => void;
  onToggleBuyMenu: () => void;
  onCycleCrosshair: () => void;
  onSwitchSlot: (slot: WeaponSlot) => void;
  onIssueOrder: (order: SquadOrder) => void;
}

const ORDER_LABELS: Record<SquadOrder, string> = {
  follow: 'FOLLOW ME',
  pushA: 'PUSH SITE A',
  pushB: 'PUSH SITE B',
  hold: 'HOLD POS',
};

const CROSSHAIR_LABELS: Record<CrosshairPreset, string> = {
  classic: 'Classic',
  dot: 'Dot',
  cyan: 'Cyan',
};

export function GameHud({
  hud,
  minimap,
  onPause,
  onToggleMute,
  onToggleBuyMenu,
  onCycleCrosshair,
  onSwitchSlot,
  onIssueOrder,
}: GameHudProps) {
  const activeSpec = WEAPONS[hud.activeWeapon.id];
  const gapPx = Math.round(5 + hud.spreadFactor * 18);
  const mins = Math.floor(hud.roundTimeRemaining / 60);
  const secs = hud.roundTimeRemaining % 60;
  const timeText = `${mins}:${secs.toString().padStart(2, '0')}`;
  const playerSideAlive = hud.alliesAlive + (hud.hp > 0 ? 1 : 0);
  const ctAliveTotal = hud.playerTeam === 'ct' ? playerSideAlive : hud.enemiesAlive;
  const tAliveTotal = hud.playerTeam === 't' ? playerSideAlive : hud.enemiesAlive;

  const ctRows = hud.scoreboardRows.filter((r) => r.team === 'ct');
  const tRows = hud.scoreboardRows.filter((r) => r.team === 't');

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Damage Red Peripheral Vignette */}
      {hud.damageFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 110px rgba(220, 38, 38, ${Math.min(0.7, hud.damageFlash * 0.75)})`,
          }}
        />
      )}

      {/* Molotov Burning Edge Vignette */}
      {hud.inFire && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 130px rgba(249, 115, 22, 0.65)',
          }}
          data-testid="fire-vignette"
        />
      )}

      {/* M84 Flashbang White Blind Overlay */}
      {hud.flashAlpha > 0.01 && (
        <div
          className="fixed inset-0 z-40 pointer-events-none"
          style={{ backgroundColor: `rgba(248, 250, 252, ${Math.min(0.95, hud.flashAlpha)})` }}
          data-testid="flash-overlay"
        />
      )}

      {/* M18 Volumetric Smoke Cloud Screen Haze (no backdrop-blur over WebGL) */}
      {hud.inSmoke && (
        <div
          className="fixed inset-0 z-30 pointer-events-none"
          style={{ backgroundColor: 'rgba(155, 162, 166, 0.58)' }}
          data-testid="smoke-haze-overlay"
        />
      )}

      {/* 3D World-Space Tactical Waypoint Pins (Site A / Site B / C4 / Allies) */}
      {hud.waypoints.map((wp) => {
        const badgeColor =
          wp.kind === 'c4'
            ? '#ef4444'
            : wp.kind === 'ally'
              ? '#7dd3fc'
              : '#f5c156';
        return (
          <div
            key={wp.id}
            className="fixed -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center"
            style={{ left: `${wp.xPct}%`, top: `${wp.yPct}%` }}
            data-testid={`waypoint-${wp.id}`}
          >
            <span
              className="px-1.5 py-0.5 text-[10px] font-mono-num font-bold tracking-wider border hud-text-shadow whitespace-nowrap"
              style={{
                color: badgeColor,
                borderColor: `${badgeColor}66`,
                backgroundColor: 'rgba(12, 10, 9, 0.72)',
              }}
            >
              {wp.label} · {wp.distance}m
            </span>
          </div>
        );
      })}

      {/* AWP Sniper Scope vs AUG ACOG Optic Overlay when Zoomed */}
      {hud.isZoomed && hud.activeWeapon.id === 'aug' && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
          <div
            className="w-56 h-56 rounded-full border-2 border-[#18181b] flex items-center justify-center"
            style={{ boxShadow: '0 0 0 9999px rgba(8, 9, 10, 0.42)' }}
          >
            <div className="w-full h-[1px] bg-black/75" />
            <div className="fixed h-56 w-[1px] bg-black/75" />
            <div className="fixed w-1.5 h-1.5 rounded-full bg-[#6ee774]" />
          </div>
        </div>
      )}

      {hud.isZoomed && hud.activeWeapon.id !== 'aug' && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
          <div
            className="w-full h-full"
            style={{
              background:
                'radial-gradient(circle at center, transparent 28%, rgba(8, 9, 10, 0.98) 31%)',
            }}
          />
          <div className="fixed inset-y-0 left-1/2 w-[1px] bg-black/85" />
          <div className="fixed inset-x-0 top-1/2 h-[1px] bg-black/85" />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-red-500" />
        </div>
      )}

      {/* Directional Red Damage Arc Indicator around Crosshair */}
      {hud.damageIndicatorAngle !== null && (
        <div
          className="fixed left-1/2 top-1/2 w-32 h-32 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{ transform: `translate(-50%, -50%) rotate(${hud.damageIndicatorAngle}deg)` }}
        >
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <path
              d="M 32 14 Q 50 4 68 14"
              fill="none"
              stroke="#ef4444"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}

      {/* Exact (0, 0) Center Crosshair, Hitmarker & Target ID */}
      {!hud.isZoomed && !hud.buyMenuOpen && !hud.scoreboardOpen && hud.hp > 0 && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="relative w-12 h-12 flex items-center justify-center" data-crosshair-preset={hud.crosshairPreset}>
            {hud.crosshairPreset === 'dot' ? (
              <span
                className="w-1.5 h-1.5 rounded-full bg-[#6ee774]"
                style={{ boxShadow: '0 0 0 1px #000' }}
              />
            ) : (
              <>
                <span
                  className="absolute w-[2px] h-2.5"
                  style={{
                    backgroundColor: hud.crosshairPreset === 'cyan' ? '#38bdf8' : '#6ee774',
                    transform: `translateY(${-gapPx - 5}px)`,
                    boxShadow: '0 0 2px #000',
                  }}
                />
                <span
                  className="absolute w-[2px] h-2.5"
                  style={{
                    backgroundColor: hud.crosshairPreset === 'cyan' ? '#38bdf8' : '#6ee774',
                    transform: `translateY(${gapPx + 5}px)`,
                    boxShadow: '0 0 2px #000',
                  }}
                />
                <span
                  className="absolute h-[2px] w-2.5"
                  style={{
                    backgroundColor: hud.crosshairPreset === 'cyan' ? '#38bdf8' : '#6ee774',
                    transform: `translateX(${-gapPx - 5}px)`,
                    boxShadow: '0 0 2px #000',
                  }}
                />
                <span
                  className="absolute h-[2px] w-2.5"
                  style={{
                    backgroundColor: hud.crosshairPreset === 'cyan' ? '#38bdf8' : '#6ee774',
                    transform: `translateX(${gapPx + 5}px)`,
                    boxShadow: '0 0 2px #000',
                  }}
                />
              </>
            )}
            {hud.hitMarker !== 'none' && (
              <svg viewBox="0 0 24 24" className="w-6 h-6">
                <g
                  stroke={hud.hitMarker === 'head' ? '#ef4444' : '#f5efe6'}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <line x1="4" y1="4" x2="9" y2="9" />
                  <line x1="20" y1="4" x2="15" y2="9" />
                  <line x1="4" y1="20" x2="9" y2="15" />
                  <line x1="20" y1="20" x2="15" y2="15" />
                </g>
              </svg>
            )}
          </div>
          {hud.crosshairTarget && (
            <div
              className={`mt-2 text-center text-[11px] font-semibold tracking-wide hud-text-shadow whitespace-nowrap ${
                hud.crosshairTarget.team === hud.playerTeam ? 'text-[#7dd3fc]' : 'text-[#fca5a5]'
              }`}
              data-testid="crosshair-target"
            >
              {hud.crosshairTarget.team === hud.playerTeam ? 'Ally: ' : 'Enemy: '}
              {hud.crosshairTarget.name} ({hud.crosshairTarget.hp} HP)
            </div>
          )}
          {hud.isReloading && (
            <div className="mt-4 w-24 mx-auto">
              <div className="h-1 bg-black/70 overflow-hidden">
                <div
                  className="h-full bg-[#f5c156]"
                  style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
                />
              </div>
              <div className="text-[11px] font-semibold text-center text-[#f5c156] mt-1 hud-text-shadow">
                Reloading
              </div>
            </div>
          )}
        </div>
      )}

      {/* TOP-LEFT: Tactical 3D Level Radar + Live Zone Callout + Squad Radio */}
      <div className="fixed top-4 left-4 flex flex-col items-start gap-1.5">
        <div
          className="w-28 h-28 border border-[#f5c156]/30 overflow-hidden"
          style={{ backgroundColor: 'rgba(15, 13, 11, 0.78)' }}
          aria-label="Tactical Radar"
        >
          <svg viewBox="-34 -34 68 68" className="w-full h-full">
            {minimap.boxes.map((b, idx) => (
              <rect
                key={idx}
                x={b.minX}
                y={b.minZ}
                width={b.maxX - b.minX}
                height={b.maxZ - b.minZ}
                fill={
                  b.kind === 'wall'
                    ? '#7d684a'
                    : b.kind === 'elevated'
                      ? '#4e6151'
                      : '#a67443'
                }
                opacity={0.78}
              />
            ))}
            <text
              x={minimap.bombSites.A.x}
              y={minimap.bombSites.A.z + 2}
              textAnchor="middle"
              fill="#f5c156"
              fontSize="6"
              fontWeight="700"
              opacity={0.85}
            >
              A
            </text>
            <text
              x={minimap.bombSites.B.x}
              y={minimap.bombSites.B.z + 2}
              textAnchor="middle"
              fill="#f5c156"
              fontSize="6"
              fontWeight="700"
              opacity={0.85}
            >
              B
            </text>
            {minimap.bots.map(
              (bot, idx) =>
                bot.alive && (
                  <circle
                    key={idx}
                    cx={bot.x}
                    cy={bot.z}
                    r="1.5"
                    fill={bot.team === 'ct' ? '#38bdf8' : '#ef4444'}
                  />
                ),
            )}
            {(minimap.bombPlanted || minimap.bombDropped) && (
              <g transform={`translate(${minimap.bombPosition.x}, ${minimap.bombPosition.z})`}>
                <polygon
                  points="0,-2.6 2.6,0 0,2.6 -2.6,0"
                  fill={minimap.bombPlanted ? '#ef4444' : '#f59e0b'}
                  stroke="#f5c156"
                  strokeWidth="0.7"
                />
              </g>
            )}
            {hud.hp > 0 && (
              <g transform={`translate(${minimap.playerX}, ${minimap.playerZ}) rotate(${(-minimap.playerYaw * 180) / Math.PI})`}>
                <polygon points="0,-2.6 2,2.2 0,1.2 -2,2.2" fill="#f5c156" />
              </g>
            )}
          </svg>
        </div>
        <div
          className="px-2.5 py-1 border border-[#f5c156]/25 text-[11px] font-display font-bold tracking-wider text-[#f5c156]"
          style={{ backgroundColor: 'rgba(15, 13, 11, 0.78)' }}
          data-testid="hud-zone"
        >
          {hud.zoneName}
        </div>
        <div
          className="px-2 py-0.5 border border-white/10 text-[10px] font-mono-num text-[#7dd3fc] flex items-center gap-1.5"
          style={{ backgroundColor: 'rgba(15, 13, 11, 0.76)' }}
        >
          <Radio className="w-3 h-3" />
          <span>[Z] SQUAD: {ORDER_LABELS[hud.activeOrder]}</span>
        </div>

        {/* Squad Radio [Z] Command Strip */}
        {hud.radioMenuOpen && (
          <div
            className="mt-1 p-2 border border-[#7dd3fc]/45 flex flex-col gap-1 pointer-events-auto min-w-[165px]"
            style={{ backgroundColor: 'rgba(15, 17, 22, 0.92)' }}
            data-testid="squad-radio-menu"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc] mb-0.5">
              Squad Radio [Z]
            </div>
            {(
              [
                ['1', 'follow', 'Follow Me'],
                ['2', 'pushA', 'Push Site A'],
                ['3', 'pushB', 'Push Site B'],
                ['4', 'hold', 'Hold Position'],
              ] as Array<[string, SquadOrder, string]>
            ).map(([key, order, label]) => (
              <button
                key={order}
                type="button"
                onClick={() => onIssueOrder(order)}
                className={`px-2 py-1 text-left text-xs font-mono-num transition-colors cursor-pointer ${
                  hud.activeOrder === order
                    ? 'bg-[#7dd3fc] text-[#0f172a] font-bold'
                    : 'text-[#e5d8c5] hover:bg-white/10'
                }`}
              >
                [{key}] {label}
              </button>
            ))}
          </div>
        )}

        {hud.radioLog && (
          <div
            className="mt-0.5 px-2.5 py-1 border border-[#7dd3fc]/35 text-xs text-[#bae6fd]"
            style={{ backgroundColor: 'rgba(15, 23, 34, 0.86)' }}
          >
            {hud.radioLog}
          </div>
        )}
      </div>

      {/* TOP-CENTER: Match Score, Timer, Squad Counts, C4 Status & Spectator Pill */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
        <div
          className="flex items-center gap-4 px-4 py-1.5 border border-[#f5c156]/25"
          style={{ backgroundColor: 'rgba(15, 13, 11, 0.78)' }}
        >
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-[#7dd3fc]">CT</span>
            <span className="font-mono-num text-lg font-bold text-[#f5efe6]">
              {hud.ctScore}
            </span>
          </div>
          <div className="px-2.5 border-x border-white/15 font-mono-num text-lg font-bold text-[#f5c156]">
            {timeText}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-mono-num text-lg font-bold text-[#f5efe6]">
              {hud.tScore}
            </span>
            <span className="text-xs font-semibold text-[#fca5a5]">T</span>
          </div>
        </div>
        <div
          className="px-2.5 py-0.5 text-xs text-[#e5d8c5] flex items-center gap-2 font-mono-num border border-white/10"
          style={{ backgroundColor: 'rgba(15, 13, 11, 0.76)' }}
        >
          <span>
            {hud.mode === 'match' ? `Round ${hud.round} / ${hud.maxRounds}` : `Wave ${hud.round}`}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[#7dd3fc]">{ctAliveTotal} CT</span>
          <span aria-hidden="true">vs</span>
          <span className="text-[#fca5a5]">{tAliveTotal} T</span>
        </div>
        {hud.hp <= 0 && hud.spectatingName && (
          <div
            className="px-3 py-1 border border-[#7dd3fc]/55 text-xs font-mono-num font-bold text-[#bae6fd] tracking-wide"
            style={{ backgroundColor: 'rgba(15, 23, 34, 0.88)' }}
            data-testid="spectator-banner"
          >
            SPECTATING ALLY: {hud.spectatingName.toUpperCase()}
          </div>
        )}
        {hud.bombPlanted && (
          <div
            className="px-3 py-1 border border-[#ef4444]/65 text-xs font-mono-num font-bold text-[#fca5a5] tracking-wide"
            style={{ backgroundColor: 'rgba(40, 12, 12, 0.88)' }}
            data-testid="c4-armed-badge"
          >
            C4 ARMED AT SITE {hud.plantedSite ?? 'A'} · {hud.bombTimer}s
          </div>
        )}
        {!hud.bombPlanted && hud.bombDropped && (
          <div
            className="px-3 py-1 border border-[#f59e0b]/65 text-xs font-mono-num font-bold text-[#fcd34d] tracking-wide"
            style={{ backgroundColor: 'rgba(40, 26, 8, 0.88)' }}
            data-testid="c4-dropped-badge"
          >
            C4 DROPPED · {hud.playerTeam === 'ct' ? 'GUARD PACKAGE' : 'RECOVER PACKAGE'}
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Utility Buttons + Compact Kill Feed */}
      <div className="fixed top-4 right-4 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCrosshair();
            }}
            aria-label="Cycle Crosshair (K)"
            title={`Crosshair: ${CROSSHAIR_LABELS[hud.crosshairPreset]} (K)`}
            className="h-9 px-2.5 flex items-center gap-1.5 border border-white/15 text-xs font-medium text-[#e5d8c5] hover:text-white transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(15, 13, 11, 0.8)' }}
            data-testid="crosshair-cycle-btn"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#6ee774]" />
            <span>[K] {CROSSHAIR_LABELS[hud.crosshairPreset]}</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleBuyMenu();
            }}
            aria-label="Buy Menu (B)"
            title="Buy Menu (B)"
            className="h-9 px-2.5 flex items-center gap-1.5 border border-[#f5c156]/30 text-xs font-medium text-[#f5c156] hover:bg-[#f5c156]/15 transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(15, 13, 11, 0.8)' }}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Buy [B]</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
            title="Mute (M)"
            className="w-9 h-9 flex items-center justify-center border border-white/15 text-[#e5d8c5] hover:text-white transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(15, 13, 11, 0.8)' }}
          >
            {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause Match (P)"
            title="Pause (P)"
            className="w-9 h-9 flex items-center justify-center border border-white/15 text-[#e5d8c5] hover:text-white transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(15, 13, 11, 0.8)' }}
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>

        {/* Kill Feed */}
        <div className="flex flex-col items-end gap-1 mt-1">
          {hud.killFeed.map((entry) => (
            <div
              key={entry.id}
              className="px-2.5 py-1 text-xs flex items-center gap-1.5 border border-white/10"
              style={{ backgroundColor: 'rgba(15, 13, 11, 0.78)' }}
            >
              <span className={`font-semibold ${entry.killerTeam === 'ct' ? 'text-[#7dd3fc]' : 'text-[#fca5a5]'}`}>
                {entry.killer}
              </span>
              <span className="text-[#b9a890] font-mono-num">[{entry.weapon}]</span>
              {entry.wallbang && <span className="text-[#f59e0b] font-bold">WB</span>}
              {entry.headshot && <span className="text-[#ef4444] font-bold">HS</span>}
              <span className={`font-semibold ${entry.victimTeam === 'ct' ? 'text-[#7dd3fc]' : 'text-[#fca5a5]'}`}>
                {entry.victim}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Round Transition Banner */}
      {hud.roundBanner && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 px-6 py-2.5 border border-[#f5c156]/45 text-center" style={{ backgroundColor: 'rgba(15, 13, 11, 0.9)' }}>
          <div className="font-display text-lg font-bold tracking-wide text-[#f5c156]">
            {hud.roundBanner}
          </div>
          {hud.roundSubBanner && (
            <div className="font-mono-num text-xs text-[#e5d8c5] mt-0.5">
              {hud.roundSubBanner}
            </div>
          )}
        </div>
      )}

      {/* Killstreak / Headshot Callout Banner */}
      {hud.comboBanner && !hud.roundBanner && (
        <div
          className="fixed top-32 left-1/2 -translate-x-1/2 px-5 py-1.5 border border-[#ef4444]/60 text-center"
          style={{ backgroundColor: 'rgba(28, 12, 12, 0.86)' }}
        >
          <div className="font-display text-base font-bold tracking-widest text-[#f5c156]">
            {hud.comboBanner}
          </div>
        </div>
      )}

      {/* Live [Tab] CS 1.6 Match Scoreboard Overlay */}
      {hud.scoreboardOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4 pointer-events-none"
          data-testid="scoreboard-overlay"
        >
          <div
            className="w-full max-w-2xl border border-[#f5c156]/45 p-5 shadow-2xl"
            style={{ backgroundColor: 'rgba(14, 12, 10, 0.92)' }}
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-2.5 mb-3">
              <div className="font-display text-lg font-bold tracking-wider text-[#f5c156]">
                STRIKE 1.6 · {hud.mapId.toUpperCase()} SCOREBOARD
              </div>
              <div className="font-mono-num text-xs text-[#d4c7b4]">
                CT {hud.ctScore} : {hud.tScore} T · Round {hud.round}/{hud.maxRounds}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Counter-Terrorists Table */}
              <div>
                <div className="text-xs font-bold tracking-wider text-[#7dd3fc] border-b border-[#7dd3fc]/30 pb-1 mb-1.5 flex justify-between">
                  <span>COUNTER-TERRORISTS</span>
                  <span className="font-mono-num">K / D</span>
                </div>
                <div className="flex flex-col gap-1">
                  {ctRows.map((row) => (
                    <div
                      key={row.id}
                      className={`px-2 py-1 text-xs flex items-center justify-between font-mono-num ${
                        row.isPlayer ? 'bg-[#7dd3fc]/15 text-white font-semibold' : 'text-[#dbeafe]'
                      } ${!row.alive ? 'opacity-50' : ''}`}
                    >
                      <span className="truncate pr-2">
                        {row.name} {!row.alive ? '(DEAD)' : ''}
                      </span>
                      <span>
                        {row.kills} / {row.deaths}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Terrorists Table */}
              <div>
                <div className="text-xs font-bold tracking-wider text-[#fca5a5] border-b border-[#fca5a5]/30 pb-1 mb-1.5 flex justify-between">
                  <span>TERRORISTS</span>
                  <span className="font-mono-num">K / D</span>
                </div>
                <div className="flex flex-col gap-1">
                  {tRows.map((row) => (
                    <div
                      key={row.id}
                      className={`px-2 py-1 text-xs flex items-center justify-between font-mono-num ${
                        row.isPlayer ? 'bg-[#f87171]/15 text-white font-semibold' : 'text-[#fee2e2]'
                      } ${!row.alive ? 'opacity-50' : ''}`}
                    >
                      <span className="truncate pr-2">
                        {row.name} {row.hasC4 ? '[C4]' : ''} {!row.alive ? '(DEAD)' : ''}
                      </span>
                      <span>
                        {row.kills} / {row.deaths}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lower-Center T-side C4 Plant Prompt, CT-side Defuse Prompt, or Weapon Pickup */}
      {hud.inPlantSite && !hud.bombPlanted && hud.hp > 0 && (
        <div
          className="fixed bottom-24 left-1/2 -translate-x-1/2 px-4 py-2 border border-[#ef4444]/60 text-center min-w-[230px]"
          style={{ backgroundColor: 'rgba(28, 12, 12, 0.9)' }}
          data-testid="c4-plant-prompt"
        >
          <div className="text-xs font-semibold tracking-wide text-[#fca5a5]">
            [Hold E] Plant C4 at Bombsite {hud.inPlantSite} (2.0s)
          </div>
          <div className="mt-1.5 h-1.5 w-full bg-black/70 overflow-hidden border border-white/10">
            <div
              className="h-full bg-[#ef4444]"
              style={{ width: `${Math.round(hud.plantProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {hud.playerTeam === 'ct' && hud.bombPlanted && (hud.nearBomb || hud.enemiesAlive === 0) && (
        <div
          className="fixed bottom-24 left-1/2 -translate-x-1/2 px-4 py-2 border border-[#f5c156]/45 text-center min-w-[230px]"
          style={{ backgroundColor: 'rgba(15, 13, 11, 0.88)' }}
          data-testid="c4-defuse-prompt"
        >
          <div className="text-xs font-semibold tracking-wide text-[#f5efe6]">
            {hud.nearBomb
              ? `[Hold E] Defuse C4 (${hud.hasDefuseKit ? '1.6s Kit' : '3.2s'})`
              : `Defuse C4 at Bombsite ${hud.plantedSite ?? 'A'} [Hold E]`}
          </div>
          {hud.nearBomb && (
            <div className="mt-1.5 h-1.5 w-full bg-black/70 overflow-hidden border border-white/10">
              <div
                className="h-full bg-[#6ee774]"
                style={{ width: `${Math.round(hud.defuseProgress * 100)}%` }}
              />
            </div>
          )}
        </div>
      )}

      {!hud.nearBomb && !hud.inPlantSite && hud.nearbyPickupLabel && (
        <div
          className="fixed bottom-24 left-1/2 -translate-x-1/2 px-4 py-1.5 border border-[#6ee774]/55 text-center"
          style={{ backgroundColor: 'rgba(15, 22, 16, 0.88)' }}
          data-testid="pickup-prompt"
        >
          <div className="text-xs font-mono-num font-semibold text-[#6ee774]">
            {hud.nearbyPickupLabel}
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT: Classic CS 1.6 Health, Armor, Defuse Kit / C4 & Fire Warning */}
      <div className="fixed bottom-4 left-4 flex flex-col items-start gap-1.5">
        {hud.inFire && (
          <div
            className="px-2.5 py-0.5 border border-[#fb923c]/65 text-[10px] font-mono-num font-bold tracking-wider text-[#fdba74] flex items-center gap-1"
            style={{ backgroundColor: 'rgba(44, 16, 8, 0.88)' }}
          >
            <Flame className="w-3 h-3 text-[#f97316]" />
            <span>BURNING · LEAVE FIRE ZONE</span>
          </div>
        )}
        {hud.carryingC4 && (
          <div
            className="px-2.5 py-0.5 border border-[#ef4444]/60 text-[10px] font-mono-num font-bold tracking-wider text-[#fca5a5]"
            style={{ backgroundColor: 'rgba(38, 12, 12, 0.86)' }}
            data-testid="c4-carrier-badge"
          >
            C4 EXPLOSIVE IN PACK · PLANT AT SITE A OR B
          </div>
        )}
        {hud.hasDefuseKit && (
          <div
            className="px-2.5 py-0.5 border border-[#6ee774]/45 text-[10px] font-mono-num font-bold tracking-wider text-[#6ee774]"
            style={{ backgroundColor: 'rgba(15, 22, 16, 0.84)' }}
            data-testid="defuse-kit-badge"
          >
            DEFUSE KIT EQUIPPED (2x SPEED)
          </div>
        )}
        <div
          className="px-4 py-2.5 border border-[#f5c156]/25 flex items-center gap-6"
          style={{ backgroundColor: 'rgba(15, 13, 11, 0.78)' }}
        >
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0">
              <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z" fill={hud.hp <= 25 ? '#ef4444' : '#f5c156'} />
            </svg>
            <div>
              <div className="text-[10px] font-semibold tracking-wider text-[#b9a890]">HEALTH</div>
              <div
                className={`font-mono-num text-3xl font-bold leading-none ${
                  hud.hp <= 25 ? 'text-[#ef4444]' : 'text-[#f5c156]'
                }`}
                data-testid="hud-hp"
              >
                {hud.hp}
              </div>
            </div>
          </div>

          <div className="h-8 w-[1px] bg-white/15" />

          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0">
              <path
                d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"
                fill={hud.armor > 0 ? '#7dd3fc' : '#52525b'}
              />
            </svg>
            <div>
              <div className="text-[10px] font-semibold tracking-wider text-[#b9a890]">KEVLAR</div>
              <div className="font-mono-num text-3xl font-bold leading-none text-[#f5efe6]">
                {hud.armor}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM-RIGHT: Cash, Ammo & 1-7 Loadout Strip */}
      <div className="fixed bottom-4 right-4 flex flex-col items-end gap-2">
        {/* Loadout Slots */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {([1, 2, 3, 4, 5, 6, 7] as WeaponSlot[]).map((slot) => {
            const w = hud.loadout[slot];
            if (!w) return null;
            const active = hud.activeSlot === slot;
            return (
              <button
                key={slot}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSwitchSlot(slot);
                }}
                className={`px-2.5 py-1 text-xs font-mono-num border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#f5c156] text-[#14110e] bg-[#f5c156] font-bold'
                    : 'border-white/15 text-[#d4c7b4] hover:text-white'
                }`}
                style={active ? undefined : { backgroundColor: 'rgba(15, 13, 11, 0.78)' }}
              >
                [{slot}] {WEAPONS[w.id].shortName}
              </button>
            );
          })}
        </div>

        {/* Cash & Ammo Box */}
        <div
          className="px-4 py-2.5 border border-[#f5c156]/25 flex items-center gap-5"
          style={{ backgroundColor: 'rgba(15, 13, 11, 0.78)' }}
        >
          <div>
            <div className="text-[10px] font-semibold tracking-wider text-[#b9a890]">CASH</div>
            <div className="font-mono-num text-xl font-bold text-[#6ee774]" data-testid="hud-cash">
              ${hud.cash}
            </div>
          </div>
          <div className="h-8 w-[1px] bg-white/15" />
          <div className="text-right">
            <div className="text-[10px] font-semibold tracking-wider text-[#f5c156]">
              {activeSpec.shortName}
            </div>
            <div className="font-mono-num text-3xl font-bold leading-none text-[#f5efe6]" data-testid="hud-ammo">
              {hud.activeWeapon.id === 'knife' ? (
                'MELEE'
              ) : (
                <>
                  {hud.activeWeapon.mag}
                  <span className="text-lg text-[#b9a890]"> / {hud.activeWeapon.reserve}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
