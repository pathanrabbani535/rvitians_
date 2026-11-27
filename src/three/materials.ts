import * as THREE from 'three';

export interface StudioMaterialSet {
  platinum: THREE.MeshPhysicalMaterial;
  gold: THREE.MeshPhysicalMaterial;
  cobaltMetal: THREE.MeshPhysicalMaterial;
  glassRing: THREE.MeshPhysicalMaterial;
  darkChassis: THREE.MeshStandardMaterial;
  emissiveAccent: THREE.MeshStandardMaterial;
  emissiveGold: THREE.MeshStandardMaterial;
  gridTexture: THREE.CanvasTexture;
  contactShadowTexture: THREE.CanvasTexture;
  setTheme: (isDark: boolean) => void;
  dispose: () => void;
}

function drawProceduralGridCanvas(canvas: HTMLCanvasElement, isDark: boolean): void {
  const size = canvas.width;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = isDark ? 'rgba(96, 165, 250, 0.22)' : 'rgba(37, 99, 235, 0.16)';
  ctx.lineWidth = 1.5;

  const step = 64;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  ctx.fillStyle = isDark ? 'rgba(245, 158, 11, 0.45)' : 'rgba(37, 99, 235, 0.35)';
  for (let x = 0; x <= size; x += step * 2) {
    for (let y = 0; y <= size; y += step * 2) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function createProceduralGridTexture(isDark: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  drawProceduralGridCanvas(canvas, isDark);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(3, 7, 18, 0.55)');
    grad.addColorStop(0.55, 'rgba(3, 7, 18, 0.22)');
    grad.addColorStop(1, 'rgba(3, 7, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createBrushedNormalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = 'rgb(128, 128, 255)';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      const shade = 120 + Math.floor(Math.sin(y * 0.7) * 8 + (y % 3) * 3);
      ctx.fillStyle = `rgb(${shade}, 128, 255)`;
      ctx.fillRect(0, y, size, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

export function createStudioMaterialSet(
  isSoftwareGl: boolean,
  isDark: boolean,
  maxAnisotropy: number,
): StudioMaterialSet {
  const brushedNormal = createBrushedNormalTexture();
  brushedNormal.anisotropy = maxAnisotropy;

  const gridTexture = createProceduralGridTexture(isDark);
  gridTexture.anisotropy = maxAnisotropy;

  const contactShadowTexture = createContactShadowTexture();

  const platinum = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#b8c7e0'),
    metalness: 0.94,
    roughness: 0.16,
    anisotropy: 0.78,
    anisotropyRotation: 0.2,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    normalMap: brushedNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    envMapIntensity: 1.45,
  });

  const gold = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f59e0b'),
    metalness: 0.95,
    roughness: 0.16,
    anisotropy: 0.8,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    normalMap: brushedNormal,
    normalScale: new THREE.Vector2(0.15, 0.15),
    envMapIntensity: 1.45,
  });

  const cobaltMetal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#2563eb'),
    metalness: 0.82,
    roughness: 0.24,
    clearcoat: 0.8,
    clearcoatRoughness: 0.15,
    envMapIntensity: 1.25,
  });

  const glassRing = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(isDark ? '#93c5fd' : '#60a5fa'),
    metalness: 0.08,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.88,
    ior: 1.52,
    thickness: 0.6,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    depthWrite: false,
    envMapIntensity: 1.4,
  });

  const darkChassis = new THREE.MeshStandardMaterial({
    color: new THREE.Color(isDark ? '#0f172a' : '#1e293b'),
    metalness: 0.68,
    roughness: 0.42,
    envMapIntensity: 1.0,
  });

  const emissiveAccent = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#38bdf8'),
    emissive: new THREE.Color('#0284c7'),
    emissiveIntensity: 1.35,
    metalness: 0.2,
    roughness: 0.25,
  });

  const emissiveGold = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fbbf24'),
    emissive: new THREE.Color('#d97706'),
    emissiveIntensity: 1.15,
    metalness: 0.35,
    roughness: 0.25,
  });

  return {
    platinum,
    gold,
    cobaltMetal,
    glassRing,
    darkChassis,
    emissiveAccent,
    emissiveGold,
    gridTexture,
    contactShadowTexture,
    setTheme: (nextDark: boolean) => {
      if (gridTexture.image instanceof HTMLCanvasElement) {
        drawProceduralGridCanvas(gridTexture.image, nextDark);
        gridTexture.needsUpdate = true;
      }
      darkChassis.color.set(nextDark ? '#0f172a' : '#1e293b');
      glassRing.color.set(nextDark ? '#93c5fd' : '#60a5fa');
    },
    dispose: () => {
      brushedNormal.dispose();
      gridTexture.dispose();
      contactShadowTexture.dispose();
      platinum.dispose();
      gold.dispose();
      cobaltMetal.dispose();
      glassRing.dispose();
      darkChassis.dispose();
      emissiveAccent.dispose();
      emissiveGold.dispose();
    },
  };
}
