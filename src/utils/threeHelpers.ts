import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const HUD_COLORS = {
  bgDark: 0x0b1220,
  bgLight: 0xeaf1fa,
  cyan: 0x22d3ee,
  amber: 0xf59e0b,
  red: 0xef4444,
  green: 0x22c55e,
  purple: 0xa855f7,
  slate: 0x334155,
  metal: 0x64748b,
  carbon: 0x1e293b,
} as const;

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugExt) {
      const rendererName = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '');
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName)) {
        return true;
      }
    }
  } catch {
    // Fallback
  }
  return false;
}

export function createCSS2DLabel(
  text: string,
  tone: 'cyan' | 'green' | 'amber' | 'red' = 'cyan',
  position: [number, number, number] = [0, 0.5, 0],
  isLightTheme = false
): CSS2DObject {
  const el = document.createElement('div');
  el.className = `uav-3d-label uav-3d-label--${tone}${isLightTheme ? ' uav-3d-label--light' : ''}`;
  el.textContent = text;
  const label = new CSS2DObject(el);
  label.position.set(position[0], position[1], position[2]);
  return label;
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof CSS2DObject) {
      if (obj.element && obj.element.parentNode) {
        obj.element.parentNode.removeChild(obj.element);
      }
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = (mesh as unknown as { material?: THREE.Material | THREE.Material[] }).material;
    if (mat) {
      const mats = Array.isArray(mat) ? mat : [mat];
      for (const m of mats) {
        for (const val of Object.values(m as unknown as Record<string, unknown>)) {
          if (val && typeof val === 'object' && 'isTexture' in val && (val as THREE.Texture).isTexture) {
            (val as THREE.Texture).dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

export interface StageOptions {
  isLiteMode: boolean;
  isLightTheme: boolean;
  showLabels: boolean;
  cameraPos?: [number, number, number];
  targetPos?: [number, number, number];
  fov?: number;
  showGrid?: boolean;
  gridSize?: number;
  fogDensity?: number;
  maxPolarAngle?: number;
  shadows?: boolean;
  onFpsSample?: (fps: number) => void;
}

export interface SlideStage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  labelRenderer: CSS2DRenderer;
  controls: OrbitControls;
  isSoftwareGl: boolean;
  gridHelper: THREE.GridHelper | null;
  setTheme: (isLight: boolean) => void;
  setLabelsVisible: (visible: boolean) => void;
  tweenCamera: (pos: [number, number, number], target?: [number, number, number], durationMs?: number) => void;
  startLoop: (onFrame: (elapsed: number, delta: number) => void) => void;
  dispose: () => void;
}

const _projVec = new THREE.Vector3();

export function createSlideStage(container: HTMLElement, options: StageOptions): SlideStage | null {
  if (!isWebGLAvailable()) return null;

  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 240);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !options.isLiteMode,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    return null;
  }

  const isSoftwareGl = detectSoftwareWebGL(renderer);
  const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, options.isLiteMode ? 1.25 : 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = Boolean(options.shadows && !options.isLiteMode && !isSoftwareGl);
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(width, height);
  labelRenderer.domElement.style.position = 'absolute';
  labelRenderer.domElement.style.top = '0';
  labelRenderer.domElement.style.left = '0';
  labelRenderer.domElement.style.width = '100%';
  labelRenderer.domElement.style.height = '100%';
  labelRenderer.domElement.style.pointerEvents = 'none';
  labelRenderer.domElement.style.overflow = 'hidden';
  labelRenderer.domElement.style.display = options.showLabels ? 'block' : 'none';
  container.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  const bgHex = options.isLightTheme ? HUD_COLORS.bgLight : HUD_COLORS.bgDark;
  scene.background = new THREE.Color(bgHex);
  const fogDensity = options.fogDensity ?? 0.014;
  if (fogDensity > 0) {
    scene.fog = new THREE.FogExp2(bgHex, fogDensity);
  }

  // IBL RoomEnvironment for realistic metallic/composite PBR reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = options.isLightTheme ? 0.65 : 0.55;
  roomEnv.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(options.fov ?? 45, width / height, 0.1, 400);
  const initPos = options.cameraPos ?? [7, 5, 8];
  const initTarget = options.targetPos ?? [0, 0.8, 0];
  camera.position.set(initPos[0], initPos[1], initPos[2]);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.set(initTarget[0], initTarget[1], initTarget[2]);
  controls.maxPolarAngle = options.maxPolarAngle ?? Math.PI * 0.49;
  controls.minDistance = 1.6;
  controls.maxDistance = 85;
  controls.update();

  // Three-point lighting (warm key, cool rim, hemisphere ambient)
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.75);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
  keyLight.position.set(12, 18, 10);
  if (renderer.shadowMap.enabled) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 55;
    const d = 18;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
  rimLight.position.set(-10, 8, -12);
  scene.add(rimLight);

  let gridHelper: THREE.GridHelper | null = null;
  if (options.showGrid !== false) {
    const gSize = options.gridSize ?? 32;
    gridHelper = new THREE.GridHelper(
      gSize,
      gSize,
      options.isLightTheme ? 0x0284c7 : 0x164e63,
      options.isLightTheme ? 0xcbd5e1 : 0x16243b
    );
    gridHelper.position.y = -0.005;
    scene.add(gridHelper);
  }

  let tweenState: {
    active: boolean;
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    startTime: number;
    duration: number;
  } | null = null;

  const cancelTweenOnDrag = () => {
    if (tweenState) tweenState.active = false;
  };
  controls.addEventListener('start', cancelTweenOnDrag);

  const tweenCamera = (
    pos: [number, number, number],
    target?: [number, number, number],
    durationMs = 700
  ) => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || durationMs <= 0) {
      camera.position.set(pos[0], pos[1], pos[2]);
      if (target) controls.target.set(target[0], target[1], target[2]);
      controls.update();
      return;
    }
    tweenState = {
      active: true,
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
      startTarget: controls.target.clone(),
      endTarget: target ? new THREE.Vector3(target[0], target[1], target[2]) : controls.target.clone(),
      startTime: performance.now(),
      duration: durationMs,
    };
  };

  let labelsVisible = options.showLabels;
  let currentLight = options.isLightTheme;

  const setLabelsVisible = (visible: boolean) => {
    labelsVisible = visible;
    labelRenderer.domElement.style.display = visible ? 'block' : 'none';
  };

  const setTheme = (isLight: boolean) => {
    currentLight = isLight;
    const hex = isLight ? HUD_COLORS.bgLight : HUD_COLORS.bgDark;
    scene.background = new THREE.Color(hex);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.setHex(hex);
    }
    scene.environmentIntensity = isLight ? 0.7 : 0.55;
    scene.traverse((obj) => {
      if (obj instanceof CSS2DObject) {
        if (isLight) {
          obj.element.classList.add('uav-3d-label--light');
        } else {
          obj.element.classList.remove('uav-3d-label--light');
        }
      }
    });
  };

  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const w = Math.max(entry.contentRect.width, 100);
      const h = Math.max(entry.contentRect.height, 100);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      labelRenderer.setSize(w, h);
    }
  });
  resizeObserver.observe(container);

  let rafId = 0;
  let timerId: number | null = null;
  let disposed = false;
  let frameCounter = 0;

  // Label collision de-confliction (nudge overlapping CSS2D badges vertically)
  const avoidLabelOverlaps = () => {
    if (!labelsVisible) return;
    const cw = renderer.domElement.clientWidth || 800;
    const ch = renderer.domElement.clientHeight || 450;
    const placed: { x: number; y: number; w: number; h: number }[] = [];

    scene.traverse((obj) => {
      if (!(obj instanceof CSS2DObject) || !obj.visible) return;
      // Check ancestor visibility
      let p: THREE.Object3D | null = obj.parent;
      while (p) {
        if (!p.visible) return;
        p = p.parent;
      }
      obj.getWorldPosition(_projVec);
      _projVec.project(camera);
      if (_projVec.z > 1) return;

      const sx = ((_projVec.x + 1) / 2) * cw;
      const sy = ((-_projVec.y + 1) / 2) * ch;
      const el = obj.element;
      const bw = Math.max(el.offsetWidth || 90, 60);
      const bh = Math.max(el.offsetHeight || 26, 22);

      let offsetY = 0;
      for (let attempt = 0; attempt < 5; attempt++) {
        const testY = sy + offsetY;
        const collides = placed.some(
          (b) => Math.abs(sx - b.x) < (bw + b.w) * 0.45 && Math.abs(testY - b.y) < (bh + b.h) * 0.55
        );
        if (!collides) break;
        offsetY -= bh + 4;
      }
      placed.push({ x: sx, y: sy + offsetY, w: bw, h: bh });
      el.style.marginTop = `${offsetY}px`;
    });
  };

  const startLoop = (onFrame: (elapsed: number, delta: number) => void) => {
    const clock = new THREE.Clock();
    let fpsFrames = 0;
    let fpsLastReport = performance.now();

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;

      if (tweenState?.active) {
        const t = Math.min((performance.now() - tweenState.startTime) / tweenState.duration, 1);
        const ease = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(tweenState.startPos, tweenState.endPos, ease);
        controls.target.lerpVectors(tweenState.startTarget, tweenState.endTarget, ease);
        if (t >= 1) tweenState.active = false;
      }

      controls.update();
      onFrame(elapsed, delta);
      renderer.render(scene, camera);

      if (labelsVisible) {
        labelRenderer.render(scene, camera);
        frameCounter++;
        if (frameCounter % 5 === 0) {
          avoidLabelOverlaps();
        }
      }

      fpsFrames++;
      const now = performance.now();
      if (now - fpsLastReport >= 1000) {
        const fps = Math.round((fpsFrames * 1000) / (now - fpsLastReport));
        options.onFpsSample?.(fps);
        fpsFrames = 0;
        fpsLastReport = now;
      }

      if (isSoftwareGl) {
        timerId = window.setTimeout(tick, 16);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      timerId = window.setTimeout(tick, 0);
    } else {
      rafId = requestAnimationFrame(tick);
    }
  };

  // Sync light state on first attach
  setTheme(currentLight);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (timerId !== null) clearTimeout(timerId);
    resizeObserver.disconnect();
    controls.removeEventListener('start', cancelTweenOnDrag);
    controls.dispose();
    disposeObject3D(scene);
    envRT.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
    if (labelRenderer.domElement.parentNode) {
      labelRenderer.domElement.parentNode.removeChild(labelRenderer.domElement);
    }
  };

  return {
    scene,
    camera,
    renderer,
    labelRenderer,
    controls,
    isSoftwareGl,
    gridHelper,
    setTheme,
    setLabelsVisible,
    tweenCamera,
    startLoop,
    dispose,
  };
}
