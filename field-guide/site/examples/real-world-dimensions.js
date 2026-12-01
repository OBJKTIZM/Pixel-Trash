/* Real-world dimensions: a 12 oz can at true size on this screen, where each number came from, and what wrong numbers look like. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { loadTestModel } from "../viewer.js";
import { disposeScene, makeBooth, sun } from "./lib/pilotb-booth.js";
import { setSliders } from "./lib/b14-kit.js";
import { buildEraCan } from "./lib/b11-cans.js";
import { STYLE, V, canvasOf, el, num, oncePerFrame, remember, shadows, tag } from "./lib/b17-kit.js";

const CARD = [85.6, 53.98, 3.18];                 // a bank card, in mm: width, height, corner
const CSS = 96 / 25.4;                            // what the browser assumes for a pixel per mm
const saved = remember("pt-b17-scale", null), sources = remember("pt-b17-sources", {});

/* ---------- Numbers ---------- */
const KNOWN = { height: 122, body: 66, lid: 54, base: 50 };
const HOLDS = 12 * 29.5735;
// The era card's can is 66 × 122 mm, so other numbers stretch it. Its label says 12 fl oz.
const can = (d, h) => { const g = new THREE.Group(), o = buildEraCan({ body: "2010s", label: "1980s", opened: false, detail: 1 }); o.scale.set(d / 66, h / 122, d / 66); g.add(o); return g; };
// Everything the file itself can tell, read from its corners
function readFile(object) {
  object.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(object, true), p = V(), q = V(), r = V();
  let top = 0, low = 0, wide = 0, volume = 0, tris = 0;
  object.traverse((o) => {
    if (!o.isMesh) return;
    const a = o.geometry.attributes.position, ix = o.geometry.index;
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
      const d = Math.hypot(p.x, p.z) * 2;
      wide = Math.max(wide, d);
      if (p.y > b.max.y - 0.0005) top = Math.max(top, d);
      if (p.y < b.min.y + 0.0005) low = Math.max(low, d);
    }
    for (let i = 0; i < ix.count; i += 3) { [p, q, r].forEach((v, k) => v.fromBufferAttribute(a, ix.getX(i + k)).applyMatrix4(o.matrixWorld)); volume += p.dot(q.cross(r)) / 6; tris++; }
  });
  return { height: (b.max.y - b.min.y) * 1000, body: wide * 1000, lid: top * 1000, base: low * 1000, volume: Math.abs(volume) * 1e6, tris };
}
const ROWS = [
  ["height", "Height", (f) => `${num(f.height, 1)} mm`, `${KNOWN.height} mm`],
  ["body", "Body diameter", (f) => `${num(f.body, 1)} mm`, `${KNOWN.body} mm`],
  ["lid", "Lid diameter", (f) => `${num(f.lid, 1)} mm`, `${KNOWN.lid} mm`],
  ["base", "Diameter it stands on", (f) => `${num(f.base, 1)} mm`, `${KNOWN.base} mm`],
  ["holds", "Holds", (f) => `not in the file. Outside shape: ${num(f.volume)} ml`, `${num(HOLDS)} ml, from 12 US fl oz`],
  ["wall", "Wall thickness", () => "not in the file. It has no inside", "about 0.1 mm"],
  ["weight", "Weight, empty", () => "not in the file", "about 13 g"],
];
const WRONG = [
  { name: "As in the spec", how: "general knowledge numbers", d: 66, h: 122 },
  { name: "Radius for diameter", how: "33 mm typed as the diameter", d: 33, h: 122 },
  { name: "Inches as cm", how: "4.8 in and 2.6 in read as cm", d: 26, h: 48 },
  { name: "Swapped", how: "height and diameter exchanged", d: 122, h: 66 },
  { name: "Rounded up", how: "to whole inches, 3 × 5", d: 76.2, h: 127 },
  { name: "Another can", how: "a slim 12 oz can, also unverified", d: 57, h: 156 },
];
const TURN = 1;         // faces the label forward
const cylinder = (d, h) => Math.PI * (d / 2) ** 2 * h / 1000;

