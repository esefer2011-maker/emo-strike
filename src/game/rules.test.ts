import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPurchase,
  calculateDamage,
  calculateDamageDirectionAngle,
  calculateExplosionSplashDamage,
  calculateFlashIntensity,
  canPurchaseItem,
  createInitialLoadout,
  evaluateRoundOutcome,
  getKillStreakLabel,
  getZoneName,
  isBackstabAngle,
  MAP_LIST,
  projectNdcToScreenWaypoint,
  rayIntersectsAABB,
  rayIntersectsSphere,
  resolveCylinderVsAABBs,
  selectRoundMvp,
  WEAPONS,
} from './rules';
import type { AABB, MapZone } from './types';

test('calculateDamage applies headshot multiplier and armor mitigation', () => {
  const unarmoredBody = calculateDamage({
    weaponId: 'ak47',
    isHeadshot: false,
    distance: 10,
    targetArmor: 0,
  });
  const unarmoredHead = calculateDamage({
    weaponId: 'ak47',
    isHeadshot: true,
    distance: 10,
    targetArmor: 0,
  });
  const armoredBody = calculateDamage({
    weaponId: 'ak47',
    isHeadshot: false,
    distance: 10,
    targetArmor: 100,
  });

  assert.ok(unarmoredHead.hpDamage > 100, 'AK-47 headshot should exceed 100 HP');
  assert.ok(armoredBody.hpDamage < unarmoredBody.hpDamage, 'Armor should mitigate HP damage');
  assert.ok(armoredBody.armorDamage > 0, 'Armor should take durability damage');
});

test('resolveCylinderVsAABBs pushes player out of walls and supports stepping up crates', () => {
  const colliders: AABB[] = [
    { id: 'wall', minX: 2, maxX: 4, minY: 0, maxY: 4, minZ: -2, maxZ: 2 },
    { id: 'step', minX: -3, maxX: -1, minY: 0, maxY: 0.4, minZ: -1, maxZ: 1 },
  ];

  const wallPush = resolveCylinderVsAABBs({ x: 1.8, y: 0, z: 0 }, 0.45, 1.75, 0.45, colliders);
  assert.ok(wallPush.x <= 1.551, `Expected player pushed outside wallX=2-0.45, got ${wallPush.x}`);

  const stepUp = resolveCylinderVsAABBs({ x: -2, y: 0, z: 0 }, 0.45, 1.75, 0.45, colliders);
  assert.equal(stepUp.y, 0.4, 'Player should step cleanly onto 0.4m ledge');
});

test('rayIntersectsAABB detects hits and respects max distance', () => {
  const target: AABB = {
    id: 'bot_head',
    minX: -0.2,
    maxX: 0.2,
    minY: 1.4,
    maxY: 1.8,
    minZ: -10.2,
    maxZ: -9.8,
  };

  const hit = rayIntersectsAABB(
    { x: 0, y: 1.6, z: 0 },
    { x: 0, y: 0, z: -1 },
    target,
    50,
  );
  assert.ok(hit !== null);
  assert.equal(hit.colliderId, 'bot_head');
  assert.ok(Math.abs(hit.distance - 9.8) < 0.001);

  const missShort = rayIntersectsAABB(
    { x: 0, y: 1.6, z: 0 },
    { x: 0, y: 0, z: -1 },
    target,
    5,
  );
  assert.equal(missShort, null);
});

