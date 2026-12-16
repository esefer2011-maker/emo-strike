import * as THREE from 'three';

export interface MaterialPalette {
  // Sandstone Biome (de_dust)
  sandstoneLight: THREE.MeshStandardMaterial;
  sandstoneMid: THREE.MeshStandardMaterial;
  sandstoneDark: THREE.MeshStandardMaterial;
  sandstoneTrim: THREE.MeshStandardMaterial;
  floorSandA: THREE.MeshStandardMaterial;
  floorSandB: THREE.MeshStandardMaterial;
  canyonRock: THREE.MeshStandardMaterial;

  // Industrial Fortress Biome (de_fortress)
  concreteLight: THREE.MeshStandardMaterial;
  concreteMid: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  concreteTrim: THREE.MeshStandardMaterial;
  floorStoneA: THREE.MeshStandardMaterial;
  floorStoneB: THREE.MeshStandardMaterial;
  curbStone: THREE.MeshStandardMaterial;
  containerBlue: THREE.MeshStandardMaterial;
  containerRed: THREE.MeshStandardMaterial;
  hazardAmber: THREE.MeshStandardMaterial;
  steelGirder: THREE.MeshStandardMaterial;
  quarryRock: THREE.MeshStandardMaterial;

  // Ancient Temple Biome (de_aztec)
  aztecLight: THREE.MeshStandardMaterial;
  aztecMid: THREE.MeshStandardMaterial;
  aztecDark: THREE.MeshStandardMaterial;
  aztecMossTrim: THREE.MeshStandardMaterial;
  floorAztecA: THREE.MeshStandardMaterial;
  floorAztecB: THREE.MeshStandardMaterial;
  waterBasin: THREE.MeshPhysicalMaterial;
  goldAccent: THREE.MeshStandardMaterial;

  // Tuscan Courtyard Biome (de_inferno)
  tuscanLight: THREE.MeshStandardMaterial;
  tuscanMid: THREE.MeshStandardMaterial;
  tuscanDark: THREE.MeshStandardMaterial;
  tuscanTrim: THREE.MeshStandardMaterial;
  floorCobbleA: THREE.MeshStandardMaterial;
  floorCobbleB: THREE.MeshStandardMaterial;
  terracottaRoof: THREE.MeshStandardMaterial;
  cypressGreen: THREE.MeshStandardMaterial;

  // Props & Architecture Accents
  crateWood: THREE.MeshStandardMaterial;
  crateWoodDark: THREE.MeshStandardMaterial;
  crateMetalStrap: THREE.MeshStandardMaterial;
  steelDrum: THREE.MeshStandardMaterial;
  steelDrumAccent: THREE.MeshStandardMaterial;
  sandbagCloth: THREE.MeshStandardMaterial;
  timberBeam: THREE.MeshStandardMaterial;
  awningTerracotta: THREE.MeshStandardMaterial;
  awningOlive: THREE.MeshStandardMaterial;
  siteAccentRed: THREE.MeshStandardMaterial;
  siteAccentBlue: THREE.MeshStandardMaterial;
  palmBark: THREE.MeshStandardMaterial;
  palmFrond: THREE.MeshStandardMaterial;

  // Weapons, First-Person Arms & FX
  gunmetalDark: THREE.MeshStandardMaterial;
  gunmetalSteel: THREE.MeshStandardMaterial;
  weaponWood: THREE.MeshStandardMaterial;
  weaponPolymer: THREE.MeshStandardMaterial;
  brassShell: THREE.MeshStandardMaterial;
  chromeBlade: THREE.MeshPhysicalMaterial;
  scopeLens: THREE.MeshPhysicalMaterial;
  reticleDot: THREE.MeshBasicMaterial;
  gloveFabric: THREE.MeshStandardMaterial;
  sleeveCamo: THREE.MeshStandardMaterial;
  skinTone: THREE.MeshStandardMaterial;
  muzzleEmissive: THREE.MeshBasicMaterial;
  tracerEmissive: THREE.MeshBasicMaterial;
  laserRed: THREE.MeshBasicMaterial;
  grenadeOlive: THREE.MeshStandardMaterial;
  c4Package: THREE.MeshStandardMaterial;
  c4LedRed: THREE.MeshBasicMaterial;
  apcOlive: THREE.MeshStandardMaterial;
  apcTrim: THREE.MeshStandardMaterial;
  tireRubber: THREE.MeshStandardMaterial;
  impactScorch: THREE.MeshStandardMaterial;
  smokePuff: THREE.MeshStandardMaterial;
  flashCanister: THREE.MeshStandardMaterial;
  beaconEmissive: THREE.MeshBasicMaterial;
  ctSuitNavy: THREE.MeshStandardMaterial;
  ctVestSlate: THREE.MeshStandardMaterial;
  ctVisorCyan: THREE.MeshStandardMaterial;
  smokeCanister: THREE.MeshStandardMaterial;
  smokeBandGreen: THREE.MeshStandardMaterial;
  volumetricSmoke: THREE.MeshStandardMaterial;
  skyCloud: THREE.MeshStandardMaterial;
  pickupGlow: THREE.MeshBasicMaterial;
  c4LedAmber: THREE.MeshBasicMaterial;
  radarDishMat: THREE.MeshStandardMaterial;
  barrelDangerBand: THREE.MeshStandardMaterial;
  molotovGlass: THREE.MeshPhysicalMaterial;
  molotovFuel: THREE.MeshStandardMaterial;
  ragCloth: THREE.MeshStandardMaterial;
  fireCoreEmissive: THREE.MeshBasicMaterial;
  fireOuterEmissive: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createMaterialPalette(): MaterialPalette {
  const all: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    all.push(m);
    return m;
  };

