import * as THREE from 'three';
import { StudioPhotoKind } from '../types/app';
import { buildBetaevoModel } from './buildBetaevoModel';
import { createBetaevoMaterials, createStudioEnvironmentMap } from './materials';

const snapshotCache: Partial<Record<StudioPhotoKind, string>> = {};
let inflightPromise: Promise<Record<StudioPhotoKind, string>> | null = null;

/**
 * Renders 3 dark-luxury studio views (open case, closed case, earbuds detail)
 * directly from the exact BETAEVO procedural 3D model when uploaded photographs
 * are not yet assigned in `src/data/product.ts`.
 */
export function getBetaevoStudioSnapshots(): Promise<
  Record<StudioPhotoKind, string>
> {
  if (
    snapshotCache['open-case'] &&
    snapshotCache['closed-case'] &&
    snapshotCache['earbuds-macro']
  ) {
    return Promise.resolve({
      'open-case': snapshotCache['open-case'],
      'closed-case': snapshotCache['closed-case'],
      'earbuds-macro': snapshotCache['earbuds-macro'],
    });
  }

  if (inflightPromise) return inflightPromise;

  inflightPromise = new Promise((resolve, reject) => {
    window.setTimeout(() => {
      let renderer: THREE.WebGLRenderer | null = null;
      let envMap: THREE.Texture | null = null;
      try {
        const width = 960;
        const height = 720;

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: false,
          preserveDrawingBuffer: true,
          powerPreference: 'default',
        });
        renderer.setSize(width, height, false);
        renderer.setPixelRatio(1);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;
        renderer.setClearColor(0x0b0f19, 1);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0b0f19);

        envMap = createStudioEnvironmentMap(renderer);
        scene.environment = envMap;

        const materials = createBetaevoMaterials(
          Math.min(4, renderer.capabilities.getMaxAnisotropy()),
        );
        const rig = buildBetaevoModel(materials);
        scene.add(rig.root);

        const hemi = new THREE.HemisphereLight(0xf3f7ff, 0x161c2a, 0.85);
        scene.add(hemi);
        const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.25);
        keyLight.position.set(4.5, 6.2, 5.2);
        scene.add(keyLight);
        const fillLight = new THREE.DirectionalLight(0xdce8fa, 1.05);
        fillLight.position.set(-5.0, 2.8, 4.0);
        scene.add(fillLight);
        const rimLight = new THREE.DirectionalLight(0xffffff, 1.55);
        rimLight.position.set(-1.5, 4.8, -6.0);
        scene.add(rimLight);

        const camera = new THREE.PerspectiveCamera(31, width / height, 0.1, 40);

        // Shot 1: Open Case 3/4 view
        rig.shadowPlane.visible = true;
        rig.shadowPlane.position.y = -1.2;
        rig.lidPivot.rotation.x = rig.openLidAngle;
        rig.leftEarbud.position.copy(rig.dockedLeftPos);
        rig.rightEarbud.position.copy(rig.dockedRightPos);
        rig.root.position.set(0, 0, 0);
        rig.root.rotation.set(0, -0.18, 0);
        camera.position.set(0.55, 1.56, 4.95);
        camera.lookAt(0, 0.25, -0.1);
        renderer.render(scene, camera);
        snapshotCache['open-case'] = canvas.toDataURL('image/png');

        // Shot 2: Closed Case hero 3/4 view
        scene.background = new THREE.Color(0x0c1220);
        rig.lidPivot.rotation.x = 0;
        rig.root.rotation.set(0, 0.24, 0);
        camera.position.set(-0.35, 0.72, 4.45);
        camera.lookAt(0, 0.02, 0);
        renderer.render(scene, camera);
        snapshotCache['closed-case'] = canvas.toDataURL('image/png');

        // Shot 3: Earbuds macro detail
        scene.background = new THREE.Color(0x0d1322);
        rig.shadowPlane.visible = false;
        rig.root.position.set(0, -3.8, 0);
        const leftClone = rig.leftEarbud.clone(true);
        const rightClone = rig.rightEarbud.clone(true);
        leftClone.position.set(-0.6, 0, 0.08);
        leftClone.rotation.set(0.14, 0.56, -0.06);
        rightClone.position.set(0.6, 0.04, -0.08);
        rightClone.rotation.set(-0.08, -0.52, 0.08);
        scene.add(leftClone, rightClone);

        camera.position.set(0.08, 0.62, 3.05);
        camera.lookAt(0, 0.12, 0);
        renderer.render(scene, camera);
        snapshotCache['earbuds-macro'] = canvas.toDataURL('image/png');

        scene.remove(leftClone, rightClone);
        rig.dispose();
        materials.dispose();
        envMap.dispose();
        renderer.dispose();
        const gl = renderer.getContext();
        gl.getExtension('WEBGL_lose_context')?.loseContext();

        resolve({
          'open-case': snapshotCache['open-case']!,
          'closed-case': snapshotCache['closed-case']!,
          'earbuds-macro': snapshotCache['earbuds-macro']!,
        });
      } catch (err) {
        envMap?.dispose();
        renderer?.dispose();
        inflightPromise = null;
        reject(err);
      }
    }, 60);
  });

  return inflightPromise;
}
