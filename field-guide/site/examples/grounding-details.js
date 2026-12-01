/* Grounding details: the same tire twice on the same soil, and the things that tie it to the ground.
   There are no real-time shadows here, so each detail can be seen on its own. */
import * as THREE from "three";
import { loadModel, renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { contactShade, decal, free, groundDisc, rng, underside } from "./lib/b09-kit.js";

const SINK = 0.03, HALF = 0.56, GROUND_R = 0.6, BANK = 56;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* The tire as posed is 5.6 cm into the ground at one side and tilted, as if something were under it.
   Here it is turned until its height is smallest, then lifted until its lowest point touches. */
async function loadTire() {
  const tire = await loadModel(new URL("../../assets/extra/tyre.glb", import.meta.url).href);
  const box = new THREE.Box3();
  const tall = (x, z) => { tire.rotation.set(x, 0, z); box.setFromObject(tire, true); return box.max.y - box.min.y; };
  let x = 0, z = 0;
  for (let step = 0.04; step > 0.0005; step /= 2) for (let more = true; more;) {
    more = false;
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) if (tall(x + dx, z + dz) < tall(x, z) - 1e-6) { x += dx; z += dz; more = true; }
  }
  tall(x, z);
  const mid = box.getCenter(new THREE.Vector3());
  tire.position.set(-mid.x, -box.min.y, -mid.z);
  const group = new THREE.Group();
  group.add(tire);
  group.updateMatrixWorld(true);
  return group;
}

// Smooth noise over the ground, for breaking up the dirt.
function noise(seed) {
  const rnd = rng(seed), N = 64, v = Array.from({ length: N * N }, rnd);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, at = (a, b) => v[(((b % N) + N) % N) * N + (((a % N) + N) % N)];
    const s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g);
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  };
}

// Baked once from the tire's own underside, then shared.
let baked = null;
function bake(tire) {
  if (baked) return baked;
  const n = 72, m = 384;
  const shade = contactShade(underside(tire, HALF, n), HALF, n);
  const at = (x, y) => {                                      // bilinear read of the small shadow map
    const u = Math.min(n - 1.001, Math.max(0, (x / m) * n - 0.5)), v = Math.min(n - 1.001, Math.max(0, (y / m) * n - 0.5));
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, s = (a, b) => shade[b * n + a];
    return (s(i, j) * (1 - f) + s(i + 1, j) * f) * (1 - g) + (s(i, j + 1) * (1 - f) + s(i + 1, j + 1) * f) * g;
  };
  // How far each ground point is from where the tire touches. The touching ring is fitted to the lowest 3 cm.
  let inner = Infinity, outer = 0;
  const p = new THREE.Vector3();
  tire.traverse((o) => {
    if (!o.isMesh) return;
    for (let i = 0; i < o.geometry.attributes.position.count; i++) {
      p.fromBufferAttribute(o.geometry.attributes.position, i).applyMatrix4(o.matrixWorld);
      if (p.y < 0.03) { const r = Math.hypot(p.x, p.z); inner = Math.min(inner, r); outer = Math.max(outer, r); }
    }
  });
  const coarse = noise(3), fine = noise(8);
  baked = {
    outer,
    shade: (i) => { const a = at(i % m, Math.floor(i / m)); return [10, 8, 6, Math.min(0.95, Math.pow(Math.max(0, a - 0.02), 0.62))]; },
    dirt: (i) => {
      const x = (i % m) / m - 0.5, y = Math.floor(i / m) / m - 0.5, r = Math.hypot(x, y) * 2 * HALF, a = Math.atan2(y, x);
      const away = r > outer ? r - outer : r < inner ? inner - r : 0;
      const wobble = coarse(x * 26 + 30, y * 26 + 30), grain = fine(x * 170 + 400, y * 170 + 400);
      const width = 0.035 + 0.075 * wobble + 0.02 * Math.sin(a * 2 + 1);
      const strength = (1 - smooth(0.2, 1, away / width)) * (0.72 + 0.28 * smooth(0.25, 0.6, grain));
      const crumbs = away < 0.16 && grain > 0.8 - 0.1 * (1 - away / 0.16) ? 0.75 * (1 - away / 0.16) : 0;
      const t = 0.75 + 0.5 * grain;
      return [58 * t, 42 * t, 27 * t, Math.max(strength * 0.95, crumbs)];
    },
    m,
  };
  return baked;
}

