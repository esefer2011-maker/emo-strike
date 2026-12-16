import * as THREE from 'three';
import type { MaterialPalette } from './materials';
import type { AABB, BombSiteId, BotArchetype, MapId, MapZone, Vec3Like } from './types';

export interface BotSpawnDef {
  position: Vec3Like;
  archetype: BotArchetype;
  patrolTarget: Vec3Like;
}

export interface MinimapBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  kind: 'wall' | 'crate' | 'elevated';
}

export interface MapSkyConfig {
  bg: number;
  fog: number;
  fogDensity: number;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  hemiSky: number;
  hemiGround: number;
  keyColor: number;
  rimColor: number;
}

export interface ExplosiveBarrelDef {
  id: string;
  colliderId: string;
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  x: number;
  y: number;
  z: number;
  hp: number;
  exploded: boolean;
}

export interface TacticalMapData {
  mapId: MapId;
  root: THREE.Group;
  colliders: AABB[];
  explosiveBarrels: ExplosiveBarrelDef[];
  playerSpawn: Vec3Like;
  playerYaw: number;
  ctPlayerSpawn: Vec3Like;
  ctPlayerYaw: number;
  tPlayerSpawn: Vec3Like;
  tPlayerYaw: number;
  botSpawns: BotSpawnDef[];
  ctSpawns: BotSpawnDef[];
  ctDefenderSpawns: BotSpawnDef[];
  tAllySpawns: BotSpawnDef[];
  minimapBoxes: MinimapBox[];
  bombSites: Record<BombSiteId, Vec3Like>;
  zones: MapZone[];
  c4Group: THREE.Group;
  c4LedMesh: THREE.Mesh;
  c4RingMesh: THREE.Mesh;
  radarDish: THREE.Group;
  skyClouds: THREE.Group[];
  skyConfig: MapSkyConfig;
}

