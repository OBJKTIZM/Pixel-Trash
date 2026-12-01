/* Wind mask: one tarp, its vertex colors, and a vertex shader that multiplies the wind by them.
   The flutter really runs in the vertex shader. Red says how far a vertex may move: 0 at the tied eyelets, 1 at the loose corner. */
import * as THREE from "three";
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { calm, canvas, free, groundDisc, rng, texture } from "./lib/b09-kit.js";

const W = 2.4, H = 1.7, TOP = 2.05, NX = 24, NY = 17;
const TIES = [0, 0.2, 0.4, 0.6, 0.8, 1];                      // eyelets along the top, as a share of the width
const POST_X = W / 2 + 0.09, BAR_Y = TOP + 0.11;

// The tarp at rest, before any wind. u runs left to right, v bottom to top.
function rest(u, v) {
  const span = (((u * 5) % 1) + 1) % 1, sag = 0.035 * Math.sin(Math.PI * span) * v * v;
  const swag = 0.05 * Math.sin(Math.PI * u) * (1 - v) * v * 2;
  const folds = 0.02 * Math.cos(u * Math.PI * 10) * v * v + 0.03 * Math.sin(u * 9 + v * 3) * (1 - v);
  return new THREE.Vector3((u - 0.5) * W, TOP - H * (1 - v) - sag, folds + swag);
}
/* The painted mask. Tied along the top and at the bottom left corner, so movement grows away from all of those. */
function painted(u, v) {
  const toTop = (1 - v) * H, toCorner = Math.hypot(u * W, v * H);
  const top = THREE.MathUtils.clamp(toTop / (H * 0.95), 0, 1), corner = THREE.MathUtils.clamp(toCorner / 1.5, 0, 1);
  const scallop = 0.06 * Math.abs(Math.sin(Math.PI * u * 5)) * THREE.MathUtils.smoothstep(v, 0.8, 0.97);
  return THREE.MathUtils.clamp(Math.pow(top, 1.15) * corner * corner * (3 - 2 * corner) + scallop, 0, 1);
}
const pinned = (u, v) => (v === 1 && TIES.some((t) => Math.abs(t - u) < 0.5 / NX)) || (u === 0 && v === 0);

