import type {
  AABB,
  BuyCatalogItem,
  BuyItemId,
  CareerStats,
  Difficulty,
  GameMode,
  MapId,
  MapZone,
  TeamSide,
  Vec3Like,
  WeaponId,
  WeaponRuntimeState,
  WeaponSlot,
  WeaponSpec,
} from './types';

export const MAP_LIST: Array<{ id: MapId; label: string; subtitle: string }> = [
  { id: 'de_dust', label: 'DE_DUST', subtitle: 'Sandstone Citadel' },
  { id: 'de_fortress', label: 'DE_FORTRESS', subtitle: 'Steel Foundry' },
  { id: 'de_aztec', label: 'DE_AZTEC', subtitle: 'Stone Temple' },
  { id: 'de_inferno', label: 'DE_INFERNO', subtitle: 'Tuscan Courtyard' },
];

export const DIFFICULTY_TUNING: Record<
  Difficulty,
  { label: string; reactionMult: number; accuracyMult: number; damageMult: number }
> = {
  recruit: { label: 'Recruit', reactionMult: 1.35, accuracyMult: 0.72, damageMult: 0.8 },
  veteran: { label: 'Veteran', reactionMult: 1.0, accuracyMult: 1.0, damageMult: 1.0 },
  elite: { label: 'Elite', reactionMult: 0.72, accuracyMult: 1.28, damageMult: 1.2 },
};

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  usp: {
    id: 'usp',
    name: 'KM .45 Tactical (USP)',
    shortName: 'USP .45',
    slot: 2,
    price: 500,
    damage: 34,
    headshotMult: 3.4,
    armorPenetration: 0.55,
    wallbangPower: 0.25,
    fireInterval: 0.17,
    reloadTime: 1.5,
    magSize: 12,
    maxReserve: 100,
    automatic: false,
    baseSpread: 0.003,
    moveSpread: 0.018,
    recoilKick: 0.018,
    range: 120,
    canZoom: false,
    roleLabel: 'Suppressed precision sidearm',
  },
  deagle: {
    id: 'deagle',
    name: 'Night Hawk .50C',
    shortName: 'DEAGLE',
    slot: 2,
    price: 650,
    damage: 52,
    headshotMult: 3.6,
    armorPenetration: 0.88,
    wallbangPower: 0.55,
    fireInterval: 0.28,
    reloadTime: 1.6,
    magSize: 7,
    maxReserve: 35,
    automatic: false,
    baseSpread: 0.005,
    moveSpread: 0.03,
    recoilKick: 0.042,
    range: 140,
    canZoom: false,
    roleLabel: 'Heavy .50 cal sidearm',
  },
  mp5: {
    id: 'mp5',
    name: 'K&M Sub-Machine Gun (MP5)',
    shortName: 'MP5 NAVY',
    slot: 1,
    price: 1500,
    damage: 25,
    headshotMult: 3.4,
    armorPenetration: 0.52,
    wallbangPower: 0.2,
    fireInterval: 0.075,
    reloadTime: 1.8,
    magSize: 30,
    maxReserve: 120,
    automatic: true,
    baseSpread: 0.007,
    moveSpread: 0.018,
    recoilKick: 0.014,
    range: 130,
    canZoom: false,
    roleLabel: 'High-rate mobile SMG',
  },
  m3: {
    id: 'm3',
    name: 'Leone 12 Gauge Super (M3)',
    shortName: 'M3 SHOTGUN',
    slot: 1,
    price: 1700,
    damage: 19,
    headshotMult: 2.2,
    armorPenetration: 0.55,
    wallbangPower: 0,
    fireInterval: 0.82,
    reloadTime: 2.2,
    magSize: 8,
    maxReserve: 32,
    automatic: false,
    baseSpread: 0.055,
    moveSpread: 0.02,
    recoilKick: 0.055,
    range: 48,
    canZoom: false,
    pellets: 8,
    roleLabel: '8-pellet close-quarters pump',
  },
  famas: {
    id: 'famas',
    name: 'Clarion 5.56 (FAMAS)',
    shortName: 'FAMAS',
    slot: 1,
    price: 2250,
    damage: 30,
    headshotMult: 3.7,
    armorPenetration: 0.7,
    wallbangPower: 0.5,
    fireInterval: 0.082,
    reloadTime: 2.0,
    magSize: 25,
    maxReserve: 90,
    automatic: true,
    baseSpread: 0.005,
    moveSpread: 0.032,
    recoilKick: 0.019,
    range: 175,
    canZoom: false,
    roleLabel: 'Rapid-fire bullpup rifle',
  },
  ak47: {
    id: 'ak47',
    name: 'CV-47 Kalashnikov',
    shortName: 'AK-47',
    slot: 1,
    price: 2500,
    damage: 36,
    headshotMult: 4.0,
    armorPenetration: 0.775,
    wallbangPower: 0.65,
    fireInterval: 0.1,
    reloadTime: 2.1,
    magSize: 30,
    maxReserve: 90,
    automatic: true,
    baseSpread: 0.006,
    moveSpread: 0.045,
    recoilKick: 0.028,
    range: 180,
    canZoom: false,
    roleLabel: 'High-impact automatic rifle',
  },
  m4a1: {
    id: 'm4a1',
    name: 'M4A1 Tactical Carbine',
    shortName: 'M4A1',
    slot: 1,
    price: 3100,
    damage: 32,
    headshotMult: 3.8,
    armorPenetration: 0.7,
    wallbangPower: 0.55,
    fireInterval: 0.09,
    reloadTime: 1.9,
    magSize: 30,
    maxReserve: 90,
    automatic: true,
    baseSpread: 0.004,
    moveSpread: 0.035,
    recoilKick: 0.02,
    range: 180,
    canZoom: false,
    roleLabel: 'Accurate suppressed carbine',
  },
  aug: {
    id: 'aug',
    name: 'Bullpup Scope Rifle (AUG)',
    shortName: 'AUG',
    slot: 1,
    price: 3300,
    damage: 33,
    headshotMult: 3.85,
    armorPenetration: 0.82,
    wallbangPower: 0.6,
    fireInterval: 0.088,
    reloadTime: 2.15,
    magSize: 30,
    maxReserve: 90,
    automatic: true,
    baseSpread: 0.0032,
    moveSpread: 0.03,
    recoilKick: 0.018,
    range: 195,
    canZoom: true,
    roleLabel: 'Scoped tactical bullpup rifle',
  },
  m249: {
    id: 'm249',
    name: 'ES M249 Para LMG',
    shortName: 'M249 SAW',
    slot: 1,
    price: 5750,
    damage: 34,
    headshotMult: 3.5,
    armorPenetration: 0.8,
    wallbangPower: 0.72,
    fireInterval: 0.08,
    reloadTime: 3.1,
    magSize: 100,
    maxReserve: 200,
    automatic: true,
    baseSpread: 0.0075,
    moveSpread: 0.055,
    recoilKick: 0.024,
    range: 185,
    canZoom: false,
    roleLabel: '100-round belt-fed squad machine gun',
  },
  awp: {
    id: 'awp',
    name: 'Magnum Sniper Rifle',
    shortName: 'AWP',
    slot: 1,
    price: 4750,
    damage: 115,
    headshotMult: 3.8,
    armorPenetration: 0.975,
    wallbangPower: 0.78,
    fireInterval: 1.4,
    reloadTime: 2.7,
    magSize: 10,
    maxReserve: 30,
    automatic: false,
    baseSpread: 0.0006,
    moveSpread: 0.08,
    recoilKick: 0.055,
    range: 250,
    canZoom: true,
    roleLabel: 'One-shot scoped bolt-action',
  },
  knife: {
    id: 'knife',
    name: 'Tactical Combat Knife',
    shortName: 'KNIFE',
    slot: 3,
    price: 0,
    damage: 55,
    headshotMult: 1.6,
    armorPenetration: 0.85,
    wallbangPower: 0,
    fireInterval: 0.42,
    reloadTime: 0,
    magSize: 1,
    maxReserve: 0,
    automatic: false,
    baseSpread: 0,
    moveSpread: 0,
    recoilKick: 0.01,
    range: 2.7,
    canZoom: false,
    roleLabel: 'Silent blade · RMB heavy slash',
  },
  hegrenade: {
    id: 'hegrenade',
    name: 'HE Fragmentation Grenade',
    shortName: 'HE GRENADE',
    slot: 4,
    price: 300,
    damage: 98,
    headshotMult: 1.0,
    armorPenetration: 0.65,
    wallbangPower: 0,
    fireInterval: 0.8,
    reloadTime: 0,
    magSize: 1,
    maxReserve: 0,
    automatic: false,
    baseSpread: 0,
    moveSpread: 0,
    recoilKick: 0.015,
    range: 32,
    canZoom: false,
    roleLabel: 'Explosive blast radius 8m',
  },
  flashbang: {
    id: 'flashbang',
    name: 'M84 Tactical Flashbang',
    shortName: 'FLASHBANG',
    slot: 5,
    price: 200,
    damage: 0,
    headshotMult: 1.0,
    armorPenetration: 0,
    wallbangPower: 0,
    fireInterval: 0.75,
    reloadTime: 0,
    magSize: 1,
    maxReserve: 0,
    automatic: false,
    baseSpread: 0,
    moveSpread: 0,
    recoilKick: 0.01,
    range: 34,
    canZoom: false,
    roleLabel: 'Blinds nearby hostiles for 3.5s',
  },
  smokegrenade: {
    id: 'smokegrenade',
    name: 'M18 Smoke Grenade',
    shortName: 'SMOKE',
    slot: 6,
    price: 300,
    damage: 0,
    headshotMult: 1.0,
    armorPenetration: 0,
    wallbangPower: 0,
    fireInterval: 0.75,
    reloadTime: 0,
    magSize: 1,
    maxReserve: 0,
    automatic: false,
    baseSpread: 0,
    moveSpread: 0,
    recoilKick: 0.01,
    range: 34,
    canZoom: false,
    roleLabel: '3D tactical smoke blocks bot LOS',
  },
  molotov: {
    id: 'molotov',
    name: 'Incendiary Molotov',
    shortName: 'MOLOTOV',
    slot: 7,
    price: 400,
    damage: 22,
    headshotMult: 1.0,
    armorPenetration: 0.85,
    wallbangPower: 0,
    fireInterval: 0.8,
    reloadTime: 0,
    magSize: 1,
    maxReserve: 0,
    automatic: false,
    baseSpread: 0,
    moveSpread: 0,
    recoilKick: 0.012,
    range: 30,
    canZoom: false,
    roleLabel: '6.5s 3D burning fire zone denies chokepoints',
  },
};

