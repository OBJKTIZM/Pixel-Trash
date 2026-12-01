/* Decals: a clean crate, then a label, a stamp, grime and a stain added one at a time as their own geometry. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { makeBooth } from "../../app/booth.js";
import { canvas, counts, makeView, num, size, textureBytes, texture } from "../../examples/lib/b08-kit.js";
import { H, PXM, W, memory, trimSheet } from "../../examples/lib/b08-trim.js";
import { ATLAS, DECALS, area, atlasData, crateGeometry, dataTexture, decalArt, lift, project } from "../../examples/lib/b08-decals.js";

const START = { yaw: -0.5, pitch: 0.26 }, HAIR = 0.0007;
const STEPS = ["Clean crate", "+ label", "+ stamp", "+ grime", "+ stain"];

function crateMaterial() {
  const s = trimSheet(), orm = texture(s.orm, { repeat: true });
  return new THREE.MeshStandardMaterial({ map: texture(s.color, { srgb: true, repeat: true }), roughnessMap: orm, metalnessMap: orm, normalMap: texture(s.normal, { repeat: true }), roughness: 1, metalness: 1 });
}
const decalMaterial = (map, rough, i) => new THREE.MeshStandardMaterial({ map, roughness: rough, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 - i, polygonOffsetUnits: -1 - i });

/* The textures as flat sheets, all at one scale. at: [x, y, w, h, texture] in pixels, y down. */
function flatSheets(booth, at) {
  const w = Math.max(...at.map((a) => a[0] + a[2])), h = Math.max(...at.map((a) => a[1] + a[3])), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 1, 0, 0.1, 10);
  const c = canvas(2), x = c.getContext("2d");
  x.fillStyle = "#c9c5bd"; x.fillRect(0, 0, 2, 2); x.fillStyle = "#b7b2a9"; x.fillRect(0, 0, 1, 1); x.fillRect(1, 1, 1, 1);
  for (const [px, py, pw, ph, map] of at) {
    const squares = texture(c, { srgb: true, repeat: true });
    squares.magFilter = THREE.NearestFilter; squares.minFilter = THREE.NearestFilter; squares.generateMipmaps = false; squares.repeat.set(pw / 48, ph / 48);
    [squares, map].forEach((t, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: t, transparent: !!i, toneMapped: false, depthTest: false })); m.position.set(px + pw / 2, -py - ph / 2, 0); m.renderOrder = i; scene.add(m); });
  }
  camera.position.z = 5;
  return (c2) => {
    const a = c2.width / c2.height, high = Math.max(h, w / a) * 1.06, wide = high * a;
    Object.assign(camera, { left: (w - wide) / 2, right: (w + wide) / 2, top: (high - h) / 2, bottom: -(high + h) / 2 });
    camera.updateProjectionMatrix();
    booth.shoot(scene, camera, c2);
  };
}

