import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// 1. Scene, Renderer & Lights
const canvas = document.querySelector('#bg');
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
let activeCamera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
activeCamera.position.set(0, 0, 8);

// 2. Cel-Shading Gradient Map (3-band toon shading)
const gradientColors = new Uint8Array([70, 165, 255]);
const gradientMap = new THREE.DataTexture(
  gradientColors,
  gradientColors.length,
  1,
  THREE.RedFormat
);
gradientMap.minFilter = THREE.NearestFilter;
gradientMap.magFilter = THREE.NearestFilter;
gradientMap.generateMipmaps = false;
gradientMap.needsUpdate = true;

function applyCelShading(root) {
  root.traverse((child) => {
    if (!child.isMesh) return;
    const oldMat = child.material;
    if (!oldMat) return;
    // Keep materials named with "Glow" or "Electron" unlit so they pop
    if (oldMat.name && /electron|glow/i.test(oldMat.name)) {
      child.material = new THREE.MeshBasicMaterial({
        color: oldMat.color ? oldMat.color.clone() : new THREE.Color(0x66e0ff),
      });
      return;
    }
    child.material = new THREE.MeshToonMaterial({
      color: oldMat.color ? oldMat.color.clone() : new THREE.Color(0xffffff),
      map: oldMat.map || null,
      gradientMap,
    });
  });
}

// 3. Helper: Place a Scene Group at a Specific Screen Position of the Active Camera
// ndcX: -1 (left) to +1 (right)  |  ndcY: -1 (bottom) to +1 (top)
function placeAtScreenSpot(group, camera, ndcX, ndcY, distanceFromCam) {
  scene.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  const camPos = new THREE.Vector3();
  camera.getWorldPosition(camPos);

  const rayDir = new THREE.Vector3(ndcX, ndcY, 0.5)
    .unproject(camera)
    .sub(camPos)
    .normalize();

  group.position.copy(camPos).addScaledVector(rayDir, distanceFromCam);
}

// 4. Load Looping Scene GLBs (Each Loops Independently on Real Time)
const loader = new GLTFLoader();
const loopingMixers = []; // Updated with clock.getDelta() every frame

let atomGroup = null;
let scene2Group = null;
let atomLoaded = false;
let scene2Loaded = false;
const scene2CenterOffset = new THREE.Vector3();

function formatVec3(v) {
  return `(${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`;
}

function loadLoopingScene(url, label, scale = 1, onReady = null) {
  const wrapper = new THREE.Group();
  wrapper.position.set(0, 0, 0);
  wrapper.scale.setScalar(scale);
  wrapper.visible = true;
  scene.add(wrapper);

  loader.load(
    url,
    (gltf) => {
      applyCelShading(gltf.scene);
      wrapper.add(gltf.scene);

      // Measure bounding box at wrapper origin (0, 0, 0) before positioning
      wrapper.position.set(0, 0, 0);
      wrapper.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(wrapper);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      if (!box.isEmpty()) {
        box.getSize(size);
        box.getCenter(center);
      }

      const clipSummary =
        gltf.animations.length > 0
          ? gltf.animations
              .map(
                (clip, i) =>
                  `[${i}] "${clip.name || 'unnamed'}" (${clip.duration.toFixed(3)}s)`
              )
              .join(', ')
          : '0 clips';

      console.log(`[${label}] Loaded ${url}: ${clipSummary}`);
      console.log(
        `[${label}] Box3 size=${formatVec3(size)}, center=${formatVec3(center)}, empty=${box.isEmpty()}`
      );

      if (gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(gltf.scene);
        gltf.animations.forEach((clip) => {
          const action = mixer.clipAction(clip);
          action.setLoop(THREE.LoopRepeat, Infinity);
          action.play();
        });
        loopingMixers.push({ mixer, group: wrapper });
      }

      if (onReady) onReady({ wrapper, box, size, center });
    },
    undefined,
    (error) => {
      console.error(`[${label}] FAILED to load ${url}:`, error);
    }
  );

  return wrapper;
}

// Scene 1: Atom (auto-aligned to bottom-right of Scene 1 view)
atomGroup = loadLoopingScene('./models/scene1.glb', 'Scene 1', 0.7, () => {
  atomLoaded = true;
  positionScenes();
});

// Scene 2: Auto-aligned in front of Scene 2 camera resting view
scene2Group = loadLoopingScene('./models/scene2.glb', 'Scene 2', 1.0, ({ center }) => {
  scene2CenterOffset.copy(center);
  scene2Loaded = true;
  positionScenes();
});

// 5. Load Scroll-Driven Camera Transition GLB & Auto-Align Both Scenes
let cameraMixer = null;
let cameraDuration = 0;
let lastCameraTime = 0;

const ATOM_DISTANCE = 7;
const ATOM_TILT_X_DEG = 20;  // Pitch atom's Blender Z / Three.js Y axis toward viewer
const ATOM_TILT_Y_DEG = 0;
const ATOM_TILT_Z_DEG = 20; // Diagonal roll
const SCENE2_DISTANCE = 8;

