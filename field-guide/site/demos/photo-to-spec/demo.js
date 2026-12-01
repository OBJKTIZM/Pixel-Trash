/* Photo to spec: a stand-in picture, a sample spec whose lines point back into the picture, and the model built from it.
   Or a photo from this computer, measured by hand. Every value in the spec belongs to the picture and the model beside it,
   so the three are drawn as one sheet. */
import * as THREE from "three";
import { countMesh } from "../../app/viewer.js";
import { contactPatch, disposeScene, el, fbm, makeBooth, rng, sun } from "../../app/booth.js";
import { createFlat, createWindows } from "../../app/windows.js";
import { canvasOf, develop, measure, num, readable, shadows, textureOf, toPixel } from "../../examples/lib/b17-kit.js";
import { SPEC, buildOil } from "../../examples/lib/b17-oil.js";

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
const HOW = { seen: "In the picture", read: "Read off it", guess: "A guess" };

const CSS = `
.ps-room{position:absolute;inset:0 0 6px;container-type:size}
.ps-sheet{height:100%;display:grid;grid-template-columns:min(37cqw,calc((100cqh - 64px)*.8)) minmax(0,.62fr) minmax(0,1fr);gap:24px}
.ps-pic{min-height:0;min-width:0;order:-1}.ps-pic .win.flat>canvas{flex:none;aspect-ratio:4/5;height:auto}
.ps-pic.hand canvas{cursor:crosshair;touch-action:none}
.ps-model{min-height:0;min-width:0}
.ps-list{min-height:0;overflow:auto;scrollbar-width:thin;display:grid;grid-template-columns:max-content minmax(0,1fr) max-content;column-gap:12px;align-content:start;font-size:13px;line-height:1.35}
.ps-list h3{grid-column:1/-1;font:inherit;color:var(--faint);margin:9px 0 1px;padding:0 8px}.ps-list h3:first-child{margin-top:0}
.ps-sheet .ps-line{grid-column:1/-1;display:grid;grid-template-columns:subgrid;align-items:baseline;padding:3px 8px;text-align:left;color:var(--mute);font-variant-numeric:tabular-nums}
.ps-line span:nth-child(2){color:var(--soft);overflow-wrap:anywhere}
.ps-line span:nth-child(3){font-size:12px;color:var(--faint)}
.ps-line .ps-guess{color:light-dark(#6f4f00,#f0cf6f)!important}
.ps-sheet .ps-line:hover,.ps-sheet .ps-line[aria-pressed=true]{background:var(--on);color:var(--ink)}
.ps-sheet .ps-line.ps-hand{grid-template-columns:minmax(0,2fr) repeat(3,minmax(0,1fr))}.ps-line.ps-hand span:not(:first-child){text-align:right;font-size:13px;color:var(--soft)}
@media(max-width:760px){.ps-room{position:static;container-type:inline-size}.ps-sheet{display:flex;flex-direction:column}.ps-list{margin:16px 0;overflow:visible}}`;

