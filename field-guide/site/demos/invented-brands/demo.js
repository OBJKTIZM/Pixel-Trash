/* Invented brands: three parody labels on a cereal box, a trigger sprayer and a slim can, with the flat artwork underneath. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { makeView, num } from "../../examples/lib/b08-kit.js";
import { PACKS } from "../../examples/lib/b08-packs.js";

const HALF = Math.tan(THREE.MathUtils.degToRad(12)), SCREEN_HALF = Math.tan(THREE.MathUtils.degToRad(30));

function makePack(booth, pack, blank) {
  const object = new THREE.Group(), turn = new THREE.Group();
  turn.add(pack.build(blank));
  if (pack.id === "drabwick") turn.rotation.y = -0.16;
  object.add(turn);
  let tris = 0;
  object.traverse((o) => { if (o.isMesh) tris += o.geometry.index.count / 3; });
  return { tris, view: makeView(booth, object, { frame: pack.frame, pad: 1.06, env: 0.85, sunPower: 1.5, room: 1.6 }) };
}

export default {
  title: "Invented brands",
  intro: "Three everyday products with brands that don't exist, and their flat label artwork underneath. Each label makes fun of a kind of product, not of one company.",
  about: "Invented brands keep real trademarks out of a library and still give items the busy look of packaging. A good one borrows the habits of a kind of product, such as its colors, layout and claims, instead of one company's. From a distance, shape and color say what it is before the words do.",
  notes: "The three names got one quick web search each while making this card, and no matching product came up. That is not a trademark search. Barcodes are random bars and won't scan.",
  sample: "Made-up brands",
  tools: [
    { key: "label", label: "Labels", type: "choice", value: "on", options: [["on", "Printed"], ["off", "Blank"]] },
    { key: "far", label: "Viewing distance", type: "choice", value: 0, options: [[0, "Close up"], [0.6, "0.6 m"], [1.5, "1.5 m"], [4, "4 m"]] },
  ],
  async start(state) {
    const booth = makeBooth();
    return {
      look: { yaw: 0.5, pitch: 0.17 }, lo: -0.05, hi: 1.15,
      windows: PACKS.map((pack) => {
        const on = makePack(booth, pack, false);
        let off = null;
        return { label: pack.name, lines: `${pack.kind} · ${num(on.tris)} triangles`, draw(c, look) {
          const p = state.label === "on" ? on : (off ??= makePack(booth, pack, true));
          // The size it would have on a 1080 pixel high screen with a 60 degree view.
          p.view.draw(c, { ...look, distance: state.far ? (c.clientHeight * state.far * SCREEN_HALF) / (1080 * HALF) : null });
        } };
      }),
      maps: PACKS.map((pack) => {
        const { src, crop, aspect } = pack.flat();
        return { aspect, label: `Parody of: ${pack.jokes.toLowerCase()}`, lines: `Made up: ${pack.made}`, draw(x, w, h) {
          const k = Math.min(w, h * aspect);
          x.drawImage(src, ...crop, (w - k) / 2, (h - k / aspect) / 2, k, k / aspect);
        } };
      }),
    };
  },
};
