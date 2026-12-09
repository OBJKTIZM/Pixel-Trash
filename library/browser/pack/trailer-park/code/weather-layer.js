import * as THREE from 'three';

// Export stand-in for the game's shared weathering layer (a shader that adds rust,
// dirt, dust and fading by age, place and material). It is not part of the export:
// this takes the same call and changes nothing, so the pieces stay clean. The
// handles it returns are kept so code that sets them still runs.
export function weatherLayer() {
  return {
    age: { value: 0 },
    place: new THREE.Vector3(),
    relief: { value: 0 },
    rest() {},
    update() {},
    dispose() {},
  };
}
