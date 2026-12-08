import React, { useState, useRef } from 'react';
import * as THREE from 'three';
import { SlideDefinition, SlideSceneProps } from '../types/slides';
import { SlideCanvas3D } from '../components/lecture/SlideCanvas3D';
import { createCSS2DLabel, HUD_COLORS } from '../utils/threeHelpers';
import {
  makeQuadcopter,
  animateQuadRotors,
  makeFixedWing,
  makeBuilding,
  makePerson,
  makeProtectedSite,
  makeControllerTX,
} from '../models';

/* ============================================================================
 * SLIDE 26 - NGUY CƠ GÂY MẤT AN NINH, AN TOÀN TỪ UAV (5 NHÓM)
 * ========================================================================== */
const THREAT_GROUPS = [
  {
    id: 0,
    title: '1. Uy hiếp mục tiêu trọng yếu & VIP',
    summary: 'FPV tốc độ 100–160 km/h luồn khe hẹp; drone nông nghiệp 20–50 kg phát tán CBRN; tấn công bầy đàn (Drone Swarm) bão hòa phòng thủ.',
  },
  {
    id: 1,
    title: '2. Gián điệp & Thu thập bí mật',
    summary: 'Camera zoom quang 30x–50x kết hợp hồng ngoại FLIR quan sát bố phòng từ xa vài km; đánh chặn vô tuyến SDR (Rogue AP, IMSI Catcher, TEMPEST).',
  },
  {
    id: 2,
    title: '3. Vận chuyển hàng cấm, vũ khí',
    summary: 'Thả điện thoại, SIM, ma túy, vũ khí thô sơ vào trại giam; buôn lậu xuyên biên giới bay theo lộ trình GPS không phát sóng.',
  },
  {
    id: 3,
    title: '4. Đe dọa an toàn hàng không dân dụng',
    summary: 'Va chạm tàu bay (hút vào động cơ phản lực, xuyên kính buồng lái khi tiếp cận >250 km/h); một drone trong tĩnh không buộc dừng toàn bộ chuyến bay.',
  },
  {
    id: 4,
    title: '5. An toàn công cộng & Hạ tầng đô thị',
    summary: 'Đâm trạm biến áp 500kV, radar, bồn khí hóa lỏng; rơi tự do 1–5 kg từ độ cao 50–100 m gây thương tích; xâm phạm đời tư.',
  },
];

const Slide26Scene: React.FC<SlideSceneProps> = (props) => {
  const [groupIdx, setGroupIdx] = useState(0);
  const idxRef = useRef(0);
  idxRef.current = groupIdx;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 4.4, 8.2], targetPos: [0, 1.3, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;

        // Threat 0: Swarm warning perimeter around VIP compound
        const g0 = new THREE.Group();
        const vipSite = makeBuilding({ width: 2.6, height: 1.8, depth: 2.0, color: 0x1e293b, roofAccent: 0x22c55e });
        g0.add(vipSite);
        const swarmDrones = [0, 1, 2, 3, 4].map((i) => {
          const d = makeQuadcopter({ scale: 0.65, accentColor: 0xef4444 });
          d.position.set(Math.cos(i * 1.25) * 3.0, 2.2 + (i % 2) * 0.4, Math.sin(i * 1.25) * 3.0);
          g0.add(d);
          return d;
        });
        const warnRing = new THREE.Mesh(
          new THREE.RingGeometry(2.2, 2.5, 28),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, side: THREE.DoubleSide })
        );
        warnRing.rotation.x = -Math.PI / 2;
        warnRing.position.y = 0.05;
        g0.add(warnRing);
        g0.add(createCSS2DLabel('Cảnh báo bão hòa bầy đàn / Xâm nhập tốc độ cao', 'red', [0, 3.0, 0], props.isLightTheme));
        scene.add(g0);

        // Threat 1: Espionage (UAV sightline to guard post / window + SDR cone)
        const g1 = new THREE.Group();
        const hq = makeBuilding({ width: 2.8, height: 2.4, depth: 2.0, color: 0x1e293b, roofAccent: 0x22c55e });
        g1.add(hq);
        const spyDrone = makeQuadcopter({ scale: 0.8, accentColor: 0xf59e0b });
        spyDrone.position.set(-3.2, 2.6, 2.0);
        g1.add(spyDrone);
        const sightRay = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-3.2, 2.6, 2.0), new THREE.Vector3(0, 1.5, 1.0)]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.red })
        );
        g1.add(sightRay);
        g1.add(createCSS2DLabel('Zoom 30x–50x / FLIR / SDR nghe lén từ xa', 'amber', [-1.5, 2.9, 1.4], props.isLightTheme));
        scene.add(g1);

        // Threat 2: Smuggling drop into restricted yard
        const g2 = new THREE.Group();
        const yard = makeBuilding({ width: 3.4, height: 0.9, depth: 3.0, color: 0x334155 });
        g2.add(yard);
        const smugDrone = makeQuadcopter({ scale: 0.85, accentColor: 0xf59e0b });
        smugDrone.position.set(0, 2.8, 0);
        g2.add(smugDrone);
        const pkg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.32), new THREE.MeshStandardMaterial({ color: HUD_COLORS.red }));
        g2.add(pkg);
        g2.add(createCSS2DLabel('Thả hàng cấm / Bay GPS tự hành vượt biên', 'amber', [0, 3.5, 0], props.isLightTheme));
        scene.add(g2);

        // Threat 3: Aviation approach funnel
        const g3 = new THREE.Group();
        const runway = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.08, 1.5), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        g3.add(runway);
        const airliner = makeFixedWing({ scale: 1.4, color: 0xe2e8f0 });
        airliner.position.set(-2.5, 1.8, 0);
        airliner.rotation.y = Math.PI / 2;
        g3.add(airliner);
        const intruder = makeQuadcopter({ scale: 0.75, accentColor: 0xf59e0b });
        intruder.position.set(1.6, 1.7, 0.2);
        intruder.add(createCSS2DLabel('Chấm cam trong tĩnh không -> Dừng bay / Chuyển hướng!', 'red', [0, 0.75, 0], props.isLightTheme));
        g3.add(intruder);
        scene.add(g3);

        // Threat 4: Urban 500kV / Public safety
        const g4 = new THREE.Group();
        const substation = makeBuilding({ width: 2.2, height: 1.9, depth: 2.2, color: 0x334155, roofAccent: 0xf59e0b });
        g4.add(substation);
        const hazardSphere = new THREE.Mesh(
          new THREE.SphereGeometry(1.7, 16, 16),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.amber, wireframe: true, transparent: true, opacity: 0.35 })
        );
        hazardSphere.position.y = 1.0;
        g4.add(hazardSphere);
        const strayDrone = makeQuadcopter({ scale: 0.85, accentColor: 0xef4444 });
        strayDrone.position.set(0.6, 2.7, 0.5);
        strayDrone.add(createCSS2DLabel('Nguy cơ trạm 500kV / Rơi tự do 1–5 kg', 'red', [0, 0.75, 0], props.isLightTheme));
        g4.add(strayDrone);
        scene.add(g4);

        const groups = [g0, g1, g2, g3, g4];

        return {
          onStepChange: (s) => setGroupIdx(Math.min(4, Math.max(0, s))),
          onFrame: (elapsed, delta) => {
            groups.forEach((g, idx) => {
              g.visible = idx === idxRef.current;
            });
            swarmDrones.forEach((d, i) => {
              animateQuadRotors(d, delta, 24);
              const a = elapsed * 0.7 + i * 1.25;
              d.position.set(Math.cos(a) * 2.8, 2.1 + Math.sin(elapsed * 2 + i) * 0.2, Math.sin(a) * 2.8);
            });
            animateQuadRotors(spyDrone, delta, 20);
            animateQuadRotors(smugDrone, delta, 20);
            animateQuadRotors(intruder, delta, 20);
            animateQuadRotors(strayDrone, delta, 14);
            pkg.position.set(0, THREE.MathUtils.lerp(2.5, 1.05, (elapsed * 0.5) % 1), 0);
            airliner.position.x = -3.8 + ((elapsed * 1.4) % 7.5);
            strayDrone.position.y = 2.7 - ((elapsed * 0.45) % 1.4);
          },
        };
      }}
    >
      {/* 5-wing threat selector */}
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        {THREAT_GROUPS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setGroupIdx(t.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              groupIdx === t.id ? 'bg-red-600 text-white border-red-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            {t.title}
          </button>
        ))}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-slate-950/92 border border-red-500/45 rounded-xl px-3.5 py-2 text-xs text-slate-200">
        <strong className="text-red-300">{THREAT_GROUPS[groupIdx].title}: </strong>
        {THREAT_GROUPS[groupIdx].summary}
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 27 - CÁC VỤ VIỆC TIÊU BIỂU (QUẢ ĐỊA CẦU + VIỆT NAM)
 * ========================================================================== */
