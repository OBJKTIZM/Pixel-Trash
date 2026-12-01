/* Tint masks: one bucket, one texture set and one mask, in six colors. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { STYLE, canvas, counts, makeView, num, size, textureBytes, tile, turner } from "./lib/b08-kit.js";
import { SIZE, bucketGeometry, bucketMaps, bucketTextures, tintMaterial } from "./lib/b08-bucket.js";

const COLORS = [["Builder's black", "#26282b"], ["Barn red", "#a81f1a"], ["Yard yellow", "#e9a90c"], ["Pail blue", "#1f5fa8"], ["Moss", "#4c6b2f"], ["Your color", "#c2578f"]];
const START = { yaw: 0.85, pitch: 0.3 };

function makeBucket(booth, g, maps, tint, opts) {
  const material = tintMaterial(maps, tint), mesh = new THREE.Mesh(g, material);
  mesh.rotation.y = Math.PI;                    // the sticker faces the viewer
  const group = new THREE.Group();
  group.add(mesh);
  return { material, view: makeView(booth, group, { pad: 1.04, frame: { y: 0.128, reach: 0.165, rise: 0.135 }, ...opts }) };
}

const CSS = `${STYLE}.b8-tint .b8-tiles{--n:6;--h:clamp(170px,38vh,400px);--hm:180px}
.b8-tint .maps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:10px}
.b8-tint .maps canvas{display:block;width:100%;height:auto;border-radius:8px;border:1px solid var(--line)}
.b8-tint .maps b{display:block;font-size:13px;color:var(--ink);margin-top:4px}.b8-tint .maps span{font-size:13px;color:var(--mute)}
.b8-tint input[type=color]{width:54px;height:36px;padding:2px;border:1px solid var(--line);border-radius:8px;background:var(--card);vertical-align:middle;margin-left:8px;cursor:pointer}
.b8-tint label.pick{font-size:14px;color:var(--ink);display:block;margin-top:4px}
@media(max-width:700px){.b8-tint .maps{grid-template-columns:1fr 1fr}}`;

const lesson = {
  id: "tint-masks",
  title: "Tint masks",
  intro: "Six buckets with one mesh and one set of textures. Where the mask is white the color is multiplied by a tint. Where it is black the texture is left alone. Drag to turn them, and pick the color of the last one.",
  look: "Turn the mask off and see what else changes color. Which parts would you want protected that aren't, and which are only half protected? Try a very dark and a very pale color. Where does the gray base texture help, and where does it limit you? Could one mask hold a second color as well?",
  controls: [
    { key: "mode", label: "Show", type: "choice", value: 0, options: [[0, "Tint with mask"], [1, "Tint without mask"], [3, "No tint"], [2, "Mask only"]] },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b8-tint" }), row = el("div", { className: "b8-tiles" });
    root.append(el("style", { textContent: CSS }), wrap);
    await new Promise((r) => setTimeout(r));
    const booth = makeBooth(), look = { ...START }, g = bucketGeometry(), maps = bucketTextures(), sheets = bucketMaps(), n = counts(g);
    const list = COLORS.map(([name, color]) => { const t = tile(name), b = makeBucket(booth, g, maps, color); row.append(t.fig); t.say(color); return { ...b, t, color }; });
    const last = list.at(-1);
    const picker = el("input", { type: "color", value: last.color, ariaLabel: "Color of the last bucket" });
    last.t.say(el("label", { className: "pick" }, "Pick a color", picker));
    // The picker sits inside a draggable row, so its clicks must not start a turn.
    last.t.fig.querySelector("figcaption").addEventListener("pointerdown", (e) => e.stopPropagation());
    const small = (src) => { const c = canvas(512); c.getContext("2d").drawImage(src, 0, 0, 512, 512); return c; };
    const pics = [["Color", "Gray where it will be tinted", sheets.color], ["Tint mask", "White: tinted. Black: left alone", sheets.mask], ["Roughness and metalness", "Green and blue channels", sheets.orm], ["Normal", "Scratches, grip, dried paint", sheets.normal]].map(([a, b, src]) => el("div", {}, Object.assign(small(src), { role: "img", ariaLabel: a }), el("b", { textContent: a }), el("span", { textContent: b })));
    const one = textureBytes(SIZE, SIZE), setBytes = one * 3, maskBytes = one / 4, six = setBytes * 6;
    const white = (() => { const d = sheets.mask.getContext("2d").getImageData(0, 0, SIZE, 400).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s / (d.length / 4) / 255; })();
    const line = (a, b) => el("tr", {}, el("td", { textContent: a }), el("td", { className: "num", textContent: b }));
    wrap.append(row, el("div", { className: "b8-side", style: "--cols:minmax(0,1.7fr) minmax(0,1fr)" },
      el("div", { className: "pt-card" }, el("h3", { textContent: `The only texture set: four ${SIZE} × ${SIZE} maps` }), el("div", { className: "maps" }, ...pics)),
      el("div", { className: "pt-card" }, el("h3", { textContent: "What six colors cost" }), el("table", { className: "pt-table" }, el("tbody", {},
        line("Mesh", `${num(n.tris)} triangles, ${num(n.verts)} vertices`), line("Meshes in memory", "1"), line("Outer wall the mask lets tint", `${Math.round(white * 100)}%`),
        line("Three shared maps", size(setBytes)), line("Mask, one channel", size(maskBytes)), line("Six colors with a mask", size(setBytes + maskBytes)), line("Six full texture sets", size(six)), line("Each extra color", "3 numbers"))),
        el("p", { textContent: `Uncompressed, with mip levels. ${(six / (setBytes + maskBytes)).toFixed(1)} times less here. This page loads the mask as a full color image to show it: a game would keep it in one spare channel.` }))));
    const apply = () => { for (const b of list) b.material.userData.uniforms.uMode.value = state.mode; };
    apply();
    const run = makeTiles(row, list.map((b) => ({ canvas: b.t.canvas, draw: (c) => b.view.draw(c, look) })), { turn: turner(look) });
    picker.addEventListener("input", () => { last.material.userData.uniforms.uTint.value.set(picker.value); run.schedule(); });
    return {
      update() { apply(); run.schedule(); },
      dispose() { run.dispose(); for (const b of list) b.view.free(); for (const t of Object.values(maps)) t.dispose(); g.dispose(); booth.free(); },
    };
  },
};

let still = null;
function makeStill() {
  const booth = makeBooth(), g = bucketGeometry(), maps = bucketTextures(), out = canvas(640, 400), x = out.getContext("2d");
  COLORS.forEach(([, color], i) => {
    const { view } = makeBucket(booth, g, maps, color, { pad: 0.97 }), c = canvas(213, 200);
    view.draw(c, START);
    x.drawImage(c, (i % 3) * 213, Math.floor(i / 3) * 200, 214, 200);
    view.free();
  });
  for (const t of Object.values(maps)) t.dispose();
  g.dispose(); booth.free();
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
