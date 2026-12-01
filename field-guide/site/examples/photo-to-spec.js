/* Photo to spec: a stand-in picture, a sample spec whose lines point back into the picture, and the model built from it.
   Or a photo from this computer, measured by hand. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { countMesh } from "../viewer.js";
import { disposeScene, fbm, makeBooth, rng, sun, contactPatch } from "./lib/pilotb-booth.js";
import { STYLE, canvasOf, develop, el, measure, num, oncePerFrame, readable, shadows, tag, textureOf, toPixel } from "./lib/b17-kit.js";
import { SPEC, buildOil } from "./lib/b17-oil.js";

const W = 720, H = 900, MM = 0.001, CARD = 100;          // the printed scale card is 100 mm tall
const YAW = 0.16;                                        // how far the bottle is turned
const PARTS = { body: 1, cap: 2, card: 3 };

/* ---------- The stand-in picture ---------- */
function concrete() {
  const S = 640, c = canvasOf(S), x = c.getContext("2d"), img = x.createImageData(S, S), r = rng(4), q = 1024 / S;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const a = fbm(i * q * 0.006, j * q * 0.006, 1, 3), b = fbm(i * q * 0.05, j * q * 0.05, 8, 2), oil = Math.max(0, fbm(i * q * 0.004 + 30, j * q * 0.004 + 4, 3, 2) - 0.56) * 5, k = (0.78 + a * 0.36 + (b - 0.5) * 0.2 + (r() - 0.5) * 0.09) * (1 - Math.min(0.5, oil));
    img.data.set([138 * k, 133 * k, 125 * k, 255], (j * S + i) * 4);
  }
  x.putImageData(img, 0, 0);
  x.strokeStyle = "rgba(38,34,30,.5)"; x.lineWidth = 1.5; x.beginPath(); let px = 0, py = 430; x.moveTo(px, py); while (px < S) { px += 10 + r() * 20; py += (r() - 0.5) * 22; x.lineTo(px, py); } x.stroke();
  return textureOf(c, { repeat: true });
}
// The garage wall: painted block, out of focus
function wallPicture() {
  const c = canvasOf(512, 512), x = c.getContext("2d");
  x.fillStyle = "#8f958f"; x.fillRect(0, 0, 512, 512);
  x.filter = "blur(5px)";
  for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { x.fillStyle = `rgb(${146 + ((i * 7 + j * 13) % 9)},${150 + ((i * 5 + j * 3) % 8)},${144 + ((i + j) % 7)})`; x.fillRect(i * 128 + (j % 2) * 64 + 3, j * 64 + 3, 122, 58); }
  x.fillStyle = "rgba(70,64,54,.28)"; x.fillRect(0, 430, 512, 82);
  return textureOf(c, { repeat: true });
}
function cardPicture() {
  const c = canvasOf(384, 1000), x = c.getContext("2d");
  x.fillStyle = "#f5f3ec"; x.fillRect(0, 0, 384, 1000);
  for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? "#f5f3ec" : "#16171a"; x.fillRect(0, i * 100, 110, 100); x.fillStyle = i % 2 ? "#16171a" : "#f5f3ec"; x.fillRect(110, i * 100, 60, 100); }
  x.fillStyle = "#16171a"; x.font = "800 74px Arial"; x.textAlign = "center";
  x.save(); x.translate(280, 500); x.rotate(-Math.PI / 2); x.fillText("100 mm scale card", 0, 26, 900); x.restore();
  return textureOf(c);
}
function makeStudio() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, W / H, 0.05, 20);
  const bottle = shadows(buildOil({}, { fine: true }));
  bottle.rotation.y = -YAW;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: concrete(), roughness: 0.82 }));
  floor.material.map.repeat.set(7, 7); floor.position.set(0.1, 0, 0); floor.rotation.y = 0.5; floor.receiveShadow = true;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshStandardMaterial({ map: wallPicture(), roughness: 0.9 }));
  wall.material.map.repeat.set(3.4, 1.7); wall.position.set(0, 1.5, -0.85); wall.receiveShadow = true;
  const card = shadows(new THREE.Group()), g = new THREE.BoxGeometry(0.0384, CARD * MM, 0.0012).translate(0, (CARD * MM) / 2, 0);
  const front = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: cardPicture(), roughness: 0.75 })), back = front.clone();
  back.rotation.x = -0.0; back.position.z = -0.001; front.name = "card";
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.001).translate(0, 0.045, 0), new THREE.MeshStandardMaterial({ color: 0xd8d5cc, roughness: 0.8 }));
  leg.position.set(0, 0, -0.03); leg.rotation.x = 0.3;
  card.add(front, leg); shadows(card);
  const patch = contactPatch(0.16, 0.11, 0.7); patch.rotation.z = YAW; patch.position.y = 0.0006;
  const light = sun(scene, { intensity: 3.1, span: 0.4, position: [-0.9, 1.15, 1.0], mapSize: 2048 });
  light.shadow.normalBias = 0.0015; light.shadow.radius = 5;
  scene.environmentIntensity = 0.85;
  scene.add(bottle, floor, wall, card, patch);
  const place = (where) => card.position.set(where === "near" ? 0.11 : 0.104, 0, where === "near" ? 0.13 : 0);
  place("beside");
  // A phone held a little above the bottle, not quite level.
  camera.position.set(0.085, 0.2, 0.78); camera.lookAt(0.03, 0.112, 0); camera.rotateZ(0.012); camera.updateMatrixWorld(true);
  return { scene, camera, bottle, card, place, extras: [floor, wall, patch, leg] };
}
/* Where each pixel of the picture came from: the part, and the point on it in mm. */
function locate(booth, studio, w = W / 2, h = H / 2) {
  const target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }), mats = new Map(), old = [], bg = studio.scene.background;
  const make = (part, inverse) => new THREE.ShaderMaterial({
    uniforms: { part: { value: part }, inv: { value: inverse } },
    vertexShader: "varying vec3 p; uniform mat4 inv; void main(){ vec4 q = modelMatrix * vec4(position, 1.); p = (inv * q).xyz; gl_Position = projectionMatrix * viewMatrix * q; }",
    fragmentShader: "varying vec3 p; uniform float part; void main(){ gl_FragColor = vec4(p * 10., part); }", side: THREE.DoubleSide,
  });
  studio.scene.updateMatrixWorld(true);
  const inverse = studio.bottle.matrixWorld.clone().invert();
  studio.scene.traverse((o) => { if (!o.isMesh) return; old.push([o, o.material, o.visible]); const part = PARTS[o.name]; if (studio.extras.includes(o) && o.name !== "leg") { o.visible = false; return; } o.material = make(part ?? 0, inverse); mats.set(o, o.material); });
  const r = booth.renderer, tone = r.toneMapping, shadow = r.shadowMap.enabled;
  r.shadowMap.enabled = false; r.setScissorTest(false);
  r.setRenderTarget(target); r.setClearColor(0, 0); r.clear(); r.render(studio.scene, studio.camera);
  const raw = new Uint16Array(w * h * 4);
  r.readRenderTargetPixels(target, 0, 0, w, h, raw);
  r.setRenderTarget(null); r.toneMapping = tone; r.shadowMap.enabled = shadow;
  for (const [o, m, v] of old) { o.material = m; o.visible = v; }
  for (const m of mats.values()) m.dispose();
  target.dispose(); studio.scene.background = bg;
  const part = new Uint8Array(w * h), pos = new Float32Array(w * h * 3), f = THREE.DataUtils.fromHalfFloat;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = ((h - 1 - y) * w + x) * 4, b = y * w + x;
    part[b] = Math.round(f(raw[a + 3]));
    for (let k = 0; k < 3; k++) pos[b * 3 + k] = f(raw[a + k]) * 100;
  }
  return { w, h, part, pos };
}

