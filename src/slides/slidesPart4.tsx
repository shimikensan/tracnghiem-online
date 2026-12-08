import React, { useState, useRef } from 'react';
import * as THREE from 'three';
import { SlideDefinition, SlideSceneProps } from '../types/slides';
import { SlideCanvas3D } from '../components/lecture/SlideCanvas3D';
import { createCSS2DLabel, HUD_COLORS } from '../utils/threeHelpers';
import { makeQuadcopter, animateQuadRotors, makeFixedWing, makeBuilding, makePerson } from '../models';

/* ============================================================================
 * SLIDE 19 - ỨNG DỤNG TRONG ĐỜI SỐNG - KINH TẾ - XÃ HỘI (4 TABS DIORAMA)
 * ========================================================================== */
const CIV_TABS = [
  {
    id: 0,
    title: '1. Nông nghiệp thông minh',
    detail: 'Drone tải lớn phun thuốc/gieo hạt bằng vòi ly tâm tiết kiệm tới 30% thuốc và 90% nước; camera đa phổ tính NDVI (xanh-vàng-đỏ) phát hiện sớm sâu bệnh.',
  },
  {
    id: 1,
    title: '2. Trắc địa & Giám sát công trình',
    detail: 'Bay lưới tự động với RTK centimet lập đám mây điểm (point cloud), mô hình DEM/DSM, kiểm tra tuabin gió, đường dây 500kV, chân cầu và nhà cao tầng.',
  },
  {
    id: 2,
    title: '3. Vận tải, Logistics & Y tế',
    detail: 'Vận chuyển mẫu máu, vắc-xin, huyết thanh, máy khử rung tim AED tới vùng sâu vùng xa, hải đảo; giao nhận nội khu đô thị khép kín.',
  },
  {
    id: 3,
    title: '4. Tìm kiếm cứu nạn (SAR)',
    detail: 'Khảo sát vùng lũ quét, sạt lở; camera tầm nhiệt tìm người mất tích ban đêm; thả phao và dây cứu hộ.',
  },
];

