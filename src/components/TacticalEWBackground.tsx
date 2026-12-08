import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { gsap } from 'gsap';
import { makeQuadcopter, makeFixedWing, animateQuadRotors } from '../models/uavModels';
import {
  makeRadar,
  makeRFAntenna,
  makeEOIRTurret,
  makeHPMDish,
  makeLaserTurret,
} from '../models/cuasModels';

interface Props {
  mode: 'welcome' | 'mode-select';
}

// Module-level reusable math helpers (Zero-GC render loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, -1, 0);

/**
 * 3D Tactical Electronic Warfare & C-UAS Air Defense Background
 * Powered by Three.js + GSAP
 *
 * Designed to frame both flanks and the upper/lower sky around the UI:
 * - Left Flank Battery: HPM Microwave Suppressor + AESA Radar firing jamming cone & shockwaves
 * - Right Flank Battery: EO/IR + Laser Turret + RF DF Mast locking onto intruding UAVs
 * - Center Perimeter: Wide Geodesic Air Defense Dome + 360° Sweeping Polar Radar Grid
 * - Upper Sky: Jammed Rogue Quadcopters & Orbiting Fixed-Wing Intruder
 * - GSAP: Intro crane-in, mode camera transitions, pulsing domes/waves & smooth parallax
 */