const INCIDENTS = [
  { id: 'ven', name: 'Venezuela (2018)', lat: 10.5, lon: -66.9, year: '2018', desc: 'Hai drone gắn C-4 phát nổ gần khán đài lễ diễu binh (7 binh sĩ bị thương).' },
  { id: 'uk', name: 'Gatwick, Anh (12/2018)', lat: 51.15, lon: -0.18, year: '12/2018', desc: 'Tê liệt hơn 33 giờ; >1.000 chuyến bay hủy/chuyển hướng; 140.000 hành khách bị ảnh hưởng.' },
  { id: 'sa', name: 'Aramco, Saudi Arabia (2019)', lat: 25.9, lon: 49.7, year: '2019', desc: 'UAV tự sát + tên lửa hành trình đánh Abqaiq & Khurais, tê liệt ~50% sản lượng dầu nước này (~5% nguồn cung toàn cầu).' },
  { id: 'sg', name: 'Changi, Singapore (2019)', lat: 1.36, lon: 103.99, year: '2019', desc: 'Hai lần gián đoạn hoạt động cất hạ cánh do drone xâm nhập vùng trời sân bay.' },
  { id: 'iq', name: 'Iraq (2021)', lat: 33.3, lon: 44.4, year: '2021', desc: 'Ba drone vũ trang tấn công nơi ở Thủ tướng tại Vùng Xanh, Baghdad.' },
  { id: 'eu', name: 'Mỹ, Canada, Pháp, Bỉ, Đức', lat: 48.8, lon: 2.3, year: 'Nhiều năm', desc: 'Tuồn hàng cấm vào nhà tù (Mỹ, Canada, châu Âu); do thám căn cứ hải quân, nhà máy điện hạt nhân (Pháp, Bỉ, Đức).' },
  { id: 'vn', name: 'Việt Nam (TSN, Nội Bài, Cát Bi, Đà Nẵng)', lat: 16.05, lon: 108.2, year: 'Gần đây', desc: 'Tân Sơn Nhất: nhiều chuyến vòng chờ/hạ dự bị Cam Ranh; Nội Bài & Cát Bi: áp chế flycam cách đầu đường băng 4–5 km; Đà Nẵng: dừng cất/hạ cánh nhiều lượt, thử nghiệm trạm trinh sát-áp chế cố định.' },
];

