/* No hidden faces: the parcel with and without its bottom, tipped over on rough ground.
   The bottom is removed by deleting the parcel's own bottom part. Nothing else changes. */
import * as THREE from "three";
import { loadTestModel, renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";

const ANGLES = { up: 0, side: -Math.PI / 2, over: -Math.PI };
const SECONDS = 1.4, GROUND = -0.135;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

function concrete() {
  const el = Object.assign(document.createElement("canvas"), { width: 512, height: 512 }), c = el.getContext("2d");
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = "#8b8780"; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 14 + rnd() * 50, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? "rgba(60,56,50,.10)" : "rgba(190,186,176,.10)"); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${rnd() > 0.5 ? "40,38,34" : "215,210,200"},${rnd() * 0.3})`; c.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2); }
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// The parcel on the ground, turning about its middle and always resting on its lowest point.
function tipping(pose) {
  let now = calm ? ANGLES[pose.name] : ANGLES[pose.from ?? pose.name], start = now, goal = now, left = 0;
  return ({ table, object, size, light }) => {
    const pivot = new THREE.Group();
    table.add(pivot);
    pivot.add(object);
    object.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    const slab = new THREE.Mesh(new THREE.CircleGeometry(0.31, 48), new THREE.MeshStandardMaterial({ map: concrete(), roughness: 0.95 }));
    slab.rotation.x = -Math.PI / 2;
    slab.position.y = GROUND - 0.0005;
    slab.receiveShadow = true;
    table.add(slab);
    light.position.set(0.5, 0.9, 0.35);
    light.intensity = 2.2;
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.radius = 3;
    light.shadow.bias = -0.0006;
    light.shadow.normalBias = 0.002;
    Object.assign(light.shadow.camera, { left: -0.36, right: 0.36, top: 0.36, bottom: -0.36, near: 0.3, far: 2 });
    const place = () => {
      pivot.rotation.x = now;
      pivot.position.y = GROUND + (size.y * Math.abs(Math.cos(now)) + size.z * Math.abs(Math.sin(now))) / 2;
    };
    place();
    return {
      animate(dt) {
        const want = ANGLES[pose.name];
        if (want !== goal) { start = now; goal = want; left = calm ? 0 : SECONDS; if (calm) { now = goal; place(); } }
        if (left <= 0) return;
        left = Math.max(0, left - dt);
        const t = 1 - left / SECONDS;
        now = start + (goal - start) * t * t * (3 - 2 * t);
        place();
      },
      dispose() { slab.geometry.dispose(); slab.material.map.dispose(); slab.material.dispose(); light.shadow.dispose?.(); },
    };
  };
}

async function panels(pose) {
  const load = async (open) => {
    const parcel = await loadTestModel("b-parcel");
    if (open) {
      const bottom = new THREE.Vector3(), gone = [];
      parcel.traverse((o) => {
        if (!o.isMesh) return;
        new THREE.Box3().setFromObject(o).getCenter(bottom);
        if (bottom.y < 0.01) gone.push(o);
      });
      for (const o of gone) { o.removeFromParent(); o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); }
    }
    const group = new THREE.Group();
    group.add(parcel);
    return group;
  };
  const frame = { reach: 0.235, rise: 0.15 };
  const [whole, open] = await Promise.all([load(false), load(true)]);
  return [
    { label: "Bottom deleted", object: open, setup: tipping(pose), frame, note: "Single-sided, like the whole parcel" },
    { label: "Your parcel, with its bottom", object: whole, setup: tipping(pose), frame },
  ];
}

let pose;
const lesson = {
  id: "no-hidden-faces",
  title: "No hidden faces",
  intro: "The same parcel with and without its bottom, tipping over on the ground. The bottom is the only part that changes.",
  look: "Set both upright, then on their side and upside down. When can you tell them apart, and what do you see through the gap? Turn them by dragging. How many triangles did deleting the bottom save here? Wireframe draws both sides of every face, so judge with it off.",
  viewer: { wide: true, shadows: true, yaw: 0.45, pitch: 0.42 },
  spin: false,
  controls: [{ key: "pose", label: "Position", type: "choice", value: "side", options: [["up", "Upright"], ["side", "On its side"], ["over", "Upside down"]] }],
  update(state) { pose.name = state.pose; },
  panels: () => { pose = { name: "side", from: "up" }; return panels(pose); },
};

let still = null;
export async function mount(stage) {
  still ??= panels({ name: "side" }).then((list) => renderStill(list, { shadows: true, yaw: 0.45, pitch: 0.42 }));
  mountCard(stage, await still, lesson);
}
