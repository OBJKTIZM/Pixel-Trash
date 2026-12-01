/* Golden-set regression: six items from one generator, rendered before and after a change to the generator, and compared pixel by pixel. */
import * as THREE from "three";
import { el, makeBooth, sun } from "../../app/booth.js";
import { PRESETS, buildCan, buildGeometry, canParams } from "../../examples/lib/pilota-can.js";
import { canvasOf, num, readable } from "../../examples/lib/b14-kit.js";

const W = 320, H = 256;    // pixels in each render
const ITEMS = [
  { name: "Drinks can", p: { ...PRESETS.drink, hue: 8, brand: "ZINDARO", seed: 3 }, yaw: 0.35 },
  { name: "Slim can", p: { ...PRESETS.drink, diameter: 53, height: 135, hue: 196, brand: "PELLOVA", seed: 5 }, yaw: 0.35 },
  { name: "Bean tin", p: { ...PRESETS.food, open: false, torn: 0, hue: 150, brand: "PELLOWAY", seed: 4 }, yaw: 0.5 },
  { name: "Opened tin", p: { ...PRESETS.food, hue: 24, seed: 9 }, yaw: 0.9 },
  { name: "Fish tin", p: { ...PRESETS.fish, tab: "ring" }, yaw: 0.45 },
  { name: "Dented can", p: { ...PRESETS.drink, hue: 262, brand: "OKTAVIN", seed: 12, dents: 3, crush: 0.22, sides: 18 }, yaw: 0.6 },
];
const signed = (digits, unit) => (v) => `${v > 0 ? "+" : ""}${v.toFixed(digits)}${unit}`;
const CONTROLS = [
  { key: "rim", label: "Rim height", type: "slider", min: -1, max: 2, step: 0.1, value: 0, format: signed(1, " mm") },
  { key: "rib", label: "Rib depth", type: "slider", min: -2, max: 2, step: 0.1, value: 0.8, format: signed(1, " mm") },
  { key: "neck", label: "Neck taper", type: "slider", min: -3, max: 4, step: 0.5, value: 0, format: signed(1, " mm") },
  { key: "sides", label: "Sides", type: "slider", min: -8, max: 8, step: 1, value: 0, format: signed(0, "") },
  { key: "seed", label: "Dents from a new seed", type: "switch", value: false },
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

// Shows one of the pictures, its own pixels and nothing else, as large as the item allows. `box` is the item's part of the picture.
function makeScreen(booth) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1), sheet = new THREE.Mesh(new THREE.PlaneGeometry(W, H).translate(W / 2, H / 2, 0), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false }));
  scene.add(sheet);
  return (canvas, map, box) => {
    const shape = canvas.width / canvas.height, tall = Math.max(box.h, box.w / shape), x = box.x + box.w / 2, y = H - box.y - box.h / 2;
    Object.assign(camera, { left: x - (tall * shape) / 2, right: x + (tall * shape) / 2, top: y + tall / 2, bottom: y - tall / 2 });
    camera.updateProjectionMatrix();
    if (!sheet.material.map !== !map) sheet.material.needsUpdate = true;
    sheet.material.map = map;
    booth.shoot(scene, camera, canvas);
  };
}
function boxOf({ data }) {
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let i = 0; i < W * H; i++) if (data[i * 4 + 3] > 8) { const x = i % W, y = Math.floor(i / W); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x: x0 - 12, y: y0 - 12, w: x1 - x0 + 25, h: y1 - y0 + 25 };
}
const picture = () => { const t = new THREE.CanvasTexture(canvasOf(W, H)); t.colorSpace = THREE.SRGBColorSpace; return t; };
const write = (t, data) => { t.image.getContext("2d").putImageData(data, 0, 0); t.needsUpdate = true; };

