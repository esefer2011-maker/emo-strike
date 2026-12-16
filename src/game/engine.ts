import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { audioEngine } from './audio';
import { buildBotModel, getBotHitboxes, type BotModelRig } from './botModels';
import { buildTacticalMap, type ExplosiveBarrelDef, type MapSkyConfig, type TacticalMapData } from './mapBuilder';
import { createMaterialPalette, type MaterialPalette } from './materials';
import {
  applyPurchase,
  calculateDamage,
  calculateDamageDirectionAngle,
  calculateExplosionSplashDamage,
  calculateFlashIntensity,
  createInitialLoadout,
  DIFFICULTY_TUNING,
  evaluateRoundOutcome,
  getKillStreakLabel,
  getZoneName,
  isBackstabAngle,
  loadCareerStats,
  projectNdcToScreenWaypoint,
  rayIntersectsAABB,
  rayIntersectsSphere,
  resolveCylinderVsAABBs,
  saveCareerStats,
  selectRoundMvp,
  WEAPONS,
} from './rules';
import type {
  BombSiteId,
  BotArchetype,
  BuyItemId,
  CrosshairPreset,
  CrosshairTargetInfo,
  Difficulty,
  GameMode,
  GameState,
  HudSnapshot,
  KillFeedEntry,
  MapId,
  ScoreboardRow,
  ScreenWaypoint,
  SquadOrder,
  TeamSide,
  Vec3Like,
  WeaponId,
  WeaponRuntimeState,
  WeaponSlot,
} from './types';
import { buildDroppedWeaponMesh, buildWeaponViewModel, type ViewModelRig } from './weapons3d';

// Scratch objects outside render loop for zero GC
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _up = new THREE.Vector3(0, 1, 0);

interface BotEntity {
  id: number;
  name: string;
  team: TeamSide;
  archetype: BotArchetype;
  rig: BotModelRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  armor: number;
  alive: boolean;
  koTimer: number; // > 0 during KO topple
  hitFlashTimer: number;
  hitRecoilTimer: number;
  blindTimer: number;
  hasC4: boolean;
  plantTimer: number;
  patrolA: Vec3Like;
  patrolB: Vec3Like;
  movingToB: boolean;
  fireCooldown: number;
  telegraphTimer: number;
  burstRemaining: number;
  muzzleTimer: number;
  walkPhase: number;
  strafeSign: number;
  strafeTimer: number;
  grenadeCooldown: number;
  kills: number;
  deaths: number;
}

interface SparkParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
}

interface SmokeParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
}

interface TracerBeam {
  active: boolean;
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  length: number;
  life: number;
  maxLife: number;
}

interface ShellCasing {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
}

interface ActiveGrenade {
  active: boolean;
  kind: 'he' | 'flash' | 'smoke' | 'molotov';
  throwerTeam: TeamSide;
  throwerName: string;
  mesh: THREE.Group;
  heMesh: THREE.Mesh;
  flashMesh: THREE.Mesh;
  smokeMesh: THREE.Group;
  molotovMesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuse: number;
}

interface SmokeCloud {
  active: boolean;
  x: number;
  y: number;
  z: number;
  radius: number;
  timer: number;
  maxTimer: number;
  group: THREE.Group;
  mat: THREE.MeshStandardMaterial;
  lobes: Array<{ mesh: THREE.Mesh; ox: number; oy: number; oz: number; phase: number }>;
}

interface FirePool {
  active: boolean;
  x: number;
  y: number;
  z: number;
  radius: number;
  timer: number;
  maxTimer: number;
  tickTimer: number;
  ownerTeam: TeamSide;
  ownerName: string;
  group: THREE.Group;
  flames: Array<{ mesh: THREE.Mesh; ox: number; oz: number; baseScale: number; phase: number }>;
}

interface DroppedWeaponPickup {
  id: number;
  weaponId: WeaponId;
  mag: number;
  reserve: number;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  spin: number;
}

const T_BOT_NAMES = ['Phoenix', 'Viper', 'Kestrel', 'Jackal', 'Cobra', 'Rook', 'Mirage', 'Dagger'];
const CT_BOT_NAMES = ['Alpha', 'Bravo', 'Sentinel', 'Vanguard', 'Falcon', 'Warden'];
const CROSSHAIR_KEY = 'strike16_crosshair_v1';

export interface GameEngineController {
  startMatch: (mode?: GameMode, mapId?: MapId, difficulty?: Difficulty, team?: TeamSide) => void;
  setMode: (mode: GameMode) => void;
  setTeam: (team: TeamSide) => void;
  setDifficulty: (difficulty: Difficulty) => void;
  setMap: (mapId: MapId) => void;
  issueSquadOrder: (order: SquadOrder) => void;
  resume: () => void;
  pause: () => void;
  restartMatch: () => void;
  exitToTitle: () => void;
  toggleMute: () => void;
  toggleBuyMenu: (open?: boolean) => void;
  buyItem: (itemId: BuyItemId) => boolean;
  switchSlot: (slot: WeaponSlot) => void;
  triggerReload: () => void;
  cycleCrosshair: () => void;
  getMinimapData: () => {
    playerX: number;
    playerZ: number;
    playerYaw: number;
    boxes: TacticalMapData['minimapBoxes'];
    bots: Array<{ x: number; z: number; alive: boolean; team: TeamSide; hasC4?: boolean }>;
    bombPlanted: boolean;
    bombDropped: boolean;
    plantedSite: BombSiteId | null;
    bombPosition: Vec3Like;
    bombSites: Record<BombSiteId, Vec3Like>;
  };
  dispose: () => void;
}

