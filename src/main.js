import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CameraTimeline, easings } from './core/cameraTimeline.js';
import { SceneManager } from './core/sceneManager.js';
import { BackgroundManager } from './core/backgroundManager.js';
import { createAtomQuantumMorph } from './core/quantumCloud.js';
import {
  createEverydayQuantumModel,
  createQuantaLevelsModel,
  createSemiconductorGateModel,
  createTunnelingWaveModel,
  createSsdCellModel,
  createTimeLogisticsModel,
  createAtomicClockModel,
  createLaserCavityModel,
  createFiberOpticModel,
  attachSolarFusionAura,
  createSolarFinaleModel,
} from './core/sceneAnimations.js';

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
    frame: 80,
    transitionVh: 220,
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
      colorTop: '#121b26',
      colorBottom: '#1c2736',
      accentColor: '#2dd4bf',
      accentStrength: 0.22,
      accentCenter: [0.25, 0.3],
      gridStrength: 0.05,
      noiseStrength: 0.01,
    },
  })
  .addStop({
    id: 'scene4',
    frame: 170,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#101828',
      colorBottom: '#1d293f',
      accentColor: '#60a5fa',
      accentStrength: 0.24,
      accentCenter: [0.25, 0.32],
      gridStrength: 0.07,
      noiseStrength: 0.01,
    },
  })
  .addStop({
    id: 'scene5',
    frame: 200,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#0f211c',
      colorBottom: '#183028',
      accentColor: '#34d399',
      accentStrength: 0.25,
      accentCenter: [0.25, 0.5],
      gridStrength: 0.06,
      noiseStrength: 0.015,
    },
  })
  .addStop({
    id: 'scene6',
    frame: 240,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#1f1b14',
      colorBottom: '#2b2418',
      accentColor: '#facc15',
      accentStrength: 0.22,
      accentCenter: [0.75, 0.35],
      gridStrength: 0.05,
      noiseStrength: 0.01,
    },
  })
  .addStop({
    id: 'scene7',
    frame: 280,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#0e1f29',
      colorBottom: '#162d3b',
      accentColor: '#22d3ee',
      accentStrength: 0.24,
      accentCenter: [0.24, 0.35],
      gridStrength: 0.08,
      noiseStrength: 0.01,
    },
  })
  .addStop({
    id: 'scene8',
    frame: 320,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#1f1229',
      colorBottom: '#2e1738',
      accentColor: '#e879f9',
      accentStrength: 0.26,
      accentCenter: [0.25, 0.72],
      gridStrength: 0.06,
      noiseStrength: 0.015,
    },
  })
  .addStop({
    id: 'scene9',
    frame: 360,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#0c192c',
      colorBottom: '#132642',
      accentColor: '#38bdf8',
      accentStrength: 0.26,
      accentCenter: [0.25, 0.48],
      gridStrength: 0.09,
      noiseStrength: 0.01,
    },
  })
  .addStop({
    id: 'scene10',
    frame: 400,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#121631',
      colorBottom: '#1d2248',
      accentColor: '#818cf8',
      accentStrength: 0.25,
      accentCenter: [0.25, 0.5],
      gridStrength: 0.06,
      noiseStrength: 0.01,
    },
  })
  .addStop({
    id: 'scene11',
    frame: 440,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#112126',
      colorBottom: '#1a2f33',
      accentColor: '#fbbf24',
      accentStrength: 0.24,
      accentCenter: [0.25, 0.48],
      gridStrength: 0.05,
      noiseStrength: 0.015,
    },
  })
  .addStop({
    id: 'scene12',
    frame: 500,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#241019',
      colorBottom: '#331420',
      accentColor: '#fb7185',
      accentStrength: 0.28,
      accentCenter: [0.25, 0.48],
      gridStrength: 0.05,
      noiseStrength: 0.015,
    },
  })
  .addStop({
    id: 'scene13',
    frame: 520,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#0e172a',
      colorBottom: '#152540',
      accentColor: '#22d3ee',
      accentStrength: 0.26,
      accentCenter: [0.25, 0.5],
      gridStrength: 0.09,
      noiseStrength: 0.01,
    },
  })
  .addStop({
    id: 'scene14',
    frame: 560,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#26140a',
      colorBottom: '#3b1d0d',
      accentColor: '#f97316',
      accentStrength: 0.32,
      accentCenter: [0.26, 0.48],
      gridStrength: 0.03,
      noiseStrength: 0.02,
    },
  })
  .addStop({
    id: 'scene15',
    frame: 600,
    transitionVh: 220,
    holdVh: 120,
    easing: easings.linear,
    background: {
      colorTop: '#141526',
      colorBottom: '#271d36',
      accentColor: '#fbbf24',
      accentStrength: 0.3,
      accentCenter: [0.5, 0.32],
      gridStrength: 0.03,
      noiseStrength: 0.02,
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
  // Off-screen scenes cull automatically so adjacent stops do not overlap
  debugShowAll: false,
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
      text: '¡Hola!\n\nBienvenido a esta aventura a través de la física cuántica.',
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
  ],
});

