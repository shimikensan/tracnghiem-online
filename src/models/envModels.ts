import * as THREE from 'three';
import { makeRadar, makeEOIRTurret, makeRFAntenna, makeMicArray } from './cuasModels';

export function makePerson(opts: { scale?: number; uniform?: 'green' | 'amber' | 'slate' } = {}): THREE.Group {
  const s = opts.scale ?? 1;
  const root = new THREE.Group();
  const clothColor =
    opts.uniform === 'green' ? 0x16a34a : opts.uniform === 'amber' ? 0xd97706 : 0x475569;
  const clothMat = new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.7, metalness: 0.1 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2b89b, roughness: 0.65 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });

  // Grounded at y = 0, total height ~1.72 units
  for (const lx of [-0.09, 0.09]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.78, 10), clothMat);
    leg.position.set(lx, 0.42, 0);
    leg.castShadow = true;
    root.add(leg);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.18), bootMat);
    boot.position.set(lx, 0.04, 0.03);
    root.add(boot);
  }

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.54, 0.22), clothMat);
  torso.position.y = 1.08;
  torso.castShadow = true;
  root.add(torso);

  for (const ax of [-0.24, 0.24]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.48, 8), clothMat);
    arm.position.set(ax, 1.06, 0);
    root.add(arm);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), skinMat);
  head.position.y = 1.49;
  root.add(head);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.14, 0.09, 14),
    new THREE.MeshStandardMaterial({ color: opts.uniform === 'green' ? 0x15803d : 0x1e293b, roughness: 0.5 })
  );
  cap.position.y = 1.56;
  root.add(cap);

  root.scale.setScalar(s);
  return root;
}

export function makeBuilding(opts: {
  width?: number;
  height?: number;
  depth?: number;
  color?: number;
  roofAccent?: number;
} = {}): THREE.Group {
  const w = opts.width ?? 3;
  const h = opts.height ?? 3;
  const d = opts.depth ?? 2.4;
  const root = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({
    color: opts.color ?? 0x1e293b,
    roughness: 0.72,
    metalness: 0.15,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: opts.roofAccent ?? 0x334155,
    roughness: 0.5,
    metalness: 0.35,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.25,
    roughness: 0.2,
    metalness: 0.7,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.14, d + 0.12), trimMat);
  parapet.position.y = h + 0.05;
  root.add(parapet);

  const rows = Math.max(1, Math.floor(h / 1.1));
  const cols = Math.max(1, Math.floor(w / 1.0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.04), winMat);
      const wx = -w / 2 + ((c + 0.5) / cols) * w;
      const wy = 0.65 + r * 0.95;
      if (wy < h - 0.3) {
        win.position.set(wx, wy, d / 2 + 0.01);
        root.add(win);
      }
    }
  }

  return root;
}

export function makeTerrain(opts: { size?: number; color?: number; hills?: boolean } = {}): THREE.Group {
  const size = opts.size ?? 34;
  const root = new THREE.Group();
  const groundMat = new THREE.MeshStandardMaterial({
    color: opts.color ?? 0x0f172a,
    roughness: 0.9,
    metalness: 0.08,
  });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  root.add(ground);

  if (opts.hills !== false) {
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x162436, roughness: 0.85 });
    const hill1 = new THREE.Mesh(new THREE.ConeGeometry(4.5, 2.2, 8), hillMat);
    hill1.position.set(-10, 1.0, -11);
    root.add(hill1);

    const hill2 = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.8, 9), hillMat);
    hill2.position.set(9.5, 1.3, -12);
    root.add(hill2);
  }

  return root;
}

export interface ProtectedSiteHandles {
  root: THREE.Group;
  mainBuilding: THREE.Group;
  oppositeHouse: THREE.Group;
  guardPerson: THREE.Group;
  radar: THREE.Group;
  eoir: THREE.Group;
  rfStations: THREE.Group[];
  micArray: THREE.Group;
}