/* ---------- Pictures ---------- */
function makeSide(booth) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.1, 0.1, 0.2, 0, 0.01, 5);
  scene.environment = booth.env; scene.environmentIntensity = 0.85;
  scene.add(Object.assign(new THREE.DirectionalLight(0xfff4e6, 1.5), {}));
  scene.children[0].position.set(-1.5, 1.2, 2);
  let now = null;
  return {
    put(o) { if (now) { scene.remove(now); disposeScene(now); } now = o; scene.add(o); },
    // Straight from the side, with no perspective, so every mm is the same number of pixels
    shoot(canvas, pxPerMm, wMm, hMm) {
      canvas.width = Math.max(1, Math.round(wMm * pxPerMm)); canvas.height = Math.max(1, Math.round(hMm * pxPerMm));
      Object.assign(cam, { left: -wMm / 2000, right: wMm / 2000, top: hMm / 1000, bottom: 0 });
      cam.position.set(0, 0, 1); cam.updateProjectionMatrix();
      cam.aspect = canvas.width / canvas.height;       // the booth sets this on any camera
      booth.renderer.setClearColor(0x000000, 0);       // the other scene's background would stay
      booth.shoot(scene, cam, canvas);
    },
    free() { if (now) scene.remove(now); disposeScene(scene); if (now) disposeScene(now); },
  };
}
function makeStrip(booth) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(12, 1, 0.1, 20), spots = [];
  scene.environment = booth.env; scene.environmentIntensity = 0.75; scene.background = new THREE.Color(0xc9c5bd);
  const light = sun(scene, { intensity: 2.1, span: 0.7, position: [-0.9, 1.6, 1.4], mapSize: 2048 });
  light.shadow.normalBias = 0.002;
  scene.add(light.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc9c5bd, roughness: 1 }));
  floor.receiveShadow = true; scene.add(floor);
  // A blank bank card, standing up, at the same scale in every picture
  const s = new THREE.Shape(), [w, h, r] = CARD.map((v) => v / 1000), x = w / 2 - r;
  s.moveTo(-x, 0); s.lineTo(x, 0); s.absarc(x, r, r, -Math.PI / 2, 0); s.lineTo(w / 2, h - r); s.absarc(x, h - r, r, 0, Math.PI / 2); s.lineTo(-x, h); s.absarc(-x, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, r); s.absarc(-x, r, r, Math.PI, Math.PI * 1.5);
  const cardMesh = shadows(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.0008, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x2f4d86, roughness: 0.4 }))), chip = new THREE.Mesh(new THREE.BoxGeometry(0.0126, 0.0096, 0.0004), new THREE.MeshStandardMaterial({ color: 0xd8b45a, metalness: 0.9, roughness: 0.35 })), band = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.004, 0.0002), new THREE.MeshStandardMaterial({ color: 0xb8c4dc, roughness: 0.5 }));
  chip.position.set(-0.026, 0.031, 0.001); band.position.set(-0.008, 0.013, 0.0009); cardMesh.add(chip, band);
  WRONG.forEach((it) => { const o = shadows(can(it.d, it.h)); o.rotation.y = TURN; spots.push(o); scene.add(o); });
  scene.add(cardMesh);
  return {
    draw(canvas, i) {
      spots.forEach((o, k) => { o.visible = k === i; });
      spots[i].position.x = 0.03; cardMesh.position.set(-0.082, 0.0428, 0.02); cardMesh.rotation.set(-0.1, 0.16, Math.PI / 2); cardMesh.position.x = -0.034;
      light.target.position.set(0, 0.06, 0); light.position.set(-0.9, 1.6, 1.4);
      const aspect = canvas.width / canvas.height, half = Math.tan(6 * Math.PI / 180), d = Math.max(0.095 / half, 0.098 / half / aspect), p = 0.16;
      cam.position.set(0.004, 0.07 + Math.sin(p) * d, Math.cos(p) * d); cam.lookAt(0.004, 0.07, 0);
      booth.shoot(scene, cam, canvas);
    },
    free() { disposeScene(scene); },
  };
}

