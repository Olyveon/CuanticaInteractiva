import * as THREE from 'three';
import { defaultGradientMap } from './celShading.js';

function toonMat(color, extra = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: defaultGradientMap,
    ...extra,
  });
}

function glowMat(color, extra = {}) {
  return new THREE.MeshBasicMaterial({
    color,
    ...extra,
  });
}

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Scene 4: Everyday quantum technology & life orbiting a quantum core.
 * Nodes: microchip, satellite, light pulse, and sun.
 */
export function createEverydayQuantumModel() {
  const group = new THREE.Group();

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 24, 24),
    glowMat(0x38bdf8)
  );
  group.add(core);

  const coreHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 24),
    glowMat(0x60a5fa, { transparent: true, opacity: 0.28, depthWrite: false })
  );
  group.add(coreHalo);

  const coreRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.018, 12, 48),
    glowMat(0x93c5fd, { transparent: true, opacity: 0.75 })
  );
  coreRing.rotation.x = Math.PI * 0.35;
  group.add(coreRing);

  const orbitTrack = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.012, 10, 64),
    glowMat(0x60a5fa, { transparent: true, opacity: 0.3 })
  );
  orbitTrack.rotation.x = Math.PI * 0.42;
  orbitTrack.rotation.y = 0.25;
  group.add(orbitTrack);

  // Node 1: Microchip
  const chip = new THREE.Group();
  const chipBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.06, 0.22),
    toonMat(0x0f766e)
  );
  chip.add(chipBody);
  const chipDie = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.075, 0.11),
    glowMat(0x38bdf8)
  );
  chip.add(chipDie);
  const pinGeo = new THREE.BoxGeometry(0.03, 0.02, 0.06);
  const pinMat = toonMat(0xfbbf24);
  for (let i = -1; i <= 1; i++) {
    const p1 = new THREE.Mesh(pinGeo, pinMat);
    p1.position.set(i * 0.065, -0.01, 0.13);
    const p2 = new THREE.Mesh(pinGeo, pinMat);
    p2.position.set(i * 0.065, -0.01, -0.13);
    chip.add(p1, p2);
  }
  group.add(chip);

  // Node 2: GPS Satellite
  const sat = new THREE.Group();
  const satBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12),
    toonMat(0xe2e8f0)
  );
  satBody.rotation.z = Math.PI * 0.5;
  sat.add(satBody);
  const wingGeo = new THREE.BoxGeometry(0.08, 0.015, 0.22);
  const wingMat = toonMat(0x2563eb);
  const w1 = new THREE.Mesh(wingGeo, wingMat);
  w1.position.set(0, 0, 0.17);
  const w2 = new THREE.Mesh(wingGeo, wingMat);
  w2.position.set(0, 0, -0.17);
  sat.add(w1, w2);
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 12, 12),
    glowMat(0xa5b4fc)
  );
  dish.position.set(0.09, 0, 0);
  sat.add(dish);
  group.add(sat);

  // Node 3: Light / Internet pulse node
  const pulseNode = new THREE.Group();
  const pulseCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.1, 0),
    glowMat(0xe879f9)
  );
  const pulseRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.012, 8, 32),
    glowMat(0xf0abfc, { transparent: true, opacity: 0.7 })
  );
  pulseNode.add(pulseCore, pulseRing);
  group.add(pulseNode);

  // Node 4: Sun / Life
  const sunNode = new THREE.Group();
  const sunSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 18, 18),
    glowMat(0xfbbf24)
  );
  const sunGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 18, 18),
    glowMat(0xf97316, { transparent: true, opacity: 0.35, depthWrite: false })
  );
  sunNode.add(sunSphere, sunGlow);
  group.add(sunNode);

  const nodes = [
    { obj: chip, angle: 0, tilt: 0.35 },
    { obj: sat, angle: Math.PI * 0.5, tilt: -0.3 },
    { obj: pulseNode, angle: Math.PI, tilt: 0.35 },
    { obj: sunNode, angle: Math.PI * 1.5, tilt: -0.3 },
  ];

  return {
    object: group,
    update({ elapsed }) {
      const pulse = 1 + Math.sin(elapsed * 2.5) * 0.07;
      coreHalo.scale.setScalar(pulse);
      coreRing.rotation.z = elapsed * 0.9;
      coreRing.rotation.y = Math.sin(elapsed * 0.5) * 0.3;

      const radius = 0.68;
      for (const n of nodes) {
        const a = n.angle + elapsed * 0.55;
        n.obj.position.set(
          Math.cos(a) * radius,
          Math.sin(a) * radius * 0.42 + Math.sin(a * 2 + elapsed) * 0.06,
          Math.sin(a) * radius * 0.65
        );
        n.obj.rotation.y = elapsed * 0.8 + n.angle;
        n.obj.rotation.x = n.tilt;
      }
      pulseRing.rotation.x = elapsed * 2.0;
    },
  };
}

