import * as THREE from 'three';

export const DEFAULT_QUANTUM_CLOUD_CONFIG = {
  segments: 64,
  radiusMultiplier: 0.92,
  colorLow: '#1d4ed8',
  colorMid: '#38bdf8',
  colorHigh: '#bae6fd',
  noiseScale: 2.1,
  noiseSpeed: 0.45,
  threshold: 0.34,
  band2Threshold: 0.54,
  band3Threshold: 0.72,
  edgeSoftness: 0.58,
  opacity: 0.85,
  rotationSpeedY: 0.28,
  rotationSpeedX: 0.09,
  maxTimeScale: 5.5,
  minCloudScale: 0.3,
};

const QUANTUM_CLOUD_VERTEX_SHADER = /* glsl */ `
varying vec3 vLocalPos;
varying vec3 vViewNormal;
varying vec3 vViewDir;

void main() {
  vLocalPos = normalize(position);
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vViewNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const QUANTUM_CLOUD_FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;
uniform float uMix;
uniform vec3 uColorLow;
uniform vec3 uColorMid;
uniform vec3 uColorHigh;
uniform float uNoiseScale;
uniform float uNoiseSpeed;
uniform float uThreshold;
uniform float uBand2;
uniform float uBand3;
uniform float uEdgeSoftness;
uniform float uOpacity;

varying vec3 vLocalPos;
varying vec3 vViewNormal;
varying vec3 vViewDir;

// Ashima / Gustavson 3D Simplex Noise
vec3 mod289(vec3 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec4 mod289(vec4 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec4 permute(vec4 x) {
  return mod289(((x * 34.0) + 10.0) * x);
}

vec4 taylorInvSqrt(vec4 r) {
  return 1.79284291400159 - 0.85373472095314 * r;
}

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(
    permute(
      permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) +
      i.y + vec4(0.0, i1.y, i2.y, 1.0)
    ) +
    i.x + vec4(0.0, i1.x, i2.x, 1.0)
  );

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fbm2(vec3 p, float t) {
  vec3 drift1 = vec3(0.0, t, t * 0.45);
  vec3 drift2 = vec3(-t * 0.65, t * 0.35, -t * 0.5);
  float n1 = snoise(p + drift1) * 0.5 + 0.5;
  float n2 = snoise(p * 2.03 + drift2 + 13.7) * 0.5 + 0.5;
  return clamp(n1 * 0.68 + n2 * 0.32, 0.0, 1.0);
}

void main() {
  float t = uTime * uNoiseSpeed;
  float n = fbm2(vLocalPos * uNoiseScale, t);

  float ndotv = clamp(dot(normalize(vViewNormal), normalize(vViewDir)), 0.0, 1.0);
  float edgeFade = smoothstep(0.0, max(uEdgeSoftness, 0.001), ndotv);

  float density = n * mix(0.68, 1.0, edgeFade);
  float cutoff = mix(0.95, uThreshold, clamp(uMix, 0.0, 1.0));

  // Keep band2 and band3 ordered cleanly above cutoff as uMix rises
  float bandSpan = max(1.0 - cutoff, 0.05);
  float rel2 = clamp((uBand2 - uThreshold) / max(1.0 - uThreshold, 0.05), 0.15, 0.85);
  float rel3 = clamp((uBand3 - uThreshold) / max(1.0 - uThreshold, 0.05), rel2 + 0.1, 0.96);
  float b2 = cutoff + bandSpan * rel2;
  float b3 = cutoff + bandSpan * rel3;

  float feather = 0.015;
  float band1Mask = smoothstep(cutoff - feather, cutoff + feather, density);
  float band2Mask = smoothstep(b2 - feather, b2 + feather, density);
  float band3Mask = smoothstep(b3 - feather, b3 + feather, density);

  vec3 color = mix(uColorLow, uColorMid, band2Mask);
  color = mix(color, uColorHigh, band3Mask);

  float bandAlpha = band1Mask * 0.36;
  bandAlpha = mix(bandAlpha, 0.58, band2Mask);
  bandAlpha = mix(bandAlpha, 0.82, band3Mask);

  float mixFade = smoothstep(0.0, 0.25, uMix);
  float alpha = bandAlpha * edgeFade * uOpacity * mixFade;

  if (alpha < 0.005) {
    discard;
  }

  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`;

