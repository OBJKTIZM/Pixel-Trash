/* Shared by the b10 damage cards: seeded numbers, textures painted from surface positions, materials, ground and shadows. */
import * as THREE from "three";
import { fbm, noise, smooth } from "./pilotb-booth.js";
import { groundDisc } from "./b09-kit.js";
import { random } from "./pilota-can.js";
export { fbm, noise, smooth, random };

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const tri = (x) => Math.abs(((x % 1) + 1) % 1 * 2 - 1) * 2 - 1;        // triangle wave, -1 to 1
export const num = (v) => Math.round(v).toLocaleString("en-US");
export const pct = (v) => `${Math.round(v * 100)}%`;
export const once = (fn) => { let v; return (...a) => (v ??= fn(...a)); };

export function canvas(w, h = w) {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  return [c, c.getContext("2d", { willReadFrequently: true })];
}
export function texture(c, data = false) {
  const t = new THREE.CanvasTexture(c);
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- Geometry ---------- */
export function geometry(pos, uv, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  if (index) g.setIndex(index);
  return g;
}
/* Which vertices share one normal: the same place and, when the mesh has normals, the same direction. */
export function smoothGroups(g) {
  const { position: p, normal: n } = g.attributes, seen = new Map(), out = new Int32Array(p.count);
  const r = (v, k) => Math.round(v * k);
  for (let i = 0; i < p.count; i++) {
    const key = `${r(p.getX(i), 1e5)},${r(p.getY(i), 1e5)},${r(p.getZ(i), 1e5)}` + (n ? `|${r(n.getX(i), 40)},${r(n.getY(i), 40)},${r(n.getZ(i), 40)}` : "");
    if (!seen.has(key)) seen.set(key, seen.size);
    out[i] = seen.get(key);
  }
  return out;
}
// Area-weighted normals for a list of positions, blended inside each smooth group.
export function normalsFor(pos, index, groups) {
  let top = 0;
  for (const g of groups) if (g > top) top = g;
  const sum = new Float32Array((top + 1) * 3), out = new Float32Array(pos.length);
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [index[t], index[t + 1], index[t + 2]]) { const k = groups[i] * 3; sum[k] += nx; sum[k + 1] += ny; sum[k + 2] += nz; }
  }
  for (let i = 0; i < groups.length; i++) {
    const k = groups[i] * 3, l = Math.hypot(sum[k], sum[k + 1], sum[k + 2]) || 1;
    out[i * 3] = sum[k] / l; out[i * 3 + 1] = sum[k + 1] / l; out[i * 3 + 2] = sum[k + 2] / l;
  }
  return out;
}
export function areaOf(g) {
  const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, at = (i) => (ix ? ix.getX(i) : i);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let sum = 0;
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a);
    sum += b.cross(c).length() / 2;
  }
  return sum;
}
// Gives a mesh a new shape, and refreshes the viewer's wireframe copy if it has one.
export function reshape(mesh, g) {
  if (mesh.geometry !== g) { mesh.geometry.dispose(); mesh.geometry = g; }
  for (const l of mesh.children) if (l.isLineSegments && !l.userData.keep) { l.geometry.dispose(); l.geometry = new THREE.WireframeGeometry(g); }
}

/* Where each texel of a W x H texture sits on a model: position and normal from the given geometry.
   pad texels of empty space around every island are filled in too. */
export function rasterUV(g, W, H = W, pad = 3) {
  const { position: P, normal: N, uv: T } = g.attributes, ix = g.index.array;
  const pos = new Float32Array(W * H * 3), nrm = new Float32Array(W * H * 3), on = new Uint8Array(W * H);
  for (let t = 0; t < ix.length; t += 3) {
    const id = [ix[t], ix[t + 1], ix[t + 2]], x = id.map((i) => T.getX(i) * W - 0.5), y = id.map((i) => (1 - T.getY(i)) * H - 0.5);
    const area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]);
    if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(...x))), x1 = Math.min(W - 1, Math.ceil(Math.max(...x))), y0 = Math.max(0, Math.floor(Math.min(...y))), y1 = Math.min(H - 1, Math.ceil(Math.max(...y)));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const b = ((i - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (j - y[0])) / area, c = ((x[1] - x[0]) * (j - y[0]) - (i - x[0]) * (y[1] - y[0])) / area, a = 1 - b - c;
      if (a < -0.001 || b < -0.001 || c < -0.001) continue;
      const o = j * W + i;
      on[o] = 1;
      for (const [arr, src] of [[pos, P], [nrm, N]]) {
        arr[o * 3] = a * src.getX(id[0]) + b * src.getX(id[1]) + c * src.getX(id[2]);
        arr[o * 3 + 1] = a * src.getY(id[0]) + b * src.getY(id[1]) + c * src.getY(id[2]);
        arr[o * 3 + 2] = a * src.getZ(id[0]) + b * src.getZ(id[1]) + c * src.getZ(id[2]);
      }
    }
  }
  const surface = on.slice();
  for (let k = 0; k < pad; k++) {
    const was = on.slice();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const o = j * W + i;
      if (was[o]) continue;
      const from = i && was[o - 1] ? o - 1 : i < W - 1 && was[o + 1] ? o + 1 : j && was[o - W] ? o - W : j < H - 1 && was[o + W] ? o + W : -1;
      if (from < 0) continue;
      on[o] = 1;
      for (let q = 0; q < 3; q++) { pos[o * 3 + q] = pos[from * 3 + q]; nrm[o * 3 + q] = nrm[from * 3 + q]; }
    }
  }
  return { W, H, pos, nrm, on, surface };
}