sceneManager.addScene({
  id: 'scene3',
  stopId: 'scene3',
  model: {
    url: './models/catInBox.glb',
    scale: 0.05,
    animationMode: 'loop',
  },
  placement: {
    ndcX: -0.6,
    ndcY: -0.5,
    distance: 3,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'La física cuántica (o mecánica cuántica) es el conjunto de teorías, principios y leyes que mejor explican y describen nuestro mundo a la escala más baja: ¡estamos hablando de átomos y otras partículas!',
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
      text: 'Es posible que al escuchar "cuántica" se nos vengan a la mente aparatos directos de la ciencia ficción, dispositivos que permiten lograr lo imposible, desde viajes en el tiempo hasta mundos enteros del tamaño de un grano de arena.\n\nPero la realidad es un poco diferente...',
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
    create: createEverydayQuantumModel,
    scale: 0.85,
  },
  placement: {
    ndcX: -0.6,
    ndcY: -0.44,
    distance: 7,
    faceCamera: true,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'Es por eso que puede llegar a sorprenderte no solo que la cuántica tiene más de 100 años —¡sí, más de 100 años! (¡para ser precisos, 126 años!)—, sino que además es la base de una gran parte de los avances tecnológicos que permiten el estilo de vida moderno.',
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
      text: 'Únete a mí entonces en esta aventura para aprender cómo la mecánica cuántica influye en nuestro día a día en dispositivos como todos los computadores modernos, el GPS, el Internet e incluso cómo influye en que la vida misma pueda existir.',
      font: '400 32px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 700,
      placement: {
        ndcX: -0.2,
        ndcY: 0.05,
        distance: 7,
      },
    },
  ],
});

sceneManager.addScene({
  id: 'scene5',
  stopId: 'scene5',
  model: {
    create: createQuantaLevelsModel,
    scale: 0.95,
  },
  placement: {
    ndcX: -0.54,
    ndcY: -0.02,
    distance: 7,
    faceCamera: true,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'La base de la cuántica son los "cuantos", que son la unidad más pequeña de energía que puede existir. Esto causa que partículas como los electrones solo puedan estar en ciertos niveles de energía, lo que influirá mucho en el primer dispositivo que veremos.',
      font: '500 34px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'center',
      maxWidth: 640,
      placement: {
        ndcX: -0.08,
        ndcY: 0.0,
        distance: 7,
      },
    },
  ],
});