export const BUY_CATALOG: BuyCatalogItem[] = [
  {
    id: 'usp',
    label: 'KM .45 Tactical (USP)',
    category: 'Pistols',
    price: 500,
    hotkey: '1',
    description: 'Suppressed 12-round accuracy pistol',
  },
  {
    id: 'deagle',
    label: 'Night Hawk .50C (Deagle)',
    category: 'Pistols',
    price: 650,
    hotkey: '2',
    description: 'High-caliber 7-round sidearm',
  },
  {
    id: 'mp5',
    label: 'K&M MP5 Navy SMG',
    category: 'SMGs',
    price: 1500,
    hotkey: '3',
    description: '800 RPM agile run-and-gun SMG',
  },
  {
    id: 'm3',
    label: 'Leone M3 Super 90',
    category: 'Shotguns',
    price: 1700,
    hotkey: '4',
    description: '8-pellet 12-gauge pump shotgun',
  },
  {
    id: 'famas',
    label: 'Clarion 5.56 (FAMAS)',
    category: 'Rifles',
    price: 2250,
    hotkey: '5',
    description: 'Fast-handling bullpup assault rifle',
  },
  {
    id: 'ak47',
    label: 'CV-47 Kalashnikov (AK-47)',
    category: 'Rifles',
    price: 2500,
    hotkey: '6',
    description: 'Lethal 7.62mm automatic rifle',
  },
  {
    id: 'm4a1',
    label: 'M4A1 Tactical Carbine',
    category: 'Rifles',
    price: 3100,
    hotkey: '7',
    description: 'Low-recoil suppressed carbine',
  },
  {
    id: 'aug',
    label: 'Bullpup Scope Rifle (AUG)',
    category: 'Rifles',
    price: 3300,
    hotkey: 'U',
    description: 'Scoped 5.56 bullpup · high armor penetration',
  },
  {
    id: 'm249',
    label: 'ES M249 Para LMG',
    category: 'Heavy',
    price: 5750,
    hotkey: 'L',
    description: '100-round belt-fed squad suppression LMG',
  },
  {
    id: 'awp',
    label: 'Magnum Sniper (AWP)',
    category: 'Sniper',
    price: 4750,
    hotkey: '8',
    description: '2.5x scope · 1-shot torso kill',
  },
  {
    id: 'kevlar',
    label: 'Kevlar Vest + Helmet',
    category: 'Gear',
    price: 1000,
    hotkey: '9',
    description: 'Restores 100 tactical armor',
  },
  {
    id: 'hegrenade',
    label: 'HE Fragmentation Grenade',
    category: 'Gear',
    price: 300,
    hotkey: '0',
    description: 'Area-denial fragmentation blast',
  },
  {
    id: 'flashbang',
    label: 'M84 Tactical Flashbang',
    category: 'Gear',
    price: 200,
    hotkey: '-',
    description: 'Stuns & blinds enemies in 14m radius',
  },
  {
    id: 'defusekit',
    label: 'C4 Defuse Kit',
    category: 'Gear',
    price: 400,
    hotkey: '=',
    description: 'Halves CT C4 defusal time (1.6s)',
  },
  {
    id: 'smokegrenade',
    label: 'M18 Smoke Grenade',
    category: 'Gear',
    price: 300,
    hotkey: 'X',
    description: '9.5s 3D smoke cloud blocks enemy sightlines',
  },
  {
    id: 'molotov',
    label: 'Incendiary Molotov',
    category: 'Gear',
    price: 400,
    hotkey: 'C',
    description: '6.5s burning 3D fire pool denies sites & chokes',
  },
];

