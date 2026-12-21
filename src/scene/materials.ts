import * as THREE from 'three';

export interface BetaevoMaterials {
  chromeShell: THREE.MeshPhysicalMaterial;
  chromeMachined: THREE.MeshPhysicalMaterial;
  chromeEarbud: THREE.MeshPhysicalMaterial;
  lidWhite: THREE.MeshPhysicalMaterial;
  lidInnerWhite: THREE.MeshStandardMaterial;
  lidInnerCeiling: THREE.MeshStandardMaterial;
  lidLogoDecal: THREE.MeshStandardMaterial;
  deckGrey: THREE.MeshStandardMaterial;
  wellGrey: THREE.MeshStandardMaterial;
  seamDark: THREE.MeshStandardMaterial;
  portCavity: THREE.MeshStandardMaterial;
  goldContact: THREE.MeshStandardMaterial;
  siliconeBridge: THREE.MeshPhysicalMaterial;
  labelL: THREE.MeshStandardMaterial;
  labelR: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  textures: THREE.Texture[];
  dispose: () => void;
}

/**
 * High-contrast dark-luxury studio softbox PMREM environment map
 * producing natural liquid-chrome reflections against deep midnight black (#080B12).
 */
export function createStudioEnvironmentMap(
  renderer: THREE.WebGLRenderer,
): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x11151d);

  const addPanel = (
    w: number,
    h: number,
    color: number,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0],
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  // Bright overhead cyclorama softbox
  addPanel(16, 12, 0xfbfcfe, 3.2, [0, 8.5, 0.5], [0, 0, 0]);
  // Restrained warm cream architectural key strip
  addPanel(7.5, 11, 0xfff3e4, 4.1, [8.2, 4.2, 6.2], [0, 0, 0]);
  // Cool silver fill strip
  addPanel(6.8, 9.5, 0xe8eff8, 2.35, [-8.5, 3.0, 5.2], [0, 0, 0]);
  // Crisp rear rim light bar
  addPanel(15, 2.2, 0xffffff, 5.0, [0, 5.4, -7.8], [0, 0, 0]);
  // Thin upper-front specular ribbon for double-glint chrome lip highlights
  addPanel(18, 0.65, 0xffffff, 4.6, [0, 2.65, 8.8], [0, 0.2, 0]);
  addPanel(16, 0.42, 0xf4f8ff, 3.2, [0, 1.35, 9.0], [0, 0, 0]);
  // Vertical side catchlights for curved chrome shoulders
  addPanel(1.3, 8.5, 0xf9fbff, 2.8, [9.2, 0.5, -1.5], [0, 0, 0]);
  addPanel(1.1, 8.5, 0xdce6f5, 2.1, [-9.2, 0.2, -1.2], [0, 0, 0]);
  // Crisp dark equator horizon bands for authentic mirror-chrome contrast
  addPanel(26, 2.2, 0x050609, 1.0, [0, -0.35, 8.4], [0, 0, 0]);
  addPanel(26, 2.2, 0x050609, 1.0, [0, -0.35, -8.4], [0, 0, 0]);
  addPanel(26, 2.2, 0x06070a, 1.0, [9.8, -0.4, 0], [0, 0, 0]);
  addPanel(26, 2.2, 0x06070a, 1.0, [-9.8, -0.4, 0], [0, 0, 0]);
  // Mid-grey lower floor bounce so chrome belly stays luminous
  addPanel(18, 14, 0x7d838e, 1.18, [0, -7.8, 0.5], [0, 0, 0]);
  addPanel(11, 2.4, 0x9aa3b2, 1.25, [0, -3.6, 7.6], [0, 0, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const renderTarget = pmrem.fromScene(envScene, 0.032);
  const envTexture = renderTarget.texture;

  envScene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  });
  pmrem.dispose();

  return envTexture;
}

function createLidLogoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = '#232528';

  ctx.save();
  const monoScale = 3.25;
  const monoW = 112 * monoScale;
  ctx.translate((width - monoW) * 0.5, 68);
  ctx.scale(monoScale, monoScale);

  const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  roundRect(2, 4, 6.5, 8.5, 0.8);
  roundRect(2, 18.5, 6.5, 19, 0.8);
  roundRect(2, 43.5, 6.5, 8.5, 0.8);

  const bPath = new Path2D(
    'M12.5 4H36.5C46.2 4 52 9.4 52 17C52 22.4 48.8 26.2 43.2 28C48.8 29.8 52 33.6 52 39C52 46.6 46.2 52 36.5 52H12.5V43.5H35.8C40.4 43.5 43.2 41.4 43.2 38C43.2 34.4 40.2 32.2 34.8 32.2H12.5V23.8H34.8C40.2 23.8 43.2 21.6 43.2 18C43.2 14.6 40.4 12.5 35.8 12.5H12.5V4Z',
  );
  ctx.fill(bPath);

  const ePath = new Path2D(
    'M109.5 4H75.5C65.8 4 60 9.4 60 17C60 22.4 63.2 26.2 68.8 28C63.2 29.8 60 33.6 60 39C60 46.6 65.8 52 75.5 52H109.5V43.5H76.2C71.6 43.5 68.8 41.4 68.8 38C68.8 34.4 71.8 32.2 77.2 32.2H109.5V23.8H77.2C71.8 23.8 68.8 21.6 68.8 18C68.8 14.6 71.6 12.5 76.2 12.5H109.5V4Z',
  );
  ctx.fill(ePath);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#232528';
  ctx.fillStyle = '#232528';
  ctx.lineWidth = 10.5;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';

  const glyphH = 74;
  const topY = 304;
  const botY = topY + glyphH;
  const midY = topY + glyphH * 0.5;
  const gap = 36;
  const widths = [52, 46, 52, 60, 46, 58, 62];
  const totalW =
    widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1);
  let x = (width - totalW) * 0.5;

  {
    const w = widths[0];
    ctx.fillRect(x, topY, 10.5, glyphH);
    ctx.beginPath();
    ctx.moveTo(x + 8, topY + 5.2);
    ctx.lineTo(x + w - 18, topY + 5.2);
    ctx.arc(x + w - 18, topY + 20.5, 15.3, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.lineTo(x + 8, midY - 1.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 8, midY - 1.5);
    ctx.lineTo(x + w - 15, midY - 1.5);
    ctx.arc(x + w - 15, midY + 17.5, 19, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.lineTo(x + 8, botY - 5.2);
    ctx.stroke();
    x += w + gap;
  }
  {
    const w = widths[1];
    ctx.fillRect(x, topY, 10.5, glyphH);
    ctx.fillRect(x, topY, w, 10.5);
    ctx.fillRect(x, midY - 5, w - 8, 10);
    ctx.fillRect(x, botY - 10.5, w, 10.5);
    x += w + gap;
  }
  {
    const w = widths[2];
    ctx.fillRect(x, topY, w, 10.5);
    ctx.fillRect(x + (w - 10.5) * 0.5, topY, 10.5, glyphH);
    x += w + gap;
  }
  {
    const w = widths[3];
    ctx.beginPath();
    ctx.moveTo(x + 4, botY);
    ctx.lineTo(x + w * 0.5, topY + 5);
    ctx.lineTo(x + w - 4, botY);
    ctx.stroke();
    x += w + gap;
  }
  {
    const w = widths[4];
    ctx.fillRect(x, topY, 10.5, glyphH);
    ctx.fillRect(x, topY, w, 10.5);
    ctx.fillRect(x, midY - 5, w - 8, 10);
    ctx.fillRect(x, botY - 10.5, w, 10.5);
    x += w + gap;
  }
  {
    const w = widths[5];
    ctx.beginPath();
    ctx.moveTo(x + 4, topY);
    ctx.lineTo(x + w * 0.5, botY - 5);
    ctx.lineTo(x + w - 4, topY);
    ctx.stroke();
    x += w + gap;
  }
  {
    const w = widths[6];
    ctx.beginPath();
    ctx.ellipse(
      x + w * 0.5,
      topY + glyphH * 0.5,
      w * 0.5 - 5.5,
      glyphH * 0.5 - 5.2,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createDeckLabelTexture(
  letter: 'L' | 'R',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.fillStyle = '#cccfcc';
  ctx.fill();

  ctx.lineWidth = 10;
  ctx.strokeStyle = '#9aa09c';
  ctx.stroke();

  ctx.fillStyle = '#62686d';
  ctx.font = '700 116px "Sora", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 128, 134);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createInnerLidRecessTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const width = 1024;
  const height = 512;

  const drawCloud = (ctx: CanvasRenderingContext2D, filled: string) => {
    ctx.beginPath();
    const cx = width * 0.5;
    const cy = height * 0.5;
    ctx.ellipse(cx - 245, cy, 178, 148, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 102, cy + 4, 128, 118, 0, 0, Math.PI * 2);
    ctx.roundRect(cx - 65, cy - 82, 130, 164, 52);
    ctx.ellipse(cx + 102, cy + 4, 128, 118, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 245, cy, 178, 148, 0, 0, Math.PI * 2);
    ctx.fillStyle = filled;
    ctx.fill();
  };

  const cCanvas = document.createElement('canvas');
  cCanvas.width = width;
  cCanvas.height = height;
  const cCtx = cCanvas.getContext('2d')!;
  cCtx.fillStyle = '#ecebe5';
  cCtx.fillRect(0, 0, width, height);

  cCtx.save();
  cCtx.filter = 'blur(18px)';
  drawCloud(cCtx, '#d1d2ce');
  cCtx.restore();

  cCtx.save();
  cCtx.filter = 'blur(7px)';
  cCtx.translate(width * 0.5, height * 0.5);
  cCtx.scale(0.94, 0.9);
  cCtx.translate(-width * 0.5, -height * 0.5);
  drawCloud(cCtx, '#e0e1dd');
  cCtx.restore();

  const bCanvas = document.createElement('canvas');
  bCanvas.width = width;
  bCanvas.height = height;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#ffffff';
  bCtx.fillRect(0, 0, width, height);
  bCtx.save();
  bCtx.filter = 'blur(16px)';
  drawCloud(bCtx, '#353535');
  bCtx.restore();

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
  grad.addColorStop(0, 'rgba(2, 4, 8, 0.8)');
  grad.addColorStop(0.45, 'rgba(4, 6, 12, 0.42)');
  grad.addColorStop(0.78, 'rgba(4, 6, 12, 0.1)');
  grad.addColorStop(1, 'rgba(4, 6, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createBetaevoMaterials(
  maxAnisotropy: number,
): BetaevoMaterials {
  const lidLogoTex = createLidLogoTexture(maxAnisotropy);
  const labelLTex = createDeckLabelTexture('L', maxAnisotropy);
  const labelRTex = createDeckLabelTexture('R', maxAnisotropy);
  const ceiling = createInnerLidRecessTexture(maxAnisotropy);
  const shadowTex = createContactShadowTexture();

  const chromeShell = new THREE.MeshPhysicalMaterial({
    color: 0xf6f7f9,
    metalness: 1.0,
    roughness: 0.038,
    clearcoat: 0.35,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.38,
  });

  const chromeMachined = new THREE.MeshPhysicalMaterial({
    color: 0xf2f4f7,
    metalness: 1.0,
    roughness: 0.065,
    clearcoat: 0.25,
    clearcoatRoughness: 0.09,
    envMapIntensity: 1.32,
  });

  const chromeEarbud = new THREE.MeshPhysicalMaterial({
    color: 0xf6f8fa,
    metalness: 1.0,
    roughness: 0.035,
    clearcoat: 0.4,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.42,
  });

  const lidWhite = new THREE.MeshPhysicalMaterial({
    color: 0xecebe5,
    metalness: 0.02,
    roughness: 0.13,
    clearcoat: 0.95,
    clearcoatRoughness: 0.065,
    envMapIntensity: 1.05,
  });

  const lidInnerWhite = new THREE.MeshStandardMaterial({
    color: 0xe5e5df,
    metalness: 0.0,
    roughness: 0.36,
    envMapIntensity: 0.85,
  });

  const lidInnerCeiling = new THREE.MeshStandardMaterial({
    map: ceiling.map,
    bumpMap: ceiling.bumpMap,
    bumpScale: 0.035,
    metalness: 0.0,
    roughness: 0.42,
    envMapIntensity: 0.8,
  });

  const lidLogoDecal = new THREE.MeshStandardMaterial({
    map: lidLogoTex,
    transparent: true,
    metalness: 0.05,
    roughness: 0.32,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const deckGrey = new THREE.MeshStandardMaterial({
    color: 0xd6d8d5,
    metalness: 0.02,
    roughness: 0.62,
    envMapIntensity: 0.72,
  });

  const wellGrey = new THREE.MeshStandardMaterial({
    color: 0xb7bab5,
    metalness: 0.02,
    roughness: 0.68,
    envMapIntensity: 0.55,
  });

  const seamDark = new THREE.MeshStandardMaterial({
    color: 0x26282c,
    metalness: 0.25,
    roughness: 0.62,
  });

  const portCavity = new THREE.MeshStandardMaterial({
    color: 0x0b0c0e,
    metalness: 0.1,
    roughness: 0.85,
  });

  const goldContact = new THREE.MeshStandardMaterial({
    color: 0xc5a25d,
    metalness: 0.96,
    roughness: 0.2,
    envMapIntensity: 1.2,
  });

  const siliconeBridge = new THREE.MeshPhysicalMaterial({
    color: 0xe7e8e4,
    metalness: 0.0,
    roughness: 0.46,
    clearcoat: 0.08,
    clearcoatRoughness: 0.52,
    envMapIntensity: 0.82,
  });

  const labelL = new THREE.MeshStandardMaterial({
    map: labelLTex,
    transparent: true,
    metalness: 0.0,
    roughness: 0.58,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const labelR = new THREE.MeshStandardMaterial({
    map: labelRTex,
    transparent: true,
    metalness: 0.0,
    roughness: 0.58,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });

  const textures = [
    lidLogoTex,
    labelLTex,
    labelRTex,
    ceiling.map,
    ceiling.bumpMap,
    shadowTex,
  ];

  const allMaterials = [
    chromeShell,
    chromeMachined,
    chromeEarbud,
    lidWhite,
    lidInnerWhite,
    lidInnerCeiling,
    lidLogoDecal,
    deckGrey,
    wellGrey,
    seamDark,
    portCavity,
    goldContact,
    siliconeBridge,
    labelL,
    labelR,
    contactShadow,
  ];

  return {
    chromeShell,
    chromeMachined,
    chromeEarbud,
    lidWhite,
    lidInnerWhite,
    lidInnerCeiling,
    lidLogoDecal,
    deckGrey,
    wellGrey,
    seamDark,
    portCavity,
    goldContact,
    siliconeBridge,
    labelL,
    labelR,
    contactShadow,
    textures,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
