import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { SlideDefinition, SlideSceneProps, SlideQuizItem } from '../types/slides';
import { SlideCanvas3D } from '../components/lecture/SlideCanvas3D';
import { createCSS2DLabel, HUD_COLORS } from '../utils/threeHelpers';
import { droneBuzzSynth } from '../utils/audioSynth';
import { REFERENCE_DOCS } from '../data/glossary';
import {
  makeQuadcopter,
  animateQuadRotors,
  makeProtectedSite,
  makePerson,
  makeControllerTX,
  makeSatellite,
  makeJammerGun,
  makeNetGun,
  makeLaserTurret,
  makeHPMDish,
  makeFixedWing,
} from '../models';

/* ============================================================================
 * SLIDE 34 - CHẾ ÁP MỀM (1): GÂY NHIỄU VÔ TUYẾN ĐIỆN TỬ (RF JAMMING)
 * ========================================================================== */
const Slide34Scene: React.FC<SlideSceneProps> = (props) => {
  const snCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [jamOn, setJamOn] = useState(true);
  const [gnssJam, setGnssJam] = useState(false);
  const [failsafePref, setFailsafePref] = useState<'hover' | 'autoland' | 'rth'>('rth');
  const [immuneTarget, setImmuneTarget] = useState(false);

  const stateRef = useRef({ jamOn: true, gnssJam: false, failsafePref: 'rth', immuneTarget: false });
  stateRef.current = { jamOn, gnssJam, failsafePref, immuneTarget };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 7.2, 12.2], targetPos: [0, 1.8, 1.5] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        // Pilot + TX outside
        const pilot = makePerson({ scale: 0.72, uniform: 'amber' });
        pilot.position.set(7.2, 0, 8.2);
        scene.add(pilot);
        const tx = makeControllerTX(0.8);
        tx.position.set(7.2, 0.9, 7.9);
        scene.add(tx);

        // Friendly jammer operator
        const jammer = makeJammerGun(0.95);
        jammer.position.set(0.8, 1.15, 3.8);
        scene.add(jammer);

        const uav = makeQuadcopter({ scale: 0.95, accentColor: HUD_COLORS.amber });
        uav.position.set(3.2, 3.4, 5.2);
        const uavLbl = createCSS2DLabel('UAV lạ tiếp cận', 'amber', [0, 0.8, 0], props.isLightTheme);
        uav.add(uavLbl);
        scene.add(uav);

        // Cyan C2 link
        const c2Line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(7.2, 1.0, 7.9), uav.position.clone()]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.cyan })
        );
        scene.add(c2Line);

        // Red Jamming cone
        const jamCone = new THREE.Mesh(
          new THREE.ConeGeometry(1.6, 5.2, 20, 1, true),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
        );
        jamCone.rotation.x = -Math.PI / 2;
        jamCone.position.set(2.0, 2.3, 4.6);
        scene.add(jamCone);

        // Fratricide civilian devices (router/phone icons)
        const civNode = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.45, 0.45),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4 })
        );
        civNode.position.set(-4.2, 0.4, 7.2);
        civNode.add(createCSS2DLabel('Wi-Fi / Di động dân sự (Nhiễu thân thiện)', 'amber', [0, 0.65, 0], props.isLightTheme));
        scene.add(civNode);

        return {
          onStepChange: (s) => {
            if (s === 0) { setJamOn(false); setGnssJam(false); setImmuneTarget(false); }
            if (s === 1) { setJamOn(true); setGnssJam(false); setImmuneTarget(false); }
            if (s === 2) { setJamOn(true); setGnssJam(true); setImmuneTarget(false); }
          },
          onFrame: (elapsed, delta) => {
            animateQuadRotors(uav, delta, 20);
            const { jamOn: jam, gnssJam: gJam, failsafePref: fs, immuneTarget: imm } = stateRef.current;

            jammer.lookAt(uav.position);
            jamCone.visible = jam;
            jamCone.position.lerpVectors(jammer.position, uav.position, 0.52);
            jamCone.lookAt(uav.position);
            jamCone.rotateX(-Math.PI / 2);

            c2Line.visible = !jam || imm;
            const c2Attr = c2Line.geometry.attributes.position as THREE.BufferAttribute;
            c2Attr.setXYZ(1, uav.position.x, uav.position.y, uav.position.z);
            c2Attr.needsUpdate = true;

            // Fratricide blink
            const cMat = civNode.material as THREE.MeshStandardMaterial;
            if (jam && Math.sin(elapsed * 10) > 0) {
              cMat.color.setHex(HUD_COLORS.red);
              cMat.emissive.setHex(HUD_COLORS.red);
            } else {
              cMat.color.setHex(0x38bdf8);
              cMat.emissive.setHex(0x0284c7);
            }

            if (imm) {
              uav.position.lerp(new THREE.Vector3(2.8, 3.3, 4.4), delta * 1.5);
              uavLbl.element.textContent = 'Cáp quang / Tự hành -> MIỄN NHIỄM với RF Jamming!';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--amber';
            } else if (!jam) {
              uav.position.lerp(new THREE.Vector3(3.2, 3.4, 5.2), delta * 2);
              uavLbl.element.textContent = 'Sóng điều khiển cyan bình thường';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--cyan';
            } else if (gJam) {
              uav.position.y = THREE.MathUtils.lerp(uav.position.y, 0.3, delta * 1.4);
              uavLbl.element.textContent = 'Nhiễu RF + GNSS -> Không RTH được, hạ khẩn cấp!';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--red';
            } else if (fs === 'rth') {
              uav.position.lerp(new THREE.Vector3(7.0, 3.8, 7.6), delta * 0.8);
              uavLbl.element.textContent = 'Mất RF -> Failsafe RTH quay về điểm xuất phát';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--red';
            } else if (fs === 'autoland') {
              uav.position.y = THREE.MathUtils.lerp(uav.position.y, 0.3, delta * 1.1);
              uavLbl.element.textContent = 'Mất RF -> Failsafe Auto-Land tại chỗ';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--red';
            } else {
              uav.position.y = 3.4 + Math.sin(elapsed * 4) * 0.05;
              uavLbl.element.textContent = 'Mất RF -> Failsafe Hover tại chỗ';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--amber';
            }

            // Draw S/N ratio canvas graph
            const cvs = snCanvasRef.current;
            if (cvs) {
              const ctx = cvs.getContext('2d');
              if (ctx) {
                ctx.clearRect(0, 0, cvs.width, cvs.height);
                // Threshold dashed line
                ctx.strokeStyle = '#F59E0B';
                ctx.setLineDash([4, 3]);
                ctx.beginPath();
                ctx.moveTo(0, 36);
                ctx.lineTo(cvs.width, 36);
                ctx.stroke();
                ctx.setLineDash([]);

                const snVal = jam && !imm ? 56 : 16;
                ctx.fillStyle = jam && !imm ? '#EF4444' : '#22D3EE';
                ctx.fillRect(24, snVal, 75, cvs.height - snVal);
                ctx.fillStyle = '#E2E8F0';
                ctx.font = '10px monospace';
                ctx.fillText(jam && !imm ? 'S/N < Ngưỡng (MÙ)' : 'S/N > Ngưỡng (OK)', 110, 42);
              }
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setJamOn((v) => !v)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${jamOn ? 'bg-red-600 text-white border-red-400' : 'bg-slate-950/90 text-slate-200 border-slate-700'}`}>
          {jamOn ? 'Đang phát nhiễu RF' : 'Bật nhiễu RF'}
        </button>
        <button type="button" onClick={() => setGnssJam((v) => !v)} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${gnssJam ? 'bg-red-700 text-white border-red-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          + Nhiễu GNSS L1/L2
        </button>
        <button type="button" onClick={() => setImmuneTarget((v) => !v)} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${immuneTarget ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          Drone cáp quang / tự hành
        </button>
      </div>

      {jamOn && !gnssJam && !immuneTarget && (
        <div className="absolute top-14 left-3 flex items-center gap-1 bg-slate-950/92 border border-slate-700 rounded-lg p-1 text-[11px]">
          <span className="text-slate-400 px-1.5">Failsafe UAV:</span>
          {(['hover', 'autoland', 'rth'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setFailsafePref(m)}
              className={`px-2 py-0.5 rounded uppercase cursor-pointer ${failsafePref === m ? 'bg-amber-600 text-white font-bold' : 'text-slate-300'}`}
            >
              {m}
            </button>
          ))}
        </div>
      )}

      <div className="absolute bottom-3 right-3 bg-slate-950/92 border border-red-500/40 rounded-xl p-2 w-60">
        <div className="text-[10px] font-mono text-amber-300 mb-1">Tỷ số S/N tại bộ thu UAV</div>
        <canvas ref={snCanvasRef} width={220} height={64} className="w-full h-[64px] bg-slate-900 rounded" />
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 35 - CHẾ ÁP MỀM (2): GIẢ MẠO TÍN HIỆU VỆ TINH (GNSS/GPS SPOOFING)
 * ========================================================================== */
const Slide35Scene: React.FC<SlideSceneProps> = (props) => {
  const [mode, setMode] = useState<'geofence' | 'redirect' | 'vio'>('geofence');
  const [pullOffset, setPullOffset] = useState(0); // 0 to 1 redirect to safe net
  const stateRef = useRef({ mode: 'geofence', pullOffset: 0 });
  stateRef.current = { mode, pullOffset };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 8.0, 13.0], targetPos: [0, 1.8, 1.0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        const sat = makeSatellite(0.75);
        sat.position.set(-4.5, 6.8, -2.5);
        sat.add(createCSS2DLabel('Vệ tinh thật (-130 đến -160 dBm)', 'green', [0, 0.55, 0], props.isLightTheme));
        scene.add(sat);

        // Real green UAV & Red ghost position ("UAV TƯỞNG MÌNH Ở")
        const realUav = makeQuadcopter({ scale: 0.9, accentColor: HUD_COLORS.green });
        realUav.position.set(2.5, 3.6, 5.2);
        realUav.add(createCSS2DLabel('Vị trí THẬT của UAV', 'green', [0, 0.78, 0], props.isLightTheme));
        scene.add(realUav);

        const ghostUav = makeQuadcopter({ scale: 0.9, bodyColor: 0xef4444, accentColor: HUD_COLORS.red });
        ghostUav.position.set(0, 3.6, 0);
        ghostUav.add(createCSS2DLabel('Vị trí UAV TƯỞNG MÌNH Ở (Ảo)', 'red', [0, 0.78, 0], props.isLightTheme));
        scene.add(ghostUav);

        // Safe net zone to redirect into
        const safeZone = new THREE.Mesh(
          new THREE.CylinderGeometry(1.4, 1.4, 0.08, 24),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.green, transparent: true, opacity: 0.45 })
        );
        safeZone.position.set(-6.8, 0.06, 5.0);
        safeZone.add(createCSS2DLabel('Vùng an toàn có lưới', 'green', [0, 0.45, 0], props.isLightTheme));
        scene.add(safeZone);

        // Collateral civil aircraft + large sphere warning
        const civilPlane = makeFixedWing({ scale: 0.9, color: 0xe2e8f0 });
        civilPlane.position.set(-6.0, 5.2, -3.5);
        civilPlane.add(createCSS2DLabel('Tàu bay dân dụng bị sai lệch GNSS!', 'red', [0, 0.8, 0], props.isLightTheme));
        scene.add(civilPlane);

        const spoofSphere = new THREE.Mesh(
          new THREE.SphereGeometry(7.5, 20, 14),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, wireframe: true, transparent: true, opacity: 0.14 })
        );
        spoofSphere.position.set(0, 1.5, 1.0);
        scene.add(spoofSphere);

        // Beams
        const realBeam = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([sat.position.clone(), realUav.position.clone()]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.green })
        );
        const spoofBeam = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 3.6, -1.6), realUav.position.clone()]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.red })
        );
        scene.add(realBeam, spoofBeam);

        return {
          onStepChange: (s) => {
            if (s === 0) setMode('geofence');
            if (s === 1) { setMode('redirect'); setPullOffset(0.8); }
            if (s === 2) setMode('vio');
          },
          onFrame: (_elapsed, delta) => {
            animateQuadRotors(realUav, delta, 20);
            animateQuadRotors(ghostUav, delta, 14);
            const prop = civilPlane.userData.propeller as THREE.Group;
            if (prop) prop.rotation.z += delta * 22;

            const { mode: m, pullOffset: pull } = stateRef.current;
            spoofSphere.visible = m !== 'vio';
            spoofBeam.visible = m !== 'vio';
            ghostUav.visible = m !== 'vio';

            if (m === 'geofence') {
              // Ghost jumps into forbidden airport/compound -> UAV forced to land
              ghostUav.position.set(0, 3.2, -1.2);
              realUav.position.lerp(new THREE.Vector3(2.5, 0.35, 5.2), delta * 1.3);
            } else if (m === 'redirect') {
              ghostUav.position.set(2.5 + pull * 2.5, 3.4, 5.2);
              const rx = THREE.MathUtils.lerp(2.5, -6.8, pull);
              realUav.position.lerp(new THREE.Vector3(rx, pull > 0.85 ? 0.35 : 3.2, 5.0), delta * 2.2);
            } else {
              realUav.position.lerp(new THREE.Vector3(2.5, 3.6, 5.2), delta * 2.0);
            }

            const rAttr = realBeam.geometry.attributes.position as THREE.BufferAttribute;
            rAttr.setXYZ(1, realUav.position.x, realUav.position.y, realUav.position.z);
            rAttr.needsUpdate = true;

            const sAttr = spoofBeam.geometry.attributes.position as THREE.BufferAttribute;
            sAttr.setXYZ(1, realUav.position.x, realUav.position.y, realUav.position.z);
            sAttr.needsUpdate = true;
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setMode('geofence')} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${mode === 'geofence' ? 'bg-red-600 text-white border-red-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          1. Vùng cấm bay ảo (Ép hạ cánh)
        </button>
        <button type="button" onClick={() => setMode('redirect')} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${mode === 'redirect' ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          2. Lệch hướng về Vùng an toàn
        </button>
        <button type="button" onClick={() => setMode('vio')} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${mode === 'vio' ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          Drone dùng VIO/SLAM (Miễn nhiễm)
        </button>
      </div>

      {mode === 'redirect' && (
        <div className="absolute bottom-3 left-3 bg-slate-950/92 border border-emerald-500/40 rounded-xl p-2.5 w-72">
          <div className="text-[11px] font-mono text-emerald-300 mb-1">
            Dịch dần tọa độ giả: {Math.round(pullOffset * 100)}%
          </div>
          <input type="range" min={0} max={1} step={0.05} value={pullOffset} onChange={(e) => setPullOffset(Number(e.target.value))} className="w-full accent-emerald-400 cursor-pointer" />
        </div>
      )}

      <div className="pointer-events-none absolute bottom-3 right-3 bg-slate-950/92 border border-red-500/40 rounded-xl p-2.5 text-[11px] w-60 space-y-1">
        <div className="font-mono text-red-300 font-bold">ĐỒ THỊ CÔNG SUẤT</div>
        <div className="flex items-center gap-2"><span className="w-14 text-emerald-300">Thật:</span><div className="h-2 bg-emerald-500 w-16 rounded" /></div>
        <div className="flex items-center gap-2"><span className="w-14 text-red-300">Giả mạo:</span><div className="h-2 bg-red-500 w-32 rounded" /></div>
        <div className="text-[10px] text-amber-300">Cảnh báo: Có thể ảnh hưởng tàu bay dân dụng tầm thấp!</div>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 36 - CHẾ ÁP MỀM (3): CHIẾM QUYỀN ĐIỀU KHIỂN ĐIỆN TỬ (CYBER TAKEOVER)
 * ========================================================================== */
const Slide36Scene: React.FC<SlideSceneProps> = (props) => {
  const [cStep, setCStep] = useState(0);
  const [customFpvFail, setCustomFpvFail] = useState(false);
  const cyberRef = useRef({ cStep: 0, customFpvFail: false });
  cyberRef.current = { cStep, customFpvFail };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 6.8, 11.8], targetPos: [0, 1.4, 1.8] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        const pilot = makePerson({ scale: 0.72, uniform: 'amber' });
        pilot.position.set(7.2, 0, 7.6);
        const pilotLbl = createCSS2DLabel('Người điều khiển ban đầu', 'amber', [0, 1.8, 0], props.isLightTheme);
        pilot.add(pilotLbl);
        scene.add(pilot);

        const uav = makeQuadcopter({ scale: 0.95, accentColor: HUD_COLORS.amber });
        uav.position.set(3.2, 3.6, 5.2);
        const uavLbl = createCSS2DLabel('UAV mục tiêu', 'amber', [0, 0.8, 0], props.isLightTheme);
        uav.add(uavLbl);
        scene.add(uav);

        const safePad = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.08, 2.2),
          new THREE.MeshStandardMaterial({ color: HUD_COLORS.green, emissive: 0x15803d, emissiveIntensity: 0.4 })
        );
        safePad.position.set(-2.5, 0.06, 2.2);
        safePad.add(createCSS2DLabel('Safe Zone (Thu thập chứng cứ)', 'green', [0, 0.5, 0], props.isLightTheme));
        scene.add(safePad);

        const pilotLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(7.2, 1.1, 7.6), uav.position.clone()]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.cyan })
        );
        const cuasLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-5.2, 1.3, 3.0), uav.position.clone()]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.green })
        );
        scene.add(pilotLine, cuasLine);

        return {
          onStepChange: (s) => setCStep(Math.min(3, Math.max(0, s))),
          onFrame: (_elapsed, delta) => {
            animateQuadRotors(uav, delta, 20);
            const { cStep: st, customFpvFail: fail } = cyberRef.current;

            if (fail) {
              pilotLine.visible = true;
              cuasLine.visible = false;
              uav.position.lerp(new THREE.Vector3(3.2, 3.6, 5.2), delta * 2);
              uavLbl.element.textContent = 'FPV tự chế / giao thức riêng -> THẤT BẠI (Chưa giải mã)!';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--red';
              return;
            }

            if (st === 0) {
              pilotLine.visible = true;
              cuasLine.visible = true;
              uav.position.lerp(new THREE.Vector3(3.2, 3.6, 5.2), delta * 2);
              uavLbl.element.textContent = '1. Trinh sát thụ động MAC/Serial/Phiên';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--cyan';
            } else if (st === 1) {
              pilotLine.visible = false;
              cuasLine.visible = true;
              uavLbl.element.textContent = '2. Gửi De-auth cắt tay cầm (Ổ khóa mở)';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--amber';
            } else if (st === 2) {
              pilotLine.visible = false;
              cuasLine.visible = true;
              uav.position.lerp(new THREE.Vector3(-1.2, 2.8, 3.0), delta * 1.4);
              uavLbl.element.textContent = '3. Handshake giả lập -> Chiếm quyền!';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--green';
            } else {
              pilotLine.visible = false;
              cuasLine.visible = true;
              uav.position.lerp(new THREE.Vector3(-2.5, 0.35, 2.2), delta * 1.6);
              uavLbl.element.textContent = '4. Hạ cánh an toàn giữ nguyên Log!';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--green';
            }

            const pAttr = pilotLine.geometry.attributes.position as THREE.BufferAttribute;
            pAttr.setXYZ(1, uav.position.x, uav.position.y, uav.position.z);
            pAttr.needsUpdate = true;
            const cAttr = cuasLine.geometry.attributes.position as THREE.BufferAttribute;
            cAttr.setXYZ(1, uav.position.x, uav.position.y, uav.position.z);
            cAttr.needsUpdate = true;
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        {[
          '1. Nghe lén danh tính',
          '2. Ngắt tay cầm (De-auth)',
          '3. Chiếm quyền (Handshake)',
          '4. Hạ Safe Zone',
        ].map((lbl, i) => (
          <button
            key={lbl}
            type="button"
            onClick={() => { setCustomFpvFail(false); setCStep(i); }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              cStep === i && !customFpvFail ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            {lbl}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setCustomFpvFail((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
            customFpvFail ? 'bg-red-600 text-white border-red-400' : 'bg-slate-950/90 text-amber-300 border-amber-500/50'
          }`}
        >
          FPV tự chế / giao thức riêng
        </button>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 37 - CHẾ ÁP CỨNG (1): BẪY LƯỚI CƠ HỌC
 * ========================================================================== */
const Slide37Scene: React.FC<SlideSceneProps> = (props) => {
  const [netMode, setNetMode] = useState<'netgun' | 'interceptor' | 'fastfpv'>('netgun');
  const [outOfRange, setOutOfRange] = useState(false);
  const netRef = useRef({ netMode: 'netgun', outOfRange: false, fireTime: 0 });
  netRef.current.netMode = netMode;
  netRef.current.outOfRange = outOfRange;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 6.2, 11.2], targetPos: [1.5, 2.0, 2.5] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        const netGun = makeNetGun(1.0);
        netGun.position.set(0.8, 1.15, 3.8);
        scene.add(netGun);

        const targetUav = makeQuadcopter({ scale: 0.95, accentColor: HUD_COLORS.amber });
        targetUav.position.set(3.2, 2.8, 5.2);
        const uavLbl = createCSS2DLabel('Mục tiêu trong tầm 20–50 m', 'amber', [0, 0.8, 0], props.isLightTheme);
        targetUav.add(uavLbl);
        scene.add(targetUav);

        // Net mesh + parachute
        const netMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 10, 8),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.green, wireframe: true })
        );
        scene.add(netMesh);

        const chute = new THREE.Mesh(
          new THREE.SphereGeometry(0.75, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: HUD_COLORS.amber, side: THREE.DoubleSide })
        );
        chute.position.set(0, 1.0, 0);
        targetUav.add(chute);

        // Interceptor Drone (Mode 2)
        const hunter = makeQuadcopter({ scale: 1.1, accentColor: HUD_COLORS.green });
        hunter.position.set(-2.5, 4.5, 2.5);
        hunter.add(createCSS2DLabel('UAV săn Drone (Interceptor)', 'green', [0, 0.8, 0], props.isLightTheme));
        scene.add(hunter);

        // 20-50m ground range ring
        const rangeRing = new THREE.Mesh(
          new THREE.RingGeometry(3.8, 4.0, 32),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.green, side: THREE.DoubleSide })
        );
        rangeRing.rotation.x = -Math.PI / 2;
        rangeRing.position.set(0.8, 0.06, 3.8);
        rangeRing.add(createCSS2DLabel('Giới hạn súng lưới: 20–50 m', 'green', [3.2, 0.2, 0], props.isLightTheme));
        scene.add(rangeRing);

        return {
          onStepChange: (s) => {
            if (s === 0) setNetMode('netgun');
            if (s === 1) setNetMode('interceptor');
            if (s === 2) setNetMode('fastfpv');
          },
          onFrame: (elapsed, delta) => {
            const { netMode: m, outOfRange: oor } = netRef.current;
            const cycle = (elapsed * 0.32) % 1;

            hunter.visible = m === 'interceptor';
            animateQuadRotors(hunter, delta, 24);

            if (m === 'netgun') {
              const distX = oor ? 6.8 : 3.2;
              if (oor) {
                animateQuadRotors(targetUav, delta, 20);
                targetUav.position.set(distX, 3.4, 5.2);
                netMesh.position.lerpVectors(new THREE.Vector3(0.8, 1.3, 3.8), new THREE.Vector3(4.2, 1.8, 4.5), cycle);
                chute.visible = false;
                uavLbl.element.textContent = 'Ngoài tầm > 50 m -> Lưới không tới!';
                uavLbl.element.className = 'uav-3d-label uav-3d-label--red';
              } else {
                const captured = cycle > 0.4;
                animateQuadRotors(targetUav, delta, captured ? 0 : 20);
                targetUav.position.set(distX, captured ? THREE.MathUtils.lerp(2.8, 0.4, (cycle - 0.4) / 0.6) : 2.8, 5.2);
                netMesh.position.lerpVectors(new THREE.Vector3(0.8, 1.3, 3.8), targetUav.position, Math.min(1, cycle / 0.4));
                chute.visible = captured;
                uavLbl.element.textContent = captured ? 'Lưới cuốn motor + Dù hãm hạ an toàn!' : 'Đạn lưới CO2 phóng tới...';
                uavLbl.element.className = 'uav-3d-label uav-3d-label--green';
              }
            } else if (m === 'interceptor') {
              chute.visible = false;
              const phase = cycle;
              if (phase < 0.45) {
                targetUav.position.set(3.2, 3.2, 5.2);
                hunter.position.lerpVectors(new THREE.Vector3(-2.0, 4.5, 2.0), new THREE.Vector3(3.2, 3.9, 5.2), phase / 0.45);
                netMesh.position.copy(hunter.position).add(new THREE.Vector3(0, -0.5, 0));
                animateQuadRotors(targetUav, delta, 20);
              } else {
                const p = (phase - 0.45) / 0.55;
                const pos = new THREE.Vector3().lerpVectors(new THREE.Vector3(3.2, 3.2, 5.2), new THREE.Vector3(-3.0, 1.2, 1.5), p);
                targetUav.position.copy(pos);
                hunter.position.copy(pos).add(new THREE.Vector3(0, 0.9, 0));
                netMesh.position.copy(pos);
                uavLbl.element.textContent = 'UAV săn drone bắt sống & cẩu về bãi tập kết';
              }
            } else {
              // Fast FPV dodging net
              chute.visible = false;
              animateQuadRotors(targetUav, delta, 34);
              targetUav.position.set(3.2 + Math.sin(elapsed * 5.2) * 2.8, 3.0 + Math.cos(elapsed * 4.5) * 0.6, 5.2);
              netMesh.position.lerpVectors(new THREE.Vector3(0.8, 1.3, 3.8), new THREE.Vector3(3.2, 3.0, 5.2), cycle);
              uavLbl.element.textContent = 'FPV tốc độ cao lướt nhanh -> Lưới bắn trượt!';
              uavLbl.element.className = 'uav-3d-label uav-3d-label--red';
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => { setNetMode('netgun'); setOutOfRange(false); }} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${netMode === 'netgun' && !outOfRange ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          1. Súng bắn lưới (20–50 m)
        </button>
        <button type="button" onClick={() => { setNetMode('netgun'); setOutOfRange(true); }} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${netMode === 'netgun' && outOfRange ? 'bg-red-600 text-white border-red-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          Thử ngoài cự ly (&gt;50 m)
        </button>
        <button type="button" onClick={() => setNetMode('interceptor')} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${netMode === 'interceptor' ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          2. UAV săn Drone
        </button>
        <button type="button" onClick={() => setNetMode('fastfpv')} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${netMode === 'fastfpv' ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          FPV tốc độ cao (Trượt)
        </button>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 38 - CHẾ ÁP CỨNG (2): VŨ KHÍ NĂNG LƯỢNG ĐỊNH HƯỚNG (DEW: HEL & HPM)
 * ========================================================================== */
const Slide38Scene: React.FC<SlideSceneProps> = (props) => {
  const [dewTab, setDewTab] = useState<'laser' | 'hpm'>('laser');
  const [weatherBad, setWeatherBad] = useState(false);
  const [heatSec, setHeatSec] = useState(0);

  const dewRef = useRef({ dewTab: 'laser', weatherBad: false });
  dewRef.current = { dewTab, weatherBad };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 6.8, 11.8], targetPos: [0, 2.0, 1.5] }}
      onSetup={(stage, stateRef) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        const laserTurret = makeLaserTurret(1.0);
        laserTurret.position.set(-1.8, 3.55, 0.5);
        scene.add(laserTurret);

        const hpmDish = makeHPMDish(1.0);
        hpmDish.position.set(1.8, 3.55, 0.5);
        scene.add(hpmDish);

        // Single target for Laser
        const singleUav = makeQuadcopter({ scale: 1.0, accentColor: HUD_COLORS.amber });
        singleUav.position.set(-1.5, 4.4, 5.2);
        const laserHotspot = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 12, 12),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, transparent: true, opacity: 0.85 })
        );
        singleUav.add(laserHotspot);
        scene.add(singleUav);

        const laserBeamGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-1.8, 4.1, 0.5),
          singleUav.position.clone(),
        ]);
        const laserBeam = new THREE.Line(laserBeamGeo, new THREE.LineBasicMaterial({ color: HUD_COLORS.red }));
        scene.add(laserBeam);

        // 12-drone swarm for HPM
        const swarmCount = stateRef.current.isLiteMode ? 8 : 12;
        const swarmDrones = Array.from({ length: swarmCount }, (_, i) => {
          const d = makeQuadcopter({ scale: 0.55, accentColor: HUD_COLORS.amber });
          d.position.set((i % 4 - 1.5) * 1.4 + 2.0, 3.4 + Math.floor(i / 4) * 0.9, 5.0 + (i % 3) * 0.8);
          scene.add(d);
          return d;
        });

        const hpmCone = new THREE.Mesh(
          new THREE.ConeGeometry(3.2, 6.5, 20, 1, true),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.amber, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
        );
        hpmCone.position.set(2.0, 4.0, 3.8);
        hpmCone.rotation.x = (Math.PI / 2) + Math.PI;
        scene.add(hpmCone);

        let uiTick = 0;

        return {
          onStepChange: (s) => setDewTab(s >= 1 ? 'hpm' : 'laser'),
          onFrame: (elapsed, delta) => {
            const { dewTab: tab, weatherBad: bad } = dewRef.current;
            const isLaser = tab === 'laser';

            laserTurret.visible = isLaser;
            singleUav.visible = isLaser;
            laserBeam.visible = isLaser;
            hpmDish.visible = !isLaser;
            hpmCone.visible = !isLaser;
            swarmDrones.forEach((d) => {
              d.visible = !isLaser;
            });

            if (isLaser) {
              const duration = bad ? 7.0 : 3.5;
              const t = elapsed % (duration + 2.0);
              const burned = t >= duration;
              animateQuadRotors(singleUav, delta, burned ? 0 : 22);
              singleUav.position.y = burned ? THREE.MathUtils.lerp(singleUav.position.y, 0.35, delta * 2.2) : 4.4;
              laserHotspot.scale.setScalar(0.5 + Math.min(1, t / duration) * 1.6);
              (laserBeam.material as THREE.LineBasicMaterial).opacity = bad ? 0.35 : 0.95;

              const arr = laserBeamGeo.attributes.position as THREE.BufferAttribute;
              arr.setXYZ(1, singleUav.position.x, singleUav.position.y, singleUav.position.z);
              arr.needsUpdate = true;

              uiTick++;
              if (uiTick % 5 === 0) setHeatSec(Number(Math.min(duration, t).toFixed(1)));
            } else {
              const cycle = (elapsed * 0.25) % 1;
              swarmDrones.forEach((d, idx) => {
                const disabled = cycle > 0.25 + idx * 0.04;
                animateQuadRotors(d, delta, disabled ? 0 : 22);
                const baseY = 3.4 + Math.floor(idx / 4) * 0.9;
                d.position.y = disabled ? Math.max(0.35, d.position.y - delta * 2.4) : baseY;
              });
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setDewTab('laser')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${dewTab === 'laser' ? 'bg-red-600 text-white border-red-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          1. Laser HEL (2–30 kW, từng chiếc)
        </button>
        <button type="button" onClick={() => setDewTab('hpm')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${dewTab === 'hpm' ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          2. Vi ba HPM (Diệt bầy 12 drone)
        </button>
        {dewTab === 'laser' && (
          <button type="button" onClick={() => setWeatherBad((v) => !v)} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${weatherBad ? 'bg-slate-600 text-white border-slate-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
            {weatherBad ? 'Đang có Sương mù / Mưa (Suy giảm)' : 'Thử Sương mù / Mưa'}
          </button>
        )}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-slate-950/92 border border-slate-700 rounded-xl p-2.5 text-[11px] flex flex-col sm:flex-row justify-between gap-2">
        {dewTab === 'laser' ? (
          <div className="text-red-300 font-mono font-bold">
            Thời gian chiếu nhiệt: {heatSec.toFixed(1)} s {weatherBad ? '(Suy giảm do sương mù/mưa)' : '(Ngưỡng phá hủy 2–5 giây)'}
          </div>
        ) : (
          <div className="text-amber-300 font-mono font-bold">
            Nón xung HPM góc rộng → Cháy hỏng mạch FC/IMU/ESC cả bầy đàn tức thì
          </div>
        )}
        <div className="text-slate-300">
          So sánh: <strong>Laser HEL</strong> (từng mục tiêu, nhạy thời tiết) vs <strong>HPM</strong> (diệt cả bầy, cồng kềnh, hao điện).
        </div>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 39 - CHẾ ÁP CỨNG (3): VŨ KHÍ ĐỘNG NĂNG VÀ HỎA LỰC PHÒNG KHÔNG
 * ========================================================================== */
const Slide39Scene: React.FC<SlideSceneProps> = (props) => {
  const [kinTab, setKinTab] = useState<'kamikaze' | 'shotgun' | 'ahead'>('kamikaze');
  const kinRef = useRef(kinTab);
  kinRef.current = kinTab;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 6.2, 11.4], targetPos: [0, 2.2, 2.5] }}
      onSetup={(stage, stateRef) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        const targetUav = makeQuadcopter({ scale: 0.95, accentColor: HUD_COLORS.amber });
        targetUav.position.set(2.8, 3.6, 5.2);
        scene.add(targetUav);

        // Tab 1: Kamikaze interceptor
        const kami = makeQuadcopter({ scale: 0.75, accentColor: HUD_COLORS.green });
        kami.add(createCSS2DLabel('UAV đánh chặn cảm tử (AI)', 'green', [0, 0.7, 0], props.isLightTheme));
        scene.add(kami);

        // Tab 2: Shotgun <100m cone + Multi-rifle conceptual linked mount
        const multiRifle = new THREE.Group();
        multiRifle.position.set(-1.5, 3.55, 0.5);
        const mountBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        multiRifle.add(mountBase);
        for (let i = -1; i <= 1; i++) {
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 8), new THREE.MeshStandardMaterial({ color: 0x64748b }));
          barrel.rotation.x = Math.PI / 2.6;
          barrel.position.set(i * 0.14, 0.45, 0.35);
          multiRifle.add(barrel);
        }
        multiRifle.add(createCSS2DLabel('Minh họa tổ hợp súng liên kết đồng hướng', 'green', [0, 1.0, 0], props.isLightTheme));
        scene.add(multiRifle);

        // Nón tán xạ hỏa lực đạn ghém màu đỏ: đảo ngược hướng 180° với đầu nhọn xuất phát từ nòng tổ hợp súng và tỏa rộng về phía mục tiêu UAV
        const gunMuzzlePos = new THREE.Vector3(-1.45, 4.0, 1.15);
        const droneTargetPos = new THREE.Vector3(1.8, 3.4, 4.4);
        const coneDir = new THREE.Vector3().subVectors(droneTargetPos, gunMuzzlePos);
        const coneDist = coneDir.length();
        const coneMid = new THREE.Vector3().addVectors(gunMuzzlePos, droneTargetPos).multiplyScalar(0.5);

        const shotCone = new THREE.Mesh(
          new THREE.ConeGeometry(1.4, coneDist, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
        );
        shotCone.position.copy(coneMid);
        shotCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), coneDir.clone().normalize());
        scene.add(shotCone);

        // Tab 3: AHEAD 30-35mm tungsten pellet screen
        const pCount = stateRef.current.isLiteMode ? 48 : 96;
        const aheadGeo = new THREE.BufferGeometry();
        const aArr = new Float32Array(pCount * 3);
        for (let i = 0; i < pCount; i++) {
          aArr[i * 3] = 2.8 + (Math.random() - 0.5) * 2.2;
          aArr[i * 3 + 1] = 3.6 + (Math.random() - 0.5) * 1.6;
          aArr[i * 3 + 2] = 5.2 + (Math.random() - 0.5) * 1.6;
        }
        aheadGeo.setAttribute('position', new THREE.BufferAttribute(aArr, 3));
        const aheadCloud = new THREE.Points(aheadGeo, new THREE.PointsMaterial({ color: HUD_COLORS.amber, size: 0.1 }));
        scene.add(aheadCloud);

        const aheadLabelAnchor = new THREE.Group();
        aheadLabelAnchor.position.set(2.8, 4.9, 5.2);
        aheadLabelAnchor.add(createCSS2DLabel('Màn bi vonfram đạn AHEAD (30–35 mm)', 'red', [0, 0, 0], props.isLightTheme));
        scene.add(aheadLabelAnchor);

        return {
          onStepChange: (s) => {
            if (s === 0) setKinTab('kamikaze');
            if (s === 1) setKinTab('shotgun');
            if (s === 2) setKinTab('ahead');
          },
          onFrame: (elapsed, delta) => {
            const tab = kinRef.current;
            const cyc = (elapsed * 0.4) % 1;
            const hit = cyc > 0.65;

            kami.visible = tab === 'kamikaze';
            multiRifle.visible = tab === 'shotgun';
            shotCone.visible = tab === 'shotgun';
            aheadCloud.visible = tab === 'ahead';
            aheadLabelAnchor.visible = tab === 'ahead';

            animateQuadRotors(targetUav, delta, hit ? 0 : 22);
            animateQuadRotors(kami, delta, 28);

            if (tab === 'kamikaze') {
              targetUav.position.set(2.8, hit ? THREE.MathUtils.lerp(3.6, 0.4, (cyc - 0.65) / 0.35) : 3.6, 5.2);
              kami.position.lerpVectors(new THREE.Vector3(-2.5, 3.8, 1.5), targetUav.position, Math.min(1, cyc / 0.65));
            } else if (tab === 'shotgun') {
              targetUav.position.set(1.8, hit ? THREE.MathUtils.lerp(3.4, 0.4, (cyc - 0.65) / 0.35) : 3.4, 4.4);
            } else {
              targetUav.position.set(THREE.MathUtils.lerp(5.2, 1.8, cyc), hit ? 1.5 : 3.6, 5.2);
              aheadCloud.scale.setScalar(0.5 + cyc * 0.8);
            }
          },
        };
      }}
    >
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setKinTab('kamikaze')} className={`pointer-events-auto px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${kinTab === 'kamikaze' ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          1. Drone cảm tử đánh chặn
        </button>
        <button type="button" onClick={() => setKinTab('shotgun')} className={`pointer-events-auto px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${kinTab === 'shotgun' ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          2. Đạn ghém &lt;100 m / Tổ hợp liên kết
        </button>
        <button type="button" onClick={() => setKinTab('ahead')} className={`pointer-events-auto px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${kinTab === 'ahead' ? 'bg-red-600 text-white border-red-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          3. Pháo đạn thông minh AHEAD (30–35 mm)
        </button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-red-950/90 border border-red-500/60 rounded-xl px-3.5 py-2 text-xs text-red-100 font-semibold text-center">
        CHỈ DÙNG KHI ĐỦ ĐIỀU KIỆN PHÁP LÝ (Điều 33 Luật Phòng không nhân dân 49/2024/QH15)
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 40 - TỔNG HỢP: LỰA CHỌN BIỆN PHÁP THEO TÌNH HUỐNG (MA TRẬN 5x6)
 * ========================================================================== */
const MATRIX_UAVS = [
  { id: 'rf_comm', label: '1. UAV dùng RF thương mại' },
  { id: 'auto_gps', label: '2. UAV tự hành chỉ dựa GPS' },
  { id: 'vio_ins', label: '3. UAV VIO/SLAM hoặc INS thuần' },
  { id: 'fiber', label: '4. Drone cáp quang (Fiber)' },
  { id: 'armed', label: '5. UAV mang chất nổ / khu đông dân' },
];

const MATRIX_MEASURES = [
  { id: 'rf_jam', label: 'RF Jamming' },
  { id: 'spoof', label: 'GNSS Spoofing' },
  { id: 'cyber', label: 'Cyber Takeover' },
  { id: 'net', label: 'Bẫy lưới' },
  { id: 'dew', label: 'Laser / HPM' },
  { id: 'kinetic', label: 'Động năng' },
];

const MATRIX_EVAL: Record<string, Record<string, { ok: boolean; reason: string }>> = {
  rf_comm: {
    rf_jam: { ok: true, reason: 'HIỆU QUẢ: Cắt liên kết RF, ép Hover/RTH/Auto-Land.' },
    spoof: { ok: true, reason: 'HIỆU QUẢ: Có thể kích hoạt vùng cấm ảo hoặc dẫn hướng.' },
    cyber: { ok: true, reason: 'HIỆU QUẢ CAO: Nếu có giao thức, hạ cánh an toàn giữ nguyên chứng cứ.' },
    net: { ok: true, reason: 'HIỆU QUẢ (tầm ngắn 20–50 m): Giữ nguyên hiện trạng.' },
    dew: { ok: true, reason: 'HIỆU QUẢ: Nhưng tốn kém và cần thận trọng vùng đông dân.' },
    kinetic: { ok: false, reason: 'HẠN CHẾ: Chỉ dùng khi uy hiếp nghiêm trọng theo Điều 33.' },
  },
  auto_gps: {
    rf_jam: { ok: false, reason: 'VÔ HIỆU: Bay tự hành không dùng sóng điều khiển RF (trừ khi kết hợp phá GNSS).' },
    spoof: { ok: true, reason: 'HIỆU QUẢ: Đánh lừa bộ thu GNSS làm lệch hướng hoặc ép hạ cánh.' },
    cyber: { ok: false, reason: 'VÔ HIỆU: Không duy trì liên kết điều khiển RF để chiếm phiên.' },
    net: { ok: true, reason: 'HIỆU QUẢ (20–50 m): Khống chế cơ học cánh quạt.' },
    dew: { ok: true, reason: 'HIỆU QUẢ: Phá hủy cấu trúc (HEL) hoặc mạch điện tử (HPM).' },
    kinetic: { ok: true, reason: 'HIỆU QUẢ khi đủ điều kiện pháp lý Điều 33.' },
  },
  vio_ins: {
    rf_jam: { ok: false, reason: 'VÔ HIỆU: Tự dẫn đường không phụ thuộc sóng RF hay GPS.' },
    spoof: { ok: false, reason: 'VÔ HIỆU: Dẫn đường quang học VIO/SLAM hoặc quán tính INS bỏ qua GPS giả.' },
    cyber: { ok: false, reason: 'VÔ HIỆU: Không dùng liên kết RC thương mại.' },
    net: { ok: true, reason: 'HIỆU QUẢ (20–50 m): Bắt giữ trực tiếp bằng lưới.' },
    dew: { ok: true, reason: 'HIỆU QUẢ: Laser đốt cánh/pin hoặc HPM phá mạch FC/IMU.' },
    kinetic: { ok: true, reason: 'HIỆU QUẢ khi đủ điều kiện pháp lý Điều 33.' },
  },
  fiber: {
    rf_jam: { ok: false, reason: 'VÔ HIỆU HOÀN TOÀN: Tín hiệu truyền trong sợi cáp quang.' },
    spoof: { ok: false, reason: 'VÔ HIỆU: Người lái điều khiển trực tiếp qua video cáp quang.' },
    cyber: { ok: false, reason: 'VÔ HIỆU: Không có sóng vô tuyến để nghe lén hoặc De-auth.' },
    net: { ok: true, reason: 'HIỆU QUẢ (20–50 m): Cuốn cánh quạt và cáp quang.' },
    dew: { ok: true, reason: 'HIỆU QUẢ: Laser/HPM diệt mục tiêu không phụ thuộc kênh RF.' },
    kinetic: { ok: true, reason: 'HIỆU QUẢ (Đạn ghém/Kamikaze/AHEAD theo Điều 33).' },
  },
  armed: {
    rf_jam: { ok: false, reason: 'RỦI RO: Có thể làm rơi/trôi mất kiểm soát trong khu đông dân hoặc gây nhiễu thân thiện.' },
    spoof: { ok: false, reason: 'CHẬM / RỦI RO: Khó kiểm soát vùng ảnh hưởng tại khu đông dân cư.' },
    cyber: { ok: true, reason: 'ƯU TIÊN nếu có giao thức: Hạ cánh nhẹ tại Safe Zone tránh kích nổ.' },
    net: { ok: true, reason: 'ƯU TIÊN HÀNG ĐẦU tại khu đông dân: Dù hãm giữ nguyên tải, tránh kích nổ & mảnh văng.' },
    dew: { ok: false, reason: 'THẬN TRỌNG: Đốt nổ pin/vật liệu nổ trên cao gây nguy hiểm khu đông dân.' },
    kinetic: { ok: true, reason: 'HARD-KILL theo Điều 33 nếu đe dọa tính mạng tức thì (ưu tiên phương án ít mảnh văng nhất).' },
  },
};

const Slide40Scene: React.FC<SlideSceneProps> = (props) => {
  const [uavId, setUavId] = useState('rf_comm');
  const [measureId, setMeasureId] = useState('cyber');
  const verdict = MATRIX_EVAL[uavId][measureId];

  const vRef = useRef({ ok: verdict.ok, measureId });
  vRef.current = { ok: verdict.ok, measureId };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 6.8, 11.4], targetPos: [0, 1.8, 1.5] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        const uav = makeQuadcopter({ scale: 0.95, accentColor: HUD_COLORS.amber });
        uav.position.set(2.5, 3.6, 5.2);
        const lbl = createCSS2DLabel('Mô phỏng kết quả', 'cyan', [0, 0.85, 0], props.isLightTheme);
        uav.add(lbl);
        scene.add(uav);

        const effectLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.8, 1.2, 3.8), uav.position.clone()]),
          new THREE.LineBasicMaterial({ color: HUD_COLORS.green })
        );
        scene.add(effectLine);

        return {
          onFrame: (elapsed, delta) => {
            const { ok } = vRef.current;
            animateQuadRotors(uav, delta, ok ? 6 : 24);
            (effectLine.material as THREE.LineBasicMaterial).color.setHex(ok ? HUD_COLORS.green : HUD_COLORS.red);

            if (ok) {
              uav.position.y = THREE.MathUtils.lerp(uav.position.y, 0.5 + ((elapsed * 0.5) % 1) * 0.1, delta * 2);
              lbl.element.textContent = 'THÀNH CÔNG: Đã vô hiệu hóa!';
              lbl.element.className = 'uav-3d-label uav-3d-label--green';
            } else {
              uav.position.y = 3.6 + Math.sin(elapsed * 2) * 0.15;
              lbl.element.textContent = 'KHÔNG HIỆU QUẢ / KHÔNG PHÙ HỢP!';
              lbl.element.className = 'uav-3d-label uav-3d-label--red';
            }
            const arr = effectLine.geometry.attributes.position as THREE.BufferAttribute;
            arr.setXYZ(1, uav.position.x, uav.position.y, uav.position.z);
            arr.needsUpdate = true;
          },
        };
      }}
    >
      {/* Interactive 5x6 Decision Matrix */}
      <div className="absolute top-2 left-2 right-2 bg-slate-950/94 border border-slate-700 rounded-xl p-2 text-[11px] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="text-cyan-300 border-b border-slate-800">
              <th className="py-1 pr-2">Loại UAV \ Biện pháp</th>
              {MATRIX_MEASURES.map((m) => (
                <th key={m.id} className="px-1.5 py-1 text-center whitespace-nowrap">{m.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MATRIX_UAVS.map((u) => (
              <tr key={u.id} className="border-b border-slate-800/60">
                <td className="py-1 pr-2 font-medium text-slate-200 whitespace-nowrap">{u.label}</td>
                {MATRIX_MEASURES.map((m) => {
                  const cell = MATRIX_EVAL[u.id][m.id];
                  const isSel = uavId === u.id && measureId === m.id;
                  return (
                    <td key={m.id} className="p-0.5 text-center">
                      <button
                        type="button"
                        onClick={() => { setUavId(u.id); setMeasureId(m.id); }}
                        className={`w-full py-0.5 px-1.5 rounded font-bold cursor-pointer border ${
                          isSel ? 'ring-2 ring-white ' : ''
                        }${cell.ok ? 'bg-emerald-950/90 text-emerald-300 border-emerald-600/50' : 'bg-red-950/90 text-red-300 border-red-600/50'}`}
                      >
                        {cell.ok ? '✓' : '✕'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={`pointer-events-none absolute bottom-3 left-3 right-3 rounded-xl px-3.5 py-2 text-xs border ${verdict.ok ? 'bg-emerald-950/95 border-emerald-500 text-emerald-100' : 'bg-red-950/95 border-red-500 text-red-100'}`}>
        <strong>{MATRIX_UAVS.find((x) => x.id === uavId)?.label} + {MATRIX_MEASURES.find((x) => x.id === measureId)?.label}: </strong>
        {verdict.reason}
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 41 - THẢO LUẬN TÌNH HUỐNG: "FLYCAM TRÊN NÓC NHÀ ĐỐI DIỆN"
 * ========================================================================== */
const ANALYSIS_HINTS = [
  '1. Nhận diện nhanh: Quan sát, ghi nhận đặc điểm (kích thước, màu sắc, hướng camera, vị trí lơ lửng, tiếng vo ve) và ghi nhận dấu hiệu người điều khiển gần đó.',
  '2. Báo cáo và hiệp đồng: Báo cáo ngay chỉ huy trực tiếp và lực lượng bảo vệ vòng trong – vòng ngoài để phối hợp xác minh, kiểm tra khu vực nhà đối diện.',
  '3. Xử lý theo Điều 33 & An toàn: Chọn vị trí đứng có che chắn tránh vật rơi; không tự ý hành động gây nguy hiểm cho dân thường; thực hiện theo đúng quy trình chốt của đơn vị.',
];

const Slide41Scene: React.FC<SlideSceneProps> = (props) => {
  const [audioOn, setAudioOn] = useState(false);
  const [timerSec, setTimerSec] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);
  const [sopDraft, setSopDraft] = useState('');
  const [sopPinned, setSopPinned] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      droneBuzzSynth.stop();
    };
  }, []);

  useEffect(() => {
    if (!timerRunning || timerSec <= 0) return;
    const id = window.setInterval(() => {
      setTimerSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerSec]);

  const toggleAudio = () => {
    if (audioOn) {
      droneBuzzSynth.stop();
      setAudioOn(false);
    } else {
      const started = droneBuzzSynth.start();
      setAudioOn(started);
    }
  };

  const mins = String(Math.floor(timerSec / 60)).padStart(2, '0');
  const secs = String(timerSec % 60).padStart(2, '0');

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0.8, 1.9, 4.6], targetPos: [2.2, 3.6, 10.6] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: false });
        scene.add(site.root);

        // Flycam hovering over the opposite house roof
        const flycam = makeQuadcopter({ scale: 0.85, accentColor: HUD_COLORS.amber });
        flycam.position.set(2.2, 4.1, 10.4);
        flycam.add(createCSS2DLabel('Flycam lơ lửng trên nóc nhà đối diện', 'amber', [0, 0.78, 0], props.isLightTheme));
        scene.add(flycam);

        site.guardPerson.add(createCSS2DLabel('Vị trí chiến sĩ gác cổng', 'green', [0, 1.8, 0], props.isLightTheme));

        return {
          onFrame: (elapsed, delta) => {
            animateQuadRotors(flycam, delta, 22);
            flycam.position.y = 4.1 + Math.sin(elapsed * 2.1) * 0.14;
            flycam.position.x = 2.2 + Math.cos(elapsed * 0.8) * 0.35;
          },
        };
      }}
    >
      {/* Top toolbar: Buzz Audio (default OFF) + Countdown timer */}
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={toggleAudio}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
              audioOn ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-200 border-slate-700'
            }`}
          >
            {audioOn ? 'Đang bật tiếng vo ve (Tắt)' : 'Bật tiếng vo ve (Mặc định tắt)'}
          </button>

          <div className="flex items-center gap-1 bg-slate-950/92 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono">
            <span className="text-cyan-300 font-bold mr-1">{mins}:{secs}</span>
            {[3, 5, 10].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => { setTimerSec(m * 60); setTimerRunning(false); }}
                className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                {m}p
              </button>
            ))}
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className={`px-2 py-0.5 rounded font-bold cursor-pointer ${timerRunning ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}
            >
              {timerRunning ? 'Dừng' : 'Chạy'}
            </button>
          </div>
        </div>

        <div className="flex gap-1">
          {[1, 2, 3].map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setHintLevel((prev) => (prev === lv ? 0 : lv))}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                hintLevel >= lv ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
              }`}
            >
              Gợi ý {lv}
            </button>
          ))}
        </div>
      </div>

      {/* Hints & Unit SOP Pin Box */}
      <div className="absolute bottom-3 left-3 right-3 bg-slate-950/94 border border-slate-700 rounded-xl p-2.5 text-xs space-y-2">
        {hintLevel > 0 && (
          <div className="space-y-1 text-cyan-200 border-b border-slate-800 pb-2">
            {ANALYSIS_HINTS.slice(0, hintLevel).map((h) => (
              <div key={h}>{h}</div>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2 items-stretch">
          <textarea
            rows={2}
            value={sopDraft}
            onChange={(e) => setSopDraft(e.target.value)}
            placeholder="Giảng viên nhập / dán quy trình chuẩn của đơn vị khi chốt thảo luận..."
            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400 resize-none"
          />
          <button
            type="button"
            onClick={() => setSopPinned(sopDraft.trim() || null)}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer shrink-0"
          >
            Chốt quy trình
          </button>
        </div>
      </div>

      {sopPinned && (
        <div className="absolute inset-x-6 top-16 bg-emerald-950/96 border-2 border-emerald-400 rounded-2xl p-4 shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-emerald-300 uppercase">Quy trình chốt của đơn vị</span>
            <button type="button" onClick={() => setSopPinned(null)} className="px-2 py-0.5 rounded bg-slate-800 text-xs text-slate-200 cursor-pointer">
              Thu gọn
            </button>
          </div>
          <p className="text-base font-semibold text-white whitespace-pre-wrap leading-relaxed">{sopPinned}</p>
        </div>
      )}
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 42 - ÔN TẬP VÀ KẾT LUẬN (10 CÂU HỎI + TÀI LIỆU THAM KHẢO + FINALE 3D)
 * ========================================================================== */
const REVIEW_QUIZ: SlideQuizItem[] = [
  {
    id: 1,
    question: 'UAV được định nghĩa chính xác là gì?',
    options: [
      { key: 'A', text: 'Chỉ gồm máy bay điều khiển từ xa bằng tay cầm' },
      { key: 'B', text: 'Phương tiện bay hoạt động không có phi công ngồi trong buồng lái (điều khiển từ xa hoặc tự động)' },
      { key: 'C', text: 'Thiết bị bay gắn camera dân dụng trên 25 kg' },
      { key: 'D', text: 'Chỉ bao gồm các loại quadcopter 4 cánh' },
    ],
    correct: 'B',
    explanation: 'UAV là phương tiện bay không có phi công ngồi trong buồng lái, có thể điều khiển từ xa qua GCS hoặc bay tự động nhờ INS + GNSS.',
  },
  {
    id: 2,
    question: 'Vì sao Quadcopter phải có 2 cặp cánh quạt quay thuận (CW) và nghịch (CCW)?',
    options: [
      { key: 'A', text: 'Để tăng tốc độ quay của pin LiPo' },
      { key: 'B', text: 'Để triệt tiêu mô-men xoắn phản lực giúp thân UAV không tự xoay tròn' },
      { key: 'C', text: 'Để thay thế bộ điều tốc ESC' },
      { key: 'D', text: 'Để phát tín hiệu Remote ID' },
    ],
    correct: 'B',
    explanation: 'Theo định luật 3 Newton, 2 cánh CW và 2 cánh CCW triệt tiêu mô-men xoắn tổng bằng 0.',
  },
  {
    id: 3,
    question: 'Bộ phận nào biến đổi dòng điện một chiều (DC) từ pin thành dòng xoay chiều 3 pha cấp cho motor BLDC?',
    options: [
      { key: 'A', text: 'ESC (Electronic Speed Controller)' },
      { key: 'B', text: 'Khí áp kế (Barometer)' },
      { key: 'C', text: 'Gimbal 3 trục' },
      { key: 'D', text: 'VTX 5.8 GHz' },
    ],
    correct: 'A',
    explanation: 'ESC nhận tín hiệu PWM/DShot từ FC để chuyển DC thành 3 pha điều chỉnh tốc độ motor BLDC.',
  },
  {
    id: 4,
    question: 'Công nghệ RTK giúp giảm sai số định vị vệ tinh từ 2–3 m xuống khoảng bao nhiêu?',
    options: [
      { key: 'A', text: '1–2 m' },
      { key: 'B', text: '10–20 m' },
      { key: 'C', text: '1–2 cm' },
      { key: 'D', text: '50 cm' },
    ],
    correct: 'C',
    explanation: 'RTK kết hợp trạm Base hiệu chỉnh pha sóng mang đưa sai số từ 2–3 m xuống 1–2 cm.',
  },
  {
    id: 5,
    question: 'Theo Nghị định 288/2025/NĐ-CP, UAV từ ngưỡng khối lượng nào trở lên bắt buộc đăng ký và tích hợp Remote ID?',
    options: [
      { key: 'A', text: 'Từ 250 g trở lên' },
      { key: 'B', text: 'Chỉ trên 150 kg' },
      { key: 'C', text: 'Từ 50 kg trở lên' },
      { key: 'D', text: 'Dưới 250 g không có camera' },
    ],
    correct: 'A',
    explanation: 'Nhóm thông dụng/bán chuyên từ 250 g đến dưới 25 kg (và nhóm ≥ 25 kg) bắt buộc đăng ký định danh và tích hợp Remote ID.',
  },
  {
    id: 6,
    question: 'Theo Quyết định 18/2020/QĐ-TTg, khu vực biên giới đất liền cấm bay vào nội địa bao nhiêu mét (mọi độ cao)?',
    options: [
      { key: 'A', text: '500 m' },
      { key: 'B', text: '3.000 m' },
      { key: 'C', text: '15.000 m' },
      { key: 'D', text: '25.000 m' },
    ],
    correct: 'D',
    explanation: 'Biên giới đất liền cấm bay 25.000 m tính từ đường biên vào nội địa ở mọi độ cao (trừ khi BQP cho phép bằng văn bản).',
  },
  {
    id: 7,
    question: 'Ưu điểm nổi bật của cảm biến giám sát phổ vô tuyến (RF Sensor) so với Radar là gì?',
    options: [
      { key: 'A', text: 'Bắt được cả drone cáp quang' },
      { key: 'B', text: 'Thụ động không lộ vị trí trạm và định vị được cả vị trí người điều khiển' },
      { key: 'C', text: 'Không bị ảnh hưởng bởi tòa nhà đô thị' },
      { key: 'D', text: 'Chỉ hoạt động ban ngày' },
    ],
    correct: 'B',
    explanation: 'RF Sensor thụ động không phát xạ, có thể giải mã giao thức hoặc dùng DF/TDOA định vị cả UAV và người điều khiển.',
  },
  {
    id: 8,
    question: 'Dấu hiệu nào giúp Radar tầm thấp AESA phân biệt được UAV với chim hay lá bay?',
    options: [
      { key: 'A', text: 'Màu sơn cánh' },
      { key: 'B', text: 'Dấu hiệu Vi Doppler (Micro-Doppler) từ cánh quạt quay hàng nghìn RPM' },
      { key: 'C', text: 'Tín hiệu Wi-Fi Beacon' },
      { key: 'D', text: 'Nhiệt độ pin LiPo' },
    ],
    correct: 'B',
    explanation: 'Cánh quạt quay tốc độ cao tạo các vạch phổ Vi Doppler đặc trưng khác hẳn nhịp vỗ cánh chậm của chim.',
  },
  {
    id: 9,
    question: 'Đối với Drone cáp quang (Fiber) bay trong khu đông dân cư, biện pháp chế áp nào phù hợp nhất?',
    options: [
      { key: 'A', text: 'Gây nhiễu sóng RF 2.4 GHz' },
      { key: 'B', text: 'Giả mạo tín hiệu GNSS' },
      { key: 'C', text: 'Chiếm quyền điều khiển qua Wi-Fi' },
      { key: 'D', text: 'Bẫy lưới cơ học (có dù hãm an toàn)' },
    ],
    correct: 'D',
    explanation: 'Drone cáp quang miễn nhiễm với RF jamming, GPS spoofing và cyber takeover; bẫy lưới cơ học hiệu quả và an toàn cho khu đông dân.',
  },
  {
    id: 10,
    question: 'Theo Điều 33 Luật Phòng không nhân dân 2024, thứ tự tăng dần các biện pháp xử lý UAV vi phạm là gì?',
    options: [
      { key: 'A', text: 'Tiêu diệt → Chế áp điện tử → Cảnh báo' },
      { key: 'B', text: 'Cảnh báo/Hiệu lệnh → Chế áp điện tử (Soft-kill) → Bắt giữ/Thu hồi → Tiêu diệt (Hard-kill)' },
      { key: 'C', text: 'Bắt giữ → Cảnh báo → Gây nhiễu' },
      { key: 'D', text: 'Chỉ dùng hỏa lực trong mọi trường hợp' },
    ],
    correct: 'B',
    explanation: 'Điều 33 quy định bậc thang tăng dần theo mức độ nguy hiểm: hiệu lệnh → chế áp điện tử → bắt giữ thu hồi → tiêu diệt bắn hạ.',
  },
];

const Slide42Scene: React.FC<SlideSceneProps> = (props) => {
  const [panel, setPanel] = useState<'scene' | 'quiz' | 'refs'>('quiz');
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});

  const currentQ = REVIEW_QUIZ[qIdx];
  const chosen = answers[currentQ.id];
  const totalAnswered = Object.keys(answers).length;
  const totalCorrect = REVIEW_QUIZ.filter((q) => answers[q.id] === q.correct).length;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 8.2, 13.5], targetPos: [0, 1.5, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const site = makeProtectedSite({ includeSensors: true });
        scene.add(site.root);

        // Unified glowing multi-layer defense dome
        const ringCols = [HUD_COLORS.green, HUD_COLORS.cyan, HUD_COLORS.amber];
        [9.0, 6.2, 3.8].forEach((r, idx) => {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(r - 0.1, r, 48),
            new THREE.MeshBasicMaterial({ color: ringCols[idx], transparent: true, opacity: 0.55, side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.08;
          scene.add(ring);
        });

        const quad = makeQuadcopter({ scale: 1.0, accentColor: HUD_COLORS.amber });
        quad.position.set(4.5, 4.2, 4.5);
        const qLbl = createCSS2DLabel('Phát hiện đa lớp -> Vô hiệu hóa hạ cánh an toàn', 'green', [0, 0.85, 0], props.isLightTheme);
        quad.add(qLbl);
        scene.add(quad);

        return {
          onFrame: (elapsed, delta) => {
            const cyc = (elapsed * 0.18) % 1;
            animateQuadRotors(quad, delta, cyc > 0.65 ? 8 : 22);
            if (cyc < 0.45) {
              const a = cyc * Math.PI * 3;
              quad.position.set(Math.cos(a) * 5.0, 4.0, Math.sin(a) * 5.0);
            } else if (cyc < 0.75) {
              quad.position.lerp(new THREE.Vector3(-2.2, 2.8, 2.2), delta * 2.2);
            } else {
              quad.position.lerp(new THREE.Vector3(-2.2, 0.35, 2.2), delta * 2.5);
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
        <button type="button" onClick={() => setPanel('quiz')} className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${panel === 'quiz' ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          Ôn tập nhanh (10 câu)
        </button>
        <button type="button" onClick={() => setPanel('refs')} className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${panel === 'refs' ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          Tài liệu tham khảo (10)
        </button>
        <button type="button" onClick={() => setPanel('scene')} className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${panel === 'scene' ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'}`}>
          Xem cảnh 3D Tổng kết
        </button>
      </div>

      {panel === 'quiz' && (
        <div className="absolute inset-x-3 bottom-3 top-14 bg-slate-950/94 border border-cyan-500/40 rounded-2xl p-4 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs font-mono">
              <span className="text-cyan-300 font-bold">CÂU {qIdx + 1}/10</span>
              <span className="text-emerald-300">Đã làm: {totalAnswered}/10 · Đúng: {totalCorrect}</span>
            </div>
            <div className="text-sm sm:text-base font-bold text-white mb-3">{currentQ.question}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {currentQ.options.map((o) => {
                const isThis = chosen === o.key;
                const isRight = o.key === currentQ.correct;
                let cls = 'bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-400';
                if (chosen) {
                  if (isRight) cls = 'bg-emerald-950/80 border-emerald-500 text-emerald-100';
                  else if (isThis) cls = 'bg-red-950/80 border-red-500 text-red-100';
                  else cls = 'bg-slate-900/60 border-slate-800 text-slate-500';
                }
                return (
                  <button
                    key={o.key}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: o.key }))}
                    className={`text-left p-2.5 rounded-xl border text-xs flex items-start gap-2 cursor-pointer ${cls}`}
                  >
                    <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">{o.key}</span>
                    <span>{o.text}</span>
                  </button>
                );
              })}
            </div>
            {chosen && (
              <div className={`mt-3 p-2.5 rounded-xl text-xs border ${chosen === currentQ.correct ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200' : 'bg-amber-950/70 border-amber-500/50 text-amber-200'}`}>
                <strong>Giải thích:</strong> {currentQ.explanation}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-800 text-xs">
            <button type="button" disabled={qIdx === 0} onClick={() => setQIdx((i) => Math.max(0, i - 1))} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 disabled:opacity-40 cursor-pointer">
              ← Câu trước
            </button>
            <div className="flex gap-1">
              {REVIEW_QUIZ.map((q, i) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setQIdx(i)}
                  className={`w-6 h-6 rounded text-[11px] font-mono cursor-pointer ${
                    qIdx === i ? 'bg-cyan-600 text-white font-bold' : answers[q.id] === q.correct ? 'bg-emerald-700 text-white' : answers[q.id] ? 'bg-red-700 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <button type="button" disabled={qIdx === 9} onClick={() => setQIdx((i) => Math.min(9, i + 1))} className="px-3 py-1.5 rounded-lg bg-cyan-600 text-white disabled:opacity-40 cursor-pointer">
              Câu tiếp →
            </button>
          </div>
        </div>
      )}

      {panel === 'refs' && (
        <div className="absolute inset-x-3 bottom-3 top-14 bg-slate-950/94 border border-emerald-500/40 rounded-2xl p-4 overflow-y-auto space-y-2">
          <div className="text-sm font-bold text-emerald-300 mb-1">DANH MỤC TÀI LIỆU THAM KHẢO (10 VĂN BẢN)</div>
          {REFERENCE_DOCS.map((doc) => (
            <div key={doc.id} className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
              <div className="font-bold text-cyan-200">{doc.id}. {doc.title}</div>
              <div className="text-slate-400 mt-0.5">{doc.detail}</div>
            </div>
          ))}
        </div>
      )}
    </SlideCanvas3D>
  );
};

export const SLIDES_PART_6: SlideDefinition[] = [
  {
    id: 34,
    chapter: 'Chương 2',
    section: '2.4 Chế áp mềm 1',
    title: 'CHẾ ÁP MỀM (1): GÂY NHIỄU VÔ TUYẾN (RF JAMMING)',
    bullets: [
      'Phát nhiễu công suất lớn (tạp trắng Gauss AWGN hoặc quét tần Sweep) trên dải 2.4/5.8 GHz, 433/868/915 MHz, 1.2/1.3 GHz và GNSS L1/L2.',
      'Làm giảm tỷ số tín hiệu trên nhiễu (S/N) tại bộ thu UAV xuống dưới ngưỡng giải mã, cắt lệnh điều khiển và video.',
      'Mất RF thuần túy → Failsafe Hover, Auto-Land hoặc RTH; kết hợp nhiễu GNSS → không RTH được, hạ cánh khẩn cấp.',
      'Nhược điểm: gây "nhiễu thân thiện" (Fratricide) ảnh hưởng Wi-Fi/di động xung quanh; vô hiệu với drone tự hành tắt sóng và cáp quang.',
    ],
    remember: 'Gây nhiễu RF hiệu quả nhanh với Flycam và FPV thông dụng nhưng cần tính tới nhiễu thân thiện và bất lực trước drone cáp quang.',
    notes: 'Bật từng mức nhiễu (chỉ RF vs RF+GNSS), quan sát đồ thị S/N tụt xuống dưới ngưỡng và thiết bị dân sự nháy đỏ cảnh báo nhiễu thân thiện.',
    promptQuestion: 'Nếu mục tiêu cần bảo vệ đang tổ chức hội nghị có hệ thống Wi-Fi và thông tin chỉ huy dùng 2.4 GHz, khi dùng súng gây nhiễu RF cần lưu ý gì?',
    stepsCount: 3,
    stepLabels: ['Sóng RF bình thường', 'Nhiễu RF (Failsafe)', 'Nhiễu RF + GNSS'],
    Scene: Slide34Scene,
  },
  {
    id: 35,
    chapter: 'Chương 2',
    section: '2.4 Chế áp mềm 2',
    title: 'CHẾ ÁP MỀM (2): GIẢ MẠO TÍN HIỆU VỆ TINH (GNSS SPOOFING)',
    bullets: [
      'Tín hiệu GNSS xuống mặt đất rất yếu (-130 dBm đến -160 dBm); thiết bị Spoofing phát tín hiệu giả công suất nhỉnh hơn để đánh lừa bộ thu UAV.',
      'Chế độ 1 — Vùng cấm bay ảo (Virtual Geofencing): làm UAV tưởng đang trong khu vực cấm như sân bay để ép hạ cánh hoặc khóa cất cánh.',
      'Chế độ 2 — Lệch hướng/Chiếm tọa độ (Navigation Spoofing): dịch dần tọa độ giả để dẫn UAV bay về bãi đất trống/lưới bắt an toàn.',
      'Nhược: khó khống chế vùng ảnh hưởng (dễ ảnh hưởng tàu bay dân dụng tầm thấp); vô hiệu trước UAV dùng VIO/SLAM hoặc INS thuần.',
    ],
    remember: 'GNSS Spoofing khống chế được cả UAV tự hành chỉ dựa vào GPS và giữ nguyên vẹn khí tài cho điều tra pháp y số.',
    notes: 'Cho học viên thấy rõ sự tách biệt giữa "Vị trí THẬT" (xanh) và "Vị trí UAV TƯỞNG MÌNH Ở" (bóng ma đỏ) cùng vùng ảnh hưởng hình cầu.',
    promptQuestion: 'Vì sao không được tùy tiện phát tín hiệu giả mạo GPS công suất lớn gần hành lang cất hạ cánh của sân bay?',
    stepsCount: 3,
    stepLabels: ['Vùng cấm bay ảo', 'Lệch hướng về Safe Zone', 'VIO/SLAM miễn nhiễm'],
    Scene: Slide35Scene,
  },
  {
    id: 36,
    chapter: 'Chương 2',
    section: '2.4 Chế áp mềm 3',
    title: 'CHẾ ÁP MỀM (3): CHIẾM QUYỀN ĐIỀU KHIỂN (CYBER TAKEOVER)',
    bullets: [
      'Kỹ thuật tinh vi nhất: trinh sát giải mã địa chỉ MAC, Serial và khóa phiên giữa tay điều khiển với drone.',
      'Gửi gói ngắt kết nối (De-authentication frame) tới tay cầm đối tượng, rồi phát gói bắt tay (Handshake) giả lập thay thế để chiếm quyền.',
      'Người vận hành C-UAS hạ cánh nhẹ nhàng UAV tại "Vùng an toàn" (Safe Zone) giữ nguyên hiện trường và dữ liệu bay (log).',
      'Ưu: không gây nhiễu bừa bãi sang tần số dân sự; Nhược: khó với drone FPV tự chế dùng firmware mã nguồn mở hoặc giao thức riêng.',
    ],
    remember: 'Cyber Takeover giải quyết được điểm yếu "nhiễu thân thiện" của RF Jamming, bảo toàn nguyên vẹn tang vật phục vụ điều tra.',
    notes: 'Trình bày ở mức khái niệm 4 bước, nhấn mạnh ưu điểm không gây nhiễu lân cận và giới hạn với FPV giao thức tự định nghĩa.',
    promptQuestion: 'So với gây nhiễu RF thông thường, biện pháp chiếm quyền điều khiển điện tử có lợi thế gì khi bảo vệ mục tiêu ở trung tâm đô thị?',
    stepsCount: 4,
    stepLabels: ['Nghe lén danh tính', 'Ngắt kết nối De-auth', 'Chiếm quyền Handshake', 'Hạ cánh Safe Zone'],
    Scene: Slide36Scene,
  },
  {
    id: 37,
    chapter: 'Chương 2',
    section: '2.5 Chế áp cứng 1',
    title: 'CHẾ ÁP CỨNG (1): BẪY LƯỚI CƠ HỌC',
    bullets: [
      'Áp dụng khi chế áp mềm thất bại (tự hành, cáp quang) hoặc UAV mang vật liệu nổ/vũ khí đe dọa tức thì.',
      'Súng bắn lưới vác vai (Net Gun): khí nén CO2 phóng lưới ở cự ly 20–50 m cuốn cánh quạt, kèm dù hãm giúp drone rơi chậm.',
      'UAV săn Drone (Interceptor Drone): tiếp cận từ trên cao thả lưới trùm bắt sống và cẩu về bãi tập kết.',
      'Ưu: giữ nguyên trạng thái UAV, tránh kích nổ va đập mạnh, an toàn khu dân cư; Nhược: cự ly ngắn, khó trúng FPV tốc độ cao.',
    ],
    remember: 'Bẫy lưới cơ học kết hợp dù hãm là giải pháp an toàn hàng đầu tại khu đông dân cư khi gặp drone cáp quang hoặc tự hành.',
    notes: 'Thử nghiệm giới hạn cự ly 20–50 m, chế độ UAV săn drone và tình huống trượt khi gặp FPV tốc độ cao.',
    promptQuestion: 'Tại sao khi bắt được drone nghi mang vật liệu nổ trên khu vực đông dân cư, dù hãm tích hợp trên đạn lưới lại có ý nghĩa sống còn?',
    stepsCount: 3,
    stepLabels: ['Súng bắn lưới (20–50m)', 'UAV săn Drone', 'Khó trúng FPV nhanh'],
    Scene: Slide37Scene,
  },
  {
    id: 38,
    chapter: 'Chương 2',
    section: '2.5 Chế áp cứng 2',
    title: 'CHẾ ÁP CỨNG (2): VŨ KHÍ NĂNG LƯỢNG ĐỊNH HƯỚNG (DEW)',
    bullets: [
      'Laser công suất cao (HEL, khoảng 2–30 kW): chiếu liên tục 2–5 giây làm nóng chảy vỏ/cánh quạt hoặc kích nổ pin LiPo; tốc độ ánh sáng, chi phí bắn rất rẻ nhưng suy giảm khi sương mù, mưa, khói bụi.',
      'Vi ba công suất cao (HPM): phóng xung điện từ mạnh làm cháy hỏng mạch điện tử FC, IMU, ESC tức thì.',
      'HPM có góc phát xạ rộng nên lý tưởng để diệt cả bầy đàn drone cùng lúc, nhưng hệ thống cồng kềnh và tiêu hao điện khổng lồ.',
      'Khác biệt cốt lõi: Laser tiêu diệt từng mục tiêu chính xác; HPM vô hiệu hóa diện rộng cả bầy đàn.',
    ],
    remember: 'HEL (Laser) bắn tỉa tốc độ ánh sáng từng chiếc (2–5 s); HPM (Vi ba) quét nón rộng diệt bầy đàn drone.',
    notes: 'Chuyển giữa tab Laser HEL (bật thử Sương mù/Mưa để thấy thời gian đốt kéo dài) và tab Vi ba HPM diệt bầy 12 drone.',
    promptQuestion: 'Khi đối mặt với một bầy đàn hàng chục UAV tiếp cận đồng thời trong điều kiện có sương mù nhẹ, giữa Laser HEL và Vi ba HPM loại nào phù hợp hơn?',
    stepsCount: 2,
    stepLabels: ['Laser HEL (2–5 giây)', 'Vi ba HPM (Diệt bầy đàn)'],
    Scene: Slide38Scene,
  },
  {
    id: 39,
    chapter: 'Chương 2',
    section: '2.5 Chế áp cứng 3',
    title: 'CHẾ ÁP CỨNG (3): VŨ KHÍ ĐỘNG NĂNG VÀ HỎA LỰC PHÒNG KHÔNG',
    bullets: [
      'Drone cảm tử đánh chặn (Kamikaze Interceptor): tốc độ cao dùng AI nhận diện lao phá cấu trúc cánh quạt mục tiêu.',
      'Đạn ghém chuyên dụng / súng shotgun (< 100 m) và tổ hợp nhiều súng bộ binh liên kết hướng ngắm tạo hỏa lực tập trung.',
      'Pháo phòng không tầm thấp thông minh (đạn AHEAD 30–35 mm): lập trình nổ thành màn hàng nghìn viên bi vonfram trước đường bay.',
      'Lưu ý pháp lý: chỉ sử dụng hỏa lực tiêu diệt khi đủ điều kiện quy định tại Điều 33 Luật Phòng không nhân dân.',
    ],
    remember: 'Mọi biện pháp động năng và hỏa lực chỉ được kích hoạt khi có lệnh của cấp có thẩm quyền theo Điều 33 Luật PKND 2024.',
    notes: 'Xem 3 tab khái niệm (Kamikaze, Shotgun <100 m / Tổ hợp súng liên kết, Đạn AHEAD) và nhấn mạnh điều kiện pháp lý.',
    promptQuestion: 'Ưu điểm của đạn AHEAD lập trình vỡ thành màn bi vonfram trước đường bay so với đạn xuyên thông thường khi bắn mục tiêu UAV nhỏ là gì?',
    stepsCount: 3,
    stepLabels: ['Kamikaze Interceptor', 'Shotgun & Tổ hợp liên kết', 'Pháo đạn AHEAD'],
    Scene: Slide39Scene,
  },
  {
    id: 40,
    chapter: 'Chương 2',
    section: '2.6 Tổng hợp lựa chọn',
    title: 'TỔNG HỢP: LỰA CHỌN BIỆN PHÁP THEO TÌNH HUỐNG',
    bullets: [
      'Tuân thủ bậc thang Điều 33: Cảnh báo → Chế áp mềm → Bắt giữ/Thu hồi → Tiêu diệt.',
      'UAV dùng RF thương mại: RF Jamming, GNSS Spoofing hoặc ưu tiên Cyber Takeover nếu có giao thức.',
      'UAV tự hành chỉ dựa GPS: GNSS Spoofing khống chế được (RF Jamming vô hiệu); VIO/SLAM hoặc INS thuần: Spoofing vô hiệu.',
      'Drone cáp quang: RF/Spoofing/Cyber vô hiệu → cần bẫy lưới hoặc Hard-kill; Khu đông dân cư: ưu tiên bẫy lưới, tránh nhiễu thân thiện.',
    ],
    remember: 'Không có giải pháp nào xử lý được mọi loại UAV; phải đối chiếu bản chất dẫn đường của mục tiêu với môi trường xung quanh.',
    notes: 'Bấm trực tiếp các ô trong bảng ma trận 5 loại UAV x 6 biện pháp để xem kết quả 3D thành công/thất bại và giải thích.',
    promptQuestion: 'Khi phát hiện một UAV cáp quang bay thấp hướng về khu vực tập trung đông người, lực lượng bảo vệ nên lựa chọn phương án nào đầu tiên?',
    stepsCount: 1,
    Scene: Slide40Scene,
  },
  {
    id: 41,
    chapter: 'Chương 2',
    section: '2.7 Thảo luận tình huống',
    title: 'THẢO LUẬN: "FLYCAM TRÊN NÓC NHÀ ĐỐI DIỆN"',
    bullets: [
      'Tình huống: Đang canh gác tại cổng nhà riêng đối tượng cảnh vệ, nghe tiếng vo ve và phát hiện Flycam lơ lửng trên nóc nhà đối diện.',
      'Thảo luận nhóm: Báo cáo ai? Hiệp đồng thế nào? Sử dụng trang bị/biện pháp gì? Đứng ở vị trí nào để bảo đảm an toàn?',
      'Ba khung phân tích: (1) Nhận diện nhanh; (2) Báo cáo & hiệp đồng trong – ngoài; (3) Xử lý theo bậc thang Điều 33 và an toàn.',
      'Giảng viên nhập quy trình chuẩn của đơn vị vào ô bên cạnh để "Chốt" hiển thị toàn màn hình sau thảo luận.',
    ],
    remember: 'Tại vọng gác, quan sát bình tĩnh, giữ vị trí an toàn và báo cáo hiệp đồng kịp thời là nguyên tắc then chốt.',
    notes: 'Bật đồng hồ đếm ngược 3/5/10 phút cho học viên thảo luận, gợi mở từng bước rồi gõ/dán quy trình chuẩn của đơn vị để Chốt.',
    promptQuestion: 'Với góc quan sát từ vọng gác cổng như trên mô hình 3D, đồng chí ưu tiên hành động nào ngay trong 10 giây đầu tiên?',
    stepsCount: 1,
    Scene: Slide41Scene,
  },
  {
    id: 42,
    chapter: 'Tổng kết',
    section: 'Ôn tập & Kết luận',
    title: 'ÔN TẬP KIẾN THỨC VÀ KẾT LUẬN BÀI GIẢNG',
    bullets: [
      'UAV mang lại giá trị kinh tế-xã hội và ANTT lớn nhưng tiềm ẩn nguy cơ an ninh phi truyền thống nghiêm trọng.',
      'Nắm vững bản chất kỹ thuật, cấu tạo, nguyên lý bay và 4 văn bản pháp luật (Luật 49/2024, NĐ 288/2025, QĐ 18/2020, NĐ 282/2025).',
      'Làm chủ không phận tầm thấp bằng phát hiện đa lớp (RF + Radar AESA + EO/IR + Âm học) và chế áp linh hoạt (Soft-kill & Hard-kill).',
      'Hoàn thành 10 câu hỏi ôn tập nhanh để củng cố toàn bộ kiến thức Chương 1 và Chương 2 trước khi kiểm tra.',
    ],
    remember: 'Nâng cao cảnh giác nghiệp vụ, làm chủ công nghệ và tuân thủ pháp luật để bảo vệ tuyệt đối an toàn mục tiêu cảnh vệ.',
    notes: 'Tổ chức trả lời nhanh 10 câu trắc nghiệm cùng lớp, giới thiệu danh mục 10 tài liệu tham khảo và bật cảnh 3D Tổng kết bế giảng.',
    promptQuestion: 'Qua bài học hôm nay, nội dung nào trong Chương 1 và Chương 2 các đồng chí thấy thiết thực nhất cho nhiệm vụ sắp tới?',
    stepsCount: 1,
    quiz: REVIEW_QUIZ,
    Scene: Slide42Scene,
  },
];