export function createInitialLoadout(team: TeamSide = 'ct'): Partial<Record<WeaponSlot, WeaponRuntimeState>> {
  if (team === 't') {
    return {
      1: { id: 'ak47', mag: WEAPONS.ak47.magSize, reserve: WEAPONS.ak47.maxReserve },
      2: { id: 'deagle', mag: WEAPONS.deagle.magSize, reserve: WEAPONS.deagle.maxReserve },
      3: { id: 'knife', mag: 1, reserve: 0 },
      4: { id: 'hegrenade', mag: 1, reserve: 0 },
      7: { id: 'molotov', mag: 1, reserve: 0 },
    };
  }
  return {
    1: { id: 'm4a1', mag: WEAPONS.m4a1.magSize, reserve: WEAPONS.m4a1.maxReserve },
    2: { id: 'deagle', mag: WEAPONS.deagle.magSize, reserve: WEAPONS.deagle.maxReserve },
    3: { id: 'knife', mag: 1, reserve: 0 },
    5: { id: 'flashbang', mag: 1, reserve: 0 },
    6: { id: 'smokegrenade', mag: 1, reserve: 0 },
  };
}

export function calculateDamage(params: {
  weaponId: WeaponId;
  isHeadshot: boolean;
  distance: number;
  targetArmor: number;
  wallbangMult?: number;
  isHeavySlash?: boolean;
  isBackstab?: boolean;
}): { hpDamage: number; armorDamage: number } {
  const spec = WEAPONS[params.weaponId];
  const falloff =
    params.weaponId === 'awp' || params.weaponId === 'knife'
      ? 1
      : Math.max(0.55, 1 - params.distance * 0.0022);
  let raw = spec.damage * falloff;
  if (params.weaponId === 'knife' && params.isHeavySlash) {
    raw = params.isBackstab ? 165 : 85;
  }
  if (params.isHeadshot) {
    raw *= spec.headshotMult;
  }
  if (params.wallbangMult !== undefined && params.wallbangMult < 1) {
    raw *= Math.max(0.15, params.wallbangMult);
  }

  if (params.targetArmor <= 0) {
    return { hpDamage: Math.round(raw), armorDamage: 0 };
  }

  const absorbed = raw * (1 - spec.armorPenetration);
  const armorDamage = Math.min(params.targetArmor, Math.round(absorbed * 0.65));
  const hpDamage = Math.max(1, Math.round(raw - absorbed * 0.8));
  return { hpDamage, armorDamage };
}