function positionScenes() {
  // Place Scene 1 (Atom) in the bottom-right corner at camera resting frame (t = 0)
  if (cameraMixer) cameraMixer.setTime(0);
  scene.updateMatrixWorld(true);
  activeCamera.updateProjectionMatrix();

  if (atomGroup && atomLoaded) {
    // Tune ndcX (right), ndcY (bottom), and ATOM_DISTANCE to frame the atom
    placeAtScreenSpot(atomGroup, activeCamera, 0.55, -0.45, ATOM_DISTANCE);

    // Orient relative to Scene 1's camera at t = 0, then apply local tilt
    const camQuat = new THREE.Quaternion();
    activeCamera.getWorldQuaternion(camQuat);
    const tiltQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        THREE.MathUtils.degToRad(ATOM_TILT_X_DEG),
        THREE.MathUtils.degToRad(ATOM_TILT_Y_DEG),
        THREE.MathUtils.degToRad(ATOM_TILT_Z_DEG)
      )
    );
    atomGroup.quaternion.copy(camQuat).multiply(tiltQuat);
  }

  // Place Scene 2 centered directly in front of the camera's final resting view
  if (scene2Group && scene2Loaded) {
    if (cameraMixer && cameraDuration > 0) {
      cameraMixer.setTime(Math.max(0, cameraDuration - 0.001));
    }
    scene.updateMatrixWorld(true);
    activeCamera.updateProjectionMatrix();

    const camPos = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    activeCamera.getWorldPosition(camPos);
    activeCamera.getWorldDirection(camDir);

    const targetCenter = camPos.clone().addScaledVector(camDir, SCENE2_DISTANCE);
    scene2Group.position.copy(targetCenter).sub(scene2CenterOffset);
  }

  // Restore current scroll scrub time
  if (cameraMixer) {
    cameraMixer.setTime(lastCameraTime);
    scene.updateMatrixWorld(true);
  }
}

loader.load(
  './models/camera.glb',
  (gltf) => {
    scene.add(gltf.scene);

    console.log(
      `[Camera] Loaded ./models/camera.glb: ${gltf.cameras.length} cameras, ${gltf.animations.length} clips, ${gltf.scene.children.length} root nodes`
    );

    if (gltf.cameras.length > 0) {
      activeCamera = gltf.cameras[0];
      if (activeCamera.isPerspectiveCamera) {
        activeCamera.aspect = window.innerWidth / window.innerHeight;
      }
      activeCamera.far = Math.max(activeCamera.far || 0, 1000);
      activeCamera.updateProjectionMatrix();

      console.log(
        `[Camera] Active camera: name="${activeCamera.name || 'unnamed'}", type=${activeCamera.type}, fov=${activeCamera.fov ?? 'n/a'}, near=${activeCamera.near}, far=${activeCamera.far}`
      );
    } else {
      console.warn(
        '[Camera] No camera found in ./models/camera.glb — keeping fallback camera. Re-export from Blender with Include -> Cameras enabled.'
      );
    }

    if (gltf.animations.length > 0) {
      gltf.animations.forEach((clip, idx) => {
        console.log(
          `[Camera] Clip [${idx}]: name="${clip.name || 'unnamed'}", duration=${clip.duration.toFixed(4)}s, tracks=${clip.tracks.length}`
        );
      });

      cameraMixer = new THREE.AnimationMixer(gltf.scene);
      const clip = gltf.animations[0];
      cameraDuration = clip.duration;
      const action = cameraMixer.clipAction(clip);
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();

      // Sample camera world position & direction along the clip to diagnose dead frames / easing
      const sampleRatios = [0, 0.25, 0.5, 0.75, 0.999];
      const samplePos = new THREE.Vector3();
      const sampleDir = new THREE.Vector3();
      sampleRatios.forEach((ratio) => {
        const sampleTime = ratio * cameraDuration;
        cameraMixer.setTime(sampleTime);
        scene.updateMatrixWorld(true);
        activeCamera.getWorldPosition(samplePos);
        activeCamera.getWorldDirection(sampleDir);
        console.log(
          `[Camera] Sample ${(ratio * 100).toFixed(1)}% (t=${sampleTime.toFixed(4)}s): pos=${formatVec3(samplePos)}, dir=${formatVec3(sampleDir)}`
        );
      });

      cameraMixer.setTime(lastCameraTime);
      scene.updateMatrixWorld(true);
    } else {
      console.warn(
        '[Camera] No animation clips found in ./models/camera.glb — camera will not move on scroll.'
      );
    }

    positionScenes();
  },
  undefined,
  (error) => {
    console.error('[Camera] FAILED to load ./models/camera.glb:', error);
  }
);

// 6. Scroll Mapping (Temporary 1:1 Debug Mapping — Hold Plateaus Disabled)
function mapScrollToCameraProgress(scroll) {
  return THREE.MathUtils.clamp(scroll, 0, 1);
}

let targetScroll = 0;
let currentScroll = 0;

function updateTargetScroll() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  targetScroll = maxScroll > 0 ? THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1) : 0;
}

updateTargetScroll();

window.addEventListener('scroll', updateTargetScroll, { passive: true });

window.addEventListener('resize', () => {
  if (activeCamera.isPerspectiveCamera) {
    activeCamera.aspect = window.innerWidth / window.innerHeight;
  }
  activeCamera.far = Math.max(activeCamera.far || 0, 1000);
  activeCamera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  updateTargetScroll();
  positionScenes();
});

// 7. Render Loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();

  // Smooth scroll progress
  currentScroll += (targetScroll - currentScroll) * 0.08;
  const camProgress = mapScrollToCameraProgress(currentScroll);

  // Scrub the Blender camera transition
  if (cameraMixer && cameraDuration > 0) {
    lastCameraTime = Math.min(camProgress * cameraDuration, Math.max(0, cameraDuration - 0.001));
    cameraMixer.setTime(lastCameraTime);
  }

  // Keep both scenes visible while debugging alignment and camera path
  if (atomGroup) atomGroup.visible = true;
  if (scene2Group) scene2Group.visible = true;

  // Play each scene's own animation continuously
  for (const item of loopingMixers) {
    if (item.group.visible) {
      item.mixer.update(delta);
    }
  }

  renderer.render(scene, activeCamera);
}

animate();
