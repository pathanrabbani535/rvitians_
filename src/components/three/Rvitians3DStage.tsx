import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { ArrowRight, ChevronDown, ChevronUp, Eye, Layers, RotateCcw } from 'lucide-react';
import { buildRvCoreAssembly, HERO_PILLAR_SPECS, type InteractivePillarSpec } from '../../three/geometry';
import { createStudioMaterialSet } from '../../three/materials';
import type { AppRoute } from '../../types/rvitians';

type CameraPresetId = 'overview' | 'closeup' | 'orbital' | 'top';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'overview', label: 'Studio View', position: [0.55, 1.55, 8.2], target: [0, -0.25, 0] },
  { id: 'closeup', label: 'RV Core', position: [0.25, 0.15, 4.35], target: [0, -0.05, 0] },
  { id: 'orbital', label: 'Wide Orbit', position: [5.4, 2.5, 6.2], target: [0, -0.2, 0] },
  { id: 'top', label: 'Blueprint', position: [0, 6.8, 2.8], target: [0, 0, 0] },
];

// Reusable math helpers at module scope to avoid per-frame GC allocations
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface Rvitians3DStageProps {
  theme: 'light' | 'dark';
  onNavigate: (route: AppRoute, options?: { focusId?: string }) => void;
}

export function Rvitians3DStage({ theme, onNavigate }: Rvitians3DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedPillar, setSelectedPillar] = useState<InteractivePillarSpec | null>(
    HERO_PILLAR_SPECS[0],
  );
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [autoSpin, setAutoSpin] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);

  // Refs synced into the continuous Three.js loop without re-mounting the WebGL context
  const explodeTargetRef = useRef(0);
  const autoSpinRef = useRef(true);
  const themeRef = useRef<'light' | 'dark'>(theme);
  const selectedIdRef = useRef<string | null>(HERO_PILLAR_SPECS[0].id);
  const cameraGoalRef = useRef<{
    active: boolean;
    position: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    position: new THREE.Vector3(...CAMERA_PRESETS[0].position),
    target: new THREE.Vector3(...CAMERA_PRESETS[0].target),
  });
  const onSelectPillarRef = useRef(setSelectedPillar);

  useEffect(() => {
    explodeTargetRef.current = explodeAmount / 100;
  }, [explodeAmount]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    selectedIdRef.current = selectedPillar?.id ?? null;
  }, [selectedPillar]);

  const applyCameraPreset = (presetId: CameraPresetId) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId) ?? CAMERA_PRESETS[0];
    setActivePreset(preset.id);
    cameraGoalRef.current.position.set(...preset.position);
    cameraGoalRef.current.target.set(...preset.target);
    cameraGoalRef.current.active = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const initialWidth = Math.max(container.clientWidth || 720, 320);
    const initialHeight = Math.max(container.clientHeight || 540, 360);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initialWidth, initialHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D RVITians Engineering Core');

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const getBgHex = (t: 'light' | 'dark') => (t === 'dark' ? 0x050918 : 0xeef3fb);
    const bgColor = new THREE.Color(getBgHex(themeRef.current));
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2(bgColor.getHex(), 0.042);

    const camera = new THREE.PerspectiveCamera(42, initialWidth / initialHeight, 0.1, 80);
    camera.position.set(...CAMERA_PRESETS[0].position);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Three-Point Studio Lighting Rig + Hemisphere Fill
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(5.5, 7.5, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    const d = 5.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.45);
    rimLight.position.set(-5.5, 4.0, -5.0);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    fillLight.position.set(-4.0, 1.5, 5.5);
    scene.add(fillLight);

    let areaLight1: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      areaLight1 = new THREE.RectAreaLight(0x60a5fa, 3.2, 5, 2.2);
      areaLight1.position.set(0, 5.2, 3.2);
      areaLight1.lookAt(0, 0, 0);
      scene.add(areaLight1);
    }

    const materials = createStudioMaterialSet(
      isSoftwareGl,
      themeRef.current === 'dark',
      renderer.capabilities.getMaxAnisotropy(),
    );
    const assembly = buildRvCoreAssembly(materials, isSoftwareGl);
    scene.add(assembly.root);

    // Pre-warm shaders on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false; // Preserve smooth page scrolling while allowing full 360 drag orbit
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 1.92;
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.update();

    const onControlStart = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Raycasting for 3D Pillar interaction
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    let hoveredIndex: number | null = null;
    let pointerTiltX = 0;
    let pointerTiltY = 0;
    let lastHoverCheck = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointerNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerTiltX = _pointerNdc.x;
      pointerTiltY = _pointerNdc.y;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerNdc(e);
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(assembly.hitTargets, false);
      if (hits.length > 0) {
        hoveredIndex = hits[0].object.userData.pillarIndex as number;
        renderer.domElement.style.cursor = 'pointer';
      } else {
        hoveredIndex = null;
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 8) return; // Dragged to orbit, ignore click

      updatePointerNdc(e);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(assembly.hitTargets, false);
      if (hits.length > 0) {
        const spec = hits[0].object.userData.pillarSpec as InteractivePillarSpec;
        onSelectPillarRef.current(spec);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 340);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    // State synced cleanly across frames (avoiding deprecated THREE.Clock)
    const startMs = performance.now();
    let prevMs = startMs;
    let explodeCurrent = 0;
    let orbitPhase = 0;
    let frameId = 0;
    let disposed = false;
    let lastAppliedTheme = themeRef.current;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const delta = Math.min((nowMs - prevMs) / 1000, 0.08);
      const elapsed = (nowMs - startMs) / 1000;
      prevMs = nowMs;

      // Update background/fog and materials if theme toggled dynamically
      if (lastAppliedTheme !== themeRef.current) {
        lastAppliedTheme = themeRef.current;
        const isDark = lastAppliedTheme === 'dark';
        const nextHex = getBgHex(lastAppliedTheme);
        (scene.background as THREE.Color).setHex(nextHex);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(nextHex);
        }
        materials.setTheme(isDark);
      }

      // Smooth damped explosion amount
      explodeCurrent = THREE.MathUtils.damp(explodeCurrent, explodeTargetRef.current, 6.5, delta);
      for (let i = 0; i < assembly.explodeParts.length; i++) {
        const part = assembly.explodeParts[i];
        if (!assembly.pillarGroups.includes(part.object as THREE.Group)) {
          part.object.position.copy(part.basePos).addScaledVector(part.explodeOffset, explodeCurrent);
        }
      }

      // Smooth kinetic motion (skipped only if reduced motion requested)
      if (!prefersReducedMotion) {
        if (autoSpinRef.current) {
          orbitPhase += delta * 0.24;
        }
        assembly.innerRing.rotation.z = elapsed * 0.35;
        assembly.innerRing.rotation.x = 0.45 + Math.sin(elapsed * 0.5) * 0.08;
        assembly.outerRing.rotation.y = elapsed * 0.22;
        assembly.outerRing.rotation.z = 0.2 + Math.cos(elapsed * 0.4) * 0.06;

        // Subtle interactive mouse tilt on the RV centerpiece
        assembly.monogramGroup.rotation.y = THREE.MathUtils.damp(
          assembly.monogramGroup.rotation.y,
          pointerTiltX * 0.28 + Math.sin(elapsed * 0.6) * 0.1,
          4.5,
          delta,
        );
        assembly.monogramGroup.rotation.x = THREE.MathUtils.damp(
          assembly.monogramGroup.rotation.x,
          -pointerTiltY * 0.16,
          4.5,
          delta,
        );
      }

      // Position orbiting pillar nodes + highlight hovered/selected
      assembly.pillarGroups.forEach((pGroup, idx) => {
        const { baseAngle, orbitRadius, baseElevation, pillarSpec, shell, collar, beacon } =
          pGroup.userData as {
            baseAngle: number;
            orbitRadius: number;
            baseElevation: number;
            pillarSpec: InteractivePillarSpec;
            shell: THREE.Mesh;
            collar: THREE.Mesh;
            beacon: THREE.Mesh;
          };

        const angle = baseAngle + orbitPhase;
        const radius = orbitRadius + explodeCurrent * 1.1;
        const bob = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.6 + idx * 1.3) * 0.12;

        pGroup.position.set(
          Math.cos(angle) * radius,
          baseElevation * (1 + explodeCurrent * 0.7) + bob,
          Math.sin(angle) * radius,
        );

        const isSelected = selectedIdRef.current === pillarSpec.id;
        const isHovered = hoveredIndex === idx;
        const targetScale = isSelected ? 1.28 : isHovered ? 1.18 : 1.0;
        const nextScale = THREE.MathUtils.damp(pGroup.scale.x, targetScale, 8, delta);
        pGroup.scale.setScalar(nextScale);

        if (!prefersReducedMotion) {
          shell.rotation.y = elapsed * 0.7 + idx;
          collar.rotation.z = elapsed * 0.9 - idx;
          beacon.rotation.x = elapsed * 1.1;
        }
      });

      // Animate data packets traveling between core and pillars
      assembly.dataStreams.forEach((packet) => {
        const { targetIndex, phase } = packet.userData as { targetIndex: number; phase: number };
        const t = ((elapsed * 0.38 + phase) % 1 + 1) % 1;
        const pGroup = assembly.pillarGroups[targetIndex];
        _vecA.set(0, 0, 0);
        _vecB.copy(pGroup.position);
        packet.position.lerpVectors(_vecA, _vecB, t);
        packet.position.y += Math.sin(t * Math.PI) * 0.55;
      });

      // Smooth damped camera preset transitions
      if (cameraGoalRef.current.active) {
        _targetPos.copy(cameraGoalRef.current.position);
        _targetLook.copy(cameraGoalRef.current.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 5.2, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 5.2, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 5.2, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 5.2, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 5.2, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 5.2, delta);

        if (camera.position.distanceTo(_targetPos) < 0.03) {
          cameraGoalRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      assembly.dispose();
      materials.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      data-testid="rvitians-3d-stage"
      data-active-preset={activePreset}
      className="relative w-full h-[520px] sm:h-[580px] lg:h-[640px] rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-[#eef3fb] dark:bg-[#050918] shadow-xl"
    >
      {/* Dedicated WebGL Mount Container (isolated from React HUD siblings) */}
      {!webglFailed ? (
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-3 bg-gradient-to-br from-slate-900 to-blue-950 text-white">
          <p className="font-display text-2xl font-bold">RVITians 3D Engineering Core</p>
          <p className="text-sm text-slate-300 max-w-md">
            Interactive 3D view is unavailable on this device. Use the platform controls below to explore our five core engineering pillars.
          </p>
        </div>
      )}

      {/* Minimal Top-Left Hint Badge (Does not block 3D center) */}
      <div className="pointer-events-none absolute top-4 left-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/95 dark:bg-[#0b1224]/95 px-3 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 shadow-sm">
        Drag to orbit · Click any 3D node to inspect
      </div>

      {/* Collapsible Unified Bottom Control Dock (Zero backdrop-blur over WebGL) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(940px,95%)] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-t-xl border border-b-0 border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0c1428] text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-sm hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hide 3D Controls</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Show 3D Controls</span>
            </>
          )}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0c1428] px-4 py-3 shadow-xl space-y-2.5">
            {selectedPillar && (
              <div
                className="flex items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800"
                aria-live="polite"
              >
                <div className="min-w-0 flex flex-wrap items-baseline gap-x-2">
                  <span className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                    {selectedPillar.label}
                  </span>
                  <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 truncate">
                    · {selectedPillar.subtitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(selectedPillar.route, { focusId: selectedPillar.focusId })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>Open</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Camera Presets */}
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Camera Presets">
                {CAMERA_PRESETS.map((preset) => {
                  const isActive = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyCameraPreset(preset.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-slate-900 dark:bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Exploded View Slider */}
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                <Layers className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span>Explode</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={explodeAmount}
                  onChange={(e) => setExplodeAmount(Number(e.target.value))}
                  aria-label="Explode 3D Architecture Layers"
                  className="w-20 sm:w-24 accent-blue-700 cursor-pointer"
                />
                <span className="font-mono text-[11px] tabular-nums w-8 text-right text-slate-500 dark:text-slate-400">
                  {explodeAmount}%
                </span>
              </label>

              {/* Quick Pillar Jump + Spin/Reset */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const idx = selectedPillar
                      ? (HERO_PILLAR_SPECS.findIndex((p) => p.id === selectedPillar.id) + 1) %
                        HERO_PILLAR_SPECS.length
                      : 0;
                    setSelectedPillar(HERO_PILLAR_SPECS[idx]);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Next Node</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAutoSpin((prev) => !prev)}
                  aria-pressed={autoSpin}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    autoSpin
                      ? 'border-blue-600/40 bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {autoSpin ? 'Orbit On' : 'Orbit Paused'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setExplodeAmount(0);
                    setAutoSpin(true);
                    applyCameraPreset('overview');
                    setSelectedPillar(HERO_PILLAR_SPECS[0]);
                  }}
                  aria-label="Reset 3D view"
                  title="Reset 3D view"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
