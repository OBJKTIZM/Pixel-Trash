/* Spec evolution: six mutated copies of one bottle spec, each scored from its mesh. The best is kept and bred again. */
import { loadModel } from "../../app/engine.js";
import { makeBooth } from "../../app/booth.js";
import { makeShot, setWires, strokeLine } from "../../examples/lib/b04-kit.js";
import { BUDGET, FIRST, WEIGHT, brood, buildBottle, halfWidths, scored, widthsOf } from "../../examples/lib/b05-bottle.js";

const START_SEED = 1, FRAME = { reach: 0.05, rise: 0.143, y: 0.14, pad: 1.05 };
function freeModel(object) {
  object.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose();
    o.material.dispose();
  });
}
// The target is a real model's outline and size, measured the same way as every bottle.
async function getTarget() {
  const model = await loadModel(new URL("../../../assets/extra/glass-bottle_02.glb", import.meta.url).href), list = [];
  model.updateMatrixWorld(true);
  model.traverse((o) => { if (o.isMesh) list.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
  const target = widthsOf(list);
  list.forEach((g) => g.dispose());
  freeModel(model);
  return target;
}

const start = (t) => ({ generation: 1, parent: scored(FIRST, t), track: [] });
function begin(seed, t) { const s = start(t); s.children = brood(s.parent, seed, 1, t); s.track = [s.parent.total]; return s; }
const bestOf = (s) => [s.parent, ...s.children].reduce((a, b) => (b.total > a.total ? b : a));
function next(s, seed, t) {
  const parent = bestOf(s), generation = s.generation + 1;
  return { generation, parent, children: brood(parent, seed, generation, t), track: [...s.track, parent.total] };
}
// The target's outline, drawn over each bottle. It doesn't turn with the model.
function targetLine(t) {
  const half = halfWidths(t), pts = [...half.map(([h, w]) => [w, h, 0]), ...half.reverse().map(([h, w]) => [-w, h, 0])];
  const line = strokeLine([...pts, pts[0]], 0.8);
  Object.assign(line.material, { depthTest: false, transparent: true });
  line.renderOrder = 5;
  return line;
}
const num = (v) => (Math.round(v * 10) / 10).toFixed(1);

// The kept spec's score by generation. Colors come from the page, so it suits light and dark.
function drawChart(canvas, track) {
  const x2 = canvas.getContext("2d"), k = canvas.width / canvas.clientWidth, W = canvas.clientWidth, H = canvas.clientHeight, L = 40, R = 16, T = 18, B = 34;
  const ink = (name) => { canvas.style.color = `var(--${name})`; return getComputedStyle(canvas).color; };
  x2.setTransform(k, 0, 0, k, 0, 0);
  x2.clearRect(0, 0, W, H);
  x2.font = `13px ${getComputedStyle(canvas).fontFamily}`;
  const lo = Math.min(0, Math.floor(track[0] / 25) * 25), n = Math.max(5, track.length), x = (i) => L + ((W - L - R) * i) / (n - 1), y = (v) => T + ((H - T - B) * (100 - v)) / (100 - lo);
  const mute = ink("faint"), grid = ink("line"), blue = ink("blue");
  x2.textBaseline = "middle"; x2.textAlign = "right"; x2.lineWidth = 1; x2.strokeStyle = grid; x2.fillStyle = mute;
  for (let v = lo; v <= 100; v += 50) { x2.beginPath(); x2.moveTo(L, y(v)); x2.lineTo(W - R, y(v)); x2.stroke(); x2.fillText(v, L - 8, y(v)); }
  x2.fillText(n, W - R, H - 14);
  x2.textAlign = "left";
  x2.fillText(W < 150 ? "1" : "Generation 1", L, H - 14);
  x2.strokeStyle = x2.fillStyle = blue; x2.lineWidth = 2.5; x2.lineJoin = "round";
  x2.beginPath(); track.forEach((v, i) => x2.lineTo(x(i), y(v))); x2.stroke();
  x2.beginPath(); x2.arc(x(track.length - 1), y(track.at(-1)), 4.5, 0, 7); x2.fill();
  x2.setTransform(1, 0, 0, 1, 0, 0);
}

export default {
  title: "Spec evolution",
  intro: "A bottle spec and six copies, each with three fields changed at random, two of which always affect the outline. The blue line is the target: the outline of glass-bottle_02.glb. The outlined window scores best. Every score is measured from the same mesh you see.",
  about: "Evolving a spec means changing a few fields at random, scoring the results, keeping the best one, and repeating. It tries more combinations than a person would by hand, but finds only what the score rewards. Numbers shows which fields changed.",
  notes: `Score: 100 − outline % − size % − ${WEIGHT} × over budget %. Outline is how far the width is off at 116 heights from 6 sides, as a share of the target. Size is the average of height and width. Over budget counts triangles above ${BUDGET}. Numbers are rounded, and nothing looks at the label or the material. The same seed always gives the same bottles. If no copy beats the kept spec, it's kept again.`,
  tools: [
    { key: "next", label: "Keep the best, breed the next", type: "action" },
    { key: "ten", label: "Run 10 generations", type: "action" },
    { key: "reset", label: "Start over", type: "action" },
    { key: "seed", label: "Seed", type: "slider", min: 1, max: 40, value: START_SEED },
    { key: "wire", label: "Wireframe", type: "switch", value: false },
  ],
  async start(state, kit) {
    const t = await getTarget(), booth = makeBooth();
    let run = begin(state.seed, t);
    const all = () => [run.parent, ...run.children], name = (i) => (i ? `Copy ${i}` : run.generation === 1 ? "First spec" : "Kept spec");
    const shots = all().map(() => { const s = makeShot(booth); s.scene.add(targetLine(t)); return s; });
    const show = () => all().forEach((kid, i) => { shots[i].show(buildBottle(kid.spec), FRAME); if (state.wire) setWires(shots[i].object, true); });
    show();
    new MutationObserver(() => kit.draw()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return {
      look: { yaw: 0.35, pitch: 0.08 }, lo: -0.3, hi: 1.2,
      windows: [
        ...shots.map((s, i) => ({
          label: () => `${name(i)}: ${num(all()[i].total)}`,
          lines: () => { const b = all()[i]; return [`−${num(b.outline)} outline`, `−${num(b.size)} size`, `−${num(WEIGHT * b.over)} budget`]; },
          on: () => all()[i] === bestOf(run), aspect: 0.8, draw: (c, v) => s.draw(c, v),
        })),
        { label: "Score kept", lines: () => [`Generation ${run.generation}`, `Began at ${num(run.track[0])}`, `Now ${num(run.track.at(-1))}`], aspect: 0.8, draw: (c) => drawChart(c, run.track) },
      ],
      numbers() {
        const b = bestOf(run);
        return [["Generation", run.generation], ["Best", `${name(all().indexOf(b))}, ${num(b.total)}`], ["Score", `100 − ${num(b.outline)} − ${num(b.size)} − ${num(WEIGHT * b.over)}`], ["Height", `${Math.round(b.height)} mm, target ${Math.round(t.height)}`], ["Width", `${Math.round(b.wide)} mm, target ${Math.round(t.wide)}`], ["Triangles", `${b.tris}, budget ${BUDGET}`]];
      },
      table: () => ({ head: ["Spec", ...all().map((_, i) => name(i))], rows: [
        ["score", ...all().map((b) => (b === bestOf(run) ? { mark: num(b.total) } : num(b.total)))],
        ["outline off", ...all().map((b) => `${num(b.outline)}%`)], ["size off", ...all().map((b) => `${num(b.size)}%`)], ["over budget", ...all().map((b) => `${Math.round(b.over)}%`)],
        ["triangles", ...all().map((b) => b.tris)],
        ...Object.keys(FIRST).map((k) => [k, ...all().map((b, i) => (i && b.changed.includes(k) ? { mark: b.spec[k] } : b.spec[k]))]),
      ] }),
      update(key) {
        if (key === "next") run = next(run, state.seed, t);
        if (key === "ten") for (let i = 0; i < 10; i++) run = next(run, state.seed, t);
        if (key === "reset" || key === "seed") run = begin(state.seed, t);
        show();
      },
    };
  },
};