const KIND = `
.rw{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}
.rw-true{background:var(--g1);border-radius:10px;padding:12px;min-width:0;overflow:hidden}
.rw-true .scroll{overflow-x:auto}
.rw-true svg{max-width:none}
.rw-true .head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;margin-bottom:8px}
.rw-spec{display:grid;gap:8px}
.rw-row{border-top:1px solid var(--line);padding:10px 0 6px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 12px}
.rw-row h4{grid-column:1/-1;margin:0;font:400 15px/1.3 "IBM Plex Sans",sans-serif;display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px}
.rw-row small{display:block;font-size:12px;color:var(--mute);line-height:1.35}
.rw-row strong{font-weight:400;font-size:15px;font-variant-numeric:tabular-nums}
.rw-row label{grid-column:1/-1}
.rw-wrong{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.rw-wrong figure{margin:0;min-width:0}
:where(.rw-wrong figure)>:where(:first-child:not(figcaption)){background:var(--g1);border-radius:10px;overflow:hidden}
.rw-wrong canvas{width:100%;aspect-ratio:1/1.12;height:auto}
.rw-wrong figcaption{padding:8px 2px 0;font-size:13px;line-height:1.4;color:var(--faint)}
.rw-wrong figcaption b{display:block;color:var(--ink);font-size:15px;line-height:1.25}
.rw-wrong figcaption strong{color:var(--ink);font-variant-numeric:tabular-nums;font-weight:400}
@media(max-width:1000px){.rw-wrong{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:700px){.rw{grid-template-columns:minmax(0,1fr)}.rw-wrong{grid-template-columns:repeat(2,minmax(0,1fr))}}`;

