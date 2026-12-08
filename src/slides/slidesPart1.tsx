import React, { useState, useRef } from 'react';
import * as THREE from 'three';
import { SlideDefinition, SlideSceneProps } from '../types/slides';
import { SlideCanvas3D } from '../components/lecture/SlideCanvas3D';
import { createCSS2DLabel, HUD_COLORS } from '../utils/threeHelpers';
import {
  makeQuadcopter,
  animateQuadRotors,
  makeFixedWing,
  makeFPVGoggles,
  makeControllerTX,
  makeSatellite,
  makePerson,
  makeBuilding,
  QuadParts,
} from '../models';

/* ============================================================================
 * SLIDE 0 - BÌA
 * ========================================================================== */
const Slide0Scene: React.FC<SlideSceneProps> = (props) => {
  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [5.5, 3.8, 6.2], targetPos: [0, 1.4, 0], shadows: true }}
      onSetup={(stage) => {
        const { scene } = stage;

        // Minimal city grid blocks
        const city = new THREE.Group();
        const blockCoords: [number, number, number, number, number][] = [
          [-5, -4, 1.6, 2.2, 1.6],
          [-2.8, -5, 1.4, 3.4, 1.4],
          [3.6, -4.5, 1.8, 2.8, 1.5],
          [5.5, -2.2, 1.4, 1.9, 1.6],
          [-5.2, 2.5, 1.5, 1.7, 1.5],
          [4.8, 3.2, 1.6, 2.5, 1.6],
          [0, -6.2, 2.2, 4.0, 1.8],
        ];
        blockCoords.forEach(([x, z, w, h, d]) => {
          const b = makeBuilding({ width: w, height: h, depth: d, color: 0x162238, roofAccent: 0x0ea5e9 });
          b.position.set(x, 0, z);
          city.add(b);
        });
        scene.add(city);

        const drone = makeQuadcopter({ scale: 1.55 });
        drone.position.set(0, 1.7, 0);
        scene.add(drone);

        const label = createCSS2DLabel('UAV đa cánh quạt (Quadcopter)', 'cyan', [0, 0.8, 0], props.isLightTheme);
        drone.add(label);

        return {
          onFrame: (elapsed, delta) => {
            animateQuadRotors(drone, delta, 24);
            drone.position.y = 1.7 + Math.sin(elapsed * 1.4) * 0.16;
            drone.rotation.z = Math.sin(elapsed * 0.9) * 0.04;
            drone.rotation.y = elapsed * 0.25;

            const leds = drone.userData.leds as THREE.Mesh[] | undefined;
            if (leds) {
              const blink = Math.sin(elapsed * 7) > 0 ? 2.1 : 0.25;
              leds.forEach((l) => {
                (l.material as THREE.MeshStandardMaterial).emissiveIntensity = blink;
              });
            }

            const angle = elapsed * 0.12;
            stage.camera.position.x = Math.cos(angle) * 6.5;
            stage.camera.position.z = Math.sin(angle) * 6.5;
          },
        };
      }}
    >
      <div className="pointer-events-none absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-slate-950/85 border border-cyan-500/40 text-xs text-cyan-200 font-mono">
        Kéo chuột để xoay · Cuộn để phóng to/thu nhỏ
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 1 - MỤC TIÊU VÀ CẤU TRÚC BÀI
 * ========================================================================== */
const Slide1Scene: React.FC<SlideSceneProps> = (props) => {
  const [hoveredNode, setHoveredNode] = useState<string>('Bấm vào một nhánh để nhảy tới slide tương ứng');

  const treeNodes: { label: string; slideId: number; pos: [number, number, number]; color: number; chapter: string }[] = [
    { label: 'Khái niệm UAV (S.2)', slideId: 2, pos: [-3.6, 2.2, 1.2], color: HUD_COLORS.cyan, chapter: 'Chương 1' },
    { label: 'Phân loại UAV (S.6-7)', slideId: 6, pos: [-3.6, 1.2, 2.5], color: HUD_COLORS.cyan, chapter: 'Chương 1' },
    { label: 'Cấu tạo UAV (S.8-12)', slideId: 8, pos: [-3.6, 0.2, 1.4], color: HUD_COLORS.cyan, chapter: 'Chương 1' },
    { label: 'Nguyên lý bay (S.13-18)', slideId: 13, pos: [-1.4, 2.4, -1.2], color: HUD_COLORS.cyan, chapter: 'Chương 1' },
    { label: 'Ứng dụng (S.19-20)', slideId: 19, pos: [-1.4, 1.2, -2.4], color: HUD_COLORS.cyan, chapter: 'Chương 1' },
    { label: 'Văn bản pháp luật (S.21-25)', slideId: 21, pos: [-1.4, 0.2, -1.0], color: HUD_COLORS.amber, chapter: 'Chương 1' },
    { label: 'Nguy cơ ANTT (S.26-27)', slideId: 26, pos: [2.8, 2.2, 1.5], color: HUD_COLORS.red, chapter: 'Chương 2' },
    { label: 'Phát hiện C-UAS (S.28-33)', slideId: 28, pos: [2.8, 1.2, 0], color: HUD_COLORS.green, chapter: 'Chương 2' },
    { label: 'Chế áp mềm (S.34-36)', slideId: 34, pos: [2.8, 0.2, -1.5], color: HUD_COLORS.amber, chapter: 'Chương 2' },
    { label: 'Chế áp cứng & Xử lý (S.37-42)', slideId: 37, pos: [1.5, 2.3, -2.0], color: HUD_COLORS.red, chapter: 'Chương 2' },
  ];

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 5.2, 8.8], targetPos: [0, 1.2, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const clickables: THREE.Mesh[] = [];

        // Root hub
        const rootOrb = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.5, 1),
          new THREE.MeshStandardMaterial({ color: HUD_COLORS.cyan, emissive: 0x0891b2, emissiveIntensity: 0.6, roughness: 0.25 })
        );
        rootOrb.position.set(0, 1.6, 0);
        scene.add(rootOrb);
        rootOrb.add(createCSS2DLabel('Bài giảng UAV (1,5 ngày)', 'cyan', [0, 0.7, 0], props.isLightTheme));

        treeNodes.forEach((n) => {
          const geo = new THREE.SphereGeometry(0.28, 16, 16);
          const mat = new THREE.MeshStandardMaterial({
            color: n.color,
            emissive: n.color,
            emissiveIntensity: 0.45,
            roughness: 0.3,
          });
          const orb = new THREE.Mesh(geo, mat);
          orb.position.set(n.pos[0], n.pos[1], n.pos[2]);
          orb.userData = { slideId: n.slideId, label: n.label, chapter: n.chapter };
          scene.add(orb);
          clickables.push(orb);

          const tone = n.color === HUD_COLORS.green ? 'green' : n.color === HUD_COLORS.red ? 'red' : n.color === HUD_COLORS.amber ? 'amber' : 'cyan';
          orb.add(createCSS2DLabel(n.label, tone, [0, 0.42, 0], props.isLightTheme));

          const lineGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 1.6, 0),
            new THREE.Vector3(n.pos[0], n.pos[1], n.pos[2]),
          ]);
          const line = new THREE.Line(
            lineGeo,
            new THREE.LineBasicMaterial({ color: n.color, transparent: true, opacity: 0.55 })
          );
          scene.add(line);
        });

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();

        const handlePointerDown = (ev: PointerEvent) => {
          const rect = stage.renderer.domElement.getBoundingClientRect();
          pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, stage.camera);
          const hits = raycaster.intersectObjects(clickables, false);
          if (hits.length > 0) {
            const target = hits[0].object.userData as { slideId: number; label: string; chapter: string };
            setHoveredNode(`${target.chapter}: Đang chuyển tới ${target.label}`);
            props.onGoToSlide(target.slideId);
          }
        };

        stage.renderer.domElement.addEventListener('pointerdown', handlePointerDown);

        return {
          onFrame: (elapsed) => {
            rootOrb.rotation.y = elapsed * 0.6;
            clickables.forEach((m, idx) => {
              m.position.y = treeNodes[idx].pos[1] + Math.sin(elapsed * 1.6 + idx) * 0.08;
            });
          },
          onDispose: () => {
            stage.renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
          },
        };
      }}
    >
      <div className="absolute top-3 right-3 flex flex-wrap gap-1.5 max-w-[340px] justify-end">
        {treeNodes.map((n) => (
          <button
            key={n.slideId}
            type="button"
            onClick={() => props.onGoToSlide(n.slideId)}
            className="px-2.5 py-1 rounded-md bg-slate-950/90 hover:bg-cyan-950 border border-cyan-500/40 text-[11px] font-medium text-cyan-200 cursor-pointer transition-colors"
          >
            {n.label}
          </button>
        ))}
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-slate-950/85 border border-slate-700 text-xs text-slate-200">
        {hoveredNode}
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 2 - KHÁI NIỆM: UAV
 * ========================================================================== */