/* ---------- The sample spec ---------- */
// how: seen (measured or visible), read (printed on it), guess (not in the picture)
const IN = { label: (x, y, z) => z > 16 && y > SPEC.labelLow - 1 && y < SPEC.labelHigh + 1 && Math.abs(x) < 43.5, };
const LABEL_T = (y) => (SPEC.labelHigh - y) / (SPEC.labelHigh - SPEC.labelLow);
const LINES = [
  ["Identity"],
  { id: "name", key: "name", text: "motor oil bottle", how: "read", why: "Printed on the label.", at: (p, x, y, z) => p === 1 && IN.label(x, y, z) && LABEL_T(y) > 0.28 && LABEL_T(y) < 0.4 },
  { id: "brand", key: "brand", text: "TORVANE (invented)", how: "read", why: "Printed on the label.", at: (p, x, y, z) => p === 1 && IN.label(x, y, z) && LABEL_T(y) > 0.1 && LABEL_T(y) < 0.28 },
  { id: "amount", key: "capacity", text: "1 US quart", how: "read", why: "Printed on the label. Not a measurement.", at: (p, x, y, z) => p === 1 && IN.label(x, y, z) && LABEL_T(y) > 0.88 && Math.abs(x) < 32 },
  ["Size, in mm"],
  { id: "height", key: "height", num: "height", how: "seen", why: "Base to the top of the cap, against the scale card.", at: (p) => p === 1 || p === 2 },
  { id: "width", key: "body width", num: "width", how: "seen", why: "Widest part of the body, against the scale card.", at: (p, x, y) => p === 1 && y > 9 && y < SPEC.shoulder },
  { id: "depth", key: "body depth", num: "depth", how: "guess", why: "The picture faces the front, so depth can't be measured in it. It needs a second picture from the side.", at: (p, x, y, z) => p === 1 && Math.abs(x) > 46 && y < SPEC.shoulder && y > 6 },
  { id: "shoulder", key: "shoulder starts at", num: "shoulder", how: "seen", why: "Where the straight side ends.", at: (p, x, y) => p === 1 && y >= SPEC.shoulder - 2 },
  { id: "capWide", key: "cap width", num: "capWide", how: "seen", why: "Against the scale card.", at: (p) => p === 2 },
  { id: "capTall", key: "cap height", num: "capTall", how: "seen", why: "Against the scale card.", at: (p) => p === 2 },
  { id: "labelLow", key: "label bottom", num: "labelLow", how: "seen", why: "Height of the label's lower edge.", at: (p, x, y, z) => p === 1 && IN.label(x, y, z) && y < SPEC.labelLow + 8 },
  { id: "labelHigh", key: "label top", num: "labelHigh", how: "seen", why: "Height of the label's upper edge.", at: (p, x, y, z) => p === 1 && IN.label(x, y, z) && y > SPEC.labelHigh - 8 },
  ["Material"],
  { id: "body", key: "body", text: "yellow plastic, #d9a318, roughness 0.42", how: "seen", why: "Color and shine are visible, under this light.", at: (p, x, y, z) => p === 1 && !IN.label(x, y, z) },
  { id: "plastic", key: "body plastic", text: "HDPE", how: "guess", why: "From knowing what such bottles are made of. A recycling mark on the base would settle it.", at: (p, x, y, z) => p === 1 && !IN.label(x, y, z) },
  { id: "capm", key: "cap", text: "black ridged plastic, #1f2123", how: "seen", why: "Visible.", at: (p) => p === 2 },
  { id: "wall", key: "wall thickness", text: "0.8 mm", how: "guess", why: "Nothing in the picture shows it.", at: () => false },
  ["Condition"],
  { id: "drip", key: "oil drips", text: "3, from the neck, longest over the label", how: "seen", why: "Dark streaks on the left.", at: (p, x, y, z) => p === 1 && z > 8 && x > -33 && x < -12 && y > 88 && y < 214 },
  { id: "peel", key: "label peeled", text: "top right corner", how: "seen", why: "Paper left behind where it tore.", at: (p, x, y, z) => p === 1 && z > 14 && x > 26 && x < 45 && y > 120 && y < 150 },
  { id: "dent", key: "dent", text: "5 mm deep, right side, at 74 mm", how: "seen", why: "The outline bends in. The depth is an estimate.", at: (p, x, y) => p === 1 && x > 34 && y > 48 && y < 102 },
  { id: "age", key: "age", text: "1980s", how: "guess", why: "From the look of the label. Nothing dates it.", at: () => false },
];
const ROWS = LINES.filter((l) => l.id), NUMS = ROWS.filter((l) => l.num && l.id !== "depth");
const HOW = { seen: ["ok", "In the picture"], read: ["", "Read off it"], guess: ["warn", "A guess"] };

