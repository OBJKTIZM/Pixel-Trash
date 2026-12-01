/* Silhouettes at true pixel size. Each one is the model in plain black, drawn straight at SIZE pixels with ordinary
   4x antialiasing, scaled so its longer side fills most of the picture. No perspective. */
import * as THREE from "three";

export const SIZE = 32, ANGLES = 24, FILL = 28;
const TAU = Math.PI * 2;

// One geometry with positions only.
export function shapeOf(object) {
  const out = [], v = new THREE.Vector3();
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (!o.isMesh) return;
    const { index, attributes: { position } } = o.geometry, n = index ? index.count : position.count;
    for (let i = 0; i < n; i++) out.push(...v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(o.matrixWorld).toArray());
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  return g;
}

export function makeSilhouettes(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), material = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const targets = new Map();
  const target = (w, h) => { const k = `${w},${h}`; if (!targets.has(k)) targets.set(k, new THREE.WebGLRenderTarget(w, h, { samples: 4, depthBuffer: true })); return targets.get(k); };
  const r = new THREE.Vector3(), u = new THREE.Vector3(), f = new THREE.Vector3();
  // Points the camera so the model, turned by yaw and seen from pitch, is centered and fills FILL of the pixels.
  function frame(g, yaw, pitch, fill) {
    const p = g.attributes.position.array, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    // Directions in the model's own space
    r.set(cy, 0, sy); f.set(-sy * cp, sp, cy * cp); u.set(sy * sp, cp, -cy * sp);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < p.length; i += 3) {
      const a = p[i], b = p[i + 1], c = p[i + 2], x = a * r.x + b * r.y + c * r.z, y = a * u.x + b * u.y + c * u.z, z = a * f.x + b * f.y + c * f.z;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    const half = Math.max(x1 - x0, y1 - y0) / 2 / fill, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, deep = z1 - z0;
    camera.left = -half; camera.right = half; camera.top = half; camera.bottom = -half; camera.near = 0; camera.far = deep * 3 + 0.01;
    camera.position.copy(r).multiplyScalar(mx).addScaledVector(u, my).addScaledVector(f, z1 + deep + 0.001);
    camera.up.copy(u);
    camera.lookAt(r.clone().multiplyScalar(mx).addScaledVector(u, my).addScaledVector(f, z0 - 1));
    camera.updateProjectionMatrix();
  }
  /* list: [{ g, yaw, pitch }]. Returns one Uint8Array of SIZE * SIZE coverage values (0 to 255) each, top row first. */
  function draw(list, size = SIZE) {
    const columns = Math.min(ANGLES, list.length), rows = Math.ceil(list.length / columns), W = columns * size, H = rows * size, t = target(W, H);
    const before = renderer.getRenderTarget(), auto = renderer.autoClear, scissor = renderer.getScissorTest();
    renderer.setRenderTarget(t);
    renderer.autoClear = false;
    renderer.setScissorTest(false);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    t.scissorTest = true;
    list.forEach(({ g, yaw, pitch }, i) => {
      mesh.geometry = g;
      frame(g, yaw, pitch, FILL / SIZE);
      t.viewport.set((i % columns) * size, Math.floor(i / columns) * size, size, size);
      t.scissor.copy(t.viewport);
      renderer.setRenderTarget(t);
      renderer.render(scene, camera);
    });
    const px = new Uint8Array(W * H * 4);
    t.viewport.set(0, 0, W, H); t.scissor.copy(t.viewport);
    renderer.readRenderTargetPixels(t, 0, 0, W, H, px);
    renderer.setRenderTarget(before);
    renderer.autoClear = auto; renderer.setScissorTest(scissor);
    return list.map((_, i) => {
      const out = new Uint8Array(size * size), cx = (i % columns) * size, cy = Math.floor(i / columns) * size;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) out[(size - 1 - y) * size + x] = px[((cy + y) * W + cx + x) * 4 + 3];
      return out;
    });
  }
  return { draw, free() { for (const t of targets.values()) t.dispose(); material.dispose(); } };
}
export const yawOf = (k) => (k / ANGLES) * TAU;

// Share of the pixels covered by either silhouette that belong to only one of them. 0: the same. 1: nothing shared.
export function difference(a, b) {
  let both = 0, any = 0;
  for (let i = 0; i < a.length; i++) { const p = a[i], q = b[i]; if (p < q) { both += p; any += q; } else { both += q; any += p; } }
  return any ? 1 - both / any : 0;
}
// Draws coverage values into a canvas of the same size.
export function paint(canvas, cover, [r, g, b] = [0, 0, 0], ground = null) {
  const x = canvas.getContext("2d"), img = x.createImageData(canvas.width, canvas.height);
  for (let i = 0; i < cover.length; i++) img.data.set(ground ? [0, 1, 2].map((k) => ground[k] + (([r, g, b][k] - ground[k]) * cover[i]) / 255).concat(255) : [r, g, b, cover[i]], i * 4);
  x.putImageData(img, 0, 0);
}