export default {
  title: "Golden-set regression",
  intro: "Six items made by one can generator. Change the generator, and every item is rendered again and compared with its stored picture, pixel by pixel.",
  about: "A change to a generator can alter items it wasn't meant for. Storing a picture of each item and comparing after every change shows which ones moved, pixel by pixel. The limit is a judgment: too tight and harmless changes fail, too loose and real ones pass.",
  notes: `Each picture is ${W} × ${H} pixels, with a fixed camera and light. Every number is read from them. They were made in this browser, so nothing here tests another graphics card.`,
  tools: [
    ...CONTROLS,
    { key: "tolerance", label: "Ignore up to", type: "slider", min: 0, max: 64, step: 2, value: 16, format: String },
    { key: "limit", label: "Fail above", type: "slider", min: 0, max: 10, step: 0.5, value: 2, format: (v) => `${v}%` },
    { key: "accept", label: "Accept as the new golden set", type: "action" },
    { key: "undo", label: "Undo the change", type: "action" },
  ],
  start(state, kit) {
    const booth = makeBooth(), studio = makeStudio(booth), screen = makeScreen(booth), out = new ImageData(W, H);
    let golden = ITEMS.map((_, i) => studio.render(i, NONE)), from = { ...NONE }, stale = true;
    // The noise floor: the same settings rendered again
    const floor = ITEMS.reduce((s, _, i) => s + diff(golden[i].data, studio.render(i, NONE).data, 0).n, 0);
    const T = ITEMS.map((_, i) => ({ box: boxOf(golden[i].data), maps: [picture(), picture(), picture()] }));
    let latest = golden;
    // Renders and compares everything once after a change, however often it is asked.
    const fresh = (i = 0) => {
      if (stale) {
        stale = false;
        latest = ITEMS.map((_, i) => {
          const next = studio.render(i, state), t = T[i];
          t.diff = diff(golden[i].data, next.data, state.tolerance, out);
          t.ok = t.diff.share * 100 <= state.limit;
          t.tris = [golden[i].tris, next.tris];
          [golden[i].data, next.data, out].forEach((d, k) => write(t.maps[k], d));
          return next;
        });
      }
      return T[i];
    };
    const failed = () => { fresh(); return T.filter((t) => !t.ok).length; };
    const percent = (p) => `${p > 0 && p < 0.1 ? p.toFixed(2) : p.toFixed(1)}%`;
    const word = (ok, yes, no) => el("span", { className: `state ${ok ? "ok" : "no"}`, textContent: ok ? yes : no });
    const row = (title, k, more = {}) => ({ title, windows: ITEMS.map((it, i) => ({ label: it.name + [", before", ", after", ""][k], grow: it.name === "Fish tin" ? 1.7 : 1, aspect: it.name === "Fish tin" ? 1.5 : 0.9, draw: (c) => screen(c, fresh(i).maps[k], T[i].box), ...(more.lines && { lines: () => more.lines(fresh(i)), on: () => !fresh(i).ok }) })) });
    return {
      groups: [
        row(() => `Before: ${label(from)}`, 0),
        row(() => `After: ${label(state)}`, 1),
        row(() => [el("span", { textContent: "Difference, with changed pixels in pink" }), word(!failed(), "All pass", `${failed()} of ${ITEMS.length} fail`)], 2, {
          lines: (t) => [el("span", {}, el("strong", { className: `state ${t.ok ? "ok" : "no"}`, textContent: t.ok ? "Pass" : "Fail" }), " ", el("strong", { textContent: percent(t.diff.share * 100) }), " changed"), t.tris[0] === t.tris[1] ? `${num(t.tris[1])} triangles` : `${num(t.tris[0])} to ${num(t.tris[1])} triangles`],
        }),
      ],
      numbers: () => [["Fails when", `over ${state.limit}% of its pixels`], ["change by", `over ${state.tolerance} of 255`], ["Largest change", `${Math.max(...T.map((t, i) => fresh(i).diff.worst))} of 255`], ["Same settings, twice", `${num(floor)} pixels differ`]],
      table: () => ({ head: ["", ...ITEMS.map((it) => it.name)], rows: [
        ["Result", ...T.map((t, i) => (fresh(i).ok ? "Pass" : { mark: "Fail" }))],
        ["Changed", ...T.map((t) => percent(t.diff.share * 100))],
        ["Largest step", ...T.map((t) => `${t.diff.worst} of 255`)],
        ["Triangles", ...T.map((t) => (t.tris[0] === t.tris[1] ? num(t.tris[1]) : `${num(t.tris[0])} to ${num(t.tris[1])}`))],
      ] }),
      update(key) {
        if (key === "accept") { fresh(); golden = latest; from = Object.fromEntries(CONTROLS.map(({ key: k }) => [k, state[k]])); }
        if (key === "undo") kit.set({ ...from });
        stale = true;
      },
    };
  },
};