/**
 * Scene 5: Discrete quantum energy levels ("cuantos").
 * Electron jumps cleanly between 3 quantized orbits and emits a photon when dropping.
 */
export function createQuantaLevelsModel() {
  const group = new THREE.Group();
  const radii = [0.3, 0.54, 0.78];
  const levelColors = [0x34d399, 0x38bdf8, 0xfbbf24];

  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 20, 20),
    glowMat(0xf97316)
  );
  group.add(nucleus);

  const ringMeshes = radii.map((r, i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.015, 12, 64),
      glowMat(levelColors[i], { transparent: true, opacity: 0.48 })
    );
    group.add(ring);
    return ring;
  });

  const electron = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 16, 16),
    glowMat(0x67e8f9)
  );
  const electronGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 16, 16),
    glowMat(0x38bdf8, { transparent: true, opacity: 0.35, depthWrite: false })
  );
  electron.add(electronGlow);
  group.add(electron);

  const photon = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 12),
    glowMat(0xfde047, { transparent: true, opacity: 0 })
  );
  photon.visible = false;
  group.add(photon);

  // Subtle group tilt so rings are clearly visible facing camera
  group.rotation.x = 0.38;

  const levelSequence = [0, 1, 2, 0];
  const stepDuration = 1.65;
  let angle = 0;

  return {
    object: group,
    update({ delta, elapsed }) {
      const cyclePos = (elapsed / stepDuration) % levelSequence.length;
      const stepIdx = Math.floor(cyclePos);
      const stepPhase = cyclePos - stepIdx;
      const currentLevel = levelSequence[stepIdx];
      const nextLevel = levelSequence[(stepIdx + 1) % levelSequence.length];

      // Crisp quantum jump near the end of each step (never lingering in between)
      const jumpT = smoothstep(0.82, 0.94, stepPhase);
      const activeRadius = THREE.MathUtils.lerp(
        radii[currentLevel],
        radii[nextLevel],
        jumpT
      );

      // Faster orbital speed on inner orbits
      const speed = 2.6 - currentLevel * 0.45;
      angle += delta * speed;

      electron.position.set(
        Math.cos(angle) * activeRadius,
        Math.sin(angle) * activeRadius,
        0
      );

      // Highlight active ring
      ringMeshes.forEach((ring, i) => {
        const isCurrent = i === (jumpT > 0.5 ? nextLevel : currentLevel);
        ring.material.opacity = isCurrent ? 0.95 : 0.32;
      });

      // Emit a photon pulse when dropping from level 2 -> 0 (stepIdx === 2 -> 3)
      if (stepIdx === 3 && stepPhase < 0.7) {
        const emitT = stepPhase / 0.7;
        photon.visible = true;
        const emitDist = THREE.MathUtils.lerp(radii[2] * 0.65, 1.05, emitT);
        photon.position.set(
          Math.cos(angle + 0.4) * emitDist,
          Math.sin(angle + 0.4) * emitDist,
          emitT * 0.25
        );
        photon.material.opacity = 1 - emitT;
        photon.scale.setScalar(1 + emitT * 0.4);
      } else {
        photon.visible = false;
      }

      nucleus.scale.setScalar(1 + Math.sin(elapsed * 3.5) * 0.06);
    },
  };
}

/**
 * Scene 7: Semiconductor band gap & electric control switch.
 * Lower valence band, forbidden gap, upper conduction band, and pulsing electric gate.
 */
