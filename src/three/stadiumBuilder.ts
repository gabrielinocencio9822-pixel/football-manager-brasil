import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { OFFICIAL_CREST_PATHS } from '../data/officialCrests';

let cachedIsSoftwareWebGL: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cachedIsSoftwareWebGL !== null) return cachedIsSoftwareWebGL;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedIsSoftwareWebGL = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedIsSoftwareWebGL = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareWebGL;
  } catch {
    cachedIsSoftwareWebGL = true;
    return true;
  }
}

export function createConsoleRenderer(
  container: HTMLElement,
  isSoftwareGl: boolean,
  quality: 'alta' | 'media' | 'desempenho' = 'alta'
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl && quality !== 'desempenho',
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  const maxDpr = quality === 'alta' ? 1.5 : quality === 'media' ? 1.25 : 1;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.shadowMap.enabled = !isSoftwareGl && quality !== 'desempenho';
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);
  return renderer;
}

export function applyStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();
  return envTex;
}

// Deterministic pseudo-random for crisp repeatable procedural grass grain
function hash2d(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

let cachedGrassGrainTile: HTMLCanvasElement | null = null;
let cachedRoughGrainTile: HTMLCanvasElement | null = null;
const cachedPitchCanvases = new Map<string, HTMLCanvasElement>();
let cachedRoughnessCanvas: HTMLCanvasElement | null = null;
let cachedGoalNetCanvas: HTMLCanvasElement | null = null;
let cachedBallCanvas: HTMLCanvasElement | null = null;
let cachedSkyDomeCanvas: HTMLCanvasElement | null = null;
let cachedGlowCanvas: HTMLCanvasElement | null = null;
let cachedFlashCanvas: HTMLCanvasElement | null = null;

function getGrassGrainTile(): HTMLCanvasElement {
  if (cachedGrassGrainTile) return cachedGrassGrainTile;
  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 256;
  const tctx = tile.getContext('2d')!;

  // Multi-layered fine natural grass blades & root micro-shadows for authentic broadcast turf
  for (let i = 0; i < 3600; i++) {
    const gx = hash2d(i, 1.3) * 256;
    const gy = hash2d(i, 7.9) * 256;
    const shade = hash2d(i, 19.7);
    const tilt = (hash2d(i, 37.4) - 0.5) * 1.4;
    const bladeLen = 2.2 + hash2d(i, 53.1) * 3.4;

    tctx.strokeStyle =
      shade > 0.7
        ? 'rgba(134, 219, 108, 0.095)'
        : shade > 0.42
          ? 'rgba(64, 148, 72, 0.085)'
          : shade < 0.22
            ? 'rgba(6, 26, 11, 0.13)'
            : 'rgba(18, 58, 24, 0.09)';
    tctx.lineWidth = shade > 0.82 ? 1.3 : 1.0;
    tctx.beginPath();
    tctx.moveTo(gx, gy);
    tctx.lineTo(gx + tilt, gy - bladeLen);
    tctx.stroke();
  }

  // Subtle clover/soil variation specks
  for (let i = 0; i < 420; i++) {
    const sx = hash2d(i, 91.2) * 256;
    const sy = hash2d(i, 107.6) * 256;
    tctx.fillStyle =
      i % 3 === 0 ? 'rgba(165, 224, 118, 0.055)' : 'rgba(12, 34, 15, 0.075)';
    tctx.fillRect(sx, sy, 2, 2);
  }

  cachedGrassGrainTile = tile;
  return tile;
}

function getRoughGrainTile(): HTMLCanvasElement {
  if (cachedRoughGrainTile) return cachedRoughGrainTile;
  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 256;
  const tctx = tile.getContext('2d')!;
  for (let i = 0; i < 1400; i++) {
    const gx = hash2d(i, 41.2) * 256;
    const gy = hash2d(i, 73.8) * 256;
    const v = i % 2 === 0 ? 248 : 172;
    tctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
    tctx.fillRect(gx, gy, 1.5, 3);
  }
  cachedRoughGrainTile = tile;
  return tile;
}

export function createPitchTexture(
  renderer: THREE.WebGLRenderer,
  pitchLength = 105,
  pitchWidth = 68,
  styleMode: 'ps1_retro' | 'modern' = 'modern',
  quality: 'alta' | 'media' | 'desempenho' = 'alta'
): THREE.CanvasTexture {
  void styleMode;
  const hiRes = quality === 'alta';
  const cacheKey = `${pitchLength}x${pitchWidth}_${hiRes ? 'hi' : 'lo'}_pes2_solid`;
  let canvas = cachedPitchCanvases.get(cacheKey);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = hiRes ? 2048 : 1024;
    canvas.height = hiRes ? 1024 : 512;
    const ctx = canvas.getContext('2d')!;

    const w = canvas.width;
    const h = canvas.height;
    const padX = Math.round(w * 0.068);
    const padY = Math.round(h * 0.078);
    const fieldW = w - padX * 2;
    const fieldH = h - padY * 2;

    // Uniform single-color football turf (no squares, stripes, or checkerboard bands)
    ctx.fillStyle = '#248737';
    ctx.fillRect(0, 0, w, h);

    // Subtle track/apron outer border
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = Math.max(2, Math.round(w * 0.002));
    ctx.strokeRect(padX * 0.42, padY * 0.42, w - padX * 0.84, h - padY * 0.84);

    // Single solid vibrant pitch green inside playing area
    ctx.fillStyle = '#28943c';
    ctx.fillRect(padX, padY, fieldW, fieldH);

    // Subtle seamless grass-blade micro-texture (uniform, zero grid/bands)
    const grainPat = ctx.createPattern(getGrassGrainTile(), 'repeat');
    if (grainPat) {
      ctx.fillStyle = grainPat;
      ctx.fillRect(0, 0, w, h);
    }

    const midX = padX + fieldW / 2;
    const midY = padY + fieldH / 2;
    const mToPxX = fieldW / pitchLength;
    const mToPxY = fieldH / pitchWidth;
    const scaleFactor = w / 2048;

    // Technical area coaching boxes along far touchline
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.7)';
    ctx.lineWidth = Math.max(1.5, 2.8 * scaleFactor);
    const techW = 11 * mToPxX;
    const techH = 3.2 * mToPxY;
    ctx.strokeRect(midX - 18 * mToPxX, padY - techH - 10 * scaleFactor, techW, techH);
    ctx.strokeRect(midX + 7 * mToPxX, padY - techH - 10 * scaleFactor, techW, techH);

    // Ultra-crisp PES 2 white regulation lines
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(3, 6.8 * scaleFactor);
    ctx.strokeRect(padX, padY, fieldW, fieldH);

    // Halfway line & center circle (9.15m radius)
    ctx.beginPath();
    ctx.moveTo(midX, padY);
    ctx.lineTo(midX, padY + fieldH);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(midX, midY, 9.15 * mToPxX, 9.15 * mToPxY, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(midX, midY, Math.max(3.5, 7 * scaleFactor), 0, Math.PI * 2);
    ctx.fill();

    // Penalty areas & 6-yard boxes
    const penDepth = 16.5 * mToPxX;
    const penHeight = 40.32 * mToPxY;
    const goalDepth = 5.5 * mToPxX;
    const goalHeight = 18.32 * mToPxY;
    const penSpotDist = 11 * mToPxX;
    const arcRx = 9.15 * mToPxX;
    const arcRy = 9.15 * mToPxY;

    ctx.strokeRect(padX, midY - penHeight / 2, penDepth, penHeight);
    ctx.strokeRect(padX, midY - goalHeight / 2, goalDepth, goalHeight);
    ctx.beginPath();
    ctx.arc(padX + penSpotDist, midY, Math.max(3, 5.5 * scaleFactor), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(padX + penSpotDist, midY, arcRx, arcRy, 0, -0.92, 0.92);
    ctx.stroke();

    ctx.strokeRect(padX + fieldW - penDepth, midY - penHeight / 2, penDepth, penHeight);
    ctx.strokeRect(padX + fieldW - goalDepth, midY - goalHeight / 2, goalDepth, goalHeight);
    ctx.beginPath();
    ctx.arc(padX + fieldW - penSpotDist, midY, Math.max(3, 5.5 * scaleFactor), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(padX + fieldW - penSpotDist, midY, arcRx, arcRy, 0, Math.PI - 0.92, Math.PI + 0.92);
    ctx.stroke();

    // Corner arcs
    const cornerRx = 1.65 * mToPxX;
    const cornerRy = 1.65 * mToPxY;
    [
      [padX, padY, 0, Math.PI / 2],
      [padX + fieldW, padY, Math.PI / 2, Math.PI],
      [padX + fieldW, padY + fieldH, Math.PI, Math.PI * 1.5],
      [padX, padY + fieldH, Math.PI * 1.5, Math.PI * 2],
    ].forEach(([cx, cy, a0, a1]) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, cornerRx, cornerRy, 0, a0, a1);
      ctx.stroke();
    });
    ctx.restore();
    cachedPitchCanvases.set(cacheKey, canvas);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = Math.min(hiRes ? 8 : 4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createPitchRoughnessTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  if (!cachedRoughnessCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = 'rgb(224,224,224)';
    ctx.fillRect(0, 0, w, h);

    const roughPat = ctx.createPattern(getRoughGrainTile(), 'repeat');
    if (roughPat) {
      ctx.fillStyle = roughPat;
      ctx.fillRect(0, 0, w, h);
    }
    cachedRoughnessCanvas = canvas;
  }

  const tex = new THREE.CanvasTexture(cachedRoughnessCanvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createGoalNetTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  if (!cachedGoalNetCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
    ctx.lineWidth = 2.6;

    const step = 16;
    for (let i = -128; i <= 256; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - 128, 128);
      ctx.stroke();
    }
    cachedGoalNetCanvas = canvas;
  }

  const tex = new THREE.CanvasTexture(cachedGoalNetCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createSoccerBallTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  if (!cachedBallCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 2.5;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }

    ctx.fillStyle = '#0f172a';
    const patches = [
      [64, 64],
      [192, 64],
      [320, 64],
      [448, 64],
      [128, 176],
      [256, 176],
      [384, 176],
    ];
    patches.forEach(([x, y]) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const px = x + Math.cos(ang) * 26;
        const py = y + Math.sin(ang) * 26;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    cachedBallCanvas = canvas;
  }

  const tex = new THREE.CanvasTexture(cachedBallCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createLedBoardTexture(
  renderer: THREE.WebGLRenderer,
  labelText: string,
  primaryHex: string,
  accentHex: string,
  awayLabel = 'BRASILEIRÃO'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#071124';
  ctx.fillRect(0, 0, 1024, 64);

  // Classic PES 2 segmented sponsor & club ad boards
  const segW = 256;
  const blocks = [
    { bg: primaryHex, fg: '#ffffff', text: labelText },
    { bg: '#0b2247', fg: '#facc15', text: 'PES WORLD STADIUM' },
    { bg: accentHex, fg: '#0f172a', text: awayLabel },
    { bg: '#111827', fg: '#38bdf8', text: 'FUTEBOL CLÁSSICO PS2' },
  ];
  blocks.forEach((b, idx) => {
    const x = idx * segW;
    ctx.fillStyle = b.bg;
    ctx.fillRect(x, 4, segW, 56);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, 5, segW - 4, 54);
    ctx.fillStyle = b.fg;
    ctx.font = '900 24px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, x + segW / 2, 33, segW - 22);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createSkyDomeTexture(): THREE.CanvasTexture {
  if (!cachedSkyDomeCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#071329');
    grad.addColorStop(0.35, '#102448');
    grad.addColorStop(0.65, '#1d3b6e');
    grad.addColorStop(0.86, '#2f5894');
    grad.addColorStop(1.0, '#0d1a2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 120; i++) {
      const sx = hash2d(i, 3.1) * 512;
      const sy = hash2d(i, 9.7) * 110;
      const alpha = 0.25 + hash2d(i, 21.4) * 0.5;
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha})`;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
    cachedSkyDomeCanvas = canvas;
  }

  const tex = new THREE.CanvasTexture(cachedSkyDomeCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloodlightGlowTexture(): THREE.CanvasTexture {
  if (!cachedGlowCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255, 250, 235, 0.95)');
    grad.addColorStop(0.32, 'rgba(255, 244, 214, 0.45)');
    grad.addColorStop(0.7, 'rgba(186, 230, 253, 0.12)');
    grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    cachedGlowCanvas = canvas;
  }
  const tex = new THREE.CanvasTexture(cachedGlowCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlashSparkleTexture(): THREE.CanvasTexture {
  if (!cachedFlashCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.25, 'rgba(224, 242, 254, 0.85)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    cachedFlashCanvas = canvas;
  }
  const tex = new THREE.CanvasTexture(cachedFlashCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCoinFaceTexture(
  renderer: THREE.WebGLRenderer,
  face: 'CARA' | 'COROA'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(104, 96, 12, 128, 128, 124);
  if (face === 'CARA') {
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.45, '#f59e0b');
    grad.addColorStop(0.88, '#b45309');
    grad.addColorStop(1, '#78350f');
  } else {
    grad.addColorStop(0, '#fde68a');
    grad.addColorStop(0.45, '#d97706');
    grad.addColorStop(0.88, '#92400e');
    grad.addColorStop(1, '#451a03');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 251, 235, 0.88)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(120, 53, 15, 0.65)';
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#451a03';
  if (face === 'CARA') {
    // Classic coin profile / star medallion for CARA
    ctx.beginPath();
    ctx.arc(128, 92, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(128, 146, 36, Math.PI, Math.PI * 2);
    ctx.fill();
  } else {
    // Royal crown silhouette for COROA
    ctx.beginPath();
    ctx.moveTo(78, 142);
    ctx.lineTo(86, 88);
    ctx.lineTo(109, 114);
    ctx.lineTo(128, 76);
    ctx.lineTo(147, 114);
    ctx.lineTo(170, 88);
    ctx.lineTo(178, 142);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#fffbeb';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 4;
  ctx.font = '900 38px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText(face, 128, 194);
  ctx.fillText(face, 128, 194);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createCoinTossMesh(renderer: THREE.WebGLRenderer): THREE.Group {
  const coinGroup = new THREE.Group();
  const radius = 0.4;
  const thickness = 0.068;

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x92400e,
    emissiveIntensity: 0.28,
    metalness: 0.88,
    roughness: 0.2,
  });
  const caraTex = createCoinFaceTexture(renderer, 'CARA');
  const coroaTex = createCoinFaceTexture(renderer, 'COROA');

  const caraMat = new THREE.MeshStandardMaterial({
    map: caraTex,
    emissive: 0xb45309,
    emissiveIntensity: 0.25,
    metalness: 0.68,
    roughness: 0.24,
  });
  const coroaMat = new THREE.MeshStandardMaterial({
    map: coroaTex,
    emissive: 0x92400e,
    emissiveIntensity: 0.25,
    metalness: 0.68,
    roughness: 0.24,
  });

  const rimGeo = new THREE.CylinderGeometry(radius, radius, thickness, 28, 1, true);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.rotation.x = Math.PI / 2;

  const faceGeo = new THREE.CircleGeometry(radius * 0.995, 28);
  const caraFace = new THREE.Mesh(faceGeo, caraMat);
  caraFace.position.z = thickness / 2 + 0.001;

  // Pre-rotated PI around X so spinning coinGroup by (2k+1)*PI around X lands COROA upright facing +Z
  const coroaFace = new THREE.Mesh(faceGeo, coroaMat);
  coroaFace.position.z = -(thickness / 2 + 0.001);
  coroaFace.rotation.x = Math.PI;

  coinGroup.add(rimMesh, caraFace, coroaFace);
  return coinGroup;
}

function createJumbotronTexture(
  renderer: THREE.WebGLRenderer,
  stadiumLabel: string,
  homeLabel: string,
  awayLabel: string,
  homePrimaryHex: string,
  awayPrimaryHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#040812';
  ctx.fillRect(0, 0, 1024, 384);

  const bg = ctx.createLinearGradient(0, 0, 1024, 384);
  bg.addColorStop(0, '#091426');
  bg.addColorStop(0.5, '#0f172a');
  bg.addColorStop(1, '#091426');
  ctx.fillStyle = bg;
  ctx.fillRect(14, 14, 996, 356);

  ctx.fillStyle = homePrimaryHex;
  ctx.fillRect(14, 14, 28, 356);
  ctx.fillStyle = awayPrimaryHex;
  ctx.fillRect(982, 14, 28, 356);

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 984, 344);

  ctx.fillStyle = '#facc15';
  ctx.font = '800 34px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(stadiumLabel.toUpperCase(), 512, 76, 900);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 84px "Barlow Condensed", sans-serif';
  ctx.fillText(`${homeLabel.toUpperCase()}  ×  ${awayLabel.toUpperCase()}`, 512, 205, 880);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 28px "Barlow Condensed", sans-serif';
  ctx.fillText('TRANSMISSÃO AO VIVO · ARENA 3D', 512, 305, 880);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createPlayerCursorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);

  const triGrad = ctx.createLinearGradient(16, 14, 48, 46);
  triGrad.addColorStop(0, '#38bdf8');
  triGrad.addColorStop(1, '#0284c7');
  ctx.fillStyle = triGrad;
  ctx.beginPath();
  ctx.moveTo(18, 18);
  ctx.lineTo(46, 18);
  ctx.lineTo(32, 46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export type KitPatternKind =
  | 'solid'
  | 'vertical'
  | 'hoops'
  | 'hoops_thin'
  | 'chest_band'
  | 'center_stripe'
  | 'sash'
  | 'halves'
  | 'quartered'
  | 'sleeves'
  | 'tricolor_vertical'
  | 'tricolor_horizontal'
  | 'chevron'
  | 'pinstripes';

export interface JerseyTextureExtras {
  clubId?: string;
  collarColor?: string;
  collarStyle?: 'v' | 'crew' | 'polo';
  sponsorText?: string;
  sponsorColor?: string;
}

export function buildJerseyMaterialKey(
  pattern: KitPatternKind,
  primary: string,
  secondary: string,
  accent: string,
  shirtNumber: number | undefined,
  isGk: boolean,
  isRef: boolean,
  extra?: JerseyTextureExtras
): string {
  const numStr = shirtNumber && shirtNumber > 0 ? String(shirtNumber) : 'x';
  return [
    'jtex',
    pattern,
    primary,
    secondary,
    accent,
    numStr,
    isGk ? 1 : 0,
    isRef ? 1 : 0,
    extra?.clubId || '',
    extra?.collarColor || '',
    extra?.collarStyle || '',
    extra?.sponsorText || '',
    extra?.sponsorColor || '',
  ].join('_');
}

function hashStringSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getLuminance(hex: string): number {
  const c = new THREE.Color(hex || '#111827');
  return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
}

function drawKitPatternOnRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pattern: KitPatternKind,
  primary: string,
  secondary: string,
  accent: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.fillStyle = primary;
  ctx.fillRect(x, y, w, h);

  if (pattern === 'vertical') {
    ctx.fillStyle = secondary;
    const stripes = 5;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i += 2) {
      ctx.fillRect(x + i * sw + sw * 0.12, y, sw * 0.76, h);
    }
  } else if (pattern === 'pinstripes') {
    ctx.fillStyle = secondary;
    const stripes = 7;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillRect(x + i * sw + sw * 0.42, y, Math.max(2, sw * 0.16), h);
    }
  } else if (pattern === 'hoops') {
    ctx.fillStyle = secondary;
    const bands = 5;
    const bh = h / bands;
    for (let i = 1; i < bands; i += 2) {
      ctx.fillRect(x, y + i * bh, w, bh * 0.8);
    }
  } else if (pattern === 'hoops_thin') {
    ctx.fillStyle = secondary;
    const bands = 9;
    const bh = h / bands;
    for (let i = 1; i < bands; i += 2) {
      ctx.fillRect(x, y + i * bh, w, bh * 0.55);
    }
  } else if (pattern === 'chest_band') {
    ctx.fillStyle = secondary;
    ctx.fillRect(x, y + h * 0.31, w, h * 0.24);
    if (
      accent &&
      accent.toLowerCase() !== primary.toLowerCase() &&
      accent.toLowerCase() !== secondary.toLowerCase()
    ) {
      ctx.fillStyle = accent;
      ctx.fillRect(x, y + h * 0.295, w, h * 0.02);
      ctx.fillRect(x, y + h * 0.545, w, h * 0.02);
    }
  } else if (pattern === 'center_stripe') {
    ctx.fillStyle = secondary;
    ctx.fillRect(x + w * 0.34, y, w * 0.32, h);
    if (
      accent &&
      accent.toLowerCase() !== primary.toLowerCase() &&
      accent.toLowerCase() !== secondary.toLowerCase()
    ) {
      ctx.fillStyle = accent;
      ctx.fillRect(x + w * 0.305, y, w * 0.035, h);
      ctx.fillRect(x + w * 0.66, y, w * 0.035, h);
    }
  } else if (pattern === 'sash') {
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.1, y + h * 0.12);
    ctx.lineTo(x + w * 0.18, y - h * 0.05);
    ctx.lineTo(x + w * 1.1, y + h * 0.88);
    ctx.lineTo(x + w * 0.82, y + h * 1.05);
    ctx.closePath();
    ctx.fill();
  } else if (pattern === 'halves') {
    ctx.fillStyle = secondary;
    ctx.fillRect(x + w / 2, y, w / 2, h);
  } else if (pattern === 'quartered') {
    ctx.fillStyle = secondary;
    ctx.fillRect(x + w / 2, y, w / 2, h / 2);
    ctx.fillRect(x, y + h / 2, w / 2, h / 2);
  } else if (pattern === 'sleeves') {
    ctx.fillStyle = secondary;
    ctx.fillRect(x, y, w * 0.18, h * 0.44);
    ctx.fillRect(x + w * 0.82, y, w * 0.18, h * 0.44);
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, w, h * 0.09);
  } else if (pattern === 'tricolor_vertical') {
    ctx.fillStyle = secondary;
    ctx.fillRect(x + w * 0.11, y, w * 0.16, h);
    ctx.fillStyle = accent;
    ctx.fillRect(x + w * 0.27, y, w * 0.06, h);
    ctx.fillStyle = primary;
    ctx.fillRect(x + w * 0.33, y, w * 0.34, h);
    ctx.fillStyle = accent;
    ctx.fillRect(x + w * 0.67, y, w * 0.06, h);
    ctx.fillStyle = secondary;
    ctx.fillRect(x + w * 0.73, y, w * 0.16, h);
  } else if (pattern === 'tricolor_horizontal') {
    if (getLuminance(primary) > 0.62) {
      ctx.fillStyle = secondary;
      ctx.fillRect(x, y + h * 0.31, w, h * 0.115);
      ctx.fillStyle = primary;
      ctx.fillRect(x, y + h * 0.425, w, h * 0.045);
      ctx.fillStyle = accent;
      ctx.fillRect(x, y + h * 0.47, w, h * 0.115);
    } else {
      ctx.fillStyle = secondary;
      ctx.fillRect(x, y + h * 0.18, w, h * 0.14);
      ctx.fillStyle = accent;
      ctx.fillRect(x, y + h * 0.32, w, h * 0.055);
      ctx.fillStyle = secondary;
      ctx.fillRect(x, y + h * 0.48, w, h * 0.14);
      ctx.fillStyle = accent;
      ctx.fillRect(x, y + h * 0.62, w, h * 0.055);
      ctx.fillStyle = secondary;
      ctx.fillRect(x, y + h * 0.78, w, h * 0.12);
    }
  } else if (pattern === 'chevron') {
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.18);
    ctx.lineTo(x + w * 0.5, y + h * 0.48);
    ctx.lineTo(x + w, y + h * 0.18);
    ctx.lineTo(x + w, y + h * 0.36);
    ctx.lineTo(x + w * 0.5, y + h * 0.66);
    ctx.lineTo(x, y + h * 0.36);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle PS2 jersey fabric shading and seam definition
  const shade = ctx.createLinearGradient(x, y, x, y + h);
  shade.addColorStop(0, 'rgba(255,255,255,0.12)');
  shade.addColorStop(0.55, 'rgba(255,255,255,0.0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = shade;
  ctx.fillRect(x, y, w, h);

  ctx.restore();
}

export interface PlayerAssetPool {
  geos: {
    shadow: THREE.CircleGeometry;
    ring: THREE.RingGeometry;
    torso: THREE.BufferGeometry;
    collar: THREE.BufferGeometry;
    stripe: THREE.BufferGeometry;
    pelvis: THREE.BufferGeometry;
    head: THREE.BufferGeometry;
    neck: THREE.BufferGeometry;
    hair: THREE.BufferGeometry;
    hairAfro: THREE.BufferGeometry;
    hairShort: THREE.BufferGeometry;
    hairBand: THREE.BufferGeometry;
    eye: THREE.BufferGeometry;
    brow: THREE.BufferGeometry;
    nose: THREE.BufferGeometry;
    shoulderCap: THREE.BufferGeometry;
    sleeve: THREE.BufferGeometry;
    cuff: THREE.BufferGeometry;
    forearm: THREE.BufferGeometry;
    hand: THREE.BufferGeometry;
    glove: THREE.BufferGeometry;
    thigh: THREE.BufferGeometry;
    shin: THREE.BufferGeometry;
    sockTop: THREE.BufferGeometry;
    boot: THREE.BufferGeometry;
    bootSole: THREE.BufferGeometry;
    card: THREE.BufferGeometry;
  };
  shadowMat: THREE.MeshBasicMaterial;
  markerTex: THREE.CanvasTexture;
  getNameTagTex: (label: string, accentHex: string) => THREE.CanvasTexture;
  getJerseyTexture: (
    pattern: KitPatternKind,
    primary: string,
    secondary: string,
    accent: string,
    shirtNumber: number | undefined,
    isGk: boolean,
    isRef: boolean,
    extra?: JerseyTextureExtras
  ) => THREE.CanvasTexture;
  getStdMat: (key: string, factory: () => THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial;
  isPoolGeo: (geo: THREE.BufferGeometry | null | undefined) => boolean;
  isPoolTex: (tex: THREE.Texture | null | undefined) => boolean;
  dispose: () => void;
}

export function createPlayerAssetPool(retroPs1 = true): PlayerAssetPool {
  // Sculpted proportional PS2 torso: rotated so UV center 0.25 faces +Z (front) and 0.75 faces -Z (back)
  const torsoGeo = new THREE.CylinderGeometry(0.248, 0.195, 0.56, 12, 1, false);
  torsoGeo.rotateY(-Math.PI / 2);
  torsoGeo.scale(1.08, 1.0, 0.62);

  const pelvisGeo = new THREE.CylinderGeometry(0.198, 0.205, 0.21, 10);
  pelvisGeo.scale(1.06, 1.0, 0.66);

  const headGeo = new THREE.SphereGeometry(0.165, 12, 10);
  headGeo.scale(0.92, 1.06, 0.98);

  const hairGeo = new THREE.SphereGeometry(0.172, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.57);
  hairGeo.scale(0.94, 1.04, 1.0);

  const hairAfroGeo = new THREE.SphereGeometry(0.192, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.68);
  hairAfroGeo.scale(0.98, 1.04, 1.0);

  const hairShortGeo = new THREE.SphereGeometry(0.168, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.46);
  hairShortGeo.scale(0.93, 1.02, 0.99);

  const hairBandGeo = new THREE.CylinderGeometry(0.174, 0.174, 0.042, 12, 1, true);
  hairBandGeo.scale(0.94, 1, 1.0);

  const geos = {
    shadow: new THREE.CircleGeometry(0.46, 16),
    ring: new THREE.RingGeometry(0.54, 0.72, 24),
    torso: torsoGeo,
    collar: new THREE.CylinderGeometry(0.105, 0.118, 0.065, 10),
    stripe: new THREE.BoxGeometry(0.01, 0.01, 0.01),
    pelvis: pelvisGeo,
    head: headGeo,
    neck: new THREE.CylinderGeometry(0.065, 0.075, 0.1, 8),
    hair: hairGeo,
    hairAfro: hairAfroGeo,
    hairShort: hairShortGeo,
    hairBand: hairBandGeo,
    eye: new THREE.BoxGeometry(0.036, 0.025, 0.02),
    brow: new THREE.BoxGeometry(0.048, 0.014, 0.02),
    nose: new THREE.BoxGeometry(0.026, 0.045, 0.032),
    shoulderCap: new THREE.SphereGeometry(0.084, 8, 6),
    sleeve: new THREE.CylinderGeometry(0.084, 0.072, 0.22, 8),
    cuff: new THREE.CylinderGeometry(0.074, 0.072, 0.034, 8),
    forearm: new THREE.CylinderGeometry(0.062, 0.046, 0.27, 8),
    hand: new THREE.SphereGeometry(0.048, 7, 6),
    glove: new THREE.BoxGeometry(0.082, 0.105, 0.068),
    thigh: new THREE.CylinderGeometry(0.104, 0.08, 0.34, 8),
    shin: new THREE.CylinderGeometry(0.072, 0.049, 0.32, 8),
    sockTop: new THREE.CylinderGeometry(0.076, 0.074, 0.062, 8),
    boot: new THREE.BoxGeometry(0.115, 0.072, 0.23),
    bootSole: new THREE.BoxGeometry(0.12, 0.02, 0.236),
    card: new THREE.BoxGeometry(0.15, 0.22, 0.028),
  };

  const geoSet = new Set<THREE.BufferGeometry>(Object.values(geos));

  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });

  const markerTex = createPlayerCursorTexture();
  const nameTagTexCache = new Map<string, THREE.CanvasTexture>();
  const jerseyTexCache = new Map<string, THREE.CanvasTexture>();
  const crestImageCache = new Map<string, HTMLImageElement | 'loading' | 'error'>();
  const pendingCrestCallbacks = new Map<string, Array<(img: HTMLImageElement) => void>>();
  const pooledTexSet = new Set<THREE.Texture>([markerTex]);
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  let isDisposed = false;

  const loadCrestForTexture = (clubId: string, onLoaded: (img: HTMLImageElement) => void) => {
    const src = OFFICIAL_CREST_PATHS[clubId];
    if (!src) return;
    const cached = crestImageCache.get(clubId);
    if (cached && cached !== 'loading' && cached !== 'error') {
      onLoaded(cached);
      return;
    }
    if (cached === 'error') return;
    if (cached === 'loading') {
      const list = pendingCrestCallbacks.get(clubId) || [];
      list.push(onLoaded);
      pendingCrestCallbacks.set(clubId, list);
      return;
    }
    crestImageCache.set(clubId, 'loading');
    pendingCrestCallbacks.set(clubId, [onLoaded]);
    const img = new Image();
    img.onload = () => {
      if (isDisposed) return;
      crestImageCache.set(clubId, img);
      const callbacks = pendingCrestCallbacks.get(clubId) || [];
      pendingCrestCallbacks.delete(clubId);
      callbacks.forEach((cb) => cb(img));
    };
    img.onerror = () => {
      crestImageCache.set(clubId, 'error');
      pendingCrestCallbacks.delete(clubId);
    };
    img.src = src;
  };

  const getNameTagTex = (label: string, accentHex: string): THREE.CanvasTexture => {
    const key = `${label}|${accentHex}`;
    let tex = nameTagTexCache.get(key);
    if (tex) return tex;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 56;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 56);

    ctx.font = '800 26px "Barlow Condensed", sans-serif';
    const textW = Math.min(220, Math.ceil(ctx.measureText(label).width));
    const pillW = Math.max(92, textW + 28);
    const pillX = (256 - pillW) / 2;

    ctx.fillStyle = 'rgba(7, 13, 24, 0.88)';
    ctx.fillRect(pillX, 10, pillW, 34);

    ctx.fillStyle = accentHex;
    ctx.fillRect(pillX, 10, 6, 34);

    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.strokeRect(pillX, 10, pillW, 34);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128 + 2, 28, pillW - 18);

    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    nameTagTexCache.set(key, tex);
    pooledTexSet.add(tex);
    return tex;
  };

  const getJerseyTexture = (
    pattern: KitPatternKind,
    primary: string,
    secondary: string,
    accent: string,
    shirtNumber: number | undefined,
    isGk: boolean,
    isRef: boolean,
    extra?: JerseyTextureExtras
  ): THREE.CanvasTexture => {
    const numStr = shirtNumber && shirtNumber > 0 ? String(shirtNumber) : '';
    const key = buildJerseyMaterialKey(pattern, primary, secondary, accent, shirtNumber, isGk, isRef, extra);
    const existing = jerseyTexCache.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    const collarHex = extra?.collarColor || accent || secondary;
    const collarStyle = extra?.collarStyle || 'crew';

    const renderCanvas = (crestImg?: HTMLImageElement) => {
      ctx.clearRect(0, 0, 512, 256);

      // Cylinder UV layout after -PI/2 Y-rotation:
      // x [0..256] -> Front (+Z centered at x=128)
      // x [256..512] -> Back (-Z centered at x=384)
      drawKitPatternOnRect(ctx, 0, 0, 256, 256, pattern, primary, secondary, accent);
      drawKitPatternOnRect(ctx, 256, 0, 256, 256, pattern, primary, secondary, accent);

      // Collar trim on front (x=128)
      ctx.fillStyle = collarHex;
      if (collarStyle === 'v') {
        ctx.beginPath();
        ctx.moveTo(96, 0);
        ctx.lineTo(128, 34);
        ctx.lineTo(160, 0);
        ctx.lineTo(148, 0);
        ctx.lineTo(128, 22);
        ctx.lineTo(108, 0);
        ctx.closePath();
        ctx.fill();
      } else if (collarStyle === 'polo') {
        ctx.fillRect(94, 0, 68, 12);
        ctx.beginPath();
        ctx.moveTo(96, 12);
        ctx.lineTo(126, 28);
        ctx.lineTo(88, 26);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(160, 12);
        ctx.lineTo(130, 28);
        ctx.lineTo(168, 26);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(125, 12, 6, 24);
      } else {
        ctx.beginPath();
        ctx.ellipse(128, 4, 30, 14, 0, 0, Math.PI);
        ctx.lineWidth = 7;
        ctx.strokeStyle = collarHex;
        ctx.stroke();
      }

      if (!isRef) {
        if (crestImg) {
          ctx.drawImage(crestImg, 150, 50, 28, 28);
        } else if (!extra?.clubId || !OFFICIAL_CREST_PATHS[extra.clubId]) {
          // Small fallback crest shield on left chest
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(164, 64, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = getLuminance(primary) > 0.62 ? '#0f172a' : '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        // Front chest sponsor wordmark
        if (!isGk && extra?.sponsorText) {
          const spLabel = extra.sponsorText.slice(0, 12).toUpperCase();
          const spColor =
            extra.sponsorColor || (getLuminance(primary) > 0.62 ? '#0f172a' : '#f8fafc');
          const spStroke = getLuminance(spColor) > 0.55 ? 'rgba(15,23,42,0.85)' : 'rgba(248,250,252,0.82)';
          ctx.font = '800 22px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 4;
          ctx.strokeStyle = spStroke;
          ctx.strokeText(spLabel, 128, 120, 148);
          ctx.fillStyle = spColor;
          ctx.fillText(spLabel, 128, 120, 148);
        }
      } else {
        // Referee front chest pockets
        ctx.fillStyle = '#1f2937';
        ctx.strokeStyle = '#9ca3af';
        ctx.lineWidth = 3;
        ctx.fillRect(80, 52, 32, 40);
        ctx.strokeRect(80, 52, 32, 40);
        ctx.fillRect(144, 52, 32, 40);
        ctx.strokeRect(144, 52, 32, 40);
      }

      // Crisp classic PES 2 Back Number (centered at x=384)
      if (numStr && !isRef) {
        const lum = getLuminance(primary);
        const numFill = lum > 0.55 ? '#0f172a' : '#f8fafc';
        const numOutline = lum > 0.55 ? '#f8fafc' : '#0f172a';
        ctx.font = '900 112px "Barlow Condensed", Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 10;
        ctx.strokeStyle = numOutline;
        ctx.strokeText(numStr, 384, 134, 180);
        ctx.fillStyle = numFill;
        ctx.fillText(numStr, 384, 134, 180);
      }
    };

    renderCanvas();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    jerseyTexCache.set(key, tex);
    pooledTexSet.add(tex);

    if (!isRef && extra?.clubId) {
      loadCrestForTexture(extra.clubId, (img) => {
        if (isDisposed) return;
        renderCanvas(img);
        tex.needsUpdate = true;
      });
    }

    return tex;
  };

  void retroPs1;

  return {
    geos,
    shadowMat,
    markerTex,
    getNameTagTex,
    getJerseyTexture,
    getStdMat: (key, factory) => {
      let m = mats.get(key);
      if (!m) {
        m = factory();
        mats.set(key, m);
      }
      return m;
    },
    isPoolGeo: (geo) => Boolean(geo && geoSet.has(geo)),
    isPoolTex: (tex) => Boolean(tex && pooledTexSet.has(tex)),
    dispose: () => {
      isDisposed = true;
      geoSet.forEach((g) => g.dispose());
      shadowMat.dispose();
      markerTex.dispose();
      nameTagTexCache.forEach((t) => t.dispose());
      nameTagTexCache.clear();
      jerseyTexCache.forEach((t) => t.dispose());
      jerseyTexCache.clear();
      crestImageCache.clear();
      pendingCrestCallbacks.clear();
      mats.forEach((m) => m.dispose());
      mats.clear();
      pooledTexSet.clear();
    },
  };
}

export interface ArticulatedPlayerMesh {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  torso: THREE.Mesh;
  ringIndicator: THREE.Mesh;
  headMarker: THREE.Sprite;
  nameTag: THREE.Sprite;
  nameTagKey: string;
  cardMesh?: THREE.Mesh;
  pool: PlayerAssetPool;
}

export function setRefereeCard(
  mesh: ArticulatedPlayerMesh,
  card: 'none' | 'yellow' | 'red'
): void {
  if (!mesh.cardMesh) return;
  if (card === 'none') {
    mesh.cardMesh.visible = false;
    return;
  }
  mesh.cardMesh.visible = true;
  if (mesh.cardMesh.material instanceof THREE.MeshStandardMaterial) {
    mesh.cardMesh.material.color.setHex(card === 'red' ? 0xef4444 : 0xfacc15);
    mesh.cardMesh.material.emissive.setHex(card === 'red' ? 0x991b1b : 0x854d0e);
  }
}

export function setPlayerNameTag(
  mesh: ArticulatedPlayerMesh,
  label: string,
  visible: boolean,
  accentHex = '#38bdf8'
): void {
  mesh.nameTag.visible = visible;
  if (!visible || !label) return;
  const key = `${label}|${accentHex}`;
  if (mesh.nameTagKey === key) return;
  mesh.nameTagKey = key;
  const mat = mesh.nameTag.material;
  if (mat instanceof THREE.SpriteMaterial) {
    mat.map = mesh.pool.getNameTagTex(label, accentHex);
    mat.needsUpdate = true;
  }
}

const HAIR_PALETTE = ['#151210', '#2b1e16', '#4a3121', '#78502e', '#b58947'];

export function buildArticulatedPlayer(options: {
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  kitPattern?: KitPatternKind;
  shirtNumber?: number;
  playerId?: string;
  clubId?: string;
  shortsColor?: string;
  shortsTrimColor?: string;
  socksColor?: string;
  socksTrimColor?: string;
  collarColor?: string;
  collarStyle?: 'v' | 'crew' | 'polo';
  sleeveColor?: string;
  cuffColor?: string;
  sponsorText?: string;
  sponsorColor?: string;
  skinTone?: string;
  isGoalkeeper?: boolean;
  isReferee?: boolean;
  scale?: number;
  castShadow?: boolean;
  retroPs1?: boolean;
  pool?: PlayerAssetPool;
}): ArticulatedPlayerMesh {
  const {
    primaryColor,
    secondaryColor,
    accentColor = secondaryColor,
    kitPattern = 'solid',
    shirtNumber,
    playerId = 'default',
    clubId,
    shortsColor = '#f8fafc',
    shortsTrimColor,
    socksColor = '#f1f5f9',
    socksTrimColor,
    collarColor,
    collarStyle = 'crew',
    sleeveColor,
    cuffColor,
    sponsorText,
    sponsorColor,
    skinTone = '#d19a72',
    isGoalkeeper = false,
    isReferee = false,
    scale = 1,
    castShadow = true,
    retroPs1 = true,
    pool,
  } = options;

  const ownedPool = pool ? null : createPlayerAssetPool(retroPs1);
  const p = pool || ownedPool!;
  const idHash = hashStringSeed(playerId);

  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const texExtras: JerseyTextureExtras = {
    clubId,
    collarColor: collarColor || accentColor || secondaryColor,
    collarStyle,
    sponsorText,
    sponsorColor,
  };
  const jerseyTex = p.getJerseyTexture(
    kitPattern,
    primaryColor,
    secondaryColor,
    accentColor,
    shirtNumber,
    isGoalkeeper,
    isReferee,
    texExtras
  );
  const jerseyKey = buildJerseyMaterialKey(
    kitPattern,
    primaryColor,
    secondaryColor,
    accentColor,
    shirtNumber,
    isGoalkeeper,
    isReferee,
    texExtras
  );
  const jerseyMat = p.getStdMat(
    jerseyKey,
    () =>
      new THREE.MeshStandardMaterial({
        map: jerseyTex,
        roughness: 0.72,
        metalness: 0.04,
      })
  );

  const sleeveHex =
    sleeveColor || (kitPattern === 'sleeves' ? secondaryColor : primaryColor);
  const sleeveMat = p.getStdMat(
    `slv_${sleeveHex}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(sleeveHex),
        roughness: 0.72,
        metalness: 0.04,
      })
  );

  const collarHex = collarColor || secondaryColor || accentColor;
  const collarMat = p.getStdMat(
    `col_${collarHex}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(collarHex),
        roughness: 0.62,
        metalness: 0.08,
      })
  );

  const cuffHex = cuffColor || accentColor || secondaryColor;
  const cuffMat = p.getStdMat(
    `cuf_${cuffHex}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(cuffHex),
        roughness: 0.64,
        metalness: 0.06,
      })
  );

  const sockTrimHex = socksTrimColor || secondaryColor;
  const sockTrimMat = p.getStdMat(
    `sot_${sockTrimHex}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(sockTrimHex),
        roughness: 0.68,
        metalness: 0.06,
      })
  );

  const trimMat = p.getStdMat(
    `t_${secondaryColor}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(secondaryColor),
        roughness: 0.62,
        metalness: 0.08,
      })
  );

  const shortsHex = isGoalkeeper ? shortsColor || '#1f2937' : shortsColor;
  const shortsMat = p.getStdMat(
    `sh_${shortsHex}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(shortsHex),
        roughness: 0.76,
        metalness: 0.04,
      })
  );
  void shortsTrimColor;

  const socksHex = isReferee ? '#0f172a' : socksColor;
  const socksMat = p.getStdMat(
    `so_${socksHex}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(socksHex),
        roughness: 0.78,
        metalness: 0.04,
      })
  );

  const skinMat = p.getStdMat(
    `sk_${skinTone}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(skinTone),
        roughness: 0.66,
        metalness: 0.02,
      })
  );

  const hairHex = HAIR_PALETTE[idHash % HAIR_PALETTE.length];
  const hairMat = p.getStdMat(
    `hr_${hairHex}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(hairHex),
        roughness: 0.86,
        metalness: 0.02,
      })
  );

  const eyeMat = p.getStdMat(
    'eye_dark',
    () =>
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.35,
      })
  );

  const noseShadeHex = new THREE.Color(skinTone).multiplyScalar(0.86).getHexString();
  const noseMat = p.getStdMat(
    `ns_${noseShadeHex}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(`#${noseShadeHex}`),
        roughness: 0.72,
      })
  );

  const bootHex = isGoalkeeper ? '#e11d48' : isReferee ? '#090d16' : idHash % 3 === 0 ? '#f8fafc' : '#111827';
  const bootMat = p.getStdMat(
    `bt_${bootHex}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(bootHex),
        roughness: 0.36,
        metalness: 0.18,
      })
  );
  const soleMat = p.getStdMat(
    'bt_sole',
    () =>
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.45,
        metalness: 0.15,
      })
  );

  const gloveMat = p.getStdMat(
    'gk_glove',
    () =>
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.55,
        metalness: 0.05,
      })
  );

  const contactShadow = new THREE.Mesh(p.geos.shadow, p.shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  group.add(contactShadow);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const ringIndicator = new THREE.Mesh(p.geos.ring, ringMat);
  ringIndicator.rotation.x = -Math.PI / 2;
  ringIndicator.position.y = 0.04;
  ringIndicator.visible = false;
  group.add(ringIndicator);

  const markerMat = new THREE.SpriteMaterial({
    map: p.markerTex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const headMarker = new THREE.Sprite(markerMat);
  headMarker.position.set(0, 2.55, 0);
  headMarker.scale.set(0.75, 1.05, 1);
  headMarker.renderOrder = 26;
  headMarker.visible = false;
  group.add(headMarker);

  const nameTagMat = new THREE.SpriteMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const nameTag = new THREE.Sprite(nameTagMat);
  nameTag.position.set(0, 2.18, 0);
  nameTag.scale.set(2.3, 0.52, 1);
  nameTag.renderOrder = 25;
  nameTag.visible = false;
  group.add(nameTag);

  // Sculpted Athletic Torso + Collar + Pelvis
  const torso = new THREE.Mesh(p.geos.torso, jerseyMat);
  torso.position.y = 1.13;
  torso.castShadow = castShadow;
  bodyGroup.add(torso);

  const collar = new THREE.Mesh(p.geos.collar, collarMat);
  collar.position.y = 0.285;
  torso.add(collar);

  const pelvis = new THREE.Mesh(p.geos.pelvis, shortsMat);
  pelvis.position.y = 0.76;
  pelvis.castShadow = castShadow;
  bodyGroup.add(pelvis);

  // Sculpted Head + Neck + Varied Hair Style (PS2 classic look)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44, 0);
  const neck = new THREE.Mesh(p.geos.neck, skinMat);
  neck.position.y = 0.04;

  const head = new THREE.Mesh(p.geos.head, skinMat);
  head.position.y = 0.21;
  head.castShadow = false;

  const hairVariant = isReferee ? 1 : idHash % 5;
  const hairMeshGeo =
    hairVariant === 2 ? p.geos.hairAfro : hairVariant === 1 ? p.geos.hairShort : p.geos.hair;
  const hair = new THREE.Mesh(hairMeshGeo, hairMat);
  hair.position.y = hairVariant === 2 ? 0.235 : 0.232;

  const leftEye = new THREE.Mesh(p.geos.eye, eyeMat);
  leftEye.position.set(-0.056, 0.222, 0.146);
  const rightEye = new THREE.Mesh(p.geos.eye, eyeMat);
  rightEye.position.set(0.056, 0.222, 0.146);

  const leftBrow = new THREE.Mesh(p.geos.brow, hairMat);
  leftBrow.position.set(-0.056, 0.252, 0.148);
  const rightBrow = new THREE.Mesh(p.geos.brow, hairMat);
  rightBrow.position.set(0.056, 0.252, 0.148);

  const nose = new THREE.Mesh(p.geos.nose, noseMat);
  nose.position.set(0, 0.195, 0.16);

  headGroup.add(neck, head, hair, leftEye, rightEye, leftBrow, rightBrow, nose);

  if (hairVariant === 4 && !isReferee) {
    const headband = new THREE.Mesh(p.geos.hairBand, trimMat);
    headband.position.y = 0.265;
    headGroup.add(headband);
  }
  bodyGroup.add(headGroup);

  // Articulated Arms with Shoulder Caps + Elbow Pivots + Hands / GK Gloves
  const buildArm = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 1.37, 0);
    const cap = new THREE.Mesh(p.geos.shoulderCap, sleeveMat);
    cap.position.y = 0;
    const sleeve = new THREE.Mesh(p.geos.sleeve, sleeveMat);
    sleeve.position.y = -0.105;
    sleeve.castShadow = false;
    const cuff = new THREE.Mesh(p.geos.cuff, cuffMat);
    cuff.position.y = -0.205;
    cuff.castShadow = false;

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.215, 0);
    const forearm = new THREE.Mesh(p.geos.forearm, isGoalkeeper ? sleeveMat : skinMat);
    forearm.position.y = -0.13;
    const hand = new THREE.Mesh(isGoalkeeper ? p.geos.glove : p.geos.hand, isGoalkeeper ? gloveMat : skinMat);
    hand.position.y = -0.275;
    elbow.add(forearm, hand);

    pivot.add(cap, sleeve, cuff, elbow);
    bodyGroup.add(pivot);
    return { pivot, elbow };
  };
  const leftArmRig = buildArm(-0.295);
  const rightArmRig = buildArm(0.295);

  let cardMesh: THREE.Mesh | undefined;
  if (isReferee) {
    const cardMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0x854d0e,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    cardMesh = new THREE.Mesh(p.geos.card, cardMat);
    cardMesh.position.set(0, -0.34, 0.05);
    cardMesh.visible = false;
    rightArmRig.elbow.add(cardMesh);
  }

  // Articulated Legs with Thigh + Knee Pivots + Socks + Cleats
  const buildLeg = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.72, 0);
    const thigh = new THREE.Mesh(p.geos.thigh, shortsMat);
    thigh.position.y = -0.17;
    thigh.castShadow = castShadow;

    const knee = new THREE.Group();
    knee.position.set(0, -0.34, 0);
    const shin = new THREE.Mesh(p.geos.shin, socksMat);
    shin.position.y = -0.16;
    shin.castShadow = false;
    const sockTop = new THREE.Mesh(p.geos.sockTop, sockTrimMat);
    sockTop.position.y = -0.04;
    const boot = new THREE.Mesh(p.geos.boot, bootMat);
    boot.position.set(0, -0.338, 0.045);
    boot.castShadow = false;
    const bootSole = new THREE.Mesh(p.geos.bootSole, soleMat);
    bootSole.position.set(0, -0.372, 0.045);
    knee.add(shin, sockTop, boot, bootSole);

    pivot.add(thigh, knee);
    bodyGroup.add(pivot);
    return { pivot, knee };
  };
  const leftLegRig = buildLeg(-0.115);
  const rightLegRig = buildLeg(0.115);

  group.scale.setScalar(scale);

  return {
    group,
    bodyGroup,
    headGroup,
    leftLeg: leftLegRig.pivot,
    rightLeg: rightLegRig.pivot,
    leftKnee: leftLegRig.knee,
    rightKnee: rightLegRig.knee,
    leftArm: leftArmRig.pivot,
    rightArm: rightArmRig.pivot,
    leftElbow: leftArmRig.elbow,
    rightElbow: rightArmRig.elbow,
    torso,
    ringIndicator,
    headMarker,
    nameTag,
    nameTagKey: '',
    cardMesh,
    pool: p,
  };
}

export interface StadiumBuildResult {
  stadiumGroup: THREE.Group;
  crowdMesh: THREE.InstancedMesh | null;
  crowdCount: number;
  crowdBasePositions: Float32Array;
  floodlightMaterials: THREE.MeshBasicMaterial[];
  triggerGoalNetRipple: (
    goalXSign: -1 | 1,
    impactZ: number,
    impactY: number,
    vx?: number,
    vy?: number,
    vz?: number,
    impactX?: number
  ) => void;
  updateGoalNets: (dt: number) => void;
  updateAtmosphere: (
    dt: number,
    elapsedSec: number,
    isGoalCelebration: boolean,
    isSoftwareGl: boolean,
    quality: 'alta' | 'media' | 'desempenho'
  ) => void;
}

export function buildFootballStadium(options: {
  renderer: THREE.WebGLRenderer;
  homePrimaryHex?: string;
  homeSecondaryHex?: string;
  awayPrimaryHex?: string;
  homeShortName?: string;
  awayShortName?: string;
  stadiumLabel?: string;
  quality?: 'alta' | 'media' | 'desempenho';
  isSoftwareGl?: boolean;
  styleMode?: 'ps1_retro' | 'modern';
}): StadiumBuildResult {
  const {
    renderer,
    homePrimaryHex = '#10b981',
    homeSecondaryHex = '#f59e0b',
    awayPrimaryHex = '#38bdf8',
    homeShortName = 'CASA',
    awayShortName = 'VIS',
    stadiumLabel = 'ARENA BRASIL',
    quality = 'alta',
    isSoftwareGl = false,
  } = options;

  const stadiumGroup = new THREE.Group();

  // Procedural twilight night stadium sky dome
  const skyTex = createSkyDomeTexture();
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(285, 28, 18),
    new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  stadiumGroup.add(skyDome);

  // Outer stadium concourse ground
  const outerGround = new THREE.Mesh(
    new THREE.CircleGeometry(240, 48),
    new THREE.MeshStandardMaterial({
      color: 0x09131d,
      roughness: 0.94,
      metalness: 0.08,
    })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = !isSoftwareGl;
  stadiumGroup.add(outerGround);

  // Lush PES 2 broadcast grass pitch + subtle mowed roughness map
  const pitchTotalLength = 121;
  const pitchTotalWidth = 80;
  const pitchTex = createPitchTexture(renderer, 105, 68, 'modern', quality);
  const pitchRoughTex = createPitchRoughnessTexture(renderer);
  const pitchMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(pitchTotalLength, pitchTotalWidth),
    new THREE.MeshStandardMaterial({
      map: pitchTex,
      roughnessMap: pitchRoughTex,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0;
  pitchMesh.receiveShadow = !isSoftwareGl;
  stadiumGroup.add(pitchMesh);

  // Static Geometry Batching helper (cuts ~250 static stadium draw calls down to ~15)
  const staticBuckets = new Map<
    THREE.Material,
    { geometries: THREE.BufferGeometry[]; castShadow: boolean }
  >();
  const _batchPos = new THREE.Vector3();
  const _batchQuat = new THREE.Quaternion();
  const _batchEuler = new THREE.Euler();
  const _batchScale = new THREE.Vector3(1, 1, 1);
  const _batchMat4 = new THREE.Matrix4();
  const _parentQuat = new THREE.Quaternion();
  const _parentEuler = new THREE.Euler();
  const _parentMat4 = new THREE.Matrix4();

  const pushStaticGeo = (
    rawGeo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    castShadow = false,
    parentMatrix?: THREE.Matrix4
  ) => {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
    if (g !== rawGeo) rawGeo.dispose();
    _batchPos.set(x, y, z);
    _batchEuler.set(rx, ry, rz);
    _batchQuat.setFromEuler(_batchEuler);
    _batchMat4.compose(_batchPos, _batchQuat, _batchScale);
    if (parentMatrix) {
      _batchMat4.premultiply(parentMatrix);
    }
    g.applyMatrix4(_batchMat4);

    let bucket = staticBuckets.get(mat);
    if (!bucket) {
      bucket = { geometries: [], castShadow };
      staticBuckets.set(mat, bucket);
    } else if (castShadow) {
      bucket.castShadow = true;
    }
    bucket.geometries.push(g);
  };

  // Pro Goals with Ground Stanchion Bars, Tension Poles & Diamond Mesh Ripple Nets
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.35,
  });
  const stanchionMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.32,
    metalness: 0.65,
  });
  const netTex = createGoalNetTexture(renderer);
  const buildNetMaterial = (repX: number, repY: number) => {
    const t = netTex.clone();
    t.needsUpdate = true;
    t.repeat.set(repX, repY);
    return new THREE.MeshBasicMaterial({
      map: t,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  };
  const netBackMat = buildNetMaterial(7, 2.5);
  const netRoofMat = buildNetMaterial(2.5, 7);
  const netSideMat = buildNetMaterial(2.5, 2.5);
  netTex.dispose();

  interface GoalNetRig {
    sideSign: -1 | 1;
    netBackGeo: THREE.PlaneGeometry;
    netBackBase: Float32Array;
    netRoofGeo: THREE.PlaneGeometry;
    netRoofBase: Float32Array;
    netSideLGeo: THREE.PlaneGeometry;
    netSideLBase: Float32Array;
    netSideRGeo: THREE.PlaneGeometry;
    netSideRBase: Float32Array;
    rippleTime: number;
    rippleStrength: number;
    impactX: number;
    impactZ: number;
    impactY: number;
    dirX: number;
    dirY: number;
    dirZ: number;
  }
  const goalNetRigs: GoalNetRig[] = [];

  const buildGoal = (sideSign: -1 | 1) => {
    const goalGroup = new THREE.Group();
    const xLine = sideSign * 52.5;
    const goalWidth = 7.32;
    const goalHeight = 2.44;
    const goalDepth = 2.4;

    pushStaticGeo(new THREE.CylinderGeometry(0.085, 0.085, goalHeight, 12), postMat, xLine, goalHeight / 2, -goalWidth / 2, 0, 0, 0, !isSoftwareGl);
    pushStaticGeo(new THREE.CylinderGeometry(0.085, 0.085, goalHeight, 12), postMat, xLine, goalHeight / 2, goalWidth / 2, 0, 0, 0, !isSoftwareGl);
    pushStaticGeo(new THREE.CylinderGeometry(0.085, 0.085, goalWidth + 0.17, 12), postMat, xLine, goalHeight, 0, Math.PI / 2, 0, 0, !isSoftwareGl);

    // Rear support stanchions + ground tension bars
    pushStaticGeo(new THREE.CylinderGeometry(0.045, 0.045, goalHeight, 8), stanchionMat, xLine + sideSign * goalDepth, goalHeight / 2, -goalWidth / 2);
    pushStaticGeo(new THREE.CylinderGeometry(0.045, 0.045, goalHeight, 8), stanchionMat, xLine + sideSign * goalDepth, goalHeight / 2, goalWidth / 2);
    pushStaticGeo(new THREE.CylinderGeometry(0.045, 0.045, goalWidth, 8), stanchionMat, xLine + sideSign * goalDepth, goalHeight, 0, Math.PI / 2);
    pushStaticGeo(new THREE.CylinderGeometry(0.042, 0.042, goalWidth, 8), stanchionMat, xLine + sideSign * goalDepth, 0.045, 0, Math.PI / 2);
    pushStaticGeo(new THREE.CylinderGeometry(0.045, 0.045, goalDepth, 8), stanchionMat, xLine + sideSign * (goalDepth / 2), goalHeight, -goalWidth / 2, 0, 0, Math.PI / 2);
    pushStaticGeo(new THREE.CylinderGeometry(0.045, 0.045, goalDepth, 8), stanchionMat, xLine + sideSign * (goalDepth / 2), goalHeight, goalWidth / 2, 0, 0, Math.PI / 2);
    pushStaticGeo(new THREE.CylinderGeometry(0.04, 0.04, goalDepth, 8), stanchionMat, xLine + sideSign * (goalDepth / 2), 0.045, -goalWidth / 2, 0, 0, Math.PI / 2);
    pushStaticGeo(new THREE.CylinderGeometry(0.04, 0.04, goalDepth, 8), stanchionMat, xLine + sideSign * (goalDepth / 2), 0.045, goalWidth / 2, 0, 0, Math.PI / 2);

    const netBackGeo = new THREE.PlaneGeometry(goalWidth, goalHeight, 18, 9);
    const netBack = new THREE.Mesh(netBackGeo, netBackMat);
    netBack.rotation.y = Math.PI / 2;
    netBack.position.set(xLine + sideSign * goalDepth, goalHeight / 2, 0);

    const netRoofGeo = new THREE.PlaneGeometry(goalDepth, goalWidth, 8, 18);
    const netRoof = new THREE.Mesh(netRoofGeo, netRoofMat);
    netRoof.rotation.x = Math.PI / 2;
    netRoof.position.set(xLine + sideSign * (goalDepth / 2), goalHeight, 0);

    const netSideLGeo = new THREE.PlaneGeometry(goalDepth, goalHeight, 8, 9);
    const netSideL = new THREE.Mesh(netSideLGeo, netSideMat);
    netSideL.position.set(xLine + sideSign * (goalDepth / 2), goalHeight / 2, -goalWidth / 2);

    const netSideRGeo = new THREE.PlaneGeometry(goalDepth, goalHeight, 8, 9);
    const netSideR = new THREE.Mesh(netSideRGeo, netSideMat);
    netSideR.position.set(xLine + sideSign * (goalDepth / 2), goalHeight / 2, goalWidth / 2);

    goalNetRigs.push({
      sideSign,
      netBackGeo,
      netBackBase: Float32Array.from(netBackGeo.attributes.position.array as Float32Array),
      netRoofGeo,
      netRoofBase: Float32Array.from(netRoofGeo.attributes.position.array as Float32Array),
      netSideLGeo,
      netSideLBase: Float32Array.from(netSideLGeo.attributes.position.array as Float32Array),
      netSideRGeo,
      netSideRBase: Float32Array.from(netSideRGeo.attributes.position.array as Float32Array),
      rippleTime: 0,
      rippleStrength: 0,
      impactX: 0,
      impactZ: 0,
      impactY: 1.1,
      dirX: sideSign,
      dirY: 0.15,
      dirZ: 0,
    });

    goalGroup.add(netBack, netRoof, netSideL, netSideR);
    return goalGroup;
  };
  stadiumGroup.add(buildGoal(-1), buildGoal(1));

  const triggerGoalNetRipple = (
    goalXSign: -1 | 1,
    impactZ: number,
    impactY: number,
    vx = 0,
    vy = 0,
    vz = 0,
    impactX = 0
  ) => {
    const rig = goalNetRigs.find((r) => r.sideSign === goalXSign);
    if (!rig) return;
    const speed = Math.hypot(vx, vy, vz);
    // Power curve: gentle tap-in moves net lightly (~0.32), thunderbolt surges up to ~1.45
    const targetStrength =
      speed > 0.5 ? Math.max(0.28, Math.min(1.48, 0.28 + speed / 21)) : 0.85;
    rig.rippleTime = 0;
    rig.rippleStrength = Math.max(rig.rippleStrength * 0.6, targetStrength);
    rig.impactZ = Math.max(-3.55, Math.min(3.55, impactZ));
    rig.impactY = Math.max(0.18, Math.min(2.38, impactY));

    const goalCenterX = goalXSign * (52.5 + 1.2);
    rig.impactX = impactX !== 0 ? Math.max(-1.15, Math.min(1.15, impactX - goalCenterX)) : goalXSign * 0.9;

    if (speed > 0.5) {
      rig.dirX = vx / speed;
      rig.dirY = vy / speed;
      rig.dirZ = vz / speed;
    } else {
      rig.dirX = goalXSign;
      rig.dirY = 0.15;
      rig.dirZ = 0;
    }
  };

  const updateGoalNets = (dt: number) => {
    for (let r = 0; r < goalNetRigs.length; r++) {
      const rig = goalNetRigs[r];
      if (rig.rippleStrength <= 0.002) continue;

      rig.rippleTime += dt;
      // Natural damped rope-mesh recovery back to rest geometry
      rig.rippleStrength = Math.max(0, rig.rippleStrength * Math.exp(-2.15 * dt));
      const amp = rig.rippleStrength;
      const t = rig.rippleTime;
      const settle = Math.exp(-1.7 * t);

      // 1. Back Net (rotation.y = +PI/2 => local x -> -worldZ, local y -> worldY - 1.22, local z -> +worldX)
      const backPos = rig.netBackGeo.attributes.position as THREE.BufferAttribute;
      const backArr = backPos.array as Float32Array;
      const backBase = rig.netBackBase;
      const dirPush = rig.sideSign > 0 ? 1 : -1;
      const backFollowZ = rig.dirZ * 0.22;

      for (let i = 0; i < backPos.count; i++) {
        const bx = backBase[i * 3];
        const by = backBase[i * 3 + 1];
        const bz = backBase[i * 3 + 2];
        // Pinned along top bar & bottom ground tension bar & side stanchions
        const edgeMask =
          Math.max(0, 1 - Math.pow(Math.abs(bx) / 3.66, 2)) *
          Math.max(0, 1 - Math.pow(Math.abs(by) / 1.22, 2));
        const worldZAtVert = -bx;
        const worldYAtVert = by + 1.22;
        const d = Math.hypot(worldZAtVert - rig.impactZ, worldYAtVert - rig.impactY);
        const pocketBulge = Math.exp(-d * 0.62) * 0.56 * settle;
        const rippleWave = Math.sin(t * 22 - d * 2.5) * 0.28 * Math.exp(-d * 0.35);
        const pushAmt = amp * edgeMask * (pocketBulge + rippleWave);
        backArr[i * 3] = bx - backFollowZ * pushAmt;
        backArr[i * 3 + 1] = by + rig.dirY * pushAmt * 0.16;
        backArr[i * 3 + 2] = bz + dirPush * pushAmt;
      }
      backPos.needsUpdate = true;

      // 2. Top Roof Net (rotation.x = +PI/2 => local x -> worldX-center, local y -> worldZ, local z -> -worldY)
      const roofPos = rig.netRoofGeo.attributes.position as THREE.BufferAttribute;
      const roofArr = roofPos.array as Float32Array;
      const roofBase = rig.netRoofBase;
      const roofImpactFactor =
        rig.impactY > 1.75 ? 1.0 : Math.max(0.28, (rig.impactY / 2.44) * 0.72);
      for (let i = 0; i < roofPos.count; i++) {
        const rx = roofBase[i * 3];
        const ry = roofBase[i * 3 + 1];
        const rz = roofBase[i * 3 + 2];
        const edgeMask =
          Math.max(0, 1 - Math.pow(Math.abs(ry) / 3.66, 2)) *
          Math.max(0, 1 - Math.pow(Math.abs(rx) / 1.2, 2));
        const d = Math.hypot(rx - rig.impactX, ry - rig.impactZ);
        // Negative local z lifts roof net upward cleanly
        const liftBulge = Math.exp(-d * 0.7) * 0.34 * settle * roofImpactFactor;
        const wave = Math.sin(t * 19 - d * 2.2) * 0.18;
        roofArr[i * 3 + 2] = rz - amp * edgeMask * (liftBulge + wave * roofImpactFactor);
      }
      roofPos.needsUpdate = true;

      // 3. Left Side Net (-Z at z = -3.66, unrotated: local x -> X, y -> Y, z -> Z)
      const sideLPos = rig.netSideLGeo.attributes.position as THREE.BufferAttribute;
      const sideLArr = sideLPos.array as Float32Array;
      const sideLBase = rig.netSideLBase;
      const leftImpactWeight =
        rig.impactZ < -2.1 ? 1.0 : rig.dirZ < -0.18 ? 0.65 : 0.24;
      for (let i = 0; i < sideLPos.count; i++) {
        const sx = sideLBase[i * 3];
        const sy = sideLBase[i * 3 + 1];
        const sz = sideLBase[i * 3 + 2];
        const edgeMask =
          Math.max(0, 1 - Math.pow(Math.abs(sx) / 1.2, 2)) *
          Math.max(0, 1 - Math.pow(Math.abs(sy) / 1.22, 2));
        const d = Math.hypot(sx - rig.impactX, sy + 1.22 - rig.impactY);
        const bulge = Math.exp(-d * 0.75) * 0.38 * settle;
        const wave = Math.sin(t * 20 - d * 2.3) * 0.16;
        // Outward is -Z
        sideLArr[i * 3 + 2] = sz - amp * edgeMask * leftImpactWeight * (bulge + wave);
      }
      sideLPos.needsUpdate = true;

      // 4. Right Side Net (+Z at z = +3.66, outward is +Z)
      const sideRPos = rig.netSideRGeo.attributes.position as THREE.BufferAttribute;
      const sideRArr = sideRPos.array as Float32Array;
      const sideRBase = rig.netSideRBase;
      const rightImpactWeight =
        rig.impactZ > 2.1 ? 1.0 : rig.dirZ > 0.18 ? 0.65 : 0.24;
      for (let i = 0; i < sideRPos.count; i++) {
        const sx = sideRBase[i * 3];
        const sy = sideRBase[i * 3 + 1];
        const sz = sideRBase[i * 3 + 2];
        const edgeMask =
          Math.max(0, 1 - Math.pow(Math.abs(sx) / 1.2, 2)) *
          Math.max(0, 1 - Math.pow(Math.abs(sy) / 1.22, 2));
        const d = Math.hypot(sx - rig.impactX, sy + 1.22 - rig.impactY);
        const bulge = Math.exp(-d * 0.75) * 0.38 * settle;
        const wave = Math.sin(t * 20 - d * 2.3) * 0.16;
        sideRArr[i * 3 + 2] = sz + amp * edgeMask * rightImpactWeight * (bulge + wave);
      }
      sideRPos.needsUpdate = true;

      if (rig.rippleStrength <= 0.002) {
        rig.rippleStrength = 0;
        backArr.set(backBase);
        backPos.needsUpdate = true;
        roofArr.set(roofBase);
        roofPos.needsUpdate = true;
        sideLArr.set(sideLBase);
        sideLPos.needsUpdate = true;
        sideRArr.set(sideRBase);
        sideRPos.needsUpdate = true;
      }
    }
  };

  // Club-colored Corner Flags with animated cloth pivot
  const cornerFlagCloths: THREE.Mesh[] = [];
  const flagMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(homeSecondaryHex),
    roughness: 0.48,
    side: THREE.DoubleSide,
  });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const poleBaseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  const clothGeoShared = new THREE.PlaneGeometry(0.42, 0.28, 4, 2);
  clothGeoShared.translate(0.21, 0, 0);
  [
    [-52.5, -34],
    [52.5, -34],
    [-52.5, 34],
    [52.5, 34],
  ].forEach(([cx, cz]) => {
    pushStaticGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 8), poleBaseMat, cx, 0.03, cz);
    pushStaticGeo(new THREE.CylinderGeometry(0.028, 0.032, 1.45, 8), poleMat, cx, 0.72, cz);
    const flag = new THREE.Mesh(clothGeoShared, flagMat);
    flag.position.set(cx, 1.28, cz);
    cornerFlagCloths.push(flag);
    stadiumGroup.add(flag);
  });

  // Team Dugouts / Technical Benches along Far Touchline (-Z)
  const dugoutFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.78,
  });
  const dugoutGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
  });
  const pushDugout = (xCenter: number, seatHex: string) => {
    const pMat = new THREE.Matrix4().makeTranslation(xCenter, 0, -37.1);
    const seatMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(seatHex),
      roughness: 0.55,
      metalness: 0.08,
    });
    pushStaticGeo(new THREE.BoxGeometry(9.2, 0.12, 2.2), dugoutFrameMat, 0, 0.06, 0, 0, 0, 0, false, pMat);
    pushStaticGeo(new THREE.BoxGeometry(9.0, 2.05, 0.08), dugoutGlassMat, 0, 1.08, -1.0, 0, 0, 0, false, pMat);
    pushStaticGeo(new THREE.BoxGeometry(9.2, 0.09, 2.3), dugoutGlassMat, 0, 2.15, 0.05, 0.12, 0, 0, false, pMat);
    pushStaticGeo(new THREE.BoxGeometry(0.08, 2.05, 2.1), dugoutGlassMat, -4.5, 1.08, 0, 0, 0, 0, false, pMat);
    pushStaticGeo(new THREE.BoxGeometry(0.08, 2.05, 2.1), dugoutGlassMat, 4.5, 1.08, 0, 0, 0, 0, false, pMat);

    for (let s = 0; s < 7; s++) {
      pushStaticGeo(new THREE.BoxGeometry(0.68, 0.65, 0.56), seatMat, -3.45 + s * 1.15, 0.52, -0.32, 0, 0, 0, false, pMat);
    }
  };
  pushDugout(-12.5, homePrimaryHex);
  pushDugout(12.5, awayPrimaryHex);

  // Animated Digital Perimeter LED Ad Boards
  const ledTex = createLedBoardTexture(
    renderer,
    stadiumLabel.toUpperCase(),
    homePrimaryHex,
    homeSecondaryHex,
    `${homeShortName.toUpperCase()} × ${awayShortName.toUpperCase()}`
  );
  ledTex.repeat.set(3, 1);
  const ledMat = new THREE.MeshStandardMaterial({
    map: ledTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: ledTex,
    emissiveIntensity: 0.72,
    roughness: 0.35,
  });
  const ledBackMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.6,
    metalness: 0.55,
  });
  const boardZ = 39.2;
  const boardX = 59.0;
  pushStaticGeo(new THREE.BoxGeometry(116, 1.18, 0.36), ledMat, 0, 0.59, -boardZ);
  pushStaticGeo(new THREE.BoxGeometry(116, 1.18, 0.36), ledBackMat, 0, 0.59, boardZ);
  pushStaticGeo(new THREE.BoxGeometry(0.36, 1.18, 76), ledMat, -boardX, 0.59, 0);
  pushStaticGeo(new THREE.BoxGeometry(0.36, 1.18, 76), ledMat, boardX, 0.59, 0);

  // =========================================================================
  // 360° TWO-TIER ARCHITECTURAL BOWL, CORNERS, STAIR AISLES, ROOF & TRUSSES
  // =========================================================================
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x1b2636,
    roughness: 0.88,
    metalness: 0.12,
  });
  const aisleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.8,
    metalness: 0.1,
  });
  const seatLowerMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(homePrimaryHex).multiplyScalar(0.68),
    roughness: 0.65,
    metalness: 0.08,
  });
  const seatUpperMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(homeSecondaryHex).lerp(new THREE.Color(homePrimaryHex), 0.55).multiplyScalar(0.58),
    roughness: 0.68,
    metalness: 0.08,
  });
  const fasciaMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(homePrimaryHex),
    emissive: new THREE.Color(homePrimaryHex),
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const roofOuterMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.68,
  });
  const roofInnerMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x1e3a5f,
    emissiveIntensity: 0.18,
    roughness: 0.25,
    metalness: 0.2,
    transparent: true,
    opacity: 0.72,
  });
  const roofRimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(homeSecondaryHex),
    emissive: new THREE.Color(homeSecondaryHex),
    emissiveIntensity: 0.28,
    roughness: 0.3,
    metalness: 0.45,
  });
  const steelTrussMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.38,
    metalness: 0.82,
  });
  const barrierGlassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.24,
  });
  const lightStripMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });

  // Track spectator seat rows for placing the instanced crowd cleanly on real tiers!
  interface CrowdSlot {
    x: number;
    y: number;
    z: number;
    rotY: number;
    sector: 'home' | 'away';
  }
  const crowdSlots: CrowdSlot[] = [];

  const pushMainStand = (
    w: number,
    x: number,
    z: number,
    rotY: number,
    isAwayEnd: boolean,
    isCameraSide = false
  ) => {
    _parentEuler.set(0, rotY, 0);
    _parentQuat.setFromEuler(_parentEuler);
    _parentMat4.compose(_batchPos.set(x, 0, z), _parentQuat, _batchScale);

    // Front concrete pitch wall + tempered glass safety barrier
    pushStaticGeo(new THREE.BoxGeometry(w, 1.35, 1.0), concreteMat, 0, 0.67, 0.5, 0, 0, 0, false, _parentMat4);
    pushStaticGeo(new THREE.BoxGeometry(w, 0.95, 0.08), barrierGlassMat, 0, 1.82, 0.1, 0, 0, 0, false, _parentMat4);

    // Lower Tier (7 stepped rows)
    const lowerRows = 7;
    for (let s = 0; s < lowerRows; s++) {
      const stepZ = -0.8 - s * 1.95;
      const stepY = 1.45 + s * 0.95;
      pushStaticGeo(new THREE.BoxGeometry(w, 0.96, 1.98), concreteMat, 0, stepY - 0.48, stepZ, 0, 0, 0, false, _parentMat4);
      pushStaticGeo(new THREE.BoxGeometry(w, 0.2, 1.35), seatLowerMat, 0, stepY + 0.08, stepZ - 0.1, 0, 0, 0, false, _parentMat4);
    }

    // Stairwell Aisles cutting vertically through lower tier
    const aisleCount = w > 100 ? 6 : 4;
    for (let a = 0; a < aisleCount; a++) {
      const ax = -w * 0.4 + (a / (aisleCount - 1)) * w * 0.8;
      pushStaticGeo(new THREE.BoxGeometry(1.5, 0.3, 14.2), aisleMat, ax, 4.45, -7.2, 0.44, 0, 0, false, _parentMat4);
    }

    // Glowing Club Ribbon Fascia between Lower & Upper Tier
    pushStaticGeo(new THREE.BoxGeometry(w, 1.25, 0.6), fasciaMat, 0, 8.85, -14.1, 0, 0, 0, false, _parentMat4);

    // Upper Tier (6 steeper stepped rows)
    const upperRows = 6;
    for (let s = 0; s < upperRows; s++) {
      const stepZ = -15.4 - s * 1.9;
      const stepY = 10.1 + s * 1.12;
      pushStaticGeo(new THREE.BoxGeometry(w, 1.15, 1.94), concreteMat, 0, stepY - 0.56, stepZ, 0, 0, 0, false, _parentMat4);
      pushStaticGeo(new THREE.BoxGeometry(w, 0.2, 1.35), seatUpperMat, 0, stepY + 0.08, stepZ - 0.1, 0, 0, 0, false, _parentMat4);
    }

    // Rear Concourse Wall + Exterior Stadium Shell
    pushStaticGeo(new THREE.BoxGeometry(w + 2, 19.5, 2.2), concreteMat, 0, 9.75, -27.2, 0, 0, 0, false, _parentMat4);

    // Cantilevered Steel Roof + Inner Translucent Canopy + Under-roof Floodlight Bars
    const roofBackShift = isCameraSide ? -7.5 : 0;
    const roofHeightBoost = isCameraSide ? 2.5 : 0;
    pushStaticGeo(new THREE.BoxGeometry(w + 2.4, 0.65, 17.5), roofOuterMat, 0, 21.8 + roofHeightBoost, -19.2 + roofBackShift, 0.09, 0, 0, false, _parentMat4);
    if (!isCameraSide) {
      pushStaticGeo(new THREE.BoxGeometry(w + 1.8, 0.25, 9.2), roofInnerMat, 0, 20.75, -6.8, 0.09, 0, 0, false, _parentMat4);
      pushStaticGeo(new THREE.BoxGeometry(w + 2.4, 0.42, 0.55), roofRimMat, 0, 20.32, -2.2, 0, 0, 0, false, _parentMat4);
    }

    // Roof Steel Truss Ribs
    const trussCount = w > 100 ? 9 : 6;
    for (let t = 0; t < trussCount; t++) {
      const tx = -w * 0.46 + (t / (trussCount - 1)) * w * 0.92;
      pushStaticGeo(
        new THREE.BoxGeometry(0.45, 0.9, isCameraSide ? 17.5 : 25.5),
        steelTrussMat,
        tx,
        21.2 + roofHeightBoost,
        (isCameraSide ? -19.2 : -14.8) + roofBackShift * 0.6,
        0.09,
        0,
        0,
        false,
        _parentMat4
      );
    }

    // Under-roof LED Stadium Light Strips
    const stripCount = w > 100 ? 6 : 4;
    for (let l = 0; l < stripCount; l++) {
      const lx = -w * 0.38 + (l / (stripCount - 1)) * w * 0.76;
      pushStaticGeo(
        new THREE.BoxGeometry(4.2, 0.35, 0.65),
        lightStripMat,
        lx,
        20.1 + roofHeightBoost,
        isCameraSide ? -11.5 : -3.1,
        0.42,
        0,
        0,
        false,
        _parentMat4
      );
    }

    // Generate crowd slots in world coordinates along all lower + upper rows
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const toWorld = (lx: number, ly: number, lz: number) => ({
      x: x + lx * cosR + lz * sinR,
      y: ly,
      z: z - lx * sinR + lz * cosR,
    });

    const cols = Math.floor(w / 1.18);
    for (let s = 0; s < lowerRows; s++) {
      const lz = -0.8 - s * 1.95;
      const ly = 1.45 + s * 0.95 + 0.52;
      for (let c = 0; c < cols; c++) {
        if ((c + s) % 14 === 0) continue;
        const lx = -w * 0.48 + (c / Math.max(1, cols - 1)) * w * 0.96;
        const wp = toWorld(lx, ly, lz);
        crowdSlots.push({
          x: wp.x,
          y: wp.y,
          z: wp.z,
          rotY,
          sector: isAwayEnd && lx > 0 ? 'away' : 'home',
        });
      }
    }
    for (let s = 0; s < upperRows; s++) {
      const lz = -15.4 - s * 1.9;
      const ly = 10.1 + s * 1.12 + 0.52;
      for (let c = 0; c < cols; c += 1) {
        if ((c + s) % 13 === 0) continue;
        const lx = -w * 0.48 + (c / Math.max(1, cols - 1)) * w * 0.96;
        const wp = toWorld(lx, ly, lz);
        crowdSlots.push({
          x: wp.x,
          y: wp.y,
          z: wp.z,
          rotY,
          sector: isAwayEnd ? 'away' : 'home',
        });
      }
    }
  };

  // Place stands tight around the touchline/goal-line perimeter
  const standZ = 43.0;
  const standX = 63.0;
  pushMainStand(118, 0, -standZ, 0, false, false);
  pushMainStand(118, 0, standZ, Math.PI, false, true);
  pushMainStand(78, -standX, 0, Math.PI / 2, false, false);
  pushMainStand(78, standX, 0, -Math.PI / 2, true, false);

  // Curved 45-degree Corner Quadrants closing all 4 stadium corners!
  const cornerDefs: [number, number, number, boolean][] = [
    [-60.5, -40.5, Math.PI * 0.25, false],
    [60.5, -40.5, -Math.PI * 0.25, true],
    [-60.5, 40.5, Math.PI * 0.75, false],
    [60.5, 40.5, -Math.PI * 0.75, false],
  ];
  cornerDefs.forEach(([cx, cz, rotY, isAwayCorner]) => {
    _parentEuler.set(0, rotY, 0);
    _parentQuat.setFromEuler(_parentEuler);
    _parentMat4.compose(_batchPos.set(cx, 0, cz), _parentQuat, _batchScale);
    for (let s = 0; s < 7; s++) {
      pushStaticGeo(
        new THREE.BoxGeometry(20 + s * 1.6, 1.0, 2.0),
        s % 2 === 0 ? seatLowerMat : concreteMat,
        0,
        1.0 + s * 0.95,
        -0.8 - s * 1.9,
        0,
        0,
        0,
        false,
        _parentMat4
      );
    }
    pushStaticGeo(new THREE.BoxGeometry(34, 17, 2.2), concreteMat, 0, 8.5, -18.5, 0, 0, 0, false, _parentMat4);
    pushStaticGeo(new THREE.BoxGeometry(36, 0.7, 20), roofOuterMat, 0, 20.5, -11.5, 0.08, 0, 0, false, _parentMat4);

    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    for (let s = 0; s < 6; s++) {
      const lz = -1.0 - s * 1.9;
      const ly = 1.65 + s * 0.95;
      for (let c = -7; c <= 7; c++) {
        const lx = c * 1.25;
        crowdSlots.push({
          x: cx + lx * cosR + lz * sinR,
          y: ly,
          z: cz - lx * sinR + lz * cosR,
          rotY,
          sector: isAwayCorner ? 'away' : 'home',
        });
      }
    }
  });

  // Giant Jumbotron Scoreboard centered above North Stand
  const jumboGroup = new THREE.Group();
  jumboGroup.position.set(0, 22.8, -66.5);
  const jumboHousing = new THREE.Mesh(
    new THREE.BoxGeometry(26, 9.8, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.75 })
  );
  const jumboTex = createJumbotronTexture(
    renderer,
    stadiumLabel,
    homeShortName,
    awayShortName,
    homePrimaryHex,
    awayPrimaryHex
  );
  const jumboScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(24.4, 8.6),
    new THREE.MeshBasicMaterial({ map: jumboTex })
  );
  jumboScreen.position.z = 0.78;
  jumboGroup.add(jumboHousing, jumboScreen);
  stadiumGroup.add(jumboGroup);

  // 4 Towering Corner Floodlight Pylons + Volumetric Light Glow Halos
  const pylonMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.82,
  });
  const floodlightMaterials: THREE.MeshBasicMaterial[] = [];
  const sharedBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
  floodlightMaterials.push(sharedBulbMat);
  const glowTex = createFloodlightGlowTexture();
  const pylonHelper = new THREE.Object3D();
  [
    [-68, -48],
    [68, -48],
    [-68, 48],
    [68, 48],
  ].forEach(([px, pz]) => {
    pylonHelper.position.set(px, 0, pz);
    pylonHelper.lookAt(0, 10, 0);
    pylonHelper.updateMatrix();

    pushStaticGeo(new THREE.CylinderGeometry(0.65, 1.25, 36, 10), pylonMat, 0, 18, 0, 0, 0, 0, false, pylonHelper.matrix);
    pushStaticGeo(new THREE.BoxGeometry(10.8, 0.7, 0.8), pylonMat, 0, 35.6, 0, 0, 0, 0, false, pylonHelper.matrix);
    pushStaticGeo(new THREE.BoxGeometry(10.2, 4.6, 1.2), pylonMat, 0, 35.8, 0, 0, 0, 0, false, pylonHelper.matrix);
    pushStaticGeo(new THREE.PlaneGeometry(9.2, 3.8), sharedBulbMat, 0, 35.8, 0.65, 0, 0, 0, false, pylonHelper.matrix);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfffbeb,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(0, 35.8, 1.2).applyMatrix4(pylonHelper.matrix);
    halo.scale.set(22, 16, 1);
    stadiumGroup.add(halo);
  });

  // Merge all static stadium buckets into minimal GPU draw calls!
  staticBuckets.forEach((bucket, mat) => {
    if (bucket.geometries.length === 0) return;
    const merged = mergeGeometries(bucket.geometries, false);
    bucket.geometries.forEach((g) => g.dispose());
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = bucket.castShadow;
    stadiumGroup.add(mesh);
  });
  staticBuckets.clear();

  // =========================================================================
  // MULTI-PART INSTANCED REALISTIC CROWD (Torso/Jerseys + Varied Heads + Flags + Camera Flashes)
  // =========================================================================
  const maxCrowd = quality === 'alta' ? 2400 : quality === 'media' ? 1200 : 550;
  // Deterministic shuffle/stride across all real stadium tier slots
  const stride = Math.max(1, Math.floor(crowdSlots.length / maxCrowd));
  const selectedSlots: CrowdSlot[] = [];
  for (let i = 0; i < crowdSlots.length && selectedSlots.length < maxCrowd; i += stride) {
    selectedSlots.push(crowdSlots[i]);
  }
  const crowdCount = selectedSlots.length;

  const torsoGeo = new THREE.BoxGeometry(0.56, 0.66, 0.34);
  const headGeo = new THREE.SphereGeometry(0.17, 7, 6);
  const torsoMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.04,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.02,
  });

  const crowdMesh = new THREE.InstancedMesh(torsoGeo, torsoMat, crowdCount);
  const crowdHeadMesh = new THREE.InstancedMesh(headGeo, headMat, crowdCount);
  const crowdBasePositions = new Float32Array(crowdCount * 3);
  const crowdRotations = new Float32Array(crowdCount);
  const crowdScales = new Float32Array(crowdCount);

  const dummy = new THREE.Object3D();
  const cHome1 = new THREE.Color(homePrimaryHex);
  const cHome2 = new THREE.Color(homeSecondaryHex);
  const cAway = new THREE.Color(awayPrimaryHex);
  const cDark = new THREE.Color('#1e293b');
  const cLight = new THREE.Color('#e2e8f0');
  const skinColors = [
    new THREE.Color('#f1c29b'),
    new THREE.Color('#d99b6c'),
    new THREE.Color('#b67850'),
    new THREE.Color('#8c5534'),
    new THREE.Color('#5a3620'),
  ];

  for (let i = 0; i < crowdCount; i++) {
    const sl = selectedSlots[i];
    const jitterX = (hash2d(i, 5.1) - 0.5) * 0.24;
    const jitterZ = (hash2d(i, 9.3) - 0.5) * 0.16;
    const sx = sl.x + jitterX;
    const sy = sl.y;
    const sz = sl.z + jitterZ;
    const sc = 0.88 + hash2d(i, 13.7) * 0.26;

    crowdBasePositions[i * 3] = sx;
    crowdBasePositions[i * 3 + 1] = sy;
    crowdBasePositions[i * 3 + 2] = sz;
    crowdRotations[i] = sl.rotY;
    crowdScales[i] = sc;

    dummy.position.set(sx, sy, sz);
    dummy.rotation.set(0, sl.rotY, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    crowdMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(sx, sy + 0.49 * sc, sz);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    crowdHeadMesh.setMatrixAt(i, dummy.matrix);

    const rColor = hash2d(i, 31.4);
    const tint =
      sl.sector === 'away' && rColor < 0.72
        ? cAway
        : rColor < 0.54
          ? cHome1
          : rColor < 0.78
            ? cHome2
            : rColor < 0.9
              ? cLight
              : cDark;
    crowdMesh.setColorAt(i, tint);

    const skinTint = skinColors[i % skinColors.length];
    crowdHeadMesh.setColorAt(i, skinTint);
  }
  crowdMesh.instanceMatrix.needsUpdate = true;
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  crowdMesh.computeBoundingSphere();
  crowdMesh.frustumCulled = false;

  crowdHeadMesh.instanceMatrix.needsUpdate = true;
  if (crowdHeadMesh.instanceColor) crowdHeadMesh.instanceColor.needsUpdate = true;
  crowdHeadMesh.computeBoundingSphere();
  crowdHeadMesh.frustumCulled = false;

  stadiumGroup.add(crowdMesh, crowdHeadMesh);

  // Supporter Waving Flags in Stands behind Goals & Ultras Sector
  const flagCount = quality === 'alta' ? 36 : quality === 'media' ? 20 : 8;
  const supFlagGeo = new THREE.PlaneGeometry(1.7, 1.05);
  supFlagGeo.translate(0.85, 0.5, 0);
  const supFlagMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const supFlagMesh = new THREE.InstancedMesh(supFlagGeo, supFlagMat, flagCount);
  const supFlagPositions = new Float32Array(flagCount * 3);
  const supFlagBaseRot = new Float32Array(flagCount);
  for (let i = 0; i < flagCount; i++) {
    const slotIdx = Math.min(
      crowdCount - 1,
      Math.floor((i / flagCount) * crowdCount)
    );
    const sx = crowdBasePositions[slotIdx * 3];
    const sy = crowdBasePositions[slotIdx * 3 + 1] + 0.95;
    const sz = crowdBasePositions[slotIdx * 3 + 2];
    const rY = crowdRotations[slotIdx];
    supFlagPositions[i * 3] = sx;
    supFlagPositions[i * 3 + 1] = sy;
    supFlagPositions[i * 3 + 2] = sz;
    supFlagBaseRot[i] = rY;
    dummy.position.set(sx, sy, sz);
    dummy.rotation.set(0, rY, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    supFlagMesh.setMatrixAt(i, dummy.matrix);
    supFlagMesh.setColorAt(
      i,
      selectedSlots[slotIdx]?.sector === 'away' ? cAway : i % 2 === 0 ? cHome1 : cHome2
    );
  }
  supFlagMesh.instanceMatrix.needsUpdate = true;
  if (supFlagMesh.instanceColor) supFlagMesh.instanceColor.needsUpdate = true;
  supFlagMesh.computeBoundingSphere();
  supFlagMesh.frustumCulled = false;
  stadiumGroup.add(supFlagMesh);

  // Stadium Camera Flashes across Stands (twinkle gently, surge on goals!)
  const flashCount = quality === 'desempenho' ? 28 : 76;
  const flashGeo = new THREE.BufferGeometry();
  const flashPos = new Float32Array(flashCount * 3);
  for (let i = 0; i < flashCount; i++) {
    const slotIdx = Math.min(crowdCount - 1, Math.floor(hash2d(i, 88.2) * crowdCount));
    flashPos[i * 3] = crowdBasePositions[slotIdx * 3];
    flashPos[i * 3 + 1] = crowdBasePositions[slotIdx * 3 + 1] + 0.7;
    flashPos[i * 3 + 2] = crowdBasePositions[slotIdx * 3 + 2];
  }
  flashGeo.setAttribute('position', new THREE.BufferAttribute(flashPos, 3));
  const flashTex = createFlashSparkleTexture();
  const flashMat = new THREE.PointsMaterial({
    size: 1.5,
    map: flashTex,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    color: 0xffffff,
  });
  const flashPoints = new THREE.Points(flashGeo, flashMat);
  flashPoints.frustumCulled = false;
  stadiumGroup.add(flashPoints);

  let crowdAnimAccum = 0;
  let flagAnimAccum = 0;
  let crowdSliceOffset = 0;
  let flashTimer = 0;
  const updateAtmosphere = (
    dt: number,
    elapsedSec: number,
    isGoalCelebration: boolean,
    isSoftware: boolean,
    qual: 'alta' | 'media' | 'desempenho'
  ) => {
    if (typeof document !== 'undefined' && document.hidden) return;
    // Scroll LED ad boards gently
    ledTex.offset.x = (ledTex.offset.x + dt * 0.032) % 1;

    // Gentle wind ripple on corner flags
    if (qual !== 'desempenho') {
      for (let c = 0; c < cornerFlagCloths.length; c++) {
        cornerFlagCloths[c].rotation.y = Math.sin(elapsedSec * 5.2 + c * 1.3) * 0.22;
      }
    }

    // Supporter flags waving (throttled ~20fps)
    flagAnimAccum += dt;
    if (flagAnimAccum >= 0.05 && (qual !== 'desempenho' || isGoalCelebration)) {
      flagAnimAccum = 0;
      const flagSpeed = isGoalCelebration ? 11.5 : 3.4;
      const flagTilt = isGoalCelebration ? 0.52 : 0.22;
      for (let i = 0; i < flagCount; i++) {
        const fx = supFlagPositions[i * 3];
        const fy = supFlagPositions[i * 3 + 1];
        const fz = supFlagPositions[i * 3 + 2];
        const wave = Math.sin(elapsedSec * flagSpeed + i * 0.9) * flagTilt;
        dummy.position.set(fx, fy + (isGoalCelebration ? Math.abs(wave) * 0.45 : 0), fz);
        dummy.rotation.set(wave * 0.45, supFlagBaseRot[i] + wave * 0.7, wave * 0.35);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        supFlagMesh.setMatrixAt(i, dummy.matrix);
      }
      supFlagMesh.instanceMatrix.needsUpdate = true;
    }

    // Stadium camera flashes twinkle
    flashTimer += dt;
    if (flashTimer >= (isGoalCelebration ? 0.065 : 0.25)) {
      flashTimer = 0;
      const posAttr = flashGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const updates = isGoalCelebration ? 16 : 4;
      for (let u = 0; u < updates; u++) {
        const fIdx = Math.floor(Math.random() * flashCount);
        const slotIdx = Math.floor(Math.random() * crowdCount);
        arr[fIdx * 3] = crowdBasePositions[slotIdx * 3];
        arr[fIdx * 3 + 1] = crowdBasePositions[slotIdx * 3 + 1] + 0.65;
        arr[fIdx * 3 + 2] = crowdBasePositions[slotIdx * 3 + 2];
      }
      posAttr.needsUpdate = true;
      flashMat.opacity = isGoalCelebration ? 0.85 : 0.24 + Math.sin(elapsedSec * 7) * 0.12;
      flashMat.size = isGoalCelebration ? 2.4 : 1.4;
    }

    // Time-sliced crowd jump/sway animation so frame times stay completely flat
    crowdAnimAccum += dt;
    const stepInterval = isGoalCelebration ? 0.048 : 0.105;
    if (crowdAnimAccum >= stepInterval && (qual !== 'desempenho' || isGoalCelebration)) {
      crowdAnimAccum = 0;
      const amp = isGoalCelebration ? 0.48 : 0.075;
      const freq = isGoalCelebration ? 9.2 : 2.5;
      const step = isGoalCelebration ? 2 : isSoftware ? 8 : 5;
      crowdSliceOffset = (crowdSliceOffset + 1) % step;
      for (let i = crowdSliceOffset; i < crowdCount; i += step) {
        const bx = crowdBasePositions[i * 3];
        const by = crowdBasePositions[i * 3 + 1];
        const bz = crowdBasePositions[i * 3 + 2];
        const rY = crowdRotations[i];
        const sc = crowdScales[i];
        const hop = Math.max(0, Math.sin(elapsedSec * freq + i * 0.47)) * amp;

        dummy.position.set(bx, by + hop, bz);
        dummy.rotation.set(0, rY, 0);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        crowdMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(bx, by + hop + 0.49 * sc, bz);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        crowdHeadMesh.setMatrixAt(i, dummy.matrix);
      }
      crowdMesh.instanceMatrix.needsUpdate = true;
      crowdHeadMesh.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    stadiumGroup,
    crowdMesh,
    crowdCount,
    crowdBasePositions,
    floodlightMaterials,
    triggerGoalNetRipple,
    updateGoalNets,
    updateAtmosphere,
  };
}

export function buildStadiumLighting(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  styleMode: 'ps1_retro' | 'modern' = 'modern',
  quality: 'alta' | 'media' | 'desempenho' = 'alta'
) {
  void styleMode;
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x227337, 1.08);
  hemi.position.set(0, 65, 0);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff9eb, 2.02);
  keyLight.position.set(44, 66, 36);
  keyLight.castShadow = !isSoftwareGl && quality !== 'desempenho';
  if (keyLight.castShadow) {
    const shadowRes = quality === 'alta' ? 1024 : 768;
    keyLight.shadow.mapSize.width = shadowRes;
    keyLight.shadow.mapSize.height = shadowRes;
    keyLight.shadow.camera.near = 12;
    keyLight.shadow.camera.far = 190;
    const d = 64;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.82);
  fillLight.position.set(-50, 42, -38);
  scene.add(fillLight);

  return { hemi, keyLight, fillLight };
}
