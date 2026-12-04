import * as THREE from 'three';

export const easings = {
  linear: (t) => t,
  smoothstep: (t) => t * t * (3 - 2 * t),
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};

export function formatVec3(v) {
  return `(${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`;
}

/**
 * Manages a master scroll-driven camera path with named scene stops,
 * resting hold zones (`holdVh`), and scroll-normalized transitions.
 */
export class CameraTimeline {
  constructor({ scene, fallbackCamera, scrollTrack = null, fps = 24, startFrame = 0 }) {
    this.scene = scene;
    this.activeCamera = fallbackCamera;
    this.scrollTrack = scrollTrack;
    this.fps = fps;
    this.startFrame = startFrame;

    this.stops = [];
    this.stopMap = new Map();
    this.segments = [];
    this.mixer = null;
    this.duration = 0;
    this.lastCameraTime = 0;
    this.totalScrollVh = 0;
  }

  addStop({
    id,
    frame = null,
    t = null,
    holdVh = 120,
    transitionVh = 200,
    easing = easings.linear,
    background = null,
  }) {
    if (!id) {
      throw new Error('CameraTimeline.addStop requires a unique `id`.');
    }
    if (this.stopMap.has(id)) {
      throw new Error(`CameraTimeline: duplicate stop id "${id}".`);
    }

    const stop = {
      id,
      index: this.stops.length,
      frame,
      t,
      holdVh: Math.max(0, holdVh),
      transitionVh: Math.max(1, transitionVh),
      easing: easing || easings.linear,
      background,
      holdStart: 0,
      holdEnd: 0,
      activeStart: 0,
      activeEnd: 1,
    };

    this.stops.push(stop);
    this.stopMap.set(id, stop);
    this.rebuildSegments();
    return this;
  }

  rebuildSegments() {
    this.segments = [];
    if (this.stops.length === 0) {
      this.totalScrollVh = 0;
      if (this.scrollTrack) {
        this.scrollTrack.style.height = '100vh';
      }
      return;
    }

    const rawSegments = [];
    const first = this.stops[0];
    rawSegments.push({
      type: 'hold',
      stopId: first.id,
      vh: first.holdVh,
    });

    for (let i = 1; i < this.stops.length; i++) {
      const prev = this.stops[i - 1];
      const curr = this.stops[i];
      rawSegments.push({
        type: 'transition',
        fromStopId: prev.id,
        toStopId: curr.id,
        vh: curr.transitionVh,
        easing: curr.easing,
      });
      rawSegments.push({
        type: 'hold',
        stopId: curr.id,
        vh: curr.holdVh,
      });
    }

    this.totalScrollVh = rawSegments.reduce((sum, seg) => sum + seg.vh, 0);

    let cursorVh = 0;
    for (const raw of rawSegments) {
      const start = this.totalScrollVh > 0 ? cursorVh / this.totalScrollVh : 0;
      cursorVh += raw.vh;
      const end = this.totalScrollVh > 0 ? cursorVh / this.totalScrollVh : 1;
      this.segments.push({ ...raw, start, end });
    }

    // Compute normalized hold and active visibility windows per stop
    for (let i = 0; i < this.stops.length; i++) {
      const stop = this.stops[i];
      const holdSeg = this.segments.find((s) => s.type === 'hold' && s.stopId === stop.id);
      const incoming = this.segments.find((s) => s.type === 'transition' && s.toStopId === stop.id);
      const outgoing = this.segments.find((s) => s.type === 'transition' && s.fromStopId === stop.id);

      stop.holdStart = holdSeg ? holdSeg.start : 0;
      stop.holdEnd = holdSeg ? holdSeg.end : 1;
      stop.activeStart = incoming ? incoming.start : 0;
      stop.activeEnd = outgoing ? outgoing.end : 1;
    }

    if (this.scrollTrack) {
      // Adding 100vh ensures (scrollHeight - innerHeight) equals totalScrollVh
      this.scrollTrack.style.height = `${this.totalScrollVh + 100}vh`;
    }
  }

  getStopTime(stopId) {
    const stop = this.stopMap.get(stopId);
    if (!stop || this.duration <= 0) return 0;

    const maxSafe = Math.max(0, this.duration - 0.001);
    let rawTime = 0;

    if (typeof stop.frame === 'number') {
      rawTime = (stop.frame - this.startFrame) / this.fps;
    } else if (typeof stop.t === 'number') {
      rawTime = stop.t * this.duration;
    } else {
      const denom = Math.max(1, this.stops.length - 1);
      rawTime = (stop.index / denom) * this.duration;
    }

    return THREE.MathUtils.clamp(rawTime, 0, maxSafe);
  }

