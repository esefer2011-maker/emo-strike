import * as THREE from 'three';
import type { MaterialPalette } from './materials';
import type { WeaponId } from './types';

export interface ViewModelRig {
  root: THREE.Group;
  weaponPivot: THREE.Group;
  muzzlePoint: THREE.Object3D;
  muzzleFlash: THREE.Group;
  magazinePart: THREE.Object3D | null;
  slideOrBolt: THREE.Object3D | null;
}

function createExtrudedShape(
  pts: Array<[number, number]>,
  depth: number,
  bevel = 0.004,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function buildFirstPersonArms(mats: MaterialPalette, mode: 'rifle' | 'pistol' | 'melee'): THREE.Group {
  const arms = new THREE.Group();

  const makeArm = (
    shoulderPos: [number, number, number],
    elbowPos: [number, number, number],
    handPos: [number, number, number],
    isLeft: boolean,
  ) => {
    const armGroup = new THREE.Group();
    const s = new THREE.Vector3(...shoulderPos);
    const e = new THREE.Vector3(...elbowPos);
    const h = new THREE.Vector3(...handPos);

    // Upper sleeve (shoulder -> elbow)
    const dir1 = new THREE.Vector3().subVectors(e, s);
    const upperSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.06, dir1.length(), 10),
      mats.sleeveCamo,
    );
    upperSleeve.position.copy(s).lerp(e, 0.5);
    upperSleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir1.clone().normalize());
    armGroup.add(upperSleeve);

    // Forearm sleeve (elbow -> wrist)
    const dir2 = new THREE.Vector3().subVectors(h, e);
    const foreLen = dir2.length();
    const foreSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.052, foreLen * 0.8, 10),
      mats.sleeveCamo,
    );
    foreSleeve.position.copy(e).lerp(h, 0.4);
    foreSleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir2.clone().normalize());
    armGroup.add(foreSleeve);

    // Rolled sleeve cuff + tactical watch on left wrist
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.043, 0.045, 0.036, 10),
      mats.gloveFabric,
    );
    cuff.position.copy(e).lerp(h, 0.8);
    cuff.quaternion.copy(foreSleeve.quaternion);
    armGroup.add(cuff);

    if (isLeft) {
      const watch = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.034), mats.gunmetalSteel);
      watch.position.copy(e).lerp(h, 0.8).add(new THREE.Vector3(0, 0.034, 0));
      armGroup.add(watch);
    }

    // Articulated Gloved Palm + Knuckle Armor + Wrapped Fingers
    const handDir = dir2.clone().normalize();
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.054, 0.088), mats.gloveFabric);
    palm.position.copy(h);
    palm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), handDir);
    armGroup.add(palm);

    const knuckleGuard = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.018, 0.034), mats.gunmetalDark);
    knuckleGuard.position.copy(h).add(new THREE.Vector3(0, 0.025, 0));
    knuckleGuard.quaternion.copy(palm.quaternion);
    armGroup.add(knuckleGuard);

    for (let f = -1; f <= 1; f++) {
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.055, 6), mats.gloveFabric);
      finger.rotation.z = Math.PI / 2;
      finger.position.copy(h).add(new THREE.Vector3(isLeft ? 0.028 : -0.024, -0.01, f * 0.018));
      armGroup.add(finger);
    }

    return armGroup;
  };

  if (mode === 'rifle') {
    arms.add(makeArm([0.24, -0.24, 0.42], [0.16, -0.22, 0.24], [0.005, -0.07, 0.085], false));
    arms.add(makeArm([-0.34, -0.26, 0.34], [-0.18, -0.18, 0.02], [-0.018, -0.03, -0.24], true));
  } else if (mode === 'pistol') {
    arms.add(makeArm([0.22, -0.24, 0.42], [0.12, -0.2, 0.2], [0.004, -0.065, 0.038], false));
    arms.add(makeArm([-0.24, -0.25, 0.38], [-0.12, -0.2, 0.18], [-0.018, -0.075, 0.03], true));
  } else {
    arms.add(makeArm([0.24, -0.24, 0.4], [0.14, -0.19, 0.18], [0.0, -0.04, -0.02], false));
    arms.add(makeArm([-0.3, -0.32, 0.35], [-0.22, -0.26, 0.16], [-0.16, -0.16, 0.04], true));
  }

  return arms;
}

function createMuzzleFlash(mats: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  const finGeo = new THREE.ConeGeometry(0.042, 0.18, 4);
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(finGeo, mats.muzzleEmissive);
    fin.rotation.z = (i * Math.PI) / 3;
    fin.rotation.x = Math.PI / 2;
    group.add(fin);
  }
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), mats.muzzleEmissive);
  group.add(core);
  group.visible = false;
  return group;
}

