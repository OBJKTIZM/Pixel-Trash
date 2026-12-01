/* Baked ambient occlusion: a crate pile, its ray-cast occlusion texture, and the pile with and without it. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { aim, disposeScene, el, makeBooth, makeTiles, sun } from "./lib/pilotb-booth.js";
import { spread } from "./lib/b07-bake.js";
import { fbm, mix, noise, smooth } from "./lib/b07-math.js";
import { STYLE, canvasOf, inBands, lowGeometry, num, once, stitch, texture, tile, turner, work } from "./lib/b07-view.js";

const W = 768, FAR = 0.6;
const pile = once(async () => { const low = await work("low", { shape: "cratePile", size: W }); return { low, tree: await work("tree", { pos: low.pos }) }; });
const bake = once(async (rays) => {
  const { low, tree } = await pile(), t = performance.now();
  const parts = await inBands("ao", W, { low, tree, rays, far: FAR }, 12), ms = performance.now() - t;
  const ao = stitch(parts.map((p) => p.ao), Float32Array), filled = stitch(parts.map((p) => p.filled), Uint8Array);
  let pixels = 0; for (const f of filled) pixels += f;
  spread(ao, 1, filled, W, 3);
  const img = new ImageData(W, W);
  for (let o = 0; o < W * W; o++) { const v = ao[o] ? ao[o] * 255 : filled[o] ? 0 : 255; img.data[o * 4] = img.data[o * 4 + 1] = img.data[o * 4 + 2] = v; img.data[o * 4 + 3] = 255; }
  return { canvas: canvasOf(img, W), cast: parts.reduce((s, p) => s + p.rays, 0), pixels, ms };
});

// Four rows of plank: the top one carries an invented grower's stamp.
let woodCanvas = null;
function wood() {
  if (woodCanvas) return woodCanvas;
  const S = 512, img = new ImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const row = 3 - Math.floor(j / 128), x = (i / S) * Math.PI * 2, y = (j % 128) / 128;
    // Grain runs along the board and wraps around.
    const cx = Math.cos(x) * 0.6, sx = Math.sin(x) * 0.6, warp = fbm(cx * 0.9 + row * 9, y * 2, sx * 0.9, 2);
    const ring = Math.abs(((y * 6 + warp * 3.2) % 1) - 0.5) * 2, fiber = noise(cx * 5 + row * 5, y * 110, sx * 5), fleck = smooth(0.7, 0.85, noise(cx * 20, y * 60 + row * 30, sx * 20));
    let c = mix([0.64, 0.475, 0.3], [0.46, 0.315, 0.185], ring * 0.35 + fiber * 0.45);
    c = mix(c, [0.42, 0.38, 0.33], smooth(0.4, 0.75, fbm(cx * 2 + row * 3, y * 3 + 7, sx * 2, 4)) * 0.65);          // gone gray outdoors
    c = mix(c, [0.22, 0.16, 0.1], fleck * 0.5 + smooth(0.06, 0, Math.min(y, 1 - y)) * 0.35);
    const q = (j * S + i) * 4;
    for (let k = 0; k < 3; k++) img.data[q + k] = c[k] * 255 * (0.86 + 0.07 * row);
    img.data[q + 3] = 255;
  }
  woodCanvas = canvasOf(img, S);
  const x = woodCanvas.getContext("2d");
  x.save();
  x.translate(256, 384 + 64);
  x.globalAlpha = 0.72; x.fillStyle = "#2c3a2a"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = '800 62px Archivo, "Arial Black", Arial, sans-serif';
  x.fillText("PELLOW ORCHARD", 0, 6, 420);
  x.restore();
  return woodCanvas;
}
let floorCanvas = null;
function floor() {
  if (floorCanvas) return floorCanvas;
  const S = 512, img = new ImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = i / S * 8, y = j / S * 8, n = fbm(x, y, 3, 5), f = noise(x * 22, y * 22, 1), stain = smooth(0.52, 0.66, fbm(x * 0.7 + 4, y * 0.7, 8, 4));
    const c = mix([0.5, 0.49, 0.465], [0.36, 0.345, 0.32], stain * 0.35), k = 0.82 + 0.26 * n + 0.1 * (f - 0.5), q = (j * S + i) * 4;
    for (let a = 0; a < 3; a++) img.data[q + a] = c[a] * k * 255;
    img.data[q + 3] = 255;
  }
  return (floorCanvas = canvasOf(img, S));
}

/* One pile. kind: "off" no occlusion, "on" with it, "only" gray with it.
   Crates use the wood layout for color and their own sheet for occlusion. */