export default {
  title: "Decals",
  intro: "The same crate five times. Each step adds one decal: a separate sheet of triangles cut to follow the crate, with its own see-through texture, while the crate's mesh and material never change.",
  about: "A decal is a small extra layer of mesh with a see-through texture, laid over a model to add a label, grime or a stain. The model underneath keeps its clean, shared material. Decals add draw calls and blended pixels. Merging their textures cuts the calls, but here it makes them share one roughness.",
  notes: "The decals keep one roughness each when separate, and share one when merged. Blended pixels are counted from the starting angle in a 640 × 480 picture. The wood comes from the trim sheet, shared with other items. Sizes are uncompressed, with mip levels. Draw calls are for the whole picture, with its floor and shadow. Painting the label into one texture for the whole crate is worked out for color alone, at the label's sharpness.",
  tools: [
    { key: "pull", label: "Pull the decals off", type: "slider", min: 0, max: 12, step: 0.5, value: 0, format: (v) => `${v} cm` },
    { key: "lines", label: "Show decal triangles", type: "switch", value: false },
    { key: "tex", label: "Decal textures", type: "choice", value: "own", options: [["own", "One each"], ["atlas", "All in one"]] },
  ],
  async start(state) {
    const booth = makeBooth(), crate = crateGeometry(), base = crateMaterial(), art = decalArt();
    const own = DECALS.map((d) => project(crate.geometry, d)), packed = DECALS.map((d) => project(crate.geometry, d, true));
    const ownMaps = DECALS.map((d) => dataTexture(art[d.id])), sheet = dataTexture(atlasData());
    const ownMats = DECALS.map((d, i) => decalMaterial(ownMaps[i], d.rough, i)), sheetMat = decalMaterial(sheet, 0.8, 0);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x2f6bff });
    const merged = STEPS.map((_, k) => { if (!k) return null; const g = mergeGeometries(packed.slice(0, k)); g.userData.home = g.attributes.position.array.slice(); return g; });
    // Each geometry and its lines are shared by all the tiles that show it.
    const lineGeo = own.map((g) => new THREE.WireframeGeometry(g));
    const tiles = STEPS.map((name, k) => {
      const group = new THREE.Group(), mesh = new THREE.Mesh(crate.geometry, base);
      group.add(mesh);
      const view = makeView(booth, group, { pad: 1.02, sunFrom: [-0.7, 1.5, 1.7] });
      const make = (g, m, order) => { const d = new THREE.Mesh(g, m); d.receiveShadow = true; d.renderOrder = order; group.add(d); return d; };
      const sep = DECALS.slice(0, k).map((_, i) => make(own[i], ownMats[i], 1 + i)), one = k ? make(merged[k], sheetMat, 1) : null;
      const lines = DECALS.slice(0, k).map((_, i) => { const l = new THREE.LineSegments(lineGeo[i], lineMat); l.renderOrder = 9; group.add(l); return l; });
      return { name, k, view, sep, one, lines };
    });
    // Counts pixels a decal covers: white on a black crate.
    const covered = (() => {
      const scene = new THREE.Scene(), black = new THREE.MeshBasicMaterial({ color: 0, toneMapped: false }), white = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const spin = new THREE.Group(), body = new THREE.Mesh(crate.geometry, black), c = canvas(640, 480), x = c.getContext("2d", { willReadFrequently: true }), v = tiles[0].view;
      scene.add(spin); spin.add(body);
      v.place(640 / 480, START); spin.rotation.y = START.yaw;
      const count = (g) => { const m = g && new THREE.Mesh(g, white); if (m) spin.add(m); booth.shoot(scene, v.camera, c); if (m) spin.remove(m); const d = x.getImageData(0, 0, 640, 480).data; let solid = 0, lit = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 128) solid++; if (d[i] > 128) lit++; } return [solid, lit]; };
      for (const g of own) lift(g, HAIR);
      const out = { crate: count(null)[0], each: own.map((g) => count(g)[1]) };
      black.dispose(); white.dispose();
      return out;
    })();
    for (const t of tiles) t.view.frame.rise *= 1.22;      // counted first; then room for low, wide windows
    // Draw calls, as reported by the renderer for the finished picture.
    const calls = (t) => { const c = canvas(64, 48); t.view.draw(c, START); return booth.renderer.info.render.calls; };

    const n0 = counts(crate.geometry), crateArea = area(crate.geometry), sharp = DECALS.map((d) => art[d.id].width / d.wide), add = own.map(counts), sum = (list) => list.reduce((s, v) => s + v, 0);
    const bytes = DECALS.map((d) => textureBytes(art[d.id].width, art[d.id].height)), sheetBytes = textureBytes(ATLAS.size, ATLAS.size), big = crateArea * sharp[0] * sharp[0] * 4 * 4 / 3;
    let c = [];
    const atlas = () => state.tex === "atlas";
    const apply = () => {
      const pull = state.pull / 100;
      own.forEach((g, i) => { lift(g, HAIR + i * 0.0003 + pull * (0.6 + i * 0.28)); lineGeo[i].dispose(); const w = new THREE.WireframeGeometry(g); lineGeo[i].setAttribute("position", w.attributes.position); w.dispose(); });
      packed.forEach((g, i) => lift(g, HAIR + i * 0.0003 + pull * (0.6 + i * 0.28)));
      merged.forEach((g, k) => { if (!g) return; let at = 0; for (const p of packed.slice(0, k)) { g.attributes.position.array.set(p.attributes.position.array, at); at += p.attributes.position.array.length; } g.attributes.position.needsUpdate = true; g.computeBoundingSphere(); });
      for (const t of tiles) { for (const m of t.sep) m.visible = !atlas(); if (t.one) t.one.visible = atlas(); for (const l of t.lines) l.visible = false; }
      c = tiles.map(calls);
      for (const t of tiles) for (const l of t.lines) l.visible = state.lines;
    };
    apply();

    // The sixth window: the decal textures, flat
    const dims = DECALS.map((d) => [art[d.id].width, art[d.id].height]), GAP = 20, spot = { label: [0, 0], grime: [0, dims[0][1] + GAP], stain: [512 + GAP, 0], stamp: [512 + GAP, dims[3][1] + GAP] };
    const flatOwn = flatSheets(booth, DECALS.map((d, i) => [...spot[d.id], ...dims[i], ownMaps[i]])), flatAll = flatSheets(booth, [[0, 0, ATLAS.size, ATLAS.size, sheet]]);
    return {
      look: { ...START }, lo: -0.05, hi: 1.15,
      windows: [
        ...tiles.map((t) => ({ label: t.name, aspect: 1.2, draw: (cv, v) => t.view.draw(cv, v), lines: () => [
          `${num(n0.tris + sum(add.slice(0, t.k).map((q) => q.tris)))} triangles · ${c[t.k]} draw call${c[t.k] === 1 ? "" : "s"}`,
          t.k ? `${num(100 * sum(covered.each.slice(0, t.k)) / covered.crate)}% of its pixels blended again` : "Base mesh and base material only"] })),
        { label: () => (atlas() ? "One texture for all four decals" : "The four decal textures, at one scale"), aspect: 1.2, draw: (cv) => (atlas() ? flatAll : flatOwn)(cv),
          lines: () => (atlas() ? [`${ATLAS.size} × ${ATLAS.size}`, size(sheetBytes)] : [0, 2].map((k) => `${DECALS[k].name} ${dims[k].join(" × ")}, ${DECALS[k + 1].name.toLowerCase()} ${dims[k + 1].join(" × ")}`)) },
      ],
      numbers: () => [["Decal triangles", `+${num(sum(add.map((q) => q.tris)))}`], ["Decal draw calls", `+${c[4] - c[0]}`], ["Decal textures", size(atlas() ? sheetBytes : sum(bytes))], ["Label, if painted into one crate texture", `${size(big)} or more`], ["Crate surface", `${crateArea.toFixed(1)} m²`]],
      table: () => ({ head: ["What each step costs", "Triangles", "Vertices", "Draw calls", "Texture", "Sharpness", "Pixels"], rows: [
        ["Crate", num(n0.tris), num(n0.verts), c[0], size(memory(W, H)), `${PXM} px/m`, num(covered.crate)],
        ...DECALS.map((d, i) => [d.name, `+${num(add[i].tris)}`, `+${num(add[i].verts)}`, `+${c[i + 1] - c[i]}`, atlas() ? (i ? "shared" : size(sheetBytes)) : `+${size(bytes[i])}`, `${num(sharp[i])} px/m`, `+${num(covered.each[i])}`]),
        ["All decals", `+${num(sum(add.map((q) => q.tris)))}`, `+${num(sum(add.map((q) => q.verts)))}`, `+${c[4] - c[0]}`, size(atlas() ? sheetBytes : sum(bytes)), "", num(sum(covered.each))],
      ] }),
      update: apply,
    };
  },
};
