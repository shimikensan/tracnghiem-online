import * as THREE from 'three';

export function makeSatellite(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.8 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.6, emissive: 0x0c4a6e, emissiveIntensity: 0.25 });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.5 });

  const bus = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.4), goldMat);
  root.add(bus);

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.28), panelMat);
  wingL.position.x = -0.66;
  root.add(wingL);

  const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.28), panelMat);
  wingR.position.x = 0.66;
  root.add(wingR);

  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 16), dishMat);
  dish.rotation.x = Math.PI;
  dish.position.y = -0.24;
  root.add(dish);

  root.scale.setScalar(scale);
  return root;
}

export function makeRadar(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });
  const arrayMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.35, metalness: 0.5, emissive: 0x22c55e, emissiveIntensity: 0.2 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.3, metalness: 0.6 });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.55, 16), baseMat);
  pedestal.position.y = 0.275;
  pedestal.castShadow = true;
  root.add(pedestal);

  const turret = new THREE.Group();
  turret.position.y = 0.65;
  const panelFrame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.48, 0.14), baseMat);
  panelFrame.rotation.x = -0.22;
  panelFrame.castShadow = true;
  turret.add(panelFrame);

  const aesaFace = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.4, 0.04), arrayMat);
  aesaFace.position.set(0, 0.01, 0.07);
  aesaFace.rotation.x = -0.22;
  turret.add(aesaFace);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), trimMat);
  beacon.position.y = 0.3;
  turret.add(beacon);

  root.add(turret);
  root.scale.setScalar(scale);
  root.userData.turret = turret;
  return root;
}

export function makeEOIRTurret(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.6 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.1, metalness: 0.9, emissive: 0x0891b2, emissiveIntensity: 0.3 });
  const irMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.15, metalness: 0.8 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.2, 16), housingMat);
  base.position.y = 0.1;
  root.add(base);

  const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.14), housingMat);
  yoke.position.y = 0.32;
  root.add(yoke);

  const head = new THREE.Group();
  head.position.y = 0.42;

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 18), housingMat);
  head.add(ball);

  const eoLens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.06, 14), glassMat);
  eoLens.rotation.x = Math.PI / 2;
  eoLens.position.set(-0.06, 0.02, 0.17);
  head.add(eoLens);

  const irLens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 14), irMat);
  irLens.rotation.x = Math.PI / 2;
  irLens.position.set(0.065, 0.02, 0.17);
  head.add(irLens);

  root.add(head);
  root.scale.setScalar(scale);
  root.userData.head = head;
  return root;
}

export function makeMicArray(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.7 });
  const micMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.3, metalness: 0.5, emissive: 0x166534, emissiveIntensity: 0.3 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.9, 12), metalMat);
  pole.position.y = 0.45;
  root.add(pole);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 10, 24), metalMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.92;
  root.add(ring);

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.02), metalMat);
    arm.position.set(Math.cos(a) * 0.14, 0.92, Math.sin(a) * 0.14);
    arm.rotation.y = -a;
    root.add(arm);

    const capsule = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), micMat);
    capsule.position.set(Math.cos(a) * 0.28, 0.95, Math.sin(a) * 0.28);
    root.add(capsule);
  }

  root.scale.setScalar(scale);
  return root;
}

export function makeRFAntenna(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.65 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.3, metalness: 0.4, emissive: 0x15803d, emissiveIntensity: 0.35 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.22), mastMat);
  box.position.y = 0.11;
  root.add(box);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.0, 10), mastMat);
  mast.position.y = 0.65;
  root.add(mast);

  const dfDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), greenMat);
  dfDisc.position.y = 1.15;
  root.add(dfDisc);

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.32, 6), mastMat);
    whip.position.set(Math.cos(a) * 0.16, 1.31, Math.sin(a) * 0.16);
    root.add(whip);
  }

  root.scale.setScalar(scale);
  return root;
}

export function makeJammerGun(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.4, emissive: 0x991b1b, emissiveIntensity: 0.35 });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.62), darkMat);
  receiver.position.set(0, 0.22, 0);
  root.add(receiver);

  const barrelShroud = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.58), redMat);
  barrelShroud.position.set(0, 0.24, 0.55);
  root.add(barrelShroud);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.1), darkMat);
  grip.position.set(0, 0.08, -0.05);
  grip.rotation.x = 0.25;
  root.add(grip);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.28), darkMat);
  stock.position.set(0, 0.19, -0.42);
  root.add(stock);

  root.scale.setScalar(scale);
  return root;
}

export function makeNetGun(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 });
  const canisterMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35, metalness: 0.45 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.52), bodyMat);
  chassis.position.set(0, 0.2, 0);
  root.add(chassis);

  const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.24, 16), canisterMat);
  canister.rotation.x = Math.PI / 2;
  canister.position.set(0, 0.22, 0.36);
  root.add(canister);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.09), bodyMat);
  grip.position.set(0, 0.08, -0.06);
  grip.rotation.x = 0.2;
  root.add(grip);

  root.scale.setScalar(scale);
  return root;
}

export function makeLaserTurret(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 });
  const opticMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.6, roughness: 0.15, metalness: 0.8 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.75), hullMat);
  base.position.y = 0.175;
  root.add(base);

  const head = new THREE.Group();
  head.position.y = 0.5;

  const director = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.34, 16), hullMat);
  head.add(director);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.36, 16), hullMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.05, 0.24);
  head.add(barrel);

  const aperture = new THREE.Mesh(new THREE.CircleGeometry(0.075, 16), opticMat);
  aperture.position.set(0, 0.05, 0.425);
  head.add(aperture);

  root.add(head);
  root.scale.setScalar(scale);
  root.userData.head = head;
  return root;
}

export function makeHPMDish(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.85, side: THREE.DoubleSide });
  const emitterMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.38, 0.82), hullMat);
  base.position.y = 0.19;
  root.add(base);

  const dishGroup = new THREE.Group();
  dishGroup.position.y = 0.7;

  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.12, 0.24, 24, 1, true), dishMat);
  dish.rotation.x = Math.PI / 2;
  dishGroup.add(dish);

  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.22, 12), emitterMat);
  horn.rotation.x = Math.PI / 2;
  horn.position.z = 0.14;
  dishGroup.add(horn);

  root.add(dishGroup);
  root.scale.setScalar(scale);
  root.userData.dishGroup = dishGroup;
  return root;
}
