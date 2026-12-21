import * as THREE from 'three';
import { BetaevoMaterials } from './materials';

export type ClickablePart = 'lid' | 'left' | 'right';

export interface BetaevoModelRig {
  root: THREE.Group;
  lidPivot: THREE.Group;
  leftEarbud: THREE.Group;
  rightEarbud: THREE.Group;
  shadowPlane: THREE.Mesh;
  clickableMeshes: THREE.Mesh[];
  allMeshes: THREE.Mesh[];
  dockedLeftPos: THREE.Vector3;
  dockedRightPos: THREE.Vector3;
  openLidAngle: number;
  dispose: () => void;
}

// Refined super-ellipsoid river-pebble proportions matching the real BETAEVO BE-001 photos
const RX = 1.42;
const RY = 1.04;
const RZ = 0.68;
const SEAM_Y_NORM = 0.0;
const SEAM_Y = SEAM_Y_NORM * RY;
const SUPER_E = 0.84; // smooth rounded pebble fullness (<1 = fuller corners)

function signedPow(v: number, p: number): number {
  return Math.sign(v) * Math.pow(Math.abs(v), p);
}

/**
 * Evaluates a point on the charging case super-ellipsoid surface.
 * phi: 0 = front (+Z) ... PI/2 = right (+X) ... PI = back (-Z)
 * theta: 0 = top pole (+Y) ... PI/2 = equator ... PI = bottom pole (-Y)
 */
function sampleCasePoint(
  theta: number,
  phi: number,
  scale = 1,
  target = new THREE.Vector3(),
): THREE.Vector3 {
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const sinP = Math.sin(phi);
  const cosP = Math.cos(phi);

  const ringR = Math.pow(Math.max(0, sinT), SUPER_E);
  const x = RX * scale * ringR * signedPow(sinP, SUPER_E);
  const z = RZ * scale * ringR * signedPow(cosP, SUPER_E);
  const y = RY * scale * signedPow(cosT, SUPER_E);

  return target.set(x, y, z);
}

const SEAM_THETA = Math.PI * 0.5;
const SEAM_RX = RX;
const SEAM_RZ = RZ;
const HINGE_Z = -SEAM_RZ * 0.94;
const DECK_HEIGHT = 0.145;
const COLLAR_TOP_Y = SEAM_Y + DECK_HEIGHT;