function smoothstep01(x) {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
}

function cloneMaterialTransparent(material) {
  const cloned = material.clone();
  cloned.transparent = true;
  cloned.opacity = 1;
  cloned.needsUpdate = true;
  return cloned;
}

function cloneMeshMaterials(mesh) {
  if (!mesh.material) return [];
  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map(cloneMaterialTransparent);
    return mesh.material;
  }
  mesh.material = cloneMaterialTransparent(mesh.material);
  return [mesh.material];
}

/**
 * Creates the single-layer cel-stepped 3D simplex noise ShaderMaterial for the quantum cloud.
 */
export function createQuantumCloudMaterial(config = {}) {
  const cfg = { ...DEFAULT_QUANTUM_CLOUD_CONFIG, ...config };

  return new THREE.ShaderMaterial({
    vertexShader: QUANTUM_CLOUD_VERTEX_SHADER,
    fragmentShader: QUANTUM_CLOUD_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uMix: { value: 0 },
      uColorLow: { value: new THREE.Color(cfg.colorLow) },
      uColorMid: { value: new THREE.Color(cfg.colorMid) },
      uColorHigh: { value: new THREE.Color(cfg.colorHigh) },
      uNoiseScale: { value: cfg.noiseScale },
      uNoiseSpeed: { value: cfg.noiseSpeed },
      uThreshold: { value: cfg.threshold },
      uBand2: { value: cfg.band2Threshold },
      uBand3: { value: cfg.band3Threshold },
      uEdgeSoftness: { value: cfg.edgeSoftness },
      uOpacity: { value: cfg.opacity },
    },
  });
}

/**
 * Separates rings and electrons in a loaded Rutherford atom GLTF, adds a single-layer
 * cel-stepped quantum cloud sphere centered on the nucleus, and exposes a reversible
 * `update(quantumMix, delta, elapsed)` controller.
 */
