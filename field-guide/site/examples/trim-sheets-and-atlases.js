/* Trim sheets and atlases: one sheet of repeating strips on five items, against a texture of its own for each. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { STYLE, canvas, makeView, num, size, table, texture, tile, turner } from "./lib/b08-kit.js";
import { H, ITEMS, PART, PXM, STRIPS, W, memory, ownTextures, trimSheet } from "./lib/b08-trim.js";

const START = { yaw: 0.6, pitch: 0.3 };
function buildItems() { return ITEMS.map(([id, name, make]) => ({ id, name, ...make() })); }
function maps(set, repeat) { return { color: texture(set.color, { srgb: true, repeat }), orm: texture(set.orm, { repeat }), normal: texture(set.normal, { repeat }), flat: texture(set.flat, { srgb: true, repeat }) }; }
function dress(material, set, show) {
  const flat = show === "strips";
  Object.assign(material, { map: flat ? set.flat : set.color, roughnessMap: flat ? null : set.orm, metalnessMap: flat ? null : set.orm, normalMap: flat ? null : set.normal, roughness: flat ? 0.7 : 1, metalness: flat ? 0 : 1, needsUpdate: true });
}

const CSS = `${STYLE}.b8-trim .b8-tiles{--n:5;--h:clamp(170px,35vh,380px);--hm:150px}
.b8-trim .sheet{display:block;width:100%;border-radius:8px}
.b8-trim .sheet{color:var(--ink)}
.b8-trim .strip{opacity:.28}.b8-trim .strip.on{opacity:1;color:var(--ink)}`;

const lesson = {
  id: "trim-sheets-and-atlases",
  title: "Trim sheets and atlases",
  intro: "Five items that share one 1024 × 512 sheet. Every face of every item sits on one of nine strips. Pick an item to see which strips it uses, and where. Drag to turn them.",
  look: "Switch to strip colors and match each item to the sheet. Which strips work hardest, and which would you give up for something else? Then give each item its own texture and compare the memory. What would the sheet stop you doing: where would you need dirt or a label that belongs to one item only? Each own texture is drawn at 512 pixels per meter, the same as along the strips, and packed in rows by a simple packer, so a careful hand layout could be tighter. Memory counts three maps (color, roughness and metalness, normal), uncompressed, with mip levels.",
  controls: [
    { key: "pick", label: "Show the strips used by", type: "choice", value: "truck", options: [["all", "All five"], ...ITEMS.map(([id, name]) => [id, name])] },
    { key: "show", label: "View", type: "choice", value: "texture", options: [["texture", "Textures"], ["strips", "Strip colors"]] },
    { key: "mode", label: "Textures", type: "choice", value: "shared", options: [["shared", "One shared sheet"], ["own", "One each"]] },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b8-trim" }), row = el("div", { className: "b8-tiles" });
    root.append(el("style", { textContent: CSS }), wrap);
    await new Promise((r) => setTimeout(r));
    const sheet = trimSheet(), booth = makeBooth(), look = { ...START }, shared = maps(sheet, true), extra = [];
    const items = buildItems().map((it) => {
      const mesh = new THREE.Mesh(it.geometry, new THREE.MeshStandardMaterial({ normalScale: new THREE.Vector2(0.9, 0.9) }));
      const view = makeView(booth, mesh, { pad: 1.02 }), t = tile(it.name);
      row.append(t.fig);
      return { ...it, mesh, view, t, ownSet: null };
    });
    const title = el("h3"), pic = el("canvas", { className: "sheet", role: "img" }), legend = el("div", { className: "b8-legend" }), tableBox = el("div", { className: "pt-card" });
    const chips = STRIPS.map((s) => { const c = el("span", { className: "strip" }, el("i", { className: "b8-key", style: `background:${s.color}` }), s.name); legend.append(c); return c; });
    wrap.append(row, el("div", { className: "b8-side" }, el("div", { className: "pt-card" }, title, pic, legend), tableBox));

    const ownOf = (it) => (it.ownSet ??= (() => { const c = ownTextures(it, sheet), m = maps(c, false); extra.push(m); return { canvases: c, maps: m }; })());
    const apply = () => {
      for (const it of items) {
        const own = state.mode === "own";
        dress(it.mesh.material, own ? ownOf(it).maps : shared, state.show);
        it.geometry.setAttribute("uv", own ? it.geometry.userData.ownUv : it.geometry.userData.trimUv);
        it.t.say(`${num(it.tris)} triangles · ${num(it.verts)} vertices`, own ? `Own texture ${it.own.w} × ${it.own.h}` : `${it.strips.size} of ${STRIPS.length} strips`);
        it.t.fig.firstElementChild.style.outline = state.pick === it.id ? "3px solid var(--blue)" : "";
        it.t.fig.firstElementChild.style.outlineOffset = "-3px";
      }
      const used = new Set(items.filter((it) => state.pick === "all" || it.id === state.pick).flatMap((it) => [...it.strips]));
      chips.forEach((c, i) => c.classList.toggle("on", used.has(STRIPS[i].id)));
      const one = memory(W, H), all = items.reduce((n, it) => n + memory(it.own.w, it.own.h), 0), bar = (v) => el("span", { style: `display:block;height:8px;border-radius:4px;background:var(--blue);width:${Math.max(1.5, 100 * v / all)}%` });
      tableBox.replaceChildren(el("h3", { textContent: "Texture memory" }),
        table(["", "Size", "Memory"], items.map((it) => [it.name, `${it.own.w} × ${it.own.h}, ${Math.round(it.own.used * 100)}% filled`, size(memory(it.own.w, it.own.h))]), ["One texture each", `${items.length * 3} maps`, size(all)]),
        table(["", "", ""], [], ["One shared sheet", `${W} × ${H}, 3 maps`, size(one)]),
        el("div", { style: "display:grid;gap:5px;margin-top:8px" }, bar(all), bar(one)),
        el("p", { textContent: `One texture each takes ${(all / one).toFixed(1)} times the memory, and puts ${items.length} materials on screen where the sheet needs one.` }));
      drawSheet(used);
    };
    function drawSheet(used) {
      const w = pic.clientWidth; if (!w) return;
      const dpr = Math.min(2, devicePixelRatio || 1), own = state.mode === "own", picked = items.filter((i) => state.pick === "all" || i.id === state.pick), it = picked[0], flat = state.show === "strips" ? "flat" : "color";
      if (own) {
        // Own textures and the sheet, all at one scale
        const list = [...picked.map((q) => ({ name: q.name, w: q.own.w, h: q.own.h, src: ownOf(q).canvases[flat], rects: Object.values(q.own.rects) })), { name: "Shared sheet", w: W, h: H, src: sheet[flat], rects: [] }];
        const lay = (k) => { let x = 0, y = 0, tall = 0; const at = list.map((t) => { if (x && x + t.w * k > w) { x = 0; y += tall + 8; tall = 0; } const p = [x, y]; x += t.w * k + 8; tall = Math.max(tall, t.h * k + 18); return p; }); return { at, h: y + tall }; };
        let k = w / Math.max(...list.map((t) => t.w));
        while (lay(k).h > 350 && k > 0.02) k *= 0.97;
        const { at, h } = lay(k);
        pic.width = Math.round(w * dpr); pic.height = Math.round(h * dpr);
        const x = pic.getContext("2d");
        x.scale(dpr, dpr);
        list.forEach((t, i) => {
          const [px, py] = at[i];
          x.fillStyle = "#8c8f92"; x.fillRect(px, py + 18, t.w * k, t.h * k);
          x.drawImage(t.src, px, py + 18, t.w * k, t.h * k);
          x.strokeStyle = t.rects.length ? "rgba(255,255,255,.5)" : "#ffd400"; x.lineWidth = t.rects.length ? 0.5 : 3;
          for (const [a, b, c, d] of t.rects) x.strokeRect(px + a * k, py + 18 + b * k, c * k, d * k);
          if (!t.rects.length) x.strokeRect(px + 1.5, py + 19.5, t.w * k - 3, t.h * k - 3);
          x.fillStyle = getComputedStyle(pic).color; x.font = "600 12px 'IBM Plex Sans', sans-serif"; x.textBaseline = "top"; x.fillText(t.name, px, py + 1, Math.max(40, t.w * k));
        });
        pic.ariaLabel = "Own textures beside the shared sheet, at the same scale";
        title.textContent = picked.length > 1 ? "Five textures and the shared sheet, at the same scale" : `${it.name}: its own ${it.own.w} × ${it.own.h} texture beside the sheet, ${Math.round(it.own.used * 100)}% filled`;
        return;
      }
      const k = Math.min(w / W, 340 / H) * dpr;
      pic.width = Math.round(w * dpr); pic.height = Math.round(H * k);
      const x = pic.getContext("2d");
      x.drawImage(sheet[flat], 0, 0, W * k, H * k);
      pic.ariaLabel = "The trim sheet, with the strips in use outlined";
      title.textContent = state.pick === "all" ? "The trim sheet, and every face of all five items" : `The trim sheet: ${it.name.toLowerCase()} uses ${used.size} strips`;
      for (const s of STRIPS) {
        if (!used.has(s.id)) { x.fillStyle = "rgba(10,11,12,.82)"; x.fillRect(0, s.y * k, W * k, s.h * k); }
        else { x.fillStyle = s.color; x.fillRect(0, s.y * k, 8 * dpr, s.h * k); x.strokeStyle = "#ffd400"; x.lineWidth = 2 * dpr; x.strokeRect(dpr, s.y * k + dpr, W * k - 2 * dpr, s.h * k - 2 * dpr); }
      }
      // Where each face starts and stops along its strip
      x.lineWidth = dpr;
      x.strokeStyle = state.pick === "all" ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.9)";
      for (const q of picked) q.patches.forEach((p, i) => {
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
    apply();
    const run = makeTiles(row, items.map((it) => ({ canvas: it.t.canvas, draw: (c) => it.view.draw(c, look) })), { turn: turner(look) });
    let width = 0;
    const watch = new ResizeObserver(() => { if (pic.clientWidth !== width) { width = pic.clientWidth; apply(); } });
    watch.observe(wrap);
    return {
      update() { apply(); run.schedule(); },
      dispose() { watch.disconnect(); run.dispose(); for (const it of items) it.view.free(); for (const set of [shared, ...extra]) for (const t of Object.values(set)) t.dispose(); booth.free(); },
    };
  },
};

let still = null;
function makeStill() {
  const sheet = trimSheet(), booth = makeBooth(), set = maps(sheet, true), out = canvas(640, 400), x = out.getContext("2d");
  const where = [[0, 0, 214, 150], [214, 0, 213, 150], [427, 0, 213, 150], [0, 150, 320, 130], [320, 150, 320, 130]];
  buildItems().forEach((it, i) => {
    const mesh = new THREE.Mesh(it.geometry, new THREE.MeshStandardMaterial());
    dress(mesh.material, set, "texture");
    const view = makeView(booth, mesh, { pad: 1.06 }), [dx, dy, w, h] = where[[0, 1, 3, 4, 2][i]], c = canvas(w, h);
    view.draw(c, START);
    x.drawImage(c, dx, dy);
    view.free();
  });
  x.drawImage(sheet.color, 0, 0, W, H * 0.75, 0, 280, 640, 120);
  for (const t of Object.values(set)) t.dispose();
  booth.free();
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