  loadCamera(url, { loader, onLoad } = {}) {
    loader.load(
      url,
      (gltf) => {
        this.scene.add(gltf.scene);

        console.log(
          `[Camera] Loaded ${url}: ${gltf.cameras.length} cameras, ${gltf.animations.length} clips, ${gltf.scene.children.length} root nodes`
        );

        if (gltf.cameras.length > 0) {
          this.activeCamera = gltf.cameras[0];
          if (this.activeCamera.isPerspectiveCamera) {
            this.activeCamera.aspect = window.innerWidth / window.innerHeight;
          }
          this.activeCamera.far = Math.max(this.activeCamera.far || 0, 1000);
          this.activeCamera.updateProjectionMatrix();

          console.log(
            `[Camera] Active camera: name="${this.activeCamera.name || 'unnamed'}", type=${this.activeCamera.type}, fov=${this.activeCamera.fov ?? 'n/a'}, near=${this.activeCamera.near}, far=${this.activeCamera.far}`
          );
        } else {
          console.warn(
            `[Camera] No camera found in ${url} — keeping fallback camera. Re-export from Blender with Include -> Cameras enabled.`
          );
        }

        if (gltf.animations.length > 0) {
          gltf.animations.forEach((clip, idx) => {
            console.log(
              `[Camera] Clip [${idx}]: name="${clip.name || 'unnamed'}", duration=${clip.duration.toFixed(4)}s, tracks=${clip.tracks.length}`
            );
          });

          this.mixer = new THREE.AnimationMixer(gltf.scene);
          const clip = gltf.animations[0];
          this.duration = clip.duration;

          const action = this.mixer.clipAction(clip);
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
          action.play();

          const sampleRatios = [0, 0.25, 0.5, 0.75, 0.999];
          const samplePos = new THREE.Vector3();
          const sampleDir = new THREE.Vector3();
          sampleRatios.forEach((ratio) => {
            const sampleTime = ratio * this.duration;
            this.mixer.setTime(sampleTime);
            this.scene.updateMatrixWorld(true);
            this.activeCamera.getWorldPosition(samplePos);
            this.activeCamera.getWorldDirection(sampleDir);
            console.log(
              `[Camera] Sample ${(ratio * 100).toFixed(1)}% (t=${sampleTime.toFixed(4)}s): pos=${formatVec3(samplePos)}, dir=${formatVec3(sampleDir)}`
            );
          });

          this.stops.forEach((stop) => {
            console.log(
              `[CameraTimeline] Stop "${stop.id}" -> t=${this.getStopTime(stop.id).toFixed(4)}s (hold ${stop.holdStart.toFixed(2)}..${stop.holdEnd.toFixed(2)})`
            );
          });

          this.mixer.setTime(this.lastCameraTime);
          this.scene.updateMatrixWorld(true);
        } else {
          console.warn(
            `[Camera] No animation clips found in ${url} — camera will not move on scroll.`
          );
        }

        if (onLoad) onLoad(this);
      },
      undefined,
      (error) => {
        console.error(`[Camera] FAILED to load ${url}:`, error);
      }
    );
  }

  evaluateAtStop(stopId, callback) {
    if (this.mixer && this.duration > 0) {
      this.mixer.setTime(this.getStopTime(stopId));
    }
    this.scene.updateMatrixWorld(true);
    this.activeCamera.updateProjectionMatrix();

    callback(this.activeCamera);

    if (this.mixer) {
      this.mixer.setTime(this.lastCameraTime);
      this.scene.updateMatrixWorld(true);
    }
  }

  update(scrollProgress) {
    const s = THREE.MathUtils.clamp(scrollProgress, 0, 1);

    if (this.segments.length === 0) {
      return {
        scrollProgress: s,
        cameraTime: this.lastCameraTime,
        activeSegment: null,
        fromStop: null,
        toStop: null,
        transitionProgress: 0,
      };
    }

    let seg =
      this.segments.find((item) => item.end > item.start && s >= item.start && s <= item.end) ||
      this.segments[this.segments.length - 1];

    let cameraTime = 0;
    let fromStop = null;
    let toStop = null;
    let transitionProgress = 0;

    if (seg.type === 'hold') {
      const stop = this.stopMap.get(seg.stopId) || null;
      fromStop = stop;
      toStop = stop;
      transitionProgress = 0;
      cameraTime = this.getStopTime(seg.stopId);
    } else if (seg.type === 'transition') {
      const span = seg.end - seg.start;
      const localP = span > 0 ? THREE.MathUtils.clamp((s - seg.start) / span, 0, 1) : 1;
      const eased = seg.easing(localP);
      fromStop = this.stopMap.get(seg.fromStopId) || null;
      toStop = this.stopMap.get(seg.toStopId) || null;
      transitionProgress = eased;
      cameraTime = THREE.MathUtils.lerp(
        this.getStopTime(seg.fromStopId),
        this.getStopTime(seg.toStopId),
        eased
      );
    }

    if (this.mixer && this.duration > 0) {
      const maxSafe = Math.max(0, this.duration - 0.001);
      this.lastCameraTime = THREE.MathUtils.clamp(cameraTime, 0, maxSafe);
      this.mixer.setTime(this.lastCameraTime);
    }

    return {
      scrollProgress: s,
      cameraTime: this.lastCameraTime,
      activeSegment: seg,
      fromStop,
      toStop,
      transitionProgress,
    };
  }

  handleResize(width, height) {
    if (this.activeCamera.isPerspectiveCamera) {
      this.activeCamera.aspect = width / height;
    }
    this.activeCamera.far = Math.max(this.activeCamera.far || 0, 1000);
    this.activeCamera.updateProjectionMatrix();
  }
}
