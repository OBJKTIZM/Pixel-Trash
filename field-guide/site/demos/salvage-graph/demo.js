/* Salvage graph: a microwave in separable parts, and a diagram of what each part scraps into. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { makeView, num } from "../../examples/lib/b08-kit.js";
import { frame } from "../../examples/lib/b13-glb.js";
import { MATERIALS, PARTS, TOTAL, buildMicrowave, sumOf } from "../../examples/lib/b13-microwave.js";

const MATS = Object.keys(MATERIALS).sort((a, b) => sumOf(b) - sumOf(a));
const partsWord = (n) => `${n} ${n === 1 ? "part" : "parts"}`;
const frameAt = (t) => ({ y: 0.14 + 0.15 * t, reach: 0.27 + 0.33 * t, rise: 0.16 + 0.19 * t });
const colorOf = (canvas, css) => { canvas.style.color = css; const c = getComputedStyle(canvas).color; canvas.style.color = ""; return c; };

export default {
  title: "Salvage graph",
  intro: "A microwave, and what it scraps into. Each part on the left breaks into the materials on the right, and the width of a branch is its weight: pick a part, a material or a single branch, and the model lights up.",
  sample: "Sample data: weights and unit sizes. Only the adding up is real",
  about: "A salvage graph records what an item breaks down into and how much of each material it yields, so crafting can use anything in a library. Some materials are spread over many parts, and some come from one. Turning weights into whole craft units loses some to rounding, which Numbers adds up.",
  notes: "The microwave is built in code for this card. Picking one thing lets go of the other, and picking it again shows everything. Numbers has the sums.",
  tools: [
    { key: "apart", label: "Pull apart", type: "slider", min: 0, max: 1, step: 0.05, value: 0.85, format: (v) => `${Math.round(v * 100)}%` },
    { key: "show", label: "Amounts", type: "choice", value: "grams", options: [["grams", "Grams"], ["units", "Craft units"]] },
    { key: "mat", label: "Material", type: "choice", value: "", options: [["", "Everything"], ...MATS.map((id) => [id, MATERIALS[id].name])], set: () => ({ part: 0 }) },
    { key: "part", label: "Part", type: "slider", min: 0, max: PARTS.length, value: 0, format: (v) => (v ? PARTS[v - 1].name : "Everything"), set: () => ({ mat: "" }) },
  ],
  async start(state, kit) {
    await frame();
    const booth = makeBooth(), oven = buildMicrowave(), holder = new THREE.Group();
    oven.spread(1);
    holder.add(oven.root);
    const view = makeView(booth, holder, { frame: frameAt(1), patch: false, pad: 1.0, sunPower: 1.5, env: 0.65 });
    view.light.shadow.mapSize.set(2048, 2048);

    const part = () => (state.part ? PARTS[state.part - 1] : null), any = () => !!(state.part || state.mat);
    const isOn = (p, mat) => (!state.part || part().id === p) && (!state.mat || state.mat === mat);
    const amount = (mat, g) => (state.show === "grams" ? `${num(g)} g` : MATERIALS[mat].per ? `${Math.floor(g / MATERIALS[mat].per)} × ${MATERIALS[mat].unit}` : "to waste");
    function select(next) {
      const p = next.part ? PARTS.findIndex((q) => q.id === next.part) + 1 : 0, mat = next.mat ?? "", again = p === state.part && mat === state.mat;
      kit.set(again ? { part: 0, mat: "" } : { part: p, mat });
      apply();
      kit.refresh();
    }

    /* ---------- The diagram ---------- */
    let spots = [];      // what can be picked: { path, part, mat }
    function drawGraph(canvas) {
      listen(canvas);
      const x = canvas.getContext("2d"), W = canvas.clientWidth, H = canvas.clientHeight, k = canvas.width / W, font = getComputedStyle(canvas).fontFamily, thumb = H < 200, two = W < 430;
      const ink = colorOf(canvas, "var(--ink)"), mute = colorOf(canvas, "var(--mute)"), pad = thumb ? 6 : 12, bar = 9, size = thumb ? 0 : two ? 12 : 13, nameW = thumb ? 0 : two ? 112 : 168, rightW = thumb ? 0 : two ? 98 : 168, xL = nameW + pad, xR = W - rightW - pad, gapMin = (H - pad * 2) / PARTS.length * (two ? 0.97 : 0.72);
      x.setTransform(k, 0, 0, k, 0, 0);
      x.clearRect(0, 0, W, H);
      const column = (list, scale) => { let y = pad; return list.map((n) => { const h = Math.max(1.2, n.g * scale), step = Math.max(h + 7, n.small ? gapMin * 0.9 : gapMin), top = y + (step - h) / 2; y += step; return { ...n, h, top, mid: top + h / 2, end: y }; }); };
      const parts = PARTS.map((p) => ({ id: p.id, name: p.name, g: p.total, yields: p.yields })), mats = MATS.map((id) => ({ id, name: MATERIALS[id].name, g: sumOf(id) }));
      // The biggest scale at which both columns fit
      let scale = H / TOTAL;
      while (scale > 1e-4 && Math.max(column(parts, scale).at(-1).end, column(mats, scale).at(-1).end) > H - pad) scale *= 0.97;
      const left = column(parts, scale), right = column(mats, scale);
      for (const c of [left, right]) { const shift = (H - pad - c.at(-1).end) / 2; for (const n of c) { n.top += shift; n.mid += shift; } }
      const into = new Map(right.map((r) => [r.id, r.top]));
      spots = [];
      const rect = (a, b, w, h) => { const p = new Path2D(); p.rect(a, b, w, h); return p; };
      // Filled right-hand sides in the order of the parts, so ribbons don't cross more than they must
      for (const p of left) {
        let y = p.top;
        for (const mat of MATS) {
          const g = p.yields[mat];
          if (!g) continue;
          const h = g * scale, a = y, b = into.get(mat), x0 = xL + bar, x1 = xR, m = (x0 + x1) / 2, path = new Path2D();
          y += h; into.set(mat, b + h);
          path.moveTo(x0, a); path.bezierCurveTo(m, a, m, b, x1, b); path.lineTo(x1, b + h); path.bezierCurveTo(m, b + h, m, a + h, x0, a + h); path.closePath();
          x.fillStyle = x.strokeStyle = MATERIALS[mat].color;
          x.globalAlpha = (isOn(p.id, mat) ? 1 : 0.22) * 0.62; x.fill(path);
          x.globalAlpha = (isOn(p.id, mat) ? 1 : 0.22) * 0.8; x.lineWidth = h < 1 ? 1.2 : 0.4; x.stroke(path);      // thin branches still get a line
          spots.push({ path, part: p.id, mat, thin: h < 8 });
        }
      }
      const label = (n, px, align, kind, color, text, on) => {
        x.globalAlpha = on ? 1 : 0.3;
        x.fillStyle = color; x.beginPath(); x.roundRect(kind === "part" ? xL : xR, n.top, bar, n.h, 1.5); x.fill();
        spots.push({ path: kind === "part" ? rect(0, n.mid - Math.max(gapMin, n.h) / 2, xL + bar, Math.max(gapMin, n.h)) : rect(xR, n.mid - Math.max(gapMin, n.h) / 2, W - xR, Math.max(gapMin, n.h)), [kind]: n.id });
        if (!size) return;
        x.textBaseline = "alphabetic"; x.font = `${size}px ${font}`;
        const say = (t, at, y, c, s = size) => { x.font = `${s}px ${font}`; x.fillStyle = c; x.textAlign = align; x.fillText(t, at, y); };
        if (two) { say(n.name, px, n.mid + 1, ink); say(text, px, n.mid + 13, mute, 11); return; }
        x.font = `${size}px ${font}`;
        const a = x.measureText(n.name).width, b = x.measureText(text).width;
        if (align === "right") { say(text, px, n.mid + 4.5, mute); say(n.name, px - b - 7, n.mid + 4.5, ink); } else { say(n.name, px, n.mid + 4.5, ink); say(text, px + a + 7, n.mid + 4.5, mute); }
      };
      for (const n of left) label(n, xL - 7, "right", "part", ink, `${num(n.g)} g`, (!state.part || part().id === n.id) && (!state.mat || n.yields[state.mat]));
      for (const n of right) label(n, xR + bar + 7, "left", "mat", MATERIALS[n.id].color, amount(n.id, n.g), (!state.mat || state.mat === n.id) && (!state.part || part().yields[n.id]));
      x.globalAlpha = 1;
      x.setTransform(1, 0, 0, 1, 0, 0);
    }
    // Clicks on a part, a material or a branch pick it. Anywhere else, the window does what windows do.
    const ready = new WeakSet();
    function listen(c) {
      if (ready.has(c)) return;
      ready.add(c);
      const hit = (e) => {
        const r = c.getBoundingClientRect(), x = c.getContext("2d"), px = e.clientX - r.left, py = e.clientY - r.top;
        x.setTransform(1, 0, 0, 1, 0, 0);
        if (c.clientHeight < 200) return null;
        const list = [...spots].reverse();
        x.lineWidth = 8;      // a little forgiving around thin branches
        return list.find((s) => x.isPointInPath(s.path, px, py)) ?? list.find((s) => s.thin && x.isPointInStroke(s.path, px, py));
      };
      let down = null;
      c.addEventListener("pointerdown", (e) => { down = e.button === 0 ? hit(e) : null; if (down) e.stopPropagation(); });
      c.addEventListener("click", () => { if (down) { const { part: p, mat } = down; down = null; select({ part: p, mat }); } });
      c.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !e.buttons) c.style.cursor = hit(e) ? "pointer" : ""; });
    }

    /* ---------- The sums ---------- */
    const who = () => (part() ? (state.mat ? `${part().name}, ${MATERIALS[state.mat].name.toLowerCase()}` : part().name) : state.mat ? `All ${MATERIALS[state.mat].name.toLowerCase()}` : "Whole microwave");
    function sums() {
      const only = part(), g = (id) => (only ? only.yields[id] ?? 0 : sumOf(id)), list = MATS.filter((id) => g(id) && (!state.mat || state.mat === id));
      const rows = list.map((id) => { const m = MATERIALS[id], n = m.per ? Math.floor(g(id) / m.per) : 0, kept = n * m.per; return { id, m, n, g: g(id), kept, left: g(id) - kept }; }), add = (k) => rows.reduce((n, r) => n + r[k], 0);
      return { only, rows, sum: add("g"), kept: add("kept"), lost: add("left") };
    }
    function words() {
      const { only, sum, kept, lost } = sums();
      if (state.show === "units") return `${num(kept)} g used + ${num(lost)} g left over = ${num(sum)} g${any() ? "" : ", the same as the parts"}`;
      if (only && state.mat) return `${num(sum)} g of ${num(only.total)} g`;
      if (only) return `${Object.values(only.yields).map(num).join(" + ")} = ${num(only.total)} g`;
      if (state.mat) return `${PARTS.filter((p) => p.yields[state.mat]).map((p) => num(p.yields[state.mat])).join(" + ")} = ${num(sum)} g`;
      return `${PARTS.length} parts add up to ${num(PARTS.reduce((n, p) => n + p.total, 0))} g, and so do the ${MATS.length} materials`;
    }
    const tris = oven.meshes.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);
    function apply() {
      oven.spread(state.apart);
      Object.assign(view.frame, frameAt(state.apart));
      oven.light(any() ? (m) => isOn(m.part, m.mat) : null, (m) => MATERIALS[m.mat].color);
    }
    apply();
    return {
      look: { yaw: -0.62, pitch: 0.3 },
      windows: [
        { label: who, aspect: 0.95, lines: () => (any() ? `${num(sums().sum)} g lit up` : `${PARTS.length} parts, ${num(tris)} triangles`), draw: (c, l) => view.draw(c, l) },
        { label: () => `Microwave, ${num(TOTAL)} g`, aspect: 0.95, lines: words, draw: drawGraph },
      ],
      numbers() {
        const { rows, sum, kept, lost } = sums(), opened = part() ? 1 : PARTS.filter((p) => !state.mat || p.yields[state.mat]).length;
        return [["Lit up", `${num(any() ? sum : TOTAL)} g`], ["Parts to open", opened], ["Materials", rows.length], ...(state.show === "units" ? [["Used in items", `${num(kept)} g`], ["Lost to rounding", `${num(lost)} g`]] : [])];
      },
      table() {
        const { only, rows, sum, kept, lost } = sums(), units = state.show === "units";
        return units
          ? { head: [who(), "Items", "Used", "Left over"], rows: [...rows.map((r) => [r.m.name, r.m.per ? `${r.n} × ${r.m.unit} (${r.m.per} g)` : "none, to waste", `${num(r.kept)} g`, `${num(r.left)} g`]), ["Total", "", `${num(kept)} g`, `${num(lost)} g`]] }
          : { head: [who(), "From", "Grams", "Share"], rows: [...rows.map((r) => [r.m.name, only ? "1 part" : partsWord(PARTS.filter((p) => p.yields[r.id]).length), `${num(r.g)} g`, `${((100 * r.g) / sum).toFixed(1)}%`]), ["Total", "", `${num(sum)} g`, "100%"]] };
      },
      update: apply,
    };
  },
};