const KIND = `
.ps{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr) minmax(0,.86fr);gap:12px;align-items:start}
.ps canvas{width:100%;height:auto;border-radius:10px}
.ps .pic canvas{border-radius:0}
.ps figure{margin:0;min-width:0}
.b17.ps .pic>.pt-sample{top:auto;bottom:8px}
.ps .sticky{position:sticky;top:0}
.ps figcaption{font-size:13px;line-height:1.4;color:var(--mute);padding:6px 2px 0}
.ps figcaption b{color:var(--ink);font-weight:400}
.ps .spec{display:grid;gap:1px}
.ps .line>:last-child{justify-self:end}
.ps .spec h4{font:400 13px "IBM Plex Sans",sans-serif;color:var(--mute);margin:8px 0 1px 8px}
.pt-lesson .ps .line{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr) 94px;gap:8px;align-items:baseline;width:100%;text-align:left;border:0;border-radius:8px;padding:4px 8px;min-height:32px;font:14px/1.35 "IBM Plex Sans",sans-serif}
.pt-lesson .ps .line:hover{background:var(--g2)}
.pt-lesson .ps .line[aria-pressed=true]{background:var(--g1);color:var(--ink)}
.ps .line span:nth-child(2){font-weight:400;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.ps .head{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;padding:0 4px 0 8px}
.pt-lesson .ps .why{margin:2px 0 6px;padding:2px 8px 4px;font-size:13px;line-height:1.4;color:var(--ink)}
.ps-file{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}
.ps .measure{border-top:1px solid var(--line);padding:12px 0 0;display:grid;gap:10px}
.ps .pt-table td,.ps .pt-table th{padding:4px 6px;vertical-align:middle}
.ps .pt-table input{width:74px;min-height:34px;text-align:right}
.pt-lesson .ps .pickrow{border-radius:8px;padding:3px 8px;min-height:32px;width:100%;text-align:left;border-color:transparent;font-size:14px}
.pt-lesson .ps .pickrow:hover{border-color:var(--line)}
@media(max-width:900px){.ps{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.ps .mid{grid-column:1/-1;grid-row:2}}
@media(max-width:700px){.ps .sticky{position:sticky;top:-12px;z-index:3;background:var(--bg);padding-top:4px}.ps.hand{grid-template-columns:minmax(0,1fr)}.ps.hand>*{grid-column:1;grid-row:auto}.ps.hand .sticky{position:static}.ps .line{padding:6px 8px}}`;

