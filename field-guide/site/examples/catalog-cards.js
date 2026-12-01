/* Catalog cards: one item as a collector card and as a catalog sheet. Numbers are read from the model file, words are samples. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { contactPatch, disposeScene, makeBooth, sun } from "./lib/pilotb-booth.js";
import { frameBox } from "./lib/b15-kit.js";
import { loadUpright, modelOf } from "./lib/b15-models.js";
import { STYLE, V, calm, canvasOf, cm, el, measure, num, onPhone, oncePerFrame, sample } from "./lib/b17-kit.js";

// Sample words. Nothing here was found, dated or priced.
const WORDS = {
  paint: { no: "033", name: "Harbour Blues", kind: "Paint tin", era: "2000s", found: "Storage unit 118, door left up", rarity: 2, flavor: "Enough left for one more bad idea.", stuff: "Tinplate, dried paint, steel wire", color: "#2a5f9e", yaw: 0.2 },
  bear: { no: "027", name: "Left Behind", kind: "Teddy bear", era: "1990s", found: "Roadside, mile 41", rarity: 4, flavor: "He watched the car get smaller. He is still watching.", stuff: "Plush, stuffing, glass eyes", color: "#5d7c3a", yaw: 0 },
  jar: { no: "008", name: "Mostly Empty", kind: "Jam jar", era: "2000s", found: "Picnic table, north lot", rarity: 1, flavor: "There is a spoonful left, and nobody brave enough.", stuff: "Glass, paper, painted steel", color: "#a8233c", yaw: 0 },
};
const RARITY = ["Common", "Uncommon", "Rare", "Very rare", "One of a kind"];

async function load(id) {
  const m = modelOf(id), object = await loadUpright(id), facts = measure(object), size = new Set(), names = new Set();
  object.traverse((o) => { for (const t of [o.material].flat()) if (t) { if (t.name) names.add(t.name); for (const v of Object.values(t)) if (v?.isTexture && v.image) size.add(Math.max(v.image.width, v.image.height)); } });
  let bytes = 0;
  try { bytes = (await (await fetch(m.url)).arrayBuffer()).byteLength; } catch { /* shown as unknown */ }
  return { id, file: m.file, object, facts, texture: size.size ? Math.max(...size) : 0, names: [...names], bytes };
}

/* One studio. dark: the collector card's set. Otherwise white paper. */
function makeStudio(booth, item, dark, color) {
  const scene = new THREE.Scene(), table = new THREE.Group(), camera = new THREE.PerspectiveCamera(20, 1, 0.01, 50), copy = item.object.clone(true), { facts: f } = item, span = Math.hypot(f.x, f.y, f.z), reach = Math.hypot(f.x, f.z) / 2;
  table.add(copy); scene.add(table);
  scene.environment = booth.env;
  scene.environmentIntensity = dark ? 0.5 : 0.95;
  const light = sun(scene, { intensity: dark ? 2.8 : 1.9, span: span * 0.9, position: dark ? [-1.3 * span, 1.9 * span, 1.1 * span] : [-0.9 * span, 2.6 * span, 1.6 * span], mapSize: 1024 });
  light.shadow.camera.far = span * 8; light.shadow.camera.updateProjectionMatrix(); light.shadow.normalBias = span * 0.004;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(span * 30, 48).rotateX(-Math.PI / 2), dark ? new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.62), roughness: 0.85 }) : new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.receiveShadow = true; scene.add(floor);
  const patch = contactPatch(f.x * 1.3, f.z * 1.3, dark ? 0.7 : 0.4); patch.position.y = span * 0.002; table.add(patch);
  if (dark) {
    const bg = new THREE.Color(color).multiplyScalar(0.3);
    scene.background = bg; scene.fog = new THREE.Fog(bg, span * 4.2, span * 8.5);
    const rim = new THREE.DirectionalLight(0xffd8a8, 2.2); rim.position.set(2 * span, 1.2 * span, -2 * span); scene.add(rim);
  }
  const box = new THREE.Box3(V(-reach * 0.9, 0, -reach * 0.5), V(reach * 0.9, f.y, reach * 0.5));
  return {
    shoot(canvas, turn) {
      table.rotation.y = turn;
      frameBox(camera, box, { yaw: 0, pitch: dark ? 0.2 : 0.16, pad: dark ? 1.12 : 1.1, aspect: canvas.width / canvas.height });
      booth.renderer.setClearColor(0, 0);
      booth.shoot(scene, camera, canvas);
    },
    // Straight on, with no perspective
    elevation(canvas, turn, w, h) {
      const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h, 0, 0.01, span * 10);
      cam.position.set(0, 0, span * 4); cam.updateProjectionMatrix(); cam.aspect = canvas.width / canvas.height;
      const vis = [floor, patch].map((o) => { const v = o.visible; o.visible = false; return v; });
      table.rotation.y = turn; booth.renderer.setClearColor(0, 0);
      booth.shoot(scene, cam, canvas);
      [floor, patch].forEach((o, i) => { o.visible = vis[i]; });
    },
    free() { table.remove(copy); disposeScene(scene); },
  };
}