function createSuperEllipsoidShell(
  thetaStart: number,
  thetaEnd: number,
  thetaSegments: number,
  phiSegments: number,
  scale = 1,
  flipNormals = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Vector3();

  for (let iy = 0; iy <= thetaSegments; iy++) {
    const v = iy / thetaSegments;
    const theta = thetaStart + (thetaEnd - thetaStart) * v;
    for (let ix = 0; ix <= phiSegments; ix++) {
      const u = ix / phiSegments;
      const phi = u * Math.PI * 2;
      sampleCasePoint(theta, phi, scale, tmp);
      positions.push(tmp.x, tmp.y, tmp.z);
      uvs.push(u, 1 - v);
    }
  }

  const stride = phiSegments + 1;
  for (let iy = 0; iy < thetaSegments; iy++) {
    for (let ix = 0; ix < phiSegments; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      if (flipNormals) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSeamContourShape(scaleX = 1, scaleZ = 1, segments = 76): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const phi = (i / segments) * Math.PI * 2;
    const x = SEAM_RX * scaleX * signedPow(Math.sin(phi), SUPER_E);
    // Shape sits in XY; after rotateX(-PI/2), shape +Y maps to -Z
    const y = SEAM_RZ * scaleZ * signedPow(Math.cos(phi), SUPER_E);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * Adds a rounded oblong / elliptical cutout hole to a THREE.Shape
 * (remember: after rotateX(-PI/2), shapeY = -worldZ).
 */
function addEllipticalHole(
  shape: THREE.Shape,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  segments = 36,
): void {
  const hole = new THREE.Path();
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const px = cx + Math.cos(a) * rx;
    const py = -cz + Math.sin(a) * rz;
    if (i === 0) hole.moveTo(px, py);
    else hole.lineTo(px, py);
  }
  hole.closePath();
  shape.holes.push(hole);
}

/**
 * Curved front dome logo patch conforming precisely to the pearl-white upper lid exterior.
 */
function createCurvedLidDecalGeometry(): THREE.BufferGeometry {
  const thetaSegs = 18;
  const phiSegs = 32;
  const thetaMin = SEAM_THETA - 0.72;
  const thetaMax = SEAM_THETA - 0.16;
  const phiSpan = 0.56;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Vector3();

  for (let iy = 0; iy <= thetaSegs; iy++) {
    const v = iy / thetaSegs;
    const theta = thetaMin + (thetaMax - thetaMin) * v;
    for (let ix = 0; ix <= phiSegs; ix++) {
      const u = ix / phiSegs;
      const phi = -phiSpan + u * (phiSpan * 2);
      sampleCasePoint(theta, phi, 1.0036, tmp);
      positions.push(tmp.x, tmp.y, tmp.z);
      uvs.push(u, 1 - v);
    }
  }

  const stride = phiSegs + 1;
  for (let iy = 0; iy < thetaSegs; iy++) {
    for (let ix = 0; ix < phiSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Aligns a tapered brushed-chrome grommet collar seamlessly along the silicone tube end tangent.
 */
function createTaperedGrommet(
  position: THREE.Vector3,
  tangentOut: THREE.Vector3,
  material: THREE.Material,
  geometries: THREE.BufferGeometry[],
  tag: (m: THREE.Mesh) => THREE.Mesh,
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(position);
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(up, tangentOut.clone().normalize());
  g.quaternion.copy(q);

  // Subtle flared lathe collar hugging the silicone shaft smoothly
  const pts = [
    new THREE.Vector2(0.056, 0.042),
    new THREE.Vector2(0.064, 0.036),
    new THREE.Vector2(0.067, 0.022),
    new THREE.Vector2(0.075, 0.008),
    new THREE.Vector2(0.088, -0.004),
    new THREE.Vector2(0.098, -0.02),
  ];
  const collarGeo = new THREE.LatheGeometry(pts, 32);
  geometries.push(collarGeo);
  g.add(tag(new THREE.Mesh(collarGeo, material)));

  // Delicate machined micro-ring accent around upper lip
  const lipGeo = new THREE.TorusGeometry(0.064, 0.0032, 10, 32);
  lipGeo.rotateX(Math.PI * 0.5);
  geometries.push(lipGeo);
  const lip = tag(new THREE.Mesh(lipGeo, material));
  lip.position.y = 0.034;
  g.add(lip);

  return g;
}

/**
 * Builds one realistic open-ear C-bridge clip-on earbud matching all 4 real photos:
 *  - Outer liquid-chrome acoustic sphere with crisp recessed hex-perforated speaker grille
 *  - Inner sculpted ovoid/kidney liquid-chrome battery bean with acoustic vents, wear sensor & gold pads
 *  - Hairline titanium equator parting seams
 *  - Smooth flush tapered chrome grommet collars
 *  - Plump velvety matte white silicone C-bridge arch
 *
 * Docked orientation matches photo_2026-12-20_13-32-10:
 *  - Speaker ball sits in the OUTER deep round socket (marked L / R)
 *  - Larger anchor bean sits in the CENTER oblong bay (over the 2 gold pogo pins)
 *  - Silicone C-bridge arches gracefully upward out of the open charging case
 */
function buildEarbud(
  side: 'left' | 'right',
  materials: BetaevoMaterials,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const dir = side === 'left' ? -1 : 1; // -1 = left (-X outer), +1 = right (+X outer)
  const group = new THREE.Group();
  group.name = `earbud-${side}`;

  const tag = (mesh: THREE.Mesh) => {
    mesh.userData.part = side as ClickablePart;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Relative to docked pivot at (±0.565, COLLAR_TOP_Y + 0.025, 0)
  // Outer speaker ball aligns to world x = ±0.85, z = +0.02
  const speakerCenter = new THREE.Vector3(dir * 0.285, -0.015, 0.02);
  // Inner anchor bean aligns to world x = ±0.295, z = -0.02
  const beanCenter = new THREE.Vector3(-dir * 0.27, -0.01, -0.02);

  // --- 1. OUTER SPEAKER BALL (high-segment liquid-chrome acoustic orb) ---
  const spRadius = 0.196;
  const speakerGeo = new THREE.SphereGeometry(spRadius, 48, 36);
  geometries.push(speakerGeo);
  const speakerBall = tag(new THREE.Mesh(speakerGeo, materials.chromeEarbud));
  speakerBall.scale.set(0.98, 0.99, 1.0);
  speakerBall.position.copy(speakerCenter);
  group.add(speakerBall);

  // Razor-fine hairline parting seam around speaker orb
  const spSeamGeo = new THREE.TorusGeometry(spRadius * 0.992, 0.0022, 8, 56);
  geometries.push(spSeamGeo);
  const spSeam = tag(new THREE.Mesh(spSeamGeo, materials.seamDark));
  spSeam.scale.set(0.985, 0.995, 1.0);
  spSeam.position.copy(speakerCenter);
  spSeam.rotation.y = Math.PI * 0.5;
  spSeam.rotation.x = 0.18;
  group.add(spSeam);

  // Recessed circular hex-perforated speaker grille facing slightly inward, forward & up
  const grilleGroup = new THREE.Group();
  const grilleNormal = new THREE.Vector3(-dir * 0.88, 0.22, 0.42).normalize();
  // Account for speakerBall's (0.98, 0.99, 1.0) scale along grilleNormal so bezel seats flush outside the sphere
  const effectiveRadius =
    spRadius /
    Math.hypot(
      grilleNormal.x / 0.98,
      grilleNormal.y / 0.99,
      grilleNormal.z / 1.0,
    );
  grilleGroup.position
    .copy(speakerCenter)
    .addScaledVector(grilleNormal, effectiveRadius * 0.996);
  grilleGroup.lookAt(
    grilleGroup.position.clone().add(grilleNormal),
  );

  // Chamfered chrome outer speaker bezel ring (wraps cleanly into the chrome orb)
  const bezelPts = [
    new THREE.Vector2(0.086, -0.024),
    new THREE.Vector2(0.086, 0.008),
    new THREE.Vector2(0.095, 0.014),
    new THREE.Vector2(0.109, 0.011),
    new THREE.Vector2(0.118, -0.006),
    new THREE.Vector2(0.122, -0.026),
  ];
  const bezelGeo = new THREE.LatheGeometry(bezelPts, 40);
  bezelGeo.rotateX(Math.PI * 0.5);
  geometries.push(bezelGeo);
  grilleGroup.add(tag(new THREE.Mesh(bezelGeo, materials.chromeBezel)));

  // Perforated metallic acoustic mesh disc seated inside bezel
  const grilleDiscGeo = new THREE.CircleGeometry(0.089, 40);
  geometries.push(grilleDiscGeo);
  const grilleMesh = tag(new THREE.Mesh(grilleDiscGeo, materials.speakerGrille));
  grilleMesh.position.z = 0.009;
  grilleGroup.add(grilleMesh);

  // Subtle dark outer acoustic recess ring
  const recessRingGeo = new THREE.RingGeometry(0.085, 0.093, 40);
  geometries.push(recessRingGeo);
  const recessRing = tag(new THREE.Mesh(recessRingGeo, materials.portCavity));
  recessRing.position.z = 0.0105;
  grilleGroup.add(recessRing);
  group.add(grilleGroup);

  // --- 2. INNER ANCHOR / BATTERY BEAN (sculpted plump smooth ovoid capsule) ---
  const beanPts: THREE.Vector2[] = [];
  const beanSegs = 28;
  for (let i = 0; i <= beanSegs; i++) {
    const t = i / beanSegs;
    const angle = Math.PI - t * Math.PI;
    // Full rounded organic pebble/bean curvature matching photo_2026-12-20_13-32-23
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    const full = Math.pow(Math.max(0.0001, sinA), 0.88);
    const r = Math.max(0.002, full * (0.184 + 0.012 * Math.cos(angle * 2)));
    const y = signedPow(cosA, 0.92) * 0.236;
    beanPts.push(new THREE.Vector2(r, y));
  }
  const beanGeo = new THREE.LatheGeometry(beanPts, 48);
  geometries.push(beanGeo);
  const beanMesh = tag(new THREE.Mesh(beanGeo, materials.chromeEarbud));
  beanMesh.scale.set(0.86, 1.0, 1.08);
  beanMesh.position.copy(beanCenter);
  beanMesh.rotation.z = -dir * 0.08;
  beanMesh.rotation.x = 0.14;
  group.add(beanMesh);

  // Razor-fine lengthwise parting seam groove on anchor bean
  const beanSeamGeo = new THREE.TorusGeometry(0.186, 0.0022, 8, 56);
  geometries.push(beanSeamGeo);
  const beanSeam = tag(new THREE.Mesh(beanSeamGeo, materials.seamDark));
  beanSeam.scale.set(1.07, 1.26, 0.98);
  beanSeam.position.copy(beanCenter);
  beanSeam.rotation.y = Math.PI * 0.5;
  beanSeam.rotation.x = 0.14;
  beanSeam.rotation.z = -dir * 0.08;
  group.add(beanSeam);

  // Subtle recessed micro-vents / acoustic ports projected flush onto bean surface
  const addMicroPort = (dirVec: THREE.Vector3, radius: number, useLens = false) => {
    const d = dirVec.clone().normalize();
    // Exact ellipsoid semi-axes of the anchor bean: (0.184*0.86, 0.236, 0.184*1.08)
    const rx = 0.158;
    const ry = 0.236;
    const rz = 0.198;
    const t = 1 / Math.hypot(d.x / rx, d.y / ry, d.z / rz);
    const localPos = d.clone().multiplyScalar(t * 1.004);
    const pos = beanCenter.clone().add(localPos);
    // Outward ellipsoid surface normal = (x/rx^2, y/ry^2, z/rz^2)
    const normal = new THREE.Vector3(
      localPos.x / (rx * rx),
      localPos.y / (ry * ry),
      localPos.z / (rz * rz),
    ).normalize();

    const pGroup = new THREE.Group();
    pGroup.position.copy(pos);
    pGroup.lookAt(pos.clone().add(normal));

    const ringGeo = new THREE.TorusGeometry(radius * 1.18, radius * 0.24, 8, 22);
    geometries.push(ringGeo);
    pGroup.add(tag(new THREE.Mesh(ringGeo, materials.chromeBezel)));

    const capGeo = new THREE.CircleGeometry(radius, 22);
    geometries.push(capGeo);
    const cap = tag(
      new THREE.Mesh(capGeo, useLens ? materials.sensorLens : materials.portCavity),
    );
    cap.position.z = 0.002;
    pGroup.add(cap);
    group.add(pGroup);
  };

  // Two subtle acoustic/mic ports on the front-upper curve of the bean
  addMicroPort(new THREE.Vector3(-dir * 0.62, 0.16, 0.76), 0.016, false);
  addMicroPort(new THREE.Vector3(-dir * 0.68, -0.22, 0.69), 0.013, false);
  // Glossy black optical wear sensor facing inward/front
  addMicroPort(new THREE.Vector3(dir * 0.45, -0.1, 0.88), 0.024, true);

  // 2 recessed gold-brass charging pads underneath anchor bean (align with case pogo pins!)
  const padBezelGeo = new THREE.CylinderGeometry(0.027, 0.027, 0.012, 20);
  const padDiscGeo = new THREE.CylinderGeometry(0.021, 0.021, 0.015, 20);
  geometries.push(padBezelGeo, padDiscGeo);
  for (const dz of [-0.052, 0.052]) {
    const padRing = tag(new THREE.Mesh(padBezelGeo, materials.seamDark));
    padRing.position.set(beanCenter.x, beanCenter.y - 0.224, beanCenter.z + dz);
    group.add(padRing);

    const pad = tag(new THREE.Mesh(padDiscGeo, materials.goldContact));
    pad.position.set(beanCenter.x, beanCenter.y - 0.226, beanCenter.z + dz);
    group.add(pad);
  }

  // --- 3. PLUMP VELVETY MATTE WHITE SILICONE C-BRIDGE ARCH ---
  // Smooth continuous sweeping horseshoe emerging gracefully from both chrome shells
  const startPt = new THREE.Vector3(
    beanCenter.x - dir * 0.035,
    beanCenter.y + 0.19,
    beanCenter.z - 0.008,
  );
  const endPt = new THREE.Vector3(
    speakerCenter.x + dir * 0.028,
    speakerCenter.y + 0.165,
    speakerCenter.z - 0.008,
  );

  const bridgeCurve = new THREE.CatmullRomCurve3(
    [
      startPt,
      new THREE.Vector3(beanCenter.x - dir * 0.095, 0.34, -0.014),
      new THREE.Vector3(beanCenter.x + dir * 0.05, 0.455, -0.004),
      new THREE.Vector3(dir * 0.008, 0.478, 0.002),
      new THREE.Vector3(speakerCenter.x - dir * 0.05, 0.448, 0.006),
      new THREE.Vector3(speakerCenter.x + dir * 0.095, 0.325, 0.012),
      endPt,
    ],
    false,
    'catmullrom',
    0.5,
  );

  const bridgeRadius = 0.056;
  const bridgeGeo = new THREE.TubeGeometry(bridgeCurve, 64, bridgeRadius, 28, false);
  geometries.push(bridgeGeo);
  const bridge = tag(new THREE.Mesh(bridgeGeo, materials.siliconeBridge));
  group.add(bridge);

  // Seamless spherical caps hidden inside grommets
  const capGeo = new THREE.SphereGeometry(bridgeRadius * 0.985, 20, 14);
  geometries.push(capGeo);
  const capA = tag(new THREE.Mesh(capGeo, materials.siliconeBridge));
  capA.position.copy(startPt);
  const capB = tag(new THREE.Mesh(capGeo, materials.siliconeBridge));
  capB.position.copy(endPt);
  group.add(capA, capB);

  // Single flush tapered chrome grommet collar hugging each end along the exact curve tangent!
  const tanStart = bridgeCurve.getTangent(0.0);
  const tanEnd = bridgeCurve.getTangent(1.0).negate();
  group.add(
    createTaperedGrommet(startPt, tanStart, materials.chromeMachined, geometries, tag),
  );
  group.add(
    createTaperedGrommet(endPt, tanEnd, materials.chromeMachined, geometries, tag),
  );

  return group;
}

export function buildBetaevoModel(materials: BetaevoMaterials): BetaevoModelRig {
  const root = new THREE.Group();
  root.name = 'betaevo-assembly';

  const geometries: THREE.BufferGeometry[] = [];
  const allMeshes: THREE.Mesh[] = [];
  const clickableMeshes: THREE.Mesh[] = [];

  const registerMesh = (mesh: THREE.Mesh, part?: ClickablePart) => {
    if (part) {
      mesh.userData.part = part;
      clickableMeshes.push(mesh);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    allMeshes.push(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. LOWER LIQUID GUNMETAL-CHROME BASE (smooth half-pebble shell)
  // =========================================================================
  const baseGroup = new THREE.Group();
  baseGroup.name = 'case-base';

  const lowerShellGeo = createSuperEllipsoidShell(
    SEAM_THETA,
    Math.PI,
    36,
    80,
    1.0,
    false,
  );
  geometries.push(lowerShellGeo);
  baseGroup.add(registerMesh(new THREE.Mesh(lowerShellGeo, materials.chromeShell)));

  // Thin rolled liquid-chrome equator lip wrapping cleanly around the white interior tray
  const lipPoints: THREE.Vector3[] = [];
  const seamPts = 80;
  for (let i = 0; i < seamPts; i++) {
    const phi = (i / seamPts) * Math.PI * 2;
    const p = sampleCasePoint(SEAM_THETA, phi, 0.996);
    lipPoints.push(new THREE.Vector3(p.x, SEAM_Y, p.z));
  }
  const lipCurve = new THREE.CatmullRomCurve3(lipPoints, true);
  const lipGeo = new THREE.TubeGeometry(lipCurve, 104, 0.019, 14, true);
  geometries.push(lipGeo);
  baseGroup.add(registerMesh(new THREE.Mesh(lipGeo, materials.chromeShell)));

  // Razor-fine dark titanium parting seam shadow between lower shell and pearl-white lid
  const seamCurvePts = lipPoints.map(
    (p) => new THREE.Vector3(p.x * 0.998, SEAM_Y + 0.014, p.z * 0.998),
  );
  const seamCurve = new THREE.CatmullRomCurve3(seamCurvePts, true);
  const seamGeo = new THREE.TubeGeometry(seamCurve, 104, 0.0055, 8, true);
  geometries.push(seamGeo);
  baseGroup.add(registerMesh(new THREE.Mesh(seamGeo, materials.seamDark)));

  // Sleek rear machined chrome hinge barrel connecting lid cleanly
  const hingeShape = new THREE.Shape();
  const hw = 0.31;
  const hh = 0.058;
  const hr = 0.028;
  hingeShape.moveTo(-hw + hr, -hh);
  hingeShape.lineTo(hw - hr, -hh);
  hingeShape.quadraticCurveTo(hw, -hh, hw, -hh + hr);
  hingeShape.lineTo(hw, hh - hr);
  hingeShape.quadraticCurveTo(hw, hh, hw - hr, hh);
  hingeShape.lineTo(-hw + hr, hh);
  hingeShape.quadraticCurveTo(-hw, hh, -hw, hh - hr);
  hingeShape.lineTo(-hw, -hh + hr);
  hingeShape.quadraticCurveTo(-hw, -hh, -hw + hr, -hh);
  const hingeGeo = new THREE.ExtrudeGeometry(hingeShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 4,
  });
  geometries.push(hingeGeo);
  const hingeMesh = registerMesh(new THREE.Mesh(hingeGeo, materials.chromeMachined));
  hingeMesh.position.set(0, SEAM_Y + 0.015, HINGE_Z - 0.09);
  baseGroup.add(hingeMesh);

  // Recessed bottom USB-C charging port with chamfered bezel and gold center tongue
  const usbGroup = new THREE.Group();
  usbGroup.position.set(0, -RY + 0.072, -0.06);
  usbGroup.rotation.x = Math.PI * 0.45;

  const portOuterShape = new THREE.Shape();
  portOuterShape.absarc(-0.082, 0, 0.044, Math.PI * 0.5, Math.PI * 1.5, false);
  portOuterShape.absarc(0.082, 0, 0.044, -Math.PI * 0.5, Math.PI * 0.5, false);
  portOuterShape.closePath();
  const portBezelGeo = new THREE.ExtrudeGeometry(portOuterShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 3,
  });
  geometries.push(portBezelGeo);
  usbGroup.add(registerMesh(new THREE.Mesh(portBezelGeo, materials.chromeMachined)));

  const portInnerShape = new THREE.Shape();
  portInnerShape.absarc(-0.072, 0, 0.031, Math.PI * 0.5, Math.PI * 1.5, false);
  portInnerShape.absarc(0.072, 0, 0.031, -Math.PI * 0.5, Math.PI * 0.5, false);
  portInnerShape.closePath();
  const portCavityGeo = new THREE.ExtrudeGeometry(portInnerShape, {
    depth: 0.036,
    bevelEnabled: false,
  });
  geometries.push(portCavityGeo);
  const portCavity = registerMesh(new THREE.Mesh(portCavityGeo, materials.portCavity));
  portCavity.position.z = 0.006;
  usbGroup.add(portCavity);

  const tongueGeo = new THREE.BoxGeometry(0.11, 0.014, 0.032);
  geometries.push(tongueGeo);
  const tongue = registerMesh(new THREE.Mesh(tongueGeo, materials.goldContact));
  tongue.position.set(0, 0, 0.022);
  usbGroup.add(tongue);
  baseGroup.add(usbGroup);

  // =========================================================================
  // 2. TRUE RECESSED WARM-WHITE INTERIOR CRADLE WITH 4 REAL CUTOUT POCKETS
  //    Layout matches real open-case photo_2026-12-20_13-32-05 & 13-32-10:
  //      [ Outer L Speaker (L) ]  [ Center-L Bean + 2 Pins ]  [ Center-R Bean + 2 Pins ]  [ Outer R Speaker (R) ]
  // =========================================================================
  const deckShape = createSeamContourShape(0.952, 0.942, 76);

  // Outer round sockets (speaker balls)
  addEllipticalHole(deckShape, -0.85, 0.02, 0.228, 0.232, 36);
  addEllipticalHole(deckShape, 0.85, 0.02, 0.228, 0.232, 36);
  // Center oblong bays (anchor beans with gold charging pins)
  addEllipticalHole(deckShape, -0.295, -0.02, 0.205, 0.258, 36);
  addEllipticalHole(deckShape, 0.295, -0.02, 0.205, 0.258, 36);

  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: DECK_HEIGHT,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.018,
    bevelSegments: 4,
  });
  deckGeo.rotateX(-Math.PI * 0.5);
  geometries.push(deckGeo);
  const deckMesh = registerMesh(new THREE.Mesh(deckGeo, materials.deckGrey));
  deckMesh.position.y = SEAM_Y - 0.004;
  baseGroup.add(deckMesh);

  // Solid recessed inner floor beneath the 4 pocket cutouts (creates real shaded depth!)
  const floorShape = createSeamContourShape(0.96, 0.95, 64);
  const floorGeo = new THREE.ShapeGeometry(floorShape);
  floorGeo.rotateX(-Math.PI * 0.5);
  geometries.push(floorGeo);
  const floorMesh = registerMesh(new THREE.Mesh(floorGeo, materials.wellFloor));
  floorMesh.position.y = SEAM_Y - 0.018;
  baseGroup.add(floorMesh);

  // Subtle curved inner wall collars + floor pads inside each recessed well
  const buildPocketLiner = (
    x: number,
    z: number,
    rx: number,
    rz: number,
    withPins: boolean,
  ) => {
    // Open-ended recessed wall cylinder shading the interior cavity
    const wallGeo = new THREE.CylinderGeometry(rx, rx * 0.86, DECK_HEIGHT + 0.012, 36, 1, true);
    wallGeo.scale(-1, 1, rz / rx); // flip normals inward
    geometries.push(wallGeo);
    const wall = registerMesh(new THREE.Mesh(wallGeo, materials.wellGrey));
    wall.position.set(x, SEAM_Y + DECK_HEIGHT * 0.44, z);
    baseGroup.add(wall);

    // Subtle soft bottom cup pad
    const cupGeo = new THREE.CircleGeometry(rx * 0.85, 32);
    cupGeo.rotateX(-Math.PI * 0.5);
    geometries.push(cupGeo);
    const cup = registerMesh(new THREE.Mesh(cupGeo, materials.wellFloor));
    cup.scale.set(1, 1, rz / rx);
    cup.position.set(x, SEAM_Y - 0.008, z);
    baseGroup.add(cup);

    // Spring-loaded gold pogo charging pins inside the two center anchor bays!
    if (withPins) {
      const troughGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.012, 18);
      const pinShaftGeo = new THREE.CylinderGeometry(0.016, 0.018, 0.048, 16);
      const pinTipGeo = new THREE.SphereGeometry(0.016, 14, 10);
      geometries.push(troughGeo, pinShaftGeo, pinTipGeo);

      for (const dz of [-0.052, 0.052]) {
        const trough = registerMesh(new THREE.Mesh(troughGeo, materials.portCavity));
        trough.position.set(x, SEAM_Y - 0.002, z + dz);
        baseGroup.add(trough);

        const pinShaft = registerMesh(new THREE.Mesh(pinShaftGeo, materials.goldContact));
        pinShaft.position.set(x, SEAM_Y + 0.02, z + dz);
        baseGroup.add(pinShaft);

        const pinTip = registerMesh(new THREE.Mesh(pinTipGeo, materials.goldContact));
        pinTip.position.set(x, SEAM_Y + 0.044, z + dz);
        baseGroup.add(pinTip);
      }
    }
  };

  buildPocketLiner(-0.85, 0.02, 0.226, 0.23, false);
  buildPocketLiner(-0.295, -0.02, 0.203, 0.256, true);
  buildPocketLiner(0.295, -0.02, 0.203, 0.256, true);
  buildPocketLiner(0.85, 0.02, 0.226, 0.23, false);

  // Subtle debossed circular (L) and (R) markings in front of outer speaker sockets
  const labelGeo = new THREE.CircleGeometry(0.092, 32);
  labelGeo.rotateX(-Math.PI * 0.5);
  geometries.push(labelGeo);
  const labelLMesh = registerMesh(new THREE.Mesh(labelGeo, materials.labelL));
  labelLMesh.position.set(-0.78, COLLAR_TOP_Y + 0.022, 0.34);
  baseGroup.add(labelLMesh);

  const labelRMesh = registerMesh(new THREE.Mesh(labelGeo, materials.labelR));
  labelRMesh.position.set(0.78, COLLAR_TOP_Y + 0.022, 0.34);
  baseGroup.add(labelRMesh);

  root.add(baseGroup);

  // =========================================================================
  // 3. UPPER PEARL-IVORY GLOSSY LID (pivots around rear machined hinge)
  // =========================================================================
  const lidPivot = new THREE.Group();
  lidPivot.name = 'lid-pivot';
  lidPivot.position.set(0, SEAM_Y + 0.015, HINGE_Z);

  const lidLocal = new THREE.Group();
  lidLocal.position.set(0, -(SEAM_Y + 0.015), -HINGE_Z);

  // Exterior high-gloss pearl ceramic ivory dome
  const upperShellGeo = createSuperEllipsoidShell(
    0,
    SEAM_THETA,
    36,
    80,
    1.0,
    false,
  );
  geometries.push(upperShellGeo);
  lidLocal.add(registerMesh(new THREE.Mesh(upperShellGeo, materials.lidWhite), 'lid'));

  // Inner warm-white molded liner shell for realistic wall thickness
  const innerShellGeo = createSuperEllipsoidShell(
    0.16,
    SEAM_THETA,
    22,
    60,
    0.946,
    true,
  );
  geometries.push(innerShellGeo);
  lidLocal.add(registerMesh(new THREE.Mesh(innerShellGeo, materials.lidInnerWhite), 'lid'));

  // Chamfered mouth rim bezel bridging outer pearl shell & interior cavity
  const rimOuter = createSeamContourShape(0.996, 0.996, 76);
  const rimHole = new THREE.Path();
  const holeSegs = 76;
  for (let i = 0; i <= holeSegs; i++) {
    const phi = (i / holeSegs) * Math.PI * 2;
    const x = SEAM_RX * 0.916 * signedPow(Math.sin(phi), SUPER_E);
    const y = SEAM_RZ * 0.902 * signedPow(Math.cos(phi), SUPER_E);
    if (i === 0) rimHole.moveTo(x, y);
    else rimHole.lineTo(x, y);
  }
  rimHole.closePath();
  rimOuter.holes.push(rimHole);

  const mouthRimGeo = new THREE.ExtrudeGeometry(rimOuter, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 3,
  });
  mouthRimGeo.rotateX(-Math.PI * 0.5);
  geometries.push(mouthRimGeo);
  const mouthRim = registerMesh(new THREE.Mesh(mouthRimGeo, materials.lidInnerWhite), 'lid');
  mouthRim.position.y = SEAM_Y + 0.006;
  lidLocal.add(mouthRim);

  // Inner ceiling deck with contoured double recesses & laser-etched compliance markings
  const ceilingShape = createSeamContourShape(0.84, 0.8, 60);
  const ceilingGeo = new THREE.ShapeGeometry(ceilingShape);
  const cPos = ceilingGeo.attributes.position;
  const cUv = ceilingGeo.attributes.uv;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    const py = cPos.getY(i);
    cUv.setXY(i, px / (SEAM_RX * 1.68) + 0.5, py / (SEAM_RZ * 1.6) + 0.5);
  }
  cUv.needsUpdate = true;
  ceilingGeo.rotateX(Math.PI * 0.5);
  geometries.push(ceilingGeo);
  const ceilingMesh = registerMesh(
    new THREE.Mesh(ceilingGeo, materials.lidInnerCeiling),
    'lid',
  );
  ceilingMesh.position.y = SEAM_Y + 0.69;
  lidLocal.add(ceilingMesh);

  // Curved front dome decal: exact BE monogram + crossbar-less BETAEVO wordmark
  const decalGeo = createCurvedLidDecalGeometry();
  geometries.push(decalGeo);
  const decalMesh = registerMesh(
    new THREE.Mesh(decalGeo, materials.lidLogoDecal),
    'lid',
  );
  decalMesh.castShadow = false;
  lidLocal.add(decalMesh);

  lidPivot.add(lidLocal);
  root.add(lidPivot);

  // =========================================================================
  // 4. LEFT & RIGHT OPEN-EAR C-BRIDGE CLIP-ON EARBUDS
  // =========================================================================
  const dockedLeftPos = new THREE.Vector3(-0.565, COLLAR_TOP_Y + 0.042, 0);
  const dockedRightPos = new THREE.Vector3(0.565, COLLAR_TOP_Y + 0.042, 0);

  const leftEarbud = buildEarbud('left', materials, geometries);
  leftEarbud.position.copy(dockedLeftPos);
  leftEarbud.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      allMeshes.push(m);
      clickableMeshes.push(m);
    }
  });
  root.add(leftEarbud);

  const rightEarbud = buildEarbud('right', materials, geometries);
  rightEarbud.position.copy(dockedRightPos);
  rightEarbud.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      allMeshes.push(m);
      clickableMeshes.push(m);
    }
  });
  root.add(rightEarbud);

  // =========================================================================
  // 5. SOFT RADIAL CONTACT SHADOW PLANE
  // =========================================================================
  const shadowGeo = new THREE.PlaneGeometry(4.3, 2.65);
  shadowGeo.rotateX(-Math.PI * 0.5);
  geometries.push(shadowGeo);
  const shadowPlane = new THREE.Mesh(shadowGeo, materials.contactShadow);
  shadowPlane.position.set(0, -RY - 0.14, 0);
  shadowPlane.receiveShadow = false;
  shadowPlane.castShadow = false;
  root.add(shadowPlane);

  return {
    root,
    lidPivot,
    leftEarbud,
    rightEarbud,
    shadowPlane,
    clickableMeshes,
    allMeshes,
    dockedLeftPos,
    dockedRightPos,
    openLidAngle: -Math.PI * 0.57,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
