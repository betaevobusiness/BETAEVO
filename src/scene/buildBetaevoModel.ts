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

// Exact super-ellipsoid pebble proportions derived from visual spec
const RX = 1.4;
const RY = 1.06;
const RZ = 0.64;
const SEAM_Y_NORM = 0.02;
const SEAM_Y = SEAM_Y_NORM * RY; // ~0.0212
const SUPER_E = 0.86; // smooth rounded pebble fullness (<1 = fuller corners)

// Derived equator contour factor at y = SEAM_Y_NORM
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

// Exact seam polar angle corresponding to SEAM_Y_NORM
const SEAM_THETA = Math.acos(
  Math.pow(Math.abs(SEAM_Y_NORM), 1 / SUPER_E) * Math.sign(SEAM_Y_NORM),
);

const SEAM_SCALE_RING = Math.pow(Math.sin(SEAM_THETA), SUPER_E);
const SEAM_RX = RX * SEAM_SCALE_RING;
const SEAM_RZ = RZ * SEAM_SCALE_RING;
const HINGE_Z = -SEAM_RZ * 0.94;
const DECK_HEIGHT = 0.195;
const COLLAR_TOP_Y = SEAM_Y + DECK_HEIGHT;

/**
 * Builds a partial super-ellipsoid shell BufferGeometry with clean outward normals.
 */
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

/**
 * Builds a rounded stadium / super-ellipse THREE.Shape matching the case equator contour.
 */