export function createSemiconductorGateModel() {
  const group = new THREE.Group();

  // Valence band (bottom slab)
  const valenceSlab = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.16, 0.42),
    toonMat(0x312e81)
  );
  valenceSlab.position.set(0, -0.38, 0);
  group.add(valenceSlab);

  // Conduction band (top slab)
  const conductionSlab = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.16, 0.42),
    toonMat(0x0e7490)
  );
  conductionSlab.position.set(0, 0.38, 0);
  group.add(conductionSlab);

  // Forbidden energy gap indicator frame
  const gapFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.52, 0.34),
    glowMat(0x22d3ee, {
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      wireframe: true,
    })
  );
  group.add(gapFrame);

  // Electric control gate lever / bar on left
  const gateHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.7, 0.28),
    toonMat(0x475569)
  );
  gateHousing.position.set(-0.78, 0, 0);
  group.add(gateHousing);

  const gateLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 16, 16),
    glowMat(0xfacc15)
  );
  gateLight.position.set(-0.78, 0.22, 0.15);
  group.add(gateLight);

  // Energy bridge that glows when gate is ON
  const energyBridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.62, 16),
    glowMat(0xfde047, { transparent: true, opacity: 0.0, depthWrite: false })
  );
  energyBridge.position.set(-0.32, 0, 0);
  group.add(energyBridge);

  // 5 electrons streaming across the band
  const electrons = [];
  for (let i = 0; i < 5; i++) {
    const e = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 14, 14),
      glowMat(0x67e8f9)
    );
    group.add(e);
    electrons.push({ mesh: e, offset: i / 5 });
  }

  group.rotation.y = 0.24;
  group.rotation.x = 0.15;

  return {
    object: group,
    update({ elapsed }) {
      const cycle = (elapsed * 0.25) % 1; // 4s cycle
      const isOn = cycle < 0.6;
      const gateTransition = isOn
        ? smoothstep(0.0, 0.12, cycle) * (1 - smoothstep(0.5, 0.6, cycle))
        : 0;

      gateLight.material.color.setHex(isOn ? 0xfacc15 : 0x334155);
      gateLight.position.y = THREE.MathUtils.lerp(-0.18, 0.22, gateTransition);
      energyBridge.material.opacity = gateTransition * 0.35;
      conductionSlab.material.color.setHex(isOn ? 0x0891b2 : 0x164e63);

      for (const item of electrons) {
        const u = (elapsed * 0.38 + item.offset) % 1;
        const x = THREE.MathUtils.lerp(-0.6, 0.6, u);
        // Hop up through the energy bridge at x around -0.32 when gate is ON
        const hopUp = smoothstep(-0.46, -0.18, x);
        const dropDown = 1 - smoothstep(0.45, 0.6, x);
        const y = isOn
          ? THREE.MathUtils.lerp(-0.24, 0.24, hopUp * dropDown * gateTransition)
          : -0.24;

        item.mesh.position.set(
          x,
          y,
          Math.sin(elapsed * 3 + item.offset * 6.28) * 0.08
        );
      }
    },
  };
}

/**
 * Scene 8: Quantum tunneling wave & standing wave guitar-string analogy.
 * Wave approaches barrier, decays exponentially through it, and emerges on the right.
 */
export function createTunnelingWaveModel() {
  const group = new THREE.Group();

  // Energy barrier in center
  const barrier = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.85, 0.36),
    glowMat(0xc026d3, { transparent: true, opacity: 0.35, depthWrite: false })
  );
  group.add(barrier);

  const barrierEdge = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.86, 0.37),
    glowMat(0xf0abfc, { transparent: true, opacity: 0.55, wireframe: true })
  );
  group.add(barrierEdge);

  // Wave nodes (guitar string / probability wave)
  const count = 29;
  const waveNodes = [];
  const nodeGeo = new THREE.SphereGeometry(0.032, 10, 10);
  for (let i = 0; i < count; i++) {
    const x = THREE.MathUtils.lerp(-0.82, 0.82, i / (count - 1));
    const isRight = x > 0.12;
    const node = new THREE.Mesh(
      nodeGeo,
      glowMat(isRight ? 0x67e8f9 : 0xe879f9)
    );
    node.position.set(x, 0, 0);
    group.add(node);
    waveNodes.push({ mesh: node, x });
  }

  // Traveling tunneling electron pulse
  const electron = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 16, 16),
    glowMat(0x38bdf8)
  );
  const electronRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.012, 8, 24),
    glowMat(0xbae6fd, { transparent: true, opacity: 0.8 })
  );
  electron.add(electronRing);
  group.add(electron);

  group.rotation.y = 0.18;
  group.rotation.x = 0.14;

  return {
    object: group,
    update({ elapsed }) {
      for (const item of waveNodes) {
        const x = item.x;
        let amp = 0.26;
        if (x > -0.12 && x < 0.12) {
          const t = (x + 0.12) / 0.24;
          amp = THREE.MathUtils.lerp(0.26, 0.09, t);
        } else if (x >= 0.12) {
          amp = 0.09;
        }
        const y = Math.sin(x * 11 - elapsed * 5.2) * amp;
        item.mesh.position.y = y;
      }

      // Electron travels left -> through barrier -> right on a 2.8s cycle
      const u = (elapsed / 2.8) % 1;
      const ex = THREE.MathUtils.lerp(-0.82, 0.82, u);
      const insideBarrier = Math.abs(ex) < 0.14;
      electron.position.set(
        ex,
        Math.sin(ex * 11 - elapsed * 5.2) * (ex > 0.12 ? 0.09 : 0.22),
        0.04
      );
      electronRing.rotation.y = elapsed * 3;
      electronRing.scale.setScalar(insideBarrier ? 1.35 : 1.0);
      barrier.material.opacity = insideBarrier ? 0.55 : 0.32;
    },
  };
}

