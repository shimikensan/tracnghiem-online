import * as THREE from 'three';

export interface QuadcopterOptions {
  scale?: number;
  bodyColor?: number;
  accentColor?: number;
  withCamera?: boolean;
  withFiberSpool?: boolean;
  withSprayer?: boolean;
}

export interface QuadParts {
  frame: THREE.Group;
  propulsion: THREE.Group;
  fcSensors: THREE.Group;
  power: THREE.Group;
  commsPayload: THREE.Group;
}

export function makeQuadcopter(opts: QuadcopterOptions = {}): THREE.Group {
  const s = opts.scale ?? 1;
  const root = new THREE.Group();
  root.name = 'Quadcopter';

  const carbonMat = new THREE.MeshStandardMaterial({
    color: opts.bodyColor ?? 0x1e293b,
    roughness: 0.45,
    metalness: 0.55,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: opts.accentColor ?? 0x22d3ee,
    roughness: 0.35,
    metalness: 0.35,
    emissive: opts.accentColor ?? 0x22d3ee,
    emissiveIntensity: 0.25,
  });
  const motorMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.28,
    metalness: 0.85,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.25,
  });
  const fcMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.35,
    metalness: 0.4,
    emissive: 0x0369a1,
    emissiveIntensity: 0.3,
  });
  const batteryMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.2,
  });

  const frame = new THREE.Group();
  frame.name = 'Khung thân';
  const propulsion = new THREE.Group();
  propulsion.name = 'Hệ động lực';
  const fcSensors = new THREE.Group();
  fcSensors.name = 'Bộ điều khiển bay & Cảm biến';
  const power = new THREE.Group();
  power.name = 'Hệ thống nguồn';
  const commsPayload = new THREE.Group();
  commsPayload.name = 'Liên lạc & Tải trọng';

  // Central plates
  const bottomPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.72), carbonMat);
  bottomPlate.position.y = 0.2;
  bottomPlate.castShadow = true;
  frame.add(bottomPlate);

  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.035, 0.66), carbonMat);
  topPlate.position.y = 0.33;
  topPlate.castShadow = true;
  frame.add(topPlate);

  // Standoffs
  const standoffGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.13, 8);
  for (const [sx, sz] of [[-0.22, -0.25], [0.22, -0.25], [-0.22, 0.25], [0.22, 0.25]]) {
    const post = new THREE.Mesh(standoffGeo, accentMat);
    post.position.set(sx, 0.265, sz);
    frame.add(post);
  }

  // Landing skids
  const skidGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.75, 8);
  skidGeo.rotateX(Math.PI / 2);
  const legGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8);
  for (const side of [-1, 1]) {
    const skid = new THREE.Mesh(skidGeo, carbonMat);
    skid.position.set(side * 0.28, 0.02, 0);
    frame.add(skid);
    for (const lz of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(legGeo, carbonMat);
      leg.position.set(side * 0.25, 0.11, lz);
      leg.rotation.z = side * 0.18;
      frame.add(leg);
    }
  }

  // PDB + Battery (Power)
  const pdb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.32), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.5 }));
  pdb.position.y = 0.23;
  power.add(pdb);

  const battery = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.46), batteryMat);
  battery.position.set(0, 0.41, -0.02);
  battery.castShadow = true;
  power.add(battery);

  const battStrap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.09), accentMat);
  battStrap.position.set(0, 0.415, -0.02);
  power.add(battStrap);

  // FC + GPS puck (FC & Sensors)
  const fcBoard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.24), fcMat);
  fcBoard.position.y = 0.27;
  fcSensors.add(fcBoard);

  const gpsMast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), carbonMat);
  gpsMast.position.set(0, 0.42, -0.22);
  fcSensors.add(gpsMast);

  const gpsPuck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.095, 0.035, 16), carbonMat);
  gpsPuck.position.set(0, 0.5, -0.22);
  fcSensors.add(gpsPuck);

  // 4 X-arms + Motors + ESC + Rotors
  const rotors: { group: THREE.Group; dir: number; motorIndex: number }[] = [];
  const leds: THREE.Mesh[] = [];
  const armAngles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
  const rotorDirs = [1, -1, 1, -1]; // CW, CCW, CW, CCW

  armAngles.forEach((angle, idx) => {
    const dirX = Math.cos(angle);
    const dirZ = Math.sin(angle);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.065), carbonMat);
    arm.position.set(dirX * 0.42, 0.22, dirZ * 0.42);
    arm.rotation.y = -angle;
    arm.castShadow = true;
    frame.add(arm);

    // ESC on arm
    const esc = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.075), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 }));
    esc.position.set(dirX * 0.36, 0.25, dirZ * 0.36);
    esc.rotation.y = -angle;
    propulsion.add(esc);

    // Motor bell
    const mx = dirX * 0.72;
    const mz = dirZ * 0.72;
    const motorMount = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.03, 14), carbonMat);
    motorMount.position.set(mx, 0.24, mz);
    propulsion.add(motorMount);

    const motorBell = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.075, 16), motorMat);
    motorBell.position.set(mx, 0.29, mz);
    propulsion.add(motorBell);

    // LED under motor
    const isFront = dirZ > 0;
    const ledMat = new THREE.MeshStandardMaterial({
      color: isFront ? 0x22d3ee : 0xef4444,
      emissive: isFront ? 0x22d3ee : 0xef4444,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), ledMat);
    led.position.set(mx, 0.2, mz);
    frame.add(led);
    leds.push(led);

    // Rotor assembly
    const rotorGroup = new THREE.Group();
    rotorGroup.position.set(mx, 0.34, mz);

    const hub = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.045, 10), motorMat);
    hub.position.y = 0.015;
    rotorGroup.add(hub);

    const bladeGeo = new THREE.BoxGeometry(0.56, 0.008, 0.052);
    const blade1 = new THREE.Mesh(bladeGeo, bladeMat);
    blade1.rotation.x = rotorDirs[idx] * 0.09;
    rotorGroup.add(blade1);

    // Translucent spin disc
    const discMat = new THREE.MeshBasicMaterial({
      color: rotorDirs[idx] > 0 ? 0x22d3ee : 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.29, 24), discMat);
    disc.rotation.x = -Math.PI / 2;
    rotorGroup.add(disc);

    propulsion.add(rotorGroup);
    rotors.push({ group: rotorGroup, dir: rotorDirs[idx], motorIndex: idx });
  });

  // Comms & Payload: RX antenna + Gimbal Camera
  const rxBox = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.07), fcMat);
  rxBox.position.set(0, 0.35, -0.26);
  commsPayload.add(rxBox);

  const antTube = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), accentMat);
  antTube.position.set(0.04, 0.42, -0.3);
  antTube.rotation.x = -0.35;
  commsPayload.add(antTube);

  if (opts.withCamera !== false) {
    const gimbalBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.14), carbonMat);
    gimbalBase.position.set(0, 0.15, 0.28);
    commsPayload.add(gimbalBase);

    const camBody = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), motorMat);
    camBody.position.set(0, 0.09, 0.31);
    commsPayload.add(camBody);

    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.048, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.1, metalness: 0.9 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.09, 0.39);
    commsPayload.add(lens);
  }

  if (opts.withFiberSpool) {
    const spool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.4 })
    );
    spool.rotation.x = Math.PI / 2;
    spool.position.set(0, 0.11, -0.05);
    commsPayload.add(spool);
  }

  if (opts.withSprayer) {
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.2, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.1 })
    );
    tank.position.set(0, 0.06, 0);
    commsPayload.add(tank);
  }

  root.add(frame, propulsion, fcSensors, power, commsPayload);
  root.scale.setScalar(s);

  const parts: QuadParts = { frame, propulsion, fcSensors, power, commsPayload };
  root.userData.rotors = rotors;
  root.userData.leds = leds;
  root.userData.parts = parts;

  return root;
}