const KIND = `
.cc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start;justify-items:center}
.cc.one{grid-template-columns:minmax(0,1fr)}
.cc canvas{width:100%;display:block;cursor:grab;touch-action:pan-y}
.cc s{text-decoration:underline dotted 1.5px;text-underline-offset:3px;text-decoration-color:color-mix(in srgb,currentColor 55%,transparent)}
/* Collector card */
.cc-a{--c:#b4552d;width:min(100%,430px);background:#191613;color:#f6efe2;border-radius:20px;padding:14px;box-shadow:0 14px 34px rgb(0 0 0/.28)}
.cc-a .in{border:2px solid var(--c);border-radius:12px;overflow:hidden;background:#231e19}
.cc-a .top{position:static;display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:10px 14px;background:var(--c);border:0;color:#fff}
.cc-a h3{font:800 25px/1.05 "Archivo",system-ui,sans-serif;color:#fff;letter-spacing:-.01em}
.cc-a .no{font:600 14px "IBM Plex Sans",sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}
.cc-a canvas{aspect-ratio:1.13}
.cc-a .line{display:flex;justify-content:space-between;gap:10px;padding:9px 14px;font-size:14px;font-weight:600;border-block:1px solid #4a4037;background:#2c261f}
.cc-a .line span:last-child{display:flex;gap:4px;align-items:center;white-space:nowrap}
.cc-a .pip{width:11px;height:11px;transform:rotate(45deg);border:1.5px solid #f3c552;margin:0 2px}
.cc-a .line span:last-child s{margin-right:6px}
.cc-a .pip.on{background:#f3c552}
.cc-a .flavor{font:italic 400 18px/1.4 Georgia,"Times New Roman",serif;padding:14px 16px 4px;color:#fbf4e6}
.cc-a .where{font-size:14px;line-height:1.4;padding:2px 16px 14px;color:#cfc3b1}
.cc-a .nums{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid #4a4037}
.cc-a .nums div{padding:9px 6px 10px;text-align:center;border-left:1px solid #4a4037;min-width:0}
.cc-a .nums div:first-child{border-left:0}
.cc-a .nums b{display:block;font:600 16px/1.2 "IBM Plex Sans",sans-serif;font-variant-numeric:tabular-nums}
.cc-a .nums small{font-size:12px;color:#cfc3b1}
.cc-a .made{font-size:13px;color:#cfc3b1;padding:9px 16px 11px;border-top:1px solid #4a4037}
/* Catalog sheet */
.cc-b{width:100%;max-width:720px;background:#fdfcf8;color:#17191c;border:1px solid #cfcabd;border-radius:4px;padding:18px 20px 20px;box-shadow:0 10px 26px rgb(0 0 0/.16)}
.cc-b .head{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:end;border-bottom:3px solid #17191c;padding-bottom:8px}
.cc-b .head .no{font:800 34px/.9 "Archivo",system-ui,sans-serif;font-variant-numeric:tabular-nums}
.cc-b h3{font:800 22px/1.05 "Archivo",system-ui,sans-serif;color:#17191c}
.cc-b .head small{font-size:13px;color:#55575b}
.cc-b .main{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px 18px;padding-top:12px;align-items:start}
.cc-b .view canvas{aspect-ratio:1.02}
.cc-b dl{display:grid;grid-template-columns:auto minmax(0,1fr);margin:0;font-size:14px;line-height:1.35}
.cc-b dt,.cc-b dd{padding:6px 0;border-bottom:1px solid #dcd7ca;margin:0}
.cc-b dt{color:#55575b;padding-right:14px}
.cc-b dd{font-variant-numeric:tabular-nums;font-weight:500}
.cc-b .draw{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;border-top:1px solid #dcd7ca;padding-top:10px}
.cc-b .draw svg{width:100%;height:auto;display:block}
.cc-b .draw b{font-size:13px;font-weight:600}
.cc-b .flavor{grid-column:1/-1;font:italic 400 16px/1.45 Georgia,"Times New Roman",serif;color:#33353a;border-top:1px solid #dcd7ca;padding-top:9px}
.cc-b .bar5{display:inline-grid;grid-template-columns:repeat(5,11px);gap:3px;vertical-align:1px;margin-right:8px}
.cc-b .bar5 i{height:9px;background:#dcd7ca}.cc-b .bar5 i.on{background:#17191c}
.cc-key{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:14px;color:var(--mute)}
@media(max-width:900px){.cc{grid-template-columns:minmax(0,1fr)}}
@media(max-width:520px){.cc-b{padding:14px}.cc-b .main{grid-template-columns:minmax(0,1fr)}.cc-b .head{grid-template-columns:auto minmax(0,1fr)}.cc-b .head small:last-child{grid-column:1/-1}.cc-a{padding:10px}.cc-b .draw{grid-template-columns:minmax(0,1fr)}.cc-b .draw svg{max-width:270px;margin:0 auto}.cc-a .line{font-size:13px}}`;
const s = (text) => el("s", { textContent: text });       // sample words
const bytesOf = (n) => (n ? `${n < 1048576 ? `${num(n / 1024)} KB` : `${num(n / 1048576, 1)} MB`}` : "unknown");