/**
 * Scene 9: SSD Floating-Gate Memory Cell using quantum tunneling.
 * Electrons tunnel through the oxide insulator into the floating gate (bit = 1),
 * stay trapped when voltage turns off, and tunnel out on erase (bit = 0).
 */
export function createSsdCellModel() {
  const group = new THREE.Group();

  // Silicon substrate channel (bottom)
  const substrate = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.18, 0.55),
    toonMat(0x1e293b)
  );
  substrate.position.set(0, -0.42, 0);
  group.add(substrate);

  // Tunnel oxide insulator layer (middle barrier)
  const oxide = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.14, 0.52),
    glowMat(0x38bdf8, { transparent: true, opacity: 0.28, depthWrite: false })
  );
  oxide.position.set(0, -0.22, 0);
  group.add(oxide);

  // Floating gate trap chamber (center-top)
  const gateChamber = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.36, 0.44),
    toonMat(0x0f172a, { transparent: true, opacity: 0.78 })
  );
  gateChamber.position.set(0, 0.08, 0);
  group.add(gateChamber);

  const gateRim = new THREE.Mesh(
    new THREE.BoxGeometry(0.97, 0.38, 0.46),
    glowMat(0x38bdf8, { transparent: true, opacity: 0.45, wireframe: true })
  );
  gateRim.position.copy(gateChamber.position);
  group.add(gateRim);

  // Top control gate electrode
  const controlGate = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.12, 0.52),
    toonMat(0x334155)
  );
  controlGate.position.set(0, 0.42, 0);
  group.add(controlGate);

  const voltageBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.17, 0.04, 0.54),
    glowMat(0xfacc15, { transparent: true, opacity: 0.1 })
  );
  voltageBar.position.set(0, 0.49, 0);
  group.add(voltageBar);

  // 4 trapped electrons
  const electrons = [];
  const xOffsets = [-0.28, -0.09, 0.09, 0.28];
  for (let i = 0; i < 4; i++) {
    const e = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 14, 14),
      glowMat(0x7dd3fc)
    );
    group.add(e);
    electrons.push({ mesh: e, x: xOffsets[i], phase: i * 1.1 });
  }

  group.rotation.y = 0.35;
  group.rotation.x = 0.22;

  return {
    object: group,
    update({ elapsed }) {
      // 5s cycle: 0..0.2 write pulse (tunnel in), 0.2..0.65 trapped (voltage off!),
      // 0.65..0.85 erase pulse (tunnel out), 0.85..1.0 empty
      const t = (elapsed / 5.0) % 1;
      let trapLevel = 0;
      let writeActive = false;
      let eraseActive = false;

      if (t < 0.22) {
        writeActive = true;
        trapLevel = smoothstep(0.04, 0.2, t);
      } else if (t < 0.65) {
        trapLevel = 1;
      } else if (t < 0.85) {
        eraseActive = true;
        trapLevel = 1 - smoothstep(0.67, 0.82, t);
      }

      voltageBar.material.opacity = writeActive ? 0.95 : eraseActive ? 0.85 : 0.08;
      voltageBar.material.color.setHex(eraseActive ? 0xf43f5e : 0xfacc15);
      oxide.material.opacity = writeActive || eraseActive ? 0.5 : 0.24;

      gateRim.material.opacity = THREE.MathUtils.lerp(0.28, 0.95, trapLevel);
      gateChamber.material.color.setHex(trapLevel > 0.5 ? 0x0369a1 : 0x0f172a);

      for (const item of electrons) {
        const y = THREE.MathUtils.lerp(-0.4, 0.08, trapLevel);
        const bob = Math.sin(elapsed * 3.2 + item.phase) * 0.025;
        const jitterX = Math.cos(elapsed * 2.4 + item.phase) * 0.02;
        item.mesh.position.set(item.x + jitterX, y + bob, 0);
      }
    },
  };
}