function tarpGeometry() {
  const pos = [], uv = [], col = [], index = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    // Columns line up with the eyelets, so a tied vertex exists at each one.
    const u = i / NX, v = j / NY, t = snap(u);
    pos.push(...rest(t, v).toArray());
    uv.push(t, v);
    col.push(pinned(u, v) || (v === 1 && TIES.includes(t)) ? 0 : painted(t, v), 0, 0);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    index.push(...((i + j) % 2 ? [a, b, d, a, d, c] : [a, b, c, b, d, c]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function snap(u) { for (const t of TIES) if (Math.abs(t - u) < 0.5 / NX) return t; return u; }

/* The wind, added to any material's vertex shader. The mask is the vertex color's red channel.
   Two traveling waves push the cloth out along z, a slower gust leans it downwind, and it rises as it leans. */
const WIND = `
  uniform float uTime, uWind, uMasked;
  vec3 windAt(vec2 p, float m) {
    float lean = .30 + .10 * sin(uTime * .9) + .05 * sin(uTime * 1.7 + 1.);
    float a = sin(p.x * 3.1 - uTime * 4.2 + p.y * 1.3), b = sin(p.x * 6.3 + p.y * 4.4 - uTime * 7.1), c = sin(p.y * 7.5 + p.x * 2. + uTime * 5.6);
    float z = uWind * m * (lean * 1.8 + .22 * a + .095 * b + .045 * c);
    return vec3(-.10 * uWind * m * a * .6, .42 * z * z, z);
  }`;
function windy(material, uniforms) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec3 mask;${WIND}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        { float m = mix(1., mask.r, uMasked), e = .02;
          vec3 w = windAt(position.xy, m), dx = windAt(position.xy + vec2(e, 0.), m), dy = windAt(position.xy + vec2(0., e), m);
          objectNormal = normalize(objectNormal - vec3((dx.z - w.z) / e, (dy.z - w.z) / e, 0.)); }`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += windAt(position.xy, mix(1., mask.r, uMasked));");
  };
  material.customProgramCacheKey = () => "b09-wind";
  return material;
}

let cloth = null;
function tarpTexture() {
  if (cloth) return cloth;
  const w = 1024, h = 725, [el, c] = canvas(w, h), rnd = rng(41);
  c.fillStyle = "#235a9e"; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 120; i++) {                             // faded and grubby patches
    const x = rnd() * w, y = rnd() * h, r = 40 + rnd() * 150, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? `rgba(150,180,210,${0.1 * rnd()})` : `rgba(20,30,50,${0.16 * rnd()})`); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let x = 0; x < w; x += 4) { c.fillStyle = `rgba(255,255,255,${0.02 + rnd() * 0.04})`; c.fillRect(x, 0, 2, h); }   // weave
  for (let y = 0; y < h; y += 4) { c.fillStyle = `rgba(0,0,20,${0.02 + rnd() * 0.06})`; c.fillRect(0, y, w, 2); }
  for (const k of [1 / 3, 2 / 3]) { c.fillStyle = "rgba(10,24,60,.28)"; c.fillRect(w * k - 1, 0, 2, h); c.fillStyle = "rgba(220,235,255,.16)"; c.fillRect(w * k + 1, 0, 2, h); }
  c.fillStyle = "rgba(10,24,60,.28)"; c.fillRect(0, h / 2 - 1, w, 2); c.fillStyle = "rgba(220,235,255,.16)"; c.fillRect(0, h / 2 + 1, w, 2);
  c.strokeStyle = "rgba(14,34,80,.8)"; c.lineWidth = 22; c.strokeRect(0, 0, w, h);      // hem
  c.strokeStyle = "rgba(170,200,235,.5)"; c.lineWidth = 1.5; c.setLineDash([7, 5]); c.strokeRect(13, 13, w - 26, h - 26); c.setLineDash([]);
  const mud = c.createLinearGradient(0, h * 0.72, 0, h);
  mud.addColorStop(0, "rgba(96,76,50,0)"); mud.addColorStop(1, "rgba(96,76,50,.55)");
  c.fillStyle = mud; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(84,64,40,${rnd() * 0.5})`; c.beginPath(); c.arc(rnd() * w, h - rnd() * rnd() * h * 0.4, 1 + rnd() * 3, 0, 7); c.fill(); }
  const eyelet = (x, y) => { c.fillStyle = "#b9b6a8"; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.fillStyle = "#23211d"; c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); };
  for (const t of TIES) for (const y of [13, h - 13]) eyelet(Math.min(w - 13, Math.max(13, t * w)), y);
  for (const y of [h * 0.35, h * 0.68]) for (const x of [13, w - 13]) eyelet(x, y);
  cloth = texture(el);
  return cloth;
}

const tube = (a, b, r, n, material) => {
  const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), n), material);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = m.receiveShadow = true;
  return m;
};

