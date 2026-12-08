import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { SlideDefinition, SlideSceneProps } from '../types/slides';
import { SlideCanvas3D } from '../components/lecture/SlideCanvas3D';
import { createCSS2DLabel, HUD_COLORS } from '../utils/threeHelpers';
import { makeQuadcopter, animateQuadRotors, makeFixedWing, makeSatellite, makeControllerTX } from '../models';

/* ============================================================================
 * SLIDE 13 - NGUYÊN LÝ TẠO LỰC NÂNG CỦA MULTIROTOR
 * ========================================================================== */
const Slide13Scene: React.FC<SlideSceneProps> = (props) => {
  const [throttle, setThrottle] = useState(50);
  const throttleRef = useRef(50);
  throttleRef.current = throttle;
  const [altMeters, setAltMeters] = useState(2.2);

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [3.8, 2.8, 5.2], targetPos: [0, 1.8, 0] }}
      onSetup={(stage, stateRef) => {
        const { scene } = stage;
        const quad = makeQuadcopter({ scale: 1.25 });
        quad.position.set(0, 2.2, 0);
        scene.add(quad);

        const thrustArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.35, 0), 1.4, HUD_COLORS.green, 0.3, 0.16);
        const weightArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -0.1, 0), 1.4, HUD_COLORS.red, 0.3, 0.16);
        quad.add(thrustArrow, weightArrow);

        const hoverLabel = createCSS2DLabel('HOVER (Lực nâng = Trọng lực)', 'green', [0, 1.45, 0], props.isLightTheme);
        quad.add(hoverLabel);

        // Altitude ruler pillar
        const ruler = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 4.4, 0.08),
          new THREE.MeshStandardMaterial({ color: 0x334155 })
        );
        ruler.position.set(-2.2, 2.2, 0);
        scene.add(ruler);
        for (let m = 0; m <= 4; m++) {
          const tick = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.08), new THREE.MeshBasicMaterial({ color: HUD_COLORS.cyan }));
          tick.position.set(-2.1, m + 0.1, 0);
          scene.add(tick);
        }

        // Downwash particles
        const pCount = stateRef.current.isLiteMode ? 32 : 70;
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pCount * 3), 3));
        const pSeeds = Array.from({ length: pCount }, (_, i) => ({
          arm: i % 4,
          phase: Math.random(),
          r: Math.random() * 0.25,
          a: Math.random() * Math.PI * 2,
        }));
        const downwash = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: HUD_COLORS.cyan, size: 0.07, transparent: true, opacity: 0.7 }));
        scene.add(downwash);

        let y = 2.2;
        let vy = 0;
        let frameUi = 0;

        return {
          onStepChange: (s) => {
            if (s === 0) setThrottle(50);
            if (s === 1) setThrottle(82);
            if (s === 2) setThrottle(25);
          },
          onFrame: (_elapsed, delta) => {
            const th = throttleRef.current;
            const rpmFactor = 0.35 + (th / 100) * 1.65;
            animateQuadRotors(quad, delta, 20 * rpmFactor);

            // Physics around hover = 50%
            const netAcc = ((th - 50) / 50) * 3.8;
            vy = (vy + netAcc * delta) * 0.94;
            y = THREE.MathUtils.clamp(y + vy * delta, 0.35, 4.1);
            if (y <= 0.35 || y >= 4.1) vy = 0;
            quad.position.y = y;

            const thrustLen = 0.5 + (th / 100) * 1.8;
            thrustArrow.setLength(thrustLen, 0.28, 0.16);
            weightArrow.setLength(1.4, 0.28, 0.16);

            const isHover = Math.abs(th - 50) <= 3;
            hoverLabel.visible = isHover;
            hoverLabel.element.textContent = isHover ? 'HOVER (Cân bằng)' : th > 50 ? 'Tăng ga -> Bay lên' : 'Giảm ga -> Hạ độ cao';
            hoverLabel.element.className = `uav-3d-label uav-3d-label--${isHover ? 'green' : th > 50 ? 'cyan' : 'amber'}`;

            // Downwash stream beneath 4 motors
            const armOffsets = [
              [0.65, 0.65],
              [-0.65, 0.65],
              [-0.65, -0.65],
              [0.65, -0.65],
            ];
            const posAttr = pGeo.attributes.position as THREE.BufferAttribute;
            const flowSpeed = 0.6 + (th / 100) * 2.2;
            for (let i = 0; i < pCount; i++) {
              const s = pSeeds[i];
              s.phase = (s.phase + delta * flowSpeed) % 1;
              const [ox, oz] = armOffsets[s.arm];
              posAttr.setXYZ(
                i,
                ox + Math.cos(s.a) * (s.r + s.phase * 0.25),
                Math.max(0.04, y - s.phase * 1.9),
                oz + Math.sin(s.a) * (s.r + s.phase * 0.25)
              );
            }
            posAttr.needsUpdate = true;

            frameUi++;
            if (frameUi % 6 === 0) setAltMeters(Number(y.toFixed(1)));
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 bg-slate-950/92 border border-cyan-500/40 rounded-xl p-3 space-y-2 w-72">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-cyan-300 font-bold">GA (THROTTLE): {throttle}%</span>
          <span className="text-emerald-300">Độ cao: {altMeters.toFixed(1)} m</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={throttle}
          onChange={(e) => setThrottle(Number(e.target.value))}
          className="w-full accent-emerald-400 cursor-pointer"
        />
        <div className="flex gap-1.5 text-[11px]">
          <button type="button" onClick={() => setThrottle(25)} className="flex-1 py-1 rounded bg-amber-950/80 border border-amber-500/50 text-amber-200 cursor-pointer">Hạ (25%)</button>
          <button type="button" onClick={() => setThrottle(50)} className="flex-1 py-1 rounded bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 cursor-pointer font-bold">HOVER (50%)</button>
          <button type="button" onClick={() => setThrottle(82)} className="flex-1 py-1 rounded bg-cyan-950/80 border border-cyan-500/50 text-cyan-200 cursor-pointer">Lên (82%)</button>
        </div>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 14 - ĐIỀU KHIỂN PITCH - ROLL - YAW
 * ========================================================================== */
const Slide14Scene: React.FC<SlideSceneProps> = (props) => {
  const [stickLeft, setStickLeft] = useState({ x: 0, y: 0 }); // x=yaw, y=throttle
  const [stickRight, setStickRight] = useState({ x: 0, y: 0 }); // x=roll, y=pitch
  const [autoDemo, setAutoDemo] = useState<'none' | 'pitch' | 'roll' | 'yaw'>('none');
  const [motorRpms, setMotorRpms] = useState([50, 50, 50, 50]);

  const inputRef = useRef({ pitch: 0, roll: 0, yaw: 0, thr: 0, demo: 'none' as 'none' | 'pitch' | 'roll' | 'yaw' });
  inputRef.current.demo = autoDemo;

  // WASD / Arrow keyboard control (non-conflicting with slide arrows when Shift or WASD used)
  useEffect(() => {
    const keys: Record<string, boolean> = {};
    const updateKeys = () => {
      const pitch = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
      const roll = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
      const yaw = (keys['KeyE'] ? 1 : 0) - (keys['KeyQ'] ? 1 : 0);
      if (pitch !== 0 || roll !== 0 || yaw !== 0) {
        setAutoDemo('none');
        setStickRight({ x: roll, y: pitch });
        setStickLeft({ x: yaw, y: 0 });
      }
    };
    const onDown = (e: KeyboardEvent) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE'].includes(e.code)) {
        keys[e.code] = true;
        updateKeys();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE'].includes(e.code)) {
        keys[e.code] = false;
        if (!keys['KeyW'] && !keys['KeyS']) setStickRight((p) => ({ ...p, y: 0 }));
        if (!keys['KeyA'] && !keys['KeyD']) setStickRight((p) => ({ ...p, x: 0 }));
        if (!keys['KeyQ'] && !keys['KeyE']) setStickLeft((p) => ({ ...p, x: 0 }));
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  inputRef.current.pitch = stickRight.y;
  inputRef.current.roll = stickRight.x;
  inputRef.current.yaw = stickLeft.x;
  inputRef.current.thr = stickLeft.y;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.8, 5.6], targetPos: [0, 1.3, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const quad = makeQuadcopter({ scale: 1.4 });
        quad.position.set(0, 1.4, 0);
        scene.add(quad);

        // RPM 3D vertical bars above the 4 motors
        const rotors = quad.userData.rotors as { group: THREE.Group; dir: number; motorIndex: number }[];
        const rpmBars: THREE.Mesh[] = [];
        const motorNames = ['Trước Phải (CCW)', 'Trước Trái (CW)', 'Sau Trái (CCW)', 'Sau Phải (CW)'];
        rotors.forEach((r, idx) => {
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(0.11, 0.5, 0.11),
            new THREE.MeshStandardMaterial({ color: HUD_COLORS.cyan, emissive: HUD_COLORS.cyan, emissiveIntensity: 0.35 })
          );
          bar.position.set(r.group.position.x, r.group.position.y + 0.35, r.group.position.z);
          quad.add(bar);
          rpmBars.push(bar);
          r.group.add(createCSS2DLabel(motorNames[idx], r.dir > 0 ? 'cyan' : 'amber', [0, 0.65, 0], props.isLightTheme));
        });

        let uiTick = 0;
        let yawAngle = 0;

        return {
          onStepChange: (s) => {
            if (s === 0) setAutoDemo('pitch');
            if (s === 1) setAutoDemo('roll');
            if (s === 2) setAutoDemo('yaw');
          },
          onFrame: (elapsed, delta) => {
            const d = inputRef.current.demo;
            let pitch = inputRef.current.pitch;
            let roll = inputRef.current.roll;
            let yaw = inputRef.current.yaw;
            const thr = inputRef.current.thr;

            if (d === 'pitch') pitch = Math.sin(elapsed * 2.2) * 0.85;
            if (d === 'roll') roll = Math.sin(elapsed * 2.2) * 0.85;
            if (d === 'yaw') yaw = Math.sin(elapsed * 1.8) * 0.85;

            // Motor mixing for 4 corners: FL(+x,+z?), wait armAngles were pi/4 (FR: +x,+z front-right), 3pi/4 (FL: -x,+z), 5pi/4 (RL: -x,-z), 7pi/4 (RR: +x,-z)
            // Front = +Z, Right = +X
            const base = 55 + thr * 20;
            const m0 = THREE.MathUtils.clamp(base - pitch * 22 - roll * 22 + yaw * 20, 15, 100); // FR (+x,+z) CW(+1)
            const m1 = THREE.MathUtils.clamp(base - pitch * 22 + roll * 22 - yaw * 20, 15, 100); // FL (-x,+z) CCW(-1)
            const m2 = THREE.MathUtils.clamp(base + pitch * 22 + roll * 22 + yaw * 20, 15, 100); // RL (-x,-z) CW(+1)
            const m3 = THREE.MathUtils.clamp(base + pitch * 22 - roll * 22 - yaw * 20, 15, 100); // RR (+x,-z) CCW(-1)
            const rpms = [m0, m1, m2, m3];

            animateQuadRotors(quad, delta, 24, rpms.map((v) => v / 55));

            yawAngle -= yaw * delta * 1.8;
            quad.rotation.y = yawAngle;
            quad.rotation.x = THREE.MathUtils.lerp(quad.rotation.x, pitch * 0.35, delta * 6);
            quad.rotation.z = THREE.MathUtils.lerp(quad.rotation.z, -roll * 0.35, delta * 6);
            quad.position.x = THREE.MathUtils.lerp(quad.position.x, roll * 1.1, delta * 3);
            quad.position.z = THREE.MathUtils.lerp(quad.position.z, pitch * 1.1, delta * 3);
            quad.position.y = THREE.MathUtils.lerp(quad.position.y, 1.4 + thr * 0.7, delta * 4);

            rpmBars.forEach((bar, i) => {
              const norm = rpms[i] / 100;
              bar.scale.y = 0.3 + norm * 1.5;
              const mat = bar.material as THREE.MeshStandardMaterial;
              const col = rpms[i] > 65 ? HUD_COLORS.green : rpms[i] < 45 ? HUD_COLORS.red : HUD_COLORS.cyan;
              mat.color.setHex(col);
              mat.emissive.setHex(col);
            });

            uiTick++;
            if (uiTick % 5 === 0) setMotorRpms(rpms.map((v) => Math.round(v)));
          },
        };
      }}
    >
      {/* Demo buttons */}
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        {[
          { id: 'pitch', label: 'Demo tự động Pitch' },
          { id: 'roll', label: 'Demo tự động Roll' },
          { id: 'yaw', label: 'Demo tự động Yaw' },
          { id: 'none', label: 'Tự điều khiển (WASD/Q-E)' },
        ].map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setAutoDemo(b.id as typeof autoDemo)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              autoDemo === b.id ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      {/* Live 4 Motor RPM readout */}
      <div className="absolute top-3 right-3 bg-slate-950/92 border border-slate-700 rounded-xl p-2.5 text-[11px] font-mono w-48 space-y-1">
        <div className="text-cyan-300 font-bold mb-1">Tốc độ RPM 4 Motor</div>
        {['M1 Trước-Phải (CW)', 'M2 Trước-Trái (CCW)', 'M3 Sau-Trái (CCW)', 'M4 Sau-Phải (CW)'].map((name, i) => (
          <div key={name} className="flex items-center justify-between gap-2">
            <span className="text-slate-300 truncate">{name}</span>
            <span className={motorRpms[i] > 60 ? 'text-emerald-400 font-bold' : motorRpms[i] < 45 ? 'text-red-400 font-bold' : 'text-cyan-300'}>
              {motorRpms[i]}%
            </span>
          </div>
        ))}
      </div>

      {/* Dual Mode-2 Virtual Joysticks */}
      <div className="absolute bottom-3 left-3 right-3 flex justify-between pointer-events-none">
        <VirtualJoystick
          label="Cần trái: Ga / Yaw (Q-E)"
          value={stickLeft}
          onChange={(v) => {
            setAutoDemo('none');
            setStickLeft(v);
          }}
        />
        <VirtualJoystick
          label="Cần phải: Pitch / Roll (WASD)"
          value={stickRight}
          onChange={(v) => {
            setAutoDemo('none');
            setStickRight(v);
          }}
        />
      </div>
    </SlideCanvas3D>
  );
};

const VirtualJoystick: React.FC<{
  label: string;
  value: { x: number; y: number };
  onChange: (v: { x: number; y: number }) => void;
}> = ({ label, value, onChange }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = THREE.MathUtils.clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    const ny = THREE.MathUtils.clamp(-(((clientY - rect.top) / rect.height) * 2 - 1), -1, 1);
    onChange({ x: nx, y: ny });
  };

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-1 bg-slate-950/92 border border-slate-700 rounded-xl p-2">
      <div
        ref={padRef}
        onPointerDown={(e) => {
          dragging.current = true;
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging.current) updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          dragging.current = false;
          onChange({ x: 0, y: 0 });
        }}
        className="relative w-24 h-24 rounded-full bg-slate-900 border border-cyan-500/40 touch-none cursor-grab active:cursor-grabbing"
      >
        <div className="absolute inset-x-0 top-1/2 h-px bg-slate-700" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-slate-700" />
        <div
          className="absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full bg-cyan-500 border-2 border-white shadow"
          style={{ left: `${50 + value.x * 38}%`, top: `${50 - value.y * 38}%` }}
        />
      </div>
      <span className="text-[10px] font-mono text-slate-300">{label}</span>
    </div>
  );
};