function makePile(booth, low, kind, aoCanvas) {
  const scene = new THREE.Scene(), table = new THREE.Group(), ao = kind === "off" ? null : texture(aoCanvas);
  scene.environment = booth.roomEnv;
  scene.add(table);
  const part = (only) => { const g = lowGeometry(low, { tangents: null, only }); const a = g.attributes.uv; g.setAttribute("uv", g.attributes.uv1); g.setAttribute("uv1", a); return g; };
  const crates = part((f) => low.part[f] !== 9), ground = part((f) => low.part[f] === 9);
  // The floor's color uses its plan position.
  const p = ground.attributes.position, uv = ground.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2 + 0.5, p.getZ(i) / 2 + 0.5);
  const material = (map, color = 0xffffff) => { if (ao) ao.channel = 1; return new THREE.MeshStandardMaterial({ map: kind === "only" ? null : map, color: kind === "only" ? 0xa8a8a4 : color, roughness: 0.88, aoMap: ao }); };
  const woodTex = texture(wood(), true), floorTex = texture(floor(), true);
  woodTex.wrapS = floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  const meshes = [new THREE.Mesh(crates, material(woodTex)), new THREE.Mesh(ground, material(floorTex))];
  for (const m of meshes) { m.castShadow = m.receiveShadow = true; table.add(m); }
  // Plain floor beyond the baked part, fading into an overcast sky.
  const wide = new THREE.PlaneGeometry(40, 40);
  wide.rotateX(-Math.PI / 2);
  for (let i = 0; i < 4; i++) wide.attributes.uv.setXY(i, wide.attributes.position.getX(i) / 2 + 0.5, wide.attributes.position.getZ(i) / 2 + 0.5);
  const far = new THREE.Mesh(wide, new THREE.MeshStandardMaterial({ map: kind === "only" ? null : floorTex, color: kind === "only" ? 0xa8a8a4 : 0xffffff, roughness: 0.88 }));
  far.position.y = -0.003; far.receiveShadow = true;
  table.add(far);
  scene.background = new THREE.Color(0xb7bbbd);
  scene.fog = new THREE.Fog(0xb7bbbd, 3.6, 9);
  const light = sun(scene, { span: 0.95, position: [-1.4, 2.4, 1.5], intensity: 2.1, mapSize: 2048 });
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  return {
    set({ strength, sunlight }) {
      for (const m of meshes) m.material.aoMapIntensity = strength;
      light.visible = sunlight;
      scene.environmentIntensity = sunlight ? 0.55 : 0.95;
    },
    picture(canvas) { const old = ao; if (!old) return; old.image = canvas; old.needsUpdate = true; },
    draw(canvas, { yaw, pitch }, w, h, dx, dy) {
      table.rotation.y = yaw;
      aim(camera, { target: [-0.02, 0.345, 0], reach: 0.7, rise: 0.52, pitch }, (w || canvas.width) / (h || canvas.height));
      booth.shoot(scene, camera, canvas, w, h, dx, dy);
    },
    free() { woodTex.dispose(); floorTex.dispose(); ao?.dispose(); disposeScene(scene); },
  };
}