function collector(item, w) {
  const canvas = canvasOf(10), f = item.facts, stat = (v, t) => el("div", {}, el("b", { textContent: v }), el("small", { textContent: t }));
  const pips = Array.from({ length: 5 }, (_, i) => el("i", { className: `pip${i < w.rarity ? " on" : ""}` }));
  return { canvas, card: el("article", { className: "cc-a", style: `--c:${w.color}` }, el("div", { className: "in" },
    el("div", { className: "top" }, el("h3", {}, s(w.name)), el("span", { className: "no" }, s(`No. ${w.no}`))), canvas,
    el("div", { className: "line" }, el("span", {}, `${w.kind}, `, s(w.era)), el("span", { title: `${w.rarity} of 5` }, s(RARITY[w.rarity - 1]), ...pips)),
    el("p", { className: "flavor" }, s(w.flavor)), el("p", { className: "where" }, "Found: ", s(w.found)),
    el("div", { className: "nums" }, stat(`${cm(f.y)} cm`, "tall"), stat(num(f.tris), "triangles"), stat(num(f.materials), f.materials === 1 ? "material" : "materials")),
    el("div", { className: "made" }, "Made of: ", s(w.stuff)))) };
}
function sheet(item, w, studio) {
  const canvas = canvasOf(10), f = item.facts, row = (a, ...b) => [el("dt", { textContent: a }), el("dd", {}, ...b)];
  const bar = el("span", { className: "bar5" }, ...Array.from({ length: 5 }, (_, i) => el("i", { className: i < w.rarity ? "on" : "" })));
  const draw = el("div", { className: "draw" });
  // Front and side at one scale, with measured sizes
  const big = Math.max(f.x, f.z) * 1.02, tall = f.y * 1.02, k = Math.min(230 / big, 200 / tall), W = 300, top = 8, H = top + tall * k + 34;
  for (const [name, turn] of [["Front", w.yaw], ["Side", w.yaw - Math.PI / 2]]) {
    const c = canvasOf(Math.round(big * k * 2), Math.round(tall * k * 2));
    studio.elevation(c, turn, big, tall);
    // What it really measures from this side, from the corners of the model as turned
    const b = extent(item.object, turn), m = Math.max(b.w * k, 4), x0 = W / 2 - big * k / 2, gx = W / 2 + b.mid * k, base = top + tall * k;
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${name}: ${cm(b.w)} by ${cm(f.y)} cm"><image href="${c.toDataURL()}" x="${x0}" y="${top}" width="${big * k}" height="${tall * k}"/>
      <path d="M${gx - m / 2} ${base + 9}h${m}M${gx - m / 2} ${base + 4}v10M${gx + m / 2} ${base + 4}v10" stroke="#17191c" fill="none"/><text x="${gx}" y="${base + 28}" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="15" font-weight="600" fill="#17191c">${cm(b.w)} cm</text>
      ${name === "Front" ? `<path d="M${Math.max(24, gx - m / 2 - 14)} ${base}V${base - f.y * k}m-5 0h10m-10 ${f.y * k}h10" stroke="#17191c" fill="none"/><text x="${Math.max(24, gx - m / 2 - 14) - 8}" y="${base - f.y * k / 2}" text-anchor="middle" transform="rotate(-90 ${Math.max(24, gx - m / 2 - 14) - 8} ${base - f.y * k / 2})" font-family="IBM Plex Sans, sans-serif" font-size="15" font-weight="600" fill="#17191c">${cm(f.y)} cm</text>` : ""}</svg>`;
    const fig = el("div", {}, el("b", { textContent: name }));
    fig.insertAdjacentHTML("beforeend", svg);
    draw.append(fig);
  }
  return { canvas, card: el("article", { className: "cc-b" },
    el("div", { className: "head" }, el("span", { className: "no" }, s(w.no)), el("h3", {}, w.kind), el("small", {}, s(w.name))),
    el("div", { className: "main" }, el("div", { className: "view" }, canvas),
      el("dl", {}, ...row("Era", s(w.era)), ...row("Found", s(w.found)), ...row("Rarity", bar, s(`${RARITY[w.rarity - 1]}, ${w.rarity} of 5`)), ...row("Made of", s(w.stuff)),
        ...row("Size", `${cm(extent(item.object, w.yaw).w)} × ${cm(f.y)} × ${cm(extent(item.object, w.yaw - Math.PI / 2).w)} cm`), ...row("Mesh", `${num(f.tris)} triangles, ${num(f.verts)} vertices`), ...row("Materials", `${num(f.materials)}${item.texture ? `, largest texture ${num(item.texture)} px` : ", no textures"}`), ...row("File", `${item.file.split("/").pop()}, ${bytesOf(item.bytes)}`)),
      draw, el("p", { className: "flavor" }, s(w.flavor)))) };
}
function extent(object, turn) {
  object.updateMatrixWorld(true);
  const v = V(), c = Math.cos(turn), n = Math.sin(turn); let lo = 9, hi = -9;
  object.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const x = v.x * c + v.z * n; if (x < lo) lo = x; if (x > hi) hi = x; } });
  return { w: hi - lo, mid: (hi + lo) / 2 };
}

async function body(root, { state }) {
  const booth = makeBooth(), items = new Map();
  let dead = false, views = [], angle = 0.35, frame = 0, last = 0, drag = null, seen = "";
  root.append(el("style", { textContent: STYLE + KIND }));
  const wrap = el("div", { className: "cc" });
  root.append(el("div", { className: "b17" }, el("div", { className: "cc-key" }, sample("Sample words"), el("span", {}, "Dotted underline: made up for this card. The numbers without it are read from the model file.")), wrap));

  const draw = () => {
    if (dead) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    for (const v of views) {
      const w = Math.round(v.canvas.clientWidth * dpr), h = Math.round(v.canvas.clientHeight * dpr);
      if (!w) continue;
      if (v.canvas.width !== w || v.canvas.height !== h) { v.canvas.width = w; v.canvas.height = h; }
      v.studio.shoot(v.canvas, angle);
    }
  };
  const queue = oncePerFrame(draw);
  function tick(t) {
    frame = 0;
    if (dead || !state.turn || calm()) return;
    if (t - last > 32) { if (!drag) angle += Math.min(0.06, (t - last) / 1000) * 0.45; last = t; draw(); }
    frame = requestAnimationFrame(tick);
  }
  const run = () => { if (!frame && state.turn && !calm()) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  async function show() {
    const id = state.item;
    if (!items.has(id)) items.set(id, load(id));
    const item = await items.get(id);
    if (dead || id !== state.item) return;
    const key = `${id}:${state.layout}`;
    if (key === seen) return;
    seen = key;
    for (const v of views) v.studio.free();
    views = [];
    const w = WORDS[id], list = [];
    wrap.classList.toggle("one", state.layout !== "both");
    if (state.layout !== "b") { const c = collector(item, w); views.push({ canvas: c.canvas, studio: makeStudio(booth, item, true, w.color) }); list.push(c.card); }
    if (state.layout !== "a") { const studio = makeStudio(booth, item, false), c = sheet(item, w, studio); views.push({ canvas: c.canvas, studio }); list.push(c.card); }
    for (const v of views) {
      v.canvas.tabIndex = 0; v.canvas.setAttribute("role", "img"); v.canvas.setAttribute("aria-label", `${w.kind}. Drag, or use the arrow keys, to turn it.`);
      v.canvas.addEventListener("pointerdown", (e) => { if (!e.button) { drag = e.clientX; v.canvas.setPointerCapture(e.pointerId); } });
      v.canvas.addEventListener("pointermove", (e) => { if (drag === null) return; angle += (e.clientX - drag) * 0.01; drag = e.clientX; queue(); });
      for (const t of ["pointerup", "pointercancel"]) v.canvas.addEventListener(t, () => { drag = null; });
      v.canvas.addEventListener("keydown", (e) => { const k = { ArrowLeft: -0.15, ArrowRight: 0.15 }[e.key]; if (k) { e.preventDefault(); angle += k; queue(); } });
    }
    wrap.replaceChildren(...list);
    angle = w.yaw - 0.55;
    queue(); run();
  }
  const watch = new ResizeObserver(queue);
  watch.observe(wrap);
  await show();
  return {
    update(_, key) { if (key === "turn") { run(); queue(); } else show(); },
    dispose() {
      dead = true; queue.stop(); cancelAnimationFrame(frame); watch.disconnect();
      for (const v of views) v.studio.free();
      for (const p of items.values()) p.then((i) => disposeScene(i.object)).catch(() => {});
      booth.free();
    },
  };
}

const lesson = {
  id: "catalog-cards",
  title: "Catalog cards",
  intro: "One item on two cards: a collector card that sells it and a catalog sheet that documents it. Both use the same record. The numbers are measured from the model file; the names, eras, places, rarity and flavor text are samples.",
  look: "Which card makes you want the item, and which would help you build it? Switch the item: does each layout still suit it? Which fields would you be able to fill in honestly for every item, and what would rarity be based on?",
  controls: [
    { key: "layout", label: "Layout", type: "choice", value: onPhone() ? "a" : "both", options: [["a", "Collector card"], ["b", "Catalog sheet"], ["both", "Both"]] },
    { key: "item", label: "Item", type: "choice", value: "bear", options: [["bear", "Teddy bear"], ["paint", "Paint tin"], ["jar", "Jam jar"]] },
    { key: "turn", label: "Turntable", type: "toggle", value: !calm() },
  ],
  body,
};

async function picture() {
  const booth = makeBooth(), item = await load("bear"), w = WORDS.bear, studio = makeStudio(booth, item, true, w.color), c = canvasOf(640, 400), p = canvasOf(330, 292), x = c.getContext("2d");
  await document.fonts?.load?.('800 30px "Archivo"').catch(() => {});
  x.fillStyle = "#e6e2d8"; x.fillRect(0, 0, 640, 400);
  studio.shoot(p, -0.25);
  x.fillStyle = "#191613"; x.beginPath(); x.roundRect(140, 10, 360, 440, 18); x.fill();
  x.fillStyle = w.color; x.beginPath(); x.roundRect(155, 24, 330, 52, [10, 10, 0, 0]); x.fill();
  x.fillStyle = "#fff"; x.font = '800 30px "Archivo", Arial, sans-serif'; x.textBaseline = "middle"; x.fillText(w.name, 168, 51);
  x.drawImage(p, 155, 76);
  x.fillStyle = "#2c261f"; x.fillRect(155, 352, 330, 60);
  x.fillStyle = "#f6efe2"; x.font = "600 21px Arial"; x.textAlign = "right"; x.fillText("Sample data", 474, 377);
  studio.free(); disposeScene(item.object); booth.free();
  return c.toDataURL("image/jpeg", 0.92);
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
