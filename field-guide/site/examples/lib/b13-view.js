/* Shared by the b13 cards: real models from their bytes, pass and fail colors, small charts. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { STYLE as B8 } from "./b08-kit.js";
import { readGlb } from "./b13-glb.js";

const loader = new GLTFLoader();
export async function sceneOf(url) {
  const glb = await readGlb(url), { scene } = await loader.parseAsync(glb.bytes.buffer, "");
  scene.traverse((o) => { if (o.material?.map) o.material.map.anisotropy = 8; });
  return scene;
}
export const STYLE = `${B8}
.b13{--ok:light-dark(#11703f,#63d69c);--no:light-dark(#b3301a,#ff9c84);--okbg:light-dark(#d9f0e2,#173526);--nobg:light-dark(#fbdfd8,#43211a)}
.b13 .b13-chip{display:inline-block;font-size:12px;font-weight:400;white-space:nowrap}
.b13 .b13-chip.ok{color:var(--ok)}.b13 .b13-chip.no{color:var(--no)}.b13 .b13-chip.off{color:var(--mute)}
.b13 .fine{font-size:13px;color:var(--mute);margin:6px 0 0;max-width:none}
.b13 svg text{font-family:"IBM Plex Sans",sans-serif;fill:var(--mute);font-size:12px}
.b13 table td,.b13 table th{vertical-align:top}`;
export const chip = (cls, text) => Object.assign(document.createElement("span"), { className: `b13-chip ${cls}`, textContent: text });

export function svg(w, h, inner, label) {
  const box = document.createElement("div");
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" style="display:block;width:100%;height:auto">${inner}</svg>`;
  return box.firstChild;
}
export const points = (list) => list.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");
// Frees what a loaded scene holds.
export function freeScene(scene) {
  scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
}
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