export const TacticalEWBackground: React.FC<Props> = ({ mode }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const baseCamRef = useRef({
    x: 0,
    y: 5.6,
    z: 14.8,
    lookX: 0,
    lookY: 2.2,
    lookZ: -1.0,
  });
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const isMountedRef = useRef(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Detect Software WebGL
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    // 2. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050b16);
    scene.fog = new THREE.FogExp2(0x050b16, 0.032);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 7.8, 18.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // 3. Studio Environment Reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 4. Balanced Tactical Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x081326, 1.25);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 2.2);
    keyLight.position.set(10, 18, 10);
    scene.add(keyLight);

    const ewRedLight = new THREE.PointLight(0xef4444, 4.5, 16);
    ewRedLight.position.set(-7.2, 3.0, 0.5);
    scene.add(ewRedLight);

    const sensorCyanLight = new THREE.PointLight(0x22d3ee, 4.5, 16);
    sensorCyanLight.position.set(7.2, 3.0, 0.5);
    scene.add(sensorCyanLight);

    // 5. Tactical Polar Radar Ground & Range Rings
    const gridHelper = new THREE.GridHelper(44, 44, 0x0ea5e9, 0x0c2340);
    gridHelper.position.y = -0.02;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.45;
    scene.add(gridHelper);

    const ringRadii = [3.4, 6.8, 10.2, 13.6, 17.2];
    const ringGroup = new THREE.Group();
    ringRadii.forEach((r, idx) => {
      const ringGeo = new THREE.RingGeometry(r - 0.04, r + 0.04, 72);
      const ringMat = new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? 0x22d3ee : 0x10b981,
        transparent: true,
        opacity: 0.48 - idx * 0.06,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.01;
      ringGroup.add(ringMesh);
    });
    scene.add(ringGroup);

    // Azimuth Radial Lines (every 45 deg)
    const radialPts: THREE.Vector3[] = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      radialPts.push(new THREE.Vector3(Math.cos(angle) * 1.5, 0.02, Math.sin(angle) * 1.5));
      radialPts.push(new THREE.Vector3(Math.cos(angle) * 17.5, 0.02, Math.sin(angle) * 17.5));
    }
    const radialGeo = new THREE.BufferGeometry().setFromPoints(radialPts);
    const radialLines = new THREE.LineSegments(
      radialGeo,
      new THREE.LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.35 })
    );
    scene.add(radialLines);

    // Sweeping 360° Emerald Radar Beam
    const sweepPivot = new THREE.Group();
    sweepPivot.position.y = 0.03;

    const sweepMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 17.0, 32, 1, 0, Math.PI / 3.5),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    sweepMesh.rotation.x = Math.PI / 2;
    sweepPivot.add(sweepMesh);

    const sweepEdgeGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.01, 0),
      new THREE.Vector3(17.0, 0.01, 0),
    ]);
    const sweepEdge = new THREE.Line(
      sweepEdgeGeo,
      new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85 })
    );
    sweepPivot.add(sweepEdge);
    scene.add(sweepPivot);

    // 6. Central Protective Geodesic Air Defense Dome
    const centralGroup = new THREE.Group();
    centralGroup.position.set(0, 0, -1.0);

    const domeGeo = new THREE.SphereGeometry(7.6, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const domeMesh = new THREE.Mesh(domeGeo, domeMat);
    centralGroup.add(domeMesh);

    const domeBaseRing = new THREE.Mesh(
      new THREE.TorusGeometry(7.6, 0.045, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55 })
    );
    domeBaseRing.rotation.x = Math.PI / 2;
    domeBaseRing.position.y = 0.05;
    centralGroup.add(domeBaseRing);

    // Central C-UAS Hub
    const centerPad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.7, 0.3, 6),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 })
    );
    centerPad.position.y = 0.15;
    centralGroup.add(centerPad);

    const centerRfMast = makeRFAntenna(1.3);
    centerRfMast.position.set(0, 0.3, 0);
    centralGroup.add(centerRfMast);

    scene.add(centralGroup);

    // 7. LEFT FLANK BATTERY: HPM Microwave & Jamming Station (Visibly frames left side)
    const leftStation = new THREE.Group();
    leftStation.position.set(-7.4, 0, 0.6);

    const leftPad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.8, 0.32, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 })
    );
    leftPad.position.y = 0.16;
    leftStation.add(leftPad);

    const leftPadGlow = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.04, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    leftPadGlow.rotation.x = Math.PI / 2;
    leftPadGlow.position.y = 0.32;
    leftStation.add(leftPadGlow);

    const hpmDish = makeHPMDish(1.45);
    hpmDish.position.set(0.25, 0.32, 0.1);
    leftStation.add(hpmDish);

    const leftRadar = makeRadar(1.15);
    leftRadar.position.set(-0.7, 0.32, -0.35);
    leftStation.add(leftRadar);

    scene.add(leftStation);

    // 8. RIGHT FLANK BATTERY: EO/IR + Laser + RF DF Station (Visibly frames right side)
    const rightStation = new THREE.Group();
    rightStation.position.set(7.4, 0, 0.6);

    const rightPad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.8, 0.32, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 })
    );
    rightPad.position.y = 0.16;
    rightStation.add(rightPad);

    const rightPadGlow = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.04, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    rightPadGlow.rotation.x = Math.PI / 2;
    rightPadGlow.position.y = 0.32;
    rightStation.add(rightPadGlow);

    const laserTurret = makeLaserTurret(1.3);
    laserTurret.position.set(-0.3, 0.32, 0.15);
    rightStation.add(laserTurret);

    const eoirTurret = makeEOIRTurret(1.2);
    eoirTurret.position.set(0.65, 0.32, -0.2);
    rightStation.add(eoirTurret);

    const rightRfMast = makeRFAntenna(1.15);
    rightRfMast.position.set(0.15, 0.32, -0.65);
    rightStation.add(rightRfMast);

    scene.add(rightStation);

    // 9. INTRUDING DRONES (Positioned prominently on upper-left, upper-right, and sky arc)
    // Drone 1: Jammed Rogue Quadcopter on Upper-Left Sky
    const drone1 = makeQuadcopter({
      scale: 1.05,
      accentColor: 0xef4444,
      bodyColor: 0x0f172a,
    });
    drone1.position.set(-5.0, 5.2, -1.8);
    scene.add(drone1);

    const drone1Reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 0.96, 6),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    drone1Reticle.position.copy(drone1.position);
    scene.add(drone1Reticle);

    // Aim HPM dish toward Drone 1
    if (hpmDish.userData.dishGroup) {
      hpmDish.userData.dishGroup.lookAt(drone1.position);
    }

    // HPM / EW Red Jamming Cone (apex at HPM dish -> expanding onto Drone 1)
    const hpmEmitterWorld = new THREE.Vector3(-7.15, 1.35, 0.7);
    const jamDir = new THREE.Vector3().subVectors(drone1.position, hpmEmitterWorld);
    const jamDist = jamDir.length();
    const jamMid = new THREE.Vector3().addVectors(hpmEmitterWorld, drone1.position).multiplyScalar(0.5);

    const jamConeMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const jamCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, jamDist, 20, 1, true),
      jamConeMat
    );
    jamCone.position.copy(jamMid);
    jamCone.quaternion.setFromUnitVectors(_upVec, jamDir.clone().normalize());
    scene.add(jamCone);

    // Wireframe overlay on Jamming Cone for crisp tactical visibility
    const jamWireMat = new THREE.MeshBasicMaterial({
      color: 0xfca5a5,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const jamConeWire = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, jamDist, 10, 4, true),
      jamWireMat
    );
    jamConeWire.position.copy(jamMid);
    jamConeWire.quaternion.copy(jamCone.quaternion);
    scene.add(jamConeWire);

    // Expanding EW Shockwave Rings traveling down the HPM cone
    const shockwaves = Array.from({ length: 3 }, () => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.035, 8, 28),
        new THREE.MeshBasicMaterial({
          color: 0xf87171,
          transparent: true,
          opacity: 0.85,
        })
      );
      m.quaternion.copy(jamCone.quaternion);
      m.rotateX(Math.PI / 2);
      scene.add(m);
      return m;
    });

    // Drone 2: Tracked Intruder Quadcopter on Upper-Right Sky
    const drone2 = makeQuadcopter({
      scale: 0.95,
      accentColor: 0xf59e0b,
      bodyColor: 0x1e293b,
    });
    drone2.position.set(5.2, 4.9, -1.4);
    scene.add(drone2);

    const drone2Reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 0.9, 24),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    scene.add(drone2Reticle);

    // Laser / EO-IR Tracking Beam from Right Battery to Drone 2
    const laserOrigin = new THREE.Vector3(7.1, 1.05, 0.75);
    const trackBeamGeo = new THREE.BufferGeometry().setFromPoints([
      laserOrigin.clone(),
      drone2.position.clone(),
    ]);
    const trackBeam = new THREE.Line(
      trackBeamGeo,
      new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.9 })
    );
    scene.add(trackBeam);

    // Secondary Cyan Sensor Lock Cone from Right RF/EO-IR Station
    const trackDir = new THREE.Vector3().subVectors(drone2.position, laserOrigin);
    const trackMid = new THREE.Vector3().addVectors(laserOrigin, drone2.position).multiplyScalar(0.5);
    const trackConeMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const trackCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, trackDir.length(), 16, 1, true),
      trackConeMat
    );
    trackCone.position.copy(trackMid);
    trackCone.quaternion.setFromUnitVectors(_upVec, trackDir.clone().normalize());
    scene.add(trackCone);

    // Drone 3: Stealth Fixed-Wing UAV orbiting across the upper sky
    const patrolWing = makeFixedWing({ scale: 0.85, color: 0x334155 });
    patrolWing.position.set(0, 6.4, -5.5);
    scene.add(patrolWing);

    // 10. Expanding RF DF Ground Wave Rings
    const rfPulseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 0.95, 48),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    rfPulseRing.rotation.x = Math.PI / 2;
    rfPulseRing.position.set(0, 0.04, -1.0);
    scene.add(rfPulseRing);

    // 11. Tactical Airspace Particle Cloud
    const pCount = isSoftwareGl ? 45 : 110;
    const pGeo = new THREE.BufferGeometry();
    const pArr = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pArr[i * 3] = (Math.random() - 0.5) * 32;
      pArr[i * 3 + 1] = Math.random() * 9.5 + 0.4;
      pArr[i * 3 + 2] = (Math.random() - 0.5) * 24 - 2;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        color: 0x38bdf8,
        size: 0.09,
        transparent: true,
        opacity: 0.7,
      })
    );
    scene.add(particles);

    // 12. GSAP Choreographed Animations
    const gsapCtx = gsap.context(() => {
      // Smooth intro crane-in on mount
      if (!isMountedRef.current) {
        isMountedRef.current = true;
        gsap.fromTo(
          baseCamRef.current,
          { y: 8.2, z: 19.5 },
          {
            y: mode === 'mode-select' ? 6.4 : 5.6,
            z: mode === 'mode-select' ? 13.8 : 14.8,
            duration: 1.8,
            ease: 'power3.out',
          }
        );
      }

      // Protective Dome Breathing Pulse
      gsap.to(domeMesh.scale, {
        x: 1.045,
        y: 1.055,
        z: 1.045,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      // Jamming Cone Surge
      gsap.to(jamConeMat, {
        opacity: 0.36,
        duration: 1.1,
        repeat: -1,
        yoyo: true,
        ease: 'power1.inOut',
      });
      gsap.to(ewRedLight, {
        intensity: 7.5,
        duration: 1.1,
        repeat: -1,
        yoyo: true,
        ease: 'power1.inOut',
      });

      // Expanding RF Pulse Ring
      gsap.fromTo(
        rfPulseRing.scale,
        { x: 1, y: 1, z: 1 },
        { x: 14, y: 14, z: 1, duration: 3.4, repeat: -1, ease: 'power1.out' }
      );
      gsap.fromTo(
        rfPulseRing.material,
        { opacity: 0.75 },
        { opacity: 0.0, duration: 3.4, repeat: -1, ease: 'power1.out' }
      );
    });

    // 13. Pointer Parallax & Resize Handlers
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerTargetRef.current.x = nx * 1.1;
      pointerTargetRef.current.y = ny * 0.6;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!mountRef.current) return;
      const w = mountRef.current.clientWidth || window.innerWidth;
      const h = mountRef.current.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 14. Render Loop with Software-WebGL Pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Spin Rotors
      animateQuadRotors(drone1, delta, 26);
      animateQuadRotors(drone2, delta, 24);

      // Drone 1 (Left-Upper): Hovering under EW jamming stress
      drone1.position.y = 5.2 + Math.sin(elapsed * 2.4) * 0.18;
      drone1.position.x = -5.0 + Math.cos(elapsed * 1.3) * 0.25;
      drone1.rotation.z = Math.sin(elapsed * 6.5) * 0.1;
      drone1.rotation.x = Math.cos(elapsed * 5.2) * 0.07;

      drone1Reticle.position.copy(drone1.position);
      drone1Reticle.lookAt(camera.position);
      drone1Reticle.rotation.z = elapsed * 1.4;

      // Update Shockwaves traveling along HPM beam
      shockwaves.forEach((sw, idx) => {
        const t = (elapsed * 0.85 + idx * 0.333) % 1;
        sw.position.lerpVectors(hpmEmitterWorld, drone1.position, t);
        sw.scale.setScalar(0.35 + t * 2.4);
        (sw.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
        _vecA.subVectors(drone1.position, hpmEmitterWorld).normalize();
        sw.quaternion.setFromUnitVectors(_upVec, _vecA);
        sw.rotateX(Math.PI / 2);
      });

      // Drone 2 (Right-Upper): Tracked by Laser & EO/IR
      drone2.position.y = 4.9 + Math.sin(elapsed * 1.8 + 1.2) * 0.22;
      drone2.position.x = 5.2 + Math.sin(elapsed * 0.9) * 0.45;
      drone2.rotation.y = elapsed * 0.4;

      drone2Reticle.position.copy(drone2.position);
      drone2Reticle.lookAt(camera.position);

      // Update Laser Tracking Beam & Cone
      const beamAttr = trackBeamGeo.attributes.position as THREE.BufferAttribute;
      beamAttr.setXYZ(1, drone2.position.x, drone2.position.y, drone2.position.z);
      beamAttr.needsUpdate = true;

      _vecA.subVectors(drone2.position, laserOrigin);
      _vecB.addVectors(laserOrigin, drone2.position).multiplyScalar(0.5);
      trackCone.position.copy(_vecB);
      trackCone.quaternion.setFromUnitVectors(_upVec, _vecA.normalize());

      // Track turret heads toward targets
      if (eoirTurret.userData.head) {
        eoirTurret.userData.head.lookAt(drone2.position);
      }
      if (laserTurret.userData.head) {
        laserTurret.userData.head.lookAt(drone2.position);
      }

      // Sweep Radar & AESA Turret
      sweepPivot.rotation.y -= delta * 1.1;
      if (leftRadar.userData.turret) {
        leftRadar.userData.turret.rotation.y = Math.sin(elapsed * 0.9) * 0.85;
      }

      // Orbit Fixed-Wing UAV across upper/back sky
      const wingT = elapsed * 0.32;
      const nextX = Math.sin(wingT) * 9.5;
      const nextZ = Math.cos(wingT * 2) * 2.8 - 5.5;
      const nextY = 6.3 + Math.sin(elapsed * 1.2) * 0.35;
      _vecA.set(nextX - patrolWing.position.x, nextY - patrolWing.position.y, nextZ - patrolWing.position.z);
      patrolWing.position.set(nextX, nextY, nextZ);
      if (_vecA.lengthSq() > 0.0001) {
        _vecB.copy(patrolWing.position).add(_vecA);
        patrolWing.lookAt(_vecB);
      }

      // Float tactical airspace particles
      particles.rotation.y = elapsed * 0.025;

      // Damped mouse parallax added cleanly on top of GSAP base camera
      const dampFactor = 1 - Math.exp(-4.5 * delta);
      pointerSmoothRef.current.x += (pointerTargetRef.current.x - pointerSmoothRef.current.x) * dampFactor;
      pointerSmoothRef.current.y += (pointerTargetRef.current.y - pointerSmoothRef.current.y) * dampFactor;

      const bc = baseCamRef.current;
      camera.position.set(
        bc.x + pointerSmoothRef.current.x,
        bc.y + pointerSmoothRef.current.y,
        bc.z
      );
      camera.lookAt(bc.lookX, bc.lookY, bc.lookZ);

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      gsapCtx.revert();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });

      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
    };
  }, []);

  // GSAP Camera Transition between Welcome & Mode-Select
  useEffect(() => {
    if (!isMountedRef.current) return;
    if (mode === 'welcome') {
      gsap.to(baseCamRef.current, {
        x: 0,
        y: 5.6,
        z: 14.8,
        lookX: 0,
        lookY: 2.2,
        lookZ: -1.0,
        duration: 1.5,
        ease: 'power2.inOut',
      });
    } else {
      gsap.to(baseCamRef.current, {
        x: 0.8,
        y: 6.5,
        z: 13.6,
        lookX: 0,
        lookY: 2.4,
        lookZ: -1.2,
        duration: 1.5,
        ease: 'power2.inOut',
      });
    }
  }, [mode]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
      aria-hidden="true"
    />
  );
};
