/* LODs and billboards: a tire, its simplified stand-ins, and where each one takes over. */
import * as THREE from "three";
import { make, mountCard } from "../lesson.js";
import { makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { groundPatch, makeGround } from "./lib/b11-grounds.js";
import { CELL, VIEWS, bakeBillboard, loadTire, makeLods } from "./lib/b11-lod.js";

// A 1080-pixel-high screen with a 60 degree view. EYE is the camera's height.
const PX = 540 / Math.tan(Math.PI / 6), EYE = 1.6, NEAR = 1.5, FAR = 60, TURN = 0.2;
const COLORS = ["#2f7d4f", "#2b6cb0", "#a16207", "#b4432f", "#7c3aed"];
const toT = (d) => Math.log(d / NEAR) / Math.log(FAR / NEAR), fromT = (t) => NEAR * (FAR / NEAR) ** t;
const metres = (d) => (d < 10 ? `${d.toFixed(1)} m` : `${Math.round(d)} m`);

async function studio(size) {
  const booth = makeBooth(), { renderer } = booth, scene = new THREE.Scene(), tire = await loadTire(), lods = await makeLods(tire);
  scene.environment = booth.roomEnv;
  scene.environmentIntensity = 0.55;
  const light = new THREE.DirectionalLight(0xfff3e2, 2.6);
  light.position.set(-1.6, 2.4, 1.4);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -0.7, right: 0.7, top: 0.7, bottom: -0.7, near: 0.5, far: 8 });
  light.shadow.normalBias = 0.01;
  scene.userData.lights = [light];
  scene.background = new THREE.Color(0x9db0bf);
  scene.fog = new THREE.Fog(0x9db0bf, 30, 130);
  const ground = groundPatch(makeGround("dirt", { size }), { width: 300, depth: 300 });
  const spot = new THREE.Group();
  spot.rotation.y = TURN;
  scene.add(light, ground, spot);
  const bill = bakeBillboard(renderer, scene, tire);
  const meshes = lods.map((l) => {
    const m = l.billboard ? bill.card : new THREE.Mesh(l.geometry, tire.material);
    m.castShadow = !l.billboard; m.receiveShadow = !l.billboard;
    spot.add(m);
    return m;
  });
  // The billboard can't cast the right shadow, so LOD0's is kept for it.
  const caster = new THREE.Mesh(tire.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  caster.castShadow = true;
  spot.add(caster);
  const ink = new THREE.LineBasicMaterial({ color: 0x1a3fd0 }), clay = new THREE.MeshStandardMaterial({ color: 0xb9b9b4, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const wires = lods.map((l, i) => { const w = new THREE.LineSegments(new THREE.WireframeGeometry(l.billboard ? bill.card.geometry : l.geometry), ink); (l.billboard ? bill.card : spot).add(w); return w; });
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 400);
  const pose = (i, wire) => {
    meshes.forEach((m, k) => { m.visible = k === i; if (!lods[k].billboard) m.material = wire ? clay : tire.material; });
    wires.forEach((w, k) => { w.visible = wire && k === i; });
    caster.visible = !!lods[i].billboard && !wire;
  };
  return {
    booth, scene, camera, lods, tire, bill,
    // What the screen would show around the tire: w × h pixels of it, drawn at their true size into `canvas`.
    screen(i, distance, yaw, canvas, w, h) {
      pose(i, false);
      camera.fov = 2 * Math.atan((h / 2) / PX) * (180 / Math.PI);
      const flat = Math.sqrt(Math.max(0.2, distance ** 2 - EYE ** 2));
      camera.position.set(Math.sin(yaw) * flat, EYE, Math.cos(yaw) * flat);
      camera.lookAt(0, 0.09, 0);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      bill.card.face(camera, TURN);
      booth.shoot(scene, camera, canvas, w, h);
    },
    // Close up, with its edges drawn.
    edges(i, yaw, canvas) {
      const keep = scene.background;
      pose(i, true);
      ground.visible = false; scene.background = null;
      renderer.setClearColor(0x000000, 0);
      camera.fov = 20;
      camera.position.set(Math.sin(yaw) * 2.5, 1.35, Math.cos(yaw) * 2.5);
      camera.lookAt(0, 0.08, 0);
      camera.aspect = canvas.width / canvas.height;
      const wide = (2 * Math.atan(0.5 / camera.aspect / 2.7) * 180) / Math.PI;
      camera.fov = Math.max(13, wide * 0.8);
      camera.updateProjectionMatrix();
      bill.card.face(camera, TURN);
      booth.shoot(scene, camera, canvas);
      ground.visible = true; scene.background = keep;
    },
    free() {
      ground.geometry.dispose(); for (const t of ["map", "normalMap", "roughnessMap"]) ground.material[t].dispose(); ground.material.dispose();
      for (const l of lods) l.geometry?.dispose();
      for (const w of wires) w.geometry.dispose();
      for (const t of Object.values(tire.material)) if (t?.isTexture) t.dispose();
      tire.material.dispose(); ink.dispose(); clay.dispose(); caster.material.dispose(); bill.dispose(); light.shadow.dispose(); booth.free();
    },
  };
}
// Where each stand-in may start: once its largest gap covers no more than `px` pixels.
const starts = (lods, px) => lods.map((l) => (l.gap ? (l.gap * PX) / px : 0));

async function body(el, { state: first }) {
  const s = await studio(512), { lods } = s;
  let state = { ...first, distance: fromT(first.at / 100) }, yaw = 0.5;
  const CSS = "font-size:13px;line-height:1.35;color:var(--mute);font-variant-numeric:tabular-nums";
  const row = make("div"), track = make("div"), strip = make("div");
  row.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px";
  strip.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px";
  const tile = (h) => { const canvas = make("canvas"), title = make("b"), info = make("div"), box = make("div", {}, canvas, title, info); canvas.style.cssText = `display:block;width:100%;height:${h};border-radius:8px;background:var(--g1)`; title.style.cssText = "display:block;font-size:14px;margin-top:5px"; info.style.cssText = CSS; return { canvas, title, info, box }; };
  const A = tile("clamp(130px,35vh,370px)"), B = tile("clamp(130px,35vh,370px)"), C = tile("clamp(130px,35vh,370px)");
  row.append(A.box, B.box, C.box);
  const cards = lods.map(() => tile("clamp(80px,15vh,180px)"));
  strip.append(...cards.map((c) => c.box));
  el.append(track, row, strip);
  const read = make("canvas"), rx = make("canvas");

  const pick = () => { if (state.lod !== "auto") return Number(state.lod); const at = starts(lods, state.px); let i = 0; at.forEach((d, k) => { if (state.distance >= d) i = k; }); return i; };
  // Pixels that differ from the full model: both are drawn at true screen size and compared.
  const compare = (i) => {
    const span = Math.min(720, Math.max(24, Math.ceil((0.95 * PX) / state.distance))), h = Math.max(12, Math.ceil((span * A.canvas.height) / A.canvas.width));
    for (const c of [read, rx]) { c.width = span; c.height = h; }
    s.screen(0, state.distance, yaw, read, span, h);
    s.screen(i, state.distance, yaw, rx, span, h);
    const a = read.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, span, h).data, b = rx.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, span, h).data;
    let n = 0;
    for (let k = 0; k < a.length; k += 4) if (Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2])) > 24) n++;
    return { span, h, n };
  };
  let last = null;
  const enlarge = (src, canvas) => {
    const x = canvas.getContext("2d"), k = Math.max(canvas.width / src.width, canvas.height / src.height);
    x.imageSmoothingEnabled = false;
    x.drawImage(src, (canvas.width - src.width * k) / 2, (canvas.height - src.height * k) / 2, src.width * k, src.height * k);
    return k;
  };
  const tiles = makeTiles(el, [
    { canvas: A.canvas, draw(c) { last = { i: pick(), ...compare(pick()) }; enlarge(read, c); caption(); } },
    { canvas: B.canvas, draw(c) { enlarge(rx, c); } },
    { canvas: C.canvas, draw(c) { s.edges(pick(), yaw, c); } },
    ...lods.map((_, i) => ({ canvas: cards[i].canvas, draw(c) { s.edges(i, yaw, c); } })),
  ], { turn(dx) { yaw -= dx; }, label: "Tire views. Drag, or use the arrow keys, to walk around it." });
  // Sliders and buttons must not start a drag.
  el.style.cursor = "";
  const num = (v) => Math.round(v).toLocaleString("en-US");
  function caption() {
    const { i, n, span, h } = last, l = lods[i], tall = (0.2 * PX) / state.distance;
    A.title.textContent = `LOD0 at ${metres(state.distance)}`;
    A.info.textContent = `Screen pixels, enlarged. The tire is about ${num((0.66 * PX) / state.distance)} pixels wide`;
    B.title.textContent = `${l.name} at ${metres(state.distance)}`;
    B.info.textContent = i ? `${num(n)} of these ${num(span * h)} pixels differ from LOD0` : "This is the full model";
    C.title.textContent = `${l.name}, close up`;
    C.info.textContent = `${num(l.tris)} triangles, ${num(l.verts)} vertices`;
  }
  const drawTrack = () => {
    const at = starts(lods, state.px), W = Math.max(300, el.clientWidth), H = 92, x = (d) => 10 + Math.max(0, Math.min(1, toT(Math.max(NEAR, d)))) * (W - 20), cur = pick();
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `Switch points: ${lods.map((l, i) => `${l.name} from ${metres(at[i])}`).join(", ")}. The camera is at ${metres(state.distance)}.`);
    svg.style.cssText = "display:block;width:100%";
    let labeled = -99, low = false;
    const add = (tag, a, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (text) e.textContent = text; svg.append(e); };
    lods.forEach((l, i) => {
      const a = x(at[i]), b = i < lods.length - 1 ? x(at[i + 1]) : W - 10;
      if (b <= a) return;
      add("rect", { x: a, y: 26, width: b - a, height: 24, fill: COLORS[i], opacity: i === cur ? 1 : 0.45 });
      if (b - a > 64) add("text", { x: (a + b) / 2, y: 43, "text-anchor": "middle", fill: "#fff", "font-size": 14, "font-weight": 600 }, l.name);
      if (i && a < W - 11) { add("line", { x1: a, x2: a, y1: 20, y2: 56, stroke: "var(--ink)", "stroke-width": 2 }); low = a - labeled < 50 && !low; labeled = a; add("text", { x: a, y: low ? 88 : 72, "text-anchor": "middle", fill: "var(--ink)", "font-size": 14 }, metres(at[i])); }
    });
    const c = x(state.distance);
    add("path", { d: `M${c - 8} 4 H${c + 8} L${c} 22 Z`, fill: "var(--ink)" });
    add("line", { x1: c, x2: c, y1: 22, y2: 52, stroke: "var(--ink)", "stroke-width": 3 });
    track.replaceChildren(svg);
  };
  const refresh = () => {
    const at = starts(lods, state.px), cur = pick();
    drawTrack();
    lods.forEach((l, i) => {
      const c = cards[i];
      c.title.textContent = l.name; c.title.style.color = `color-mix(in srgb, ${COLORS[i]} 78%, var(--ink))`;
      c.info.replaceChildren(make("div", { textContent: `${num(l.tris)} triangles, ${num(l.verts)} vertices` }), make("div", { textContent: i ? `Off by up to ${(l.gap * 1000).toFixed(0)} mm` : "The full model" }), make("div", { textContent: i ? `From ${metres(at[i])}` : `Up to ${metres(at[1])}` }));
      c.canvas.style.outline = i === cur ? "3px solid var(--ink)" : "none"; c.canvas.style.outlineOffset = "-3px";
    });
    tiles.schedule();
  };
  refresh();
  const watch = new ResizeObserver(drawTrack);
  watch.observe(el);
  return {
    update(st) { state = { ...st, distance: fromT(st.at / 100) }; refresh(); },
    dispose() { watch.disconnect(); tiles.dispose(); s.free(); },
  };
}