test('buy menu economy validates funds and equips purchased rifle', () => {
  const loadout = createInitialLoadout();
  const tooPoor = canPurchaseItem('awp', 1200, 100, loadout);
  assert.equal(tooPoor.allowed, false);

  const res = applyPurchase({
    itemId: 'ak47',
    cash: 3000,
    armor: 50,
    loadout,
  });
  assert.equal(res.purchased, true);
  assert.equal(res.cash, 500);
  assert.equal(res.equippedSlot, 1);
  assert.equal(res.loadout[1]?.id, 'ak47');
  assert.equal(res.loadout[1]?.mag, 30);

  const mp5Buy = applyPurchase({
    itemId: 'mp5',
    cash: 1600,
    armor: 100,
    loadout,
  });
  assert.equal(mp5Buy.purchased, true);
  assert.equal(mp5Buy.cash, 100);
  assert.equal(mp5Buy.loadout[1]?.id, 'mp5');

  const uspBuy = applyPurchase({
    itemId: 'usp',
    cash: 600,
    armor: 100,
    loadout,
  });
  assert.equal(uspBuy.purchased, true);
  assert.equal(uspBuy.loadout[2]?.id, 'usp');
  assert.equal(uspBuy.loadout[2]?.mag, 12);
});

test('evaluateRoundOutcome handles CT round win, match victory, and player death', () => {
  const ctRound = evaluateRoundOutcome({
    mode: 'match',
    playerHp: 85,
    enemiesAlive: 0,
    roundTimeRemaining: 45,
    ctScore: 1,
    tScore: 0,
    maxRounds: 5,
  });
  assert.equal(ctRound.roundEnded, true);
  assert.equal(ctRound.roundWinner, 'ct');
  assert.equal(ctRound.matchEnded, false);

  const ctMatch = evaluateRoundOutcome({
    mode: 'match',
    playerHp: 85,
    enemiesAlive: 0,
    roundTimeRemaining: 45,
    ctScore: 2,
    tScore: 1,
    maxRounds: 5,
  });
  assert.equal(ctMatch.matchEnded, true);
  assert.equal(ctMatch.matchWinner, 'ct');

  const defeat = evaluateRoundOutcome({
    mode: 'survival',
    playerHp: 0,
    enemiesAlive: 3,
    roundTimeRemaining: 60,
    ctScore: 2,
    tScore: 0,
    maxRounds: 5,
  });
  assert.equal(defeat.roundEnded, true);
  assert.equal(defeat.roundWinner, 't');
  assert.equal(defeat.matchEnded, true);

  const plantedWait = evaluateRoundOutcome({
    mode: 'match',
    playerHp: 90,
    enemiesAlive: 0,
    roundTimeRemaining: 20,
    ctScore: 0,
    tScore: 0,
    maxRounds: 5,
    bombPlanted: true,
    bombDefused: false,
  });
  assert.equal(plantedWait.roundEnded, false, 'Round continues while C4 is ticking even if all bots are dead');

  const defusedWin = evaluateRoundOutcome({
    mode: 'match',
    playerHp: 90,
    enemiesAlive: 1,
    roundTimeRemaining: 10,
    ctScore: 0,
    tScore: 0,
    maxRounds: 5,
    bombPlanted: true,
    bombDefused: true,
  });
  assert.equal(defusedWin.roundEnded, true);
  assert.equal(defusedWin.roundWinner, 'ct');
});

test('getZoneName resolves CT Spawn, T Spawn, Bombsite A, and Bombsite B zones accurately', () => {
  const zones: MapZone[] = [
    { name: 'CT SPAWN', minX: -10, maxX: 10, minZ: 20, maxZ: 32 },
    { name: 'T SPAWN', minX: -10, maxX: 10, minZ: -32, maxZ: -20 },
    { name: 'BOMBSITE A', minX: 12, maxX: 29, minZ: -22, maxZ: -4 },
    { name: 'BOMBSITE B', minX: -29, maxX: -12, minZ: -22, maxZ: -4 },
  ];

  assert.equal(getZoneName(0, 25.5, zones), 'CT SPAWN');
  assert.equal(getZoneName(2, -26, zones), 'T SPAWN');
  assert.equal(getZoneName(19, -12, zones), 'BOMBSITE A');
  assert.equal(getZoneName(-20, -14, zones), 'BOMBSITE B');
  assert.equal(getZoneName(0, 0, zones), 'COURTYARD');
});