/* ============================================================================
 * SLIDE 15 - NGUYÊN LÝ CÁNH BẰNG
 * ========================================================================== */
const Slide15Scene: React.FC<SlideSceneProps> = (props) => {
  const [mode, setMode] = useState<'airfoil' | 'aircraft'>('airfoil');
  const [aoa, setAoa] = useState(8); // angle of attack degrees
  const [controlSurface, setControlSurface] = useState<'none' | 'roll' | 'pitch' | 'yaw'>('roll');

  const modeRef = useRef(mode);
  const aoaRef = useRef(aoa);
  const surfRef = useRef(controlSurface);
  modeRef.current = mode;
  aoaRef.current = aoa;
  surfRef.current = controlSurface;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 2.2, 5.2], targetPos: [0, 1.0, 0] }}
      onSetup={(stage, stateRef) => {
        const { scene } = stage;

        // Mode 1: Airfoil cross-section + streamlines + Lift arrow
        const foilGroup = new THREE.Group();
        const foilShape = new THREE.Shape();
        foilShape.moveTo(-1.3, 0);
        foilShape.bezierCurveTo(-1.1, 0.42, 0.2, 0.38, 1.35, 0);
        foilShape.bezierCurveTo(0.2, -0.09, -1.1, -0.14, -1.3, 0);
        const foilGeo = new THREE.ExtrudeGeometry(foilShape, { depth: 1.6, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 });
        foilGeo.translate(0, 0, -0.8);
        const foilMesh = new THREE.Mesh(foilGeo, new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.5 }));
        foilMesh.position.y = 1.25;
        foilGroup.add(foilMesh);

        const lowPLabel = createCSS2DLabel('Áp suất THẤP (luồng khí nhanh)', 'cyan', [0, 0.65, 0], props.isLightTheme);
        const highPLabel = createCSS2DLabel('Áp suất CAO (đẩy lên)', 'red', [0, -0.5, 0], props.isLightTheme);
        foilMesh.add(lowPLabel, highPLabel);

        const liftArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1.4, 0), 1.4, HUD_COLORS.green, 0.28, 0.15);
        liftArrow.line.material = new THREE.LineBasicMaterial({ color: HUD_COLORS.green });
        foilGroup.add(liftArrow);
        foilGroup.add(createCSS2DLabel('Lực nâng (L) — Bernoulli', 'green', [0.45, 2.55, 0], props.isLightTheme));

        // Streamline particles above & below airfoil
        const pCount = stateRef.current.isLiteMode ? 40 : 84;
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pCount * 3), 3));
        pGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pCount * 3), 3));
        const streamPts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.09, vertexColors: true }));
        foilGroup.add(streamPts);
        scene.add(foilGroup);

        // Mode 2: Full Fixed-Wing with Roll/Pitch/Yaw control surface deflection
        const planeGroup = new THREE.Group();
        const fw = makeFixedWing({ scale: 1.25 });
        fw.position.set(0, 1.35, 0);
        planeGroup.add(fw);
        planeGroup.visible = false;
        scene.add(planeGroup);

        const ailerons = fw.userData.ailerons as THREE.Group[];
        const elevator = fw.userData.elevator as THREE.Group;
        const rudder = fw.userData.rudder as THREE.Group;

        return {
          onStepChange: (s) => {
            if (s === 0) setMode('airfoil');
            if (s === 1) { setMode('aircraft'); setControlSurface('roll'); }
            if (s === 2) { setMode('aircraft'); setControlSurface('pitch'); }
          },
          onFrame: (elapsed, delta) => {
            const isFoil = modeRef.current === 'airfoil';
            foilGroup.visible = isFoil;
            planeGroup.visible = !isFoil;

            if (isFoil) {
              const rad = THREE.MathUtils.degToRad(aoaRef.current);
              foilMesh.rotation.z = rad;
              const liftScale = 0.6 + Math.max(0, Math.min(18, aoaRef.current)) * 0.085;
              liftArrow.setLength(liftScale, 0.25, 0.14);

              const pos = pGeo.attributes.position as THREE.BufferAttribute;
              const col = pGeo.attributes.color as THREE.BufferAttribute;
              for (let i = 0; i < pCount; i++) {
                const isTop = i % 2 === 0;
                const speed = isTop ? 1.55 : 0.95;
                const u = ((elapsed * speed + i / pCount) % 1);
                const x = THREE.MathUtils.lerp(-2.8, 2.8, u);
                const arch = Math.exp(-(x * x) * 0.7) * (isTop ? 0.52 + rad * 0.5 : -0.24);
                const y = 1.25 + (isTop ? 0.28 : -0.24) + arch;
                const z = (((i % 7) / 6) - 0.5) * 1.2;
                pos.setXYZ(i, x, y, z);
                if (isTop) col.setXYZ(i, 0.13, 0.83, 0.93); // cyan low pressure
                else col.setXYZ(i, 0.94, 0.27, 0.27); // red high pressure
              }
              pos.needsUpdate = true;
              col.needsUpdate = true;
            } else {
              const prop = fw.userData.propeller as THREE.Group;
              if (prop) prop.rotation.z += delta * 26;

              const defl = Math.sin(elapsed * 2.5) * 0.45;
              const cs = surfRef.current;

              ailerons[0].rotation.x = cs === 'roll' ? defl : 0;
              ailerons[1].rotation.x = cs === 'roll' ? -defl : 0;
              elevator.rotation.x = cs === 'pitch' ? defl : 0;
              rudder.rotation.y = cs === 'yaw' ? defl : 0;

              fw.rotation.z = cs === 'roll' ? defl * 0.65 : 0;
              fw.rotation.x = cs === 'pitch' ? -defl * 0.45 : 0;
              fw.rotation.y = cs === 'yaw' ? defl * 0.55 : 0.25;
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setMode('airfoil')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            mode === 'airfoil' ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          1. Mặt cắt cánh (Bernoulli)
        </button>
        <button
          type="button"
          onClick={() => setMode('aircraft')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            mode === 'aircraft' ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          2. Bề mặt điều khiển (Servo)
        </button>
      </div>

      {mode === 'airfoil' ? (
        <div className="absolute bottom-3 left-3 bg-slate-950/90 border border-slate-700 rounded-xl p-2.5 flex items-center gap-3">
          <span className="text-xs font-mono text-cyan-300">Góc tấn (AoA): {aoa}°</span>
          <input
            type="range"
            min={-4}
            max={16}
            value={aoa}
            onChange={(e) => setAoa(Number(e.target.value))}
            className="w-44 accent-emerald-400 cursor-pointer"
          />
        </div>
      ) : (
        <div className="absolute bottom-3 left-3 flex gap-2">
          {[
            { id: 'roll', label: 'Aileron -> Roll (Lắc ngang)' },
            { id: 'pitch', label: 'Elevator -> Pitch (Chúc/ngửa)' },
            { id: 'yaw', label: 'Rudder -> Yaw (Quay mũi)' },
          ].map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setControlSurface(b.id as typeof controlSurface)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                controlSurface === b.id ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      )}
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 16 - DẪN ĐƯỜNG VÀ ĐỊNH VỊ
 * ========================================================================== */
const Slide16Scene: React.FC<SlideSceneProps> = (props) => {
  const [navStep, setNavStep] = useState<0 | 1 | 2 | 3>(0);
  const [slamEnabled, setSlamEnabled] = useState(false);
  const navRef = useRef({ navStep: 0, slam: false });
  navRef.current = { navStep, slam: slamEnabled };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 4.6, 8.2], targetPos: [0, 1.3, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;

        // Minimal curved globe horizon & 3 orbiting satellites
        const earth = new THREE.Mesh(
          new THREE.SphereGeometry(2.6, 24, 16),
          new THREE.MeshStandardMaterial({ color: 0x0f2942, roughness: 0.75, wireframe: false })
        );
        earth.position.set(0, -2.35, 0);
        scene.add(earth);

        const sats: THREE.Group[] = [];
        for (let i = 0; i < 3; i++) {
          const sat = makeSatellite(0.65);
          sat.position.set((i - 1) * 3.0, 4.4, -1.5 + Math.abs(i - 1) * 1.2);
          scene.add(sat);
          sats.push(sat);
        }
        sats[1].add(createCSS2DLabel('Chòm sao GNSS (GPS/GLONASS/Galileo/BeiDou)', 'green', [0, 0.55, 0], props.isLightTheme));

        const drone = makeQuadcopter({ scale: 0.85 });
        drone.position.set(0, 1.1, 0);
        scene.add(drone);

        // GNSS error ring (2-3 m) vs RTK (1-2 cm)
        const errorRing = new THREE.Mesh(
          new THREE.RingGeometry(0.15, 1.65, 32),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.amber, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
        );
        errorRing.rotation.x = -Math.PI / 2;
        errorRing.position.set(0, 0.3, 0);
        scene.add(errorRing);
        const errLabel = createCSS2DLabel('Sai số GNSS: 2–3 m', 'amber', [0, 0.25, 1.2], props.isLightTheme);
        errorRing.add(errLabel);

        // RTK Base station
        const rtkBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.25, 0.9, 12),
          new THREE.MeshStandardMaterial({ color: HUD_COLORS.green })
        );
        rtkBase.position.set(-3.2, 0.45, 1.8);
        rtkBase.add(createCSS2DLabel('Trạm Base RTK mặt đất', 'green', [0, 0.75, 0], props.isLightTheme));
        scene.add(rtkBase);

        // Satellite beams to drone
        const satBeams = sats.map((s) => {
          const g = new THREE.BufferGeometry().setFromPoints([s.position.clone(), new THREE.Vector3(0, 1.1, 0)]);
          const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: HUD_COLORS.green }));
          scene.add(l);
          return { line: l, geo: g, sat: s };
        });

        // Waypoints path
        const wpGroup = new THREE.Group();
        const wpCoords = [
          new THREE.Vector3(-3, 1.2, 1.5),
          new THREE.Vector3(-1, 1.6, -1.6),
          new THREE.Vector3(1.5, 1.5, 1.2),
          new THREE.Vector3(3.2, 1.2, -1.4),
        ];
        wpCoords.forEach((p, idx) => {
          const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8), new THREE.MeshBasicMaterial({ color: HUD_COLORS.cyan }));
          beacon.position.set(p.x, 0.6, p.z);
          beacon.add(createCSS2DLabel(`WP${idx + 1}`, 'cyan', [0, 0.8, 0], props.isLightTheme));
          wpGroup.add(beacon);
        });
        const idealLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(wpCoords), new THREE.LineBasicMaterial({ color: HUD_COLORS.green }));
        wpGroup.add(idealLine);
        scene.add(wpGroup);

        // INS Drift cloud (expanding translucent red sphere) + VIO/SLAM environmental features
        const driftCloud = new THREE.Mesh(
          new THREE.SphereGeometry(0.5, 16, 16),
          new THREE.MeshBasicMaterial({ color: HUD_COLORS.red, transparent: true, opacity: 0.28, wireframe: true })
        );
        drone.add(driftCloud);
        const slamFeatures = new THREE.Group();
        for (let i = 0; i < 18; i++) {
          const cube = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: HUD_COLORS.cyan }));
          cube.position.set((Math.random() - 0.5) * 6, 0.35 + Math.random() * 1.4, (Math.random() - 0.5) * 5);
          slamFeatures.add(cube);
        }
        scene.add(slamFeatures);

        let ringScale = 1;
        let insDriftTime = 0;

        return {
          onStepChange: (s) => {
            const clamped = Math.min(3, Math.max(0, s)) as 0 | 1 | 2 | 3;
            setNavStep(clamped);
            if (clamped !== 3) setSlamEnabled(false);
          },
          onFrame: (elapsed, delta) => {
            animateQuadRotors(drone, delta, 20);
            const { navStep: st, slam } = navRef.current;

            sats.forEach((s, idx) => {
              s.position.x = (idx - 1) * 3.0 + Math.sin(elapsed * 0.4 + idx) * 0.6;
            });

            rtkBase.visible = st === 1;
            errorRing.visible = st === 0 || st === 1;
            wpGroup.visible = st === 2;
            driftCloud.visible = st === 3;
            slamFeatures.visible = st === 3 && slam;

            const beamsActive = st !== 3;
            satBeams.forEach((b) => {
              b.line.visible = beamsActive;
              const arr = b.geo.attributes.position as THREE.BufferAttribute;
              arr.setXYZ(0, b.sat.position.x, b.sat.position.y, b.sat.position.z);
              arr.setXYZ(1, drone.position.x, drone.position.y, drone.position.z);
              arr.needsUpdate = true;
            });

            if (st === 0) {
              drone.position.set(0, 1.1 + Math.sin(elapsed * 1.5) * 0.08, 0);
              ringScale = THREE.MathUtils.lerp(ringScale, 1.0, delta * 4);
              errorRing.scale.setScalar(ringScale);
              (errorRing.material as THREE.MeshBasicMaterial).color.setHex(HUD_COLORS.amber);
              errLabel.element.textContent = 'Sai số GNSS thông thường: 2–3 m';
              errLabel.element.className = 'uav-3d-label uav-3d-label--amber';
            } else if (st === 1) {
              drone.position.set(0, 1.1, 0);
              ringScale = THREE.MathUtils.lerp(ringScale, 0.14, delta * 3);
              errorRing.scale.setScalar(ringScale);
              (errorRing.material as THREE.MeshBasicMaterial).color.setHex(HUD_COLORS.green);
              errLabel.element.textContent = 'RTK hiệu chỉnh: Sai số còn 1–2 cm!';
              errLabel.element.className = 'uav-3d-label uav-3d-label--green';
            } else if (st === 2) {
              const u = (elapsed * 0.16) % 1;
              const segFloat = u * 3;
              const segIdx = Math.min(2, Math.floor(segFloat));
              const localU = segFloat - segIdx;
              const pos = new THREE.Vector3().lerpVectors(wpCoords[segIdx], wpCoords[segIdx + 1], localU);
              // Cross-track correction sway
              pos.z += Math.sin(elapsed * 3) * 0.25;
              drone.position.copy(pos);
            } else {
              if (!slam) {
                insDriftTime += delta;
                const drift = Math.min(2.2, 0.4 + insDriftTime * 0.25);
                drone.position.set(Math.sin(elapsed * 0.7) * drift * 0.5, 1.2, Math.cos(elapsed * 0.5) * drift * 0.35);
                driftCloud.scale.setScalar(drift * 1.3);
                (driftCloud.material as THREE.MeshBasicMaterial).color.setHex(HUD_COLORS.red);
              } else {
                insDriftTime = 0;
                drone.position.lerp(new THREE.Vector3(0, 1.2, 0), delta * 3);
                driftCloud.scale.lerp(new THREE.Vector3(0.45, 0.45, 0.45), delta * 4);
                (driftCloud.material as THREE.MeshBasicMaterial).color.setHex(HUD_COLORS.cyan);
              }
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        {[
          { id: 0, label: '1. GNSS (2–3 m)' },
          { id: 1, label: '2. RTK (1–2 cm)' },
          { id: 2, label: '3. Waypoint' },
          { id: 3, label: '4. Mất GPS (INS vs VIO/SLAM)' },
        ].map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setNavStep(b.id as 0 | 1 | 2 | 3)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              navStep === b.id ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            {b.label}
          </button>
        ))}

        {navStep === 3 && (
          <button
            type="button"
            onClick={() => setSlamEnabled((s) => !s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
              slamEnabled ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-amber-600 text-white border-amber-400'
            }`}
          >
            {slamEnabled ? 'VIO/SLAM đang bật (Sai số co lại)' : 'Bật VIO/SLAM'}
          </button>
        )}
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 17 - TRUYỀN NHẬN DỮ LIỆU GIỮA UAV VÀ GCS
 * ========================================================================== */
const BANDS = [
  { id: '433', label: '433 MHz', role: 'Kênh điều khiển tầm xa / MAVLink', stream: 'ctrl' },
  { id: '868', label: '868 / 915 MHz', role: 'Điều khiển RC (ELRS / Crossfire)', stream: 'ctrl' },
  { id: '24', label: '2.4 GHz', role: 'Điều khiển RC & OFDM số hóa (O3/O4/Herelink)', stream: 'both' },
  { id: '58', label: '5.8 GHz', role: 'Kênh Video FPV analog / HD & Telemetry', stream: 'vid' },
] as const;

const Slide17Scene: React.FC<SlideSceneProps> = (props) => {
  const [selectedBand, setSelectedBand] = useState<'all' | '433' | '868' | '24' | '58'>('all');
  const bandRef = useRef(selectedBand);
  bandRef.current = selectedBand;

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 3.3, 7.6], targetPos: [0, 1.0, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;
        const gcs = makeControllerTX(1.25);
        gcs.position.set(-3.2, 0.5, 0);
        gcs.add(createCSS2DLabel('Trạm điều khiển GCS', 'cyan', [0, 0.65, 0], props.isLightTheme));
        scene.add(gcs);

        const uav = makeQuadcopter({ scale: 1.05 });
        uav.position.set(3.2, 1.85, 0);
        uav.add(createCSS2DLabel('UAV (RX + VTX + Telemetry)', 'cyan', [0, 0.78, 0], props.isLightTheme));
        scene.add(uav);

        // 3 packet streams: Cyan (Control GCS->UAV), Amber (Telemetry UAV->GCS), Purple (Video UAV->GCS)
        const createPackets = (col: number, count: number) => {
          const arr: THREE.Mesh[] = [];
          const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6 });
          const geo = new THREE.BoxGeometry(0.18, 0.12, 0.12);
          for (let i = 0; i < count; i++) {
            const m = new THREE.Mesh(geo, mat);
            scene.add(m);
            arr.push(m);
          }
          return arr;
        };

        const ctrlPackets = createPackets(HUD_COLORS.cyan, 6);
        const telemPackets = createPackets(HUD_COLORS.amber, 5);
        const vidPackets = createPackets(HUD_COLORS.purple, 7);

        // 3D Frequency bar plinths below
        const bandMeshes: { id: string; mesh: THREE.Mesh }[] = [];
        BANDS.forEach((b, idx) => {
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(1.15, 0.35 + idx * 0.12, 0.75),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x0ea5e9, emissiveIntensity: 0.15 })
          );
          mesh.position.set(-2.25 + idx * 1.5, 0.2 + idx * 0.06, 2.0);
          mesh.add(createCSS2DLabel(b.label, 'cyan', [0, 0.45, 0], props.isLightTheme));
          scene.add(mesh);
          bandMeshes.push({ id: b.id, mesh });
        });

        return {
          onFrame: (elapsed, delta) => {
            animateQuadRotors(uav, delta, 20);
            const b = bandRef.current;

            const showCtrl = b === 'all' || b === '433' || b === '868' || b === '24';
            const showTelem = b === 'all' || b === '433' || b === '868' || b === '24' || b === '58';
            const showVid = b === 'all' || b === '24' || b === '58';

            ctrlPackets.forEach((m, i) => {
              m.visible = showCtrl;
              const t = (elapsed * 0.65 + i / ctrlPackets.length) % 1;
              m.position.set(THREE.MathUtils.lerp(-2.8, 2.8, t), THREE.MathUtils.lerp(0.8, 2.15, t), -0.3);
            });
            telemPackets.forEach((m, i) => {
              m.visible = showTelem;
              const t = (elapsed * 0.55 + i / telemPackets.length) % 1;
              m.position.set(THREE.MathUtils.lerp(2.8, -2.8, t), THREE.MathUtils.lerp(1.85, 0.65, t), 0);
            });
            vidPackets.forEach((m, i) => {
              m.visible = showVid;
              const t = (elapsed * 0.85 + i / vidPackets.length) % 1;
              m.position.set(THREE.MathUtils.lerp(2.8, -2.8, t), THREE.MathUtils.lerp(1.55, 0.45, t), 0.35);
            });

            bandMeshes.forEach((bm) => {
              const active = b === 'all' || b === bm.id;
              (bm.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = active ? 0.65 : 0.05;
            });
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedBand('all')}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            selectedBand === 'all' ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
          }`}
        >
          Tất cả dải tần
        </button>
        {BANDS.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setSelectedBand(b.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              selectedBand === b.id ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-950/90 text-slate-300 border-slate-700'
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap justify-between items-center gap-2 bg-slate-950/92 border border-slate-700 rounded-xl px-3 py-2 text-xs">
        <div className="flex gap-3">
          <span className="text-cyan-300">■ Điều khiển (Uplink)</span>
          <span className="text-amber-300">■ Telemetry (MAVLink)</span>
          <span className="text-purple-300">■ Video (Downlink)</span>
        </div>
        <span className="text-red-300 font-semibold">
          {selectedBand === 'all'
            ? 'Lưu ý: Các dải tần này là mục tiêu phát hiện & chế áp ở Chương 2'
            : `${BANDS.find((x) => x.id === selectedBand)?.label}: ${BANDS.find((x) => x.id === selectedBand)?.role}`}
        </span>
      </div>
    </SlideCanvas3D>
  );
};

/* ============================================================================
 * SLIDE 18 - CƠ CHẾ AN TOÀN NGẮT KẾT NỐI (FAILSAFE)
 * ========================================================================== */
type FailsafeState = 'normal' | 'hover' | 'rth' | 'autoland';

const Slide18Scene: React.FC<SlideSceneProps> = (props) => {
  const [fsState, setFsState] = useState<FailsafeState>('normal');
  const [triggerReason, setTriggerReason] = useState('Kết nối điều khiển bình thường');
  const fsRef = useRef<{ state: FailsafeState; t: number }>({ state: 'normal', t: 0 });

  const triggerLostLink = () => {
    setFsState('hover');
    setTriggerReason('Cắt sóng điều khiển -> Hover chờ (3 giây) -> RTH nâng cao độ về Home Point');
    fsRef.current = { state: 'hover', t: 0 };
  };

  const triggerLowBatt = () => {
    setFsState('autoland');
    setTriggerReason('Pin cạn dưới ngưỡng an toàn -> Auto-Land hạ cánh khẩn cấp tại chỗ');
    fsRef.current = { state: 'autoland', t: 0 };
  };

  const triggerLostGps = () => {
    setFsState('autoland');
    setTriggerReason('Mất GPS -> Không đủ dữ liệu RTH -> Hover / Auto-Land tại chỗ');
    fsRef.current = { state: 'autoland', t: 0 };
  };

  const restoreLink = () => {
    setFsState('normal');
    setTriggerReason('Đã khôi phục sóng điều khiển — Người lái lấy lại quyền điều khiển');
    fsRef.current = { state: 'normal', t: 0 };
  };

  return (
    <SlideCanvas3D
      {...props}
      stageOptions={{ cameraPos: [0, 4.4, 8.8], targetPos: [0, 1.3, 0] }}
      onSetup={(stage) => {
        const { scene } = stage;

        // Home Point pad (Green)
        const homePad = new THREE.Mesh(
          new THREE.CylinderGeometry(0.85, 0.95, 0.1, 24),
          new THREE.MeshStandardMaterial({ color: HUD_COLORS.green, emissive: 0x15803d, emissiveIntensity: 0.5 })
        );
        homePad.position.set(-3.4, 0.05, 0);
        homePad.add(createCSS2DLabel('Home Point (Điểm xuất phát)', 'green', [0, 0.65, 0], props.isLightTheme));
        scene.add(homePad);

        const drone = makeQuadcopter({ scale: 1.05 });
        drone.position.set(2.8, 1.6, 0);
        const statusLabel = createCSS2DLabel('Đang bay bình thường', 'cyan', [0, 0.82, 0], props.isLightTheme);
        drone.add(statusLabel);
        scene.add(drone);

        return {
          onStepChange: (s) => {
            if (s === 0) restoreLink();
            if (s === 1) triggerLostLink();
            if (s === 2) triggerLowBatt();
          },
          onFrame: (elapsed, delta) => {
            animateQuadRotors(drone, delta, 20);
            fsRef.current.t += delta;
            const st = fsRef.current.state;

            if (st === 'normal') {
              drone.position.x = THREE.MathUtils.lerp(drone.position.x, 2.8 + Math.sin(elapsed * 0.9) * 0.4, delta * 2.5);
              drone.position.y = THREE.MathUtils.lerp(drone.position.y, 1.6 + Math.sin(elapsed * 1.8) * 0.1, delta * 3);
              statusLabel.element.textContent = 'Bình thường (C2 Online)';
              statusLabel.element.className = 'uav-3d-label uav-3d-label--cyan';
            } else if (st === 'hover') {
              drone.position.y = 1.6 + Math.sin(elapsed * 4) * 0.03;
              statusLabel.element.textContent = 'FAILSAFE: Hover chờ khôi phục...';
              statusLabel.element.className = 'uav-3d-label uav-3d-label--amber';
              if (fsRef.current.t > 2.4) {
                fsRef.current.state = 'rth';
                fsRef.current.t = 0;
                setFsState('rth');
              }
            } else if (st === 'rth') {
              statusLabel.element.textContent = 'FAILSAFE: RTH đang bay về Home Point';
              statusLabel.element.className = 'uav-3d-label uav-3d-label--green';
              if (Math.abs(drone.position.x - (-3.4)) > 0.2) {
                drone.position.y = THREE.MathUtils.lerp(drone.position.y, 3.0, delta * 3);
                drone.position.x = THREE.MathUtils.lerp(drone.position.x, -3.4, delta * 1.2);
              } else {
                drone.position.y = THREE.MathUtils.lerp(drone.position.y, 0.25, delta * 1.8);
              }
            } else if (st === 'autoland') {
              statusLabel.element.textContent = 'FAILSAFE: Auto-Land hạ khẩn cấp!';
              statusLabel.element.className = 'uav-3d-label uav-3d-label--red';
              drone.position.y = THREE.MathUtils.lerp(drone.position.y, 0.2, delta * 1.5);
            }
          },
        };
      }}
    >
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        <button type="button" onClick={triggerLostLink} className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 border border-red-400 text-xs font-bold text-white cursor-pointer">
          Cắt sóng điều khiển
        </button>
        <button type="button" onClick={triggerLowBatt} className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 border border-amber-400 text-xs font-bold text-white cursor-pointer">
          Pin cạn
        </button>
        <button type="button" onClick={triggerLostGps} className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-500/60 text-xs font-semibold text-amber-200 cursor-pointer">
          Mất GPS
        </button>
        <button type="button" onClick={restoreLink} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 border border-emerald-400 text-xs font-bold text-white cursor-pointer">
          Khôi phục sóng
        </button>
      </div>

      {/* State machine HUD */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 bg-slate-950/92 border border-slate-700 rounded-xl p-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 font-mono mb-1">
          <span className={`px-2 py-0.5 rounded ${fsState === 'normal' ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'}`}>Bình thường</span>
          <span className="text-slate-500">→</span>
          <span className={`px-2 py-0.5 rounded ${fsState === 'hover' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-400'}`}>Hover</span>
          <span className="text-slate-500">→</span>
          <span className={`px-2 py-0.5 rounded ${fsState === 'rth' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'}`}>RTH (về Home)</span>
          <span className="text-slate-500">/</span>
          <span className={`px-2 py-0.5 rounded ${fsState === 'autoland' ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-400'}`}>Auto-Land</span>
        </div>
        <div className="text-slate-200">{triggerReason}</div>
      </div>
    </SlideCanvas3D>
  );
};

export const SLIDES_PART_3: SlideDefinition[] = [
  {
    id: 13,
    chapter: 'Chương 1',
    section: '1.4 Nguyên lý Multirotor',
    title: 'NGUYÊN LÝ TẠO LỰC NÂNG CỦA MULTIROTOR',
    bullets: [
      'Multi-rotor không dùng cánh lái cơ khí (aileron, elevator, rudder) mà điều khiển cả 6 bậc tự do bằng vi sai tốc độ quay (RPM) các động cơ.',
      'Triệt tiêu mô-men xoắn theo định luật 3 Newton: hai cặp cánh quạt quay ngược chiều nhau.',
      'Tăng ga đồng đều cả 4 động cơ → tổng lực nâng vượt trọng lực → UAV bay lên.',
      'Giảm ga đồng đều → UAV hạ độ cao; lực nâng cân bằng trọng lực → UAV bay treo (Hover).',
    ],
    remember: 'Khi Lực nâng tổng = Trọng lực, UAV đứng yên tại chỗ (Hover) nhờ luồng khí cảm ứng thổi thẳng xuống dưới.',
    notes: 'Kéo thanh Ga (Throttle) quanh mốc 50% để học viên quan sát độ dài hai mũi tên Lực nâng (xanh lục) và Trọng lực (đỏ) cân bằng nhau.',
    promptQuestion: 'Nếu một động cơ của quadcopter đột ngột ngừng quay giữa không trung, điều gì xảy ra với cân bằng lực nâng và mô-men xoắn?',
    stepsCount: 3,
    stepLabels: ['Bay treo (Hover)', 'Tăng ga bay lên', 'Giảm ga hạ xuống'],
    Scene: Slide13Scene,
  },
  {
    id: 14,
    chapter: 'Chương 1',
    section: '1.4 Điều khiển 3 trục',
    title: 'ĐIỀU KHIỂN PITCH – ROLL – YAW',
    bullets: [
      'Pitch (nghiêng tiến/lùi): giảm tốc cặp động cơ phía trước, tăng tốc cặp phía sau (hoặc ngược lại) tạo thành phần lực đẩy ngang.',
      'Roll (nghiêng trái/phải): giảm tốc cặp bên trái, tăng tốc cặp bên phải (hoặc ngược lại) để dịch chuyển sang bên.',
      'Yaw (quay đầu quanh trục đứng): khai thác chênh lệch mô-men phản lực xoắn — muốn quay phải, tăng tốc cặp CW và giảm cặp CCW.',
      'Trong động tác Yaw, tổng lực nâng giữ nguyên nhưng mô-men xoắn dư làm thân UAV xoay quanh trục thẳng đứng.',
    ],
    remember: 'Toàn bộ động tác tiến/lùi/ngang/xoay của multirotor đều thực hiện bằng phần mềm FC điều chỉnh vi sai RPM giữa 4 motor.',
    notes: 'Dùng 3 nút Demo tự động hoặc kéo hai cần điều khiển ảo (hay phím W/A/S/D/Q/E) để học viên nhìn rõ 4 thanh RPM đổi màu.',
    promptQuestion: 'Vì sao khi thực hiện động tác Yaw (quay mũi), UAV vẫn giữ được độ cao mà không bị rơi xuống?',
    stepsCount: 3,
    stepLabels: ['Demo Pitch', 'Demo Roll', 'Demo Yaw'],
    Scene: Slide14Scene,
  },
  {
    id: 15,
    chapter: 'Chương 1',
    section: '1.4 Nguyên lý Cánh bằng',
    title: 'NGUYÊN LÝ BAY CỦA UAV CÁNH BẰNG',
    bullets: [
      'Động cơ tạo lực đẩy (Thrust) đưa máy bay tịnh tiến; luồng khí qua biên dạng cánh (airfoil) tạo chênh lệch áp suất (nguyên lý Bernoulli) sinh lực nâng (L).',
      'Điều hướng bằng servo kéo các bề mặt điều khiển khí động học ở mép sau cánh và cụm đuôi.',
      'Aileron (cánh tà ở mép sau cánh chính): điều khiển lắc ngang Roll.',
      'Elevator (đuôi ngang): chúc/ngửa mũi Pitch; Rudder (đuôi đứng): quay mũi trái/phải Yaw.',
    ],
    remember: 'Không khí đi qua mặt trên cánh cong nhanh hơn tạo vùng áp suất thấp, kết hợp áp suất cao phía dưới tạo lực nâng L.',
    notes: 'Cho học viên thay đổi Góc tấn (AoA) ở chế độ Mặt cắt cánh rồi chuyển sang chế độ Bề mặt điều khiển để xem Aileron/Elevator/Rudder.',
    promptQuestion: 'Điều gì xảy ra nếu UAV cánh bằng bay quá chậm khiến luồng khí qua cánh không đủ tạo chênh lệch áp suất?',
    stepsCount: 3,
    stepLabels: ['Luồng khí Bernoulli', 'Roll (Aileron)', 'Pitch (Elevator)'],
    Scene: Slide15Scene,
  },
  {
    id: 16,
    chapter: 'Chương 1',
    section: '1.4 Dẫn đường & Định vị',
    title: 'DẪN ĐƯỜNG VÀ ĐỊNH VỊ (GNSS – RTK – WAYPOINT – VIO/SLAM)',
    bullets: [
      'Định vị tuyệt đối GNSS/RTK: thu tín hiệu GPS, GLONASS, Galileo, BeiDou; RTK kết hợp trạm Base hiệu chỉnh pha sóng mang giảm sai số từ 2–3 m xuống 1–2 cm.',
      'Dẫn đường Waypoint: autopilot (ArduPilot, PX4) tự tính vector bám sát tuyến lập trình sẵn (cross-track error correction).',
      'Mất GPS (GPS-denied): INS tích phân gia tốc/vận tốc góc từ IMU nên sai số tích lũy tăng dần theo thời gian.',
      'VIO/SLAM dùng camera stereo hoặc LiDAR kết hợp IMU lập bản đồ môi trường và tự định vị không cần vệ tinh.',
    ],
    remember: 'RTK giảm sai số xuống 1–2 cm (dùng cho drone light, trắc địa); VIO/SLAM giúp UAV tự định vị ngay cả khi mất tín hiệu GPS.',
    notes: 'Đi qua từng bước: vòng sai số GNSS 2-3 m -> thu nhỏ RTK 1-2 cm -> Waypoint -> Mất GPS và bật VIO/SLAM.',
    promptQuestion: 'Khi UAV sử dụng công nghệ dẫn đường quang học VIO/SLAM để bay vào mục tiêu, biện pháp gây nhiễu hay giả mạo GPS có còn hiệu quả không?',
    stepsCount: 4,
    stepLabels: ['GNSS (2-3 m)', 'RTK (1-2 cm)', 'Waypoint', 'Mất GPS & VIO/SLAM'],
    Scene: Slide16Scene,
  },
  {
    id: 17,
    chapter: 'Chương 1',
    section: '1.4 Truyền dữ liệu',
    title: 'TRUYỀN NHẬN DỮ LIỆU GIỮA UAV VÀ GCS',
    bullets: [
      'Kênh điều khiển (RC, TX): sử dụng dải 433 MHz, 868/915 MHz hoặc 2.4 GHz.',
      'Giao thức MAVLink đóng gói thông số trạng thái bay (telemetry) gửi về GCS và truyền lệnh/lộ trình lên UAV.',
      'Kênh video + telemetry (RX): 5.8 GHz (analog FPV độ trễ thấp) hoặc 2.4/5.8 GHz số hóa OFDM (DJI O3, O4, Herelink) truyền Full HD/4K.',
      'Các dải tần số vô tuyến này chính là mục tiêu chính của khí tài trinh sát và gây nhiễu ở Chương 2.',
    ],
    remember: '433 MHz, 868/915 MHz, 2.4 GHz và 5.8 GHz là các dải tần xương sống kết nối giữa UAV và trạm điều khiển mặt đất GCS.',
    notes: 'Bấm từng dải tần trên thang phổ 3D để minh họa các luồng gói tin tương ứng sáng lên; nhắc học viên ghi nhớ để sang Chương 2.',
    promptQuestion: 'Giữa dải 915 MHz và dải 5.8 GHz, dải nào xuyên vật cản tốt hơn và dải nào truyền video băng thông rộng hơn?',
    stepsCount: 1,
    Scene: Slide17Scene,
  },
  {
    id: 18,
    chapter: 'Chương 1',
    section: '1.4 Failsafe',
    title: 'CƠ CHẾ AN TOÀN NGẮT KẾT NỐI (FAILSAFE)',
    bullets: [
      'Kích hoạt tự động khi mất sóng điều khiển, pin cạn dưới ngưỡng an toàn hoặc mất định vị GPS.',
      'Hover: UAV đứng yên lơ lửng chờ khôi phục kết nối trong thời gian quy định trước khi chuyển pha.',
      'RTH (Return-To-Home): tự nâng lên độ cao an toàn, bay thẳng về Home Point và tự hạ cánh.',
      'Auto-Land: hạ cánh khẩn cấp thẳng đứng tại chỗ khi pin không đủ quay về hoặc mất tín hiệu GPS.',
    ],
    remember: 'Hiểu cơ chế Failsafe là chìa khóa giải thích vì sao gây nhiễu sóng RF có thể buộc UAV tự hạ cánh hoặc quay về (Slide 34).',
    notes: 'Thử lần lượt nút "Cắt sóng điều khiển", "Pin cạn", "Mất GPS" và "Khôi phục sóng" để học viên thấy rõ máy trạng thái Failsafe.',
    promptQuestion: 'Nếu lực lượng bảo vệ chỉ gây nhiễu sóng điều khiển mà không gây nhiễu GPS, một chiếc Flycam đang xâm nhập có thể phản ứng thế nào?',
    stepsCount: 3,
    stepLabels: ['Bay bình thường', 'Cắt sóng -> Hover/RTH', 'Pin cạn -> Auto-Land'],
    Scene: Slide18Scene,
  },
];
