/* Trim sheets and atlases: one sheet of repeating strips on five items, against a texture of its own for each. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { makeView, num, size, texture } from "../../examples/lib/b08-kit.js";
import { H, ITEMS, PART, PXM, STRIPS, W, memory, ownTextures, trimSheet } from "../../examples/lib/b08-trim.js";

function buildItems() { return ITEMS.map(([id, name, make]) => ({ id, name, ...make() })); }
function maps(set, repeat) { return { color: texture(set.color, { srgb: true, repeat }), orm: texture(set.orm, { repeat }), normal: texture(set.normal, { repeat }), flat: texture(set.flat, { srgb: true, repeat }) }; }
function dress(material, set, show) {
  const flat = show === "strips";
  Object.assign(material, { map: flat ? set.flat : set.color, roughnessMap: flat ? null : set.orm, metalnessMap: flat ? null : set.orm, normalMap: flat ? null : set.normal, roughness: flat ? 0.7 : 1, metalness: flat ? 0 : 1, needsUpdate: true });
}


export default {
  title: "Trim sheets and atlases",
  intro: "Five items that share one 1024 × 512 sheet. Every face of every item sits on one of nine strips. Click an item to see which strips it uses, and where.",
  about: "A trim sheet is one texture made of strips, such as edges, planks or bands, that many items share. An atlas packs separate pictures into one texture for the same reason: fewer textures to store and switch between. In exchange, dirt or a label that belongs to one item alone can't go on a shared strip.",
  notes: "Each own texture is drawn at 512 pixels per meter, the same as along the strips, and packed in rows by a simple packer, so a careful hand layout could be tighter. Memory counts three maps (color, roughness and metalness, normal), uncompressed, with mip levels.",
  tools: [
    { key: "pick", label: "Show the strips used by", type: "choice", value: "truck", options: [["all", "All five"], ...ITEMS.map(([id, name]) => [id, name])] },
    { key: "show", label: "View", type: "choice", value: "texture", options: [["texture", "Textures"], ["strips", "Strip colors"]] },
    { key: "mode", label: "Textures", type: "choice", value: "shared", options: [["shared", "One shared sheet"], ["own", "One each"]] },
  ],
  async start(state, kit) {
    const sheet = trimSheet(), booth = makeBooth(), shared = maps(sheet, true);
    const items = buildItems().map((it) => { const mesh = new THREE.Mesh(it.geometry, new THREE.MeshStandardMaterial({ normalScale: new THREE.Vector2(0.9, 0.9) })); return { ...it, mesh, view: makeView(booth, mesh, { pad: 1.02 }), set: null }; });
    const ownOf = (it) => (it.set ??= (() => { const c = ownTextures(it, sheet); return { canvases: c, maps: maps(c, false) }; })());
    const own = () => state.mode === "own", flat = () => (state.show === "strips" ? "flat" : "color"), picked = () => items.filter((it) => state.pick === "all" || it.id === state.pick);
    const used = () => new Set(picked().flatMap((it) => [...it.strips]));
    const apply = () => { for (const it of items) { dress(it.mesh.material, own() ? ownOf(it).maps : shared, state.show); it.geometry.setAttribute("uv", own() ? it.geometry.userData.ownUv : it.geometry.userData.trimUv); } };
    apply();
    const one = memory(W, H), all = () => items.reduce((n, it) => n + memory(it.own.w, it.own.h), 0);

    // The shared sheet, with the strips in use outlined and where each face starts and stops
    function drawSheet(x, w, h) {
      const k = Math.min(w / W, h / H), on = used();
      x.translate((w - W * k) / 2, 0);
      x.drawImage(sheet[flat()], 0, 0, W * k, H * k);
      for (const s of STRIPS) {
        if (!on.has(s.id)) { x.fillStyle = "rgba(10,11,12,.82)"; x.fillRect(0, s.y * k, W * k, s.h * k); }
        else { x.fillStyle = s.color; x.fillRect(0, s.y * k, 8, s.h * k); x.strokeStyle = "#ffd400"; x.lineWidth = 2; x.strokeRect(1, s.y * k + 1, W * k - 2, s.h * k - 2); }
      }
      x.lineWidth = 1;
      x.strokeStyle = state.pick === "all" ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.9)";
      for (const q of picked()) q.patches.forEach((p, i) => {
        if (p.part) { x.strokeRect(...PART[p.part].map((v) => v * k)); return; }
        const a = ((p.u0 / 2) % 1) * W, b = p.w * PXM, y = p.strip.y + 5 + ((i * 5) % Math.max(6, p.strip.h - 10));
        for (const off of [0, -W]) {
          const l = Math.max(0, a + off), r = Math.min(W, a + off + b);
          if (r <= l) continue;
          x.beginPath(); x.moveTo(l * k, y * k); x.lineTo(r * k, y * k);
          for (const [e, real] of [[l, a + off >= 0], [r, a + off + b <= W]]) if (real) { x.moveTo(e * k, (y - 3) * k); x.lineTo(e * k, (y + 3) * k); }
          x.stroke();
        }
      });
    }
    // Each item's own texture beside the sheet, all at one scale
    function drawOwn(x, w, h) {
      const list = [...picked().map((q) => ({ w: q.own.w, h: q.own.h, src: ownOf(q).canvases[flat()], rects: Object.values(q.own.rects) })), { w: W, h: H, src: sheet[flat()], rects: null }];
      const lay = (k) => { let px = 0, py = 0, tall = 0; const at = list.map((t) => { if (px && px + t.w * k > w) { px = 0; py += tall + 8; tall = 0; } const p = [px, py]; px += t.w * k + 8; tall = Math.max(tall, t.h * k); return p; }); return { at, h: py + tall }; };
      let k = w / Math.max(...list.map((t) => t.w));
      while (lay(k).h > h && k > 0.02) k *= 0.97;
      const { at } = lay(k);
      list.forEach((t, i) => {
        const [px, py] = at[i];
        x.drawImage(t.src, px, py, t.w * k, t.h * k);
        x.strokeStyle = t.rects ? "rgba(255,255,255,.5)" : "#ffd400"; x.lineWidth = t.rects ? 0.5 : 2;
        for (const [a, b, c, d] of t.rects || [[0, 0, t.w, t.h]]) x.strokeRect(px + a * k, py + b * k, c * k, d * k);
      });
    }
    return {
      look: { yaw: 0.6, pitch: 0.3 }, lo: -0.05, hi: 1.15,
      pick(i) { const id = items[i].id; kit.set({ pick: state.pick === id ? "all" : id }); kit.refresh(); },
      windows: items.map((it) => ({ label: it.name, lines: () => [`${num(it.tris)} triangles · ${num(it.verts)} vertices`, own() ? `Own texture ${it.own.w} × ${it.own.h}` : `${it.strips.size} of ${STRIPS.length} strips`], on: () => state.pick === it.id, draw: (c, look) => it.view.draw(c, look) })),
      maps: [{ aspect: 2, draw: (x, w, h) => (own() ? drawOwn : drawSheet)(x, w, h),
        label: () => { const p = picked(); return own() ? (p.length > 1 ? "Five textures, and the shared sheet outlined in yellow, at the same scale" : `${p[0].name}: its own ${p[0].own.w} × ${p[0].own.h} texture, and the shared sheet outlined in yellow`) : state.pick === "all" ? "The trim sheet, and every face of all five items" : `The trim sheet: ${p[0].name.toLowerCase()} uses ${used().size} strips`; } }],
      legend: () => STRIPS.map((s) => ({ color: s.color, text: s.name, on: used().has(s.id) })),
      numbers: () => [["One texture each", size(all())], ["One shared sheet", size(one)], ["Times more", `${(all() / one).toFixed(1)}×`], ["Materials on screen", own() ? items.length : 1]],
      table: () => ({ head: ["Own texture", "Size", "Filled", "Memory"], rows: items.map((it) => [it.name, `${it.own.w} × ${it.own.h}`, `${Math.round(it.own.used * 100)}%`, size(memory(it.own.w, it.own.h))]) }),
      update: apply,
    };
  },
};
