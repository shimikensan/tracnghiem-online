import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createSlideStage, SlideStage, StageOptions } from '../../utils/threeHelpers';
import { AlertTriangle } from 'lucide-react';

export interface SceneRuntimeState {
  step: number;
  isLiteMode: boolean;
  isLightTheme: boolean;
  showLabels: boolean;
}

interface SlideCanvas3DProps {
  step: number;
  isLiteMode: boolean;
  isLightTheme: boolean;
  showLabels: boolean;
  onFpsSample: (fps: number) => void;
  stageOptions?: Partial<StageOptions>;
  fallbackTitle?: string;
  fallbackDescription?: string;
  /**
   * Called once when the Three.js stage is created.
   * Return an update callback (elapsed, delta, state) and optional cleanup.
   */
  onSetup: (
    stage: SlideStage,
    stateRef: React.MutableRefObject<SceneRuntimeState>
  ) => {
    onFrame?: (elapsed: number, delta: number, state: SceneRuntimeState) => void;
    onStepChange?: (step: number) => void;
    onThemeChange?: (isLight: boolean) => void;
    onDispose?: () => void;
  };
  /** Optional interactive HUD controls rendered over the 3D viewport */
  children?: React.ReactNode;
}

export const SlideCanvas3D: React.FC<SlideCanvas3DProps> = ({
  step,
  isLiteMode,
  isLightTheme,
  showLabels,
  onFpsSample,
  stageOptions,
  fallbackTitle = 'Chế độ xem 3D không khả dụng',
  fallbackDescription = 'Trình duyệt hoặc thiết bị hiện tại không hỗ trợ tăng tốc WebGL. Hệ thống hiển thị sơ đồ thay thế.',
  onSetup,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<SlideStage | null>(null);
  const hooksRef = useRef<{
    onStepChange?: (step: number) => void;
    onThemeChange?: (isLight: boolean) => void;
  }>({});
  const stateRef = useRef<SceneRuntimeState>({
    step,
    isLiteMode,
    isLightTheme,
    showLabels,
  });

  const [webglFailed, setWebglFailed] = useState(false);

  // Keep reactive ref synchronized without rebuilding WebGL context
  stateRef.current = { step, isLiteMode, isLightTheme, showLabels };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const stage = createSlideStage(el, {
      isLiteMode,
      isLightTheme,
      showLabels,
      onFpsSample,
      ...stageOptions,
    });

    if (!stage) {
      setWebglFailed(true);
      return;
    }

    setWebglFailed(false);
    stageRef.current = stage;

    const hooks = onSetup(stage, stateRef);
    hooksRef.current = {
      onStepChange: hooks.onStepChange,
      onThemeChange: hooks.onThemeChange,
    };

    // Apply initial step
    hooks.onStepChange?.(stateRef.current.step);

    stage.startLoop((elapsed, delta) => {
      hooks.onFrame?.(elapsed, delta, stateRef.current);
    });

    return () => {
      hooksRef.current = {};
      hooks.onDispose?.();
      stage.dispose();
      stageRef.current = null;
    };
    // Rebuild stage only when isLiteMode changes (shadows/DPR/particle budgets) or slide unmounts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLiteMode]);

  useEffect(() => {
    stageRef.current?.setLabelsVisible(showLabels);
  }, [showLabels]);

  useEffect(() => {
    stageRef.current?.setTheme(isLightTheme);
    hooksRef.current.onThemeChange?.(isLightTheme);
  }, [isLightTheme]);

  useEffect(() => {
    hooksRef.current.onStepChange?.(step);
  }, [step]);

  return (
    <div className="relative w-full h-full min-h-[320px] overflow-hidden select-none">
      {webglFailed ? (
        <div
          className={`w-full h-full flex flex-col items-center justify-center p-6 text-center ${
            isLightTheme ? 'bg-slate-100 text-slate-800' : 'bg-[#0B1220] text-slate-200'
          }`}
        >
          <svg
            viewBox="0 0 360 180"
            className="w-72 h-36 mb-4 opacity-85"
            aria-hidden="true"
          >
            <rect x="10" y="10" width="340" height="160" rx="12" fill="none" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="6 4" />
            <circle cx="180" cy="90" r="44" fill="none" stroke="#22C55E" strokeWidth="1.5" />
            <line x1="120" y1="90" x2="240" y2="90" stroke="#22D3EE" strokeWidth="2" />
            <line x1="180" y1="40" x2="180" y2="140" stroke="#22D3EE" strokeWidth="2" />
            <circle cx="140" cy="60" r="14" fill="none" stroke="#F59E0B" strokeWidth="2" />
            <circle cx="220" cy="60" r="14" fill="none" stroke="#F59E0B" strokeWidth="2" />
            <circle cx="140" cy="120" r="14" fill="none" stroke="#F59E0B" strokeWidth="2" />
            <circle cx="220" cy="120" r="14" fill="none" stroke="#F59E0B" strokeWidth="2" />
            <text x="180" y="162" textAnchor="middle" fill="#22D3EE" fontSize="11" fontFamily="monospace">
              UAV TACTICAL SCHEMATIC FALLBACK
            </text>
          </svg>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-400 text-sm font-semibold mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span>{fallbackTitle}</span>
          </div>
          <p className="text-xs max-w-md opacity-80 leading-relaxed">{fallbackDescription}</p>
        </div>
      ) : (
        <div ref={containerRef} className="w-full h-full relative" />
      )}

      {/* Interactive HUD Overlay */}
      {children}
    </div>
  );
};

// Helper to create reusable particle point cloud
export function createParticlePoints(count: number, color: number, size = 0.08): THREE.Points {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.9 });
  return new THREE.Points(geo, mat);
}