function scene(wind) {
  return ({ table, object, light }) => {
    const stand = new THREE.Group(), lift = object.position;  // everything below shares the tarp's own coordinates
    stand.position.copy(lift);
    table.add(stand);
    const wood = new THREE.MeshStandardMaterial({ color: 0x6d5138, roughness: 0.9 }), rope = new THREE.MeshStandardMaterial({ color: 0x9a8862, roughness: 1 });
    const parts = [];
    const v = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    for (const s of [-1, 1]) parts.push(tube(v(s * POST_X, 0), v(s * POST_X, BAR_Y + 0.12), 0.042, 8, wood));
    parts.push(tube(v(-POST_X - 0.1, BAR_Y), v(POST_X + 0.1, BAR_Y), 0.032, 8, wood));
    for (const t of TIES) { const p = rest(t, 1); parts.push(tube(v(p.x, p.y - 0.02, p.z), v(p.x, BAR_Y), 0.011, 5, rope)); }
    const corner = rest(0, 0);
    parts.push(tube(v(corner.x + 0.02, corner.y + 0.02, corner.z), v(-POST_X, corner.y - 0.03), 0.008, 5, rope));
    const ground = groundDisc("soil", 1.75, 13);
    stand.add(ground, ...parts);

    light.position.set(3.2, 4, 2.4);
    light.intensity = 1.7;
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0006;
    light.shadow.normalBias = 0.02;
    Object.assign(light.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 11 });

    // The wireframe lines and clay move with the same wind, so the toggle doesn't freeze the tarp.
    const mesh = object.children[0], g = mesh.geometry, at = new Map(), p = g.attributes.position, key = (a, i) => `${a.getX(i).toFixed(4)},${a.getY(i).toFixed(4)},${a.getZ(i).toFixed(4)}`;
    for (let i = 0; i < p.count; i++) at.set(key(p, i), g.attributes.mask.getX(i));
    for (const lines of mesh.children) {
      const q = lines.geometry.attributes.position, m = new Float32Array(q.count * 3);
      for (let i = 0; i < q.count; i++) m[i * 3] = at.get(key(q, i)) ?? 0;
      lines.geometry.setAttribute("mask", new THREE.BufferAttribute(m, 3));
      lines.frustumCulled = false;
      windy(lines.material, wind.uniforms);
    }
    const own = mesh.material;
    mesh.onBeforeRender = (r, s, cam, geo, material) => {
      if (material !== own && !material.isMeshDepthMaterial && !material.userData.windy) { material.userData.windy = true; windy(material, wind.uniforms); material.needsUpdate = true; }
    };
    const depth = windy(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), wind.uniforms);
    mesh.customDepthMaterial = depth;
    mesh.castShadow = mesh.receiveShadow = true;
    return {
      animate: calm ? undefined : (dt) => { wind.step(dt); },
      dispose() { free(ground, ...parts); depth.dispose(); light.shadow.dispose?.(); },
    };
  };
}

function panels(strength = 0.7) {
  const wind = { uniforms: { uTime: { value: 2.2 }, uWind: { value: strength }, uMasked: { value: 1 } }, turns: 0 };
  // Both panels call this each frame. Only the first one moves time on.
  wind.step = (dt) => { if (wind.turns++ % 2 === 0) wind.uniforms.uTime.value += dt; };
  const list = [["As it ships", false, "Vertex colors are hidden"], ["Its vertex colors", true, "Black stays put, full red moves most"]].map(([label, showMask, note]) => {
    const g = tarpGeometry();
    g.setAttribute("mask", g.attributes.color);
    const material = showMask
      ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })
      : new THREE.MeshStandardMaterial({ map: tarpTexture(), roughness: 0.55, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, windy(material, wind.uniforms));
    mesh.frustumCulled = false;
    const object = new THREE.Group();
    object.add(mesh);
    return { label, object, note, setup: scene(wind), frame: { reach: 0.8, rise: 1.14 } };
  });
  list.wind = wind;
  return list;
}

const VIEW = { wide: true, shadows: true, yaw: -0.85, pitch: 0.16 };
let wind = null;
const lesson = {
  id: "wind-mask",
  title: "Wind mask",
  intro: "A tarp tied at six eyelets along the top and at its bottom left corner. The second copy shows the red vertex color that scales the wind at each point.",
  look: "Compare how far the two bottom corners move, and look at their colors. Where does the red have to reach zero, and what happens there when you ignore the mask? Is a soft gradient needed, or would two colors do? The wind is a vertex shader running on this page, so there is no cloth simulation and the cloth can stretch." + (calm ? " Your device asks for less motion, so the tarp is held still." : ""),
  viewer: VIEW,
  spin: false,
  controls: [
    { key: "wind", label: "Wind strength", type: "range", min: 0, max: 1, step: 0.05, value: 0.7, format: (v) => `${Math.round(v * 100)}%` },
    { key: "masked", label: "Use the mask", type: "toggle", value: true },
  ],
  update(state) {
    wind.uniforms.uWind.value = state.wind;
    wind.uniforms.uMasked.value = state.masked ? 1 : 0;
  },
  panels: async () => { const list = panels(); wind = list.wind; return list; },
};

let still = null;
export async function mount(stage) {
  still ??= renderStill(panels(0.9), VIEW);
  mountCard(stage, still, lesson);
}
