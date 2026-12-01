/* Era as a parameter: one can generator, one brand, four decades. The table marks what changed. */
import { ground } from "../../examples/lib/pilota-can.js";
import { CAN, ERAS, LID, STYLES, buildEraCan } from "../../examples/lib/b11-cans.js";

const FIRST = ERAS[0];
// Which era each part is taken from when only one kind of parameter follows the decade.
const SPLIT = {
  all: (e) => ({ body: e, lid: e, label: e }),
  construction: (e) => ({ body: e, lid: e, label: FIRST, shape: FIRST }),
  size: (e) => ({ body: FIRST, lid: FIRST, label: FIRST, shape: e }),
  label: (e) => ({ body: FIRST, lid: FIRST, label: e }),
};
const ROWS = [
  ["Construction", null],
  ["Body", (p) => CAN[p.body].construction],
  ["Metal, body and lid", (p) => (CAN[p.body].metal === LID[p.lid].metal ? CAN[p.body].metal : `${CAN[p.body].metal}, ${LID[p.lid].metal}`)],
  ["Base", (p) => CAN[p.body].base],
  ["Opening", (p) => LID[p.lid].opening],
  ["Tab", (p) => LID[p.lid].tab],
  ["Proportions", null],
  ["Lid width", (p) => `${CAN[p.shape ?? p.body].end} mm`],
  ["Neck", (p) => (CAN[p.shape ?? p.body].neckHigh ? `${CAN[p.shape ?? p.body].neckHigh} mm high` : "none")],
  ["Lid depth", (p) => `${LID[p.shape ?? p.lid].deep} mm`],
  ["Height and width", (p) => `${CAN[p.body].height} × ${CAN[p.body].diameter} mm`],
  ["Label", null],
  ["Style", (p) => STYLES[p.label].look],
  ["Colors", (p) => STYLES[p.label].colors.join(" ")],
  ["Finish", (p) => STYLES[p.label].finish],
  ["Barcode", (p) => STYLES[p.label].barcode],
];

export default {
  title: "Era as a parameter",
  intro: "One soda can from one generator, set to four decades. The eras are approximate: real cans changed at different times in different places.",
  about: "A decade can be a parameter like any other, setting several details of an item at once. One generator then covers the same product across time, for scenes set in different years. Letting only one kind of detail follow the decade shows how much each one dates the can.",
  notes: "Sizes are typical values from general knowledge, not measured. The brand and all four labels are invented.",
  viewer: { yaw: 0.5, pitch: 0.5 },
  tools: [{ key: "what", label: "What follows the decade", type: "choice", value: "all", options: [["all", "Everything"], ["construction", "Construction"], ["size", "Proportions"], ["label", "Label"]] }],
  views: (s) => ERAS.map((e) => {
    const p = SPLIT[s.what](e), [, opening] = ROWS[4], [, wide] = ROWS[7], [, style] = ROWS[12];
    return { label: `Around the ${e}`, object: buildEraCan({ ...p, opened: true, detail: 0.6 }), setup: ground, frame: { reach: 0.037, rise: 0.058 }, note: `${opening(p)} · lid ${wide(p)} · ${style(p)}` };
  }),
  table(s) {
    const sets = ERAS.map(SPLIT[s.what]);
    return { head: ["Parameter", ...ERAS.map((e) => `Around the ${e}`)], rows: ROWS.map(([name, show]) => {
      const values = show ? sets.map(show) : ERAS.map(() => "");
      return [name, ...values.map((v, i) => (i && v !== values[i - 1] ? { mark: v } : v))];
    }) };
  },
};