export function buildWeaponViewModel(weaponId: WeaponId, mats: MaterialPalette): ViewModelRig {
  const root = new THREE.Group();
  const weaponPivot = new THREE.Group();
  // Slight classic CS 1.6 inward cant for authentic viewmodel silhouette
  weaponPivot.rotation.y = 0.045;
  root.add(weaponPivot);

  const muzzlePoint = new THREE.Object3D();
  const muzzleFlash = createMuzzleFlash(mats);
  let magazinePart: THREE.Object3D | null = null;
  let slideOrBolt: THREE.Object3D | null = null;

  if (weaponId === 'ak47') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.088, 0.34), mats.gunmetalDark);
    weaponPivot.add(receiver);

    const dustCover = new THREE.Mesh(
      new THREE.CylinderGeometry(0.027, 0.028, 0.28, 10, 1, false, 0, Math.PI),
      mats.gunmetalSteel,
    );
    dustCover.rotation.z = Math.PI / 2;
    dustCover.rotation.y = Math.PI / 2;
    dustCover.position.set(0, 0.042, 0.01);
    weaponPivot.add(dustCover);

    // Ribbed dust cover ridges
    for (let r = 0; r < 5; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.008, 0.012), mats.gunmetalDark);
      rib.position.set(0, 0.068, -0.08 + r * 0.045);
      weaponPivot.add(rib);
    }

    const stock = new THREE.Mesh(
      createExtrudedShape(
        [
          [-0.14, 0.02],
          [0.14, 0.035],
          [0.14, -0.025],
          [-0.14, -0.06],
        ],
        0.042,
      ),
      mats.weaponWood,
    );
    stock.rotation.y = Math.PI / 2;
    stock.position.set(0, -0.018, 0.29);
    weaponPivot.add(stock);

    const handguardLower = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.052, 0.24), mats.weaponWood);
    handguardLower.position.set(0, -0.004, -0.28);
    weaponPivot.add(handguardLower);

    const handguardUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10), mats.weaponWood);
    handguardUpper.rotation.x = Math.PI / 2;
    handguardUpper.position.set(0, 0.036, -0.28);
    weaponPivot.add(handguardUpper);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.115, 0.055), mats.weaponPolymer);
    grip.position.set(0, -0.085, 0.1);
    grip.rotation.x = -0.32;
    weaponPivot.add(grip);

    const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 10, Math.PI), mats.gunmetalDark);
    triggerGuard.rotation.y = Math.PI / 2;
    triggerGuard.rotation.z = Math.PI;
    triggerGuard.position.set(0, -0.05, 0.04);
    weaponPivot.add(triggerGuard);

    const magGroup = new THREE.Group();
    const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.072), mats.gunmetalSteel);
    magTop.position.set(0, -0.09, -0.06);
    magTop.rotation.x = 0.18;
    const magBot = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.12, 0.07), mats.gunmetalSteel);
    magBot.position.set(0, -0.18, -0.095);
    magBot.rotation.x = 0.42;
    magGroup.add(magTop, magBot);
    weaponPivot.add(magGroup);
    magazinePart = magGroup;

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.44, 10), mats.gunmetalDark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.01, -0.52);
    weaponPivot.add(barrel);

    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 10), mats.gunmetalSteel);
    gasTube.rotation.x = Math.PI / 2;
    gasTube.position.set(0, 0.036, -0.36);
    weaponPivot.add(gasTube);

    const frontSightBase = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.055, 0.025), mats.gunmetalDark);
    frontSightBase.position.set(0, 0.038, -0.66);
    weaponPivot.add(frontSightBase);

    const sightHood = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0035, 6, 12, Math.PI * 1.4), mats.gunmetalDark);
    sightHood.position.set(0, 0.068, -0.66);
    sightHood.rotation.z = -0.6;
    weaponPivot.add(sightHood);

    const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.014, 0.048, 10), mats.gunmetalSteel);
    muzzleBrake.rotation.x = Math.PI / 2;
    muzzleBrake.position.set(0, 0.01, -0.75);
    weaponPivot.add(muzzleBrake);

    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.016, 0.065), mats.gunmetalSteel);
    bolt.position.set(0.028, 0.02, -0.04);
    weaponPivot.add(bolt);
    slideOrBolt = bolt;

    const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.022, 0.035), mats.gunmetalDark);
    rearSight.position.set(0, 0.055, -0.13);
    weaponPivot.add(rearSight);

    muzzlePoint.position.set(0, 0.01, -0.79);
    weaponPivot.add(muzzlePoint);
    muzzleFlash.position.copy(muzzlePoint.position);
    weaponPivot.add(muzzleFlash);
    weaponPivot.add(buildFirstPersonArms(mats, 'rifle'));
  } else if (weaponId === 'm4a1') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.084, 0.32), mats.gunmetalDark);
    weaponPivot.add(receiver);

    // Top Picatinny rail + 8 discrete 3D rail notches
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.34), mats.gunmetalSteel);
    rail.position.set(0, 0.048, -0.04);
    weaponPivot.add(rail);
    for (let i = 0; i < 8; i++) {
      const notch = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.008, 0.016), mats.gunmetalDark);
      notch.position.set(0, 0.056, -0.18 + i * 0.038);
      weaponPivot.add(notch);
    }

    // Open-frame Holographic Reflex Sight with glowing 3D red reticle dot
    const opticMount = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.018, 0.075), mats.gunmetalDark);
    opticMount.position.set(0, 0.064, 0.02);
    weaponPivot.add(opticMount);

    const hoodL = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.036, 0.065), mats.gunmetalSteel);
    hoodL.position.set(-0.018, 0.088, 0.02);
    const hoodR = hoodL.clone();
    hoodR.position.x = 0.018;
    const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.043, 0.008, 0.065), mats.gunmetalSteel);
    hoodTop.position.set(0, 0.106, 0.02);
    weaponPivot.add(hoodL, hoodR, hoodTop);

    const opticGlass = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.004), mats.scopeLens);
    opticGlass.position.set(0, 0.088, 0.005);
    weaponPivot.add(opticGlass);

    const reticle = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 6, 6), mats.reticleDot);
    reticle.position.set(0, 0.088, 0.012);
    weaponPivot.add(reticle);

    // Quad-rail RIS handguard + vent ribs
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.058, 0.25), mats.weaponPolymer);
    handguard.position.set(0, 0.006, -0.28);
    weaponPivot.add(handguard);
    for (let v = 0; v < 5; v++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.018, 0.018), mats.gunmetalSteel);
      vent.position.set(0, 0.008, -0.2 - v * 0.04);
      weaponPivot.add(vent);
    }

    // Barrel + M4A1 Silencer
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.2, 10), mats.gunmetalSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.008, -0.48);
    weaponPivot.add(barrel);

    const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.22, 14), mats.gunmetalDark);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.008, -0.66);
    weaponPivot.add(suppressor);

    const supRing = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.025, 14), mats.gunmetalSteel);
    supRing.rotation.x = Math.PI / 2;
    supRing.position.set(0, 0.008, -0.56);
    weaponPivot.add(supRing);

    const bufferTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 10), mats.gunmetalSteel);
    bufferTube.rotation.x = Math.PI / 2;
    bufferTube.position.set(0, 0.01, 0.26);
    weaponPivot.add(bufferTube);

    const stockBody = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.11, 0.16), mats.weaponPolymer);
    stockBody.position.set(0, -0.015, 0.31);
    weaponPivot.add(stockBody);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.11, 0.052), mats.weaponPolymer);
    grip.position.set(0, -0.082, 0.09);
    grip.rotation.x = -0.3;
    weaponPivot.add(grip);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.17, 0.068), mats.gunmetalSteel);
    mag.position.set(0, -0.115, -0.065);
    mag.rotation.x = 0.12;
    weaponPivot.add(mag);
    magazinePart = mag;

    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.055), mats.gunmetalSteel);
    bolt.position.set(0.029, 0.018, -0.02);
    weaponPivot.add(bolt);
    slideOrBolt = bolt;

    muzzlePoint.position.set(0, 0.008, -0.78);
    weaponPivot.add(muzzlePoint);
    muzzleFlash.position.copy(muzzlePoint.position);
    muzzleFlash.scale.setScalar(0.42);
    weaponPivot.add(muzzleFlash);
    weaponPivot.add(buildFirstPersonArms(mats, 'rifle'));
  } else if (weaponId === 'awp') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.085, 0.56), mats.grenadeOlive);
    chassis.position.set(0, -0.008, -0.04);
    weaponPivot.add(chassis);

    const thumbholeStock = new THREE.Mesh(
      createExtrudedShape(
        [
          [-0.15, 0.03],
          [0.15, 0.03],
          [0.15, -0.04],
          [0.02, -0.03],
          [-0.15, -0.075],
        ],
        0.048,
      ),
      mats.grenadeOlive,
    );
    thumbholeStock.rotation.y = Math.PI / 2;
    thumbholeStock.position.set(0, -0.018, 0.32);
    weaponPivot.add(thumbholeStock);

    const cheekRest = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.024, 0.12), mats.weaponPolymer);
    cheekRest.position.set(0, 0.028, 0.28);
    weaponPivot.add(cheekRest);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.62, 12), mats.gunmetalDark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.014, -0.58);
    weaponPivot.add(barrel);

    const muzzleBrake = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.036, 0.075), mats.gunmetalSteel);
    muzzleBrake.position.set(0, 0.014, -0.9);
    weaponPivot.add(muzzleBrake);

    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 14), mats.gunmetalDark);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.078, -0.04);
    weaponPivot.add(scopeTube);

    const turretTop = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.022, 10), mats.gunmetalSteel);
    turretTop.position.set(0, 0.106, -0.03);
    const turretSide = turretTop.clone();
    turretSide.rotation.z = Math.PI / 2;
    turretSide.position.set(0.028, 0.078, -0.03);
    weaponPivot.add(turretTop, turretSide);

    const scopeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.024, 0.09, 14), mats.gunmetalDark);
    scopeBell.rotation.x = Math.PI / 2;
    scopeBell.position.set(0, 0.078, -0.23);
    weaponPivot.add(scopeBell);

    const scopeLensFront = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 14), mats.scopeLens);
    scopeLensFront.rotation.x = Math.PI / 2;
    scopeLensFront.position.set(0, 0.078, -0.275);
    weaponPivot.add(scopeLensFront);

    const scopeRingA = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.024, 12), mats.gunmetalSteel);
    scopeRingA.rotation.x = Math.PI / 2;
    scopeRingA.position.set(0, 0.078, 0.05);
    const scopeRingB = scopeRingA.clone();
    scopeRingB.position.z = -0.12;
    weaponPivot.add(scopeRingA, scopeRingB);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.095, 0.095), mats.gunmetalDark);
    mag.position.set(0, -0.075, -0.09);
    weaponPivot.add(mag);
    magazinePart = mag;

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.065, 8), mats.gunmetalSteel);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0.035, 0.03, 0.06);
    weaponPivot.add(bolt);
    slideOrBolt = bolt;

    const bipodL = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), mats.gunmetalSteel);
    bipodL.rotation.x = Math.PI / 2;
    bipodL.position.set(-0.035, -0.045, -0.4);
    const bipodR = bipodL.clone();
    bipodR.position.x = 0.035;
    weaponPivot.add(bipodL, bipodR);

    muzzlePoint.position.set(0, 0.014, -0.95);
    weaponPivot.add(muzzlePoint);
    muzzleFlash.position.copy(muzzlePoint.position);
    muzzleFlash.scale.setScalar(1.35);
    weaponPivot.add(muzzleFlash);
    weaponPivot.add(buildFirstPersonArms(mats, 'rifle'));
  } else if (weaponId === 'deagle') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.044, 0.24), mats.gunmetalDark);
    frame.position.set(0, -0.015, -0.06);
    weaponPivot.add(frame);

    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.046, 0.27), mats.gunmetalSteel);
    slide.position.set(0, 0.022, -0.065);
    weaponPivot.add(slide);
    slideOrBolt = slide;

    const barrelTip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 10), mats.gunmetalDark);
    barrelTip.rotation.x = Math.PI / 2;
    barrelTip.position.set(0, 0.022, -0.2);
    weaponPivot.add(barrelTip);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.125, 0.058), mats.weaponPolymer);
    grip.position.set(0, -0.075, 0.035);
    grip.rotation.x = -0.28;
    weaponPivot.add(grip);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.105, 0.045), mats.gunmetalSteel);
    mag.position.set(0, -0.095, 0.038);
    mag.rotation.x = -0.28;
    weaponPivot.add(mag);
    magazinePart = mag;

    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.018), mats.gunmetalDark);
    frontSight.position.set(0, 0.05, -0.18);
    weaponPivot.add(frontSight);

    muzzlePoint.position.set(0, 0.022, -0.23);
    weaponPivot.add(muzzlePoint);
    muzzleFlash.position.copy(muzzlePoint.position);
    muzzleFlash.scale.setScalar(0.85);
    weaponPivot.add(muzzleFlash);
    weaponPivot.add(buildFirstPersonArms(mats, 'pistol'));
  } else if (weaponId === 'usp') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.21), mats.weaponPolymer);
    frame.position.set(0, -0.014, -0.05);
    weaponPivot.add(frame);

    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.038, 0.225), mats.gunmetalDark);
    slide.position.set(0, 0.018, -0.055);
    weaponPivot.add(slide);
    slideOrBolt = slide;

    const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.18, 12), mats.gunmetalSteel);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.016, -0.25);
    weaponPivot.add(suppressor);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.115, 0.05), mats.weaponPolymer);
    grip.position.set(0, -0.072, 0.03);
    grip.rotation.x = -0.26;
    weaponPivot.add(grip);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.095, 0.042), mats.gunmetalSteel);
    mag.position.set(0, -0.088, 0.032);
    mag.rotation.x = -0.26;
    weaponPivot.add(mag);
    magazinePart = mag;

    const rearSightL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.012), mats.gunmetalSteel);
    rearSightL.position.set(-0.009, 0.042, 0.045);
    const rearSightR = rearSightL.clone();
    rearSightR.position.x = 0.009;
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.012, 0.014), mats.gunmetalSteel);
    frontSight.position.set(0, 0.042, -0.155);
    weaponPivot.add(rearSightL, rearSightR, frontSight);

    muzzlePoint.position.set(0, 0.016, -0.35);
    weaponPivot.add(muzzlePoint);
    muzzleFlash.position.copy(muzzlePoint.position);
    muzzleFlash.scale.setScalar(0.36);
    weaponPivot.add(muzzleFlash);
    weaponPivot.add(buildFirstPersonArms(mats, 'pistol'));
  } else if (weaponId === 'mp5') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.074, 0.28), mats.gunmetalDark);
    weaponPivot.add(receiver);

    const cockingTube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 10), mats.gunmetalSteel);
    cockingTube.rotation.x = Math.PI / 2;
    cockingTube.position.set(0, 0.042, -0.2);
    weaponPivot.add(cockingTube);

    const handguard = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.21, 10), mats.weaponPolymer);
    handguard.rotation.x = Math.PI / 2;
    handguard.position.set(0, -0.002, -0.22);
    weaponPivot.add(handguard);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.011, 0.14, 10), mats.gunmetalDark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.01, -0.37);
    weaponPivot.add(barrel);

    // Classic MP5 Front Ring Hood + Rear Diopter Drum
    const ringHood = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0035, 6, 14), mats.gunmetalDark);
    ringHood.position.set(0, 0.056, -0.31);
    weaponPivot.add(ringHood);

    const rearDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.022, 10), mats.gunmetalSteel);
    rearDrum.position.set(0, 0.048, 0.06);
    weaponPivot.add(rearDrum);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.105, 0.05), mats.weaponPolymer);
    grip.position.set(0, -0.075, 0.08);
    grip.rotation.x = -0.28;
    weaponPivot.add(grip);

    // Curved 9mm stick magazine
    const magGroup = new THREE.Group();
    const magUpper = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.044), mats.gunmetalDark);
    magUpper.position.set(0, -0.088, -0.055);
    magUpper.rotation.x = 0.14;
    const magLower = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.105, 0.042), mats.gunmetalSteel);
    magLower.position.set(0, -0.175, -0.078);
    magLower.rotation.x = 0.34;
    magGroup.add(magUpper, magLower);
    weaponPivot.add(magGroup);
    magazinePart = magGroup;

    // Collapsible twin-rail steel stock
    for (const sx of [-0.022, 0.022]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.22), mats.gunmetalSteel);
      rail.position.set(sx, 0.012, 0.24);
      weaponPivot.add(rail);
    }
    const buttPad = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.095, 0.024), mats.weaponPolymer);
    buttPad.position.set(0, -0.01, 0.35);
    weaponPivot.add(buttPad);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.035, 8), mats.gunmetalSteel);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(-0.028, 0.042, -0.24);
    weaponPivot.add(bolt);
    slideOrBolt = bolt;

    muzzlePoint.position.set(0, 0.01, -0.45);
    weaponPivot.add(muzzlePoint);
    muzzleFlash.position.copy(muzzlePoint.position);
    muzzleFlash.scale.setScalar(0.7);
    weaponPivot.add(muzzleFlash);
    weaponPivot.add(buildFirstPersonArms(mats, 'rifle'));
  } else if (weaponId === 'm3') {
    // Leone M3 Super 90 12-Gauge Pump Shotgun
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.076, 0.26), mats.gunmetalDark);
    weaponPivot.add(receiver);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.56, 12), mats.gunmetalSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.022, -0.4);
    weaponPivot.add(barrel);

    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.48, 12), mats.gunmetalDark);
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, -0.01, -0.36);
    weaponPivot.add(magTube);

    // Ribbed Pump Forend
    const pumpGroup = new THREE.Group();
    const pumpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.19, 10), mats.weaponPolymer);
    pumpBody.rotation.x = Math.PI / 2;
    pumpBody.position.set(0, -0.01, -0.27);
    pumpGroup.add(pumpBody);
    for (let r = 0; r < 6; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.003, 6, 12), mats.gunmetalDark);
      rib.position.set(0, -0.01, -0.195 - r * 0.03);
      pumpGroup.add(rib);
    }
    weaponPivot.add(pumpGroup);
    slideOrBolt = pumpGroup;

    const frontBead = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), mats.brassShell);
    frontBead.position.set(0, 0.04, -0.66);
    weaponPivot.add(frontBead);

    const stock = new THREE.Mesh(
      createExtrudedShape(
        [
          [-0.16, 0.028],
          [0.16, 0.04],
          [0.16, -0.03],
          [-0.16, -0.07],
        ],
        0.044,
      ),
      mats.weaponPolymer,
    );
    stock.rotation.y = Math.PI / 2;
    stock.position.set(0, -0.038, 0.25);
    weaponPivot.add(stock);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.11, 0.054), mats.weaponPolymer);
    grip.position.set(0, -0.078, 0.08);
    grip.rotation.x = -0.34;
    weaponPivot.add(grip);

    muzzlePoint.position.set(0, 0.022, -0.69);
    weaponPivot.add(muzzlePoint);
    muzzleFlash.position.copy(muzzlePoint.position);
    muzzleFlash.scale.setScalar(1.25);
    weaponPivot.add(muzzleFlash);
    weaponPivot.add(buildFirstPersonArms(mats, 'rifle'));
  } else if (weaponId === 'famas') {
    // Bullpup FAMAS F1 Rifle with Iconic Long Carry Handle
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.095, 0.52), mats.weaponPolymer);
    body.position.set(0, -0.006, 0.04);
    weaponPivot.add(body);

    const carryHandleTop = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.022, 0.38), mats.weaponPolymer);
    carryHandleTop.position.set(0, 0.088, -0.03);
    const postFront = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.052, 0.032), mats.weaponPolymer);
    postFront.position.set(0, 0.06, -0.2);
    const postRear = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.052, 0.038), mats.weaponPolymer);
    postRear.position.set(0, 0.06, 0.14);
    weaponPivot.add(carryHandleTop, postFront, postRear);

    const chargingHandle = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.05), mats.gunmetalSteel);
    chargingHandle.position.set(0, 0.056, -0.05);
    weaponPivot.add(chargingHandle);
    slideOrBolt = chargingHandle;

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.34, 10), mats.gunmetalSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.012, -0.38);
    weaponPivot.add(barrel);

    const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.014, 0.05, 10), mats.gunmetalDark);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(0, 0.012, -0.56);
    weaponPivot.add(flashHider);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.11, 0.052), mats.weaponPolymer);
    grip.position.set(0, -0.08, 0.02);
    grip.rotation.x = -0.28;
    weaponPivot.add(grip);

    // Bullpup Rear Magazine behind pistol grip
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.155, 0.062), mats.gunmetalSteel);
    mag.position.set(0, -0.105, 0.21);
    mag.rotation.x = 0.06;
    weaponPivot.add(mag);
    magazinePart = mag;

    for (const bx of [-0.032, 0.032]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.22, 8), mats.gunmetalDark);
      leg.rotation.x = Math.PI / 2;
      leg.position.set(bx, 0.025, -0.18);
      weaponPivot.add(leg);
    }

    muzzlePoint.position.set(0, 0.012, -0.59);
    weaponPivot.add(muzzlePoint);
    muzzleFlash.position.copy(muzzlePoint.position);
    muzzleFlash.scale.setScalar(0.9);
    weaponPivot.add(muzzleFlash);
    weaponPivot.add(buildFirstPersonArms(mats, 'rifle'));
  } else if (weaponId === 'aug') {
    // Bullpup AUG Scoped Assault Rifle
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.088, 0.5), mats.grenadeOlive);
    receiver.position.set(0, -0.004, 0.03);
    weaponPivot.add(receiver);

    const upperHousing = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.044, 0.28), mats.gunmetalDark);
    upperHousing.position.set(0, 0.056, -0.08);
    weaponPivot.add(upperHousing);

    // Integrated 1.5x Tubular Optic Scope
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 12), mats.gunmetalDark);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.088, -0.04);
    weaponPivot.add(scopeTube);

    const scopeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.006, 12), mats.scopeLens);
    scopeLens.rotation.x = Math.PI / 2;
    scopeLens.position.set(0, 0.088, -0.14);
    weaponPivot.add(scopeLens);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.36, 10), mats.gunmetalSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.014, -0.38);
    weaponPivot.add(barrel);

    const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.014, 0.05, 10), mats.gunmetalDark);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(0, 0.014, -0.57);
    weaponPivot.add(flashHider);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.11, 0.05), mats.grenadeOlive);
    grip.position.set(0, -0.08, 0.01);
    grip.rotation.x = -0.28;
    weaponPivot.add(grip);

    const foreGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.095, 8), mats.gunmetalDark);
    foreGrip.position.set(0, -0.068, -0.22);
    foreGrip.rotation.x = 0.15;
    weaponPivot.add(foreGrip);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.145, 0.064), mats.molotovFuel);
    mag.position.set(0, -0.095, 0.19);
    mag.rotation.x = 0.08;
    weaponPivot.add(mag);
    magazinePart = mag;

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.035, 8), mats.gunmetalSteel);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(-0.03, 0.04, -0.12);
    weaponPivot.add(bolt);
    slideOrBolt = bolt;

    muzzlePoint.position.set(0, 0.014, -0.61);
    weaponPivot.add(muzzlePoint);
    muzzleFlash.position.copy(muzzlePoint.position);
    muzzleFlash.scale.setScalar(0.85);
    weaponPivot.add(muzzleFlash);
    weaponPivot.add(buildFirstPersonArms(mats, 'rifle'));
  } else if (weaponId === 'm249') {
    // ES M249 Para 100-Round Belt-Fed LMG
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.096, 0.42), mats.gunmetalDark);
    weaponPivot.add(receiver);

    const feedCover = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.024, 0.22), mats.gunmetalSteel);
    feedCover.position.set(0, 0.06, -0.02);
    weaponPivot.add(feedCover);

    const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.3, 10), mats.gunmetalDark);
    heatShield.rotation.x = Math.PI / 2;
    heatShield.position.set(0, 0.02, -0.34);
    weaponPivot.add(heatShield);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.48, 10), mats.gunmetalSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.46);
    weaponPivot.add(barrel);

    const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.055, 10), mats.gunmetalDark);
    muzzleBrake.rotation.x = Math.PI / 2;
    muzzleBrake.position.set(0, 0.02, -0.71);
    weaponPivot.add(muzzleBrake);

    // 100-round ammo box drum + brass cartridge feed belt
    const ammoBox = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.135, 0.13), mats.grenadeOlive);
    ammoBox.position.set(-0.015, -0.105, -0.06);
    weaponPivot.add(ammoBox);
    magazinePart = ammoBox;

    for (let b = 0; b < 5; b++) {
      const round = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.036, 6), mats.brassShell);
      round.rotation.x = Math.PI / 2;
      round.position.set(-0.045, -0.015 + b * 0.014, -0.04);
      weaponPivot.add(round);
    }

    const stockTube = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.075, 0.24), mats.weaponPolymer);
    stockTube.position.set(0, -0.015, 0.31);
    weaponPivot.add(stockTube);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.11, 0.055), mats.weaponPolymer);
    grip.position.set(0, -0.085, 0.14);
    grip.rotation.x = -0.3;
    weaponPivot.add(grip);

    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.02, 0.045), mats.gunmetalSteel);
    bolt.position.set(0.04, 0.02, -0.05);
    weaponPivot.add(bolt);
    slideOrBolt = bolt;

    muzzlePoint.position.set(0, 0.02, -0.75);
    weaponPivot.add(muzzlePoint);
    muzzleFlash.position.copy(muzzlePoint.position);
    muzzleFlash.scale.setScalar(1.2);
    weaponPivot.add(muzzleFlash);
    weaponPivot.add(buildFirstPersonArms(mats, 'rifle'));
  } else if (weaponId === 'knife') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.14, 10), mats.weaponPolymer);
    handle.position.set(0, -0.02, 0.02);
    handle.rotation.x = Math.PI / 3;
    weaponPivot.add(handle);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.022), mats.gunmetalDark);
    guard.position.set(0, 0.015, -0.04);
    guard.rotation.x = Math.PI / 3;
    weaponPivot.add(guard);

    const bladeGeo = createExtrudedShape(
      [
        [0, 0],
        [0.032, 0.02],
        [0.024, 0.2],
        [0, 0.26],
        [-0.008, 0.18],
      ],
      0.006,
      0.002,
    );
    const blade = new THREE.Mesh(bladeGeo, mats.chromeBlade);
    blade.rotation.y = Math.PI / 2;
    blade.rotation.x = -Math.PI / 6;
    blade.position.set(0, 0.075, -0.14);
    weaponPivot.add(blade);

    muzzlePoint.position.set(0, 0.08, -0.25);
    weaponPivot.add(muzzlePoint);
    weaponPivot.add(buildFirstPersonArms(mats, 'melee'));
  } else if (weaponId === 'flashbang') {
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.13, 12), mats.flashCanister);
    canister.position.set(0, 0.01, -0.05);
    weaponPivot.add(canister);

    const bandBlue = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.024, 12), mats.siteAccentBlue);
    bandBlue.position.set(0, 0.02, -0.05);
    weaponPivot.add(bandBlue);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.018, 12), mats.gunmetalDark);
    collar.position.set(0, 0.068, -0.05);
    weaponPivot.add(collar);

    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.034, 10), mats.gunmetalSteel);
    fuse.position.set(0, 0.088, -0.05);
    weaponPivot.add(fuse);

    const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.085, 0.012), mats.gunmetalSteel);
    spoon.position.set(0.032, 0.04, -0.05);
    spoon.rotation.z = -0.18;
    weaponPivot.add(spoon);

    const pinRing = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.003, 6, 12), mats.brassShell);
    pinRing.position.set(-0.022, 0.088, -0.05);
    weaponPivot.add(pinRing);

    muzzlePoint.position.set(0, 0.02, -0.14);
    weaponPivot.add(muzzlePoint);
    weaponPivot.add(buildFirstPersonArms(mats, 'melee'));
  } else if (weaponId === 'smokegrenade') {
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.135, 12), mats.smokeCanister);
    canister.position.set(0, 0.01, -0.05);
    weaponPivot.add(canister);

    const bandGreen = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.028, 12), mats.smokeBandGreen);
    bandGreen.position.set(0, 0.015, -0.05);
    weaponPivot.add(bandGreen);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.016, 12), mats.gunmetalDark);
    collar.position.set(0, 0.072, -0.05);
    weaponPivot.add(collar);

    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.032, 10), mats.gunmetalSteel);
    fuse.position.set(0, 0.092, -0.05);
    weaponPivot.add(fuse);

    const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.088, 0.012), mats.gunmetalSteel);
    spoon.position.set(0.034, 0.042, -0.05);
    spoon.rotation.z = -0.18;
    weaponPivot.add(spoon);

    const pinRing = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.003, 6, 12), mats.brassShell);
    pinRing.position.set(-0.022, 0.092, -0.05);
    weaponPivot.add(pinRing);

    muzzlePoint.position.set(0, 0.02, -0.14);
    weaponPivot.add(muzzlePoint);
    weaponPivot.add(buildFirstPersonArms(mats, 'melee'));
  } else if (weaponId === 'molotov') {
    // Glass bottle + glowing fuel + cloth rag wick + flickering flame tip
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.125, 12), mats.molotovGlass);
    body.position.set(0, -0.005, -0.05);
    const fuel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.085, 10), mats.molotovFuel);
    fuel.position.set(0, -0.02, -0.05);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.034, 0.055, 10), mats.molotovGlass);
    neck.position.set(0, 0.082, -0.05);
    const rag = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.055, 8), mats.ragCloth);
    rag.position.set(0.006, 0.12, -0.05);
    rag.rotation.z = -0.25;
    const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 6), mats.fireOuterEmissive);
    flameOuter.position.set(0.014, 0.158, -0.05);
    const flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.036, 6), mats.fireCoreEmissive);
    flameCore.position.set(0.014, 0.152, -0.05);
    weaponPivot.add(body, fuel, neck, rag, flameOuter, flameCore);
    slideOrBolt = flameOuter;

    muzzlePoint.position.set(0, 0.04, -0.14);
    weaponPivot.add(muzzlePoint);
    weaponPivot.add(buildFirstPersonArms(mats, 'melee'));
  } else {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), mats.grenadeOlive);
    body.scale.set(1, 1.25, 1);
    body.position.set(0, 0.01, -0.05);
    weaponPivot.add(body);

    const ribRing = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.005, 6, 14), mats.gunmetalDark);
    ribRing.rotation.x = Math.PI / 2;
    ribRing.position.set(0, 0.01, -0.05);
    weaponPivot.add(ribRing);

    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.036, 10), mats.gunmetalSteel);
    fuse.position.set(0, 0.072, -0.05);
    weaponPivot.add(fuse);

    const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.075, 0.012), mats.brassShell);
    spoon.position.set(0.026, 0.045, -0.05);
    spoon.rotation.z = -0.22;
    weaponPivot.add(spoon);

    const pinRing = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 6, 12), mats.gunmetalSteel);
    pinRing.position.set(-0.02, 0.078, -0.05);
    weaponPivot.add(pinRing);

    muzzlePoint.position.set(0, 0.02, -0.14);
    weaponPivot.add(muzzlePoint);
    weaponPivot.add(buildFirstPersonArms(mats, 'melee'));
  }

  return {
    root,
    weaponPivot,
    muzzlePoint,
    muzzleFlash,
    magazinePart,
    slideOrBolt,
  };
}