export function createAtomQuantumMorph({
  gltfScene,
  modelGroup,
  mixer = null,
  baseScale = 1,
  config = {},
}) {
  const cfg = { ...DEFAULT_QUANTUM_CLOUD_CONFIG, ...config };

  const ringMeshes = [];
  const electronMeshes = [];
  const nucleusMeshes = [];
  const allMeshNames = [];

  gltfScene.traverse((child) => {
    if (!child.isMesh) return;
    allMeshNames.push(child.name || '(unnamed)');

    if (/ring/i.test(child.name)) {
      ringMeshes.push(child);
    } else if (/electron/i.test(child.name)) {
      electronMeshes.push(child);
    } else {
      nucleusMeshes.push(child);
    }
  });

  console.log(
    `[atom] Quantum morph parts: ${ringMeshes.length} ring mesh(es), ${electronMeshes.length} electron mesh(es)`
  );
  if (ringMeshes.length === 0 || electronMeshes.length === 0) {
    console.warn('[atom] All loaded mesh names:', allMeshNames);
  }

  const ringEntries = ringMeshes.map((mesh) => ({
    mesh,
    materials: cloneMeshMaterials(mesh),
  }));

  const electronEntries = electronMeshes.map((mesh) => ({
    mesh,
    materials: cloneMeshMaterials(mesh),
    baseScale: mesh.scale.clone(),
  }));

  // Measure bounds in modelGroup local space (temporarily neutralizing baseScale)
  const prevScale = modelGroup.scale.clone();
  const prevPosition = modelGroup.position.clone();
  const prevQuaternion = modelGroup.quaternion.clone();

  modelGroup.position.set(0, 0, 0);
  modelGroup.quaternion.identity();
  modelGroup.scale.setScalar(1);
  modelGroup.updateMatrixWorld(true);

  const atomBox = new THREE.Box3().setFromObject(gltfScene);
  const nucleusBox = new THREE.Box3();
  for (const nMesh of nucleusMeshes) {
    nucleusBox.expandByObject(nMesh);
  }

  modelGroup.position.copy(prevPosition);
  modelGroup.quaternion.copy(prevQuaternion);
  modelGroup.scale.copy(prevScale);
  if (prevScale.x === 0 && prevScale.y === 0 && prevScale.z === 0) {
    modelGroup.scale.setScalar(baseScale);
  }
  modelGroup.updateMatrixWorld(true);

  const nucleusCenter = nucleusBox.isEmpty()
    ? atomBox.getCenter(new THREE.Vector3())
    : nucleusBox.getCenter(new THREE.Vector3());

  const atomSize = atomBox.getSize(new THREE.Vector3());
  const orbitalRadius = Math.max(atomSize.x, atomSize.y, atomSize.z) * 0.5;
  const cloudRadius = Math.max(0.5, orbitalRadius * cfg.radiusMultiplier);

  const geometry = new THREE.SphereGeometry(cloudRadius, cfg.segments, cfg.segments);
  const material = createQuantumCloudMaterial(cfg);
  const cloudMesh = new THREE.Mesh(geometry, material);
  cloudMesh.name = 'quantum-probability-cloud';
  cloudMesh.position.copy(nucleusCenter);
  cloudMesh.scale.setScalar(cfg.minCloudScale);
  cloudMesh.renderOrder = 2;
  cloudMesh.visible = false;
  modelGroup.add(cloudMesh);

  const controller = {
    cloudMesh,
    uniforms: material.uniforms,
    ringMeshes,
    electronMeshes,
    radius: cloudRadius,

    update(quantumMix, delta = 0, elapsed = 0) {
      const q = THREE.MathUtils.clamp(quantumMix, 0, 1);

      const stage1 = smoothstep01(q / 0.35);
      const stage2 = smoothstep01((q - 0.35) / 0.35);
      const stage3Settle = smoothstep01((q - 0.7) / 0.15);
      const showClassical = q < 0.7;

      if (mixer) {
        if (q <= 0.35) {
          mixer.timeScale = THREE.MathUtils.lerp(1.0, cfg.maxTimeScale, stage1);
        } else if (q < 0.7) {
          mixer.timeScale = cfg.maxTimeScale;
        } else {
          mixer.timeScale = THREE.MathUtils.lerp(cfg.maxTimeScale, 1.0, stage3Settle);
        }
      }

      const ringOpacity = 1.0 - stage1;
      for (const { mesh, materials } of ringEntries) {
        mesh.visible = showClassical;
        for (const mat of materials) {
          mat.opacity = ringOpacity;
          mat.depthWrite = ringOpacity >= 0.99;
        }
      }

      const electronOpacity = 1.0 - stage2;
      const electronScale = Math.max(0.001, 1.0 - stage2);
      for (const { mesh, materials, baseScale: eBaseScale } of electronEntries) {
        mesh.visible = showClassical;
        mesh.scale.copy(eBaseScale).multiplyScalar(electronScale);
        for (const mat of materials) {
          mat.opacity = electronOpacity;
          mat.depthWrite = electronOpacity >= 0.99;
        }
      }

      const cloudScale = THREE.MathUtils.lerp(cfg.minCloudScale, 1.0, stage2);
      cloudMesh.scale.setScalar(cloudScale);
      material.uniforms.uMix.value = stage2;
      material.uniforms.uTime.value = elapsed;
      cloudMesh.visible = stage2 > 0.001;

      if (cloudMesh.visible && delta > 0) {
        cloudMesh.rotation.y += delta * cfg.rotationSpeedY;
        cloudMesh.rotation.x += delta * cfg.rotationSpeedX;
      }
    },

    dispose() {
      modelGroup.remove(cloudMesh);
      geometry.dispose();
      material.dispose();
    },
  };

  controller.update(0, 0, 0);
  return controller;
}