export function calculateExplosionSplashDamage(params: {
  distance: number;
  radius: number;
  maxDamage: number;
  targetArmor: number;
}): { hpDamage: number; armorDamage: number } {
  if (params.distance >= params.radius || params.radius <= 0) {
    return { hpDamage: 0, armorDamage: 0 };
  }
  const ratio = Math.max(0, 1 - params.distance / params.radius);
  const raw = params.maxDamage * ratio;
  if (params.targetArmor <= 0) {
    return { hpDamage: Math.round(raw), armorDamage: 0 };
  }
  const armorDamage = Math.min(params.targetArmor, Math.round(raw * 0.35));
  const hpDamage = Math.max(1, Math.round(raw * 0.72));
  return { hpDamage, armorDamage };
}

export interface PlayerPhysicsState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
}

export function resolveCylinderVsAABBs(
  pos: Vec3Like,
  radius: number,
  height: number,
  stepHeight: number,
  colliders: readonly AABB[],
): { x: number; y: number; z: number; groundY: number; hitCeiling: boolean } {
  let x = pos.x;
  let y = pos.y;
  let z = pos.z;
  let groundY = 0;
  let hitCeiling = false;

  // First pass: determine ground support under cylinder footprint
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (
      x + radius > c.minX &&
      x - radius < c.maxX &&
      z + radius > c.minZ &&
      z - radius < c.maxZ
    ) {
      if (c.maxY <= y + stepHeight && c.maxY > groundY) {
        groundY = c.maxY;
      }
    }
  }

  if (y < groundY) {
    y = groundY;
  }

  // Second pass: push out horizontally from overlapping solid AABBs
  for (let iter = 0; iter < 2; iter++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (y + height <= c.minY + 0.02 || y >= c.maxY - 0.02) {
        continue;
      }
      if (c.maxY - y <= stepHeight) {
        if (
          x + radius > c.minX &&
          x - radius < c.maxX &&
          z + radius > c.minZ &&
          z - radius < c.maxZ
        ) {
          y = c.maxY;
          if (c.maxY > groundY) groundY = c.maxY;
        }
        continue;
      }

      const closestX = Math.max(c.minX, Math.min(x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (y + height - c.minY < 0.35 && y < c.minY) {
          y = c.minY - height;
          hitCeiling = true;
          continue;
        }

        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        } else {
          const penLeft = Math.abs(x - c.minX);
          const penRight = Math.abs(c.maxX - x);
          const penFront = Math.abs(z - c.minZ);
          const penBack = Math.abs(c.maxZ - z);
          const minPen = Math.min(penLeft, penRight, penFront, penBack);
          if (minPen === penLeft) x = c.minX - radius;
          else if (minPen === penRight) x = c.maxX + radius;
          else if (minPen === penFront) z = c.minZ - radius;
          else z = c.maxZ + radius;
        }
      }
    }
  }

  return { x, y, z, groundY, hitCeiling };
}

