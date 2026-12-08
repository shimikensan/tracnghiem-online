import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { SlideDefinition, SlideSceneProps } from '../types/slides';
import { SlideCanvas3D } from '../components/lecture/SlideCanvas3D';
import { createCSS2DLabel, HUD_COLORS } from '../utils/threeHelpers';
import {
  makeQuadcopter,
  animateQuadRotors,
  makeFixedWing,
  makeHelicopter,
  makeCoaxial,
  makeVTOL,
  makeOrnithopter,
  makeControllerTX,
  makeFPVGoggles,
  QuadParts,
} from '../models';

/* ============================================================================
 * SLIDE 7 - PHÂN LOẠI THEO HÌNH DÁNG KHÍ ĐỘNG HỌC
 * ========================================================================== */
const AERO_CONFIGS = [
  {
    id: 'multi',
    name: 'Đa cánh quạt (Multirotor)',
    pros: 'VTOL, bay treo chính xác cỡ cm, cơ động không gian hẹp',
    cons: 'Lực cản lớn, tốn năng lượng, bay 20–55 phút (điện)',
    desc: 'Quadcopter 4, Hexacopter 6, Octocopter 8, Y6/X8; điều khiển bằng vi sai tốc độ quay RPM.',
  },
  {
    id: 'heli',
    name: 'Cánh quay đơn (Trực thăng UAV)',
    pros: 'Hiệu suất treo tốt hơn đa cánh, mang tải khá cao',
    cons: 'Cơ cấu đĩa nghiêng (swashplate) phức tạp, cần cánh quạt đuôi triệt mô-men xoắn',
    desc: 'Một rotor chính + đĩa nghiêng swashplate + cánh quạt đuôi chống xoay thân.',
  },
  {
    id: 'coax',
    name: 'Rotor đồng trục (Coaxial)',
    pros: 'Gọn, không cần cánh quạt đuôi, tự triệt mô-men xoắn',
    cons: 'Trục đồng trục phức tạp, nhạy với gió ngang mạnh',
    desc: 'Hai tầng cánh quay ngược chiều nhau trên cùng một trục thẳng đứng.',
  },
  {
    id: 'fixed',
    name: 'Cánh bằng (Fixed-wing)',
    pros: 'Tốc độ 60–200+ km/h, bay hàng giờ đến hàng chục giờ',
    cons: 'Không bay treo được, cần đường băng / máy phóng / dù / lưới',
    desc: 'Tạo lực nâng nhờ chênh lệch áp suất trên/dưới biên dạng cánh (airfoil) khi tiến về trước.',
  },
  {
    id: 'vtol',
    name: 'Lai Hybrid VTOL',
    pros: 'Cất cánh thẳng đứng như multirotor + bay bằng tầm xa',
    cons: 'Tải trọng chết (mang cả 2 hệ), thuật toán chuyển tiếp phức tạp',
    desc: 'Kết hợp động cơ nâng thẳng đứng với cánh bằng; bấm nút Chuyển tiếp để xem rotor nghiêng.',
  },
  {
    id: 'orni',
    name: 'Cánh vỗ sinh học (Ornithopter)',
    pros: 'Ngụy trang tự nhiên như chim/côn trùng, bí mật cao',
    cons: 'Tải hữu ích rất hạn chế, tầm hoạt động ngắn',
    desc: 'Mô phỏng nhịp đập cánh chim/côn trùng, chuyên dùng trinh sát vi mô bí mật.',
  },
];

