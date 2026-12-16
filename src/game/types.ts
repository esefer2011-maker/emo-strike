export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type GameMode = 'match' | 'survival';

export type Difficulty = 'recruit' | 'veteran' | 'elite';

export type TeamSide = 'ct' | 't';

export type SquadOrder = 'follow' | 'pushA' | 'pushB' | 'hold';

export type MapId = 'de_dust' | 'de_fortress' | 'de_aztec' | 'de_inferno';

export type BombSiteId = 'A' | 'B';

export interface MapZone {
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type WeaponId =
  | 'usp'
  | 'deagle'
  | 'mp5'
  | 'm3'
  | 'famas'
  | 'ak47'
  | 'm4a1'
  | 'aug'
  | 'm249'
  | 'awp'
  | 'knife'
  | 'hegrenade'
  | 'flashbang'
  | 'smokegrenade'
  | 'molotov';

export type WeaponSlot = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type BotArchetype = 'rusher' | 'defender' | 'sniper';

export type CrosshairPreset = 'classic' | 'dot' | 'cyan';

export interface CareerStats {
  matchesPlayed: number;
  matchesWon: number;
  totalKills: number;
  totalHeadshots: number;
  bombsDefused: number;
  bombsPlanted: number;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortName: string;
  slot: WeaponSlot;
  price: number;
  damage: number;
  headshotMult: number;
  armorPenetration: number; // 0..1 (higher penetrates armor more)
  wallbangPower: number; // 0..1 (0 = cannot penetrate wooden crates)
  fireInterval: number; // seconds
  reloadTime: number; // seconds
  magSize: number;
  maxReserve: number;
  automatic: boolean;
  baseSpread: number; // radians
  moveSpread: number; // extra radians when moving
  recoilKick: number; // radians pitch kick per shot
  range: number;
  canZoom: boolean;
  pellets?: number;
  roleLabel: string;
}

export interface WeaponRuntimeState {
  id: WeaponId;
  mag: number;
  reserve: number;
}

export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  climbable?: boolean;
  blocksBullets?: boolean;
  penetrable?: boolean;
}

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface KillFeedEntry {
  id: number;
  killer: string;
  killerTeam: TeamSide;
  victim: string;
  victimTeam: TeamSide;
  weapon: string;
  headshot: boolean;
  wallbang?: boolean;
  timestamp: number;
}

export interface ScoreboardRow {
  id: string;
  name: string;
  team: TeamSide;
  isPlayer: boolean;
  alive: boolean;
  kills: number;
  deaths: number;
  hp: number;
  hasC4?: boolean;
}

export interface CrosshairTargetInfo {
  name: string;
  team: TeamSide;
  hp: number;
}

export interface ScreenWaypoint {
  id: string;
  label: string;
  kind: 'siteA' | 'siteB' | 'c4' | 'ally';
  xPct: number;
  yPct: number;
  distance: number;
}

export type BuyItemId = WeaponId | 'kevlar' | 'defusekit';

export interface HudSnapshot {
  state: GameState;
  mode: GameMode;
  difficulty: Difficulty;
  playerTeam: TeamSide;
  mapId: MapId;
  zoneName: string;
  hp: number;
  armor: number;
  hasDefuseKit: boolean;
  carryingC4: boolean;
  cash: number;
  round: number;
  maxRounds: number;
  ctScore: number;
  tScore: number;
  roundTimeRemaining: number;
  roundBanner: string | null;
  roundSubBanner: string | null;
  comboBanner: string | null;
  spectatingName: string | null;
  activeSlot: WeaponSlot;
  activeWeapon: WeaponRuntimeState;
  loadout: Partial<Record<WeaponSlot, WeaponRuntimeState>>;
  isReloading: boolean;
  reloadProgress: number;
  isZoomed: boolean;
  spreadFactor: number;
  crosshairPreset: CrosshairPreset;
  hitMarker: 'none' | 'body' | 'head';
  damageFlash: number;
  damageIndicatorAngle: number | null;
  flashAlpha: number;
  inSmoke: boolean;
  inFire: boolean;
  crosshairTarget: CrosshairTargetInfo | null;
  nearbyPickupLabel: string | null;
  waypoints: ScreenWaypoint[];
  kills: number;
  deaths: number;
  headshots: number;
  shotsFired: number;
  shotsHit: number;
  damageGiven: number;
  damageTaken: number;
  enemiesAlive: number;
  enemiesTotal: number;
  alliesAlive: number;
  killFeed: KillFeedEntry[];
  scoreboardOpen: boolean;
  scoreboardRows: ScoreboardRow[];
  radioMenuOpen: boolean;
  activeOrder: SquadOrder;
  radioLog: string | null;
  pointerLocked: boolean;
  muted: boolean;
  buyMenuOpen: boolean;
  matchWinner: 'ct' | 't' | null;
  bombPlanted: boolean;
  bombDropped: boolean;
  bombCarrierAlive: boolean;
  plantedSite: BombSiteId | null;
  bombTimer: number;
  defuseProgress: number;
  plantProgress: number;
  nearBomb: boolean;
  inPlantSite: BombSiteId | null;
}

export interface BuyCatalogItem {
  id: BuyItemId;
  label: string;
  category: 'Pistols' | 'SMGs' | 'Shotguns' | 'Rifles' | 'Heavy' | 'Sniper' | 'Gear';
  price: number;
  hotkey: string;
  description: string;
}
