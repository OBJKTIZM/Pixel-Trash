/* Golden-set regression: six items from one generator, rendered before and after a change to the generator, and compared pixel by pixel. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, sun } from "./lib/pilotb-booth.js";
import { PRESETS, buildCan, buildGeometry, canParams } from "./lib/pilota-can.js";
import { STYLE, canvasOf, chip, key, num, oncePerFrame, readable, setSliders } from "./lib/b14-kit.js";

const W = 320, H = 256;    // pixels in each render
const ITEMS = [
  { name: "Drinks can", p: { ...PRESETS.drink, hue: 8, brand: "ZINDARO", seed: 3 }, yaw: 0.35 },
  { name: "Slim can", p: { ...PRESETS.drink, diameter: 53, height: 135, hue: 196, brand: "PELLOVA", seed: 5 }, yaw: 0.35 },
  { name: "Bean tin", p: { ...PRESETS.food, open: false, torn: 0, hue: 150, brand: "PELLOWAY", seed: 4 }, yaw: 0.5 },
  { name: "Opened tin", p: { ...PRESETS.food, hue: 24, seed: 9 }, yaw: 0.9 },
  { name: "Fish tin", p: { ...PRESETS.fish, tab: "ring" }, yaw: 0.45 },
  { name: "Dented can", p: { ...PRESETS.drink, hue: 262, brand: "OKTAVIN", seed: 12, dents: 3, crush: 0.22, sides: 18 }, yaw: 0.6 },
];
const CONTROLS = [
  { key: "rim", label: "Rim height", type: "range", min: -1, max: 2, step: 0.1, value: 0, format: (v) => `${v > 0 ? "+" : ""}${v.toFixed(1)} mm` },
  { key: "rib", label: "Rib depth", type: "range", min: -2, max: 2, step: 0.1, value: 0.8, format: (v) => `${v > 0 ? "+" : ""}${v.toFixed(1)} mm` },
  { key: "neck", label: "Neck taper", type: "range", min: -3, max: 4, step: 0.5, value: 0, format: (v) => `${v > 0 ? "+" : ""}${v.toFixed(1)} mm` },
  { key: "sides", label: "Sides", type: "range", min: -8, max: 8, step: 1, value: 0, format: (v) => `${v > 0 ? "+" : ""}${v}` },
  { key: "seed", label: "Dents from a new seed", type: "toggle", value: false },
];
const NONE = { rim: 0, rib: 0, neck: 0, sides: 0, seed: false };
// The generator change: the same edit to the parameters of every item, where it has that feature.
function changed(p, s) {
  const q = canParams(p);
  q.rimHigh = Math.max(0.6, q.rimHigh + s.rim);
  if (q.ribs) q.ribDepth = Math.max(0, q.ribDepth + s.rib);
  if (q.neckHigh) q.neckIn = Math.max(0, q.neckIn + s.neck);
  q.sides = Math.max(6, q.sides + s.sides);
  if (s.seed && (q.dents || q.crush)) q.seed += 1;
  return q;
}
const label = (s) => [s.rim && `rim ${CONTROLS[0].format(s.rim)}`, s.rib && `ribs ${CONTROLS[1].format(s.rib)}`, s.neck && `neck ${CONTROLS[2].format(s.neck)}`, s.sides && `sides ${CONTROLS[3].format(s.sides)}`, s.seed && "new dent seed"].filter(Boolean).join(", ") || "no change";

// One fixed scene per item. The camera and lights never move, so only the generator can change a pixel.
function makeStudio(booth) {
  const sets = ITEMS.map((it) => {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.01, 5), built = buildCan(it.p), material = built.children[0]?.material ?? built.material, mesh = new THREE.Mesh(buildGeometry(it.p), material);
    built.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    mesh.castShadow = mesh.receiveShadow = true; mesh.rotation.y = it.yaw;
    scene.add(mesh);
    scene.environment = booth.env; scene.environmentIntensity = 0.85;
    const size = new THREE.Box3().setFromObject(mesh, true).getSize(new THREE.Vector3()), rise = size.y / 2, reach = Math.hypot(size.x, size.z) / 2.3, pitch = 0.4;
    const light = sun(scene, { intensity: 1.7, span: Math.max(rise, reach) * 1.6, position: [-0.2, 0.36, 0.28] });
    light.shadow.normalBias = 0.0012;
    const half = Math.tan((camera.fov * Math.PI) / 360), tall = rise * Math.cos(pitch) + reach * Math.sin(pitch), d = Math.max(tall, (reach * H) / W) * 1.08 / half + reach * 0.4;
    camera.position.set(0, rise + Math.sin(pitch) * d, Math.cos(pitch) * d); camera.near = d / 20; camera.far = d * 4; camera.lookAt(0, rise, 0); camera.updateProjectionMatrix();
    return { scene, camera, mesh, material, light };
  });
  const work = canvasOf(W, H);
  return {
    render(i, s) {
      const t = sets[i], g = buildGeometry(changed(ITEMS[i].p, s));
      t.mesh.geometry.dispose();
      t.mesh.geometry = g;
      booth.shoot(t.scene, t.camera, work);
      return { data: readable(work).getImageData(0, 0, W, H), tris: g.index.count / 3 };
    },
    free() { for (const t of sets) { t.mesh.geometry.dispose(); for (const v of Object.values(t.material)) if (v?.isTexture) v.dispose(); t.material.dispose(); t.light.dispose(); } },
  };
}
/* Share of the item's pixels, in either picture, where any channel differs by more than `tolerance`.
   Writes a picture: the new render faded to gray, with changed pixels in color, stronger where they differ more. */
