/* Standard tangent space: one normal map, baked for MikkTSpace tangents, read back with the right tangents and four wrong ways.
   The errors are worked out per texture pixel against the high poly's own normals. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { basis, encode, raster } from "../../examples/lib/b07-bake.js";
import { PAINTS } from "../../examples/lib/b07-paint.js";
import { canvasOf, highGeometry, inBands, lowGeometry, makeScene, mikkShader, once, paintMap, stitch, texture, work } from "../../examples/lib/b07-view.js";

const W = 512, CAGE = 0.014, TOP = 30;                       // TOP: degrees at the bright end of the scale

const VARIANTS = [
  { key: "mikk", name: "Matching", text: "Baked for MikkTSpace, drawn with MikkTSpace tangents" },
  { key: "pixel", name: "No stored tangents", text: "Worked out per pixel, as three.js does when there are none" },
  { key: "average", name: "Shared mirror seam", text: "computeTangents: both halves share a tangent at the mirror" },
  { key: "green", name: "Green flipped", text: "Right tangents, but green is read upside down" },
  { key: "sign", name: "Mirror sign lost", text: "Right tangents, but mirrored UVs are read as normal" },
];

// Degree scale: dark blue, violet, orange, pale yellow.
const STOPS = [[0, [24, 34, 66]], [0.2, [86, 50, 124]], [0.5, [206, 84, 74]], [0.78, [246, 168, 62]], [1, [252, 244, 190]]];
function ramp(v) {
  const t = Math.min(1, Math.max(0, v));
  const i = Math.max(1, STOPS.findIndex(([s]) => t <= s)), [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (t - a) / (b - a);
  return ca.map((c, n) => c + (cb[n] - c) * k);
}

// three.js computeTangents on the welded mesh, spread back out to one per corner.
function averaged(low) {
  const g = lowGeometry(low, { tangents: null }), out = new Float32Array(low.count * 12);
  g.computeTangents();
  for (let i = 0; i < low.count * 3; i++) for (let k = 0; k < 4; k++) out[i * 4 + k] = g.attributes.tangent.array[g.index.array[i] * 4 + k];
  g.dispose();
  return out;
}

const source = once(async () => {
  const [{ high, tree }, low] = await Promise.all([work("high", { shape: "fuel", marks: false, step: 0.003 }), work("low", { shape: "fuelCanLow", bevel: false, corner: 1, mirror: true, size: W })]);
  const [parts, paint, colors] = await Promise.all([inBands("normals", W, { low, high, tree, cage: CAGE }, 2), paintMap(low, W, { base: PAINTS.blue }), work("paint", { name: "points", pos: high.pos, base: PAINTS.blue })]);
  const normal = stitch(parts.map((p) => p.normal), Float32Array), state = stitch(parts.map((p) => p.state), Uint8Array), r = raster(low, W);
  const map = encode(low, r, normal, state, low.tan), tan = averaged(low);
  // The mirrored copy of a triangle: same chart, right after the originals, with its corners in reverse.
  const size = {}; for (let f = 0; f < low.count; f++) if (!low.mirrored[f]) size[low.chart[f]] = (size[low.chart[f]] || 0) + 1;
  const twin = new Int32Array(low.count).fill(-1);
  for (let f = 0; f < low.count; f++) if (!low.mirrored[f] && low.mirrored[f + size[low.chart[f]]] && low.chart[f + size[low.chart[f]]] === low.chart[f]) twin[f] = f + size[low.chart[f]];
  const m = new Array(9), n = [0, 0, 0], results = {};
  for (const { key } of VARIANTS) {
    const heat = [0, 1].map(() => new Uint8ClampedArray(W * W * 4)), seen = [];
    for (let o = 0; o < W * W; o++) {
      const f0 = r.tri[o];
      if (f0 < 0) continue;
      for (const side of [0, 1]) {
        const f = side ? twin[f0] : f0;
        if (f < 0 || state[o] !== 2) { heat[side].set([24, 34, 66, 255], o * 4); continue; }
        const u = r.b1[o], v = r.b2[o];
        basis(key === "pixel" ? "pixel" : key === "average" ? "three" : "mikk", low, key === "average" ? tan : low.tan, f, u, side ? 1 - u - v : v, m, key === "sign");
        const a = map[o * 4] / 127.5 - 1, b = (map[o * 4 + 1] / 127.5 - 1) * (key === "green" ? -1 : 1), c = map[o * 4 + 2] / 127.5 - 1;
        for (let k = 0; k < 3; k++) n[k] = m[k] * a + m[3 + k] * b + m[6 + k] * c;
        const l = Math.hypot(...n), z = normal[o * 3 + 2] * (side ? -1 : 1);
        const deg = Math.acos(Math.min(1, Math.max(-1, (n[0] * normal[o * 3] + n[1] * normal[o * 3 + 1] + n[2] * z) / l))) * 180 / Math.PI;
        seen.push(deg);
        const q = ramp(deg / TOP);
        heat[side].set([q[0], q[1], q[2], 255], o * 4);
      }
    }
    seen.sort((x, y) => x - y);
    results[key] = { heat: heat.map((h) => canvasOf(h, W)), mean: seen.reduce((s, x) => s + x, 0) / seen.length, p95: seen[Math.floor(seen.length * 0.95)] };
  }
  return { high, colors, low, tan, map: canvasOf(map, W), paint: canvasOf(paint, W), results };
});

function buildScenes(booth, src) {
  const paint = texture(src.paint, true), normal = texture(src.map), look = { roughness: 0.34, metalness: 0 };
  const sceneOf = (object) => makeScene(booth, object, { span: 0.4, patch: [0.5, 0.34], frame: { target: [0.005, 0.216, 0], reach: 0.2, rise: 0.25 } });
  const ready = (mesh) => { mesh.castShadow = mesh.receiveShadow = true; return mesh; };
  const list = [{ scene: sceneOf(ready(new THREE.Mesh(highGeometry(src.high, src.colors), new THREE.MeshStandardMaterial({ ...look, vertexColors: true })))) }];
  for (const { key } of VARIANTS) {
    const material = new THREE.MeshStandardMaterial({ ...look, map: paint, normalMap: normal });
    if (key !== "pixel" && key !== "average") mikkShader(material);
    if (key === "green") material.normalScale.set(1, -1);
    let tan = key === "pixel" ? null : key === "average" ? src.tan : src.low.tan;
    if (key === "sign") { tan = Float32Array.from(tan); for (let i = 3; i < tan.length; i += 4) tan[i] = 1; }
    const group = new THREE.Group(), heat = new THREE.Group();
    for (const side of [0, 1]) {
      const g = lowGeometry(src.low, { tangents: tan, only: (f) => src.low.mirrored[f] === side });
      group.add(ready(new THREE.Mesh(g, material)));
      heat.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: texture(src.results[key].heat[side], true), toneMapped: false })));
    }
    list.push({ scene: sceneOf(group), heat: sceneOf(heat) });
  }
  return list;
}

// The color key, as a window of its own so the columns line up.
function drawKey(canvas) {
  const x = canvas.getContext("2d"), { width: w, height: h } = canvas, k = w / (canvas.clientWidth || w), pad = Math.min(22 * k, w * 0.12), size = Math.min(13 * k, w * 0.13), wide = Math.min(26 * k, w * 0.2);
  x.clearRect(0, 0, w, h);
  const g = x.createLinearGradient(0, h - pad, 0, pad);
  for (const [t, c] of STOPS) g.addColorStop(t, `rgb(${c})`);
  x.fillStyle = g; x.fillRect(pad, pad, wide, h - pad * 2);
  x.fillStyle = getComputedStyle(canvas).color; x.font = `400 ${size}px "IBM Plex Sans", sans-serif`; x.textBaseline = "middle"; x.textAlign = "left";
  for (const [t, text] of [[0, "0°"], [0.5, `${TOP / 2}°`], [1, [`${TOP}°`, "or more"]]]) [text].flat().forEach((line, i) => x.fillText(line, pad + wide + 10 * k, h - pad - t * (h - pad * 2) + i * size * 1.3));
}

export default {
  title: "Standard tangent space",
  intro: "The same normal map on the same 274-triangle fuel can, read five ways. Under each can is how far its surface directions are off from the high poly, in degrees.",
  about: "A normal map's directions are stored relative to the mesh's tangents, so it has to be read with the same tangents it was baked with. If two programs compute them differently, the shading bends and can look like a bad model. MikkTSpace is the shared standard that avoids this.",
  notes: "To make the mismatch plain, this can has no bevels and every normal is averaged, so the map has a lot to correct. The back half mirrors the front's UVs. Shared mirror seam uses three.js computeTangents. Everything is drawn here with three.js, so this shows mismatched rules, not any particular engine.",
  tools: [{ key: "light", label: "Light angle", type: "slider", min: -180, max: 180, step: 5, value: 0, format: (v) => `${v}°` }],
  async start(state) {
    const src = await source(), booth = makeBooth(), scenes = buildScenes(booth, src);
    const lit = (c, look, i) => scenes[i].scene.draw(c, { ...look, angle: (state.light * Math.PI) / 180 });
    return {
      look: { yaw: -1.02, pitch: 0.24 }, lo: -0.1, hi: 1.1,
      groups: [
        { title: "Shading", windows: [
          { label: "High poly", lines: "What the map was baked from", aspect: 0.75, draw: (c, look) => lit(c, look, 0) },
          ...VARIANTS.map((v, i) => ({ label: v.name, lines: v.text, aspect: 0.75, draw: (c, look) => lit(c, look, i + 1) })),
        ] },
        { title: "How far off each surface direction is", windows: [
          { label: "Degrees off", lines: "Against the high poly", aspect: 0.75, draw: drawKey },
          ...VARIANTS.map((v, i) => { const r = src.results[v.key]; return { label: v.name, lines: [`Average ${r.mean.toFixed(1)}°`, `Worst 5% over ${r.p95.toFixed(r.p95 < 10 ? 1 : 0)}°`], aspect: 0.75, draw: (c, look) => scenes[i + 1].heat.draw(c, look) }; }),
        ] },
      ],
    };
  },
};