  // Pure 3D PBR materials — zero flat image/canvas textures, calibrated roughness & metalness
  return {
    // Sandstone Citadel (de_dust)
    sandstoneLight: reg(
      new THREE.MeshStandardMaterial({ color: 0xdec49b, roughness: 0.9, metalness: 0.02 }),
    ),
    sandstoneMid: reg(
      new THREE.MeshStandardMaterial({ color: 0xc2a173, roughness: 0.9, metalness: 0.03 }),
    ),
    sandstoneDark: reg(
      new THREE.MeshStandardMaterial({ color: 0x977a51, roughness: 0.94, metalness: 0.04 }),
    ),
    sandstoneTrim: reg(
      new THREE.MeshStandardMaterial({ color: 0x7a6140, roughness: 0.84, metalness: 0.05 }),
    ),
    floorSandA: reg(
      new THREE.MeshStandardMaterial({ color: 0xcbb28a, roughness: 0.9, metalness: 0.02 }),
    ),
    floorSandB: reg(
      new THREE.MeshStandardMaterial({ color: 0xb79b71, roughness: 0.92, metalness: 0.02 }),
    ),
    canyonRock: reg(
      new THREE.MeshStandardMaterial({ color: 0x9c7b55, roughness: 0.95, metalness: 0.02, flatShading: true }),
    ),

    // Industrial Steel Fortress (de_fortress)
    concreteLight: reg(
      new THREE.MeshStandardMaterial({ color: 0x8e969e, roughness: 0.86, metalness: 0.08 }),
    ),
    concreteMid: reg(
      new THREE.MeshStandardMaterial({ color: 0x6f7780, roughness: 0.88, metalness: 0.1 }),
    ),
    concreteDark: reg(
      new THREE.MeshStandardMaterial({ color: 0x4b525a, roughness: 0.9, metalness: 0.12 }),
    ),
    concreteTrim: reg(
      new THREE.MeshStandardMaterial({ color: 0x353b42, roughness: 0.65, metalness: 0.36 }),
    ),
    floorStoneA: reg(
      new THREE.MeshStandardMaterial({ color: 0x5c636b, roughness: 0.86, metalness: 0.08 }),
    ),
    floorStoneB: reg(
      new THREE.MeshStandardMaterial({ color: 0x434950, roughness: 0.9, metalness: 0.08 }),
    ),
    curbStone: reg(
      new THREE.MeshStandardMaterial({ color: 0x797e82, roughness: 0.82, metalness: 0.12 }),
    ),
    containerBlue: reg(
      new THREE.MeshStandardMaterial({ color: 0x2f5373, roughness: 0.52, metalness: 0.48 }),
    ),
    containerRed: reg(
      new THREE.MeshStandardMaterial({ color: 0x8f382d, roughness: 0.54, metalness: 0.46 }),
    ),
    hazardAmber: reg(
      new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.48, metalness: 0.32 }),
    ),
    steelGirder: reg(
      new THREE.MeshStandardMaterial({ color: 0x3b444d, roughness: 0.38, metalness: 0.82 }),
    ),
    quarryRock: reg(
      new THREE.MeshStandardMaterial({ color: 0x454b54, roughness: 0.94, metalness: 0.06, flatShading: true }),
    ),

    // Ancient Stone Temple (de_aztec)
    aztecLight: reg(
      new THREE.MeshStandardMaterial({ color: 0x858f7c, roughness: 0.88, metalness: 0.04 }),
    ),
    aztecMid: reg(
      new THREE.MeshStandardMaterial({ color: 0x626b5c, roughness: 0.9, metalness: 0.05 }),
    ),
    aztecDark: reg(
      new THREE.MeshStandardMaterial({ color: 0x3f473c, roughness: 0.93, metalness: 0.06 }),
    ),
    aztecMossTrim: reg(
      new THREE.MeshStandardMaterial({ color: 0x49693d, roughness: 0.86, metalness: 0.02 }),
    ),
    floorAztecA: reg(
      new THREE.MeshStandardMaterial({ color: 0x6a7362, roughness: 0.88, metalness: 0.04 }),
    ),
    floorAztecB: reg(
      new THREE.MeshStandardMaterial({ color: 0x4c5447, roughness: 0.92, metalness: 0.04 }),
    ),
    waterBasin: reg(
      new THREE.MeshPhysicalMaterial({ color: 0x255a69, roughness: 0.12, metalness: 0.15, clearcoat: 0.9 }),
    ),
    goldAccent: reg(
      new THREE.MeshStandardMaterial({ color: 0xc99c38, roughness: 0.3, metalness: 0.78 }),
    ),

    // Tuscan Courtyard Biome (de_inferno)
    tuscanLight: reg(
      new THREE.MeshStandardMaterial({ color: 0xe6d3b3, roughness: 0.88, metalness: 0.02 }),
    ),
    tuscanMid: reg(
      new THREE.MeshStandardMaterial({ color: 0xc99c72, roughness: 0.9, metalness: 0.02 }),
    ),
    tuscanDark: reg(
      new THREE.MeshStandardMaterial({ color: 0x8a5d42, roughness: 0.92, metalness: 0.03 }),
    ),
    tuscanTrim: reg(
      new THREE.MeshStandardMaterial({ color: 0x6b6057, roughness: 0.85, metalness: 0.06 }),
    ),
    floorCobbleA: reg(
      new THREE.MeshStandardMaterial({ color: 0x9b8c79, roughness: 0.88, metalness: 0.04 }),
    ),
    floorCobbleB: reg(
      new THREE.MeshStandardMaterial({ color: 0x7a6c5d, roughness: 0.92, metalness: 0.04 }),
    ),
    terracottaRoof: reg(
      new THREE.MeshStandardMaterial({ color: 0xa64b33, roughness: 0.86, metalness: 0.03 }),
    ),
    cypressGreen: reg(
      new THREE.MeshStandardMaterial({ color: 0x2e5232, roughness: 0.76, metalness: 0.02, flatShading: true }),
    ),

    // Shared Props
    crateWood: reg(
      new THREE.MeshStandardMaterial({ color: 0xa67342, roughness: 0.78, metalness: 0.04 }),
    ),
    crateWoodDark: reg(
      new THREE.MeshStandardMaterial({ color: 0x6c4829, roughness: 0.84, metalness: 0.04 }),
    ),
    crateMetalStrap: reg(
      new THREE.MeshStandardMaterial({ color: 0x2c3137, roughness: 0.34, metalness: 0.86 }),
    ),
    steelDrum: reg(
      new THREE.MeshStandardMaterial({ color: 0x2e5848, roughness: 0.38, metalness: 0.72 }),
    ),
    steelDrumAccent: reg(
      new THREE.MeshStandardMaterial({ color: 0xb84930, roughness: 0.42, metalness: 0.58 }),
    ),
    sandbagCloth: reg(
      new THREE.MeshStandardMaterial({ color: 0x8c816d, roughness: 0.94, metalness: 0.0 }),
    ),
    timberBeam: reg(
      new THREE.MeshStandardMaterial({ color: 0x533925, roughness: 0.84, metalness: 0.05 }),
    ),
    awningTerracotta: reg(
      new THREE.MeshStandardMaterial({ color: 0x994230, roughness: 0.88, metalness: 0.05 }),
    ),
    awningOlive: reg(
      new THREE.MeshStandardMaterial({ color: 0x495b45, roughness: 0.88, metalness: 0.05 }),
    ),
    siteAccentRed: reg(
      new THREE.MeshStandardMaterial({ color: 0xd13b2a, roughness: 0.52, metalness: 0.18 }),
    ),
    siteAccentBlue: reg(
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.48, metalness: 0.22 }),
    ),
    palmBark: reg(
      new THREE.MeshStandardMaterial({ color: 0x5d4939, roughness: 0.92, metalness: 0.0 }),
    ),
    palmFrond: reg(
      new THREE.MeshStandardMaterial({ color: 0x3e6638, roughness: 0.68, metalness: 0.02 }),
    ),
    gunmetalDark: reg(
      new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.34, metalness: 0.86 }),
    ),
    gunmetalSteel: reg(
      new THREE.MeshStandardMaterial({ color: 0x5d6672, roughness: 0.22, metalness: 0.92 }),
    ),
    weaponWood: reg(
      new THREE.MeshStandardMaterial({ color: 0x7d421f, roughness: 0.44, metalness: 0.08 }),
    ),
    weaponPolymer: reg(
      new THREE.MeshStandardMaterial({ color: 0x25282d, roughness: 0.78, metalness: 0.08 }),
    ),
    brassShell: reg(
      new THREE.MeshStandardMaterial({ color: 0xd9ad4a, roughness: 0.2, metalness: 0.94 }),
    ),
    chromeBlade: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xd6dde4,
        roughness: 0.12,
        metalness: 0.96,
        clearcoat: 0.45,
      }),
    ),
    scopeLens: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x1a5276,
        roughness: 0.05,
        metalness: 0.15,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.65,
      }),
    ),
    reticleDot: reg(
      new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
    ),
    gloveFabric: reg(
      new THREE.MeshStandardMaterial({ color: 0x222529, roughness: 0.88, metalness: 0.04 }),
    ),
    sleeveCamo: reg(
      new THREE.MeshStandardMaterial({ color: 0x3c4b37, roughness: 0.9, metalness: 0.02 }),
    ),
    skinTone: reg(
      new THREE.MeshStandardMaterial({ color: 0xc99674, roughness: 0.72, metalness: 0.02 }),
    ),
    muzzleEmissive: reg(
      new THREE.MeshBasicMaterial({ color: 0xffc65c, transparent: true, opacity: 0.95 }),
    ),
    tracerEmissive: reg(
      new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9 }),
    ),
    laserRed: reg(
      new THREE.MeshBasicMaterial({ color: 0xff2e2e, transparent: true, opacity: 0.78 }),
    ),
    grenadeOlive: reg(
      new THREE.MeshStandardMaterial({ color: 0x4b5c3b, roughness: 0.62, metalness: 0.28 }),
    ),
    c4Package: reg(
      new THREE.MeshStandardMaterial({ color: 0x3b4238, roughness: 0.7, metalness: 0.22 }),
    ),
    c4LedRed: reg(
      new THREE.MeshBasicMaterial({ color: 0xff2b2b }),
    ),
    apcOlive: reg(
      new THREE.MeshStandardMaterial({ color: 0x454f3d, roughness: 0.58, metalness: 0.34 }),
    ),
    apcTrim: reg(
      new THREE.MeshStandardMaterial({ color: 0x2b312a, roughness: 0.45, metalness: 0.55 }),
    ),
    tireRubber: reg(
      new THREE.MeshStandardMaterial({ color: 0x191b1e, roughness: 0.92, metalness: 0.05 }),
    ),
    impactScorch: reg(
      new THREE.MeshStandardMaterial({ color: 0x1c1a17, roughness: 0.95, metalness: 0.02 }),
    ),
    smokePuff: reg(
      new THREE.MeshStandardMaterial({ color: 0xc2bcb2, roughness: 0.96, metalness: 0.0, transparent: true, opacity: 0.45 }),
    ),
    flashCanister: reg(
      new THREE.MeshStandardMaterial({ color: 0x5c6773, roughness: 0.35, metalness: 0.78 }),
    ),
    beaconEmissive: reg(
      new THREE.MeshBasicMaterial({ color: 0xf5c156 }),
    ),
    ctSuitNavy: reg(
      new THREE.MeshStandardMaterial({ color: 0x25384f, roughness: 0.84, metalness: 0.08 }),
    ),
    ctVestSlate: reg(
      new THREE.MeshStandardMaterial({ color: 0x1a222d, roughness: 0.58, metalness: 0.24 }),
    ),
    ctVisorCyan: reg(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.14,
        metalness: 0.78,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.42,
      }),
    ),
    smokeCanister: reg(
      new THREE.MeshStandardMaterial({ color: 0x52614b, roughness: 0.5, metalness: 0.35 }),
    ),
    smokeBandGreen: reg(
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45, metalness: 0.15 }),
    ),
    volumetricSmoke: reg(
      new THREE.MeshStandardMaterial({
        color: 0xd4d4ce,
        roughness: 0.96,
        metalness: 0.0,
        transparent: true,
        opacity: 0.86,
        flatShading: true,
      }),
    ),
    skyCloud: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf7f2ea,
        roughness: 0.95,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    pickupGlow: reg(
      new THREE.MeshBasicMaterial({ color: 0xf5c156, transparent: true, opacity: 0.7 }),
    ),
    c4LedAmber: reg(
      new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
    ),
    radarDishMat: reg(
      new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.35, metalness: 0.65 }),
    ),
    barrelDangerBand: reg(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.25 }),
    ),
    molotovGlass: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x7c9a6d,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.62,
      }),
    ),
    molotovFuel: reg(
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.2,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
      }),
    ),
    ragCloth: reg(
      new THREE.MeshStandardMaterial({ color: 0xe7dec8, roughness: 0.95, metalness: 0.0 }),
    ),
    fireCoreEmissive: reg(
      new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.92 }),
    ),
    fireOuterEmissive: reg(
      new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.84 }),
    ),
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
