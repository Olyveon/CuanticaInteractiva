import * as THREE from 'three';
import { applyCelShading } from './celShading.js';
import { createTextPlane } from './canvasText.js';
import { placeObjectRelativeToCamera } from './placement.js';
import { formatVec3 } from './cameraTimeline.js';

/**
 * Declarative registry for multi-scene 3D models, camera-anchored text planes,
 * looping animations, visibility culling, and per-scene update callbacks.
 */
export class SceneManager {
  constructor({ scene, cameraTimeline, loader, debugShowAll = true }) {
    this.scene = scene;
    this.cameraTimeline = cameraTimeline;
    this.loader = loader;
    this.debugShowAll = debugShowAll;

    this.entries = [];
    this.entryMap = new Map();
  }

  addScene(config) {
    const {
      id,
      stopId,
      model = null,
      placement = {},
      texts = [],
      visibilityPadding = 0.08,
      onUpdate = null,
    } = config;

    if (!id) {
      throw new Error('SceneManager.addScene requires a unique `id`.');
    }
    if (this.entryMap.has(id)) {
      throw new Error(`SceneManager: duplicate scene id "${id}".`);
    }

    const root = new THREE.Group();
    root.name = `scene-${id}`;
    this.scene.add(root);

    const entry = {
      id,
      stopId,
      root,
      placement,
      visibilityPadding,
      onUpdate,
      modelGroup: null,
      modelLoaded: false,
      centerOffset: new THREE.Vector3(),
      mixer: null,
      textItems: [],
    };

    if (model?.url) {
      const modelGroup = new THREE.Group();
      modelGroup.scale.setScalar(model.scale ?? 1);
      root.add(modelGroup);
      entry.modelGroup = modelGroup;

      this.loader.load(
        model.url,
        (gltf) => {
          if (model.celShade !== false) {
            applyCelShading(gltf.scene, model.celOptions);
          }
          modelGroup.add(gltf.scene);

          // Measure Box3 at origin before camera-relative placement
          modelGroup.position.set(0, 0, 0);
          modelGroup.quaternion.identity();
          modelGroup.updateMatrixWorld(true);

          const box = new THREE.Box3().setFromObject(modelGroup);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          if (!box.isEmpty()) {
            box.getSize(size);
            box.getCenter(center);
          }
          entry.centerOffset.copy(center);

          const clipSummary =
            gltf.animations.length > 0
              ? gltf.animations
                  .map(
                    (clip, i) =>
                      `[${i}] "${clip.name || 'unnamed'}" (${clip.duration.toFixed(3)}s)`
                  )
                  .join(', ')
              : '0 clips';

          console.log(`[${id}] Loaded ${model.url}: ${clipSummary}`);
          console.log(
            `[${id}] Box3 size=${formatVec3(size)}, center=${formatVec3(center)}, empty=${box.isEmpty()}`
          );

          if (gltf.animations.length > 0) {
            const mixer = new THREE.AnimationMixer(gltf.scene);
            gltf.animations.forEach((clip) => {
              const action = mixer.clipAction(clip);
              action.setLoop(THREE.LoopRepeat, Infinity);
              action.play();
            });
            entry.mixer = mixer;
          }

          entry.modelLoaded = true;
          this.repositionScene(entry);
        },
        undefined,
        (error) => {
          console.error(`[${id}] FAILED to load ${model.url}:`, error);
        }
      );
    }

    for (const textCfg of texts) {
      const textObj = createTextPlane(textCfg);
      root.add(textObj.mesh);
      entry.textItems.push({
        textObj,
        placement: textCfg.placement || {},
      });
    }

    this.entries.push(entry);
    this.entryMap.set(id, entry);
    this.repositionScene(entry);
    return entry;
  }

  getScene(id) {
    return this.entryMap.get(id);
  }

  repositionScene(entry) {
    this.cameraTimeline.evaluateAtStop(entry.stopId, (camera) => {
      if (entry.modelGroup && entry.modelLoaded) {
        placeObjectRelativeToCamera(entry.modelGroup, camera, this.scene, {
          ...entry.placement,
          centerOffset: entry.placement.centerByBounds ? entry.centerOffset : null,
        });
      }

      for (const { textObj, placement } of entry.textItems) {
        placeObjectRelativeToCamera(textObj.mesh, camera, this.scene, {
          faceCamera: true,
          ...placement,
        });
      }
    });
  }

  repositionAll() {
    for (const entry of this.entries) {
      this.repositionScene(entry);
    }
  }

  update(delta, elapsed, timelineState) {
    const s = timelineState.scrollProgress;

    for (const entry of this.entries) {
      const stop = this.cameraTimeline.stopMap.get(entry.stopId);

      entry.root.visible =
        this.debugShowAll ||
        !stop ||
        (s >= stop.activeStart - entry.visibilityPadding &&
          s <= stop.activeEnd + entry.visibilityPadding);

      let localProgress = s;
      if (stop && stop.activeEnd > stop.activeStart) {
        localProgress = THREE.MathUtils.clamp(
          (s - stop.activeStart) / (stop.activeEnd - stop.activeStart),
          0,
          1
        );
      }

      if (entry.root.visible && entry.mixer) {
        entry.mixer.update(delta);
      }

      for (const { textObj } of entry.textItems) {
        textObj.uniforms.uTime.value = elapsed;
        textObj.uniforms.uProgress.value = localProgress;
      }

      if (entry.onUpdate) {
        entry.onUpdate({
          delta,
          elapsed,
          scrollProgress: s,
          localProgress,
          entry,
        });
      }
    }
  }
}