export function mountTacticalEngine(
  container: HTMLElement,
  onHudUpdate: (snapshot: HudSnapshot) => void,
): GameEngineController {
  // 1. Software-WebGL Detection (never user-agent)
  const isSoftwareGl = (() => {
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) return true;
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
    const gpu = String(probe.getParameter(param));
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  })();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.setAttribute('data-testid', 'game-canvas');
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9cb1c4);
  scene.fog = new THREE.FogExp2(0x9cb1c4, 0.0072);

  const camera = new THREE.PerspectiveCamera(
    75,
    (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
    0.05,
    320,
  );
  scene.add(camera);

  // 2. Mandatory Studio Environment Map for crisp PBR gunmetal/brass reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  // 3. Atmospheric Dusk Sky & Warm/Cool 3-Point Lighting Rig
  const sky = new Sky();
  sky.scale.setScalar(400);
  const skyUniforms = sky.material.uniforms;
  skyUniforms.turbidity.value = 5.5;
  skyUniforms.rayleigh.value = 2.2;
  skyUniforms.mieCoefficient.value = 0.006;
  skyUniforms.mieDirectionalG.value = 0.84;
  const sunVec = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(68), THREE.MathUtils.degToRad(40));
  skyUniforms.sunPosition.value.copy(sunVec);
  scene.add(sky);

  const hemiLight = new THREE.HemisphereLight(0x8cb8e0, 0x5c534a, 0.78);
  scene.add(hemiLight);

  const keySun = new THREE.DirectionalLight(0xffe1b5, 2.15);
  keySun.position.set(28, 36, 24);
  keySun.castShadow = true;
  keySun.shadow.mapSize.set(1024, 1024);
  keySun.shadow.camera.left = -38;
  keySun.shadow.camera.right = 38;
  keySun.shadow.camera.top = 38;
  keySun.shadow.camera.bottom = -38;
  keySun.shadow.camera.near = 2;
  keySun.shadow.camera.far = 110;
  keySun.shadow.bias = -0.0005;
  keySun.shadow.normalBias = 0.02;
  scene.add(keySun);

  const rimLight = new THREE.DirectionalLight(0x82b4e6, 0.65);
  rimLight.position.set(-24, 18, -32);
  scene.add(rimLight);

  // 4. Build Pure 3D Materials & Selectable Tactical Maps (de_dust / de_fortress / de_aztec)
  const mats: MaterialPalette = createMaterialPalette();
  let currentMapId: MapId = 'de_dust';
  let mapData: TacticalMapData = buildTacticalMap(currentMapId, mats);
  let baseColliders = [...mapData.colliders];
  scene.add(mapData.root);

  const applyMapSky = (skyCfg: MapSkyConfig) => {
    (scene.background as THREE.Color).setHex(skyCfg.bg);
    scene.fog = new THREE.FogExp2(skyCfg.fog, skyCfg.fogDensity);
    sunVec.setFromSphericalCoords(
      1,
      THREE.MathUtils.degToRad(skyCfg.sunElevationDeg),
      THREE.MathUtils.degToRad(skyCfg.sunAzimuthDeg),
    );
    skyUniforms.sunPosition.value.copy(sunVec);
    hemiLight.color.setHex(skyCfg.hemiSky);
    hemiLight.groundColor.setHex(skyCfg.hemiGround);
    keySun.color.setHex(skyCfg.keyColor);
    rimLight.color.setHex(skyCfg.rimColor);
  };
  applyMapSky(mapData.skyConfig);

  // 5. Build First-Person Weapon Viewmodel Rig attached to camera
  const viewmodelRoot = new THREE.Group();
  camera.add(viewmodelRoot);
  const viewModels: Record<WeaponId, ViewModelRig> = {
    usp: buildWeaponViewModel('usp', mats),
    deagle: buildWeaponViewModel('deagle', mats),
    mp5: buildWeaponViewModel('mp5', mats),
    m3: buildWeaponViewModel('m3', mats),
    famas: buildWeaponViewModel('famas', mats),
    ak47: buildWeaponViewModel('ak47', mats),
    m4a1: buildWeaponViewModel('m4a1', mats),
    aug: buildWeaponViewModel('aug', mats),
    m249: buildWeaponViewModel('m249', mats),
    awp: buildWeaponViewModel('awp', mats),
    knife: buildWeaponViewModel('knife', mats),
    hegrenade: buildWeaponViewModel('hegrenade', mats),
    flashbang: buildWeaponViewModel('flashbang', mats),
    smokegrenade: buildWeaponViewModel('smokegrenade', mats),
    molotov: buildWeaponViewModel('molotov', mats),
  };
  (Object.keys(viewModels) as WeaponId[]).forEach((id) => {
    viewModels[id].root.visible = false;
    viewmodelRoot.add(viewModels[id].root);
  });

  // 6. Pooled InstancedMesh Sparks, Tracers & Brass Shell Casings (zero GC)
  const MAX_SPARKS = 120;
  const sparkPool: SparkParticle[] = Array.from({ length: MAX_SPARKS }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 0.35,
    scale: 0.05,
  }));
  const sparkInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    mats.muzzleEmissive,
    MAX_SPARKS,
  );
  sparkInst.frustumCulled = false;
  sparkInst.count = 0;
  scene.add(sparkInst);

  const MAX_TRACERS = 32;
  const tracerPool: TracerBeam[] = Array.from({ length: MAX_TRACERS }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    dx: 0,
    dy: 0,
    dz: -1,
    length: 1,
    life: 0,
    maxLife: 0.09,
  }));
  const tracerGeo = new THREE.BoxGeometry(0.025, 0.025, 1);
  tracerGeo.translate(0, 0, 0.5);
  const tracerInst = new THREE.InstancedMesh(tracerGeo, mats.tracerEmissive, MAX_TRACERS);
  tracerInst.frustumCulled = false;
  tracerInst.count = 0;
  scene.add(tracerInst);

  const MAX_SHELLS = 48;
  const shellPool: ShellCasing[] = Array.from({ length: MAX_SHELLS }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0,
    ry: 0,
    life: 0,
  }));
  const shellInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.036, 6),
    mats.brassShell,
    MAX_SHELLS,
  );
  shellInst.frustumCulled = false;
  shellInst.count = 0;
  scene.add(shellInst);

  const MAX_IMPACTS = 48;
  const impactInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.08, 0.08, 0.03),
    mats.impactScorch,
    MAX_IMPACTS,
  );
  impactInst.frustumCulled = false;
  impactInst.count = 0;
  scene.add(impactInst);
  let impactCursor = 0;
  let impactCount = 0;

  const MAX_SMOKE = 48;
  const smokePool: SmokeParticle[] = Array.from({ length: MAX_SMOKE }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 0.6,
    scale: 0.5,
  }));
  const smokeInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.22, 0),
    mats.smokePuff,
    MAX_SMOKE,
  );
  smokeInst.frustumCulled = false;
  smokeInst.count = 0;
  scene.add(smokeInst);

  // Thrown 3D HE / Flashbang / Smoke / Molotov + Volumetric 3D Smoke & Fire Pools
  const grenadeGroup = new THREE.Group();
  const heMesh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mats.grenadeOlive);
  const flashMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.13, 10), mats.flashCanister);
  flashMesh.visible = false;
  const smokeMesh = new THREE.Group();
  const smokeCanBody = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 10), mats.smokeCanister);
  const smokeCanBand = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.03, 10), mats.smokeBandGreen);
  smokeMesh.add(smokeCanBody, smokeCanBand);
  smokeMesh.visible = false;
  const molotovMesh = new THREE.Group();
  const molBody = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.16, 10), mats.molotovFuel);
  const molTip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 6), mats.fireOuterEmissive);
  molTip.position.y = 0.11;
  molotovMesh.add(molBody, molTip);
  molotovMesh.visible = false;
  grenadeGroup.add(heMesh, flashMesh, smokeMesh, molotovMesh);
  grenadeGroup.visible = false;
  scene.add(grenadeGroup);

  const activeGrenade: ActiveGrenade = {
    active: false,
    kind: 'he',
    throwerTeam: 'ct',
    throwerName: 'You',
    mesh: grenadeGroup,
    heMesh,
    flashMesh,
    smokeMesh,
    molotovMesh,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    fuse: 0,
  };

  // Pre-allocated Volumetric 3D Smoke Clouds (14 low-poly 3D spheres per cloud)
  const MAX_SMOKE_CLOUDS = 3;
  const smokeLobeGeo = new THREE.IcosahedronGeometry(0.95, 1);
  const smokeClouds: SmokeCloud[] = Array.from({ length: MAX_SMOKE_CLOUDS }, () => {
    const group = new THREE.Group();
    group.visible = false;
    const mat = mats.volumetricSmoke.clone();
    const lobes: SmokeCloud['lobes'] = [];
    for (let k = 0; k < 14; k++) {
      const m = new THREE.Mesh(smokeLobeGeo, mat);
      const ang = (k / 14) * Math.PI * 2;
      const ringR = k === 0 ? 0 : k < 7 ? 1.35 : 2.3;
      const ox = Math.cos(ang) * ringR;
      const oy = k === 0 ? 1.65 : k < 7 ? 1.25 + (k % 2) * 0.55 : 0.72 + (k % 3) * 0.4;
      const oz = Math.sin(ang) * ringR;
      m.position.set(ox, oy, oz);
      m.scale.setScalar(k === 0 ? 1.45 : k < 7 ? 1.22 : 1.02);
      group.add(m);
      lobes.push({ mesh: m, ox, oy, oz, phase: k * 0.85 });
    }
    scene.add(group);
    return {
      active: false,
      x: 0,
      y: 0,
      z: 0,
      radius: 3.6,
      timer: 0,
      maxTimer: 9.5,
      group,
      mat,
      lobes,
    };
  });

  // Pre-allocated 3D Molotov Incendiary Fire Pools
  const MAX_FIRE_POOLS = 3;
  const fireConeGeo = new THREE.ConeGeometry(0.32, 0.95, 5);
  const firePools: FirePool[] = Array.from({ length: MAX_FIRE_POOLS }, () => {
    const group = new THREE.Group();
    group.visible = false;
    const flames: FirePool['flames'] = [];
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      const rad = k < 3 ? k * 0.45 : 1.15 + (k % 3) * 0.62;
      const ox = Math.cos(ang) * rad;
      const oz = Math.sin(ang) * rad;
      const m = new THREE.Mesh(fireConeGeo, k % 3 === 0 ? mats.fireCoreEmissive : mats.fireOuterEmissive);
      const baseScale = k < 3 ? 1.35 : 0.85 + (k % 3) * 0.22;
      m.position.set(ox, 0.45 * baseScale, oz);
      m.scale.setScalar(baseScale);
      group.add(m);
      flames.push({ mesh: m, ox, oz, baseScale, phase: k * 1.1 });
    }
    scene.add(group);
    return {
      active: false,
      x: 0,
      y: 0,
      z: 0,
      radius: 3.4,
      timer: 0,
      maxTimer: 6.5,
      tickTimer: 0,
      ownerTeam: 't',
      ownerName: 'You',
      group,
      flames,
    };
  });

  const droppedWeapons: DroppedWeaponPickup[] = [];
  let droppedWeaponSeq = 1;

  const blastMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.65, wireframe: true }),
  );
  blastMesh.visible = false;
  scene.add(blastMesh);
  let blastTimer = 0;

  // Dynamic Muzzle Light
  const muzzleLight = new THREE.PointLight(0xffb84d, 0, 12, 2);
  scene.add(muzzleLight);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // 7. Mutable Simulation State (decoupled from React)
  let gameState: GameState = 'title';
  let gameMode: GameMode = 'match';
  let playerTeam: TeamSide = 'ct';
  let difficulty: Difficulty = 'veteran';
  let round = 1;
  const maxRounds = 5;
  let ctScore = 0;
  let tScore = 0;
  let roundTimeRemaining = 115;
  let roundEndPauseTimer = 0;
  let roundBanner: string | null = null;
  let roundSubBanner: string | null = null;
  let bannerTimer = 0;
  let comboBanner: string | null = null;
  let comboTimer = 0;
  let matchWinner: 'ct' | 't' | null = null;
  let buyMenuOpen = false;
  let scoreboardOpen = false;
  let radioMenuOpen = false;
  let activeOrder: SquadOrder = 'follow';
  let radioLog: string | null = null;
  let radioLogTimer = 0;
  let pointerLocked = false;
  let muted = false;
  let crosshairPreset: CrosshairPreset = (() => {
    try {
      const saved = window.localStorage?.getItem(CROSSHAIR_KEY);
      if (saved === 'classic' || saved === 'dot' || saved === 'cyan') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'classic';
  })();

  // C4 Bomb Carrier, Dropped C4 & Site Plant State (Tactical Match mode)
  let carryingC4 = false;
  let bombPlanted = false;
  let bombPlantedByPlayer = false;
  let bombDropped = false;
  let droppedBombPos: Vec3Like = { x: 0, y: 0, z: 0 };
  let carrierTargetSite: BombSiteId = 'A';
  let plantedSite: BombSiteId | null = null;
  let bombTimer = 35;
  let bombBeepCooldown = 0;
  let bombDefused = false;
  let bombDetonated = false;
  let defuseProgress = 0;
  let plantProgress = 0;
  let plantBeepTimer = 0;
  let hasDefuseKit = false;
  let spectatingName: string | null = null;

  // Player state
  const player = {
    x: mapData.playerSpawn.x,
    y: mapData.playerSpawn.y,
    z: mapData.playerSpawn.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: mapData.playerYaw,
    pitch: 0,
    grounded: true,
    crouching: false,
    eyeHeight: 1.65,
    hp: 100,
    armor: 100,
    cash: 1600,
    walkDist: 0,
    nextStepDist: 1.8,
  };

  let loadout = createInitialLoadout('ct');
  let activeSlot: WeaponSlot = 1;
  let lastSlot: WeaponSlot = 2;
  let fireCooldown = 0;
  let reloadTimer = 0;
  let isReloading = false;
  let isZoomed = false;
  let muzzleFlashTimer = 0;
  let recoilOffsetPitch = 0;
  let viewKickZ = 0;
  let viewKickRotX = 0;
  let mouseSwayX = 0;
  let mouseSwayY = 0;
  let strafeRoll = 0;
  let inspectTimer = 0;
  let equipSwingTimer = 0;
  let trauma = 0;
  let hitstopTimer = 0;
  let hitMarker: 'none' | 'body' | 'head' = 'none';
  let hitMarkerTimer = 0;
  let damageFlash = 0;
  let damageIndicatorAngle: number | null = null;
  let damageIndicatorTimer = 0;
  let flashAlpha = 0;

  // Match stats
  let kills = 0;
  let deaths = 0;
  let headshots = 0;
  let roundPlayerKills = 0;
  let roundKillStreak = 0;
  let shotsFired = 0;
  let shotsHit = 0;
  let damageGiven = 0;
  let damageTaken = 0;
  let killFeed: KillFeedEntry[] = [];
  let killIdSeq = 1;
  let botStats: Record<string, { kills: number; deaths: number }> = {};

  // Bots
  let bots: BotEntity[] = [];

  const getBotStats = (name: string) => {
    if (!botStats[name]) {
      botStats[name] = { kills: 0, deaths: 0 };
    }
    return botStats[name];
  };

  const clearBots = () => {
    for (const b of bots) {
      scene.remove(b.rig.root);
      b.rig.dispose();
    }
    bots = [];
  };

  const clearDroppedWeapons = () => {
    for (const d of droppedWeapons) {
      scene.remove(d.mesh);
    }
    droppedWeapons.length = 0;
  };

  const spawnDroppedWeapon = (
    weaponId: WeaponId,
    x: number,
    y: number,
    z: number,
    mag?: number,
    reserve?: number,
  ) => {
    if (
      weaponId === 'knife' ||
      weaponId === 'hegrenade' ||
      weaponId === 'flashbang' ||
      weaponId === 'smokegrenade' ||
      weaponId === 'molotov'
    ) {
      return;
    }
    if (droppedWeapons.length >= 8) {
      const oldest = droppedWeapons.shift();
      if (oldest) scene.remove(oldest.mesh);
    }
    const spec = WEAPONS[weaponId];
    const mesh = buildDroppedWeaponMesh(weaponId, mats);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    droppedWeapons.push({
      id: droppedWeaponSeq++,
      weaponId,
      mag: mag ?? spec.magSize,
      reserve: reserve ?? spec.maxReserve,
      x,
      y,
      z,
      mesh,
      spin: Math.random() * Math.PI * 2,
    });
  };

  const spawnRoundBots = (roundNum: number) => {
    clearBots();

    const allyTeam: TeamSide = playerTeam;
    const enemyTeam: TeamSide = playerTeam === 'ct' ? 't' : 'ct';
    const allySpawns = allyTeam === 'ct' ? mapData.ctSpawns : mapData.tAllySpawns;
    const allyNames = allyTeam === 'ct' ? CT_BOT_NAMES : T_BOT_NAMES;
    const enemySpawns = enemyTeam === 't' ? mapData.botSpawns : mapData.ctDefenderSpawns;
    const enemyNames = enemyTeam === 't' ? T_BOT_NAMES : CT_BOT_NAMES;

    // 1. Spawn Allied Squad alongside player
    allySpawns.forEach((def, idx) => {
      const name = allyNames[idx % allyNames.length];
      const stats = getBotStats(name);
      const rig = buildBotModel(def.archetype, mats, allyTeam);
      const startYaw = allyTeam === 'ct' ? Math.PI : 0;
      rig.root.position.set(def.position.x, def.position.y, def.position.z);
      rig.root.rotation.set(0, startYaw, 0);
      scene.add(rig.root);

      bots.push({
        id: 100 + idx,
        name,
        team: allyTeam,
        archetype: def.archetype,
        rig,
        x: def.position.x,
        y: def.position.y,
        z: def.position.z,
        yaw: startYaw,
        hp: 110,
        maxHp: 110,
        armor: 50,
        alive: true,
        koTimer: 0,
        hitFlashTimer: 0,
        hitRecoilTimer: 0,
        blindTimer: 0,
        hasC4: false,
        plantTimer: 0,
        patrolA: { ...def.position },
        patrolB: { ...def.patrolTarget },
        movingToB: true,
        fireCooldown: 0.7 + idx * 0.25,
        telegraphTimer: 0,
        burstRemaining: 0,
        muzzleTimer: 0,
        walkPhase: idx * 1.1,
        strafeSign: idx % 2 === 0 ? 1 : -1,
        strafeTimer: 1.4,
        grenadeCooldown: 16,
        kills: stats.kills,
        deaths: stats.deaths,
      });
    });

    // 2. Spawn Hostile Squad
    const count =
      gameMode === 'survival'
        ? Math.min(enemySpawns.length, 4 + roundNum)
        : Math.min(enemySpawns.length, 5 + Math.floor((roundNum - 1) / 2));

    const carrierIdx = gameMode === 'match' && enemyTeam === 't' ? Math.min(3, count - 1) : -1;

    for (let i = 0; i < count; i++) {
      const def = enemySpawns[i % enemySpawns.length];
      const name = enemyNames[(allyTeam === enemyTeam ? i : i + 2) % enemyNames.length];
      const stats = getBotStats(name);
      const rig = buildBotModel(def.archetype, mats, enemyTeam);
      const isCarrier = i === carrierIdx;
      rig.c4PackGroup.visible = isCarrier;
      const enemyYaw = enemyTeam === 't' ? 0 : Math.PI;
      rig.root.position.set(def.position.x, def.position.y, def.position.z);
      rig.root.rotation.set(0, enemyYaw, 0);
      scene.add(rig.root);

      const baseHp = def.archetype === 'defender' ? 115 : def.archetype === 'sniper' ? 90 : 100;
      const armor = def.archetype === 'defender' ? 60 : 30;
      bots.push({
        id: i + 1,
        name,
        team: enemyTeam,
        archetype: def.archetype,
        rig,
        x: def.position.x,
        y: def.position.y,
        z: def.position.z,
        yaw: enemyYaw,
        hp: baseHp,
        maxHp: baseHp,
        armor,
        alive: true,
        koTimer: 0,
        hitFlashTimer: 0,
        hitRecoilTimer: 0,
        blindTimer: 0,
        hasC4: isCarrier,
        plantTimer: 0,
        patrolA: { ...def.position },
        patrolB: { ...def.patrolTarget },
        movingToB: true,
        fireCooldown: 1.1 + i * 0.25,
        telegraphTimer: 0,
        burstRemaining: 0,
        muzzleTimer: 0,
        walkPhase: i * 0.9,
        strafeSign: i % 2 === 0 ? 1 : -1,
        strafeTimer: 1.5,
        grenadeCooldown: 10 + i * 3,
        kills: stats.kills,
        deaths: stats.deaths,
      });
    }
  };

  const resetPlayerForRound = () => {
    const spawnPos = playerTeam === 'ct' ? mapData.ctPlayerSpawn : mapData.tPlayerSpawn;
    const spawnYaw = playerTeam === 'ct' ? mapData.ctPlayerYaw : mapData.tPlayerYaw;
    player.x = spawnPos.x;
    player.y = spawnPos.y;
    player.z = spawnPos.z;
    player.vx = 0;
    player.vy = 0;
    player.vz = 0;
    player.yaw = spawnYaw;
    player.pitch = 0;
    player.grounded = true;
    player.crouching = false;
    player.eyeHeight = 1.65;
    player.hp = 100;
    recoilOffsetPitch = 0;
    viewKickZ = 0;
    viewKickRotX = 0;
    mouseSwayX = 0;
    mouseSwayY = 0;
    strafeRoll = 0;
    isReloading = false;
    reloadTimer = 0;
    isZoomed = false;
    fireCooldown = 0;
    damageFlash = 0;
    damageIndicatorAngle = null;
    damageIndicatorTimer = 0;
    flashAlpha = 0;
    hitMarker = 'none';
    equipSwingTimer = 0.28;
    roundPlayerKills = 0;
    roundKillStreak = 0;
    damageGiven = 0;
    damageTaken = 0;
    roundSubBanner = null;
    comboBanner = null;
    comboTimer = 0;
    spectatingName = null;

    carryingC4 = playerTeam === 't' && gameMode === 'match';
    bombPlanted = false;
    bombPlantedByPlayer = false;
    bombDropped = false;
    carrierTargetSite = Math.random() < 0.5 ? 'A' : 'B';
    plantedSite = null;
    bombTimer = 35;
    bombBeepCooldown = 0;
    bombDefused = false;
    bombDetonated = false;
    defuseProgress = 0;
    plantProgress = 0;
    plantBeepTimer = 0;
    bannerTimer = 0;
    mapData.c4Group.visible = false;
    mapData.c4LedMesh.visible = false;

    // Restore destructible fuel barrels & colliders for the new round
    mapData.colliders.length = 0;
    mapData.colliders.push(...baseColliders);
    for (const barrel of mapData.explosiveBarrels) {
      barrel.hp = 45;
      barrel.exploded = false;
      barrel.group.visible = true;
      barrel.bodyMat.emissive.setHex(0x000000);
      barrel.bodyMat.emissiveIntensity = 0;
    }

    activeGrenade.active = false;
    activeGrenade.mesh.visible = false;
    for (const sc of smokeClouds) {
      sc.active = false;
      sc.group.visible = false;
    }
    for (const fp of firePools) {
      fp.active = false;
      fp.group.visible = false;
    }
    clearDroppedWeapons();
    impactCursor = 0;
    impactCount = 0;
    impactInst.count = 0;
    for (let i = 0; i < MAX_SMOKE; i++) smokePool[i].active = false;
    smokeInst.count = 0;

    ([1, 2, 4, 5, 6, 7] as WeaponSlot[]).forEach((slot) => {
      const w = loadout[slot];
      if (w) {
        w.mag = WEAPONS[w.id].magSize;
        w.reserve = WEAPONS[w.id].maxReserve;
      }
    });
  };

  // Input Tracking
  const keysPressed = new Set<string>();
  let jumpBufferedTimer = 0;
  let mouseDown = false;
  let lastClientX: number | null = null;
  let lastClientY: number | null = null;
  let titleOrbitAngle = 0.45;

  const getActiveWeaponState = (): WeaponRuntimeState => {
    return loadout[activeSlot] || loadout[2] || { id: 'knife', mag: 1, reserve: 0 };
  };

  const syncDocumentState = (next: GameState) => {
    gameState = next;
    document.body.dataset.state = next;
    if (next !== 'playing') {
      keysPressed.clear();
      mouseDown = false;
      isZoomed = false;
      scoreboardOpen = false;
      radioMenuOpen = false;
      if (document.pointerLockElement === canvas) {
        document.exitPointerLock?.();
      }
    }
  };

  // Raycast helper against map geometry (returns nearest wall distance + penetrable flag)
  const raycastWalls = (origin: Vec3Like, dir: Vec3Like, maxDist: number, ignoreColliderId?: string) => {
    let bestDist = maxDist;
    let bestHit: (NonNullable<ReturnType<typeof rayIntersectsAABB>> & { penetrable: boolean }) | null = null;
    for (let i = 0; i < mapData.colliders.length; i++) {
      const col = mapData.colliders[i];
      if (col.blocksBullets === false || col.id === ignoreColliderId) continue;
      const hit = rayIntersectsAABB(origin, dir, col, bestDist);
      if (hit && hit.distance < bestDist) {
        bestDist = hit.distance;
        bestHit = { ...hit, penetrable: Boolean(col.penetrable) };
      }
    }
    return bestHit;
  };

  const isBlockedBySmoke = (origin: Vec3Like, dir: Vec3Like, maxDist: number): boolean => {
    for (let i = 0; i < MAX_SMOKE_CLOUDS; i++) {
      const sc = smokeClouds[i];
      if (!sc.active || sc.timer < 0.45) continue;
      if (
        rayIntersectsSphere(
          origin,
          dir,
          { x: sc.x, y: sc.y + 1.35, z: sc.z },
          sc.radius,
          maxDist,
        )
      ) {
        return true;
      }
    }
    return false;
  };

  const findNearbyPickup = (): DroppedWeaponPickup | null => {
    let best: DroppedWeaponPickup | null = null;
    let bestD = 2.2;
    for (let i = 0; i < droppedWeapons.length; i++) {
      const d = droppedWeapons[i];
      const dist = Math.hypot(player.x - d.x, player.z - d.z);
      if (dist < bestD && Math.abs(player.y - d.y) < 1.6) {
        bestD = dist;
        best = d;
      }
    }
    return best;
  };

  const computeCrosshairTarget = (): CrosshairTargetInfo | null => {
    if (gameState !== 'playing' || buyMenuOpen || player.hp <= 0) return null;
    const fx = -Math.sin(player.yaw) * Math.cos(player.pitch);
    const fy = Math.sin(player.pitch);
    const fz = -Math.cos(player.yaw) * Math.cos(player.pitch);
    const origin: Vec3Like = { x: player.x, y: player.y + player.eyeHeight, z: player.z };

    let bestDot = 0.994;
    let bestTarget: CrosshairTargetInfo | null = null;

    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      if (!b.alive) continue;
      const dx = b.x - origin.x;
      const dy = b.y + 1.32 - origin.y;
      const dz = b.z - origin.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > 45 || dist < 0.5) continue;
      const dir: Vec3Like = { x: dx / dist, y: dy / dist, z: dz / dist };
      const dot = dir.x * fx + dir.y * fy + dir.z * fz;
      if (dot > bestDot) {
        const wall = raycastWalls(origin, dir, dist);
        if (!wall && !isBlockedBySmoke(origin, dir, dist)) {
          bestDot = dot;
          bestTarget = { name: b.name, team: b.team, hp: Math.max(0, Math.round(b.hp)) };
        }
      }
    }
    return bestTarget;
  };

  const buildScoreboardRows = (): ScoreboardRow[] => {
    const rows: ScoreboardRow[] = [
      {
        id: 'player',
        name: playerTeam === 'ct' ? 'You (CT Leader)' : 'You (T Lead)',
        team: playerTeam,
        isPlayer: true,
        alive: player.hp > 0,
        kills,
        deaths,
        hp: Math.max(0, Math.round(player.hp)),
        hasC4: carryingC4,
      },
    ];
    for (const b of bots) {
      rows.push({
        id: `bot-${b.id}`,
        name: b.name,
        team: b.team,
        isPlayer: false,
        alive: b.alive,
        kills: b.kills,
        deaths: b.deaths,
        hp: Math.max(0, Math.round(b.hp)),
        hasC4: b.hasC4,
      });
    }
    return rows;
  };

  const computeWaypoints = (): ScreenWaypoint[] => {
    if (gameState !== 'playing' || buyMenuOpen || scoreboardOpen || isZoomed) return [];
    const list: ScreenWaypoint[] = [];
    camera.updateMatrixWorld();

    const pushMarker = (id: string, label: string, kind: ScreenWaypoint['kind'], pos: Vec3Like, heightOffset: number) => {
      _v1.set(pos.x, pos.y + heightOffset, pos.z);
      const dist = Math.round(camera.position.distanceTo(_v1));
      _v1.project(camera);
      const proj = projectNdcToScreenWaypoint(_v1.x, _v1.y, _v1.z);
      if (proj.visible) {
        list.push({ id, label, kind, xPct: proj.xPct, yPct: proj.yPct, distance: dist });
      }
    };

    pushMarker('siteA', 'SITE A', 'siteA', mapData.bombSites.A, 2.2);
    pushMarker('siteB', 'SITE B', 'siteB', mapData.bombSites.B, 2.2);
    if (bombPlanted || bombDropped) {
      const c4Pos = bombPlanted ? mapData.bombSites[plantedSite ?? 'A'] : droppedBombPos;
      pushMarker('c4', bombPlanted ? 'C4' : 'C4 DROP', 'c4', c4Pos, 1.1);
    }
    let allyCount = 0;
    for (let i = 0; i < bots.length && allyCount < 2; i++) {
      const b = bots[i];
      if (!b.alive || b.team !== playerTeam) continue;
      allyCount++;
      pushMarker(`ally_${b.id}`, b.name, 'ally', b, 2.15);
    }
    return list;
  };

  let lastHudEmit = 0;
  const emitHud = (force = false) => {
    const now = performance.now();
    if (!force && now - lastHudEmit < 95) return;
    lastHudEmit = now;

    const active = getActiveWeaponState();
    const spec = WEAPONS[active.id];
    const moveSpeed = Math.hypot(player.vx, player.vz);
    const spreadFactor = Math.min(1, moveSpeed / 6.5 + Math.abs(recoilOffsetPitch) * 8);

    const activeBombPos = bombPlanted
      ? mapData.bombSites[plantedSite ?? 'A']
      : droppedBombPos;
    const distBomb = Math.hypot(player.x - activeBombPos.x, player.z - activeBombPos.z);
    const nearBomb =
      playerTeam === 'ct' &&
      bombPlanted &&
      !bombDefused &&
      !bombDetonated &&
      distBomb <= 2.8 &&
      Math.abs(player.y - activeBombPos.y) <= 1.8;

    let inPlantSite: BombSiteId | null = null;
    if (playerTeam === 't' && carryingC4 && !bombPlanted && !bombDetonated && gameMode === 'match') {
      const dA = Math.hypot(player.x - mapData.bombSites.A.x, player.z - mapData.bombSites.A.z);
      const dB = Math.hypot(player.x - mapData.bombSites.B.x, player.z - mapData.bombSites.B.z);
      if (dA <= 3.6) inPlantSite = 'A';
      else if (dB <= 3.6) inPlantSite = 'B';
    }

    const nearbyPickup = !nearBomb && !inPlantSite ? findNearbyPickup() : null;
    const nearbyPickupLabel = nearbyPickup
      ? `[E] Pick up ${WEAPONS[nearbyPickup.weaponId].shortName}`
      : null;

    let inSmoke = false;
    for (let i = 0; i < MAX_SMOKE_CLOUDS; i++) {
      const sc = smokeClouds[i];
      if (sc.active && Math.hypot(player.x - sc.x, player.z - sc.z) < sc.radius * 0.92) {
        inSmoke = true;
        break;
      }
    }

    let inFire = false;
    for (let i = 0; i < MAX_FIRE_POOLS; i++) {
      const fp = firePools[i];
      if (fp.active && Math.hypot(player.x - fp.x, player.z - fp.z) <= fp.radius) {
        inFire = true;
        break;
      }
    }

    const enemyBots = bots.filter((b) => b.team !== playerTeam);
    const allyBots = bots.filter((b) => b.team === playerTeam);
    const tBots = bots.filter((b) => b.team === 't');

    onHudUpdate({
      state: gameState,
      mode: gameMode,
      difficulty,
      playerTeam,
      mapId: currentMapId,
      zoneName: getZoneName(player.x, player.z, mapData.zones),
      hp: Math.max(0, Math.round(player.hp)),
      armor: Math.max(0, Math.round(player.armor)),
      hasDefuseKit,
      carryingC4,
      cash: Math.round(player.cash),
      round,
      maxRounds,
      ctScore,
      tScore,
      roundTimeRemaining: Math.max(0, Math.ceil(roundTimeRemaining)),
      roundBanner,
      roundSubBanner,
      comboBanner,
      spectatingName,
      activeSlot,
      activeWeapon: { ...active },
      loadout: { ...loadout },
      isReloading,
      reloadProgress: isReloading && spec.reloadTime > 0 ? 1 - reloadTimer / spec.reloadTime : 0,
      isZoomed,
      spreadFactor,
      crosshairPreset,
      hitMarker,
      damageFlash,
      damageIndicatorAngle,
      flashAlpha,
      inSmoke,
      inFire,
      crosshairTarget: computeCrosshairTarget(),
      nearbyPickupLabel,
      waypoints: computeWaypoints(),
      kills,
      deaths,
      headshots,
      shotsFired,
      shotsHit,
      damageGiven: Math.round(damageGiven),
      damageTaken: Math.round(damageTaken),
      enemiesAlive: enemyBots.filter((b) => b.alive).length,
      enemiesTotal: enemyBots.length,
      alliesAlive: allyBots.filter((b) => b.alive).length,
      killFeed: [...killFeed],
      scoreboardOpen,
      scoreboardRows: scoreboardOpen ? buildScoreboardRows() : [],
      radioMenuOpen,
      activeOrder,
      radioLog,
      pointerLocked,
      muted,
      buyMenuOpen,
      matchWinner,
      bombPlanted,
      bombDropped,
      bombCarrierAlive: carryingC4 || tBots.some((b) => b.alive && b.hasC4),
      plantedSite,
      bombTimer: Math.max(0, Math.ceil(bombTimer)),
      defuseProgress,
      plantProgress,
      nearBomb,
      inPlantSite,
    });
  };

  // Particle Spawners
  const spawnSparks = (x: number, y: number, z: number, nx: number, ny: number, nz: number, count: number) => {
    let spawned = 0;
    for (let i = 0; i < MAX_SPARKS && spawned < count; i++) {
      const p = sparkPool[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = nx * (2 + Math.random() * 4) + (Math.random() - 0.5) * 3.5;
        p.vy = ny * (2 + Math.random() * 4) + 1.5 + Math.random() * 2.5;
        p.vz = nz * (2 + Math.random() * 4) + (Math.random() - 0.5) * 3.5;
        p.maxLife = 0.22 + Math.random() * 0.22;
        p.life = p.maxLife;
        p.scale = 0.035 + Math.random() * 0.035;
        spawned++;
      }
    }
  };

  const spawnTracer = (sx: number, sy: number, sz: number, ex: number, ey: number, ez: number) => {
    const dx = ex - sx;
    const dy = ey - sy;
    const dz = ez - sz;
    const length = Math.hypot(dx, dy, dz);
    if (length < 0.2) return;
    for (let i = 0; i < MAX_TRACERS; i++) {
      const t = tracerPool[i];
      if (!t.active) {
        t.active = true;
        t.x = sx;
        t.y = sy;
        t.z = sz;
        t.dx = dx / length;
        t.dy = dy / length;
        t.dz = dz / length;
        t.length = Math.min(length, 28);
        t.maxLife = 0.075;
        t.life = t.maxLife;
        break;
      }
    }
  };

  const spawnShellCasing = () => {
    for (let i = 0; i < MAX_SHELLS; i++) {
      const s = shellPool[i];
      if (!s.active) {
        const rightX = Math.cos(player.yaw);
        const rightZ = -Math.sin(player.yaw);
        s.active = true;
        s.x = player.x + rightX * 0.25;
        s.y = player.y + player.eyeHeight - 0.14;
        s.z = player.z + rightZ * 0.25;
        s.vx = rightX * (1.8 + Math.random() * 1.1) + player.vx * 0.3;
        s.vy = 1.8 + Math.random() * 0.8;
        s.vz = rightZ * (1.8 + Math.random() * 1.1) + player.vz * 0.3;
        s.rx = Math.random() * 6;
        s.ry = Math.random() * 6;
        s.life = 1.4;
        break;
      }
    }
  };

  const spawnImpactChip = (point: Vec3Like, normal: Vec3Like) => {
    _v1.set(point.x + normal.x * 0.02, point.y + normal.y * 0.02, point.z + normal.z * 0.02);
    _v2.set(normal.x, normal.y, normal.z).normalize();
    if (_v2.lengthSq() < 0.01) _v2.set(0, 0, 1);
    _quat.setFromUnitVectors(_v3.set(0, 0, 1), _v2);
    _scale.set(1, 1, 1);
    _mat4.compose(_v1, _quat, _scale);
    impactInst.setMatrixAt(impactCursor, _mat4);
    impactCursor = (impactCursor + 1) % MAX_IMPACTS;
    impactCount = Math.min(MAX_IMPACTS, impactCount + 1);
    impactInst.count = impactCount;
    impactInst.instanceMatrix.needsUpdate = true;
  };

  const spawnSmokePuff = (x: number, y: number, z: number, nx: number, ny: number, nz: number, count: number) => {
    let spawned = 0;
    for (let i = 0; i < MAX_SMOKE && spawned < count; i++) {
      const p = smokePool[i];
      if (!p.active) {
        p.active = true;
        p.x = x + nx * 0.1;
        p.y = y + ny * 0.1;
        p.z = z + nz * 0.1;
        p.vx = nx * 0.8 + (Math.random() - 0.5) * 1.4;
        p.vy = Math.max(0.4, ny * 0.9 + 0.8 + Math.random() * 1.2);
        p.vz = nz * 0.8 + (Math.random() - 0.5) * 1.4;
        p.maxLife = 0.45 + Math.random() * 0.35;
        p.life = p.maxLife;
        p.scale = 0.45 + Math.random() * 0.65;
        spawned++;
      }
    }
  };

  const addKillFeed = (
    killer: string,
    killerTeam: TeamSide,
    victim: string,
    victimTeam: TeamSide,
    weapon: string,
    headshot: boolean,
    wallbang = false,
  ) => {
    killFeed = [
      {
        id: killIdSeq++,
        killer,
        killerTeam,
        victim,
        victimTeam,
        weapon,
        headshot,
        wallbang,
        timestamp: performance.now(),
      },
      ...killFeed.slice(0, 4),
    ];
  };

  const damageBot = (
    bot: BotEntity,
    hpDamage: number,
    armorDamage: number,
    weaponLabel: string,
    isHeadshot: boolean,
    killerName = 'You',
    killerTeam: TeamSide = 'ct',
    killerBot?: BotEntity,
    wallbang = false,
  ) => {
    bot.hp -= hpDamage;
    bot.armor = Math.max(0, bot.armor - armorDamage);
    bot.hitFlashTimer = 0.055;
    bot.hitRecoilTimer = 0.14;
    if (bot.rig.laserBeam) bot.rig.laserBeam.visible = false;

    if (killerName === 'You') {
      damageGiven += hpDamage;
      hitMarker = isHeadshot ? 'head' : 'body';
      hitMarkerTimer = 0.16;
      audioEngine.playHitConfirm(isHeadshot);
    }

    if (bot.hp <= 0 && bot.alive) {
      bot.alive = false;
      bot.koTimer = 0.48;
      bot.deaths += 1;
      getBotStats(bot.name).deaths += 1;
      if (killerBot) {
        killerBot.kills += 1;
        getBotStats(killerBot.name).kills += 1;
      }

      // Drop enemy primary weapon as interactive 3D ground pickup
      if (bot.team !== playerTeam) {
        const dropId: WeaponId =
          bot.archetype === 'sniper'
            ? 'awp'
            : bot.team === 'ct'
              ? 'm4a1'
              : bot.archetype === 'defender'
                ? 'ak47'
                : 'famas';
        spawnDroppedWeapon(dropId, bot.x, bot.y, bot.z);
      }

      // If T Bomb Carrier is killed before planting, physically drop C4 on the ground!
      if (bot.hasC4 && !bombPlanted && !bombDetonated) {
        bot.hasC4 = false;
        bot.rig.c4PackGroup.visible = false;
        bombDropped = true;
        droppedBombPos = { x: bot.x, y: bot.y, z: bot.z };
        mapData.c4Group.position.set(bot.x, bot.y, bot.z);
        mapData.c4Group.visible = true;
        mapData.c4LedMesh.visible = true;
        roundBanner = 'Bomb Carrier Down — C4 Dropped!';
        roundSubBanner = playerTeam === 'ct' ? 'Guard the dropped C4 package' : 'Recover C4 to plant!';
        bannerTimer = 2.6;
        audioEngine.playBombDroppedAlert();
      }

      if (killerName === 'You') {
        hitstopTimer = 0.045;
        trauma = Math.min(1, trauma + 0.25);
        kills += 1;
        roundPlayerKills += 1;
        if (isHeadshot) headshots += 1;
        const career = loadCareerStats();
        career.totalKills += 1;
        if (isHeadshot) career.totalHeadshots += 1;
        saveCareerStats(career);

        player.cash += isHeadshot ? 450 : 300;
        roundKillStreak += 1;
        const streakLabel = getKillStreakLabel(roundKillStreak, isHeadshot);
        if (streakLabel) {
          comboBanner = streakLabel;
          comboTimer = 2.1;
          if (roundKillStreak >= 2) {
            audioEngine.playKillstreakSting(roundKillStreak);
          }
        }
      }

      addKillFeed(killerName, killerTeam, bot.name, bot.team, weaponLabel, isHeadshot, wallbang);
      spawnSparks(bot.x, bot.y + 1.3, bot.z, 0, 1, 0, 14);
      spawnSmokePuff(bot.x, bot.y + 1.1, bot.z, 0, 1, 0, 4);
      emitHud(true);
    }
  };

  const applyPlayerDamage = (
    rawHpDmg: number,
    armorLoss: number,
    sourceX: number,
    sourceZ: number,
    attackerName: string,
    attackerTeam: TeamSide,
    weaponLabel: string,
    attackerBot?: BotEntity,
  ) => {
    if (player.hp <= 0 || roundEndPauseTimer > 0) return;
    player.armor = Math.max(0, player.armor - armorLoss);
    player.hp = Math.max(0, player.hp - rawHpDmg);
    damageTaken += rawHpDmg;
    damageFlash = 0.9;
    damageIndicatorAngle = calculateDamageDirectionAngle(player.x, player.z, player.yaw, sourceX, sourceZ);
    damageIndicatorTimer = 1.1;
    trauma = Math.min(1, trauma + 0.35);
    audioEngine.playPlayerHurt();
    if (player.hp <= 0) {
      deaths += 1;
      if (attackerBot) {
        attackerBot.kills += 1;
        getBotStats(attackerBot.name).kills += 1;
      }
      addKillFeed(attackerName, attackerTeam, 'You', playerTeam, weaponLabel, false);
      if (carryingC4 && !bombPlanted && !bombDetonated) {
        carryingC4 = false;
        bombDropped = true;
        droppedBombPos = { x: player.x, y: player.y, z: player.z };
        mapData.c4Group.position.set(player.x, player.y, player.z);
        mapData.c4Group.visible = true;
        mapData.c4LedMesh.visible = true;
      }
    }
    emitHud(true);
  };

  const detonateBarrel = (barrel: ExplosiveBarrelDef, killerName = 'You', killerTeam: TeamSide = playerTeam) => {
    if (barrel.exploded) return;
    barrel.exploded = true;
    barrel.group.visible = false;
    const colIdx = mapData.colliders.findIndex((c) => c.id === barrel.colliderId);
    if (colIdx !== -1) mapData.colliders.splice(colIdx, 1);

    audioEngine.playBarrelExplosion();
    trauma = Math.min(1, trauma + 0.72);
    blastMesh.position.set(barrel.x, barrel.y + 0.65, barrel.z);
    blastMesh.visible = true;
    blastTimer = 0.42;
    spawnSparks(barrel.x, barrel.y + 0.65, barrel.z, 0, 1, 0, 32);
    spawnSmokePuff(barrel.x, barrel.y + 0.65, barrel.z, 0, 1, 0, 12);

    for (const b of bots) {
      if (!b.alive) continue;
      const dist = Math.hypot(b.x - barrel.x, b.y + 0.8 - barrel.y, b.z - barrel.z);
      const splash = calculateExplosionSplashDamage({
        distance: dist,
        radius: 7.5,
        maxDamage: 125,
        targetArmor: b.armor,
      });
      if (splash.hpDamage > 0) {
        damageBot(b, splash.hpDamage, splash.armorDamage, 'FUEL BARREL', false, killerName, killerTeam);
      }
    }

    const pDist = Math.hypot(player.x - barrel.x, player.y + 0.8 - barrel.y, player.z - barrel.z);
    const pSplash = calculateExplosionSplashDamage({
      distance: pDist,
      radius: 7.5,
      maxDamage: 95,
      targetArmor: player.armor,
    });
    if (pSplash.hpDamage > 0) {
      applyPlayerDamage(pSplash.hpDamage, pSplash.armorDamage, barrel.x, barrel.z, 'Fuel Barrel', killerTeam, 'FUEL BARREL');
    }
    emitHud(true);
  };

  const switchSlot = (slot: WeaponSlot) => {
    if (gameState !== 'playing') return;
    if (!loadout[slot]) return;
    if (slot === activeSlot) return;
    lastSlot = activeSlot;
    activeSlot = slot;
    isReloading = false;
    reloadTimer = 0;
    isZoomed = false;
    equipSwingTimer = 0.22;
    audioEngine.playReloadClick(0.14);
    emitHud(true);
  };

  const triggerReload = () => {
    if (gameState !== 'playing' || isReloading) return;
    const state = getActiveWeaponState();
    const spec = WEAPONS[state.id];
    if (spec.reloadTime <= 0 || state.mag >= spec.magSize || state.reserve <= 0) return;
    isReloading = true;
    isZoomed = false;
    reloadTimer = spec.reloadTime;
    audioEngine.playReloadClick(0.2);
    emitHud(true);
  };

  const dropCurrentWeapon = () => {
    if (gameState !== 'playing' || buyMenuOpen) return;
    if (activeSlot !== 1 && activeSlot !== 2) return;
    const w = loadout[activeSlot];
    if (!w) return;
    const dropX = player.x - Math.sin(player.yaw) * 0.9;
    const dropZ = player.z - Math.cos(player.yaw) * 0.9;
    spawnDroppedWeapon(w.id, dropX, player.y, dropZ, w.mag, w.reserve);
    delete loadout[activeSlot];
    audioEngine.playReloadClick(0.15);
    const fallbackSlot: WeaponSlot = loadout[1] ? 1 : loadout[2] ? 2 : 3;
    activeSlot = fallbackSlot;
    isReloading = false;
    isZoomed = false;
    equipSwingTimer = 0.2;
    emitHud(true);
  };

  const tryPickupNearbyWeapon = (): boolean => {
    const pickup = findNearbyPickup();
    if (!pickup) return false;
    const spec = WEAPONS[pickup.weaponId];
    const targetSlot = spec.slot;
    const existing = loadout[targetSlot];
    if (existing) {
      spawnDroppedWeapon(existing.id, pickup.x, pickup.y, pickup.z, existing.mag, existing.reserve);
    }
    loadout[targetSlot] = {
      id: pickup.weaponId,
      mag: pickup.mag,
      reserve: pickup.reserve,
    };
    scene.remove(pickup.mesh);
    const idx = droppedWeapons.indexOf(pickup);
    if (idx !== -1) droppedWeapons.splice(idx, 1);
    activeSlot = targetSlot;
    isReloading = false;
    isZoomed = false;
    equipSwingTimer = 0.22;
    audioEngine.playWeaponPickup();
    emitHud(true);
    return true;
  };

  const fireActiveWeapon = (isHeavySlash = false) => {
    if (gameState !== 'playing' || buyMenuOpen || roundEndPauseTimer > 0) return;
    if (fireCooldown > 0 || isReloading) return;

    const wState = getActiveWeaponState();
    const spec = WEAPONS[wState.id];

    if (
      wState.id === 'hegrenade' ||
      wState.id === 'flashbang' ||
      wState.id === 'smokegrenade' ||
      wState.id === 'molotov'
    ) {
      if (wState.mag <= 0 || activeGrenade.active) return;
      const kind: ActiveGrenade['kind'] =
        wState.id === 'flashbang'
          ? 'flash'
          : wState.id === 'smokegrenade'
            ? 'smoke'
            : wState.id === 'molotov'
              ? 'molotov'
              : 'he';
      wState.mag = 0;
      delete loadout[spec.slot];
      fireCooldown = spec.fireInterval;
      audioEngine.playWeaponFire(wState.id);

      _v1.set(0, 0, -1).applyEuler(camera.rotation).normalize();
      activeGrenade.active = true;
      activeGrenade.kind = kind;
      activeGrenade.throwerTeam = playerTeam;
      activeGrenade.throwerName = 'You';
      activeGrenade.heMesh.visible = kind === 'he';
      activeGrenade.flashMesh.visible = kind === 'flash';
      activeGrenade.smokeMesh.visible = kind === 'smoke';
      activeGrenade.molotovMesh.visible = kind === 'molotov';
      activeGrenade.x = player.x + _v1.x * 0.6;
      activeGrenade.y = player.y + player.eyeHeight - 0.1;
      activeGrenade.z = player.z + _v1.z * 0.6;
      activeGrenade.vx = _v1.x * 16 + player.vx * 0.4;
      activeGrenade.vy = _v1.y * 16 + 4.2;
      activeGrenade.vz = _v1.z * 16 + player.vz * 0.4;
      activeGrenade.fuse = kind === 'flash' ? 1.35 : kind === 'smoke' ? 1.25 : kind === 'molotov' ? 2.2 : 1.55;
      activeGrenade.mesh.visible = true;
      switchSlot(loadout[1] ? 1 : loadout[2] ? 2 : 3);
      emitHud(true);
      return;
    }

    if (wState.id !== 'knife') {
      if (wState.mag <= 0) {
        if (wState.reserve > 0) triggerReload();
        else audioEngine.playReloadClick(0.1);
        fireCooldown = 0.25;
        return;
      }
      wState.mag -= 1;
      shotsFired += 1;
    }

    const heavyKnife = wState.id === 'knife' && isHeavySlash;
    fireCooldown = heavyKnife ? 0.72 : spec.fireInterval;
    if (heavyKnife) {
      audioEngine.playKnifeHeavySlash();
    } else {
      audioEngine.playWeaponFire(wState.id);
    }

    // Visual recoil + viewmodel kick + muzzle flash + shell casing
    if (wState.id !== 'knife') {
      muzzleFlashTimer = 0.045;
      muzzleLight.intensity = wState.id === 'm4a1' || wState.id === 'usp' ? 1.3 : 3.4;
      viewKickZ = wState.id === 'awp' || wState.id === 'm3' ? 0.11 : 0.055;
      viewKickRotX = wState.id === 'awp' || wState.id === 'm3' ? 0.22 : 0.1;
      recoilOffsetPitch = Math.min(0.16, recoilOffsetPitch + spec.recoilKick);
      trauma = Math.min(1, trauma + (wState.id === 'awp' || wState.id === 'm3' ? 0.35 : 0.14));
      spawnShellCasing();
    } else {
      viewKickZ = heavyKnife ? -0.22 : -0.14;
      viewKickRotX = heavyKnife ? -0.78 : -0.45;
    }

    const moveSpeed = Math.hypot(player.vx, player.vz);
    const crouchMult = player.crouching ? 0.62 : 1.0;
    const spread =
      (spec.baseSpread * (isZoomed ? 0.15 : 1) +
        (moveSpeed > 0.8 ? spec.moveSpread * (moveSpeed / 6.2) : 0) +
        recoilOffsetPitch * 0.35) *
      crouchMult;

    const pellets = spec.pellets ?? 1;
    const maxRange = heavyKnife ? 3.15 : spec.range;
    let connectedAnyPellet = false;

    for (let p = 0; p < pellets; p++) {
      _v1.set(
        (Math.random() - 0.5) * spread * 2,
        (Math.random() - 0.5) * spread * 2,
        -1,
      ).normalize();
      _v1.applyEuler(new THREE.Euler(player.pitch + recoilOffsetPitch, player.yaw, 0, 'YXZ')).normalize();

      const origin: Vec3Like = { x: player.x, y: player.y + player.eyeHeight, z: player.z };
      const dir: Vec3Like = { x: _v1.x, y: _v1.y, z: _v1.z };

      const wallHit = raycastWalls(origin, dir, maxRange);
      const canPenetrateFirst = Boolean(wallHit?.penetrable && spec.wallbangPower > 0);
      const secondWallHit = canPenetrateFirst && wallHit
        ? raycastWalls(
            {
              x: wallHit.point.x + dir.x * 0.05,
              y: wallHit.point.y + dir.y * 0.05,
              z: wallHit.point.z + dir.z * 0.05,
            },
            dir,
            maxRange - wallHit.distance,
            wallHit.colliderId,
          )
        : null;
      const maxCheckDist = canPenetrateFirst
        ? secondWallHit && wallHit
          ? wallHit.distance + 0.05 + secondWallHit.distance
          : maxRange
        : wallHit
          ? wallHit.distance
          : maxRange;

      // Check hostile enemy bot hitboxes (friendly-fire safe for allies)
      let bestBot: BotEntity | null = null;
      let bestBotDist = maxCheckDist;
      let bestIsHead = false;
      let bestPoint: Vec3Like | null = null;

      for (let i = 0; i < bots.length; i++) {
        const b = bots[i];
        if (!b.alive || b.team === playerTeam) continue;
        const boxes = getBotHitboxes(b.id, b.x, b.y, b.z);
        const headHit = rayIntersectsAABB(origin, dir, boxes.head, bestBotDist);
        if (headHit && headHit.distance < bestBotDist) {
          bestBotDist = headHit.distance;
          bestBot = b;
          bestIsHead = true;
          bestPoint = headHit.point;
        }
        const bodyHit = rayIntersectsAABB(origin, dir, boxes.body, bestBotDist);
        if (bodyHit && bodyHit.distance < bestBotDist) {
          bestBotDist = bodyHit.distance;
          bestBot = b;
          bestIsHead = false;
          bestPoint = bodyHit.point;
        }
      }

      if (wState.id !== 'knife') {
        viewModels[wState.id].muzzlePoint.getWorldPosition(_v2);
        const endPt = bestPoint || wallHit?.point || {
          x: origin.x + dir.x * 45,
          y: origin.y + dir.y * 45,
          z: origin.z + dir.z * 45,
        };
        spawnTracer(_v2.x, _v2.y, _v2.z, endPt.x, endPt.y, endPt.z);
      }

      const isWallbangHit = Boolean(bestBot && wallHit && bestBotDist > wallHit.distance);

      if (bestBot && bestPoint) {
        connectedAnyPellet = true;
        const backstab = heavyKnife && isBackstabAngle(player, bestBot, bestBot.yaw);
        const dmg = calculateDamage({
          weaponId: wState.id,
          isHeadshot: bestIsHead,
          distance: bestBotDist,
          targetArmor: bestBot.armor,
          wallbangMult: isWallbangHit ? spec.wallbangPower : undefined,
          isHeavySlash: heavyKnife,
          isBackstab: backstab,
        });
        damageBot(
          bestBot,
          dmg.hpDamage,
          dmg.armorDamage,
          spec.shortName,
          bestIsHead,
          'You',
          playerTeam,
          undefined,
          isWallbangHit,
        );
        spawnSparks(bestPoint.x, bestPoint.y, bestPoint.z, -dir.x, 0.3, -dir.z, bestIsHead ? 8 : 4);
      }

      if (wallHit && (!bestBot || isWallbangHit)) {
        // Check if shot struck a destructible red fuel barrel!
        const hitBarrel = mapData.explosiveBarrels.find((b) => !b.exploded && b.colliderId === wallHit.colliderId);
        if (hitBarrel) {
          hitBarrel.hp -= Math.max(12, spec.damage * 0.7);
          hitBarrel.bodyMat.emissive.setHex(0xff5500);
          hitBarrel.bodyMat.emissiveIntensity = 0.65;
          setTimeout(() => {
            if (!hitBarrel.exploded) {
              hitBarrel.bodyMat.emissive.setHex(0x000000);
              hitBarrel.bodyMat.emissiveIntensity = 0;
            }
          }, 90);
          spawnSparks(wallHit.point.x, wallHit.point.y, wallHit.point.z, wallHit.normal.x, wallHit.normal.y, wallHit.normal.z, 7);
          if (hitBarrel.hp <= 0) {
            detonateBarrel(hitBarrel, 'You', playerTeam);
          }
        } else {
          spawnImpactChip(wallHit.point, wallHit.normal);
          spawnSmokePuff(
            wallHit.point.x,
            wallHit.point.y,
            wallHit.point.z,
            wallHit.normal.x,
            wallHit.normal.y,
            wallHit.normal.z,
            pellets > 1 ? 1 : 2,
          );
          spawnSparks(
            wallHit.point.x,
            wallHit.point.y,
            wallHit.point.z,
            wallHit.normal.x,
            wallHit.normal.y,
            wallHit.normal.z,
            pellets > 1 ? 2 : 5,
          );
        }
      }
    }

    if (connectedAnyPellet) {
      shotsHit += 1;
    }

    // Auto-reload if magazine hit 0
    if (wState.id !== 'knife' && wState.mag === 0 && wState.reserve > 0) {
      triggerReload();
    }

    emitHud(true);
  };

  const issueSquadOrder = (order: SquadOrder) => {
    activeOrder = order;
    radioMenuOpen = false;
    const labels: Record<SquadOrder, string> = {
      follow: 'Radio: "Squad, form up on me!"',
      pushA: 'Radio: "Execute Bombsite A!"',
      pushB: 'Radio: "Rush Bombsite B!"',
      hold: 'Radio: "Hold this position!"',
    };
    radioLog = labels[order];
    radioLogTimer = 2.6;
    audioEngine.playRadioBeep();
    emitHud(true);
  };

  const switchMap = (nextMapId: MapId) => {
    if (nextMapId === currentMapId) return;
    currentMapId = nextMapId;
    scene.remove(mapData.root);
    mapData.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
    for (const b of mapData.explosiveBarrels) {
      b.bodyMat.dispose();
    }
    mapData = buildTacticalMap(currentMapId, mats);
    baseColliders = [...mapData.colliders];
    scene.add(mapData.root);
    applyMapSky(mapData.skyConfig);
    const spawnPos = playerTeam === 'ct' ? mapData.ctPlayerSpawn : mapData.tPlayerSpawn;
    const spawnYaw = playerTeam === 'ct' ? mapData.ctPlayerYaw : mapData.tPlayerYaw;
    player.x = spawnPos.x;
    player.y = spawnPos.y;
    player.z = spawnPos.z;
    player.yaw = spawnYaw;
    impactCursor = 0;
    impactCount = 0;
    impactInst.count = 0;
    clearDroppedWeapons();
    for (const sc of smokeClouds) {
      sc.active = false;
      sc.group.visible = false;
    }
    for (const fp of firePools) {
      fp.active = false;
      fp.group.visible = false;
    }
    if (gameState === 'title') {
      spawnRoundBots(1);
    }
    emitHud(true);
  };

  // Start / Restart / Round Lifecycle
  const beginNewMatch = (
    mode: GameMode,
    mapId?: MapId,
    nextDifficulty?: Difficulty,
    nextTeam?: TeamSide,
  ) => {
    audioEngine.unlock();
    if (nextTeam) {
      playerTeam = nextTeam;
    }
    if (nextDifficulty) {
      difficulty = nextDifficulty;
    }
    if (mapId && mapId !== currentMapId) {
      switchMap(mapId);
    }
    gameMode = mode;
    round = 1;
    ctScore = 0;
    tScore = 0;
    kills = 0;
    deaths = 0;
    headshots = 0;
    roundPlayerKills = 0;
    roundKillStreak = 0;
    shotsFired = 0;
    shotsHit = 0;
    damageGiven = 0;
    damageTaken = 0;
    killFeed = [];
    botStats = {};
    matchWinner = null;
    roundBanner = null;
    roundSubBanner = null;
    roundEndPauseTimer = 0;
    buyMenuOpen = false;
    scoreboardOpen = false;
    radioMenuOpen = false;
    activeOrder = 'follow';
    radioLog = null;
    radioLogTimer = 0;
    hasDefuseKit = false;
    loadout = createInitialLoadout(playerTeam);
    activeSlot = 1;
    player.cash = 1600;
    player.armor = 100;
    roundTimeRemaining = 115;
    resetPlayerForRound();
    spawnRoundBots(round);
    syncDocumentState('playing');
    audioEngine.playRoundChime(true);
    emitHud(true);
  };

  const advanceToNextRound = () => {
    round += 1;
    roundTimeRemaining = 115;
    roundBanner = null;
    roundEndPauseTimer = 0;
    resetPlayerForRound();
    spawnRoundBots(round);
    audioEngine.playRoundChime(true);
    emitHud(true);
  };

  // Keyboard & Pointer Listeners
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      if (gameState === 'title') {
        e.preventDefault();
        beginNewMatch(gameMode);
        return;
      }
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (gameState === 'playing') {
        if (buyMenuOpen) {
          buyMenuOpen = false;
          emitHud(true);
          return;
        }
        syncDocumentState('paused');
        emitHud(true);
        return;
      } else if (gameState === 'paused' && e.code === 'KeyP') {
        syncDocumentState('playing');
        emitHud(true);
        return;
      }
    }

    if (gameState !== 'playing') return;

    if (e.code === 'Tab') {
      e.preventDefault();
      if (!scoreboardOpen) {
        scoreboardOpen = true;
        emitHud(true);
      }
      return;
    }

    keysPressed.add(e.code);

    if (e.code === 'KeyB') {
      buyMenuOpen = !buyMenuOpen;
      radioMenuOpen = false;
      if (buyMenuOpen && document.pointerLockElement === canvas) {
        document.exitPointerLock?.();
      }
      emitHud(true);
      return;
    }

    if (e.code === 'KeyZ' && !buyMenuOpen) {
      radioMenuOpen = !radioMenuOpen;
      emitHud(true);
      return;
    }

    if (e.code === 'KeyM') {
      muted = !muted;
      audioEngine.muted = muted;
      emitHud(true);
      return;
    }

    if (buyMenuOpen) {
      const buyMap: Record<string, BuyItemId> = {
        Digit1: 'usp',
        Digit2: 'deagle',
        Digit3: 'mp5',
        Digit4: 'm3',
        Digit5: 'famas',
        Digit6: 'ak47',
        Digit7: 'm4a1',
        KeyU: 'aug',
        KeyL: 'm249',
        Digit8: 'awp',
        Digit9: 'kevlar',
        Digit0: 'hegrenade',
        Minus: 'flashbang',
        Equal: 'defusekit',
        KeyX: 'smokegrenade',
        KeyC: 'molotov',
      };
      const item = buyMap[e.code];
      if (item) {
        controller.buyItem(item);
      }
      return;
    }

    if (radioMenuOpen) {
      if (e.code === 'Digit1') {
        issueSquadOrder('follow');
        return;
      }
      if (e.code === 'Digit2') {
        issueSquadOrder('pushA');
        return;
      }
      if (e.code === 'Digit3') {
        issueSquadOrder('pushB');
        return;
      }
      if (e.code === 'Digit4') {
        issueSquadOrder('hold');
        return;
      }
    }

    if (e.code === 'Digit1') switchSlot(1);
    else if (e.code === 'Digit2') switchSlot(2);
    else if (e.code === 'Digit3') switchSlot(3);
    else if (e.code === 'Digit4') switchSlot(4);
    else if (e.code === 'Digit5') switchSlot(5);
    else if (e.code === 'Digit6') switchSlot(6);
    else if (e.code === 'Digit7') switchSlot(7);
    else if (e.code === 'KeyQ') switchSlot(lastSlot);
    else if (e.code === 'KeyR') triggerReload();
    else if (e.code === 'KeyG' && !e.repeat) dropCurrentWeapon();
    else if (e.code === 'KeyK' && !e.repeat) controller.cycleCrosshair();
    else if (e.code === 'KeyE' && !e.repeat) {
      const activeBombPos = mapData.bombSites[plantedSite ?? 'A'];
      const nearPlantedBomb =
        bombPlanted &&
        !bombDefused &&
        !bombDetonated &&
        Math.hypot(player.x - activeBombPos.x, player.z - activeBombPos.z) <= 2.8 &&
        Math.abs(player.y - activeBombPos.y) <= 1.8;
      if (!nearPlantedBomb) {
        tryPickupNearbyWeapon();
      }
    } else if (e.code === 'KeyF') {
      inspectTimer = 0.75;
    } else if (e.code === 'Space') {
      e.preventDefault();
      jumpBufferedTimer = 0.14;
    } else if (e.code === 'KeyC' || e.code === 'ControlLeft') {
      player.crouching = true;
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keysPressed.delete(e.code);
    if (e.code === 'Tab') {
      e.preventDefault();
      scoreboardOpen = false;
      emitHud(true);
    }
    if (e.code === 'KeyC' || e.code === 'ControlLeft') {
      player.crouching = false;
    }
  };

  const onBlur = () => {
    keysPressed.clear();
    mouseDown = false;
    player.crouching = false;
    scoreboardOpen = false;
    lastClientX = null;
    lastClientY = null;
  };

  const onMouseDown = (e: MouseEvent) => {
    if (gameState !== 'playing' || buyMenuOpen) return;
    if (e.target !== canvas) return;

    audioEngine.unlock();
    if (e.button === 2) {
      const active = getActiveWeaponState();
      if (active.id === 'knife') {
        fireActiveWeapon(true);
      } else if (WEAPONS[active.id].canZoom && !isReloading) {
        isZoomed = !isZoomed;
        audioEngine.playReloadClick(0.12);
        emitHud(true);
      }
      return;
    }

    if (e.button === 0) {
      mouseDown = true;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      fireActiveWeapon();
      if (document.pointerLockElement !== canvas) {
        try {
          const maybePromise = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
          maybePromise?.catch?.(() => {});
        } catch {
          // Ignore pointer lock rejection in headless browsers
        }
      }
    }
  };

  const onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      mouseDown = false;
    }
  };

  let pointerLockSkipEvents = 0;

  const onMouseMove = (e: MouseEvent) => {
    if (gameState !== 'playing' || buyMenuOpen || player.hp <= 0) return;
    const sens = isZoomed ? 0.00095 : 0.0022;

    if (document.pointerLockElement === canvas) {
      if (pointerLockSkipEvents > 0) {
        pointerLockSkipEvents -= 1;
        return;
      }
      const mx = THREE.MathUtils.clamp(e.movementX, -65, 65);
      const my = THREE.MathUtils.clamp(e.movementY, -65, 65);
      player.yaw -= mx * sens;
      player.pitch = THREE.MathUtils.clamp(player.pitch - my * sens, -1.35, 1.35);
      mouseSwayX = THREE.MathUtils.clamp(mouseSwayX - mx * 0.00028, -0.024, 0.024);
      mouseSwayY = THREE.MathUtils.clamp(mouseSwayY + my * 0.00024, -0.02, 0.02);
    } else if (mouseDown || e.buttons === 1) {
      if (lastClientX !== null && lastClientY !== null) {
        const dx = THREE.MathUtils.clamp(e.clientX - lastClientX, -65, 65);
        const dy = THREE.MathUtils.clamp(e.clientY - lastClientY, -65, 65);
        player.yaw -= dx * sens * 1.4;
        player.pitch = THREE.MathUtils.clamp(player.pitch - dy * sens * 1.4, -1.35, 1.35);
        mouseSwayX = THREE.MathUtils.clamp(mouseSwayX - dx * 0.00028, -0.024, 0.024);
        mouseSwayY = THREE.MathUtils.clamp(mouseSwayY + dy * 0.00024, -0.02, 0.02);
      }
      lastClientX = e.clientX;
      lastClientY = e.clientY;
    }
  };

  const onContextMenu = (e: MouseEvent) => {
    if (gameState === 'playing') e.preventDefault();
  };

  const onPointerLockChange = () => {
    pointerLocked = document.pointerLockElement === canvas;
    if (pointerLocked) {
      pointerLockSkipEvents = 2;
    }
    emitHud(true);
  };

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('resize', onResize);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('contextmenu', onContextMenu);
  document.addEventListener('pointerlockchange', onPointerLockChange);

  // Simulation Update Step
  const updateSimulation = (dt: number) => {
    // Animate 3D map watchtower radar dish & volumetric sky clouds in all live views
    mapData.radarDish.rotation.y += dt * 0.85;
    for (let c = 0; c < mapData.skyClouds.length; c++) {
      const cl = mapData.skyClouds[c];
      cl.position.x += dt * (0.45 + (c % 3) * 0.15);
      if (cl.position.x > 64) cl.position.x = -64;
    }

    // Title Screen Live World Flyover with Ambient Patrolling Bots
    if (gameState === 'title') {
      titleOrbitAngle += dt * 0.12;
      const radius = 26;
      camera.position.set(
        Math.sin(titleOrbitAngle) * radius,
        9.5 + Math.sin(titleOrbitAngle * 2) * 1.2,
        Math.cos(titleOrbitAngle) * radius - 4,
      );
      camera.lookAt(0, 1.6, -4);
      viewmodelRoot.visible = false;

      for (let i = 0; i < bots.length; i++) {
        const b = bots[i];
        if (!b.alive) continue;
        const target = b.movingToB ? b.patrolB : b.patrolA;
        const tdx = target.x - b.x;
        const tdz = target.z - b.z;
        const tdist = Math.hypot(tdx, tdz);
        if (tdist < 0.7) {
          b.movingToB = !b.movingToB;
        } else {
          const speed = b.archetype === 'sniper' ? 1.1 : 2.1;
          const res = resolveCylinderVsAABBs(
            { x: b.x + (tdx / tdist) * speed * dt, y: b.y, z: b.z + (tdz / tdist) * speed * dt },
            0.42,
            1.8,
            0.42,
            mapData.colliders,
          );
          b.x = res.x;
          b.y = res.groundY;
          b.z = res.z;
          b.yaw = Math.atan2(tdx, tdz);
          b.walkPhase += speed * dt * 2.8;
          b.rig.leftLeg.rotation.x = Math.sin(b.walkPhase) * 0.42;
          b.rig.rightLeg.rotation.x = -Math.sin(b.walkPhase) * 0.42;
        }
        b.rig.root.position.set(b.x, b.y, b.z);
        b.rig.root.rotation.set(0, b.yaw, 0);
      }
      return;
    }

    if (gameState !== 'playing') {
      return;
    }

    // Hitstop freeze (camera shake & hit-flash decay continue, simulation pauses)
    if (hitstopTimer > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - dt);
      trauma = Math.max(0, trauma - dt * 1.8);
      return;
    }

    // Round transition countdown
    if (roundEndPauseTimer > 0) {
      roundEndPauseTimer -= dt;
      if (roundEndPauseTimer <= 0) {
        if (matchWinner) {
          syncDocumentState('gameover');
          emitHud(true);
        } else {
          advanceToNextRound();
        }
      }
    } else if (!buyMenuOpen) {
      roundTimeRemaining = Math.max(0, roundTimeRemaining - dt);
    }

    // Decay timers
    fireCooldown = Math.max(0, fireCooldown - dt);
    muzzleFlashTimer = Math.max(0, muzzleFlashTimer - dt);
    muzzleLight.intensity = THREE.MathUtils.damp(muzzleLight.intensity, 0, 24, dt);
    recoilOffsetPitch = THREE.MathUtils.damp(recoilOffsetPitch, 0, 11, dt);
    viewKickZ = THREE.MathUtils.damp(viewKickZ, 0, 14, dt);
    viewKickRotX = THREE.MathUtils.damp(viewKickRotX, 0, 14, dt);
    mouseSwayX = THREE.MathUtils.damp(mouseSwayX, 0, 12, dt);
    mouseSwayY = THREE.MathUtils.damp(mouseSwayY, 0, 12, dt);
    equipSwingTimer = Math.max(0, equipSwingTimer - dt);
    inspectTimer = Math.max(0, inspectTimer - dt);
    trauma = Math.max(0, trauma - dt * 2.2);
    damageFlash = Math.max(0, damageFlash - dt * 2.6);
    flashAlpha = Math.max(0, flashAlpha - dt * 0.42);
    if (damageIndicatorTimer > 0) {
      damageIndicatorTimer -= dt;
      if (damageIndicatorTimer <= 0) damageIndicatorAngle = null;
    }
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) comboBanner = null;
    }
    if (radioLogTimer > 0) {
      radioLogTimer -= dt;
      if (radioLogTimer <= 0) radioLog = null;
    }
    if (hitMarkerTimer > 0) {
      hitMarkerTimer -= dt;
      if (hitMarkerTimer <= 0) hitMarker = 'none';
    }

    const activeId = getActiveWeaponState().id;
    let horizSpeed = 0;

    if (player.hp > 0) {
      spectatingName = null;
      viewmodelRoot.visible = !isZoomed;

      // Reload completion
      if (isReloading) {
        reloadTimer -= dt;
        if (reloadTimer <= 0) {
          const st = getActiveWeaponState();
          const spec = WEAPONS[st.id];
          const needed = spec.magSize - st.mag;
          const transfer = Math.min(needed, st.reserve);
          st.mag += transfer;
          st.reserve -= transfer;
          isReloading = false;
          audioEngine.playReloadClick(0.24);
          emitHud(true);
        }
      }

      // Automatic fire when holding mouse button
      if (mouseDown && !buyMenuOpen) {
        const st = getActiveWeaponState();
        if (WEAPONS[st.id].automatic) {
          fireActiveWeapon();
        }
      }

      // Player Movement (WASD + Arrows, Shift walk, Ctrl/C crouch, Space jump)
      let moveF = 0;
      let moveR = 0;
      if (!buyMenuOpen) {
        if (keysPressed.has('KeyW') || keysPressed.has('ArrowUp')) moveF += 1;
        if (keysPressed.has('KeyS') || keysPressed.has('ArrowDown')) moveF -= 1;
        if (keysPressed.has('KeyD') || keysPressed.has('ArrowRight')) moveR += 1;
        if (keysPressed.has('KeyA') || keysPressed.has('ArrowLeft')) moveR -= 1;
      }

      const len = Math.hypot(moveF, moveR);
      if (len > 0) {
        moveF /= len;
        moveR /= len;
      }

      const forwardX = -Math.sin(player.yaw);
      const forwardZ = -Math.cos(player.yaw);
      const rightX = Math.cos(player.yaw);
      const rightZ = -Math.sin(player.yaw);

      const weaponSpeedMult =
        activeId === 'knife' ? 1.12 : activeId === 'm249' ? 0.78 : activeId === 'awp' ? 0.86 : 1.0;
      const isWalking = keysPressed.has('ShiftLeft') || keysPressed.has('ShiftRight');
      const maxSpeed = (player.crouching ? 3.2 : isWalking ? 3.8 : 6.4) * weaponSpeedMult;

      const wishX = (forwardX * moveF + rightX * moveR) * maxSpeed;
      const wishZ = (forwardZ * moveF + rightZ * moveR) * maxSpeed;

      const accel = player.grounded ? 14 : 4.5;
      player.vx = THREE.MathUtils.damp(player.vx, wishX, accel, dt);
      player.vz = THREE.MathUtils.damp(player.vz, wishZ, accel, dt);
      strafeRoll = THREE.MathUtils.damp(strafeRoll, -moveR * 0.026, 12, dt);

      // Jump buffering
      if (jumpBufferedTimer > 0) {
        jumpBufferedTimer -= dt;
        if (player.grounded) {
          player.vy = 6.2;
          player.grounded = false;
          jumpBufferedTimer = 0;
        }
      }

      // Gravity
      player.vy -= 18.5 * dt;

      // Integrate & resolve cylinder vs 3D AABB colliders
      const nextX = player.x + player.vx * dt;
      const nextY = player.y + player.vy * dt;
      const nextZ = player.z + player.vz * dt;
      const pHeight = player.crouching ? 1.25 : 1.75;

      const resolved = resolveCylinderVsAABBs(
        { x: nextX, y: nextY, z: nextZ },
        0.44,
        pHeight,
        0.42,
        mapData.colliders,
      );

      player.x = resolved.x;
      player.z = resolved.z;
      if (resolved.hitCeiling && player.vy > 0) {
        player.vy = 0;
      }
      if (resolved.y <= resolved.groundY + 0.001 && player.vy <= 0) {
        player.y = resolved.groundY;
        player.vy = 0;
        player.grounded = true;
      } else {
        player.y = resolved.y;
        player.grounded = resolved.y <= resolved.groundY + 0.02;
      }

      // Smooth eyeHeight crouch damp + distance-synced footstep cadence
      const targetEye = player.crouching ? 1.08 : 1.65;
      player.eyeHeight = THREE.MathUtils.damp(player.eyeHeight, targetEye, 16, dt);

      horizSpeed = Math.hypot(player.vx, player.vz);
      if (player.grounded && horizSpeed > 0.4) {
        player.walkDist += horizSpeed * dt;
        if (!isWalking && !player.crouching && player.walkDist >= player.nextStepDist) {
          player.nextStepDist = player.walkDist + 2.05;
          audioEngine.playFootstep();
        }
      }

      // Camera position & rotation (with trauma shake + recoil kick + AWP/AUG zoom FOV)
      const shakeMag = trauma * trauma * 0.032;
      const shakeX = (Math.random() - 0.5) * shakeMag;
      const shakeY = (Math.random() - 0.5) * shakeMag;

      camera.position.set(player.x, player.y + player.eyeHeight, player.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw + shakeX;
      camera.rotation.x = THREE.MathUtils.clamp(player.pitch + recoilOffsetPitch + shakeY, -1.4, 1.4);
      camera.rotation.z = strafeRoll * 0.35;

      const targetFov = isZoomed ? (activeId === 'aug' ? 46 : 26) : 75;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 22, dt);
        camera.updateProjectionMatrix();
      }

      // Update active 3D Weapon Viewmodel kinematics
      (Object.keys(viewModels) as WeaponId[]).forEach((id) => {
        const rig = viewModels[id];
        rig.root.visible = id === activeId && !isZoomed;
        if (!rig.root.visible) return;

        const bobAmp = player.grounded ? Math.min(1, horizSpeed / 6) * 0.014 : 0;
        const bobX = Math.cos(player.walkDist * 2.2) * bobAmp;
        const bobY = Math.abs(Math.sin(player.walkDist * 2.2)) * bobAmp;
        const equipDip = equipSwingTimer > 0 ? Math.sin((equipSwingTimer / 0.28) * Math.PI) * 0.14 : 0;
        const reloadDip = isReloading ? Math.sin((reloadTimer / Math.max(0.1, WEAPONS[id].reloadTime)) * Math.PI) * 0.16 : 0;

        const isPistol = id === 'deagle' || id === 'usp';
        const isGrenade = id === 'hegrenade' || id === 'flashbang' || id === 'smokegrenade' || id === 'molotov';
        const baseX = id === 'knife' ? 0.16 : isPistol ? 0.17 : isGrenade ? 0.21 : 0.19;
        const baseY = isPistol ? -0.175 : isGrenade ? -0.145 : -0.21;
        const baseZ = isPistol ? -0.29 : isGrenade ? -0.32 : -0.34;

        // AWP bolt-cycle tilt + knife diagonal slash sweep
        const boltWindow = id === 'awp' && fireCooldown > 0.45 && fireCooldown < 1.1;
        const boltPhase = boltWindow ? Math.sin(((fireCooldown - 0.45) / 0.65) * Math.PI) : 0;
        const knifeSlashZ = id === 'knife' && viewKickRotX < -0.05 ? viewKickRotX * 0.65 : 0;

        rig.root.position.set(
          baseX + bobX + mouseSwayX,
          baseY + bobY + mouseSwayY - equipDip - reloadDip * 0.4,
          baseZ + viewKickZ,
        );
        rig.root.rotation.set(
          viewKickRotX - reloadDip * 0.45 + boltPhase * 0.14,
          (inspectTimer > 0 ? Math.sin(inspectTimer * 8) * 0.45 : 0) + mouseSwayX * 1.4,
          (inspectTimer > 0 ? Math.sin(inspectTimer * 4) * 0.25 : 0) + strafeRoll + boltPhase * 0.22 + knifeSlashZ,
        );

        if (rig.magazinePart) {
          rig.magazinePart.position.y = isReloading
            ? -0.09 - Math.sin((reloadTimer / Math.max(0.1, WEAPONS[id].reloadTime)) * Math.PI) * 0.22
            : rig.magazinePart.userData.baseY ?? (rig.magazinePart.userData.baseY = rig.magazinePart.position.y);
        }
        if (rig.slideOrBolt) {
          if (id === 'molotov') {
            const flicker = 0.85 + Math.sin(performance.now() * 0.025) * 0.25;
            rig.slideOrBolt.scale.set(1, flicker, 1);
          } else {
            const baseSlideZ = rig.slideOrBolt.userData.baseZ ?? (rig.slideOrBolt.userData.baseZ = rig.slideOrBolt.position.z);
            rig.slideOrBolt.position.z = baseSlideZ + (boltWindow ? boltPhase * 0.065 : muzzleFlashTimer > 0 ? 0.045 : 0);
          }
        }

        rig.muzzleFlash.visible = muzzleFlashTimer > 0;
        if (rig.muzzleFlash.visible) {
          rig.muzzleFlash.rotation.z = Math.random() * Math.PI;
          rig.muzzlePoint.getWorldPosition(_v3);
          muzzleLight.position.copy(_v3);
        }
      });
    } else {
      // Tactical Spectator Follow Cam while dead & allied squad survives
      player.vx = 0;
      player.vz = 0;
      isZoomed = false;
      viewmodelRoot.visible = false;
      if (Math.abs(camera.fov - 75) > 0.2) {
        camera.fov = 75;
        camera.updateProjectionMatrix();
      }
      const specBot = bots.find((b) => b.alive && b.team === playerTeam);
      if (specBot) {
        spectatingName = specBot.name;
        const backX = -Math.sin(specBot.yaw);
        const backZ = -Math.cos(specBot.yaw);
        const chest: Vec3Like = { x: specBot.x, y: specBot.y + 1.55, z: specBot.z };
        const wallBehind = raycastWalls(chest, { x: backX, y: 0.12, z: backZ }, 2.7);
        const camDist = wallBehind ? Math.max(0.7, wallBehind.distance - 0.35) : 2.5;
        camera.position.set(
          specBot.x + backX * camDist,
          specBot.y + 1.95,
          specBot.z + backZ * camDist,
        );
        camera.lookAt(
          specBot.x + Math.sin(specBot.yaw) * 3.5,
          specBot.y + 1.45,
          specBot.z + Math.cos(specBot.yaw) * 3.5,
        );
      } else {
        spectatingName = null;
      }
    }

    // Update Active Grenade / Molotov physics & detonation
    if (activeGrenade.active) {
      activeGrenade.vy -= 18 * dt;
      activeGrenade.x += activeGrenade.vx * dt;
      activeGrenade.y += activeGrenade.vy * dt;
      activeGrenade.z += activeGrenade.vz * dt;
      activeGrenade.fuse -= dt;

      const gCol = resolveCylinderVsAABBs(
        { x: activeGrenade.x, y: activeGrenade.y, z: activeGrenade.z },
        0.1,
        0.2,
        0.05,
        mapData.colliders,
      );
      const hitFloor = gCol.y > activeGrenade.y;
      if (hitFloor) {
        activeGrenade.y = gCol.y;
        activeGrenade.vy = Math.abs(activeGrenade.vy) * 0.42;
        activeGrenade.vx *= 0.68;
        activeGrenade.vz *= 0.68;
      }
      if (Math.abs(gCol.x - activeGrenade.x) > 0.001) {
        activeGrenade.x = gCol.x;
        activeGrenade.vx *= -0.5;
      }
      if (Math.abs(gCol.z - activeGrenade.z) > 0.001) {
        activeGrenade.z = gCol.z;
        activeGrenade.vz *= -0.5;
      }
      activeGrenade.mesh.position.set(activeGrenade.x, activeGrenade.y + 0.06, activeGrenade.z);
      activeGrenade.mesh.rotation.x += dt * 8;

      const shouldShatterMolotov = activeGrenade.kind === 'molotov' && (hitFloor || activeGrenade.fuse <= 0);
      if (shouldShatterMolotov || activeGrenade.fuse <= 0) {
        activeGrenade.active = false;
        activeGrenade.mesh.visible = false;

        if (activeGrenade.kind === 'molotov') {
          audioEngine.playMolotovBurst();
          spawnSparks(activeGrenade.x, activeGrenade.y + 0.25, activeGrenade.z, 0, 1, 0, 18);
          let slotFire = firePools.find((f) => !f.active) ?? firePools[0];
          for (const f of firePools) {
            if (f.active && f.timer < slotFire.timer) slotFire = f;
          }
          slotFire.active = true;
          slotFire.x = activeGrenade.x;
          slotFire.y = activeGrenade.y;
          slotFire.z = activeGrenade.z;
          slotFire.timer = slotFire.maxTimer;
          slotFire.tickTimer = 0.05;
          slotFire.ownerTeam = activeGrenade.throwerTeam;
          slotFire.ownerName = activeGrenade.throwerName;
          slotFire.group.position.set(activeGrenade.x, activeGrenade.y, activeGrenade.z);
          slotFire.group.scale.setScalar(1);
          slotFire.group.visible = true;
          emitHud(true);
        } else if (activeGrenade.kind === 'he') {
          audioEngine.playExplosion();
          trauma = Math.min(1, trauma + 0.65);
          blastMesh.position.set(activeGrenade.x, activeGrenade.y + 0.4, activeGrenade.z);
          blastMesh.visible = true;
          blastTimer = 0.35;
          spawnSparks(activeGrenade.x, activeGrenade.y + 0.4, activeGrenade.z, 0, 1, 0, 26);
          spawnSmokePuff(activeGrenade.x, activeGrenade.y + 0.4, activeGrenade.z, 0, 1, 0, 10);

          for (const b of bots) {
            if (!b.alive || b.team === activeGrenade.throwerTeam) continue;
            const dist = Math.hypot(b.x - activeGrenade.x, b.y + 0.9 - activeGrenade.y, b.z - activeGrenade.z);
            if (dist < 8.5) {
              const splash = calculateExplosionSplashDamage({
                distance: dist,
                radius: 8.5,
                maxDamage: WEAPONS.hegrenade.damage,
                targetArmor: b.armor,
              });
              if (splash.hpDamage > 0) {
                damageBot(
                  b,
                  splash.hpDamage,
                  splash.armorDamage,
                  'HE GRENADE',
                  false,
                  activeGrenade.throwerName,
                  activeGrenade.throwerTeam,
                );
              }
            }
          }

          if (player.hp > 0) {
            const pDist = Math.hypot(player.x - activeGrenade.x, player.y + 0.9 - activeGrenade.y, player.z - activeGrenade.z);
            if (pDist < 8.0 && (activeGrenade.throwerTeam !== playerTeam || pDist < 4.5)) {
              const pSplash = calculateExplosionSplashDamage({
                distance: pDist,
                radius: 8.0,
                maxDamage: activeGrenade.throwerTeam === playerTeam ? 45 : 75,
                targetArmor: player.armor,
              });
              if (pSplash.hpDamage > 0) {
                applyPlayerDamage(
                  pSplash.hpDamage,
                  pSplash.armorDamage,
                  activeGrenade.x,
                  activeGrenade.z,
                  activeGrenade.throwerName,
                  activeGrenade.throwerTeam,
                  'HE GRENADE',
                );
              }
            }
          }

          for (const barrel of mapData.explosiveBarrels) {
            if (barrel.exploded) continue;
            const bDist = Math.hypot(barrel.x - activeGrenade.x, barrel.z - activeGrenade.z);
            if (bDist <= 6.2) {
              detonateBarrel(barrel, activeGrenade.throwerName, activeGrenade.throwerTeam);
            }
          }
        } else if (activeGrenade.kind === 'smoke') {
          // M18 Volumetric 3D Smoke Cloud detonation
          audioEngine.playSmokeHiss();
          spawnSmokePuff(activeGrenade.x, activeGrenade.y + 0.3, activeGrenade.z, 0, 1, 0, 14);
          let slotCloud = smokeClouds.find((c) => !c.active) ?? smokeClouds[0];
          for (const c of smokeClouds) {
            if (c.active && c.timer < slotCloud.timer) slotCloud = c;
          }
          slotCloud.active = true;
          slotCloud.x = activeGrenade.x;
          slotCloud.y = activeGrenade.y;
          slotCloud.z = activeGrenade.z;
          slotCloud.timer = slotCloud.maxTimer;
          slotCloud.group.position.set(activeGrenade.x, activeGrenade.y, activeGrenade.z);
          slotCloud.group.scale.setScalar(0.35);
          slotCloud.group.visible = true;
          slotCloud.mat.opacity = 0.65;
          emitHud(true);
        } else {
          // M84 Tactical Flashbang detonation
          audioEngine.playFlashbangPop();
          spawnSparks(activeGrenade.x, activeGrenade.y + 0.35, activeGrenade.z, 0, 1, 0, 18);
          spawnSmokePuff(activeGrenade.x, activeGrenade.y + 0.35, activeGrenade.z, 0, 1, 0, 8);

          const flashPos: Vec3Like = { x: activeGrenade.x, y: activeGrenade.y + 0.35, z: activeGrenade.z };
          if (player.hp > 0) {
            const pEye: Vec3Like = { x: player.x, y: player.y + player.eyeHeight, z: player.z };
            const pDist = Math.hypot(flashPos.x - pEye.x, flashPos.y - pEye.y, flashPos.z - pEye.z);
            if (pDist <= 15 && pDist > 0.05) {
              const pBlocked = !!raycastWalls(
                flashPos,
                { x: (pEye.x - flashPos.x) / pDist, y: (pEye.y - flashPos.y) / pDist, z: (pEye.z - flashPos.z) / pDist },
                pDist,
              );
              const pFlash = calculateFlashIntensity({
                flashPos,
                viewerPos: pEye,
                viewerYaw: player.yaw,
                wallBlocked: pBlocked,
              });
              flashAlpha = Math.max(flashAlpha, pFlash * 0.92);
            }
          }

          for (const b of bots) {
            if (!b.alive) continue;
            const bEye: Vec3Like = { x: b.x, y: b.y + 1.5, z: b.z };
            const bDist = Math.hypot(flashPos.x - bEye.x, flashPos.y - bEye.y, flashPos.z - bEye.z);
            if (bDist <= 15 && bDist > 0.05) {
              const bBlocked = !!raycastWalls(
                flashPos,
                { x: (bEye.x - flashPos.x) / bDist, y: (bEye.y - flashPos.y) / bDist, z: (bEye.z - flashPos.z) / bDist },
                bDist,
              );
              const bFlash = calculateFlashIntensity({
                flashPos,
                viewerPos: bEye,
                viewerYaw: b.yaw + Math.PI,
                wallBlocked: bBlocked,
              });
              if (bFlash > 0.15) {
                b.blindTimer = Math.max(b.blindTimer, 2.0 + bFlash * 2.2);
                b.telegraphTimer = 0;
                b.burstRemaining = 0;
                if (b.rig.laserBeam) b.rig.laserBeam.visible = false;
              }
            }
          }
          emitHud(true);
        }
      }
    }
    if (blastTimer > 0) {
      blastTimer -= dt;
      const p = 1 - blastTimer / 0.35;
      blastMesh.scale.setScalar(0.5 + p * 4.5);
      (blastMesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.7;
      if (blastTimer <= 0) blastMesh.visible = false;
    }

    // Update Active 3D Molotov Incendiary Fire Pools
    const fireTime = performance.now() * 0.008;
    for (let i = 0; i < MAX_FIRE_POOLS; i++) {
      const fp = firePools[i];
      if (!fp.active) continue;
      fp.timer -= dt;
      if (fp.timer <= 0) {
        fp.active = false;
        fp.group.visible = false;
        continue;
      }
      const fade = fp.timer < 1.2 ? Math.max(0.1, fp.timer / 1.2) : 1;
      for (let k = 0; k < fp.flames.length; k++) {
        const fl = fp.flames[k];
        const flickerY = (0.82 + Math.sin(fireTime + fl.phase) * 0.32) * fl.baseScale * fade;
        fl.mesh.scale.set(fl.baseScale * fade, Math.max(0.15, flickerY), fl.baseScale * fade);
        fl.mesh.position.y = 0.42 * flickerY;
      }
      fp.tickTimer -= dt;
      if (fp.tickTimer <= 0 && roundEndPauseTimer <= 0) {
        fp.tickTimer = 0.35;
        for (const b of bots) {
          if (!b.alive) continue;
          const dist = Math.hypot(b.x - fp.x, b.z - fp.z);
          if (dist <= fp.radius && Math.abs(b.y - fp.y) < 2.2) {
            damageBot(b, 8, 2, 'MOLOTOV', false, fp.ownerName, fp.ownerTeam);
          }
        }
        if (player.hp > 0) {
          const pDist = Math.hypot(player.x - fp.x, player.z - fp.z);
          if (pDist <= fp.radius && Math.abs(player.y - fp.y) < 2.2) {
            applyPlayerDamage(5, 1, fp.x, fp.z, fp.ownerName, fp.ownerTeam, 'MOLOTOV');
          }
        }
      }
    }

    // Update Active Volumetric 3D Smoke Clouds
    for (let i = 0; i < MAX_SMOKE_CLOUDS; i++) {
      const sc = smokeClouds[i];
      if (!sc.active) continue;
      sc.timer -= dt;
      if (sc.timer <= 0) {
        sc.active = false;
        sc.group.visible = false;
        continue;
      }
      const fadeOut = sc.timer < 1.5 ? sc.timer / 1.5 : 1;
      const bloomIn = Math.min(1, (sc.maxTimer - sc.timer) / 0.55);
      sc.group.scale.setScalar(0.35 + bloomIn * 0.65);
      sc.mat.opacity = 0.86 * fadeOut * (0.4 + bloomIn * 0.6);
      const tNow = performance.now() * 0.0014;
      for (let k = 0; k < sc.lobes.length; k++) {
        const lb = sc.lobes[k];
        lb.mesh.position.set(
          lb.ox + Math.sin(tNow + lb.phase) * 0.16,
          lb.oy + Math.cos(tNow * 0.85 + lb.phase) * 0.12,
          lb.oz + Math.cos(tNow + lb.phase) * 0.16,
        );
      }
    }

    // Spin Dropped 3D Weapon Pickups gently
    for (let i = 0; i < droppedWeapons.length; i++) {
      const dw = droppedWeapons[i];
      dw.spin += dt * 1.4;
      dw.mesh.rotation.y = dw.spin;
    }

    // Update Allied Squad + Hostile Bots (Symmetric CT/T AI, Tactical Grenades, Defusal, Squad Orders, KO Topple)
    const tuning = DIFFICULTY_TUNING[difficulty];
    const forwardX = -Math.sin(player.yaw);
    const forwardZ = -Math.cos(player.yaw);
    const rightX = Math.cos(player.yaw);
    const rightZ = -Math.sin(player.yaw);
    let enemiesAlive = 0;
    let alliesAlive = 0;
    let allySlotIdx = 0;

    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];

      if (!b.alive) {
        if (b.koTimer > 0) {
          b.koTimer = Math.max(0, b.koTimer - dt);
          const fallP = 1 - b.koTimer / 0.48;
          b.rig.root.rotation.x = -fallP * (Math.PI / 2);
          b.rig.root.position.y = b.y + 0.12 * fallP;
        }
        continue;
      }

      if (b.team !== playerTeam) enemiesAlive++;
      else alliesAlive++;

      // Hit-flash emissive reset + torso flinch recoil
      if (b.hitFlashTimer > 0) {
        b.hitFlashTimer -= dt;
        const flashVal = b.hitFlashTimer > 0 ? 0xffffff : 0x000000;
        for (const fm of b.rig.flashMaterials) {
          fm.emissive.setHex(flashVal);
          fm.emissiveIntensity = b.hitFlashTimer > 0 ? 0.65 : 0;
        }
      }
      if (b.hitRecoilTimer > 0) {
        b.hitRecoilTimer = Math.max(0, b.hitRecoilTimer - dt);
        b.rig.torsoGroup.rotation.x = -0.26 * (b.hitRecoilTimer / 0.14);
      } else {
        b.rig.torsoGroup.rotation.x = 0;
      }

      if (b.muzzleTimer > 0) {
        b.muzzleTimer -= dt;
        b.rig.muzzleFlash.visible = b.muzzleTimer > 0;
      }

      // Flashbang Stunned State
      if (b.blindTimer > 0) {
        b.blindTimer = Math.max(0, b.blindTimer - dt);
        if (b.rig.laserBeam) b.rig.laserBeam.visible = false;
        b.yaw += Math.sin(b.blindTimer * 10) * dt * 2.5;
        b.rig.root.position.set(b.x, b.y, b.z);
        b.rig.root.rotation.set(0, b.yaw, 0);
        continue;
      }

      // Target Acquisition (Symmetric across CT and T sides; 3D Smoke blocks LOS)
      let targetIsPlayer = false;
      let targetBot: BotEntity | null = null;
      let targetX = 0;
      let targetY = 0;
      let targetZ = 0;
      let bestTargetDist = 58;

      if (b.team !== playerTeam && player.hp > 0) {
        const dxP = player.x - b.x;
        const dyP = player.y + player.eyeHeight - (b.y + 1.55);
        const dzP = player.z - b.z;
        const distP = Math.hypot(dxP, dyP, dzP);
        if (distP < bestTargetDist && distP > 0.1) {
          const originP: Vec3Like = { x: b.x, y: b.y + 1.55, z: b.z };
          const dirP: Vec3Like = { x: dxP / distP, y: dyP / distP, z: dzP / distP };
          const blocked = raycastWalls(originP, dirP, distP) || isBlockedBySmoke(originP, dirP, distP);
          if (!blocked) {
            bestTargetDist = distP;
            targetIsPlayer = true;
            targetX = player.x;
            targetY = player.y + 1.25;
            targetZ = player.z;
          }
        }
      }

      for (let j = 0; j < bots.length; j++) {
        const other = bots[j];
        if (!other.alive || other.team === b.team) continue;
        const dxO = other.x - b.x;
        const dyO = other.y + 1.45 - (b.y + 1.55);
        const dzO = other.z - b.z;
        const distO = Math.hypot(dxO, dyO, dzO);
        if (distO < bestTargetDist && distO > 0.1) {
          const originO: Vec3Like = { x: b.x, y: b.y + 1.55, z: b.z };
          const dirO: Vec3Like = { x: dxO / distO, y: dyO / distO, z: dzO / distO };
          const blocked = raycastWalls(originO, dirO, distO) || isBlockedBySmoke(originO, dirO, distO);
          if (!blocked) {
            bestTargetDist = distO;
            targetIsPlayer = false;
            targetBot = other;
            targetX = other.x;
            targetY = other.y + 1.3;
            targetZ = other.z;
          }
        }
      }

      const hasLos = targetIsPlayer || targetBot !== null;
      let moveVx = 0;
      let moveVz = 0;

      if (b.team !== playerTeam) {
        b.grenadeCooldown = Math.max(0, b.grenadeCooldown - dt);
      }

      if (hasLos) {
        const dxT = targetX - b.x;
        const dzT = targetZ - b.z;
        const distT = Math.hypot(dxT, dzT) || 1;

        const desiredYaw = Math.atan2(dxT, dzT);
        let diff = desiredYaw - b.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        b.yaw += diff * Math.min(1, dt * 8);

        b.strafeTimer -= dt;
        if (b.strafeTimer <= 0) {
          b.strafeTimer = 1.1 + Math.random() * 1.1;
          b.strafeSign *= -1;
        }
        const perpX = Math.cos(b.yaw) * b.strafeSign;
        const perpZ = -Math.sin(b.yaw) * b.strafeSign;

        if (b.archetype === 'rusher') {
          const push = distT > 5.5 ? 3.5 : 0.4;
          moveVx = (dxT / distT) * push + perpX * 1.6;
          moveVz = (dzT / distT) * push + perpZ * 1.6;
        } else if (b.archetype === 'defender') {
          const adjust = distT < 9 ? -1.4 : distT > 22 ? 1.8 : 0;
          moveVx = (dxT / distT) * adjust + perpX * 2.2;
          moveVz = (dzT / distT) * adjust + perpZ * 2.2;
        } else {
          if (distT < 8) {
            moveVx = -(dxT / distT) * 2.4;
            moveVz = -(dzT / distT) * 2.4;
          }
        }

        // Veteran/Elite Hostile Bots lob HE / Flashbang tactical grenades mid-firefight
        if (
          b.team !== playerTeam &&
          difficulty !== 'recruit' &&
          b.grenadeCooldown <= 0 &&
          !activeGrenade.active &&
          bestTargetDist >= 10 &&
          bestTargetDist <= 22 &&
          roundEndPauseTimer <= 0
        ) {
          b.grenadeCooldown = 14 + Math.random() * 7;
          const kind: 'he' | 'flash' = Math.random() < 0.65 ? 'he' : 'flash';
          activeGrenade.active = true;
          activeGrenade.kind = kind;
          activeGrenade.throwerTeam = b.team;
          activeGrenade.throwerName = b.name;
          activeGrenade.heMesh.visible = kind === 'he';
          activeGrenade.flashMesh.visible = kind === 'flash';
          activeGrenade.smokeMesh.visible = false;
          activeGrenade.molotovMesh.visible = false;
          activeGrenade.x = b.x + (dxT / distT) * 0.65;
          activeGrenade.y = b.y + 1.55;
          activeGrenade.z = b.z + (dzT / distT) * 0.65;
          const throwSpd = Math.min(15.5, bestTargetDist * 0.85);
          activeGrenade.vx = (dxT / distT) * throwSpd;
          activeGrenade.vy = 5.4;
          activeGrenade.vz = (dzT / distT) * throwSpd;
          activeGrenade.fuse = 1.6;
          activeGrenade.mesh.visible = true;
          audioEngine.playEnemyGrenadeAlert();
        }

        // Combat Telegraph & Firing State Machine
        const isEnemyBot = b.team !== playerTeam;
        b.fireCooldown -= dt;
        if (b.telegraphTimer > 0) {
          b.telegraphTimer -= dt;
          if (b.rig.laserBeam) {
            b.rig.laserBeam.visible = true;
            b.rig.laserBeam.scale.set(1, 1, Math.max(1, bestTargetDist - 0.5));
          }
          if (b.telegraphTimer <= 0) {
            if (b.rig.laserBeam) b.rig.laserBeam.visible = false;
            b.burstRemaining = b.archetype === 'sniper' ? 1 : b.archetype === 'defender' ? 3 : 2;
          }
        } else if (b.burstRemaining > 0 && b.fireCooldown <= 0) {
          b.burstRemaining -= 1;
          b.fireCooldown = (b.archetype === 'sniper' ? 2.1 : 0.16) * (isEnemyBot ? tuning.reactionMult : 1);
          b.muzzleTimer = 0.06;
          b.rig.muzzleFlash.visible = true;
          const distToCam = Math.hypot(player.x - b.x, player.z - b.z);
          const botGunId: WeaponId = b.archetype === 'sniper' ? 'awp' : b.team === 'ct' ? 'm4a1' : 'ak47';
          const botGunLabel = b.archetype === 'sniper' ? 'AWP' : b.team === 'ct' ? 'M4A1' : 'AK-47';
          audioEngine.playWeaponFire(botGunId, Math.max(0.12, 1 - distToCam / 52));

          spawnTracer(
            b.x,
            b.y + 1.4,
            b.z,
            targetX + (Math.random() - 0.5) * 0.7,
            targetY,
            targetZ + (Math.random() - 0.5) * 0.7,
          );

          if (targetIsPlayer) {
            const hitProb =
              (b.archetype === 'sniper'
                ? 0.55
                : Math.max(0.18, 0.58 - bestTargetDist * 0.012) * (horizSpeed > 3.5 ? 0.75 : 1.0)) *
              tuning.accuracyMult;

            if (Math.random() < hitProb && roundEndPauseTimer <= 0 && player.hp > 0) {
              const rawDmg = (b.archetype === 'sniper' ? 34 : b.archetype === 'defender' ? 14 : 11) * tuning.damageMult;
              const armorAbsorb = player.armor > 0 ? 0.45 : 0;
              const hpDmg = Math.max(2, Math.round(rawDmg * (1 - armorAbsorb)));
              const armorLoss = Math.round(rawDmg * armorAbsorb);
              applyPlayerDamage(hpDmg, armorLoss, b.x, b.z, b.name, b.team, botGunLabel, b);
            }
          } else if (targetBot && roundEndPauseTimer <= 0) {
            const botHitProb = Math.max(0.22, 0.54 - bestTargetDist * 0.01);
            if (Math.random() < botHitProb) {
              const rawDmg = b.team === 'ct' ? 18 : b.archetype === 'sniper' ? 38 : 16;
              const armorAbsorb = targetBot.armor > 0 ? 0.35 : 0;
              const hpDmg = Math.max(4, Math.round(rawDmg * (1 - armorAbsorb)));
              const armorDmg = Math.round(rawDmg * armorAbsorb);
              damageBot(targetBot, hpDmg, armorDmg, botGunLabel, false, b.name, b.team, b);
            }
          }
        } else if (b.fireCooldown <= 0 && b.burstRemaining === 0 && b.telegraphTimer <= 0) {
          b.telegraphTimer = (b.archetype === 'sniper' ? 0.68 : 0.32) * (isEnemyBot ? tuning.reactionMult : 0.9);
          if (b.archetype === 'sniper') {
            audioEngine.playSniperTelegraph();
          }
          b.fireCooldown =
            (b.archetype === 'sniper' ? 0.05 : 1.05 + Math.random() * 0.65) * (isEnemyBot ? tuning.reactionMult : 0.85);
        }
      } else {
        if (b.rig.laserBeam) b.rig.laserBeam.visible = false;
        b.telegraphTimer = 0;

        if (b.team === playerTeam) {
          const wingSign = allySlotIdx === 0 ? -1 : 1;
          allySlotIdx++;
          let destX = b.x;
          let destZ = b.z;
          if (activeOrder === 'follow' && player.hp > 0) {
            destX = player.x + rightX * wingSign * 2.8 + forwardX * 2.4;
            destZ = player.z + rightZ * wingSign * 2.8 + forwardZ * 2.4;
          } else if (activeOrder === 'pushA' || (activeOrder === 'follow' && player.hp <= 0)) {
            destX = mapData.bombSites.A.x + wingSign * 2.2;
            destZ = mapData.bombSites.A.z + 2.5;
          } else if (activeOrder === 'pushB') {
            destX = mapData.bombSites.B.x + wingSign * 2.2;
            destZ = mapData.bombSites.B.z + 2.5;
          }
          if (activeOrder !== 'hold') {
            const tdx = destX - b.x;
            const tdz = destZ - b.z;
            const tdist = Math.hypot(tdx, tdz);
            if (tdist > 1.8) {
              const spd = 3.2;
              moveVx = (tdx / tdist) * spd;
              moveVz = (tdz / tdist) * spd;
              b.yaw = Math.atan2(tdx, tdz);
            } else if (activeOrder === 'follow' && player.hp > 0) {
              b.yaw = player.yaw + Math.PI;
            }
          }
        } else if (b.team === 'ct' && gameMode === 'match' && bombPlanted && !bombDefused && !bombDetonated && roundEndPauseTimer <= 0) {
          // Hostile CT Bots push planted C4 and defuse it!
          const sitePos = mapData.bombSites[plantedSite ?? 'A'];
          const sdx = sitePos.x - b.x;
          const sdz = sitePos.z - b.z;
          const sdist = Math.hypot(sdx, sdz);
          if (sdist > 2.2) {
            b.plantTimer = 0;
            const defSpd = 2.85;
            moveVx = (sdx / sdist) * defSpd;
            moveVz = (sdz / sdist) * defSpd;
            b.yaw = Math.atan2(sdx, sdz);
          } else {
            b.plantTimer += dt;
            if (b.plantTimer >= 3.2) {
              b.plantTimer = 0;
              bombDefused = true;
              mapData.c4LedMesh.visible = false;
              audioEngine.playDefuseComplete();
              emitHud(true);
            }
          }
        } else if (gameMode === 'match' && b.team === 't' && b.hasC4 && !bombPlanted && !bombDetonated && roundEndPauseTimer <= 0) {
          // T Bomb Carrier pushes toward target bombsite & plants C4
          const sitePos = mapData.bombSites[carrierTargetSite];
          const sdx = sitePos.x - b.x;
          const sdz = sitePos.z - b.z;
          const sdist = Math.hypot(sdx, sdz);
          if (sdist > 2.2) {
            b.plantTimer = 0;
            const carrySpd = 2.7;
            moveVx = (sdx / sdist) * carrySpd;
            moveVz = (sdz / sdist) * carrySpd;
            b.yaw = Math.atan2(sdx, sdz);
          } else if (roundTimeRemaining < 108) {
            const prevPlant = b.plantTimer;
            b.plantTimer += dt;
            if (prevPlant <= 0.15 && b.plantTimer > 0.15) {
              audioEngine.playBombPlanting();
            }
            if (b.plantTimer >= 1.8) {
              b.hasC4 = false;
              b.plantTimer = 0;
              b.rig.c4PackGroup.visible = false;
              bombPlanted = true;
              plantedSite = carrierTargetSite;
              mapData.c4Group.position.set(sitePos.x, sitePos.y, sitePos.z);
              mapData.c4Group.visible = true;
              bombTimer = 35;
              bombBeepCooldown = 0;
              roundBanner = `Bomb Has Been Planted at Site ${plantedSite}`;
              roundSubBanner = playerTeam === 'ct' ? 'Defuse C4 before detonation!' : 'Guard the armed C4!';
              bannerTimer = 2.8;
              audioEngine.playBombBeep(true);
              emitHud(true);
            }
          }
        } else if (gameMode === 'match' && b.team === 't' && bombDropped && !bombPlanted && !bombDetonated && roundEndPauseTimer <= 0) {
          // T teammates move to recover dropped C4
          const ddx = droppedBombPos.x - b.x;
          const ddz = droppedBombPos.z - b.z;
          const ddist = Math.hypot(ddx, ddz);
          if (ddist > 1.25) {
            const recSpd = 2.65;
            moveVx = (ddx / ddist) * recSpd;
            moveVz = (ddz / ddist) * recSpd;
            b.yaw = Math.atan2(ddx, ddz);
          } else {
            bombDropped = false;
            b.hasC4 = true;
            b.plantTimer = 0;
            b.rig.c4PackGroup.visible = true;
            mapData.c4Group.visible = false;
            mapData.c4LedMesh.visible = false;
            roundBanner = `${b.name} Recovered C4!`;
            roundSubBanner = 'Terrorists advancing toward bombsite';
            bannerTimer = 2.2;
            emitHud(true);
          }
        } else {
          // Hostile Patrol between patrolA and patrolB
          const target = b.movingToB ? b.patrolB : b.patrolA;
          const tdx = target.x - b.x;
          const tdz = target.z - b.z;
          const tdist = Math.hypot(tdx, tdz);
          if (tdist < 0.7) {
            b.movingToB = !b.movingToB;
          } else {
            const patrolSpeed = b.archetype === 'sniper' ? 1.2 : 2.3;
            moveVx = (tdx / tdist) * patrolSpeed;
            moveVz = (tdz / tdist) * patrolSpeed;
            b.yaw = Math.atan2(tdx, tdz);
          }
        }
      }

      // Resolve bot cylinder against map colliders
      if (Math.abs(moveVx) > 0.01 || Math.abs(moveVz) > 0.01) {
        const res = resolveCylinderVsAABBs(
          { x: b.x + moveVx * dt, y: b.y, z: b.z + moveVz * dt },
          0.42,
          1.8,
          0.42,
          mapData.colliders,
        );
        b.x = res.x;
        b.y = res.groundY;
        b.z = res.z;
        b.walkPhase += Math.hypot(moveVx, moveVz) * dt * 2.8;
        b.rig.leftLeg.rotation.x = Math.sin(b.walkPhase) * 0.45;
        b.rig.rightLeg.rotation.x = -Math.sin(b.walkPhase) * 0.45;
      } else {
        b.rig.leftLeg.rotation.x = THREE.MathUtils.damp(b.rig.leftLeg.rotation.x, 0, 10, dt);
        b.rig.rightLeg.rotation.x = THREE.MathUtils.damp(b.rig.rightLeg.rotation.x, 0, 10, dt);
      }

      b.rig.root.position.set(b.x, b.y, b.z);
      b.rig.root.rotation.set(0, b.yaw, 0);
    }

    // Update Pooled Sparks, Tracers & Shells
    let activeSparks = 0;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const p = sparkPool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.scale * (p.life / p.maxLife);
      _v1.set(p.x, p.y, p.z);
      _scale.setScalar(s);
      _quat.identity();
      _mat4.compose(_v1, _quat, _scale);
      sparkInst.setMatrixAt(activeSparks++, _mat4);
    }
    sparkInst.count = activeSparks;
    sparkInst.instanceMatrix.needsUpdate = true;

    let activeTracers = 0;
    for (let i = 0; i < MAX_TRACERS; i++) {
      const t = tracerPool[i];
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        continue;
      }
      _v1.set(t.x, t.y, t.z);
      _v2.set(t.dx, t.dy, t.dz).normalize();
      _quat.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _v2);
      _scale.set(1, 1, t.length);
      _mat4.compose(_v1, _quat, _scale);
      tracerInst.setMatrixAt(activeTracers++, _mat4);
    }
    tracerInst.count = activeTracers;
    tracerInst.instanceMatrix.needsUpdate = true;

    let activeShells = 0;
    for (let i = 0; i < MAX_SHELLS; i++) {
      const s = shellPool[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        continue;
      }
      s.vy -= 16 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.y < 0.02) {
        s.y = 0.02;
        s.vy = Math.abs(s.vy) * 0.35;
        s.vx *= 0.65;
        s.vz *= 0.65;
      }
      s.rx += dt * 12;
      s.ry += dt * 9;
      _v1.set(s.x, s.y, s.z);
      _quat.setFromEuler(new THREE.Euler(s.rx, s.ry, 0));
      _scale.set(1, 1, 1);
      _mat4.compose(_v1, _quat, _scale);
      shellInst.setMatrixAt(activeShells++, _mat4);
    }
    shellInst.count = activeShells;
    shellInst.instanceMatrix.needsUpdate = true;

    let activeSmoke = 0;
    for (let i = 0; i < MAX_SMOKE; i++) {
      const sm = smokePool[i];
      if (!sm.active) continue;
      sm.life -= dt;
      if (sm.life <= 0) {
        sm.active = false;
        continue;
      }
      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
      sm.z += sm.vz * dt;
      sm.vx *= 0.94;
      sm.vz *= 0.94;
      const p = 1 - sm.life / sm.maxLife;
      const sc = sm.scale * (0.6 + p * 1.4) * (sm.life / sm.maxLife);
      _v1.set(sm.x, sm.y, sm.z);
      _quat.identity();
      _scale.setScalar(Math.max(0.05, sc));
      _mat4.compose(_v1, _quat, _scale);
      smokeInst.setMatrixAt(activeSmoke++, _mat4);
    }
    smokeInst.count = activeSmoke;
    smokeInst.instanceMatrix.needsUpdate = true;

    // Temporary mid-round banner decay (e.g., Bomb Planted / Dropped alert)
    if (bannerTimer > 0 && roundEndPauseTimer <= 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) {
        roundBanner = null;
        roundSubBanner = null;
        emitHud(true);
      }
    }

    // C4 Bomb Carrier fallback, Player C4 Plant (T), Pulsing Beacon, Tick & Defuse (Tactical Match mode)
    if (roundEndPauseTimer <= 0 && !buyMenuOpen && gameMode === 'match') {
      if (!bombPlanted && !bombDropped && !bombDefused && !bombDetonated && !carryingC4) {
        const hasBotCarrier = bots.some((b) => b.alive && b.hasC4);
        if (!hasBotCarrier) {
          const fallbackCarrier = bots.find((b) => b.alive && b.team === 't');
          if (fallbackCarrier) {
            fallbackCarrier.hasC4 = true;
            fallbackCarrier.rig.c4PackGroup.visible = true;
          }
        }
      }

      // Player T-side Dropped C4 Pickup & Site A/B C4 Planting
      if (player.hp > 0 && playerTeam === 't' && !bombPlanted && !bombDetonated) {
        if (bombDropped && !carryingC4) {
          const dDrop = Math.hypot(player.x - droppedBombPos.x, player.z - droppedBombPos.z);
          if (dDrop <= 1.8 && Math.abs(player.y - droppedBombPos.y) <= 1.8) {
            bombDropped = false;
            carryingC4 = true;
            mapData.c4Group.visible = false;
            mapData.c4LedMesh.visible = false;
            audioEngine.playWeaponPickup();
            emitHud(true);
          }
        } else if (carryingC4) {
          const dA = Math.hypot(player.x - mapData.bombSites.A.x, player.z - mapData.bombSites.A.z);
          const dB = Math.hypot(player.x - mapData.bombSites.B.x, player.z - mapData.bombSites.B.z);
          const targetSite: BombSiteId | null =
            dA <= 3.6 && Math.abs(player.y - mapData.bombSites.A.y) <= 2.0
              ? 'A'
              : dB <= 3.6 && Math.abs(player.y - mapData.bombSites.B.y) <= 2.0
                ? 'B'
                : null;
          if (targetSite && keysPressed.has('KeyE')) {
            plantProgress = Math.min(1, plantProgress + dt / 2.0);
            plantBeepTimer -= dt;
            if (plantBeepTimer <= 0) {
              plantBeepTimer = 0.55;
              audioEngine.playBombPlanting();
            }
            if (plantProgress >= 1) {
              carryingC4 = false;
              plantProgress = 0;
              bombPlanted = true;
              bombPlantedByPlayer = true;
              plantedSite = targetSite;
              const sitePos = mapData.bombSites[targetSite];
              mapData.c4Group.position.set(sitePos.x, sitePos.y, sitePos.z);
              mapData.c4Group.visible = true;
              bombTimer = 35;
              bombBeepCooldown = 0;
              player.cash += 300;
              const career = loadCareerStats();
              career.bombsPlanted += 1;
              saveCareerStats(career);
              roundBanner = `Bomb Has Been Planted at Site ${targetSite}`;
              roundSubBanner = 'Defend C4 until detonation!';
              bannerTimer = 2.8;
              audioEngine.playBombBeep(true);
              emitHud(true);
            }
          } else if (plantProgress > 0) {
            plantProgress = Math.max(0, plantProgress - dt * 2.2);
          }
        }
      } else if (plantProgress > 0) {
        plantProgress = 0;
      }

      if (mapData.c4Group.visible) {
        const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.14;
        mapData.c4RingMesh.scale.setScalar(pulse);
      }

      if (bombPlanted && !bombDefused && !bombDetonated) {
        const activeBombPos = mapData.bombSites[plantedSite ?? 'A'];
        bombTimer = Math.max(0, bombTimer - dt);
        bombBeepCooldown -= dt;
        const beepInterval = bombTimer < 6 ? 0.22 : bombTimer < 14 ? 0.48 : 0.95;
        if (bombBeepCooldown <= 0) {
          bombBeepCooldown = beepInterval;
          audioEngine.playBombBeep(bombTimer < 10);
        }
        mapData.c4LedMesh.visible = bombBeepCooldown > beepInterval * 0.45;
        mapData.c4LedMesh.scale.setScalar(mapData.c4LedMesh.visible ? 1.25 : 0.8);

        if (player.hp > 0 && playerTeam === 'ct') {
          const distBomb = Math.hypot(player.x - activeBombPos.x, player.z - activeBombPos.z);
          const nearBomb = distBomb <= 2.8 && Math.abs(player.y - activeBombPos.y) <= 1.8;
          const defuseTime = hasDefuseKit ? 1.6 : 3.2;
          if (nearBomb && keysPressed.has('KeyE')) {
            defuseProgress = Math.min(1, defuseProgress + dt / defuseTime);
            if (defuseProgress >= 1) {
              bombDefused = true;
              mapData.c4LedMesh.visible = false;
              audioEngine.playDefuseComplete();
              player.cash += 1000;
              const c = loadCareerStats();
              c.bombsDefused += 1;
              saveCareerStats(c);
              emitHud(true);
            }
          } else if (defuseProgress > 0) {
            defuseProgress = Math.max(0, defuseProgress - dt * 1.8);
          }
        }

        if (bombTimer <= 0 && !bombDefused) {
          bombDetonated = true;
          mapData.c4LedMesh.visible = false;
          audioEngine.playExplosion();
          trauma = 1;
          blastMesh.position.set(activeBombPos.x, activeBombPos.y + 0.5, activeBombPos.z);
          blastMesh.visible = true;
          blastTimer = 0.5;
          spawnSparks(activeBombPos.x, activeBombPos.y + 0.5, activeBombPos.z, 0, 1, 0, 32);
        }
      }
    }

    // Evaluate Round Win / Loss Conditions + Round MVP + Career Stats
    if (roundEndPauseTimer <= 0) {
      const outcome = evaluateRoundOutcome({
        mode: gameMode,
        playerTeam,
        playerHp: player.hp,
        alliesAlive,
        enemiesAlive,
        roundTimeRemaining,
        ctScore,
        tScore,
        maxRounds,
        bombPlanted,
        bombDefused,
        bombDetonated,
      });

      if (outcome.roundEnded) {
        const playerWonRound = outcome.roundWinner === playerTeam;
        if (outcome.roundWinner === 'ct') {
          ctScore += 1;
          roundBanner = bombDefused
            ? 'Bomb Defused — Counter-Terrorists Win'
            : 'Counter-Terrorists Win Round';
        } else {
          tScore += 1;
          roundBanner = bombDetonated
            ? 'Target Destroyed — Terrorists Win'
            : roundTimeRemaining <= 0 && !bombPlanted
              ? 'Time Expired — Terrorists Win Round'
              : 'Terrorists Win Round';
        }
        player.cash += playerWonRound ? 2600 : 1400;
        audioEngine.playRoundChime(playerWonRound);

        const mvp = selectRoundMvp({
          playerTeam,
          winner: outcome.roundWinner ?? 't',
          playerKills: roundPlayerKills,
          playerDamage: damageGiven,
          bombDefusedByPlayer: bombDefused,
          bombPlantedByPlayer,
          bots: bots.map((b) => ({ name: b.name, team: b.team, kills: b.kills })),
        });
        roundSubBanner = `MVP: ${mvp.name} (${mvp.reason}) · DMG ${Math.round(damageGiven)} Given / ${Math.round(damageTaken)} Taken`;

        if (outcome.matchEnded) {
          matchWinner = outcome.matchWinner;
          roundEndPauseTimer = 0.65;
          const career = loadCareerStats();
          career.matchesPlayed += 1;
          if (outcome.matchWinner === playerTeam) {
            career.matchesWon += 1;
          }
          saveCareerStats(career);
        } else {
          roundEndPauseTimer = 2.4;
        }
        emitHud(true);
      }
    }

    emitHud(false);
  };

  // Render Loop with Software-WebGL afterDraw Pacing
  let frameId = 0;
  let disposed = false;
  let lastTime = performance.now();

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;
    const now = performance.now();
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    updateSimulation(dt);
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  // Initial draw & start loop (render 1st frame synchronously so Title Screen is never blank)
  spawnRoundBots(1);
  syncDocumentState('title');
  emitHud(true);
  updateSimulation(0.016);
  renderer.render(scene, camera);
  frameId = requestAnimationFrame(tick);

  const controller: GameEngineController = {
    startMatch: (mode, mapId, nextDifficulty, nextTeam) =>
      beginNewMatch(mode ?? gameMode, mapId, nextDifficulty, nextTeam),
    setMode: (mode) => {
      gameMode = mode;
      emitHud(true);
    },
    setTeam: (team) => {
      playerTeam = team;
      if (gameState === 'title') {
        loadout = createInitialLoadout(team);
        spawnRoundBots(1);
      }
      emitHud(true);
    },
    setDifficulty: (nextDifficulty) => {
      difficulty = nextDifficulty;
      emitHud(true);
    },
    setMap: (mapId) => switchMap(mapId),
    issueSquadOrder,
    resume: () => {
      if (gameState === 'paused') {
        syncDocumentState('playing');
        emitHud(true);
      }
    },
    pause: () => {
      if (gameState === 'playing') {
        syncDocumentState('paused');
        emitHud(true);
      }
    },
    restartMatch: () => beginNewMatch(gameMode),
    exitToTitle: () => {
      buyMenuOpen = false;
      scoreboardOpen = false;
      radioMenuOpen = false;
      roundBanner = null;
      roundSubBanner = null;
      matchWinner = null;
      bombPlanted = false;
      bombDropped = false;
      carryingC4 = false;
      plantedSite = null;
      spectatingName = null;
      mapData.c4Group.visible = false;
      clearDroppedWeapons();
      for (const sc of smokeClouds) {
        sc.active = false;
        sc.group.visible = false;
      }
      for (const fp of firePools) {
        fp.active = false;
        fp.group.visible = false;
      }
      spawnRoundBots(1);
      syncDocumentState('title');
      emitHud(true);
    },
    toggleMute: () => {
      muted = !muted;
      audioEngine.muted = muted;
      emitHud(true);
    },
    toggleBuyMenu: (open) => {
      if (gameState !== 'playing') return;
      buyMenuOpen = open !== undefined ? open : !buyMenuOpen;
      radioMenuOpen = false;
      if (buyMenuOpen && document.pointerLockElement === canvas) {
        document.exitPointerLock?.();
      }
      emitHud(true);
    },
    buyItem: (itemId) => {
      const res = applyPurchase({
        itemId,
        cash: player.cash,
        armor: player.armor,
        loadout,
        hasDefuseKit,
        playerTeam,
      });
      if (!res.purchased) {
        audioEngine.playReloadClick(0.08);
        return false;
      }
      player.cash = res.cash;
      player.armor = res.armor;
      hasDefuseKit = res.hasDefuseKit;
      loadout = res.loadout;
      if (res.equippedSlot && res.equippedSlot < 4) {
        activeSlot = res.equippedSlot;
        isReloading = false;
        isZoomed = false;
        equipSwingTimer = 0.25;
      }
      audioEngine.playReloadClick(0.28);
      emitHud(true);
      return true;
    },
    switchSlot,
    triggerReload,
    cycleCrosshair: () => {
      const order: CrosshairPreset[] = ['classic', 'dot', 'cyan'];
      crosshairPreset = order[(order.indexOf(crosshairPreset) + 1) % order.length];
      try {
        window.localStorage?.setItem(CROSSHAIR_KEY, crosshairPreset);
      } catch {
        // Ignore storage access errors
      }
      audioEngine.playReloadClick(0.12);
      emitHud(true);
    },
    getMinimapData: () => ({
      playerX: player.x,
      playerZ: player.z,
      playerYaw: player.yaw,
      boxes: mapData.minimapBoxes,
      bots: bots.map((b) => ({ x: b.x, z: b.z, alive: b.alive, team: b.team, hasC4: b.hasC4 })),
      bombPlanted,
      bombDropped,
      plantedSite,
      bombPosition: bombPlanted ? mapData.bombSites[plantedSite ?? 'A'] : droppedBombPos,
      bombSites: mapData.bombSites,
    }),
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      if (document.pointerLockElement === canvas) {
        document.exitPointerLock?.();
      }
      clearDroppedWeapons();
      smokeLobeGeo.dispose();
      fireConeGeo.dispose();
      for (const sc of smokeClouds) {
        sc.mat.dispose();
      }
      for (const b of mapData.explosiveBarrels) {
        b.bodyMat.dispose();
      }
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry?.dispose();
        }
      });
      mats.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    },
  };

  // Expose subtle _up usage so linter doesn't complain if unused
  void _up;

  return controller;
}