sceneManager.addScene({
  id: 'scene6',
  stopId: 'scene6',
  model: {
    url: './models/transistor.glb',
    scale: 1,
    animationMode: 'loop',
  },
  placement: {
    ndcX: -0.7,
    ndcY: -0.2,
    distance: 7,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'El Semiconductor',
      font: '500 48px "Space Grotesk", system-ui, sans-serif',
      color: '#fbf8bf',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 700,
      placement: {
        ndcX: -0.5,
        ndcY: 0.9,
        distance: 6,
      },
    },
    {
      text: 'El semiconductor es la base de todos los electrónicos modernos: están en celulares, computadores, televisores, tarjetas de crédito (¡sí, utilizan semiconductores!), relojes, adaptadores de corriente, etc.',
      font: '400 32px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 700,
      placement: {
        ndcX: -0.5,
        ndcY: 0.6,
        distance: 7,
      },
    },
    {
      text: 'El semiconductor es un material que tiene propiedades intermedias entre un conductor y un aislante; esto significa que puede conducir electricidad bajo ciertas condiciones, pero no bajo otras. Esto es posible gracias a la mecánica cuántica, que hace que los electrones solo puedan estar en ciertos niveles de energía.',
      font: '400 32px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 700,
      placement: {
        ndcX: -0.5,
        ndcY: 0.0,
        distance: 7,
      },
    },
  ],
  images: [
    {
      url: './images/cpu.jpg',
      worldWidth: 1,
      borderRadius: 0.08,
      opacity: 1,
      placement: { ndcX: 0.72, ndcY: 0.1, distance: 7 },
    },
  ],
});

sceneManager.addScene({
  id: 'scene7',
  stopId: 'scene7',
  model: {
    create: createSemiconductorGateModel,
    scale: 0.9,
  },
  placement: {
    ndcX: -0.62,
    ndcY: -0.38,
    distance: 7,
    faceCamera: true,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'Los semiconductores son, en pocas palabras, una pequeña palanca con la que podemos controlar el flujo de electrones; la mayor diferencia con una palanca real es que ¡esta la podemos controlar con electricidad también! Esto permite crear circuitos lógicos sin necesidad de partes mecánicas, lo cual los hace extremadamente rápidos y pequeños.',
      font: '400 30px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 1050,
      placement: {
        ndcX: -0.9,
        ndcY: 0.92,
        distance: 7,
      },
    },
    {
      text: 'Bajo las leyes de la física clásica, los semiconductores no podrían existir, ya que no se crearían las barreras de energía que permiten la naturaleza aislante y conductora de este material.\n\nEstas barreras son creadas debido a la naturaleza cristalina de los semiconductores y al principio de exclusión de Pauli, que establece que dos electrones no pueden ocupar el mismo estado cuántico al mismo tiempo.',
      font: '400 29px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 820,
      placement: {
        ndcX: -0.26,
        ndcY: 0.14,
        distance: 7,
      },
    },
  ],
});

sceneManager.addScene({
  id: 'scene8',
  stopId: 'scene8',
  model: {
    create: createTunnelingWaveModel,
    scale: 0.9,
  },
  placement: {
    ndcX: -0.52,
    ndcY: 0.5,
    distance: 7,
    faceCamera: true,
    centerByBounds: true,
  },
  texts: [
    {
      text: '¿Recuerdas que los electrones tienen que recibir una cantidad exacta de energía para poder moverse?\n\nHay veces en las que los electrones pueden aparecer en lugares donde no deberían estar; a esto lo llamamos "tunelamiento cuántico", y se debe a la naturaleza ondulatoria y probabilística de la cuántica.',
      font: '400 29px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.92,
        distance: 7,
      },
    },
    {
      text: '¿Pero por qué ondas si solo habíamos hablado de cuantos?\n\nPara hallar la respuesta podemos pensar en la siguiente analogía: imagina la cuerda de una guitarra, solo puede vibrar en ciertas notas, ¿cierto? Pues esto es igual que en los cuantos: los cuantos son las notas y las cuerdas son ondas que vibran en esas notas.',
      font: '400 30px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 1260,
      placement: {
        ndcX: -0.9,
        ndcY: -0.2,
        distance: 7,
      },
    },
  ],
});

sceneManager.addScene({
  id: 'scene9',
  stopId: 'scene9',
  model: {
    create: createSsdCellModel,
    scale: 0.9,
  },
  placement: {
    ndcX: -0.54,
    ndcY: -0.02,
    distance: 7,
    faceCamera: true,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'Los SSD',
      font: '700 44px "Space Grotesk", system-ui, sans-serif',
      color: '#7dd3fc',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.82,
        distance: 7,
      },
    },
    {
      text: 'Los discos de estado sólido (SSD) guardan tus fotos, juegos y archivos en millones de celdas microscópicas sin partes móviles. Cada celda es una pequeña jaula aislada que atrapa electrones: si hay electrones adentro, guarda un 1; si está vacía, un 0.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.5,
        distance: 7,
      },
    },
    {
      text: '¿Y cómo logran entrar o salir si la celda está aislada? Al aplicar voltaje eléctrico, los electrones atraviesan la pared aislante por tunelamiento cuántico. Al quitar el voltaje, quedan atrapados y tus datos se conservan incluso cuando apagas el computador.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: -0.14,
        distance: 7,
      },
    },
  ],
});