function diff(a, b, tolerance, out) {
  const p = a.data, q = b.data, o = out?.data;
  let any = 0, n = 0, worst = 0;
  for (let i = 0; i < p.length; i += 4) {
    const on = p[i + 3] > 8 || q[i + 3] > 8, d = on ? Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]), Math.abs(p[i + 3] - q[i + 3])) : 0;
    if (on) any++;
    if (d > worst) worst = d;
    const hit = d > tolerance;
    if (hit) n++;
    if (!o) continue;
    if (hit) { const t = Math.min(1, 0.35 + d / 140); o[i] = 225 + 30 * t; o[i + 1] = 70 * (1 - t); o[i + 2] = 120 * (1 - t) + 60; o[i + 3] = 255; }
    else if (on) { const g = 205 - (205 - (q[i] * 0.3 + q[i + 1] * 0.59 + q[i + 2] * 0.11)) * 0.4; o[i] = o[i + 1] = o[i + 2] = g; o[i + 3] = Math.max(p[i + 3], q[i + 3]); }
    else o[i + 3] = 0;
  }
  return { share: any ? n / any : 0, n, worst };
}

async function body(root, { state }) {
  const booth = makeBooth(), studio = makeStudio(booth);
  let golden = ITEMS.map((_, i) => studio.render(i, NONE)), from = { ...NONE }, dead = false;
  // The noise floor: the same settings rendered again
  const floor = ITEMS.reduce((s, _, i) => s + diff(golden[i].data, studio.render(i, NONE).data, 0).n, 0);
  root.append(el("style", { textContent: STYLE + `
.gr{display:grid;grid-template-columns:repeat(${ITEMS.length},minmax(0,1fr));gap:8px}
.gr .three{display:grid;gap:2px}
.gr canvas{width:100%;aspect-ratio:${W}/${H};height:auto;background:var(--g1)}
.gr .tile{border:2px solid transparent}
.gr .tile.bad{border-color:light-dark(#c2452d,#e07a63)}
.gr .tag{position:absolute;left:6px;font-size:12px;color:var(--mute);background:var(--bg);border-radius:4px;padding:0 7px;line-height:1.5}
.gr .cell{position:relative}
.gr .cell .tag{top:6px}
@media(max-width:820px){.gr{grid-template-columns:minmax(0,1fr)}.gr .three{grid-template-columns:repeat(3,minmax(0,1fr))}}` }));
  const T = ITEMS.map((it) => {
    const c = [canvasOf(W, H), canvasOf(W, H), canvasOf(W, H)], cap = el("div", { className: "cap" });
    return { c, cap, box: el("div", { className: "tile" }, cap, el("div", { className: "three" }, ...c.map((q, k) => el("div", { className: "cell" }, q, el("span", { className: "tag", textContent: ["Before", "After", "Difference"][k] }))))) };
  });
  const total = el("p", { className: "note", role: "status" }), about = el("p", { className: "note" });
  about.append(`Each render is ${W} × ${H} pixels with a fixed camera and light. The same settings rendered twice differ in `, el("strong", { textContent: `${num(floor)} pixels` }), ". Every number is read from the pictures above. The pictures were made in this browser, so nothing here tests another graphics card. ", key("#f0327a", "changed"));
  root.append(el("div", { className: "b14" }, total, el("div", { className: "gr" }, ...T.map((t) => t.box)), about));
  let latest = golden;
  function refresh() {
    if (dead) return;
    let failed = 0;
    latest = ITEMS.map((it, i) => {
      const next = studio.render(i, state), x = T[i].c[2].getContext("2d"), out = x.createImageData(W, H), d = diff(golden[i].data, next.data, state.tolerance, out), ok = d.share * 100 <= state.limit;
      if (!ok) failed++;
      T[i].c[0].getContext("2d").putImageData(golden[i].data, 0, 0);
      T[i].c[1].getContext("2d").putImageData(next.data, 0, 0);
      x.putImageData(out, 0, 0);
      T[i].box.classList.toggle("bad", !ok);
      const p = d.share * 100;
      T[i].cap.replaceChildren(el("b", { textContent: it.name }), el("div", {}, chip(ok), " ", el("strong", { textContent: `${p > 0 && p < 0.1 ? p.toFixed(2) : p.toFixed(1)}%` }), " changed"), el("div", { textContent: `Largest step ${d.worst} of 255` }), el("div", { textContent: next.tris === golden[i].tris ? `${num(next.tris)} triangles` : `${num(golden[i].tris)} to ${num(next.tris)} triangles` }));
      return next;
    });
    total.replaceChildren(chip(!failed, "Pass", `${failed} of ${ITEMS.length} fail`), ` Before: ${label(from)}. After: ${label(state)}. An item fails when more than ${state.limit}% of its pixels change by more than ${state.tolerance} of 255 in any channel.`);
  }
  const queue = oncePerFrame(refresh);
  refresh();
  return {
    update(_, k) {
      if (k === "accept") { golden = latest; from = { rim: state.rim, rib: state.rib, neck: state.neck, sides: state.sides, seed: state.seed }; }
      if (k === "undo") {
        setSliders(root, lesson.controls, state, { rim: from.rim, rib: from.rib, neck: from.neck, sides: from.sides });
        if (state.seed !== from.seed) [...root.closest("dialog,.app").querySelectorAll(".pt-knobs button")].find((b) => b.textContent === CONTROLS[4].label)?.click();
      }
      queue();
    },
    dispose() { dead = true; queue.stop(); studio.free(); booth.free(); },
  };
}

