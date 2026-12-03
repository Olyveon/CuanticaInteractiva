import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CameraTimeline, easings } from './core/cameraTimeline.js';
import { SceneManager } from './core/sceneManager.js';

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
cameraTimeline
  .addStop({ id: 'scene1', frame: 0, holdVh: 120 })
  .addStop({
    id: 'scene2',
    t: 1,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
  });

// 3. Declarative Multi-Scene Registry
const loader = new GLTFLoader();
const sceneManager = new SceneManager({
  scene,
  cameraTimeline,
  loader,
  // Set to `false` once camera.glb is exported so off-screen scenes cull automatically
  debugShowAll: true,
});

// Scene 1: Atom + Shader-Ready CanvasTexture Title
sceneManager.addScene({
  id: 'atom',
  stopId: 'scene1',
  model: {
    url: './models/scene1.glb',
    scale: 0.7,
  },
  placement: {
    ndcX: 0.55,
    ndcY: -0.45,
    distance: 7,
    tiltDeg: [20, 0, 20],
    centerByBounds: false,
  },
  texts: [
    {
      text: 'Cuántica\nInteractiva',
      font: '700 96px system-ui, -apple-system, sans-serif',
      color: '#ffffff',
      align: 'left',
      worldWidth: 4.2,
      placement: {
        ndcX: -0.35,
        ndcY: 0.1,
        distance: 7,
      },
    },
  ],
});

// Scene 2: Second Model + Title
sceneManager.addScene({
  id: 'scene2',
  stopId: 'scene2',
  model: {
    url: './models/scene2.glb',
    scale: 1.0,
  },
  placement: {
    ndcX: 0,
    ndcY: 0,
    distance: 8,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'Escena 2',
      font: '700 84px system-ui, -apple-system, sans-serif',
      color: '#ffffff',
      align: 'center',
      worldWidth: 3.2,
      placement: {
        ndcX: 0,
        ndcY: 0.45,
        distance: 8,
      },
    },
  ],
});

// 4. Load Master Camera Transition GLB
cameraTimeline.loadCamera('./models/camera.glb', {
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
  sceneManager.update(delta, elapsed, timelineState);

  renderer.render(scene, cameraTimeline.activeCamera);
}

animate();