export function animateQuadRotors(quad: THREE.Object3D, delta: number, speedMult = 18, motorSpeeds?: number[]) {
  const rotors = quad.userData.rotors as { group: THREE.Group; dir: number; motorIndex: number }[] | undefined;
  if (!rotors) return;
  for (const r of rotors) {
    const mult = motorSpeeds ? motorSpeeds[r.motorIndex] ?? 1 : 1;
    r.group.rotation.y += delta * speedMult * mult * r.dir;
  }
}

export function makeFixedWing(opts: { scale?: number; color?: number } = {}): THREE.Group {
  const s = opts.scale ?? 1;
  const root = new THREE.Group();
  root.name = 'FixedWing';

  const bodyMat = new THREE.MeshStandardMaterial({ color: opts.color ?? 0x334155, roughness: 0.42, metalness: 0.45 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.35, metalness: 0.4, emissive: 0x0891b2, emissiveIntensity: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 });

  const airframe = new THREE.Group();
  airframe.name = 'Khung thân & Khí động học';
  const propulsion = new THREE.Group();
  propulsion.name = 'Hệ động lực';
  const controlPower = new THREE.Group();
  controlPower.name = 'Điều khiển & Nguồn';
  const landingGear = new THREE.Group();
  landingGear.name = 'Cất/hạ cánh';
  const payload = new THREE.Group();
  payload.name = 'Payload';

  // Fuselage
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 1.55, 16), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.y = 0.38;
  fuselage.castShadow = true;
  airframe.add(fuselage);

  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.04, 0.7, 12), bodyMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 0.38, -1.05);
  airframe.add(tailBoom);

  // Main wings
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.04, 0.42), wingMat);
  wingL.position.set(-0.75, 0.42, 0.02);
  wingL.castShadow = true;
  airframe.add(wingL);

  const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.04, 0.42), wingMat);
  wingR.position.set(0.75, 0.42, 0.02);
  wingR.castShadow = true;
  airframe.add(wingR);

  // Winglets
  const wlGeo = new THREE.BoxGeometry(0.03, 0.22, 0.26);
  const wlL = new THREE.Mesh(wlGeo, accentMat);
  wlL.position.set(-1.42, 0.51, -0.02);
  wlL.rotation.z = 0.22;
  airframe.add(wlL);

  const wlR = new THREE.Mesh(wlGeo, accentMat);
  wlR.position.set(1.42, 0.51, -0.02);
  wlR.rotation.z = -0.22;
  airframe.add(wlR);

  // Ailerons (pivoted)
  const aileronL = new THREE.Group();
  aileronL.position.set(-0.95, 0.42, -0.19);
  const ailMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.025, 0.1), accentMat);
  ailMeshL.position.z = -0.05;
  aileronL.add(ailMeshL);
  airframe.add(aileronL);

  const aileronR = new THREE.Group();
  aileronR.position.set(0.95, 0.42, -0.19);
  const ailMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.025, 0.1), accentMat);
  ailMeshR.position.z = -0.05;
  aileronR.add(ailMeshR);
  airframe.add(aileronR);

  // Tailplane & Elevator & Vertical Stabilizer & Rudder
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.03, 0.24), wingMat);
  hStab.position.set(0, 0.42, -1.32);
  airframe.add(hStab);

  const elevator = new THREE.Group();
  elevator.position.set(0, 0.42, -1.44);
  const elevMesh = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.025, 0.09), accentMat);
  elevMesh.position.z = -0.045;
  elevator.add(elevMesh);
  airframe.add(elevator);

  const vStab = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.36, 0.28), wingMat);
  vStab.position.set(0, 0.6, -1.3);
  airframe.add(vStab);

  const rudder = new THREE.Group();
  rudder.position.set(0, 0.6, -1.44);
  const rudMesh = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.32, 0.1), accentMat);
  rudMesh.position.z = -0.05;
  rudder.add(rudMesh);
  airframe.add(rudder);

  // Propulsion: spinner + motor + ESC + 2-blade prop
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 14), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 }));
  motor.rotation.x = Math.PI / 2;
  motor.position.set(0, 0.38, 0.82);
  propulsion.add(motor);

  const esc = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.14), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.5 }));
  esc.position.set(0, 0.36, 0.64);
  propulsion.add(esc);

  const propGroup = new THREE.Group();
  propGroup.position.set(0, 0.38, 0.91);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 16), accentMat);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 0.06;
  propGroup.add(spinner);

  const propBlade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.065, 0.014), darkMat);
  propGroup.add(propBlade);
  propulsion.add(propGroup);

  // Control & Power: FC + Battery + Antenna
  const battery = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.36), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
  battery.position.set(0, 0.38, 0.22);
  controlPower.add(battery);

  const fc = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.16), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.35 }));
  fc.position.set(0, 0.54, -0.05);
  controlPower.add(fc);

  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 8), accentMat);
  ant.position.set(0, 0.62, -0.18);
  controlPower.add(ant);

  // Tricycle landing gear
  const strutMat = darkMat;
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.8 });
  const wheelGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.04, 14);
  wheelGeo.rotateZ(Math.PI / 2);

  // Nose wheel
  const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 8), strutMat);
  noseStrut.position.set(0, 0.16, 0.56);
  landingGear.add(noseStrut);
  const noseWheel = new THREE.Mesh(wheelGeo, tireMat);
  noseWheel.position.set(0, 0.075, 0.56);
  landingGear.add(noseWheel);

  // Main wheels
  for (const sx of [-0.26, 0.26]) {
    const mainStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 8), strutMat);
    mainStrut.position.set(sx * 0.75, 0.18, -0.06);
    mainStrut.rotation.z = sx > 0 ? -0.3 : 0.3;
    landingGear.add(mainStrut);
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.position.set(sx, 0.075, -0.06);
    landingGear.add(wheel);
  }

  // Payload: Belly gimbal ball
  const gimbalBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.25 }));
  gimbalBall.position.set(0, 0.22, 0.34);
  payload.add(gimbalBall);
  const eyeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), darkMat);
  eyeLens.rotation.x = Math.PI / 2;
  eyeLens.position.set(0, 0.21, 0.43);
  payload.add(eyeLens);

  root.add(airframe, propulsion, controlPower, landingGear, payload);
  root.scale.setScalar(s);

  root.userData.propeller = propGroup;
  root.userData.ailerons = [aileronL, aileronR];
  root.userData.elevator = elevator;
  root.userData.rudder = rudder;
  root.userData.parts = { airframe, propulsion, controlPower, landingGear, payload };

  return root;
}

