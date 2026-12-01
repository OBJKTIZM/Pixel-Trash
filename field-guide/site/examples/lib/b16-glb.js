/* Making, opening and measuring GLB files in the page, for the b16 export cards. */
import * as THREE from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { canvasOf } from "./b16-kit.js";

export const makeGlb = async (object) => new Uint8Array(await new GLTFExporter().parseAsync(object, { binary: true }));
// A GLB doesn't store how sharp textures stay at a slant (anisotropy), so that is set again here.
export async function openGlb(bytes) {
  const { scene } = await new GLTFLoader().parseAsync(bytes.slice().buffer, "");
  scene.traverse((o) => { if (o.isMesh) for (const v of Object.values(o.material)) if (v?.isTexture) v.anisotropy = 8; });
  return scene;
}
// The JSON inside a GLB, read from its bytes with no loader.
export function jsonOf(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset), n = v.getUint32(12, true);
  return { json: JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + n))), jsonBytes: n, version: v.getUint32(4, true), total: v.getUint32(8, true) };
}
const LABELS = { POSITION: "Positions", NORMAL: "Normals", TEXCOORD_0: "UVs", TANGENT: "Tangents" };
// Where every byte of a GLB goes: [[label, bytes], ...], adding up to the file.
export function bytesBy(bytes) {
  const { json, jsonBytes } = jsonOf(bytes), out = new Map(), used = new Set(), add = (k, n) => out.set(k, (out.get(k) ?? 0) + n);
  const view = (i, label) => { if (used.has(i)) return; used.add(i); add(label, json.bufferViews[i].byteLength); };
  for (const m of json.meshes) for (const p of m.primitives) {
    for (const [k, a] of Object.entries(p.attributes)) view(json.accessors[a].bufferView, LABELS[k] ?? k);
    view(json.accessors[p.indices].bufferView, "Triangle list");
  }
  for (const im of json.images ?? []) view(im.bufferView, "Pictures");
  add("JSON", jsonBytes);
  add("Headers and padding", bytes.length - [...out.values()].reduce((n, v) => n + v, 0));
  return [...out];
}
export function meshesOf(scene) { const out = []; scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isMesh) out.push(o); }); return out; }
export function pixels(image, w = image.width, h = image.height, flip = false) {
  const c = canvasOf(w, h), x = c.getContext("2d", { willReadFrequently: true });
  if (flip) { x.translate(0, h); x.scale(1, -1); }
  x.drawImage(image, 0, 0, w, h);
  return x.getImageData(0, 0, w, h).data;
}
// How many pixels differ by more than `off` (0 to 255) in any of the channels.
export function differing(a, b, channels = [0, 1, 2], off = 0) {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) for (const k of channels) if (Math.abs(a[i + k] - b[i + k]) > off) { n++; break; }
  return n;
}
export function freeScene(scene) {
  scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const v of Object.values(m)) if (v?.isTexture) { v.dispose(); v.image?.close?.(); } m.dispose(); } });
}
export const boxOf = (o) => { const b = new THREE.Box3().setFromObject(o, true); return { box: b, size: b.getSize(new THREE.Vector3()), mid: b.getCenter(new THREE.Vector3()) }; };