async function body(root, { state }) {
  const file = await loadTestModel("a-drinks-can"), facts = readFile(file), booth = makeBooth(), side = makeSide(booth), strip = makeStrip(booth), shot = canvasOf(10, 10);
  let dead = false, shown = "";
  root.append(el("style", { textContent: STYLE + KIND }));
  const stage = el("div", { className: "scroll" }), status = el("span"), truth = el("p", { className: "fine" });
  const truePane = el("div", { className: "rw-true" }, el("div", { className: "head" }, el("h3", { textContent: "True size" }), status), stage, truth);

  /* Spec */
  const count = el("p", { className: "fine" }), spec = el("div", { className: "rw-spec" });
  const tally = () => { const n = ROWS.filter(([id]) => sources.value[id]).length; count.replaceChildren(el("b", { textContent: `${n} of ${ROWS.length} numbers have a source. ` }), "Sources you type stay in this browser and are not checked."); };
  for (const [id, name, fromFile, known] of ROWS) {
    const chip = el("span"), input = el("input", { type: "text", value: sources.value[id] ?? "", placeholder: "No source yet. Title, page, date", ariaLabel: `Source for ${name.toLowerCase()}` });
    const mark = () => chip.replaceChildren(input.value.trim() ? tag("", "Typed by you, not checked") : tag("warn", "No source"));
    input.addEventListener("input", () => { const all = { ...sources.value }; if (input.value.trim()) all[id] = input.value.trim(); else delete all[id]; sources.set(all); mark(); tally(); });
    mark();
    spec.append(el("div", { className: "rw-row" }, el("h4", {}, name, chip),
      el("div", {}, el("small", { textContent: "Measured from the model file" }), el("strong", { textContent: fromFile(facts) })),
      el("div", {}, el("small", { textContent: "General knowledge, unverified" }), el("strong", { textContent: known })),
      el("label", {}, input)));
  }
  tally();
  const wrong = el("div", { className: "rw-wrong" }), tiles = WRONG.map((it) => {
    const c = canvasOf(10, 10), v = cylinder(it.d, it.h);
    wrong.append(el("figure", {}, c, el("figcaption", {}, el("b", { textContent: it.name }), it.how, el("div", {}, el("strong", { textContent: `${num(it.d)} × ${num(it.h)} mm` })), el("div", {}, "As a plain cylinder: ", el("strong", { textContent: `${num(v)} ml` })), v < HOLDS ? tag("no", `Can't hold ${num(HOLDS)} ml`) : tag("ok", `Could hold ${num(HOLDS)} ml`))));
    return c;
  });
  root.append(el("div", { className: "b17" },
    el("div", { className: "rw" }, truePane, el("div", { className: "b17" }, count, spec)),
    el("h3", { textContent: "The same spec with one wrong number" }),
    el("p", { className: "fine", textContent: "All six are built from the numbers under them and shown at one scale, beside the same bank card. The cylinder check uses only height and diameter, so it is larger than the real shape." }),
    wrong));

  const NS = "http://www.w3.org/2000/svg";
  function drawTrue() {
    const k = state.scale, pane = Math.max(200, truePane.clientWidth - 24), isFile = state.can === "file", H = isFile ? facts.height : KNOWN.height, D = isFile ? facts.body : KNOWN.body, oH = isFile ? KNOWN.height : facts.height, oD = isFile ? KNOWN.body : facts.body;
    if (shown !== state.can) { shown = state.can; let o; if (isFile) { o = new THREE.Group(); o.add(file.clone(true)); o.traverse((m) => { if (m.isMesh) { m.geometry = m.geometry.clone(); m.material = m.material.clone(); } }); o.rotation.y = 0.5; } else { o = can(KNOWN.body, KNOWN.height); o.rotation.y = TURN; } side.put(o); }
    // Card beside the can if there is room, otherwise above it
    const tallRoom = Math.max(H, oH), gapMm = 9, left = 38 / k, beside = pane > (left + Math.max(D, oD) + gapMm * 2 + CARD[0]) * k + 8, flat = pane >= CARD[0] * k + 8, [cw, ch] = flat || beside ? [CARD[0], CARD[1]] : [CARD[1], CARD[0]];
    const top = 26, foot = 46, W = beside ? pane : Math.max(pane, (left + Math.max(D, oD)) * k + 4), canTop = beside ? top : top + ch * k + 34, hPx = canTop + tallRoom * k + foot, groundY = canTop + tallRoom * k;
    const canX = (beside ? left + Math.max(D, oD) / 2 : Math.max(left + D / 2, W / k / 2)) * k;
    const dpr = Math.min(3, devicePixelRatio || 1);
    side.shoot(shot, k * dpr, D + 2, H + 1);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", W); svg.setAttribute("height", hPx); svg.setAttribute("viewBox", `0 0 ${W} ${hPx}`); svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `A can ${num(D, 1)} mm wide and ${num(H, 1)} mm tall and a bank card outline, drawn at ${num(k, 2)} pixels per mm.`);
    const font = `font-family="IBM Plex Sans, sans-serif" font-size="14" font-weight="600" fill="var(--ink)"`, cardX = beside ? (left + Math.max(D, oD) + gapMm * 2) * k : flat ? Math.max(0, (pane - cw * k) / 2) : 4, cardY = beside ? groundY - ch * k : top;
    const arrow = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}${x1 === x2 ? `M${x1 - 6} ${y1}h12M${x2 - 6} ${y2}h12` : `M${x1} ${y1 - 6}v12M${x2} ${y2 - 6}v12`}" stroke="var(--ink)" stroke-width="1.5" fill="none"/>`;
    const dx = canX - Math.max(D, oD) * k / 2 - 13;
    svg.innerHTML = `
      <rect x="${cardX}" y="${cardY}" width="${cw * k}" height="${ch * k}" rx="${CARD[2] * k}" fill="color-mix(in srgb,var(--blue) 14%,transparent)" stroke="var(--blue)" stroke-width="2"/>
      <text x="${cardX + cw * k / 2}" y="${cardY + ch * k / 2 - 6}" text-anchor="middle" ${font}>Bank card</text><text x="${cardX + cw * k / 2}" y="${cardY + ch * k / 2 + 13}" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="13" fill="var(--mute)">${num(cw, 1)} × ${num(ch, 1)} mm</text>
      <line x1="0" x2="${W}" y1="${groundY}" y2="${groundY}" stroke="var(--line)" stroke-width="2"/>
      <image href="${shot.toDataURL()}" x="${canX - (D + 2) * k / 2}" y="${groundY - (H + 1) * k}" width="${(D + 2) * k}" height="${(H + 1) * k}"/>
      <rect x="${canX - oD * k / 2}" y="${groundY - oH * k}" width="${oD * k}" height="${oH * k}" fill="none" stroke="#e8a400" stroke-width="2.5" stroke-dasharray="7 5"/>
      ${arrow(dx, groundY - H * k, dx, groundY)}<text x="${dx - 10}" y="${groundY - H * k / 2 + 2}" text-anchor="middle" transform="rotate(-90 ${dx - 10} ${groundY - H * k / 2})" ${font}>${num(H, 1)} mm</text>
      ${arrow(canX - D * k / 2, groundY + 14, canX + D * k / 2, groundY + 14)}<text x="${canX}" y="${groundY + 35}" text-anchor="middle" ${font}>${num(D, 1)} mm</text>`;
    stage.replaceChildren(svg);
    const set = saved.value != null;
    status.replaceChildren(tag(set ? "ok" : "warn", set ? `Set by you: ${num(k, 2)} pixels per mm` : `Not calibrated: ${num(k, 2)} pixels per mm`));
    truth.replaceChildren(el("b", { textContent: isFile ? "The test can, as its file has it. " : "A can built from the unverified numbers. " }), `The dashed box is ${isFile ? "the unverified numbers" : "the model file"}: ${num(oD, 1)} × ${num(oH, 1)} mm, ${num(Math.abs(oH - H), 1)} mm ${oH > H ? "taller" : "shorter"}. `,
      `To calibrate, hold a real bank card against the screen and move the slider until the outline matches it${!beside && !flat ? ", along its long edge" : ""}. The card's size is general knowledge too.`);
  }
  function drawStrip() { tiles.forEach((c, i) => { const w = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!w) return; c.width = w; c.height = Math.round(w * 1.12); strip.draw(c, i); }); }
  let stripWide = 0, paneWide = 0;
  const queue = oncePerFrame(() => { if (dead) return; drawTrue(); paneWide = truePane.clientWidth; if (stripWide !== wrong.clientWidth) { stripWide = wrong.clientWidth; drawStrip(); } });
  const watch = new ResizeObserver(() => { if (truePane.clientWidth !== paneWide || wrong.clientWidth !== stripWide) queue(); });
  watch.observe(root);
  queue();
  return {
    update(_, key) {
      if (key === "scale") saved.set(state.scale);
      if (key === "reset") { saved.set(null); setSliders(root, lesson.controls, state, { scale: CSS }); }
      queue();
    },
    dispose() { dead = true; queue.stop(); watch.disconnect(); side.free(); strip.free(); disposeScene(file); booth.free(); },
  };
}

