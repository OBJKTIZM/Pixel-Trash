/* Lineup scene: twenty items at true scale beside a 1.75 m mannequin, smallest to largest, with one that can be set to the wrong scale. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { disposeScene, makeBooth, makeTiles, rng, sun } from "./lib/pilotb-booth.js";
import { setSliders } from "./lib/b14-kit.js";
import { STYLE, canvasOf, el, num } from "./lib/b15-kit.js";
import { loadRow } from "./lib/b15-lineup.js";
import { TALL, buildPerson } from "./lib/b15-person.js";

const PITCH = 0.1, WALL = -0.62, DEEP = 1.3;
const GROUPS = { wide: [[0, 8], [9, 13], [14, 19]], phone: [[0, 4], [5, 8], [9, 11], [12, 13], [14, 16], [17, 19]] };
const FACTORS = [0.5, 0.6, 1.5, 1.7, 2];
const cm = (m) => `${num(m * 100, m < 1 ? 1 : 0)} cm`;

/* ---------- The wall: a height chart that repeats every 1.2 m ---------- */
function chart() {
  const S = 640, W = 1.2, H = 2.4, c = canvasOf(W * S, H * S), x = c.getContext("2d"), rnd = rng(5);
  x.fillStyle = "#a9b0ad"; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 300; i++) { const px = rnd() * c.width, py = rnd() * c.height, r = 40 + rnd() * 150, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${rnd() > 0.5 ? "255,255,250" : "50,60,60"},${0.02 + rnd() * 0.04})`); g.addColorStop(1, "rgba(128,128,128,0)"); for (const o of [-c.width, 0, c.width]) { x.save(); x.translate(o, 0); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); x.restore(); } }
  for (let k = 1; k < H * 20; k++) {
    const y = c.height - k * 0.05 * S, ten = k % 2 === 0, fifty = k % 10 === 0;
    x.fillStyle = fifty ? "rgba(22,34,44,.85)" : ten ? "rgba(22,34,44,.5)" : "rgba(22,34,44,.16)";
    const h = fifty ? 6 : ten ? 3 : 2;
    x.fillRect(0, y - h / 2, c.width, h);
    if (!ten) continue;
    for (const at of fifty ? [0.12, 0.72] : [0.42, 1.02]) {
      x.font = `700 ${fifty ? 44 : 26}px Arial, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
      const t = String(k * 5), w = x.measureText(t).width + 18;
      x.fillStyle = "#a9b0ad"; x.fillRect(at * S - w / 2, y - 6, w, 12);
      x.fillStyle = "#1c2a35"; x.fillText(t, at * S, y + 1);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(16 / W, 1); t.anisotropy = 8;
  // Lifted so its lines are level with the items in front of it, as seen from this camera.
  const m = new THREE.Mesh(new THREE.PlaneGeometry(16, H), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
  m.position.set(5, H / 2 + WALL * Math.tan(PITCH), WALL);
  m.receiveShadow = true;
  return m;
}
function floorMesh() {
  const c = canvasOf(512), x = c.getContext("2d"), rnd = rng(8);
  x.fillStyle = "#8f8a82"; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${rnd() > 0.5 ? "230,226,218" : "40,38,34"},${0.04 + rnd() * 0.1})`; x.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 1.4); t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(16, DEEP).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  m.position.set(5, 0, WALL + DEEP / 2);
  m.receiveShadow = true;
  return m;
}
const smudge = () => { const c = canvasOf(64), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, "rgba(0,0,0,.5)"); g.addColorStop(0.6, "rgba(0,0,0,.26)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); };

/* ---------- The row ---------- */
function makeRow(booth, items) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(), person = buildPerson(), wall = chart(), floor = floorMesh(), dark = smudge(), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  scene.environment = booth.env; scene.environmentIntensity = 0.62; scene.background = new THREE.Color(0x7f8684);
  const light = sun(scene, { intensity: 2.1, mapSize: 2048 });
  scene.add(light.target, wall, floor, person);
  const patch = (w, d) => { const m = new THREE.Mesh(flat, dark); m.scale.set(w, 1, d); m.position.y = 0.0015; scene.add(m); return m; };
  const spots = items.map((it) => { scene.add(it.object); it.patch = patch(1, 1); return { it, x: 0 }; });
  const personPatch = patch(0.55, 0.45);
  const row = {
    spots, personX: 0, wide: 0, after: 8,
    layout() {
      let x = 0, last = 0;
      spots.forEach(({ it }, i) => {
        const w = it.size.x * it.scale, gap = i ? 0.05 + 0.1 * Math.min(0.9, (w + last) / 2) : 0;
        it.x = x + gap + w / 2;
        it.object.position.set(it.x, 0, 0);
        it.object.scale.setScalar(it.scale);
        it.patch.position.set(it.x, 0.0015, 0);
        it.patch.scale.set(w * 1.22, 1, it.size.z * it.scale * 1.22);
        x = it.x + w / 2; last = w;
        if (i === row.after) { row.personX = x + 0.38; person.position.set(row.personX, 0, 0); personPatch.position.x = row.personX; x += 0.72; last = 0.3; }
      });
      row.wide = x;
    },
    // Draws the stretch [x0, x1], sitting `foot` metres above the bottom of the picture.
    draw(canvas, x0, x1, foot, h = canvas.height) {
      const w = canvas.width, perM = w / (x1 - x0), tall = h / perM, mid = (x0 + x1) / 2, y = tall / 2 - foot, half = (x1 - x0) / 2;
      Object.assign(camera, { left: -half, right: half, top: tall / 2, bottom: -tall / 2, near: 0.1, far: 40 });
      camera.position.set(mid, y * Math.cos(PITCH) + Math.sin(PITCH) * 10, Math.cos(PITCH) * 10 - y * Math.sin(PITCH));
      camera.rotation.set(-PITCH, 0, 0);
      camera.updateProjectionMatrix();
      const span = half + 0.5;
      light.position.set(mid - 1.6, 3.6, 3.2); light.target.position.set(mid, 0.4, 0);
      Object.assign(light.shadow.camera, { left: -span, right: span, top: 2.2, bottom: -1.2, near: 0.1, far: 14 });
      light.shadow.camera.updateProjectionMatrix();
      light.shadow.normalBias = 0.004;
      booth.shoot(scene, camera, canvas, w, h);
      return perM;
    },
    free() { light.shadow.dispose(); for (const { it } of spots) { scene.remove(it.object); if (!it.shared) disposeScene(it.object); } disposeScene(scene); },
  };
  row.layout();
  return row;
}
// Which stretch of the row a group fills, with part of the person at its right.
function stretch(row, [a, b], shape = 0, narrow = false) {
  const first = row.spots[a].it, last = row.spots[b].it, w = (it) => it.size.x * it.scale;
  const tallest = Math.max(...row.spots.slice(a, b + 1).map(({ it }) => it.size.y * it.scale)), whole = tallest > 0.45;
  let x0 = first.x - w(first) / 2 - 0.05, x1 = row.after === b ? row.personX + (whole ? 0.36 : narrow ? 0.03 : 0.19) : last.x + w(last) / 2 + 0.06;
  // Tall enough for the mannequin when the items are big
  const need = whole ? Math.max(TALL, tallest) + 0.14 : tallest + 0.16, more = need * shape - (x1 - x0);
  if (more > 0) { x0 -= more / 2; x1 += more / 2; }
  return [x0, x1];
}

const CSS = `${STYLE}
.b15-line .pic{position:relative;border-radius:10px;overflow:hidden;background:var(--g2)}
.b15-line canvas{width:100%;display:block}
.b15-line .main canvas{height:clamp(300px,44vh,430px);cursor:crosshair;touch-action:pan-y}
@media(max-width:700px){.b15-line .main canvas{height:280px}}
.b15-line .say{font-size:15px;color:var(--ink);min-height:44px;display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.b15-line .list{display:flex;flex-wrap:wrap;gap:6px}
.pt-lesson .b15-line .list button{padding:5px 10px;font-size:13px}
.pt-lesson .b15-line .list button.bad{border-color:var(--no);color:var(--no);background:var(--nobg)}
.pt-lesson .b15-line .list button small{opacity:.7;margin-right:5px;font-size:12px}
.b15-line .lab{font-size:13px;color:var(--mute);margin:0 0 4px}`;

const controls = [
  { key: "hide", label: "Hide a mistake", type: "action" },
  { key: "show", label: "Show the answer", type: "action" },
  { key: "reset", label: "Put everything right", type: "action" },
  { key: "scale", label: "Scale the picked item yourself", type: "range", min: 0.4, max: 2.5, step: 0.1, value: 1, format: (v) => `× ${v.toFixed(1)}` },
];

async function body(root, { state }) {
  const wait = el("p", { className: "pt-status", textContent: "Loading twenty models…" });
  root.append(wait);
  const items = await loadRow();
  wait.remove();
  if (!root.isConnected) { for (const it of items) if (!it.shared) disposeScene(it.object); return {}; }
  for (const it of items) it.scale = 1;
  const booth = makeBooth(), row = makeRow(booth, items), wrap = el("div", { className: "b15 b15-line" });
  const strip = canvasOf(10), main = canvasOf(10), seg = el("div", { className: "pt-seg", role: "group", ariaLabel: "Which part of the row" }), say = el("div", { className: "say", role: "status" }), list = el("div", { className: "list" });
  seg.style.flexWrap = "wrap";
  root.append(el("style", { textContent: CSS }), wrap);
  wrap.append(
    el("div", {}, el("p", { className: "lab", textContent: "The whole row, all twenty" }), el("div", { className: "pic strip" }, strip)),
    el("div", {}, el("div", { className: "row" }, el("p", { className: "lab", textContent: "Closer, with the mannequin alongside", style: "margin:0" }), seg), el("div", { className: "pic main", style: "margin-top:6px" }, main)),
    say, list);
  let part = -1, set = "", pick = 3, secret = null, shown = false, view = null;
  const phone = () => wrap.clientWidth < 620, groups = () => GROUPS[phone() ? "phone" : "wide"];

  const nameAt = (i) => `${i + 1} ${items[i].name}`;
  const sizeText = (it) => `${cm(it.size.y * it.scale)} tall`;
  function speak(...parts) { say.replaceChildren(...parts); }
  function plain() {
    const it = items[pick];
    speak(el("b", { textContent: it.name }), ` ${sizeText(it)}, ${cm(it.size.x * it.scale)} wide as it stands`, it.scale === 1 && !secret ? ". This is the file's own size." : "");
  }
  const found = (i) => secret && secret.i === i;
  function answer(lead) {
    shown = true;
    const it = items[secret.i];
    speak(el("span", { className: "b15-chip no", textContent: lead }), el("b", { textContent: nameAt(secret.i) }), `stands ${cm(it.size.y * it.scale)} tall here. The file says ${cm(it.size.y)}, so it was scaled × ${secret.k}.`);
    pick = secret.i;
  }
  const buttons = items.map((it, i) => {
    const b = el("button", { type: "button" }, el("small", { textContent: i + 1 }), it.name);
    b.addEventListener("click", () => choose(i));
    list.append(b);
    return b;
  });
  function paintList() { buttons.forEach((b, i) => { b.setAttribute("aria-pressed", i === pick); b.classList.toggle("bad", shown && found(i)); }); }
  function choose(i) {
    pick = i;
    if (secret && !shown) { if (found(i)) answer("That's the one"); else speak(el("span", { className: "b15-chip", textContent: "Not this one" }), el("b", { textContent: nameAt(i) }), `is at its own size: ${sizeText(items[i])}.`); }
    else if (shown && found(i)) answer("Wrong scale");
    else plain();
    setSliders(root, controls, state, { scale: secret && found(i) ? 1 : items[i].scale });
    const g = groups().findIndex(([a, b]) => i >= a && i <= b);
    if (g !== part) show(g);
    paintList(); tiles.schedule();
  }
  function show(g) {
    part = g;
    row.after = groups()[g][1];
    row.layout();
    for (const [k, b] of [...seg.children].entries()) b.setAttribute("aria-pressed", k === g);
  }
  function buildSeg() {
    const now = phone() ? "phone" : "wide";
    if (now === set) return;
    set = now;
    seg.replaceChildren(...groups().map(([a, b], g) => {
      const x = el("button", { type: "button", textContent: `${a + 1} to ${b + 1}` });
      x.addEventListener("click", () => { show(g); tiles.schedule(); });
      return x;
    }));
    show(Math.max(0, groups().findIndex(([a, b]) => pick >= a && pick <= b)));
  }
  const foot = () => (phone() ? 44 : 58) * (main.width / Math.max(1, main.clientWidth));
  function drawStrip(c) {
    const pad = 0.12, x0 = -pad, x1 = row.wide + pad, per = row.draw(c, x0, x1, 0.06), x = c.getContext("2d"), [a, b] = stretch(row, groups()[part], main.width / Math.max(1, main.height - foot()), phone()), k = c.width / c.clientWidth, px = (m) => (m - x0) * per;
    x.lineWidth = 2.5 * k; x.strokeStyle = "#ffd400";
    x.beginPath(); x.roundRect(Math.max(2 * k, px(a)), 3 * k, Math.min(c.width - 2 * k, px(b)) - Math.max(2 * k, px(a)), c.height - 6 * k, 7 * k); x.stroke();
  }
  function drawMain(c) {
    const k = c.width / c.clientWidth, h = c.height - foot(), [x0, x1] = stretch(row, groups()[part], c.width / h, phone());
    const x = c.getContext("2d");
    const low = Math.min(0.062, 0.035 * (x1 - x0));
    row.draw(c, x0, x1, low, h);
    const per = c.width / (x1 - x0), px = (m) => (m - x0) * per, ground = h - low * per;
    // Ruler, in centimetres along the floor
    x.fillStyle = "#ece6d4"; x.fillRect(0, h, c.width, 22 * k);
    x.fillStyle = "#2a2620";
    const step = per > 500 * k ? 0.01 : per > 110 * k ? 0.05 : 0.1, text = per > 420 * k ? 0.1 : per > 170 * k ? 0.2 : 0.5;
    x.font = `600 ${11 * k}px Arial, sans-serif`; x.textAlign = "center"; x.textBaseline = "alphabetic";
    for (let i = 0, n = Math.floor((x1 - x0) / step); i <= n; i++) {
      const m = i * step, ten = Math.abs(m * 10 - Math.round(m * 10)) < 1e-6;
      x.fillRect(m * per, h, Math.max(1, k * 0.8), (ten ? 9 : 5) * k);
      const t = Math.round((m / text) * 1000) / 1000;
      if (t > 0 && t === Math.round(t) && m * per < c.width - 26 * k) x.fillText(`${Math.round(m * 100)}${t === 1 ? " cm" : ""}`, m * per, h + 19 * k);
    }
    // Names
    const ink = getComputedStyle(root).color;
    x.clearRect(0, h + 22 * k, c.width, foot());
    const [a, b] = groups()[part];
    let edge = [-99, -99];
    for (let i = a; i <= b; i++) {
      const cx = px(items[i].x);
      x.font = `${i === pick ? 700 : 500} ${12.5 * k}px "IBM Plex Sans", Arial, sans-serif`;
      const t = phone() ? String(i + 1) : nameAt(i), w = x.measureText(t).width, left = Math.max(3 * k, Math.min(c.width - w - 3 * k, cx - w / 2)), line = left > edge[0] + 6 * k ? 0 : 1;
      edge[line] = left + w;
      x.fillStyle = ink; x.textAlign = "left";
      x.fillText(t, left, h + (phone() ? 37 : 37 + line * 16) * k);
    }
    if (row.after === b) { const t = phone() ? "1.75 m" : "Mannequin, 1.75 m", w = x.measureText(t).width; x.font = `500 ${12.5 * k}px "IBM Plex Sans", Arial, sans-serif`; x.fillText(t, Math.min(c.width - w - 8 * k, px(row.personX) - w / 2), h + 37 * k); }
    // The picked item's height
    const it = items[pick];
    if (pick >= a && pick <= b) {
      const left = px(it.x - (it.size.x * it.scale) / 2) - 9 * k, top = ground - it.size.y * it.scale * per * Math.cos(PITCH);
      x.strokeStyle = x.fillStyle = "#ffd400"; x.lineWidth = 2 * k;
      x.beginPath(); for (const y of [top, ground]) { x.moveTo(left - 5 * k, y); x.lineTo(left + 5 * k, y); } x.moveTo(left, top); x.lineTo(left, ground); x.stroke();
      const t = cm(it.size.y * it.scale);
      x.font = `700 ${14 * k}px "IBM Plex Sans", Arial, sans-serif`; x.textAlign = "left";
      const w = x.measureText(t).width + 12 * k, bx = Math.max(2 * k, Math.min(c.width - w - 2 * k, left - 6 * k)), by = Math.max(4 * k, top - 28 * k);
      x.fillStyle = "#ffd400"; x.beginPath(); x.roundRect(bx, by, w, 21 * k, 5 * k); x.fill();
      x.fillStyle = "#1a1600"; x.fillText(t, bx + 6 * k, by + 15.5 * k);
    }
    view = { x0, per: per / k, ground: ground / k };
  }
  const tiles = makeTiles(wrap, [{ canvas: strip, draw: drawStrip }, { canvas: main, draw: drawMain }]);
  const fit = new ResizeObserver(() => { const w = strip.clientWidth; if (w) strip.style.height = `${Math.round(Math.max(70, (w / (row.wide + 0.24)) * 2))}px`; buildSeg(); });
  fit.observe(wrap);
  buildSeg(); paintList(); plain();
  main.addEventListener("click", (e) => {
    const r = main.getBoundingClientRect(), m = view.x0 + (e.clientX - r.left) / view.per, [a, b] = groups()[part];
    let best = -1, near = 0.06;
    for (let i = a; i <= b; i++) { const d = Math.abs(m - items[i].x) - (items[i].size.x * items[i].scale) / 2; if (d < near) { near = d; best = i; } }
    if (best >= 0) choose(best);
  });
  const right = () => { secret = null; shown = false; for (const it of items) it.scale = 1; };
  return {
    update(s, k) {
      if (k === "hide") {
        right();
        const i = Math.floor(Math.random() * items.length), f = FACTORS.filter((v) => items[i].size.y * v < 1.9 && items[i].size.x * v < 1.5);
        secret = { i, k: f[Math.floor(Math.random() * f.length)] };
        items[i].scale = secret.k;
        pick = -1;
        setSliders(root, controls, s, { scale: 1 });
        speak(el("span", { className: "b15-chip warn", textContent: "One item is at the wrong scale" }), "Look along the row, then pick the one you think it is.");
      } else if (k === "show") { if (secret) { answer("Wrong scale"); const g = groups().findIndex(([a, b]) => pick >= a && pick <= b); show(g); } else speak("Nothing is hidden. Use Hide a mistake first, or scale an item yourself."); }
      else if (k === "reset") { right(); if (pick < 0) pick = 3; setSliders(root, controls, s, { scale: 1 }); plain(); }
      else if (k === "scale") {
        if (pick < 0) pick = groups()[part][0];
        if (secret) { items[secret.i].scale = 1; secret = null; shown = false; }
        items[pick].scale = s.scale;
        plain();
      }
      row.layout(); paintList(); tiles.schedule();
    },
    dispose() { tiles.dispose(); fit.disconnect(); row.free(); booth.free(); },
  };
}

const lesson = {
  id: "lineup-scene",
  title: "Lineup scene",
  intro: `Twenty items in a row, smallest to largest, at the size their files say, beside a ${TALL} m mannequin. The lines on the wall are 10 cm apart. Pack models are stood upright, including the ones made as dumped; four items and the mannequin are built in code.`,
  look: "Press Hide a mistake and look for the odd one out. Is it easier to spot in the whole row, or close up beside the shoe? Which wrong sizes slip past you? The files may have real mistakes too: does anything look off before you start?",
  controls,
  body,
};

let still = null;
export async function mount(stage) {
  if (!still) {
    const items = await loadRow({ light: true });
    for (const it of items) it.scale = 1;
    const booth = makeBooth(), row = makeRow(booth, items), out = canvasOf(640, 400), x = out.getContext("2d");
    const n = items.findIndex((it) => it.size.y > 0.6);
    row.after = n - 1;
    row.layout();
    const part = (x0, x1, y, h) => { const c = canvasOf(640, h); row.draw(c, x0, x1, 0.05); x.drawImage(c, 0, y); };
    const at = (i, s) => items[i].x + s * (items[i].size.x / 2 + 0.04);
    part(at(0, -1), at(n - 1, 1), 0, 150);
    part(row.personX - 0.36, at(items.length - 1, 1), 154, 246);
    x.fillStyle = "#ffd400"; x.fillRect(0, 150, 640, 4);
    still = out.toDataURL("image/jpeg", 0.9);
    row.free(); booth.free();
  }
  mountCard(stage, still, lesson);
}
