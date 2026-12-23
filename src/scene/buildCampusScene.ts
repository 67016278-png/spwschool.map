import * as THREE from 'three';
import {
  CAMPUS_AXIS_TILT,
  CAMPUS_LOCATIONS,
  SOUTH_EDGE_TILT,
  eastRoadCenterX,
  southRoadCenterZ,
} from '../data/campusLocations';
import { CampusTextureSet } from './textures';

export interface PickableEntry {
  locationId: string;
  mesh: THREE.Object3D;
}

export interface AnimatedCar {
  group: THREE.Group;
  axis: 'east' | 'south';
  direction: 1 | -1;
  progress: number;
  speed: number;
  laneOffset: number;
}

export interface CampusSceneHandle {
  scene: THREE.Scene;
  pickables: PickableEntry[];
  locationGroups: Map<string, THREE.Group>;
  updateTimeOfDay: (hour: number) => void;
  updateAnimation: (elapsed: number, delta: number) => void;
  setHighlightLocation: (id: string | null) => void;
  dispose: () => void;
}

function makeStandard(
  color: number | string,
  roughness = 0.78,
  metalness = 0.04,
  extra: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: false,
    ...extra,
  });
}

function makeLowPoly(
  color: number | string,
  roughness = 0.85,
  metalness = 0.02,
  extra: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
    ...extra,
  });
}

/** Creates a classic pitched hipped or gable roof via beveled prism/cone-like geometry */
function createGableRoof(
  width: number,
  height: number,
  depth: number,
  material: THREE.Material,
  ridgeAlongX = true,
): THREE.Mesh {
  const span = ridgeAlongX ? depth : width;
  const len = ridgeAlongX ? width : depth;
  const half = span / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(0, height);
  shape.lineTo(half, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: len,
    bevelEnabled: false,
    steps: 1,
  });
  geo.translate(0, 0, -len / 2);

  // Normalize UVs cleanly for corrugated roof textures
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    uv.setXY(i, (pz + len / 2) / len, (px + half) / span);
  }
  uv.needsUpdate = true;

  if (ridgeAlongX) {
    geo.rotateY(Math.PI / 2);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Creates a hipped roof (wider top ridge tapering gracefully on all 4 sides) */
function createHippedRoof(
  width: number,
  height: number,
  depth: number,
  ridgeInset: number,
  material: THREE.Material,
): THREE.Mesh {
  const hw = width / 2;
  const hd = depth / 2;
  const rw = Math.max(0.2, hw - ridgeInset);

  const vertices = new Float32Array([
    // Front slope (+Z)
    -hw, 0, hd,  hw, 0, hd,  rw, height, 0,
    -hw, 0, hd,  rw, height, 0,  -rw, height, 0,
    // Back slope (-Z)
    hw, 0, -hd,  -hw, 0, -hd,  -rw, height, 0,
    hw, 0, -hd,  -rw, height, 0,  rw, height, 0,
    // Left hip (-X)
    -hw, 0, -hd,  -hw, 0, hd,  -rw, height, 0,
    // Right hip (+X)
    hw, 0, hd,  hw, 0, -hd,  rw, height, 0,
    // Bottom cap
    -hw, 0, -hd,  hw, 0, -hd,  hw, 0, hd,
    -hw, 0, -hd,  hw, 0, hd,  -hw, 0, hd,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 0.85, 1,
    0, 0, 0.85, 1, 0.15, 1,
    0, 0, 1, 0, 0.85, 1,
    0, 0, 0.85, 1, 0.15, 1,
    0, 0, 1, 0, 0.5, 1,
    0, 0, 1, 0, 0.5, 1,
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Creates curved arched barrel-vault roof for the iconic red Multipurpose Dome */
function createBarrelRoof(
  length: number,
  width: number,
  archHeight: number,
  thickness: number,
  material: THREE.Material,
): THREE.Mesh {
  const halfW = width / 2;
  const segs = 22;
  const shape = new THREE.Shape();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const angle = Math.PI * (1 - t);
    const x = Math.cos(angle) * halfW;
    const y = Math.sin(angle) * archHeight;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const t = i / segs;
    const angle = Math.PI * (1 - t);
    const x = Math.cos(angle) * (halfW - thickness * 0.65);
    const y = Math.sin(angle) * (archHeight - thickness);
    shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geo.translate(0, 0, -length / 2);
  geo.rotateY(Math.PI / 2);

  // Project UVs cleanly over length x width
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    uv.setXY(i, (px + length / 2) / length, (pz + halfW) / width);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Creates a low-poly multi-part cute car */
function createLowPolyCar(color: number, headlightMat: THREE.MeshStandardMaterial, taillightMat: THREE.MeshStandardMaterial): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = makeLowPoly(color, 0.42, 0.28);
  const cabinMat = makeLowPoly(0xf8fafc, 0.45, 0.12);
  const glassMat = makeStandard(0x1e3a5f, 0.18, 0.65);
  const wheelMat = makeLowPoly(0x1e293b, 0.85, 0.1);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.56, 3.0), bodyMat);
  lower.position.y = 0.5;
  lower.castShadow = true;
  car.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.5, 1.55), cabinMat);
  cabin.position.set(0, 1.0, -0.1);
  cabin.castShadow = true;
  car.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.34, 1.4), glassMat);
  windshield.position.set(0, 1.01, -0.1);
  car.add(windshield);

  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelPositions: [number, number, number][] = [
    [-0.78, 0.28, 0.92],
    [0.78, 0.28, 0.92],
    [-0.78, 0.28, -0.92],
    [0.78, 0.28, -0.92],
  ];
  wheelPositions.forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    car.add(w);
  });

  // Headlights (+Z front)
  const hlGeo = new THREE.BoxGeometry(0.32, 0.16, 0.08);
  [-0.48, 0.48].forEach((hx) => {
    const hl = new THREE.Mesh(hlGeo, headlightMat);
    hl.position.set(hx, 0.55, 1.51);
    car.add(hl);
    const tl = new THREE.Mesh(hlGeo, taillightMat);
    tl.position.set(hx, 0.55, -1.51);
    car.add(tl);
  });

  return car;
}