const lesson = {
  id: "real-world-dimensions",
  title: "Real-world dimensions",
  intro: "A 12 oz can with where each of its numbers came from, and the can at its true size once you have matched the card outline. Nothing here was looked up: numbers are either measured from the model file or general knowledge that nobody has checked.",
  look: "Calibrate, then hold a real can next to the screen. Which numbers hold up? Then look along the row of wrong cans. Which mistakes would you notice in a game, which would the volume check catch, and which would get past both?",
  controls: [
    { key: "can", label: "Show", type: "choice", value: "file", options: [["file", "The model file"], ["spec", "Built from unverified numbers"]] },
    { key: "scale", label: "Match the bank card", type: "range", min: 2.6, max: 8, step: 0.01, value: saved.value ?? CSS, format: (v) => `${num(v, 2)} pixels per mm` },
    { key: "reset", label: "Forget the calibration", type: "action" },
  ],
  body,
};

async function picture() {
  const booth = makeBooth(), strip = makeStrip(booth), out = canvasOf(640, 400), x = out.getContext("2d"), c = canvasOf(320, 358);
  x.fillStyle = "#c9c5bd"; x.fillRect(0, 0, 640, 400);
  [0, 1].forEach((i, k) => { strip.draw(c, i); x.drawImage(c, k * 320, 30); });
  x.font = "700 30px Arial"; x.textAlign = "center"; x.fillStyle = "#1a1c20";
  ["66 × 122 mm", "33 × 122 mm"].forEach((t, k) => x.fillText(t, 160 + k * 272, 44));
  strip.free(); booth.free();
  return out.toDataURL("image/jpeg", 0.9);
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