const START = { yaw: -0.32, pitch: 0.36 }, RAYS = 36;
const lesson = {
  id: "baked-ambient-occlusion",
  title: "Baked ambient occlusion",
  intro: "The same pile of six crates in flat, overcast light. On the right, a texture darkens the places that can see little of the sky. It was ray cast here, against the crates and the floor.",
  look: "Cover one half of the screen: which pile looks like it has weight? Slide the strength up and down. Where does it stop looking like shade and start looking like dirt? Turn the sun on: does the difference shrink or grow? Imagine one crate taken from the pile: what would be wrong with its texture? Occlusion darkens only the indirect light here, and nothing bounces back, so corners are darker than in life.",
  controls: [
    { key: "strength", label: "Strength", type: "range", min: 0, max: 1, step: 0.05, value: 1, format: (v) => `${Math.round(v * 100)}%` },
    { key: "sunlight", label: "Sun with shadows", type: "toggle", value: false },
    { key: "rays", label: "Rays per pixel", type: "choice", value: RAYS, options: [4, 16, 36, 100] },
  ],
  async body(root, { state }) {
    const [{ low }, first] = await Promise.all([pile(), bake(state.rays)]);
    const booth = makeBooth(), kinds = ["off", "on", "only"], piles = kinds.map((k) => makePile(booth, low, k, first.canvas)), look = { ...START };
    const tiles = [tile("Without"), tile("With baked occlusion"), tile("Occlusion only")];
    const sheet = el("canvas", { width: W, height: W }), sheetCap = el("figcaption");
    sheet.style.objectFit = "contain";
    const top = el("div", { className: "b7a" }, ...tiles.slice(0, 2).map((t) => t.fig)), low2 = el("div", { className: "b7a b7a-low" }, tiles[2].fig, el("figure", {}, sheet, sheetCap), el("div", { className: "pt-card" }));
    const grid = el("div", { className: "b7-grid" }, top, low2);
    root.append(el("style", { textContent: STYLE + `.b7-grid{display:grid;gap:8px;border-radius:12px;min-width:0}.b7-grid:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.b7a{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.b7a canvas{display:block;width:100%;height:clamp(250px,60vh,690px)}
.b7a-low{grid-template-columns:repeat(3,minmax(0,1fr))}.b7a-low canvas{height:clamp(190px,42vh,460px)}
@media(max-width:700px){.b7a{grid-template-columns:minmax(0,1fr)}.b7a canvas{height:215px}}` }), el("div", { className: "b7" }, grid));
    const say = (b, rays) => {
      sheet.getContext("2d").drawImage(b.canvas, 0, 0);
      sheetCap.replaceChildren(el("b", { textContent: "The occlusion texture" }), `${W} × ${W}, one place for every board face`);
      tiles[0].say(`${num(low.count)} triangles, floor included`); tiles[1].say(`${num(low.count)} triangles, one more texture`); tiles[2].say("No color");
      const rows = [["Rays per pixel", num(rays)], ["Pixels baked", num(b.pixels)], ["Rays cast", num(b.cast)], ["Ray length", `${FAR * 100} cm`], ["One pixel covers", `${(1000 / low.density).toFixed(1)} mm`], ["Baking time on this device", `${(b.ms / 1000).toFixed(2)} s`]];
      low2.lastChild.replaceChildren(el("h3", { textContent: "The bake" }), el("table", { className: "pt-table" }, el("tbody", {}, ...rows.map(([a, c]) => el("tr", {}, el("td", { textContent: a }), el("td", { className: "num", textContent: c }))))));
    };
    const apply = () => { for (const p of piles) p.set(state); };
    say(first, state.rays); apply();
    const run = makeTiles(grid, tiles.map((t, i) => ({ canvas: t.canvas, draw: (c) => piles[i].draw(c, look) })), { turn: turner(look, 0.08, 1.2) });
    let dead = false, asked = 0;
    return {
      async update(s, key) {
        apply(); run.schedule();
        if (key !== "rays") return;
        const turn = ++asked, rays = s.rays;
        low2.lastChild.firstChild.textContent = `Baking with ${rays} rays per pixel…`;
        const b = await bake(rays);
        if (dead || turn !== asked) return;
        for (const p of piles) p.picture(b.canvas);
        say(b, rays); run.schedule();
      },
      dispose() { dead = true; run.dispose(); for (const p of piles) p.free(); booth.free(); },
    };
  },
};

let still = null;
async function makeStill() {
  const [{ low }, b] = await Promise.all([pile(), bake(16)]), booth = makeBooth(), sheet = el("canvas", { width: 640, height: 400 });
  ["off", "on"].forEach((k, i) => { const p = makePile(booth, low, k, b.canvas); p.set({ strength: 1, sunlight: false }); p.draw(sheet, START, 320, 400, i * 320, 0); p.free(); });
  booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, await still, lesson);
}