// A low bank of loose soil pushed up around the outside of the tire. Part of the dirt ring.
function bank(r) {
  const n = BANK, rnd = rng(19), pos = [], col = [], index = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, wave = 0.5 + 0.3 * Math.sin(a * 3 + 1.6) + 0.2 * Math.sin(a * 7 + 2);
    const h = 0.012 + 0.026 * wave, w = 0.022 + 0.04 * wave + (i % n ? rnd() * 0.008 : 0);
    for (const [d, y, tone] of [[-0.016, h, 0.5], [w * 0.4, h * 0.45, 0.8], [w, -0.001, 1]]) {
      pos.push(Math.cos(a) * (r + d), y, Math.sin(a) * (r + d));
      col.push(0.092 * tone, 0.06 * tone, 0.036 * tone, d === w ? 0 : 1);
    }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
    const a = i * 3 + k, b = a + 1, c = a + 3, d = a + 4;
    index.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 1 }));
  mesh.renderOrder = 3;
  return mesh;
}

function scene(on) {
  return ({ table, object, size, light }) => {
    const base = -size.y / 2, spot = new THREE.Group(), rest = object.position.y;
    spot.position.y = base;
    table.add(spot);
    light.position.set(1.6, 3, 1.2);
    light.intensity = 1.9;
    const offset = object.position.clone();
    const { shade, dirt, m, outer } = bake(object.userData.bakePose);
    const ground = groundDisc("soil", GROUND_R, 31);
    const shadow = decal(HALF, m, shade, 0.0012, 2), ring = decal(HALF, m, dirt, 0.0006, 1), lip = bank(outer - 0.004);
    spot.add(ground, ring, shadow, lip);
    // Dust carried up the tire: the same material, browner and paler near the ground.
    const band = { value: 0 }, level = { value: 0 };
    object.traverse((o) => {
      if (!o.isMesh) return;
      o.material.onBeforeCompile = (s) => {
        s.uniforms.band = band; s.uniforms.level = level;
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; uniform float band, level;")
          .replace("#include <map_fragment>", `#include <map_fragment>
            float rough = sin(vAt.x * 31.) * sin(vAt.z * 37. + 1.) * .012 + sin(vAt.x * 90. + vAt.z * 70.) * .004;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.062, .043, .028), band * mix(.35, .9, smoothstep(.24, .28, length(vAt.xz))) * (1. - smoothstep(.0, .07, vAt.y - level + rough)));`);
      };
      o.material.needsUpdate = true;
    });
    level.value = base;
    const apply = () => {
      shadow.visible = on.shadow;
      ring.visible = lip.visible = on.dirt;
      band.value = on.dirt ? 1 : 0;
      object.position.set(offset.x, rest - (on.sink ? SINK : 0), offset.z);
    };
    on.apply = apply;
    apply();
    return { dispose() { free(ground, shadow, ring, lip); } };
  };
}

async function panels(on) {
  const list = [];
  for (const [label, flags] of [["Nothing added", { shadow: false, sink: false, dirt: false }], [title(on), on]]) {
    const tire = await loadTire();
    const object = new THREE.Group();
    object.add(tire);
    object.userData.bakePose = tire;
    bake(tire);
    list.push({ label, object, note: note(flags), setup: scene(flags), frame: { reach: 0.41, rise: 0.14 } });
  }
  return list;
}
const title = (on) => (on.shadow || on.sink || on.dirt ? "Grounded" : "Nothing switched on");
const note = (on) => {
  const parts = [on.shadow && "contact shadow", on.sink && `${Math.round(SINK * 100)} cm sink`, on.dirt && "dirt ring"].filter(Boolean);
  const extra = (on.shadow ? 2 : 0) + (on.dirt ? 2 + BANK * 4 : 0);
  return parts.length ? `With ${parts.join(", ")}.${extra ? ` Adds ${extra} triangles on the ground` : ""}` : "Its lowest point touches the ground";
};

const START = { shadow: true, sink: true, dirt: true };
let flags = null;
const lesson = {
  id: "grounding-details",
  title: "Grounding details",
  intro: "The same tire at the same spot on the same soil. Switch the three details of the second tire on and off.",
  look: "Switch all three off, then add them back one at a time. When does the tire stop floating, and which detail does the most? Which one still works from 10 m, and from straight above? The tire is laid flat here, because the model is posed tilted with its lowest point 5.6 cm under its base. There are no real-time shadows: the contact shadow is baked from the tire's own underside.",
  viewer: { wide: true, yaw: 0.6, pitch: 0.36 },
  spin: false,
  distances: [3, 10],
  controls: [
    { key: "shadow", label: "Contact shadow", type: "toggle", value: true },
    { key: "sink", label: "Slight sink", type: "toggle", value: true },
    { key: "dirt", label: "Dirt ring", type: "toggle", value: true },
  ],
  update(state, { viewer }) {
    Object.assign(flags, state);
    flags.apply();
    viewer.replace(1, { label: title(flags), note: note(flags) });
  },
  panels: () => { flags = { ...START }; return panels(flags); },
};

let still = null;
export async function mount(stage) {
  still ??= panels({ ...START }).then((list) => renderStill(list, { yaw: 0.6, pitch: 0.4 }));
  mountCard(stage, await still, lesson);
}