/* ---------- The lesson ---------- */
async function start(state, kit) {
  const booth = makeBooth(), studio = makeStudio(), big = canvasOf(W * 2, H * 2), clean = canvasOf(W, H);
  studio.scene.environment = booth.env;
  let map = null, photo = null, picked = "height", hover = null, drag = null, hand = null, toPage = new DOMMatrix(), seen = [0, 0, W, H], fine = 1;      // seen: the part in view. fine: one drawn unit, smaller when zoomed in

  function shootStandIn() {
    studio.place(state.card);
    booth.shoot(studio.scene, studio.camera, big);
    const x = readable(clean); x.imageSmoothingQuality = "high"; x.clearRect(0, 0, W, H); x.drawImage(big, 0, 0, W, H);
    develop(clean, { vignette: 0.36, grain: 8, tint: [1.03, 1, 0.94] });
    map = locate(booth, studio);
    const { x: cx, z } = studio.card.position, top = toPixel(studio.camera, [cx, CARD * MM, z + 0.0006], W, H), low = toPixel(studio.camera, [cx, 0, z + 0.0006], W, H);
    const eg = [[0.001, 0, 0.026], [-0.019, SPEC.height * MM, 0.012]].map((q) => toPixel(studio.camera, q, W, H));
    hand = { spans: hand?.spans ?? { height: [eg[0], [eg[0][0] - 6, eg[1][1]]] }, known: [low, top] };
  }
  shootStandIn();
  const fineTris = countMesh(studio.bottle).tris;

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
  const scale = () => Math.hypot(hand.known[1][0] - hand.known[0][0], hand.known[1][1] - hand.known[0][1]) / (state.known || 1);      // pixels per mm
  const measured = (l) => { const s = hand.spans[l.id], k = scale(); return s && k ? Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) / k : null; };
  function specNow() {
    const s = { ...SPEC };
    if (state.mode === "hand") for (const l of NUMS) { const v = measured(l); if (v) s[l.num] = v; }
    const lim = (k, a, b) => { s[k] = Math.min(b, Math.max(a, s[k])); };
    lim("height", 40, 900); lim("width", 20, 500); lim("capTall", 4, s.height * 0.4); lim("capWide", 10, s.width * 0.9); lim("shoulder", s.height * 0.2, s.height - s.capTall - 24); lim("labelHigh", 12, s.shoulder); lim("labelLow", 4, s.labelHigh - 6);
    s.depth = (SPEC.depth * s.width) / SPEC.width;
    if (photo) Object.assign(s, { drip: false, peel: false, dent: 0, brand: "", line: "", small: "", amount: "", labelColor: "#8b8f93", accent: "#a4a8ab", bodyColor: photo.color ?? "#b9b9b4" });
    return s;
  }
  function drawModel(c, look) {
    build();
    const aspect = c.width / c.height, yaw = -look.yaw, { pitch } = look;
    const tall = photo ? facts.y : Math.max(facts.y, SPEC.height * MM), reach = Math.hypot(facts.x, facts.z) / 2, half = Math.tan((cam.fov / 2) * Math.PI / 180), d = Math.max((tall * 0.64) / half, (reach * 1.16) / (half * aspect)) + reach;
    cam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, tall * 0.48 + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(0, tall * 0.48, 0);
    scene.fog.near = d * 1.4; scene.fog.far = d * 4;
    booth.shoot(scene, cam, c);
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
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, f = fine, nx = (-dy / len) * 13 * f, ny = (dx / len) * 13 * f;
    for (const [w, c] of [[7, "rgba(0,0,0,.65)"], [3.4, color]]) {
      x.strokeStyle = c; x.lineWidth = w * f; x.lineCap = "round"; x.beginPath(); x.moveTo(...a); x.lineTo(...b);
      for (const p of [a, b]) { x.moveTo(p[0] + nx, p[1] + ny); x.lineTo(p[0] - nx, p[1] - ny); }
      x.stroke();
    }
    if (text) {
      x.font = `600 ${(live ? 27 : 23) * f}px "IBM Plex Sans", Arial, sans-serif`; x.textBaseline = "middle"; x.textAlign = "center";
      const tall = Math.abs(dy) > Math.abs(dx), tw = x.measureText(text).width + 18 * f, keep = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const tx = keep((a[0] + b[0]) / 2 + (tall ? -tw / 2 - 16 * f : 0), seen[0] + tw / 2 + 6 * f, seen[2] - tw / 2 - 6 * f), ty = keep((a[1] + b[1]) / 2 + (tall ? 0 : -30 * f), seen[1] + 24 * f, seen[3] - 24 * f);
      x.fillStyle = color; x.beginPath(); x.roundRect(tx - tw / 2, ty - 19 * f, tw, 38 * f, 10 * f); x.fill(); x.fillStyle = "#141414"; x.fillText(text, tx, ty + f);
    }
  }
  function drawPicture(x, w, h) {
    const k = Math.min(w / W, h / H);
    x.translate((w - W * k) / 2, 0); x.scale(k, k);
    toPage = x.getTransform();
    const back = toPage.inverse(), a = back.transformPoint({ x: 0, y: 0 }), b = back.transformPoint({ x: x.canvas.width, y: x.canvas.height });
    seen = [Math.max(0, a.x), Math.max(0, a.y), Math.min(W, b.x), Math.min(H, b.y)];
    fine = Math.min(1, (b.x - a.x) / (w / k));
    x.imageSmoothingQuality = "high";
    x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
    x.drawImage(photo ? photo.canvas : clean, 0, 0);
    if (state.mode === "read" && !photo) { const l = ROWS.find((q) => q.id === (hover ?? picked)); if (l) highlight(x, l); }
    if (state.mode === "hand") {
      for (const l of NUMS) if (hand.spans[l.id] && l.id !== state.target) span(x, ...hand.spans[l.id], "rgba(255,255,255,.75)", "");
      span(x, ...hand.known, "#8fd3ff", `${num(state.known)} mm known`);
      const s = hand.spans[state.target], l = NUMS.find((q) => q.id === state.target);
      if (s) span(x, ...s, "#ffd400", `${num(measured(l), 1)} mm`, true);
      if (drag && fine > 0.6) loupe(x, drag.p);      // not needed when zoomed in
    }
    x.restore();
  }
  function loupe(x, p) {
    const R = 96, cx = p[0] < W / 2 ? W - R - 14 : R + 14, cy = R + 60;
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
    x.drawImage(photo ? photo.canvas : clean, p[0] - R / 3, p[1] - R / 3, (R * 2) / 3, (R * 2) / 3, cx - R, cy - R, R * 2, R * 2);
    x.strokeStyle = "#ffd400"; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 18, cy); x.lineTo(cx + 18, cy); x.moveTo(cx, cy - 18); x.lineTo(cx, cy + 18); x.stroke();
    x.restore(); x.strokeStyle = "#fff"; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
  }

  /* The sheet */
  const pic = el("div", { className: "ps-pic" }), list = el("div", { className: "ps-list", role: "group", ariaLabel: "Spec" }), model3 = el("div", { className: "ps-model" });
  let flat = null, windows = null, built = "", buttons = new Map();
  const NO_PLACE = ["wall", "age"];
  function why() {
    if (photo) return state.mode === "read" ? "The sample spec is about the stand-in, so nothing lights up in your photo." : "Read in this browser, never uploaded.";
    const l = ROWS.find((q) => q.id === (hover ?? picked));
    return state.mode === "read" && l ? `${l.key}: ${l.why}${NO_PLACE.includes(l.id) ? " So nothing lights up." : ""}` : "";
  }
  function line(id, cells, how) {
    const b = el("button", { type: "button", className: `ps-line${how ? "" : " ps-hand"}` }, ...cells.map((t) => el("span", {}, t)));
    if (how === "guess") b.lastChild.className = "ps-guess";
    b.addEventListener("click", () => { if (how) picked = id; else kit.set({ target: id }); hover = null; sheet(); kit.refresh(); });
    if (how) {
      b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hover = id; look(); } });
      b.addEventListener("pointerleave", () => { if (hover === id) { hover = null; look(); } });
    }
    buttons.set(id, b);
    return b;
  }
  function fill() {
    const now = state.mode + !!photo;
    if (now === built) return;
    built = now; buttons = new Map();
    if (state.mode === "read") return list.replaceChildren(...LINES.map((l) => (l.id ? line(l.id, [l.key, l.num ? num(SPEC[l.num]) : l.text, HOW[l.how]], l.how) : el("h3", { textContent: l[0] }))));
    const head = el("div", { className: "ps-line ps-hand" }, ...["In mm", "You", ...(photo ? ["", ""] : ["True", "Off by"])].map((t) => el("span", {}, t)));
    list.replaceChildren(head, line("known", ["known length", "", "", ""]), ...NUMS.map((l) => line(l.id, [l.key, "", "", ""])));
  }
  function sheet() {
    fill();
    for (const [id, b] of buttons) b.setAttribute("aria-pressed", id === (state.mode === "read" ? picked : state.target));
    if (state.mode === "hand") {
      buttons.get("known").children[1].textContent = num(state.known);
      for (const l of NUMS) {
        const v = measured(l), [, you, truth, off] = buttons.get(l.id).children;
        you.textContent = v ? num(v, 1) : "none";
        truth.textContent = photo ? "" : num(SPEC[l.num]);
        off.textContent = !photo && v ? `${v >= SPEC[l.num] ? "+" : "−"}${num(Math.abs(v / SPEC[l.num] - 1) * 100, 1)}%` : "";
      }
    }
    pic.classList.toggle("hand", state.mode === "hand");
  }
  const look = () => flat?.refresh();      // the picture and the words under it

  /* Input on the picture */
  const spot = (e) => { const r = flat.canvas.getBoundingClientRect(), p = toPage.inverse().transformPoint({ x: ((e.clientX - r.left) / r.width) * flat.canvas.width, y: ((e.clientY - r.top) / r.height) * flat.canvas.height }); return [p.x, p.y]; };
  const inside = (p) => p[0] >= 0 && p[1] >= 0 && p[0] < W && p[1] < H;
  const find = (p) => {
    if (photo || !inside(p)) return null;
    const i = Math.floor(p[1] / 2) * map.w + Math.floor(p[0] / 2), part = map.part[i];
    if (!part || part === 3) return null;
    // The most specific line here, by how much of the picture it covers
    const hit = ROWS.filter((l) => l.at(part, map.pos[i * 3], map.pos[i * 3 + 1], map.pos[i * 3 + 2]));
    return hit.sort((a, b) => area(a) - area(b))[0]?.id ?? null;
  };
  const areas = new Map();
  const area = (l) => { if (!areas.has(l.id)) { let n = 0; for (let i = 0; i < map.part.length; i += 7) if (map.part[i] && l.at(map.part[i], map.pos[i * 3], map.pos[i * 3 + 1], map.pos[i * 3 + 2])) n++; areas.set(l.id, n); } return areas.get(l.id); };

  // Measuring takes the drag before the zoom does, so scrolling still zooms.
  let pressed = null, waiting = 0;
  const soon = () => { waiting ||= requestAnimationFrame(() => { waiting = 0; sheet(); look(); kit.refresh(); }); };
  pic.addEventListener("pointerdown", (e) => {
    if (e.button || e.target !== flat.canvas) return;
    pressed = [e.clientX, e.clientY];
    if (state.mode !== "hand" || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    const p = spot(e);
    if (!inside(p)) return;
    const target = state.target, old = target === "known" ? hand.known : hand.spans[target], grab = old?.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 26 * fine) ?? -1;
    drag = grab >= 0 ? { pts: old, i: grab, p } : { pts: [p, [...p]], i: 1, p };
    if (grab < 0) { if (target === "known") hand.known = drag.pts; else hand.spans[target] = drag.pts; }
    pic.setPointerCapture(e.pointerId);
    soon();
  }, true);
  pic.addEventListener("pointermove", (e) => {
    if (!drag) return;
    e.stopPropagation();
    const p = spot(e).map((v, k) => Math.max(0, Math.min(k ? H : W, v))); drag.pts[drag.i] = p; drag.p = p; soon();
  }, true);
  for (const t of ["pointerup", "pointercancel"]) pic.addEventListener(t, (e) => {
    if (drag) {
      if (Math.hypot(drag.pts[0][0] - drag.pts[1][0], drag.pts[0][1] - drag.pts[1][1]) < 6 * fine) { if (state.target !== "known") delete hand.spans[state.target]; else hand.known[1] = [drag.pts[0][0], drag.pts[0][1] - 60]; }
      drag = null; soon();
    } else if (pressed && t === "pointerup" && state.mode === "read" && Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) < 5) {
      const id = find(spot(e));
      if (id) { picked = id; sheet(); buttons.get(id)?.scrollIntoView({ block: "nearest" }); look(); }
    }
    pressed = null;
  }, true);

  /* A photo from this computer */
  async function useFile(f, say) {
    try {
      const bitmap = await createImageBitmap(f), c = canvasOf(W, H), x = readable(c), k = Math.min(W / bitmap.width, H / bitmap.height);
      x.fillStyle = "#222"; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = "high";
      x.drawImage(bitmap, (W - bitmap.width * k) / 2, (H - bitmap.height * k) / 2, bitmap.width * k, bitmap.height * k);
      bitmap.close();
      const d = x.getImageData(W / 2 - 20, H / 2 - 20, 40, 40).data, m = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let q = 0; q < 3; q++) m[q] += d[i + q] / (d.length / 4);
      photo = { canvas: c, color: `rgb(${m.map(Math.round)})` };
      hand = { known: [[W * 0.12, H * 0.9], [W * 0.12, H * 0.7]], spans: {} };
      kit.set({ mode: "hand", target: "known" });
      showPicture();
      say("Drag along something whose real length you know and set that length. Then pick a row and drag again. The model is always this bottle's shape. Only the numbers come from your photo.");
    } catch (err) { console.warn(err); say("That file couldn't be used. Try a JPEG or PNG."); }
    soon();
  }

  const DO = {
    photo() {
      const input = el("input", { type: "file", accept: "image/*" });
      input.addEventListener("change", () => { if (input.files[0]) useFile(input.files[0], kit.say); });
      input.click();
    },
    back() { if (!photo) return kit.say("The stand-in is already there."); photo = null; hand = null; kit.set({ target: "height", known: CARD }); shootStandIn(); showPicture(); kit.say(""); },
    clear() { hand.spans = {}; kit.set({ target: "height", mode: "hand" }); },
  };
  // A new picture starts unzoomed.
  function showPicture() {
    flat?.dispose();
    flat = createFlat(pic, { label: () => (photo ? "Your photo, only in this page" : "Picture in: a stand-in, not a photo"), lines: () => [why() || `Rendered from a ${num(fineTris)} triangle model.`], draw: drawPicture });
  }
  return {
    css: CSS,
    mount(box) {
      const room = el("div", { className: "ps-room" }, el("div", { className: "ps-sheet" }, model3, pic, list));
      box.append(room);
      sheet();
      build();
      showPicture();
      windows = createWindows(model3, [{ windows: [{ label: "Spec out, built", lines: () => (build(), `${num(facts.tris)} triangles, ${num(facts.x * 1000)} × ${num(facts.y * 1000)} × ${num(facts.z * 1000)} mm.${state.mode === "hand" && photo ? " Colors and label are placeholders." : ""}`), aspect: 0.8, draw: drawModel }] }], { look: { yaw: -0.35, pitch: 0.2 }, lo: -0.05, hi: 1.2 });
    },
    refresh() { sheet(); look(); windows?.refresh(); },
    draw: () => windows?.draw(),
    update(k) {
      if (k === "card" && !photo) { shootStandIn(); areas.clear(); }
      if (k === "target" || k === "known") kit.set({ mode: "hand" });
      DO[k]?.();
      soon();
    },
    numbers: () => (state.mode === "read" ? Object.entries(HOW).map(([k, t]) => [t, `${ROWS.filter((l) => l.how === k).length} of ${ROWS.length} lines`])
      : [["Pixels per mm", num(scale(), 2)], ["Measured", `${NUMS.filter((l) => measured(l)).length} of ${NUMS.length}`], ["The rest", "the sample's numbers"]]),
  };
}