export function makeHelicopter(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.3, metalness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.3 });

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 0.85), bodyMat);
  cabin.position.set(0, 0.38, 0.1);
  root.add(cabin);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), accentMat);
  nose.position.set(0, 0.36, 0.52);
  root.add(nose);

  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.035, 1.15, 10), bodyMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 0.42, -0.82);
  root.add(boom);

  // Skids
  for (const sx of [-0.22, 0.22]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.95, 8), darkMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.03, 0.08);
    root.add(skid);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.35), darkMat);
    strut.position.set(sx * 0.85, 0.13, 0.08);
    root.add(strut);
  }

  // Mast + Swashplate + Main Rotor
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 12), accentMat);
  mast.position.set(0, 0.68, 0.05);
  root.add(mast);

  const swashplate = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.025, 16), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.3 }));
  swashplate.position.set(0, 0.64, 0.05);
  root.add(swashplate);

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 0.79, 0.05);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.012, 0.085), darkMat);
  mainRotor.add(blade);
  root.add(mainRotor);

  // Tail Rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.07, 0.44, -1.36);
  const tBlade = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.42, 0.045), accentMat);
  tailRotor.add(tBlade);
  root.add(tailRotor);

  root.scale.setScalar(scale);
  root.userData.mainRotor = mainRotor;
  root.userData.tailRotor = tailRotor;
  return root;
}