/* ---------- Materials ---------- */
// Shows a plain surface on the back of every face, so a torn shell has an inside.
export function twoFaced(m, color, { rough = 0.5, metal = 0 } = {}) {
  m.side = THREE.DoubleSide;
  const c = new THREE.Color(color);
  m.onBeforeCompile = (s) => {
    s.uniforms.backColor = { value: c };
    s.fragmentShader = "uniform vec3 backColor;\n" + s.fragmentShader
      .replace("#include <alphatest_fragment>", "#include <alphatest_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = backColor;")
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\nif (!gl_FrontFacing) { roughnessFactor = ${rough.toFixed(3)}; metalnessFactor = ${metal.toFixed(3)}; }`);
  };
  m.customProgramCacheKey = () => `b10-two-${rough}-${metal}`;
  return m;
}
/* Colored glass without a second render: the tint is blended, the reflections are added on top at full strength. */
export function glassMaterial({ color = 0x6f3d12, opacity = 0.4, roughness = 0.06, edge = 0.5, shine = 1.5 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, premultipliedAlpha: true, envMapIntensity: shine });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace("#include <premultiplied_alpha_fragment>", "")
      .replace("vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;",
        `float facing = min(1.0, abs(dot(normalize(vViewPosition), normal))); diffuseColor.a = mix(diffuseColor.a, 1.0, ${edge.toFixed(3)} * pow(1.0 - facing, 2.5));
         vec3 outgoingLight = totalDiffuse * diffuseColor.a + totalSpecular + totalEmissiveRadiance;`);
  };
  m.customProgramCacheKey = () => `b10-glass-${edge}`;
  return m;
}

/* ---------- Scenes for the shared viewer ---------- */
/* Ground, sun and shadows. half: how much the shadow covers, in metres. base: the height of the ground when the
   model doesn't stand at its own lowest point. add(table, y): anything else that turns with the model. */
export function outdoors({ half, kind = "concrete", disc = half * 1.1, power = 2, env = 0.75, from = [0.75, 1.25, 0.8], ground = null, add, seed = 5 }) {
  return ({ scene, table, size, light }) => {
    const floor = groundDisc(kind, disc, seed), y = ground ?? -size.y / 2;
    floor.position.y = y - 0.0004;
    table.add(floor);
    light.position.set(...from.map((v) => v * half * 3));
    light.intensity = power;
    scene.environmentIntensity = env;
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0006;
    light.shadow.normalBias = half * 0.012;
    light.shadow.radius = 3;
    Object.assign(light.shadow.camera, { left: -half * 1.2, right: half * 1.2, top: half * 1.2, bottom: -half * 1.2, near: half * 0.2, far: half * 9 });
    const extra = add?.(table, y, scene);
    return { animate: extra?.animate, dispose() { floor.geometry.dispose(); floor.material.map.dispose(); floor.material.dispose(); light.shadow.dispose?.(); extra?.dispose?.(); } };
  };
}
export const shadows = (object) => { object.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return object; };

/* ---------- Rust ---------- */
const tile = once(() => { const n = 256, v = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) v[y * n + x] = noise(x * 0.5, y * 0.5, 3.3) * 0.6 + noise(x * 0.23, y * 0.23, 9.1) * 0.4; return v; });
export const grain = (x, y) => tile()[((y & 255) << 8) | (x & 255)];
const RUST = [[0, [148, 84, 38]], [0.3, [136, 66, 26]], [0.65, [92, 42, 20]], [1, [52, 27, 17]]];
export function rustColor(v, g) {
  const t = clamp(v + (g - 0.5) * 0.7);
  for (let i = 1; i < RUST.length; i++) if (t <= RUST[i][0]) return mix3(RUST[i - 1][1], RUST[i][1], (t - RUST[i - 1][0]) / (RUST[i][0] - RUST[i - 1][0]));
  return RUST.at(-1)[1];
}
