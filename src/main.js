import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CameraTimeline, easings } from './core/cameraTimeline.js';
import { SceneManager } from './core/sceneManager.js';
import { BackgroundManager } from './core/backgroundManager.js';
import { createAtomQuantumMorph } from './core/quantumCloud.js';

// 1. Scene, Renderer & Lights
const canvas = document.querySelector('#bg');
const scrollTrack = document.querySelector('#scroll-track');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#1a1d24');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

scene.add(new THREE.AmbientLight(0xffffff, 0.45));
const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
dirLight.position.set(5, 8, 5);
scene.add(dirLight);

// Fallback camera until camera.glb finishes loading
const fallbackCamera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
fallbackCamera.position.set(0, 0, 8);

// 2. Scroll-Driven Master Camera Timeline (with Resting Hold Zones)
const cameraTimeline = new CameraTimeline({
  scene,
  fallbackCamera,
  scrollTrack,
  fps: 24,
  startFrame: 0,
});

// Define camera stops in order.
// When extending to 3+ scenes in Blender, replace `t: 1` with the Blender keyframe (e.g. `frame: 100`),
// then append more stops like `.addStop({ id: 'scene3', frame: 200, transitionVh: 220, holdVh: 120 })`.
// Each stop's `background` can be a theme object (shader mode) or a plain hex string like '#1a1d24' (solid/flat mode).
cameraTimeline
  .addStop({
    id: 'scene1',
    frame: 0,
    holdVh: 120,
    background: {
      colorTop: '#111622',
      colorBottom: '#1c2233',
      accentColor: '#38bdf8',
      accentStrength: 0.22,
      accentCenter: [0.75, 0.28],
      gridStrength: 0.05,
      noiseStrength: 0.0,
    },
  })
  .addStop({
    id: 'scene2',
    frame: 50,
    transitionVh: 220,
    holdVh: 120,
    holdVh: 220,
    easing: easings.linear,
    background: {
      colorTop: '#161329',
      colorBottom: '#23193b',
      accentColor: '#a855f7',
      accentStrength: 0.28,
      accentCenter: [0.5, 0.5],
      gridStrength: 0.08,
      noiseStrength: 0.01,
    },
  })
  .addStop({
    id: 'scene3',
    frame: 120,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#1a1d24',
      colorBottom: '#1a1d24',
      accentColor: '#38bdf8',
      accentStrength: 0.22,
      accentCenter: [0.75, 0.28],
      gridStrength: 0.05,
      noiseStrength: 0.0,
    },
  })
  .addStop({
    id: 'scene4',
    frame: 170,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#1a1d24',
      colorBottom: '#1a1d24',
      accentColor: '#38bdf8',
      accentStrength: 0.22,
      accentCenter: [0.75, 0.28],
      gridStrength: 0.05,
      noiseStrength: 0.0,
    },
  })
  ;

// Per-scene background controller (switch `mode` to 'solid' for flat scene.background color lerps)
const backgroundManager = new BackgroundManager({ scene, mode: 'shader' });
backgroundManager.handleResize(window.innerWidth, window.innerHeight);

// 3. Declarative Multi-Scene Registry
const loader = new GLTFLoader();
const sceneManager = new SceneManager({
  scene,
  cameraTimeline,
  loader,
  // Set to `false` once camera.glb is exported so off-screen scenes cull automatically
  debugShowAll: true,
});

// Scene 1: Atom + Shader-Ready CanvasTexture Title (atom travels along to Scene 2)
const QUANTUM_MORPH_SCROLL = {
  holdStartRatio: 0.08,
  holdEndRatio: 0.8,
};

const QUANTUM_CLOUD_OPTIONS = {
  radiusMultiplier: 0.92,
  noiseScale: 2.1,
  noiseSpeed: 0.45,
  colorLow: '#1d4ed8',
  colorMid: '#38bdf8',
  colorHigh: '#bae6fd',
  edgeSoftness: 0.58,
  opacity: 0.85,
};

let atomQuantumMorph = null;

