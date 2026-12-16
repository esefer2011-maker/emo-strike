import * as THREE from 'three';
import type { MaterialPalette } from './materials';
import type { AABB, BotArchetype, TeamSide } from './types';

export interface BotModelRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headMesh: THREE.Object3D;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponGroup: THREE.Group;
  muzzleFlash: THREE.Mesh;
  laserBeam: THREE.Mesh | null;
  c4PackGroup: THREE.Group;
  flashMaterials: THREE.MeshStandardMaterial[];
  dispose: () => void;
}

export function buildBotModel(
  archetype: BotArchetype,
  mats: MaterialPalette,
  team: TeamSide = 't',
): BotModelRig {
  const root = new THREE.Group();
  const flashMaterials: THREE.MeshStandardMaterial[] = [];

  const palette =
    team === 'ct'
      ? { jacket: 0x263b54, pants: 0x1f2b3a, vest: 0x18202a, helmet: 0x1c2b3d, visor: 0x38bdf8 }
      : archetype === 'rusher'
        ? { jacket: 0x613928, pants: 0x3b352c, vest: 0x23262b, helmet: 0x7c2d20, visor: 0xf97316 }
        : archetype === 'sniper'
          ? { jacket: 0x304537, pants: 0x262c28, vest: 0x1a201d, helmet: 0x233329, visor: 0x38bdf8 }
          : { jacket: 0x3a4350, pants: 0x262b33, vest: 0x1c2026, helmet: 0x2a313d, visor: 0xfacc15 };

  const jacketMat = new THREE.MeshStandardMaterial({ color: palette.jacket, roughness: 0.85, metalness: 0.05 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: palette.pants, roughness: 0.88, metalness: 0.03 });
  const vestMat = new THREE.MeshStandardMaterial({ color: palette.vest, roughness: 0.62, metalness: 0.2 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: palette.helmet, roughness: 0.45, metalness: 0.28 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: palette.visor,
    roughness: 0.14,
    metalness: 0.78,
    emissive: palette.visor,
    emissiveIntensity: 0.35,
  });
  flashMaterials.push(jacketMat, pantsMat, vestMat, helmetMat);

  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.86, 0);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.2), pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.22), vestMat);
    kneePad.position.set(0, -0.42, 0.01);
    legPivot.add(kneePad);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.18), pantsMat);
    shin.position.y = -0.61;
    shin.castShadow = true;
    legPivot.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.26), mats.gloveFabric);
    boot.position.set(0, -0.8, 0.03);
    boot.castShadow = true;
    legPivot.add(boot);

    return legPivot;
  };

  const leftLeg = makeLeg(-0.12);
  const rightLeg = makeLeg(0.12);
  root.add(leftLeg, rightLeg);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.88, 0);
  root.add(torsoGroup);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.26), pantsMat);
  pelvis.position.y = 0.04;
  torsoGroup.add(pelvis);

  const beltPouchL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.14), vestMat);
  beltPouchL.position.set(-0.23, 0.07, 0.02);
  const beltPouchR = beltPouchL.clone();
  beltPouchR.position.x = 0.23;
  torsoGroup.add(beltPouchL, beltPouchR);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.48, 0.26), jacketMat);
  chest.position.y = 0.34;
  chest.castShadow = true;
  torsoGroup.add(chest);

  const plateFront = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.3), vestMat);
  plateFront.position.set(0, 0.35, 0.01);
  plateFront.castShadow = true;
  torsoGroup.add(plateFront);

  // Chest rig mag pouches
  for (let m = -1; m <= 1; m++) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.13, 0.05), helmetMat);
    pouch.position.set(m * 0.11, 0.28, 0.17);
    torsoGroup.add(pouch);
  }

  if (archetype !== 'rusher') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.14), vestMat);
    pack.position.set(0, 0.36, -0.18);
    torsoGroup.add(pack);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.35, 6), mats.gunmetalSteel);
    antenna.position.set(0.1, 0.65, -0.2);
    torsoGroup.add(antenna);
  }

  // Articulated shoulders + forearms holding weapon
  const shoulderPadL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.18), vestMat);
  shoulderPadL.position.set(-0.29, 0.52, 0);
  const shoulderPadR = shoulderPadL.clone();
  shoulderPadR.position.x = 0.29;
  torsoGroup.add(shoulderPadL, shoulderPadR);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), jacketMat);
  armL.position.set(-0.22, 0.38, 0.16);
  armL.rotation.x = -1.08;
  armL.rotation.z = 0.45;
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), jacketMat);
  armR.position.set(0.24, 0.38, 0.14);
  armR.rotation.x = -1.12;
  armR.rotation.z = -0.15;
  torsoGroup.add(armL, armR);

  // Head + Helmet / Keffiyeh + Goggles
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0.02);
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 8), mats.skinTone);
  neck.position.y = -0.05;
  headGroup.add(neck);

  const balaclava = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.24), jacketMat);
  balaclava.position.y = 0.06;
  balaclava.castShadow = true;
  headGroup.add(balaclava);

  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.28), helmetMat);
  helmet.position.set(0, 0.14, -0.01);
  helmet.castShadow = true;
  headGroup.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.065, 0.06), visorMat);
  visor.position.set(0, 0.08, 0.12);
  headGroup.add(visor);

  if (team === 'ct') {
    const commBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.11, 6), mats.gunmetalSteel);
    commBoom.rotation.x = Math.PI / 2;
    commBoom.position.set(-0.115, 0.01, 0.09);
    headGroup.add(commBoom);
  }

  // 3D C4 Explosive Pack on Back (shown when T bot is the Bomb Carrier)
  const c4PackGroup = new THREE.Group();
  c4PackGroup.position.set(0, 0.36, -0.2);
  const c4PackBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.12), mats.c4Package);
  const c4StrapH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.13), mats.brassShell);
  c4StrapH.position.y = 0.05;
  const c4Beacon = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mats.c4LedAmber);
  c4Beacon.position.set(0, 0.13, -0.065);
  c4PackGroup.add(c4PackBody, c4StrapH, c4Beacon);
  c4PackGroup.visible = false;
  torsoGroup.add(c4PackGroup);

  // Third-person 3D Weapon Model held across chest
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0.12, 0.36, 0.32);
  torsoGroup.add(weaponGroup);

  const wBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.08, archetype === 'sniper' ? 0.56 : 0.38),
    mats.gunmetalDark,
  );
  weaponGroup.add(wBody);

  const wBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.014, archetype === 'sniper' ? 0.52 : 0.32, 8),
    mats.gunmetalSteel,
  );
  wBarrel.rotation.x = Math.PI / 2;
  wBarrel.position.set(0, 0.01, archetype === 'sniper' ? 0.48 : 0.32);
  weaponGroup.add(wBarrel);

  if (archetype === 'sniper' && team === 't') {
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 8), mats.gunmetalSteel);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.068, 0.04);
    weaponGroup.add(scope);
  } else {
    const mag = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.14, 0.06),
      team === 'ct' ? mats.gunmetalSteel : mats.weaponWood,
    );
    mag.position.set(0, -0.09, 0.08);
    mag.rotation.x = team === 'ct' ? 0.05 : 0.2;
    weaponGroup.add(mag);
    if (team === 'ct') {
      const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8), mats.gunmetalDark);
      suppressor.rotation.x = Math.PI / 2;
      suppressor.position.set(0, 0.01, 0.45);
      weaponGroup.add(suppressor);
    }
  }

  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
    mats.muzzleEmissive,
  );
  muzzleFlash.position.set(0, 0.01, archetype === 'sniper' ? 0.76 : 0.5);
  muzzleFlash.visible = false;
  weaponGroup.add(muzzleFlash);

  let laserBeam: THREE.Mesh | null = null;
  if (archetype === 'sniper') {
    const beamGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 6);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, 0.5);
    laserBeam = new THREE.Mesh(beamGeo, mats.laserRed);
    laserBeam.position.set(0, 0.02, 0.5);
    laserBeam.visible = false;
    weaponGroup.add(laserBeam);
  }

  const ownedMats = [jacketMat, pantsMat, vestMat, helmetMat, visorMat];
  return {
    root,
    torsoGroup,
    headMesh: headGroup,
    leftLeg,
    rightLeg,
    weaponGroup,
    muzzleFlash,
    laserBeam,
    c4PackGroup,
    flashMaterials,
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry?.dispose();
        }
      });
      for (const m of ownedMats) m.dispose();
    },
  };
}

export function getBotHitboxes(
  botId: number,
  x: number,
  y: number,
  z: number,
): { head: AABB; body: AABB } {
  return {
    head: {
      id: `bot_${botId}_head`,
      minX: x - 0.21,
      maxX: x + 0.21,
      minY: y + 1.44,
      maxY: y + 1.84,
      minZ: z - 0.21,
      maxZ: z + 0.21,
    },
    body: {
      id: `bot_${botId}_body`,
      minX: x - 0.35,
      maxX: x + 0.35,
      minY: y + 0.05,
      maxY: y + 1.44,
      minZ: z - 0.35,
      maxZ: z + 0.35,
    },
  };
}