const Slide19Scene: React.FC<SlideSceneProps> = (props) => {
  const [tab, setTab] = useState(0);
  const tabRef = useRef(0);
  tabRef.current = tab;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 4.5, 7.8], targetPos: [0, 1.0, 0] }}
      onSetup={(stage, stateRef) => {
        const { scene } = stage;

        // Tab 0: Agriculture NDVI + Sprayer
        const agriGroup = new THREE.Group();
        const agriDrone = makeQuadcopter({ scale: 1.05, withSprayer: true, accentColor: 0x22c55e });
        agriDrone.position.set(0, 2.2, 0);
        agriGroup.add(agriDrone);
        const ndviColors = [0x22c55e, 0x22c55e, 0xf59e0b, 0xef4444, 0x22c55e, 0xf59e0b];
        for (let i = 0; i < 6; i++) {
          const patch = new THREE.Mesh(
            new THREE.BoxGeometry(2.1, 0.08, 1.8),
            new THREE.MeshStandardMaterial({ color: ndviColors[i], roughness: 0.85 })
          );
          patch.position.set(((i % 3) - 1) * 2.25, 0.04, (Math.floor(i / 3) - 0.5) * 2.0);
          agriGroup.add(patch);
        }
        agriGroup.add(createCSS2DLabel('Bản đồ NDVI (Xanh: khỏe / Đỏ: sâu bệnh)', 'amber', [0, 0.4, 2.2], props.isLightTheme));
        const sprayCone = new THREE.Mesh(
          new THREE.ConeGeometry(0.9, 1.5, 14, 1, true),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.cyan, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
        );
        sprayCone.position.set(0, -0.85, 0);
        agriDrone.add(sprayCone);
        scene.add(agriGroup);

        // Tab 1: Surveying Point Cloud + Tower/Building
        const survGroup = new THREE.Group();
        const survDrone = makeQuadcopter({ scale: 0.9, accentColor: 0x22d3ee });
        survDrone.position.set(0, 2.7, 0);
        survGroup.add(survDrone);
        const pylon = makeBuilding({ width: 1.5, height: 1.7, depth: 1.5, color: 0x334155 });
        pylon.position.set(0, 0, 0);
        survGroup.add(pylon);
        const pcCount = stateRef.current.isLiteMode ? 80 : 180;
        const pcGeo = new THREE.BufferGeometry();
        const pcArr = new Float32Array(pcCount * 3);
        for (let i = 0; i < pcCount; i++) {
          pcArr[i * 3] = (Math.random() - 0.5) * 1.7;
          pcArr[i * 3 + 1] = Math.random() * 1.75;
          pcArr[i * 3 + 2] = (Math.random() - 0.5) * 1.7;
        }
        pcGeo.setAttribute('position', new THREE.BufferAttribute(pcArr, 3));
        const pcPoints = new THREE.Points(pcGeo, new THREE.PointsMaterial({ color: HUD_COLORS.cyan, size: 0.08 }));
        survGroup.add(pcPoints);
        survGroup.add(createCSS2DLabel('Đám mây điểm Point Cloud (DEM/DSM)', 'cyan', [0, 2.1, 0], props.isLightTheme));
        scene.add(survGroup);

        // Tab 2: Medical Logistics
        const logGroup = new THREE.Group();
        const clinic = makeBuilding({ width: 2.2, height: 1.4, depth: 1.8, color: 0x1e293b, roofAccent: 0xef4444 });
        clinic.position.set(2.8, 0, 0);
        clinic.add(createCSS2DLabel('Trạm y tế hải đảo / vùng sâu', 'red', [0, 1.8, 0], props.isLightTheme));
        logGroup.add(clinic);
        const hub = makeBuilding({ width: 1.8, height: 1.1, depth: 1.5, color: 0x334155, roofAccent: 0x22c55e });
        hub.position.set(-2.8, 0, 0);
        hub.add(createCSS2DLabel('Trung tâm cấp phát (AED/Vắc-xin)', 'green', [0, 1.5, 0], props.isLightTheme));
        logGroup.add(hub);
        const medDrone = makeFixedWing({ scale: 0.9 });
        medDrone.position.set(0, 2.2, 0);
        logGroup.add(medDrone);
        scene.add(logGroup);

        // Tab 3: SAR Search & Rescue
        const sarGroup = new THREE.Group();
        const water = new THREE.Mesh(
          new THREE.PlaneGeometry(9, 6),
          new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.25, metalness: 0.4 })
        );
        water.rotation.x = -Math.PI / 2;
        water.position.y = 0.02;
        sarGroup.add(water);
        const victim = makePerson({ scale: 0.7, uniform: 'amber' });
        victim.position.set(0, -0.5, 0);
        victim.add(createCSS2DLabel('Người gặp nạn (Phát hiện nhiệt)', 'amber', [0, 1.7, 0], props.isLightTheme));
        sarGroup.add(victim);
        const sarDrone = makeQuadcopter({ scale: 0.95, accentColor: 0xf59e0b });
        sarDrone.position.set(0, 2.5, 0);
        sarGroup.add(sarDrone);
        const lifeBuoy = new THREE.Mesh(
          new THREE.TorusGeometry(0.24, 0.07, 10, 18),
          new THREE.MeshStandardMaterial({ color: 0xef4444 })
        );
        lifeBuoy.rotation.x = Math.PI / 2;
        sarGroup.add(lifeBuoy);
        scene.add(sarGroup);

        const groups = [agriGroup, survGroup, logGroup, sarGroup];

        return {
          onStepChange: (s) => setTab(Math.min(3, Math.max(0, s))),
          onFrame: (elapsed, delta) => {
            groups.forEach((g, idx) => {
              g.visible = idx === tabRef.current;
            });

            if (tabRef.current === 0) {
              animateQuadRotors(agriDrone, delta, 18);
              agriDrone.position.x = Math.sin(elapsed * 0.9) * 2.2;
              agriDrone.position.z = Math.cos(elapsed * 0.5) * 1.1;
            } else if (tabRef.current === 1) {
              animateQuadRotors(survDrone, delta, 20);
              survDrone.position.x = Math.cos(elapsed * 1.2) * 1.9;
              survDrone.position.z = Math.sin(elapsed * 1.2) * 1.9;
            } else if (tabRef.current === 2) {
              const prop = medDrone.userData.propeller as THREE.Group;
              if (prop) prop.rotation.z += delta * 24;
              const u = (elapsed * 0.25) % 1;
              medDrone.position.x = THREE.MathUtils.lerp(-2.8, 2.8, Math.sin(u * Math.PI));
              medDrone.rotation.y = u < 0.5 ? Math.PI / 2 : -Math.PI / 2;
            } else {
              animateQuadRotors(sarDrone, delta, 20);
              const dropU = (elapsed * 0.45) % 1;
              lifeBuoy.position.set(0, THREE.MathUtils.lerp(2.2, 0.15, dropU), 0);
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        {CIV_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              tab === t.id ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            {t.title}
          </button>
        ))}
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-slate-950/92 border border-cyan-500/40 rounded-xl px-3.5 py-2 text-xs text-slate-200">
        {CIV_TABS[tab].detail}
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 20 - ỨNG DỤNG TRONG CÔNG TÁC AN NINH TRẬT TỰ (ANTT) (5 TABS)
 * ========================================================================== */
const SEC_TABS = [
  { id: 0, title: '1. Bảo vệ sự kiện', detail: 'Bay treo giám sát tuyến đường lễ tân, hội nghị, sân thi đấu; kiểm soát mật độ đám đông (heatmap), phát hiện ùn tắc, tụ tập bất thường.' },
  { id: 1, title: '2. Trinh sát tội phạm', detail: 'Trinh sát địa hình phức tạp, ghi hình hướng rút lui, vị trí chốt chặn có tọa độ GPS và mốc thời gian làm chứng cứ.' },
  { id: 2, title: '3. Đảm bảo TTATGT', detail: 'Giám sát, phân luồng giao thông; ghi hình vi phạm ở cung đường vắng; chụp ảnh trực giao hiện trường tai nạn để giải phóng đường nhanh.' },
  { id: 3, title: '4. Kiểm soát biên giới', detail: 'UAV cánh bằng hoặc Hybrid VTOL tuần tra tầm xa; cảm biến hồng ngoại phát hiện nguồn nhiệt vượt biên ban đêm.' },
  { id: 4, title: '5. PCCC và CNCH', detail: 'Trinh sát tâm điểm cháy, hướng lan, người mắc kẹt; dòng chuyên dụng mang vòi phun bọt hoặc thả bột dập lửa tầng cao.' },
];

const Slide20Scene: React.FC<SlideSceneProps> = (props) => {
  const [tab, setTab] = useState(0);
  const tabRef = useRef(0);
  tabRef.current = tab;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 4.8, 8.2], targetPos: [0, 1.2, 0] }}
      onSetup={(stage, stateRef) => {
        const { scene } = stage;
        const groups: THREE.Group[] = [];

        // Tab 0: Event security crowd heatmap
        const g0 = new THREE.Group();
        const stagePad = new THREE.Mesh(new THREE.BoxGeometry(6, 0.2, 4.2), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        g0.add(stagePad);
        const cCount = stateRef.current.isLiteMode ? 90 : 180;
        const crowdGeo = new THREE.BufferGeometry();
        const cPos = new Float32Array(cCount * 3);
        const cCol = new Float32Array(cCount * 3);
        for (let i = 0; i < cCount; i++) {
          const x = (Math.random() - 0.5) * 5.2;
          const z = (Math.random() - 0.5) * 3.5;
          cPos[i * 3] = x;
          cPos[i * 3 + 1] = 0.22;
          cPos[i * 3 + 2] = z;
          const dense = Math.hypot(x - 0.8, z) < 1.3;
          cCol[i * 3] = dense ? 0.94 : 0.13;
          cCol[i * 3 + 1] = dense ? 0.27 : 0.77;
          cCol[i * 3 + 2] = dense ? 0.27 : 0.37;
        }
        crowdGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
        crowdGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
        g0.add(new THREE.Points(crowdGeo, new THREE.PointsMaterial({ size: 0.14, vertexColors: true })));
        const d0 = makeQuadcopter({ scale: 0.9, accentColor: 0x22c55e });
        d0.position.set(0, 2.8, 0);
        d0.add(createCSS2DLabel('UAV giám sát mật độ đám đông', 'green', [0, 0.7, 0], props.isLightTheme));
        g0.add(d0);
        groups.push(g0);

        // Tab 1: Criminal reconnaissance
        const g1 = new THREE.Group();
        const hideout = makeBuilding({ width: 2.6, height: 2.2, depth: 2.2, color: 0x334155 });
        hideout.position.set(0, 0, 0);
        g1.add(hideout);
        const d1 = makeQuadcopter({ scale: 0.85, accentColor: 0x22c55e });
        d1.position.set(2.5, 2.8, 2.5);
        g1.add(d1);
        const fovCone = new THREE.Mesh(
          new THREE.ConeGeometry(1.1, 3.2, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.green, transparent: true, opacity: 0.2, side: THREE.DoubleSide })
        );
        fovCone.rotation.x = Math.PI / 4;
        fovCone.position.set(1.25, 1.5, 1.25);
        g1.add(fovCone);
        g1.add(createCSS2DLabel('Ghi hình chứng cứ (GPS + thời gian)', 'green', [0, 2.6, 0], props.isLightTheme));
        groups.push(g1);

        // Tab 2: Traffic TTATGT
        const g2 = new THREE.Group();
        const road = new THREE.Mesh(new THREE.BoxGeometry(9, 0.08, 2.2), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        g2.add(road);
        const car1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.35, 0.45), new THREE.MeshStandardMaterial({ color: HUD_COLORS.cyan }));
        car1.position.set(-1.5, 0.22, -0.4);
        const car2 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.35, 0.45), new THREE.MeshStandardMaterial({ color: HUD_COLORS.amber }));
        car2.position.set(0.3, 0.22, 0.4);
        g2.add(car1, car2);
        const d2 = makeQuadcopter({ scale: 0.9, accentColor: 0x22c55e });
        d2.position.set(0, 2.7, 0);
        d2.add(createCSS2DLabel('Ảnh trực giao hiện trường / Phân luồng', 'green', [0, 0.7, 0], props.isLightTheme));
        g2.add(d2);
        groups.push(g2);

        // Tab 3: Border patrol IR
        const g3 = new THREE.Group();
        const borderLine = new THREE.Mesh(new THREE.BoxGeometry(9, 0.06, 0.14), new THREE.MeshBasicMaterial({ color: HUD_COLORS.amber }));
        g3.add(borderLine);
        const intruder = makePerson({ scale: 0.7, uniform: 'amber' });
        intruder.position.set(0.6, 0, -0.8);
        intruder.add(createCSS2DLabel('Nguồn nhiệt phát hiện ban đêm (IR)', 'amber', [0, 1.6, 0], props.isLightTheme));
        g3.add(intruder);
        const d3 = makeFixedWing({ scale: 0.95 });
        d3.position.set(-2.5, 2.6, 0.8);
        g3.add(d3);
        groups.push(g3);

        // Tab 4: Firefighting PCCC/CNCH
        const g4 = new THREE.Group();
        const tower = makeBuilding({ width: 2.2, height: 3.4, depth: 2.0, color: 0x334155, roofAccent: 0xef4444 });
        g4.add(tower);
        const fire = new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 12, 12),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, transparent: true, opacity: 0.75 })
        );
        fire.position.set(0, 2.4, 1.05);
        g4.add(fire);
        const d4 = makeQuadcopter({ scale: 1.05, withSprayer: true, accentColor: 0x22c55e });
        d4.position.set(0, 2.9, 2.6);
        d4.add(createCSS2DLabel('UAV trinh sát cháy & phun bọt tầng cao', 'green', [0, 0.8, 0], props.isLightTheme));
        g4.add(d4);
        const foamBeam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.16, 1.6, 8),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 })
        );
        foamBeam.rotation.x = Math.PI / 2;
        foamBeam.position.set(0, 2.65, 1.8);
        g4.add(foamBeam);
        groups.push(g4);

        groups.forEach((g) => scene.add(g));

        return {
          onStepChange: (s) => setTab(Math.min(4, Math.max(0, s))),
          onFrame: (elapsed, delta) => {
            groups.forEach((g, i) => {
              g.visible = i === tabRef.current;
            });
            animateQuadRotors(d0, delta, 18);
            animateQuadRotors(d1, delta, 18);
            animateQuadRotors(d2, delta, 18);
            animateQuadRotors(d4, delta, 20);
            const prop = d3.userData.propeller as THREE.Group;
            if (prop) prop.rotation.z += delta * 24;
            d3.position.x = Math.sin(elapsed * 0.7) * 3.0;
            fire.scale.setScalar(0.85 + Math.sin(elapsed * 8) * 0.18);
            car1.position.x = -3.5 + ((elapsed * 1.4) % 7);
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        {SEC_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              tab === t.id ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            {t.title}
          </button>
        ))}
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-slate-950/92 border border-emerald-500/40 rounded-xl px-3.5 py-2 text-xs text-slate-200">
        {SEC_TABS[tab].detail}
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 21 - HỆ THỐNG VĂN BẢN QUY PHẠM PHÁP LUẬT (TỔNG QUAN)
 * ========================================================================== */
