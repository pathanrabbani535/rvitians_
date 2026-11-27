import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { StudioMaterialSet } from './materials';

export interface InteractivePillarSpec {
  id: string;
  label: string;
  subtitle: string;
  route: '/services' | '/products' | '/solutions' | '/portfolio';
  focusId?: string;
  orbitRadius: number;
  orbitAngle: number;
  elevation: number;
  colorHex: string;
}

export const HERO_PILLAR_SPECS: InteractivePillarSpec[] = [
  {
    id: 'pillar-custom',
    label: 'Custom Software & Web',
    subtitle: 'Tailored web portals, TypeScript/React & PHP backends',
    route: '/services',
    focusId: 'custom-software-development',
    orbitRadius: 2.68,
    orbitAngle: 0,
    elevation: 0.42,
    colorHex: '#38bdf8',
  },
  {
    id: 'pillar-platforms',
    label: '5 Platform Domains',
    subtitle: 'OpsSuite · CloudPulse · Nexus Core · FlowEngine · LaunchPad',
    route: '/products',
    orbitRadius: 2.68,
    orbitAngle: (Math.PI * 2) / 5,
    elevation: -0.22,
    colorHex: '#f59e0b',
  },
  {
    id: 'pillar-ai',
    label: 'AI & Automation Pipelines',
    subtitle: 'Document OCR, RAG knowledge & workflow orchestration',
    route: '/services',
    focusId: 'ai-machine-learning',
    orbitRadius: 2.68,
    orbitAngle: ((Math.PI * 2) / 5) * 2,
    elevation: 0.48,
    colorHex: '#2563eb',
  },
  {
    id: 'pillar-cloud',
    label: 'Cloud & Mobile Sync',
    subtitle: 'AWS, Azure, Docker CI/CD & offline-first mobile apps',
    route: '/services',
    focusId: 'cloud-solutions',
    orbitRadius: 2.68,
    orbitAngle: ((Math.PI * 2) / 5) * 3,
    elevation: -0.28,
    colorHex: '#10b981',
  },
  {
    id: 'pillar-enterprise',
    label: 'Enterprise ERP & Solutions',
    subtitle: 'Legacy modernization, RBAC governance & analytics',
    route: '/solutions',
    orbitRadius: 2.68,
    orbitAngle: ((Math.PI * 2) / 5) * 4,
    elevation: 0.3,
    colorHex: '#818cf8',
  },
];

function createRShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.88, -0.58);
  s.lineTo(-0.62, -0.58);
  s.lineTo(-0.62, -0.06);
  s.lineTo(-0.34, -0.06);
  s.lineTo(-0.08, -0.58);
  s.lineTo(0.2, -0.58);
  s.lineTo(-0.09, -0.01);
  s.quadraticCurveTo(0.14, 0.08, 0.14, 0.31);
  s.quadraticCurveTo(0.14, 0.62, -0.26, 0.62);
  s.lineTo(-0.88, 0.62);
  s.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-0.62, 0.16);
  hole.lineTo(-0.62, 0.41);
  hole.lineTo(-0.28, 0.41);
  hole.quadraticCurveTo(-0.12, 0.41, -0.12, 0.28);
  hole.quadraticCurveTo(-0.12, 0.16, -0.28, 0.16);
  hole.closePath();
  s.holes.push(hole);
  return s;
}

function createVShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0.06, 0.62);
  s.lineTo(0.32, 0.62);
  s.lineTo(0.55, -0.16);
  s.lineTo(0.78, 0.62);
  s.lineTo(1.04, 0.62);
  s.lineTo(0.68, -0.58);
  s.lineTo(0.42, -0.58);
  s.closePath();
  return s;
}

export interface RvCoreAssembly {
  root: THREE.Group;
  monogramGroup: THREE.Group;
  innerRing: THREE.Group;
  outerRing: THREE.Group;
  pillarGroups: THREE.Group[];
  hitTargets: THREE.Mesh[];
  dataStreams: THREE.Mesh[];
  explodeParts: { object: THREE.Object3D; basePos: THREE.Vector3; explodeOffset: THREE.Vector3 }[];
  dispose: () => void;
}

