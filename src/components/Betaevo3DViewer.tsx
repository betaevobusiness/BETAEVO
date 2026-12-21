import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { OPEN_CASE_PHOTO_URL } from '../data/product';
import { buildBetaevoModel, ClickablePart } from '../scene/buildBetaevoModel';
import {
  createBetaevoMaterials,
  createStudioEnvironmentMap,
} from '../scene/materials';
import { ProductPhoto } from './ProductPhoto';

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

const _pointerNdc = new THREE.Vector2();
const _targetLeft = new THREE.Vector3();
const _targetRight = new THREE.Vector3();

interface Betaevo3DViewerProps {
  className?: string;
  playIntro?: boolean;
}

export function Betaevo3DViewer({
  className = '',
  playIntro = true,
}: Betaevo3DViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playIntroRef = useRef(playIntro);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    playIntroRef.current = playIntro;
  }, [playIntro]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = detectSoftwareGl();
    const isCompactDevice =
      typeof window !== 'undefined' && window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: isCompactDevice ? 'default' : 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const initialW = Math.max(1, container.clientWidth);
    const initialH = Math.max(1, container.clientHeight);
    renderer.setSize(initialW, initialH);

    const dom = renderer.domElement;
    dom.style.display = 'block';
    dom.style.width = '100%';
    dom.style.height = '100%';
    dom.style.cursor = 'grab';
    dom.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(dom);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x080b12, 18, 34);

    const envTexture = createStudioEnvironmentMap(renderer);
    scene.environment = envTexture;

    const materials = createBetaevoMaterials(
      isSoftwareGl
        ? 1
        : Math.min(isCompactDevice ? 4 : 8, renderer.capabilities.getMaxAnisotropy()),
    );
    const rig = buildBetaevoModel(materials);
    scene.add(rig.root);

    const camera = new THREE.PerspectiveCamera(
      32,
      initialW / initialH,
      0.1,
      40,
    );
    camera.position.set(0.38, 1.08, 5.25);

    const controls = new OrbitControls(camera, dom);
    controls.target.set(0, 0.14, 0);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 3.3;
    controls.maxDistance = 8.4;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.72;
    controls.update();

    const hemiLight = new THREE.HemisphereLight(0xf3f7ff, 0x161c2a, 0.88);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.35);
    keyLight.position.set(4.5, 6.2, 5.4);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      const shadowSize = isCompactDevice ? 512 : 1024;
      keyLight.shadow.mapSize.set(shadowSize, shadowSize);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.camera.left = -3.4;
      keyLight.shadow.camera.right = 3.4;
      keyLight.shadow.camera.top = 3.4;
      keyLight.shadow.camera.bottom = -3.4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdce8fa, 1.05);
    fillLight.position.set(-5.2, 3.0, 4.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.55);
    rimLight.position.set(-1.4, 4.8, -6.2);
    scene.add(rimLight);

    const rectLights: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl && !isCompactDevice) {
      RectAreaLightUniformsLib.init();
      const topSoftbox = new THREE.RectAreaLight(0xfbfcff, 4.2, 4.5, 3.0);
      topSoftbox.position.set(0.6, 4.4, 2.2);
      topSoftbox.lookAt(0, 0.2, 0);
      scene.add(topSoftbox);

      const rimSoftbox = new THREE.RectAreaLight(0xfff0dd, 3.4, 4.0, 1.8);
      rimSoftbox.position.set(-3.2, 2.2, -3.2);
      rimSoftbox.lookAt(0, 0.2, 0);
      scene.add(rimSoftbox);
      rectLights.push(topSoftbox, rimSoftbox);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Cache bounding rect to avoid layout thrashing on pointermove
    let cachedRect = dom.getBoundingClientRect();
    let rectDirty = false;
    const markRectDirty = () => {
      rectDirty = true;
    };
    const getRect = () => {
      if (rectDirty) {
        cachedRect = dom.getBoundingClientRect();
        rectDirty = false;
      }
      return cachedRect;
    };

    // Interactive state
    let lidOpenTarget = prefersReducedMotion ? 1 : 0;
    let lidOpen = prefersReducedMotion ? 1 : 0;
    let pendingLidClose = false;

    let leftOutTarget = prefersReducedMotion ? 1 : 0;
    let leftOut = prefersReducedMotion ? 1 : 0;
    let rightOutTarget = prefersReducedMotion ? 1 : 0;
    let rightOut = prefersReducedMotion ? 1 : 0;

    let introStarted = prefersReducedMotion;
    let introElapsed = 0;
    let introLidTriggered = prefersReducedMotion;
    let introBudsTriggered = prefersReducedMotion;
    let userInteracted = false;

    let entranceProgress = prefersReducedMotion ? 1 : 0;
    let parallaxX = 0;
    let parallaxY = 0;
    let currentParallaxX = 0;
    let currentParallaxY = 0;
    let isDraggingControls = false;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    let needsRender = true;
    let rafRunning = false;

    const raycaster = new THREE.Raycaster();
    let pointerDownId: number | null = null;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerMovedTooFar = false;
    let activePointers = 0;
    let multiTouchActive = false;
    let lastHoverCheck = 0;
    let hoveredPart: ClickablePart | null = null;

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const requestWake = () => {
      needsRender = true;
      if (!rafRunning && !disposed && isVisible && isTabVisible) {
        lastTime = performance.now();
        rafRunning = true;
        frameId = requestAnimationFrame(tick);
      }
    };

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = getRect();
      _pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      _pointerNdc.y =
        -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const pickPart = (clientX: number, clientY: number): ClickablePart | null => {
      updatePointerNdc(clientX, clientY);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(rig.allMeshes, false);
      if (hits.length === 0) return null;
      return (hits[0].object.userData.part as ClickablePart | undefined) ?? null;
    };

    const handlePartClick = (part: ClickablePart) => {
      userInteracted = true;
      introLidTriggered = true;
      introBudsTriggered = true;

      if (part === 'lid') {
        if (lidOpenTarget > 0.5 || (lidOpen > 0.2 && !pendingLidClose)) {
          if (leftOut > 0.02 || rightOut > 0.02 || leftOutTarget > 0 || rightOutTarget > 0) {
            leftOutTarget = 0;
            rightOutTarget = 0;
            pendingLidClose = true;
          } else {
            pendingLidClose = false;
            lidOpenTarget = 0;
          }
        } else {
          pendingLidClose = false;
          lidOpenTarget = 1;
        }
        requestWake();
        return;
      }

      if (lidOpen < 0.35 && lidOpenTarget < 0.5) return;

      if (part === 'left') leftOutTarget = leftOutTarget > 0.5 ? 0 : 1;
      else if (part === 'right') rightOutTarget = rightOutTarget > 0.5 ? 0 : 1;
      requestWake();
    };

    const onPointerDown = (e: PointerEvent) => {
      markRectDirty();
      activePointers += 1;
      if (activePointers > 1) {
        multiTouchActive = true;
        pointerMovedTooFar = true;
      } else {
        multiTouchActive = false;
        pointerDownId = e.pointerId;
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;
        pointerMovedTooFar = false;
      }
      dom.style.cursor = 'grabbing';
      requestWake();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = getRect();
      if (!isDraggingControls && !prefersReducedMotion && rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        parallaxX = THREE.MathUtils.clamp(nx, -1, 1);
        parallaxY = THREE.MathUtils.clamp(ny, -1, 1);
        requestWake();
      }

      if (pointerDownId === e.pointerId && !pointerMovedTooFar) {
        if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 6) {
          pointerMovedTooFar = true;
        }
      }

      if (!isDraggingControls && activePointers === 0) {
        const now = performance.now();
        if (now - lastHoverCheck > 64) {
          lastHoverCheck = now;
          const part = pickPart(e.clientX, e.clientY);
          const isInteractive =
            part === 'lid' ||
            ((part === 'left' || part === 'right') && lidOpen > 0.35);
          hoveredPart = isInteractive ? part : null;
          dom.style.cursor = hoveredPart ? 'pointer' : 'grab';
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (pointerDownId === e.pointerId && !pointerMovedTooFar && !multiTouchActive) {
        const part = pickPart(e.clientX, e.clientY);
        if (part) handlePartClick(part);
      }
      activePointers = Math.max(0, activePointers - 1);
      if (activePointers === 0) {
        pointerDownId = null;
        multiTouchActive = false;
        pointerMovedTooFar = false;
        dom.style.cursor = hoveredPart ? 'pointer' : 'grab';
      }
    };

    const onPointerCancel = () => {
      activePointers = 0;
      pointerDownId = null;
      multiTouchActive = false;
      pointerMovedTooFar = false;
      dom.style.cursor = 'grab';
    };

    const onPointerLeave = () => {
      parallaxX = 0;
      parallaxY = 0;
      hoveredPart = null;
      if (activePointers === 0) dom.style.cursor = 'grab';
      requestWake();
    };

    const onControlsChange = () => {
      requestWake();
    };

    const onControlsStart = () => {
      isDraggingControls = true;
      userInteracted = true;
      dom.style.cursor = 'grabbing';
      requestWake();
    };

    const onControlsEnd = () => {
      isDraggingControls = false;
      dom.style.cursor = hoveredPart ? 'pointer' : 'grab';
      requestWake();
    };

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isVisible) {
        requestWake();
      } else {
        rafRunning = false;
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    dom.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', markRectDirty, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    controls.addEventListener('change', onControlsChange);
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('end', onControlsEnd);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.round(entry.contentRect.width));
      const h = Math.max(1, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      markRectDirty();
      requestWake();
    });
    resizeObserver.observe(container);

    // Pause GPU rendering whenever the 3D canvas scrolls out of view
    let visibilityObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      visibilityObserver = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0]?.isIntersecting);
          if (isVisible && isTabVisible) {
            requestWake();
          } else {
            rafRunning = false;
            cancelAnimationFrame(frameId);
            window.clearTimeout(frameId);
          }
        },
        { threshold: 0.01 },
      );
      visibilityObserver.observe(container);
    }

    const applyEarbudTransform = (
      group: THREE.Group,
      docked: THREE.Vector3,
      sideDir: -1 | 1,
      liftProgress: number,
      elapsed: number,
      targetVec: THREE.Vector3,
    ) => {
      const p = THREE.MathUtils.clamp(liftProgress, 0, 1);
      const verticalPhase = easeOutCubic(Math.min(1, p / 0.48));
      const lateralPhase = easeInOutCubic(
        Math.max(0, Math.min(1, (p - 0.25) / 0.75)),
      );

      const inspectX = sideDir * 1.18;
      const inspectY = 1.32;
      const inspectZ = 0.72;
      const clearY = Math.max(docked.y + 0.62, inspectY - 0.28);

      const bob =
        p > 0.85 && !prefersReducedMotion
          ? Math.sin(elapsed * 2.0 + sideDir * 0.9) * 0.036
          : 0;
      const sway =
        p > 0.85 && !prefersReducedMotion
          ? Math.sin(elapsed * 1.25 + sideDir * 1.4) * 0.068
          : 0;

      targetVec.x = THREE.MathUtils.lerp(docked.x, inspectX, lateralPhase);
      const baseLiftY = THREE.MathUtils.lerp(docked.y, clearY, verticalPhase);
      targetVec.y =
        THREE.MathUtils.lerp(baseLiftY, inspectY, lateralPhase) + bob;
      targetVec.z = THREE.MathUtils.lerp(docked.z, inspectZ, lateralPhase);

      group.position.copy(targetVec);
      group.rotation.y = sideDir * lateralPhase * -0.44 + sway;
      group.rotation.x = lateralPhase * -0.18;
      group.rotation.z = sideDir * lateralPhase * -0.05;
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync
        ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 120);
        return;
      }
      const poll = () => {
        if (disposed || !isVisible || !isTabVisible) {
          gl.deleteSync(sync);
          rafRunning = false;
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 120);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (disposed || !isVisible || !isTabVisible) {
        rafRunning = false;
        return;
      }

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      if (!introStarted && playIntroRef.current) {
        introStarted = true;
        introElapsed = 0;
      }

      if (introStarted && !prefersReducedMotion) {
        introElapsed += dt;
        entranceProgress = Math.min(1, introElapsed / 1.0);

        if (!introLidTriggered && introElapsed > 0.55) {
          introLidTriggered = true;
          lidOpenTarget = 1;
        }
        if (!introBudsTriggered && introElapsed > 1.15) {
          introBudsTriggered = true;
          leftOutTarget = 1;
          rightOutTarget = 1;
        }
      }

      const entEased = easeOutCubic(entranceProgress);

      if (pendingLidClose && leftOut < 0.25 && rightOut < 0.25) {
        lidOpenTarget = 0;
        pendingLidClose = false;
      }

      const dampRate = prefersReducedMotion ? 30 : 4.8;
      lidOpen = THREE.MathUtils.damp(lidOpen, lidOpenTarget, dampRate, dt);
      leftOut = THREE.MathUtils.damp(leftOut, leftOutTarget, 4.2, dt);
      rightOut = THREE.MathUtils.damp(rightOut, rightOutTarget, 4.2, dt);

      if (Math.abs(lidOpen - lidOpenTarget) < 0.001) lidOpen = lidOpenTarget;
      if (Math.abs(leftOut - leftOutTarget) < 0.001) leftOut = leftOutTarget;
      if (Math.abs(rightOut - rightOutTarget) < 0.001) rightOut = rightOutTarget;

      const floatY = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.3) * 0.055;
      const ambientTurn =
        prefersReducedMotion || userInteracted
          ? 0
          : Math.sin(elapsed * 0.55) * 0.14;

      currentParallaxX = THREE.MathUtils.damp(
        currentParallaxX,
        isDraggingControls ? 0 : parallaxX,
        3.2,
        dt,
      );
      currentParallaxY = THREE.MathUtils.damp(
        currentParallaxY,
        isDraggingControls ? 0 : parallaxY,
        3.2,
        dt,
      );

      if (Math.abs(currentParallaxX - (isDraggingControls ? 0 : parallaxX)) < 0.001) {
        currentParallaxX = isDraggingControls ? 0 : parallaxX;
      }
      if (Math.abs(currentParallaxY - (isDraggingControls ? 0 : parallaxY)) < 0.001) {
        currentParallaxY = isDraggingControls ? 0 : parallaxY;
      }

      rig.root.position.y = THREE.MathUtils.lerp(-0.42, -0.05, entEased) + floatY;
      rig.root.scale.setScalar(THREE.MathUtils.lerp(0.86, 1.0, entEased));
      rig.root.rotation.y = ambientTurn + currentParallaxX * 0.15;
      rig.root.rotation.x = currentParallaxY * 0.07;

      rig.lidPivot.rotation.x = rig.openLidAngle * easeInOutCubic(lidOpen);

      applyEarbudTransform(
        rig.leftEarbud,
        rig.dockedLeftPos,
        -1,
        leftOut,
        elapsed,
        _targetLeft,
      );
      applyEarbudTransform(
        rig.rightEarbud,
        rig.dockedRightPos,
        1,
        rightOut,
        elapsed,
        _targetRight,
      );

      const shadowFactor = 1 - floatY * 0.8;
      rig.shadowPlane.scale.setScalar(shadowFactor);
      rig.shadowPlane.position.y = -1.2 - floatY * 0.65;
      materials.contactShadow.opacity = THREE.MathUtils.clamp(
        0.78 * entEased - floatY * 0.9,
        0.35,
        0.9,
      );

      const controlsMoved = controls.update();
      renderer.render(scene, camera);
      needsRender = false;

      // Determine whether another frame is genuinely needed (demand-based idle pause for reduced motion)
      const transitioning =
        lidOpen !== lidOpenTarget ||
        leftOut !== leftOutTarget ||
        rightOut !== rightOutTarget ||
        pendingLidClose ||
        entranceProgress < 1 ||
        currentParallaxX !== (isDraggingControls ? 0 : parallaxX) ||
        currentParallaxY !== (isDraggingControls ? 0 : parallaxY) ||
        isDraggingControls ||
        controlsMoved ||
        needsRender;

      if (prefersReducedMotion && !transitioning) {
        rafRunning = false;
        return;
      }

      // On software GL, stop continuous idle loops once intro settles so CPU stays responsive
      if (isSoftwareGl && userInteracted && !transitioning) {
        rafRunning = false;
        return;
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    rafRunning = true;
    tick();

    return () => {
      disposed = true;
      rafRunning = false;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      visibilityObserver?.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      dom.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', markRectDirty);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      controls.removeEventListener('change', onControlsChange);
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('end', onControlsEnd);
      controls.dispose();
      rectLights.forEach((l) => scene.remove(l));
      rig.dispose();
      materials.dispose();
      envTexture.dispose();
      renderer.dispose();
      const gl = renderer.getContext();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-[#303644] bg-[#080B12] ${className}`}
      >
        <ProductPhoto
          src={OPEN_CASE_PHOTO_URL}
          kind="open-case"
          alt="BETAEVO Wireless Earbuds (BE-001)"
          priority
          imgClassName="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full select-none ${className}`}
      aria-label="Interactive BETAEVO Wireless Earbuds"
    />
  );
}
