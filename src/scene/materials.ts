import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface CampusMaterialSet {
  // Architectural walls & trims
  wallWhite: THREE.MeshStandardMaterial;
  wallCream: THREE.MeshStandardMaterial;
  wallMint: THREE.MeshStandardMaterial;
  wallTeak: THREE.MeshStandardMaterial;
  concretePlinth: THREE.MeshStandardMaterial;
  orangePillar: THREE.MeshStandardMaterial;
  blueTower: THREE.MeshStandardMaterial;

  // Roofs
  roofBlue: THREE.MeshStandardMaterial;
  roofTerracotta: THREE.MeshStandardMaterial;
  roofMint: THREE.MeshStandardMaterial;
  roofYellow: THREE.MeshStandardMaterial;
  roofRed: THREE.MeshStandardMaterial;
  roofWhiteDome: THREE.MeshStandardMaterial;

  // Metals & glass
  steelDark: THREE.MeshStandardMaterial;
  steelSilver: THREE.MeshStandardMaterial;
  goldTrim: THREE.MeshStandardMaterial;

  // Dynamic Night-Lit materials
  windowLitWarm: THREE.MeshStandardMaterial;
  windowLitCool: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  lampHalo: THREE.MeshBasicMaterial;

  // Ground & nature
  lawn: THREE.MeshStandardMaterial;
  outerTerrain: THREE.MeshStandardMaterial;
  brickWalk: THREE.MeshStandardMaterial;
  road: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  sand: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  woodFence: THREE.MeshStandardMaterial;
  water: THREE.MeshPhysicalMaterial;

  // Textured materials
  schoolSignMat: THREE.MeshStandardMaterial;
  thaiFlagMat: THREE.MeshStandardMaterial;
  basketballCourtMat: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;

  updateDayNight: (nightFactor: number) => void;
  dispose: () => void;
}