const lesson = {
  id: "lods-and-billboards",
  title: "LODs and billboards",
  intro: "One tire, three simplified versions and a flat billboard. Move the camera away and watch which one is used. The bar shows where each takes over.",
  look: `Step across a switch point. Can you see the change at true size? Then force the wrong one at 3 m, and walk around the billboard. Each version starts where its largest error, measured against every corner of the full model, covers no more than the pixels you allow. Pixels are counted on a 1080-pixel-high screen with a 60 degree view. The billboard is ${VIEWS} pictures of ${CELL} pixels, taken from one height, so its error covers turning only. Its shadow is still cast by the full model. Distance is on a logarithmic scale.`,
  controls: [
    { key: "at", label: "Camera distance", type: "range", min: 0, max: 100, step: 0.5, value: 48.5, format: (v) => metres(fromT(v / 100)) },
    { key: "px", label: "Error allowed", type: "range", min: 0.5, max: 5, step: 0.5, value: 2, format: (v) => `${v} px` },
    { key: "lod", label: "Use", type: "choice", value: "auto", options: [["auto", "By distance"], ["0", "LOD0"], ["1", "LOD1"], ["2", "LOD2"], ["3", "LOD3"], ["4", "Billboard"]] },
  ],
  body,
};

// The thumbnail: the same tire three times, full, simplified and flat.
async function picture() {
  const s = await studio(128), out = make("canvas", { width: 640, height: 400 }), x = out.getContext("2d"), c = make("canvas", { width: 320, height: 170 });
  [0, 2, 3, 4].forEach((i, k) => { c.getContext("2d").clearRect(0, 0, 320, 170); s.edges(i, 0.5, c); x.drawImage(c, (k % 2) * 320, 10 + Math.floor(k / 2) * 170); });
  const url = out.toDataURL("image/png");
  s.free();
  return url;
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
