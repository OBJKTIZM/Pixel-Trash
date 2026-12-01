/* Invented brands: three parody labels on a cereal box, a trigger sprayer and a slim can. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { STYLE, canvas, makeView, num, tile, turner } from "./lib/b08-kit.js";
import { PACKS } from "./lib/b08-packs.js";

const START = { yaw: 0.5, pitch: 0.17 }, HALF = Math.tan(THREE.MathUtils.degToRad(12)), SCREEN_HALF = Math.tan(THREE.MathUtils.degToRad(30));

function makePack(booth, pack, blank) {
  const object = new THREE.Group(), turn = new THREE.Group();
  turn.add(pack.build(blank));
  if (pack.id === "drabwick") turn.rotation.y = -0.16;
  object.add(turn);
  let tris = 0;
  object.traverse((o) => { if (o.isMesh) tris += o.geometry.index.count / 3; });
  return { tris, view: makeView(booth, object, { frame: pack.frame, pad: 1.06, env: 0.85, sunPower: 1.5, room: 1.6 }) };
}

const CSS = `${STYLE}.b8-brand .b8-tiles{--n:3;--h:clamp(260px,52vh,620px);--hm:250px;--m:1}
.b8-brand .flat{display:grid;grid-template-columns:1.25fr 1.4fr .95fr;gap:10px;align-items:start}
.b8-brand .flat canvas{display:block;width:100%;height:auto;border-radius:6px}
.b8-brand .flat p{margin:6px 0 0;font-size:13px;line-height:1.45}
.b8-brand .flat b{color:var(--ink)}
@media(max-width:700px){.b8-brand .flat{grid-template-columns:1fr}}`;

const lesson = {
  id: "invented-brands",
  title: "Invented brands",
  intro: "Three everyday products with brands that don't exist. Each label makes fun of a kind of product, not of one company. Flat artwork is underneath. Drag to turn them.",
  look: "Step back with the distance buttons. What still tells you which product it is once the words are gone? Take the labels off: how much of the item was the label? Then read them up close. Which jokes would suit your game, and is there any part you would want to check before using? The three names got one quick web search each while making this card, and no matching product came up. That is not a trademark search. Barcodes are random bars and won't scan.",
  controls: [
    { key: "label", label: "Labels", type: "choice", value: "on", options: [["on", "Printed"], ["off", "Blank"]] },
    { key: "far", label: "Viewing distance", type: "choice", value: 0, options: [[0, "Close up"], [0.6, "0.6 m"], [1.5, "1.5 m"], [4, "4 m"]] },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b8-brand" }), row = el("div", { className: "b8-tiles" });
    root.append(el("style", { textContent: CSS }), wrap);
    await new Promise((r) => setTimeout(r));
    const booth = makeBooth(), look = { ...START };
    const items = PACKS.map((pack) => { const t = tile(pack.name); row.append(t.fig); const p = { pack, t, on: makePack(booth, pack, false), off: null }; t.say(pack.kind, `${num(p.on.tris)} triangles`); return p; });
    const flat = el("div", { className: "flat" }, ...PACKS.map((pack) => {
      const { src, crop, aspect } = pack.flat(), c = canvas(900, Math.round(900 / aspect));
      c.getContext("2d").drawImage(src, ...crop, 0, 0, c.width, c.height);
      c.role = "img"; c.ariaLabel = `${pack.name}: flat label artwork`;
      return el("div", {}, c, el("p", {}, el("b", { textContent: `Parody of: ${pack.jokes.toLowerCase()}. ` }), `Made up: ${pack.made}.`));
    }));
    wrap.append(row, el("div", { className: "pt-card" }, el("h3", { textContent: "The label artwork, flat" }), flat));
    const run = makeTiles(row, items.map((p) => ({ canvas: p.t.canvas, draw: (c) => {
      const p2 = state.label === "on" ? p.on : (p.off ??= makePack(booth, p.pack, true));
      // The size it would have on a 1080 pixel high screen with a 60 degree view.
      p2.view.draw(c, { ...look, distance: state.far ? (c.clientHeight * state.far * SCREEN_HALF) / (1080 * HALF) : null });
    } })), { turn: turner(look) });
    return {
      update() { run.schedule(); },
      dispose() { run.dispose(); for (const p of items) { p.on.view.free(); p.off?.view.free(); } booth.free(); },
    };
  },
};

let still = null;
function makeStill() {
  const booth = makeBooth(), out = canvas(640, 400), x = out.getContext("2d");
  PACKS.forEach((pack, i) => {
    const c = canvas([250, 200, 190][i], 400), { view } = makePack(booth, pack, false);
    view.draw(c, START);
    x.drawImage(c, [0, 250, 450][i], 0);
    view.free();
  });
  booth.free();
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
