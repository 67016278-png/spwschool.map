import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMPUS_LOCATIONS,
  CAMPUS_OVERVIEW_CAMERA,
  CAMPUS_TOP_DOWN_CAMERA,
  LOCATION_BY_ID,
} from '../data/campusLocations';
import { buildCampusScene, CampusSceneHandle } from '../scene/buildCampusScene';
import { createCampusTextures } from '../scene/textures';

export interface CameraRequest {
  type: 'location' | 'overview' | 'topdown';
  locationId?: string;
  nonce: number;
}

interface SchoolMapCanvasProps {
  timeOfDay: number;
  selectedId: string | null;
  showLabels: boolean;
  isNightUi: boolean;
  cameraRequest: CameraRequest | null;
  onSelectLocation: (id: string) => void;
}

// Reusable module-scope math objects (zero GC per frame)
const _projVec = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();

export function SchoolMapCanvas({
  timeOfDay,
  selectedId,
  showLabels,
  isNightUi,
  cameraRequest,
  onSelectLocation,
}: SchoolMapCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const sceneHandleRef = useRef<CampusSceneHandle | null>(null);
  const flyRef = useRef<{ active: boolean; pos: THREE.Vector3; target: THREE.Vector3 }>({
    active: false,
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
  });
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const [webglError, setWebglError] = useState(false);

  // Sync Day / Night lighting smoothly without recreating canvas
  useEffect(() => {
    sceneHandleRef.current?.updateTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  // Sync ground highlight ring with selected location
  useEffect(() => {
    sceneHandleRef.current?.setHighlightLocation(selectedId);
  }, [selectedId]);

  // Trigger smooth damped camera flight on request
  useEffect(() => {
    if (!cameraRequest) return;
    if (cameraRequest.type === 'overview') {
      _desiredPos.set(...CAMPUS_OVERVIEW_CAMERA.position);
      _desiredTarget.set(...CAMPUS_OVERVIEW_CAMERA.target);
    } else if (cameraRequest.type === 'topdown') {
      _desiredPos.set(...CAMPUS_TOP_DOWN_CAMERA.position);
      _desiredTarget.set(...CAMPUS_TOP_DOWN_CAMERA.target);
    } else if (cameraRequest.locationId && LOCATION_BY_ID[cameraRequest.locationId]) {
      const loc = LOCATION_BY_ID[cameraRequest.locationId];
      const [lx, ly, lz] = loc.position;
      const [ox, oy, oz] = loc.cameraOffset;
      const [tx, ty, tz] = loc.targetOffset ?? [0, 2, 0];
      _desiredTarget.set(lx + tx, ly + ty, lz + tz);
      _desiredPos.set(lx + ox, ly + oy, lz + oz);
    } else {
      return;
    }
    flyRef.current.pos.copy(_desiredPos);
    flyRef.current.target.copy(_desiredTarget);
    flyRef.current.active = true;
  }, [cameraRequest]);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    // Camera framed to mirror the aerial reference photograph cleanly on first load
    const camera = new THREE.PerspectiveCamera(
      44,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.5,
      450,
    );
    camera.position.set(...CAMPUS_OVERVIEW_CAMERA.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMPUS_OVERVIEW_CAMERA.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.enablePan = true;
    controls.screenSpacePanning = false;
    controls.minDistance = 16;
    controls.maxDistance = 155;
    controls.minPolarAngle = 0.08;
    controls.maxPolarAngle = Math.PI * 0.465; // Keep camera gracefully above ground
    controls.panSpeed = 0.9;
    controls.update();

    // Cancel camera auto-flight whenever user interacts manually
    const onControlStart = () => {
      flyRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Studio procedural environment map for crisp metallic/window reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const textures = createCampusTextures(renderer);
    const campus = buildCampusScene(textures, isSoftwareGl);
    campus.scene.environment = envTex;
    campus.updateTimeOfDay(timeOfDay);
    sceneHandleRef.current = campus;

    if (!isSoftwareGl) {
      renderer.compile(campus.scene, camera);
    }

    // Handle WebGL context loss gracefully
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Resize listener
    const handleResize = () => {
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Pointer click raycasting (distinguish click vs orbit drag)
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return; // User was dragging camera
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      const meshes = campus.pickables.map((p) => p.mesh);
      const hits = _raycaster.intersectObjects(meshes, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const locId = hitObj.userData.locationId as string | undefined;
        if (locId && LOCATION_BY_ID[locId]) {
          onSelectRef.current(locId);
        }
      }
    };

    // Light throttled hover cursor feedback
    let lastHoverTs = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTs < 60) return;
      lastHoverTs = now;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      const meshes = campus.pickables.map((p) => p.mesh);
      const hits = _raycaster.intersectObjects(meshes, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // Project floating Thai label coordinates smoothly onto DOM
    const floatingLocations = CAMPUS_LOCATIONS.filter((l) => l.showFloatingLabel);
    const updateLabels = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      const visible = showLabelsRef.current;

      for (let i = 0; i < floatingLocations.length; i++) {
        const loc = floatingLocations[i];
        const el = labelElsRef.current.get(loc.id);
        if (!el) continue;

        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        _projVec.set(loc.position[0], loc.labelHeight, loc.position[2]);
        _projVec.project(camera);

        const inFront = _projVec.z >= -1 && _projVec.z <= 1;
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        const inView = inFront && sx > -40 && sx < w + 40 && sy > -30 && sy < h + 30;

        if (inView) {
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
        } else {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        }
      }
    };

    // Frame loop with software-WebGL pacing (never starving main thread)
    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;

      // Smooth exponential camera flight damping
      if (flyRef.current.active) {
        const lambda = isSoftwareGl ? 10 : 5.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, flyRef.current.pos.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, flyRef.current.pos.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, flyRef.current.pos.z, lambda, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, flyRef.current.target.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, flyRef.current.target.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, flyRef.current.target.z, lambda, delta);

        const posErr = camera.position.distanceTo(flyRef.current.pos);
        const tgtErr = controls.target.distanceTo(flyRef.current.target);
        if (posErr < 0.25 && tgtErr < 0.2) {
          flyRef.current.active = false;
        }
      }

      controls.update();
      campus.updateAnimation(elapsed, delta);
      renderer.render(campus.scene, camera);
      updateLabels();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      campus.dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneHandleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-sky-100 p-6 text-center text-slate-800">
        <div className="max-w-md rounded-2xl bg-white p-6 shadow-lg">
          <h2 className="text-lg font-semibold">ไม่สามารถเปิดมุมมอง 3 มิติได้</h2>
          <p className="mt-2 text-sm text-slate-600">
            กรุณาตรวจสอบว่าเบราว์เซอร์ของคุณรองรับ WebGL หรือลองรีโหลดหน้าใหม่อีกครั้ง
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Projected Floating Thai Building Labels */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {CAMPUS_LOCATIONS.filter((l) => l.showFloatingLabel).map((loc) => {
          const isActive = selectedId === loc.id;
          return (
            <button
              key={loc.id}
              type="button"
              ref={(el) => {
                if (el) labelElsRef.current.set(loc.id, el);
                else labelElsRef.current.delete(loc.id);
              }}
              onClick={() => onSelectLocation(loc.id)}
              className={`campus-label focus:outline-none ${isActive ? 'active z-20' : 'z-10'}`}
              style={{ opacity: 0 }}
              aria-label={`ดูรายละเอียด ${loc.name}`}
            >
              <span
                className={`campus-label-inner inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold shadow-md sm:text-[13px] ${
                  isActive
                    ? 'bg-amber-500 text-white ring-2 ring-white'
                    : isNightUi
                      ? 'border border-slate-600/80 bg-slate-900/90 text-slate-100 hover:bg-slate-800'
                      : 'border border-white/80 bg-white/95 text-slate-800 hover:bg-sky-50'
                }`}
              >
                <span
                  className="inline-block h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: isActive ? '#ffffff' : loc.accentColor }}
                  aria-hidden="true"
                />
                <span>{loc.shortName}</span>
              </span>
              <span
                className={`mx-auto block h-1.5 w-1.5 -mt-[3px] rotate-45 ${
                  isActive
                    ? 'bg-amber-500'
                    : isNightUi
                      ? 'bg-slate-900/90'
                      : 'bg-white/95'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
