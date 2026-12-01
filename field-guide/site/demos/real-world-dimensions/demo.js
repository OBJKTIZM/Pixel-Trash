/* Real-world dimensions: a 12 oz can at true size on this screen, where each number came from, and what wrong numbers look like. */
import * as THREE from "three";
import { loadTestModel } from "../../app/engine.js";
import { disposeScene, makeBooth, sun } from "../../app/booth.js";
import { toScreen } from "../../examples/lib/b06-kit.js";
import { buildEraCan } from "../../examples/lib/b11-cans.js";
import { V, canvasOf, num, remember, shadows } from "../../examples/lib/b17-kit.js";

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
    turn(a) { if (now) now.rotation.y = a; },
    // Straight from the side, with no perspective, so every mm is the same number of pixels
    shoot(canvas, pxPerMm, wMm, hMm) {
      canvas.width = Math.max(1, Math.round(wMm * pxPerMm)); canvas.height = Math.max(1, Math.round(hMm * pxPerMm));
      Object.assign(cam, { left: -wMm / 2000, right: wMm / 2000, top: hMm / 1000, bottom: 0 });
      cam.position.set(0, 0, 1); cam.updateProjectionMatrix();
      cam.aspect = canvas.width / canvas.height;       // the booth sets this on any camera
      booth.renderer.setClearColor(0x000000, 0);       // the other scene's background would stay
      booth.shoot(scene, cam, canvas);
    },
  };
}
// A blank bank card, standing up, at the same scale in every picture
function makeCard() {
  const s = new THREE.Shape(), [w, h, r] = CARD.map((v) => v / 1000), x = w / 2 - r;
  s.moveTo(-x, 0); s.lineTo(x, 0); s.absarc(x, r, r, -Math.PI / 2, 0); s.lineTo(w / 2, h - r); s.absarc(x, h - r, r, 0, Math.PI / 2); s.lineTo(-x, h); s.absarc(-x, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, r); s.absarc(-x, r, r, Math.PI, Math.PI * 1.5);
  const cardMesh = shadows(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.0008, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x2f4d86, roughness: 0.4 }))), chip = new THREE.Mesh(new THREE.BoxGeometry(0.0126, 0.0096, 0.0004), new THREE.MeshStandardMaterial({ color: 0xd8b45a, metalness: 0.9, roughness: 0.35 })), band = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.004, 0.0002), new THREE.MeshStandardMaterial({ color: 0xb8c4dc, roughness: 0.5 }));
  chip.position.set(-0.026, 0.031, 0.001); band.position.set(-0.008, 0.013, 0.0009); cardMesh.add(chip, band);
  cardMesh.rotation.set(-0.06, 0.16, Math.PI / 2);
  return cardMesh;
}
// All six on shelves, with no perspective, so one scale holds for the whole picture
function makeShelves(booth) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10), lens = new THREE.Matrix4(), pitch = 0.13, front = 0.075, boards = [];
  scene.environment = booth.env; scene.environmentIntensity = 0.75; scene.background = new THREE.Color(0xc9c5bd);
  scene.onAfterRender = (r, s, c) => { if (c === cam) lens.copy(cam.projectionMatrix); };
  const light = sun(scene, { intensity: 2.1, span: 0.7, position: [-0.9, 1.1, 1.8], mapSize: 2048 });
  light.shadow.normalBias = 0.002;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ color: 0xc9c5bd, roughness: 1 }));
  wall.position.z = -front; wall.receiveShadow = true; scene.add(wall);
  const top = new THREE.MeshStandardMaterial({ color: 0xb3aea4, roughness: 1 }), face = new THREE.MeshBasicMaterial({ color: 0x1d1f22, toneMapped: false });
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(6, 1, front * 2), [top, top, top, top, face, top]); b.receiveShadow = true; boards.push(b); scene.add(b); }
  const spots = WRONG.map((it) => { const o = shadows(can(it.d, it.h)), c = makeCard(); scene.add(o, c); return { it, o, c }; });
  return {
    draw(canvas, look) {
      const W = canvas.clientWidth, H = canvas.clientHeight, k = canvas.width / W, cols = W / H > 1.15 ? 3 : 2, rows = 6 / cols, words = H / rows > 90, brief = H / rows < 190;
      const strip = words ? (brief ? 38 : W / cols < 170 ? 62 : 72) : 6, s = Math.min((H / rows - strip) / 180, (W / cols - 6) / 188) * 1000, cw = W / cols / s, ch = H / rows / s, f = strip / s;      // s: pixels a meter
      boards.forEach((b, r) => { b.visible = r < rows; const more = r === rows - 1 ? 0.2 : 0; b.scale.y = f + more; b.position.y = (rows / 2 - r - 1) * ch + (f - more) / 2; });
      spots.forEach(({ it, o, c }, i) => {
        const x = ((i % cols) - (cols - 1) / 2) * cw, y = (rows / 2 - Math.floor(i / cols) - 1) * ch + f, d = it.d / 1000, all = d + 0.008 + CARD[1] / 1000;
        o.position.set(x + all / 2 - d / 2, y, -0.005); o.rotation.y = look.yaw;
        c.position.set(x - all / 2 + CARD[1] / 1000, y + 0.0428, 0.02);
      });
      Object.assign(cam, { left: -W / 2 / s, right: W / 2 / s, top: H / 2 / s, bottom: -H / 2 / s });
      cam.position.set(0, Math.sin(pitch) * 3 - front * Math.sin(pitch), Math.cos(pitch) * 3); cam.lookAt(0, -front * Math.sin(pitch), 0); cam.updateProjectionMatrix();
      booth.shoot(scene, cam, canvas);
      if (!words) return;
      const zoom = lens.elements[0] * (cam.right - cam.left) / 2, x = canvas.getContext("2d"), size = (W / cols < 190 ? 11 : 12.5) * k * zoom, step = size * 1.24;
      cam.projectionMatrix.copy(lens);
      x.textAlign = "left"; x.textBaseline = "alphabetic";
      spots.forEach(({ it }, i) => {
        const at = toScreen(cam, canvas, [((i % cols) - (cols - 1) / 2) * cw - cw / 2, (rows / 2 - Math.floor(i / cols) - 1) * ch + f, front]);
        if (!at) return;
        const v = cylinder(it.d, it.h), ok = v >= HOLDS, hue = ok ? "#63d69c" : "#ff9c84", lines = brief ? [[it.name, "#f1f1ee"], [`${num(it.d)} × ${num(it.h)} mm, ${num(v)} ml, ${ok ? "enough" : "too small"}`, hue]] : [[it.name, "#f1f1ee"], [it.how, "#a4a6a8"], [`${num(it.d)} × ${num(it.h)} mm, ${num(v)} ml`, "#f1f1ee"], [ok ? `Could hold ${num(HOLDS)} ml` : `Can't hold ${num(HOLDS)} ml`, hue]];
        x.font = `${size}px ${getComputedStyle(canvas).fontFamily}`;
        lines.forEach(([t, color], n) => { x.fillStyle = color; x.fillText(t, at[0] + 10 * k * zoom, at[1] + step * (n + 1.05), (W / cols - 14) * k * zoom); });
      });
    },
  };
}