function latLonToVec3(lat: number, lon: number, r: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

const Slide27Scene: React.FC<SlideSceneProps> = (props) => {
  const [selectedId, setSelectedId] = useState<string>('vn');
  const [vnZoom, setVnZoom] = useState(false);
  const stageRef = useRef<{ tweenCamera: (p: [number, number, number], t?: [number, number, number]) => void } | null>(null);
  const vnRef = useRef(false);
  vnRef.current = vnZoom;

  const focusIncident = (id: string) => {
    setSelectedId(id);
    const inc = INCIDENTS.find((x) => x.id === id);
    if (!inc || !stageRef.current) return;
    const p = latLonToVec3(inc.lat, inc.lon, 5.8);
    stageRef.current.tweenCamera([p.x, p.y + 1.4, p.z], [0, 1.3, 0]);
    setVnZoom(id === 'vn');
  };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.0, 7.2], targetPos: [0, 1.3, 0], maxPolarAngle: Math.PI * 0.9 }}
      onSetup={(stage) => {
        stageRef.current = stage;
        const { scene } = stage;

        const earth = new THREE.Group();
        earth.position.set(0, 1.3, 0);
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(2.35, 32, 24),
          new THREE.MeshStandardMaterial({ color: 0x0f2942, roughness: 0.6, metalness: 0.2 })
        );
        const wire = new THREE.Mesh(
          new THREE.SphereGeometry(2.37, 20, 14),
          new THREE.MeshBasicMaterial({ color: 0x164e63, wireframe: true, transparent: true, opacity: 0.4 })
        );
        earth.add(sphere, wire);

        const pinMeshes: THREE.Mesh[] = [];
        INCIDENTS.forEach((inc) => {
          const pos = latLonToVec3(inc.lat, inc.lon, 2.42);
          const isVn = inc.id === 'vn';
          const pin = new THREE.Mesh(
            new THREE.SphereGeometry(isVn ? 0.13 : 0.1, 12, 12),
            new THREE.MeshStandardMaterial({
              color: isVn ? HUD_COLORS.green : HUD_COLORS.red,
              emissive: isVn ? HUD_COLORS.green : HUD_COLORS.red,
              emissiveIntensity: 0.85,
            })
          );
          pin.position.copy(pos);
          pin.userData = { id: inc.id };
          pin.add(createCSS2DLabel(inc.name.split('(')[0].trim(), isVn ? 'green' : 'amber', [0, 0.25, 0], props.isLightTheme));
          earth.add(pin);
          pinMeshes.push(pin);
        });
        scene.add(earth);

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const onDown = (ev: PointerEvent) => {
          const rect = stage.renderer.domElement.getBoundingClientRect();
          pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, stage.camera);
          const hits = raycaster.intersectObjects(pinMeshes, false);
          if (hits.length > 0) focusIncident(hits[0].object.userData.id as string);
        };
        stage.renderer.domElement.addEventListener('pointerdown', onDown);

        return {
          onFrame: (elapsed, delta) => {
            if (!vnRef.current) {
              earth.rotation.y += delta * 0.08;
            }
            pinMeshes.forEach((m, i) => {
              m.scale.setScalar(1 + Math.sin(elapsed * 4 + i) * 0.18);
            });
          },
          onDispose: () => stage.renderer.domElement.removeEventListener('pointerdown', onDown),
        };
      }}
    >
      <div className="absolute top-3 left-3 right-3 flex flex-wrap justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {INCIDENTS.map((inc) => (
            <button
              key={inc.id}
              type="button"
              onClick={() => focusIncident(inc.id)}
              className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                selectedId === inc.id ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
              }`}
            >
              {inc.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => focusIncident('vn')}
          className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 border border-emerald-400 text-xs font-bold text-white cursor-pointer shrink-0"
        >
          Việt Nam (4 sân bay)
        </button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-slate-950/94 border border-amber-500/45 rounded-xl p-3 text-xs text-slate-200">
        <div className="font-bold text-amber-300 mb-0.5">
          {INCIDENTS.find((x) => x.id === selectedId)?.name}
        </div>
        <div>{INCIDENTS.find((x) => x.id === selectedId)?.desc}</div>
        {selectedId === 'vn' && (
          <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] font-mono text-emerald-300">
            <span>• Nội Bài (Hà Nội): áp chế 4–5 km</span>
            <span>• Cát Bi (Hải Phòng): áp chế 4–5 km</span>
            <span>• Đà Nẵng: trạm cố định</span>
            <span>• Tân Sơn Nhất (TP.HCM): vòng chờ/Cam Ranh</span>
          </div>
        )}
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 28 - TỔNG QUAN HỆ THỐNG CHỐNG UAV (C-UAS) (makeProtectedSite)
 * ========================================================================== */
const CUAS_STEPS = ['Phát hiện', 'Bám bắt', 'Nhận dạng', 'Quyết định (Chỉ huy)', 'Vô hiệu hóa'];

const Slide28Scene: React.FC<SlideSceneProps> = (props) => {
  const [chainStep, setChainStep] = useState(0);
  const [commanderApproved, setCommanderApproved] = useState(false);
  const stateRef = useRef({ chainStep: 0, approved: false });
  stateRef.current = { chainStep, approved: commanderApproved };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 8.5, 13.5], targetPos: [0, 1.2, 0], shadows: true }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        // 3 concentric defense rings
        const ringRadii = [
          { r: 9.2, col: HUD_COLORS.green, label: 'Vòng phát hiện xa' },
          { r: 6.4, col: HUD_COLORS.amber, label: 'Vòng nhận dạng' },
          { r: 4.0, col: HUD_COLORS.red, label: 'Vòng chế áp bảo vệ' },
        ];
        const rings = ringRadii.map((cfg) => {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(cfg.r - 0.12, cfg.r, 48),
            new THREE.MeshBasicMaterial({ color: cfg.col, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.08;
          ring.add(createCSS2DLabel(cfg.label, cfg.col === HUD_COLORS.green ? 'green' : cfg.col === HUD_COLORS.amber ? 'amber' : 'red', [cfg.r * 0.72, 0.25, 0], props.isLightTheme));
          scene.add(ring);
          return ring;
        });

        // Unfamiliar UAV (amber)
        const intruder = makeQuadcopter({ scale: 0.95, accentColor: HUD_COLORS.amber });
        intruder.position.set(10, 4.2, 5.5);
        const uavLbl = createCSS2DLabel('UAV lạ xâm nhập', 'amber', [0, 0.78, 0], props.isLightTheme);
        intruder.add(uavLbl);
        scene.add(intruder);

        // Green detection beams from 4 sensor pillars
        const beamSources = [
          new THREE.Vector3(-1.5, 4.2, -1.6), // radar
          new THREE.Vector3(1.5, 4.2, -1.2),  // eoir
          new THREE.Vector3(4.8, 1.1, 2.8),   // mic
          new THREE.Vector3(-5.2, 1.2, 3.0),  // rf
        ];
        const beams = beamSources.map((src) => {
          const g = new THREE.BufferGeometry().setFromPoints([src, intruder.position.clone()]);
          const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: HUD_COLORS.green }));
          l.visible = false;
          scene.add(l);
          return { line: l, geo: g, src };
        });

        // Red suppression beam
        const jamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.8, 1.3, 3.8), intruder.position.clone()]);
        const jamLine = new THREE.Line(jamGeo, new THREE.LineBasicMaterial({ color: HUD_COLORS.red }));
        jamLine.visible = false;
        scene.add(jamLine);

        return {
          onStepChange: (s) => {
            setChainStep(s);
            if (s < 3) setCommanderApproved(false);
          },
          onFrame: (elapsed, delta) => {
            animateQuadRotors(intruder, delta, 20);
            const { chainStep: cs, approved } = stateRef.current;

            rings.forEach((r, idx) => {
              r.visible = cs >= 0;
              (r.material as THREE.MeshBasicMaterial).opacity = idx === Math.min(2, cs) ? 0.85 : 0.35;
            });

            if (cs >= 1 && !approved) {
              const target = new THREE.Vector3(3.6, 3.5, 2.2);
              intruder.position.lerp(target, delta * 0.45);
            } else if (approved) {
              intruder.position.y = THREE.MathUtils.lerp(intruder.position.y, 0.3, delta * 1.4);
              const blink = Math.sin(elapsed * 12) > 0;
              uavLbl.element.textContent = blink ? 'ĐÃ VÔ HIỆU HÓA (Chế áp)' : 'UAV bị chế áp!';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--red';
            } else {
              intruder.position.lerp(new THREE.Vector3(8.5, 4.0, 4.5), delta * 0.6);
              uavLbl.element.textContent = 'UAV lạ (màu cam/vàng)';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--amber';
            }

            beams.forEach((b) => {
              b.line.visible = cs >= 2;
              const arr = b.geo.attributes.position as THREE.BufferAttribute;
              arr.setXYZ(1, intruder.position.x, intruder.position.y, intruder.position.z);
              arr.needsUpdate = true;
            });

            jamLine.visible = approved;
            const jArr = jamGeo.attributes.position as THREE.BufferAttribute;
            jArr.setXYZ(1, intruder.position.x, intruder.position.y, intruder.position.z);
            jArr.needsUpdate = true;
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 bg-slate-950/92 border border-slate-700 rounded-xl p-1.5 text-[11px] font-mono">
          {CUAS_STEPS.map((lbl, idx) => (
            <button
              key={lbl}
              type="button"
              onClick={() => { setChainStep(idx); if (idx < 3) setCommanderApproved(false); }}
              className={`px-2 py-1 rounded cursor-pointer ${
                (idx === 4 && commanderApproved) || (chainStep === idx && !commanderApproved)
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {idx + 1}. {lbl}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => { setChainStep(4); setCommanderApproved(true); }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
            commanderApproved
              ? 'bg-red-600 text-white border-red-400'
              : 'bg-amber-600 hover:bg-amber-500 text-white border-amber-400'
          }`}
        >
          {commanderApproved ? 'Chỉ huy đã xác nhận: Đã vô hiệu hóa!' : 'Quyết định (Chỉ huy bấm xác nhận)'}
        </button>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 29 - CẢM BIẾN GIÁM SÁT PHỔ VÔ TUYẾN (RF SENSOR)
 * ========================================================================== */
const Slide29Scene: React.FC<SlideSceneProps> = (props) => {
  const [decodeOpen, setDecodeOpen] = useState(true);
  const [rfSilent, setRfSilent] = useState(false);
  const [urbanNoise, setUrbanNoise] = useState(false);

  const rfStateRef = useRef({ rfSilent: false, urbanNoise: false });
  rfStateRef.current = { rfSilent, urbanNoise };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 7.8, 12.5], targetPos: [0, 1.2, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        // Pilot + TX outside perimeter
        const pilot = makePerson({ scale: 0.72, uniform: 'amber' });
        pilot.position.set(7.5, 0, 7.6);
        pilot.add(createCSS2DLabel('Người điều khiển (Giao điểm TDOA/DF)', 'red', [0, 1.8, 0], props.isLightTheme));
        scene.add(pilot);

        const tx = makeControllerTX(0.8);
        tx.position.set(7.5, 0.9, 7.3);
        scene.add(tx);

        // Unfamiliar UAV
        const uav = makeQuadcopter({ scale: 0.9, accentColor: HUD_COLORS.amber });
        uav.position.set(4.5, 3.6, 5.2);
        const uavLbl = createCSS2DLabel('UAV phát sóng RF', 'amber', [0, 0.75, 0], props.isLightTheme);
        uav.add(uavLbl);
        scene.add(uav);

        // Cyan uplink between pilot & UAV
        const c2Line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(7.5, 1.0, 7.3), uav.position.clone()]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.cyan })
        );
        scene.add(c2Line);

        // Green DF rays from 3 RF stations to UAV and Pilot
        const rfPosList = [
          new THREE.Vector3(-5.2, 1.1, 3.0),
          new THREE.Vector3(5.2, 1.1, -3.8),
          new THREE.Vector3(0, 4.5, -2.5),
        ];
        const dfLines: THREE.Line[] = [];
        rfPosList.forEach((rp) => {
          const l1 = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([rp, uav.position.clone()]),
            new THREE.LineBasicMaterial({ color: HUD_COLORS.green, transparent: true, opacity: 0.85 })
          );
          const l2 = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([rp, new THREE.Vector3(7.5, 0.9, 7.3)]),
            new THREE.LineBasicMaterial({ color: HUD_COLORS.green, transparent: true, opacity: 0.55 })
          );
          scene.add(l1, l2);
          dfLines.push(l1, l2);
        });

        // TDOA wave rings around stations
        const tdoaRings = rfPosList.map((rp) => {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(2.2, 0.04, 8, 32),
            new THREE.MeshBasicMaterial({ color: HUD_COLORS.green, transparent: true, opacity: 0.45 })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.copy(rp);
          scene.add(ring);
          return ring;
        });

        // Red cross markers on intersection
        const uavCross = new THREE.Mesh(
          new THREE.TorusGeometry(0.45, 0.04, 8, 16),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red })
        );
        uavCross.position.copy(uav.position);
        scene.add(uavCross);

        // Urban extra high-rise buildings + multipath bounce lines
        const urbanGroup = new THREE.Group();
        [
          [-3.2, 8.2, 2.2, 4.2, 2.0],
          [5.8, 4.2, 2.0, 3.8, 2.0],
          [1.0, 8.8, 2.4, 3.5, 2.0],
        ].forEach(([x, z, w, h, d]) => {
          const b = makeBuilding({ width: w, height: h, depth: d, color: 0x334155 });
          b.position.set(x, 0, z);
          urbanGroup.add(b);
        });
        const multipathLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(7.5, 1.0, 7.3),
            new THREE.Vector3(5.8, 2.5, 4.2),
            new THREE.Vector3(1.0, 2.1, 8.8),
            new THREE.Vector3(-5.2, 1.1, 3.0),
          ]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.red })
        );
        urbanGroup.add(multipathLine);
        urbanGroup.visible = false;
        scene.add(urbanGroup);

        return {
          onStepChange: (s) => {
            if (s === 0) { setRfSilent(false); setUrbanNoise(false); }
            if (s === 1) { setRfSilent(true); }
            if (s === 2) { setRfSilent(false); setUrbanNoise(true); }
          },
          onFrame: (elapsed, delta) => {
            animateQuadRotors(uav, delta, 20);
            const { rfSilent: silent, urbanNoise: urban } = rfStateRef.current;

            c2Line.visible = !silent;
            dfLines.forEach((l) => {
              l.visible = !silent;
              (l.material as THREE.LineBasicMaterial).opacity = urban ? 0.35 : 0.85;
            });
            tdoaRings.forEach((r, i) => {
              r.visible = !silent;
              const sc = 0.6 + ((elapsed * 0.9 + i * 0.3) % 1.8);
              r.scale.setScalar(sc);
            });
            uavCross.visible = !silent;
            urbanGroup.visible = urban;

            if (silent) {
              uavLbl.element.textContent = 'KHÔNG PHÁT HIỆN BẰNG RF (Điểm mù!)';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--red';
            } else if (urban) {
              uavLbl.element.textContent = 'Đô thị: Suy hao & Đa đường (Multipath)';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--amber';
            } else {
              uavLbl.element.textContent = 'Đã định vị giao điểm UAV & Người ĐK';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--green';
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setDecodeOpen((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            decodeOpen ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Giải mã giao thức
        </button>
        <button
          type="button"
          onClick={() => setRfSilent((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            rfSilent ? 'bg-red-600 text-white border-red-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Drone tắt sóng / Cáp quang
        </button>
        <button
          type="button"
          onClick={() => setUrbanNoise((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            urbanNoise ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Môi trường đô thị (Multipath)
        </button>
      </div>

      {decodeOpen && !rfSilent && (
        <div className="absolute bottom-3 right-3 bg-slate-950/94 border border-emerald-500/45 rounded-xl p-2.5 text-[11px] font-mono w-64 space-y-0.5 text-slate-200">
          <div className="flex justify-between items-center">
            <span className="text-emerald-300 font-bold">RF PASSIVE SENSOR</span>
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">DỮ LIỆU GIẢ LẬP</span>
          </div>
          <div>Giao thức: <span className="text-cyan-300">OcuSync / Remote ID</span></div>
          <div>Model: <span className="text-cyan-300">Flycam dân dụng 2.4/5.8 GHz</span></div>
          <div>Serial: <span className="text-cyan-300">SIM-RF-8821</span></div>
          <div>Định vị TDOA/DF: <span className="text-emerald-300">Đã khóa tọa độ UAV + Pilot</span></div>
        </div>
      )}
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 30 - RADAR TẦM THẤP CHUYÊN DỤNG (AESA) VÀ VI DOPPLER
 * ========================================================================== */
const Slide30Scene: React.FC<SlideSceneProps> = (props) => {
  const specCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shadowMask, setShadowMask] = useState(false);
  const [activeEmitter, setActiveEmitter] = useState(false);
  const [targetType, setTargetType] = useState<'both' | 'bird' | 'uav'>('both');

  const radarRef = useRef({ shadowMask: false, activeEmitter: false, targetType: 'both' });
  radarRef.current = { shadowMask, activeEmitter, targetType };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 7.2, 12.2], targetPos: [0, 1.5, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        // Bird silhouette (flapping slow wings)
        const bird = new THREE.Group();
        bird.position.set(-4.5, 3.8, 3.2);
        const birdBody = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.14, 0.55), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        const bWingL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.02, 0.22), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        bWingL.position.x = -0.35;
        const bWingR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.02, 0.22), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        bWingR.position.x = 0.35;
        bird.add(birdBody, bWingL, bWingR);
        bird.add(createCSS2DLabel('CHIM (Phổ hẹp, nhịp vỗ chậm)', 'green', [0, 0.5, 0], props.isLightTheme));
        scene.add(bird);

        // Intruder UAV
        const uav = makeQuadcopter({ scale: 0.9, accentColor: HUD_COLORS.amber });
        uav.position.set(4.5, 3.4, 3.5);
        const uavLbl = createCSS2DLabel('UAV (Vi Doppler nhiều vạch dày)', 'amber', [0, 0.72, 0], props.isLightTheme);
        uav.add(uavLbl);
        scene.add(uav);

        // Radar scanning cone
        const radarCone = new THREE.Mesh(
          new THREE.ConeGeometry(2.8, 9.5, 18, 1, true),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.green, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
        );
        radarCone.rotation.x = -Math.PI / 2;
        radarCone.position.set(-1.5, 4.1, 3.2);
        scene.add(radarCone);

        // Shadow cone behind opposite tall building
        const shadowCone = new THREE.Mesh(
          new THREE.ConeGeometry(2.6, 6.2, 16),
          new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.65 })
        );
        shadowCone.rotation.x = -Math.PI / 2;
        shadowCone.position.set(2.2, 1.6, 13.5);
        shadowCone.visible = false;
        shadowCone.add(createCSS2DLabel('Vùng bóng che khuất radar!', 'red', [0, 1.4, 0], props.isLightTheme));
        scene.add(shadowCone);

        // Red emitter exposure ring around radar
        const emitterRing = new THREE.Mesh(
          new THREE.TorusGeometry(2.2, 0.06, 8, 28),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, transparent: true, opacity: 0.85 })
        );
        emitterRing.rotation.x = Math.PI / 2;
        emitterRing.position.set(-1.5, 4.2, -1.6);
        emitterRing.visible = false;
        emitterRing.add(createCSS2DLabel('Nguồn phát chủ động -> Dễ bị trinh sát điện tử phát hiện!', 'red', [0, 0.6, 0], props.isLightTheme));
        scene.add(emitterRing);

        return {
          onStepChange: (s) => {
            if (s === 0) setTargetType('both');
            if (s === 1) setShadowMask(true);
            if (s === 2) setActiveEmitter(true);
          },
          onFrame: (elapsed, delta) => {
            animateQuadRotors(uav, delta, 24);
            const flap = Math.sin(elapsed * 7) * 0.45;
            bWingL.rotation.z = flap;
            bWingR.rotation.z = -flap;

            const { shadowMask: mask, activeEmitter: emit } = radarRef.current;
            shadowCone.visible = mask;
            emitterRing.visible = emit;
            if (emit) {
              emitterRing.scale.setScalar(0.8 + ((elapsed * 1.4) % 1.8));
            }

            if (mask) {
              uav.position.lerp(new THREE.Vector3(2.2, 1.2, 13.2), delta * 3);
              uavLbl.element.textContent = 'Bay thấp sau tòa nhà -> Mất tín hiệu radar!';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--red';
            } else {
              uav.position.lerp(new THREE.Vector3(4.2, 3.4, 3.5), delta * 3);
              uavLbl.element.textContent = 'UAV (Micro-Doppler từ cánh quạt)';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--amber';
            }

            const turret = site.radar.userData.turret as THREE.Group | undefined;
            if (turret) turret.rotation.y = Math.sin(elapsed * 1.2) * 0.6;
            radarCone.rotation.z = Math.sin(elapsed * 1.2) * 0.5;

            // Draw qualitative Micro-Doppler spectrum canvas
            const cvs = specCanvasRef.current;
            if (cvs) {
              const ctx = cvs.getContext('2d');
              if (ctx) {
                ctx.clearRect(0, 0, cvs.width, cvs.height);
                // Bird spectrum (left half - narrow single pulse)
                ctx.fillStyle = '#22C55E';
                const birdH = 18 + Math.abs(Math.sin(elapsed * 6)) * 18;
                ctx.fillRect(36, cvs.height - birdH - 12, 12, birdH);

                // UAV Micro-Doppler (right half - dense rotor harmonic lines)
                if (!mask) {
                  ctx.fillStyle = '#F59E0B';
                  for (let k = -4; k <= 4; k++) {
                    const h = 44 - Math.abs(k) * 7 + Math.sin(elapsed * 20 + k) * 4;
                    ctx.fillRect(160 + k * 7, cvs.height - h - 12, 4, h);
                  }
                }
              }
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setShadowMask((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            shadowMask ? 'bg-red-600 text-white border-red-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          {shadowMask ? 'Đang che khuất sau nhà cao tầng' : 'Che khuất (Bóng radar)'}
        </button>
        <button
          type="button"
          onClick={() => setActiveEmitter((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            activeEmitter ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Radar là nguồn phát chủ động
        </button>
      </div>

      <div className="absolute bottom-3 right-3 bg-slate-950/92 border border-emerald-500/40 rounded-xl p-2.5 w-64">
        <div className="text-[11px] font-mono text-emerald-300 mb-1">Phổ Vi Doppler (Định tính)</div>
        <canvas ref={specCanvasRef} width={230} height={74} className="w-full h-[74px] bg-slate-900 rounded" />
        <div className="flex justify-between text-[10px] text-slate-300 mt-1">
          <span className="text-emerald-300">CHIM: Phổ hẹp</span>
          <span className="text-amber-300">UAV: Vạch dày (cánh quạt)</span>
        </div>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 31 - CAMERA QUANG ĐIỆN TỬ / HỒNG NGOẠI (EO/IR)
 * ========================================================================== */
const Slide31Scene: React.FC<SlideSceneProps> = (props) => {
  const [irMode, setIrMode] = useState(false);
  const [cued, setCued] = useState(true);
  const [fogOn, setFogOn] = useState(false);

  const eoRef = useRef({ irMode: false, cued: true, fogOn: false });
  eoRef.current = { irMode, cued, fogOn };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 7.2, 12.2], targetPos: [0, 2.0, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        const uav = makeQuadcopter({ scale: 0.95, accentColor: HUD_COLORS.amber });
        uav.position.set(4.0, 4.4, 4.2);
        const lockLbl = createCSS2DLabel('Mục tiêu UAV (Khóa bám quang học)', 'amber', [0, 0.78, 0], props.isLightTheme);
        uav.add(lockLbl);
        scene.add(uav);

        // Narrow FOV beam cone from rooftop EO/IR turret
        const turretPos = new THREE.Vector3(1.5, 3.9, -1.2);
        const fovRay = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([turretPos, uav.position.clone()]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.green })
        );
        scene.add(fovRay);

        const lockBox = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.65, 1.1),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, wireframe: true })
        );
        uav.add(lockBox);

        return {
          onStepChange: (s) => {
            setCued(s >= 1);
            if (s === 2) setIrMode(true);
          },
          onFrame: (elapsed, delta) => {
            animateQuadRotors(uav, delta, 20);
            uav.position.x = 3.8 + Math.sin(elapsed * 0.8) * 1.4;
            uav.position.y = 4.2 + Math.cos(elapsed * 1.1) * 0.35;

            const { cued: isCued, fogOn: fog } = eoRef.current;
            lockBox.visible = isCued && !fog;

            const head = site.eoir.userData.head as THREE.Group | undefined;
            if (isCued) {
              if (head) head.lookAt(uav.position);
              const arr = fovRay.geometry.attributes.position as THREE.BufferAttribute;
              arr.setXYZ(1, uav.position.x, uav.position.y, uav.position.z);
              arr.needsUpdate = true;
              (fovRay.material as THREE.LineBasicMaterial).color.setHex(HUD_COLORS.green);
              lockLbl.element.textContent = fog ? 'Sương mù -> Giảm tầm nhìn EO/IR!' : 'Đã Slew-to-Cue & Khóa bám mục tiêu!';
            } else {
              const sweepX = Math.sin(elapsed * 2.2) * 6;
              const arr = fovRay.geometry.attributes.position as THREE.BufferAttribute;
              arr.setXYZ(1, sweepX, 4.4, 5.0);
              arr.needsUpdate = true;
              if (head) head.lookAt(sweepX, 4.4, 5.0);
              (fovRay.material as THREE.LineBasicMaterial).color.setHex(HUD_COLORS.amber);
              lockLbl.element.textContent = 'FOV hẹp tự quét bầu trời -> Chậm tìm thấy!';
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCued((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            cued ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-amber-600 text-white border-amber-400'
          }`}
        >
          {cued ? 'Chỉ điểm từ Radar/RF (Slew-to-Cue)' : 'Không chỉ điểm (FOV hẹp tự tìm)'}
        </button>
        <button
          type="button"
          onClick={() => setIrMode(false)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            !irMode ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Ban ngày (EO)
        </button>
        <button
          type="button"
          onClick={() => setIrMode(true)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            irMode ? 'bg-purple-600 text-white border-purple-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Ban đêm (IR Nhiệt)
        </button>
        <button
          type="button"
          onClick={() => setFogOn((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            fogOn ? 'bg-slate-600 text-white border-slate-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Sương mù / Mưa
        </button>
      </div>

      {/* EO/IR Simulated Camera PiP Viewport */}
      <div className="absolute bottom-3 right-3 w-64 rounded-xl border border-cyan-500/50 bg-slate-950/95 p-2 overflow-hidden">
        <div className="flex justify-between text-[10px] font-mono mb-1">
          <span className={irMode ? 'text-purple-300' : 'text-cyan-300'}>
            {irMode ? 'KÊNH NHIỆT IR (MWIR/LWIR)' : 'KÊNH QUANG EO (30x–60x)'}
          </span>
          <span className={cued && !fogOn ? 'text-red-400 font-bold' : 'text-amber-300'}>
            {fogOn ? 'MẤT BÁM (SƯƠNG MÙ)' : cued ? 'LOCKED [AI]' : 'SEARCHING...'}
          </span>
        </div>
        <div
          className={`relative h-28 rounded border overflow-hidden flex items-center justify-center ${
            irMode
              ? 'bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-950 border-purple-500/40'
              : 'bg-gradient-to-b from-sky-950 via-slate-900 to-slate-950 border-cyan-500/40'
          }`}
        >
          {/* UAV thermal/optical silhouette */}
          <div className={`relative transition-transform duration-300 ${cued ? 'translate-x-0' : 'translate-x-20 opacity-40'}`}>
            <div className="w-20 h-4 flex items-center justify-between">
              <span className={`w-3 h-3 rounded-full ${irMode ? 'bg-amber-400 shadow-[0_0_8px_#f59e0b]' : 'bg-slate-300'}`} />
              <span className={`w-8 h-3 rounded ${irMode ? 'bg-red-500 shadow-[0_0_10px_#ef4444]' : 'bg-slate-400'}`} />
              <span className={`w-3 h-3 rounded-full ${irMode ? 'bg-amber-400 shadow-[0_0_8px_#f59e0b]' : 'bg-slate-300'}`} />
            </div>
            {cued && !fogOn && (
              <div className="absolute -inset-3 border-2 border-red-500 rounded pointer-events-none" />
            )}
          </div>
          {fogOn && (
            <div className="absolute inset-0 bg-slate-300/65 flex items-center justify-center text-xs font-bold text-slate-900">
              Sương mù / Khói bụi che khuất
            </div>
          )}
        </div>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 32 - CẢM BIẾN ÂM HỌC (ACOUSTIC SENSOR)
 * ========================================================================== */
const Slide32Scene: React.FC<SlideSceneProps> = (props) => {
  const [noisyEnv, setNoisyEnv] = useState(false);
  const noisyRef = useRef(false);
  noisyRef.current = noisyEnv;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 6.8, 11.2], targetPos: [2.5, 1.0, 2.0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        // Intruder UAV hidden behind opposite house wall (NLOS)
        const uav = makeQuadcopter({ scale: 0.9, accentColor: HUD_COLORS.amber });
        uav.position.set(4.5, 1.8, 8.8);
        uav.add(createCSS2DLabel('UAV khuất sau tường (EO/IR không thấy, Âm học bắt được!)', 'green', [0, 0.78, 0], props.isLightTheme));
        scene.add(uav);

        // Acoustic concentric sound waves from UAV
        const soundRings: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const r = new THREE.Mesh(
            new THREE.TorusGeometry(1.2, 0.035, 8, 28),
            new THREE.MeshBasicMaterial({ color: HUD_COLORS.green, transparent: true, opacity: 0.7 })
          );
          r.rotation.x = Math.PI / 2;
          r.position.copy(uav.position);
          scene.add(r);
          soundRings.push(r);
        }

        // Red false-alarm noise rings at construction/road area
        const noiseRings: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const nr = new THREE.Mesh(
            new THREE.TorusGeometry(1.4, 0.045, 8, 28),
            new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, transparent: true, opacity: 0.7 })
          );
          nr.rotation.x = Math.PI / 2;
          nr.position.set(-2.5 + i * 2.4, 0.3, 6.2);
          nr.visible = false;
          scene.add(nr);
          noiseRings.push(nr);
        }

        // 50-300 m scale marker on floor
        const rangeDisc = new THREE.Mesh(
          new THREE.RingGeometry(4.4, 4.55, 36),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.cyan, side: THREE.DoubleSide })
        );
        rangeDisc.rotation.x = -Math.PI / 2;
        rangeDisc.position.set(4.8, 0.06, 2.8);
        rangeDisc.add(createCSS2DLabel('Tầm hiệu quả: 50–300 m', 'cyan', [0, 0.2, 4.4], props.isLightTheme));
        scene.add(rangeDisc);

        return {
          onStepChange: (s) => setNoisyEnv(s >= 1),
          onFrame: (elapsed, delta) => {
            animateQuadRotors(uav, delta, 20);
            const noisy = noisyRef.current;

            soundRings.forEach((r, idx) => {
              const s = 0.5 + ((elapsed * 1.1 + idx * 0.6) % 2.4);
              r.scale.setScalar(s);
              (r.material as THREE.MeshBasicMaterial).color.setHex(noisy ? HUD_COLORS.amber : HUD_COLORS.green);
            });

            noiseRings.forEach((nr, idx) => {
              nr.visible = noisy;
              nr.scale.setScalar(0.6 + ((elapsed * 1.8 + idx * 0.4) % 1.6));
            });
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex gap-2">
        <button
          type="button"
          onClick={() => setNoisyEnv(false)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            !noisyEnv ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Đường phố yên tĩnh (NLOS rõ)
        </button>
        <button
          type="button"
          onClick={() => setNoisyEnv(true)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            noisyEnv ? 'bg-red-600 text-white border-red-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Công trường ồn ào (Dễ báo giả)
        </button>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 33 - SO SÁNH 4 CẢM BIẾN VÀ THỬ THÁCH ĐIỂM MÙ
 * ========================================================================== */
interface UavTestScenario {
  id: string;
  label: string;
  rf: { ok: boolean; reason: string };
  radar: { ok: boolean; reason: string };
  eoir: { ok: boolean; reason: string };
  acoustic: { ok: boolean; reason: string };
}

const SENSOR_MATRIX: UavTestScenario[] = [
  {
    id: 'flycam',
    label: '(a) Flycam thương mại dùng sóng RF',
    rf: { ok: true, reason: 'Bắt sóng 2.4/5.8 GHz, giải mã vị trí UAV & người lái (3–>10 km)' },
    radar: { ok: true, reason: 'Phát hiện vi Doppler cánh quạt rõ nét' },
    eoir: { ok: true, reason: 'Nhận dạng hình dáng/nhiệt sau khi được chỉ điểm' },
    acoustic: { ok: true, reason: 'Nghe được BPF trong tầm 50–300 m' },
  },
  {
    id: 'fpv',
    label: '(b) FPV analog tự lắp',
    rf: { ok: true, reason: 'Bắt & định hướng DF/TDOA sóng 5.8 GHz / 915 MHz (không có Remote ID)' },
    radar: { ok: true, reason: 'Phát hiện vi Doppler tốc độ cao' },
    eoir: { ok: true, reason: 'Khó bám tay do nhanh, cần Radar/RF chỉ điểm' },
    acoustic: { ok: true, reason: 'Tiếng rít motor rõ trong cự ly ngắn 50–300 m' },
  },
  {
    id: 'auton',
    label: '(c) Drone tự hành tắt sóng bay Waypoint',
    rf: { ok: false, reason: 'MÙ: Không phát xạ sóng điều khiển/video' },
    radar: { ok: true, reason: 'Phát hiện tốt mọi vật thể bay kể cả tắt sóng' },
    eoir: { ok: true, reason: 'Xác nhận thị giác/nhiệt khi được radar chỉ điểm' },
    acoustic: { ok: true, reason: 'Nghe được tiếng cánh quạt dù tắt sóng RF (50–300 m)' },
  },
  {
    id: 'fiber',
    label: '(d) Drone cáp quang (Fiber)',
    rf: { ok: false, reason: 'MÙ: Truyền qua sợi quang, không phát sóng vô tuyến' },
    radar: { ok: true, reason: 'Phản xạ vi Doppler cánh quạt phát hiện được' },
    eoir: { ok: true, reason: 'Quan sát trực tiếp được khung thân và cuộn cáp' },
    acoustic: { ok: true, reason: 'Vẫn phát tiếng ồn cơ học khi bay (50–300 m)' },
  },
  {
    id: 'urban',
    label: '(e) Mini drone bay thấp trong đô thị ồn',
    rf: { ok: false, reason: 'MÙ/SUY GIẢM: Che chắn tòa nhà, đa đường & nhiễu Wi-Fi/BTS' },
    radar: { ok: false, reason: 'MÙ: RCS nhỏ (0,001–0,01 m²) và bị công trình che khuất' },
    eoir: { ok: false, reason: 'MÙ/HẠN CHẾ: Bị nhà che khuất đường ngắm hoặc sương mù' },
    acoustic: { ok: false, reason: 'HẠN CHẾ: Nhạy tạp âm đô thị, dễ báo giả (hoặc cần đặt chốt gần NLOS)' },
  },
];

const Slide33Scene: React.FC<SlideSceneProps> = (props) => {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const scRef = useRef(0);
  scRef.current = scenarioIdx;

  const sc = SENSOR_MATRIX[scenarioIdx];

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 7.6, 12.2], targetPos: [0, 1.4, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        const uav = makeQuadcopter({ scale: 0.95, accentColor: HUD_COLORS.amber });
        uav.position.set(2.5, 3.6, 4.2);
        scene.add(uav);

        const sensors = [
          { key: 'rf', pos: new THREE.Vector3(-5.2, 1.2, 3.0), lbl: 'RF Sensor' },
          { key: 'radar', pos: new THREE.Vector3(-1.5, 4.2, -1.6), lbl: 'Radar AESA' },
          { key: 'eoir', pos: new THREE.Vector3(1.5, 4.2, -1.2), lbl: 'EO/IR' },
          { key: 'acoustic', pos: new THREE.Vector3(4.8, 1.1, 2.8), lbl: 'Âm học' },
        ];

        const lines = sensors.map((s) => {
          const g = new THREE.BufferGeometry().setFromPoints([s.pos, uav.position.clone()]);
          const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: HUD_COLORS.green }));
          scene.add(l);
          const tag = createCSS2DLabel(s.lbl, 'green', [s.pos.x, s.pos.y + 0.7, s.pos.z], props.isLightTheme);
          scene.add(tag);
          return { key: s.key, line: l, tag, baseLabel: s.lbl };
        });

        return {
          onStepChange: (s) => setScenarioIdx(Math.min(4, Math.max(0, s))),
          onFrame: (_elapsed, delta) => {
            animateQuadRotors(uav, delta, 20);
            const cur = SENSOR_MATRIX[scRef.current];
            const statusMap: Record<string, boolean> = {
              rf: cur.rf.ok,
              radar: cur.radar.ok,
              eoir: cur.eoir.ok,
              acoustic: cur.acoustic.ok,
            };
            lines.forEach((item) => {
              const ok = statusMap[item.key];
              (item.line.material as THREE.LineBasicMaterial).color.setHex(ok ? HUD_COLORS.green : HUD_COLORS.red);
              item.tag.element.textContent = ok ? `✓ ${item.baseLabel}: BẮT ĐƯỢC` : `✕ ${item.baseLabel}: MÙ`;
              item.tag.element.className = `uav-3d-label uav-3d-label--${ok ? 'green' : 'red'}`;
            });
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1">
        {SENSOR_MATRIX.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setScenarioIdx(idx)}
            className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
              scenarioIdx === idx ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-slate-950/94 border border-slate-700 rounded-xl p-2.5 text-[11px] grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <div className={sc.rf.ok ? 'text-emerald-300' : 'text-red-300'}>
          <strong>{sc.rf.ok ? '✓' : '✕'} RF Sensor:</strong> {sc.rf.reason}
        </div>
        <div className={sc.radar.ok ? 'text-emerald-300' : 'text-red-300'}>
          <strong>{sc.radar.ok ? '✓' : '✕'} Radar AESA:</strong> {sc.radar.reason}
        </div>
        <div className={sc.eoir.ok ? 'text-emerald-300' : 'text-red-300'}>
          <strong>{sc.eoir.ok ? '✓' : '✕'} Camera EO/IR:</strong> {sc.eoir.reason}
        </div>
        <div className={sc.acoustic.ok ? 'text-emerald-300' : 'text-red-300'}>
          <strong>{sc.acoustic.ok ? '✓' : '✕'} Âm học:</strong> {sc.acoustic.reason}
        </div>
        <div className="sm:col-span-2 text-cyan-300 font-bold border-t border-slate-800 pt-1">
          Kết luận: Kết hợp RF + Radar + EO/IR + Âm học (hợp nhất đa cảm biến) mới phủ kín các điểm mù!
        </div>
      </div>
    </SlideCanvas3D>
  );
};

export const SLIDES_PART_5: SlideDefinition[] = [
  {
    id: 26,
    chapter: 'Chương 2',
    section: '2.1 Nguy cơ ANTT',
    title: 'NGUY CƠ GÂY MẤT AN NINH, AN TOÀN TỪ UAV (5 NHÓM)',
    bullets: [
      '(1) Uy hiếp mục tiêu trọng yếu & VIP: FPV 100–160 km/h mang IED/chất cháy; drone nông nghiệp 20–50 kg phát tán CBRN; tấn công bầy đàn.',
      '(2) Gián điệp: zoom quang 30x–50x + hồng ngoại FLIR quan sát bố phòng; trinh sát vô tuyến bằng SDR (Rogue AP, IMSI Catcher, TEMPEST).',
      '(3) Vận chuyển hàng cấm vào trại giam; buôn lậu xuyên biên giới bay GPS tự hành.',
      '(4) Hàng không dân dụng (va chạm >250 km/h, dừng chuyến bay) & (5) Hạ tầng 500kV, bồn khí, rơi tự do 1–5 kg từ 50–100 m.',
    ],
    remember: 'Chỉ cần một drone nhỏ xuất hiện trong tĩnh không sân bay cũng đủ buộc tạm dừng toàn bộ hoạt động cất hạ cánh.',
    notes: 'Bấm lần lượt 5 nhóm nguy cơ; nhấn mạnh tính chất phi truyền thống, giá rẻ nhưng gây thiệt hại lớn của UAV.',
    promptQuestion: 'Tại sao một chiếc FPV dân dụng giá rẻ lại trở thành mối uy hiếp đặc biệt nguy hiểm đối với đoàn xe nghi lễ và mục tiêu cảnh vệ?',
    stepsCount: 5,
    stepLabels: ['Mục tiêu & VIP', 'Gián điệp', 'Hàng cấm', 'Hàng không', 'Hạ tầng đô thị'],
    Scene: Slide26Scene,
  },
  {
    id: 27,
    chapter: 'Chương 2',
    section: '2.1 Vụ việc tiêu biểu',
    title: 'CÁC VỤ VIỆC XÂM NHẬP UAV TIÊU BIỂU',
    bullets: [
      'Chính trị: Venezuela 2018 (2 drone gắn C-4 nổ gần khán đài, 7 binh sĩ bị thương); Iraq 2021 (3 drone vũ trang tấn công nơi ở Thủ tướng).',
      'Năng lượng: Aramco Saudi Arabia 2019 (tê liệt ~50% sản lượng dầu thô nước này, ~5% nguồn cung toàn cầu).',
      'Sân bay thế giới: Gatwick 12/2018 (tê liệt >33 giờ, >1.000 chuyến bay, 140.000 hành khách); Changi 2019 (2 lần gián đoạn).',
      'Việt Nam: xâm nhập phễu bay Tân Sơn Nhất; áp chế flycam cách đầu đường băng Nội Bài, Cát Bi 4–5 km; Đà Nẵng thử nghiệm trạm cố định.',
    ],
    remember: 'Bài học từ thực tiễn quốc tế và trong nước cho thấy phòng chống UAV là yêu cầu cấp bách ngay từ thời bình.',
    notes: 'Xoay quả địa cầu bấm các điểm ghim sự kiện, rồi bấm "Việt Nam (4 sân bay)" để liên hệ thực tiễn.',
    promptQuestion: 'Sự cố sân bay Gatwick (Anh) kéo dài hơn 33 giờ cho thấy khó khăn gì khi đối phó với UAV xuất hiện chớp nhoáng quanh sân bay?',
    stepsCount: 1,
    Scene: Slide27Scene,
  },
  {
    id: 28,
    chapter: 'Chương 2',
    section: '2.2 Tổng quan C-UAS',
    title: 'TỔNG QUAN HỆ THỐNG CHỐNG UAV (C-UAS)',
    bullets: [
      'C-UAS (Counter-Unmanned Aircraft Systems): chuỗi khép kín Phát hiện → Định vị/Bám bắt → Nhận dạng → Vô hiệu hóa.',
      'Phát hiện, định vị và bám bắt là mắt xích quyết định.',
      '4 cảm biến trụ cột: RF Sensor, Radar mảng pha tầm thấp, Camera EO/IR, Cảm biến âm học.',
      'Vô hiệu hóa gồm 2 nhóm: Chế áp mềm (Soft-kill) và Chế áp cứng (Hard-kill), luôn đặt dưới bước Quyết định của người chỉ huy.',
    ],
    remember: 'Không tự động bắn/chế áp bừa bãi — khâu "Quyết định" của người chỉ huy có thẩm quyền là mắt xích bắt buộc.',
    notes: 'Đi từng bước trên mô hình Mục tiêu bảo vệ chung (makeProtectedSite), dừng lại ở bước 4 chờ người học/giảng viên bấm nút Quyết định.',
    promptQuestion: 'Vì sao trong chuỗi tác chiến C-UAS luôn phải có bước "Quyết định" của con người trước khi vô hiệu hóa mục tiêu?',
    stepsCount: 4,
    stepLabels: ['Vòng bảo vệ', 'UAV lạ tiếp cận', '4 cảm biến sáng', 'Chờ Chỉ huy quyết định'],
    Scene: Slide28Scene,
  },
  {
    id: 29,
    chapter: 'Chương 2',
    section: '2.3 Cảm biến RF',
    title: 'CẢM BIẾN GIÁM SÁT PHỔ VÔ TUYẾN (RF SENSOR)',
    bullets: [
      'Nguyên lý THỤ ĐỘNG: quét phổ 433 MHz, 868/915 MHz, 1.2/2.4/5.2/5.8 GHz phân tích Uplink, Downlink và Telemetry.',
      'Định vị: giải mã giao thức (OcuSync, Lightbridge, Skylink, Remote ID) hoặc dùng DF + TDOA giữa tối thiểu 3 trạm thu tìm giao điểm UAV và người điều khiển.',
      'Ưu: không phát xạ nên không lộ vị trí, tầm 3 đến >10 km nơi thoáng, định danh model và tìm ra vị trí người lái.',
      'Nhược: mù trước UAV tự hành tắt sóng và drone cáp quang; suy giảm ở đô thị do đa đường (multipath) và nhiễu Wi-Fi/BTS.',
    ],
    remember: 'Ưu thế độc nhất của RF Sensor là định vị được cả người điều khiển từ xa và không tự làm lộ vị trí trạm thu.',
    notes: 'Thử bấm "Drone tắt sóng / Cáp quang" và "Môi trường đô thị" để minh họa rõ hai điểm mù của cảm biến RF.',
    promptQuestion: 'Trong công tác truy bắt đối tượng điều khiển UAV trái phép, tại sao cần tối thiểu 3 trạm thu RF đặt phân tán?',
    stepsCount: 3,
    stepLabels: ['Định vị TDOA/DF', 'Điểm mù tắt sóng/Fiber', 'Nhiễu đa đường đô thị'],
    Scene: Slide29Scene,
  },
  {
    id: 30,
    chapter: 'Chương 2',
    section: '2.3 Radar AESA & Vi Doppler',
    title: 'RADAR TẦM THẤP CHUYÊN DỤNG (AESA) VÀ VI DOPPLER',
    bullets: [
      'Phát xạ chủ động ở dải cao (băng C, X, Ku, Ka) với mảng pha quét điện tử AESA, đo cự ly, phương vị, góc tà và vận tốc.',
      'Dấu hiệu Vi Doppler (Micro-Doppler) từ chuyển động quay hàng nghìn RPM của cánh quạt giúp phân biệt UAV với chim hay lá bay.',
      'Ưu: phát hiện mọi loại UAV kể cả tự hành tắt sóng, cáp quang, FPV tự lắp; tọa độ 3D chính xác dưới 1 m, hoạt động 24/7.',
      'Nhược: RCS nhỏ (0,001–0,01 m²) nên mini drone bắt ở 1,5–3 km; bị che khuất sau công trình; là nguồn phát chủ động dễ lộ vị trí.',
    ],
    remember: 'Radar AESA bắt được cả drone tắt sóng và cáp quang nhờ sóng phản xạ cơ học từ khung và cánh quạt quay.',
    notes: 'So sánh phổ Vi Doppler giữa Chim và UAV, sau đó thử nút "Che khuất" và "Radar là nguồn phát chủ động".',
    promptQuestion: 'Nếu một UAV bay sát mái nhà hoặc núp sau dãy nhà cao tầng so với vị trí đặt radar, hiện tượng gì sẽ xảy ra?',
    stepsCount: 3,
    stepLabels: ['Vi Doppler Chim vs UAV', 'Vùng bóng che khuất', 'Lộ nguồn phát chủ động'],
    Scene: Slide30Scene,
  },
  {
    id: 31,
    chapter: 'Chương 2',
    section: '2.3 Camera EO/IR',
    title: 'CAMERA QUANG ĐIỆN TỬ / HỒNG NGOẠI (EO/IR)',
    bullets: [
      'Cụm quang ban ngày (zoom 30x–60x) kết hợp hồng ngoại sóng nhiệt (IR/MWIR/LWIR) trên gimbal ổn định 2–3 trục.',
      'Nhận tọa độ chỉ điểm (Cueing / Slew-to-Cue) từ Radar hoặc RF Sensor để quay thẳng về hướng mục tiêu, kết hợp AI khóa bám.',
      'Ưu: xác nhận thị giác trực tiếp (phân biệt drone vô hại hay mang vật liệu nổ, ghi hình chứng cứ); thụ động; cung cấp góc ngắm cho Laser/Hard-kill.',
      'Nhược: góc nhìn FOV hẹp khi zoom xa nên khó tự tìm nếu thiếu chỉ điểm; phụ thuộc thời tiết (sương mù, mưa, khói bụi, ngược nắng).',
    ],
    remember: 'EO/IR là "con mắt xác thực cuối cùng" để tránh bắn nhầm chim, bóng bay hoặc drone dân sự hợp pháp.',
    notes: 'So sánh chế độ có và không có Slew-to-Cue, chuyển đổi kênh EO ngày và IR nhiệt ban đêm, bật thử Sương mù.',
    promptQuestion: 'Tại sao không nên dùng riêng lẻ một camera EO/IR zoom xa để tự quét bảo vệ toàn bộ bầu trời mục tiêu?',
    stepsCount: 3,
    stepLabels: ['Không chỉ điểm (FOV hẹp)', 'Slew-to-Cue khóa bám', 'Kênh nhiệt IR ban đêm'],
    Scene: Slide31Scene,
  },
  {
    id: 32,
    chapter: 'Chương 2',
    section: '2.3 Cảm biến âm học',
    title: 'CẢM BIẾN ÂM HỌC (ACOUSTIC SENSOR)',
    bullets: [
      'Mảng micro đa hướng kết hợp DSP phân tích dải âm 20 Hz–20 kHz và cận siêu âm.',
      'Nhận diện tiếng vo ve có tần số cơ bản BPF (Blade Passing Frequency) đối chiếu với thư viện mẫu âm thanh (Audio Fingerprinting).',
      'Ưu: thụ động, rẻ, gọn; không phụ thuộc đường ngắm thẳng (NLOS) nên bắt được drone khuất sau tường/tán cây và tắt sóng RF.',
      'Nhược: tầm ngắn hiệu quả khoảng 50–300 m; nhạy tạp âm môi trường (còi xe, gió, công trường) dễ báo giả hoặc "điếc".',
    ],
    remember: 'Cảm biến âm học phát huy tốt ở cự ly gần (50–300 m) tại các góc khuất sau tường nơi camera EO/IR và radar bị che tầm nhìn.',
    notes: 'Chuyển giữa "Đường phố yên tĩnh" và "Công trường ồn ào" để học viên thấy tác động của tạp âm lên khả năng nhận diện.',
    promptQuestion: 'Tại khu vực đô thị có mật độ giao thông và công trường lớn, cảm biến âm học nên đóng vai trò chính hay bổ trợ?',
    stepsCount: 2,
    stepLabels: ['NLOS sau tường (yên tĩnh)', 'Nhiễu ồn công trường'],
    Scene: Slide32Scene,
  },
  {
    id: 33,
    chapter: 'Chương 2',
    section: '2.3 Hợp nhất cảm biến',
    title: 'SO SÁNH 4 CẢM BIẾN VÀ THỬ THÁCH ĐIỂM MÙ',
    bullets: [
      'RF Sensor: thụ động, 3–>10 km, định vị cả người lái; mù trước drone tự hành tắt sóng, cáp quang, đô thị nhiễu.',
      'Radar AESA: chủ động 24/7, bắt mọi loại UAV; mù/hạn chế khi RCS nhỏ (1,5–3 km), che khuất, lộ nguồn phát.',
      'EO/IR: thụ động, xác nhận thị giác; mù khi sương mù/mưa và FOV hẹp thiếu chỉ điểm.',
      'Âm học: thụ động, NLOS sau tường; giới hạn 50–300 m, nhạy tạp âm.',
    ],
    remember: 'Không có cảm biến vạn năng — phải hợp nhất đa lớp (RF + Radar + EO/IR + Âm học) để triệt tiêu điểm mù.',
    notes: 'Chọn lần lượt 5 loại UAV (a–e) để học viên trực tiếp kiểm tra cảm biến nào bắt được (tia xanh) và cảm biến nào mù (dấu X đỏ).',
    promptQuestion: 'Đối với drone cáp quang bay vào khu vực bảo vệ trong điều kiện trời quang đãng, những lớp cảm biến nào vẫn phát hiện được nó?',
    stepsCount: 5,
    stepLabels: ['Flycam RF', 'FPV analog', 'Tự hành tắt sóng', 'Cáp quang', 'Mini đô thị'],
    Scene: Slide33Scene,
  },
];
