import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMPUS_LANDMARKS,
  OVERVIEW_CAMERA,
} from '../data/campusData';
import { buildCampusScene, BuiltCampusScene } from './campusBuilder';
import { CampusMaterialSet, createCampusMaterials } from './materials';
import { createProceduralTextures, ProceduralTextureSet } from './textures';

export interface ProjectedLabel {
  id: string;
  x: number;
  y: number;
  visible: boolean;
  distance: number;
}

export interface EngineCallbacks {
  onBuildingSelect: (id: string | null) => void;
  onLabelsProject: (labels: ProjectedLabel[]) => void;
  onContextLost?: (lost: boolean) => void;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _projVec = new THREE.Vector3();
const _skyDay = new THREE.Color(0xbce3ff);
const _skySunset = new THREE.Color(0xf59e7a);
const _skyNight = new THREE.Color(0x0b1528);
const _skyCur = new THREE.Color();

const _sunDay = new THREE.Color(0xfff5db);
const _sunSunset = new THREE.Color(0xff9c5b);
const _moonNight = new THREE.Color(0x7aa2f7);
const _keyCur = new THREE.Color();

const _hemiSkyDay = new THREE.Color(0x9bd7ff);
const _hemiSkyNight = new THREE.Color(0x1e355e);
const _hemiGroundDay = new THREE.Color(0x6b9055);
const _hemiGroundNight = new THREE.Color(0x0f1a29);
const _hemiSkyCur = new THREE.Color();
const _hemiGroundCur = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class SchoolMapEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextureSet;
  private materials: CampusMaterialSet;
  private campus: BuiltCampusScene;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private interiorLights: THREE.PointLight[] = [];
  private starField: THREE.Points;
  private starMaterial: THREE.PointsMaterial;
  private moonMesh: THREE.Mesh;
  private moonMaterial: THREE.MeshBasicMaterial;
  private envRT: THREE.WebGLRenderTarget;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };

  private targetCamPos = new THREE.Vector3(...OVERVIEW_CAMERA.cameraPos);
  private targetLookAt = new THREE.Vector3(...OVERVIEW_CAMERA.targetPos);
  private isFlying = false;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private currentHour = 10.5;
  private labelPosCache = CAMPUS_LANDMARKS.map(
    (l) => new THREE.Vector3(...l.labelPos),
  );

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = _skyDay.clone();
    this.scene.fog = new THREE.FogExp2(_skyDay.getHex(), 0.0046);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.72;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 380);
    this.camera.position.set(...OVERVIEW_CAMERA.cameraPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...OVERVIEW_CAMERA.targetPos);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = true;
    this.controls.enableZoom = true;
    this.controls.enableRotate = true;
    this.controls.minDistance = 11;
    this.controls.maxDistance = 105;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.06;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      // Cancel scripted flight immediately if user grabs the camera
      this.isFlying = false;
    });

    // Studio & Outdoor 3-Point Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x9bd7ff, 0x6b9055, 0.78);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff5db, 1.85);
    this.keyLight.position.set(42, 56, 34);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 165;
    const d = 52;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xcbe8ff, 0.42);
    this.rimLight.position.set(-40, 28, -35);
    this.scene.add(this.rimLight);

    // Build textures, materials & campus
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy(),
    );
    this.materials = createCampusMaterials(this.textures, this.isSoftwareGl);
    this.campus = buildCampusScene(this.materials);
    this.scene.add(this.campus.root);

    // Interior warm building spill lights for Night mode
    const interiorCoords: [number, number, number, number][] = [
      [0, 5.5, -10.5, 22], // Main building front courtyard glow
      [-27, 6.2, -15, 22], // Multi-purpose dome interior
      [27, 3.6, -14, 18], // Canteen warm glow
      [30.5, 3.2, 10.5, 16], // Chao Fah Pavilion glow
    ];
    interiorCoords.forEach(([x, y, z, dist]) => {
      const pl = new THREE.PointLight(0xffcb6b, 0, dist, 1.5);
      pl.position.set(x, y, z);
      this.scene.add(pl);
      this.interiorLights.push(pl);
    });

    // Night Starfield & Moon
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 135;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 12;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMaterial = new THREE.PointsMaterial({
      color: 0xf8fafc,
      size: 1.3,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    this.starField = new THREE.Points(starGeo, this.starMaterial);
    this.starField.frustumCulled = false;
    this.scene.add(this.starField);

    this.moonMaterial = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(3.5, 12, 12),
      this.moonMaterial,
    );
    this.moonMesh.position.set(-55, 68, -60);
    this.scene.add(this.moonMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.setTimeOfDay(this.currentHour);
    this.bindEvents();
    this.tick();
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost?.(false);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    // Ignore drags (OrbitControls rotation/pan)
    if (Math.hypot(dx, dy) > 6) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.campus.clickableRoots, true);
    if (hits.length > 0) {
      const id = hits[0].object.userData.buildingId as string | undefined;
      if (id) {
        this.focusBuilding(id);
        this.callbacks.onBuildingSelect(id);
      }
    }
  };

  private lastHoverCheck = 0;
  private handlePointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 60) return;
    this.lastHoverCheck = now;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.campus.clickableRoots, true);
    this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  public focusBuilding(id: string | null) {
    if (!id) {
      this.targetCamPos.set(...OVERVIEW_CAMERA.cameraPos);
      this.targetLookAt.set(...OVERVIEW_CAMERA.targetPos);
      this.isFlying = true;
      return;
    }
    const landmark = CAMPUS_LANDMARKS.find((l) => l.id === id);
    if (!landmark) return;
    this.targetCamPos.set(...landmark.cameraPos);
    this.targetLookAt.set(...landmark.targetPos);
    this.isFlying = true;
  }

  public setTimeOfDay(hour: number) {
    this.currentHour = THREE.MathUtils.clamp(hour, 6, 24);
    const h = this.currentHour;

    // Calculate smooth nightFactor (0 = bright day, 0.5 = sunset, 1 = deep night)
    let nightFactor = 0;
    if (h >= 16.5 && h <= 19.8) {
      nightFactor = (h - 16.5) / 3.3;
    } else if (h > 19.8) {
      nightFactor = 1;
    } else if (h < 7.2) {
      nightFactor = 1 - (h - 6.0) / 1.2;
    }

    // Sky & Fog blend: Day -> Sunset (around 17:45) -> Night
    if (h < 16.5) {
      const morningT = THREE.MathUtils.clamp((h - 6.0) / 2.2, 0, 1);
      _skyCur.copy(_skySunset).lerp(_skyDay, morningT);
    } else if (h < 18.2) {
      const duskT = (h - 16.5) / 1.7;
      _skyCur.copy(_skyDay).lerp(_skySunset, duskT);
    } else if (h < 20.0) {
      const nightT = (h - 18.2) / 1.8;
      _skyCur.copy(_skySunset).lerp(_skyNight, nightT);
    } else {
      _skyCur.copy(_skyNight);
    }

    (this.scene.background as THREE.Color).copy(_skyCur);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_skyCur);
      this.scene.fog.density = 0.0046 + nightFactor * 0.0022;
    }

    // Sun arc from East (+X) to West (-X)
    const dayAngle = ((h - 6) / 13) * Math.PI;
    if (nightFactor < 0.85) {
      const sunElev = Math.max(Math.sin(dayAngle), 0.16);
      this.keyLight.position.set(
        Math.cos(dayAngle) * 58,
        sunElev * 64,
        32,
      );
      const sunsetMix = THREE.MathUtils.smoothstep(h, 16.2, 18.2);
      _keyCur.copy(_sunDay).lerp(_sunSunset, sunsetMix);
      this.keyLight.color.copy(_keyCur);
      this.keyLight.intensity = 1.9 * (1 - nightFactor * 0.72);
    } else {
      // Moonlight from northwest
      this.keyLight.position.set(-45, 58, -42);
      this.keyLight.color.copy(_moonNight);
      this.keyLight.intensity = 0.58;
    }

    // Hemisphere ambient fill
    _hemiSkyCur.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightFactor);
    _hemiGroundCur.copy(_hemiGroundDay).lerp(_hemiGroundNight, nightFactor);
    this.hemiLight.color.copy(_hemiSkyCur);
    this.hemiLight.groundColor.copy(_hemiGroundCur);
    this.hemiLight.intensity = 0.82 - nightFactor * 0.48;
    this.rimLight.intensity = 0.42 - nightFactor * 0.2;
    this.scene.environmentIntensity = 0.72 - nightFactor * 0.46;

    // Building windows, streetlamps & warm interior spill lights
    this.materials.updateDayNight(nightFactor);
    const lampStrength = THREE.MathUtils.smoothstep(nightFactor, 0.25, 0.75);
    this.campus.lampLights.forEach((pt) => {
      pt.intensity = lampStrength * 14;
    });
    this.interiorLights.forEach((pt) => {
      pt.intensity = lampStrength * 18;
    });

    // Stars & Moon fade in at night
    const starVis = THREE.MathUtils.smoothstep(nightFactor, 0.5, 0.95);
    this.starMaterial.opacity = starVis * 0.92;
    this.moonMaterial.opacity = starVis;
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();

    // 1. Smooth Camera Flight Damping
    if (this.isFlying) {
      const lambda = 5.5;
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        this.targetCamPos.x,
        lambda,
        dt,
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        this.targetCamPos.y,
        lambda,
        dt,
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.targetCamPos.z,
        lambda,
        dt,
      );

      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.targetLookAt.x,
        lambda,
        dt,
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.targetLookAt.y,
        lambda,
        dt,
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.targetLookAt.z,
        lambda,
        dt,
      );

      if (
        this.camera.position.distanceToSquared(this.targetCamPos) < 0.04 &&
        this.controls.target.distanceToSquared(this.targetLookAt) < 0.04
      ) {
        this.isFlying = false;
      }
    }

    this.controls.update();

    // 2. Waving Thai Flag
    const flagPos = this.campus.flagGeometry.attributes
      .position as THREE.BufferAttribute;
    for (let i = 0; i < flagPos.count; i++) {
      const fx = flagPos.getX(i);
      const wave = Math.sin(fx * 2.1 - elapsed * 4.5) * 0.18 * (fx / 3.0);
      flagPos.setZ(i, this.campus.flagBaseZ[i] + wave);
    }
    flagPos.needsUpdate = true;

    // 3. Gentle Pond Water Ripples
    const wPos = this.campus.waterMesh.geometry.attributes
      .position as THREE.BufferAttribute;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wy = wPos.getY(i);
      const wz =
        Math.sin(wx * 0.9 + elapsed * 1.8) * 0.045 +
        Math.cos(wy * 1.1 + elapsed * 1.4) * 0.04;
      wPos.setZ(i, wz);
    }
    wPos.needsUpdate = true;

    // 4. Road Vehicles & Drifting Clouds
    for (const v of this.campus.vehicles) {
      v.mesh.position.x += v.speed * v.dir * dt;
      if (v.dir === 1 && v.mesh.position.x > v.maxX) v.mesh.position.x = v.minX;
      if (v.dir === -1 && v.mesh.position.x < v.minX) v.mesh.position.x = v.maxX;
    }
    for (const c of this.campus.clouds) {
      c.mesh.position.x += c.speed * dt;
      c.mesh.position.y = c.baseY + Math.sin(elapsed * 0.6 + c.phase) * 0.3;
      if (c.mesh.position.x > 65) c.mesh.position.x = -65;
    }

    // 5. Render Scene
    this.renderer.render(this.scene, this.camera);

    // 6. Project Floating Thai Labels to Screen Coordinates
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const projected: ProjectedLabel[] = CAMPUS_LANDMARKS.map((lm, idx) => {
      _projVec.copy(this.labelPosCache[idx]);
      const dist = _projVec.distanceTo(this.camera.position);
      _projVec.project(this.camera);
      const isBehind = _projVec.z > 1;
      const sx = ((_projVec.x + 1) / 2) * width;
      const sy = ((-_projVec.y + 1) / 2) * height;
      const onScreen =
        !isBehind && sx > -80 && sx < width + 80 && sy > -40 && sy < height + 40;
      return {
        id: lm.id,
        x: sx,
        y: sy,
        visible: onScreen,
        distance: dist,
      };
    });
    this.callbacks.onLabelsProject(projected);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    this.campus.dispose();
    this.materials.dispose();
    this.textures.dispose();
    this.starField.geometry.dispose();
    this.starMaterial.dispose();
    this.moonMesh.geometry.dispose();
    this.moonMaterial.dispose();
    this.envRT.dispose();
    this.renderer.dispose();

    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
