/* Tint masks: one bucket, one texture set and one mask, in six colors. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { counts, makeView, num, size, textureBytes } from "../../examples/lib/b08-kit.js";
import { SIZE, bucketGeometry, bucketMaps, bucketTextures, tintMaterial } from "../../examples/lib/b08-bucket.js";

const COLORS = [["Builder's black", "#26282b"], ["Barn red", "#a81f1a"], ["Yard yellow", "#e9a90c"], ["Pail blue", "#1f5fa8"], ["Moss", "#4c6b2f"], ["Your color", null]];
const mine = (s) => `#${new THREE.Color().setHSL(s.hue / 360, s.strength / 100, s.light / 100, THREE.SRGBColorSpace).getHexString()}`;

function makeBucket(booth, g, maps, tint, opts) {
  const material = tintMaterial(maps, tint), mesh = new THREE.Mesh(g, material);
  mesh.rotation.y = Math.PI;                    // the sticker faces the viewer
  const group = new THREE.Group();
  group.add(mesh);
  return { material, view: makeView(booth, group, { pad: 1.04, frame: { y: 0.128, reach: 0.165, rise: 0.135 }, ...opts }) };
}

// A square texture, centered, never stretched. Pixels stay sharp when it is drawn larger than it is.
function sheet(x, w, h, canvas) {
  const s = Math.min(w, h), k = x.getTransform().a;
  x.imageSmoothingEnabled = s * k < canvas.width;
  x.imageSmoothingQuality = "high";
  x.drawImage(canvas, (w - s) / 2, (h - s) / 2, s, s);
  return [(w - s) / 2, (h - s) / 2, s];
}

export default {
  title: "Tint masks",
  intro: "Six buckets with one mesh and one set of textures. Where the mask is white the color is multiplied by a tint, and where it is black the texture is left alone. The sliders color the last one.",
  about: "A tint mask marks which parts of a texture take a color, so one set of textures becomes any number of colorways for three numbers each. Without the mask, everything is tinted, including parts that should keep their own color. A neutral gray base works best, though its shading limits how pale a tint can look.",
  notes: "Each extra color costs three numbers. Memory is uncompressed, with mip levels. This page loads the mask as a full color image to show it: a game would keep it in one spare channel.",
  tools: [
    { key: "mode", label: "Show", type: "choice", value: 0, options: [[0, "Tint with mask"], [1, "Tint without mask"], [3, "No tint"], [2, "Mask only"]] },
    { key: "hue", label: "Your color: hue", type: "slider", min: 0, max: 360, step: 1, value: 329, format: (v) => `${v}°` },
    { key: "strength", label: "Your color: strength", type: "slider", min: 0, max: 100, step: 1, value: 47, format: (v) => `${v}%` },
    { key: "light", label: "Your color: lightness", type: "slider", min: 0, max: 100, step: 1, value: 55, format: (v) => `${v}%` },
  ],
  async start(state) {
    const booth = makeBooth(), g = bucketGeometry(), maps = bucketTextures(), sheets = bucketMaps(), n = counts(g);
    const list = COLORS.map(([name, color]) => ({ name, color, ...makeBucket(booth, g, maps, color || mine(state)) })), last = list.at(-1);
    const one = textureBytes(SIZE, SIZE), setBytes = one * 3, maskBytes = one / 4, six = setBytes * 6;
    const white = (() => { const d = sheets.mask.getContext("2d").getImageData(0, 0, SIZE, 400).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s / (d.length / 4) / 255; })();
    const flat = (c) => (x, w, h) => { sheet(x, w, h, c); };
    const apply = () => {
      for (const b of list) b.material.userData.uniforms.uMode.value = state.mode;
      last.material.userData.uniforms.uTint.value.set(mine(state));
    };
    apply();
    return {
      look: { yaw: 0.85, pitch: 0.3 }, lo: -0.05, hi: 1.15,
      windows: list.map((b) => ({ label: b.name, lines: () => b.color || mine(state), draw: (c, look) => b.view.draw(c, look) })),
      maps: [[`Color, ${SIZE} × ${SIZE}`, "Gray where it will be tinted", sheets.color], ["Tint mask", "White: tinted. Black: left alone", sheets.mask], ["Roughness and metalness", "Green and blue channels", sheets.orm], ["Normal", "Scratches, grip, dried paint", sheets.normal]].map(([label, lines, c]) => ({ label, lines, draw: flat(c) })),
      numbers: () => [["Triangles in the one mesh", num(n.tris)], ["Vertices", num(n.verts)], ["Outer wall the mask lets tint", `${Math.round(white * 100)}%`], ["Three shared maps", size(setBytes)], ["Mask, one channel", size(maskBytes)], ["Six colors with a mask", size(setBytes + maskBytes)], ["Six full texture sets", size(six)], ["Times more", `${(six / (setBytes + maskBytes)).toFixed(1)}×`]],
      update: apply,
    };
  },
};