export function buildDroppedWeaponMesh(weaponId: WeaponId, mats: MaterialPalette): THREE.Group {
  const group = new THREE.Group();

  // Soft 3D ground torus halo so dropped guns read immediately on the floor
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.016, 6, 18), mats.pickupGlow);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.03;
  group.add(halo);

  const gun = new THREE.Group();
  gun.position.y = 0.24;
  gun.rotation.z = Math.PI / 2 - 0.18;

  const isPistol = weaponId === 'usp' || weaponId === 'deagle';
  const isSniper = weaponId === 'awp';
  const bodyLen = isPistol ? 0.24 : isSniper ? 0.68 : weaponId === 'm249' ? 0.52 : 0.44;
  const bodyMat =
    isSniper || weaponId === 'aug'
      ? mats.grenadeOlive
      : weaponId === 'famas' || weaponId === 'm3'
        ? mats.weaponPolymer
        : mats.gunmetalDark;

  const receiver = new THREE.Mesh(
    new THREE.BoxGeometry(weaponId === 'm249' ? 0.072 : 0.055, 0.085, bodyLen),
    bodyMat,
  );
  gun.add(receiver);

  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.014, isPistol ? 0.14 : isSniper ? 0.56 : 0.34, 8),
    mats.gunmetalSteel,
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.015, bodyLen * 0.5 + (isPistol ? 0.05 : 0.15));
  gun.add(barrel);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.055), mats.weaponPolymer);
  grip.position.set(0, -0.07, -0.05);
  grip.rotation.x = 0.25;
  gun.add(grip);

  if (weaponId === 'ak47') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.075, 0.24), mats.weaponWood);
    stock.position.set(0, -0.01, -0.32);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.065), mats.gunmetalSteel);
    mag.position.set(0, -0.1, 0.08);
    mag.rotation.x = -0.24;
    gun.add(stock, mag);
  } else if (weaponId === 'm249') {
    const drum = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.12), mats.grenadeOlive);
    drum.position.set(0, -0.09, 0.04);
    gun.add(drum);
  } else if (isSniper || weaponId === 'aug') {
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, isSniper ? 0.28 : 0.2, 10), mats.gunmetalDark);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.075, 0.04);
    gun.add(scope);
  } else if (!isPistol) {
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.14, 0.055), mats.gunmetalSteel);
    mag.position.set(0, -0.09, 0.06);
    gun.add(mag);
  }

  group.add(gun);
  return group;
}