export default {
  title: "Photo-to-spec",
  intro: "One picture, the spec taken from it, and the model built from that spec. No AI runs here, and there is no photo: the picture is rendered from a detailed model.",
  about: "A photo with something of known length in it can give an item's sizes, colors and wear. Not every line of a spec can be seen, so each is marked as in the picture, read off it, or a guess. A scale card at a different distance throws off every size, and one photo can't give depth.",
  sample: "Sample spec, written by hand",
  notes: "To measure, pick a row and drag across the picture from end to end; scroll to zoom in. The blue line starts on the printed scale card, and the height is measured as an example. True is the detailed model's own size. Depth is always the sample's proportion, since one picture can't give it. Your own photo is read in this page and never uploaded. Include something of known length, as close to the object's distance as you can.",
  tools: [
    { key: "mode", label: "Do", type: "choice", value: "read", options: [["read", "Read the spec"], ["hand", "Measure by hand"]] },
    { key: "card", label: "Scale card", type: "choice", value: "beside", options: [["beside", "Beside the bottle"], ["near", "Closer to the camera"]] },
    { key: "target", label: "Measure", type: "choice", value: "height", options: [["known", "Known length"], ...NUMS.map((l) => [l.id, l.key.replace("starts at", "")])] },
    { key: "known", label: "Known length", type: "slider", min: 10, max: 300, step: 1, unit: "mm", value: CARD },
    { key: "clear", label: "Clear my numbers", type: "action" },
    { key: "photo", label: "Load your own photo", type: "action" },
    { key: "back", label: "Use the stand-in", type: "action" },
  ],
  start,
};
