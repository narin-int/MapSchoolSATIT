import * as THREE from 'three';
import { CampusMaterialSet } from './materials';

export interface AnimatedVehicle {
  mesh: THREE.Group;
  speed: number;
  dir: 1 | -1;
  minX: number;
  maxX: number;
}

export interface AnimatedCloud {
  mesh: THREE.Group;
  speed: number;
  baseY: number;
  phase: number;
}

export interface BuiltCampusScene {
  root: THREE.Group;
  clickableRoots: THREE.Object3D[];
  flagGeometry: THREE.PlaneGeometry;
  flagBaseZ: Float32Array;
  waterMesh: THREE.Mesh;
  vehicles: AnimatedVehicle[];
  clouds: AnimatedCloud[];
  lampLights: THREE.PointLight[];
  lampHalos: THREE.Mesh[];
  dispose: () => void;
}

function tagBuilding(obj: THREE.Object3D, buildingId: string) {
  obj.userData.buildingId = buildingId;
  obj.traverse((child) => {
    child.userData.buildingId = buildingId;
  });
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

export function buildCampusScene(mats: CampusMaterialSet): BuiltCampusScene {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const clickableRoots: THREE.Object3D[] = [];
  const vehicles: AnimatedVehicle[] = [];
  const clouds: AnimatedCloud[] = [];
  const lampLights: THREE.PointLight[] = [];
  const lampHalos: THREE.Mesh[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  // ==========================================================
  // 1. EXTENDED TERRAIN & CAMPUS GROUND BASE (No floating void!)
  // ==========================================================
  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(420, 420)),
    mats.outerTerrain,
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.32;
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // Distant low-poly horizon hills for natural outdoor perimeter
  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7fb364,
      roughness: 0.96,
      flatShading: true,
    }),
  );
  const hillGeo = trackGeo(new THREE.ConeGeometry(28, 12, 6));
  const hillPositions: [number, number, number, number][] = [
    [-95, -5, -90, 1.4],
    [-40, -5, -105, 1.1],
    [35, -5, -100, 1.5],
    [105, -5, -80, 1.2],
    [-110, -5, 10, 1.3],
    [115, -5, 15, 1.25],
  ];
  hillPositions.forEach(([hx, hy, hz, sc]) => {
    const hill = new THREE.Mesh(hillGeo, hillMat);
    hill.position.set(hx, hy, hz);
    hill.scale.set(sc, sc * 0.75, sc);
    hill.rotation.y = hx * 0.1;
    root.add(hill);
  });

  // Elevated Campus Slab (like reference isometric diorama)
  const campusBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(86, 0.6, 62)),
    mats.lawn,
  );
  campusBase.position.set(0, -0.3, 0);
  campusBase.receiveShadow = true;
  root.add(campusBase);

  const campusEdge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(86.4, 0.35, 62.4)),
    mats.concretePlinth,
  );
  campusEdge.position.set(0, -0.45, 0);
  campusEdge.receiveShadow = true;
  root.add(campusEdge);

  // ==========================================================
  // 2. CAMPUS WALKWAYS & ROADS (Y >= 0.03 above lawn)
  // ==========================================================
  const addWalkway = (x: number, z: number, w: number, d: number, mat: THREE.Material, y = 0.03) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.06, d)), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Central entrance axis path
  addWalkway(0, 18, 5.5, 22, mats.sidewalk, 0.03);
  // Courtyard cross path
  addWalkway(0, -4, 34, 4.2, mats.sidewalk, 0.03);
  // Left path to Primary & Basketball
  addWalkway(-14, 10, 18, 3.2, mats.sidewalk, 0.03);
  // Brick Lakeside Promenade around pond
  addWalkway(10.5, 12, 3.2, 16, mats.brickWalk, 0.04);
  addWalkway(18, 19.5, 18, 3.0, mats.brickWalk, 0.04);
  addWalkway(18, 4.5, 18, 2.8, mats.brickWalk, 0.04);

  // ==========================================================
  // 3. SOUTH FRONT: MAIN ROAD, CROSSWALK, RED-WHITE CURBS, GATE & SIGN
  // ==========================================================
  const gateGroup = new THREE.Group();

  // Main 4-lane asphalt road along South (+Z)
  const mainRoad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(118, 0.08, 9)),
    mats.road,
  );
  mainRoad.position.set(0, -0.02, 36);
  mainRoad.receiveShadow = true;
  gateGroup.add(mainRoad);

  // Sidewalk strip along school front
  const frontSidewalk = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(92, 0.14, 3.2)),
    mats.sidewalk,
  );
  frontSidewalk.position.set(0, 0.04, 30.2);
  frontSidewalk.receiveShadow = true;
  gateGroup.add(frontSidewalk);

  // Classic Thai Red & White Curb segments along road edge
  const curbRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.78 }),
  );
  const curbWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 }),
  );
  const curbGeo = trackGeo(new THREE.BoxGeometry(1.8, 0.18, 0.35));
  for (let cx = -42; cx <= 42; cx += 1.85) {
    const isRed = Math.round(cx / 1.85) % 2 === 0;
    const curb = new THREE.Mesh(curbGeo, isRed ? curbRedMat : curbWhiteMat);
    curb.position.set(cx, 0.08, 31.65);
    curb.receiveShadow = true;
    gateGroup.add(curb);
  }

  // Pedestrian Zebra Crosswalk
  const zebraGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.02, 7.6));
  for (let zx = -4.5; zx <= 4.5; zx += 1.8) {
    const stripe = new THREE.Mesh(zebraGeo, curbWhiteMat);
    stripe.position.set(zx, 0.03, 36);
    stripe.receiveShadow = true;
    gateGroup.add(stripe);
  }

  // Entrance Gate Pillars (sage-green & cream like Photo 3)
  const gatePillarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc5d8b8, roughness: 0.75, flatShading: true }),
  );
  const pillarGeo = trackGeo(new THREE.BoxGeometry(1.2, 3.2, 1.2));
  const capGeo = trackGeo(new THREE.BoxGeometry(1.45, 0.28, 1.45));
  const emblemGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16));

  [-4.4, 4.4].forEach((px) => {
    const pillar = new THREE.Mesh(pillarGeo, gatePillarMat);
    pillar.position.set(px, 1.6, 28.4);
    gateGroup.add(pillar);

    const cap = new THREE.Mesh(capGeo, mats.concretePlinth);
    cap.position.set(px, 3.3, 28.4);
    gateGroup.add(cap);

    const emblem = new THREE.Mesh(emblemGeo, mats.goldTrim);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(px, 1.8, 29.02);
    gateGroup.add(emblem);
  });

  // Overhead School Name Archway & Illuminated Signboard
  const signBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14.5, 2.8, 0.85)),
    mats.concretePlinth,
  );
  signBase.position.set(13.5, 1.4, 28.5);
  gateGroup.add(signBase);

  const signBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(13.8, 2.4, 0.22)),
    mats.schoolSignMat,
  );
  signBoard.position.set(13.5, 1.55, 28.95);
  gateGroup.add(signBoard);

  // Arch Beam over entrance driveway
  const archPostGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 5.2, 8));
  [-4.4, 4.4].forEach((px) => {
    const post = new THREE.Mesh(archPostGeo, mats.orangePillar);
    post.position.set(px, 3.8, 28.4);
    gateGroup.add(post);
  });
  const archBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.6, 1.3, 1.0)),
    mats.roofBlue,
  );
  archBeam.position.set(0, 6.2, 28.4);
  gateGroup.add(archBeam);

  const archSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(9.6, 1.05)),
    mats.schoolSignMat,
  );
  archSign.position.set(0, 6.2, 28.92);
  gateGroup.add(archSign);

  // Guard Booth next to gate
  const booth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 2.5, 2.2)),
    mats.wallCream,
  );
  booth.position.set(-7.2, 1.25, 27.6);
  gateGroup.add(booth);
  const boothWin = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.6, 0.9, 2.26)),
    mats.windowLitWarm,
  );
  boothWin.position.set(-7.2, 1.55, 27.6);
  gateGroup.add(boothWin);
  const boothRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.0, 0.9, 4)),
    mats.roofBlue,
  );
  boothRoof.rotation.y = Math.PI / 4;
  boothRoof.position.set(-7.2, 2.95, 27.6);
  gateGroup.add(boothRoof);

  // Low-poly perimeter fence along south front
  const fenceWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9ead3, roughness: 0.8 }),
  );
  const fenceWallGeo = trackGeo(new THREE.BoxGeometry(6.5, 1.2, 0.35));
  [-34, -26, -18, -10.5, 24.5, 33].forEach((fx) => {
    const fw = new THREE.Mesh(fenceWallGeo, fenceWallMat);
    fw.position.set(fx, 0.6, 28.4);
    gateGroup.add(fw);
  });

  enableShadows(gateGroup, true, true);
  tagBuilding(gateGroup, 'gate');
  root.add(gateGroup);
  clickableRoots.push(gateGroup);

  // ==========================================================
  // 4. CENTRAL ZONE: FLAGPOLE PLAZA & LAWN
  // ==========================================================
  const flagGroup = new THREE.Group();
  flagGroup.position.set(-2, 0, 18);

  const plinth1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.2, 3.5, 0.3, 8)),
    mats.concretePlinth,
  );
  plinth1.position.y = 0.15;
  flagGroup.add(plinth1);

  const plinth2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.1, 2.3, 0.32, 8)),
    mats.wallWhite,
  );
  plinth2.position.y = 0.45;
  flagGroup.add(plinth2);

  const pole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 11.5, 10)),
    mats.steelSilver,
  );
  pole.position.y = 6.2;
  flagGroup.add(pole);

  const finial = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.24, 10, 10)),
    mats.goldTrim,
  );
  finial.position.y = 12.1;
  flagGroup.add(finial);

  // Waving Thai Flag (subdivided plane animated in tick loop)
  const flagGeometry = trackGeo(new THREE.PlaneGeometry(3.0, 1.9, 14, 6));
  // Shift vertices so x=0 is at the flagpole
  flagGeometry.translate(1.5, 0, 0);
  const posAttr = flagGeometry.attributes.position as THREE.BufferAttribute;
  const flagBaseZ = new Float32Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i++) {
    flagBaseZ[i] = posAttr.getZ(i);
  }
  const flagMesh = new THREE.Mesh(flagGeometry, mats.thaiFlagMat);
  flagMesh.position.set(0.1, 10.7, 0);
  flagGroup.add(flagMesh);

  // Decorative flower beds around flagpole
  const flowerColors = [0xf43f5e, 0xfbbf24, 0xec4899];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const fx = Math.cos(angle) * 3.8;
    const fz = Math.sin(angle) * 3.8;
    const bush = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(0.45, 0)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: flowerColors[i % flowerColors.length],
          roughness: 0.78,
          flatShading: true,
        }),
      ),
    );
    bush.position.set(fx, 0.35, fz);
    flagGroup.add(bush);
  }

  enableShadows(flagGroup, true, true);
  tagBuilding(flagGroup, 'flagpole');
  root.add(flagGroup);
  clickableRoots.push(flagGroup);

  // ==========================================================
  // 5. CENTRAL ZONE: 30 · MAIN 3-STORY ACADEMIC BUILDING (BLUE ROOF + BLUE TOWER)
  // ==========================================================
  const mainBldg = new THREE.Group();
  mainBldg.position.set(0, 0, -15);

  // Ground plinth
  const mainPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(24, 0.45, 11.5)),
    mats.concretePlinth,
  );
  mainPlinth.position.y = 0.22;
  mainBldg.add(mainPlinth);

  // Main 3-story white academic body
  const mainBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(20, 9.6, 9.2)),
    mats.wallWhite,
  );
  mainBody.position.set(-1.5, 5.2, 0);
  mainBldg.add(mainBody);

  // Iconic sky-blue stairwell tower on right flank (from Photos 3 & 4 + Map 1 & 2)
  const tower = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 11.4, 9.6)),
    mats.blueTower,
  );
  tower.position.set(10.5, 6.0, 0);
  mainBldg.add(tower);

  // Tower small top square windows
  const towerWinGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.75, 0.16));
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const tw = new THREE.Mesh(towerWinGeo, mats.windowLitWarm);
      tw.position.set(9.3 + c * 1.15, 10.7 - r * 1.1, 4.84);
      mainBldg.add(tw);
    }
  }

  // Pitched Blue Roof (หลังคาสีฟ้าสดใส) + modern grey skylight fins
  const roofLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22.2, 0.45, 5.8)),
    mats.roofBlue,
  );
  roofLeft.position.set(-1.3, 10.6, 2.4);
  roofLeft.rotation.x = 0.22;
  mainBldg.add(roofLeft);

  const roofRight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22.2, 0.45, 5.8)),
    mats.roofBlue,
  );
  roofRight.position.set(-1.3, 10.6, -2.4);
  roofRight.rotation.x = -0.22;
  mainBldg.add(roofRight);

  // Roof ridge & modern architectural ribs (like Reference Map 1 & 2)
  const ridgeCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22.4, 0.55, 0.9)),
    mats.roofBlue,
  );
  ridgeCap.position.set(-1.3, 11.35, 0);
  mainBldg.add(ridgeCap);

  const ribGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.85, 8.8));
  for (let rx = -9; rx <= 6; rx += 3.8) {
    const rib = new THREE.Mesh(ribGeo, mats.steelDark);
    rib.position.set(rx, 11.35, 0);
    mainBldg.add(rib);
  }

  // 3 Floors of Ribbon Classroom Windows (Front & Back) — glow warmly at night!
  const winBandGeo = trackGeo(new THREE.BoxGeometry(17.4, 1.35, 9.42));
  const dividerGeo = trackGeo(new THREE.BoxGeometry(1.1, 1.45, 9.52));
  for (let floor = 0; floor < 3; floor++) {
    const wy = 2.6 + floor * 2.9;
    const band = new THREE.Mesh(winBandGeo, mats.windowLitWarm);
    band.position.set(-1.5, wy, 0);
    mainBldg.add(band);

    // Concrete window mullions
    for (let mx = -8.5; mx <= 5.5; mx += 2.8) {
      const mullion = new THREE.Mesh(dividerGeo, mats.wallWhite);
      mullion.position.set(mx, wy, 0);
      mainBldg.add(mullion);
    }
  }

  // Front Portico & Steps
  const porticoRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 0.4, 3.6)),
    mats.roofBlue,
  );
  porticoRoof.position.set(-1.5, 4.1, 5.8);
  mainBldg.add(porticoRoof);

  [-4.4, 1.4].forEach((px) => {
    const col = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.55, 3.9, 0.55)),
      mats.orangePillar,
    );
    col.position.set(px, 2.0, 7.1);
    mainBldg.add(col);
  });

  enableShadows(mainBldg, true, true);
  tagBuilding(mainBldg, 'main-building');
  root.add(mainBldg);
  clickableRoots.push(mainBldg);

  // ==========================================================
  // 6. FRONT ENTRANCE CANOPY & PRESCHOOL WING (อาคารด้านหน้า)
  // ==========================================================
  const frontCanopy = new THREE.Group();
  frontCanopy.position.set(0, 0, 4);

  // Main covered pavilion body
  const fcBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(13.2, 0.3, 6.2)),
    mats.concretePlinth,
  );
  fcBase.position.y = 0.15;
  frontCanopy.add(fcBase);

  // Orange columns (matching Photo 3!)
  const fcColGeo = trackGeo(new THREE.BoxGeometry(0.5, 4.4, 0.5));
  [-5.2, -1.8, 1.8, 5.2].forEach((cx) => {
    [-2.2, 2.2].forEach((cz) => {
      const col = new THREE.Mesh(fcColGeo, mats.orangePillar);
      col.position.set(cx, 2.35, cz);
      frontCanopy.add(col);
    });
  });

  // Translucent / light metallic truss overhang canopy
  const canopyRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14.0, 0.32, 7.2)),
    mats.steelSilver,
  );
  canopyRoof.position.set(0, 4.65, 0);
  canopyRoof.rotation.x = 0.08;
  frontCanopy.add(canopyRoof);

  // Iconic orange triangular gable accent (Photo 3!)
  const triGeo = trackGeo(new THREE.ConeGeometry(2.2, 2.1, 3));
  const triAccent = new THREE.Mesh(triGeo, mats.orangePillar);
  triAccent.rotation.x = Math.PI / 2;
  triAccent.rotation.z = Math.PI;
  triAccent.scale.set(1.2, 0.3, 1.0);
  triAccent.position.set(0, 5.4, 2.5);
  frontCanopy.add(triAccent);

  // Colorful curved preschool room behind right side of canopy
  const curvedWing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 3.2, 12)),
    mats.wallCream,
  );
  curvedWing.position.set(4.5, 1.7, -0.5);
  frontCanopy.add(curvedWing);

  const curvedRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.9, 1.1, 12)),
    mats.roofYellow,
  );
  curvedRoof.position.set(4.5, 3.85, -0.5);
  frontCanopy.add(curvedRoof);

  const wingWin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.66, 2.66, 1.0, 12, 1, false, 0, Math.PI)),
    mats.windowLitWarm,
  );
  wingWin.position.set(4.5, 1.9, -0.5);
  frontCanopy.add(wingWin);

  enableShadows(frontCanopy, true, true);
  tagBuilding(frontCanopy, 'front-canopy');
  root.add(frontCanopy);
  clickableRoots.push(frontCanopy);

  // ==========================================================
  // 7. LEFT ZONE: 35 · PRIMARY SCHOOL BUILDING (ประถม)
  // ==========================================================
  const primaryBldg = new THREE.Group();
  primaryBldg.position.set(-25, 0, 16);

  const pBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(15.2, 0.35, 6.8)),
    mats.concretePlinth,
  );
  pBase.position.y = 0.17;
  primaryBldg.add(pBase);

  const pBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14.4, 4.4, 5.8)),
    mats.wallWhite,
  );
  pBody.position.y = 2.5;
  primaryBldg.add(pBody);

  // Terracotta pitched roof
  const pRoofF = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(15.4, 0.35, 3.6)),
    mats.roofTerracotta,
  );
  pRoofF.position.set(0, 5.15, 1.55);
  pRoofF.rotation.x = 0.32;
  primaryBldg.add(pRoofF);

  const pRoofB = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(15.4, 0.35, 3.6)),
    mats.roofTerracotta,
  );
  pRoofB.position.set(0, 5.15, -1.55);
  pRoofB.rotation.x = -0.32;
  primaryBldg.add(pRoofB);

  // Classroom windows & colorful doors
  const pWinGeo = trackGeo(new THREE.BoxGeometry(1.8, 1.15, 6.0));
  for (let wx = -5.2; wx <= 5.2; wx += 2.6) {
    const win = new THREE.Mesh(pWinGeo, mats.windowLitWarm);
    win.position.set(wx, 3.2, 0);
    primaryBldg.add(win);

    const door = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.9, 1.7, 0.15)),
      mats.orangePillar,
    );
    door.position.set(wx, 1.2, 2.94);
    primaryBldg.add(door);
  }

  enableShadows(primaryBldg, true, true);
  tagBuilding(primaryBldg, 'primary-building');
  root.add(primaryBldg);
  clickableRoots.push(primaryBldg);

  // ==========================================================
  // 8. LEFT ZONE: MULTI-PURPOSE DOME (อาคารโดมอเนกประสงค์)
  // ==========================================================
  const domeGroup = new THREE.Group();
  domeGroup.position.set(-27, 0, -15);

  const domeFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(15.2, 0.35, 11.2)),
    mats.concretePlinth,
  );
  domeFloor.position.y = 0.17;
  domeGroup.add(domeFloor);

  const domeCourt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(13.6, 0.08, 9.4)),
    mats.roofMint,
  );
  domeCourt.position.y = 0.38;
  domeGroup.add(domeCourt);

  // Steel pillars supporting the barrel vault
  const domeColGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.25, 4.6, 8));
  [-6.4, -2.1, 2.1, 6.4].forEach((dx) => {
    [-4.8, 4.8].forEach((dz) => {
      const col = new THREE.Mesh(domeColGeo, mats.steelDark);
      col.position.set(dx, 2.6, dz);
      domeGroup.add(col);
    });
  });

  // Low-poly Arched Vault Canopy (open cylinder half-shell)
  const archGeo = trackGeo(
    new THREE.CylinderGeometry(5.5, 5.5, 15.0, 10, 1, true, -Math.PI / 2, Math.PI),
  );
  const archVault = new THREE.Mesh(archGeo, mats.roofWhiteDome);
  archVault.rotation.z = Math.PI / 2;
  archVault.scale.set(0.62, 1, 1);
  archVault.position.set(0, 4.6, 0);
  domeGroup.add(archVault);

  // Blue structural ribs over the dome
  const domeRibGeo = trackGeo(
    new THREE.TorusGeometry(5.55, 0.2, 6, 12, Math.PI),
  );
  [-6.8, -2.2, 2.2, 6.8].forEach((dx) => {
    const rib = new THREE.Mesh(domeRibGeo, mats.roofBlue);
    rib.rotation.y = Math.PI / 2;
    rib.scale.set(1, 0.62, 1);
    rib.position.set(dx, 4.6, 0);
    domeGroup.add(rib);
  });

  // Interior bleacher steps on North edge
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(12.6, 0.45, 0.7)),
      mats.orangePillar,
    );
    step.position.set(0, 0.6 + s * 0.45, -4.1 + s * 0.55);
    domeGroup.add(step);
  }

  // Overhead Dome Pendant Bulbs (glow at night)
  const domeBulbGeo = trackGeo(new THREE.SphereGeometry(0.32, 8, 8));
  [-3.8, 0, 3.8].forEach((bx) => {
    const bulb = new THREE.Mesh(domeBulbGeo, mats.lampBulb);
    bulb.position.set(bx, 7.2, 0);
    domeGroup.add(bulb);
  });

  enableShadows(domeGroup, true, true);
  tagBuilding(domeGroup, 'dome');
  root.add(domeGroup);
  clickableRoots.push(domeGroup);

  // ==========================================================
  // 9. LEFT ZONE: BASKETBALL COURT (สนามบาสเกตบอล)
  // ==========================================================
  const bballGroup = new THREE.Group();
  bballGroup.position.set(-24, 0, 0);

  const bballBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14.8, 0.24, 8.2)),
    mats.concretePlinth,
  );
  bballBase.position.y = 0.12;
  bballGroup.add(bballBase);

  const courtSurface = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14.2, 0.06, 7.6)),
    mats.basketballCourtMat,
  );
  courtSurface.position.y = 0.26;
  bballGroup.add(courtSurface);

  // Two Basketball Hoops (5-part composite assemblies)
  [-6.6, 6.6].forEach((hx) => {
    const dir = hx < 0 ? 1 : -1;
    const hoop = new THREE.Group();
    hoop.position.set(hx, 0.28, 0);

    const stanchion = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 3.2, 8)),
      mats.steelDark,
    );
    stanchion.position.y = 1.6;
    hoop.add(stanchion);

    const arm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 0.14, 0.14)),
      mats.steelDark,
    );
    arm.position.set(dir * 0.4, 3.0, 0);
    hoop.add(arm);

    const board = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.1, 1.05, 1.55)),
      mats.wallWhite,
    );
    board.position.set(dir * 0.85, 3.15, 0);
    hoop.add(board);

    const rim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.28, 0.04, 6, 12)),
      mats.orangePillar,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(dir * 1.15, 2.85, 0);
    hoop.add(rim);

    const net = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.26, 0.16, 0.42, 8, 1, true)),
      mats.wallWhite,
    );
    net.position.set(dir * 1.15, 2.62, 0);
    hoop.add(net);

    bballGroup.add(hoop);
  });

  // Benches along south sideline
  [-3.2, 3.2].forEach((bx) => {
    const bench = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 0.42, 0.6)),
      mats.woodFence,
    );
    bench.position.set(bx, 0.45, 4.35);
    bballGroup.add(bench);
  });

  enableShadows(bballGroup, true, true);
  tagBuilding(bballGroup, 'basketball');
  root.add(bballGroup);
  clickableRoots.push(bballGroup);

  // ==========================================================
  // 10. RIGHT ZONE: SCHOOL CANTEEN (โรงอาหาร)
  // ==========================================================
  const canteenGroup = new THREE.Group();
  canteenGroup.position.set(27, 0, -15.5);

  const cSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(13.6, 0.35, 9.6)),
    mats.concretePlinth,
  );
  cSlab.position.y = 0.17;
  canteenGroup.add(cSlab);

  // Rear food stall counter wall
  const stallWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.6, 3.4, 2.2)),
    mats.wallMint,
  );
  stallWall.position.set(0, 2.0, -3.2);
  canteenGroup.add(stallWall);

  const stallCounter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.2, 0.95, 0.9)),
    mats.orangePillar,
  );
  stallCounter.position.set(0, 0.85, -1.8);
  canteenGroup.add(stallCounter);

  const stallWin = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.4, 1.35, 0.16)),
    mats.windowLitWarm,
  );
  stallWin.position.set(0, 2.2, -2.08);
  canteenGroup.add(stallWin);

  // Canteen open-air pillars & mint gabled roof
  const cColGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 3.8, 8));
  [-5.8, -2, 2, 5.8].forEach((cx) => {
    const col = new THREE.Mesh(cColGeo, mats.steelSilver);
    col.position.set(cx, 2.2, 4.1);
    canteenGroup.add(col);
  });

  const cRoofF = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14.4, 0.35, 5.6)),
    mats.roofMint,
  );
  cRoofF.position.set(0, 4.7, 2.3);
  cRoofF.rotation.x = 0.26;
  canteenGroup.add(cRoofF);

  const cRoofB = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14.4, 0.35, 5.6)),
    mats.roofMint,
  );
  cRoofB.position.set(0, 4.7, -2.3);
  cRoofB.rotation.x = -0.26;
  canteenGroup.add(cRoofB);

  // Cute dining table sets inside canteen
  const tableColors = [0xf59e0b, 0x38bdf8, 0xf472b6];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const tx = -3.8 + col * 3.8;
      const tz = 0.6 + row * 2.2;
      const table = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.2, 0.14, 1.0)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: tableColors[(row + col) % tableColors.length],
            roughness: 0.5,
          }),
        ),
      );
      table.position.set(tx, 1.0, tz);
      canteenGroup.add(table);

      const tLeg = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.6, 0.65, 0.6)),
        mats.steelDark,
      );
      tLeg.position.set(tx, 0.62, tz);
      canteenGroup.add(tLeg);
    }
  }

  // Hanging warm bulbs inside canteen
  [-3.5, 0, 3.5].forEach((bx) => {
    const bulb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.24, 8, 8)),
      mats.lampBulb,
    );
    bulb.position.set(bx, 3.8, 1.6);
    canteenGroup.add(bulb);
  });

  enableShadows(canteenGroup, true, true);
  tagBuilding(canteenGroup, 'canteen');
  root.add(canteenGroup);
  clickableRoots.push(canteenGroup);

  // ==========================================================
  // 11. RIGHT ZONE: PLAYGROUND (สนามเด็กเล่น — Photo 3 Yellow/Red Domes)
  // ==========================================================
  const playGroup = new THREE.Group();
  playGroup.position.set(25, 0, -2);

  const sandPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.2, 0.22, 8.4)),
    mats.sand,
  );
  sandPad.position.y = 0.11;
  playGroup.add(sandPad);

  // Yellow-roof & Red-roof play towers (exact nod to Photo 3!)
  const makePlayTower = (px: number, pz: number, roofMat: THREE.Material) => {
    const t = new THREE.Group();
    t.position.set(px, 0.22, pz);
    const postsGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 6));
    [
      [-0.8, -0.8],
      [0.8, -0.8],
      [-0.8, 0.8],
      [0.8, 0.8],
    ].forEach(([cx, cz]) => {
      const p = new THREE.Mesh(postsGeo, mats.roofBlue);
      p.position.set(cx, 1.1, cz);
      t.add(p);
    });
    const deck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.9, 0.18, 1.9)),
      mats.orangePillar,
    );
    deck.position.y = 1.1;
    t.add(deck);
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.25, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2)),
      roofMat,
    );
    dome.position.y = 2.2;
    t.add(dome);
    return t;
  };

  playGroup.add(makePlayTower(-2.8, -0.8, mats.roofYellow));
  playGroup.add(makePlayTower(0.8, 0.2, mats.roofRed));

  // Connecting bridge & slide
  const bridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 0.16, 1.0)),
    mats.roofMint,
  );
  bridge.position.set(-1.0, 1.32, -0.3);
  bridge.rotation.y = -0.25;
  playGroup.add(bridge);

  const slide = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.6, 0.18, 0.9)),
    mats.roofYellow,
  );
  slide.position.set(2.7, 0.8, 0.2);
  slide.rotation.z = -0.52;
  playGroup.add(slide);

  // Swing set
  const swingFrame = new THREE.Group();
  swingFrame.position.set(-2.5, 0.22, 2.4);
  const swingBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8)),
    mats.roofRed,
  );
  swingBar.rotation.z = Math.PI / 2;
  swingBar.position.y = 2.1;
  swingFrame.add(swingBar);
  [-1.5, 1.5].forEach((sx) => {
    const leg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 2.3, 6)),
      mats.roofBlue,
    );
    leg.position.set(sx, 1.05, 0);
    swingFrame.add(leg);
  });
  playGroup.add(swingFrame);

  enableShadows(playGroup, true, true);
  tagBuilding(playGroup, 'playground');
  root.add(playGroup);
  clickableRoots.push(playGroup);

  // ==========================================================
  // 12. RIGHT ZONE: POND & LAKESIDE PROMENADE (สระน้ำ)
  // ==========================================================
  const pondGroup = new THREE.Group();
  pondGroup.position.set(18, 0, 12);

  // Pond concrete basin rim
  const pondRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(13.8, 0.28, 12.2)),
    mats.concretePlinth,
  );
  pondRim.position.y = 0.04;
  pondGroup.add(pondRim);

  // Animated water mesh
  const waterGeo = trackGeo(new THREE.PlaneGeometry(12.8, 11.2, 16, 16));
  const waterMesh = new THREE.Mesh(waterGeo, mats.water);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = 0.2;
  waterMesh.receiveShadow = true;
  pondGroup.add(waterMesh);

  // Cute low-poly wooden pier jutting into pond
  const pier = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.6, 0.16, 2.0)),
    mats.woodFence,
  );
  pier.position.set(-5.2, 0.34, 0);
  pondGroup.add(pier);

  tagBuilding(pondGroup, 'pond');
  root.add(pondGroup);
  clickableRoots.push(pondGroup);

  // ==========================================================
  // 13. RIGHT ZONE: 36 · CHAO FAH THAI PAVILION (เรือนเจ้าฟ้า)
  // ==========================================================
  const chaoFah = new THREE.Group();
  chaoFah.position.set(30.5, 0, 10.5);

  // White raised plinth (matching Reference Maps 1 & 2)
  const cfPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.6, 0.65, 8.8)),
    mats.wallWhite,
  );
  cfPlinth.position.y = 0.32;
  chaoFah.add(cfPlinth);

  // Warm teak main body
  const cfBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.2, 3.2, 7.2)),
    mats.wallTeak,
  );
  cfBody.position.y = 2.25;
  chaoFah.add(cfBody);

  // Thai windows glowing warmly at night
  const cfWinGeo = trackGeo(new THREE.BoxGeometry(0.18, 1.3, 1.1));
  [-1.8, 0, 1.8].forEach((wz) => {
    const w = new THREE.Mesh(cfWinGeo, mats.windowLitWarm);
    w.position.set(-3.12, 2.3, wz);
    chaoFah.add(w);
  });

  // Pitched Thai Terracotta Roof + ornamental gable crest
  const cfRoofL = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 0.32, 8.4)),
    mats.roofTerracotta,
  );
  cfRoofL.position.set(-1.6, 4.8, 0);
  cfRoofL.rotation.z = 0.56;
  chaoFah.add(cfRoofL);

  const cfRoofR = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 0.32, 8.4)),
    mats.roofTerracotta,
  );
  cfRoofR.position.set(1.6, 4.8, 0);
  cfRoofR.rotation.z = -0.56;
  chaoFah.add(cfRoofR);

  const cfRidge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.45, 0.45, 8.6)),
    mats.goldTrim,
  );
  cfRidge.position.set(0, 5.95, 0);
  chaoFah.add(cfRidge);

  // Front steps facing pond
  const cfStep = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.1, 0.35, 2.6)),
    mats.concretePlinth,
  );
  cfStep.position.set(-4.1, 0.18, 0);
  chaoFah.add(cfStep);

  enableShadows(chaoFah, true, true);
  tagBuilding(chaoFah, 'chao-fah');
  root.add(chaoFah);
  clickableRoots.push(chaoFah);

  // ==========================================================
  // 14. RIGHT ZONE: AGRICULTURAL GARDEN (แปลงเกษตร)
  // ==========================================================
  const farmGroup = new THREE.Group();
  farmGroup.position.set(25, 0, 23);

  // Wooden raised vegetable beds (3 rows)
  const vegGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.75, flatShading: true }),
  );
  const sunflowerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6, flatShading: true }),
  );

  for (let r = -1; r <= 1; r++) {
    const bedFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.4, 0.42, 1.4)),
      mats.woodFence,
    );
    bedFrame.position.set(-2.5, 0.21, r * 2.1);
    farmGroup.add(bedFrame);

    const bedSoil = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.0, 0.1, 1.1)),
      mats.soil,
    );
    bedSoil.position.set(-2.5, 0.43, r * 2.1);
    farmGroup.add(bedSoil);

    // Cute low-poly cabbages / sunflowers
    for (let cx = -5.0; cx <= 0.0; cx += 1.0) {
      if (r === 1) {
        // Sunflower row
        const stem = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 6)),
          vegGreenMat,
        );
        stem.position.set(cx, 0.95, r * 2.1);
        farmGroup.add(stem);
        const head = new THREE.Mesh(
          trackGeo(new THREE.DodecahedronGeometry(0.28, 0)),
          sunflowerMat,
        );
        head.position.set(cx, 1.55, r * 2.1);
        farmGroup.add(head);
      } else {
        const veg = new THREE.Mesh(
          trackGeo(new THREE.DodecahedronGeometry(0.32, 0)),
          vegGreenMat,
        );
        veg.position.set(cx, 0.65, r * 2.1);
        farmGroup.add(veg);
      }
    }
  }

  // Cute Mini Greenhouse
  const ghFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.2, 2.2, 4.6)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        roughness: 0.25,
        transparent: true,
        opacity: 0.72,
      }),
    ),
  );
  ghFrame.position.set(4.2, 1.15, 0);
  farmGroup.add(ghFrame);

  const ghRoof = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.1, 2.1, 4.6, 8, 1, false, -Math.PI / 2, Math.PI)),
    mats.roofWhiteDome,
  );
  ghRoof.rotation.x = Math.PI / 2;
  ghRoof.rotation.z = Math.PI / 2;
  ghRoof.scale.set(0.6, 1, 1);
  ghRoof.position.set(4.2, 2.25, 0);
  farmGroup.add(ghRoof);

  enableShadows(farmGroup, true, true);
  tagBuilding(farmGroup, 'farm');
  root.add(farmGroup);
  clickableRoots.push(farmGroup);

  // ==========================================================
  // 15. INSTANCED LOW-POLY TREES (Perimeter + Lakeside Promenade)
  // ==========================================================
  const treeCoords: [number, number, number][] = [
    // Lakeside promenade row (matching Photo 4 & Reference Maps!)
    [10.2, 0, 5.5],
    [10.2, 0, 8.8],
    [10.2, 0, 12.1],
    [10.2, 0, 15.4],
    [10.2, 0, 18.7],
    // Perimeter East fence trees
    [39, 0, -25],
    [39, 0, -18],
    [39, 0, -10],
    [39, 0, -2],
    [39, 0, 6],
    [39, 0, 14],
    [39, 0, 22],
    // Perimeter West fence trees
    [-39, 0, -25],
    [-39, 0, -18],
    [-39, 0, -10],
    [-39, 0, -2],
    [-39, 0, 6],
    [-39, 0, 14],
    [-39, 0, 22],
    // Perimeter North back trees
    [-34, 0, -27.5],
    [-25, 0, -27.5],
    [-16, 0, -27.5],
    [-7, 0, -27.5],
    [2, 0, -27.5],
    [11, 0, -27.5],
    [20, 0, -27.5],
    [29, 0, -27.5],
    [37, 0, -27.5],
    // Front courtyard & road side shade trees
    [-36, 0, 26],
    [-14, 0, 25],
    [10, 0, 25],
    [36, 0, 26],
  ];

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.28, 1.5, 6));
  trunkGeo.translate(0, 0.75, 0);
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9, flatShading: true }),
  );
  const crownGeo = trackGeo(new THREE.DodecahedronGeometry(1.25, 0));
  crownGeo.translate(0, 2.35, 0);
  const crownMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true }),
  );

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  trunkInst.castShadow = true;
  crownInst.castShadow = true;
  crownInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const treeColors = [
    new THREE.Color(0x4d9e45),
    new THREE.Color(0x5fb653),
    new THREE.Color(0x3f8f4e),
    new THREE.Color(0x74c358),
  ];

  treeCoords.forEach(([tx, ty, tz], i) => {
    const s = 0.86 + ((i * 37) % 10) * 0.03;
    dummy.position.set(tx, ty, tz);
    dummy.rotation.y = i * 1.1;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    crownInst.setMatrixAt(i, dummy.matrix);
    crownInst.setColorAt(i, treeColors[i % treeColors.length]);
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  root.add(trunkInst, crownInst);

  // ==========================================================
  // 16. STREETLAMPS & PATHWAY LAMPS (Light up warmly at night!)
  // ==========================================================
  const lampPositions: [number, number, boolean][] = [
    // South Main Road lamps (with ground halos!)
    [-32, 31.2, false],
    [-20, 31.2, false],
    [-8, 31.2, true],
    [8, 31.2, true],
    [20, 31.2, false],
    [32, 31.2, false],
    // Central courtyard & lakeside promenade lamps
    [-3.5, 22, false],
    [3.5, 22, false],
    [-3.5, 11, false],
    [3.5, 11, false],
    [9.4, 7, false],
    [9.4, 14, true],
    [18, 20.6, false],
    [-14, 10, false],
    [-14, -4, false],
    [16, -4, true],
  ];

  const poleShaftGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 6));
  const lanternHeadGeo = trackGeo(new THREE.SphereGeometry(0.28, 8, 8));
  const lanternCapGeo = trackGeo(new THREE.ConeGeometry(0.36, 0.22, 6));
  const haloPlaneGeo = trackGeo(new THREE.PlaneGeometry(6.8, 6.8));

  lampPositions.forEach(([lx, lz, addRealLight]) => {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);

    const shaft = new THREE.Mesh(poleShaftGeo, mats.steelDark);
    shaft.position.y = 1.8;
    shaft.castShadow = true;
    lamp.add(shaft);

    const bulb = new THREE.Mesh(lanternHeadGeo, mats.lampBulb);
    bulb.position.y = 3.72;
    lamp.add(bulb);

    const cap = new THREE.Mesh(lanternCapGeo, mats.steelDark);
    cap.position.y = 3.98;
    lamp.add(cap);

    const halo = new THREE.Mesh(haloPlaneGeo, mats.lampHalo);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.08;
    lamp.add(halo);
    lampHalos.push(halo);

    if (addRealLight) {
      const pt = new THREE.PointLight(0xffcb6b, 0, 18, 1.6);
      pt.position.set(0, 3.6, 0);
      lamp.add(pt);
      lampLights.push(pt);
    }

    root.add(lamp);
  });

  // ==========================================================
  // 17. ANIMATED LOW-POLY VEHICLES ON MAIN ROAD (South)
  // ==========================================================
  const makeCar = (bodyColor: number, isBus = false) => {
    const car = new THREE.Group();
    const len = isBus ? 4.4 : 2.5;
    const hgt = isBus ? 1.55 : 0.85;
    const chassis = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len, hgt, 1.35)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: bodyColor,
          roughness: 0.35,
          metalness: 0.25,
          flatShading: true,
        }),
      ),
    );
    chassis.position.y = hgt / 2 + 0.26;
    car.add(chassis);

    if (!isBus) {
      const cabin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.3, 0.6, 1.15)),
        mats.windowLitCool,
      );
      cabin.position.set(-0.1, hgt + 0.5, 0);
      car.add(cabin);
    } else {
      const busWins = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.8, 0.55, 1.38)),
        mats.windowLitWarm,
      );
      busWins.position.set(0, 1.35, 0);
      car.add(busWins);
    }

    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 8));
    const wx = isBus ? 1.35 : 0.75;
    [
      [-wx, -0.68],
      [wx, -0.68],
      [-wx, 0.68],
      [wx, 0.68],
    ].forEach(([x, z]) => {
      const w = new THREE.Mesh(wheelGeo, mats.steelDark);
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 0.28, z);
      car.add(w);
    });

    enableShadows(car, true, false);
    return car;
  };

  const redCar = makeCar(0xef4444, false);
  redCar.position.set(-24, 0, 34);
  root.add(redCar);
  vehicles.push({ mesh: redCar, speed: 5.5, dir: 1, minX: -52, maxX: 52 });

  const schoolBus = makeCar(0xfacc15, true);
  schoolBus.position.set(22, 0, 38);
  schoolBus.rotation.y = Math.PI;
  root.add(schoolBus);
  vehicles.push({ mesh: schoolBus, speed: 4.2, dir: -1, minX: -52, maxX: 52 });

  // ==========================================================
  // 18. CUTE LOW-POLY CLOUDS
  // ==========================================================
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      flatShading: true,
    }),
  );
  const puffGeo = trackGeo(new THREE.DodecahedronGeometry(2.0, 0));

  [
    [-28, 25, -26, 1.0, 0.9],
    [16, 27, -30, 1.2, 0.7],
    [-12, 26, 22, 0.95, 1.1],
    [32, 24, 14, 1.1, 0.85],
  ].forEach(([cx, cy, cz, sc, sp], idx) => {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    const p2 = new THREE.Mesh(puffGeo, cloudMat);
    p2.position.set(1.7, -0.35, 0.2);
    p2.scale.setScalar(0.75);
    const p3 = new THREE.Mesh(puffGeo, cloudMat);
    p3.position.set(-1.6, -0.3, -0.2);
    p3.scale.setScalar(0.8);
    cg.add(p1, p2, p3);
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(sc);
    root.add(cg);
    clouds.push({ mesh: cg, speed: sp, baseY: cy, phase: idx * 1.4 });
  });

  return {
    root,
    clickableRoots,
    flagGeometry,
    flagBaseZ,
    waterMesh,
    vehicles,
    clouds,
    lampLights,
    lampHalos,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      extraMaterials.forEach((m) => m.dispose());
    },
  };
}