/**
 * Scene 10: Time logistics chain (Atomic Clock -> GPS Satellite -> Tower -> Smartphone).
 */
export function createTimeLogisticsModel() {
  const group = new THREE.Group();

  // 1. Atomic Clock Core (top left)
  const clockHub = new THREE.Group();
  clockHub.position.set(-0.46, 0.52, 0);
  const clockCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 16),
    glowMat(0xfbbf24)
  );
  const clockOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.015, 8, 32),
    glowMat(0xa5b4fc)
  );
  clockOrbit.rotation.x = 0.6;
  clockHub.add(clockCore, clockOrbit);
  group.add(clockHub);

  // 2. GPS Satellite (top right)
  const sat = new THREE.Group();
  sat.position.set(0.38, 0.48, 0);
  sat.rotation.z = -0.35;
  const satBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.16, 12),
    toonMat(0xe2e8f0)
  );
  satBody.rotation.z = Math.PI * 0.5;
  const panelGeo = new THREE.BoxGeometry(0.09, 0.015, 0.22);
  const panelMat = toonMat(0x4f46e5);
  const p1 = new THREE.Mesh(panelGeo, panelMat);
  p1.position.set(0, 0, 0.16);
  const p2 = new THREE.Mesh(panelGeo, panelMat);
  p2.position.set(0, 0, -0.16);
  sat.add(satBody, p1, p2);
  group.add(sat);

  // 3. Antenna Tower (middle left)
  const tower = new THREE.Group();
  tower.position.set(-0.34, -0.12, 0);
  const mast = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.42, 6),
    toonMat(0x64748b)
  );
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 12, 12),
    glowMat(0x818cf8)
  );
  beacon.position.set(0, 0.23, 0);
  tower.add(mast, beacon);
  group.add(tower);

  // 4. Smartphone (bottom right)
  const phone = new THREE.Group();
  phone.position.set(0.32, -0.45, 0.06);
  phone.rotation.set(-0.15, -0.25, 0.05);
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.48, 0.045),
    toonMat(0x1e293b)
  );
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.23, 0.39),
    glowMat(0x6366f1)
  );
  phoneScreen.position.set(0, 0, 0.025);
  const screenPulse = new THREE.Mesh(
    new THREE.RingGeometry(0.04, 0.065, 24),
    glowMat(0xe0e7ff)
  );
  screenPulse.position.set(0, 0.04, 0.028);
  phone.add(phoneBody, phoneScreen, screenPulse);
  group.add(phone);

  // Signal path curve: Clock -> Satellite -> Tower -> Phone
  const pathCurve = new THREE.CatmullRomCurve3([
    clockHub.position.clone(),
    sat.position.clone(),
    new THREE.Vector3(-0.34, 0.11, 0),
    new THREE.Vector3(0.32, -0.4, 0.08),
  ]);

  const guideLine = new THREE.Mesh(
    new THREE.TubeGeometry(pathCurve, 40, 0.01, 6, false),
    glowMat(0x818cf8, { transparent: true, opacity: 0.32 })
  );
  group.add(guideLine);

  const packets = [];
  for (let i = 0; i < 4; i++) {
    const pkt = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 12, 12),
      glowMat(0xfde047)
    );
    group.add(pkt);
    packets.push({ mesh: pkt, offset: i / 4 });
  }

  return {
    object: group,
    update({ elapsed }) {
      clockOrbit.rotation.y = elapsed * 1.4;
      clockCore.scale.setScalar(1 + Math.sin(elapsed * 4) * 0.08);
      sat.position.y = 0.48 + Math.sin(elapsed * 1.6) * 0.03;

      for (const p of packets) {
        const u = (elapsed * 0.42 + p.offset) % 1;
        pathCurve.getPointAt(u, p.mesh.position);
      }

      const beat = Math.pow(Math.max(0, Math.sin(elapsed * Math.PI * 2)), 4);
      screenPulse.scale.setScalar(1 + beat * 0.35);
      beacon.scale.setScalar(1 + beat * 0.4);
    },
  };
}

