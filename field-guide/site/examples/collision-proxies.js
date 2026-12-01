/* Collision proxies: a shopping cart with three collision shapes over it, how far each is from the real mesh, and a drop test. */
import * as THREE from "three";
import { countMesh } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { disposeScene, el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { loadCart, tessellate } from "./lib/b12-cart.js";
import { massOf } from "./lib/b12-hull.js";
import { bodyOf, copyOf, loadKinds, releaseKinds } from "./lib/b12-items.js";
import { CART, asRun } from "./lib/b12-stored.js";
import { PALETTE, STYLE, calm, facesOf, makeClock, makeSet, num, once, pose, release, shell, tile, tilesOf, turner, work } from "./lib/b12-kit.js";

const SHAPES = [["box", "One box", PALETTE.box], ["hull", "One convex hull", PALETTE.hull], ["boxes", "A few boxes", PALETTE.parts]];
// What is dropped: kind, where, how it is turned, when
const DROPS = [["parcel", [0.02, 1.35, 0.08], [0.1, 0.35, 0.06, 0.92], 0], ["teddy", [-0.06, 1.4, -0.15], [0.3, 0.2, 0.5, 0.75], 0.5], ["plastic", [0.03, 1.45, 0.2], [0.2, 0.1, 0.65, 0.7], 1]];
const FAR = 0.3;
const heat = (d) => { const t = Math.min(1, d / FAR), stops = [[0.16, 0.38, 0.86], [0.2, 0.72, 0.74], [0.98, 0.85, 0.3], [0.86, 0.22, 0.13]], k = Math.min(2, Math.floor(t * 3)), f = t * 3 - k; return stops[k].map((v, i) => v + (stops[k + 1][i] - v) * f); };

const prepare = once(async () => {
  const cart = await loadCart(), kinds = await loadKinds(DROPS.map(([k]) => k));
  const items = DROPS.map(([name, at, turn, from]) => { const l = Math.hypot(...turn); return bodyOf(kinds[name], { at, turn: turn.map((v) => v / l), from, friction: 0.5, v: [0, -0.5, 0] }); });
  const list = await Promise.all(SHAPES.map(async ([key, title, color]) => {
    const proxy = cart.proxies[key], skin = tessellate(proxy.hulls);
    const [dist, run] = await Promise.all([work("distances", { points: skin.centers, tris: cart.tris }), work("settle", { bodies: [...items, { still: true, friction: 0.5, parts: proxy.parts }], seconds: 6 })]);
    let sum = 0, area = 0, worst = 0;
    dist.forEach((d, i) => { sum += d * skin.areas[i]; area += skin.areas[i]; worst = Math.max(worst, d); });
    const bears = run.frames[(run.count - 1) * run.moving * 7 + 1];
    return { key, title, color, proxy, skin, dist, run, mean: sum / area, worst, area, volume: proxy.hulls.reduce((n, h) => n + massOf(h).volume, 0), corners: proxy.hulls.reduce((n, h) => n + h.verts.length, 0), tris: proxy.hulls.reduce((n, h) => n + h.faces.reduce((m, f) => m + f.loop.length - 2, 0), 0), low: bears };
  }));
  return { cart, kinds, list };
});

function skinOf(shape) {
  const g = new THREE.BufferGeometry(), col = new Float32Array(shape.skin.points.length);
  shape.dist.forEach((d, i) => { const c = new THREE.Color().setRGB(...heat(d), THREE.SRGBColorSpace); for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], i * 9 + k * 3); });
  g.setAttribute("position", new THREE.BufferAttribute(shape.skin.points, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: shape.key === "boxes" ? 0.24 : 0.4, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
}
function buildTile(booth, data, shape, size = 1024) {
  const set = makeSet(booth, { target: [0, 0.6, 0], reach: 0.78, rise: 0.74, span: 1.25, floor: "concrete", size, sky: 0xc3c6c8, power: 2.3, from: [-1, 2.2, 1.3] }), cart = data.cart.group.clone(true);
  set.table.add(cart);
  const items = DROPS.map(([name]) => { const o = copyOf(data.kinds[name]); set.table.add(o); return o; });
  // The skin, one color per small triangle. Thumbnails have none: nothing is measured for them.
  const warm = shape.skin ? skinOf(shape) : new THREE.Group();
  const plain = shell(shape.proxy.hulls.flatMap(facesOf), shape.color, { width: 0.0045, opacity: 0.14 }), fill = plain.children[0];
  set.table.add(warm, plain);
  return {
    set, items,
    mode(m) { warm.visible = m === "distance"; fill.visible = m === "plain"; plain.visible = m !== "off"; plain.children.forEach((c, i) => { if (i) c.material.color.set(m === "distance" ? 0x16181c : shape.color); }); },
    frame(f) { items.forEach((o, i) => { o.visible = DROPS[i][3] <= f / 30 + 1e-6; }); pose(items, shape.run, f); },
    free() { set.free(cart, ...items); },
  };
}

const LOOK = { yaw: 0.72, pitch: 0.58 };
async function body(root, { state }) {
  const data = await prepare(), booth = makeBooth(), look = { ...LOOK }, built = data.list.map((s) => buildTile(booth, data, s)), real = countMesh(data.cart.group);
  const cm = (v) => `${num(v * 100, 1)} cm`;
  const list = data.list.map((s) => tile(s.title,
    el("span", {}, el("strong", { textContent: `${s.proxy.hulls.length} shape${s.proxy.hulls.length > 1 ? "s" : ""}` }), `, ${num(s.corners)} corners, ${num(s.tris)} triangles`),
    el("span", {}, "Its skin is ", el("strong", { textContent: cm(s.mean) }), ` from the cart on average, ${cm(s.worst)} at worst`),
    `Space it claims: ${num(s.volume * 1000)} liters${s.key === "boxes" ? ", overlaps counted twice" : ""}`,
    el("span", {}, "The parcel came to rest ", el("strong", { textContent: `${num(s.low * 100)} cm` }), " up")));
  const grid = tilesOf(list, { columns: 3, height: "clamp(270px,60vh,690px)", phoneHeight: "260px" });
  const bar = el("span", { style: `display:inline-block;width:150px;height:12px;border-radius:4px;vertical-align:-1px;margin:0 6px;background:linear-gradient(90deg,${[0, 1, 2, 3].map((i) => `rgb(${heat((i / 3) * FAR).map((v) => Math.round(v * 255)).join()})`).join()})` });
  const legend = el("div", { className: "b12-legend" }, el("span", {}, "Distance to the cart: 0", bar, `${FAR * 100} cm or more`), el("span", { textContent: `The cart itself: ${num(real.tris)} triangles. Distances are taken at ${num(data.list.reduce((n, s) => n + s.dist.length, 0))} places, one every 4 cm or less.` }));
  root.append(el("style", { textContent: STYLE }), el("div", { className: "b12" }, grid, legend));
  const end = Math.max(...data.list.map((s) => s.run.count - 1));
  let frame = end;
  const draw = () => built.forEach((b) => { b.frame(frame); b.mode(state.skin); });
  const tiles = makeTiles(grid, list.map((t, i) => ({ canvas: t.canvas, draw: (c) => built[i].set.draw(c, look) })), { turn: turner(look) });
  const clock = makeClock((t) => { frame = Math.min(end, t * 30); draw(); tiles.schedule(); return frame < end; });
  draw();
  return {
    update(s, key) { if (key === "drop" && !calm()) clock.play(); else { draw(); tiles.schedule(); } },
    dispose() { clock.stop(); tiles.dispose(); for (const b of built) b.free(); releaseKinds(); release(data.cart.group); booth.free(); },
  };
}

const lesson = {
  id: "collision-proxies",
  title: "Collision proxies",
  intro: "One shopping cart with three collision shapes laid over it, each colored by how far it is from the real mesh. The same three things are dropped in, and only the shape stops them.",
  look: "Drop the items and watch where they land. What does each shape do to the basket's opening? Turn the shapes off and judge each tile by eye alone: which would a player notice? Then compare the counts and the distances. Where are the boxes still wrong, and would that matter in play? The cart was dumped on its back and has lost a wheel: here it is stood up again. The boxes were fitted to the wires by rules written for this model, and the thin diagonal struts have none.",
  controls: [
    { key: "drop", label: "Drop the items", type: "action" },
    { key: "skin", label: "Collision shape", type: "choice", value: "distance", options: [["distance", "Colored by distance"], ["plain", "Plain"], ["off", "Off"]] },
  ],
  body,
};

const picture = once(async () => {
  const cart = await loadCart(), data = { cart, kinds: await loadKinds(DROPS.map(([k]) => k)) }, booth = makeBooth(), c = el("canvas", { width: 640, height: 400 });
  SHAPES.slice(1).forEach(([key, title, color], i) => { const b = buildTile(booth, data, { key, title, color, proxy: cart.proxies[key], run: asRun(CART[key]) }, 512); b.frame(1e6); b.mode("plain"); b.set.draw(c, LOOK, 320, 400, i * 320, 0); b.free(); });
  releaseKinds(); release(cart.group);
  booth.free();
  return c.toDataURL("image/png");
});
export async function mount(stage) { mountCard(stage, await picture(), lesson); }

// What the thumbnail's stored poses come from.
export async function stored() { return (await prepare()).list; }