/* ---------- The lesson ---------- */
async function body(root, { state }) {
  const booth = makeBooth(), studio = makeStudio(), big = canvasOf(W * 2, H * 2), clean = canvasOf(W, H), view = canvasOf(W, H), side = canvasOf(540, 675);
  studio.scene.environment = booth.env;
  let map = null, photo = null, picked = "height", hover = null, dead = false, yaw = 0.35, pitch = 0.2, fineTris = 0;
  const DEFAULT = { knownMm: CARD };
  let hand = null, target = "height", drag = null;

  function shootStandIn() {
    studio.place(state.card);
    booth.shoot(studio.scene, studio.camera, big);
    const x = readable(clean); x.imageSmoothingQuality = "high"; x.clearRect(0, 0, W, H); x.drawImage(big, 0, 0, W, H);
    develop(clean, { vignette: 0.36, grain: 8, tint: [1.03, 1, 0.94] });
    map = locate(booth, studio);
    const { x: cx, z } = studio.card.position, top = toPixel(studio.camera, [cx, CARD * MM, z + 0.0006], W, H), low = toPixel(studio.camera, [cx, 0, z + 0.0006], W, H);
    const eg = [[0.001, 0, 0.026], [-0.019, SPEC.height * MM, 0.012]].map((q) => toPixel(studio.camera, q, W, H));
    hand = { ...structuredClone(DEFAULT), spans: hand?.spans ?? { height: [eg[0], [eg[0][0] - 6, eg[1][1]]] }, typed: hand?.typed ?? {}, known: [low, top] };
  }
  shootStandIn();
  fineTris = countMesh(studio.bottle).tris;

  root.append(el("style", { textContent: STYLE + KIND }));
  const wrap = el("div", { className: "b17 ps" }), stamp = el("span", { className: "pt-sample" }), capL = el("figcaption"), capR = el("figcaption"), mid = el("div", { className: "mid" });
  view.tabIndex = 0;
  view.setAttribute("role", "img");
  const left = el("figure", { className: "sticky" }, el("div", { className: "pic" }, view, stamp), capL), right = el("figure", { className: "sticky" }, el("div", { className: "pic" }, side), capR);
  wrap.append(left, mid, right);
  const file = el("input", { type: "file", accept: "image/*", ariaLabel: "Load a photo from this computer" }), back = el("button", { type: "button", textContent: "Use the stand-in" }), fileNote = el("p", { className: "fine", role: "status" });
  root.append(wrap, el("div", { className: "b17 pt-card" }, el("div", { className: "ps-file" }, el("h3", { textContent: "Your own photo" }), file, back), fileNote));

  /* Model */
  const scene = new THREE.Scene(), table = new THREE.Group(), cam = new THREE.PerspectiveCamera(22, 0.8, 0.05, 10);
  scene.environment = booth.env; scene.environmentIntensity = 0.75; scene.background = new THREE.Color(0xbdbab2);
  const key = sun(scene, { intensity: 2, span: 0.3, position: [-0.7, 1.1, 1.1] }); key.shadow.normalBias = 0.0015;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xbdbab2, roughness: 1 })); ground.receiveShadow = true;
  scene.fog = new THREE.Fog(0xbdbab2, 1.2, 3);
  scene.add(table, ground);
  let model = null, builtFrom = "", facts = null;
  function build() {
    const s = specNow(), id = JSON.stringify(s);
    if (id === builtFrom) return;
    builtFrom = id;
    if (model) { table.remove(model); disposeScene(model); }
    model = shadows(buildOil(s)); facts = measure(model); table.add(model);
  }
  const measured = (l) => { if (hand.typed[l.id] != null) return hand.typed[l.id]; const s = hand.spans[l.id], k = scale(); return s && k ? Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) / k : null; };
  const scale = () => Math.hypot(hand.known[1][0] - hand.known[0][0], hand.known[1][1] - hand.known[0][1]) / (hand.knownMm || 1);      // pixels per mm
  function specNow() {
    const s = { ...SPEC };
    if (state.mode === "hand") for (const l of NUMS) { const v = measured(l); if (v) s[l.num] = v; }
    const lim = (k, a, b) => { s[k] = Math.min(b, Math.max(a, s[k])); };
    lim("height", 40, 900); lim("width", 20, 500); lim("capTall", 4, s.height * 0.4); lim("capWide", 10, s.width * 0.9); lim("shoulder", s.height * 0.2, s.height - s.capTall - 24); lim("labelHigh", 12, s.shoulder); lim("labelLow", 4, s.labelHigh - 6);
    s.depth = (SPEC.depth * s.width) / SPEC.width;
    if (photo) Object.assign(s, { drip: false, peel: false, dent: 0, brand: "", line: "", small: "", amount: "", labelColor: "#8b8f93", accent: "#a4a8ab", bodyColor: photo.color ?? "#b9b9b4" });
    return s;
  }
  function drawModel() {
    build();
    const wantW = Math.round(side.clientWidth * Math.min(2, devicePixelRatio || 1)), wantH = Math.round(wantW * 1.25);
    if (wantW && side.width !== wantW) { side.width = wantW; side.height = wantH; }
    const tall = photo ? facts.y : Math.max(facts.y, SPEC.height * MM), reach = Math.hypot(facts.x, facts.z) / 2, half = Math.tan((cam.fov / 2) * Math.PI / 180), d = Math.max((tall * 0.64) / half, (reach * 1.16) / (half * 0.8)) + reach;
    cam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, tall * 0.48 + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(0, tall * 0.48, 0);
    scene.fog.near = d * 1.4; scene.fog.far = d * 4;
    booth.shoot(scene, cam, side);
  }

  /* Picture with its highlight */
  const layer = canvasOf(W / 2, H / 2);
  function highlight(x, line) {
    const { w, h, part, pos } = map, l = readable(layer), img = l.createImageData(w, h), on = new Uint8Array(w * h);
    let n = 0;
    for (let i = 0; i < w * h; i++) if (part[i] && line.at(part[i], pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])) { on[i] = 1; n++; }
    if (!n) return 0;
    for (let y = 0, i = 0; y < h; y++) for (let c = 0; c < w; c++, i++) {
      const q = i * 4;
      if (!on[i]) { img.data[q + 3] = 105; continue; }
      const edge = c < 2 || y < 2 || c > w - 3 || y > h - 3 || !on[i - 1] || !on[i + 1] || !on[i - w] || !on[i + w] || !on[i - 2] || !on[i + 2] || !on[i - 2 * w] || !on[i + 2 * w];
      if (edge) img.data.set([255, 212, 0, 255], q);
    }
    l.putImageData(img, 0, 0);
    x.drawImage(layer, 0, 0, W, H);
    return n;
  }
  function span(x, a, b, color, text, live) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    for (const [w, c] of [[7, "rgba(0,0,0,.65)"], [3.4, color]]) {
      x.strokeStyle = c; x.lineWidth = w; x.lineCap = "round"; x.beginPath(); x.moveTo(...a); x.lineTo(...b);
      for (const p of [a, b]) { x.moveTo(p[0] + nx * 13, p[1] + ny * 13); x.lineTo(p[0] - nx * 13, p[1] - ny * 13); }
      x.stroke();
    }
    if (text) {
      x.font = `600 ${live ? 27 : 23}px "IBM Plex Sans", Arial, sans-serif`; x.textBaseline = "middle"; x.textAlign = "center";
      const tw = x.measureText(text).width + 18, tx = Math.max(tw / 2 + 6, Math.min(W - tw / 2 - 6, (a[0] + b[0]) / 2 + (Math.abs(dy) > Math.abs(dx) ? -tw / 2 - 16 : 0))), ty = Math.max(24, Math.min(H - 24, (a[1] + b[1]) / 2 + (Math.abs(dy) > Math.abs(dx) ? 0 : -30)));
      x.fillStyle = color; x.beginPath(); x.roundRect(tx - tw / 2, ty - 19, tw, 38, 10); x.fill(); x.fillStyle = "#141414"; x.fillText(text, tx, ty + 1);
    }
  }
  function drawPicture() {
    const x = view.getContext("2d");
    x.drawImage(photo ? photo.canvas : clean, 0, 0);
    if (state.mode === "read" && !photo) { const l = ROWS.find((q) => q.id === (hover ?? picked)); if (l) highlight(x, l); }
    if (state.mode === "hand") {
      for (const l of NUMS) if (hand.spans[l.id] && l.id !== target) span(x, ...hand.spans[l.id], "rgba(255,255,255,.75)", "");
      span(x, ...hand.known, "#8fd3ff", `${num(hand.knownMm)} mm known`);
      const s = hand.spans[target], l = NUMS.find((q) => q.id === target);
      if (s) span(x, ...s, "#ffd400", `${num(measured(l), 1)} mm`, true);
      if (drag) loupe(x, drag.p);
    }
  }
  function loupe(x, p) {
    const R = 96, cx = p[0] < W / 2 ? W - R - 14 : R + 14, cy = R + 60;
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
    x.drawImage(photo ? photo.canvas : clean, p[0] - R / 3, p[1] - R / 3, (R * 2) / 3, (R * 2) / 3, cx - R, cy - R, R * 2, R * 2);
    x.strokeStyle = "#ffd400"; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 18, cy); x.lineTo(cx + 18, cy); x.moveTo(cx, cy - 18); x.lineTo(cx, cy + 18); x.stroke();
    x.restore(); x.strokeStyle = "#fff"; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
  }

  /* Middle column */
  let lineButtons = [], outs = {}, why = null;
  function showRead() {
    lineButtons = [];
    why = el("p", { className: "why" });
    const list = el("div", { className: "spec" }, el("div", { className: "head" }, el("h3", { textContent: "Spec" }), el("span", { className: "pt-sample", textContent: "Sample spec, written by hand. No AI ran" })));
    for (const l of LINES) {
      if (!l.id) { list.append(el("h4", { textContent: l[0] })); continue; }
      const [kind, text] = HOW[l.how], b = el("button", { type: "button", className: "line", ariaLabel: `${l.key}: ${l.num ? `${num(SPEC[l.num])} mm` : l.text}. ${text}` }, el("span", { textContent: l.key }), el("span", { textContent: l.num ? num(SPEC[l.num]) : l.text }), tag(kind, text));
      b.line = l;
      b.addEventListener("click", () => { picked = l.id; hover = null; refresh(); });
      lineButtons.push(b);
      list.append(b);
    }
    mid.replaceChildren(list);
  }
  function showHand() {
    outs = {};
    const known = el("input", { type: "number", min: 1, max: 5000, step: "any", value: hand.knownMm, ariaLabel: "Known length in mm", style: "width:90px" });
    known.addEventListener("input", () => { const v = Number(known.value); if (v > 0) { hand.knownMm = v; queue(); } });
    const knownBtn = el("button", { type: "button", textContent: "Mark the known length" });
    knownBtn.addEventListener("click", () => { target = "known"; refresh(); });
    outs.known = knownBtn;
    const rows = NUMS.map((l) => {
      const pick = el("button", { type: "button", className: "pickrow", textContent: l.key }), input = el("input", { type: "number", min: 0, step: "any", ariaLabel: `${l.key} in mm`, placeholder: "–" }), truth = el("td", { className: "num" }), off = el("td", { className: "num" });
      pick.addEventListener("click", () => { target = l.id; refresh(); });
      input.addEventListener("input", () => { const v = parseFloat(input.value); if (v > 0) hand.typed[l.id] = v; else delete hand.typed[l.id]; queue(); });
      outs[l.id] = { pick, input, truth, off };
      return el("tr", {}, el("th", { scope: "row", style: "padding:2px 0" }, pick), el("td", { className: "num" }, input), truth, off);
    });
    const clear = el("button", { type: "button", textContent: "Clear my numbers" });
    clear.addEventListener("click", () => { hand.spans = {}; hand.typed = {}; target = "height"; refresh(); });
    mid.replaceChildren(el("div", { className: "measure" },
      el("h3", { textContent: "Measure on the picture" }),
      el("p", { className: "fine", textContent: photo ? "First drag along something whose real length you know, and type that length. Then pick a row and drag across the picture." : "The blue line is already on the printed scale card, and the first row is measured as an example. Pick a row, then drag across the picture from end to end. True is the detailed model's own size." }),
      el("div", { className: "bar" }, knownBtn, el("label", { className: "bar", style: "font-size:14px;color:var(--mute)" }, known, "mm long")),
      el("div", { className: "pt-scroll" }, el("table", { className: "pt-table" }, el("thead", {}, el("tr", {}, el("th", { textContent: "mm" }), el("th", { className: "num", textContent: "You" }), el("th", { className: "num", textContent: photo ? "" : "True" }), el("th", { className: "num", textContent: photo ? "" : "Off by" }))), el("tbody", {}, ...rows))),
      el("div", { className: "bar" }, clear),
      outs.note = el("p", { className: "fine" })));
  }
  function refresh() {
    if (dead) return;
    const handMode = state.mode === "hand";
    wrap.classList.toggle("hand", handMode);
    view.style.cursor = handMode ? "crosshair" : photo ? "" : "pointer";
    view.style.touchAction = handMode ? "none" : "";
    if (shown !== state.mode + !!photo) { shown = state.mode + !!photo; if (handMode) showHand(); else showRead(); }
    drawPicture(); drawModel();
    if (handMode) {
      outs.known.setAttribute("aria-pressed", target === "known");
      const k = scale();
      let n = 0;
      for (const l of NUMS) {
        const o = outs[l.id], v = measured(l);
        if (v) n++;
        o.pick.setAttribute("aria-pressed", target === l.id);
        if (document.activeElement !== o.input) o.input.value = v ? v.toFixed(1) : "";
        o.truth.textContent = photo ? "" : num(SPEC[l.num]);
        o.off.textContent = !photo && v ? `${v >= SPEC[l.num] ? "+" : "−"}${num(Math.abs(v / SPEC[l.num] - 1) * 100, 1)}%` : "";
      }
      outs.note.textContent = `${num(k, 2)} picture pixels per mm, from your known length. ${n} of ${NUMS.length} measured; the model uses the sample's numbers for the rest. Depth is always the sample's proportion, since one picture can't give it.`;
    } else {
      for (const b of lineButtons) b.setAttribute("aria-pressed", b.line.id === picked);
      const l = ROWS.find((q) => q.id === picked), any = !photo && l && l.at !== undefined && ["wall", "age"].includes(l.id);
      why.textContent = l ? `${l.why}${any ? " So nothing lights up." : ""}` : "";
      lineButtons.find((b) => b.line === l)?.after(why);
    }
    stamp.textContent = photo ? "Your photo, only in this page" : "Stand-in, not a photo";
    capL.replaceChildren(el("b", { textContent: photo ? "Your photo. " : "Picture in. " }), photo ? "Read in this browser, never uploaded." : `Rendered from a ${num(fineTris)} triangle model.`);
    capR.replaceChildren(el("b", { textContent: "Spec out, built. " }), `${num(facts.tris)} triangles, ${num(facts.x * 1000)} × ${num(facts.y * 1000)} × ${num(facts.z * 1000)} mm.`, handMode && photo ? " Colors and label are placeholders." : "");
    back.style.display = photo ? "" : "none";
    fileNote.textContent = fileNote.dataset.error || (photo ? state.mode === "read" ? "The sample spec is about the stand-in, so nothing lights up in your photo. Switch to Measure by hand." : "The model is always this bottle's shape. Only the numbers come from your photo." : "No photo is loaded. One you choose is read in this page and never uploaded. Include something of known length, as close to the object's distance as you can.");
  }
  let shown = "";
  const queue = oncePerFrame(refresh);

  /* Input on the picture */
  const spot = (e) => { const r = view.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  const find = (p) => {
    if (photo) return null;
    const i = Math.floor(p[1] / 2) * map.w + Math.floor(p[0] / 2), part = map.part[i];
    if (!part || part === 3) return null;
    // The most specific line here, by how much of the picture it covers
    const hit = ROWS.filter((l) => l.at(part, map.pos[i * 3], map.pos[i * 3 + 1], map.pos[i * 3 + 2]));
    return hit.sort((a, b) => area(a) - area(b))[0]?.id ?? null;
  };
  const areas = new Map();
  const area = (l) => { if (!areas.has(l.id)) { let n = 0; for (let i = 0; i < map.part.length; i += 7) if (map.part[i] && l.at(map.part[i], map.pos[i * 3], map.pos[i * 3 + 1], map.pos[i * 3 + 2])) n++; areas.set(l.id, n); } return areas.get(l.id); };
  view.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    const p = spot(e);
    if (state.mode === "read") { const id = find(p); if (id) { picked = id; refresh(); } return; }
    e.preventDefault();
    const old = target === "known" ? hand.known : hand.spans[target], grab = old?.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 26) ?? -1;
    drag = grab >= 0 ? { pts: old, i: grab, p } : { pts: [p, [...p]], i: 1, p };
    if (grab < 0) { if (target === "known") hand.known = drag.pts; else { hand.spans[target] = drag.pts; delete hand.typed[target]; } }
    view.setPointerCapture(e.pointerId);
    queue();
  });
  view.addEventListener("pointermove", (e) => { if (!drag) return; const p = spot(e).map((v, k) => Math.max(0, Math.min(k ? H : W, v))); drag.pts[drag.i] = p; drag.p = p; queue(); });
  for (const t of ["pointerup", "pointercancel"]) view.addEventListener(t, () => {
    if (!drag) return;
    if (Math.hypot(drag.pts[0][0] - drag.pts[1][0], drag.pts[0][1] - drag.pts[1][1]) < 6) { if (target !== "known") delete hand.spans[target]; else hand.known[1] = [drag.pts[0][0], drag.pts[0][1] - 60]; }
    drag = null; queue();
  });
  // Turning the model
  let turn = null;
  side.tabIndex = 0; side.setAttribute("role", "img"); side.setAttribute("aria-label", "The model built from the spec. Drag, or use the arrow keys, to turn it."); side.style.cursor = "grab"; side.style.touchAction = "pan-y";
  side.addEventListener("pointerdown", (e) => { if (!e.button) { turn = [e.clientX, e.clientY]; side.setPointerCapture(e.pointerId); } });
  side.addEventListener("pointermove", (e) => { if (!turn) return; yaw -= (e.clientX - turn[0]) * 0.01; pitch = Math.max(-0.05, Math.min(1.2, pitch + (e.clientY - turn[1]) * 0.01)); turn = [e.clientX, e.clientY]; queue(); });
  for (const t of ["pointerup", "pointercancel"]) side.addEventListener(t, () => { turn = null; });
  side.addEventListener("keydown", (e) => { const k = { ArrowLeft: 0.15, ArrowRight: -0.15 }[e.key]; if (k) { e.preventDefault(); yaw += k; queue(); } });

  file.addEventListener("change", async () => {
    const f = file.files[0];
    if (!f) return;
    delete fileNote.dataset.error;
    try {
      const bitmap = await createImageBitmap(f), c = canvasOf(W, H), x = readable(c), k = Math.min(W / bitmap.width, H / bitmap.height);
      x.fillStyle = "#222"; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = "high";
      x.drawImage(bitmap, (W - bitmap.width * k) / 2, (H - bitmap.height * k) / 2, bitmap.width * k, bitmap.height * k);
      bitmap.close();
      if (dead) return;
      const d = x.getImageData(W / 2 - 20, H / 2 - 20, 40, 40).data, m = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let q = 0; q < 3; q++) m[q] += d[i + q] / (d.length / 4);
      photo = { canvas: c, color: `rgb(${m.map(Math.round)})` };
      hand = { known: [[W * 0.12, H * 0.9], [W * 0.12, H * 0.7]], knownMm: 100, spans: {}, typed: {} };
      target = "known"; shown = "";
      const go = [...root.closest("dialog,.app").querySelectorAll(".pt-knobs button")].find((b) => b.textContent === "Measure by hand");
      if (state.mode !== "hand" && go) go.click(); else refresh();
    } catch (err) { console.warn(err); photo = null; fileNote.dataset.error = "That file couldn't be used. Try a JPEG or PNG."; refresh(); }
  });
  back.addEventListener("click", () => { photo = null; hand = null; target = "height"; file.value = ""; delete fileNote.dataset.error; shootStandIn(); refresh(); });

  const watch = new ResizeObserver(queue);
  watch.observe(wrap);
  refresh();
  return {
    update(_, k) { if (k === "card" && !photo) { shootStandIn(); areas.clear(); } queue(); },
    dispose() { dead = true; queue.stop(); watch.disconnect(); disposeScene(studio.scene); disposeScene(scene); booth.free(); },
  };
}