sceneManager.addScene({
  id: 'scene10',
  stopId: 'scene10',
  model: {
    create: createTimeLogisticsModel,
    scale: 0.9,
  },
  placement: {
    ndcX: -0.54,
    ndcY: -0.02,
    distance: 7,
    faceCamera: true,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'La Logística del Tiempo',
      font: '700 44px "Space Grotesk", system-ui, sans-serif',
      color: '#c4b5fd',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.82,
        distance: 7,
      },
    },
    {
      text: '¿Alguna vez te has preguntado cómo tu celular sabe la hora exacta al segundo? No la calcula solo: la recibe de una gran cadena de "logística del tiempo" que conecta torres celulares, servidores de Internet y satélites de GPS alrededor del planeta.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.5,
        distance: 7,
      },
    },
    {
      text: 'En el corazón de toda esa cadena están los relojes atómicos. Desde laboratorios especializados y satélites en órbita, envían señales de sincronización hacia abajo hasta tu teléfono, manteniendo coordinados el GPS, los bancos y las telecomunicaciones.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: -0.14,
        distance: 7,
      },
    },
  ],
});

sceneManager.addScene({
  id: 'scene11',
  stopId: 'scene11',
  model: {
    create: createAtomicClockModel,
    scale: 0.92,
  },
  placement: {
    ndcX: -0.54,
    ndcY: -0.02,
    distance: 7,
    faceCamera: true,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'El Reloj Atómico',
      font: '700 44px "Space Grotesk", system-ui, sans-serif',
      color: '#fde68a',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.82,
        distance: 7,
      },
    },
    {
      text: 'Un reloj normal usa un péndulo o un cristal de cuarzo que con el tiempo se atrasa o se adelanta. Un reloj atómico, en cambio, usa como "péndulo" el salto de los electrones entre dos niveles de energía dentro de un átomo, normalmente de cesio.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.5,
        distance: 7,
      },
    },
    {
      text: 'Gracias a la mecánica cuántica, ese salto ocurre siempre con la misma frecuencia exacta: más de 9 mil millones de ciclos por segundo, igual en cualquier lugar del universo. Esa precisión permite que el GPS calcule tu ubicación con apenas unos metros de margen.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: -0.14,
        distance: 7,
      },
    },
  ],
});

sceneManager.addScene({
  id: 'scene12',
  stopId: 'scene12',
  model: {
    create: createLaserCavityModel,
    scale: 0.88,
  },
  placement: {
    ndcX: -0.54,
    ndcY: -0.02,
    distance: 7,
    faceCamera: true,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'El Láser',
      font: '700 44px "Space Grotesk", system-ui, sans-serif',
      color: '#fda4af',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.82,
        distance: 7,
      },
    },
    {
      text: 'La luz normal, como la de un bombillo, sale desordenada en todas direcciones y colores. En un láser, primero se excitan átomos para subir sus electrones a un nivel de energía más alto, esperando el momento para bajar.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.5,
        distance: 7,
      },
    },
    {
      text: 'Cuando pasa un fotón con la energía justa, provoca que bajen juntos y emitan copias idénticas de ese fotón, un efecto cuántico llamado emisión estimulada. Dos espejos hacen rebotar esa luz hasta formar un rayo concentrado y en perfecta sincronía.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: -0.14,
        distance: 7,
      },
    },
  ],
});