const LAW_DOCS = [
  { slideId: 22, label: 'Luật PKND 49/2024/QH15', date: '27/6/2024 · Hiệu lực 01/01/2025', role: 'Khung luật gốc', color: HUD_COLORS.cyan },
  { slideId: 24, label: 'QĐ 18/2020/QĐ-TTg', date: '10/6/2020', role: 'Không gian cấm/hạn chế', color: HUD_COLORS.red },
  { slideId: 25, label: 'NĐ 282/2025/NĐ-CP', date: '30/10/2025 · Hiệu lực 15/12/2025', role: 'Chế tài xử phạt', color: HUD_COLORS.amber },
  { slideId: 23, label: 'NĐ 288/2025/NĐ-CP', date: '05/11/2025', role: 'Quản lý & Remote ID', color: HUD_COLORS.green },
];

const Slide21Scene: React.FC<SlideSceneProps> = (props) => {
  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.2, 8.2], targetPos: [0, 1.1, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const plates: THREE.Mesh[] = [];

        const axis = new THREE.Mesh(
          new THREE.BoxGeometry(8.5, 0.08, 0.12),
          new THREE.MeshStandardMaterial({ color: HUD_COLORS.cyan, emissive: 0x0891b2, emissiveIntensity: 0.4 })
        );
        axis.position.set(0, 0.4, 0);
        scene.add(axis);

        LAW_DOCS.forEach((d, idx) => {
          const x = -3.0 + idx * 2.0;
          const card = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, 1.75, 0.16),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: d.color, emissiveIntensity: 0.35, roughness: 0.3 })
          );
          card.position.set(x, 1.5, 0);
          card.userData = { slideId: d.slideId };
          const tone = d.color === HUD_COLORS.red ? 'red' : d.color === HUD_COLORS.amber ? 'amber' : d.color === HUD_COLORS.green ? 'green' : 'cyan';
          card.add(createCSS2DLabel(`${d.label} (${d.role})`, tone, [0, 1.15, 0], props.isLightTheme));
          scene.add(card);
          plates.push(card);
        });

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const onDown = (ev: PointerEvent) => {
          const rect = stage.renderer.domElement.getBoundingClientRect();
          pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, stage.camera);
          const hits = raycaster.intersectObjects(plates, false);
          if (hits.length > 0) {
            const sid = hits[0].object.userData.slideId as number;
            props.onGoToSlide(sid);
          }
        };
        stage.renderer.domElement.addEventListener('pointerdown', onDown);

        return {
          onFrame: (elapsed) => {
            plates.forEach((p, idx) => {
              p.position.y = 1.5 + Math.sin(elapsed * 1.5 + idx) * 0.08;
            });
          },
          onDispose: () => stage.renderer.domElement.removeEventListener('pointerdown', onDown),
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        {LAW_DOCS.map((d) => (
          <button
            key={d.slideId}
            type="button"
            onClick={() => props.onGoToSlide(d.slideId)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-cyan-950 border border-cyan-500/40 text-xs font-semibold text-cyan-200 cursor-pointer"
          >
            Xem Slide {d.slideId}: {d.label}
          </button>
        ))}
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-slate-950/92 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-200 font-mono text-center">
        Luật 49/2024/QH15 (Khung) &gt; NĐ 288/2025 (Quản lý) &gt; QĐ 18/2020 (Không gian cấm) &gt; NĐ 282/2025 (Chế tài)
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 22 - LUẬT PHÒNG KHÔNG NHÂN DÂN 2024 (CHƯƠNG IV, ĐIỀU 27-33)
 * ========================================================================== */
const ESCALATION_STEPS = [
  { level: 1, title: 'Bậc 1: Ra hiệu lệnh, cảnh báo', desc: 'Yêu cầu hạ cánh hoặc rời khỏi khu vực cấm/hạn chế bay.', color: HUD_COLORS.cyan },
  { level: 2, title: 'Bậc 2: Chế áp điện tử (Soft-kill)', desc: 'Gây nhiễu RF, ngắt kênh video, giả mạo/gây nhiễu GNSS buộc Auto-land hoặc RTH.', color: HUD_COLORS.amber },
  { level: 3, title: 'Bậc 3: Bắt giữ, thu hồi', desc: 'Dùng lưới phóng, thiết bị cơ học hoặc UAV chuyên dụng bắt giữ.', color: HUD_COLORS.green },
  { level: 4, title: 'Bậc 4: Tiêu diệt, bắn hạ (Hard-kill)', desc: 'Khi UAV có dấu hiệu xâm phạm mục tiêu bảo vệ, khủng bố, mang vũ khí đe dọa tính mạng.', color: HUD_COLORS.red },
];

const Slide22Scene: React.FC<SlideSceneProps> = (props) => {
  const [level, setLevel] = useState(1);
  const levelRef = useRef(1);
  levelRef.current = level;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.6, 7.6], targetPos: [0, 1.4, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;

        ESCALATION_STEPS.forEach((st, idx) => {
          const h = (idx + 1) * 0.65;
          const stepMesh = new THREE.Mesh(
            new THREE.BoxGeometry(1.55, h, 1.55),
            new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.35, metalness: 0.4 })
          );
          stepMesh.position.set(-2.55 + idx * 1.7, h / 2, 0);
          const tone = idx === 0 ? 'cyan' : idx === 1 ? 'amber' : idx === 2 ? 'green' : 'red';
          stepMesh.add(createCSS2DLabel(st.title, tone, [0, h / 2 + 0.35, 0], props.isLightTheme));
          scene.add(stepMesh);
        });

        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 18, 18),
          new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x22d3ee, emissiveIntensity: 0.9 })
        );
        orb.position.set(-2.55, 1.1, 0);
        scene.add(orb);

        return {
          onStepChange: (s) => setLevel(Math.min(4, Math.max(1, s + 1))),
          onFrame: (_elapsed, delta) => {
            const idx = levelRef.current - 1;
            const tx = -2.55 + idx * 1.7;
            const ty = (idx + 1) * 0.65 + 0.42;
            orb.position.lerp(new THREE.Vector3(tx, ty, 0), delta * 6);
            (orb.material as THREE.MeshStandardMaterial).emissive.setHex(ESCALATION_STEPS[idx].color);
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 bg-slate-950/92 border border-slate-700 rounded-xl p-2.5 w-72">
        <div className="text-xs font-mono text-amber-300 font-bold mb-1">
          Thử mức độ nguy hiểm (Điều 33): Mức {level}/4
        </div>
        <input
          type="range"
          min={1}
          max={4}
          step={1}
          value={level}
          onChange={(e) => setLevel(Number(e.target.value))}
          className="w-full accent-red-500 cursor-pointer"
        />
        <div className="text-xs text-slate-200 mt-1">{ESCALATION_STEPS[level - 1].desc}</div>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-slate-950/92 border border-cyan-500/40 rounded-xl px-3.5 py-2 text-[11px] text-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <strong className="text-cyan-300">5 trường hợp đình chỉ/chế áp:</strong> Bay không/sai phép; vào khu cấm/hạn chế; không chấp hành hiệu lệnh; mang chất nổ/cháy/vũ khí/trinh sát trái phép; mất kiểm soát nguy hiểm.
        </div>
        <div>
          <strong className="text-emerald-300">Thẩm quyền (BQP &amp; BCA):</strong> Chỉ huy đơn vị PK quân khu/PK-KQ/Biên phòng/CSB/CHQS tỉnh-huyện trực SSCĐ; Chỉ huy nghiệp vụ BCA, Giám đốc CA tỉnh, Trưởng CA huyện bảo vệ ANQG, TTATXH, sự kiện trọng điểm.
        </div>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 23 - NGHỊ ĐỊNH 288/2025/NĐ-CP: PHÂN NHÓM VÀ REMOTE ID
 * ========================================================================== */
const Slide23Scene: React.FC<SlideSceneProps> = (props) => {
  const [decodeActive, setDecodeActive] = useState(true);
  const decodeRef = useRef(true);
  decodeRef.current = decodeActive;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.6, 8.2], targetPos: [0, 1.2, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;

        const plinthMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
        const tiers: [number, string, 'green' | 'cyan' | 'amber'][] = [
          [-2.8, 'Nhóm 1: < 0,25 kg (Trần <50 m)', 'green'],
          [0, 'Nhóm 2: 250 g – < 25 kg (Remote ID)', 'cyan'],
          [2.8, 'Nhóm 3: ≥ 25 kg (Kiểm định ngặt)', 'amber'],
        ];
        tiers.forEach(([px, lbl, tone]) => {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.25, 20), plinthMat);
          p.position.set(px, 0.125, 0);
          p.add(createCSS2DLabel(lbl, tone, [0, 0.45, 0], props.isLightTheme));
          scene.add(p);
        });

        const d1 = makeQuadcopter({ scale: 0.55, accentColor: 0x22c55e });
        d1.position.set(-2.8, 0.65, 0);
        const d2 = makeQuadcopter({ scale: 0.9, accentColor: 0x22d3ee });
        d2.position.set(0, 2.0, 0);
        const d3 = makeFixedWing({ scale: 0.85 });
        d3.position.set(2.8, 0.65, 0);
        scene.add(d1, d2, d3);

        // Operator + link from Group 2 UAV to Operator
        const pilot = makePerson({ scale: 0.72, uniform: 'slate' });
        pilot.position.set(-2.0, 0, 2.5);
        pilot.add(createCSS2DLabel('Người điều khiển (GCS)', 'amber', [0, 1.75, 0], props.isLightTheme));
        scene.add(pilot);

        // Friendly RF receiver tower decoding Remote ID
        const rxTower = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.8, 12), new THREE.MeshStandardMaterial({ color: HUD_COLORS.green }));
        rxTower.position.set(2.6, 0.9, 2.2);
        rxTower.add(createCSS2DLabel('Tháp thu Remote ID (Lực lượng ta)', 'green', [0, 1.15, 0], props.isLightTheme));
        scene.add(rxTower);

        // Remote ID wave rings expanding from Group 2 UAV
        const ridRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.8, 0.03, 8, 24),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.cyan, transparent: true, opacity: 0.75 })
        );
        ridRing.rotation.x = Math.PI / 2;
        ridRing.position.copy(d2.position);
        scene.add(ridRing);

        const pilotLink = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([d2.position.clone(), new THREE.Vector3(-2.0, 1.0, 2.5)]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.amber })
        );
        scene.add(pilotLink);

        return {
          onStepChange: (s) => setDecodeActive(s >= 0),
          onFrame: (elapsed, delta) => {
            animateQuadRotors(d1, delta, 18);
            animateQuadRotors(d2, delta, 20);
            d2.position.y = 2.0 + Math.sin(elapsed * 1.5) * 0.1;
            const rs = 0.6 + ((elapsed * 1.5) % 2.4);
            ridRing.scale.setScalar(rs);
            ridRing.position.copy(d2.position);
            (ridRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0.1, 1 - rs / 3);
            pilotLink.visible = decodeRef.current;
          },
        };
      }}
    >
      <div className="absolute top-3 left-3">
        <button
          type="button"
          onClick={() => setDecodeActive((v) => !v)}
          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 border border-emerald-400 text-xs font-bold text-white cursor-pointer"
        >
          {decodeActive ? 'Đang giải mã Remote ID' : 'Bật giải mã Remote ID'}
        </button>
      </div>

      {decodeActive && (
        <div className="absolute top-3 right-3 bg-slate-950/92 border border-cyan-500/45 rounded-xl p-3 text-[11px] font-mono text-slate-200 w-64 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-emerald-300 font-bold">OPEN DRONE ID</span>
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">DỮ LIỆU GIẢ LẬP</span>
          </div>
          <div>Serial/ID: <span className="text-cyan-300">VN-UAV-288-0419</span></div>
          <div>Tọa độ UAV: <span className="text-cyan-300">21.0285°N, 105.8542°E · 68m</span></div>
          <div>Người ĐK: <span className="text-amber-300">21.0281°N, 105.8539°E</span></div>
          <div>Hướng / Vận tốc: <span className="text-cyan-300">045° · 12 m/s</span></div>
        </div>
      )}
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 24 - QUYẾT ĐỊNH 18/2020/QĐ-TTg: KHU VỰC CẤM BAY - HẠN CHẾ BAY (3D MAP)
 * ========================================================================== */
