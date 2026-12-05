import * as THREE from 'three';
import { applyCelShading } from './celShading.js';
import { createTextPlane } from './canvasText.js';
import { createImagePlane } from './imagePlane.js';
import { placeObjectRelativeToCamera } from './placement.js';
import { formatVec3 } from './cameraTimeline.js';

const _scaledOffset = new THREE.Vector3();
const _interpTilt = [0, 0, 0];

/**
 * Declarative registry for multi-scene 3D models, camera-anchored text & image planes,
 * cross-scene object transitions, animation playback modes, visibility culling,
 * and per-scene update callbacks.
 */
export class SceneManager {
  constructor({ scene, cameraTimeline, loader, debugShowAll = true }) {
    this.scene = scene;
    this.cameraTimeline = cameraTimeline;
    this.loader = loader;
    this.textureLoader = new THREE.TextureLoader();
    this.debugShowAll = debugShowAll;

    this.entries = [];
    this.entryMap = new Map();
    this.lastTimelineState = null;

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => this.redrawAllTexts());
    }
  }

  addScene(config) {
    const {
      id,
      stopId = null,
      model = null,
      placement = {},
      stopPlacements = null,
      travelSpace = 'camera',
      travelEasing = null,
      travelArc = null,
      texts = [],
      images = [],
      visibilityPadding = 0.002,
      onModelLoad = null,
      onUpdate = null,
    } = config;

    if (!id) {
      throw new Error('SceneManager.addScene requires a unique `id`.');
    }
    if (this.entryMap.has(id)) {
      throw new Error(`SceneManager: duplicate scene id "${id}".`);
    }

    const primaryStopId = stopId ?? (stopPlacements ? Object.keys(stopPlacements)[0] : null);

    const root = new THREE.Group();
    root.name = `scene-${id}`;
    this.scene.add(root);

    const defaultAnimationMode =
      model?.animationMode ?? (model?.loop === false ? 'once' : 'loop');
    const clampWhenFinished = model?.clampWhenFinished ?? true;
    const resetOnLeave = model?.resetOnLeave ?? true;
    const enterThreshold = THREE.MathUtils.clamp(model?.enterThreshold ?? 0.85, 0.5, 1);
    const clipModes = model?.clipModes || null;
    const baseScale = model?.scale ?? 1;

    const entry = {
      id,
      stopId: primaryStopId,
      root,
      placement,
      baseScale,
      stopPlacements,
      travelSpace,
      travelEasing,
      travelArc,
      worldPoses: new Map(),
      visibilityPadding,
      onModelLoad,
      onUpdate,
      modelGroup: null,
      modelLoaded: false,
      proceduralUpdate: null,
      centerOffset: new THREE.Vector3(),
      mixer: null,
      actions: [],
      animationMode: defaultAnimationMode,
      clampWhenFinished,
      resetOnLeave,
      enterThreshold,
      isInScene: false,
      textItems: [],
      imageItems: [],
      playAnimations({ reset = true, includeOnce = true } = {}) {
        for (const item of entry.actions) {
          if (item.mode === 'loop') continue;
          if (item.mode === 'once' && !includeOnce && item.hasPlayed) continue;
          if (reset) item.action.reset();
          item.action.paused = false;
          item.action.play();
          item.hasPlayed = true;
        }
      },
      resetAnimations() {
        let didReset = false;
        for (const item of entry.actions) {
          if (item.mode === 'loop') continue;
          item.action.reset();
          item.action.play();
          item.action.paused = true;
          item.hasPlayed = false;
          didReset = true;
        }
        if (didReset && entry.mixer) {
          entry.mixer.update(0);
        }
      },
    };

    if (model?.url) {
      const modelGroup = new THREE.Group();
      modelGroup.scale.setScalar(baseScale);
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
              const mode = (clipModes && clipModes[clip.name]) || defaultAnimationMode;
              const action = mixer.clipAction(clip);

              if (mode === 'loop') {
                action.setLoop(THREE.LoopRepeat, Infinity);
                action.play();
              } else {
                // 'once' or 'onEnter': pose cleanly on frame 0 until camera enters the scene
                action.setLoop(THREE.LoopOnce, 1);
                action.clampWhenFinished = clampWhenFinished;
                action.reset();
                action.play();
                action.paused = true;
              }

              entry.actions.push({
                action,
                clip,
                mode,
                hasPlayed: false,
              });
            });

            mixer.update(0);
            entry.mixer = mixer;
          }

          entry.modelLoaded = true;
          entry.isInScene = false;
          if (entry.onModelLoad) {
            entry.onModelLoad({
              gltf,
              modelGroup,
              box,
              size,
              center,
              mixer: entry.mixer,
              entry,
            });
          }
          this.repositionScene(entry);
        },
        undefined,
        (error) => {
          console.error(`[${id}] FAILED to load ${model.url}:`, error);
        }
      );
    } else if (typeof model?.create === 'function') {
      const modelGroup = new THREE.Group();
      modelGroup.scale.setScalar(baseScale);
      root.add(modelGroup);
      entry.modelGroup = modelGroup;

      const created = model.create({ scene: this.scene, modelGroup, entry });
      if (created?.object?.isObject3D && created.object !== modelGroup) {
        modelGroup.add(created.object);
      } else if (created?.isObject3D && created !== modelGroup) {
        modelGroup.add(created);
      }

      entry.proceduralUpdate = typeof created?.update === 'function' ? created.update : null;

      // Measure Box3 at origin before camera-relative placement
      modelGroup.position.set(0, 0, 0);
      modelGroup.quaternion.identity();
      modelGroup.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(modelGroup);
      const center = new THREE.Vector3();
      if (!box.isEmpty()) {
        box.getCenter(center);
      }
      entry.centerOffset.copy(center);
      entry.modelLoaded = true;
      entry.isInScene = false;
    }

    for (const textCfg of texts) {
      const textObj = createTextPlane(textCfg);
      root.add(textObj.mesh);
      entry.textItems.push({
        textObj,
        placement: textCfg.placement || {},
        stopId: textCfg.stopId || primaryStopId,
        baseOpacity: textCfg.opacity ?? 1,
      });
    }

    for (const imgCfg of images) {
      const imageObj = createImagePlane({
        ...imgCfg,
        textureLoader: this.textureLoader,
      });
      root.add(imageObj.mesh);
      entry.imageItems.push({
        imageObj,
        placement: imgCfg.placement || {},
        stopId: imgCfg.stopId || primaryStopId,
        baseOpacity: imgCfg.opacity ?? 1,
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

  getEntrySpanStopIds(entry) {
    const rawIds = entry.stopPlacements
      ? Object.keys(entry.stopPlacements)
      : entry.stopId
        ? [entry.stopId]
        : [];
    const unique = [...new Set(rawIds)];
    return unique.sort((a, b) => {
      const idxA = this.cameraTimeline.stopMap.get(a)?.index ?? 0;
      const idxB = this.cameraTimeline.stopMap.get(b)?.index ?? 0;
      return idxA - idxB;
    });
  }

  repositionScene(entry) {
    if (entry.modelGroup && entry.modelLoaded) {
      if (entry.stopPlacements) {
        entry.worldPoses.clear();
        for (const [sId, stopPlacement] of Object.entries(entry.stopPlacements)) {
          const merged = { ...entry.placement, ...stopPlacement };
          const scale = merged.scale ?? entry.baseScale;

          this.cameraTimeline.evaluateAtStop(sId, (camera) => {
            entry.modelGroup.scale.setScalar(scale);

            let centerOffset = null;
            if (merged.centerByBounds) {
              _scaledOffset
                .copy(entry.centerOffset)
                .multiplyScalar(entry.baseScale !== 0 ? scale / entry.baseScale : 1);
              centerOffset = _scaledOffset;
            }

            placeObjectRelativeToCamera(entry.modelGroup, camera, this.scene, {
              ...merged,
              centerOffset,
            });

            entry.worldPoses.set(sId, {
              position: entry.modelGroup.position.clone(),
              quaternion: entry.modelGroup.quaternion.clone(),
              scale,
            });
          });
        }
        this.updateModelTravel(entry, this.lastTimelineState);
      } else {
        this.cameraTimeline.evaluateAtStop(entry.stopId, (camera) => {
          placeObjectRelativeToCamera(entry.modelGroup, camera, this.scene, {
            ...entry.placement,
            centerOffset: entry.placement.centerByBounds ? entry.centerOffset : null,
          });
        });
      }
    }

    for (const { textObj, placement, stopId } of entry.textItems) {
      this.cameraTimeline.evaluateAtStop(stopId || entry.stopId, (camera) => {
        placeObjectRelativeToCamera(textObj.mesh, camera, this.scene, {
          faceCamera: true,
          ...placement,
        });
      });
    }

    for (const { imageObj, placement, stopId } of entry.imageItems) {
      this.cameraTimeline.evaluateAtStop(stopId || entry.stopId, (camera) => {
        placeObjectRelativeToCamera(imageObj.mesh, camera, this.scene, {
          faceCamera: true,
          ...placement,
        });
      });
    }
  }

  updateModelTravel(entry, timelineState) {
    if (!entry.stopPlacements || !entry.modelGroup || !entry.modelLoaded) return;

    const spanIds = this.getEntrySpanStopIds(entry);
    if (spanIds.length === 0) return;

    const applyWorldPose = (targetStopId) => {
      const pose = entry.worldPoses.get(targetStopId);
      if (!pose) return;
      entry.modelGroup.position.copy(pose.position);
      entry.modelGroup.quaternion.copy(pose.quaternion);
      entry.modelGroup.scale.setScalar(pose.scale);
    };

    if (!timelineState?.fromStop) {
      applyWorldPose(spanIds[0]);
      return;
    }

    const fromId = timelineState.fromStop.id;
    const toId = timelineState.toStop?.id ?? fromId;
    const rawT = timelineState.transitionProgress ?? 0;
    const t = entry.travelEasing ? entry.travelEasing(rawT) : rawT;

    const hasFrom = Object.prototype.hasOwnProperty.call(entry.stopPlacements, fromId);
    const hasTo = Object.prototype.hasOwnProperty.call(entry.stopPlacements, toId);

    if (hasFrom && hasTo) {
      if (fromId === toId) {
        applyWorldPose(fromId);
        return;
      }

      if (entry.travelSpace === 'camera') {
        const pA = { ...entry.placement, ...entry.stopPlacements[fromId] };
        const pB = { ...entry.placement, ...entry.stopPlacements[toId] };

        let ndcX = THREE.MathUtils.lerp(pA.ndcX ?? 0, pB.ndcX ?? 0, t);
        let ndcY = THREE.MathUtils.lerp(pA.ndcY ?? 0, pB.ndcY ?? 0, t);
        let distance = THREE.MathUtils.lerp(pA.distance ?? 8, pB.distance ?? 8, t);
        const scale = THREE.MathUtils.lerp(
          pA.scale ?? entry.baseScale,
          pB.scale ?? entry.baseScale,
          t
        );

        const tiltA = pA.tiltDeg || [0, 0, 0];
        const tiltB = pB.tiltDeg || [0, 0, 0];
        _interpTilt[0] = THREE.MathUtils.lerp(tiltA[0] ?? 0, tiltB[0] ?? 0, t);
        _interpTilt[1] = THREE.MathUtils.lerp(tiltA[1] ?? 0, tiltB[1] ?? 0, t);
        _interpTilt[2] = THREE.MathUtils.lerp(tiltA[2] ?? 0, tiltB[2] ?? 0, t);

        if (Array.isArray(entry.travelArc)) {
          const arc = Math.sin(Math.PI * t);
          ndcX += (entry.travelArc[0] ?? 0) * arc;
          ndcY += (entry.travelArc[1] ?? 0) * arc;
          distance += (entry.travelArc[2] ?? 0) * arc;
        }

        entry.modelGroup.scale.setScalar(scale);

        let centerOffset = null;
        if (pA.centerByBounds || pB.centerByBounds) {
          _scaledOffset
            .copy(entry.centerOffset)
            .multiplyScalar(entry.baseScale !== 0 ? scale / entry.baseScale : 1);
          centerOffset = _scaledOffset;
        }

        placeObjectRelativeToCamera(
          entry.modelGroup,
          this.cameraTimeline.activeCamera,
          this.scene,
          {
            ndcX,
            ndcY,
            distance,
            tiltDeg: _interpTilt,
            faceCamera: true,
            centerOffset,
          }
        );
      } else {
        const poseA = entry.worldPoses.get(fromId);
        const poseB = entry.worldPoses.get(toId);
        if (!poseA || !poseB) return;

        entry.modelGroup.position.lerpVectors(poseA.position, poseB.position, t);
        if (Array.isArray(entry.travelArc)) {
          const arc = Math.sin(Math.PI * t);
          entry.modelGroup.position.x += (entry.travelArc[0] ?? 0) * arc;
          entry.modelGroup.position.y += (entry.travelArc[1] ?? 0) * arc;
          entry.modelGroup.position.z += (entry.travelArc[2] ?? 0) * arc;
        }
        entry.modelGroup.quaternion.slerpQuaternions(poseA.quaternion, poseB.quaternion, t);
        entry.modelGroup.scale.setScalar(THREE.MathUtils.lerp(poseA.scale, poseB.scale, t));
      }
      return;
    }

    const fromIdx = timelineState.fromStop.index;
    const firstIdx = this.cameraTimeline.stopMap.get(spanIds[0])?.index ?? 0;
    if (fromIdx <= firstIdx) {
      applyWorldPose(spanIds[0]);
    } else {
      applyWorldPose(spanIds[spanIds.length - 1]);
    }
  }

  repositionAll() {
    for (const entry of this.entries) {
      this.repositionScene(entry);
    }
  }

  redrawAllTexts() {
    for (const entry of this.entries) {
      for (const { textObj } of entry.textItems) {
        textObj.redraw();
      }
    }
  }

  computeStopFade(stopId, timelineState) {
    if (!stopId || !timelineState?.activeSegment) return 1;
    const seg = timelineState.activeSegment;

    if (seg.type === 'hold') {
      return seg.stopId === stopId ? 1 : 0;
    }

    if (seg.type === 'transition') {
      const p = THREE.MathUtils.clamp(timelineState.transitionProgress ?? 0, 0, 1);
      const ss = (a, b, x) => {
        const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
        return t * t * (3 - 2 * t);
      };
      if (seg.fromStopId === stopId) return 1 - ss(0.05, 0.45, p);
      if (seg.toStopId === stopId) return ss(0.55, 0.95, p);
      return 0;
    }

    return 0;
  }

  computeSceneActiveState(entry, timelineState) {
    const spanIds = this.getEntrySpanStopIds(entry);
    const seg = timelineState?.activeSegment;
    if (spanIds.length === 0 || !seg) return true;

    const spanSet = new Set(spanIds);
    const p = timelineState.transitionProgress ?? 0;

    if (!entry.isInScene) {
      if (seg.type === 'hold' && spanSet.has(seg.stopId)) return true;
      if (seg.type === 'transition') {
        if (spanSet.has(seg.fromStopId) && spanSet.has(seg.toStopId)) return true;
        if (spanSet.has(seg.toStopId) && p >= entry.enterThreshold) return true;
        if (spanSet.has(seg.fromStopId) && p <= 1 - entry.enterThreshold) return true;
      }
      return false;
    }

    if (seg.type === 'hold' && spanSet.has(seg.stopId)) return true;
    if (seg.type === 'transition') {
      if (spanSet.has(seg.fromStopId) && spanSet.has(seg.toStopId)) return true;
      if (spanSet.has(seg.fromStopId) && p <= 0.5) return true;
      if (spanSet.has(seg.toStopId) && p >= 0.5) return true;
    }
    return false;
  }

  update(delta, elapsed, timelineState) {
    this.lastTimelineState = timelineState;
    const s = timelineState.scrollProgress;

    for (const entry of this.entries) {
      const spanIds = this.getEntrySpanStopIds(entry);
      const firstStop = spanIds.length > 0 ? this.cameraTimeline.stopMap.get(spanIds[0]) : null;
      const lastStop =
        spanIds.length > 0 ? this.cameraTimeline.stopMap.get(spanIds[spanIds.length - 1]) : null;

      const activeStart = firstStop ? firstStop.activeStart : 0;
      const activeEnd = lastStop ? lastStop.activeEnd : 1;

      entry.root.visible =
        this.debugShowAll ||
        !firstStop ||
        (s >= activeStart - entry.visibilityPadding && s <= activeEnd + entry.visibilityPadding);

      let localProgress = s;
      if (firstStop && activeEnd > activeStart) {
        localProgress = THREE.MathUtils.clamp(
          (s - activeStart) / (activeEnd - activeStart),
          0,
          1
        );
      }

      if (entry.modelLoaded) {
        this.updateModelTravel(entry, timelineState);

        const nowInScene = this.computeSceneActiveState(entry, timelineState);

        if (nowInScene && !entry.isInScene) {
          for (const item of entry.actions) {
            if (item.mode === 'onEnter' || (item.mode === 'once' && !item.hasPlayed)) {
              item.action.reset();
              item.action.paused = false;
              item.action.play();
              item.hasPlayed = true;
            }
          }
        } else if (!nowInScene && entry.isInScene && entry.resetOnLeave) {
          let didReset = false;
          for (const item of entry.actions) {
            if (item.mode === 'onEnter') {
              item.action.reset();
              item.action.play();
              item.action.paused = true;
              didReset = true;
            }
          }
          if (didReset && entry.mixer) {
            entry.mixer.update(0);
          }
        }

        entry.isInScene = nowInScene;
      }

      if (entry.root.visible && entry.mixer) {
        entry.mixer.update(delta);
      }

      if (entry.root.visible && entry.proceduralUpdate) {
        entry.proceduralUpdate({
          delta,
          elapsed,
          scrollProgress: s,
          localProgress,
          timelineState,
          entry,
        });
      }

      for (const { textObj, stopId, baseOpacity } of entry.textItems) {
        const fade = this.computeStopFade(stopId || entry.stopId, timelineState);
        textObj.uniforms.uTime.value = elapsed;
        textObj.uniforms.uProgress.value = localProgress;
        textObj.uniforms.uOpacity.value = baseOpacity * fade;
        textObj.mesh.visible = fade > 0.005;
      }

      for (const { imageObj, stopId, baseOpacity } of entry.imageItems) {
        const fade = this.computeStopFade(stopId || entry.stopId, timelineState);
        imageObj.uniforms.uTime.value = elapsed;
        imageObj.uniforms.uProgress.value = localProgress;
        imageObj.uniforms.uOpacity.value = baseOpacity * fade;
        imageObj.mesh.visible = fade > 0.005;
      }

      if (entry.onUpdate) {
        entry.onUpdate({
          delta,
          elapsed,
          scrollProgress: s,
          localProgress,
          timelineState,
          entry,
        });
      }
    }
  }
}