const Slide7Scene: React.FC<SlideSceneProps> = (props) => {
  const [idx, setIdx] = useState(0);
  const [vtolCruise, setVtolCruise] = useState(false);
  const idxRef = useRef(0);
  const vtolCruiseRef = useRef(false);
  idxRef.current = idx;
  vtolCruiseRef.current = vtolCruise;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [3.2, 2.2, 4.2], targetPos: [0, 0.7, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const models: THREE.Group[] = [
          makeQuadcopter({ scale: 1.25 }),
          makeHelicopter(1.1),
          makeCoaxial(1.15),
          makeFixedWing({ scale: 1.05 }),
          makeVTOL(1.05),
          makeOrnithopter(1.25),
        ];

        models.forEach((m, i) => {
          m.position.set(0, 0.55, 0);
          m.visible = i === 0;
          scene.add(m);
        });

        let tiltAngle = 0;
        return {
          onStepChange: (s) => {
            if (s >= 0 && s < models.length) setIdx(s);
          },
          onFrame: (elapsed, delta) => {
            models.forEach((m, i) => {
              m.visible = i === idxRef.current;
              if (!m.visible) return;
              m.rotation.y = Math.sin(elapsed * 0.45) * 0.35;

              if (i === 0) animateQuadRotors(m, delta, 20);
              if (i === 1) {
                const main = m.userData.mainRotor as THREE.Group;
                const tail = m.userData.tailRotor as THREE.Group;
                if (main) main.rotation.y += delta * 18;
                if (tail) tail.rotation.x += delta * 28;
              }
              if (i === 2) {
                const top = m.userData.topRotor as THREE.Group;
                const bot = m.userData.bottomRotor as THREE.Group;
                if (top) top.rotation.y += delta * 18;
                if (bot) bot.rotation.y -= delta * 18;
              }
              if (i === 3) {
                const prop = m.userData.propeller as THREE.Group;
                if (prop) prop.rotation.z += delta * 26;
              }
              if (i === 4) {
                const lifts = m.userData.liftRotors as THREE.Group[];
                const tilts = m.userData.tiltRotors as THREE.Group[];
                const prop = m.userData.propeller as THREE.Group;
                const targetTilt = vtolCruiseRef.current ? Math.PI / 2 : 0;
                tiltAngle = THREE.MathUtils.lerp(tiltAngle, targetTilt, delta * 4);
                tilts?.forEach((t) => {
                  t.rotation.x = tiltAngle;
                });
                lifts?.forEach((r, rIdx) => {
                  r.rotation.y += delta * (vtolCruiseRef.current && rIdx < 2 ? 2 : 20);
                });
                if (prop) prop.rotation.z += delta * (vtolCruiseRef.current ? 28 : 4);
              }
              if (i === 5) {
                const lw = m.userData.leftWing as THREE.Group;
                const rw = m.userData.rightWing as THREE.Group;
                const flap = Math.sin(elapsed * 9) * 0.55;
                if (lw) lw.rotation.z = flap;
                if (rw) rw.rotation.z = -flap;
              }
            });
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 right-3 flex flex-wrap gap-1.5">
        {AERO_CONFIGS.map((c, i) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setIdx(i)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              idx === i ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            ({String.fromCharCode(97 + i)}) {c.name.split('(')[0].trim()}
          </button>
        ))}
        {idx === 4 && (
          <button
            type="button"
            onClick={() => setVtolCruise((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
              vtolCruise ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-amber-600 text-white border-amber-400'
            }`}
          >
            {vtolCruise ? 'Đang bay bằng (Chuyển về Hover)' : 'Chuyển tiếp (VTOL -> Bay bằng)'}
          </button>
        )}
      </div>

      {/* Pros/Cons table */}
      <div className="absolute bottom-3 left-3 right-3 bg-slate-950/92 border border-cyan-500/35 rounded-xl p-3 text-xs text-slate-200">
        <div className="font-bold text-cyan-300 mb-1">{AERO_CONFIGS[idx].name} — {AERO_CONFIGS[idx].desc}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="text-emerald-300"><strong>Ưu điểm:</strong> {AERO_CONFIGS[idx].pros}</div>
          <div className="text-amber-300"><strong>Nhược điểm:</strong> {AERO_CONFIGS[idx].cons}</div>
        </div>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 8 - CẤU TẠO MULTIROTOR: 5 KHỐI HỆ THỐNG (EXPLODED VIEW)
 * ========================================================================== */
const QUAD_SUBSYSTEMS: { key: keyof QuadParts; label: string; desc: string }[] = [
  { key: 'frame', label: '1. Khung thân', desc: 'Tấm trung tâm (center plates), 4 cánh tay dạng + hoặc X bằng sợi carbon hoặc nhựa gia cường/nhôm.' },
  { key: 'propulsion', label: '2. Hệ động lực', desc: '4 động cơ không chổi than (BLDC), bộ điều tốc (ESC) và 2 cặp cánh quạt quay ngược chiều.' },
  { key: 'fcSensors', label: '3. FC & Cảm biến', desc: 'Bộ điều khiển bay (Flight Controller) kèm IMU, khí áp kế, la bàn và module GNSS/GPS.' },
  { key: 'power', label: '4. Hệ thống nguồn', desc: 'Pin LiPo/Li-ion và bo phân phối nguồn PDB hạ áp 5V/9V/12V lọc nhiễu.' },
  { key: 'commsPayload', label: '5. Liên lạc & Tải trọng', desc: 'Bộ thu RX, bộ phát hình VTX, anten và cụm camera gimbal chống rung.' },
];

const Slide8Scene: React.FC<SlideSceneProps> = (props) => {
  const [explode, setExplode] = useState(0.5);
  const [activeKey, setActiveKey] = useState<keyof QuadParts | 'all'>('all');
  const [clickedInfo, setClickedInfo] = useState<string>('Bấm vào một linh kiện trên mô hình 3D hoặc chọn khối bên cạnh.');
  const explodeRef = useRef(0.5);
  const activeKeyRef = useRef<keyof QuadParts | 'all'>('all');
  explodeRef.current = explode;
  activeKeyRef.current = activeKey;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [2.8, 2.3, 3.3], targetPos: [0, 0.7, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const quad = makeQuadcopter({ scale: 1.55 });
        quad.position.set(0, 0.35, 0);
        scene.add(quad);

        const parts = quad.userData.parts as QuadParts;
        const offsets: Record<keyof QuadParts, [number, number, number]> = {
          frame: [0, 0, 0],
          propulsion: [0, 0.55, 0],
          fcSensors: [0, 0.95, 0],
          power: [0, 1.45, 0],
          commsPayload: [0, -0.45, 0.45],
        };

        // Clickable mapping
        (Object.keys(parts) as (keyof QuadParts)[]).forEach((k) => {
          const info = QUAD_SUBSYSTEMS.find((s) => s.key === k);
          parts[k].traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              obj.userData.partKey = k;
              obj.userData.partTitle = info?.label ?? k;
              obj.userData.partDesc = info?.desc ?? '';
              const mat = (obj as THREE.Mesh).material;
              if (mat instanceof THREE.MeshStandardMaterial) {
                const cloned = mat.clone();
                cloned.transparent = true;
                (obj as THREE.Mesh).material = cloned;
              }
            }
          });
        });

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const onDown = (ev: PointerEvent) => {
          const rect = stage.renderer.domElement.getBoundingClientRect();
          pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, stage.camera);
          const hits = raycaster.intersectObjects(quad.children, true);
          if (hits.length > 0) {
            const ud = hits[0].object.userData as { partKey?: keyof QuadParts; partTitle?: string; partDesc?: string };
            if (ud.partKey) {
              setActiveKey(ud.partKey);
              setClickedInfo(`${ud.partTitle}: ${ud.partDesc}`);
            }
          }
        };
        stage.renderer.domElement.addEventListener('pointerdown', onDown);

        return {
          onStepChange: (s) => {
            if (s === 0) { setExplode(0); setActiveKey('all'); }
            if (s === 1) { setExplode(0.85); setActiveKey('all'); }
          },
          onFrame: (_elapsed, delta) => {
            animateQuadRotors(quad, delta, 12);
            const ex = explodeRef.current;
            const sel = activeKeyRef.current;

            (Object.keys(parts) as (keyof QuadParts)[]).forEach((k) => {
              const grp = parts[k];
              const off = offsets[k];
              grp.position.set(off[0] * ex, off[1] * ex, off[2] * ex);
              const isFocused = sel === 'all' || sel === k;
              grp.traverse((obj) => {
                if ((obj as THREE.Mesh).isMesh) {
                  const m = (obj as THREE.Mesh).material;
                  if (m instanceof THREE.MeshStandardMaterial) {
                    m.opacity = isFocused ? 1 : 0.16;
                    m.emissiveIntensity = sel === k ? 0.55 : 0.15;
                  }
                }
              });
            });
          },
          onDispose: () => {
            stage.renderer.domElement.removeEventListener('pointerdown', onDown);
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 bg-slate-950/90 border border-slate-700 rounded-xl p-2.5">
        <div className="text-[11px] font-mono text-cyan-300 mb-1">
          Tách rời — Lắp ráp ({Math.round(explode * 100)}%)
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={explode}
          onChange={(e) => setExplode(Number(e.target.value))}
          className="w-52 accent-cyan-400 cursor-pointer"
        />
      </div>

      <div className="absolute top-3 right-3 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => { setActiveKey('all'); setClickedInfo('Hiển thị đồng thời cả 5 khối cấu tạo.'); }}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer text-left ${
            activeKey === 'all' ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Tất cả 5 khối
        </button>
        {QUAD_SUBSYSTEMS.map((sub) => (
          <button
            key={sub.key}
            type="button"
            onClick={() => { setActiveKey(sub.key); setClickedInfo(`${sub.label}: ${sub.desc}`); }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer text-left ${
              activeKey === sub.key ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            {sub.label}
          </button>
        ))}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-slate-950/92 border border-cyan-500/40 rounded-xl px-3.5 py-2 text-xs text-cyan-100">
        {clickedInfo}
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 9 - HỆ ĐỘNG LỰC (BLDC - ESC - CÁNH QUẠT)
 * ========================================================================== */
const Slide9Scene: React.FC<SlideSceneProps> = (props) => {
  const [viewMode, setViewMode] = useState<'chain' | 'four' | 'onePair'>('chain');
  const modeRef = useRef(viewMode);
  modeRef.current = viewMode;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.2, 6.8], targetPos: [0, 1.0, 0] }}
      onSetup={(stage, stateRef) => {
        const { scene } = stage;

        // Mode 1: Magnified Battery -> ESC -> BLDC Motor -> Propeller
        const chainGroup = new THREE.Group();
        const batt = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.55, 0.7),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
        );
        batt.position.set(-2.5, 0.6, 0);
        batt.add(createCSS2DLabel('Pin DC (một chiều)', 'cyan', [0, 0.55, 0], props.isLightTheme));
        chainGroup.add(batt);

        const esc = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.24, 0.65),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.5 })
        );
        esc.position.set(-0.2, 0.6, 0);
        esc.add(createCSS2DLabel('ESC (DC -> Xoay chiều 3 pha)', 'amber', [0, 0.5, 0], props.isLightTheme));
        chainGroup.add(esc);

        const stator = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.45, 14),
          new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.7, roughness: 0.3 })
        );
        stator.position.set(2.2, 0.65, 0);
        chainGroup.add(stator);

        const rotorBell = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.42, 0.42, 16, 1, true),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25, side: THREE.DoubleSide })
        );
        rotorBell.position.set(2.2, 0.75, 0);
        rotorBell.add(createCSS2DLabel('Động cơ BLDC (chỉ số KV)', 'cyan', [0, 0.65, 0], props.isLightTheme));
        chainGroup.add(rotorBell);

        const prop = new THREE.Group();
        prop.position.set(2.2, 1.05, 0);
        prop.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.025, 0.16), new THREE.MeshStandardMaterial({ color: 0x0f172a })));
        chainGroup.add(prop);

        // DC particle stream + 3-phase wave lines
        const pCount = stateRef.current.isLiteMode ? 24 : 48;
        const dcGeo = new THREE.BufferGeometry();
        dcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pCount * 3), 3));
        const dcParticles = new THREE.Points(dcGeo, new THREE.PointsMaterial({ color: HUD_COLORS.cyan, size: 0.09 }));
        chainGroup.add(dcParticles);

        const phaseColors = [0xef4444, 0x22c55e, 0xf59e0b];
        const phaseGeos: THREE.BufferGeometry[] = [];
        phaseColors.forEach((col, pIdx) => {
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i < 36; i++) {
            pts.push(new THREE.Vector3(0.35 + (i / 35) * 1.5, 0.6 + (pIdx - 1) * 0.12, 0));
          }
          const g = new THREE.BufferGeometry().setFromPoints(pts);
          phaseGeos.push(g);
          chainGroup.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: col })));
        });
        scene.add(chainGroup);

        // Mode 2 & 3: Full Quadcopter CW/CCW & torque imbalance
        const quad = makeQuadcopter({ scale: 1.45 });
        quad.position.set(0, 1.15, 0);
        quad.visible = false;
        const cwMarkers: THREE.Mesh[] = [];
        const rotors = quad.userData.rotors as { group: THREE.Group; dir: number }[];
        rotors.forEach((r) => {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.32, 0.02, 8, 20),
            new THREE.MeshBasicMaterial({ color: r.dir > 0 ? HUD_COLORS.cyan : HUD_COLORS.amber })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.copy(r.group.position);
          ring.position.y += 0.05;
          quad.add(ring);
          cwMarkers.push(ring);
          r.group.add(
            createCSS2DLabel(r.dir > 0 ? 'CW (Thuận)' : 'CCW (Nghịch)', r.dir > 0 ? 'cyan' : 'amber', [0, 0.25, 0], props.isLightTheme)
          );
        });
        const torqueLabel = createCSS2DLabel('Mô-men xoắn triệt tiêu (tổng = 0)', 'green', [0, 1.1, 0], props.isLightTheme);
        quad.add(torqueLabel);
        scene.add(quad);

        return {
          onStepChange: (s) => {
            if (s === 0) setViewMode('chain');
            if (s === 1) setViewMode('four');
            if (s === 2) setViewMode('onePair');
          },
          onFrame: (elapsed, delta) => {
            const m = modeRef.current;
            chainGroup.visible = m === 'chain';
            quad.visible = m !== 'chain';

            if (m === 'chain') {
              rotorBell.rotation.y += delta * 24;
              prop.rotation.y += delta * 24;
              const arr = dcGeo.attributes.position as THREE.BufferAttribute;
              for (let i = 0; i < pCount; i++) {
                const u = ((elapsed * 0.9 + i / pCount) % 1);
                arr.setXYZ(i, THREE.MathUtils.lerp(-1.9, -0.65, u), 0.62, ((i % 2) - 0.5) * 0.14);
              }
              arr.needsUpdate = true;

              phaseGeos.forEach((pg, pIdx) => {
                const pAttr = pg.attributes.position as THREE.BufferAttribute;
                for (let i = 0; i < 36; i++) {
                  const u = i / 35;
                  const y = 0.65 + Math.sin(u * 12 - elapsed * 12 + (pIdx * Math.PI * 2) / 3) * 0.18;
                  pAttr.setY(i, y);
                }
                pAttr.needsUpdate = true;
              });
            } else if (m === 'four') {
              animateQuadRotors(quad, delta, 20, [1, 1, 1, 1]);
              quad.rotation.y = Math.sin(elapsed * 0.5) * 0.15;
              torqueLabel.element.textContent = '2 CW + 2 CCW => Mô-men xoắn triệt tiêu (= 0)';
              torqueLabel.element.className = 'uav-3d-label uav-3d-label--green';
            } else {
              // Only CW pair spinning -> body spins violently in opposite direction
              animateQuadRotors(quad, delta, 24, [1, 0, 1, 0]);
              quad.rotation.y -= delta * 3.8;
              torqueLabel.element.textContent = 'Chỉ quay 1 cặp => Thân tự xoay mất kiểm soát!';
              torqueLabel.element.className = 'uav-3d-label uav-3d-label--red';
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setViewMode('chain')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            viewMode === 'chain' ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Pin → ESC → BLDC
        </button>
        <button
          type="button"
          onClick={() => setViewMode('four')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            viewMode === 'four' ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Xem 4 cánh quạt (CW/CCW)
        </button>
        <button
          type="button"
          onClick={() => setViewMode('onePair')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            viewMode === 'onePair' ? 'bg-red-600 text-white border-red-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Chỉ quay 1 cặp
        </button>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 10 - BỘ NÃO: FLIGHT CONTROLLER VÀ CẢM BIẾN (+ PID CANVAS)
 * ========================================================================== */
const Slide10Scene: React.FC<SlideSceneProps> = (props) => {
  const pidCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const tiltPulseRef = useRef(0);
  const [tiltTriggered, setTiltTriggered] = useState(false);

  const triggerTilt = () => {
    tiltPulseRef.current = 1.0;
    setTiltTriggered(true);
  };

  useEffect(() => {
    if (props.step >= 1) triggerTilt();
  }, [props.step]);

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.8, 6.8], targetPos: [0, 1.0, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;

        // Center FC board + mini stabilizing quad above
        const fcBoard = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.14, 1.5),
          new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.3, metalness: 0.5 })
        );
        fcBoard.position.set(0, 0.25, 0);
        const mcu = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.08, 0.45),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 })
        );
        mcu.position.y = 0.09;
        fcBoard.add(mcu);
        fcBoard.add(createCSS2DLabel('FC (MCU STM32 F4/F7/H7 + PID)', 'cyan', [0, 0.4, 0], props.isLightTheme));
        scene.add(fcBoard);

        const drone = makeQuadcopter({ scale: 0.9 });
        drone.position.set(0, 1.85, 0);
        scene.add(drone);

        // 1. Gyroscope (spinning sphere + gimbal ring)
        const gyroGroup = new THREE.Group();
        gyroGroup.position.set(-2.5, 0.8, 1.4);
        const gyroBall = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 14), new THREE.MeshStandardMaterial({ color: HUD_COLORS.cyan, wireframe: true }));
        const gyroRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 24), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 }));
        gyroGroup.add(gyroBall, gyroRing);
        gyroGroup.add(createCSS2DLabel('Con quay hồi chuyển (Gyro)', 'cyan', [0, 0.55, 0], props.isLightTheme));
        scene.add(gyroGroup);

        // 2. Accelerometer (ball inside tilted box)
        const accelGroup = new THREE.Group();
        accelGroup.position.set(2.5, 0.8, 1.4);
        const accelBox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), new THREE.MeshBasicMaterial({ color: HUD_COLORS.amber, wireframe: true }));
        const accelBall = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), new THREE.MeshStandardMaterial({ color: HUD_COLORS.amber }));
        accelGroup.add(accelBox, accelBall);
        accelGroup.add(createCSS2DLabel('Gia tốc kế (Accelerometer)', 'amber', [0, 0.55, 0], props.isLightTheme));
        scene.add(accelGroup);

        // 3. Barometer (pressure column)
        const baroGroup = new THREE.Group();
        baroGroup.position.set(-2.5, 0.3, -1.6);
        const baroTube = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.2, 14), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25 }));
        baroTube.position.y = 0.6;
        const baroCol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.0, 12), new THREE.MeshStandardMaterial({ color: HUD_COLORS.green }));
        baroCol.position.y = 0.5;
        baroGroup.add(baroTube, baroCol);
        baroGroup.add(createCSS2DLabel('Khí áp kế (giữ cao độ)', 'green', [0, 1.45, 0], props.isLightTheme));
        scene.add(baroGroup);

        // 4. Magnetometer (Compass needle pointing North -Z)
        const magGroup = new THREE.Group();
        magGroup.position.set(2.5, 0.5, -1.6);
        const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 20), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        const needle = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 8), new THREE.MeshStandardMaterial({ color: HUD_COLORS.red }));
        needle.rotation.x = -Math.PI / 2;
        needle.position.y = 0.08;
        magGroup.add(dial, needle);
        magGroup.add(createCSS2DLabel('Từ kế / La bàn (chỉ Bắc)', 'red', [0, 0.5, 0], props.isLightTheme));
        scene.add(magGroup);

        const pidHistory: number[] = Array(60).fill(0);
        let simAngle = 0;
        let simVel = 0;

        return {
          onFrame: (elapsed, delta) => {
            animateQuadRotors(drone, delta, 20);
            gyroBall.rotation.y += delta * 4;
            gyroRing.rotation.x += delta * 1.4;

            if (tiltPulseRef.current > 0.05) {
              simAngle = tiltPulseRef.current * 0.55;
              simVel = 0;
              tiltPulseRef.current = 0;
            }
            // PID spring recovery back to 0
            const kp = 16;
            const kd = 5.5;
            const acc = -kp * simAngle - kd * simVel;
            simVel += acc * delta;
            simAngle += simVel * delta;

            drone.rotation.z = simAngle;
            accelGroup.rotation.z = simAngle;
            accelBall.position.x = -Math.sin(simAngle) * 0.16;

            const hWave = 0.5 + Math.sin(elapsed * 1.4) * 0.25;
            baroCol.scale.y = hWave;
            baroCol.position.y = hWave * 0.5;
            needle.rotation.z = Math.sin(elapsed * 0.7) * 0.12;

            // Update PID HUD graph
            pidHistory.push(simAngle);
            if (pidHistory.length > 60) pidHistory.shift();
            const cvs = pidCanvasRef.current;
            if (cvs) {
              const ctx = cvs.getContext('2d');
              if (ctx) {
                ctx.clearRect(0, 0, cvs.width, cvs.height);
                ctx.strokeStyle = 'rgba(148,163,184,0.3)';
                ctx.beginPath();
                ctx.moveTo(0, cvs.height / 2);
                ctx.lineTo(cvs.width, cvs.height / 2);
                ctx.stroke();

                ctx.strokeStyle = '#22D3EE';
                ctx.lineWidth = 2;
                ctx.beginPath();
                pidHistory.forEach((v, i) => {
                  const x = (i / (pidHistory.length - 1)) * cvs.width;
                  const y = cvs.height / 2 - v * 48;
                  if (i === 0) ctx.moveTo(x, y);
                  else ctx.lineTo(x, y);
                });
                ctx.stroke();
              }
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex items-center gap-2">
        <button
          type="button"
          onClick={triggerTilt}
          className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 border border-amber-400 text-xs font-bold text-white cursor-pointer"
        >
          Làm drone nghiêng (Thử PID)
        </button>
      </div>

      <div className="absolute bottom-3 right-3 bg-slate-950/92 border border-cyan-500/40 rounded-xl p-2.5 w-64">
        <div className="text-[11px] font-mono text-cyan-300 mb-1">
          Vòng phản hồi PID: Đo → So sánh → Hiệu chỉnh → Chấp hành
        </div>
        <canvas ref={pidCanvasRef} width={230} height={68} className="w-full h-[68px] bg-slate-900/80 rounded" />
        <div className="text-[10px] text-slate-400 mt-1">
          {tiltTriggered ? 'IMU đo góc nghiêng → PID tăng tốc ESC phía thấp → về 0°' : 'Đồ thị sai lệch góc theo thời gian thực'}
        </div>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 11 - HỆ THỐNG NGUỒN VÀ LIÊN LẠC - TẢI TRỌNG
 * ========================================================================== */
const Slide11Scene: React.FC<SlideSceneProps> = (props) => {
  const [shake, setShake] = useState(false);
  const shakeRef = useRef(false);
  shakeRef.current = shake;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.6, 8.2], targetPos: [0, 1.1, 0] }}
      onSetup={(stage, stateRef) => {
        const { scene } = stage;

        // LEFT: Power block diagram (Pin -> PDB -> 5V/9V/12V -> FC/RX/Cam)
        const powerGroup = new THREE.Group();
        powerGroup.position.set(-2.6, 0, 0);

        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.65), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        pin.position.set(0, 0.45, 1.8);
        pin.add(createCSS2DLabel('Pin LiPo/Li-ion (3S/4S/6S)', 'amber', [0, 0.48, 0], props.isLightTheme));
        powerGroup.add(pin);

        const pdb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.85), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
        pdb.position.set(0, 0.45, 0.1);
        pdb.add(createCSS2DLabel('PDB hạ áp 5V / 9V / 12V', 'amber', [0, 0.45, 0], props.isLightTheme));
        powerGroup.add(pdb);

        const branches: [number, string, number][] = [
          [-0.95, '5V -> FC', HUD_COLORS.cyan],
          [0, '5V -> RX', HUD_COLORS.green],
          [0.95, '12V -> Camera/VTX', HUD_COLORS.purple],
        ];
        branches.forEach(([bx, lbl, col]) => {
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.4), new THREE.MeshStandardMaterial({ color: col }));
          box.position.set(bx, 0.45, -1.6);
          box.add(createCSS2DLabel(lbl, 'cyan', [0, 0.4, 0], props.isLightTheme));
          powerGroup.add(box);
          const wire = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.45, 0.1), new THREE.Vector3(bx, 0.45, -1.6)]),
            new THREE.LineBasicMaterial({ color: col })
          );
          powerGroup.add(wire);
        });
        scene.add(powerGroup);

        // CENTER: TX -> Drone -> FPV Goggles (3 colored RF waves)
        const commGroup = new THREE.Group();
        commGroup.position.set(0.8, 0, 0);
        const tx = makeControllerTX(0.95);
        tx.position.set(-1.1, 0.15, 1.8);
        tx.add(createCSS2DLabel('TX (2.4GHz / 868-915MHz)', 'cyan', [0, 0.45, 0], props.isLightTheme));
        commGroup.add(tx);

        const drone = makeQuadcopter({ scale: 0.75 });
        drone.position.set(0, 2.0, 0);
        drone.add(createCSS2DLabel('UAV (RX + VTX)', 'cyan', [0, 0.65, 0], props.isLightTheme));
        commGroup.add(drone);

        const goggles = makeFPVGoggles(0.95);
        goggles.position.set(1.1, 0.15, 1.8);
        goggles.add(createCSS2DLabel('Kính FPV (5.8 GHz / HD)', 'amber', [0, 0.45, 0], props.isLightTheme));
        commGroup.add(goggles);

        const ctrlLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.1, 0.4, 1.8), new THREE.Vector3(0, 2.0, 0)]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.cyan })
        );
        const telemLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 2.0, 0), new THREE.Vector3(-0.9, 0.4, 1.8)]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.amber })
        );
        const vidLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 2.0, 0), new THREE.Vector3(1.1, 0.4, 1.8)]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.purple })
        );
        commGroup.add(ctrlLine, telemLine, vidLine);
        scene.add(commGroup);

        // RIGHT: 3-axis stabilized Gimbal demo
        const gimbalRoot = new THREE.Group();
        gimbalRoot.position.set(3.4, 1.4, 0);
        const hostFrame = new THREE.Group();
        const hostBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.45), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        hostFrame.add(hostBar);
        hostFrame.add(createCSS2DLabel('Thân máy bay (rung lắc)', 'amber', [0, 0.4, 0], props.isLightTheme));
        gimbalRoot.add(hostFrame);

        const camStable = new THREE.Group();
        camStable.position.set(0, -0.45, 0);
        const gimbalRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 8, 20), new THREE.MeshStandardMaterial({ color: HUD_COLORS.cyan }));
        const camBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.34), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12), new THREE.MeshStandardMaterial({ color: HUD_COLORS.green }));
        camLens.rotation.x = Math.PI / 2;
        camLens.position.z = 0.2;
        camStable.add(gimbalRing, camBox, camLens);
        camStable.add(createCSS2DLabel('Gimbal 3 trục (giữ ổn định)', 'green', [0, -0.48, 0], props.isLightTheme));
        gimbalRoot.add(camStable);
        scene.add(gimbalRoot);

        // Moving electric particles along power path
        const pCount = stateRef.current.isLiteMode ? 12 : 24;
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pCount * 3), 3));
        const pMesh = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: HUD_COLORS.amber, size: 0.09 }));
        powerGroup.add(pMesh);

        return {
          onStepChange: (s) => setShake(s >= 1),
          onFrame: (elapsed, delta) => {
            animateQuadRotors(drone, delta, 20);
            const arr = pGeo.attributes.position as THREE.BufferAttribute;
            for (let i = 0; i < pCount; i++) {
              const u = (elapsed * 0.7 + i / pCount) % 1;
              arr.setXYZ(i, 0, 0.5, THREE.MathUtils.lerp(1.8, -1.5, u));
            }
            arr.needsUpdate = true;

            if (shakeRef.current) {
              hostFrame.rotation.z = Math.sin(elapsed * 22) * 0.28;
              hostFrame.rotation.x = Math.cos(elapsed * 17) * 0.2;
              camStable.rotation.set(0, 0, 0);
            } else {
              hostFrame.rotation.set(0, 0, 0);
              camStable.rotation.set(0, 0, 0);
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setShake((s) => !s)}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold border cursor-pointer ${
            shake ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-200 border-slate-700 hover:border-amber-500'
          }`}
        >
          {shake ? 'Đang rung lắc thân máy (Camera vẫn đứng yên!)' : 'Rung lắc thân máy (Thử Gimbal)'}
        </button>
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 flex gap-3 text-[11px] bg-slate-950/90 border border-slate-700 rounded-lg px-3 py-1.5">
        <span className="text-cyan-300">■ Cyan: Điều khiển TX</span>
        <span className="text-amber-300">■ Vàng: Telemetry MAVLink</span>
        <span className="text-purple-300">■ Tím: Video FPV</span>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 12 - CẤU TẠO UAV CÁNH BẰNG
 * ========================================================================== */
const FW_GROUPS = [
  { key: 'airframe', label: '1. Khung thân & Khí động học', desc: 'Thân máy bay, cánh chính hai nửa có gân chịu lực, cánh phụ đầu cánh (winglets), đuôi đứng (rudder) và đuôi ngang (elevator).' },
  { key: 'propulsion', label: '2. Động lực (Mũi)', desc: 'Cánh quạt 2 lá + nón chụp (spinner), động cơ BLDC trên bệ đỡ, ESC phía sau động cơ.' },
  { key: 'controlPower', label: '3. Điều khiển & Nguồn', desc: 'FC đặt trên lưng thân kèm anten; pin đặt trong khoang thân tối ưu trọng tâm (CG).' },
  { key: 'landingGear', label: '4. Cất/hạ cánh', desc: 'Càng đáp 3 bánh (tricycle): càng trước dẫn hướng/giảm chấn, hai càng chính chịu lực tiếp đất.' },
  { key: 'payload', label: '5. Payload', desc: 'Camera gimbal dạng cầu nhô ra dưới mũi/bụng quan sát góc rộng.' },
] as const;

const Slide12Scene: React.FC<SlideSceneProps> = (props) => {
  const [explode, setExplode] = useState(0);
  const [activeGroup, setActiveGroup] = useState<string>('all');
  const [compareQuad, setCompareQuad] = useState(false);

  const explodeRef = useRef(0);
  const activeGroupRef = useRef('all');
  const compareRef = useRef(false);
  explodeRef.current = explode;
  activeGroupRef.current = activeGroup;
  compareRef.current = compareQuad;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [3.2, 2.2, 3.8], targetPos: [0, 0.5, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const fw = makeFixedWing({ scale: 1.25 });
        scene.add(fw);

        const quad = makeQuadcopter({ scale: 1.15 });
        quad.position.set(-2.2, 0.5, 0);
        quad.visible = false;
        quad.add(createCSS2DLabel('Multirotor (bay treo)', 'amber', [0, 0.8, 0], props.isLightTheme));
        scene.add(quad);

        const fwParts = fw.userData.parts as Record<string, THREE.Group>;
        const offsets: Record<string, [number, number, number]> = {
          airframe: [0, 0, 0],
          propulsion: [0, 0, 0.85],
          controlPower: [0, 0.75, 0],
          landingGear: [0, -0.5, 0],
          payload: [0, -0.45, 0.45],
        };

        Object.values(fwParts).forEach((grp) => {
          grp.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const m = (obj as THREE.Mesh).material;
              if (m instanceof THREE.MeshStandardMaterial) {
                const cloned = m.clone();
                cloned.transparent = true;
                (obj as THREE.Mesh).material = cloned;
              }
            }
          });
        });

        return {
          onStepChange: (s) => {
            if (s === 0) { setExplode(0); setActiveGroup('all'); setCompareQuad(false); }
            if (s === 1) { setExplode(0.75); setCompareQuad(false); }
            if (s === 2) { setExplode(0); setCompareQuad(true); }
          },
          onFrame: (_elapsed, delta) => {
            const prop = fw.userData.propeller as THREE.Group;
            if (prop) prop.rotation.z += delta * 24;
            animateQuadRotors(quad, delta, 20);

            quad.visible = compareRef.current;
            fw.position.x = THREE.MathUtils.lerp(fw.position.x, compareRef.current ? 1.8 : 0, delta * 5);

            const ex = explodeRef.current;
            const sel = activeGroupRef.current;
            Object.entries(fwParts).forEach(([k, grp]) => {
              const off = offsets[k] ?? [0, 0, 0];
              grp.position.set(off[0] * ex, off[1] * ex, off[2] * ex);
              const isFocus = sel === 'all' || sel === k;
              grp.traverse((obj) => {
                if ((obj as THREE.Mesh).isMesh) {
                  const m = (obj as THREE.Mesh).material;
                  if (m instanceof THREE.MeshStandardMaterial) {
                    m.opacity = isFocus ? 1 : 0.16;
                  }
                }
              });
            });
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
        <div className="bg-slate-950/90 border border-slate-700 rounded-xl px-3 py-1.5 flex items-center gap-2">
          <span className="text-[11px] font-mono text-cyan-300">Bản vẽ nổ:</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={explode}
            onChange={(e) => setExplode(Number(e.target.value))}
            className="w-32 accent-cyan-400 cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={() => setCompareQuad((c) => !c)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
            compareQuad ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-200 border-slate-700'
          }`}
        >
          {compareQuad ? 'Ẩn so sánh Multirotor' : 'So sánh với Multirotor'}
        </button>
      </div>

      <div className="absolute top-14 right-3 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => setActiveGroup('all')}
          className={`px-2.5 py-1 rounded text-xs font-semibold border text-left cursor-pointer ${
            activeGroup === 'all' ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Tất cả 5 nhóm
        </button>
        {FW_GROUPS.map((g) => (
          <button
            key={g.key}
            type="button"
            onClick={() => setActiveGroup(g.key)}
            className={`px-2.5 py-1 rounded text-xs font-semibold border text-left cursor-pointer ${
              activeGroup === g.key ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {activeGroup !== 'all' && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-slate-950/92 border border-amber-500/40 rounded-xl px-3.5 py-2 text-xs text-amber-100">
          <strong>{FW_GROUPS.find((x) => x.key === activeGroup)?.label}:</strong>{' '}
          {FW_GROUPS.find((x) => x.key === activeGroup)?.desc}
        </div>
      )}
    </SlideCanvas3D>
  );
};

export const SLIDES_PART_2: SlideDefinition[] = [
  {
    id: 7,
    chapter: 'Chương 1',
    section: '1.2 Phân loại khí động học',
    title: 'PHÂN LOẠI THEO HÌNH DÁNG KHÍ ĐỘNG HỌC',
    bullets: [
      'Đa cánh quạt (Multirotor): 4, 6, 8 cánh; VTOL, bay treo chính xác cỡ cm nhưng tốn điện (20–55 phút).',
      'Cánh quay đơn (Trực thăng) & Rotor đồng trục (Coaxial): rotor chính + đĩa nghiêng swashplate hoặc hai tầng cánh ngược chiều.',
      'Cánh bằng (Fixed-wing): lực nâng khí động học, 60–200+ km/h, bay nhiều giờ nhưng không bay treo được.',
      'Lai Hybrid VTOL: cất cánh thẳng đứng rồi chuyển tiếp sang bay bằng.',
      'Cánh vỗ sinh học (Ornithopter): ngụy trang tự nhiên phục vụ trinh sát vi mô bí mật.',
    ],
    remember: 'Multirotor mạnh ở bay treo trong không gian hẹp; Cánh bằng mạnh ở tốc độ và thời gian bay dài; Hybrid VTOL kết hợp cả hai.',
    notes: 'Xoay qua từng mô hình để học viên thấy sự khác nhau của swashplate, rotor đồng trục và hoạt cảnh chuyển tiếp của Hybrid VTOL.',
    promptQuestion: 'Khi cần tuần tra biên giới quãng đường dài mà khu vực xuất phát không có đường băng, loại hình UAV nào phù hợp nhất?',
    stepsCount: 6,
    stepLabels: ['Multirotor', 'Trực thăng', 'Đồng trục', 'Cánh bằng', 'Hybrid VTOL', 'Cánh vỗ'],
    Scene: Slide7Scene,
  },
  {
    id: 8,
    chapter: 'Chương 1',
    section: '1.3 Cấu tạo Multirotor',
    title: 'CẤU TẠO MULTIROTOR: 5 KHỐI HỆ THỐNG',
    bullets: [
      'Năm khối: Khung thân; Hệ động lực; Bộ điều khiển bay và cảm biến; Hệ thống nguồn; Liên lạc và tải trọng.',
      'Khung thân: tấm trung tâm (center plates) lắp FC, PDB, pin, tải trọng.',
      'Bốn cánh tay (arms) bố trí dạng chữ + hoặc chữ X (dạng X phổ biến nhất vì thoáng góc nhìn camera).',
      'Vật liệu: sợi carbon (cứng, chống rung, nhẹ) hoặc nhựa gia cường / nhôm ở dòng phổ thông.',
    ],
    remember: 'Kiểu khung chữ X là phổ biến nhất trên Flycam và FPV vì mở rộng góc nhìn không bị cánh quạt che camera.',
    notes: 'Kéo thanh "Tách rời - Lắp ráp" để học viên xem bản vẽ nổ 3D, bấm từng khối hoặc bấm trực tiếp lên bộ phận của quadcopter.',
    promptQuestion: 'Vì sao khung chữ X lại phổ biến hơn khung chữ + đối với các UAV gắn camera quay chụp phía trước?',
    stepsCount: 2,
    stepLabels: ['Lắp ráp hoàn chỉnh', 'Bản vẽ nổ 5 khối'],
    Scene: Slide8Scene,
  },
  {
    id: 9,
    chapter: 'Chương 1',
    section: '1.3 Hệ động lực',
    title: 'HỆ ĐỘNG LỰC: BLDC – ESC – CÁNH QUẠT',
    bullets: [
      'Động cơ không chổi than (BLDC): quay tốc độ rất cao, đặc trưng bởi chỉ số KV (số vòng tua trên mỗi volt).',
      'Bộ điều tốc điện tử (ESC): nhận lệnh PWM/DShot từ FC, biến dòng DC từ pin thành dòng xoay chiều 3 pha cấp cho motor.',
      'ESC có thể gắn rời trên từng cánh tay hoặc tích hợp bo mạch 4-in-1.',
      'Cánh quạt: 2 cặp quay ngược chiều nhau — 2 thuận (CW) và 2 nghịch (CCW) — để triệt tiêu mô-men xoắn.',
    ],
    remember: 'Nếu chỉ quay một cặp cánh cùng chiều, thân UAV sẽ tự xoay tròn ngược lại theo định luật 3 Newton.',
    notes: 'Chuyển lần lượt từ mạch Pin -> ESC -> Motor sang 4 cánh quạt CW/CCW và bấm "Chỉ quay 1 cặp" để minh họa thân drone xoay vòng.',
    promptQuestion: 'Khi lắp nhầm hai cánh quạt thuận chiều vào cùng một trục chéo, hiện tượng gì sẽ xảy ra lúc cất cánh?',
    stepsCount: 3,
    stepLabels: ['Chuỗi Pin-ESC-BLDC', '4 cánh CW/CCW', 'Chỉ quay 1 cặp'],
    Scene: Slide9Scene,
  },
  {
    id: 10,
    chapter: 'Chương 1',
    section: '1.3 Bộ não & Cảm biến',
    title: 'BỘ NÃO FLIGHT CONTROLLER (FC) VÀ CẢM BIẾN',
    bullets: [
      'FC (Flight Controller): vi điều khiển (STM32 F4/F7/H7) chạy vòng lặp thuật toán PID tần số cao.',
      'Khối IMU tích hợp: con quay hồi chuyển (đo tốc độ góc) và gia tốc kế (đo độ nghiêng) giữ thăng bằng.',
      'Cảm biến ngoại vi: khí áp kế (áp suất khí quyển giữ cao độ), từ kế/la bàn (hướng mũi theo từ trường Trái Đất).',
      'Module GNSS/GPS cung cấp tọa độ hỗ trợ các chế độ Hold Position, Waypoint, Return-to-Home (RTH).',
    ],
    remember: 'Vòng phản hồi PID hoạt động liên tục: Đo (IMU) → So sánh → Hiệu chỉnh → Chấp hành (ESC/Motor).',
    notes: 'Bấm "Làm drone nghiêng" để học viên quan sát phản ứng hồi về 0° trên mô hình và đường đồ thị PID ở góc dưới phải.',
    promptQuestion: 'Nếu từ kế/la bàn trên UAV bị nhiễu từ trường sắt thép khi cất cánh, chế độ giữ hướng và bay tự động sẽ bị ảnh hưởng ra sao?',
    stepsCount: 2,
    stepLabels: ['4 loại cảm biến', 'Thử nghiệm PID'],
    Scene: Slide10Scene,
  },
  {
    id: 11,
    chapter: 'Chương 1',
    section: '1.3 Nguồn & Liên lạc',
    title: 'HỆ THỐNG NGUỒN, LIÊN LẠC VÀ TẢI TRỌNG',
    bullets: [
      'Nguồn: Pin LiPo hoặc Li-ion (18650/21700), thông số số cell nối tiếp 3S/4S/6S và dung lượng mAh; PDB hạ áp 5V/9V/12V và lọc nhiễu.',
      'Liên lạc điều khiển: bộ thu RX nhận lệnh từ TX (ExpressLRS, Crossfire, SBUS, PPM) ở 2.4 GHz hoặc 868/915 MHz.',
      'Telemetry truyền trạng thái bay (tốc độ, điện áp, tọa độ, cảnh báo) về GCS qua giao thức MAVLink.',
      'Payload: camera FPV phát video qua VTX (analog 5.8 GHz hoặc digital HD) và gimbal chống rung 2–3 trục.',
    ],
    remember: 'Ba luồng vô tuyến chính cần phân biệt: Điều khiển TX (cyan), Telemetry MAVLink (vàng) và Video VTX (tím).',
    notes: 'Bấm nút "Rung lắc thân máy" để học viên thấy cơ chế gimbal 3 trục giữ camera ổn định bất chấp rung động khung.',
    promptQuestion: 'Vì sao cùng một UAV nhưng đường truyền điều khiển và đường truyền hình ảnh thường tách sang các dải tần khác nhau?',
    stepsCount: 2,
    stepLabels: ['Sơ đồ Nguồn & 3 sóng', 'Thử Gimbal chống rung'],
    Scene: Slide11Scene,
  },
  {
    id: 12,
    chapter: 'Chương 1',
    section: '1.3 Cấu tạo Cánh bằng',
    title: 'CẤU TẠO UAV CÁNH BẰNG (FIXED-WING)',
    bullets: [
      'Khung thân & khí động học: thân chịu lực, cánh chính hai nửa đối xứng, cánh phụ đầu cánh (winglets), đuôi đứng (rudder) và đuôi ngang (elevator).',
      'Hệ động lực ở mũi: cánh quạt 2 lá + nón chụp (spinner), động cơ BLDC trên bệ đỡ, ESC phía sau.',
      'Điều khiển & nguồn: FC trên lưng kèm anten; pin đặt trong khoang thân tối ưu trọng tâm (CG).',
      'Cất/hạ cánh: càng đáp 3 bánh (tricycle) và Payload camera gimbal dạng cầu nhô dưới mũi/bụng.',
    ],
    remember: 'Khác với multirotor dùng vi sai RPM, UAV cánh bằng điều hướng bằng bề mặt lái cơ khí (aileron, elevator, rudder) và cần tối ưu trọng tâm CG.',
    notes: 'Dùng thanh bản vẽ nổ và 5 nút nhóm hệ thống, sau đó bấm "So sánh với Multirotor" để củng cố kiến thức phần cấu tạo.',
    promptQuestion: 'Nếu vị trí đặt pin trong khoang UAV cánh bằng bị dịch sai lệch khỏi trọng tâm CG, chuyến bay sẽ gặp nguy hiểm gì?',
    stepsCount: 3,
    stepLabels: ['Tổng thể cánh bằng', 'Bản vẽ nổ 5 nhóm', 'So sánh Multirotor'],
    Scene: Slide12Scene,
  },
];

export type { QuadParts };
