import * as THREE from 'three';

export interface ProceduralTextureSet {
  schoolSign: THREE.CanvasTexture;
  thaiFlag: THREE.CanvasTexture;
  road: THREE.CanvasTexture;
  basketballCourt: THREE.CanvasTexture;
  lawnPattern: THREE.CanvasTexture;
  brickWalkway: THREE.CanvasTexture;
  lampHalo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(
  maxAnisotropy: number,
): ProceduralTextureSet {
  const anisotropy = Math.min(maxAnisotropy || 4, 8);

  // 1. School Signboard Texture (Thai Name)
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 256;
  const sCtx = signCanvas.getContext('2d')!;
  sCtx.fillStyle = '#0f294a';
  sCtx.fillRect(0, 0, 1024, 256);

  // Gold double border
  sCtx.strokeStyle = '#f5c451';
  sCtx.lineWidth = 10;
  sCtx.strokeRect(12, 12, 1000, 232);
  sCtx.strokeStyle = '#fde68a';
  sCtx.lineWidth = 3;
  sCtx.strokeRect(24, 24, 976, 208);

  // Emblem medallion on left
  sCtx.fillStyle = '#f5c451';
  sCtx.beginPath();
  sCtx.arc(110, 128, 56, 0, Math.PI * 2);
  sCtx.fill();
  sCtx.fillStyle = '#1d4ed8';
  sCtx.beginPath();
  sCtx.arc(110, 128, 46, 0, Math.PI * 2);
  sCtx.fill();
  sCtx.fillStyle = '#fde68a';
  sCtx.font = 'bold 34px Prompt, sans-serif';
  sCtx.textAlign = 'center';
  sCtx.textBaseline = 'middle';
  sCtx.fillText('VRU', 110, 128);

  // Main Thai School Title
  sCtx.fillStyle = '#ffffff';
  sCtx.font = 'bold 38px Prompt, Sarabun, sans-serif';
  sCtx.textAlign = 'left';
  sCtx.fillText('โรงเรียนสาธิตมหาวิทยาลัยราชภัฏวไลยอลงกรณ์', 194, 102);

  sCtx.fillStyle = '#fde68a';
  sCtx.font = '600 30px Prompt, Sarabun, sans-serif';
  sCtx.fillText('ในพระบรมราชูปถัมภ์', 194, 158);

  const schoolSign = finalizeTexture(signCanvas, anisotropy);

  // 2. Thai National Flag (ธงไตรรงค์)
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 512;
  flagCanvas.height = 320;
  const fCtx = flagCanvas.getContext('2d')!;
  const h = flagCanvas.height;
  // Red (1/6), White (1/6), Navy (2/6), White (1/6), Red (1/6)
  fCtx.fillStyle = '#da291c';
  fCtx.fillRect(0, 0, 512, h / 6);
  fCtx.fillStyle = '#ffffff';
  fCtx.fillRect(0, h / 6, 512, h / 6);
  fCtx.fillStyle = '#1e2968';
  fCtx.fillRect(0, (h * 2) / 6, 512, (h * 2) / 6);
  fCtx.fillStyle = '#ffffff';
  fCtx.fillRect(0, (h * 4) / 6, 512, h / 6);
  fCtx.fillStyle = '#da291c';
  fCtx.fillRect(0, (h * 5) / 6, 512, h / 6);
  const thaiFlag = finalizeTexture(flagCanvas, anisotropy);

  // 3. Asphalt Road with Dashed Center Line & Side Lanes
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 256;
  const rCtx = roadCanvas.getContext('2d')!;
  rCtx.fillStyle = '#3f4756';
  rCtx.fillRect(0, 0, 512, 256);

  // Subtle asphalt grain
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 256;
    rCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    rCtx.fillRect(x, y, 2, 2);
  }
  // Edge lines
  rCtx.fillStyle = '#f8fafc';
  rCtx.fillRect(0, 14, 512, 6);
  rCtx.fillRect(0, 236, 512, 6);
  // Yellow dashed center divider
  rCtx.fillStyle = '#facc15';
  for (let x = 16; x < 512; x += 64) {
    rCtx.fillRect(x, 124, 34, 8);
  }
  const road = finalizeTexture(roadCanvas, anisotropy, 6, 1);