test('defuse kit purchase, flashbang intensity, damage direction, and killstreak labels', () => {
  const loadout = createInitialLoadout();
  assert.equal(loadout[5]?.id, 'flashbang');
  assert.equal(loadout[6]?.id, 'smokegrenade');

  const kitBuy = applyPurchase({
    itemId: 'defusekit',
    cash: 1000,
    armor: 100,
    loadout,
    hasDefuseKit: false,
  });
  assert.equal(kitBuy.purchased, true);
  assert.equal(kitBuy.hasDefuseKit, true);
  assert.equal(kitBuy.cash, 600);

  const dupKit = canPurchaseItem('defusekit', 1000, 100, loadout, true);
  assert.equal(dupKit.allowed, false);

  const frontFlash = calculateFlashIntensity({
    flashPos: { x: 0, y: 1.5, z: -5 },
    viewerPos: { x: 0, y: 1.5, z: 0 },
    viewerYaw: 0,
    wallBlocked: false,
  });
  const backFlash = calculateFlashIntensity({
    flashPos: { x: 0, y: 1.5, z: 5 },
    viewerPos: { x: 0, y: 1.5, z: 0 },
    viewerYaw: 0,
    wallBlocked: false,
  });
  const blockedFlash = calculateFlashIntensity({
    flashPos: { x: 0, y: 1.5, z: -5 },
    viewerPos: { x: 0, y: 1.5, z: 0 },
    viewerYaw: 0,
    wallBlocked: true,
  });
  assert.ok(frontFlash > backFlash && backFlash > 0);
  assert.equal(blockedFlash, 0);

  const rightDeg = calculateDamageDirectionAngle(0, 0, 0, 10, 0);
  assert.ok(Math.abs(rightDeg - 90) < 0.01);

  assert.equal(getKillStreakLabel(1, true), 'HEADSHOT!');
  assert.equal(getKillStreakLabel(2, false), 'DOUBLE KILL!');
  assert.equal(getKillStreakLabel(3, true), 'TRIPLE KILL!');
  assert.equal(getKillStreakLabel(5, false), 'ACE!');
});

test('smoke occlusion, wallbang damage, knife heavy backstab, and round MVP selection', () => {
  const blocked = rayIntersectsSphere(
    { x: 0, y: 1.5, z: 10 },
    { x: 0, y: 0, z: -1 },
    { x: 0, y: 1.4, z: 0 },
    3.6,
    20,
  );
  const clear = rayIntersectsSphere(
    { x: 8, y: 1.5, z: 10 },
    { x: 0, y: 0, z: -1 },
    { x: 0, y: 1.4, z: 0 },
    3.6,
    20,
  );
  assert.equal(blocked, true);
  assert.equal(clear, false);

  const direct = calculateDamage({ weaponId: 'ak47', isHeadshot: false, distance: 12, targetArmor: 0 });
  const wallbang = calculateDamage({
    weaponId: 'ak47',
    isHeadshot: false,
    distance: 12,
    targetArmor: 0,
    wallbangMult: 0.65,
  });
  assert.ok(wallbang.hpDamage < direct.hpDamage && wallbang.hpDamage >= 18);

  const behind = isBackstabAngle({ x: 0, y: 0, z: -2 }, { x: 0, y: 0, z: 0 }, 0);
  const front = isBackstabAngle({ x: 0, y: 0, z: 2 }, { x: 0, y: 0, z: 0 }, 0);
  assert.equal(behind, true);
  assert.equal(front, false);

  const backstabDmg = calculateDamage({
    weaponId: 'knife',
    isHeadshot: false,
    distance: 1.5,
    targetArmor: 50,
    isHeavySlash: true,
    isBackstab: true,
  });
  assert.ok(backstabDmg.hpDamage > 120);

  const emptyLoadout = createInitialLoadout();
  delete emptyLoadout[6];
  const smokeBuy = applyPurchase({
    itemId: 'smokegrenade',
    cash: 500,
    armor: 100,
    loadout: emptyLoadout,
  });
  assert.equal(smokeBuy.purchased, true);
  assert.equal(smokeBuy.equippedSlot, 6);

  const defuseMvp = selectRoundMvp({
    playerKills: 1,
    playerDamage: 110,
    bombDefusedByPlayer: true,
    bots: [{ name: 'Alpha', team: 'ct', kills: 3 }],
    winner: 'ct',
  });
  assert.equal(defuseMvp.name, 'You');
  assert.equal(defuseMvp.reason, 'C4 Defusal');
});

