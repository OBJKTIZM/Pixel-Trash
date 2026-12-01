/* Decals: a clean crate, then a label, a stamp, grime and a stain added one at a time as their own geometry. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { STYLE, canvas, counts, makeView, num, size, textureBytes, texture, tile, turner } from "./lib/b08-kit.js";
import { H, PXM, W, memory, trimSheet } from "./lib/b08-trim.js";
import { ATLAS, DECALS, area, atlasData, crateGeometry, dataTexture, decalArt, lift, project } from "./lib/b08-decals.js";

const START = { yaw: -0.5, pitch: 0.26 }, HAIR = 0.0007;
const STEPS = ["Clean crate", "+ label", "+ stamp", "+ grime", "+ stain"];

function crateMaterial() {
  const s = trimSheet(), orm = texture(s.orm, { repeat: true });
  return new THREE.MeshStandardMaterial({ map: texture(s.color, { srgb: true, repeat: true }), roughnessMap: orm, metalnessMap: orm, normalMap: texture(s.normal, { repeat: true }), roughness: 1, metalness: 1 });
}
const decalMaterial = (map, rough, i) => new THREE.MeshStandardMaterial({ map, roughness: rough, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 - i, polygonOffsetUnits: -1 - i });

const CSS = `${STYLE}.b8-decal .b8-tiles{--n:5;--h:clamp(190px,43vh,480px);--hm:165px}
.b8-decal .art{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.b8-decal .art canvas{display:block;width:100%;height:auto;border-radius:6px;background:repeating-conic-gradient(#c9c5bd 0 25%,#b7b2a9 0 50%) 0 0/16px 16px}
.b8-decal .art span{font-size:13px;color:var(--mute)}
@media(max-width:700px){.b8-decal .b8-tiles figure:first-child{grid-column:1/-1}.b8-decal .art{grid-template-columns:1fr 1fr}}`;

const lesson = {
  id: "decals",
  title: "Decals",
  intro: "The same crate five times. Each step adds one decal: a separate sheet of triangles cut to follow the crate, with its own see-through texture. The crate's mesh and material never change. Drag to turn them.",
  look: "Pull the decals off and watch where they bend and where they stop. Which one changes the crate most, and which costs most? Compare their sharpness with the wood's. Then put all four in one texture: what gets cheaper, and what do you lose? The decals keep one roughness each when separate, and share one when merged. Blended pixels are counted from the starting angle in a 640 × 480 picture.",
  controls: [
    { key: "pull", label: "Pull the decals off", type: "range", min: 0, max: 12, step: 0.5, value: 0, format: (v) => `${v} cm` },
    { key: "lines", label: "Show decal triangles", type: "toggle", value: false },
    { key: "tex", label: "Decal textures", type: "choice", value: "own", options: [["own", "One each"], ["atlas", "All in one"]] },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b8-decal" }), row = el("div", { className: "b8-tiles" });
    root.append(el("style", { textContent: CSS }), wrap);
    await new Promise((r) => setTimeout(r));
    const booth = makeBooth(), look = { ...START }, crate = crateGeometry(), base = crateMaterial(), art = decalArt();
    const own = DECALS.map((d) => project(crate.geometry, d)), packed = DECALS.map((d) => project(crate.geometry, d, true));
    const ownMaps = DECALS.map((d) => dataTexture(art[d.id])), sheet = dataTexture(atlasData());
    const ownMats = DECALS.map((d, i) => decalMaterial(ownMaps[i], d.rough, i)), sheetMat = decalMaterial(sheet, 0.8, 0);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x2f6bff }), disposables = [];
    const merged = STEPS.map((_, k) => { if (!k) return null; const g = mergeGeometries(packed.slice(0, k)); g.userData.home = g.attributes.position.array.slice(); disposables.push(g); return g; });
    // Each geometry and its lines are shared by all the tiles that show it.
    const lineGeo = own.map((g) => { const w = new THREE.WireframeGeometry(g); disposables.push(w); return w; });
    const tiles = STEPS.map((name, k) => {
      const group = new THREE.Group(), mesh = new THREE.Mesh(crate.geometry, base), t = tile(name);
      group.add(mesh);
      const view = makeView(booth, group, { pad: 1.02, sunFrom: [-0.7, 1.5, 1.7] });
      const make = (g, m, order) => { const d = new THREE.Mesh(g, m); d.receiveShadow = true; d.renderOrder = order; group.add(d); return d; };
      const sep = DECALS.slice(0, k).map((_, i) => make(own[i], ownMats[i], 1 + i)), one = k ? make(merged[k], sheetMat, 1) : null;
      const lines = DECALS.slice(0, k).map((_, i) => { const l = new THREE.LineSegments(lineGeo[i], lineMat); l.renderOrder = 9; group.add(l); return l; });
      row.append(t.fig);
      return { k, view, t, sep, one, lines };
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
    // Draw calls, as reported by the renderer for the finished picture.
    const calls = (t) => { const c = canvas(64, 48); t.view.draw(c, START); return booth.renderer.info.render.calls; };

    const art4 = el("div", { className: "art" }, ...DECALS.map((d) => { const s = art[d.id], c = canvas(s.width, s.height); c.getContext("2d").putImageData(s, 0, 0); c.role = "img"; c.ariaLabel = `${d.name} texture`; return el("div", {}, c, el("span", { textContent: `${d.name}, ${s.width} × ${s.height}` })); }));
    const cost = el("div", { className: "pt-card" }), n0 = counts(crate.geometry), crateArea = area(crate.geometry), sharp = DECALS.map((d) => art[d.id].width / d.wide);
    wrap.append(row, el("div", { className: "b8-side", style: "--cols:minmax(0,1.5fr) minmax(0,1fr)" }, cost, el("div", { className: "pt-card" }, el("h3", { textContent: "The four decal textures" }), art4)));
    const apply = () => {
      const atlas = state.tex === "atlas", pull = state.pull / 100;
      own.forEach((g, i) => { lift(g, HAIR + i * 0.0003 + pull * (0.6 + i * 0.28)); lineGeo[i].dispose(); const w = new THREE.WireframeGeometry(g); lineGeo[i].setAttribute("position", w.attributes.position); w.dispose(); });
      packed.forEach((g, i) => lift(g, HAIR + i * 0.0003 + pull * (0.6 + i * 0.28)));
      merged.forEach((g, k) => { if (!g) return; let at = 0; for (const p of packed.slice(0, k)) { g.attributes.position.array.set(p.attributes.position.array, at); at += p.attributes.position.array.length; } g.attributes.position.needsUpdate = true; g.computeBoundingSphere(); });
      for (const t of tiles) { for (const m of t.sep) m.visible = !atlas; if (t.one) t.one.visible = atlas; for (const l of t.lines) l.visible = state.lines; }
      const shown = state.lines; for (const t of tiles) for (const l of t.lines) l.visible = false;
      const c = tiles.map(calls);
      for (const t of tiles) for (const l of t.lines) l.visible = shown;
      const bytes = DECALS.map((d) => textureBytes(art[d.id].width, art[d.id].height)), sheetBytes = textureBytes(ATLAS.size, ATLAS.size);
      tiles.forEach((t, k) => {
        const add = own.slice(0, k).map(counts);
        t.t.say(`${num(n0.tris + add.reduce((s, q) => s + q.tris, 0))} triangles · ${c[k]} draw call${c[k] === 1 ? "" : "s"}`, k ? `${num(100 * covered.each.slice(0, k).reduce((s, v) => s + v, 0) / covered.crate)}% of its pixels blended again` : "Base mesh and base material only");
      });
      const rows = [["Crate", num(n0.tris), num(n0.verts), String(c[0]), size(memory(W, H)), `${PXM} px/m`, num(covered.crate)], ...DECALS.map((d, i) => { const q = counts(own[i]); return [d.name, `+${num(q.tris)}`, `+${num(q.verts)}`, `+${c[i + 1] - c[i]}`, atlas ? (i ? "shared" : size(sheetBytes)) : `+${size(bytes[i])}`, `${num(sharp[i])} px/m`, `+${num(covered.each[i])}`]; })];
      const sum = own.map(counts), big = crateArea * sharp[0] * sharp[0] * 4 * 4 / 3;
      cost.replaceChildren(el("h3", { textContent: "What each step costs" }), el("div", { className: "pt-scroll" }, makeTable(["", "Triangles", "Vertices", "Draw calls", "Texture", "Sharpness", "Pixels"], rows, ["All decals", `+${num(sum.reduce((s, q) => s + q.tris, 0))}`, `+${num(sum.reduce((s, q) => s + q.verts, 0))}`, `+${c[4] - c[0]}`, atlas ? size(sheetBytes) : size(bytes.reduce((s, v) => s + v, 0)), "", num(covered.each.reduce((s, v) => s + v, 0))])),
        el("p", { textContent: `The wood comes from the trim sheet, shared with other items. Painting the label into one texture for the whole crate (${crateArea.toFixed(1)} m² of surface) at the label's sharpness would need at least ${size(big)} for color alone. Sizes are uncompressed, with mip levels. Draw calls are for the whole picture, with its floor and shadow.` }));
    };
    apply();
    const run = makeTiles(row, tiles.map((t) => ({ canvas: t.t.canvas, draw: (c) => t.view.draw(c, look) })), { turn: turner(look) });
    return {
      update() { apply(); run.schedule(); },
      dispose() { run.dispose(); for (const t of tiles) t.view.free(); for (const g of [...own, ...packed, ...disposables]) g.dispose(); for (const t of [...ownMaps, sheet]) t.dispose(); for (const m of [...ownMats, sheetMat, lineMat, base]) m.dispose(); crate.geometry.dispose(); booth.free(); },
    };
  },
};
function makeTable(head, rows, foot) {
  const cell = (tag, v, i) => el(tag, { className: i ? "num" : "" }, v);
  return el("table", { className: "pt-table" }, el("thead", {}, el("tr", {}, ...head.map((v, i) => cell("th", v, i)))), el("tbody", {}, ...rows.map((r) => el("tr", {}, ...r.map((v, i) => cell("td", v, i))))), el("tfoot", {}, el("tr", {}, ...foot.map((v, i) => cell("th", v, i)))));
}

let still = null;
function makeStill() {
  const booth = makeBooth(), crate = crateGeometry(), art = decalArt(), out = canvas(640, 400), x = out.getContext("2d");
  for (const k of [0, 4]) {
    const group = new THREE.Group(), base = crateMaterial();
    group.add(new THREE.Mesh(crate.geometry, base));
    const view = makeView(booth, group, { pad: 1.05, sunFrom: [-0.7, 1.5, 1.7] });
    DECALS.slice(0, k).forEach((d, i) => { const g = project(crate.geometry, d), m = new THREE.Mesh(g, decalMaterial(dataTexture(art[d.id]), d.rough, i)); lift(g, HAIR + i * 0.0003); m.renderOrder = 1 + i; m.receiveShadow = true; group.add(m); });
    const c = canvas(320, 400);
    view.draw(c, START);
    x.drawImage(c, k ? 320 : 0, 0);
    view.free();
  }
  booth.free();
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