sceneManager.addScene({
  id: 'atom',
  stopId: 'scene1',
  model: {
    url: './models/scene1.glb',
    scale: 0.7,
    animationMode: 'loop', // 'loop' | 'once' | 'onEnter'
  },
  onModelLoad: ({ gltf, modelGroup, mixer, entry }) => {
    atomQuantumMorph = createAtomQuantumMorph({
      gltfScene: gltf.scene,
      modelGroup,
      mixer,
      baseScale: entry.baseScale,
      config: QUANTUM_CLOUD_OPTIONS,
    });
  },
  onUpdate: ({ delta, elapsed, scrollProgress }) => {
    if (!atomQuantumMorph) return;
    const scene2Stop = cameraTimeline.stopMap.get('scene2');
    if (!scene2Stop) return;

    const morphStart = THREE.MathUtils.lerp(
      scene2Stop.holdStart,
      scene2Stop.holdEnd,
      QUANTUM_MORPH_SCROLL.holdStartRatio
    );
    const morphEnd = THREE.MathUtils.lerp(
      scene2Stop.holdStart,
      scene2Stop.holdEnd,
      QUANTUM_MORPH_SCROLL.holdEndRatio
    );
    const quantumMix = THREE.MathUtils.clamp(
      (scrollProgress - morphStart) / Math.max(1e-5, morphEnd - morphStart),
      0,
      1
    );

    atomQuantumMorph.update(quantumMix, delta, elapsed);
  },
  travelSpace: 'camera', // 'camera' (tracks live viewport) | 'world' (3D world path)
  travelEasing: easings.smoothstep,
  travelArc: [0, 0.14, 0], // subtle upward curve mid-transition
  stopPlacements: {
    scene1: {
      ndcX: 0.49,
      ndcY: -0.4,
      distance: 7,
      tiltDeg: [20, 0, 20],
      scale: 0.7,
      centerByBounds: false,
    },
    scene2: {
      ndcX: 0,
      ndcY: -0.36,
      distance: 7,
      tiltDeg: [35, 160, -15],
      scale: 0.48,
      centerByBounds: false,
    },
  },
  texts: [
    {
      text: 'Cuántica\nInteractiva',
      font: '700 80px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      placement: {
        ndcX: -0.9,
        ndcY: 0.2,
        distance: 7,
      },
    },
    {
      text: 'Explora la física cuántica de manera interactiva y visual.',
      font: '400 32px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      maxWidth: 600,
      placement: {
        ndcX: -0.9,
        ndcY: -0.2,
        distance: 7,
      },
    }
  ],
});

// Scene 2: Second Model + Title
sceneManager.addScene({
  id: 'scene2',
  stopId: 'scene2',
  texts: [
    {
      text: 'Hola! \n\nBienvenido a esta aventura a traves de la física cuántica.',
      font: '700 48px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'center',
      anchorX: 'center',
      anchorY: 'center',
      placement: {
        ndcX: 0.0,
        ndcY: 0.5,
        distance: 7,
      },
    },
  ]
});

sceneManager.addScene({
  id: 'scene3',
  stopId: 'scene3',
  model: {
    url: './models/placeholder.glb',
    scale: 0.5,
    animationMode: 'loop',
  },
  placement: {
    ndcX: -0.6,
    ndcY: -0.4,
    distance: 7,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'La fisica cuantica (o mecanica cuantica) es el conjunto de teorias, principios y leyes que mejor explican y describen nuestro mundo a la escala mas baja, estamos hablando de atomos y otras particulas!',
      font: '400 32px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 700,
      placement: {
        ndcX: -0.99,
        ndcY: 0.8,
        distance: 7,
      },
    },
    {
      text: 'Es posible que al escuchar "Cuantica" se nos venga a la mente aparatos directos de la ciencia ficción, dispositivos que permiten lograr lo imposible, desde viajes en el tiempo hasta mundos enteros del tamaño de un grano de arena.\n\n Pero la realidad es un poco diferente...',
      font: '400 32px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 800,
      placement: {
        ndcX: -0.3,
        ndcY: 0.05,
        distance: 7,
      },
    },
  ],
  // Example image plane (put your file in public/images/ and uncomment):
  images: [
    {
      url: './images/city.jpg',
      worldWidth: 2.5,
      borderRadius: 0.08,
      opacity: 1,
      placement: { ndcX: 0.5, ndcY: 0.35, distance: 7 },
    },
  ],
});

sceneManager.addScene({
  id: 'scene4',
  stopId: 'scene4',
  model: {
    url: './models/placeholder.glb',
    scale: 0.5,
    animationMode: 'loop',
  },
  placement: {
    ndcX: -0.6,
    ndcY: -0.4,
    distance: 7,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'La fisica cuantica es la rama de la fisica que estudia el comportamiento de la materia y la energia a nivel atomico y subatomico, es decir, a escalas muy pequeñas.',
      font: '400 32px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 700,
      placement: {
        ndcX: -0.99,
        ndcY: 0.8,
        distance: 7,
      },
    },
  ],
});

// 4. Load Master Camera Transition GLB
cameraTimeline.loadCamera('./models/cameraOld.glb', {
  loader,
  onLoad: () => sceneManager.repositionAll(),
});

// 5. Scroll & Resize Handling
let targetScroll = 0;
let currentScroll = 0;

function updateTargetScroll() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  targetScroll = maxScroll > 0 ? THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1) : 0;
}

updateTargetScroll();

window.addEventListener('scroll', updateTargetScroll, { passive: true });

window.addEventListener('resize', () => {
  cameraTimeline.handleResize(window.innerWidth, window.innerHeight);
  backgroundManager.handleResize(window.innerWidth, window.innerHeight);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  updateTargetScroll();
  sceneManager.repositionAll();
});

// 6. Frame-Rate-Independent Render Loop
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.1);
  elapsed += delta;

  const damp = 1 - Math.exp(-8 * delta);
  currentScroll += (targetScroll - currentScroll) * damp;

  const timelineState = cameraTimeline.update(currentScroll);
  backgroundManager.update(elapsed, timelineState);
  sceneManager.update(delta, elapsed, timelineState);

  renderer.render(scene, cameraTimeline.activeCamera);
}

animate();