export function makeCoaxial(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.35, metalness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.3 });

  const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.65, 16), bodyMat);
  pod.position.y = 0.42;
  root.add(pod);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), accentMat);
  dome.position.y = 0.14;
  root.add(dome);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10), accentMat);
  mast.position.y = 0.9;
  root.add(mast);

  const topRotor = new THREE.Group();
  topRotor.position.y = 1.06;
  topRotor.add(new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.012, 0.07), darkMat));
  root.add(topRotor);

  const bottomRotor = new THREE.Group();
  bottomRotor.position.y = 0.88;
  bottomRotor.add(new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.012, 0.07), accentMat));
  root.add(bottomRotor);

  for (const angle of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 8), darkMat);
    leg.position.set(Math.cos(angle) * 0.24, 0.14, Math.sin(angle) * 0.24);
    leg.rotation.z = -Math.cos(angle) * 0.25;
    leg.rotation.x = Math.sin(angle) * 0.25;
    root.add(leg);
  }

  root.scale.setScalar(scale);
  root.userData.topRotor = topRotor;
  root.userData.bottomRotor = bottomRotor;
  return root;
}

export function makeVTOL(scale = 1): THREE.Group {
  const root = makeFixedWing({ scale: 1, color: 0x1e293b });
  const boomMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.35, metalness: 0.3 });

  const liftRotors: THREE.Group[] = [];
  const tiltRotors: THREE.Group[] = [];

  for (const bx of [-0.58, 0.58]) {
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 1.35), boomMat);
    boom.position.set(bx, 0.42, 0.04);
    root.add(boom);

    // Rear fixed lift rotors
    const rearPod = new THREE.Group();
    rearPod.position.set(bx, 0.48, -0.62);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.01, 0.045), bladeMat);
    rearPod.add(blade);
    root.add(rearPod);
    liftRotors.push(rearPod);

    // Front tilt rotors
    const tiltPivot = new THREE.Group();
    tiltPivot.position.set(bx, 0.48, 0.68);
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 12), boomMat);
    tiltPivot.add(nacelle);
    const fRotor = new THREE.Group();
    fRotor.position.y = 0.07;
    fRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.01, 0.048), bladeMat));
    tiltPivot.add(fRotor);
    root.add(tiltPivot);
    tiltRotors.push(tiltPivot);
    liftRotors.push(fRotor);
  }

  root.scale.setScalar(scale);
  root.userData.liftRotors = liftRotors;
  root.userData.tiltRotors = tiltRotors;
  return root;
}