export interface RayHitResult {
  distance: number;
  point: Vec3Like;
  normal: Vec3Like;
  colliderId: string;
}

export function rayIntersectsAABB(
  origin: Vec3Like,
  dir: Vec3Like,
  box: AABB,
  maxDist: number,
): RayHitResult | null {
  let tmin = 0;
  let tmax = maxDist;
  let hitNormalX = 0;
  let hitNormalY = 0;
  let hitNormalZ = 0;

  const axes: Array<[number, number, number, number, 'x' | 'y' | 'z']> = [
    [origin.x, dir.x, box.minX, box.maxX, 'x'],
    [origin.y, dir.y, box.minY, box.maxY, 'y'],
    [origin.z, dir.z, box.minZ, box.maxZ, 'z'],
  ];

  for (let i = 0; i < 3; i++) {
    const [o, d, minB, maxB, axis] = axes[i];
    if (Math.abs(d) < 1e-8) {
      if (o < minB || o > maxB) return null;
    } else {
      const invD = 1 / d;
      let t1 = (minB - o) * invD;
      let t2 = (maxB - o) * invD;
      let sign = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        sign = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        hitNormalX = axis === 'x' ? sign : 0;
        hitNormalY = axis === 'y' ? sign : 0;
        hitNormalZ = axis === 'z' ? sign : 0;
      }
      if (t2 < tmax) {
        tmax = t2;
      }
      if (tmin > tmax) return null;
    }
  }

  if (tmin < 0 || tmin > maxDist) return null;

  return {
    distance: tmin,
    point: {
      x: origin.x + dir.x * tmin,
      y: origin.y + dir.y * tmin,
      z: origin.z + dir.z * tmin,
    },
    normal: { x: hitNormalX, y: hitNormalY, z: hitNormalZ },
    colliderId: box.id,
  };
}

