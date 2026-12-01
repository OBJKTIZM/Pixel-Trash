/* Lineup scene: twenty items at true scale beside a 1.75 m mannequin, smallest to largest, with one that can be set to the wrong scale. */
import * as THREE from "three";
import { el, makeBooth, rng, sun } from "../../app/booth.js";
import { canvasOf, num } from "../../examples/lib/b15-kit.js";
import { loadRow } from "../../examples/lib/b15-lineup.js";
import { TALL, buildPerson } from "../../examples/lib/b15-person.js";

const PITCH = 0.1, WALL = -0.62, DEEP = 1.3, LONG = 36;
const PHONE = innerWidth <= 760, SETS = { wide: [[0, 8], [9, 13], [14, 19]], phone: [[0, 4], [5, 8], [9, 11], [12, 13], [14, 16], [17, 19]] };
const GROUPS = SETS[PHONE ? "phone" : "wide"];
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
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(LONG / W, 1); t.anisotropy = 8;
  // Lifted so its lines are level with the items in front of it, as seen from this camera.
  const m = new THREE.Mesh(new THREE.PlaneGeometry(LONG, H), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
  m.position.set(5, H / 2 + WALL * Math.tan(PITCH), WALL);
  m.receiveShadow = true;
  return m;
}
function floorMesh() {
  const c = canvasOf(512), x = c.getContext("2d"), rnd = rng(8);
  x.fillStyle = "#8f8a82"; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${rnd() > 0.5 ? "230,226,218" : "40,38,34"},${0.04 + rnd() * 0.1})`; x.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(LONG, 1.4); t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(LONG, DEEP).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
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
    scene, spots, personX: 0, wide: 0, after: 8,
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

const partOf = (i) => GROUPS.findIndex(([a, b]) => i >= a && i <= b), strong = (t) => el("strong", {}, t);
// The row is sorted by height when the models load. Their names and order are known by then.
let names = [];

export default {
  title: "Lineup scene",
  intro: `Twenty items in a row, smallest to largest, at the size their files say, beside a ${TALL} m mannequin. The lines on the wall are 10 cm apart.`,
  about: "A row of every item at the size its file says, beside a person of known height, makes wrong sizes easy to see. An item that is too big can look right by itself and wrong in the row. Hide a mistake changes the size of one item, to show how far off it has to be before it is noticed.",
  notes: "Pack models are stood upright, including the ones made as dumped. The water bottle, bucket, wheeled bin, sack truck and mannequin are built in code. Numbers lists every file's own size as it stands: tall × wide × deep, in centimeters.",
  tools: [
    { key: "part", label: "Closer view", type: "choice", value: "0", options: GROUPS.map(([a, b], g) => [String(g), `${a + 1} to ${b + 1}`]) },
    { key: "hide", label: "Hide a mistake", type: "action" },
    { key: "pick", label: "Picked item", type: "slider", min: 1, max: 20, step: 1, value: 4, format: (v) => (names[v - 1] ? `${v} ${names[v - 1]}` : String(v)) },
    { key: "guess", label: "Guess the picked item", type: "action" },
    { key: "show", label: "Show the answer", type: "action" },
    { key: "scale", label: "Scale the picked item", type: "slider", min: 0.4, max: 2.5, step: 0.1, value: 1, format: (v) => `× ${v.toFixed(1)}` },
    { key: "reset", label: "Put everything right", type: "action" },
  ],
  async start(state, kit) {
    const items = await loadRow();
    names = items.map((it) => it.name);
    for (const it of items) it.scale = 1;
    const booth = makeBooth(), row = makeRow(booth, items), tried = new Set();
    let part = 0, pick = 3, secret = null, shown = false, view = null, says = null, main = null, camera = null, down = null;
    row.scene.onBeforeRender = (_, __, c) => { camera = c.view?.enabled ? { ...c.view } : null; };      // where a zoomed window is looking, so the words can follow

    const nameAt = (i) => `${i + 1} ${items[i].name}`, sizeText = (it) => `${cm(it.size.y * it.scale)} tall`, found = (i) => secret && secret.i === i;
    const open = (i) => !secret || shown || tried.has(i);      // while a mistake is hidden, an item's size is only told once it has been guessed
    function plain() {
      const it = items[pick];
      says = open(pick) ? [strong(it.name), ` ${sizeText(it)}, ${cm(it.size.x * it.scale)} wide as it stands${it.scale === 1 && !secret ? ". This is the file's own size." : ""}`] : ["One item is at the wrong scale. Picked: ", strong(nameAt(pick))];
    }
    function answer(lead) {
      shown = true;
      const it = items[secret.i];
      says = [`${lead}: `, strong(nameAt(secret.i)), ` stands ${cm(it.size.y * it.scale)} tall here. The file says ${cm(it.size.y)}, so it was scaled × ${secret.k}.`];
      pick = secret.i;
    }
    function go(g) { part = g; row.after = GROUPS[g][1]; row.layout(); kit.set({ part: String(g) }); }
    function choose(i, guess) {
      pick = i;
      if (secret && !shown && guess) { tried.add(i); if (found(i)) answer("That's the one"); else says = ["Not this one: ", strong(nameAt(i)), ` is at its own size, ${sizeText(items[i])}.`]; }
      else if (shown && found(i)) answer("Wrong scale");
      else plain();
      kit.set({ pick: i + 1, scale: secret && found(i) ? 1 : items[i].scale });
      if (partOf(i) !== part) go(partOf(i));
      kit.refresh();
    }
    const right = () => { secret = null; shown = false; tried.clear(); for (const it of items) it.scale = 1; };

    const css = (c) => c.width / Math.max(1, c.clientWidth), foot = (c) => (PHONE ? 44 : 58) * css(c);
    const span = () => stretch(row, GROUPS[part], main?.width ? main.width / Math.max(1, main.height - foot(main)) : 3, PHONE);
    function drawMain(c) {
      if (!main) { main = c; c.addEventListener("pointerdown", (e) => { const r = c.getBoundingClientRect(); down = e.clientX - r.left; }); }
      const k = css(c), F = foot(c), h = c.height - F, [x0, x1] = span(), x = c.getContext("2d");
      const per1 = c.width / (x1 - x0), low = Math.min(0.062, 0.035 * (x1 - x0));
      // The picture fills the window. Its lowest part is covered by the ruler and the names.
      row.draw(c, x0, x1, low + F / per1);
      const z = camera ? camera.fullWidth / camera.width : 1, ox = camera ? camera.offsetX : 0, oy = camera ? camera.offsetY : 0;
      const per = per1 * z, px = (m) => ((m - x0) * per1 - ox) * z, ground = (h - low * per1 - oy) * z, left0 = ox / per1, right0 = left0 + c.width / per;
      const ink = getComputedStyle(c).color, font = (size) => `400 ${size * k}px "IBM Plex Sans", Arial, sans-serif`;
      x.clearRect(0, h, c.width, F);
      // Ruler, in centimetres along the floor
      x.fillStyle = "#ece6d4"; x.fillRect(0, h, c.width, 22 * k);
      x.fillStyle = "#2a2620";
      const step = per > 500 * k ? 0.01 : per > 110 * k ? 0.05 : 0.1, text = per > 420 * k ? 0.1 : per > 170 * k ? 0.2 : 0.5;
      x.font = font(11); x.textAlign = "center"; x.textBaseline = "alphabetic";
      for (let i = Math.ceil(left0 / step - 1e-6), n = Math.floor(right0 / step); i <= n; i++) {
        const m = i * step, at = (m - left0) * per, ten = Math.abs(m * 10 - Math.round(m * 10)) < 1e-6;
        x.fillRect(at, h, Math.max(1, k * 0.8), (ten ? 9 : 5) * k);
        const t = Math.round((m / text) * 1000) / 1000;
        if (t > 0 && t === Math.round(t) && at > 14 * k && at < c.width - 26 * k) x.fillText(`${Math.round(m * 100)}${t === 1 ? " cm" : ""}`, at, h + 19 * k);
      }
      // Names
      const [a, b] = GROUPS[part];
      const edge = [-99, -99];
      x.font = font(13); x.fillStyle = ink; x.textAlign = "left";
      // On the first or second line, whichever is free. Where neither is, only its number.
      const lines = PHONE ? 1 : 2, put = (texts, cx, mark) => {
        if (cx < 0 || cx > c.width + 40 * k) return;
        for (const t of texts) for (let n = 0; n < lines; n++) {
          const w = x.measureText(t).width, left = Math.max(3 * k, Math.min(c.width - w - 8 * k, cx - w / 2)), y = h + (PHONE ? 38 : 37 + n * 16) * k;
          if (left < edge[n] + 8 * k) continue;
          edge[n] = left + w;
          x.fillText(t, left, y);
          if (mark) x.fillRect(left, y + 2.5 * k, w, Math.max(1, 1.2 * k));
          return;
        }
      };
      for (let i = a; i <= b; i++) put(PHONE ? [String(i + 1)] : [nameAt(i), String(i + 1)], px(items[i].x), i === pick);
      if (row.after === b) put(PHONE ? [`${TALL} m`] : [`Mannequin, ${TALL} m`, `${TALL} m`], px(row.personX));
      // The picked item's height
      const it = items[pick];
      if (it && pick >= a && pick <= b && open(pick)) {
        const left = px(it.x - (it.size.x * it.scale) / 2) - 9 * k, top = ground - it.size.y * it.scale * per * Math.cos(PITCH);
        x.save(); x.beginPath(); x.rect(0, 0, c.width, h); x.clip();
        x.strokeStyle = x.fillStyle = "#ffd400"; x.lineWidth = 2 * k;
        x.beginPath(); for (const y of [top, ground]) { x.moveTo(left - 5 * k, y); x.lineTo(left + 5 * k, y); } x.moveTo(left, top); x.lineTo(left, ground); x.stroke();
        const t = cm(it.size.y * it.scale);
        x.font = font(14);
        const w = x.measureText(t).width + 12 * k, bx = Math.max(2 * k, Math.min(c.width - w - 2 * k, left - 6 * k)), by = Math.max(4 * k, top - 28 * k);
        if (left > 0 && left < c.width) { x.fillStyle = "#ffd400"; x.beginPath(); x.roundRect(bx, by, w, 21 * k, 5 * k); x.fill(); x.fillStyle = "#1a1600"; x.fillText(t, bx + 6 * k, by + 15.5 * k); }
        x.restore();
      }
      view = { x0, per: per / k };
    }
    // The whole row, with a frame around the part seen closer. Drawn larger when it is zoomed, so it stays sharp.
    const sheet = canvasOf(10);
    function drawStrip(x, w, h) {
      const k = Math.min(x.getTransform().a, 3200 / w), pad = 0.12;
      let x0 = -pad, x1 = row.wide + pad;
      const more = 2 * (w / h) - (x1 - x0);
      if (more > 0) { x0 -= more / 2; x1 += more / 2; }
      sheet.width = Math.round(w * k); sheet.height = Math.round(h * k);
      const per = row.draw(sheet, x0, x1, 0.06) / k, [a, b] = span(), px = (m) => (m - x0) * per;
      x.drawImage(sheet, 0, 0, w, h);
      x.lineWidth = 2.5; x.strokeStyle = "#ffd400";
      const left = Math.max(2, px(a)), top = Math.max(3, h - 2.06 * per);      // as tall as the mannequin and a little more
      x.beginPath(); x.roundRect(left, top, Math.min(w - 2, px(b)) - left, h - 3 - top, 7); x.stroke();
    }
    plain();
    go(0);
    kit.set({ pick: 4 });      // now that the names are known
    return {
      split: 2.3,
      windows: [{ label: "Closer, with the mannequin alongside", get aspect() { return PHONE ? 1 : 2.4; }, draw: drawMain, lines: () => [el("span", {}, ...says.map((t) => (typeof t === "string" ? t : t.cloneNode(true))))] }],
      // A click in the closer view picks the item nearest to it. While a mistake is hidden, that is a guess.
      pick() {
        const m = view.x0 + down / view.per, [a, b] = GROUPS[part];
        let best = -1, near = 0.06;
        for (let i = a; i <= b; i++) { const d = Math.abs(m - items[i].x) - (items[i].size.x * items[i].scale) / 2; if (d < near) { near = d; best = i; } }
        if (best >= 0) choose(best, true);
      },
      maps: [{ label: "The whole row, all twenty", draw: drawStrip }],
      numbers: () => { const it = items[pick]; return [["Mannequin", `${TALL} m`], ...(it ? [["Picked", nameAt(pick)], ...(open(pick) ? [["Tall", cm(it.size.y * it.scale)], ["Wide as it stands", cm(it.size.x * it.scale)], ["Scaled", `× ${num(it.scale, 1)}`]] : [])] : [])]; },
      table: () => ({ head: Array.from({ length: 6 }, (_, j) => (j % 2 ? "File's own size" : "Item")), rows: Array.from({ length: 7 }, (_, j) => [0, 7, 14].flatMap((n) => (items[n + j] ? [nameAt(n + j), ["y", "x", "z"].map((d) => num(items[n + j].size[d] * 100, 1)).join(" × ")] : ["", ""]))) }),
      update(k) {
        if (k === "part") { go(Number(state.part)); return; }
        if (k === "pick") { choose(state.pick - 1, false); return; }
        if (k === "guess") {
          if (secret && !shown) choose(state.pick - 1, true);
          else { says = [secret ? "The mistake has been found." : "Nothing is hidden. Use Hide a mistake first."]; }
        } else if (k === "hide") {
          right();
          const i = Math.floor(Math.random() * items.length), f = FACTORS.filter((v) => items[i].size.y * v < 1.9 && items[i].size.x * v < 1.5);
          secret = { i, k: f[Math.floor(Math.random() * f.length)] };
          items[i].scale = secret.k;
          pick = -1;
          kit.set({ scale: 1 });
          says = [strong("One item is at the wrong scale."), " Look along the row, then click the one you think it is."];
        } else if (k === "show") { if (secret) { answer("Wrong scale"); kit.set({ pick: pick + 1 }); go(partOf(pick)); } else says = ["Nothing is hidden. Use Hide a mistake first, or scale an item yourself."]; }
        else if (k === "reset") { right(); if (pick < 0) pick = 3; kit.set({ scale: 1, pick: pick + 1 }); plain(); }
        else if (k === "scale") {
          if (pick < 0) { pick = GROUPS[part][0]; kit.set({ pick: pick + 1 }); }
          if (secret) { items[secret.i].scale = 1; secret = null; shown = false; tried.clear(); }
          items[pick].scale = state.scale;
          plain();
        }
        row.layout();
      },
    };
  },
};