const lesson = {
  id: "golden-set-regression",
  title: "Golden-set regression",
  intro: "Six items made by one can generator. Change the generator, and every item is rendered again and compared with its stored picture, pixel by pixel.",
  look: "Make a change meant for one item. Which others moved? Find a change you can see that still passes, and one that fails but looks fine. What should the limits be, and who decides when a failing picture becomes the new golden one?",
  controls: [
    ...CONTROLS,
    { key: "tolerance", label: "Ignore differences up to", type: "range", min: 0, max: 64, step: 2, value: 16, format: (v) => `${v} of 255` },
    { key: "limit", label: "Fail above", type: "range", min: 0, max: 10, step: 0.5, value: 2, format: (v) => `${v}% changed` },
    { key: "accept", label: "Accept as the new golden set", type: "action" },
    { key: "undo", label: "Undo the change", type: "action" },
  ],
  body,
};

function picture() {
  const booth = makeBooth(), studio = makeStudio(booth), out = canvasOf(640, 400), x = out.getContext("2d"), c = canvasOf(W, H), p = c.getContext("2d");
  x.fillStyle = "#f0f0ec"; x.fillRect(0, 0, 640, 400);
  [2, 3].forEach((i, row) => {
    const a = studio.render(i, NONE), b = studio.render(i, { ...NONE, rib: 1.6, rim: 1.2 }), d = p.createImageData(W, H);
    diff(a.data, b.data, 16, d);
    [a.data, b.data, d].forEach((im, k) => { p.putImageData(im, 0, 0); x.drawImage(c, k * 212, 14 + row * 190, 214, 171); });
  });
  studio.free(); booth.free();
  return out.toDataURL();
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, still, lesson);
}