export function makeProtectedSite(opts: { includeSensors?: boolean } = {}): ProtectedSiteHandles {
  const root = new THREE.Group();

  // Terrain + distant hills
  root.add(makeTerrain({ size: 36, hills: true }));

  // Main road in front of compound
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(32, 0.03, 3.4),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
  );
  road.position.set(0, 0, 6.2);
  road.receiveShadow = true;
  root.add(road);

  // Dashed lane line
  for (let x = -12; x <= 12; x += 2.4) {
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.035, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 })
    );
    dash.position.set(x, 0.01, 6.2);
    root.add(dash);
  }

  // Main Protected VIP / HQ Building
  const mainBuilding = makeBuilding({ width: 5.4, height: 3.4, depth: 3.6, color: 0x1e293b, roofAccent: 0x0ea5e9 });
  mainBuilding.position.set(0, 0, -1.6);
  root.add(mainBuilding);

  // Courtyard pad
  const court = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.04, 8.2),
    new THREE.MeshStandardMaterial({ color: 0x17253b, roughness: 0.8 })
  );
  court.position.set(0, 0.01, -0.4);
  court.receiveShadow = true;
  root.add(court);

  // Perimeter Fence + Gate
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5, metalness: 0.4 });
  const fenceSegments: [number, number, number, number][] = [
    [-5.8, -4.5, 0.12, 8.2],
    [5.8, -4.5, 0.12, 8.2],
    [0, -4.5, 11.6, 0.12],
    [-3.6, 3.7, 4.4, 0.12],
    [3.6, 3.7, 4.4, 0.12],
  ];
  for (const [fx, fz, fw, fd] of fenceSegments) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.85, fd), fenceMat);
    f.position.set(fx, 0.42, fz);
    root.add(f);
  }

  // Guard post by the gate
  const guardPost = makeBuilding({ width: 1.1, height: 1.5, depth: 1.1, color: 0x14532d, roofAccent: 0x22c55e });
  guardPost.position.set(-1.6, 0, 3.2);
  root.add(guardPost);

  // Friendly guard personnel (green uniform)
  const guardPerson = makePerson({ scale: 0.72, uniform: 'green' });
  guardPerson.position.set(0.8, 0, 3.8);
  root.add(guardPerson);

  // Surrounding civilian buildings & opposite building (used in urban/Slide 41)
  const oppositeHouse = makeBuilding({ width: 3.6, height: 3.1, depth: 2.6, color: 0x334155, roofAccent: 0x475569 });
  oppositeHouse.position.set(2.2, 0, 10.6);
  oppositeHouse.rotation.y = Math.PI;
  root.add(oppositeHouse);

  const sideHouseL = makeBuilding({ width: 2.8, height: 2.6, depth: 2.4, color: 0x293548 });
  sideHouseL.position.set(-8.8, 0, 0.5);
  root.add(sideHouseL);

  const sideHouseR = makeBuilding({ width: 2.6, height: 2.3, depth: 2.4, color: 0x293548 });
  sideHouseR.position.set(8.8, 0, 0.2);
  root.add(sideHouseR);

  // Trees
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 });
  for (const [tx, tz] of [[-7.2, 4.2], [7.2, 4.2], [-7.6, -5.2], [7.6, -5.2]]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 8), trunkMat);
    trunk.position.set(tx, 0.45, tz);
    root.add(trunk);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.35, 8), leafMat);
    canopy.position.set(tx, 1.4, tz);
    root.add(canopy);
  }

  // Sensors on main roof / perimeter
  const radar = makeRadar(0.75);
  radar.position.set(-1.5, 3.5, -1.6);
  const eoir = makeEOIRTurret(0.8);
  eoir.position.set(1.5, 3.5, -1.2);
  const micArray = makeMicArray(0.75);
  micArray.position.set(4.8, 0, 2.8);

  const rfStations: THREE.Group[] = [];
  const rfCoords: [number, number, number][] = [
    [-5.2, 0, 3.0],
    [5.2, 0, -3.8],
    [0, 3.5, -2.5],
  ];
  for (const [rx, ry, rz] of rfCoords) {
    const rf = makeRFAntenna(0.75);
    rf.position.set(rx, ry, rz);
    rfStations.push(rf);
  }

  if (opts.includeSensors !== false) {
    root.add(radar, eoir, micArray, ...rfStations);
  }

  return {
    root,
    mainBuilding,
    oppositeHouse,
    guardPerson,
    radar,
    eoir,
    rfStations,
    micArray,
  };
}
