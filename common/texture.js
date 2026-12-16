/**
 * three.js helpers shared by the sketches. Browser only: 'three' is resolved
 * by each page's import map.
 */
import * as THREE from 'three';

/** Wrap a canvas as a crisp, unfiltered texture. */
export function pixelTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