  // 4. Basketball Court Texture
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 1024;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d')!;
  // Outer terracotta apron
  bCtx.fillStyle = '#d96b43';
  bCtx.fillRect(0, 0, 1024, 512);
  // Inner vibrant blue court
  bCtx.fillStyle = '#2574c7';
  bCtx.fillRect(48, 36, 928, 440);
  // White lines
  bCtx.strokeStyle = '#ffffff';
  bCtx.lineWidth = 7;
  bCtx.strokeRect(48, 36, 928, 440);
  // Center line & circle
  bCtx.beginPath();
  bCtx.moveTo(512, 36);
  bCtx.lineTo(512, 476);
  bCtx.stroke();
  bCtx.fillStyle = '#e87846';
  bCtx.beginPath();
  bCtx.arc(512, 256, 62, 0, Math.PI * 2);
  bCtx.fill();
  bCtx.stroke();

  // Left & Right keys + 3-pt arcs
  const drawHalfCourt = (isRight: boolean) => {
    bCtx.save();
    if (isRight) {
      bCtx.translate(1024, 0);
      bCtx.scale(-1, 1);
    }
    bCtx.fillStyle = '#e87846';
    bCtx.fillRect(48, 176, 150, 160);
    bCtx.strokeRect(48, 176, 150, 160);
    bCtx.beginPath();
    bCtx.arc(198, 256, 60, -Math.PI / 2, Math.PI / 2);
    bCtx.stroke();
    // 3-pt arc
    bCtx.beginPath();
    bCtx.arc(100, 256, 175, -Math.PI * 0.43, Math.PI * 0.43);
    bCtx.stroke();
    bCtx.restore();
  };
  drawHalfCourt(false);
  drawHalfCourt(true);

  const basketballCourt = finalizeTexture(bCanvas, anisotropy);

  // 5. Cheerful Low-Poly Lawn Pattern
  const lawnCanvas = document.createElement('canvas');
  lawnCanvas.width = 256;
  lawnCanvas.height = 256;
  const lCtx = lawnCanvas.getContext('2d')!;
  lCtx.fillStyle = '#9ac97b';
  lCtx.fillRect(0, 0, 256, 256);
  lCtx.fillStyle = '#8ec16d';
  lCtx.fillRect(0, 0, 128, 128);
  lCtx.fillRect(128, 128, 128, 128);
  const lawnPattern = finalizeTexture(lawnCanvas, anisotropy, 12, 10);

  // 6. Brick Lakeside Walkway
  const brickCanvas = document.createElement('canvas');
  brickCanvas.width = 256;
  brickCanvas.height = 256;
  const brCtx = brickCanvas.getContext('2d')!;
  brCtx.fillStyle = '#d98a6c';
  brCtx.fillRect(0, 0, 256, 256);
  brCtx.strokeStyle = 'rgba(138, 68, 46, 0.25)';
  brCtx.lineWidth = 3;
  for (let y = 0; y < 256; y += 32) {
    brCtx.beginPath();
    brCtx.moveTo(0, y);
    brCtx.lineTo(256, y);
    brCtx.stroke();
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 256; x += 64) {
      brCtx.beginPath();
      brCtx.moveTo(x, y);
      brCtx.lineTo(x, y + 32);
      brCtx.stroke();
    }
  }
  const brickWalkway = finalizeTexture(brickCanvas, anisotropy, 5, 5);

  // 7. Radial Warm Lamp Halo (for Night Ground Light Pools)
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hCtx = haloCanvas.getContext('2d')!;
  const grad = hCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 224, 130, 0.85)');
  grad.addColorStop(0.45, 'rgba(255, 196, 80, 0.35)');
  grad.addColorStop(1, 'rgba(255, 180, 50, 0)');
  hCtx.fillStyle = grad;
  hCtx.fillRect(0, 0, 128, 128);
  const lampHalo = finalizeTexture(haloCanvas, 1);

  // 8. Soft Contact Shadow Texture
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shCtx = shadowCanvas.getContext('2d')!;
  const shGrad = shCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  shGrad.addColorStop(0.65, 'rgba(15, 23, 42, 0.14)');
  shGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(shadowCanvas, 1);

  return {
    schoolSign,
    thaiFlag,
    road,
    basketballCourt,
    lawnPattern,
    brickWalkway,
    lampHalo,
    contactShadow,
    dispose: () => {
      schoolSign.dispose();
      thaiFlag.dispose();
      road.dispose();
      basketballCourt.dispose();
      lawnPattern.dispose();
      brickWalkway.dispose();
      lampHalo.dispose();
      contactShadow.dispose();
    },
  };
}