const lesson = {
  id: "photo-to-spec",
  title: "Photo-to-spec",
  intro: "One picture, the spec taken from it, and the model built from that spec. No AI runs here and there is no photo: the picture is rendered from a detailed model and the spec was written by hand. You can load a real photo and measure it yourself.",
  look: "Pick a line of the spec, or click the bottle. Which lines point at something you can see, and which point at nothing? Then measure by hand, and move the scale card closer to the camera: what happens to every number? What would you ask for in a second photo?",
  controls: [
    { key: "mode", label: "Do", type: "choice", value: "read", options: [["read", "Read the spec"], ["hand", "Measure by hand"]] },
    { key: "card", label: "Scale card", type: "choice", value: "beside", options: [["beside", "Beside the bottle"], ["near", "Closer to the camera"]] },
  ],
  body,
};

function picture() {
  const booth = makeBooth(), studio = makeStudio(), c = canvasOf(640, 800), out = canvasOf(640, 400), x = out.getContext("2d");
  studio.scene.environment = booth.env;
  booth.shoot(studio.scene, studio.camera, c);
  x.fillStyle = "#e9e8e3"; x.fillRect(0, 0, 640, 400);
  x.drawImage(c, 40, 60, 560, 700, 0, 0, 320, 400);
  // The bottle's spec, as lines
  x.fillStyle = "#16181c"; x.font = "700 25px Arial"; x.textBaseline = "middle";
  [["height", "240 mm"], ["width", "104 mm"], ["cap", "39 mm"], ["body", "yellow"], ["label", "peeled"], ["dent", "5 mm"]].forEach(([a, b], i) => {
    const y = 110 + i * 46;
    if (i === 2) { x.fillStyle = "#ffd400"; x.fillRect(330, y - 21, 300, 42); x.fillStyle = "#16181c"; }
    x.textAlign = "left"; x.font = "400 25px Arial"; x.fillText(a, 344, y); x.textAlign = "right"; x.font = "700 25px Arial"; x.fillText(b, 618, y);
  });
  const ring = (w, s) => { x.strokeStyle = s; x.lineWidth = w; x.beginPath(); x.roundRect(98, 40, 92, 62, 8); x.stroke(); };
  ring(8, "rgba(0,0,0,.5)"); ring(5, "#ffd400");
  x.fillStyle = "rgba(20,20,20,.85)"; x.beginPath(); x.roundRect(8, 8, 108, 32, 16); x.fill();
  x.fillStyle = "#fff"; x.font = "600 19px Arial"; x.textAlign = "center"; x.fillText("Stand-in", 62, 25);
  disposeScene(studio.scene); booth.free();
  return out.toDataURL("image/jpeg", 0.9);
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, still, lesson);
}
