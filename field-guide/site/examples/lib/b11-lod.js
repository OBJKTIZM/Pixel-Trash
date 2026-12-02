/* Tire LODs: simplified with meshoptimizer, measured, and baked into a billboard. */
import * as THREE from "three";
import { MeshoptSimplifier } from "three/addons/libs/meshopt_simplifier.module.js";
import { loadModel } from "../../app/viewer.js";

export const TARGETS = [0.5, 0.22, 0.08];      // share of the triangles to keep
export const VIEWS = 16, CELL = 128;           // billboard pictures around the tire, and their size in pixels
export const SNAP_PITCH = 0.07;

const p = new THREE.Vector3(), q = new THREE.Vector3();
export function countsOf(g) { return { tris: g.index.count / 3, verts: g.attributes.position.count }; }

// Keeps only the vertices an index uses.
function subset(g, index) {
  const copy = Uint32Array.from(index), [remap, n] = MeshoptSimplifier.compactMesh(copy), out = new THREE.BufferGeometry();
  for (const k of ["position", "normal", "uv"]) {
    const a = g.attributes[k], s = a.itemSize, arr = new Float32Array(n * s);
    for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) for (let c = 0; c < s; c++) arr[remap[i] * s + c] = a.array[i * s + c];
    out.setAttribute(k, new THREE.BufferAttribute(arr, s));
  }
  out.setIndex([...copy]);
  return out;
}
// The largest distance from any corner of the full model to the nearest point on the simplified one, in metres.
export function largestGap(full, simple) {
  const tri = new THREE.Triangle(), P = simple.attributes.position, ix = simple.index.array, F = full.attributes.position;
  let worst = 0;
  for (let i = 0; i < F.count; i++) {
    p.fromBufferAttribute(F, i);
    let best = Infinity;
    for (let t = 0; t < ix.length && best > worst; t += 3) {
      tri.a.fromBufferAttribute(P, ix[t]); tri.b.fromBufferAttribute(P, ix[t + 1]); tri.c.fromBufferAttribute(P, ix[t + 2]);
      best = Math.min(best, tri.closestPointToPoint(p, q).distanceTo(p));
    }
    worst = Math.max(worst, best);
  }
  return worst;
}
/* How far a point can be from where a billboard shows it: each picture is right for one direction, and the camera
   can be half a step away from it. Measured over every corner of the full model. */
function billboardGap(full) {
  const F = full.attributes.position, half = Math.PI / VIEWS;
  let worst = 0;
  for (let i = 0; i < F.count; i++) { const x = F.getX(i), z = F.getZ(i); worst = Math.max(worst, Math.abs(Math.hypot(x, z) * 2 * Math.sin(half / 2))); }
  return worst;
}

// Loads the tire as dumped, centered on the ground.
export async function loadTire() {
  const scene = await loadModel(new URL("../../../assets/extra/tyre.glb", import.meta.url).href);
  let mesh = null;
  scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o.isMesh) mesh = o; });
  const src = mesh.geometry, g = new THREE.BufferGeometry();
  for (const k of ["position", "normal", "uv"]) g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(src.attributes[k].array), src.attributes[k].itemSize));
  g.setIndex([...src.index.array]);
  g.applyMatrix4(mesh.matrixWorld);
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-c.x, -g.boundingBox.min.y - 0.03, -c.z);      // sunk 3 cm: the model is posed half buried
  g.computeBoundingBox();
  return { geometry: g, material: mesh.material };
}

export async function makeLods(tire) {
  await MeshoptSimplifier.ready;
  const full = tire.geometry, index = Uint32Array.from(full.index.array), pos = full.attributes.position.array, scale = MeshoptSimplifier.getScale(pos, 3);
  const list = [{ name: "LOD0", geometry: full, gap: 0, ...countsOf(full) }];
  for (const [i, share] of TARGETS.entries()) {
    const [kept, error] = MeshoptSimplifier.simplify(index, pos, 3, Math.round((index.length / 3) * share) * 3, 1, ["Permissive"]);
    const g = subset(full, kept);
    list.push({ name: `LOD${i + 1}`, geometry: g, gap: largestGap(full, g), reported: error * scale, ...countsOf(g) });
  }
  list.push({ name: "Billboard", billboard: true, gap: billboardGap(full), tris: 2, verts: 4 });
  return list;
}

/* Photographs LOD0 from VIEWS directions into one texture, at the angle it is usually seen from far away. */
export function bakeBillboard(renderer, scene, tire) {
  const b = tire.geometry.boundingBox, high = b.max.y - Math.max(0, b.min.y), reach = Math.max(...[b.min.x, b.max.x, b.min.z, b.max.z].map(Math.abs)) * 1.12;
  const COLS = 4, target = new THREE.WebGLRenderTarget(COLS * CELL, (VIEWS / COLS) * CELL, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  target.texture.generateMipmaps = true;
  target.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const cam = new THREE.OrthographicCamera(-reach, reach, reach, -reach, 0.1, 10), holder = new THREE.Group(), mesh = new THREE.Mesh(tire.geometry, tire.material), mid = high / 2;
  holder.add(mesh);
  const shot = new THREE.Scene();
  shot.environment = scene.environment;
  shot.environmentIntensity = scene.environmentIntensity;
  shot.add(...scene.userData.lights.map((l) => l.clone()), holder);
  cam.position.set(0, mid + Math.sin(SNAP_PITCH) * 4, Math.cos(SNAP_PITCH) * 4);
  cam.lookAt(0, mid, 0);
  const mapping = renderer.toneMapping, clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), auto = renderer.autoClear;
  // Nothing below the ground belongs in the picture.
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x1b1b1b, 0);
  renderer.setRenderTarget(target);
  renderer.autoClear = false;
  renderer.setScissorTest(false);
  renderer.clear();
  for (let i = 0; i < VIEWS; i++) {
    const x = (i % COLS) * CELL, y = Math.floor(i / COLS) * CELL;
    target.viewport.set(x, y, CELL, CELL); target.scissor.set(x, y, CELL, CELL); target.scissorTest = true;
    holder.rotation.y = -(i / VIEWS) * Math.PI * 2;
    renderer.setRenderTarget(target);
    renderer.render(shot, cam);
  }
  renderer.setRenderTarget(null);
  renderer.clippingPlanes = [];
  renderer.toneMapping = mapping; renderer.setClearColor(clear, alpha); renderer.autoClear = auto;
  // The card is only as tall as the tire in its pictures.
  const tall = (high / 2) * 1.35, geometry = new THREE.PlaneGeometry(2 * reach, 2 * tall).translate(0, mid, 0);
  const material = new THREE.MeshBasicMaterial({ map: target.texture, alphaTest: 0.5 });
  const card = new THREE.Mesh(geometry, material), uv = geometry.attributes.uv, base = Float32Array.from(uv.array, (v, i) => (i % 2 ? 0.5 + (v - 0.5) * (tall / reach) : v));
  // Turns the card to the camera and picks the nearest picture.
  card.face = (camera, turn) => {
    const a = Math.atan2(camera.position.x - card.parent.position.x, camera.position.z - card.parent.position.z);
    const k = ((Math.round(((a - turn) / (Math.PI * 2)) * VIEWS) % VIEWS) + VIEWS) % VIEWS, cx = k % COLS, cy = Math.floor(k / COLS);
    card.rotation.y = a - card.parent.rotation.y;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + base[i * 2]) / COLS, (cy + base[i * 2 + 1]) / (VIEWS / COLS));
    uv.needsUpdate = true;
    card.picture = k;
  };
  return { card, target, dispose() { target.dispose(); geometry.dispose(); material.dispose(); } };
}
