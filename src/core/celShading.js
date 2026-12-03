import * as THREE from 'three';

/**
 * Creates a 3-band NearestFilter DataTexture gradient map for cel-shading.
 */
export function createToonGradientMap(bands = [70, 165, 255]) {
  const gradientColors = new Uint8Array(bands);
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
  return gradientMap;
}

export const defaultGradientMap = createToonGradientMap();

/**
 * Converts mesh materials inside `root` to 3-band MeshToonMaterial,
 * keeping materials matching `unlitPattern` as unlit MeshBasicMaterial.
 */
export function applyCelShading(root, options = {}) {
  const {
    unlitPattern = /electron|glow/i,
    defaultUnlitColor = 0x66e0ff,
    defaultToonColor = 0xffffff,
    gradientMap = defaultGradientMap,
  } = options;

  function convertMaterial(oldMat) {
    if (!oldMat) return oldMat;

    if (oldMat.name && unlitPattern.test(oldMat.name)) {
      return new THREE.MeshBasicMaterial({
        color: oldMat.color ? oldMat.color.clone() : new THREE.Color(defaultUnlitColor),
      });
    }

    return new THREE.MeshToonMaterial({
      color: oldMat.color ? oldMat.color.clone() : new THREE.Color(defaultToonColor),
      map: oldMat.map || null,
      gradientMap,
    });
  }

  root.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    child.material = Array.isArray(child.material)
      ? child.material.map(convertMaterial)
      : convertMaterial(child.material);
  });
}