export function buildCampusScene(
  textures: CampusTextureSet,
  isSoftwareGl: boolean,
): CampusSceneHandle {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbce4ff);
  scene.fog = new THREE.FogExp2(0xc8e8ff, 0.0028);

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const pickables: PickableEntry[] = [];
  const locationGroups = new Map<string, THREE.Group>();
  const registerLocation = (id: string, group: THREE.Group, proxyBox?: THREE.Mesh) => {
    group.userData.locationId = id;
    locationGroups.set(id, group);
    scene.add(group);
    if (proxyBox) {
      proxyBox.userData.locationId = id;
      pickables.push({ locationId: id, mesh: proxyBox });
    } else {
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.locationId = id;
          pickables.push({ locationId: id, mesh: child });
        }
      });
    }
  };

  // Shared materials
  const matCreamWall = track(makeStandard(0xf6f0e2, 0.85, 0.02));
  const matWhiteWall = track(makeStandard(0xfafaf9, 0.82, 0.02));
  const matCanteenWall = track(makeStandard(0x7cc6d6, 0.78, 0.05));
  const matTerracottaBand = track(makeStandard(0xc85d44, 0.72, 0.05));
  const matCoralBand = track(makeStandard(0xd64f45, 0.72, 0.05));
  const matSteelWhite = track(makeStandard(0xe2e8f0, 0.42, 0.55));
  const matConcrete = track(makeStandard(0xdad5ca, 0.9, 0.02));
  const matSidewalk = track(makeStandard(0xcfd4d8, 0.88, 0.02));
  const matWarmWood = track(makeStandard(0x8d5a3b, 0.82, 0.03));
  const matDarkTrim = track(makeStandard(0x334155, 0.55, 0.35));
  const matTeal = track(makeStandard(0x0f766e, 0.58, 0.12));
  const matGold = track(makeStandard(0xf59e0b, 0.35, 0.65));

  // Emissive night materials
  const matWindow = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b6a8c,
      roughness: 0.18,
      metalness: 0.45,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
    }),
  );
  const matWindowWarm = track(
    new THREE.MeshStandardMaterial({
      color: 0x476b7c,
      roughness: 0.22,
      metalness: 0.4,
      emissive: new THREE.Color(0xffc966),
      emissiveIntensity: 0,
    }),
  );
  const matLampBulb = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
      metalness: 0.1,
      emissive: new THREE.Color(0xffe099),
      emissiveIntensity: 0.1,
    }),
  );
  const matDomeLight = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e1,
      roughness: 0.2,
      emissive: new THREE.Color(0xffe8a3),
      emissiveIntensity: 0.15,
    }),
  );
  const matCarHeadlight = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.2,
      emissive: new THREE.Color(0xfff5cc),
      emissiveIntensity: 0.1,
    }),
  );
  const matCarTaillight = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.3,
      emissive: new THREE.Color(0xff2a2a),
      emissiveIntensity: 0.25,
    }),
  );

  // Textured roof & ground materials
  const matRoofRed = track(makeStandard(0xffffff, 0.62, 0.12, { map: textures.roofRed }));
  const matRoofTerracotta = track(
    makeStandard(0xffffff, 0.66, 0.08, { map: textures.roofTerracotta }),
  );
  const matRoofDome = track(
    makeStandard(0xffffff, 0.5, 0.28, { map: textures.roofDomeRed }),
  );
  const matRoofDarkMetal = track(
    makeStandard(0xffffff, 0.56, 0.38, { map: textures.roofDarkMetal }),
  );
  const matRoofYellow = track(
    makeStandard(0xffffff, 0.58, 0.18, { map: textures.roofYellow }),
  );
  const matRoofGrey = track(makeStandard(0x7c8791, 0.65, 0.25));
  const matContactShadow = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    }),
  );

  // --- LIGHTING RIG ---
  const hemiLight = new THREE.HemisphereLight(0xaee0ff, 0x7cb063, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff3d4, 2.0);
  sunLight.position.set(42, 68, 38);
  sunLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 220;
    sunLight.shadow.camera.left = -82;
    sunLight.shadow.camera.right = 82;
    sunLight.shadow.camera.top = 70;
    sunLight.shadow.camera.bottom = -70;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.04;
  }
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x9bc8ff, 0.5);
  fillLight.position.set(-48, 32, -32);
  scene.add(fillLight);

  // Visible Sun & Moon spheres high in sky
  const sunOrb = new THREE.Mesh(
    track(new THREE.SphereGeometry(4.2, 16, 12)),
    track(new THREE.MeshBasicMaterial({ color: 0xffe48a, fog: false })),
  );
  scene.add(sunOrb);

  const moonOrb = new THREE.Mesh(
    track(new THREE.SphereGeometry(3.2, 16, 12)),
    track(new THREE.MeshBasicMaterial({ color: 0xe2ecff, fog: false })),
  );
  scene.add(moonOrb);

  // Night Starfield
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 185 + Math.random() * 40;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 25;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = track(
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.5,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    }),
  );
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Dynamic night point lights (kept minimal & balanced for speed)
  const nightPointLights: { light: THREE.PointLight; maxIntensity: number }[] = [];
  const addNightLight = (x: number, y: number, z: number, color: number, maxIntensity: number, distance: number) => {
    const pl = new THREE.PointLight(color, 0, distance, 1.45);
    pl.position.set(x, y, z);
    scene.add(pl);
    nightPointLights.push({ light: pl, maxIntensity });
  };

  // --- WIDE CONTINUOUS TERRAIN (No floating void!) ---
  const terrainGeo = track(new THREE.PlaneGeometry(460, 460));
  terrainGeo.rotateX(-Math.PI / 2);
  const terrainMat = track(makeStandard(0xffffff, 0.96, 0.0, { map: textures.grassGround }));
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Campus main concrete courtyard pads (offset on Y to avoid Z-fighting)
  const addGroundPad = (w: number, d: number, x: number, z: number, rotY: number, color: number, y = 0.04) => {
    const m = new THREE.Mesh(
      track(new THREE.BoxGeometry(w, 0.08, d)),
      track(makeStandard(color, 0.92, 0.01)),
    );
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };

  // School campus grounds base (slightly warmer concrete/lawn courtyard)
  addGroundPad(80, 74, -8, -4.0, CAMPUS_AXIS_TILT, 0xd8d3c6, 0.02);
  // Sandy/paved yard near Canteen and upper west side
  addGroundPad(28, 22, -34, -24, CAMPUS_AXIS_TILT, 0xe2dac6, 0.045);

  const eastRoadAngle = Math.atan2(eastRoadCenterX(40) - eastRoadCenterX(-40), 80); // ~ -0.105 rad

  // --- INTERNAL CAMPUS CONCRETE ROAD NETWORK (Light concrete road in front of EVERY building!) ---
  const matInternalRoad = track(makeStandard(0xd6d2c9, 0.88, 0.02));
  const matRoadDash = track(makeStandard(0xf1f5f9, 0.8, 0.0));
  const matCurb = track(makeStandard(0xb4afa4, 0.86, 0.02));
  const addCampusRoad = (x: number, z: number, len: number, width: number, rotY = 0) => {
    const rg = new THREE.Group();
    rg.position.set(x, 0.08, z);
    rg.rotation.y = rotY;
    const curb = new THREE.Mesh(track(new THREE.BoxGeometry(len + 0.35, 0.09, width + 0.5)), matCurb);
    curb.receiveShadow = true;
    rg.add(curb);
    const concrete = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.11, width)), matInternalRoad);
    concrete.position.y = 0.02;
    concrete.receiveShadow = true;
    rg.add(concrete);
    const dashCount = Math.max(2, Math.floor(len / 4.2));
    for (let i = 0; i < dashCount; i++) {
      const dx = ((i + 0.5) / dashCount - 0.5) * (len - 2.0);
      const dash = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.02, 0.15)), matRoadDash);
      dash.position.set(dx, 0.085, 0);
      rg.add(dash);
    }
    scene.add(rg);
  };

  // 1) North Concrete Entrance Road — runs straight from Entrance Gate separating Building 1 (North/Right) from Discipline Office (South/Left)!
  addCampusRoad(3.2, -29.2, 51.0, 3.8, SOUTH_EDGE_TILT * 0.6);
  // 2) West Concrete Road — directly in front of Building 3 (between Building 3 / Parking Lot and Ruamjai/Stands row!)
  addCampusRoad(-21.2, -2.5, 49.0, 3.5, Math.PI / 2);
  // 3) South Concrete Road — clearly separating Building 2 from the Multipurpose Dome!
  addCampusRoad(-2.5, 22.2, 53.0, 4.2, SOUTH_EDGE_TILT);
  // 4) East Concrete Road — runs along East fence past Discipline Office, Field & Dome straight to Building 2 & Exit Gate
  addCampusRoad(23.0, -2.5, 51.0, 3.2, Math.PI / 2 + eastRoadAngle);
  // Smooth concrete connector pads at the 4 corners & Gate spurs
  addGroundPad(6.5, 6.5, -21.2, -28.0, 0, 0xd6d2c9, 0.095);
  addGroundPad(6.5, 6.5, -21.2, 22.4, 0, 0xd6d2c9, 0.095);
  addGroundPad(6.2, 6.2, 21.8, 22.2, 0, 0xd6d2c9, 0.095);
  addGroundPad(8.6, 5.2, 24.4, 23.35, SOUTH_EDGE_TILT, 0xd6d2c9, 0.095);
  addGroundPad(9.6, 6.2, 25.4, -29.2, eastRoadAngle, 0xd6d2c9, 0.095);
  // Subtle pedestrian concrete apron directly under Ruamjai & 4 Cheering Stands
  addGroundPad(4.4, 28.5, -16.0, -11.6, 0, 0xd1cbc0, 0.06);

  // --- OPEN CONCRETE PARKING LOT (Wide-open concrete yard right between the 2 attached canteens & Building 3!) ---
  {
    const px = -35.2;
    const pz = -20.9;
    const pw = 25.0;
    const pd = 10.4;
    const lot = addGroundPad(pw, pd, px, pz, SOUTH_EDGE_TILT, 0xd4d0c7, 0.085);
    lot.receiveShadow = true;

    // Subtle white parking stall lines along north edge facing the twin blue-roofed canteens
    const lineMat = track(makeStandard(0xf8fafc, 0.85, 0.0));
    const lotGroup = new THREE.Group();
    lotGroup.position.set(px, 0.135, pz);
    lotGroup.rotation.y = SOUTH_EDGE_TILT;
    for (let i = -4; i <= 4; i++) {
      const lx = i * 2.5;
      const line = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.02, 3.2)), lineMat);
      line.position.set(lx, 0, -3.1);
      lotGroup.add(line);
    }
    const backLine = new THREE.Mesh(track(new THREE.BoxGeometry(20.2, 0.02, 0.14)), lineMat);
    backLine.position.set(0, 0, -4.7);
    lotGroup.add(backLine);

    // Subtle parked low-poly cars inside a few stalls (keeping the lot open & spacious!)
    const parkedSpecs: [number, number, number][] = [
      [-6.25, -3.1, 0xf8fafc],
      [-1.25, -3.1, 0x94a3b8],
      [6.25, -3.1, 0xef4444],
    ];
    parkedSpecs.forEach(([cx, cz, color]) => {
      const pc = createLowPolyCar(color, matCarHeadlight, matCarTaillight);
      pc.position.set(cx, 0.01, cz);
      pc.scale.setScalar(0.84);
      lotGroup.add(pc);
    });
    scene.add(lotGroup);
  }

  const addContactShadow = (parent: THREE.Object3D, w: number, d: number, y = 0.09) => {
    const plane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w, d)),
      matContactShadow,
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = y;
    parent.add(plane);
  };

  // --- HELPER: Street Lamp Post ---
  const streetLampPositions: [number, number][] = [];
  const createStreetLamp = (x: number, z: number, height = 5.4, addLight = false) => {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);
    const pole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.16, height, 6)),
      matDarkTrim,
    );
    pole.position.y = height / 2;
    pole.castShadow = true;
    lamp.add(pole);

    const arm = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.95, 0.12, 0.12)),
      matDarkTrim,
    );
    arm.position.set(-0.35, height - 0.15, 0);
    lamp.add(arm);

    const globe = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.32, 8, 6)),
      matLampBulb,
    );
    globe.position.set(-0.78, height - 0.35, 0);
    lamp.add(globe);

    scene.add(lamp);
    streetLampPositions.push([x, z]);
    if (addLight) {
      addNightLight(x - 0.6, height - 0.6, z, 0xffd584, 38, 22);
    }
  };

  // --- PUBLIC ROADS (East Vertical Road + South Horizontal Road) ---
  const roadMat = track(makeStandard(0xffffff, 0.88, 0.03, { map: textures.asphaltRoad }));
  const roadSouthMat = track(
    makeStandard(0xffffff, 0.88, 0.03, {
      map: textures.asphaltRoad.clone(),
    }),
  );
  roadSouthMat.map!.needsUpdate = true;

  // East vertical road (from z=-65 to z=+65 matching aerial gentle angle)
  const eastRoadLen = 130;
  const eastRoadMidX = eastRoadCenterX(0);
  const eastRoadGroup = new THREE.Group();
  eastRoadGroup.position.set(eastRoadMidX, 0.08, 0);
  eastRoadGroup.rotation.y = eastRoadAngle;

  const eastSidewalk = new THREE.Mesh(
    track(new THREE.BoxGeometry(9.6, 0.14, eastRoadLen)),
    matSidewalk,
  );
  eastSidewalk.receiveShadow = true;
  eastRoadGroup.add(eastSidewalk);

  const eastAsphalt = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.8, 0.17, eastRoadLen)),
    roadMat,
  );
  eastAsphalt.position.y = 0.02;
  eastAsphalt.receiveShadow = true;
  eastRoadGroup.add(eastAsphalt);
  scene.add(eastRoadGroup);

  // South horizontal road (running along bottom edge of campus)
  const southRoadLen = 190;
  const southRoadAngle = Math.atan2(southRoadCenterZ(40) - southRoadCenterZ(-40), 80); // subtle slope
  const southRoadGroup = new THREE.Group();
  southRoadGroup.position.set(0, 0.09, southRoadCenterZ(0));
  southRoadGroup.rotation.y = -southRoadAngle;

  const southSidewalk = new THREE.Mesh(
    track(new THREE.BoxGeometry(southRoadLen, 0.14, 10.6)),
    matSidewalk,
  );
  southSidewalk.receiveShadow = true;
  southRoadGroup.add(southSidewalk);

  const southAsphaltProper = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.6, 0.18, southRoadLen)),
    roadSouthMat,
  );
  southAsphaltProper.rotation.y = Math.PI / 2;
  southAsphaltProper.position.y = 0.02;
  southAsphaltProper.receiveShadow = true;
  southRoadGroup.add(southAsphaltProper);
  scene.add(southRoadGroup);

  // Smooth intersection patch covering the East/South T-junction
  const junctionPatch = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.8, 0.19, 8.8)),
    track(makeStandard(0x535a63, 0.88, 0.03)),
  );
  junctionPatch.position.set(eastRoadCenterX(37.2), 0.11, southRoadCenterZ(26.5));
  junctionPatch.receiveShadow = true;
  scene.add(junctionPatch);

  // White crosswalk stripes near Entrance Gate and Exit Gate
  const drawCrosswalk = (x: number, z: number, rotY: number) => {
    const cw = new THREE.Group();
    cw.position.set(x, 0.21, z);
    cw.rotation.y = rotY;
    const stripeMat = track(makeStandard(0xf8fafc, 0.8, 0));
    for (let i = -2; i <= 2; i++) {
      const s = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.02, 2.2)), stripeMat);
      s.position.x = i * 1.1;
      cw.add(s);
    }
    scene.add(cw);
  };
  drawCrosswalk(eastRoadCenterX(-31.8), -31.8, eastRoadAngle);
  drawCrosswalk(eastRoadCenterX(27.5), 27.5, eastRoadAngle);

  // Narrow residential lane on the far right (east side across public road)
  const sideLane = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.8, 0.09, 120)),
    track(makeStandard(0xa8a29e, 0.92, 0.02)),
  );
  sideLane.position.set(eastRoadCenterX(0) + 10.6, 0.05, 0);
  sideLane.rotation.y = eastRoadAngle;
  sideLane.receiveShadow = true;
  scene.add(sideLane);

  // Streetlamps along East public road & South road
  [-38, -22, -6, 10, 26].forEach((z, idx) => {
    createStreetLamp(eastRoadCenterX(z) - 4.0, z, 5.8, idx % 2 === 0);
  });
  [-28, -8, 12].forEach((x, idx) => {
    createStreetLamp(x, southRoadCenterZ(x) - 4.6, 5.6, idx === 1);
  });

  // --- SCHOOL PERIMETER FENCE WALL (Surrounding ALL 4 sides of the campus!) ---
  const wallMat = track(makeStandard(0xf1efe9, 0.88, 0.01));
  const wallCapMat = track(makeStandard(0xcbd5e1, 0.78, 0.05));
  const fenceIronMat = track(makeStandard(0x334155, 0.55, 0.45));
  const addFenceWall = (len: number, x: number, z: number, rotY: number) => {
    const fg = new THREE.Group();
    fg.position.set(x, 0, z);
    fg.rotation.y = rotY;
    // Lower masonry wall
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(len, 1.25, 0.42)), wallMat);
    base.position.y = 0.63;
    base.castShadow = true;
    base.receiveShadow = true;
    fg.add(base);
    // Stone coping cap
    const cap = new THREE.Mesh(track(new THREE.BoxGeometry(len + 0.14, 0.16, 0.56)), wallCapMat);
    cap.position.y = 1.32;
    fg.add(cap);
    // Iron railing top bar
    const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.08, 0.1)), fenceIronMat);
    topRail.position.y = 2.02;
    fg.add(topRail);
    const midRail = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.06, 0.08)), fenceIronMat);
    midRail.position.y = 1.68;
    fg.add(midRail);
    // Spaced concrete fence pillars (every ~6.5 units)
    const pillarCount = Math.max(2, Math.round(len / 6.5) + 1);
    for (let i = 0; i < pillarCount; i++) {
      const px = ((i / (pillarCount - 1)) - 0.5) * len;
      const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 2.25, 0.62)), wallMat);
      pillar.position.set(px, 1.13, 0);
      pillar.castShadow = true;
      fg.add(pillar);
      const pCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.18, 0.76)), wallCapMat);
      pCap.position.set(px, 2.3, 0);
      fg.add(pCap);
    }
    scene.add(fg);
  };
  // North perimeter wall (behind Canteen, Connector Wing & Building 1)
  addFenceWall(83.0, -11.8, -44.2, SOUTH_EDGE_TILT);
  // South perimeter wall (behind Building 2, compact restroom & yellow wings)
  addFenceWall(75.0, -16.0, 34.0, SOUTH_EDGE_TILT);
  // West perimeter wall (behind yellow buildings, auxiliary sheds & twin Canteens)
  addFenceWall(78.4, -53.4, -5.2, Math.PI / 2);
  // East perimeter wall: North corner stub -> gap for Entrance Gate (-29.2) -> main middle wall -> gap for Exit Gate (23.35 aligned with South Concrete Road) -> South corner stub
  addFenceWall(9.0, eastRoadCenterX(-39.6) - 4.8, -39.6, Math.PI / 2 + eastRoadAngle);
  addFenceWall(43.35, eastRoadCenterX(-1.62) - 4.8, -1.62, Math.PI / 2 + eastRoadAngle);
  addFenceWall(8.9, eastRoadCenterX(31.25) - 4.8, 31.25, Math.PI / 2 + eastRoadAngle);

  // --- 1. FOOTBALL FIELD (Center of School!) ---
  {
    const g = new THREE.Group();
    g.position.set(4.4, 0, -8.4);
    g.rotation.y = SOUTH_EDGE_TILT * 0.4;

    const fieldW = 32.8;
    const fieldD = 24.8;
    const turfGeo = track(new THREE.BoxGeometry(fieldW, 0.18, fieldD));
    const turfMat = track(
      makeStandard(0xffffff, 0.94, 0.0, {
        map: textures.footballField,
      }),
    );
    const turf = new THREE.Mesh(turfGeo, turfMat);
    turf.position.y = 0.11;
    turf.receiveShadow = true;
    g.add(turf);

    // Subtle raised turf border curb
    const curbMat = track(makeStandard(0xe2e8f0, 0.85, 0.02));
    const curbN = new THREE.Mesh(track(new THREE.BoxGeometry(fieldW + 0.5, 0.24, 0.3)), curbMat);
    curbN.position.set(0, 0.12, -fieldD / 2);
    g.add(curbN);
    const curbS = curbN.clone();
    curbS.position.z = fieldD / 2;
    g.add(curbS);

    // Football Goals (North & South ends matching aerial photo!)
    const netMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        wireframe: true,
      }),
    );
    const createGoal = (zPos: number, faceSign: 1 | -1) => {
      const goal = new THREE.Group();
      goal.position.set(0, 0.2, zPos);
      const gw = 6.2;
      const gh = 2.3;
      const gd = 1.6;
      const postGeo = track(new THREE.CylinderGeometry(0.11, 0.11, gh, 8));
      const postL = new THREE.Mesh(postGeo, matSteelWhite);
      postL.position.set(-gw / 2, gh / 2, 0);
      postL.castShadow = true;
      goal.add(postL);
      const postR = postL.clone();
      postR.position.x = gw / 2;
      goal.add(postR);

      const crossbar = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.11, 0.11, gw + 0.22, 8)),
        matSteelWhite,
      );
      crossbar.rotation.z = Math.PI / 2;
      crossbar.position.set(0, gh, 0);
      crossbar.castShadow = true;
      goal.add(crossbar);

      // Net enclosure
      const netBack = new THREE.Mesh(track(new THREE.PlaneGeometry(gw, gh, 8, 4)), netMat);
      netBack.position.set(0, gh / 2, faceSign * gd);
      goal.add(netBack);
      const netTop = new THREE.Mesh(track(new THREE.PlaneGeometry(gw, gd, 8, 2)), netMat);
      netTop.rotation.x = Math.PI / 2;
      netTop.position.set(0, gh, faceSign * (gd / 2));
      goal.add(netTop);
      const netSideL = new THREE.Mesh(track(new THREE.PlaneGeometry(gd, gh, 2, 4)), netMat);
      netSideL.rotation.y = Math.PI / 2;
      netSideL.position.set(-gw / 2, gh / 2, faceSign * (gd / 2));
      goal.add(netSideL);
      const netSideR = netSideL.clone();
      netSideR.position.x = gw / 2;
      goal.add(netSideR);

      return goal;
    };
    g.add(createGoal(-fieldD / 2 + 2.0, -1));
    g.add(createGoal(fieldD / 2 - 2.0, 1));

    // Cute tiny soccer ball resting near center spot
    const ball = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(0.32, 0)),
      track(makeLowPoly(0xf8fafc, 0.5, 0.05)),
    );
    ball.position.set(0.8, 0.5, 0.6);
    ball.castShadow = true;
    g.add(ball);

    // 4 Corner subtle Stadium Floodlight Masts
    const mastCorners: [number, number][] = [
      [-fieldW / 2 - 1.0, -fieldD / 2 + 1.0],
      [fieldW / 2 + 1.0, -fieldD / 2 + 1.0],
      [-fieldW / 2 - 1.0, fieldD / 2 - 1.0],
      [fieldW / 2 + 1.0, fieldD / 2 - 1.0],
    ];
    mastCorners.forEach(([mx, mz]) => {
      const mast = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.14, 0.22, 8.2, 6)),
        matSteelWhite,
      );
      mast.position.set(mx, 4.1, mz);
      mast.castShadow = true;
      g.add(mast);
      const head = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.65, 0.4)), matLampBulb);
      head.position.set(mx, 8.2, mz);
      head.lookAt(0, 0, 0);
      g.add(head);
    });
    // Soft night floodlight covering football field
    addNightLight(4.0, 11, -9.8, 0xfff0cc, 75, 48);

    registerLocation('football', g, turf);
  }

  // --- 1b. CEREMONIAL STEPPED FIELD MONUMENT / แท่นคบเพลิงริมสนามฟุตบอล (Centered flush on East edge of football field!) ---
  {
    const g = new THREE.Group();
    // Exact halfway line & East border of football field (4.4, -8.4, fieldW=32.8, rotY=-0.018): flush with sideline, clear of road (22.0)
    g.position.set(21.22, 0, -8.1);
    g.rotation.y = -Math.PI / 2 + SOUTH_EDGE_TILT * 0.4;

    addContactShadow(g, 8.6, 2.0);

    // Concrete footing strip grounding the entire monument
    const footing = new THREE.Mesh(
      track(new THREE.BoxGeometry(8.0, 0.16, 1.02)),
      matConcrete,
    );
    footing.position.y = 0.08;
    footing.receiveShadow = true;
    g.add(footing);

    // 3-tier symmetrical stepped silhouette (exact match to Photo 2!)
    const totalW = 7.6;
    const totalH = 2.85;
    const depth = 0.66;
    const mShape = new THREE.Shape();
    mShape.moveTo(-3.8, 0);
    mShape.lineTo(3.8, 0);
    mShape.lineTo(3.8, 1.05);
    mShape.lineTo(2.6, 1.05);
    mShape.lineTo(2.6, 1.72);
    mShape.lineTo(1.42, 1.72);
    mShape.lineTo(1.42, 2.85);
    mShape.lineTo(-1.42, 2.85);
    mShape.lineTo(-1.42, 1.72);
    mShape.lineTo(-2.6, 1.72);
    mShape.lineTo(-2.6, 1.05);
    mShape.lineTo(-3.8, 1.05);
    mShape.closePath();

    const bodyGeo = track(new THREE.ExtrudeGeometry(mShape, { depth, bevelEnabled: false }));
    bodyGeo.translate(0, 0, -depth / 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, track(makeStandard(0xe6e2da, 0.85, 0.02)));
    bodyMesh.position.y = 0.16;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    g.add(bodyMesh);

    // Exact UV-normalized front mural face displaying the red-white sunburst + yellow crest + interlocking rings
    const faceGeo = track(new THREE.ShapeGeometry(mShape));
    const uvAttr = faceGeo.attributes.uv;
    const posAttr = faceGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      uvAttr.setXY(i, (px + totalW / 2) / totalW, py / totalH);
    }
    uvAttr.needsUpdate = true;
    const faceMat = track(
      makeStandard(0xffffff, 0.72, 0.04, { map: textures.fieldMonument }),
    );
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.set(0, 0.16, depth / 2 + 0.015);
    g.add(faceMesh);

    // Crisp red concrete coping ledges capping each stepped tier
    const copingMat = track(makeStandard(0xbe3144, 0.72, 0.05));
    const addCoping = (cx: number, cy: number, cw: number) => {
      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(cw, 0.09, depth + 0.12)), copingMat);
      cap.position.set(cx, 0.16 + cy, 0);
      cap.castShadow = true;
      g.add(cap);
    };
    addCoping(-3.2, 1.05, 1.24);
    addCoping(3.2, 1.05, 1.24);
    addCoping(-2.01, 1.72, 1.22);
    addCoping(2.01, 1.72, 1.22);
    addCoping(0, 2.85, 2.98);

    // Dark flared ceremonial cauldron/urn (กระถางคบเพลิง) mounted centered on top tier
    const urnMat = track(makeStandard(0x272a2e, 0.45, 0.55));
    const urnBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.14, 0.56)), urnMat);
    urnBase.position.set(0, 0.16 + 2.96, 0);
    g.add(urnBase);
    const urnNeck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.34, 0.28, 8)), urnMat);
    urnNeck.position.set(0, 0.16 + 3.16, 0);
    urnNeck.castShadow = true;
    g.add(urnNeck);
    const urnBowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.24, 0.46, 8)), urnMat);
    urnBowl.position.set(0, 0.16 + 3.5, 0);
    urnBowl.castShadow = true;
    g.add(urnBowl);
    const urnRim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.5, 0.48, 0.08, 8)), urnMat);
    urnRim.position.set(0, 0.16 + 3.74, 0);
    g.add(urnRim);

    registerLocation('field-monument', g);
  }

  // --- 2. BUILDING 1 (Top center, North side of Concrete Entrance Road — Flagpole moved inside Dome!) ---
  let flagMesh: THREE.Mesh | null = null;
  let flagBasePos: Float32Array | null = null;
  {
    const g = new THREE.Group();
    g.position.set(4.2, 0, -35.8);
    g.rotation.y = SOUTH_EDGE_TILT;

    const w = 30.0;
    const d = 7.4;
    const h = 7.2;
    addContactShadow(g, w + 4, d + 4);

    // Main 3-story white concrete body
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), matWhiteWall);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Roof (modern dark grey-silver low hipped roof matching photo)
    const roof = createHippedRoof(w + 1.4, 2.3, d + 1.5, 2.0, matRoofDarkMetal);
    roof.position.y = h;
    g.add(roof);

    // 3 horizontal floor balcony bands facing South (+Z) — authentic White & Pastel Pink trim matching Photos 1 & 2!
    const matPinkTrim = track(makeStandard(0xe6a6ba, 0.72, 0.04));
    for (let f = 0; f < 3; f++) {
      const band = new THREE.Mesh(
        track(new THREE.BoxGeometry(w + 0.35, 0.6, 0.88)),
        matPinkTrim,
      );
      band.position.set(0, f * 2.25 + 1.9, d / 2 + 0.25);
      band.castShadow = true;
      g.add(band);

      // Glowing classroom windows across each floor
      for (let i = -5; i <= 5; i++) {
        const win = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 1.15, 0.14)), matWindow);
        win.position.set(i * 2.45, f * 2.25 + 1.1, d / 2 + 0.06);
        g.add(win);
        const winBack = win.clone();
        winBack.position.z = -d / 2 - 0.06;
        g.add(winBack);
      }
    }

    // Vertical structural facade fins
    for (let i = -6; i <= 6; i++) {
      const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, h, 0.72)), matWhiteWall);
      fin.position.set(i * 2.45, h / 2, d / 2 + 0.2);
      g.add(fin);
    }

    // Fascia signboard "อาคารเฉลิมพระเกียรติ ๖ รอบ พระชนมพรรษา" on South balcony matching Photo 3!
    const b1SignMat = track(
      makeStandard(0xffffff, 0.58, 0.04, { map: textures.building1Sign }),
    );
    const b1Sign = new THREE.Mesh(track(new THREE.PlaneGeometry(18.0, 1.05)), b1SignMat);
    b1Sign.position.set(0, 4.18, d / 2 + 0.72);
    g.add(b1Sign);

    // Central ground entrance portico facing North Internal Road
    const portico = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 2.5, 1.4)), matTeal);
    portico.position.set(0, 1.25, d / 2 + 0.65);
    portico.castShadow = true;
    g.add(portico);

    // Cute Thai wooden Sala resting beside the front portico (clear of North Road!)
    const sala = new THREE.Group();
    sala.position.set(8.2, 0, d / 2 + 0.85);
    const salaBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.3, 1.8)), matConcrete);
    salaBase.position.y = 0.15;
    sala.add(salaBase);
    [[-0.95, -0.65], [0.95, -0.65], [-0.95, 0.65], [0.95, 0.65]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.1, 2.1, 6)), matWarmWood);
      p.position.set(px, 1.35, pz);
      p.castShadow = true;
      sala.add(p);
    });
    const salaRoof = createHippedRoof(3.2, 1.2, 2.4, 0.7, matRoofTerracotta);
    salaRoof.position.y = 2.35;
    sala.add(salaRoof);
    g.add(sala);

    addNightLight(4.2, 6, -30.5, 0xffd27a, 34, 24);
    registerLocation('building1', g);
  }

  // --- 3. DISCIPLINE OFFICE / ห้องปกครอง (South side of Entrance Road — separated from Building 1 by concrete road, matching Photo 1!) ---
  {
    const g = new THREE.Group();
    g.position.set(18.6, 0, -24.0);
    g.rotation.y = SOUTH_EDGE_TILT;

    const w = 9.0;
    const d = 4.4;
    const h = 3.2;
    addContactShadow(g, w + 2.6, d + 2.6);

    // Soft pastel pink-cream walls matching entrance Photo 1 left side!
    const matDisciplineWall = track(makeStandard(0xf2d1d6, 0.82, 0.02));
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), matDisciplineWall);
    body.position.y = h / 2 + 0.15;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const basePlinth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.7, 0.35, d + 1.0)), matConcrete);
    basePlinth.position.set(0, 0.17, -0.2);
    g.add(basePlinth);

    // Rich reddish-brown hipped roof (distinctive match with aerial & entrance photo!)
    const roof = createHippedRoof(w + 1.6, 2.1, d + 1.8, 1.6, matRoofTerracotta);
    roof.position.y = h + 0.1;
    g.add(roof);

    // Red front awning facing North onto the entrance concrete road (exact match to Photo 1 left!)
    const awning = new THREE.Mesh(
      track(new THREE.BoxGeometry(w + 0.6, 0.18, 1.35)),
      matCoralBand,
    );
    awning.position.set(0, 2.45, -d / 2 - 0.55);
    awning.rotation.x = -0.18;
    awning.castShadow = true;
    g.add(awning);

    // Front porch columns facing North road (-Z)
    for (let i = -2; i <= 2; i++) {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, h - 0.1, 0.26)), matWhiteWall);
      col.position.set(i * 2.1, h / 2 + 0.15, -d / 2 - 0.55);
      col.castShadow = true;
      g.add(col);
    }

    // Warm door & glowing windows facing North toward Building 1 across the concrete road
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 2.15, 0.14)), matWarmWood);
    door.position.set(0, 1.25, -d / 2 - 0.05);
    g.add(door);

    [-2.9, -1.5, 1.5, 2.9].forEach((wx) => {
      const winN = new THREE.Mesh(track(new THREE.BoxGeometry(1.05, 1.15, 0.14)), matWindowWarm);
      winN.position.set(wx, 1.75, -d / 2 - 0.05);
      g.add(winN);
      const winS = winN.clone();
      winS.position.z = d / 2 + 0.05;
      g.add(winS);
    });

    // Cute hedge planters along road edge
    [-3.1, 3.1].forEach((px) => {
      const planter = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.0, 0.55, 0.65)),
        track(makeLowPoly(0x47a047, 0.9, 0.0)),
      );
      planter.position.set(px, 0.28, -d / 2 - 1.1);
      g.add(planter);
    });

    registerLocation('discipline', g);
  }

  // --- 4. CANTEEN (Flush directly beside Building 1's 2-story Connector Wing!) ---
  {
    const g = new THREE.Group();
    g.position.set(-33.2, 0, -37.47);
    g.rotation.y = SOUTH_EDGE_TILT;

    const w = 24.0;
    const d = 9.6;
    const canteenH = 2.7; // Ground floor: โรงอาหารภายใน
    const upperH = 3.0; // 2nd floor: ห้องดนตรีและห้องการงาน
    const totalWallH = canteenH + upperH;
    addContactShadow(g, w + 4, d + 4);

    // Ground Floor: Indoor Canteen (โรงอาหารภายใน) — open breezy cyan pillars & dining tables inside
    const floorPad = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.2, d)), matConcrete);
    floorPad.position.y = 0.1;
    floorPad.receiveShadow = true;
    g.add(floorPad);

    const canteenBack = new THREE.Mesh(
      track(new THREE.BoxGeometry(w - 0.6, canteenH, d - 2.4)),
      matCanteenWall,
    );
    canteenBack.position.set(0, canteenH / 2, -0.8);
    canteenBack.castShadow = true;
    canteenBack.receiveShadow = true;
    g.add(canteenBack);

    for (let i = -4; i <= 4; i++) {
      const col = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.42, canteenH, 0.42)),
        matCanteenWall,
      );
      col.position.set(i * 2.8, canteenH / 2, d / 2 - 0.45);
      col.castShadow = true;
      g.add(col);
    }

    const tableMat = track(makeLowPoly(0xfef3c7, 0.72, 0.04));
    const benchMat = track(makeLowPoly(0x0284c7, 0.68, 0.05));
    for (let i = -3; i <= 3; i++) {
      const table = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.14, 0.85)), tableMat);
      table.position.set(i * 2.9, 0.78, d / 2 - 1.15);
      g.add(table);
      const benchF = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.12, 0.32)), benchMat);
      benchF.position.set(i * 2.9, 0.46, d / 2 - 0.55);
      g.add(benchF);
      const benchB = benchF.clone();
      benchB.position.z = d / 2 - 1.75;
      g.add(benchB);
    }

    [-6.5, 0, 6.5].forEach((lx) => {
      const cl = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.14, 0.45)), matDomeLight);
      cl.position.set(lx, canteenH - 0.12, d / 2 - 1.2);
      g.add(cl);
    });

    const floorSlab = new THREE.Mesh(
      track(new THREE.BoxGeometry(w + 0.8, 0.34, d + 0.8)),
      matSteelWhite,
    );
    floorSlab.position.y = canteenH + 0.12;
    floorSlab.castShadow = true;
    floorSlab.receiveShadow = true;
    g.add(floorSlab);

    // 2nd Floor: ห้องดนตรีและห้องการงาน (flush right into the Connector Wing on the East side!)
    const upperBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(w, upperH, d)),
      matCreamWall,
    );
    upperBody.position.y = canteenH + 0.25 + upperH / 2;
    upperBody.castShadow = true;
    upperBody.receiveShadow = true;
    g.add(upperBody);

    const trimBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(w + 0.25, 0.38, d + 0.25)),
      matTeal,
    );
    trimBand.position.y = canteenH + 0.46;
    g.add(trimBand);

    for (let i = -3; i <= 3; i++) {
      const winS = new THREE.Mesh(track(new THREE.BoxGeometry(2.35, 1.35, 0.16)), matWindowWarm);
      winS.position.set(i * 3.05, canteenH + 1.85, d / 2 + 0.06);
      g.add(winS);
      const winN = winS.clone();
      winN.position.z = -d / 2 - 0.06;
      g.add(winN);
    }

    const signMat = track(
      makeStandard(0xffffff, 0.45, 0.08, { map: textures.musicHomeEcSign }),
    );
    const signMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 1.65)), signMat);
    signMesh.position.set(5.8, canteenH + 1.95, d / 2 + 0.18);
    g.add(signMesh);

    const roof = createGableRoof(w + 1.4, 2.3, d + 1.6, matRoofDarkMetal, true);
    roof.position.y = totalWallH + 0.25;
    g.add(roof);

    const vent = new THREE.Mesh(track(new THREE.BoxGeometry(w - 5, 0.65, 2.0)), matRoofGrey);
    vent.position.y = totalWallH + 2.4;
    g.add(vent);

    // Green/teal porch canopy along indoor canteen front (matching Photo 3!)
    const greenCanopy = new THREE.Mesh(
      track(new THREE.BoxGeometry(w + 0.4, 0.24, 2.4)),
      track(makeStandard(0x10b981, 0.55, 0.14)),
    );
    greenCanopy.position.set(0, 2.58, d / 2 + 1.1);
    greenCanopy.rotation.x = 0.14;
    greenCanopy.castShadow = true;
    g.add(greenCanopy);

    // --- PART 2: TWIN ATTACHED OUTDOOR CANTEENS (โรงอาหาร 2 หลังติดกัน หลังคาสีฟ้า!) ---
    const matRoofBlue = track(makeStandard(0x2563eb, 0.52, 0.22));
    const matRoofBlueAlt = track(makeStandard(0x1d4ed8, 0.52, 0.22));
    const addOutdoorCanteenHall = (cx: number, cw: number, cd: number, roofMat: THREE.Material) => {
      const hall = new THREE.Group();
      hall.position.set(cx, 0, d / 2 + 3.6);
      const ch = 2.65;
      const floor = new THREE.Mesh(track(new THREE.BoxGeometry(cw, 0.2, cd)), matConcrete);
      floor.position.y = 0.1;
      floor.receiveShadow = true;
      hall.add(floor);
      const hRoof = createGableRoof(cw + 0.6, 1.38, cd + 0.8, roofMat, true);
      hRoof.position.y = ch;
      hall.add(hRoof);
      const colSteps = Math.max(2, Math.floor(cw / 2.6));
      for (let i = 0; i <= colSteps; i++) {
        const px = ((i / colSteps) - 0.5) * (cw - 0.8);
        [-cd / 2 + 0.45, cd / 2 - 0.45].forEach((cz) => {
          const col = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.11, 0.13, ch, 6)),
            matSteelWhite,
          );
          col.position.set(px, ch / 2, cz);
          col.castShadow = true;
          hall.add(col);
        });
      }
      const tblCols = Math.max(2, Math.floor((cw - 1.2) / 2.6));
      for (let r = -1; r <= 1; r += 2) {
        for (let i = 0; i < tblCols; i++) {
          const tx = ((i + 0.5) / tblCols - 0.5) * (cw - 1.4);
          const t = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.12, 0.78)), tableMat);
          t.position.set(tx, 0.74, r * 1.25);
          hall.add(t);
          const bf = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.1, 0.28)), benchMat);
          bf.position.set(tx, 0.44, r * 1.25 + 0.52);
          hall.add(bf);
          const bb = bf.clone();
          bb.position.z = r * 1.25 - 0.52;
          hall.add(bb);
        }
      }
      [-cw * 0.28, cw * 0.28].forEach((lx) => {
        const ol = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.12, 0.32)), matDomeLight);
        ol.position.set(lx, ch - 0.1, 0);
        hall.add(ol);
      });
      // Blue awning lip facing south onto the open concrete parking lot
      const lip = new THREE.Mesh(track(new THREE.BoxGeometry(cw + 0.3, 0.16, 1.3)), roofMat);
      lip.position.set(0, 2.38, cd / 2 + 0.45);
      lip.rotation.x = 0.14;
      hall.add(lip);
      g.add(hall);
    };
    // Canteen 2A (East blue-roofed bay attached flush to main indoor canteen!)
    addOutdoorCanteenHall(3.2, 13.6, 5.8, matRoofBlue);
    // Canteen 2B (West blue-roofed bay attached flush RIGHT BESIDE 2A — 2 canteens together!)
    addOutdoorCanteenHall(-10.0, 12.6, 5.8, matRoofBlueAlt);

    addNightLight(-33.0, 4.5, -28.0, 0xffd27a, 42, 30);
    registerLocation('canteen', g);
  }

  // --- 4B. ATTACHED 2-STORY CONNECTOR WING (Flush between Building 1 & Canteen — looks like a real building beside Building 1!) ---
  {
    const g = new THREE.Group();
    g.position.set(-16.0, 0, -36.71);
    g.rotation.y = SOUTH_EDGE_TILT;

    const w = 10.6;
    const d = 7.4;
    const groundH = 2.75;
    const upperH = 3.25;
    const matPinkTrim = track(makeStandard(0xe6a6ba, 0.72, 0.04));
    addContactShadow(g, w + 1.5, d + 2.5);

    // Ground floor open pillared arcade (walk-through connecting Building 1 ground & Canteen ground directly!)
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.22, d)), matConcrete);
    pad.position.y = 0.11;
    pad.receiveShadow = true;
    g.add(pad);

    const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(w, groundH, d - 3.0)), matWhiteWall);
    backWall.position.set(0, groundH / 2, -1.5);
    backWall.castShadow = true;
    g.add(backWall);

    [-4.2, -1.4, 1.4, 4.2].forEach((px) => {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, groundH, 0.45)), matWhiteWall);
      col.position.set(px, groundH / 2, d / 2 - 0.35);
      col.castShadow = true;
      g.add(col);
    });

    // Continuous 2nd-floor concrete slab
    const slab = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.3, 0.36, d + 0.6)), matPinkTrim);
    slab.position.set(0, groundH + 0.12, 0.15);
    slab.castShadow = true;
    g.add(slab);

    // Full-width enclosed 2nd-story building wing (Music & Home Economics directly beside Building 1!)
    const upper = new THREE.Mesh(track(new THREE.BoxGeometry(w, upperH, d)), matWhiteWall);
    upper.position.y = groundH + 0.25 + upperH / 2;
    upper.castShadow = true;
    upper.receiveShadow = true;
    g.add(upper);

    // Top pink fascia matching Building 1 seamlessly
    const topBand = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.25, 0.5, d + 0.5)), matPinkTrim);
    topBand.position.set(0, groundH + upperH + 0.15, 0.12);
    g.add(topBand);

    // Classroom windows along South & North walls
    [-3.4, -1.1, 1.1, 3.4].forEach((wx) => {
      const ws = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 1.35, 0.16)), matWindowWarm);
      ws.position.set(wx, groundH + 1.85, d / 2 + 0.06);
      g.add(ws);
      const wn = ws.clone();
      wn.position.z = -d / 2 - 0.06;
      g.add(wn);
    });

    // Pitched roof spanning flush between Building 1 and Canteen!
    const wingRoof = createGableRoof(w + 0.8, 2.0, d + 1.2, matRoofDarkMetal, true);
    wingRoof.position.y = groundH + upperH + 0.35;
    g.add(wingRoof);

    // Night soffit lighting inside ground arcade
    [-2.8, 2.8].forEach((lx) => {
      const lightBar = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.12, 0.35)), matDomeLight);
      lightBar.position.set(lx, groundH - 0.06, d / 2 - 1.2);
      g.add(lightBar);
    });
    addNightLight(-16.0, 4.2, -31.0, 0xffe4a8, 28, 18);

    registerLocation('skybridge', g);
  }

  // --- 5. BUILDING 3 (Light warm orange-yellow facade matching Photo 2!) ---
  {
    const g = new THREE.Group();
    g.position.set(-29.4, 0, 1.5);
    g.rotation.y = 0;

    const w = 9.2;
    const d = 34.4;
    const h = 6.8;
    addContactShadow(g, w + 4, d + 4);

    // Bright soft cream-yellow walls + light warm orange balcony bands (matching real Building 3 Photo 2!)
    const matB3Wall = track(makeStandard(0xf6e29c, 0.84, 0.02));
    const matB3OrangeBand = track(makeStandard(0xe39b5e, 0.72, 0.04));
    const matB3Roof = track(makeStandard(0xd26a5b, 0.64, 0.08));

    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), matB3Wall);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Softened warm coral-terracotta gable roof oriented vertically along Z!
    const roof = createGableRoof(w + 1.8, 3.0, d + 1.8, matB3Roof, false);
    roof.position.y = h;
    g.add(roof);

    // White ridge beam accent
    const ridge = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.35, d + 1.9)), matWhiteWall);
    ridge.position.y = h + 3.0;
    g.add(ridge);

    // Light warm orange balcony bands & classroom windows along both East (+X, facing field) and West (-X)
    for (let f = 0; f < 3; f++) {
      const bandE = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.5, d + 0.2)), matB3OrangeBand);
      bandE.position.set(w / 2 + 0.2, f * 2.15 + 1.85, 0);
      g.add(bandE);
      const bandW = bandE.clone();
      bandW.position.x = -w / 2 - 0.2;
      g.add(bandW);

      for (let i = -5; i <= 5; i++) {
        const winE = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 1.15, 2.0)), matWindow);
        winE.position.set(w / 2 + 0.06, f * 2.15 + 1.05, i * 2.85);
        g.add(winE);
        const winW = winE.clone();
        winW.position.x = -w / 2 - 0.06;
        g.add(winW);
      }
    }

    // Center staircase accent bay facing football field
    const stair = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, h - 0.1, 4.4)), matWhiteWall);
    stair.position.set(w / 2 + 0.5, h / 2, 0);
    stair.castShadow = true;
    g.add(stair);

    // --- JAY CHANATHIP ("The Inspiration") MURAL on North End Wall of Building 3 (exact match to Photo 2!) ---
    const matMuralWall = track(makeStandard(0xd99b66, 0.82, 0.02));
    const muralFrame = new THREE.Mesh(track(new THREE.BoxGeometry(w - 0.4, 5.2, 0.24)), matMuralWall);
    muralFrame.position.set(0, 4.15, -d / 2 - 0.08);
    g.add(muralFrame);

    // Create CanvasTexture with warm stylized fallback that auto-upgrades to the real cropped mural photo
    const muralCanvas = document.createElement('canvas');
    muralCanvas.width = 768;
    muralCanvas.height = 512;
    const mctx = muralCanvas.getContext('2d');
    if (mctx) {
      mctx.fillStyle = '#efe084';
      mctx.fillRect(0, 0, 768, 512);
      // Wavy Thai flag brush stripes
      mctx.fillStyle = '#dc2626';
      mctx.fillRect(0, 90, 768, 56);
      mctx.fillRect(0, 310, 768, 56);
      mctx.fillStyle = '#1e3a8a';
      mctx.fillRect(0, 196, 768, 72);
      // Stylized player jersey silhouette while photo decodes
      mctx.fillStyle = '#2563eb';
      mctx.beginPath();
      mctx.ellipse(384, 490, 185, 130, 0, Math.PI, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = '#c27b52';
      mctx.beginPath();
      mctx.arc(384, 235, 86, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = '#1f2937';
      mctx.font = 'bold 42px sans-serif';
      mctx.fillText('The Inspiration', 64, 466);
    }
    const muralTex = track(new THREE.CanvasTexture(muralCanvas));
    muralTex.colorSpace = THREE.SRGBColorSpace;
    const muralImg = new Image();
    muralImg.crossOrigin = 'anonymous';
    muralImg.onload = () => {
      if (!mctx) return;
      mctx.clearRect(0, 0, muralCanvas.width, muralCanvas.height);
      mctx.drawImage(muralImg, 0, 0, muralCanvas.width, muralCanvas.height);
      muralTex.needsUpdate = true;
    };
    muralImg.src = '/assets/aistudio/IMG_20261222_221712_5873ae8f.jpg';

    const muralMat = track(makeStandard(0xffffff, 0.78, 0.02, { map: muralTex }));
    const muralPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(7.6, 4.7)), muralMat);
    muralPlane.position.set(0, 4.2, -d / 2 - 0.22);
    muralPlane.rotation.y = Math.PI; // Face North toward Open Concrete Parking Lot & Canteens!
    g.add(muralPlane);

    // Yellow corrugated porch canopy right below the mural (matches Photo 2 bottom edge & drone photo!)
    const northYellowCanopy = new THREE.Mesh(
      track(new THREE.BoxGeometry(w + 1.2, 0.26, 2.2)),
      track(makeStandard(0xfacc15, 0.55, 0.12)),
    );
    northYellowCanopy.position.set(0, 1.72, -d / 2 - 1.0);
    northYellowCanopy.rotation.x = -0.14;
    northYellowCanopy.castShadow = true;
    g.add(northYellowCanopy);

    registerLocation('building3', g);
  }

  // --- 5B. RUAMJAI BUILDING / อาคารสามพรานรวมใจ (Center of the single straight cheering-stand row along the west edge of pitch!) ---
  {
    const g = new THREE.Group();
    g.position.set(-16.0, 0, -11.6);

    const w = 3.8;
    const d = 5.2;
    addContactShadow(g, w + 2.4, d + 2.6);

    const matYellowRoof = track(makeStandard(0xfacc15, 0.52, 0.14));
    const matBlueEave = track(makeStandard(0x2563eb, 0.5, 0.18));
    const matOrangeStair = track(makeStandard(0xfb923c, 0.65, 0.08));

    // Ground floor raised pad & twin open archway pillars
    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.9, 0.28, d + 1.4)), matConcrete);
    plinth.position.y = 0.14;
    plinth.receiveShadow = true;
    g.add(plinth);

    // Lower walls with open center pass-through bay
    [-1.75, 1.75].forEach((pz) => {
      const pier = new THREE.Mesh(track(new THREE.BoxGeometry(w - 0.5, 2.2, 1.1)), matCreamWall);
      pier.position.set(0, 1.25, pz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      g.add(pier);
    });

    // Upper 2nd-story viewing stage deck (y = 2.35)
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.35, 0.32, d + 0.3)), matConcrete);
    deck.position.y = 2.4;
    deck.castShadow = true;
    g.add(deck);

    // Orange-cream symmetrical twin exterior staircases climbing to 2nd-level deck (matching Photos 2 & 3!)
    [-1, 1].forEach((dir) => {
      const stair = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.26, 2.6)), matOrangeStair);
      stair.position.set(w / 2 - 0.55, 1.35, dir * (d / 2 - 0.1));
      stair.rotation.x = dir * 0.68;
      stair.castShadow = true;
      g.add(stair);
      const stairWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.55, 2.5)), matCoralBand);
      stairWall.position.set(w / 2 + 0.02, 1.55, dir * (d / 2 - 0.1));
      stairWall.rotation.x = dir * 0.68;
      g.add(stairWall);
    });

    // Slender white steel columns supporting the iconic curved yellow roof
    [-w / 2 + 0.32, w / 2 - 0.32].forEach((px) => {
      [-d / 2 + 0.35, 0, d / 2 - 0.35].forEach((pz) => {
        const col = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.11, 0.13, 2.25, 6)),
          matSteelWhite,
        );
        col.position.set(px, 3.62, pz);
        col.castShadow = true;
        g.add(col);
      });
    });

    // White railing along the 2nd-story pitch-facing viewing balcony
    const balcRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.72, d - 0.3)), matSteelWhite);
    balcRail.position.set(w / 2 + 0.05, 2.9, 0);
    g.add(balcRail);

    // Signature curved YELLOW barrel roof with bright BLUE curved trim eaves!
    const archRoof = createBarrelRoof(d + 1.5, w + 1.4, 1.15, 0.26, matYellowRoof);
    archRoof.rotation.y = Math.PI / 2;
    archRoof.position.y = 4.55;
    g.add(archRoof);

    [-d / 2 - 0.65, d / 2 + 0.65].forEach((ez) => {
      const blueTrim = createBarrelRoof(0.28, w + 1.55, 1.22, 0.32, matBlueEave);
      blueTrim.rotation.y = Math.PI / 2;
      blueTrim.position.set(0, 4.55, ez);
      g.add(blueTrim);
    });

    // Crisp Thai signboard "อาคารสามพรานรวมใจ" facing the football field (+X)
    const rSignMat = track(
      makeStandard(0xffffff, 0.45, 0.08, { map: textures.ruamjaiSign }),
    );
    const rSign = new THREE.Mesh(track(new THREE.PlaneGeometry(3.4, 0.85)), rSignMat);
    rSign.rotation.y = Math.PI / 2;
    rSign.position.set(w / 2 + 0.78, 4.55, 0);
    g.add(rSign);

    addNightLight(-14.0, 4.2, -11.6, 0xffe4a8, 24, 16);
    registerLocation('ruamjai', g);
  }

  // --- 5C. FOUR COLORFUL STEPPED CHEERING STANDS WITH MINI CURVED ROOFS (matching Photo 3!) ---
  const createSteppedStand = (
    x: number,
    z: number,
    len: number,
    seatColorHex: number,
    riserColorHex: number,
    rotY = 0,
  ): THREE.Group => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;
    const tiers = 4;
    const stepD = 0.66;
    const stepH = 0.46;
    const totalD = tiers * stepD;
    const seatMat = track(makeLowPoly(seatColorHex, 0.56, 0.06));
    const riserMat = track(makeLowPoly(riserColorHex, 0.76, 0.04));

    addContactShadow(sg, totalD + 1.2, len + 1.2);

    // 4 stepped seating tiers rising from pitch side (+X) up toward back (-X)
    for (let t = 0; t < tiers; t++) {
      const h = (t + 1) * stepH;
      const tierX = totalD / 2 - (t + 0.5) * stepD;

      const block = new THREE.Mesh(
        track(new THREE.BoxGeometry(stepD, h, len)),
        t === 0 ? matConcrete : riserMat,
      );
      block.position.set(tierX, h / 2, 0);
      block.castShadow = true;
      block.receiveShadow = true;
      sg.add(block);

      const seatTop = new THREE.Mesh(
        track(new THREE.BoxGeometry(stepD + 0.05, 0.14, len + 0.06)),
        seatMat,
      );
      seatTop.position.set(tierX, h + 0.07, 0);
      seatTop.castShadow = true;
      seatTop.receiveShadow = true;
      sg.add(seatTop);
    }

    // Back safety railing & slender shade-roof posts along top tier (-X)
    const backH = tiers * stepH;
    const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.1, len)), matSteelWhite);
    topRail.position.set(-totalD / 2 + 0.12, backH + 0.72, 0);
    sg.add(topRail);

    [-len / 2 + 0.25, 0, len / 2 - 0.25].forEach((rz) => {
      const post = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.06, 0.06, 1.85, 6)),
        matSteelWhite,
      );
      post.position.set(-totalD / 2 + 0.16, backH + 0.92, rz);
      post.castShadow = true;
      sg.add(post);
    });

    // Cute mini curved shade canopy overhead matching Photo 3!
    const miniRoof = createBarrelRoof(len + 0.35, 1.65, 0.42, 0.12, seatMat);
    miniRoof.rotation.y = Math.PI / 2;
    miniRoof.position.set(-totalD / 2 + 0.55, backH + 1.8, 0);
    sg.add(miniRoof);

    // Angled side handrails flanking the steps
    [-len / 2 + 0.08, len / 2 - 0.08].forEach((sz) => {
      const rail = new THREE.Mesh(
        track(new THREE.BoxGeometry(totalD + 0.2, 0.08, 0.08)),
        matSteelWhite,
      );
      rail.position.set(0, backH * 0.5 + 0.62, sz);
      rail.rotation.z = -Math.atan2(backH - stepH, totalD - stepD);
      sg.add(rail);
    });

    return sg;
  };

  // ALL 4 stands stand in ONE straight vertical line beside อาคารสามพรานรวมใจ facing East (+X) onto the football field!
  // Pair 1: ฝั่งอาคาร 1 (North of อาคารสามพรานรวมใจ) — สีเหลือง (Yellow) & สีเขียว (Green)
  {
    const northStands = new THREE.Group();
    northStands.add(createSteppedStand(-16.0, -23.0, 4.4, 0xfacc15, 0xfef08a, 0)); // สีเหลือง
    northStands.add(createSteppedStand(-16.0, -17.6, 4.4, 0x22c55e, 0xbbf7d0, 0)); // สีเขียว
    registerLocation('stands-north', northStands);
  }

  // Pair 2: ฝั่งโดม (South of อาคารสามพรานรวมใจ) — สีฟ้า (Blue) & สีม่วง (Purple)
  {
    const southStands = new THREE.Group();
    southStands.add(createSteppedStand(-16.0, -5.6, 4.4, 0x0ea5e9, 0xbae6fd, 0)); // สีฟ้า — ติดข้างอาคารสามพรานรวมใจ
    southStands.add(createSteppedStand(-16.0, -0.2, 4.4, 0x9333ea, 0xe9d5ff, 0)); // สีม่วง — ฝั่งใกล้โดม (ห่างจากโดม)
    registerLocation('stands-south', southStands);
  }

  // --- 6. YELLOW-ROOFED BUILDINGS (Immediately left/West of Building 3!) ---
  {
    const g = new THREE.Group();
    g.position.set(-42.4, 0, 0.2);

    const addYellowWing = (x: number, z: number, w: number, d: number, h: number, rotY: number, ridgeX: boolean) => {
      const wg = new THREE.Group();
      wg.position.set(x, 0, z);
      wg.rotation.y = rotY;
      addContactShadow(wg, w + 2.2, d + 2.2);

      const b = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), matCreamWall);
      b.position.y = h / 2;
      b.castShadow = true;
      b.receiveShadow = true;
      wg.add(b);

      const r = createGableRoof(w + 1.1, 1.9, d + 1.1, matRoofYellow, ridgeX);
      r.position.y = h;
      wg.add(r);

      const count = Math.max(2, Math.floor((ridgeX ? w : d) / 2.6));
      for (let i = 0; i < count; i++) {
        const offset = ((i + 0.5) / count - 0.5) * (ridgeX ? w - 1.4 : d - 1.4);
        const win = new THREE.Mesh(
          track(new THREE.BoxGeometry(ridgeX ? 1.2 : 0.14, 1.1, ridgeX ? 0.14 : 1.2)),
          matWindowWarm,
        );
        if (ridgeX) win.position.set(offset, h * 0.55, d / 2 + 0.05);
        else win.position.set(w / 2 + 0.05, h * 0.55, offset);
        wg.add(win);
      }
      g.add(wg);
    };

    // Upper yellow building (relative to -40.8, 0.2)
    addYellowWing(2.2, -9.2, 5.6, 10.6, 3.6, CAMPUS_AXIS_TILT, false);
    // Middle horizontal yellow wing
    addYellowWing(-2.4, -2.0, 11.4, 4.8, 3.8, SOUTH_EDGE_TILT, true);
    // Lower yellow building
    addYellowWing(1.2, 12.6, 5.2, 10.4, 3.4, CAMPUS_AXIS_TILT, false);

    // Adjacent small grey-roof auxiliary sheds behind yellow wings (far west edge authenticity)
    const addSmallShed = (x: number, z: number, w: number, d: number, h: number) => {
      const s = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), matConcrete);
      s.position.set(x, h / 2, z);
      s.rotation.y = CAMPUS_AXIS_TILT;
      s.castShadow = true;
      s.receiveShadow = true;
      g.add(s);
      const sr = createGableRoof(w + 0.6, 1.2, d + 0.6, matRoofGrey, false);
      sr.position.set(x, h, z);
      sr.rotation.y = CAMPUS_AXIS_TILT;
      g.add(sr);
    };
    addSmallShed(-6.8, -9.5, 5.2, 9.2, 3.2);
    addSmallShed(-4.2, 4.2, 7.6, 5.8, 3.1);
    addSmallShed(-6.2, 14.5, 5.4, 8.8, 3.0);

    registerLocation('yellow-buildings', g);
  }

  // --- 7. MULTIPURPOSE DOME / โดมอเนกประสงค์ (With Thai Flagpole INSIDE! Separated from Building 2 by the South Internal Road!) ---
  {
    const g = new THREE.Group();
    g.position.set(-0.2, 0, 12.2);
    g.rotation.y = SOUTH_EDGE_TILT;

    const w = 36.8;
    const d = 13.6;
    const columnH = 4.6;
    const archH = 4.8;
    addContactShadow(g, w + 4, d + 4);

    // Painted multipurpose basketball/volleyball court floor inside the open-air dome
    const floorMat = track(
      makeStandard(0xffffff, 0.72, 0.04, { map: textures.domeCourt }),
    );
    const floor = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.34, d)), floorMat);
    floor.position.y = 0.17;
    floor.receiveShadow = true;
    g.add(floor);

    // Huge vibrant curved RED barrel-vault roof
    const domeRoof = createBarrelRoof(w + 1.4, d + 1.8, archH, 0.45, matRoofDome);
    domeRoof.position.y = columnH;
    g.add(domeRoof);

    // White steel support columns along North & South edges (open sides for breezy Thai school dome!)
    const colCount = 7;
    for (let i = 0; i < colCount; i++) {
      const cx = (i / (colCount - 1) - 0.5) * (w - 1.2);
      const colN = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.24, 0.28, columnH, 8)),
        matSteelWhite,
      );
      colN.position.set(cx, columnH / 2 + 0.2, -d / 2 + 0.55);
      colN.castShadow = true;
      g.add(colN);

      const colS = colN.clone();
      colS.position.z = d / 2 - 0.55;
      g.add(colS);

      // Transverse arch rib visible inside/underneath
      const rib = new THREE.Mesh(
        track(new THREE.TorusGeometry(d / 2 - 0.6, 0.16, 6, 16, Math.PI)),
        matSteelWhite,
      );
      rib.rotation.y = Math.PI / 2;
      rib.scale.set(1, archH / (d / 2), 1);
      rib.position.set(cx, columnH - 0.15, 0);
      g.add(rib);
    }

    // Horizontal white edge eaves beams
    const beamN = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.8, 0.42, 0.42)), matSteelWhite);
    beamN.position.set(0, columnH, -d / 2 + 0.55);
    g.add(beamN);
    const beamS = beamN.clone();
    beamS.position.z = d / 2 - 0.55;
    g.add(beamS);

    // Mounted Dome Signboard "โดม พระธรรมวชิรานุวัตร" directly beneath front North beam facing Football Field (Photo 1!)
    {
      const signW = 13.6;
      const signH = 2.15;
      const signY = 3.5;
      const signZ = -d / 2 + 0.16;
      const signBacking = new THREE.Mesh(
        track(new THREE.BoxGeometry(signW + 0.24, signH + 0.2, 0.22)),
        track(makeStandard(0xe6d39c, 0.65, 0.05)),
      );
      signBacking.position.set(0, signY, signZ + 0.08);
      signBacking.castShadow = true;
      g.add(signBacking);

      const dSignMat = track(
        makeStandard(0xffffff, 0.5, 0.04, { map: textures.domeSign }),
      );
      const signFront = new THREE.Mesh(track(new THREE.PlaneGeometry(signW, signH)), dSignMat);
      signFront.position.set(0, signY, signZ - 0.04);
      signFront.rotation.y = Math.PI; // Face North toward Football Field!
      g.add(signFront);

      // Steel hanger brackets bolting the sign securely up into the North eaves beam (never floating!)
      [-5.2, -1.8, 1.8, 5.2].forEach((bx) => {
        const hanger = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.14, 0.9, 0.18)),
          matDarkTrim,
        );
        hanger.position.set(bx, columnH - 0.15, signZ + 0.22);
        g.add(hanger);
      });
    }

    // Basketball hoops at West & East ends of the dome court
    [-w / 2 + 2.8, w / 2 - 2.8].forEach((hx, idx) => {
      const dir = idx === 0 ? 1 : -1;
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.3, 0.24)), matDarkTrim);
      post.position.set(hx, 1.8, 0);
      g.add(post);
      const board = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 1.1, 1.8)), matWhiteWall);
      board.position.set(hx + dir * 0.6, 3.2, 0);
      g.add(board);
      const rim = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.32, 0.05, 6, 12)),
        matCoralBand,
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(hx + dir * 0.98, 2.85, 0);
      g.add(rim);
    });

    // Thai Flagpole standing INSIDE the Multipurpose Dome beneath the central curved red vault!
    const poleGroup = new THREE.Group();
    poleGroup.position.set(0, 0.34, -2.0);
    const poleBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.68, 0.9, 0.5, 8)), matWhiteWall);
    poleBase.position.y = 0.25;
    poleGroup.add(poleBase);
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.12, 6.8, 8)), matSteelWhite);
    pole.position.y = 3.65;
    pole.castShadow = true;
    poleGroup.add(pole);

    const flagCanvas = document.createElement('canvas');
    flagCanvas.width = 128;
    flagCanvas.height = 80;
    const fctx = flagCanvas.getContext('2d')!;
    fctx.fillStyle = '#d92626';
    fctx.fillRect(0, 0, 128, 80);
    fctx.fillStyle = '#ffffff';
    fctx.fillRect(0, 13, 128, 54);
    fctx.fillStyle = '#1e3a8a';
    fctx.fillRect(0, 26, 128, 28);
    const flagTex = track(new THREE.CanvasTexture(flagCanvas));
    flagTex.colorSpace = THREE.SRGBColorSpace;
    const flagGeo = track(new THREE.PlaneGeometry(2.5, 1.55, 10, 2));
    flagGeo.translate(1.25, 0, 0);
    flagBasePos = new Float32Array(flagGeo.attributes.position.array);
    flagMesh = new THREE.Mesh(
      flagGeo,
      track(makeStandard(0xffffff, 0.8, 0.0, { map: flagTex, side: THREE.DoubleSide })),
    );
    flagMesh.position.set(0.05, 6.2, 0);
    poleGroup.add(flagMesh);
    g.add(poleGroup);

    // Overhead glowing LED dome fixtures (illuminate warmly at night!)
    [-10, 0, 10].forEach((lx) => {
      const fixture = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.25, 0.9)), matDomeLight);
      fixture.position.set(lx, columnH + archH - 1.0, 0);
      g.add(fixture);
    });
    addNightLight(-0.2, 7.6, 12.2, 0xffe4a8, 78, 36);

    registerLocation('dome', g);
  }

  // --- 8. BUILDING 2 (Long horizontal RED-roofed building separated from Dome by the South Internal Road!) ---
  {
    const g = new THREE.Group();
    g.position.set(-8.5, 0, 29.0);
    g.rotation.y = SOUTH_EDGE_TILT;

    const w = 55.2;
    const d = 7.4;
    const h = 7.4;
    addContactShadow(g, w + 4, d + 4);

    // Match Building 1 tone: White walls + pastel pink horizontal balcony bands (keeping roof & shape unchanged!)
    const matB2PinkTrim = track(makeStandard(0xe6a6ba, 0.72, 0.04));
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), matWhiteWall);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Dark slate-grey hipped roof matching Building 1 (อาคารเฉลิมพระเกียรติ ๖ รอบ พระชนมพรรษา)
    const roof = createHippedRoof(w + 1.8, 2.75, d + 1.9, 2.6, matRoofDarkMetal);
    roof.position.y = h;
    g.add(roof);

    // 3 horizontal pastel pink corridor bands facing both North & South (matching Building 1!)
    for (let f = 0; f < 3; f++) {
      const bandS = new THREE.Mesh(
        track(new THREE.BoxGeometry(w + 0.4, 0.56, 0.72)),
        matB2PinkTrim,
      );
      bandS.position.set(0, f * 2.3 + 2.0, d / 2 + 0.2);
      bandS.castShadow = true;
      g.add(bandS);

      const bandN = bandS.clone();
      bandN.position.z = -d / 2 - 0.2;
      g.add(bandN);

      for (let i = -10; i <= 10; i++) {
        const winS = new THREE.Mesh(track(new THREE.BoxGeometry(1.72, 1.18, 0.14)), matWindow);
        winS.position.set(i * 2.45, f * 2.3 + 1.15, d / 2 + 0.06);
        g.add(winS);
        const winN = winS.clone();
        winN.position.z = -d / 2 - 0.06;
        g.add(winN);
      }
    }

    // Subtle vertical white concrete pillars
    for (let i = -11; i <= 11; i += 2) {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, h, 0.68)), matWhiteWall);
      col.position.set(i * 2.45, h / 2, d / 2 + 0.22);
      g.add(col);
      const colB = col.clone();
      colB.position.z = -d / 2 - 0.22;
      g.add(colB);
    }

    // Central stairwell entrance pediment
    const entry = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, h + 0.4, 1.4)), matWhiteWall);
    entry.position.set(0, h / 2 + 0.2, d / 2 + 0.55);
    entry.castShadow = true;
    g.add(entry);

    addNightLight(-8.5, 6.2, 22.8, 0xffd27a, 32, 28);
    registerLocation('building2', g);
  }

  // --- 8b. SMALL STANDALONE SCHOOL RESTROOM / ห้องน้ำ (Moved to East rear behind Building 2 near Exit Gate!) ---
  {
    const g = new THREE.Group();
    // Derived from Building 2 (-8.5, 29.0, rotY = -0.045) at local (+15.8, +4.38) inside red circle of Photo 1
    g.position.set(7.08, 0, 34.09);
    g.rotation.y = SOUTH_EDGE_TILT;

    const rw = 6.2;
    const rd = 1.24;
    const rh = 2.48;
    addContactShadow(g, rw + 1.4, rd + 1.2);

    // Raised concrete plinth foundation separating it neatly from the ground
    const slab = new THREE.Mesh(
      track(new THREE.BoxGeometry(rw + 0.45, 0.18, rd + 0.28)),
      matConcrete,
    );
    slab.position.y = 0.09;
    slab.receiveShadow = true;
    g.add(slab);

    // Distinct small standalone cream-white restroom building block
    const body = new THREE.Mesh(
      track(new THREE.BoxGeometry(rw, rh, rd)),
      matWhiteWall,
    );
    body.position.y = rh / 2 + 0.16;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Corner concrete pilasters & pastel pink dado band matching Building 1 & Building 2
    const stripeMat = track(makeStandard(0xe6a6ba, 0.72, 0.04));
    const stripe = new THREE.Mesh(
      track(new THREE.BoxGeometry(rw + 0.06, 0.22, rd + 0.06)),
      stripeMat,
    );
    stripe.position.y = 1.08;
    g.add(stripe);
    [-rw / 2 + 0.12, 0, rw / 2 - 0.12].forEach((px) => {
      const pilaster = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.24, rh, rd + 0.1)),
        matWhiteWall,
      );
      pilaster.position.set(px, rh / 2 + 0.16, 0);
      g.add(pilaster);
    });

    // Dark-grey hipped roof with overhanging eaves (matching Building 1 & Building 2!)
    const rRoof = createHippedRoof(rw + 0.65, 0.78, rd + 0.56, 1.8, matRoofDarkMetal);
    rRoof.position.y = rh + 0.16;
    g.add(rRoof);

    // Two distinct school restroom doors (Male: soft blue / Female: soft pink) with canopy & handles
    const matDoorFrame = track(makeStandard(0x475569, 0.6, 0.2));
    const matDoorMale = track(makeStandard(0x3b82f6, 0.62, 0.08));
    const matDoorFemale = track(makeStandard(0xec4899, 0.62, 0.08));
    const matHandle = track(makeStandard(0xf59e0b, 0.32, 0.7));
    const matVent = track(makeStandard(0x334155, 0.7, 0.2));

    const addDoor = (dx: number, doorMat: THREE.MeshStandardMaterial) => {
      const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.96, 1.62, 0.08)), matDoorFrame);
      frame.position.set(dx, 0.99, rd / 2 + 0.03);
      g.add(frame);
      const leaf = new THREE.Mesh(track(new THREE.BoxGeometry(0.82, 1.48, 0.06)), doorMat);
      leaf.position.set(dx, 0.97, rd / 2 + 0.06);
      g.add(leaf);
      const knob = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 6, 6)), matHandle);
      knob.position.set(dx + 0.25, 0.93, rd / 2 + 0.1);
      g.add(knob);
    };
    addDoor(-1.42, matDoorMale);
    addDoor(1.42, matDoorFemale);

    // Upper horizontal louver ventilation windows (ช่องระบายอากาศ) along rear, front top, and both sides
    [-2.3, -0.58, 0.58, 2.3].forEach((vx) => {
      const ventRear = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.28, 0.06)), matVent);
      ventRear.position.set(vx, 2.24, rd / 2 + 0.03);
      g.add(ventRear);
      [-0.07, 0.0, 0.07].forEach((ly) => {
        const slat = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.03, 0.08)), matWhiteWall);
        slat.position.set(vx, 2.24 + ly, rd / 2 + 0.045);
        g.add(slat);
      });
    });
    [-1, 1].forEach((side) => {
      const sVent = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.28, 0.72)), matVent);
      sVent.position.set(side * (rw / 2 + 0.03), 2.22, 0);
      g.add(sVent);
    });

    // Continuous dark-metal awning lip shading the two doors
    const lip = new THREE.Mesh(track(new THREE.BoxGeometry(4.3, 0.08, 0.36)), matRoofDarkMetal);
    lip.position.set(0, 1.88, rd / 2 + 0.18);
    lip.rotation.x = 0.22;
    g.add(lip);

    // Small warm exterior lamp centered above doorway
    const rLamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 6, 6)), matLampBulb);
    rLamp.position.set(0, 2.1, rd / 2 + 0.13);
    g.add(rLamp);

    registerLocation('restroom', g);
  }

  // --- 8c. ENCLOSED LOW-POLY WATER STORAGE BUILDING / อาคารเก็บน้ำ (Moved to SW open corner beside Building 2, red circle of Photo 3!) ---
  {
    const g = new THREE.Group();
    // Placed in the open SW corner inside fences (West of Building 2 at -36.1, South of yellow wing at 18.0)
    g.position.set(-44.6, 0, 26.8);
    g.rotation.y = SOUTH_EDGE_TILT;

    const padW = 8.4;
    const padD = 6.2;
    addContactShadow(g, padW + 1.6, padD + 1.4);

    // Grounded concrete foundation slab & subtle stepped perimeter curb
    const pad = new THREE.Mesh(
      track(new THREE.BoxGeometry(padW, 0.22, padD)),
      matConcrete,
    );
    pad.position.y = 0.11;
    pad.receiveShadow = true;
    g.add(pad);

    // Real enclosed Low-Poly Water Storage Building (walls + hipped roof + doors + vents)
    const bw = 5.4;
    const bd = 4.4;
    const bh = 3.2;
    const bx = -1.05;

    const matWaterBlue = track(makeStandard(0x0284c7, 0.38, 0.14));
    const matPipeBlue = track(makeStandard(0x38bdf8, 0.4, 0.14));
    const matDoorSlate = track(makeStandard(0x334155, 0.56, 0.22));
    const matHandle = track(makeStandard(0xf59e0b, 0.32, 0.7));

    const bBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(bw, bh, bd)),
      matWhiteWall,
    );
    bBody.position.set(bx, bh / 2 + 0.22, 0);
    bBody.castShadow = true;
    bBody.receiveShadow = true;
    g.add(bBody);

    // Blue architectural dado band & corner pilasters matching school Low-Poly aesthetic
    const dado = new THREE.Mesh(
      track(new THREE.BoxGeometry(bw + 0.08, 0.72, bd + 0.08)),
      matWaterBlue,
    );
    dado.position.set(bx, 0.58, 0);
    g.add(dado);
    const upperBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(bw + 0.08, 0.2, bd + 0.08)),
      matPipeBlue,
    );
    upperBand.position.set(bx, bh + 0.08, 0);
    g.add(upperBand);

    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sz) => {
        const pil = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.32, bh, 0.32)),
          matWhiteWall,
        );
        pil.position.set(bx + sx * (bw / 2 - 0.08), bh / 2 + 0.22, sz * (bd / 2 - 0.08));
        g.add(pil);
      });
    });

    // Dark-grey hipped roof matching Building 1, Building 2 & Restroom + small sky-blue ridge vent cap
    const bRoof = createHippedRoof(bw + 0.85, 1.38, bd + 0.85, 1.6, matRoofDarkMetal);
    bRoof.position.set(bx, bh + 0.22, 0);
    g.add(bRoof);
    const ridgeCap = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.2, 0.24, 0.52)),
      matWaterBlue,
    );
    ridgeCap.position.set(bx, bh + 1.56, 0);
    g.add(ridgeCap);

    // Double slate-blue utility doors facing South (+Z) toward the viewer & street with rain awning
    const doorFrame = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.72, 2.02, 0.1)),
      track(makeStandard(0x475569, 0.6, 0.2)),
    );
    doorFrame.position.set(bx, 1.23, bd / 2 + 0.02);
    g.add(doorFrame);
    [-0.4, 0.4].forEach((dx) => {
      const leaf = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.74, 1.88, 0.08)),
        matDoorSlate,
      );
      leaf.position.set(bx + dx, 1.21, bd / 2 + 0.06);
      g.add(leaf);
      const knob = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.055, 6, 6)),
        matHandle,
      );
      knob.position.set(bx + dx * 0.25, 1.18, bd / 2 + 0.11);
      g.add(knob);
    });
    const doorCanopy = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.3, 0.1, 0.65)),
      matWaterBlue,
    );
    doorCanopy.position.set(bx, 2.34, bd / 2 + 0.28);
    doorCanopy.rotation.x = 0.22;
    doorCanopy.castShadow = true;
    g.add(doorCanopy);

    // Upper louver ventilation windows on North, South, and West walls
    [-1.45, 1.45].forEach((ox) => {
      [-1, 1].forEach((side) => {
        const vent = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.05, 0.42, 0.08)),
          matDoorSlate,
        );
        vent.position.set(bx + ox, 2.66, side * (bd / 2 + 0.02));
        g.add(vent);
        [-0.1, 0.0, 0.1].forEach((ly) => {
          const slat = new THREE.Mesh(
            track(new THREE.BoxGeometry(1.08, 0.035, 0.1)),
            matWhiteWall,
          );
          slat.position.set(bx + ox, 2.66 + ly, side * (bd / 2 + 0.04));
          g.add(slat);
        });
      });
    });
    [-1.0, 1.0].forEach((oz) => {
      const wVent = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.08, 0.42, 1.15)),
        matDoorSlate,
      );
      wVent.position.set(bx - bw / 2 - 0.02, 2.66, oz);
      g.add(wVent);
    });

    // Side solid concrete tank plinth attached flush to the East wall with 2 blue water tanks + pipes entering wall
    const plinthX = bx + bw / 2 + 1.08;
    const plinth = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.05, 0.34, 3.85)),
      track(makeStandard(0xcfd4dc, 0.85, 0.02)),
    );
    plinth.position.set(plinthX, 0.39, 0);
    plinth.receiveShadow = true;
    g.add(plinth);

    [-0.95, 0.95].forEach((tz) => {
      const tank = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.72, 0.72, 2.02, 16)),
        matWaterBlue,
      );
      tank.position.set(plinthX, 0.56 + 1.01, tz);
      tank.castShadow = true;
      tank.receiveShadow = true;
      g.add(tank);

      [0.48, 1.02, 1.56].forEach((ry) => {
        const rib = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.75, 0.75, 0.07, 16)),
          matPipeBlue,
        );
        rib.position.set(plinthX, 0.56 + ry, tz);
        g.add(rib);
      });

      const dome = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.72, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2)),
        matWaterBlue,
      );
      dome.scale.y = 0.32;
      dome.position.set(plinthX, 0.56 + 2.02, tz);
      g.add(dome);

      const lid = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12)),
        track(makeStandard(0x0369a1, 0.4, 0.2)),
      );
      lid.position.set(plinthX, 0.56 + 2.26, tz);
      g.add(lid);

      // Horizontal PVC pipe entering straight into the solid water building wall
      const pPipe = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.075, 0.075, 0.65, 8)),
        matPipeBlue,
      );
      pPipe.rotation.z = Math.PI / 2;
      pPipe.position.set(plinthX - 0.85, 1.15, tz);
      g.add(pPipe);
    });

    // Neat low bushes framing the South corners of the water building pad
    [-3.45, 3.25].forEach((sx) => {
      const bush = new THREE.Mesh(
        track(new THREE.IcosahedronGeometry(0.55, 0)),
        track(makeLowPoly(0x4ba646, 0.9, 0.0)),
      );
      bush.scale.set(1.05, 0.72, 0.85);
      bush.position.set(sx, 0.48, padD / 2 - 0.55);
      bush.castShadow = true;
      g.add(bush);
    });

    // Subtle exterior night sconce above utility doors
    const wLamp = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.11, 6, 6)),
      matLampBulb,
    );
    wLamp.position.set(bx, 2.52, bd / 2 + 0.14);
    g.add(wLamp);
    addNightLight(-45.6, 4.2, 29.8, 0xffe4a8, 22, 14);

    registerLocation('water-tower', g);
  }

  // --- 9. ENTRANCE GATE / ประตูทางเข้า (Upper Right on East Public Road aligned squarely with North Concrete Entrance Road — exact match to Photo 1!) ---
  {
    const g = new THREE.Group();
    g.position.set(28.4, 0, -29.2);
    g.rotation.y = Math.PI / 2 + eastRoadAngle; // Local +Z faces East onto public road; +X = Right (Building 1 side), -X = Left (Discipline Office side)

    // Concrete driveway leading straight from East road into school
    const driveway = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.8, 0.14, 16.0)),
      track(makeStandard(0xc9c3b8, 0.88, 0.02)),
    );
    driveway.position.set(0, 0.07, -6.5);
    driveway.receiveShadow = true;
    g.add(driveway);

    // Tall white tubular steel truss arch frame spanning the driveway (exact match to Photo 1!)
    const archH = 5.2;
    [-4.6, -4.0, 4.0, 4.6].forEach((px) => {
      const post = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.11, 0.13, archH, 8)),
        matWhiteWall,
      );
      post.position.set(px, archH / 2, 0.4);
      post.castShadow = true;
      g.add(post);
      // Decorative gold finial ball cap
      const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 8, 6)), matGold);
      finial.position.set(px, archH + 0.18, 0.4);
      g.add(finial);
    });
    // Horizontal white truss cross-bars on left & right wings and overhead
    [3.85, 4.4, 4.95].forEach((hy) => {
      const bar = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 0.12, 0.12)), matWhiteWall);
      bar.position.set(0, hy, 0.4);
      g.add(bar);
    });
    // Short concrete lower fence piers flanking iron gates
    [-4.8, 4.8].forEach((px) => {
      const pier = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 2.4, 0.95)), matTerracottaBand);
      pier.position.set(px, 1.2, 0.4);
      pier.castShadow = true;
      g.add(pier);
      const lamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 8, 6)), matLampBulb);
      lamp.position.set(px, 2.65, 0.4);
      g.add(lamp);
    });

    // Royal BLUE signboard with GOLD Thai letters "โรงเรียนสามพรานวิทยา"
    const signFrame = new THREE.Mesh(
      track(new THREE.BoxGeometry(7.6, 1.78, 0.28)),
      track(makeStandard(0x1e4d8c, 0.42, 0.12)),
    );
    signFrame.position.set(0, 4.42, 0.46);
    signFrame.castShadow = true;
    g.add(signFrame);

    const signMat = track(
      makeStandard(0xffffff, 0.42, 0.1, { map: textures.entranceSign }),
    );
    const signFront = new THREE.Mesh(track(new THREE.PlaneGeometry(7.45, 1.65)), signMat);
    signFront.position.set(0, 4.42, 0.62);
    g.add(signFront);
    const signBack = signFront.clone();
    signBack.rotation.y = Math.PI;
    signBack.position.z = 0.30;
    g.add(signBack);

    // Dark wrought-iron fence gate rails (ประตูรั้วเหล็ก)
    const ironMat = track(makeStandard(0x3a2d28, 0.55, 0.6));
    const fenceRailTop = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.09, 0.09)), ironMat);
    fenceRailTop.position.set(3.2, 1.85, 0.4);
    g.add(fenceRailTop);
    const fenceRailBot = fenceRailTop.clone();
    fenceRailBot.position.y = 0.35;
    g.add(fenceRailBot);
    for (let i = 0; i < 10; i++) {
      const bar = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 1.55, 0.06)), ironMat);
      bar.position.set(1.75 + i * 0.32, 1.1, 0.4);
      g.add(bar);
    }

    // Striped open boom barrier gate
    const bar = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.6, 0.14, 0.14)),
      track(makeStandard(0xfbbf24, 0.4, 0.25)),
    );
    bar.position.set(-1.3, 1.68, 0.1);
    bar.rotation.z = 0.28;
    g.add(bar);

    // Left-side (-X) Security guard booth with RED awning canopy (Photo 1 left — tucked cleanly along East fence pier!)
    const booth = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 2.35, 2.0)), matWhiteWall);
    booth.position.set(-5.0, 1.18, -0.35);
    booth.castShadow = true;
    g.add(booth);
    const boothAwning = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.7, 0.2, 2.8)),
      matCoralBand,
    );
    boothAwning.position.set(-4.65, 2.42, -0.35);
    boothAwning.rotation.z = -0.18;
    boothAwning.castShadow = true;
    g.add(boothAwning);
    const boothWin = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.9, 0.12)), matWindowWarm);
    boothWin.position.set(-5.0, 1.55, 0.68);
    g.add(boothWin);

    // Right-side (+X) White & Pastel Pink Building Wing edge matching Photo 1 right!
    const matPink = track(makeStandard(0xe6a6ba, 0.72, 0.04));
    const wing = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 6.2, 8.6)), matWhiteWall);
    wing.position.set(6.0, 3.1, -3.8);
    wing.castShadow = true;
    g.add(wing);
    [2.2, 4.4, 6.0].forEach((py) => {
      const pBand = new THREE.Mesh(track(new THREE.BoxGeometry(3.55, 0.45, 8.8)), matPink);
      pBand.position.set(6.0, py, -3.8);
      g.add(pBand);
    });

    // Right-side (+X) Curved WHITE walkway canopy roof (หลังคาทางเดินโค้งสีขาว — Photo 1 foreground right!)
    const whiteCanopy = createBarrelRoof(4.2, 2.6, 0.75, 0.14, matWhiteWall);
    whiteCanopy.rotation.y = Math.PI / 2;
    whiteCanopy.position.set(4.5, 2.35, -0.8);
    g.add(whiteCanopy);

    // Row of Thai National Flags & Royal Yellow Flags along the right fence/garden!
    const miniThaiMat = track(makeStandard(0x1d4ed8, 0.7, 0.0));
    const miniThaiRed = track(makeStandard(0xdc2626, 0.7, 0.0));
    const miniYellowMat = track(makeStandard(0xfacc15, 0.68, 0.02));
    [0.1, -1.5, -3.1, -4.7].forEach((fz, idx) => {
      const fPole = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6)),
        matWhiteWall,
      );
      fPole.position.set(3.55, 1.3, fz);
      g.add(fPole);
      if (idx % 2 === 0) {
        // Thai flag accent
        const tfTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.22, 0.75)), miniThaiRed);
        tfTop.position.set(3.55, 2.45, fz - 0.36);
        const tfMid = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.18, 0.75)), miniThaiMat);
        tfMid.position.set(3.55, 2.26, fz - 0.36);
        const tfBot = tfTop.clone();
        tfBot.position.y = 2.08;
        g.add(tfTop, tfMid, tfBot);
      } else {
        // Royal yellow flag
        const yf = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.56, 0.75)), miniYellowMat);
        yf.position.set(3.55, 2.28, fz - 0.36);
        g.add(yf);
      }
    });

    // Neat green hedge planters flanking the concrete entrance road
    [-2.5, -5.8].forEach((hz) => {
      const hedge = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.9, 0.65, 2.4)),
        track(makeLowPoly(0x3f9142, 0.9, 0.0)),
      );
      hedge.position.set(3.75, 0.32, hz);
      g.add(hedge);
    });

    // --- STANDING GOLDEN BUDDHA STATUE / พระพุทธรูปปางยืนสีทอง (Left side of Entrance Gate — exact match to Photo 3!) ---
    {
      const shrine = new THREE.Group();
      shrine.position.set(-8.6, 0, -1.35); // Left of gate arch inside East fence, facing East (+Z) onto public road!

      const matShrineRed = track(makeStandard(0xa83232, 0.62, 0.08));
      const matBuddhaGold = track(makeStandard(0xf2bd30, 0.3, 0.72));

      // Tiered red-and-gold masonry pedestal base (ฐานรองพระพุทธรูป)
      const base1 = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 0.55, 2.3)), matShrineRed);
      base1.position.y = 0.28;
      base1.castShadow = true;
      base1.receiveShadow = true;
      shrine.add(base1);

      const rim1 = new THREE.Mesh(track(new THREE.BoxGeometry(2.68, 0.16, 2.48)), matBuddhaGold);
      rim1.position.y = 0.62;
      shrine.add(rim1);

      const base2 = new THREE.Mesh(track(new THREE.BoxGeometry(1.85, 0.72, 1.7)), matShrineRed);
      base2.position.y = 1.04;
      base2.castShadow = true;
      shrine.add(base2);

      const rim2 = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 0.18, 1.85)), matBuddhaGold);
      rim2.position.y = 1.48;
      shrine.add(rim2);

      // Decorative golden corner spire posts on lower pedestal rim
      [[-1.08, -0.98], [1.08, -0.98], [-1.08, 0.98], [1.08, 0.98]].forEach(([ox, oz]) => {
        const post = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.45, 6)), matBuddhaGold);
        post.position.set(ox, 0.92, oz);
        shrine.add(post);
      });

      // Lotus plinth directly under the Buddha's feet
      const lotus = new THREE.Mesh(track(new THREE.CylinderGeometry(0.56, 0.72, 0.28, 10)), matBuddhaGold);
      lotus.position.y = 1.7;
      shrine.add(lotus);

      // Tall graceful Standing Golden Buddha statue (พระพุทธรูปปางยืนสีทอง)
      const robe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.44, 1.95, 10)), matBuddhaGold);
      robe.position.y = 2.8;
      robe.castShadow = true;
      shrine.add(robe);

      const chest = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.62, 0.38)), matBuddhaGold);
      chest.position.y = 3.5;
      chest.castShadow = true;
      shrine.add(chest);

      const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.27, 10, 8)), matBuddhaGold);
      head.position.y = 4.06;
      head.castShadow = true;
      shrine.add(head);

      const ushnisha = new THREE.Mesh(track(new THREE.ConeGeometry(0.13, 0.42, 8)), matBuddhaGold);
      ushnisha.position.y = 4.44;
      shrine.add(ushnisha);

      // Neat green hedge planter directly in front along sidewalk outside the iron fence (Photo 3!)
      const frontHedge = new THREE.Mesh(
        track(new THREE.BoxGeometry(4.2, 0.72, 1.05)),
        track(makeLowPoly(0x3f9142, 0.9, 0.0)),
      );
      frontHedge.position.set(0.2, 0.36, 2.25);
      frontHedge.castShadow = true;
      shrine.add(frontHedge);

      // Lush green shade trees framing the Buddha statue right beside it
      [[-2.5, -0.5, 0.95], [0.4, -2.0, 0.85]].forEach(([tx, tz, ts]) => {
        const tr = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.25, 1.9 * ts, 6)), track(makeLowPoly(0x6e472f, 0.92, 0.0)));
        tr.position.set(tx, 0.95 * ts, tz);
        tr.castShadow = true;
        shrine.add(tr);
        const cn = new THREE.Mesh(track(new THREE.IcosahedronGeometry(1.45 * ts, 1)), track(makeLowPoly(0x47a846, 0.88, 0.0)));
        cn.position.set(tx, 2.65 * ts, tz);
        cn.castShadow = true;
        shrine.add(cn);
      });

      g.add(shrine);
      addNightLight(26.6, 5.0, -20.8, 0xffe099, 26, 16);
    }

    addNightLight(28.4, 5.4, -29.2, 0xffd584, 42, 24);
    registerLocation('gate-in', g);
  }

  // --- 10. EXIT GATE / ประตูทางออก (Aligned squarely with South Concrete Road at z = 23.35!) ---
  {
    const g = new THREE.Group();
    g.position.set(eastRoadCenterX(23.35) - 4.8, 0, 23.35);
    g.rotation.y = Math.PI / 2 + eastRoadAngle;

    [-3.4, 3.4].forEach((px) => {
      const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(1.05, 3.8, 1.05)), matWhiteWall);
      pillar.position.set(px, 1.9, 0);
      pillar.castShadow = true;
      g.add(pillar);
      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.36, 1.3)), matTerracottaBand);
      cap.position.set(px, 3.9, 0);
      g.add(cap);
      const lamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.3, 8, 6)), matLampBulb);
      lamp.position.set(px, 4.4, 0);
      g.add(lamp);
    });

    const arch = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 1.35, 0.85)), matTerracottaBand);
    arch.position.set(0, 4.15, 0);
    arch.castShadow = true;
    g.add(arch);

    const exitSignMat = track(
      makeStandard(0xffffff, 0.45, 0.1, { map: textures.exitSign }),
    );
    const signF = new THREE.Mesh(track(new THREE.PlaneGeometry(5.6, 1.35)), exitSignMat);
    signF.position.set(0, 4.18, 0.45);
    g.add(signF);
    const signB = signF.clone();
    signB.rotation.y = Math.PI;
    signB.position.z = -0.45;
    g.add(signB);

    const barrier = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.8, 0.16, 0.16)),
      track(makeStandard(0xf97316, 0.45, 0.2)),
    );
    barrier.position.set(-0.6, 1.5, 0);
    barrier.rotation.z = -0.18;
    g.add(barrier);

    addNightLight(eastRoadCenterX(23.35) - 4.8, 4.8, 23.35, 0xffd584, 34, 20);
    registerLocation('gate-out', g);
  }

  // --- SURROUNDING NEIGHBORHOOD HOUSES (East side across the public road, matching photo!) ---
  const housePalette = [0xb45309, 0xc2410c, 0x3b82f6, 0x64748b, 0x9a3412, 0x0f766e, 0x854d0e];
  const neighborSpecs: [number, number, number, number, number, number][] = [
    // [offsetFromRoad, z, width, depth, height, colorIdx]
    [16.5, -35, 8.2, 6.2, 4.4, 3],
    [18.2, -25, 7.2, 7.0, 3.6, 2],
    [17.0, -14, 8.4, 8.6, 4.8, 0],
    [18.0, -4, 6.8, 6.4, 3.4, 4],
    [16.6, 5, 7.6, 7.2, 4.2, 1],
    [17.8, 15, 7.8, 7.4, 3.8, 5],
    [16.5, 25, 8.6, 6.8, 4.0, 6],
    [29.0, -28, 7.0, 6.5, 3.5, 1],
    [28.5, -10, 7.6, 7.2, 4.0, 0],
    [29.2, 10, 8.0, 6.4, 3.6, 2],
    [28.0, 22, 6.8, 7.0, 4.2, 3],
  ];
  neighborSpecs.forEach(([offsetX, z, w, d, h, cIdx]) => {
    const isCreatorsHouse = cIdx === 6 && z === 25;
    const hg = new THREE.Group();
    hg.position.set(eastRoadCenterX(z) + offsetX, 0, z);
    hg.rotation.y = isCreatorsHouse ? 0 : (Math.random() - 0.5) * 0.08 + eastRoadAngle;
    const hBody = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), matCreamWall);
    hBody.position.y = h / 2;
    hBody.castShadow = !isSoftwareGl;
    hBody.receiveShadow = true;
    hg.add(hBody);

    const hRoof = createHippedRoof(
      w + 1.0,
      1.8,
      d + 1.0,
      1.1,
      track(makeLowPoly(housePalette[cIdx % housePalette.length], 0.72, 0.05)),
    );
    hRoof.position.y = h;
    hg.add(hRoof);

    const hw = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 1.0, 0.14)), matWindowWarm);
    hw.position.set(isCreatorsHouse ? -2.2 : 0, h * 0.55, d / 2 + 0.05);
    hg.add(hw);

    if (isCreatorsHouse) {
      // Cozy wooden front door, porch canopy & side window facing the creators patio
      const door = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.3, 2.2, 0.14)),
        track(makeLowPoly(0x6e472f, 0.85, 0.02)),
      );
      door.position.set(0, 1.1, d / 2 + 0.05);
      hg.add(door);
      const canopy = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.2, 0.14, 0.9)),
        track(makeLowPoly(0x854d0e, 0.72, 0.04)),
      );
      canopy.position.set(0, 2.38, d / 2 + 0.4);
      canopy.rotation.x = 0.18;
      hg.add(canopy);
      const hw2 = hw.clone();
      hw2.position.set(2.2, h * 0.55, d / 2 + 0.05);
      hg.add(hw2);
    }
    scene.add(hg);
  });

  // --- CREATORS DIORAMA / ผู้จัดทำ (Girl & Boy students standing in front of the brown-roofed house!) ---
  {
    const g = new THREE.Group();
    const cx = eastRoadCenterX(25) + 16.5;
    g.position.set(cx, 0, 30.8);

    addContactShadow(g, 7.2, 4.8);

    // Neat paved front garden patio
    const patio = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.6, 0.16, 4.0)),
      track(makeStandard(0xe6dfd3, 0.88, 0.0)),
    );
    patio.position.y = 0.08;
    patio.receiveShadow = true;
    g.add(patio);

    const matSkin = track(makeLowPoly(0xffd7ba, 0.78, 0.0));
    const matHair = track(makeLowPoly(0x1f1b24, 0.82, 0.0));
    const matUniformWhite = track(makeLowPoly(0xf8fafc, 0.76, 0.0));
    const matNavy = track(makeLowPoly(0x1e3a8a, 0.74, 0.04));
    const matBlackShort = track(makeLowPoly(0x1f2937, 0.78, 0.04));
    const matShoe = track(makeLowPoly(0x111827, 0.65, 0.1));
    const matBowPink = track(makeLowPoly(0xec4899, 0.68, 0.04));
    const matBlush = track(makeLowPoly(0xfda4af, 0.82, 0.0));
    const matBelt = track(makeLowPoly(0x92400e, 0.75, 0.05));
    const matGold = track(makeStandard(0xf59e0b, 0.35, 0.65));

    const addFace = (parent: THREE.Group, headY: number) => {
      [-0.14, 0.14].forEach((ex) => {
        const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 6, 6)), matShoe);
        eye.position.set(ex, headY + 0.04, 0.41);
        parent.add(eye);
      });
      [-0.24, 0.24].forEach((bx) => {
        const blush = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 6, 6)), matBlush);
        blush.scale.set(1.2, 0.65, 0.4);
        blush.position.set(bx, headY - 0.08, 0.39);
        parent.add(blush);
      });
      const smile = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.035, 0.04)), matBowPink);
      smile.position.set(0, headY - 0.13, 0.42);
      parent.add(smile);
    };

    const addStudentLegs = (parent: THREE.Group) => {
      [-0.16, 0.16].forEach((lx) => {
        const shoe = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.14, 0.34)), matShoe);
        shoe.position.set(lx, 0.23, 0.05);
        shoe.castShadow = true;
        parent.add(shoe);
        const sock = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.095, 0.18, 8)), matUniformWhite);
        sock.position.set(lx, 0.39, 0);
        parent.add(sock);
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.09, 0.38, 8)), matSkin);
        leg.position.set(lx, 0.66, 0);
        leg.castShadow = true;
        parent.add(leg);
      });
    };

    // --- Girl Student: น.ส.กวินตรา ปองตี เลขที่ 14 ม.6/4 ---
    const girl = new THREE.Group();
    girl.position.set(-1.95, 0, -0.55);
    addStudentLegs(girl);
    // Navy pleated skirt
    const skirt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.52, 0.62, 12)), matNavy);
    skirt.position.y = 1.06;
    skirt.castShadow = true;
    girl.add(skirt);
    // Crisp white student blouse
    const gTorso = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.72, 0.44)), matUniformWhite);
    gTorso.position.y = 1.66;
    gTorso.castShadow = true;
    girl.add(gTorso);
    // Navy school ribbon bow
    const ribbon = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.14, 0.08)), matNavy);
    ribbon.position.set(0, 1.88, 0.24);
    girl.add(ribbon);
    // Arms (left arm gently waving upward!)
    const gArmR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.085, 0.58, 8)), matSkin);
    gArmR.position.set(0.46, 1.6, 0);
    gArmR.rotation.z = 0.22;
    girl.add(gArmR);
    const gArmL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.085, 0.58, 8)), matSkin);
    gArmL.position.set(-0.5, 1.98, 0.08);
    gArmL.rotation.z = 2.4;
    girl.add(gArmL);
    // Head + long black hair + cute pink bow
    const gHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.44, 12, 10)), matSkin);
    gHead.position.y = 2.42;
    gHead.castShadow = true;
    girl.add(gHead);
    const gHairTop = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.47, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      matHair,
    );
    gHairTop.position.set(0, 2.45, -0.02);
    girl.add(gHairTop);
    const gHairBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.78, 0.34)), matHair);
    gHairBack.position.set(0, 2.18, -0.24);
    gHairBack.castShadow = true;
    girl.add(gHairBack);
    const hairBow = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.14, 0.14)), matBowPink);
    hairBow.position.set(0.24, 2.8, 0.1);
    hairBow.rotation.z = -0.35;
    girl.add(hairBow);
    addFace(girl, 2.42);
    g.add(girl);

    // --- Boy Student: นายคมกริช ใจกล้า เลขที่ 6 ม.6/4 ---
    const boy = new THREE.Group();
    boy.position.set(1.95, 0, -0.55);
    addStudentLegs(boy);
    // Thai high school black student shorts + belt & gold buckle
    const shorts = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.52, 0.46)), matBlackShort);
    shorts.position.y = 1.04;
    shorts.castShadow = true;
    boy.add(shorts);
    const belt = new THREE.Mesh(track(new THREE.BoxGeometry(0.71, 0.1, 0.49)), matBelt);
    belt.position.y = 1.29;
    boy.add(belt);
    const buckle = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.11, 0.06)), matGold);
    buckle.position.set(0, 1.29, 0.26);
    boy.add(buckle);
    // Crisp white student shirt
    const bTorso = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.78, 0.48)), matUniformWhite);
    bTorso.position.y = 1.68;
    bTorso.castShadow = true;
    boy.add(bTorso);
    const collar = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.08, 0.08)), matNavy);
    collar.position.set(0.2, 1.78, 0.25);
    boy.add(collar);
    // Arms (right arm waving happily!)
    const bArmL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.09, 0.6, 8)), matSkin);
    bArmL.position.set(-0.48, 1.62, 0);
    bArmL.rotation.z = -0.22;
    boy.add(bArmL);
    const bArmR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.09, 0.6, 8)), matSkin);
    bArmR.position.set(0.52, 2.0, 0.08);
    bArmR.rotation.z = -2.4;
    boy.add(bArmR);
    // Head + neat short dark hair
    const bHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.45, 12, 10)), matSkin);
    bHead.position.y = 2.46;
    bHead.castShadow = true;
    boy.add(bHead);
    const bHair = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.48, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      matHair,
    );
    bHair.position.set(0, 2.5, -0.04);
    boy.add(bHair);
    const bHairBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.34, 0.24)), matHair);
    bHairBack.position.set(0, 2.38, -0.28);
    boy.add(bHairBack);
    addFace(boy, 2.46);
    g.add(boy);

    // Standing Easel Signboard displaying BOTH names clearly right in front between the students!
    const postMat = track(makeStandard(0x475569, 0.5, 0.4));
    [-1.45, 1.45].forEach((px) => {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 1.55, 0.12)), postMat);
      leg.position.set(px, 0.85, 0.92);
      leg.castShadow = true;
      g.add(leg);
    });
    const signBack = new THREE.Mesh(track(new THREE.BoxGeometry(3.65, 1.58, 0.14)), postMat);
    signBack.position.set(0, 1.05, 0.92);
    signBack.castShadow = true;
    g.add(signBack);
    const signMat = track(
      makeStandard(0xffffff, 0.45, 0.05, { map: textures.creatorsSign }),
    );
    const signF = new THREE.Mesh(track(new THREE.PlaneGeometry(3.52, 1.5)), signMat);
    signF.position.set(0, 1.05, 1.0);
    g.add(signF);
    const signB = signF.clone();
    signB.rotation.y = Math.PI;
    signB.position.z = 0.84;
    g.add(signB);

    // Cute flanking flower pots on patio corners + gentle night light
    [-2.85, 2.85].forEach((fx) => {
      const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.2, 0.34, 8)), track(makeLowPoly(0xc2410c, 0.82, 0.0)));
      pot.position.set(fx, 0.32, 1.45);
      g.add(pot);
      const plant = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.32, 0)), track(makeLowPoly(0x47a846, 0.9, 0.0)));
      plant.position.set(fx, 0.65, 1.45);
      plant.castShadow = true;
      g.add(plant);
    });
    addNightLight(cx, 3.8, 32.0, 0xffe6a8, 22, 14);

    registerLocation('creators', g);
  }

  // --- INSTANCED LOW-POLY TREES (Campus & Surrounding Greenery!) ---
  const treeCoords: [number, number, number][] = []; // [x, z, scale]
  // Row of lush shade trees lining outer edge of south perimeter wall behind Building 2 (leave gap right in front of restroom!)
  for (let x = -34; x <= 16; x += 5.0) {
    if (Math.abs(x - 6) < 2.8) continue;
    treeCoords.push([x, 35.4 + (x + 10) * 0.04, 0.92 + (x % 3) * 0.06]);
  }
  // Framing outer East public sidewalk (keeps East Concrete Road completely clear!)
  for (let z = -22; z <= 18; z += 6.5) {
    treeCoords.push([eastRoadCenterX(z) + 5.6, z, 0.96]);
  }
  // Subtle trees flanking outer edges & lush shade trees right beside Discipline Office & seating pavilions!
  treeCoords.push([-18.2, 4.4, 0.92]);
  treeCoords.push([12.2, -24.2, 0.96]);
  treeCoords.push([4.8, -24.1, 1.0]);
  treeCoords.push([-3.2, -24.2, 1.02]);
  treeCoords.push([-10.8, -24.3, 0.95]);
  treeCoords.push([-50.5, -24.5, 1.1]);
  treeCoords.push([-50.5, -34.5, 1.08]);
  treeCoords.push([-49.5, -17.2, 0.98]);
  // Trees flanking Dome east side & far west of Building 3
  treeCoords.push([19.8, 10.6, 0.88]);
  treeCoords.push([19.8, 16.5, 0.88]);
  // Gorgeous red-orange Flame Trees (ต้นหางนกยูง) matching Photo 2 foreground!
  const addFlameTree = (fx: number, fz: number, scale = 1.0) => {
    const fg = new THREE.Group();
    fg.position.set(fx, 0, fz);
    fg.scale.setScalar(scale);
    const tr = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.22, 0.36, 2.4, 6)),
      track(makeLowPoly(0x6e472f, 0.92, 0.0)),
    );
    tr.position.y = 1.2;
    tr.castShadow = !isSoftwareGl;
    fg.add(tr);
    const leafC = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(1.9, 1)),
      track(makeLowPoly(0x3f9142, 0.88, 0.0)),
    );
    leafC.position.y = 3.0;
    leafC.scale.set(1.18, 0.72, 1.1);
    fg.add(leafC);
    [
      [-0.8, 3.3, 0.5, 0.95],
      [0.85, 3.4, -0.35, 0.85],
      [0.15, 3.6, 0.65, 0.78],
    ].forEach(([bx, by, bz, br]) => {
      const bloom = new THREE.Mesh(
        track(new THREE.IcosahedronGeometry(br, 0)),
        track(makeLowPoly(0xf94c10, 0.82, 0.02)),
      );
      bloom.position.set(bx, by, bz);
      fg.add(bloom);
    });
    scene.add(fg);
  };
  addFlameTree(18.8, 4.2, 1.08);
  addFlameTree(12.2, 4.2, 0.9);
  addFlameTree(-18.2, 4.2, 0.92);

  // --- SEATING PAVILIONS / ซุ้มนั่งเล่น (Between Discipline Office & Football Field north edge — circled area!) ---
  const addSeatingPavilion = (px: number, pz: number, rotY = SOUTH_EDGE_TILT * 0.6) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    pg.rotation.y = rotY;
    const pw = 3.4;
    const pd = 2.8;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(pw, 0.24, pd)), matConcrete);
    base.position.y = 0.12;
    base.receiveShadow = true;
    pg.add(base);
    [[-pw / 2 + 0.3, -pd / 2 + 0.3], [pw / 2 - 0.3, -pd / 2 + 0.3], [-pw / 2 + 0.3, pd / 2 - 0.3], [pw / 2 - 0.3, pd / 2 - 0.3]].forEach(([cx, cz]) => {
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.11, 2.25, 6)), matWarmWood);
      post.position.set(cx, 1.32, cz);
      post.castShadow = !isSoftwareGl;
      pg.add(post);
    });
    const roof = createHippedRoof(pw + 0.7, 1.18, pd + 0.7, 0.65, matRoofTerracotta);
    roof.position.y = 2.38;
    pg.add(roof);
    // Wooden table & twin benches inside
    const tableTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.12, 0.85)), matWarmWood);
    tableTop.position.y = 0.78;
    pg.add(tableTop);
    const tableLeg = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.56, 0.45)), matConcrete);
    tableLeg.position.y = 0.48;
    pg.add(tableLeg);
    [-0.78, 0.78].forEach((bz) => {
      const bench = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.1, 0.32)), matWarmWood);
      bench.position.set(0, 0.48, bz);
      pg.add(bench);
    });
    // Soft warm lamp bulb hanging inside pavilion
    const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.15, 8, 6)), matLampBulb);
    bulb.position.y = 2.18;
    pg.add(bulb);
    scene.add(pg);
  };
  addSeatingPavilion(8.6, -24.0);
  addSeatingPavilion(0.8, -24.0);
  addSeatingPavilion(-7.0, -24.2);

  // Lush trimmed bushes & colorful flowerbed gardens clear of internal roads!
  const bushMat = track(makeLowPoly(0x3da34d, 0.9, 0.0));
  const flowerPalette = [0xf43f5e, 0xfbbf24, 0xfb7185, 0xc084fc, 0xf97316];
  const gardenSpots: [number, number, number, number][] = [
    // [x, z, width, depth]
    [-18.2, -14.8, 1.0, 2.2], // Beside Ruamjai
    [-18.2, -8.4, 1.0, 2.2],
    [10.2, -31.6, 3.6, 1.0], // Building 1 front edge
    [1.8, -31.6, 3.0, 1.0],
    [8.6, -21.9, 2.6, 0.8], // Beside seating pavilions (north edge of football field!)
    [0.8, -21.9, 2.6, 0.8],
    [-7.0, -22.0, 2.6, 0.8],
    [21.2, -16.5, 1.0, 3.6], // East pitch garden strip (clear of Discipline Office!)
    [20.4, 1.2, 1.1, 3.8],
    [-18.2, 2.8, 1.0, 2.0], // Near purple stand
  ];
  gardenSpots.forEach(([gx, gz, gw, gd], idx) => {
    const bed = new THREE.Mesh(track(new THREE.BoxGeometry(gw, 0.24, gd)), matConcrete);
    bed.position.set(gx, 0.12, gz);
    bed.receiveShadow = true;
    scene.add(bed);
    const bush = new THREE.Mesh(track(new THREE.BoxGeometry(gw - 0.22, 0.56, gd - 0.22)), bushMat);
    bush.position.set(gx, 0.44, gz);
    bush.castShadow = !isSoftwareGl;
    scene.add(bush);
    const bloomCount = Math.max(2, Math.floor((gw + gd) * 0.7));
    for (let f = 0; f < bloomCount; f++) {
      const fl = new THREE.Mesh(
        track(new THREE.IcosahedronGeometry(0.24, 0)),
        track(makeLowPoly(flowerPalette[(idx + f) % flowerPalette.length], 0.85, 0.0)),
      );
      const t = (f + 0.5) / bloomCount - 0.5;
      fl.position.set(
        gw > gd ? gx + t * (gw - 0.5) : gx + ((f % 2) - 0.5) * 0.35,
        0.78,
        gd >= gw ? gz + t * (gd - 0.5) : gz + ((f % 2) - 0.5) * 0.35,
      );
      scene.add(fl);
    }
  });
  // Trees west of yellow buildings
  for (let z = -14; z <= 26; z += 6.8) {
    treeCoords.push([-52.5, z, 1.15 + Math.random() * 0.25]);
  }
  // Trees along far south road & surrounding green belt
  for (let x = -72; x <= 68; x += 14) {
    if (Math.abs(x - eastRoadCenterX(44)) > 10) {
      treeCoords.push([x, southRoadCenterZ(x) + 8.5, 1.15 + (Math.abs(x) % 5) * 0.08]);
    }
  }
  // Trees sprinkled behind neighborhood houses (east) & north border
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    const rad = 58 + (i % 4) * 14;
    const tx = Math.cos(angle) * rad * 1.15;
    const tz = Math.sin(angle) * rad * 0.85;
    // Keep clear of main public roads
    if (Math.abs(tx - eastRoadCenterX(tz)) < 7.5) continue;
    if (Math.abs(tz - southRoadCenterZ(tx)) < 7.5) continue;
    treeCoords.push([tx, tz, 1.05 + (i % 3) * 0.28]);
  }

  const trunkGeo = track(new THREE.CylinderGeometry(0.24, 0.36, 2.2, 6));
  const trunkMat = track(makeLowPoly(0x7c5338, 0.92, 0.0));
  const canopyGeo = track(new THREE.IcosahedronGeometry(1.75, 1));
  const canopyMat = track(makeLowPoly(0xffffff, 0.88, 0.0));

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
  trunkInst.castShadow = !isSoftwareGl;
  canopyInst.castShadow = !isSoftwareGl;
  canopyInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  const treePalette = [0x47a846, 0x57be4e, 0x3b9140, 0x6ac855, 0x4db359];

  treeCoords.forEach(([tx, tz, sc], idx) => {
    dummy.position.set(tx, 1.1 * sc, tz);
    dummy.rotation.set(0, (idx * 1.7) % (Math.PI * 2), 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 3.05 * sc, tz);
    dummy.scale.set(sc * (0.95 + (idx % 3) * 0.08), sc * 0.86, sc * (0.95 + ((idx + 1) % 3) * 0.08));
    dummy.updateMatrix();
    canopyInst.setMatrixAt(idx, dummy.matrix);

    tintColor.setHex(treePalette[idx % treePalette.length]);
    canopyInst.setColorAt(idx, tintColor);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  scene.add(trunkInst);
  scene.add(canopyInst);

  // --- CUTE LOW-POLY CLOUDS ---
  const cloudMat = track(makeLowPoly(0xffffff, 0.9, 0.0));
  const cloudGroups: { group: THREE.Group; baseX: number; speed: number }[] = [];
  const cloudSpecs: [number, number, number, number][] = [
    [-45, 42, -26, 1.4],
    [22, 46, -34, 1.25],
    [-12, 49, 14, 1.05],
    [52, 44, 6, 1.3],
    [-62, 47, 22, 1.15],
  ];
  cloudSpecs.forEach(([cx, cy, cz, sc], idx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(sc);
    const p1 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(3.4, 1)), cloudMat);
    const p2 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(2.6, 1)), cloudMat);
    p2.position.set(-3.1, -0.4, 0.4);
    const p3 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(2.5, 1)), cloudMat);
    p3.position.set(3.2, -0.5, -0.3);
    cg.add(p1, p2, p3);
    scene.add(cg);
    cloudGroups.push({ group: cg, baseX: cx, speed: 0.9 + idx * 0.22 });
  });

  // --- ANIMATED LOW-POLY CARS ON EAST & SOUTH ROADS ---
  const carColors = [0xef4444, 0xf59e0b, 0x0ea5e9, 0xf8fafc, 0x10b981];
  const cars: AnimatedCar[] = [
    { group: createLowPolyCar(carColors[0], matCarHeadlight, matCarTaillight), axis: 'east', direction: 1, progress: 0.18, speed: 0.048, laneOffset: -1.55 },
    { group: createLowPolyCar(carColors[1], matCarHeadlight, matCarTaillight), axis: 'east', direction: -1, progress: 0.72, speed: 0.052, laneOffset: 1.55 },
    { group: createLowPolyCar(carColors[2], matCarHeadlight, matCarTaillight), axis: 'south', direction: 1, progress: 0.25, speed: 0.038, laneOffset: 1.75 },
    { group: createLowPolyCar(carColors[3], matCarHeadlight, matCarTaillight), axis: 'south', direction: -1, progress: 0.65, speed: 0.042, laneOffset: -1.75 },
  ];
  cars.forEach((c) => scene.add(c.group));

  // --- SELECTION HIGHLIGHT RING ---
  const ringGeo = track(new THREE.RingGeometry(0.88, 1.0, 48));
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const highlightRing = new THREE.Mesh(ringGeo, ringMat);
  highlightRing.visible = false;
  highlightRing.position.y = 0.26;
  scene.add(highlightRing);

  let activeHighlightId: string | null = null;
  const setHighlightLocation = (id: string | null) => {
    activeHighlightId = id;
    if (!id) {
      highlightRing.visible = false;
      return;
    }
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === id);
    if (!loc) {
      highlightRing.visible = false;
      return;
    }
    const radiusMap: Record<string, number> = {
      building1: 18,
      skybridge: 8.5,
      building2: 28,
      restroom: 5.5,
      'water-tower': 5.2,
      building3: 18,
      ruamjai: 5.5,
      'stands-north': 7.5,
      'stands-south': 7.5,
      dome: 20,
      football: 22,
      'field-monument': 6.0,
      canteen: 14,
      discipline: 7.5,
      'yellow-buildings': 14,
      'gate-in': 7,
      'gate-out': 6.5,
      creators: 5.5,
    };
    const r = radiusMap[id] ?? 10;
    highlightRing.position.set(loc.position[0], 0.28, loc.position[2]);
    highlightRing.scale.set(r, 1, r * 0.72);
    highlightRing.visible = true;
  };

  // --- DAY / NIGHT SYSTEM (Smooth 0..24 hour interpolation) ---
  const colorDaySky = new THREE.Color(0xbce4ff);
  const colorSunsetSky = new THREE.Color(0xffb382);
  const colorNightSky = new THREE.Color(0x0f1a33);
  const colorDaySun = new THREE.Color(0xfff5d6);
  const colorSunsetSun = new THREE.Color(0xff9b54);
  const colorMoon = new THREE.Color(0x9ec2ff);
  const colorDayHemiSky = new THREE.Color(0xbce4ff);
  const colorNightHemiSky = new THREE.Color(0x2d4375);
  const colorDayHemiGround = new THREE.Color(0x7eb865);
  const colorNightHemiGround = new THREE.Color(0x162238);
  const colorCloudDay = new THREE.Color(0xffffff);
  const colorCloudSunset = new THREE.Color(0xffd2b0);
  const colorCloudNight = new THREE.Color(0x3a4d75);
  const _sky = new THREE.Color();

  const updateTimeOfDay = (hour: number) => {
    const h = ((hour % 24) + 24) % 24;
    // Daylight factor: 0 at deep night, 1 at bright day
    const sunElev = Math.sin(((h - 6) / 12) * Math.PI); // peaks at 12:00 (+1), nadir 00:00 (-1)
    const dayFactor = THREE.MathUtils.clamp((sunElev + 0.15) / 0.55, 0, 1);
    const sunsetBand = Math.exp(-Math.pow((sunElev - 0.08) / 0.24, 2)); // smooth twilight glow
    const nightFactor = 1 - THREE.MathUtils.clamp((sunElev + 0.08) / 0.35, 0, 1);

    // Sky & matching horizon fog
    _sky.copy(colorNightSky).lerp(colorDaySky, dayFactor);
    if (sunsetBand > 0.02) {
      _sky.lerp(colorSunsetSky, sunsetBand * 0.62);
    }
    (scene.background as THREE.Color).copy(_sky);
    (scene.fog as THREE.FogExp2).color.copy(_sky);
    (scene.fog as THREE.FogExp2).density = THREE.MathUtils.lerp(0.0024, 0.0038, nightFactor);

    // Sun & Moon arc trajectories
    const sunAngle = ((h - 6) / 12) * Math.PI;
    const sunX = Math.cos(sunAngle) * 78;
    const sunY = Math.max(8, Math.sin(sunAngle) * 82);
    const sunZ = 34;

    if (dayFactor > 0.12) {
      sunLight.position.set(sunX, sunY, sunZ);
      sunLight.color.copy(colorDaySun).lerp(colorSunsetSun, sunsetBand * 0.78);
      sunLight.intensity = THREE.MathUtils.lerp(0.5, 2.2, dayFactor);
      sunOrb.visible = true;
      sunOrb.position.set(sunX * 1.45, Math.max(4, Math.sin(sunAngle) * 105), -42);
      moonOrb.visible = false;
    } else {
      const moonAngle = ((h + 6) / 12) * Math.PI;
      const mx = Math.cos(moonAngle) * 60;
      const my = Math.max(22, Math.sin(moonAngle) * 66);
      sunLight.position.set(mx, my, -24);
      sunLight.color.copy(colorMoon);
      sunLight.intensity = 0.72;
      sunOrb.visible = false;
      moonOrb.visible = true;
      moonOrb.position.set(mx * 1.5, Math.max(28, my * 1.25), -58);
    }

    // Hemisphere ambient fill
    hemiLight.color.copy(colorNightHemiSky).lerp(colorDayHemiSky, dayFactor);
    hemiLight.groundColor.copy(colorNightHemiGround).lerp(colorDayHemiGround, dayFactor);
    hemiLight.intensity = THREE.MathUtils.lerp(0.46, 0.98, dayFactor);
    fillLight.intensity = THREE.MathUtils.lerp(0.2, 0.52, dayFactor);

    // Cloud tint & night stars
    cloudMat.color.copy(colorCloudNight).lerp(colorCloudDay, dayFactor);
    if (sunsetBand > 0.05) cloudMat.color.lerp(colorCloudSunset, sunsetBand * 0.65);
    starMat.opacity = nightFactor * 0.92;

    // Night illumination: glowing windows, street lamps, dome floodlights, car lights!
    const lampLevel = Math.pow(nightFactor, 0.75);
    matWindow.emissiveIntensity = lampLevel * 2.1;
    matWindowWarm.emissiveIntensity = lampLevel * 2.35;
    matLampBulb.emissiveIntensity = 0.1 + lampLevel * 3.0;
    matDomeLight.emissiveIntensity = 0.12 + lampLevel * 2.6;
    matCarHeadlight.emissiveIntensity = 0.1 + lampLevel * 3.2;
    matCarTaillight.emissiveIntensity = 0.25 + lampLevel * 2.0;

    nightPointLights.forEach((entry) => {
      entry.light.intensity = entry.maxIntensity * lampLevel;
    });
  };

  // Initialize default sunny late morning (10:30 AM)
  updateTimeOfDay(10.5);

  // --- FRAME ANIMATION UPDATE (Zero GC allocations) ---
  const updateAnimation = (elapsed: number, delta: number) => {
    // Flutter Thai flag gently in breeze
    if (flagMesh && flagBasePos) {
      const posAttr = flagMesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = flagBasePos[i * 3];
        const by = flagBasePos[i * 3 + 1];
        const wave = Math.sin(elapsed * 4.2 - bx * 2.4) * (bx * 0.09);
        posAttr.setZ(i, wave);
        posAttr.setY(i, by + Math.sin(elapsed * 3.1 - bx * 1.6) * (bx * 0.02));
      }
      posAttr.needsUpdate = true;
    }

    // Drift fluffy low-poly clouds softly
    cloudGroups.forEach((c) => {
      c.group.position.x = ((c.baseX + elapsed * c.speed + 110) % 220) - 110;
    });

    // Subtle breathing glow on selected building ground ring
    if (highlightRing.visible && activeHighlightId) {
      ringMat.opacity = 0.58 + Math.sin(elapsed * 3.5) * 0.22;
    }

    // Gently cruise cute low-poly cars along East & South public roads
    cars.forEach((c) => {
      c.progress += c.direction * c.speed * delta;
      if (c.progress > 1) c.progress -= 1;
      if (c.progress < 0) c.progress += 1;

      if (c.axis === 'east') {
        const z = -54 + c.progress * 108;
        const x = eastRoadCenterX(z) + c.laneOffset;
        c.group.position.set(x, 0.16, z);
        c.group.rotation.y = (c.direction === 1 ? 0 : Math.PI) + eastRoadAngle;
      } else {
        const x = -78 + c.progress * 156;
        const z = southRoadCenterZ(x) + c.laneOffset;
        c.group.position.set(x, 0.16, z);
        c.group.rotation.y = (c.direction === 1 ? Math.PI / 2 : -Math.PI / 2) - southRoadAngle;
      }
    });
  };

  return {
    scene,
    pickables,
    locationGroups,
    updateTimeOfDay,
    updateAnimation,
    setHighlightLocation,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