function createSeamContourShape(scaleX = 1, scaleZ = 1, segments = 72): THREE.Shape {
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
 * Builds the curved front dome logo patch conforming precisely to the upper lid exterior.
 */
function createCurvedLidDecalGeometry(): THREE.BufferGeometry {
  const thetaSegs = 16;
  const phiSegs = 28;
  const thetaMin = SEAM_THETA - 0.72;
  const thetaMax = SEAM_THETA - 0.16;
  const phiSpan = 0.56; // +/- around front (+Z -> phi = 0)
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
      sampleCasePoint(theta, phi, 1.0038, tmp);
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
 * Builds one open-ear C-bridge clip-on earbud (inner chrome sphere, outer oval bulb,
 * 2-tier stepped machined collars, acoustic ports, mold seams, gold pads, matte silicone arch).
 */
function buildEarbud(
  side: 'left' | 'right',
  materials: BetaevoMaterials,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const dir = side === 'left' ? -1 : 1; // outer bulb sits outward toward case edge
  const group = new THREE.Group();
  group.name = `earbud-${side}`;

  const tag = (mesh: THREE.Mesh) => {
    mesh.userData.part = side as ClickablePart;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Offsets relative to docked pivot (pivot sits near collar top at x = ±0.56)
  const innerX = -dir * 0.235;
  const outerX = dir * 0.245;

  // --- 1. Inner spherical chrome housing ---
  const innerGeo = new THREE.SphereGeometry(0.214, 36, 28);
  geometries.push(innerGeo);
  const innerBall = tag(new THREE.Mesh(innerGeo, materials.chromeEarbud));
  innerBall.scale.set(0.98, 1.03, 1.0);
  innerBall.position.set(innerX, 0.045, 0.095);
  group.add(innerBall);

  // Front vertical dark mold seam ring on inner sphere
  const innerSeamGeo = new THREE.TorusGeometry(0.213, 0.0042, 8, 42);
  geometries.push(innerSeamGeo);
  const innerSeam = tag(new THREE.Mesh(innerSeamGeo, materials.seamDark));
  innerSeam.scale.set(1.0, 1.03, 1.0);
  innerSeam.rotation.y = Math.PI * 0.5;
  innerSeam.position.set(innerX, 0.045, 0.095);
  group.add(innerSeam);

  // Recessed circular side acoustic port on inner sphere facing inward
  const portRingGeo = new THREE.CylinderGeometry(0.056, 0.06, 0.022, 24);
  geometries.push(portRingGeo);
  const portRing = tag(new THREE.Mesh(portRingGeo, materials.chromeMachined));
  portRing.rotation.z = Math.PI * 0.5;
  portRing.position.set(innerX - dir * 0.194, 0.04, 0.11);
  group.add(portRing);

  const portHoleGeo = new THREE.CylinderGeometry(0.039, 0.039, 0.024, 24);
  geometries.push(portHoleGeo);
  const portHole = tag(new THREE.Mesh(portHoleGeo, materials.portCavity));
  portHole.rotation.z = Math.PI * 0.5;
  portHole.position.set(innerX - dir * 0.198, 0.04, 0.11);
  group.add(portHole);

  // 2-tier stepped machined chrome collar (inner)
  const collar1Geo = new THREE.CylinderGeometry(0.098, 0.112, 0.045, 28);
  const collar2Geo = new THREE.CylinderGeometry(0.078, 0.09, 0.042, 28);
  geometries.push(collar1Geo, collar2Geo);

  const innerCollarGroup = new THREE.Group();
  innerCollarGroup.position.set(innerX + dir * 0.045, 0.215, 0.062);
  innerCollarGroup.rotation.z = -dir * 0.24;
  innerCollarGroup.rotation.x = -0.28;
  innerCollarGroup.add(tag(new THREE.Mesh(collar1Geo, materials.chromeMachined)));
  const ic2 = tag(new THREE.Mesh(collar2Geo, materials.chromeShell));
  ic2.position.y = 0.038;
  innerCollarGroup.add(ic2);
  group.add(innerCollarGroup);

  // --- 2. Outer oval bulb housing (LatheGeometry) ---
  const bulbPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const angle = Math.PI - t * Math.PI;
    // Bean/droplet oval taper: wider in the middle, gently rounded ends
    const radius = Math.max(0.002, Math.sin(angle) * (0.168 + 0.018 * Math.sin(angle * 2)));
    const y = Math.cos(angle) * 0.228;
    bulbPts.push(new THREE.Vector2(radius, y));
  }
  const outerBulbGeo = new THREE.LatheGeometry(bulbPts, 36);
  geometries.push(outerBulbGeo);
  const outerBulb = tag(new THREE.Mesh(outerBulbGeo, materials.chromeEarbud));
  outerBulb.scale.set(0.92, 1.0, 1.08);
  outerBulb.position.set(outerX, -0.015, -0.085);
  outerBulb.rotation.x = 0.14;
  outerBulb.rotation.z = dir * 0.08;
  group.add(outerBulb);

  // Vertical mold seam around outer bulb
  const outerSeamGeo = new THREE.TorusGeometry(0.168, 0.004, 8, 42);
  geometries.push(outerSeamGeo);
  const outerSeam = tag(new THREE.Mesh(outerSeamGeo, materials.seamDark));
  outerSeam.scale.set(1.06, 1.32, 1.0);
  outerSeam.rotation.y = Math.PI * 0.5;
  outerSeam.position.set(outerX, -0.015, -0.085);
  outerSeam.rotation.x = 0.14;
  group.add(outerSeam);

  // Micro-port hole on outer bulb face
  const microPortGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16);
  geometries.push(microPortGeo);
  const microPort = tag(new THREE.Mesh(microPortGeo, materials.portCavity));
  microPort.rotation.z = Math.PI * 0.5;
  microPort.position.set(outerX + dir * 0.146, -0.015, -0.082);
  group.add(microPort);

  // 2 gold charging contact pads underneath outer bulb
  const padGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.016, 16);
  geometries.push(padGeo);
  for (const offset of [-0.048, 0.048]) {
    const pad = tag(new THREE.Mesh(padGeo, materials.goldContact));
    pad.position.set(outerX, -0.228, -0.095 + offset);
    group.add(pad);
  }

  // 2-tier stepped machined chrome collar (outer)
  const outerCollarGroup = new THREE.Group();
  outerCollarGroup.position.set(outerX - dir * 0.04, 0.175, -0.072);
  outerCollarGroup.rotation.z = dir * 0.22;
  outerCollarGroup.rotation.x = 0.22;
  outerCollarGroup.add(tag(new THREE.Mesh(collar1Geo, materials.chromeMachined)));
  const oc2 = tag(new THREE.Mesh(collar2Geo, materials.chromeShell));
  oc2.position.y = 0.038;
  outerCollarGroup.add(oc2);
  group.add(outerCollarGroup);

  // --- 3. Smooth plump off-white matte silicone C-bridge horseshoe arch ---
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(innerX + dir * 0.06, 0.252, 0.048),
    new THREE.Vector3(innerX + dir * 0.115, 0.425, 0.02),
    new THREE.Vector3(0, 0.505, -0.01),
    new THREE.Vector3(outerX - dir * 0.105, 0.41, -0.055),
    new THREE.Vector3(outerX - dir * 0.055, 0.215, -0.064),
  ]);
  const bridgeGeo = new THREE.TubeGeometry(bridgeCurve, 44, 0.068, 22, false);
  geometries.push(bridgeGeo);
  const bridge = tag(new THREE.Mesh(bridgeGeo, materials.siliconeBridge));
  group.add(bridge);

  // Smooth rounded collar-seat transition caps
  const capGeo = new THREE.SphereGeometry(0.067, 18, 14);
  geometries.push(capGeo);
  const capIn = tag(new THREE.Mesh(capGeo, materials.siliconeBridge));
  capIn.position.set(innerX + dir * 0.06, 0.252, 0.048);
  group.add(capIn);
  const capOut = tag(new THREE.Mesh(capGeo, materials.siliconeBridge));
  capOut.position.set(outerX - dir * 0.055, 0.215, -0.064);
  group.add(capOut);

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
  // 1. LOWER MIRROR-CHROME BASE (~49% height, solid non-clickable anchor)
  // =========================================================================
  const baseGroup = new THREE.Group();
  baseGroup.name = 'case-base';

  const lowerShellGeo = createSuperEllipsoidShell(
    SEAM_THETA,
    Math.PI,
    30,
    72,
    1.0,
    false,
  );
  geometries.push(lowerShellGeo);
  baseGroup.add(registerMesh(new THREE.Mesh(lowerShellGeo, materials.chromeShell)));

  // Rolled double-glint chrome lip tube right along the equator rim
  const lipPoints: THREE.Vector3[] = [];
  const seamPts = 72;
  for (let i = 0; i < seamPts; i++) {
    const phi = (i / seamPts) * Math.PI * 2;
    const p = sampleCasePoint(SEAM_THETA, phi, 0.996);
    lipPoints.push(new THREE.Vector3(p.x, SEAM_Y, p.z));
  }
  const lipCurve = new THREE.CatmullRomCurve3(lipPoints, true);
  const lipGeo = new THREE.TubeGeometry(lipCurve, 96, 0.022, 14, true);
  geometries.push(lipGeo);
  baseGroup.add(registerMesh(new THREE.Mesh(lipGeo, materials.chromeShell)));

  // Razor-thin dark parting shadow seam between chrome base and white lid
  const seamCurvePts = lipPoints.map(
    (p) => new THREE.Vector3(p.x * 0.997, SEAM_Y + 0.018, p.z * 0.997),
  );
  const seamCurve = new THREE.CatmullRomCurve3(seamCurvePts, true);
  const seamGeo = new THREE.TubeGeometry(seamCurve, 96, 0.0085, 8, true);
  geometries.push(seamGeo);
  baseGroup.add(registerMesh(new THREE.Mesh(seamGeo, materials.seamDark)));

  // Raised rear rectangular chrome hinge tab (0.64 × 0.145 × 0.125)
  const hingeShape = new THREE.Shape();
  const hw = 0.32;
  const hh = 0.072;
  const hr = 0.032;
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
    depth: 0.125,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 4,
  });
  geometries.push(hingeGeo);
  const hingeMesh = registerMesh(new THREE.Mesh(hingeGeo, materials.chromeMachined));
  hingeMesh.position.set(0, SEAM_Y + 0.015, HINGE_Z - 0.1);
  baseGroup.add(hingeMesh);

  // Recessed bottom-rear USB-C charging port with gold tongue pin
  const usbGroup = new THREE.Group();
  usbGroup.position.set(0, -RY + 0.085, -0.14);
  usbGroup.rotation.x = Math.PI * 0.42;

  const portOuterShape = new THREE.Shape();
  portOuterShape.absarc(-0.082, 0, 0.044, Math.PI * 0.5, Math.PI * 1.5, false);
  portOuterShape.absarc(0.082, 0, 0.044, -Math.PI * 0.5, Math.PI * 0.5, false);
  portOuterShape.closePath();
  const portBezelGeo = new THREE.ExtrudeGeometry(portOuterShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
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
  // 2. INTERIOR MATTE COOL-GREY DECK COLLAR, SEPTUM, 4 WELLS & L/R LABELS
  // =========================================================================
  const deckShape = createSeamContourShape(0.955, 0.945, 72);
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: DECK_HEIGHT,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSize: 0.02,
    bevelSegments: 4,
  });
  deckGeo.rotateX(-Math.PI * 0.5);
  geometries.push(deckGeo);
  const deckMesh = registerMesh(new THREE.Mesh(deckGeo, materials.deckGrey));
  deckMesh.position.y = SEAM_Y - 0.01;
  baseGroup.add(deckMesh);

  // Flat inner chrome cap seal inside lower shell so no seam gaps show
  const capSealGeo = new THREE.ShapeGeometry(createSeamContourShape(0.985, 0.98, 60));
  capSealGeo.rotateX(-Math.PI * 0.5);
  geometries.push(capSealGeo);
  const capSeal = registerMesh(new THREE.Mesh(capSealGeo, materials.deckGrey));
  capSeal.position.y = SEAM_Y + 0.004;
  baseGroup.add(capSeal);

  // Central matte grey divider septum between the front inner earbud spheres
  const septumGeo = new THREE.BoxGeometry(0.11, 0.145, 0.54);
  geometries.push(septumGeo);
  const septum = registerMesh(new THREE.Mesh(septumGeo, materials.deckGrey));
  septum.position.set(0, COLLAR_TOP_Y - 0.02, 0.02);
  baseGroup.add(septum);

  const septumRoundGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.54, 16);
  septumRoundGeo.rotateX(Math.PI * 0.5);
  geometries.push(septumRoundGeo);
  const septumTop = registerMesh(new THREE.Mesh(septumRoundGeo, materials.deckGrey));
  septumTop.position.set(0, COLLAR_TOP_Y + 0.048, 0.02);
  baseGroup.add(septumTop);

  // 4 concave cradle wells seated flush on the interior deck
  const buildWell = (
    x: number,
    z: number,
    rx: number,
    rz: number,
    withPins: boolean,
  ) => {
    const wellGeo = new THREE.CylinderGeometry(rx, rx * 0.78, 0.095, 32);
    geometries.push(wellGeo);
    const well = registerMesh(new THREE.Mesh(wellGeo, materials.wellGrey));
    well.scale.set(1, 1, rz / rx);
    well.position.set(x, COLLAR_TOP_Y - 0.022, z);
    baseGroup.add(well);

    // Subtle molded lip ring around each well
    const rimGeo = new THREE.TorusGeometry(rx * 1.01, 0.015, 10, 36);
    rimGeo.rotateX(Math.PI * 0.5);
    geometries.push(rimGeo);
    const rim = registerMesh(new THREE.Mesh(rimGeo, materials.deckGrey));
    rim.scale.set(1, 1, rz / rx);
    rim.position.set(x, COLLAR_TOP_Y + 0.018, z);
    baseGroup.add(rim);

    if (withPins) {
      const pinGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.032, 14);
      geometries.push(pinGeo);
      for (const dz of [-0.048, 0.048]) {
        const pin = registerMesh(new THREE.Mesh(pinGeo, materials.goldContact));
        pin.position.set(x, COLLAR_TOP_Y - 0.008, z + dz);
        baseGroup.add(pin);
      }
    }
  };

  // Left pair wells (inner sphere + outer bulb)
  buildWell(-0.325, 0.095, 0.228, 0.232, false);
  buildWell(-0.805, -0.085, 0.215, 0.258, true);
  // Right pair wells
  buildWell(0.325, 0.095, 0.228, 0.232, false);
  buildWell(0.805, -0.085, 0.215, 0.258, true);

  // Embossed circular L and R labels on front flat ledge
  const labelGeo = new THREE.CircleGeometry(0.11, 28);
  labelGeo.rotateX(-Math.PI * 0.5);
  geometries.push(labelGeo);
  const labelLMesh = registerMesh(new THREE.Mesh(labelGeo, materials.labelL));
  labelLMesh.position.set(-0.325, COLLAR_TOP_Y + 0.018, 0.425);
  baseGroup.add(labelLMesh);

  const labelRMesh = registerMesh(new THREE.Mesh(labelGeo, materials.labelR));
  labelRMesh.position.set(0.325, COLLAR_TOP_Y + 0.018, 0.425);
  baseGroup.add(labelRMesh);

  root.add(baseGroup);

  // =========================================================================
  // 3. UPPER OFF-WHITE GLOSSY LID (pivots around rear hinge)
  // =========================================================================
  const lidPivot = new THREE.Group();
  lidPivot.name = 'lid-pivot';
  lidPivot.position.set(0, SEAM_Y + 0.016, HINGE_Z);

  const lidLocal = new THREE.Group();
  // Offset back so lid geometry lives in case coordinates while pivoting at rear hinge
  lidLocal.position.set(0, -(SEAM_Y + 0.016), -HINGE_Z);

  // Exterior glossy warm off-white dome
  const upperShellGeo = createSuperEllipsoidShell(
    0,
    SEAM_THETA,
    30,
    72,
    1.0,
    false,
  );
  geometries.push(upperShellGeo);
  lidLocal.add(registerMesh(new THREE.Mesh(upperShellGeo, materials.lidWhite), 'lid'));

  // Inner white liner shell for solid molded wall thickness
  const innerShellGeo = createSuperEllipsoidShell(
    0.16,
    SEAM_THETA,
    20,
    56,
    0.945,
    true,
  );
  geometries.push(innerShellGeo);
  lidLocal.add(registerMesh(new THREE.Mesh(innerShellGeo, materials.lidInnerWhite), 'lid'));

  // 3D inner white mouth rim bezel bridging outer shell and inner cavity wall
  const rimOuter = createSeamContourShape(0.996, 0.996, 72);
  const rimHole = new THREE.Path();
  const holeSegs = 72;
  for (let i = 0; i <= holeSegs; i++) {
    const phi = (i / holeSegs) * Math.PI * 2;
    const x = SEAM_RX * 0.915 * signedPow(Math.sin(phi), SUPER_E);
    const y = SEAM_RZ * 0.9 * signedPow(Math.cos(phi), SUPER_E);
    if (i === 0) rimHole.moveTo(x, y);
    else rimHole.lineTo(x, y);
  }
  rimHole.closePath();
  rimOuter.holes.push(rimHole);

  const mouthRimGeo = new THREE.ExtrudeGeometry(rimOuter, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  mouthRimGeo.rotateX(-Math.PI * 0.5);
  geometries.push(mouthRimGeo);
  const mouthRim = registerMesh(new THREE.Mesh(mouthRimGeo, materials.lidInnerWhite), 'lid');
  mouthRim.position.y = SEAM_Y + 0.008;
  lidLocal.add(mouthRim);

  // Inner flat ceiling deck textured with continuous double-cloud / figure-8 recess
  const ceilingShape = createSeamContourShape(0.84, 0.8, 56);
  const ceilingGeo = new THREE.ShapeGeometry(ceilingShape);
  // Normalize UVs cleanly across [0,1] for the scalloped recess texture
  const cPos = ceilingGeo.attributes.position;
  const cUv = ceilingGeo.attributes.uv;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    const py = cPos.getY(i);
    cUv.setXY(i, (px / (SEAM_RX * 1.68)) + 0.5, (py / (SEAM_RZ * 1.6)) + 0.5);
  }
  cUv.needsUpdate = true;
  // Face downward when closed (visible when lid flips open)
  ceilingGeo.rotateX(Math.PI * 0.5);
  geometries.push(ceilingGeo);
  const ceilingMesh = registerMesh(
    new THREE.Mesh(ceilingGeo, materials.lidInnerCeiling),
    'lid',
  );
  ceilingMesh.position.y = SEAM_Y + 0.72;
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
  const dockedLeftPos = new THREE.Vector3(-0.56, COLLAR_TOP_Y + 0.012, 0);
  const dockedRightPos = new THREE.Vector3(0.56, COLLAR_TOP_Y + 0.012, 0);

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
  const shadowGeo = new THREE.PlaneGeometry(4.2, 2.55);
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
    openLidAngle: -Math.PI * 0.56,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
