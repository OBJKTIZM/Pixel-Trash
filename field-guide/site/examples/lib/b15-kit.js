/* Shared by the b15 cards: a photo studio for single models, styles and small elements. */
import * as THREE from "three";
import { loadModel } from "../../app/viewer.js";
import { contactPatch, disposeScene, el, sun } from "./pilotb-booth.js";

export { el };
export const num = (v, d = 0) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
export const canvasOf = (w, h = w) => el("canvas", { width: w, height: h });
export const sample = (text = "Sample data") => el("span", { className: "pt-sample", textContent: text });
export const chip = (kind, text) => el("span", { className: `b15-chip ${kind}`, textContent: text });
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const asset = (path) => loadModel(new URL(`../../../assets/${path}.glb`, import.meta.url).href);

export const STYLE = `.b15{display:grid;gap:12px;min-width:0;--ok:light-dark(#11703f,#63d69c);--no:light-dark(#b3301a,#ff9c84);--okbg:light-dark(#d9f0e2,#173526);--nobg:light-dark(#fbdfd8,#43211a);--warn:light-dark(#7a5600,#f0cf6f);--warnbg:light-dark(#f8ebc0,#40350f)}
.b15>*,.b15 .pt-card{min-width:0}.b15 canvas,.b15 img{display:block}
.b15 p{max-width:none}.pt-lesson .b15 p.fine{font-size:13px;line-height:1.45;color:var(--mute);margin:0}.pt-lesson .b15 p.fine b{color:var(--ink);font-weight:400}
.b15-chip{display:inline-block;font-size:12px;font-weight:400;white-space:nowrap;color:var(--mute)}
.b15-chip.ok{color:var(--ok)}.b15-chip.no{color:var(--no)}.b15-chip.warn{color:var(--warn)}
.b15 .row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
.b15 input[type=number]{font:400 15px "IBM Plex Sans",sans-serif;font-variant-numeric:tabular-nums;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:5px 7px;min-height:36px;width:100%;min-width:0}
.b15 input:focus-visible,.b15 [tabindex]:focus-visible{outline:3px solid var(--blue);outline-offset:2px}`;

/* ---------- Photos ---------- */
// Stands an object on y = 0 in a group: turned, then centered over the origin.
export function stood(object, { stand, yaw = 0 } = {}) {
  const inner = new THREE.Group(), out = new THREE.Group();
  inner.add(object);
  if (stand?.length === 4) inner.quaternion.set(...stand);
  else if (stand) inner.rotation.set(...stand);
  const turn = new THREE.Group();
  turn.add(inner); turn.rotation.y = yaw;
  out.add(turn);
  out.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(out, true), c = b.getCenter(new THREE.Vector3());
  turn.position.set(-c.x, -b.min.y, -c.z);
  out.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  out.updateMatrixWorld(true);
  return out;
}
// Moves the camera along a direction until every corner of a box just fits.
export function frameBox(camera, box, { yaw = 0.5, pitch = 0.25, pad = 1.1, aspect }) {
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), up = dir.clone().cross(right);
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), mid = box.getCenter(new THREE.Vector3()), p = new THREE.Vector3();
  const corners = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z));
  let d = 0;
  for (let pass = 0; pass < 3; pass++) {
    d = 0;
    for (const c of corners) { p.subVectors(c, mid); d = Math.max(d, p.dot(dir) + pad * Math.max(Math.abs(p.dot(up)) / t, Math.abs(p.dot(right)) / (t * aspect))); }
    // Re-center on what is seen
    const lo = [9e9, 9e9], hi = [-9e9, -9e9];
    for (const c of corners) { p.subVectors(c, mid); const z = d - p.dot(dir), s = [p.dot(right) / z, p.dot(up) / z]; s.forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }); }
    mid.addScaledVector(right, (lo[0] + hi[0]) / 2 * d).addScaledVector(up, (lo[1] + hi[1]) / 2 * d);
  }
  camera.position.copy(mid).addScaledVector(dir, d);
  camera.near = d / 40; camera.far = d * 20; camera.aspect = aspect;
  camera.lookAt(mid);
  camera.updateProjectionMatrix();
  return d;
}
// A scene that holds one model at a time and photographs it.
export function makePhotos(booth, { floor = 0xc4c0b8, env = 0.75, power = 2.1, fov = 24 } = {}) {
  const scene = new THREE.Scene(), table = new THREE.Group(), camera = new THREE.PerspectiveCamera(fov, 1, 0.01, 50);
  scene.environment = booth.env; scene.environmentIntensity = env;
  let light = null, ground = null, patch = null, box = null, object = null;
  scene.add(table);
  const clear = () => { for (const o of [ground, patch]) if (o) { scene.remove(o); table.remove(o); o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } if (light) { scene.remove(light); light.dispose(); } ground = patch = light = null; if (object) table.remove(object); object = null; };
  return {
    scene, table, camera,
    get box() { return box; },
    put(next, { shadowless } = {}) {
      clear();
      object = next;
      table.rotation.y = 0;
      table.add(object);
      table.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(object, true);
      const s = box.getSize(new THREE.Vector3()), span = Math.hypot(s.x, s.y, s.z);
      light = sun(scene, { span: span * 0.9, intensity: power, position: [-1.2 * span, 2.1 * span, 1.6 * span], mapSize: 1024 });
      light.shadow.camera.far = span * 8; light.shadow.camera.updateProjectionMatrix();
      light.shadow.normalBias = span * 0.004;
      if (!shadowless) {
        ground = new THREE.Mesh(new THREE.PlaneGeometry(span * 160, span * 160).rotateX(-Math.PI / 2), floor === null ? new THREE.ShadowMaterial({ opacity: 0.35 }) : new THREE.MeshStandardMaterial({ color: floor, roughness: 0.95 }));
        ground.receiveShadow = true;
        ground.position.y = Math.min(0, box.min.y) - span * 0.001;
        scene.add(ground);
        patch = contactPatch(s.x * 1.25 + span * 0.05, s.z * 1.25 + span * 0.05, 0.5);
        patch.position.y = ground.position.y + span * 0.002;
        table.add(patch);
      }
      if (floor !== null) { scene.background = new THREE.Color(floor); scene.fog = new THREE.Fog(floor, span * 6, span * 16); }
    },
    shoot(canvas, { yaw = 0.5, pitch = 0.28, pad = 1.16, turn = 0, fit = null, w = canvas.width, h = canvas.height, dx = 0, dy = 0 } = {}) {
      if (!object) return;
      table.rotation.y = turn;
      // Keep the distance steady while it turns: use the circle the box sweeps.
      let b = box;
      if (turn) { const r = Math.max(Math.hypot(box.max.x, box.max.z), Math.hypot(box.min.x, box.min.z)) * 0.96; b = new THREE.Box3(new THREE.Vector3(-r * 0.86, box.min.y, -r * 0.5), new THREE.Vector3(r * 0.86, box.max.y, r * 0.5)); }
      const d = frameBox(camera, fit ?? b, { yaw, pitch, pad, aspect: w / h });
      if (scene.fog) { scene.fog.near = d * 1.25; scene.fog.far = d * 3; }
      booth.shoot(scene, camera, canvas, w, h, dx, dy);
    },
    free({ models = true } = {}) { const o = object; clear(); if (models && o) disposeScene(o); },
  };
}
