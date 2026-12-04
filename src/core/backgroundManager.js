import * as THREE from 'three';

export const DEFAULT_BG_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}
`;

export const DEFAULT_BG_FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;
uniform vec2 uResolution;
uniform vec3 uColorTop;
uniform vec3 uColorBottom;
uniform vec3 uAccentColor;
uniform float uAccentStrength;
uniform vec2 uAccentCenter;
uniform float uGridStrength;
uniform float uNoiseStrength;

varying vec2 vUv;

void main() {
  vec3 color = mix(uColorBottom, uColorTop, vUv.y);

  float aspect = uResolution.y > 0.0 ? uResolution.x / uResolution.y : 1.0;
  vec2 diff = (vUv - uAccentCenter) * vec2(aspect, 1.0);
  float glow = exp(-dot(diff, diff) * 4.5) * uAccentStrength;
  color += uAccentColor * glow;

  if (uGridStrength > 0.001) {
    vec2 gridUv = vUv * vec2(aspect, 1.0) * 14.0 + vec2(0.0, uTime * 0.15);
    vec2 cell = abs(fract(gridUv - 0.5) - 0.5) / fwidth(gridUv);
    float line = 1.0 - min(min(cell.x, cell.y), 1.0);
    color += uAccentColor * line * uGridStrength;
  }

  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  color += grain * uNoiseStrength;

  gl_FragColor = vec4(max(color, 0.0), 1.0);
  #include <colorspace_fragment>
}
`;

function toVector2(value, fallback) {
  if (value?.isVector2) return value.clone();
  if (Array.isArray(value)) return new THREE.Vector2(value[0] ?? fallback.x, value[1] ?? fallback.y);
  if (value && typeof value === 'object') {
    return new THREE.Vector2(value.x ?? fallback.x, value.y ?? fallback.y);
  }
  return fallback.clone();
}

/**
 * Interpolates per-stop background themes (solid color or fullscreen shader backdrop)
 * cleanly across CameraTimeline holds and transitions.
 */