/**
 * Scene 11: Atomic Clock quantum resonator.
 * Stylized clock dial with ticking hand + central cesium atom jumping between 2 energy levels.
 */
export function createAtomicClockModel() {
  const group = new THREE.Group();

  // Outer clock bezel
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.045, 14, 64),
    toonMat(0x334155)
  );
  group.add(bezel);

  // 12 hour markers
  const tickGeo = new THREE.BoxGeometry(0.028, 0.07, 0.03);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(
      tickGeo,
      glowMat(i % 3 === 0 ? 0xfbbf24 : 0x94a3b8)
    );
    tick.position.set(Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0);
    tick.rotation.z = -a;
    group.add(tick);
  }

  // Ticking clock hand pivoted at center
  const handPivot = new THREE.Group();
  const handMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.48, 0.025),
    glowMat(0xfde047)
  );
  handMesh.position.set(0, 0.24, 0.03);
  handPivot.add(handMesh);
  group.add(handPivot);

  // Central cesium atom with 2 energy rings
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 18, 18),
    glowMat(0xf59e0b)
  );
  group.add(nucleus);

  const innerOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.012, 8, 48),
    glowMat(0x38bdf8, { transparent: true, opacity: 0.7 })
  );
  const outerOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.012, 8, 48),
    glowMat(0xfbbf24, { transparent: true, opacity: 0.7 })
  );
  group.add(innerOrbit, outerOrbit);

  const electron = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 14, 14),
    glowMat(0x67e8f9)
  );
  group.add(electron);

  // Expanding microwave resonance ring
  const waveRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.01, 8, 48),
    glowMat(0xfde68a, { transparent: true, opacity: 0.6 })
  );
  group.add(waveRing);

  group.rotation.y = 0.22;
  group.rotation.x = 0.1;

  return {
    object: group,
    update({ elapsed }) {
      // Sharp atomic tick every 0.75s
      const tickRate = elapsed / 0.75;
      const tickFloor = Math.floor(tickRate);
      const tickFrac = tickRate - tickFloor;
      const snap = smoothstep(0.0, 0.14, tickFrac);
      const stepAngle = ((tickFloor + snap) / 12) * Math.PI * 2;
      handPivot.rotation.z = -stepAngle;

      // Cesium electron oscillates rapidly between inner (0.24) and outer (0.38) levels
      const transitionMix = 0.5 + 0.5 * Math.sin(elapsed * 8.0);
      const eRadius = THREE.MathUtils.lerp(0.24, 0.38, transitionMix);
      const eAngle = elapsed * 3.8;
      electron.position.set(
        Math.cos(eAngle) * eRadius,
        Math.sin(eAngle) * eRadius,
        0.02
      );

      // Pulse ring synced with tick
      waveRing.scale.setScalar(0.8 + tickFrac * 1.4);
      waveRing.material.opacity = (1 - tickFrac) * 0.65;
    },
  };
}

/**
 * Scene 12: Laser optical cavity & stimulated emission.
 * Two mirrors + excited atoms + synchronized photon capsules + output laser beam.
 */