const Slide2Scene: React.FC<SlideSceneProps> = (props) => {
  const [mode, setMode] = useState<'remote' | 'auto'>(props.step >= 1 ? 'auto' : 'remote');
  const modeRef = useRef<'remote' | 'auto'>(mode);
  modeRef.current = mode;

  const toggleMode = (next: 'remote' | 'auto') => {
    setMode(next);
    modeRef.current = next;
  };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [7.5, 4.8, 8.2], targetPos: [0, 1.5, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const fw = makeFixedWing({ scale: 1.05, color: 0x334155 });
        scene.add(fw);
        const uavLabel = createCSS2DLabel('UAV trinh sát cánh bằng (không phi công)', 'cyan', [0, 1.0, 0], props.isLightTheme);
        fw.add(uavLabel);

        // Remote mode objects: GCS station + TX + cyan beam
        const remoteGroup = new THREE.Group();
        const tx = makeControllerTX(1.2);
        tx.position.set(0, 0.85, 4.2);
        const operator = makePerson({ scale: 0.75, uniform: 'slate' });
        operator.position.set(0, 0, 4.6);
        remoteGroup.add(tx, operator);
        operator.add(createCSS2DLabel('Trạm điều khiển mặt đất (GCS)', 'cyan', [0, 1.85, 0], props.isLightTheme));

        const rfBeamGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 1.0, 4.1),
          new THREE.Vector3(0, 2.3, 0),
        ]);
        const rfBeam = new THREE.Line(rfBeamGeo, new THREE.LineBasicMaterial({ color: HUD_COLORS.cyan }));
        remoteGroup.add(rfBeam);
        scene.add(remoteGroup);

        // Auto mode objects: Satellite + Waypoints + Path
        const autoGroup = new THREE.Group();
        const sat = makeSatellite(0.95);
        sat.position.set(-2.5, 4.8, -2.5);
        sat.add(createCSS2DLabel('Vệ tinh GNSS/GPS', 'green', [0, 0.65, 0], props.isLightTheme));
        autoGroup.add(sat);

        const wpCoords: [number, number, number][] = [
          [3.2, 2.2, 0],
          [0, 2.4, -3.2],
          [-3.2, 2.2, 0],
          [0, 2.4, 3.2],
        ];
        wpCoords.forEach(([wx, wy, wz], idx) => {
          const wp = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.18, 0),
            new THREE.MeshStandardMaterial({ color: HUD_COLORS.green, emissive: 0x16a34a, emissiveIntensity: 0.8 })
          );
          wp.position.set(wx, wy, wz);
          wp.add(createCSS2DLabel(`Điểm ${idx + 1}`, 'green', [0, 0.35, 0], props.isLightTheme));
          autoGroup.add(wp);
        });

        const loopPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * Math.PI * 2;
          loopPts.push(new THREE.Vector3(Math.cos(a) * 3.2, 2.3, Math.sin(a) * 3.2));
        }
        const pathLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(loopPts),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.green })
        );
        autoGroup.add(pathLine);

        const satBeamGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-2.5, 4.6, -2.5),
          new THREE.Vector3(0, 2.3, 0),
        ]);
        const satBeam = new THREE.Line(satBeamGeo, new THREE.LineBasicMaterial({ color: HUD_COLORS.green }));
        autoGroup.add(satBeam);
        scene.add(autoGroup);

        return {
          onStepChange: (step) => {
            if (step === 0) toggleMode('remote');
            if (step >= 1) toggleMode('auto');
          },
          onFrame: (elapsed, delta) => {
            const prop = fw.userData.propeller as THREE.Group | undefined;
            if (prop) prop.rotation.z += delta * 28;

            const a = elapsed * 0.55;
            const px = Math.cos(a) * 3.2;
            const pz = Math.sin(a) * 3.2;
            const py = 2.3 + Math.sin(elapsed * 1.8) * 0.1;
            fw.position.set(px, py, pz);
            fw.rotation.y = -a;
            fw.rotation.z = 0.22;

            const isAuto = modeRef.current === 'auto';
            remoteGroup.visible = !isAuto;
            autoGroup.visible = isAuto;

            const rfPos = rfBeamGeo.attributes.position as THREE.BufferAttribute;
            rfPos.setXYZ(1, px, py, pz);
            rfPos.needsUpdate = true;

            const satPos = satBeamGeo.attributes.position as THREE.BufferAttribute;
            satPos.setXYZ(1, px, py, pz);
            satPos.needsUpdate = true;
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex gap-2">
        <button
          type="button"
          onClick={() => toggleMode('remote')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
            mode === 'remote'
              ? 'bg-cyan-600 text-white border-cyan-400'
              : 'bg-slate-950/90 text-slate-300 border-slate-700 hover:border-cyan-500'
          }`}
        >
          Điều khiển từ xa (GCS)
        </button>
        <button
          type="button"
          onClick={() => toggleMode('auto')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
            mode === 'auto'
              ? 'bg-emerald-600 text-white border-emerald-400'
              : 'bg-slate-950/90 text-slate-300 border-slate-700 hover:border-emerald-500'
          }`}
        >
          Tự động (INS + GNSS)
        </button>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 3 - PHÂN BIỆT: DRONE - FLYCAM - FPV DRONE
 * ========================================================================== */
const Slide3Scene: React.FC<SlideSceneProps> = (props) => {
  const [focus, setFocus] = useState<'all' | 'drone' | 'flycam' | 'fpv' | 'pov'>('all');
  const focusRef = useRef(focus);
  focusRef.current = focus;
  const stageObjRef = useRef<{ tweenCamera: (p: [number, number, number], t?: [number, number, number]) => void } | null>(null);

  const selectFocus = (next: 'all' | 'drone' | 'flycam' | 'fpv' | 'pov') => {
    setFocus(next);
    focusRef.current = next;
    const st = stageObjRef.current;
    if (!st) return;
    if (next === 'all') st.tweenCamera([0, 3.6, 8.0], [0, 0.9, 0]);
    if (next === 'drone') st.tweenCamera([-2.8, 2.0, 3.4], [-2.8, 0.9, 0]);
    if (next === 'flycam') st.tweenCamera([0, 2.0, 3.4], [0, 0.9, 0]);
    if (next === 'fpv') st.tweenCamera([2.8, 2.0, 3.4], [2.8, 0.9, 0]);
  };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.6, 8.0], targetPos: [0, 0.9, 0] }}
      onSetup={(stage) => {
        stageObjRef.current = stage;
        const { scene } = stage;

        // 1. Drone (Left)
        const drone = makeQuadcopter({ scale: 0.95, withCamera: false });
        drone.position.set(-2.8, 0.9, 0);
        drone.add(createCSS2DLabel('Drone dân dụng cơ bản', 'cyan', [0, 0.75, 0], props.isLightTheme));
        scene.add(drone);

        // 2. Flycam (Center) + phone screen mockup
        const flycam = makeQuadcopter({ scale: 1.0, withCamera: true, accentColor: 0xf59e0b });
        flycam.position.set(0, 0.95, 0);
        flycam.add(createCSS2DLabel('Flycam (Gimbal + Camera)', 'amber', [0, 0.78, 0], props.isLightTheme));
        scene.add(flycam);

        const phone = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.34, 0.04),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
        );
        phone.position.set(0, 0.22, 1.15);
        phone.rotation.x = -0.45;
        const phoneScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.48, 0.26),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee })
        );
        phoneScreen.position.z = 0.025;
        phone.add(phoneScreen);
        phone.add(createCSS2DLabel('Màn hình điện thoại', 'amber', [0, 0.3, 0], props.isLightTheme));
        scene.add(phone);

        // 3. FPV Drone (Right) + Goggles + Race gates
        const fpv = makeQuadcopter({ scale: 0.85, bodyColor: 0x0f172a, accentColor: 0xef4444 });
        fpv.position.set(2.8, 0.95, 0);
        fpv.add(createCSS2DLabel('FPV Drone tốc độ cao', 'red', [0, 0.72, 0], props.isLightTheme));
        scene.add(fpv);

        const goggles = makeFPVGoggles(1.1);
        goggles.position.set(2.8, 0.05, 1.15);
        goggles.add(createCSS2DLabel('Kính FPV che kín mắt', 'red', [0, 0.42, 0], props.isLightTheme));
        scene.add(goggles);

        // Race rings for FPV POV flight
        const gatesGroup = new THREE.Group();
        const gateRingMat = new THREE.MeshStandardMaterial({ color: HUD_COLORS.red, emissive: 0x991b1b, emissiveIntensity: 0.6 });
        for (let i = 0; i < 6; i++) {
          const z = -4 - i * 5.5;
          const x = Math.sin(i * 1.1) * 2.2;
          const gate = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.09, 10, 24), gateRingMat);
          gate.position.set(x, 1.9, z);
          gatesGroup.add(gate);
        }
        scene.add(gatesGroup);

        let povT = 0;
        return {
          onStepChange: (step) => {
            if (step === 0) selectFocus('all');
            if (step === 1) selectFocus('flycam');
            if (step === 2) selectFocus('fpv');
          },
          onFrame: (elapsed, delta) => {
            animateQuadRotors(drone, delta, 20);
            animateQuadRotors(flycam, delta, 20);
            animateQuadRotors(fpv, delta, 32);

            drone.position.y = 0.9 + Math.sin(elapsed * 2) * 0.06;
            flycam.position.y = 0.95 + Math.sin(elapsed * 1.8 + 1) * 0.05;

            if (focusRef.current === 'pov') {
              povT = (povT + delta * 0.28) % 1;
              const z = 1.5 - povT * 34;
              const idx = Math.max(0, Math.min(5, Math.floor((-z - 2) / 5.5)));
              const targetX = Math.sin(idx * 1.1) * 2.2;
              stage.camera.position.set(targetX * 0.85, 1.9 + Math.sin(elapsed * 4) * 0.08, z + 1.4);
              stage.controls.target.set(targetX, 1.9, z - 4);
              fpv.position.set(targetX * 0.85, 1.75, z + 0.5);
              fpv.rotation.x = -0.38;
              fpv.rotation.z = Math.sin(elapsed * 3) * 0.25;
            } else {
              fpv.position.set(2.8, 0.95 + Math.sin(elapsed * 2.6) * 0.07, 0);
              fpv.rotation.set(0, 0, 0);
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        {[
          { id: 'all', label: 'Cả 3 loại' },
          { id: 'drone', label: 'Zoom Drone' },
          { id: 'flycam', label: 'Zoom Flycam' },
          { id: 'fpv', label: 'Zoom FPV' },
        ].map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => selectFocus(b.id as typeof focus)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              focus === b.id ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            {b.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => selectFocus(focus === 'pov' ? 'all' : 'pov')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
            focus === 'pov' ? 'bg-red-600 text-white border-red-400' : 'bg-amber-600 hover:bg-amber-500 text-white border-amber-400'
          }`}
        >
          {focus === 'pov' ? 'Thoát góc nhìn FPV' : 'Nhìn qua kính FPV'}
        </button>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 4 - DRONE LIGHT VÀ DRONE HỎA THUẬT
 * ========================================================================== */
const Slide4Scene: React.FC<SlideSceneProps> = (props) => {
  const [tab, setTab] = useState<'light' | 'pyro'>('light');
  const [swarmSpin, setSwarmSpin] = useState(false);
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const spinRef = useRef(swarmSpin);
  spinRef.current = swarmSpin;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.2, 11.5], targetPos: [0, 2.5, 0], fogDensity: 0.008 }}
      onSetup={(stage, stateRef) => {
        const { scene } = stage;
        const count = stateRef.current.isLiteMode ? 240 : 500;

        // Build target shapes (star, bird wing, "UAV" letters)
        const starPts: THREE.Vector3[] = [];
        const birdPts: THREE.Vector3[] = [];
        const textPts: THREE.Vector3[] = [];
        const scatterPts: THREE.Vector3[] = [];

        for (let i = 0; i < count; i++) {
          const t = (i / count) * Math.PI * 2;
          // 5-pointed star
          const seg = Math.floor((i / count) * 10);
          const nextSeg = (seg + 1) % 10;
          const r1 = seg % 2 === 0 ? 3.2 : 1.35;
          const r2 = nextSeg % 2 === 0 ? 3.2 : 1.35;
          const a1 = (seg * Math.PI) / 5 - Math.PI / 2;
          const a2 = (nextSeg * Math.PI) / 5 - Math.PI / 2;
          const localT = ((i / count) * 10) % 1;
          const sx = THREE.MathUtils.lerp(Math.cos(a1) * r1, Math.cos(a2) * r2, localT);
          const sy = 3.0 + THREE.MathUtils.lerp(Math.sin(a1) * r1, Math.sin(a2) * r2, localT);
          starPts.push(new THREE.Vector3(sx, sy, (Math.random() - 0.5) * 0.4));

          // Winged bird silhouette
          const bx = ((i / count) - 0.5) * 7.2;
          const wingY = 2.8 + Math.abs(Math.sin(bx * 0.7)) * 1.4 - Math.abs(bx) * 0.15;
          birdPts.push(new THREE.Vector3(bx, wingY, Math.cos(t * 2) * 0.4));

          // "UAV" block glyphs
          const letterIdx = i % 3;
          const lt = ((i - letterIdx) / 3) / (count / 3);
          let tx = 0;
          let ty = 2.8;
          if (letterIdx === 0) {
            // U
            if (lt < 0.35) { tx = -3.4; ty = 4.2 - (lt / 0.35) * 2.4; }
            else if (lt < 0.65) { tx = -3.4 + ((lt - 0.35) / 0.3) * 1.4; ty = 1.8; }
            else { tx = -2.0; ty = 1.8 + ((lt - 0.65) / 0.35) * 2.4; }
          } else if (letterIdx === 1) {
            // A
            if (lt < 0.4) { tx = -0.8 + (lt / 0.4) * 0.8; ty = 1.8 + (lt / 0.4) * 2.4; }
            else if (lt < 0.8) { tx = ((lt - 0.4) / 0.4) * 0.8; ty = 4.2 - ((lt - 0.4) / 0.4) * 2.4; }
            else { tx = -0.45 + ((lt - 0.8) / 0.2) * 0.9; ty = 2.75; }
          } else {
            // V
            if (lt < 0.5) { tx = 1.8 + (lt / 0.5) * 0.8; ty = 4.2 - (lt / 0.5) * 2.4; }
            else { tx = 2.6 + ((lt - 0.5) / 0.5) * 0.8; ty = 1.8 + ((lt - 0.5) / 0.5) * 2.4; }
          }
          textPts.push(new THREE.Vector3(tx, ty, 0));

          scatterPts.push(new THREE.Vector3((Math.random() - 0.5) * 9, 1 + Math.random() * 4.5, (Math.random() - 0.5) * 5));
        }

        const geo = new THREE.SphereGeometry(0.065, 6, 6);
        const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const swarm = new THREE.InstancedMesh(geo, mat, count);
        swarm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);

        const paletteLight = [new THREE.Color(0x22d3ee), new THREE.Color(0x22c55e), new THREE.Color(0xf59e0b), new THREE.Color(0xa855f7)];
        const palettePyro = [new THREE.Color(0xf59e0b), new THREE.Color(0xef4444), new THREE.Color(0xfde047)];
        for (let i = 0; i < count; i++) {
          swarm.setColorAt(i, paletteLight[i % paletteLight.length]);
        }
        swarm.instanceColor.needsUpdate = true;

        const swarmPivot = new THREE.Group();
        swarmPivot.add(swarm);
        scene.add(swarmPivot);

        // Central ground computer
        const computer = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.55, 0.7),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.45 })
        );
        computer.position.set(0, 0.275, 3.2);
        computer.add(createCSS2DLabel('Toàn bộ do MỘT máy tính trung tâm điều phối', 'cyan', [0, 0.65, 0], props.isLightTheme));
        scene.add(computer);

        const dummy = new THREE.Object3D();
        const currPos = scatterPts.map((p) => p.clone());
        const targetVec = new THREE.Vector3();

        return {
          onStepChange: (s) => {
            if (s === 2) setTab('pyro');
            else if (s === 0) setTab('light');
          },
          onFrame: (elapsed, delta) => {
            const isPyro = tabRef.current === 'pyro';
            const cycle = Math.floor(elapsed / 3.8) % 4;
            const targetSet = cycle === 0 ? starPts : cycle === 1 ? birdPts : cycle === 2 ? textPts : scatterPts;

            if (spinRef.current || isPyro) {
              swarmPivot.rotation.y += delta * (isPyro ? 0.55 : 0.35);
            } else {
              swarmPivot.rotation.y = THREE.MathUtils.lerp(swarmPivot.rotation.y, 0, delta * 2);
            }

            for (let i = 0; i < count; i++) {
              if (isPyro) {
                // Waterfall & swirling warm firework sparks
                const base = starPts[i];
                const fall = ((elapsed * 1.8 + (i % 20) * 0.2) % 3.4);
                targetVec.set(
                  base.x + Math.sin(elapsed * 4 + i) * 0.35,
                  Math.max(0.2, base.y + 1.2 - fall),
                  base.z + Math.cos(elapsed * 4 + i) * 0.35
                );
                swarm.setColorAt(i, palettePyro[i % palettePyro.length]);
              } else {
                targetVec.copy(targetSet[i]);
                swarm.setColorAt(i, paletteLight[(i + cycle) % paletteLight.length]);
              }
              currPos[i].lerp(targetVec, Math.min(1, delta * 3.4));
              dummy.position.copy(currPos[i]);
              dummy.scale.setScalar(isPyro ? 0.8 + Math.sin(elapsed * 10 + i) * 0.35 : 1);
              dummy.updateMatrix();
              swarm.setMatrixAt(i, dummy.matrix);
            }
            swarm.instanceMatrix.needsUpdate = true;
            if (swarm.instanceColor) swarm.instanceColor.needsUpdate = true;
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('light')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            tab === 'light' ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Drone Light (500 điểm LED)
        </button>
        <button
          type="button"
          onClick={() => setTab('pyro')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            tab === 'pyro' ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Drone hỏa thuật
        </button>
        <button
          type="button"
          onClick={() => setSwarmSpin((v) => !v)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            swarmSpin ? 'bg-purple-600 text-white border-purple-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          {swarmSpin ? 'Đang xoay bầy đàn 3D' : 'Bầy đàn'}
        </button>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 5 - DRONE FIBER (CÁP QUANG)
 * ========================================================================== */
const Slide5Scene: React.FC<SlideSceneProps> = (props) => {
  const [jammed, setJammed] = useState(props.step >= 1);
  const jammedRef = useRef(jammed);
  jammedRef.current = jammed;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.8, 8.8], targetPos: [0, 1.4, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;

        // Divider plane
        const divider = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 4.2, 7.5),
          new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.45 })
        );
        divider.position.set(0, 2.1, 0);
        scene.add(divider);

        // LEFT: RF Drone + GCS + Cyan waves + Red jam waves
        const rfDrone = makeQuadcopter({ scale: 0.9, accentColor: 0x22d3ee });
        rfDrone.position.set(-2.8, 2.2, 0);
        rfDrone.add(createCSS2DLabel('Drone sóng RF (dễ bị gây nhiễu)', 'cyan', [0, 0.72, 0], props.isLightTheme));
        scene.add(rfDrone);

        const gcsL = makeControllerTX(1.0);
        gcsL.position.set(-2.8, 0.05, 2.6);
        scene.add(gcsL);

        const cyanRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.7, 0.03, 8, 24),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.cyan, transparent: true, opacity: 0.8 })
        );
        cyanRing.position.set(-2.8, 0.6, 2.1);
        scene.add(cyanRing);

        const jamRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.1, 0.05, 8, 24),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, transparent: true, opacity: 0.85 })
        );
        jamRing.position.set(-2.8, 2.0, 0.5);
        jamRing.visible = false;
        scene.add(jamRing);

        const jamLabel = createCSS2DLabel('Mất liên kết -> Failsafe!', 'red', [0, 1.05, 0], props.isLightTheme);
        jamLabel.visible = false;
        rfDrone.add(jamLabel);

        // RIGHT: Fiber Drone + Spool + Glowing optical line
        const fiberDrone = makeQuadcopter({ scale: 0.9, accentColor: 0x22c55e, withFiberSpool: true });
        fiberDrone.position.set(2.8, 2.2, 0);
        fiberDrone.add(createCSS2DLabel('Drone Fiber (cáp quang siêu mảnh)', 'green', [0, 0.72, 0], props.isLightTheme));
        scene.add(fiberDrone);

        const gcsR = makeControllerTX(1.0);
        gcsR.position.set(2.8, 0.05, 2.6);
        scene.add(gcsR);

        const cablePts = [
          new THREE.Vector3(2.8, 0.25, 2.6),
          new THREE.Vector3(2.8, 1.1, 1.4),
          new THREE.Vector3(2.8, 2.2, 0),
        ];
        const cableGeo = new THREE.BufferGeometry().setFromPoints(cablePts);
        const cableLine = new THREE.Line(cableGeo, new THREE.LineBasicMaterial({ color: 0xfde047 }));
        scene.add(cableLine);

        const fiberOkLabel = createCSS2DLabel('Vẫn bay bình thường!', 'green', [0, 1.05, 0], props.isLightTheme);
        fiberOkLabel.visible = false;
        fiberDrone.add(fiberOkLabel);

        return {
          onStepChange: (s) => setJammed(s >= 1),
          onFrame: (elapsed, delta) => {
            const isJammed = jammedRef.current;
            animateQuadRotors(fiberDrone, delta, 22);
            fiberDrone.position.set(2.8 + Math.sin(elapsed * 1.1) * 0.65, 2.2 + Math.cos(elapsed * 1.5) * 0.12, Math.cos(elapsed * 0.9) * 0.6);

            const cPos = cableGeo.attributes.position as THREE.BufferAttribute;
            cPos.setXYZ(1, (2.8 + fiberDrone.position.x) * 0.5, 0.9, (2.6 + fiberDrone.position.z) * 0.5);
            cPos.setXYZ(2, fiberDrone.position.x, fiberDrone.position.y - 0.1, fiberDrone.position.z);
            cPos.needsUpdate = true;

            jamRing.visible = isJammed;
            jamLabel.visible = isJammed;
            fiberOkLabel.visible = isJammed;
            cyanRing.visible = !isJammed;

            if (isJammed) {
              animateQuadRotors(rfDrone, delta, 10);
              rfDrone.position.y = Math.max(0.35, 2.2 - ((elapsed * 0.45) % 1.8));
              rfDrone.rotation.z = Math.sin(elapsed * 8) * 0.08;
              const s = 0.6 + ((elapsed * 2.2) % 1.2);
              jamRing.scale.setScalar(s);
            } else {
              animateQuadRotors(rfDrone, delta, 22);
              rfDrone.position.set(-2.8 + Math.sin(elapsed * 1.1) * 0.5, 2.2 + Math.sin(elapsed * 1.6) * 0.12, 0);
              rfDrone.rotation.z = 0;
              const s = 0.7 + ((elapsed * 1.4) % 1.3);
              cyanRing.scale.setScalar(s);
              cyanRing.position.z = 2.6 - ((elapsed * 1.4) % 1.3) * 1.4;
              cyanRing.position.y = 0.3 + ((elapsed * 1.4) % 1.3) * 1.2;
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setJammed((j) => !j)}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
            jammed ? 'bg-red-600 text-white border-red-400' : 'bg-amber-600 hover:bg-amber-500 text-white border-amber-400'
          }`}
        >
          {jammed ? 'Đang phát sóng nhiễu (Tắt nhiễu)' : 'Phát sóng nhiễu RF'}
        </button>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 6 - PHÂN LOẠI THEO TRỌNG LƯỢNG
 * ========================================================================== */
const WEIGHT_TIERS = [
  {
    id: 0,
    name: 'Siêu nhẹ (< 250 g)',
    pin: 'Pin 15–30 phút',
    energy: 'Động năng rơi tự do rất thấp < 80 J',
    legal: 'Thường miễn đăng ký/cấp phép nghiêm ngặt ở nhiều nước',
    apps: 'Trinh sát vi mô, quay chụp cá nhân, kiểm tra không gian hẹp',
  },
  {
    id: 1,
    name: 'Nhẹ (250 g đến < 25 kg)',
    pin: 'Multi-rotor 4–6 cánh hoặc cánh bằng nhỏ',
    energy: 'RTK-GPS, tránh va chạm đa hướng, autopilot PX4/ArduPilot',
    legal: 'Tầm vô tuyến 5–15 km, bị giới hạn bởi LOS (tầm nhìn thẳng)',
    apps: 'Trắc địa, LiDAR 3D, kiểm tra đường dây điện, tuần tra, cứu nạn',
  },
  {
    id: 2,
    name: 'Trung bình (> 25 – 150 kg)',
    pin: 'Hybrid hoặc động cơ đốt trong; tải 10–50 kg',
    energy: 'Khung composite; failsafe đa lớp, dù khẩn cấp, Dual IMU, Dual GPS',
    legal: 'Vận hành chuyên dụng có kiểm soát',
    apps: 'Nông nghiệp tải lớn, vận chuyển y tế/bưu phẩm, trinh sát chiến thuật tầm trung',
  },
  {
    id: 3,
    name: 'Nặng (> 150 kg)',
    pin: 'Turboprop hoặc jet',
    energy: 'Radar SAR, liên lạc vệ tinh BLOS, IFF, TCAS/ADS-B',
    legal: 'Vận hành như tàu bay có người lái',
    apps: 'Tác chiến đường không, trinh sát chiến lược, chuyển tiếp thông tin, eVTOL',
  },
];

const Slide6Scene: React.FC<SlideSceneProps> = (props) => {
  const [tierIdx, setTierIdx] = useState(0);
  const tierRef = useRef(0);
  tierRef.current = tierIdx;
  const stageRef = useRef<{ tweenCamera: (p: [number, number, number], t?: [number, number, number]) => void } | null>(null);

  const selectTier = (idx: number) => {
    setTierIdx(idx);
    tierRef.current = idx;
    const targetX = -4.2 + idx * 2.8;
    stageRef.current?.tweenCamera([targetX, 2.7, 5.8], [targetX, 1.0, 0]);
  };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.4, 9.2], targetPos: [0, 1.0, 0] }}
      onSetup={(stage) => {
        stageRef.current = stage;
        const { scene } = stage;

        const person = makePerson({ scale: 1.0, uniform: 'green' });
        person.position.set(-6.4, 0, 0);
        person.add(createCSS2DLabel('Người (~1,7 m - không theo tỷ lệ thật)', 'green', [0, 1.9, 0], props.isLightTheme));
        scene.add(person);

        const models: THREE.Group[] = [];
        const micro = makeQuadcopter({ scale: 0.45, accentColor: 0x22d3ee });
        micro.position.set(-4.2, 0.85, 0);
        micro.add(createCSS2DLabel('Siêu nhẹ < 250g', 'cyan', [0, 0.65, 0], props.isLightTheme));
        models.push(micro);

        const light = makeQuadcopter({ scale: 0.95, accentColor: 0x22c55e });
        light.position.set(-1.4, 0.95, 0);
        light.add(createCSS2DLabel('Nhẹ 250g - <25kg', 'green', [0, 0.85, 0], props.isLightTheme));
        models.push(light);

        const med = makeQuadcopter({ scale: 1.4, accentColor: 0xf59e0b, withSprayer: true });
        med.position.set(1.4, 1.15, 0);
        med.add(createCSS2DLabel('Trung bình >25 - 150kg', 'amber', [0, 1.05, 0], props.isLightTheme));
        models.push(med);

        const heavy = makeFixedWing({ scale: 1.25, color: 0x475569 });
        heavy.position.set(4.6, 1.25, 0);
        heavy.add(createCSS2DLabel('Nặng > 150kg', 'red', [0, 1.1, 0], props.isLightTheme));
        models.push(heavy);

        models.forEach((m) => scene.add(m));

        // Selection ring under active tier
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.9, 1.08, 28),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.cyan, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(-4.2, 0.02, 0);
        scene.add(ring);

        return {
          onStepChange: (s) => {
            if (s >= 0 && s <= 3) selectTier(s);
          },
          onFrame: (elapsed, delta) => {
            animateQuadRotors(micro, delta, 24);
            animateQuadRotors(light, delta, 20);
            animateQuadRotors(med, delta, 16);
            const prop = heavy.userData.propeller as THREE.Group | undefined;
            if (prop) prop.rotation.z += delta * 24;

            ring.position.x = THREE.MathUtils.lerp(ring.position.x, -4.2 + tierRef.current * 2.8 + (tierRef.current === 3 ? 0.4 : 0), delta * 6);
            ring.rotation.z = elapsed * 0.8;
          },
        };
      }}
    >
      {/* Weight threshold bar + HUD spec card */}
      <div className="absolute top-3 left-3 right-3 flex flex-col sm:flex-row justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto bg-slate-950/90 border border-slate-700 rounded-xl p-2.5">
          <div className="text-[11px] font-mono text-cyan-300 mb-1.5">
            NGƯỠNG KHỐI LƯỢNG: 250 g — 25 kg — 150 kg (Minh họa không theo tỷ lệ thật)
          </div>
          <input
            type="range"
            min={0}
            max={3}
            step={1}
            value={tierIdx}
            onChange={(e) => selectTier(Number(e.target.value))}
            className="w-64 accent-cyan-400 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-300 mt-1 gap-2">
            {['<250g', '250g-<25kg', '>25-150kg', '>150kg'].map((lbl, i) => (
              <button
                key={lbl}
                type="button"
                onClick={() => selectTier(i)}
                className={`px-1.5 py-0.5 rounded cursor-pointer ${
                  tierIdx === i ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="pointer-events-auto bg-slate-950/92 border border-cyan-500/40 rounded-xl p-3 max-w-xs text-xs text-slate-200 space-y-1">
          <div className="font-bold text-cyan-300 text-sm">{WEIGHT_TIERS[tierIdx].name}</div>
          <div>• {WEIGHT_TIERS[tierIdx].pin}</div>
          <div>• {WEIGHT_TIERS[tierIdx].energy}</div>
          <div>• {WEIGHT_TIERS[tierIdx].legal}</div>
          <div className="text-amber-300">• Ứng dụng: {WEIGHT_TIERS[tierIdx].apps}</div>
        </div>
      </div>
    </SlideCanvas3D>
  );
};

export const SLIDES_PART_1: SlideDefinition[] = [
  {
    id: 0,
    chapter: 'Mở đầu',
    section: 'Trang bìa',
    title: 'NHẬN THỨC CƠ BẢN VỀ THIẾT BỊ BAY KHÔNG NGƯỜI LÁI (UAV)',
    subtitle: 'Huấn luyện đầu khóa dùng chung cho học viên trúng tuyển các học viện, trường Công an nhân dân — Bộ Tư lệnh Cảnh vệ — Hà Nội 2026',
    bullets: [
      'Trang bị kiến thức nền tảng về khái niệm, phân loại, cấu tạo và nguyên lý bay của UAV.',
      'Nắm vững hành lang pháp lý về quản lý hoạt động bay, khu vực cấm bay và xử phạt vi phạm.',
      'Nhận diện nguy cơ an ninh phi truyền thống và nắm nguyên lý phát hiện, chế áp UAV (C-UAS).',
    ],
    remember: 'Bài giảng kết hợp trực quan mô phỏng 3D giúp học viên hiểu bản chất kỹ thuật để phục vụ công tác bảo vệ mục tiêu cảnh vệ.',
    notes: 'Giới thiệu khái quát tên chuyên đề, đơn vị biên soạn (Bộ Tư lệnh Cảnh vệ) và mục đích huấn luyện đầu khóa cho học viên mới.',
    promptQuestion: 'Theo các đồng chí, vì sao lực lượng Công an nhân dân nói chung và Cảnh vệ nói riêng cần trang bị kiến thức cơ bản về UAV ngay từ đầu khóa?',
    stepsCount: 1,
    Scene: Slide0Scene,
  },
  {
    id: 1,
    chapter: 'Mở đầu',
    section: 'Mục tiêu & Cấu trúc',
    title: 'MỤC TIÊU VÀ CẤU TRÚC BÀI GIẢNG',
    bullets: [
      'Thời lượng: 1,5 ngày (75% lý thuyết, 25% thực hành).',
      'Kiến thức: hiểu bản chất, phân biệt khái niệm, nguyên lý hoạt động, phân loại và ứng dụng UAV.',
      'Pháp luật: nắm vững vùng cấm bay, hạn chế bay, điều kiện cấp phép và chế tài xử phạt.',
      'Tư duy nghiệp vụ: nâng cao cảnh giác, báo cáo, hiệp đồng và hiểu nguyên lý thiết bị chế áp C-UAS.',
      'Cấu trúc: Chương 1 (Nhận thức chung về UAV) và Chương 2 (Nguy cơ và giải pháp đối phó).',
    ],
    remember: 'Bấm vào các nút phát sáng trên sơ đồ cây 3D để đi thẳng tới từng phần nội dung bài giảng.',
    notes: 'Trình bày tỷ lệ 75% lý thuyết - 25% thực hành trong 1,5 ngày. Nhấn mạnh 3 trụ cột: Kiến thức, Pháp luật, Tư duy nghiệp vụ.',
    promptQuestion: 'Trong ba mục tiêu Kiến thức – Pháp luật – Tư duy nghiệp vụ, nội dung nào quyết định phản xạ xử lý tại vọng gác?',
    stepsCount: 1,
    Scene: Slide1Scene,
  },
  {
    id: 2,
    chapter: 'Chương 1',
    section: '1.1 Khái niệm UAV',
    title: 'KHÁI NIỆM: UAV (PHƯƠNG TIỆN BAY KHÔNG NGƯỜI LÁI)',
    bullets: [
      'UAV (Unmanned Aerial Vehicle): thiết bị bay hoạt động không có phi công ngồi trong buồng lái.',
      'Cách 1 — Điều khiển từ xa: con người trực tiếp điều khiển qua trạm điều khiển mặt đất (GCS - Ground Control Station).',
      'Cách 2 — Bay hoàn toàn tự động theo lộ trình lập trình sẵn, không cần người lái liên tục.',
      'Cơ chế tự động dựa vào Hệ dẫn đường quán tính (INS) + Định vị vệ tinh (GNSS/GPS) + thuật toán trên bo mạch.',
    ],
    remember: 'UAV không chỉ là máy bay điều khiển từ xa; nhiều UAV quân sự và trinh sát bay tự động hoàn toàn nhờ INS và GNSS.',
    notes: 'Cho học viên chuyển đổi giữa hai chế độ trên mô hình 3D để phân biệt tia điều khiển cyan từ GCS với lộ trình vệ tinh tự động.',
    promptQuestion: 'Nếu một UAV bay theo lộ trình lập trình sẵn mà không phát sóng điều khiển, việc phát hiện bằng sóng vô tuyến sẽ gặp khó khăn gì?',
    stepsCount: 2,
    stepLabels: ['Điều khiển từ xa (GCS)', 'Bay tự động (INS + GNSS)'],
    Scene: Slide2Scene,
  },
  {
    id: 3,
    chapter: 'Chương 1',
    section: '1.1 Phân biệt thuật ngữ',
    title: 'PHÂN BIỆT: DRONE – FLYCAM – FPV DRONE',
    bullets: [
      'Drone: UAV cỡ nhỏ, kích thước và công suất nhỏ đến trung bình; dân gian dùng chung cho thiết bị bay điều khiển từ xa dân sự.',
      'Flycam (Fly + Camera): Drone gắn thêm camera/gimbal quay phim; người lái quan sát qua màn hình điện thoại.',
      'FPV Drone (First Person View - góc nhìn thứ nhất): lái bằng kính che kín mắt, truyền video trực tiếp tạo cảm giác như ngồi trong buồng lái.',
      'FPV Drone cơ động rất nhanh, luồn lách tốt trong không gian hẹp nên tiềm ẩn nguy cơ an ninh cao.',
    ],
    remember: 'Mọi Flycam và FPV đều là Drone/UAV cỡ nhỏ, nhưng FPV có tốc độ và khả năng luồn lách vượt trội nhờ góc nhìn thứ nhất.',
    notes: 'Bấm lần lượt Zoom từng loại rồi bấm "Nhìn qua kính FPV" để học viên trải nghiệm trực quan tốc độ và góc nhìn người lái FPV.',
    promptQuestion: 'Theo các đồng chí, người điều khiển FPV qua kính che kín mắt khác gì người lái Flycam nhìn màn hình điện thoại về khả năng quan sát xung quanh?',
    stepsCount: 3,
    stepLabels: ['Toàn cảnh 3 loại', 'Zoom Flycam', 'Zoom FPV'],
    Scene: Slide3Scene,
  },
  {
    id: 4,
    chapter: 'Chương 1',
    section: '1.1 Biến thể trình diễn',
    title: 'DRONE LIGHT VÀ DRONE HỎA THUẬT',
    bullets: [
      'Drone Light: gắn đèn LED công suất cao đổi màu RGBW, biểu diễn hình ảnh/thông điệp 2D/3D trên bầu trời đêm.',
      'Tối ưu cho bay bầy đàn (Swarm): hàng nghìn chiếc được điều khiển tự động bởi MỘT máy tính trung tâm qua định vị vệ tinh.',
      'Không phải mỗi chiếc drone có một người cầm tay điều khiển riêng lẻ.',
      'Drone hỏa thuật: mang, kích nổ, phóng hiệu ứng pháo hoa trên không theo kịch bản — giao thoa giữa drone light và pháo hoa.',
    ],
    remember: 'Cả bầy đàn hàng nghìn drone light do MỘT máy tính trung tâm điều phối đồng bộ qua định vị chính xác.',
    notes: 'Chuyển giữa tab Drone Light (ngôi sao - cánh chim - chữ UAV) và tab Drone Hỏa thuật để học viên hình dung cơ chế điều phối bầy đàn.',
    promptQuestion: 'Nếu một hệ thống điều khiển trung tâm điều phối được hàng nghìn drone xếp hình, công nghệ này đặt ra bài toán gì cho phòng thủ bầu trời?',
    stepsCount: 3,
    stepLabels: ['Biến hình 500 điểm', 'Xoay bầy đàn', 'Drone hỏa thuật'],
    Scene: Slide4Scene,
  },
  {
    id: 5,
    chapter: 'Chương 1',
    section: '1.1 Drone cáp quang',
    title: 'DRONE FIBER (CÁP QUANG)',
    bullets: [
      'Kết nối trực tiếp với trạm điều khiển bằng sợi cáp quang siêu mảnh thay cho sóng vô tuyến (RF - Radio Frequency).',
      'Truyền dẫn hai chiều qua sợi quang: lệnh điều khiển xuống drone, video HD độ trễ thấp và dữ liệu trạng thái (telemetry) ngược về.',
      'Không phát xạ sóng vô tuyến nên miễn nhiễm trước biện pháp gây nhiễu vô tuyến thông thường.',
      'Là điểm mù lớn đối với cảm biến thu sóng RF và súng gây nhiễu RF ở Chương 2.',
    ],
    remember: 'Drone Fiber thay sóng vô tuyến bằng sợi cáp quang vật lý — sóng gây nhiễu RF không cắt được tín hiệu truyền trong sợi quang.',
    notes: 'Bấm "Phát sóng nhiễu RF" ở khung 3D: bên trái drone RF mất liên kết rơi vào Failsafe, bên phải drone Fiber vẫn bay bình thường để dẫn sang Chương 2.',
    promptQuestion: 'Vì sao drone cáp quang lại khó bị phát hiện bằng máy thu sóng vô tuyến và không bị tác động bởi súng gây nhiễu RF?',
    stepsCount: 2,
    stepLabels: ['So sánh RF vs Fiber', 'Phát sóng nhiễu'],
    Scene: Slide5Scene,
  },
  {
    id: 6,
    chapter: 'Chương 1',
    section: '1.2 Phân loại theo trọng lượng',
    title: 'PHÂN LOẠI UAV THEO TRỌNG LƯỢNG',
    bullets: [
      'Siêu nhẹ (< 250 g): pin 15–30 phút, động năng rơi tự do < 80 J; trinh sát vi mô, quay chụp cá nhân.',
      'Nhẹ (250 g đến < 25 kg): multi-rotor 4–6 cánh hoặc cánh bằng nhỏ; RTK-GPS, autopilot PX4/ArduPilot; tầm vô tuyến 5–15 km (LOS).',
      'Trung bình (> 25 – 150 kg): hybrid hoặc động cơ đốt trong, tải 10–50 kg, dù khẩn cấp, Dual IMU/GPS; nông nghiệp, logistics y tế.',
      'Nặng (> 150 kg): turboprop/jet, radar SAR, liên lạc vệ tinh BLOS, IFF, TCAS/ADS-B; vận hành như tàu bay có người lái.',
    ],
    remember: 'Ba ngưỡng mốc quan trọng: 250 g — 25 kg — 150 kg gắn liền với khả năng mang tải và cấp độ quản lý pháp luật.',
    notes: 'Kéo thanh trượt chọn 4 hạng trên cảnh 3D (lưu ý giải thích dòng chữ "không theo tỷ lệ thật" cạnh mô hình người đứng).',
    promptQuestion: 'Tại sao mốc 250 gram lại là ngưỡng phân tách phổ biến giữa đồ chơi bay siêu nhẹ và UAV phải quản lý định danh?',
    stepsCount: 4,
    stepLabels: ['Siêu nhẹ <250g', 'Nhẹ 250g-<25kg', 'Trung bình >25-150kg', 'Nặng >150kg'],
    Scene: Slide6Scene,
  },
];

// Export unused type guard cleanly
export type { QuadParts };
