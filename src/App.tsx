/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { BuyMenuModal } from './components/BuyMenuModal';
import { GameHud } from './components/GameHud';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { mountTacticalEngine, type GameEngineController } from './game/engine';
import { createInitialLoadout, loadCareerStats } from './game/rules';
import type { BuyItemId, CareerStats, Difficulty, GameMode, HudSnapshot, MapId, TeamSide } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  state: 'title',
  mode: 'match',
  difficulty: 'veteran',
  playerTeam: 'ct',
  mapId: 'de_dust',
  zoneName: 'CT SPAWN',
  hp: 100,
  armor: 100,
  hasDefuseKit: false,
  carryingC4: false,
  cash: 1600,
  round: 1,
  maxRounds: 5,
  ctScore: 0,
  tScore: 0,
  roundTimeRemaining: 115,
  roundBanner: null,
  roundSubBanner: null,
  comboBanner: null,
  spectatingName: null,
  activeSlot: 1,
  activeWeapon: { id: 'm4a1', mag: 30, reserve: 90 },
  loadout: createInitialLoadout('ct'),
  isReloading: false,
  reloadProgress: 0,
  isZoomed: false,
  spreadFactor: 0,
  crosshairPreset: 'classic',
  hitMarker: 'none',
  damageFlash: 0,
  damageIndicatorAngle: null,
  flashAlpha: 0,
  inSmoke: false,
  inFire: false,
  crosshairTarget: null,
  nearbyPickupLabel: null,
  waypoints: [],
  kills: 0,
  deaths: 0,
  headshots: 0,
  shotsFired: 0,
  shotsHit: 0,
  damageGiven: 0,
  damageTaken: 0,
  enemiesAlive: 0,
  enemiesTotal: 0,
  alliesAlive: 0,
  killFeed: [],
  scoreboardOpen: false,
  scoreboardRows: [],
  radioMenuOpen: false,
  activeOrder: 'follow',
  radioLog: null,
  pointerLocked: false,
  muted: false,
  buyMenuOpen: false,
  matchWinner: null,
  bombPlanted: false,
  bombDropped: false,
  bombCarrierAlive: true,
  plantedSite: null,
  bombTimer: 35,
  defuseProgress: 0,
  plantProgress: 0,
  nearBomb: false,
  inPlantSite: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngineController | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [career, setCareer] = useState<CareerStats>(() => loadCareerStats());
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const controller = mountTacticalEngine(mountEl, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = controller;

    const canvas = mountEl.querySelector('canvas');
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    canvas?.addEventListener('webglcontextlost', onLost);
    canvas?.addEventListener('webglcontextrestored', onRestored);

    const params = new URLSearchParams(window.location.search);
    const mapParam = params.get('map') as MapId | null;
    const validMap: MapId | undefined =
      mapParam === 'de_dust' ||
      mapParam === 'de_fortress' ||
      mapParam === 'de_aztec' ||
      mapParam === 'de_inferno'
        ? mapParam
        : undefined;
    const teamParam = params.get('team');
    const validTeam: TeamSide | undefined =
      teamParam === 'ct' || teamParam === 't' ? teamParam : undefined;
    if (validMap) {
      controller.setMap(validMap);
    }
    if (validTeam) {
      controller.setTeam(validTeam);
    }
    if (params.get('autostart') === '1') {
      controller.startMatch('match', validMap, undefined, validTeam);
    }

    return () => {
      canvas?.removeEventListener('webglcontextlost', onLost);
      canvas?.removeEventListener('webglcontextrestored', onRestored);
      controller.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (hud.state === 'title' || hud.state === 'gameover') {
      setCareer(loadCareerStats());
    }
  }, [hud.state]);

  const minimap = engineRef.current?.getMinimapData() ?? {
    playerX: 0,
    playerZ: 25.5,
    playerYaw: 0,
    boxes: [],
    bots: [],
    bombPlanted: false,
    bombDropped: false,
    plantedSite: null,
    bombPosition: { x: 20, y: 0.4, z: -11 },
    bombSites: {
      A: { x: 20, y: 0.4, z: -11 },
      B: { x: -20, y: 0.4, z: -11 },
    },
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0e0c0a]">
      {/* Isolated WebGL Canvas Mount */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0c0a]/95 p-6 text-center">
          <div className="max-w-sm border border-[#f5c156]/40 p-6 bg-[#14110e]">
            <h2 className="font-display text-xl font-bold text-[#f5c156] mb-2">
              Graphics Context Interrupted
            </h2>
            <p className="text-sm text-[#d4c7b4]">
              WebGL rendering paused by browser. Reload or wait for context recovery.
            </p>
          </div>
        </div>
      )}

      {hud.state === 'title' && (
        <TitleScreen
          mode={hud.mode}
          difficulty={hud.difficulty}
          playerTeam={hud.playerTeam}
          mapId={hud.mapId}
          career={career}
          onSelectMode={(mode: GameMode) => engineRef.current?.setMode(mode)}
          onSelectDifficulty={(diff: Difficulty) => engineRef.current?.setDifficulty(diff)}
          onSelectTeam={(team: TeamSide) => engineRef.current?.setTeam(team)}
          onSelectMap={(mapId: MapId) => engineRef.current?.setMap(mapId)}
          onStart={(mode: GameMode) => {
            (document.activeElement as HTMLElement | null)?.blur?.();
            engineRef.current?.startMatch(mode, hud.mapId, hud.difficulty, hud.playerTeam);
          }}
        />
      )}

      {hud.state === 'playing' && (
        <GameHud
          hud={hud}
          minimap={minimap}
          onPause={() => engineRef.current?.pause()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleBuyMenu={() => engineRef.current?.toggleBuyMenu()}
          onCycleCrosshair={() => engineRef.current?.cycleCrosshair()}
          onSwitchSlot={(slot) => engineRef.current?.switchSlot(slot)}
          onIssueOrder={(order) => engineRef.current?.issueSquadOrder(order)}
        />
      )}

      {hud.state === 'playing' && hud.buyMenuOpen && (
        <BuyMenuModal
          hud={hud}
          onBuy={(item: BuyItemId) => engineRef.current?.buyItem(item)}
          onClose={() => engineRef.current?.toggleBuyMenu(false)}
        />
      )}

      {(hud.state === 'paused' || hud.state === 'gameover') && (
        <StatusModal
          hud={hud}
          onResume={() => engineRef.current?.resume()}
          onRestart={() => engineRef.current?.restartMatch()}
          onExitToTitle={() => engineRef.current?.exitToTitle()}
        />
      )}
    </main>
  );
}
