import * as THREE from 'three';

export const DEFAULT_IMAGE_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const DEFAULT_IMAGE_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform float uOpacity;
uniform float uProgress;
uniform float uRadius;
uniform float uAspect;

varying vec2 vUv;

float roundedBoxSdf(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec4 tex = texture2D(uMap, vUv);
  float mask = 1.0;

  if (uRadius > 0.001) {
    vec2 halfSize = vec2(uAspect * 0.5, 0.5);
    vec2 centered = (vUv - 0.5) * vec2(uAspect, 1.0);
    float r = min(uRadius, min(halfSize.x, halfSize.y));
    float dist = roundedBoxSdf(centered, halfSize, r);
    mask = 1.0 - smoothstep(-0.005, 0.005, dist);
  }

  float alpha = tex.a * uOpacity * mask;
  if (alpha < 0.01) discard;

  gl_FragColor = vec4(tex.rgb, alpha);
  #include <colorspace_fragment>
}
`;

/**
 * Creates a shader-ready 3D image plane backed by THREE.TextureLoader.
 * Automatically scales height to match the loaded image's aspect ratio.
 */
export function createImagePlane(options = {}) {
  const {
    url = '',
    worldWidth = 3.5,
    worldHeight = null,
    opacity = 1,
    borderRadius = 0,
    alwaysOnTop = true,
    depthTest = undefined,
    depthWrite = false,
    renderOrder = 998,
    side = THREE.DoubleSide,
    vertexShader = DEFAULT_IMAGE_VERTEX_SHADER,
    fragmentShader = DEFAULT_IMAGE_FRAGMENT_SHADER,
    uniforms = {},
    textureLoader = null,
    onLoad = null,
    onError = null,
  } = options;

  const loader = textureLoader || new THREE.TextureLoader();

  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uMap: { value: null },
      uTime: { value: 0 },
      uOpacity: { value: opacity },
      uProgress: { value: 0 },
      uRadius: { value: borderRadius },
      uAspect: { value: 1 },
      ...uniforms,
    },
    transparent: true,
    depthWrite,
    depthTest: depthTest ?? !alwaysOnTop,
    side,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = alwaysOnTop ? renderOrder : 0;
  mesh.visible = false;

  let currentTexture = null;

  function setImage(nextUrl) {
    if (!nextUrl) return;

    loader.load(
      nextUrl,
      (loadedTex) => {
        if (currentTexture && currentTexture !== loadedTex) {
          currentTexture.dispose();
        }
        currentTexture = loadedTex;
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.minFilter = THREE.LinearFilter;
        loadedTex.magFilter = THREE.LinearFilter;
        loadedTex.anisotropy = 4;

        const img = loadedTex.image;
        const aspect = img?.width && img?.height ? img.height / img.width : 1;
        const height = worldHeight ?? worldWidth * aspect;

        mesh.scale.set(worldWidth, height, 1);
        material.uniforms.uAspect.value = height > 0 ? worldWidth / height : 1;
        material.uniforms.uMap.value = loadedTex;
        mesh.visible = true;

        console.log(`[Image] Loaded ${nextUrl} (${img?.width ?? '?'}x${img?.height ?? '?'})`);
        if (onLoad) onLoad(loadedTex);
      },
      undefined,
      (error) => {
        console.error(`[Image] FAILED to load ${nextUrl}:`, error);
        if (onError) onError(error);
      }
    );
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
    if (currentTexture) currentTexture.dispose();
  }

  if (url) {
    setImage(url);
  }

  return {
    mesh,
    material,
    uniforms: material.uniforms,
    get texture() {
      return currentTexture;
    },
    setImage,
    dispose,
  };
}