export function canPurchaseItem(
  itemId: BuyItemId,
  cash: number,
  currentArmor: number,
  loadout: Partial<Record<WeaponSlot, WeaponRuntimeState>>,
  hasDefuseKit = false,
  playerTeam: TeamSide = 'ct',
): { allowed: boolean; reason?: string; price: number } {
  const catalogEntry = BUY_CATALOG.find((c) => c.id === itemId);
  if (!catalogEntry) {
    return { allowed: false, reason: 'Unknown item', price: 0 };
  }
  if (itemId === 'defusekit' && playerTeam !== 'ct') {
    return { allowed: false, reason: 'CT Operators only', price: catalogEntry.price };
  }
  if (cash < catalogEntry.price) {
    return { allowed: false, reason: 'Insufficient funds', price: catalogEntry.price };
  }
  if (itemId === 'kevlar') {
    if (currentArmor >= 100) {
      return { allowed: false, reason: 'Armor already full', price: catalogEntry.price };
    }
    return { allowed: true, price: catalogEntry.price };
  }
  if (itemId === 'defusekit') {
    if (hasDefuseKit) {
      return { allowed: false, reason: 'Defuse Kit already equipped', price: catalogEntry.price };
    }
    return { allowed: true, price: catalogEntry.price };
  }
  if (itemId === 'hegrenade' && loadout[4]?.id === 'hegrenade' && loadout[4].mag >= 1) {
    return { allowed: false, reason: 'Already carrying HE Grenade', price: catalogEntry.price };
  }
  if (itemId === 'flashbang' && loadout[5]?.id === 'flashbang' && loadout[5].mag >= 1) {
    return { allowed: false, reason: 'Already carrying Flashbang', price: catalogEntry.price };
  }
  if (itemId === 'smokegrenade' && loadout[6]?.id === 'smokegrenade' && loadout[6].mag >= 1) {
    return { allowed: false, reason: 'Already carrying Smoke Grenade', price: catalogEntry.price };
  }
  if (itemId === 'molotov' && loadout[7]?.id === 'molotov' && loadout[7].mag >= 1) {
    return { allowed: false, reason: 'Already carrying Molotov', price: catalogEntry.price };
  }
  const existingSlot = WEAPONS[itemId].slot;
  const existing = loadout[existingSlot];
  if (
    existing &&
    existing.id === itemId &&
    existing.mag === WEAPONS[itemId].magSize &&
    existing.reserve === WEAPONS[itemId].maxReserve
  ) {
    return { allowed: false, reason: 'Already equipped with full ammo', price: catalogEntry.price };
  }
  return { allowed: true, price: catalogEntry.price };
}

export function applyPurchase(params: {
  itemId: BuyItemId;
  cash: number;
  armor: number;
  loadout: Partial<Record<WeaponSlot, WeaponRuntimeState>>;
  hasDefuseKit?: boolean;
  playerTeam?: TeamSide;
}): {
  purchased: boolean;
  cash: number;
  armor: number;
  hasDefuseKit: boolean;
  loadout: Partial<Record<WeaponSlot, WeaponRuntimeState>>;
  equippedSlot?: WeaponSlot;
} {
  const hasKit = params.hasDefuseKit ?? false;
  const team = params.playerTeam ?? 'ct';
  const check = canPurchaseItem(params.itemId, params.cash, params.armor, params.loadout, hasKit, team);
  if (!check.allowed) {
    return {
      purchased: false,
      cash: params.cash,
      armor: params.armor,
      hasDefuseKit: hasKit,
      loadout: params.loadout,
    };
  }

  const nextLoadout: Partial<Record<WeaponSlot, WeaponRuntimeState>> = { ...params.loadout };
  let nextArmor = params.armor;
  let nextKit = hasKit;
  let equippedSlot: WeaponSlot | undefined;

  if (params.itemId === 'kevlar') {
    nextArmor = 100;
  } else if (params.itemId === 'defusekit') {
    nextKit = true;
  } else {
    const spec = WEAPONS[params.itemId];
    nextLoadout[spec.slot] = {
      id: spec.id,
      mag: spec.magSize,
      reserve: spec.maxReserve,
    };
    equippedSlot = spec.slot;
  }

  return {
    purchased: true,
    cash: params.cash - check.price,
    armor: nextArmor,
    hasDefuseKit: nextKit,
    loadout: nextLoadout,
    equippedSlot,
  };
}