export function buildTacticalMap(mapId: MapId, mats: MaterialPalette): TacticalMapData {
  const root = new THREE.Group();
  const colliders: AABB[] = [];
  const explosiveBarrels: ExplosiveBarrelDef[] = [];
  const minimapBoxes: MinimapBox[] = [];
  let boxIdCounter = 0;

  const isDust = mapId === 'de_dust';
  const isFortress = mapId === 'de_fortress';
  const isAztec = mapId === 'de_aztec';
  const isInferno = mapId === 'de_inferno';

  const wallLight = isDust
    ? mats.sandstoneLight
    : isFortress
      ? mats.concreteLight
      : isInferno
        ? mats.tuscanLight
        : mats.aztecLight;
  const wallMid = isDust
    ? mats.sandstoneMid
    : isFortress
      ? mats.concreteMid
      : isInferno
        ? mats.tuscanMid
        : mats.aztecMid;
  const wallDark = isDust
    ? mats.sandstoneDark
    : isFortress
      ? mats.concreteDark
      : isInferno
        ? mats.tuscanDark
        : mats.aztecDark;
  const wallTrim = isDust
    ? mats.sandstoneTrim
    : isFortress
      ? mats.steelGirder
      : isInferno
        ? mats.terracottaRoof
        : mats.aztecMossTrim;
  const floorA = isDust
    ? mats.floorSandA
    : isFortress
      ? mats.floorStoneA
      : isInferno
        ? mats.floorCobbleA
        : mats.floorAztecA;
  const floorB = isDust
    ? mats.floorSandB
    : isFortress
      ? mats.floorStoneB
      : isInferno
        ? mats.floorCobbleB
        : mats.floorAztecB;
  const rockMat = isDust
    ? mats.canyonRock
    : isFortress
      ? mats.quarryRock
      : isInferno
        ? mats.tuscanDark
        : mats.aztecDark;

  const skyConfig: MapSkyConfig = isDust
    ? {
        bg: 0xdcc39a,
        fog: 0xdcc39a,
        fogDensity: 0.008,
        sunElevationDeg: 58,
        sunAzimuthDeg: 35,
        hemiSky: 0x9ec5e8,
        hemiGround: 0xb88b58,
        keyColor: 0xfff1d6,
        rimColor: 0xa5c9e8,
      }
    : isFortress
      ? {
          bg: 0x9cb1c4,
          fog: 0x9cb1c4,
          fogDensity: 0.0072,
          sunElevationDeg: 68,
          sunAzimuthDeg: 40,
          hemiSky: 0x8cb8e0,
          hemiGround: 0x5c534a,
          keyColor: 0xffe1b5,
          rimColor: 0x82b4e6,
        }
      : isInferno
        ? {
            bg: 0xe3b88d,
            fog: 0xe3b88d,
            fogDensity: 0.0075,
            sunElevationDeg: 42,
            sunAzimuthDeg: 48,
            hemiSky: 0xffd2a6,
            hemiGround: 0x8f6142,
            keyColor: 0xffd7a3,
            rimColor: 0x9bbce0,
          }
        : {
            bg: 0x8fa89b,
            fog: 0x8fa89b,
            fogDensity: 0.0085,
            sunElevationDeg: 64,
            sunAzimuthDeg: 28,
            hemiSky: 0xa6d4c9,
            hemiGround: 0x4b5c43,
            keyColor: 0xffe8c2,
            rimColor: 0x7ac2b0,
          };

  const addCollider = (
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    options?: {
      climbable?: boolean;
      blocksBullets?: boolean;
      penetrable?: boolean;
      minimapKind?: 'wall' | 'crate' | 'elevated';
    },
  ) => {
    colliders.push({
      id: `col_${boxIdCounter++}`,
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      climbable: options?.climbable ?? false,
      blocksBullets: options?.blocksBullets ?? true,
      penetrable: options?.penetrable ?? false,
    });
    if (options?.minimapKind && maxY > 0.35) {
      minimapBoxes.push({
        minX,
        maxX,
        minZ,
        maxZ,
        height: maxY,
        kind: options.minimapKind,
      });
    }
  };

  // Helper: 3D Architectural Wall with base plinth, pilasters & top trim
  const addWall = (
    cx: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material = wallMid,
    withCap = true,
  ) => {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.45, d + 0.2), wallDark);
    plinth.position.y = 0.225;
    plinth.receiveShadow = true;
    group.add(plinth);

    const span = Math.max(w, d);
    if (span >= 8 && h >= 3.8) {
      const alongX = w >= d;
      const pilCount = Math.floor(span / 7);
      for (let p = 1; p < pilCount; p++) {
        const offset = -span / 2 + (p / pilCount) * span;
        const pil = new THREE.Mesh(
          new THREE.BoxGeometry(alongX ? 0.5 : w + 0.24, h, alongX ? d + 0.24 : 0.5),
          isFortress ? mats.steelGirder : wallLight,
        );
        pil.position.set(alongX ? offset : 0, h / 2, alongX ? 0 : offset);
        pil.castShadow = true;
        pil.receiveShadow = true;
        group.add(pil);
      }
    }

    if (withCap) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.26, d + 0.24), wallTrim);
      cap.position.y = h + 0.13;
      cap.castShadow = true;
      cap.receiveShadow = true;
      group.add(cap);
    }

    root.add(group);
    addCollider(cx - w / 2, cx + w / 2, 0, h + (withCap ? 0.26 : 0), cz - d / 2, cz + d / 2, {
      minimapKind: 'wall',
    });
  };

  // Helper: 3D Archway with overhead lintel & keystone
  const addArchway = (
    cx: number,
    cz: number,
    openingWidth: number,
    openingHeight: number,
    wallThickness: number,
    totalHeight: number,
    alongX = true,
  ) => {
    const pillarW = 1.5;
    const offset = openingWidth / 2 + pillarW / 2;
    if (alongX) {
      addWall(cx - offset, cz, pillarW, totalHeight, wallThickness, wallMid);
      addWall(cx + offset, cz, pillarW, totalHeight, wallThickness, wallMid);
      const lintelH = totalHeight - openingHeight;
      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(openingWidth + pillarW * 2, lintelH, wallThickness),
        wallLight,
      );
      lintel.position.set(cx, openingHeight + lintelH / 2, cz);
      lintel.castShadow = true;
      lintel.receiveShadow = true;
      root.add(lintel);
      addCollider(
        cx - openingWidth / 2,
        cx + openingWidth / 2,
        openingHeight,
        totalHeight,
        cz - wallThickness / 2,
        cz + wallThickness / 2,
      );
    } else {
      addWall(cx, cz - offset, wallThickness, totalHeight, pillarW, wallMid);
      addWall(cx, cz + offset, wallThickness, totalHeight, pillarW, wallMid);
      const lintelH = totalHeight - openingHeight;
      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(wallThickness, lintelH, openingWidth + pillarW * 2),
        wallLight,
      );
      lintel.position.set(cx, openingHeight + lintelH / 2, cz);
      lintel.castShadow = true;
      lintel.receiveShadow = true;
      root.add(lintel);
      addCollider(
        cx - wallThickness / 2,
        cx + wallThickness / 2,
        openingHeight,
        totalHeight,
        cz - openingWidth / 2,
        cz + openingWidth / 2,
      );
    }
  };

  // Helper: 3D Extruded Tactical Wall Sign ('A' | 'B' | 'CT' | 'T')
  const addZoneSign = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    letter: 'A' | 'B' | 'CT' | 'T',
    accentMat: THREE.Material,
  ) => {
    const sign = new THREE.Group();
    sign.position.set(x, y, z);
    sign.rotation.y = rotY;
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.4, 0.2), wallTrim);
    sign.add(back);

    const stroke = (sx: number, sy: number, w: number, h: number, rz = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), accentMat);
      m.position.set(sx, sy, 0.14);
      m.rotation.z = rz;
      sign.add(m);
    };

    if (letter === 'A') {
      stroke(-0.36, 0, 0.26, 1.65, -0.24);
      stroke(0.36, 0, 0.26, 1.65, 0.24);
      stroke(0, -0.15, 0.85, 0.24);
    } else if (letter === 'B') {
      stroke(-0.42, 0, 0.26, 1.65);
      stroke(0.05, 0.68, 0.72, 0.24);
      stroke(0.05, 0.02, 0.68, 0.24);
      stroke(0.05, -0.68, 0.72, 0.24);
      stroke(0.4, 0.35, 0.24, 0.68);
      stroke(0.42, -0.35, 0.24, 0.72);
    } else if (letter === 'T') {
      stroke(0, 0.65, 1.25, 0.26);
      stroke(0, -0.08, 0.28, 1.5);
    } else {
      // CT
      stroke(-0.65, 0.65, 0.72, 0.22);
      stroke(-0.65, -0.65, 0.72, 0.22);
      stroke(-0.92, 0, 0.24, 1.48);
      stroke(0.55, 0.65, 1.05, 0.24);
      stroke(0.55, -0.05, 0.26, 1.42);
    }

    root.add(sign);
  };

  // Helper: 3D Supply Crate
  const addCrate = (
    cx: number,
    baseY: number,
    cz: number,
    sizeX: number,
    sizeY: number,
    sizeZ: number,
    dark = false,
  ) => {
    const g = new THREE.Group();
    g.position.set(cx, baseY, cz);

    const core = new THREE.Mesh(
      new THREE.BoxGeometry(sizeX * 0.91, sizeY * 0.91, sizeZ * 0.91),
      dark ? mats.crateWoodDark : mats.crateWood,
    );
    core.position.y = sizeY / 2;
    core.castShadow = true;
    core.receiveShadow = true;
    g.add(core);

    const railThick = 0.11;
    const railMat = dark ? mats.crateWood : mats.crateWoodDark;
    const hRailGeo = new THREE.BoxGeometry(sizeX, railThick, railThick);
    for (const dy of [railThick / 2, sizeY - railThick / 2]) {
      for (const dz of [-sizeZ / 2 + railThick / 2, sizeZ / 2 - railThick / 2]) {
        const r = new THREE.Mesh(hRailGeo, railMat);
        r.position.set(0, dy, dz);
        r.castShadow = true;
        g.add(r);
      }
    }
    const vPostGeo = new THREE.BoxGeometry(railThick, sizeY, railThick);
    for (const dx of [-sizeX / 2 + railThick / 2, sizeX / 2 - railThick / 2]) {
      for (const dz of [-sizeZ / 2 + railThick / 2, sizeZ / 2 - railThick / 2]) {
        const p = new THREE.Mesh(vPostGeo, railMat);
        p.position.set(dx, sizeY / 2, dz);
        p.castShadow = true;
        g.add(p);
      }
    }
    const diagLen = Math.hypot(sizeX * 0.82, sizeY * 0.82);
    const diagAngle = Math.atan2(sizeY * 0.82, sizeX * 0.82);
    for (const dz of [-sizeZ / 2 + 0.04, sizeZ / 2 - 0.04]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 0.09, 0.05), railMat);
      brace.position.set(0, sizeY / 2, dz);
      brace.rotation.z = diagAngle;
      g.add(brace);
    }
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(sizeX + 0.025, 0.085, sizeZ + 0.025),
      mats.crateMetalStrap,
    );
    strap.position.y = sizeY * 0.5;
    g.add(strap);

    root.add(g);
    addCollider(cx - sizeX / 2, cx + sizeX / 2, baseY, baseY + sizeY, cz - sizeZ / 2, cz + sizeZ / 2, {
      minimapKind: 'crate',
      penetrable: true,
    });
  };

  // Helper: 3D Shipping Container (for de_fortress)
  const addShippingContainer = (
    cx: number,
    baseY: number,
    cz: number,
    lenX: number,
    heightY: number,
    widZ: number,
    color: 'blue' | 'red',
  ) => {
    const g = new THREE.Group();
    g.position.set(cx, baseY, cz);
    const bodyMat = color === 'blue' ? mats.containerBlue : mats.containerRed;
    const core = new THREE.Mesh(new THREE.BoxGeometry(lenX * 0.96, heightY * 0.96, widZ * 0.96), bodyMat);
    core.position.y = heightY / 2;
    core.castShadow = true;
    core.receiveShadow = true;
    g.add(core);

    for (const fy of [0.09, heightY - 0.09]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(lenX + 0.06, 0.18, widZ + 0.06), mats.steelGirder);
      rail.position.y = fy;
      g.add(rail);
    }
    const alongX = lenX >= widZ;
    const major = alongX ? lenX : widZ;
    const minor = alongX ? widZ : lenX;
    const ribCount = Math.max(4, Math.floor(major / 0.55));
    for (let i = 1; i < ribCount; i++) {
      const off = -major / 2 + (i / ribCount) * major;
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(alongX ? 0.12 : minor + 0.04, heightY - 0.3, alongX ? minor + 0.04 : 0.12),
        bodyMat,
      );
      rib.position.set(alongX ? off : 0, heightY / 2, alongX ? 0 : off);
      g.add(rib);
    }
    root.add(g);
    addCollider(cx - lenX / 2, cx + lenX / 2, baseY, baseY + heightY, cz - widZ / 2, cz + widZ / 2, {
      minimapKind: 'crate',
    });
  };

  // Helper: 3D Concrete Jersey Barrier / Sandbag / Barrel / Palm Tree
  const addBarrier = (cx: number, baseY: number, cz: number, length: number, alongX = true) => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.34, 0);
    shape.lineTo(0.34, 0);
    shape.lineTo(0.25, 0.25);
    shape.lineTo(0.12, 0.88);
    shape.lineTo(-0.12, 0.88);
    shape.lineTo(-0.25, 0.25);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
    geo.translate(0, 0, -length / 2);
    const mesh = new THREE.Mesh(geo, isAztec ? wallLight : mats.curbStone);
    mesh.position.set(cx, baseY, cz);
    if (alongX) mesh.rotation.y = Math.PI / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);

    const hw = alongX ? length / 2 : 0.36;
    const hd = alongX ? 0.36 : length / 2;
    addCollider(cx - hw, cx + hw, baseY, baseY + 0.9, cz - hd, cz + hd, { minimapKind: 'crate' });
  };

  const addBarrel = (cx: number, baseY: number, cz: number, redAccent = false) => {
    const g = new THREE.Group();
    g.position.set(cx, baseY, cz);
    const bodyMat = redAccent
      ? new THREE.MeshStandardMaterial({ color: 0xc23623, roughness: 0.4, metalness: 0.55 })
      : mats.steelDrum;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.18, 12), bodyMat);
    drum.position.y = 0.59;
    drum.castShadow = true;
    g.add(drum);
    for (const ry of [0.1, 0.59, 1.1]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.425, 0.024, 6, 14),
        redAccent && ry === 0.59 ? mats.barrelDangerBand : mats.crateMetalStrap,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      g.add(ring);
    }
    root.add(g);
    const colId = `col_${boxIdCounter}`;
    addCollider(cx - 0.45, cx + 0.45, baseY, baseY + 1.2, cz - 0.45, cz + 0.45, { minimapKind: 'crate' });
    if (redAccent) {
      explosiveBarrels.push({
        id: `barrel_${explosiveBarrels.length + 1}`,
        colliderId: colId,
        group: g,
        bodyMat,
        x: cx,
        y: baseY,
        z: cz,
        hp: 45,
        exploded: false,
      });
    }
  };

  const addCypressTree = (x: number, z: number, height = 8.4) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 7), mats.palmBark);
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    tree.add(trunk);
    for (let t = 0; t < 4; t++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.05 - t * 0.18, height * 0.36, 7),
        mats.cypressGreen,
      );
      cone.position.y = 2.4 + t * (height * 0.18);
      cone.castShadow = true;
      tree.add(cone);
    }
    root.add(tree);
  };

  const addPalmTree = (x: number, z: number, height = 7.2) => {
    const palm = new THREE.Group();
    palm.position.set(x, 0, z);
    const segs = 6;
    for (let i = 0; i < segs; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28 - i * 0.025, 0.32 - i * 0.025, height / segs + 0.08, 7),
        mats.palmBark,
      );
      seg.position.set(Math.sin(i * 0.25) * 0.16, (i + 0.5) * (height / segs), 0);
      seg.castShadow = true;
      palm.add(seg);
    }
    const crownX = Math.sin((segs - 1) * 0.25) * 0.16;
    for (let f = 0; f < 7; f++) {
      const frondGroup = new THREE.Group();
      frondGroup.position.set(crownX, height, 0);
      frondGroup.rotation.y = (f * Math.PI * 2) / 7;
      frondGroup.rotation.x = 0.35 + (f % 2) * 0.2;
      for (let s = 0; s < 3; s++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.44 - s * 0.09, 1.1, 4), mats.palmFrond);
        leaf.rotation.x = Math.PI / 2 + s * 0.24;
        leaf.scale.set(1.1, 1, 0.28);
        leaf.position.set(0, -s * 0.16, 0.6 + s * 0.8);
        frondGroup.add(leaf);
      }
      palm.add(frondGroup);
    }
    root.add(palm);
  };

  // Helper: 3D Composite Tactical Armored APC (10+ distinct 3D parts)
  const addArmoredAPC = (cx: number, cz: number, rotY = 0) => {
    const apc = new THREE.Group();
    apc.position.set(cx, 0, cz);
    apc.rotation.y = rotY;

    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 4.6), mats.apcTrim);
    lowerHull.position.y = 0.72;
    lowerHull.castShadow = true;
    lowerHull.receiveShadow = true;
    apc.add(lowerHull);

    const upperHull = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.78, 3.9), mats.apcOlive);
    upperHull.position.set(0, 1.42, -0.15);
    upperHull.castShadow = true;
    upperHull.receiveShadow = true;
    apc.add(upperHull);

    const noseSlope = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.65, 0.95), mats.apcOlive);
    noseSlope.position.set(0, 1.25, 2.02);
    noseSlope.rotation.x = 0.42;
    apc.add(noseSlope);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 0.16), mats.scopeLens);
    windshield.position.set(0, 1.56, 1.82);
    apc.add(windshield);

    const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 0.42, 8), mats.apcTrim);
    turretBase.position.set(0, 2.02, -0.2);
    turretBase.castShadow = true;
    apc.add(turretBase);

    const turretBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.55, 8), mats.gunmetalDark);
    turretBarrel.rotation.x = Math.PI / 2;
    turretBarrel.position.set(0, 2.08, 0.78);
    apc.add(turretBarrel);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 1.45, 6), mats.gunmetalSteel);
    antenna.position.set(-0.65, 2.48, -1.6);
    apc.add(antenna);

    for (const wz of [-1.45, 0, 1.45]) {
      for (const wx of [-1.22, 1.22]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 12), mats.tireRubber);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, 0.46, wz);
        tire.castShadow = true;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.38, 8), mats.apcOlive);
        hub.rotation.z = Math.PI / 2;
        hub.position.copy(tire.position);
        apc.add(tire, hub);
      }
    }

    for (const hx of [-0.78, 0.78]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), mats.beaconEmissive);
      lamp.position.set(hx, 0.96, 2.34);
      apc.add(lamp);
    }

    root.add(apc);
    const halfX = Math.abs(Math.cos(rotY)) * 1.4 + Math.abs(Math.sin(rotY)) * 2.4;
    const halfZ = Math.abs(Math.sin(rotY)) * 1.4 + Math.abs(Math.cos(rotY)) * 2.4;
    addCollider(cx - halfX, cx + halfX, 0, 2.25, cz - halfZ, cz + halfZ, { minimapKind: 'crate' });
  };

  // Helper: 3D Stacked Sandbag Bunker
  const addSandbagBunker = (cx: number, baseY: number, cz: number, length = 3.2, alongX = true) => {
    const g = new THREE.Group();
    g.position.set(cx, baseY, cz);
    if (!alongX) g.rotation.y = Math.PI / 2;
    const bagsPerRow = Math.max(3, Math.round(length / 0.72));
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < bagsPerRow; i++) {
        const xOff = (i - (bagsPerRow - 1) / 2) * 0.68 + (row % 2 === 1 ? 0.14 : -0.06);
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.28, 0.56), mats.sandbagCloth);
        bag.position.set(xOff, 0.14 + row * 0.27, (row % 2) * 0.04);
        bag.castShadow = true;
        bag.receiveShadow = true;
        g.add(bag);
      }
    }
    root.add(g);
    const hw = alongX ? length / 2 : 0.35;
    const hd = alongX ? 0.35 : length / 2;
    addCollider(cx - hw, cx + hw, baseY, baseY + 0.85, cz - hd, cz + hd, { minimapKind: 'crate' });
  };

  // Helper: 3D Bombsite Beacon Mast
  const addBeaconTower = (cx: number, baseY: number, cz: number, isSiteA: boolean) => {
    const mast = new THREE.Group();
    mast.position.set(cx, baseY, cz);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.75), mats.gunmetalDark);
    plinth.position.y = 0.175;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.2, 8), mats.gunmetalSteel);
    pole.position.y = 1.9;
    const cage = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), isSiteA ? mats.siteAccentRed : mats.siteAccentBlue);
    cage.position.y = 3.55;
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.beaconEmissive);
    bulb.position.y = 3.92;
    mast.add(plinth, pole, cage, bulb);
    root.add(mast);
  };

  // 1. SOLID 3D GROUND FOUNDATION + INSTANCED BEVELED FLOOR TILES
  const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(190, 2.0, 190), floorB);
  baseSlab.position.y = -1.04;
  baseSlab.receiveShadow = true;
  root.add(baseSlab);

  const tileSize = 3.84;
  const gridCols = 16;
  const gridRows = 17;
  const tileGeo = new THREE.BoxGeometry(tileSize, 0.14, tileSize);
  const tileInst = new THREE.InstancedMesh(tileGeo, floorA, gridCols * gridRows);
  tileInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  let tIdx = 0;
  for (let gx = 0; gx < gridCols; gx++) {
    for (let gz = 0; gz < gridRows; gz++) {
      const wx = (gx - gridCols / 2 + 0.5) * 4.0;
      const wz = (gz - gridRows / 2 + 0.5) * 4.0;
      const hJitter = ((gx * 7 + gz * 11) % 4) * 0.008;
      dummy.position.set(wx, -0.065 + hJitter, wz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tileInst.setMatrixAt(tIdx, dummy.matrix);

      const shade = 0.87 + ((gx * 3 + gz * 5) % 6) * 0.032;
      cColor.setRGB(shade, shade, shade);
      tileInst.setColorAt(tIdx, cColor);
      tIdx++;
    }
  }
  tileInst.instanceMatrix.needsUpdate = true;
  if (tileInst.instanceColor) tileInst.instanceColor.needsUpdate = true;
  tileInst.computeBoundingSphere();
  root.add(tileInst);

  // 2. OUTER PERIMETER WALLS + CORNER WATCHTOWERS
  addWall(0, 32, 62, 5.2, 2.2, wallDark);
  addWall(0, -32, 62, 5.4, 2.2, wallDark);
  addWall(-30, 0, 2.2, 5.2, 64, wallDark);
  addWall(30, 0, 2.2, 5.2, 64, wallDark);

  for (const [tx, tz] of [
    [-27, -29],
    [27, -29],
    [-27, 29],
    [27, 29],
  ]) {
    addWall(tx, tz, 4.2, 8.6, 4.2, wallLight);
    if (isAztec) {
      const goldBand = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 4.4), mats.goldAccent);
      goldBand.position.set(tx, 7.2, tz);
      root.add(goldBand);
    }
  }

  // 3. CT SPAWN (South Courtyard z = +20..+30) & T SPAWN (North Courtyard z = -30..-21)
  // CT Spawn divider walls with Mid doorway & Long A / B Tunnels flanks
  addWall(-8.5, 19.5, 8.0, 4.4, 1.8, wallMid);
  addWall(8.5, 19.5, 8.0, 4.4, 1.8, wallMid);
  addArchway(0, 19.5, 5.6, 4.2, 1.8, 5.4, true);
  addZoneSign(0, 3.2, 30.75, Math.PI, 'CT', mats.siteAccentBlue);
  addArmoredAPC(8.8, 25.8, -0.35);
  addSandbagBunker(-8.8, 0, 24.0, 3.4, true);
  addCrate(-5.8, 0, 27.2, 1.6, 1.35, 1.6);
  addBarrier(0, 0, 22.0, 3.0, true);

  // T Spawn divider walls with Mid exit & A / B lane exits
  addWall(-8.5, -21.0, 8.0, 4.4, 1.8, wallMid);
  addWall(8.5, -21.0, 8.0, 4.4, 1.8, wallMid);
  addArchway(0, -21.0, 5.6, 4.2, 1.8, 5.4, true);
  addZoneSign(0, 3.2, -30.75, 0, 'T', mats.siteAccentRed);
  addSandbagBunker(-4.2, 0, -23.5, 3.2, true);
  addCrate(-5.2, 0, -26.5, 1.8, 1.6, 1.8, true);
  addCrate(5.2, 0, -26.5, 1.8, 1.6, 1.8);

  // 4. BOMBSITE A (East Wing: x = +13..+28, z = -19..+2)
  addWall(12.2, -2.0, 1.6, 4.6, 19.0, wallLight);
  addWall(12.2, 14.0, 1.6, 4.6, 5.0, wallLight); // Leaves Mid<->Long A connector gap at z=+6..+10
  addArchway(12.2, -15.0, 4.8, 4.2, 1.6, 5.2, false); // Short A / T-to-A doorway

  const daisA = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.4, 9.5), isAztec ? wallDark : mats.curbStone);
  daisA.position.set(20.5, 0.2, -11.0);
  daisA.receiveShadow = true;
  daisA.castShadow = true;
  root.add(daisA);
  addCollider(15.75, 25.25, 0, 0.4, -15.75, -6.25, { climbable: true, minimapKind: 'elevated' });
  addZoneSign(28.75, 3.4, -11.0, -Math.PI / 2, 'A', mats.siteAccentRed);
  addBeaconTower(24.5, 0.4, -15.0, true);

  if (isFortress) {
    addShippingContainer(22.5, 0.4, -14.2, 4.8, 2.5, 2.4, 'red');
    addCrate(17.8, 0.4, -8.5, 1.7, 1.5, 1.7);
    addBarrel(23.5, 0.4, -7.8, true);
  } else {
    addCrate(22.8, 0.4, -13.5, 2.0, 1.9, 2.0);
    addCrate(22.8, 2.3, -13.5, 1.45, 1.3, 1.45, true);
    addCrate(18.0, 0.4, -8.5, 1.8, 1.6, 1.8, true);
    addBarrel(23.5, 0.4, -8.2, true);
  }
  addSandbagBunker(17.2, 0, 11.5, 3.2, true); // Long A sandbag cover
  addCrate(22.5, 0, 4.5, 2.1, 1.8, 2.1); // Long A cover

  // 5. BOMBSITE B (West Wing: x = -28..-13, z = -19..+2)
  addWall(-12.2, -2.0, 1.6, 4.6, 19.0, wallLight);
  addWall(-12.2, 14.0, 1.6, 4.6, 5.0, wallLight); // B Tunnels connector gap at z=+6..+10
  addArchway(-12.2, -15.0, 4.8, 4.2, 1.6, 5.2, false); // B Window / T-to-B doorway

  const daisB = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.4, 9.5), isAztec ? wallDark : mats.curbStone);
  daisB.position.set(-20.5, 0.2, -11.0);
  daisB.receiveShadow = true;
  daisB.castShadow = true;
  root.add(daisB);
  addCollider(-25.25, -15.75, 0, 0.4, -15.75, -6.25, { climbable: true, minimapKind: 'elevated' });
  addZoneSign(-28.75, 3.4, -11.0, Math.PI / 2, 'B', mats.siteAccentRed);
  addBeaconTower(-24.5, 0.4, -15.0, false);

  if (isFortress) {
    addShippingContainer(-22.5, 0.4, -14.2, 4.8, 2.5, 2.4, 'blue');
    addCrate(-17.8, 0.4, -8.5, 1.7, 1.5, 1.7, true);
    addBarrel(-23.5, 0.4, -7.8, false);
  } else {
    addCrate(-22.8, 0.4, -13.5, 2.0, 1.9, 2.0, true);
    addCrate(-22.8, 2.3, -13.5, 1.45, 1.3, 1.45);
    addCrate(-18.0, 0.4, -8.5, 1.8, 1.6, 1.8);
    addBarrel(-23.5, 0.4, -8.2, false);
  }
  addSandbagBunker(-17.2, 0, 11.5, 3.2, true); // B Tunnels sandbag cover
  addCrate(-22.5, 0, 4.5, 2.1, 1.8, 2.1, true); // B Tunnels cover

  // 6. MAP-SPECIFIC MID LANDMARKS & ARCHITECTURAL SIGNATURE
  if (isDust) {
    // Classic Mid Double Doors + Desert Palm Trees + Market Awnings
    addArchway(0, 6.0, 6.8, 4.3, 1.6, 5.6, true);
    for (const [dx, dz, rot] of [
      [-2.5, 5.7, 0.28],
      [2.5, 6.3, -0.28],
    ] as Array<[number, number, number]>) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.65, 3.8, 0.22), mats.crateWoodDark);
      door.position.set(dx, 1.9, dz);
      door.rotation.y = rot;
      door.castShadow = true;
      root.add(door);
      addCollider(dx - 0.85, dx + 0.85, 0, 3.8, dz - 0.4, dz + 0.4, {
        minimapKind: 'wall',
        penetrable: true,
      });
    }
    addCrate(-3.8, 0, -3.5, 1.9, 1.7, 1.9);
    addCrate(4.0, 0, -4.5, 1.8, 1.5, 1.8, true);
    addBarrel(1.6, 0, -5.2, true);
    addBarrier(0, 0, -10.5, 3.4, true);
    addPalmTree(-26.5, 22.0, 7.6);
    addPalmTree(26.5, 22.0, 7.8);
    addPalmTree(26.5, -20.0, 7.4);
  } else if (isFortress) {
    // Steel Overpass Bridge spanning Mid + Corrugated Containers + Steel Gantries
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.45, 3.4), mats.steelGirder);
    bridge.position.set(0, 2.65, -4.5);
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    root.add(bridge);
    addCollider(-10.0, 10.0, 2.4, 2.9, -6.2, -2.8, { minimapKind: 'elevated' });

    for (const bx of [-8.5, 8.5]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.6, 0.45), mats.steelGirder);
      col.position.set(bx, 1.3, -4.5);
      col.castShadow = true;
      root.add(col);
    }
    const railS = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.1, 0.1), mats.hazardAmber);
    railS.position.set(0, 3.6, -2.85);
    const railN = railS.clone();
    railN.position.z = -6.15;
    root.add(railS, railN);

    for (let s = 0; s < 8; s++) {
      const topY = ((s + 1) / 8) * 2.9;
      const sx = -10.4 + s * 0.7;
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.75, topY, 2.8), mats.curbStone);
      step.position.set(sx, topY / 2, -1.2);
      step.castShadow = true;
      root.add(step);
      addCollider(sx - 0.37, sx + 0.37, 0, topY, -2.6, 0.2, { climbable: true });
    }

    addShippingContainer(-4.5, 0, 5.5, 4.4, 2.5, 2.3, 'blue');
    addShippingContainer(5.0, 0, 5.5, 4.4, 2.5, 2.3, 'red');
    addBarrel(0.2, 0, 5.2, true);
    addBarrier(0, 0, 0.5, 3.4, true);

    const gantry = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.55, 0.6), mats.steelGirder);
    gantry.position.set(0, 6.2, 11.0);
    root.add(gantry);
  } else if (isInferno) {
    // de_inferno: Tuscan Fountain Plaza + Bell Tower + Banana Arches + Apartments Balcony
    // Central Multi-Tier Fountain in Mid
    const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.62, 12), mats.tuscanTrim);
    basinOuter.position.set(0, 0.31, -2.5);
    basinOuter.castShadow = true;
    basinOuter.receiveShadow = true;
    const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.12, 12), mats.waterBasin);
    basinWater.position.set(0, 0.58, -2.5);
    const spirePed = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.5, 10), mats.tuscanLight);
    spirePed.position.set(0, 1.15, -2.5);
    const spireBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.45, 0.32, 10), mats.tuscanTrim);
    spireBowl.position.set(0, 1.9, -2.5);
    root.add(basinOuter, basinWater, spirePed, spireBowl);
    addCollider(-2.8, 2.8, 0, 0.7, -5.3, 0.3, { climbable: true, minimapKind: 'crate' });

    // Twin Tuscan Pergola Arches across Mid & Banana entry
    addArchway(0, 7.5, 7.2, 4.3, 1.6, 5.8, true);
    addWall(-6.5, 1.5, 1.6, 4.4, 5.5, mats.tuscanMid);
    addWall(6.5, 1.5, 1.6, 4.4, 5.5, mats.tuscanMid);

    // Tuscan Bell Tower overlooking A Long
    addWall(15.5, 17.5, 3.6, 9.8, 3.6, mats.tuscanLight);
    const bellRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.5, 4), mats.terracottaRoof);
    bellRoof.rotation.y = Math.PI / 4;
    bellRoof.position.set(15.5, 11.2, 17.5);
    root.add(bellRoof);

    // Elevated Apartments Catwalk overlooking Bombsite A
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 13.0), mats.tuscanTrim);
    balcony.position.set(27.0, 2.4, -2.0);
    balcony.castShadow = true;
    balcony.receiveShadow = true;
    root.add(balcony);
    addCollider(25.4, 28.6, 2.2, 2.6, -8.5, 4.5, { minimapKind: 'elevated' });
    for (let s = 0; s < 6; s++) {
      const topY = ((s + 1) / 6) * 2.55;
      const sz = 8.4 - s * 0.65;
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, topY, 0.65), mats.curbStone);
      step.position.set(27.0, topY / 2, sz);
      step.castShadow = true;
      root.add(step);
      addCollider(25.7, 28.3, 0, topY, sz - 0.32, sz + 0.32, { climbable: true });
    }

    // Explosive red fuel barrels at Mid & Banana choke
    addBarrel(-15.5, 0, 1.5, true);
    addBarrel(4.8, 0, -5.5, true);
    addCrate(-4.2, 0, -11.5, 1.9, 1.6, 1.9, true);
    addSandbagBunker(0, 0, 3.0, 3.2, true);
    addCypressTree(-26.5, 22.5, 8.8);
    addCypressTree(26.5, 22.5, 9.2);
    addCypressTree(-26.5, -22.5, 8.6);
    addCypressTree(26.5, -22.5, 9.0);
  } else {
    // de_aztec: Stepped Stone Temple Courtyard + Water Basin + Suspension Bridge + Obelisks
    const pool = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.08, 6.4), mats.waterBasin);
    pool.position.set(0, 0.02, -1.5);
    pool.receiveShadow = true;
    root.add(pool);

    const stoneBridge = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.36, 10.5), wallLight);
    stoneBridge.position.set(0, 0.18, -1.5);
    stoneBridge.castShadow = true;
    stoneBridge.receiveShadow = true;
    root.add(stoneBridge);
    addCollider(-3.2, 3.2, 0, 0.36, -6.75, 3.75, { climbable: true, minimapKind: 'elevated' });

    for (const [px, pz] of [
      [-6.5, 7.5],
      [6.5, 7.5],
      [-6.5, -10.5],
      [6.5, -10.5],
    ]) {
      addWall(px, pz, 1.8, 4.8, 1.8, wallMid);
      const goldCap = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.32, 2.0), mats.goldAccent);
      goldCap.position.set(px, 5.2, pz);
      root.add(goldCap);
    }
    addCrate(0, 0.36, -1.5, 1.7, 1.4, 1.7, true);
    addBarrel(-15.5, 0, 2.0, true);
    addPalmTree(-26.5, 23.0, 8.2);
    addPalmTree(26.5, 23.0, 8.0);
    addPalmTree(-26.5, -22.0, 7.8);
    addPalmTree(26.5, -22.0, 8.4);
  }

  // 7. 3D C4 BOMB PACKAGE (moves dynamically to planted Site A or Site B)
  const bombSites: Record<BombSiteId, Vec3Like> = {
    A: { x: 20.0, y: 0.4, z: -11.0 },
    B: { x: -20.0, y: 0.4, z: -11.0 },
  };

  const c4Group = new THREE.Group();
  c4Group.position.set(bombSites.A.x, bombSites.A.y, bombSites.A.z);
  const c4Body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.28), mats.c4Package);
  c4Body.position.y = 0.07;
  c4Body.castShadow = true;
  const c4Keypad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.16), mats.gunmetalDark);
  c4Keypad.position.set(-0.08, 0.15, 0);
  const c4Strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.29), mats.brassShell);
  c4Strap.position.set(0.12, 0.075, 0);
  const c4Antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6), mats.gunmetalSteel);
  c4Antenna.position.set(0.16, 0.24, -0.09);
  const c4LedMesh = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mats.c4LedRed);
  c4LedMesh.position.set(0.08, 0.17, 0.06);
  const c4RingMesh = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.02, 6, 18), mats.c4LedAmber);
  c4RingMesh.rotation.x = Math.PI / 2;
  c4RingMesh.position.y = 0.03;
  c4Group.add(c4Body, c4Keypad, c4Strap, c4Antenna, c4LedMesh, c4RingMesh);
  c4Group.visible = false;
  root.add(c4Group);

  // 7b. CT SPAWN TACTICAL RADAR WATCHTOWER (Pure 3D Composite + Rotating Dish)
  const radarTower = new THREE.Group();
  radarTower.position.set(-10.8, 0, 28.4);
  for (const [lx, lz] of [
    [-0.55, -0.55],
    [0.55, -0.55],
    [-0.55, 0.55],
    [0.55, 0.55],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6.2, 6), mats.steelGirder);
    leg.position.set(lx, 3.1, lz);
    leg.castShadow = true;
    radarTower.add(leg);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.18, 1.5), mats.concreteDark);
  deck.position.y = 6.2;
  radarTower.add(deck);
  const radarDish = new THREE.Group();
  radarDish.position.set(0, 6.85, 0);
  const dishPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.6, 8), mats.gunmetalDark);
  dishPedestal.position.y = -0.3;
  const dishBowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
    mats.radarDishMat,
  );
  dishBowl.rotation.x = Math.PI * 0.65;
  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.6, 6), mats.gunmetalSteel);
  feedHorn.rotation.x = Math.PI * 0.15;
  feedHorn.position.set(0, 0.25, 0.28);
  const tipBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), mats.beaconEmissive);
  tipBeacon.position.set(0, 0.42, 0.44);
  radarDish.add(dishPedestal, dishBowl, feedHorn, tipBeacon);
  radarTower.add(radarDish);
  root.add(radarTower);
  addCollider(-11.6, -10.0, 0, 6.3, 27.6, 29.2, { minimapKind: 'crate' });

  // 7c. DRIFTING 3D SKY CLOUDS (Multi-lobe low-poly Icosahedron clusters)
  const skyClouds: THREE.Group[] = [];
  const cloudGeo = new THREE.IcosahedronGeometry(1, 1);
  for (let c = 0; c < 7; c++) {
    const cloud = new THREE.Group();
    const angle = (c / 7) * Math.PI * 2;
    const dist = 42 + (c % 3) * 18;
    cloud.position.set(Math.cos(angle) * dist, 30 + (c % 3) * 4.5, Math.sin(angle) * dist);
    const lobes = 4 + (c % 2);
    for (let l = 0; l < lobes; l++) {
      const puff = new THREE.Mesh(cloudGeo, mats.skyCloud);
      const sx = 3.2 + ((c + l) % 3) * 1.4;
      const sy = 1.6 + (l % 2) * 0.7;
      const sz = 2.6 + ((c * 2 + l) % 3) * 1.1;
      puff.scale.set(sx, sy, sz);
      puff.position.set((l - (lobes - 1) / 2) * 3.1, (l % 2) * 0.7, ((l * 3) % 2 - 0.5) * 1.6);
      cloud.add(puff);
    }
    root.add(cloud);
    skyClouds.push(cloud);
  }

  // 8. OUTER PERIMETER CLIFFS / MESAS
  const mesaGeo = new THREE.DodecahedronGeometry(1, 0);
  const mesaCount = 26;
  const mesaInst = new THREE.InstancedMesh(mesaGeo, rockMat, mesaCount);
  mesaInst.receiveShadow = true;
  for (let i = 0; i < mesaCount; i++) {
    const angle = (i / mesaCount) * Math.PI * 2;
    const dist = 54 + (i % 4) * 10;
    dummy.position.set(Math.cos(angle) * dist, 3.8 + (i % 3) * 2.5, Math.sin(angle) * dist);
    dummy.rotation.set((i % 3) * 0.2, angle, (i % 2) * 0.15);
    dummy.scale.set(9 + (i % 5) * 3.5, 8.5 + (i % 4) * 4.2, 8 + (i % 3) * 3.2);
    dummy.updateMatrix();
    mesaInst.setMatrixAt(i, dummy.matrix);
  }
  mesaInst.instanceMatrix.needsUpdate = true;
  mesaInst.computeBoundingSphere();
  root.add(mesaInst);

  // 9. CALLOUT ZONES & AUTHENTIC CS SPAWNS (CT Spawn vs T Spawn / A Site / B Site / Mid)
  const zones: MapZone[] = [
    { name: 'CT SPAWN', minX: -13, maxX: 13, minZ: 19.5, maxZ: 32 },
    { name: 'T SPAWN', minX: -13, maxX: 13, minZ: -32, maxZ: -21 },
    { name: 'BOMBSITE A', minX: 12.2, maxX: 30, minZ: -22, maxZ: -1 },
    { name: 'BOMBSITE B', minX: -30, maxX: -12.2, minZ: -22, maxZ: -1 },
    { name: isInferno ? 'APARTMENTS / A' : 'LONG A', minX: 12.2, maxX: 30, minZ: -1, maxZ: 32 },
    { name: isInferno ? 'BANANA / B' : 'B TUNNELS', minX: -30, maxX: -12.2, minZ: -1, maxZ: 32 },
    { name: isInferno ? 'FOUNTAIN MID' : 'MID', minX: -12.2, maxX: 12.2, minZ: -21, maxZ: 19.5 },
  ];

  const ctPlayerSpawn: Vec3Like = { x: 0, y: 0, z: 25.5 };
  const ctPlayerYaw = 0;
  const tPlayerSpawn: Vec3Like = { x: 0, y: 0, z: -26.5 };
  const tPlayerYaw = Math.PI;

  const ctSpawns: BotSpawnDef[] = [
    { position: { x: -3.4, y: 0, z: 24.5 }, archetype: 'defender', patrolTarget: { x: 18.0, y: 0, z: -2.0 } },
    { position: { x: 3.4, y: 0, z: 24.5 }, archetype: 'defender', patrolTarget: { x: -18.0, y: 0, z: -2.0 } },
  ];

  const tAllySpawns: BotSpawnDef[] = [
    { position: { x: -3.4, y: 0, z: -26.0 }, archetype: 'rusher', patrolTarget: { x: 18.0, y: 0.4, z: -11.0 } },
    { position: { x: 3.4, y: 0, z: -26.0 }, archetype: 'defender', patrolTarget: { x: -18.0, y: 0.4, z: -11.0 } },
  ];

  // Hostile T bots (when player is CT)
  const botSpawns: BotSpawnDef[] = [
    { position: { x: 20.5, y: 0.4, z: -12.8 }, archetype: 'defender', patrolTarget: { x: 17.0, y: 0.4, z: -7.5 } },
    { position: { x: -20.5, y: 0.4, z: -12.8 }, archetype: 'defender', patrolTarget: { x: -17.0, y: 0.4, z: -7.5 } },
    { position: { x: 7.2, y: 0, z: -24.5 }, archetype: 'sniper', patrolTarget: { x: 4.5, y: 0, z: -18.0 } },
    { position: { x: 5.5, y: 0, z: -26.5 }, archetype: 'rusher', patrolTarget: { x: 16.5, y: 0, z: 3.5 } },
    { position: { x: -5.5, y: 0, z: -26.5 }, archetype: 'rusher', patrolTarget: { x: -16.5, y: 0, z: 3.5 } },
    { position: { x: -7.2, y: 0, z: -15.5 }, archetype: 'defender', patrolTarget: { x: -4.2, y: 0, z: -9.5 } },
  ];

  // Hostile CT Defenders (when player deploys as Terrorist)
  const ctDefenderSpawns: BotSpawnDef[] = [
    { position: { x: 20.5, y: 0.4, z: -9.0 }, archetype: 'defender', patrolTarget: { x: 20.0, y: 0.4, z: -14.0 } },
    { position: { x: -20.5, y: 0.4, z: -9.0 }, archetype: 'defender', patrolTarget: { x: -20.0, y: 0.4, z: -14.0 } },
    { position: { x: 6.0, y: 0, z: 22.5 }, archetype: 'sniper', patrolTarget: { x: 3.5, y: 0, z: 14.0 } },
    { position: { x: -5.5, y: 0, z: 24.5 }, archetype: 'rusher', patrolTarget: { x: -16.0, y: 0, z: 4.5 } },
    { position: { x: 5.5, y: 0, z: 24.5 }, archetype: 'rusher', patrolTarget: { x: 16.0, y: 0, z: 4.5 } },
    { position: { x: -4.2, y: 0, z: 14.5 }, archetype: 'defender', patrolTarget: { x: 2.5, y: 0, z: 10.5 } },
  ];

  return {
    mapId,
    root,
    colliders,
    explosiveBarrels,
    playerSpawn: ctPlayerSpawn,
    playerYaw: ctPlayerYaw,
    ctPlayerSpawn,
    ctPlayerYaw,
    tPlayerSpawn,
    tPlayerYaw,
    botSpawns,
    ctSpawns,
    ctDefenderSpawns,
    tAllySpawns,
    minimapBoxes,
    bombSites,
    zones,
    c4Group,
    c4LedMesh,
    c4RingMesh,
    radarDish,
    skyClouds,
    skyConfig,
  };
}