const ZONES_18 = [
  { id: 'defense', label: 'Quốc phòng/Quân sự (≥500 m)', pos: [-4.2, -2.5], r: 1.8, color: HUD_COLORS.red, type: 'forbidden', clause: 'Điều 3 Khoản 1 QĐ 18/2020 (≥ 500 m)' },
  { id: 'gov', label: 'Đảng/Nhà nước/Ngoại giao (≥200 m)', pos: [0, 0.2], r: 1.4, color: HUD_COLORS.red, type: 'forbidden', clause: 'Điều 3 Khoản 2 QĐ 18/2020 (≥ 200 m)' },
  { id: 'infra', label: 'Hạ tầng trọng yếu 500kV/Điện (≥500 m)', pos: [4.2, -2.2], r: 1.8, color: HUD_COLORS.red, type: 'forbidden', clause: 'Điều 3 Khoản 3 QĐ 18/2020 (≥ 500 m)' },
  { id: 'airport', label: 'Sân bay (Cấm 15.000x5.000 m / Đệm +5.000x3.000 m)', pos: [-3.2, 3.0], r: 2.35, color: HUD_COLORS.red, type: 'forbidden', clause: 'Điều 3 Khoản 4 QĐ 18/2020 (Sân bay)' },
  { id: 'border', label: 'Biên giới đất liền (25.000 m)', pos: [4.4, 2.8], r: 2.1, color: HUD_COLORS.red, type: 'forbidden', clause: 'Điều 3 Khoản 5 QĐ 18/2020 (25.000 m)' },
];