export function createLaserCavityModel() {
  const group = new THREE.Group();

  // Left full mirror
  const leftMirror = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.72, 0.45),
    toonMat(0x94a3b8)
  );
  leftMirror.position.set(-0.62, 0, 0);
  group.add(leftMirror);

  // Right partially reflective mirror
  const rightMirror = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.72, 0.45),
    glowMat(0xfda4af, { transparent: true, opacity: 0.5 })
  );
  rightMirror.position.set(0.28, 0, 0);
  group.add(rightMirror);

  // Cavity enclosure rails
  const railGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.9, 8);
  const railMat = toonMat(0x475569);
  const topRail = new THREE.Mesh(railGeo, railMat);
  topRail.rotation.z = Math.PI * 0.5;
  topRail.position.set(-0.17, 0.36, 0);
  const botRail = new THREE.Mesh(railGeo, railMat);
  botRail.rotation.z = Math.PI * 0.5;
  botRail.position.set(-0.17, -0.36, 0);
  group.add(topRail, botRail);

  // 4 Excited atoms inside cavity
  const atomPositions = [
    [-0.38, 0.14, 0.06],
    [-0.22, -0.14, -0.05],
    [-0.04, 0.12, -0.04],
    [0.1, -0.1, 0.06],
  ];
  const atoms = atomPositions.map((pos) => {
    const atom = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 14, 14),
      glowMat(0xfb7185)
    );
    atom.position.set(...pos);
    group.add(atom);
    return atom;
  });

  // Coherent bouncing photon capsules inside cavity
  const photons = [];
  const photonGeo = new THREE.CapsuleGeometry(0.022, 0.08, 6, 10);
  photonGeo.rotateZ(Math.PI * 0.5);
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(photonGeo, glowMat(0xfecdd3));
    p.position.y = THREE.MathUtils.lerp(-0.16, 0.16, (i % 3) / 2);
    p.position.z = (i % 2 === 0 ? 1 : -1) * 0.05;
    group.add(p);
    photons.push({ mesh: p, offset: i / 6 });
  }

  // Output coherent laser beam shooting right
  const laserBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.72, 16),
    glowMat(0xf43f5e)
  );
  laserBeam.rotation.z = Math.PI * 0.5;
  laserBeam.position.set(0.66, 0, 0);
  group.add(laserBeam);

  const beamHalo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.72, 16),
    glowMat(0xfb7185, { transparent: true, opacity: 0.3, depthWrite: false })
  );
  beamHalo.rotation.z = Math.PI * 0.5;
  beamHalo.position.set(0.66, 0, 0);
  group.add(beamHalo);

  group.rotation.y = -0.25;
  group.rotation.x = 0.15;

  return {
    object: group,
    update({ elapsed }) {
      // Photons bounce in phase between x=-0.52 and x=0.22
      for (const item of photons) {
        const ping = Math.abs(((elapsed * 1.4 + item.offset) % 2) - 1);
        item.mesh.position.x = THREE.MathUtils.lerp(-0.52, 0.22, ping);
      }

      atoms.forEach((a, idx) => {
        a.scale.setScalar(1 + Math.sin(elapsed * 5 + idx) * 0.14);
      });

      const beamPulse = 1 + Math.sin(elapsed * 8) * 0.12;
      beamHalo.scale.set(beamPulse, 1, beamPulse);
    },
  };
}

/**
 * Scene 13: Fiber Optic cable carrying fast laser data pulses via internal reflection.
 */
export function createFiberOpticModel() {
  const group = new THREE.Group();

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.82, -0.22, 0.12),
    new THREE.Vector3(-0.28, 0.18, -0.08),
    new THREE.Vector3(0.28, -0.14, 0.1),
    new THREE.Vector3(0.82, 0.2, -0.1),
  ]);

  // Translucent glass core
  const glassCore = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 64, 0.15, 20, false),
    glowMat(0x22d3ee, { transparent: true, opacity: 0.22, depthWrite: false })
  );
  group.add(glassCore);

  // Subtle wireframe cladding
  const cladding = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 32, 0.16, 12, false),
    glowMat(0x67e8f9, { transparent: true, opacity: 0.2, wireframe: true })
  );
  group.add(cladding);

  // Protective end jackets
  const jacketGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.18, 20);
  const jacketMat = toonMat(0x1e293b);
  const startCap = new THREE.Mesh(jacketGeo, jacketMat);
  startCap.position.copy(curve.getPointAt(0));
  startCap.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    curve.getTangentAt(0).normalize()
  );
  const endCap = new THREE.Mesh(jacketGeo, jacketMat);
  endCap.position.copy(curve.getPointAt(1));
  endCap.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    curve.getTangentAt(1).normalize()
  );
  group.add(startCap, endCap);

  // 6 Laser data packets zigzagging inside the fiber core
  const packets = [];
  const tempPos = new THREE.Vector3();
  const tempTan = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const normal = new THREE.Vector3();

  for (let i = 0; i < 6; i++) {
    const color = i % 2 === 0 ? 0x67e8f9 : 0xf472b6;
    const pkt = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 12, 12),
      glowMat(color)
    );
    group.add(pkt);
    packets.push({ mesh: pkt, offset: i / 6 });
  }

  group.rotation.x = 0.18;

  return {
    object: group,
    update({ elapsed }) {
      for (const item of packets) {
        const u = (elapsed * 0.55 + item.offset) % 1;
        curve.getPointAt(u, tempPos);
        curve.getTangentAt(u, tempTan);
        normal.crossVectors(tempTan, up).normalize();
        const bounce = Math.sin(u * Math.PI * 10) * 0.085;
        item.mesh.position.copy(tempPos).addScaledVector(normal, bounce);
      }
    },
  };
}

