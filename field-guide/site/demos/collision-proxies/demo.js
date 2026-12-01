/* Collision proxies: a shopping cart with three collision shapes over it, how far each is from the real mesh, and a drop test. */
import * as THREE from "three";
import { el, makeBooth } from "../../app/booth.js";
import { countMesh } from "../../app/engine.js";
import { say } from "../../examples/lib/b06-kit.js";
import { loadCart, tessellate } from "../../examples/lib/b12-cart.js";
import { massOf } from "../../examples/lib/b12-hull.js";
import { bodyOf, copyOf, loadKinds } from "../../examples/lib/b12-items.js";
import { PALETTE, calm, facesOf, makeClock, makeSet, num, once, pose, shell, work } from "../../examples/lib/b12-kit.js";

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
  const set = makeSet(booth, { target: [0, 0.6, 0], reach: 0.7, rise: 0.72, span: 1.25, floor: "concrete", size, sky: 0xc3c6c8, power: 2.3, from: [-1, 2.2, 1.3] }), cart = data.cart.group.clone(true);
  set.table.add(cart);
  const items = DROPS.map(([name]) => { const o = copyOf(data.kinds[name]); set.table.add(o); return o; });
  // The skin, one color per small triangle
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

// The color scale, drawn in a window's top corner. Left out when the window is small.
function scale(c) {
  const k = Math.min(2, devicePixelRatio || 1), w = c.width / k, h = c.height / k;
  if (w < 150 || h < 200) return;
  const x = c.getContext("2d"), long = Math.min(220, w - 32), at = 16, y = 34, g = x.createLinearGradient(at, 0, at + long, 0);
  for (let i = 0; i < 4; i++) g.addColorStop(i / 3, `rgb(${heat((i / 3) * FAR).map((v) => Math.round(v * 255)).join()})`);
  x.save();
  x.scale(k, k);
  x.fillStyle = g; x.beginPath(); x.roundRect(at, y - 6, long, 10, 4); x.fill();
  say(x, "0", at, y - 16, { size: 12, weight: 400, align: "left", halo: "rgba(0,0,0,.6)" });
  say(x, `${FAR * 100} cm or more`, at + long, y - 16, { size: 12, weight: 400, align: "right", halo: "rgba(0,0,0,.6)" });
  x.restore();
}

const cm = (v) => `${num(v * 100, 1)} cm`, strong = (t) => el("strong", { textContent: t });

export default {
  title: "Collision proxies",
  intro: "One shopping cart with three collision shapes laid over it, each colored by how far it is from the real mesh. The same three things are dropped in, and only the shape stops them.",
  about: "Physics uses a simpler shape than the one that is drawn, because testing every triangle is slow. One simple shape around the whole model is cheap but can close an opening, such as the top of a basket. Several shapes fitted to the parts keep it open, and the colors show how far they still are from the mesh.",
  notes: "The cart was dumped on its back and has lost a wheel: here it is stood up again. The boxes were fitted to the wires by rules written for this model, and the thin diagonal struts have none. Distances are taken across each shape's skin, one every 4 cm or less. Where boxes overlap, the space they claim counts twice.",
  tools: [
    { key: "drop", label: "Drop the items", type: "action" },
    { key: "skin", label: "Collision shape", type: "choice", value: "distance", options: [["distance", "Colored by distance"], ["plain", "Plain"], ["off", "Off"]] },
  ],
  async start(state, kit) {
    const data = await prepare(), booth = makeBooth(), built = data.list.map((s) => buildTile(booth, data, s)), real = countMesh(data.cart.group);
    const end = Math.max(...data.list.map((s) => s.run.count - 1));
    let frame = end;
    const apply = () => built.forEach((b) => { b.frame(frame); b.mode(state.skin); });
    const clock = makeClock((t) => { frame = Math.min(end, t * 30); apply(); kit.draw(); return frame < end; });
    const rest = () => { clock.stop(); frame = end; apply(); kit.draw(); };
    document.addEventListener("visibilitychange", () => { if (document.hidden && clock.on) rest(); });
    apply();
    return {
      look: { yaw: 0.72, pitch: 0.58 }, lo: 0.03, hi: 1.4,
      windows: data.list.map((s, i) => ({
        label: s.title, aspect: 0.62,
        draw: (c, look) => { built[i].set.draw(c, look); if (state.skin === "distance") scale(c); },
        lines: [
          el("span", {}, strong(`${s.proxy.hulls.length} shape${s.proxy.hulls.length > 1 ? "s" : ""}`), `, ${num(s.corners)} corners, ${num(s.tris)} triangles`),
          el("span", {}, strong(cm(s.mean)), ` from the cart on average, ${cm(s.worst)} at worst`),
          el("span", {}, "The parcel came to rest ", strong(`${num(s.low * 100)} cm`), " up"),
        ],
      })),
      numbers: () => [["The cart itself", `${num(real.tris)} triangles`], ...data.list.map((s) => [`Space in ${s.title.toLowerCase()}`, `${num(s.volume * 1000)} liters`]), ["Distances taken", num(data.list.reduce((n, s) => n + s.dist.length, 0))]],
      table: () => ({ head: ["", ...data.list.map((s) => s.title)], rows: [
        ["Shapes", ...data.list.map((s) => s.proxy.hulls.length)], ["Corners", ...data.list.map((s) => num(s.corners))], ["Triangles", ...data.list.map((s) => num(s.tris))],
        ["Distance, average", ...data.list.map((s) => cm(s.mean))], ["Distance, worst", ...data.list.map((s) => cm(s.worst))],
        ["Space it claims", ...data.list.map((s) => `${num(s.volume * 1000)} liters`)], ["Parcel's height at rest", ...data.list.map((s) => `${num(s.low * 100)} cm`)],
      ] }),
      update(key) { if (key === "drop" && !calm()) clock.play(); else if (key === "drop") rest(); else apply(); },
    };
  },
};