export function evaluateRoundOutcome(params: {
  mode: GameMode;
  playerTeam?: TeamSide;
  playerHp: number;
  alliesAlive?: number;
  enemiesAlive: number;
  roundTimeRemaining: number;
  ctScore: number;
  tScore: number;
  maxRounds: number;
  bombPlanted?: boolean;
  bombDefused?: boolean;
  bombDetonated?: boolean;
}): {
  roundEnded: boolean;
  roundWinner: 'ct' | 't' | null;
  matchEnded: boolean;
  matchWinner: 'ct' | 't' | null;
} {
  const roundsToWin = Math.ceil(params.maxRounds / 2);
  const team = params.playerTeam ?? 'ct';
  const allies = params.alliesAlive ?? 0;

  if (params.mode === 'survival' && params.playerHp <= 0) {
    const winner: TeamSide = team === 'ct' ? 't' : 'ct';
    return {
      roundEnded: true,
      roundWinner: winner,
      matchEnded: true,
      matchWinner: winner,
    };
  }

  if (params.bombDetonated) {
    const nextT = params.tScore + 1;
    const matchEnded = params.mode === 'survival' || nextT >= roundsToWin;
    return {
      roundEnded: true,
      roundWinner: 't',
      matchEnded,
      matchWinner: matchEnded ? 't' : null,
    };
  }

  if (params.bombDefused) {
    const nextCt = params.ctScore + 1;
    const matchEnded = params.mode === 'match' && nextCt >= roundsToWin;
    return {
      roundEnded: true,
      roundWinner: 'ct',
      matchEnded,
      matchWinner: matchEnded ? 'ct' : null,
    };
  }

  const ctAlive = team === 'ct' ? (params.playerHp > 0 ? 1 : 0) + allies : params.enemiesAlive;
  const tAlive = team === 't' ? (params.playerHp > 0 ? 1 : 0) + allies : params.enemiesAlive;

  if (tAlive <= 0 && !params.bombPlanted) {
    const nextCt = params.ctScore + 1;
    const matchEnded = params.mode === 'match' && nextCt >= roundsToWin;
    return {
      roundEnded: true,
      roundWinner: 'ct',
      matchEnded,
      matchWinner: matchEnded ? 'ct' : null,
    };
  }

  if (ctAlive <= 0) {
    const nextT = params.tScore + 1;
    const matchEnded = params.mode === 'survival' || nextT >= roundsToWin;
    return {
      roundEnded: true,
      roundWinner: 't',
      matchEnded,
      matchWinner: matchEnded ? 't' : null,
    };
  }

  if (!params.bombPlanted && params.roundTimeRemaining <= 0) {
    const nextT = params.tScore + 1;
    const matchEnded = params.mode === 'match' && nextT >= roundsToWin;
    return {
      roundEnded: true,
      roundWinner: 't',
      matchEnded,
      matchWinner: matchEnded ? 't' : null,
    };
  }

  return {
    roundEnded: false,
    roundWinner: null,
    matchEnded: false,
    matchWinner: null,
  };
}

export function getZoneName(x: number, z: number, zones: readonly MapZone[]): string {
  for (let i = 0; i < zones.length; i++) {
    const zone = zones[i];
    if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
      return zone.name;
    }
  }
  return 'COURTYARD';
}

export function calculateFlashIntensity(params: {
  flashPos: Vec3Like;
  viewerPos: Vec3Like;
  viewerYaw: number;
  wallBlocked: boolean;
}): number {
  if (params.wallBlocked) return 0;
  const dx = params.flashPos.x - params.viewerPos.x;
  const dy = params.flashPos.y - params.viewerPos.y;
  const dz = params.flashPos.z - params.viewerPos.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist > 15) return 0;
  const distFactor = 1 - dist / 15;
  if (dist < 0.1) return 1;
  const fx = -Math.sin(params.viewerYaw);
  const fz = -Math.cos(params.viewerYaw);
  const lenXZ = Math.hypot(dx, dz) || 1;
  const dot = (dx / lenXZ) * fx + (dz / lenXZ) * fz;
  const facingFactor = dot > 0.2 ? 1.0 : dot > -0.3 ? 0.55 : 0.25;
  return Math.min(1, Math.max(0, distFactor * facingFactor * 1.15));
}

export function calculateDamageDirectionAngle(
  playerX: number,
  playerZ: number,
  playerYaw: number,
  attackerX: number,
  attackerZ: number,
): number {
  const dx = attackerX - playerX;
  const dz = attackerZ - playerZ;
  const fx = -Math.sin(playerYaw);
  const fz = -Math.cos(playerYaw);
  const rx = Math.cos(playerYaw);
  const rz = -Math.sin(playerYaw);
  const forwardDot = dx * fx + dz * fz;
  const rightDot = dx * rx + dz * rz;
  const rad = Math.atan2(rightDot, forwardDot);
  return ((rad * 180) / Math.PI + 360) % 360;
}

export function projectNdcToScreenWaypoint(
  ndcX: number,
  ndcY: number,
  ndcZ: number,
): { visible: boolean; xPct: number; yPct: number } {
  // Reject markers behind camera or outside clip depth [-1, 1]
  if (!Number.isFinite(ndcX) || !Number.isFinite(ndcY) || ndcZ < -1 || ndcZ > 1) {
    return { visible: false, xPct: 50, yPct: 50 };
  }
  const xPct = (ndcX * 0.5 + 0.5) * 100;
  const yPct = (-ndcY * 0.5 + 0.5) * 100;
  if (xPct < 6 || xPct > 94 || yPct < 8 || yPct > 86) {
    return { visible: false, xPct, yPct };
  }
  return { visible: true, xPct, yPct };
}

