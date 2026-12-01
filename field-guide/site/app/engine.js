/* Loading models, making renderers, and putting one object on a turntable. Used by the viewer and by demos. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const loader = new GLTFLoader();
export async function loadModel(url) {
  const { scene } = await loader.loadAsync(url);
  scene.traverse((o) => { if (o.material?.map) o.material.map.anisotropy = 8; });
  return scene;
}
export const loadTestModel = (name) => loadModel(new URL(`../../assets/test/${name}.glb`, import.meta.url).href);

export function countMesh(object) {
  let tris = 0, verts = 0;
  object.traverse((o) => {
    if (!o.isMesh) return;
    const { index, attributes } = o.geometry;
    verts += attributes.position.count;
    tris += (index ? index.count : attributes.position.count) / 3;
  });
  return { tris, verts };
}

export function makeRenderer() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const target = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  return { renderer, env: target.texture, free() { target.dispose(); renderer.dispose(); renderer.forceContextLoss(); } };
}

// Puts an object on a turntable: centered, with a hidden wireframe copy ready to switch on.
export function makeStage(entry, env) {
  const { object, setup, frame } = entry.isObject3D ? { object: entry } : entry;
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.7;
  const light = new THREE.DirectionalLight(0xffffff, 1.6);
  light.position.set(2, 3, 2);
  const table = new THREE.Group();
  table.add(object);
  scene.add(light, table);

  const box = new THREE.Box3().setFromObject(object, true);
  const size = box.getSize(new THREE.Vector3());
  object.position.sub(box.getCenter(new THREE.Vector3()));
  table.updateMatrixWorld(true);

  const clay = new THREE.MeshStandardMaterial({ color: 0xb9b9b4, roughness: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const ink = new THREE.LineBasicMaterial({ color: 0x1a3fd0 });
  const meshes = [];
  object.traverse((o) => { if (o.isMesh) meshes.push(o); });
  // How far it reaches sideways as it turns, so it can fill its panel without clipping.
  let reach = 0;
  const v = new THREE.Vector3();
  for (const { geometry: { attributes: { position } }, matrixWorld } of meshes) {
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(matrixWorld);
      reach = Math.max(reach, Math.hypot(v.x, v.z));
    }
  }
  const parts = meshes.map((mesh) => {
    const lines = new THREE.LineSegments(new THREE.WireframeGeometry(mesh.geometry), ink);
    lines.visible = false;
    mesh.add(lines);
    return { mesh, lines, material: mesh.material };
  });

  const extra = setup?.({ scene, table, object, size, light, env }) || {};

  return {
    scene, table, animate: extra.animate, resting: extra.resting,
    reach: frame?.reach ?? reach, rise: frame?.rise ?? size.y / 2,
    wireframe(on) { for (const p of parts) { p.lines.visible = on; p.mesh.material = on ? clay : p.material; } },
    free() {
      extra.dispose?.();
      clay.dispose(); ink.dispose();
      for (const p of parts) {
        p.lines.geometry.dispose();
        p.mesh.geometry.dispose();
        for (const m of [p.material].flat()) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
      }
    },
  };
}