const Slide24Scene: React.FC<SlideSceneProps> = (props) => {
  const [flyX, setFlyX] = useState(-1.5);
  const [flyZ, setFlyZ] = useState(1.6);
  const [flyAlt, setFlyAlt] = useState(60); // meters
  const [enabledTargets, setEnabledTargets] = useState<Record<string, boolean>>({
    defense: true,
    gov: true,
    infra: true,
    airport: true,
    border: true,
  });

  const flyRef = useRef({ x: flyX, z: flyZ, alt: flyAlt, enabled: enabledTargets });
  flyRef.current = { x: flyX, z: flyZ, alt: flyAlt, enabled: enabledTargets };

  // Compute violation status
  const activeForbidden = ZONES_18.find(
    (z) => enabledTargets[z.id] && Math.hypot(flyX - z.pos[0], flyZ - z.pos[1]) < z.r
  );
  const inBufferAirport = enabledTargets.airport && !activeForbidden && Math.hypot(flyX - (-3.2), flyZ - 3.0) < 3.1;
  const above120 = flyAlt > 120;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 8.2, 10.2], targetPos: [0, 0.8, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;

        // 120m ceiling translucent plane (mapped to y = 2.4)
        const ceiling = new THREE.Mesh(
          new THREE.PlaneGeometry(14, 10),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.amber, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
        );
        ceiling.rotation.x = -Math.PI / 2;
        ceiling.position.y = 2.4;
        ceiling.add(createCSS2DLabel('Trần độ cao hạn chế bay: 120 m', 'amber', [4.5, 0.2, -3.8], props.isLightTheme));
        scene.add(ceiling);

        // Target buildings + Red forbidden domes + Yellow airport buffer
        const zoneMeshes: Record<string, THREE.Group> = {};
        ZONES_18.forEach((z) => {
          const grp = new THREE.Group();
          grp.position.set(z.pos[0], 0, z.pos[1]);
          const b = makeBuilding({ width: 1.0, height: 0.75, depth: 0.9, color: 0x334155 });
          grp.add(b);
          const dome = new THREE.Mesh(
            new THREE.CylinderGeometry(z.r, z.r, 2.2, 24),
            new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
          );
          dome.position.y = 1.1;
          grp.add(dome);

          if (z.id === 'airport') {
            const buf = new THREE.Mesh(
              new THREE.CylinderGeometry(3.1, 3.1, 1.3, 24, 1, true),
              new THREE.MeshBasicMaterial({ color: HUD_COLORS.amber, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
            );
            buf.position.y = 0.65;
            grp.add(buf);
          }

          grp.add(createCSS2DLabel(z.label, 'red', [0, 2.35, 0], props.isLightTheme));
          scene.add(grp);
          zoneMeshes[z.id] = grp;
        });

        // Controllable Flycam
        const flycam = makeQuadcopter({ scale: 0.75, accentColor: 0x22d3ee });
        const alertLbl = createCSS2DLabel('Flycam (Kéo tọa độ bên dưới)', 'cyan', [0, 0.8, 0], props.isLightTheme);
        flycam.add(alertLbl);
        scene.add(flycam);

        return {
          onFrame: (_elapsed, delta) => {
            animateQuadRotors(flycam, delta, 20);
            const { x, z, alt, enabled } = flyRef.current;
            Object.entries(zoneMeshes).forEach(([id, grp]) => {
              grp.visible = Boolean(enabled[id]);
            });
            flycam.position.set(x, (alt / 120) * 2.4, z);
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1">
        {ZONES_18.map((z) => (
          <button
            key={z.id}
            type="button"
            onClick={() => setEnabledTargets((prev) => ({ ...prev, [z.id]: !prev[z.id] }))}
            className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
              enabledTargets[z.id] ? 'bg-red-950/90 text-red-200 border-red-500/60' : 'bg-slate-950/90 text-slate-500 border-slate-700'
            }`}
          >
            {enabledTargets[z.id] ? '✓ ' : '○ '}
            {z.label.split('(')[0].trim()}
          </button>
        ))}
      </div>

      {/* Live violation status banner */}
      <div className="absolute top-12 right-3 max-w-xs">
        {activeForbidden ? (
          <div className="bg-red-950/95 border-2 border-red-500 rounded-xl p-2.5 text-xs text-red-100 font-bold">
            CẢNH BÁO: XÂM PHẠM VÙNG CẤM BAY!
            <div className="font-normal text-red-200 mt-0.5">{activeForbidden.clause}</div>
          </div>
        ) : above120 || inBufferAirport ? (
          <div className="bg-amber-950/95 border border-amber-500 rounded-xl p-2.5 text-xs text-amber-100 font-bold">
            VÙNG HẠN CHẾ — CẦN GIẤY PHÉP BAY
            <div className="font-normal text-amber-200 mt-0.5">
              {above120 ? 'Vượt trần 120 m (Khoản 1 Điều 4 QĐ 18/2020)' : 'Nằm trong vùng đệm sân bay'}
            </div>
          </div>
        ) : (
          <div className="bg-emerald-950/90 border border-emerald-500/50 rounded-xl p-2 text-xs text-emerald-200 font-semibold">
            Ngoài vùng cấm (Vẫn phải xin phép bay theo NĐ 288/2025)
          </div>
        )}
      </div>

      {/* Flycam position sliders */}
      <div className="absolute bottom-3 left-3 right-3 bg-slate-950/92 border border-slate-700 rounded-xl p-2.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] font-mono text-cyan-200">
        <label className="flex items-center gap-2">
          <span>X: {flyX.toFixed(1)}</span>
          <input type="range" min={-5.5} max={5.5} step={0.2} value={flyX} onChange={(e) => setFlyX(Number(e.target.value))} className="flex-1 accent-cyan-400" />
        </label>
        <label className="flex items-center gap-2">
          <span>Z: {flyZ.toFixed(1)}</span>
          <input type="range" min={-4} max={4.5} step={0.2} value={flyZ} onChange={(e) => setFlyZ(Number(e.target.value))} className="flex-1 accent-cyan-400" />
        </label>
        <label className="flex items-center gap-2">
          <span>Độ cao: {flyAlt} m</span>
          <input type="range" min={10} max={160} step={5} value={flyAlt} onChange={(e) => setFlyAlt(Number(e.target.value))} className="flex-1 accent-amber-400" />
        </label>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 25 - NGHỊ ĐỊNH 282/2025/NĐ-CP: XỬ PHẠT VÀ RANH GIỚI HÌNH SỰ
 * ========================================================================== */
const PENALTIES = [
  { col: 0, range: '1.000.000 – 2.000.000 đ', desc: 'Sử dụng UAV chưa đăng ký hoặc chưa được cấp phép bay.', color: HUD_COLORS.cyan },
  { col: 1, range: '2.000.000 – 3.000.000 đ', desc: 'Bay không đúng nội dung giấy phép (sai tọa độ, vượt trần độ cao, ngoài thời gian, sai chủng loại).', color: HUD_COLORS.green },
  { col: 2, range: '3.000.000 – 5.000.000 đ', desc: 'Bay sai khu vực/điều kiện; vi phạm quản lý lãnh thổ/biên giới; không chấp hành kiểm tra; phương tiện chưa đủ tiêu chuẩn.', color: HUD_COLORS.amber },
  { col: 3, range: '5.000.000 – 8.000.000 đ', desc: 'Bay vào khu cấm/hạn chế; dùng UAV treo cờ/biểu ngữ/rải truyền đơn/phát loa hoặc phóng, bắn, thả vật thể gây hại trái quy định.', color: HUD_COLORS.red },
];

const SCENARIOS_25 = [
  { q: 'Tình huống 1: Cá nhân bay Flycam khi chưa đăng ký và chưa có giấy phép bay tại công viên ngoài vùng cấm.', ans: '1.000.000 – 2.000.000 đồng (+ có thể tịch thu phương tiện)' },
  { q: 'Tình huống 2: Có giấy phép bay ở độ cao tối đa 80 m nhưng cố tình điều khiển lên 150 m.', ans: '2.000.000 – 3.000.000 đồng (sai nội dung giấy phép bay)' },
  { q: 'Tình huống 3: Cố ý điều khiển UAV bay vào khuôn viên khu quân sự (vùng cấm bay).', ans: '5.000.000 – 8.000.000 đồng (+ tịch thu UAV, bộ ĐK)' },
  { q: 'Tình huống 4: Điều khiển UAV quay lén bí mật nhà nước hoặc gây cản trở giao thông đường không nghiêm trọng.', ans: 'Vượt ranh giới hành chính -> Truy cứu trách nhiệm hình sự (Điều 110/337 hoặc Điều 278 BLHS)' },
];

const Slide25Scene: React.FC<SlideSceneProps> = (props) => {
  const [selectedCol, setSelectedCol] = useState(0);
  const [quizIdx, setQuizIdx] = useState<number | null>(null);
  const [showAns, setShowAns] = useState(false);

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.8, 7.8], targetPos: [0, 1.5, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const cols: THREE.Mesh[] = [];

        PENALTIES.forEach((p, idx) => {
          const h = 0.75 + idx * 0.52;
          const colMesh = new THREE.Mesh(
            new THREE.BoxGeometry(1.3, h, 1.1),
            new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.35 })
          );
          colMesh.position.set(-2.55 + idx * 1.7, h / 2, 0);
          colMesh.userData = { idx };
          const tone = idx === 0 ? 'cyan' : idx === 1 ? 'green' : idx === 2 ? 'amber' : 'red';
          colMesh.add(createCSS2DLabel(p.range, tone, [0, h / 2 + 0.3, 0], props.isLightTheme));
          scene.add(colMesh);
          cols.push(colMesh);
        });

        // Red criminal boundary line above columns
        const boundary = new THREE.Mesh(
          new THREE.BoxGeometry(7.8, 0.08, 0.2),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red })
        );
        boundary.position.set(0, 2.9, 0);
        boundary.add(createCSS2DLabel('RANH GIỚI HÌNH SỰ: Điều 278 | Điều 110 & 337 | Điều 128 & 138', 'red', [0, 0.45, 0], props.isLightTheme));
        scene.add(boundary);

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const onDown = (ev: PointerEvent) => {
          const rect = stage.renderer.domElement.getBoundingClientRect();
          pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, stage.camera);
          const hits = raycaster.intersectObjects(cols, false);
          if (hits.length > 0) setSelectedCol(hits[0].object.userData.idx as number);
        };
        stage.renderer.domElement.addEventListener('pointerdown', onDown);

        return {
          onStepChange: (s) => setSelectedCol(Math.min(3, Math.max(0, s))),
          onDispose: () => stage.renderer.domElement.removeEventListener('pointerdown', onDown),
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        {PENALTIES.map((p) => (
          <button
            key={p.col}
            type="button"
            onClick={() => { setSelectedCol(p.col); setQuizIdx(null); }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              selectedCol === p.col && quizIdx === null ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            Mức {p.col + 1}: {p.range.split('–')[0].trim()}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setQuizIdx((prev) => (prev === null ? 0 : (prev + 1) % SCENARIOS_25.length));
            setShowAns(false);
          }}
          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 border border-red-400 text-xs font-bold text-white cursor-pointer"
        >
          Đánh giá tình huống ({quizIdx === null ? '4 tình huống' : `${quizIdx + 1}/4`})
        </button>
      </div>

      <div className="absolute bottom-3 left-3 right-3 bg-slate-950/94 border border-slate-700 rounded-xl p-3 text-xs text-slate-200">
        {quizIdx === null ? (
          <div>
            <strong className="text-amber-300">Khung cá nhân {PENALTIES[selectedCol].range} (Tổ chức phạt gấp 2, tối đa 16.000.000 đ): </strong>
            {PENALTIES[selectedCol].desc}
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="font-semibold text-cyan-200">{SCENARIOS_25[quizIdx].q}</div>
            {showAns ? (
              <div className="text-emerald-300 font-bold">Đáp án: {SCENARIOS_25[quizIdx].ans}</div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAns(true)}
                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
              >
                Hiện đáp án
              </button>
            )}
          </div>
        )}
      </div>
    </SlideCanvas3D>
  );
};

export const SLIDES_PART_4: SlideDefinition[] = [
  {
    id: 19,
    chapter: 'Chương 1',
    section: '1.5 Ứng dụng KTXH',
    title: 'ỨNG DỤNG TRONG ĐỜI SỐNG – KINH TẾ – XÃ HỘI',
    bullets: [
      'Nông nghiệp thông minh: phun thuốc/gieo hạt tiết kiệm tới 30% thuốc và 90% nước; camera đa phổ NDVI phát hiện sâu bệnh.',
      'Trắc địa & Giám sát công trình: bay lưới RTK centimet tạo đám mây điểm (point cloud), mô hình DEM/DSM, kiểm tra đường dây 500kV, tuabin gió.',
      'Vận tải, Logistics & Y tế: chuyển mẫu máu, vắc-xin, huyết thanh, AED tới vùng sâu vùng xa, hải đảo.',
      'Tìm kiếm cứu nạn (SAR): khảo sát lũ quét/sạt lở, camera tầm nhiệt tìm người ban đêm, thả phao cứu hộ.',
    ],
    remember: 'Chuyển qua lại 4 tab diorama 3D để quan sát hoạt cảnh đặc trưng của từng lĩnh vực ứng dụng dân sự.',
    notes: 'Khẳng định giá trị kinh tế-xã hội to lớn của UAV, từ đó đặt vấn đề quản lý an toàn và phòng ngừa lạm dụng.',
    promptQuestion: 'Tại sao drone nông nghiệp có khả năng mang tải trọng 20–50 kg lại được quan tâm đặc biệt khi đánh giá nguy cơ an ninh phi truyền thống?',
    stepsCount: 4,
    stepLabels: ['Nông nghiệp NDVI', 'Trắc địa Point Cloud', 'Logistics y tế', 'Cứu nạn SAR'],
    Scene: Slide19Scene,
  },
  {
    id: 20,
    chapter: 'Chương 1',
    section: '1.5 Ứng dụng ANTT',
    title: 'ỨNG DỤNG TRONG CÔNG TÁC AN NINH TRẬT TỰ (ANTT)',
    bullets: [
      'Bảo vệ sự kiện: giám sát tuyến đường lễ tân, hội nghị, sân thi đấu; theo dõi mật độ đám đông (heatmap).',
      'Trinh sát phòng chống tội phạm: nắm bố phòng, hướng rút lui, chốt chặn; ghi chứng cứ kèm tọa độ GPS và mốc thời gian.',
      'Đảm bảo TTATGT: phân luồng, ghi hình vi phạm cung đường vắng, ảnh trực giao hiện trường tai nạn.',
      'Kiểm soát biên giới (cánh bằng/VTOL tầm xa + hồng ngoại ban đêm) và PCCC/CNCH (trinh sát tâm cháy, phun bọt tầng cao).',
    ],
    remember: 'UAV là "con mắt trên không" đắc lực giúp lực lượng Công an nhân dân quan sát toàn cảnh và giảm thương vong khi tiếp cận mục tiêu nguy hiểm.',
    notes: 'Mở lần lượt 5 tab diorama để liên hệ trực tiếp với nghiệp vụ bảo vệ sự kiện và trinh sát thực địa.',
    promptQuestion: 'Trong bảo vệ sự kiện chính trị trọng điểm đông người, việc triển khai UAV giám sát của lực lượng ta cần hiệp đồng thế nào để tránh nhầm với UAV lạ?',
    stepsCount: 5,
    stepLabels: ['Bảo vệ sự kiện', 'Trinh sát tội phạm', 'TTATGT', 'Biên giới IR', 'PCCC & CNCH'],
    Scene: Slide20Scene,
  },
  {
    id: 21,
    chapter: 'Chương 1',
    section: '1.6 Văn bản pháp luật',
    title: 'HỆ THỐNG VĂN BẢN QUY PHẠM PHÁP LUẬT (TỔNG QUAN)',
    bullets: [
      'Luật Phòng không nhân dân số 49/2024/QH15 (thông qua 27/6/2024, hiệu lực 01/01/2025) — Khung luật gốc.',
      'Nghị định 288/2025/NĐ-CP (05/11/2025) về quản lý tàu bay không người lái và phương tiện bay khác (thay NĐ 36/2008/NĐ-CP).',
      'Quyết định 18/2020/QĐ-TTg (10/6/2020) thiết lập khu vực cấm bay, khu vực hạn chế bay.',
      'Nghị định 282/2025/NĐ-CP (30/10/2025; hiệu lực 15/12/2025, thay NĐ 144/2021/NĐ-CP) về xử phạt hành chính ANTT.',
    ],
    remember: 'Chuỗi liên kết: Luật 49/2024 (Khung) → NĐ 288/2025 (Quản lý) → QĐ 18/2020 (Không gian cấm) → NĐ 282/2025 (Chế tài).',
    notes: 'Bấm trực tiếp vào các tấm biển trên trục thời gian 3D để nhảy nhanh tới từng văn bản ở Slide 22–25.',
    promptQuestion: 'Nghị định 288/2025/NĐ-CP và Nghị định 282/2025/NĐ-CP đã thay thế hai văn bản nào trước đây?',
    stepsCount: 1,
    Scene: Slide21Scene,
  },
  {
    id: 22,
    chapter: 'Chương 1',
    section: '1.6 Luật PKND 2024',
    title: 'LUẬT PHÒNG KHÔNG NHÂN DÂN 2024 (CHƯƠNG IV, ĐIỀU 27–33)',
    bullets: [
      'Điều 28–29: kinh doanh có điều kiện; đăng kiểm, dán nhãn hợp chuẩn; đăng ký bắt buộc; người điều khiển đủ 18 tuổi, có chứng chỉ.',
      'Điều 30–31: mọi chuyến bay phải được cấp phép trước (Bộ Quốc phòng / Cục Tác chiến chủ trì, thông báo quân sự & công an sở tại).',
      'Điều 32: thiết lập khu vực cấm bay, khu vực hạn chế bay.',
      'Điều 33: 4 bậc thang can thiệp: (1) Cảnh báo/Hiệu lệnh → (2) Chế áp điện tử Soft-kill → (3) Bắt giữ/Thu hồi → (4) Tiêu diệt/Bắn hạ Hard-kill.',
    ],
    remember: 'Thẩm quyền Điều 33 phân định rõ cho các cấp chỉ huy thuộc Bộ Quốc phòng và Bộ Công an trong phạm vi bảo vệ mục tiêu ANQG, TTATXH.',
    notes: 'Kéo thanh "Thử mức độ nguy hiểm" để minh họa nguyên tắc tăng dần từ hiệu lệnh đến chế áp mềm, bắt giữ và hard-kill.',
    promptQuestion: 'Khi nào lực lượng chức năng mới được phép áp dụng bậc thang cao nhất (bắn hạ Hard-kill) theo Điều 33?',
    stepsCount: 4,
    stepLabels: ['Bậc 1: Cảnh báo', 'Bậc 2: Soft-kill', 'Bậc 3: Bắt giữ', 'Bậc 4: Hard-kill'],
    Scene: Slide22Scene,
  },
  {
    id: 23,
    chapter: 'Chương 1',
    section: '1.6 Nghị định 288/2025',
    title: 'NGHỊ ĐỊNH 288/2025/NĐ-CP: PHÂN NHÓM VÀ REMOTE ID',
    bullets: [
      'Nhóm 1 (< 0,25 kg, không ghi hình/truyền dữ liệu chuyên dụng): trần bay giới hạn cứng < 50 m trong khu vui chơi khép kín ngoài vùng cấm.',
      'Nhóm 2 (250 g đến < 25 kg): bắt buộc đăng ký số định danh, tích hợp Remote ID, xin phép bay trước (nộp trước 5–7 ngày làm việc).',
      'Nhóm 3 (≥ 25 kg): kiểm định kỹ thuật ngặt, kiểm định niên hạn, phi công chứng chỉ chuyên nghiệp.',
      'Remote ID (≥ 250 g): phát quảng bá Serial/ID, tọa độ 3D UAV, hướng/vận tốc và tọa độ trạm điều khiển; dữ liệu do BCA phối hợp BQP quản lý.',
    ],
    remember: 'Giữ tầm nhìn trực tiếp VLOS (trừ khi được cấp phép BVLOS); tuyệt đối không bay khi dùng rượu bia, chất kích thích.',
    notes: 'Cho học viên quan sát bảng giải mã Remote ID giả lập nối thẳng vị trí UAV với vị trí người điều khiển trên mặt đất.',
    promptQuestion: 'Thông tin nào trong gói tin Remote ID giúp lực lượng bảo vệ nhanh chóng tìm ra vị trí người điều khiển UAV?',
    stepsCount: 1,
    Scene: Slide23Scene,
  },
  {
    id: 24,
    chapter: 'Chương 1',
    section: '1.6 Quyết định 18/2020',
    title: 'QUYẾT ĐỊNH 18/2020/QĐ-TTg: KHU VỰC CẤM & HẠN CHẾ BAY',
    bullets: [
      'Cấm bay tuyệt đối mọi độ cao: khu quân sự (≥500 m); cơ quan đầu não Đảng/Nhà nước/ngoại giao (≥200 m); hạ tầng trọng yếu (≥500 m).',
      'Sân bay 1 đường băng: cấm dài 15.000 m từ hai đầu, rộng mỗi bên 5.000 m và hai bên sườn 5.000 m; bãi trực thăng ≥3.000 m; biên giới đất liền 25.000 m.',
      'Hạn chế bay (cần phép & điều kiện): độ cao > 120 m, khu đông người/sự kiện, vùng đệm sân bay (+3.000 m rộng, +5.000 m dài, thường <50 m), khu diễn tập.',
      'Bộ Quốc phòng chủ trì công bố bản đồ; Bộ GTVT cung cấp tĩnh không sân bay; UBND cấp tỉnh lập danh mục mục tiêu.',
    ],
    remember: 'Dùng thanh điều khiển tọa độ X/Z và Độ cao để đưa Flycam thử chạm từng mái vòm cấm bay màu đỏ và trần 120 m màu vàng.',
    notes: 'Lưu ý giải thích bán kính trên mô hình 3D dùng tỷ lệ minh họa riêng cho từng mục tiêu và luôn kèm số mét chuẩn xác trên nhãn.',
    promptQuestion: 'Khoảng cách cấm bay đối với trụ sở cơ quan Đảng, Nhà nước, cơ quan ngoại giao là tối thiểu bao nhiêu mét?',
    stepsCount: 1,
    Scene: Slide24Scene,
  },
  {
    id: 25,
    chapter: 'Chương 1',
    section: '1.6 Nghị định 282/2025',
    title: 'NGHỊ ĐỊNH 282/2025/NĐ-CP: XỬ PHẠT VÀ RANH GIỚI HÌNH SỰ',
    bullets: [
      'Phạt tiền cá nhân 4 mức (tổ chức phạt gấp 2 lần, tối đa 16 triệu): 1–2 triệu (chưa đăng ký/phép); 2–3 triệu (sai giấy phép); 3–5 triệu (sai khu vực/biên giới/chống kiểm tra); 5–8 triệu (vào vùng cấm, thả truyền đơn/vật hại).',
      'Hình thức bổ sung: tịch thu phương tiện, bộ điều khiển, kính FPV, thiết bị ghi hình; tước phép/đình chỉ bay 3–6 tháng nếu tái phạm.',
      'Ranh giới hình sự — Điều 278: cản trở giao thông đường không.',
      'Điều 110 & 337: gián điệp, thu thập bí mật nhà nước; Điều 128 & 138: vô ý làm chết người, vô ý gây thương tích.',
    ],
    remember: 'Ngoài phạt tiền đến 8 triệu (cá nhân) / 16 triệu (tổ chức), tang vật gồm UAV, tay điều khiển và kính FPV đều có thể bị tịch thu.',
    notes: 'Bấm từng cột mức phạt rồi chạy "Đánh giá tình huống" để kiểm tra nhanh khả năng phân loại vi phạm của học viên.',
    promptQuestion: 'Khi tổ chức vi phạm bay vào khu vực cấm bay (khung cá nhân 5–8 triệu đồng), mức phạt tiền tối đa đối với tổ chức là bao nhiêu?',
    stepsCount: 4,
    stepLabels: ['Mức 1–2 triệu', 'Mức 2–3 triệu', 'Mức 3–5 triệu', 'Mức 5–8 triệu'],
    Scene: Slide25Scene,
  },
];