export function buildRvCoreAssembly(materials: StudioMaterialSet, isSoftwareGl: boolean): RvCoreAssembly {
  const disposables: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const root = new THREE.Group();
  const explodeParts: RvCoreAssembly['explodeParts'] = [];

  const registerPart = (object: THREE.Object3D, explodeOffset: THREE.Vector3) => {
    explodeParts.push({
      object,
      basePos: object.position.clone(),
      explodeOffset,
    });
  };

  // 1. Central Extruded RV Monogram Core (multi-part composite)
  const monogramGroup = new THREE.Group();
  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.038,
    bevelSegments: isSoftwareGl ? 2 : 4,
    curveSegments: isSoftwareGl ? 8 : 16,
  };

  const rawRGeo = new THREE.ExtrudeGeometry(createRShape(), extrudeSettings);
  const rGeo = trackGeo(mergeVertices(rawRGeo));
  rawRGeo.dispose();
  rGeo.translate(0, 0, -0.13);
  rGeo.computeTangents();
  const rMesh = new THREE.Mesh(rGeo, materials.platinum);
  rMesh.castShadow = !isSoftwareGl;
  rMesh.receiveShadow = !isSoftwareGl;
  registerPart(rMesh, new THREE.Vector3(-0.45, 0.2, 0.35));

  const rawVGeo = new THREE.ExtrudeGeometry(createVShape(), extrudeSettings);
  const vGeo = trackGeo(mergeVertices(rawVGeo));
  rawVGeo.dispose();
  vGeo.translate(0, 0, -0.13);
  vGeo.computeTangents();
  const vMesh = new THREE.Mesh(vGeo, materials.gold);
  vMesh.castShadow = !isSoftwareGl;
  vMesh.receiveShadow = !isSoftwareGl;
  registerPart(vMesh, new THREE.Vector3(0.45, -0.15, 0.35));

  // Machined dark backing plate + glowing spine bridge
  const spineGeo = trackGeo(new THREE.CylinderGeometry(1.18, 1.18, 0.14, isSoftwareGl ? 24 : 48));
  spineGeo.rotateX(Math.PI / 2);
  const spineMesh = new THREE.Mesh(spineGeo, materials.darkChassis);
  spineMesh.position.set(0.06, 0.02, -0.22);
  registerPart(spineMesh, new THREE.Vector3(0, 0, -0.65));

  const haloRimGeo = trackGeo(new THREE.TorusGeometry(1.25, 0.028, 14, isSoftwareGl ? 36 : 64));
  const haloRimMesh = new THREE.Mesh(haloRimGeo, materials.emissiveAccent);
  haloRimMesh.position.set(0.06, 0.02, -0.22);
  registerPart(haloRimMesh, new THREE.Vector3(0, 0, -0.9));

  // Precision machined anchor bolts around the backing plate (InstancedMesh)
  const boltGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.19, 8));
  boltGeo.rotateX(Math.PI / 2);
  const boltCount = 12;
  const bolts = new THREE.InstancedMesh(boltGeo, materials.gold, boltCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    dummy.position.set(0.06 + Math.cos(a) * 1.04, 0.02 + Math.sin(a) * 1.04, -0.2);
    dummy.updateMatrix();
    bolts.setMatrixAt(i, dummy.matrix);
  }
  bolts.instanceMatrix.needsUpdate = true;
  bolts.computeBoundingSphere();
  registerPart(bolts, new THREE.Vector3(0, 0, -0.8));

  monogramGroup.add(rMesh, vMesh, spineMesh, haloRimMesh, bolts);
  root.add(monogramGroup);

  // 2. Inner Gyroscopic Glass & Titanium Ring
  const innerRing = new THREE.Group();
  const glassTorusGeo = trackGeo(new THREE.TorusGeometry(1.62, 0.075, isSoftwareGl ? 14 : 24, isSoftwareGl ? 48 : 88));
  const glassTorus = new THREE.Mesh(glassTorusGeo, materials.glassRing);
  glassTorus.renderOrder = 2;

  const innerTrackGeo = trackGeo(new THREE.TorusGeometry(1.52, 0.018, 10, isSoftwareGl ? 40 : 72));
  const innerTrack = new THREE.Mesh(innerTrackGeo, materials.cobaltMetal);

  const tickGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.12, 0.04));
  const tickCount = 24;
  const ticks = new THREE.InstancedMesh(tickGeo, materials.platinum, tickCount);
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0);
    dummy.rotation.set(0, 0, a + Math.PI / 2);
    dummy.updateMatrix();
    ticks.setMatrixAt(i, dummy.matrix);
  }
  ticks.instanceMatrix.needsUpdate = true;
  ticks.computeBoundingSphere();

  innerRing.add(glassTorus, innerTrack, ticks);
  innerRing.rotation.set(0.45, 0.25, 0);
  registerPart(innerRing, new THREE.Vector3(0, 0.55, 0));
  root.add(innerRing);

  // 3. Outer Orbital Architectural Ring
  const outerRing = new THREE.Group();
  const outerTubeGeo = trackGeo(new THREE.TorusGeometry(2.35, 0.032, 12, isSoftwareGl ? 48 : 96));
  const outerTube = new THREE.Mesh(outerTubeGeo, materials.platinum);

  const goldArcGeo = trackGeo(new THREE.TorusGeometry(2.35, 0.045, 12, isSoftwareGl ? 24 : 48, Math.PI * 0.65));
  const goldArc = new THREE.Mesh(goldArcGeo, materials.gold);

  const secondaryGlassGeo = trackGeo(new THREE.TorusGeometry(2.48, 0.025, 10, isSoftwareGl ? 40 : 80));
  const secondaryGlass = new THREE.Mesh(secondaryGlassGeo, materials.glassRing);
  secondaryGlass.renderOrder = 3;

  outerRing.add(outerTube, goldArc, secondaryGlass);
  outerRing.rotation.set(-0.55, 0.35, 0.2);
  registerPart(outerRing, new THREE.Vector3(0, -0.55, 0));
  root.add(outerRing);

  // 4. Five Interactive Composite 3D Pillar Nodes (3-part assemblies + invisible raycast proxy)
  const pillarGroups: THREE.Group[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const dataStreams: THREE.Mesh[] = [];

  const podShellGeo = trackGeo(new THREE.OctahedronGeometry(0.32, 0));
  const podRingGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.022, 10, 28));
  const podCoreGeo = trackGeo(new THREE.IcosahedronGeometry(0.16, 0));
  const hitProxyGeo = trackGeo(new THREE.SphereGeometry(0.58, 12, 12));
  const packetGeo = trackGeo(new THREE.SphereGeometry(0.055, 8, 8));

  HERO_PILLAR_SPECS.forEach((spec, idx) => {
    const pGroup = new THREE.Group();
    const x = Math.cos(spec.orbitAngle) * spec.orbitRadius;
    const z = Math.sin(spec.orbitAngle) * spec.orbitRadius;
    pGroup.position.set(x, spec.elevation, z);

    const accentMat = idx % 2 === 0 ? materials.cobaltMetal : materials.gold;
    const coreMat = idx % 2 === 0 ? materials.emissiveAccent : materials.emissiveGold;

    const shell = new THREE.Mesh(podShellGeo, materials.darkChassis);
    shell.castShadow = !isSoftwareGl;

    const collar = new THREE.Mesh(podRingGeo, accentMat);
    collar.rotation.x = Math.PI / 2.4;

    const beacon = new THREE.Mesh(podCoreGeo, coreMat);

    // Simplified collision proxy on layer 1 for fast raycasting
    const hitProxy = new THREE.Mesh(
      hitProxyGeo,
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitProxy.layers.set(1);
    hitProxy.userData = { pillarSpec: spec, pillarIndex: idx };

    pGroup.add(shell, collar, beacon, hitProxy);
    pGroup.userData = {
      baseAngle: spec.orbitAngle,
      orbitRadius: spec.orbitRadius,
      baseElevation: spec.elevation,
      pillarSpec: spec,
      shell,
      collar,
      beacon,
    };

    registerPart(
      pGroup,
      new THREE.Vector3(Math.cos(spec.orbitAngle) * 1.15, spec.elevation * 0.85, Math.sin(spec.orbitAngle) * 1.15),
    );

    pillarGroups.push(pGroup);
    hitTargets.push(hitProxy);
    root.add(pGroup);

    // Flowing Data Packet traveling along curve from Core -> Pillar
    const packet = new THREE.Mesh(packetGeo, coreMat);
    packet.userData = { targetIndex: idx, phase: idx * 0.2 };
    dataStreams.push(packet);
    root.add(packet);
  });

  // 5. Grounded Architectural Pedestal & Studio Grid Floor
  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.set(0, -1.95, 0);

  const plinthGeo = trackGeo(new THREE.CylinderGeometry(2.1, 2.35, 0.14, isSoftwareGl ? 32 : 64));
  const plinth = new THREE.Mesh(plinthGeo, materials.darkChassis);
  plinth.receiveShadow = !isSoftwareGl;

  const plinthTrimGeo = trackGeo(new THREE.TorusGeometry(2.12, 0.022, 10, isSoftwareGl ? 36 : 72));
  plinthTrimGeo.rotateX(Math.PI / 2);
  const plinthTrim = new THREE.Mesh(plinthTrimGeo, materials.gold);
  plinthTrim.position.y = 0.08;

  const floorPlaneGeo = trackGeo(new THREE.PlaneGeometry(24, 24));
  floorPlaneGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshBasicMaterial({
    map: materials.gridTexture,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const floorGrid = new THREE.Mesh(floorPlaneGeo, floorMat);
  floorGrid.position.y = -0.06;

  const contactShadowGeo = trackGeo(new THREE.PlaneGeometry(5.6, 5.6));
  contactShadowGeo.rotateX(-Math.PI / 2);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: materials.contactShadowTexture,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadow.position.y = -0.03;

  pedestalGroup.add(plinth, plinthTrim, floorGrid, contactShadow);
  root.add(pedestalGroup);

  return {
    root,
    monogramGroup,
    innerRing,
    outerRing,
    pillarGroups,
    hitTargets,
    dataStreams,
    explodeParts,
    dispose: () => {
      disposables.forEach((g) => g.dispose());
      floorMat.dispose();
      contactShadowMat.dispose();
      hitTargets.forEach((h) => {
        if (h.material instanceof THREE.Material) h.material.dispose();
      });
    },
  };
}
