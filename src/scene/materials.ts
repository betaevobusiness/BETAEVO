import * as THREE from 'three';

export interface BetaevoMaterials {
  chromeShell: THREE.MeshPhysicalMaterial;
  chromeMachined: THREE.MeshPhysicalMaterial;
  chromeEarbud: THREE.MeshPhysicalMaterial;
  chromeBezel: THREE.MeshPhysicalMaterial;
  speakerGrille: THREE.MeshStandardMaterial;
  lidWhite: THREE.MeshPhysicalMaterial;
  lidInnerWhite: THREE.MeshStandardMaterial;
  lidInnerCeiling: THREE.MeshStandardMaterial;
  lidLogoDecal: THREE.MeshStandardMaterial;
  deckGrey: THREE.MeshStandardMaterial;
  wellGrey: THREE.MeshStandardMaterial;
  wellFloor: THREE.MeshStandardMaterial;
  seamDark: THREE.MeshStandardMaterial;
  portCavity: THREE.MeshStandardMaterial;
  sensorLens: THREE.MeshPhysicalMaterial;
  goldContact: THREE.MeshStandardMaterial;
  siliconeBridge: THREE.MeshPhysicalMaterial;
  labelL: THREE.MeshStandardMaterial;
  labelR: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  textures: THREE.Texture[];
  dispose: () => void;
}

/**
 * High-contrast dark-luxury studio softbox PMREM environment map tuned to match
 * the deep liquid gunmetal-chrome reflections in the real BETAEVO product photos.
 */