export function getKillStreakLabel(streak: number, isHeadshot: boolean): string | null {
  if (streak >= 5) return 'ACE!';
  if (streak === 4) return 'QUAD KILL!';
  if (streak === 3) return 'TRIPLE KILL!';
  if (streak === 2) return 'DOUBLE KILL!';
  if (isHeadshot) return 'HEADSHOT!';
  return null;
}

export function rayIntersectsSphere(
  origin: Vec3Like,
  dir: Vec3Like,
  center: Vec3Like,
  radius: number,
  maxDist: number,
): boolean {
  const ocX = origin.x - center.x;
  const ocY = origin.y - center.y;
  const ocZ = origin.z - center.z;
  const b = ocX * dir.x + ocY * dir.y + ocZ * dir.z;
  const c = ocX * ocX + ocY * ocY + ocZ * ocZ - radius * radius;
  if (c <= 0) return true;
  const disc = b * b - c;
  if (disc < 0) return false;
  const t = -b - Math.sqrt(disc);
  return t >= 0 && t <= maxDist;
}

export function isBackstabAngle(
  attackerPos: Vec3Like,
  targetPos: Vec3Like,
  targetYaw: number,
): boolean {
  const fwdX = Math.sin(targetYaw);
  const fwdZ = Math.cos(targetYaw);
  const dx = targetPos.x - attackerPos.x;
  const dz = targetPos.z - attackerPos.z;
  const len = Math.hypot(dx, dz) || 1;
  const dot = (dx / len) * fwdX + (dz / len) * fwdZ;
  return dot > 0.35;
}

export function selectRoundMvp(params: {
  playerTeam?: TeamSide;
  playerKills: number;
  playerDamage: number;
  bombDefusedByPlayer: boolean;
  bombPlantedByPlayer?: boolean;
  bots: Array<{ name: string; team: 'ct' | 't'; kills: number }>;
  winner: 'ct' | 't';
}): { name: string; reason: string } {
  const pTeam = params.playerTeam ?? 'ct';
  if (params.winner === 'ct' && pTeam === 'ct' && params.bombDefusedByPlayer) {
    return { name: 'You', reason: 'C4 Defusal' };
  }
  if (params.winner === 't' && pTeam === 't' && params.bombPlantedByPlayer) {
    return { name: 'You', reason: 'C4 Detonation' };
  }
  if (params.winner === pTeam && params.playerKills >= 2) {
    return { name: 'You', reason: `${params.playerKills} Eliminations` };
  }
  const winBots = params.bots
    .filter((b) => b.team === params.winner)
    .sort((a, b) => b.kills - a.kills);
  if (params.winner === pTeam && (params.playerKills >= 1 || params.playerDamage >= 90)) {
    const topBotKills = winBots[0]?.kills ?? 0;
    if (params.playerKills >= topBotKills) {
      return {
        name: 'You',
        reason:
          params.playerKills > 0
            ? `${params.playerKills} Elimination${params.playerKills > 1 ? 's' : ''}`
            : `${Math.round(params.playerDamage)} DMG`,
      };
    }
  }
  const bestBot = winBots[0];
  if (bestBot && bestBot.kills > 0) {
    return { name: bestBot.name, reason: `${bestBot.kills} Eliminations` };
  }
  return {
    name: params.winner === pTeam ? 'You' : params.winner === 'ct' ? 'Counter-Terrorist Squad' : 'Terrorist Squad',
    reason: params.winner === pTeam ? 'Round Victory' : 'Site Secured',
  };
}

export const CAREER_STORAGE_KEY = 'strike16_career_v1';

export const DEFAULT_CAREER_STATS: CareerStats = {
  matchesPlayed: 0,
  matchesWon: 0,
  totalKills: 0,
  totalHeadshots: 0,
  bombsDefused: 0,
  bombsPlanted: 0,
};

export function loadCareerStats(): CareerStats {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_CAREER_STATS };
  }
  try {
    const raw = window.localStorage.getItem(CAREER_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CAREER_STATS };
    const parsed = JSON.parse(raw) as Partial<CareerStats>;
    return {
      matchesPlayed: Number(parsed.matchesPlayed) || 0,
      matchesWon: Number(parsed.matchesWon) || 0,
      totalKills: Number(parsed.totalKills) || 0,
      totalHeadshots: Number(parsed.totalHeadshots) || 0,
      bombsDefused: Number(parsed.bombsDefused) || 0,
      bombsPlanted: Number(parsed.bombsPlanted) || 0,
    };
  } catch {
    return { ...DEFAULT_CAREER_STATS };
  }
}

export function saveCareerStats(stats: CareerStats): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}