const colorOf = (canvas, css) => { canvas.style.color = css; const c = getComputedStyle(canvas).color; canvas.style.color = ""; return c; };

export default {
  title: "Real-world dimensions",
  intro: "A 12 oz can at its true size, once you have matched the card outline. Nothing here was looked up: its numbers are measured from the model file, or general knowledge that nobody has checked.",
  about: "True sizes let items fit beside each other without adjusting. Each number should carry its source, because a slip such as radius for diameter, or inches for centimeters, can look plausible by itself. Checking the volume catches some of these and misses others.",
  notes: "The six cans are built from the numbers under them and shown at one scale, beside the same bank card. The ml is a plain cylinder of that height and diameter, so it is larger than the real shape, and it is compared with 355 ml. The card's size is general knowledge too. To calibrate, hold a bank card against the screen and move the slider until the blue outline matches it.",
  tools: [
    { key: "can", label: "Show", type: "choice", value: "file", options: [["file", "The model file"], ["spec", "Built from unverified numbers"]] },
    { key: "scale", label: "Match the bank card", type: "slider", min: 2.6, max: 8, step: 0.01, value: saved.value ?? CSS, format: (v) => `${num(v, 2)} pixels per mm` },
    { key: "reset", label: "Forget the calibration", type: "action" },
  ],
  async start(state, kit) {
    const file = await loadTestModel("a-drinks-can"), facts = readFile(file), booth = makeBooth(), side = makeSide(booth), shelves = makeShelves(booth), shot = canvasOf(10, 10);
    let shown = "", pan = [0, 0], room = [0, 0];
    const isFile = () => state.can === "file";
    const sizes = () => { const a = { H: facts.height, D: facts.body }, b = { H: KNOWN.height, D: KNOWN.body }; return isFile() ? [a, b] : [b, a]; };

    /* ---------- True size ---------- */
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const mmOf = (v) => `${num(v, 1)} mm`;
    function drawTrue(canvas, look) {
      drags(canvas);
      const x = canvas.getContext("2d"), W = canvas.clientWidth, Hc = canvas.clientHeight, dpr = canvas.width / W, k = state.scale, [{ H, D }, { H: oH, D: oD }] = sizes();
      if (shown !== state.can) {
        shown = state.can;
        const o = new THREE.Group();
        if (isFile()) { o.add(file.clone(true)); o.traverse((m) => { if (m.isMesh) { m.geometry = m.geometry.clone(); m.material = m.material.clone(); } }); } else o.add(can(KNOWN.body, KNOWN.height));
        side.put(o);
      }
      side.turn(look.yaw - (isFile() ? TURN - 0.5 : 0));
      side.shoot(shot, k * dpr, D + 2, H + 1);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, W, Hc);
      const c = Object.fromEntries(["ink", "mute", "line", "blue"].map((n) => [n, colorOf(canvas, `var(--${n})`)])), font = getComputedStyle(canvas).fontFamily;
      // The card goes beside the can if there is room, standing or lying, and otherwise at the top
      const wide = Math.max(D, oD) * k, tall = Math.max(H, oH) * k, dim = 34, foot = 32, gap = 18, pad = 10, beside = (w) => dim + wide + gap + w * k <= W - pad * 2 && tall + foot + pad <= Hc;
      const flat = beside(CARD[0]) || (!beside(CARD[1]) && CARD[0] * k <= W - 8), next = beside(CARD[0]) || beside(CARD[1]), [cw, ch] = flat ? [CARD[0], CARD[1]] : [CARD[1], CARD[0]];
      room = [Math.max(0, dim + wide + pad - W), Math.max(0, tall + foot + pad - Hc)];
      pan = [clamp(pan[0], -room[0], 0), clamp(pan[1], 0, room[1])];
      canvas.style.touchAction = room[0] || room[1] ? "none" : "";
      const total = next ? dim + wide + gap + cw * k : dim + wide, x0 = Math.max(pad, (W - total) / 2) + pan[0], canX = x0 + dim + wide / 2 - (next ? 0 : Math.min(dim / 2, Math.max(0, (W - total) / 2))), ground = (next ? Math.min(Hc - foot, (Hc + tall - foot + pad) / 2) : Hc - foot) + pan[1];
      const cardX = next ? x0 + dim + wide + gap : Math.max(4, (W - cw * k) / 2), cardY = next ? ground - ch * k : pad;
      const text = (t, px, py, color = c.ink, size = 14) => { x.font = `${size}px ${font}`; x.fillStyle = color; x.textAlign = "center"; x.fillText(t, px, py); };
      const stroke = (color, w, ...list) => { x.strokeStyle = color; x.lineWidth = w; x.beginPath(); for (const [a, b, p, q] of list) { x.moveTo(a, b); x.lineTo(p, q); } x.stroke(); };
      stroke(c.line, 2, [0, ground, W, ground]);
      x.drawImage(shot, canX - (D + 2) * k / 2, ground - (H + 1) * k, (D + 2) * k, (H + 1) * k);
      x.setLineDash([7, 5]); x.strokeStyle = "#e8a400"; x.lineWidth = 2.5; x.strokeRect(canX - oD * k / 2, ground - oH * k, oD * k, oH * k); x.setLineDash([]);
      const dx = canX - wide / 2 - 12;
      stroke(c.ink, 1.5, [dx, ground - H * k, dx, ground], [dx - 6, ground - H * k, dx + 6, ground - H * k], [dx - 6, ground, dx + 6, ground], [canX - D * k / 2, ground + 9, canX + D * k / 2, ground + 9], [canX - D * k / 2, ground + 4, canX - D * k / 2, ground + 14], [canX + D * k / 2, ground + 4, canX + D * k / 2, ground + 14]);
      x.save(); x.translate(dx - 7, clamp(ground - H * k / 2, 60, Hc - 50)); x.rotate(-Math.PI / 2); text(mmOf(H), 0, 0); x.restore();
      text(mmOf(D), canX, ground + 28);
      const over = !next && cardY + ch * k > ground - tall;
      if (room[0] || room[1]) { x.textAlign = "left"; x.fillStyle = c.mute; x.font = `13px ${font}`; x.fillText("Drag to move", 10, Hc - 8); }
      x.beginPath(); x.roundRect(cardX, cardY, cw * k, ch * k, CARD[2] * k);
      x.globalAlpha = 0.14; x.fillStyle = c.blue; x.fill(); x.globalAlpha = 0.6; x.strokeStyle = "#fff"; x.lineWidth = 5; if (over) x.stroke(); x.globalAlpha = 1; x.strokeStyle = c.blue; x.lineWidth = 2; x.stroke();
      const ty = over ? Math.min(cardY + ch * k / 2, (cardY + ground - tall) / 2 + 8) : cardY + ch * k / 2;
      if (!over || ground - tall > 60) { text("Bank card", cardX + cw * k / 2, ty - 4); text(`${num(cw, 1)} × ${num(ch, 1)} mm`, cardX + cw * k / 2, ty + 14, c.mute, 13); }
      x.setTransform(1, 0, 0, 1, 0, 0);
    }
    // When the can is bigger than the window, dragging moves it. A click is passed on, so it still enlarges the window.
    const ready = new WeakSet();
    function drags(c) {
      if (ready.has(c)) return;
      ready.add(c);
      let from = null, moved = 0, passing = false;
      c.addEventListener("pointerdown", (e) => { if (passing || e.button || !e.isPrimary || !(room[0] || room[1])) return; e.stopPropagation(); moved = 0; from = [e.clientX, e.clientY]; c.setPointerCapture?.(e.pointerId); });
      c.addEventListener("pointermove", (e) => { if (!from) return; moved += Math.abs(e.clientX - from[0]) + Math.abs(e.clientY - from[1]); pan = [pan[0] + e.clientX - from[0], pan[1] + e.clientY - from[1]]; from = [e.clientX, e.clientY]; kit.draw(); });
      c.addEventListener("pointercancel", () => { from = null; });
      c.addEventListener("pointerup", (e) => {
        const tap = from && moved < 5;
        from = null;
        if (!tap) return;
        passing = true;
        for (const t of ["pointerdown", "pointerup"]) c.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY, button: 0 }));
        passing = false;
      });
    }
    const compare = () => { const [a, b] = sizes(); return `Dashed: ${isFile() ? "the unverified numbers" : "the model file"}, ${num(b.D, 1)} × ${num(b.H, 1)} mm, ${num(Math.abs(b.H - a.H), 1)} mm ${b.H > a.H ? "taller" : "shorter"}`; };
    const sourced = () => ROWS.filter(([id]) => sources.value[id]).length;
    return {
      look: { yaw: TURN, pitch: 0 }, lo: 0, hi: 0,
      windows: [
        { label: () => `True size, ${saved.value != null ? "set by you" : "not calibrated"}: ${num(state.scale, 2)} pixels per mm`, aspect: 0.8, lines: compare, draw: drawTrue },
        { label: "The same spec with one wrong number", aspect: 0.8, lines: "One scale, beside the same bank card. ml as a plain cylinder", draw: (c, l) => shelves.draw(c, l) },
      ],
      numbers: () => [["With a source", `${sourced()} of ${ROWS.length}`], ...ROWS.slice(0, 4).map(([, name, fromFile, known]) => [name, `${fromFile(facts)}, unverified ${known}`]), ["Holds", `not in the file, unverified ${num(HOLDS)} ml`], ["Wall", "not in the file"], ["Weight", "not in the file"]],
      table: () => ({ head: ["Number", "Measured from the model file", "General knowledge, unverified", "Source"], rows: ROWS.map(([id, name, fromFile, known]) => [name, fromFile(facts), known, sources.value[id] ? `${sources.value[id]} (typed by you, not checked)` : "No source"]) }),
      update(key) {
        if (key === "scale") saved.set(state.scale);
        if (key === "reset") { saved.set(null); kit.set({ scale: CSS }); }
      },
    };
  },
};