export function createCampusMaterials(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): CampusMaterialSet {
  const allMaterials: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    allMaterials.push(m);
    return m;
  };

  // Matte stucco / painted concrete walls (high roughness ~0.82)
  const wallWhite = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf4f7fb,
      roughness: 0.82,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const wallCream = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.8,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const wallMint = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      roughness: 0.8,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const wallTeak = reg(
    new THREE.MeshStandardMaterial({
      color: 0x8b4c26,
      roughness: 0.72,
      metalness: 0.05,
      flatShading: true,
    }),
  );

  const concretePlinth = reg(
    new THREE.MeshStandardMaterial({
      color: 0xdbe2ea,
      roughness: 0.9,
      metalness: 0.0,
      flatShading: true,
    }),
  );

  const orangePillar = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf59e42,
      roughness: 0.65,
      metalness: 0.05,
      flatShading: true,
    }),
  );

  const blueTower = reg(
    new THREE.MeshStandardMaterial({
      color: 0x5ba4d6,
      roughness: 0.68,
      metalness: 0.08,
      flatShading: true,
    }),
  );

  // Roofs (semi-matte tiles / coated metal: roughness 0.42–0.55)
  const roofBlue = reg(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.44,
      metalness: 0.18,
      flatShading: true,
    }),
  );

  const roofTerracotta = reg(
    new THREE.MeshStandardMaterial({
      color: 0xb94a29,
      roughness: 0.56,
      metalness: 0.05,
      flatShading: true,
    }),
  );

  const roofMint = reg(
    new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      roughness: 0.46,
      metalness: 0.14,
      flatShading: true,
    }),
  );

  const roofYellow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.42,
      metalness: 0.1,
      flatShading: true,
    }),
  );

  const roofRed = reg(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.42,
      metalness: 0.1,
      flatShading: true,
    }),
  );

  const roofWhiteDome = reg(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.38,
      metalness: 0.16,
      side: THREE.DoubleSide,
      flatShading: true,
    }),
  );

  // Metals (low roughness <=0.32, high metalness >=0.75 for crisp contrast against matte walls)
  const steelDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.34,
      metalness: 0.78,
    }),
  );

  const steelSilver = reg(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.88,
    }),
  );

  const goldTrim = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.24,
      metalness: 0.85,
    }),
  );

  // Night-Lit Window & Streetlamp materials
  const windowLitWarm = reg(
    new THREE.MeshStandardMaterial({
      color: 0x38618c,
      roughness: 0.16,
      metalness: 0.25,
      emissive: new THREE.Color(0xffca63),
      emissiveIntensity: 0,
    }),
  );

  const windowLitCool = reg(
    new THREE.MeshStandardMaterial({
      color: 0x2f547a,
      roughness: 0.18,
      metalness: 0.25,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0,
    }),
  );

  const lampBulb = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.2,
      metalness: 0.05,
      emissive: new THREE.Color(0xffd770),
      emissiveIntensity: 0.15,
    }),
  );

  const lampHalo = reg(
    new THREE.MeshBasicMaterial({
      map: textures.lampHalo,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  // Ground & Outdoor surfaces
  const lawn = reg(
    new THREE.MeshStandardMaterial({
      map: textures.lawnPattern,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );

  const outerTerrain = reg(
    new THREE.MeshStandardMaterial({
      color: 0x93be76,
      roughness: 0.96,
      metalness: 0.0,
      flatShading: true,
    }),
  );

  const brickWalk = reg(
    new THREE.MeshStandardMaterial({
      map: textures.brickWalkway,
      roughness: 0.86,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const road = reg(
    new THREE.MeshStandardMaterial({
      map: textures.road,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  const sidewalk = reg(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );

  const sand = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf6d38b,
      roughness: 0.95,
      metalness: 0.0,
    }),
  );

  const soil = reg(
    new THREE.MeshStandardMaterial({
      color: 0x6b4423,
      roughness: 0.95,
      metalness: 0.0,
    }),
  );

  const woodFence = reg(
    new THREE.MeshStandardMaterial({
      color: 0xa16207,
      roughness: 0.82,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const water = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x2a88a8,
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: isSoftwareGl ? 0.3 : 1.0,
      clearcoatRoughness: 0.12,
      reflectivity: 0.85,
      flatShading: true,
    }),
  );

  const schoolSignMat = reg(
    new THREE.MeshStandardMaterial({
      map: textures.schoolSign,
      roughness: 0.42,
      metalness: 0.15,
      emissive: new THREE.Color(0xfffbeb),
      emissiveMap: textures.schoolSign,
      emissiveIntensity: 0.04,
    }),
  );

  const thaiFlagMat = reg(
    new THREE.MeshStandardMaterial({
      map: textures.thaiFlag,
      roughness: 0.65,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const basketballCourtMat = reg(
    new THREE.MeshStandardMaterial({
      map: textures.basketballCourt,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );

  const contactShadowMat = reg(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
  );

  // Smooth Day -> Dusk -> Night lighting response
  const updateDayNight = (nightFactor: number) => {
    // Windows ignite smoothly between dusk (0.35) and night (0.75)
    const winGlow = THREE.MathUtils.smoothstep(nightFactor, 0.32, 0.78);
    windowLitWarm.emissiveIntensity = winGlow * 2.1;
    windowLitCool.emissiveIntensity = winGlow * 1.45;

    // Streetlamps & sign lighting
    const lampGlow = THREE.MathUtils.smoothstep(nightFactor, 0.25, 0.7);
    lampBulb.emissiveIntensity = 0.12 + lampGlow * 3.4;
    lampHalo.opacity = lampGlow * 0.65;
    schoolSignMat.emissiveIntensity = 0.04 + lampGlow * 0.62;

    // Soften contact shadow opacity slightly at night
    contactShadowMat.opacity = 0.42 * (1 - nightFactor * 0.55);
  };

  return {
    wallWhite,
    wallCream,
    wallMint,
    wallTeak,
    concretePlinth,
    orangePillar,
    blueTower,
    roofBlue,
    roofTerracotta,
    roofMint,
    roofYellow,
    roofRed,
    roofWhiteDome,
    steelDark,
    steelSilver,
    goldTrim,
    windowLitWarm,
    windowLitCool,
    lampBulb,
    lampHalo,
    lawn,
    outerTerrain,
    brickWalk,
    road,
    sidewalk,
    sand,
    soil,
    woodFence,
    water,
    schoolSignMat,
    thaiFlagMat,
    basketballCourtMat,
    contactShadowMat,
    updateDayNight,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
