import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { makeQuadcopter, animateQuadRotors } from '../models/uavModels';
import { makeRadar, makeRFAntenna, makeEOIRTurret } from '../models/cuasModels';

interface Props {
  mode: 'welcome' | 'mode-select';
}

/**
 * 3D Tactical Electronic Warfare & C-UAS Air Defense Background
 * Powered by Three.js & GSAP
 * 
 * Features:
 * - AESA Radar & Multi-frequency RF reconnaissance mast
 * - Polar tactical radar rings & 360° sweeping beam
 * - Intruder quadcopters with rotor kinematics & telemetry LEDs
 * - Red/Amber Electronic Jamming & Microwave (HPM) suppression cones
 * - Pulsing Tactical Air Defense Dome (Vòm tác chiến bảo vệ)
 * - Sensor Fusion Data Link particles (Radar + RF + EO/IR)
 * - GSAP-driven interactive mouse parallax & camera mode transitions
 */
export const TacticalEWBackground: React.FC<Props> = ({ mode }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const targetLookRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.5, 0));
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL to adapt visual complexity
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

    // 1. Scene setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060b14, 0.045);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 80);
    camera.position.set(0, 5.0, 13.5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x060b14, 1);

    container.appendChild(renderer.domElement);

    // 2. Tactical Lighting Rig
    const ambientLight = new THREE.AmbientLight(0x0e243a, 1.4);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x38bdf8, 2.0);
    keyLight.position.set(10, 16, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xef4444, 1.2);
    rimLight.position.set(-10, 8, -6);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0x0284c7, 0x051329, 0.9);
    scene.add(hemiLight);

    // 3. Ground Plane & Polar Radar Rings (Tactical EW Grid)
    const gridHelper = new THREE.GridHelper(36, 36, 0x0284c7, 0x0a2238);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    // Tactical Radar Range Rings
    const ringRadii = [3.2, 6.4, 9.6, 13.2];
    const ringGroup = new THREE.Group();
    ringRadii.forEach((r, idx) => {
      const ringGeo = new THREE.RingGeometry(r - 0.035, r + 0.035, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? 0x06b6d4 : 0x10b981,
        transparent: true,
        opacity: 0.35 - idx * 0.05,
        side: THREE.DoubleSide,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.02;
      ringGroup.add(ringMesh);
    });
    scene.add(ringGroup);

    // Azimuth Crosshair lines (0°, 90°, 180°, 270°)
    const crossGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-14, 0.02, 0),
      new THREE.Vector3(14, 0.02, 0),
      new THREE.Vector3(0, 0.02, -14),
      new THREE.Vector3(0, 0.02, 14),
    ]);
    const crossMat = new THREE.LineBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.25,
    });
    const crossLines = new THREE.LineSegments(crossGeo, crossMat);
    scene.add(crossLines);

    // Radar Sweeping Wedge (Quét radar tác chiến)
    const sweepGeo = new THREE.RingGeometry(0.1, 13.5, 32, 1, 0, Math.PI / 3);
    const sweepMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
    });
    const sweepMesh = new THREE.Mesh(sweepGeo, sweepMat);
    sweepMesh.rotation.x = Math.PI / 2;
    sweepMesh.position.y = 0.03;
    scene.add(sweepMesh);

    // 4. Central C-UAS Electronic Warfare Base
    const baseGroup = new THREE.Group();
    baseGroup.position.set(0, 0, 0);

    // Base Pad (Hexagonal command station)
    const padGeo = new THREE.CylinderGeometry(1.6, 1.8, 0.25, 6);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.6,
    });
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.y = 0.125;
    baseGroup.add(padMesh);

    // Glowing border ring around pad
    const padRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.03, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
    );
    padRing.rotation.x = Math.PI / 2;
    padRing.position.y = 0.25;
    baseGroup.add(padRing);

    // AESA 3D Radar
    const radar = makeRadar(1.1);
    radar.position.set(-0.55, 0.25, -0.4);
    baseGroup.add(radar);

    // RF Reconnaissance Antenna Mast
    const rfMast = makeRFAntenna(1.2);
    rfMast.position.set(0.65, 0.25, -0.2);
    baseGroup.add(rfMast);

    // EO/IR Optical Turret
    const eoir = makeEOIRTurret(0.95);
    eoir.position.set(0, 0.25, 0.65);
    baseGroup.add(eoir);

    // Tactical Air Defense Shield Dome (Vòm tác chiến bảo vệ)
    const domeGeo = new THREE.SphereGeometry(3.6, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    const domeMesh = new THREE.Mesh(domeGeo, domeMat);
    domeMesh.position.y = 0.05;
    baseGroup.add(domeMesh);

    scene.add(baseGroup);

    // 5. Intruding UAVs (Rogue targets being suppressed)
    // Drone 1: Quadcopter undergoing electronic jamming
    const drone1 = makeQuadcopter({
      scale: 0.9,
      accentColor: 0xef4444, // Red warning LED
      bodyColor: 0x0f172a,
    });
    drone1.position.set(4.8, 3.8, -2.2);
    scene.add(drone1);

    // Target highlight ring under Drone 1
    const targetRing1 = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.68, 24),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    targetRing1.rotation.x = Math.PI / 2;
    targetRing1.position.y = 0.05;
    scene.add(targetRing1);

    // Drone 2: Distant stealth patrol quadcopter
    const drone2 = makeQuadcopter({
      scale: 0.7,
      accentColor: 0xf59e0b, // Amber LED
      bodyColor: 0x1e293b,
    });
    drone2.position.set(-5.5, 4.4, -4.2);
    scene.add(drone2);

    const targetRing2 = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.56, 24),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    targetRing2.rotation.x = Math.PI / 2;
    targetRing2.position.y = 0.05;
    scene.add(targetRing2);

    // 6. Electronic Warfare (EW) Jamming / Microwave Cone from Base to Drone 1
    // Apex at the EW transmitter, expanding outward engulfing the intruder
    const transmitterPos = new THREE.Vector3(0.65, 1.6, -0.2);
    const drone1Pos = drone1.position;
    const jamDir = new THREE.Vector3().subVectors(drone1Pos, transmitterPos);
    const jamDist = jamDir.length();
    const jamMid = new THREE.Vector3().addVectors(transmitterPos, drone1Pos).multiplyScalar(0.5);

    const jamConeGeo = new THREE.ConeGeometry(1.5, jamDist, 18, 1, true);
    const jamConeMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const jamCone = new THREE.Mesh(jamConeGeo, jamConeMat);
    jamCone.position.copy(jamMid);
    jamCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), jamDir.clone().normalize());
    scene.add(jamCone);

    // EW Pulse Wave Ring traveling down the jamming cone
    const pulseRingGeo = new THREE.TorusGeometry(0.5, 0.035, 8, 24);
    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: 0xfca5a5,
      transparent: true,
      opacity: 0.7,
    });
    const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    scene.add(pulseRing);

    // 7. Tactical Sensor Fusion Data Nodes (Floating particles)
    const particleCount = isSoftwareGl ? 35 : 75;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 26;
      pPositions[i * 3 + 1] = Math.random() * 8 + 0.5;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x06b6d4,
      size: 0.08,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // 8. GSAP Continuous Tactical Animations
    // Pulse Tactical Defense Dome
    const domeAnim = gsap.to(domeMesh.scale, {
      x: 1.05,
      y: 1.06,
      z: 1.05,
      duration: 2.8,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });

    // Pulse Jamming Cone Opacity
    const jamAnim = gsap.to(jamConeMat, {
      opacity: 0.32,
      duration: 1.4,
      repeat: -1,
      yoyo: true,
      ease: 'power1.inOut',
    });

    // Animate radar range rings subtle breath
    const ringAnim = gsap.to(ringGroup.scale, {
      x: 1.025,
      z: 1.025,
      duration: 3.2,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });

    // 9. Pointer Parallax Handler
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerTargetRef.current = { x: nx * 1.5, y: ny * 0.8 };
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    // 10. Resize Handler
    const handleResize = () => {
      if (!mountRef.current) return;
      const w = mountRef.current.clientWidth || window.innerWidth;
      const h = mountRef.current.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // 11. Main Render Loop
    let animationFrameId = 0;
    let clock = new THREE.Clock();
    let pulseT = 0;

    const render = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Spin Drone Rotors
      animateQuadRotors(drone1, delta, 24);
      animateQuadRotors(drone2, delta, 20);

      // Drone 1 hovering kinematics (troubled by jamming: subtle jitter)
      drone1.position.y = 3.8 + Math.sin(elapsed * 2.2) * 0.15;
      drone1.rotation.z = Math.sin(elapsed * 4.0) * 0.08;
      drone1.rotation.x = Math.cos(elapsed * 3.2) * 0.06;
      targetRing1.position.x = drone1.position.x;
      targetRing1.position.z = drone1.position.z;

      // Drone 2 slow stealth orbit
      const d2Angle = elapsed * 0.25;
      drone2.position.x = Math.cos(d2Angle) * 6.5;
      drone2.position.z = Math.sin(d2Angle) * 5.2 - 2.0;
      drone2.position.y = 4.4 + Math.sin(elapsed * 1.5) * 0.2;
      drone2.rotation.y = -d2Angle + Math.PI / 2;
      targetRing2.position.x = drone2.position.x;
      targetRing2.position.z = drone2.position.z;

      // Rotate Tactical Radar Sweep (Quét 360 độ)
      sweepMesh.rotation.z -= delta * 1.2;

      // Rotate AESA Radar Turret scanning
      if (radar.userData.turret) {
        radar.userData.turret.rotation.y = Math.sin(elapsed * 0.8) * 0.85;
      }
      // Rotate EO/IR Turret to track Drone 1
      if (eoir.userData.head) {
        eoir.userData.head.lookAt(drone1.position);
      }

      // Traveling EW Pulse Ring along Jamming Beam
      pulseT = (pulseT + delta * 0.75) % 1;
      pulseRing.position.lerpVectors(transmitterPos, drone1.position, pulseT);
      pulseRing.scale.setScalar(0.4 + pulseT * 1.6);
      pulseRing.quaternion.copy(jamCone.quaternion);

      // Slowly float sensor data points
      particles.rotation.y = elapsed * 0.03;

      // Parallax camera lerp
      const parallaxX = pointerTargetRef.current.x;
      const parallaxY = pointerTargetRef.current.y;
      camera.position.x += (parallaxX - camera.position.x * 0.15) * delta * 1.2;
      camera.position.y += (parallaxY + 5.0 - camera.position.y) * delta * 1.2;
      camera.lookAt(targetLookRef.current);

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    // Clean up
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      domeAnim.kill();
      jamAnim.kill();
      ringAnim.kill();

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

      renderer.dispose();
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Mode camera transition using GSAP
  useEffect(() => {
    const camera = cameraRef.current;
    if (!camera) return;

    if (mode === 'welcome') {
      // Wide frontal tactical panorama
      gsap.to(camera.position, {
        x: 0,
        y: 5.2,
        z: 13.5,
        duration: 1.4,
        ease: 'power2.out',
      });
      gsap.to(targetLookRef.current, {
        x: 0,
        y: 1.5,
        z: 0,
        duration: 1.4,
        ease: 'power2.out',
      });
    } else {
      // Elevated command viewpoint for Mode Selection
      gsap.to(camera.position, {
        x: -1.6,
        y: 6.4,
        z: 12.0,
        duration: 1.4,
        ease: 'power2.out',
      });
      gsap.to(targetLookRef.current, {
        x: 0.4,
        y: 1.8,
        z: -0.5,
        duration: 1.4,
        ease: 'power2.out',
      });
    }
  }, [mode]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none"
      aria-hidden="true"
    />
  );
};