sceneManager.addScene({
  id: 'scene13',
  stopId: 'scene13',
  model: {
    create: createFiberOpticModel,
    scale: 0.92,
  },
  placement: {
    ndcX: -0.54,
    ndcY: -0.02,
    distance: 7,
    faceCamera: true,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'La Fibra Óptica',
      font: '700 44px "Space Grotesk", system-ui, sans-serif',
      color: '#67e8f9',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.86,
        distance: 7,
      },
    },
    {
      text: 'Como la luz láser es tan pura y estable, podemos encenderla y apagarla miles de millones de veces por segundo para convertir datos en rápidos pulsos luminosos.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.56,
        distance: 7,
      },
    },
    {
      text: 'Esos pulsos viajan por cables de fibra óptica —hilos de vidrio más delgados que un cabello— rebotando en su interior por ciudades y océanos enteros. Así, los láseres son una pieza clave de las comunicaciones por fibra óptica que hacen posible el Internet rápido que tenemos hoy.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: -0.06,
        distance: 7,
      },
    },
  ],
});

let solarFusionAura = null;

sceneManager.addScene({
  id: 'scene14',
  stopId: 'scene14',
  model: {
    url: './models/scene1.glb',
    scale: 0.45,
    animationMode: 'loop',
  },
  placement: {
    ndcX: -0.54,
    ndcY: -0.02,
    distance: 7,
    tiltDeg: [20, 15, 15],
    centerByBounds: true,
  },
  onModelLoad: ({ modelGroup }) => {
    solarFusionAura = attachSolarFusionAura({ modelGroup });
  },
  onUpdate: ({ delta, elapsed }) => {
    if (solarFusionAura) {
      solarFusionAura.update({ delta, elapsed });
    }
  },
  texts: [
    {
      text: 'El Sol',
      font: '700 44px "Space Grotesk", system-ui, sans-serif',
      color: '#fdba74',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.82,
        distance: 7,
      },
    },
    {
      text: 'La cuántica no solo impulsa nuestra tecnología: también hace posible la vida. En el núcleo del Sol, núcleos de hidrógeno se fusionan para crear helio, liberando la energía que nos da la luz y el calor que necesitamos para vivir.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: 0.5,
        distance: 7,
      },
    },
    {
      text: 'El detalle es que los núcleos de hidrógeno se repelen con tanta fuerza que, bajo la física clásica, ni siquiera el calor del Sol bastaría para unirlos. Es el tunelamiento cuántico el que les permite cruzar esa barrera, fusionarse en helio y mantener encendido al Sol.',
      font: '400 28px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'left',
      anchorX: 'left',
      anchorY: 'top',
      maxWidth: 640,
      placement: {
        ndcX: -0.06,
        ndcY: -0.14,
        distance: 7,
      },
    },
  ],
});

sceneManager.addScene({
  id: 'scene15',
  stopId: 'scene15',
  model: {
    create: createSolarFinaleModel,
    scale: 0.68,
  },
  placement: {
    ndcX: 0.0,
    ndcY: -0.58,
    distance: 7,
    faceCamera: true,
    centerByBounds: true,
  },
  texts: [
    {
      text: 'Un Mundo Cuántico',
      font: '700 44px "Space Grotesk", system-ui, sans-serif',
      color: '#fde68a',
      align: 'center',
      anchorX: 'center',
      anchorY: 'top',
      maxWidth: 760,
      placement: {
        ndcX: 0.0,
        ndcY: 0.9,
        distance: 7,
      },
    },
    {
      text: 'Desde los chips y los SSD de tu computador, los relojes atómicos que sincronizan tu celular y los láseres que mueven el Internet, hasta la luz del Sol... la mecánica cuántica no es ciencia ficción lejana: trabaja en silencio a tu alrededor cada segundo.',
      font: '400 26px "Space Grotesk", system-ui, sans-serif',
      color: '#ffffff',
      align: 'center',
      anchorX: 'center',
      anchorY: 'top',
      maxWidth: 920,
      placement: {
        ndcX: 0.0,
        ndcY: 0.56,
        distance: 7,
      },
    },
    {
      text: '¡Gracias por acompañarnos en Cuántica Interactiva!',
      font: '700 28px "Space Grotesk", system-ui, sans-serif',
      color: '#7dd3fc',
      align: 'center',
      anchorX: 'center',
      anchorY: 'top',
      maxWidth: 760,
      placement: {
        ndcX: 0.0,
        ndcY: 0.02,
        distance: 7,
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
