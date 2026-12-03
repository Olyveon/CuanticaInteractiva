import * as THREE from 'three';

const _camPos = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _camQuat = new THREE.Quaternion();
const _tiltQuat = new THREE.Quaternion();
const _tiltEuler = new THREE.Euler();
const _rotatedOffset = new THREE.Vector3();

/**
 * Positions and optionally orients an Object3D relative to `camera` at a given
 * normalized device coordinate (`ndcX`, `ndcY`) and `distance`.
 */
export function placeObjectRelativeToCamera(object, camera, scene, options = {}) {
  const {
    ndcX = 0,
    ndcY = 0,
    distance = 8,
    tiltDeg = null,
    faceCamera = false,
    centerOffset = null,
  } = options;

  scene.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  camera.getWorldPosition(_camPos);

  if (ndcX === 0 && ndcY === 0) {
    camera.getWorldDirection(_rayDir);
  } else {
    _rayDir.set(ndcX, ndcY, 0.5).unproject(camera).sub(_camPos).normalize();
  }

  _targetPos.copy(_camPos).addScaledVector(_rayDir, distance);

  if (faceCamera || tiltDeg) {
    camera.getWorldQuaternion(_camQuat);
    if (Array.isArray(tiltDeg)) {
      _tiltEuler.set(
        THREE.MathUtils.degToRad(tiltDeg[0] ?? 0),
        THREE.MathUtils.degToRad(tiltDeg[1] ?? 0),
        THREE.MathUtils.degToRad(tiltDeg[2] ?? 0)
      );
      _tiltQuat.setFromEuler(_tiltEuler);
      object.quaternion.copy(_camQuat).multiply(_tiltQuat);
    } else {
      object.quaternion.copy(_camQuat);
    }
  }

  object.position.copy(_targetPos);
  if (centerOffset) {
    _rotatedOffset.copy(centerOffset).applyQuaternion(object.quaternion);
    object.position.sub(_rotatedOffset);
  }
}