test('Wave 3: Terrorist side, de_inferno, AUG/M249/Molotov, barrel splash & NDC waypoint guard', () => {
  assert.ok(MAP_LIST.some((m) => m.id === 'de_inferno'), 'de_inferno should be registered in MAP_LIST');
  assert.equal(WEAPONS.aug.canZoom, true);
  assert.equal(WEAPONS.m249.magSize, 100);
  assert.equal(WEAPONS.molotov.slot, 7);

  // Terrorist starts with AK-47 + Molotov
  const tLoadout = createInitialLoadout('t');
  assert.equal(tLoadout[1]?.id, 'ak47');
  assert.equal(tLoadout[7]?.id, 'molotov');

  // Terrorist cannot buy CT Defuse Kit, can buy AUG & M249 & Molotov after throwing
  const kitCheckT = canPurchaseItem('defusekit', 4000, 100, tLoadout, false, 't');
  assert.equal(kitCheckT.allowed, false);

  delete tLoadout[7];
  const molotovBuy = applyPurchase({
    itemId: 'molotov',
    cash: 5000,
    armor: 100,
    loadout: tLoadout,
    playerTeam: 't',
  });
  assert.equal(molotovBuy.purchased, true);
  assert.equal(molotovBuy.equippedSlot, 7);

  const m249Buy = applyPurchase({
    itemId: 'm249',
    cash: 6000,
    armor: 100,
    loadout: tLoadout,
    playerTeam: 't',
  });
  assert.equal(m249Buy.purchased, true);
  assert.equal(m249Buy.loadout[1]?.id, 'm249');
  assert.equal(m249Buy.loadout[1]?.mag, 100);

  // Round continues in Match mode if player dies while allies remain alive (spectator cam!)
  const specWait = evaluateRoundOutcome({
    mode: 'match',
    playerTeam: 't',
    playerHp: 0,
    alliesAlive: 1,
    enemiesAlive: 2,
    roundTimeRemaining: 50,
    ctScore: 0,
    tScore: 0,
    maxRounds: 5,
  });
  assert.equal(specWait.roundEnded, false);

  // T wins round on C4 detonation
  const tDetonateWin = evaluateRoundOutcome({
    mode: 'match',
    playerTeam: 't',
    playerHp: 0,
    alliesAlive: 0,
    enemiesAlive: 2,
    roundTimeRemaining: 0,
    ctScore: 1,
    tScore: 2,
    maxRounds: 5,
    bombPlanted: true,
    bombDetonated: true,
  });
  assert.equal(tDetonateWin.roundEnded, true);
  assert.equal(tDetonateWin.roundWinner, 't');
  assert.equal(tDetonateWin.matchEnded, true);

  // Explosive red barrel splash damage scales smoothly by distance
  const closeBlast = calculateExplosionSplashDamage({ distance: 1.2, radius: 7.5, maxDamage: 120, targetArmor: 0 });
  const farBlast = calculateExplosionSplashDamage({ distance: 8.5, radius: 7.5, maxDamage: 120, targetArmor: 50 });
  assert.ok(closeBlast.hpDamage > 90);
  assert.equal(farBlast.hpDamage, 0);

  // Screen waypoint projection rejects behind-camera (ndcZ > 1 or < -1) and keeps front targets
  assert.equal(projectNdcToScreenWaypoint(0, 0, 1.25).visible, false);
  assert.equal(projectNdcToScreenWaypoint(0, 0, -1.05).visible, false);
  const frontPin = projectNdcToScreenWaypoint(0.2, 0.1, 0.5);
  assert.equal(frontPin.visible, true);
  assert.ok(Math.abs(frontPin.xPct - 60) < 0.01);
});