export class BackgroundManager {
  constructor({
    scene,
    mode = 'shader',
    defaultTheme = {},
    vertexShader = DEFAULT_BG_VERTEX_SHADER,
    fragmentShader = DEFAULT_BG_FRAGMENT_SHADER,
    uniforms = {},
  }) {
    this.scene = scene;
    this.mode = mode;
    this.themeCache = new Map();

    const baseColorTop = new THREE.Color(defaultTheme.colorTop ?? '#1a1d24');
    const baseColorBottom = new THREE.Color(defaultTheme.colorBottom ?? '#1a1d24');
    const baseAccentColor = new THREE.Color(defaultTheme.accentColor ?? '#38bdf8');
    const baseAccentCenter = toVector2(
      defaultTheme.accentCenter,
      new THREE.Vector2(0.5, 0.5)
    );

    this.defaultTheme = {
      colorTop: baseColorTop,
      colorBottom: baseColorBottom,
      accentColor: baseAccentColor,
      accentStrength: defaultTheme.accentStrength ?? 0,
      accentCenter: baseAccentCenter,
      gridStrength: defaultTheme.gridStrength ?? 0,
      noiseStrength: defaultTheme.noiseStrength ?? 0.02,
    };

    this.geometry = null;
    this.material = null;
    this.mesh = null;

    if (this.mode === 'shader') {
      this.geometry = new THREE.PlaneGeometry(2, 2);
      this.material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
          uColorTop: { value: this.defaultTheme.colorTop.clone() },
          uColorBottom: { value: this.defaultTheme.colorBottom.clone() },
          uAccentColor: { value: this.defaultTheme.accentColor.clone() },
          uAccentStrength: { value: this.defaultTheme.accentStrength },
          uAccentCenter: { value: this.defaultTheme.accentCenter.clone() },
          uGridStrength: { value: this.defaultTheme.gridStrength },
          uNoiseStrength: { value: this.defaultTheme.noiseStrength },
          ...uniforms,
        },
        depthTest: false,
        depthWrite: false,
      });

      this.mesh = new THREE.Mesh(this.geometry, this.material);
      this.mesh.name = 'background-backdrop';
      this.mesh.frustumCulled = false;
      this.mesh.renderOrder = -1000;
      this.scene.add(this.mesh);
    } else if (!this.scene.background || !this.scene.background.isColor) {
      this.scene.background = this.defaultTheme.colorBottom.clone();
    }
  }

  normalizeTheme(bgConfig) {
    if (!bgConfig) return this.defaultTheme;

    if (typeof bgConfig === 'string' || typeof bgConfig === 'number' || bgConfig.isColor) {
      const solidColor = new THREE.Color(bgConfig);
      return {
        colorTop: solidColor,
        colorBottom: solidColor.clone(),
        accentColor: this.defaultTheme.accentColor,
        accentStrength: 0,
        accentCenter: this.defaultTheme.accentCenter,
        gridStrength: 0,
        noiseStrength: this.defaultTheme.noiseStrength,
      };
    }

    return {
      colorTop: bgConfig.colorTop
        ? new THREE.Color(bgConfig.colorTop)
        : this.defaultTheme.colorTop.clone(),
      colorBottom: bgConfig.colorBottom
        ? new THREE.Color(bgConfig.colorBottom)
        : this.defaultTheme.colorBottom.clone(),
      accentColor: bgConfig.accentColor
        ? new THREE.Color(bgConfig.accentColor)
        : this.defaultTheme.accentColor.clone(),
      accentStrength: bgConfig.accentStrength ?? this.defaultTheme.accentStrength,
      accentCenter: toVector2(bgConfig.accentCenter, this.defaultTheme.accentCenter),
      gridStrength: bgConfig.gridStrength ?? this.defaultTheme.gridStrength,
      noiseStrength: bgConfig.noiseStrength ?? this.defaultTheme.noiseStrength,
    };
  }

  resolveTheme(bgConfig) {
    if (!bgConfig) return this.defaultTheme;
    if (this.themeCache.has(bgConfig)) {
      return this.themeCache.get(bgConfig);
    }
    const normalized = this.normalizeTheme(bgConfig);
    this.themeCache.set(bgConfig, normalized);
    return normalized;
  }

  handleResize(width, height) {
    if (this.mode === 'shader' && this.material) {
      this.material.uniforms.uResolution.value.set(width, height);
    }
  }

  update(elapsed, timelineState) {
    const fromTheme = this.resolveTheme(timelineState?.fromStop?.background);
    const toTheme = this.resolveTheme(timelineState?.toStop?.background);
    const t = timelineState?.transitionProgress ?? 0;

    if (this.mode === 'solid') {
      if (!this.scene.background || !this.scene.background.isColor) {
        this.scene.background = new THREE.Color();
      }
      this.scene.background.lerpColors(fromTheme.colorBottom, toTheme.colorBottom, t);
      return;
    }

    if (!this.material) return;
    const u = this.material.uniforms;
    u.uTime.value = elapsed;
    u.uColorTop.value.lerpColors(fromTheme.colorTop, toTheme.colorTop, t);
    u.uColorBottom.value.lerpColors(fromTheme.colorBottom, toTheme.colorBottom, t);
    u.uAccentColor.value.lerpColors(fromTheme.accentColor, toTheme.accentColor, t);
    u.uAccentStrength.value = THREE.MathUtils.lerp(
      fromTheme.accentStrength,
      toTheme.accentStrength,
      t
    );
    u.uAccentCenter.value.lerpVectors(fromTheme.accentCenter, toTheme.accentCenter, t);
    u.uGridStrength.value = THREE.MathUtils.lerp(fromTheme.gridStrength, toTheme.gridStrength, t);
    u.uNoiseStrength.value = THREE.MathUtils.lerp(fromTheme.noiseStrength, toTheme.noiseStrength, t);
  }

  dispose() {
    if (this.geometry) this.geometry.dispose();
    if (this.material) this.material.dispose();
  }
}