export function createStudioEnvironmentMap(
  renderer: THREE.WebGLRenderer,
): THREE.Texture {
  const envScene = new THREE.Scene();
  // Deep charcoal studio room for crisp black-vs-white chrome reflection contrast
  envScene.background = new THREE.Color(0x06080d);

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

  // Large curved-feel overhead studio softbox (creates smooth liquid crown reflection)
  addPanel(15, 10, 0xfafbfd, 3.6, [0, 8.6, 1.0], [0, 0, 0]);
  // Sculpted warm ivory key softbox (matches warm stone bounce visible in macro photos)
  addPanel(5.8, 10.5, 0xfff3e0, 5.2, [8.0, 4.4, 5.8], [0, 0, 0]);
  // Cool silver-white vertical side softbox for opposite chrome hemisphere
  addPanel(4.2, 9.5, 0xe4edf9, 3.4, [-8.4, 3.2, 4.8], [0, 0, 0]);
  // High-intensity rear rim bar to carve out earbud & case silhouette
  addPanel(16, 1.9, 0xffffff, 6.2, [0, 5.2, -7.8], [0, 0, 0]);
  // Razor-sharp upper-front double specular ribbons for realistic chrome glints
  addPanel(18, 0.42, 0xffffff, 5.8, [0, 3.0, 8.8], [0, 0.2, 0]);
  addPanel(16, 0.28, 0xedf4ff, 3.9, [0, 1.55, 9.1], [0, 0, 0]);
  // Narrow side edge catchlight strips
  addPanel(0.85, 8.2, 0xf7fbff, 4.1, [9.3, 0.9, -1.6], [0, 0, 0]);
  addPanel(0.8, 8.2, 0xdbe5f4, 3.0, [-9.3, 0.6, -1.4], [0, 0, 0]);
  // Deep matte-black negative fill flags right along the equator (key to real chrome!)
  addPanel(28, 2.8, 0x020305, 1.0, [0, -0.2, 8.0], [0, 0, 0]);
  addPanel(28, 2.8, 0x020305, 1.0, [0, -0.2, -8.0], [0, 0, 0]);
  addPanel(28, 2.8, 0x020305, 1.0, [9.6, -0.35, 0], [0, 0, 0]);
  addPanel(28, 2.8, 0x020305, 1.0, [-9.6, -0.35, 0], [0, 0, 0]);
  // Subtle warm-travertine studio ground bounce so the lower curve feels grounded & luminous
  addPanel(18, 14, 0x76726c, 1.08, [0, -7.8, 0.8], [0, 0, 0]);
  addPanel(10, 1.6, 0x9da2ac, 1.35, [0, -3.5, 7.6], [0, 0, 0]);
  addPanel(9, 1.4, 0x878d99, 1.0, [0, -3.6, -7.4], [0, 0, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const renderTarget = pmrem.fromScene(envScene, 0.024);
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

/**
 * High-resolution staggered hexagonal acoustic speaker grille (map + bump + roughness).
 */
function createSpeakerGrilleTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const outerR = size * 0.455;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  // Base brushed dark-titanium metallic backing
  const baseGrad = cCtx.createRadialGradient(cx, cy, size * 0.06, cx, cy, outerR);
  baseGrad.addColorStop(0, '#494e56');
  baseGrad.addColorStop(0.75, '#333840');
  baseGrad.addColorStop(0.95, '#1d2026');
  baseGrad.addColorStop(1, '#5d636e');
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#cfcfcf';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#5e5e5e';
  rCtx.fillRect(0, 0, size, size);

  // Subtle recessed dark rim bevel
  cCtx.beginPath();
  cCtx.arc(cx, cy, outerR, 0, Math.PI * 2);
  cCtx.lineWidth = 14;
  cCtx.strokeStyle = '#14171c';
  cCtx.stroke();

  bCtx.beginPath();
  bCtx.arc(cx, cy, outerR, 0, Math.PI * 2);
  bCtx.lineWidth = 16;
  bCtx.strokeStyle = '#202020';
  bCtx.stroke();

  // Concentric hex-staggered precision micro-perforations
  const spacing = 22;
  const rowH = spacing * 0.866;
  const holeR = 6.9;
  const maxHoleDist = outerR - 22;

  for (let row = -12; row <= 12; row++) {
    const y = cy + row * rowH;
    const xOffset = (Math.abs(row) % 2) * (spacing * 0.5);
    for (let col = -12; col <= 12; col++) {
      const x = cx + col * spacing + xOffset;
      const dist = Math.hypot(x - cx, y - cy);
      if (dist > maxHoleDist) continue;

      // Subtle beveled bright lip around each hole
      cCtx.beginPath();
      cCtx.arc(x, y, holeR + 1.6, 0, Math.PI * 2);
      cCtx.fillStyle = '#686f7a';
      cCtx.fill();

      // Deep dark acoustic aperture
      cCtx.beginPath();
      cCtx.arc(x, y, holeR, 0, Math.PI * 2);
      cCtx.fillStyle = '#090a0d';
      cCtx.fill();

      // Recessed hole in bump map
      bCtx.beginPath();
      bCtx.arc(x, y, holeR + 0.5, 0, Math.PI * 2);
      bCtx.fillStyle = '#080808';
      bCtx.fill();

      // Matte interior inside holes vs metallic lands
      rCtx.beginPath();
      rCtx.arc(x, y, holeR, 0, Math.PI * 2);
      rCtx.fillStyle = '#ededed';
      rCtx.fill();
    }
  }

  // Fine inner bright machined ring highlight
  cCtx.beginPath();
  cCtx.arc(cx, cy, outerR - 8, 0, Math.PI * 2);
  cCtx.lineWidth = 4;
  cCtx.strokeStyle = 'rgba(205, 212, 224, 0.55)';
  cCtx.stroke();

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  return { map, bumpMap, roughnessMap };
}

/**
 * Subtle velvety micro-stipple bump texture for soft-touch matte white silicone C-bridge.
 */
function createSiliconeMicroTexture(maxAnisotropy: number): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  // Deterministic pseudo-noise (no external assets)
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < size * size; i++) {
    const v = Math.floor(118 + rand() * 34);
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createLidLogoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, width, height);

  // Dark charcoal-graphite ink matching the real closed-case photo
  ctx.fillStyle = '#24272c';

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
  ctx.strokeStyle = '#24272c';
  ctx.fillStyle = '#24272c';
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

  // Subtle debossed ring matching the open-case photo
  ctx.beginPath();
  ctx.arc(128, 128, 98, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(130, 134, 132, 0.72)';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(224, 223, 217, 0.48)';
  ctx.fill();

  ctx.fillStyle = 'rgba(98, 102, 105, 0.85)';
  ctx.font = '600 112px "Sora", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 128, 134);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Inner lid ceiling with contoured double-pocket recesses and subtle
 * laser-etched compliance typography matching the real open-case photo.
 */
function createInnerLidRecessTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const width = 1024;
  const height = 512;

  const drawRecesses = (ctx: CanvasRenderingContext2D, filled: string) => {
    const cx = width * 0.5;
    const cy = height * 0.5;
    ctx.beginPath();
    // Outer left/right dome pockets for the C-bridges & speaker balls
    ctx.ellipse(cx - 255, cy, 182, 152, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 255, cy, 182, 152, 0, 0, Math.PI * 2);
    ctx.fillStyle = filled;
    ctx.fill();

    // Central softly curved recess bridge
    ctx.beginPath();
    ctx.roundRect(cx - 175, cy - 118, 350, 236, 68);
    ctx.fill();
  };

  const cCanvas = document.createElement('canvas');
  cCanvas.width = width;
  cCanvas.height = height;
  const cCtx = cCanvas.getContext('2d')!;
  cCtx.fillStyle = '#ecebe5';
  cCtx.fillRect(0, 0, width, height);

  cCtx.save();
  cCtx.filter = 'blur(20px)';
  drawRecesses(cCtx, '#cccdc8');
  cCtx.restore();

  cCtx.save();
  cCtx.filter = 'blur(8px)';
  cCtx.translate(width * 0.5, height * 0.5);
  cCtx.scale(0.93, 0.89);
  cCtx.translate(-width * 0.5, -height * 0.5);
  drawRecesses(cCtx, '#ddddd7');
  cCtx.restore();

  // Subtle laser-etched interior compliance text (matches photo_2026-12-20_13-32-10)
  cCtx.save();
  cCtx.fillStyle = 'rgba(72, 75, 80, 0.62)';
  cCtx.font = '500 20px "Inter", system-ui, sans-serif';
  cCtx.textAlign = 'left';
  cCtx.fillText('BETAEVO  Model: BE-001', 298, 224);
  cCtx.font = '400 17px "Inter", system-ui, sans-serif';
  cCtx.fillText('Input: 5V ⎓ 1A   Output: 5V ⎓ 0.2A', 298, 254);
  cCtx.fillText('Wireless Earbuds  Made in India', 298, 282);

  // Clean CE compliance glyph on right side of recess
  cCtx.strokeStyle = 'rgba(72, 75, 80, 0.58)';
  cCtx.lineWidth = 4;
  cCtx.beginPath();
  cCtx.arc(680, 260, 20, Math.PI * 0.55, Math.PI * 1.45);
  cCtx.stroke();
  cCtx.beginPath();
  cCtx.arc(728, 260, 20, Math.PI * 0.55, Math.PI * 1.45);
  cCtx.stroke();
  cCtx.beginPath();
  cCtx.moveTo(710, 260);
  cCtx.lineTo(726, 260);
  cCtx.stroke();
  cCtx.restore();

  const bCanvas = document.createElement('canvas');
  bCanvas.width = width;
  bCanvas.height = height;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#ffffff';
  bCtx.fillRect(0, 0, width, height);
  bCtx.save();
  bCtx.filter = 'blur(18px)';
  drawRecesses(bCtx, '#3a3a3a');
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
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 122);
  grad.addColorStop(0, 'rgba(1, 2, 6, 0.85)');
  grad.addColorStop(0.42, 'rgba(3, 5, 10, 0.45)');
  grad.addColorStop(0.76, 'rgba(3, 5, 10, 0.11)');
  grad.addColorStop(1, 'rgba(3, 5, 10, 0)');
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
  const grille = createSpeakerGrilleTextures(maxAnisotropy);
  const siliconeBump = createSiliconeMicroTexture(maxAnisotropy);
  const shadowTex = createContactShadowTexture();

  // Deep liquid gunmetal-silver chrome matching lower case shell in real photos
  const chromeShell = new THREE.MeshPhysicalMaterial({
    color: 0xe2e6ed,
    metalness: 1.0,
    roughness: 0.024,
    clearcoat: 0.65,
    clearcoatRoughness: 0.032,
    reflectivity: 1.0,
    envMapIntensity: 1.65,
  });

  // Slightly brushed machined stainless/chrome for hinge, grommets & USB-C bezel
  const chromeMachined = new THREE.MeshPhysicalMaterial({
    color: 0xd5dae2,
    metalness: 0.98,
    roughness: 0.13,
    anisotropy: 0.55,
    clearcoat: 0.35,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.38,
  });

  // Ultra-mirror liquid chrome for earbud acoustic orbs & anchor beans
  const chromeEarbud = new THREE.MeshPhysicalMaterial({
    color: 0xe8ecf3,
    metalness: 1.0,
    roughness: 0.018,
    clearcoat: 0.85,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 1.72,
  });

  // Fine polished bezel ring around perforated speaker grille
  const chromeBezel = new THREE.MeshPhysicalMaterial({
    color: 0xcbd0d8,
    metalness: 1.0,
    roughness: 0.09,
    clearcoat: 0.4,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.45,
  });

  // Crisp hex-perforated dark metallic acoustic mesh grille
  const speakerGrille = new THREE.MeshStandardMaterial({
    map: grille.map,
    bumpMap: grille.bumpMap,
    bumpScale: 0.026,
    roughnessMap: grille.roughnessMap,
    metalness: 0.82,
    roughness: 0.55,
    envMapIntensity: 0.85,
  });

  // Pearl-ivory high-gloss ceramic upper case shell
  const lidWhite = new THREE.MeshPhysicalMaterial({
    color: 0xf1f0ea,
    metalness: 0.0,
    roughness: 0.11,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.65,
    envMapIntensity: 1.08,
  });

  const lidInnerWhite = new THREE.MeshStandardMaterial({
    color: 0xe8e7e0,
    metalness: 0.0,
    roughness: 0.38,
    envMapIntensity: 0.82,
  });

  const lidInnerCeiling = new THREE.MeshStandardMaterial({
    map: ceiling.map,
    bumpMap: ceiling.bumpMap,
    bumpScale: 0.032,
    metalness: 0.0,
    roughness: 0.45,
    envMapIntensity: 0.78,
  });

  const lidLogoDecal = new THREE.MeshStandardMaterial({
    map: lidLogoTex,
    transparent: true,
    metalness: 0.06,
    roughness: 0.28,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Matte warm-white molded interior cradle matching real open-case photos
  const deckGrey = new THREE.MeshStandardMaterial({
    color: 0xe8e7e1,
    metalness: 0.0,
    roughness: 0.46,
    envMapIntensity: 0.78,
  });

  const wellGrey = new THREE.MeshStandardMaterial({
    color: 0xcbcac4,
    metalness: 0.0,
    roughness: 0.62,
    envMapIntensity: 0.52,
  });

  const wellFloor = new THREE.MeshStandardMaterial({
    color: 0xb1b2ae,
    metalness: 0.0,
    roughness: 0.76,
    envMapIntensity: 0.38,
  });

  // Hairline dark titanium parting seam (fine, metallic, not rubbery)
  const seamDark = new THREE.MeshStandardMaterial({
    color: 0x1a1e24,
    metalness: 0.78,
    roughness: 0.34,
    envMapIntensity: 0.75,
  });

  const portCavity = new THREE.MeshStandardMaterial({
    color: 0x060709,
    metalness: 0.08,
    roughness: 0.9,
  });

  // Glossy black optical proximity/wear sensor lens
  const sensorLens = new THREE.MeshPhysicalMaterial({
    color: 0x040507,
    metalness: 0.12,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.4,
  });

  // Warm champagne-gold spring pogo charging pins & pads
  const goldContact = new THREE.MeshStandardMaterial({
    color: 0xd9b361,
    metalness: 0.98,
    roughness: 0.15,
    envMapIntensity: 1.38,
  });

  // Velvety matte soft-touch warm-white silicone C-bridge
  const siliconeBridge = new THREE.MeshPhysicalMaterial({
    color: 0xf1f0eb,
    metalness: 0.0,
    roughness: 0.78,
    sheen: 0.42,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xffffff),
    bumpMap: siliconeBump,
    bumpScale: 0.0022,
    envMapIntensity: 0.76,
  });

  const labelL = new THREE.MeshStandardMaterial({
    map: labelLTex,
    transparent: true,
    metalness: 0.0,
    roughness: 0.62,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const labelR = new THREE.MeshStandardMaterial({
    map: labelRTex,
    transparent: true,
    metalness: 0.0,
    roughness: 0.62,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.74,
  });

  const textures = [
    lidLogoTex,
    labelLTex,
    labelRTex,
    ceiling.map,
    ceiling.bumpMap,
    grille.map,
    grille.bumpMap,
    grille.roughnessMap,
    siliconeBump,
    shadowTex,
  ];

  const allMaterials = [
    chromeShell,
    chromeMachined,
    chromeEarbud,
    chromeBezel,
    speakerGrille,
    lidWhite,
    lidInnerWhite,
    lidInnerCeiling,
    lidLogoDecal,
    deckGrey,
    wellGrey,
    wellFloor,
    seamDark,
    portCavity,
    sensorLens,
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
    chromeBezel,
    speakerGrille,
    lidWhite,
    lidInnerWhite,
    lidInnerCeiling,
    lidLogoDecal,
    deckGrey,
    wellGrey,
    wellFloor,
    seamDark,
    portCavity,
    sensorLens,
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