export function makeOrnithopter(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.3 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.45, 6, 12), bodyMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.35;
  root.add(body);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 10), new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.3 }));
  head.rotation.x = Math.PI / 2;
  head.position.set(0, 0.36, 0.38);
  root.add(head);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.24), wingMat);
  tail.position.set(0, 0.36, -0.38);
  root.add(tail);

  const leftWing = new THREE.Group();
  leftWing.position.set(-0.08, 0.37, 0.05);
  const lwMesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.012, 0.34), wingMat);
  lwMesh.position.x = -0.47;
  leftWing.add(lwMesh);
  root.add(leftWing);

  const rightWing = new THREE.Group();
  rightWing.position.set(0.08, 0.37, 0.05);
  const rwMesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.012, 0.34), wingMat);
  rwMesh.position.x = 0.47;
  rightWing.add(rwMesh);
  root.add(rightWing);

  root.scale.setScalar(scale);
  root.userData.leftWing = leftWing;
  root.userData.rightWing = rightWing;
  return root;
}

export function makeFPVGoggles(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.45 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.8 });
  const foamMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.16), shellMat);
  body.position.y = 0.14;
  root.add(body);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.03), visorMat);
  visor.position.set(0, 0.14, 0.08);
  root.add(visor);

  const foam = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.05), foamMat);
  foam.position.set(0, 0.14, -0.09);
  root.add(foam);

  for (const ax of [-0.15, 0.15]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.3 }));
    ant.position.set(ax, 0.29, 0.02);
    root.add(ant);
  }

  root.scale.setScalar(scale);
  return root;
}

export function makeControllerTX(scale = 1): THREE.Group {
  const root = new THREE.Group();
  const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 });
  const stickMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.8 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.5 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.35), chassisMat);
  body.position.y = 0.08;
  root.add(body);

  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.14), screenMat);
  screen.position.set(0, 0.145, -0.04);
  root.add(screen);

  for (const sx of [-0.17, 0.17]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.02, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    base.position.set(sx, 0.145, 0.04);
    root.add(base);

    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.09, 8), stickMat);
    stick.position.set(sx, 0.19, 0.04);
    root.add(stick);
  }

  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x22d3ee }));
  ant.position.set(0, 0.24, -0.18);
  ant.rotation.x = -0.35;
  root.add(ant);

  root.scale.setScalar(scale);
  return root;
}
