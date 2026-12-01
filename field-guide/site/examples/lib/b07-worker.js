/* Background work for the b07 cards: meshing, ray casting and painting, off the page's own thread. */
import * as props from "./b07-props.js";
import { bakeAO, bakeNormals, curvature, makeTree, polygonize } from "./b07-bake.js";
import { paints } from "./b07-paint.js";

const jobs = {
  high({ shape, marks, step, curve }) {
    const t = performance.now();
    const [f, [lo, hi]] = shape === "ammo" ? [props.ammoBox, props.AMMO_BOX] : [props.fuelCan(marks), props.FUEL_BOX];
    const high = polygonize(f, lo, hi, step);
    const value = curve ? curvature(high, curve) : null;
    return { high, value, tree: makeTree(high.pos, high.index), ms: performance.now() - t };
  },
  low({ shape, ...options }) { return props[shape](options); },
  tree({ pos }) { return makeTree(pos, null); },
  normals: bakeNormals,
  ao: bakeAO,
  paint({ name, ...rest }) { return paints[name](rest); },
};
onmessage = ({ data: { id, name, args } }) => {
  try {
    const result = jobs[name](args), move = new Set();
    const dig = (v) => { if (ArrayBuffer.isView(v)) move.add(v.buffer); else if (v && typeof v === "object") Object.values(v).forEach(dig); };
    dig(result);
    postMessage({ id, result }, [...move]);
  } catch (err) { postMessage({ id, error: String(err.stack || err) }); }
};