/**
 * Scene 14: Enhances the loaded `./models/scene1.glb` helium atom with a warm solar
 * corona halo and hydrogen protons tunneling inward to fuse into helium.
 */
export function attachSolarFusionAura({ modelGroup }) {
  const auraGroup = new THREE.Group();
  auraGroup.name = 'solar-fusion-aura';

  const coronaCore = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, 32, 32),
    glowMat(0xf97316, { transparent: true, opacity: 0.14, depthWrite: false })
  );
  auraGroup.add(coronaCore);

  const barrierRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.045, 12, 56),
    glowMat(0xfdba74, { transparent: true, opacity: 0.45, depthWrite: false })
  );
  auraGroup.add(barrierRing);

  const outerCoronaRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.25, 0.04, 12, 64),
    glowMat(0xfbbf24, { transparent: true, opacity: 0.35, depthWrite: false })
  );
  auraGroup.add(outerCoronaRing);

  // Two pairs of hydrogen protons tunneling into the helium nucleus
  const protons = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 16, 16),
      glowMat(0xff6b35, { transparent: true, opacity: 0.9 })
    );
    auraGroup.add(p);
    protons.push({
      mesh: p,
      angle: (i * Math.PI) / 2,
      phaseOffset: i < 2 ? 0 : 0.5,
    });
  }

  modelGroup.add(auraGroup);

  return {
    update({ elapsed }) {
      coronaCore.scale.setScalar(1 + Math.sin(elapsed * 2.8) * 0.05);
      outerCoronaRing.rotation.z = elapsed * 0.4;
      outerCoronaRing.rotation.x = Math.sin(elapsed * 0.6) * 0.25;
      barrierRing.rotation.y = elapsed * 0.7;

      for (const item of protons) {
        const t = (elapsed * 0.42 + item.phaseOffset) % 1;
        const dist = THREE.MathUtils.lerp(2.15, 0.15, smoothstep(0.05, 0.88, t));
        const spiralAngle = item.angle + elapsed * 0.9;
        item.mesh.position.set(
          Math.cos(spiralAngle) * dist,
          Math.sin(spiralAngle) * dist * 0.75,
          Math.sin(spiralAngle * 2) * 0.25
        );
        const fade = t < 0.15 ? t / 0.15 : t > 0.85 ? (1 - t) / 0.15 : 1;
        item.mesh.material.opacity = fade * 0.92;
      }
    },
  };
}

/**
 * Scene 15: Radiant Sun + orbiting Earth + quantum rings finale.
 */
export function createSolarFinaleModel() {
  const group = new THREE.Group();

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 28, 28),
    glowMat(0xfbbf24)
  );
  group.add(sun);

  const sunCorona = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 28, 28),
    glowMat(0xf97316, { transparent: true, opacity: 0.28, depthWrite: false })
  );
  group.add(sunCorona);

  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.014, 10, 64),
    glowMat(0x38bdf8, { transparent: true, opacity: 0.65 })
  );
  ringA.rotation.x = 1.1;
  ringA.rotation.y = 0.4;
  group.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.012, 10, 64),
    glowMat(0xfde68a, { transparent: true, opacity: 0.55 })
  );
  ringB.rotation.x = -0.95;
  ringB.rotation.y = -0.3;
  group.add(ringB);

  // Orbiting mini Earth
  const earth = new THREE.Group();
  const ocean = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 18, 18),
    toonMat(0x2563eb)
  );
  const land = new THREE.Mesh(
    new THREE.SphereGeometry(0.113, 12, 12, 0, Math.PI * 0.7, 0.4, 1.3),
    toonMat(0x22c55e)
  );
  earth.add(ocean, land);
  group.add(earth);

  return {
    object: group,
    update({ elapsed }) {
      sunCorona.scale.setScalar(1 + Math.sin(elapsed * 2.4) * 0.07);
      ringA.rotation.z = elapsed * 0.7;
      ringB.rotation.z = -elapsed * 0.55;

      const a = elapsed * 0.65;
      earth.position.set(
        Math.cos(a) * 0.84,
        Math.sin(a) * 0.34,
        Math.sin(a) * 0.62
      );
      earth.rotation.y = elapsed * 1.3;
    },
  };
}
