/* A row of steps joined by arrows, for the b15 diagrams. On a phone the steps stack.
   makeFlow(steps, pick)   steps: [{ name, tag, mock }]. set(i, state, line) with state "wait" | "run" | "ok" | "no" | "skip" */
import { make } from "../../app/compat-lesson.js";
import { el } from "./b15-kit.js";

export const FLOW = `.b15-flow{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:22px;counter-reset:s}
.pt-lesson .b15-flow button{position:relative;border:2px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);padding:8px 9px 9px;text-align:left;display:grid;gap:3px;align-content:start;min-height:112px;font-size:13px;line-height:1.3;white-space:normal}
.pt-lesson .b15-flow button b{font:400 14px/1.25 "IBM Plex Sans",sans-serif}
.b15-flow button>span{color:var(--mute);font-weight:400}.b15-flow button i{font-style:normal;font-weight:400;display:flex;gap:6px;align-items:center;min-height:20px}
.b15-flow button i::before{content:attr(data-mark);display:grid;place-items:center;width:20px;height:20px;border-radius:50%;font-size:12px;background:var(--g2);color:var(--mute);flex:none}
.b15-flow button+button::before{content:"";position:absolute;right:100%;top:50%;margin-right:2px;width:20px;height:3px;background:var(--line);transform:translateY(-50%)}
.b15-flow button+button::after{content:"";position:absolute;right:100%;top:50%;margin-right:2px;border:6px solid transparent;border-left:8px solid var(--line);border-right:0;transform:translateY(-50%)}
.pt-lesson .b15-flow button.wait{border-style:dashed}.pt-lesson .b15-flow button.wait b{color:var(--mute)}
.pt-lesson .b15-flow button.run{border-color:var(--blue)}.pt-lesson .b15-flow button.ok{border-color:var(--ok)}.pt-lesson .b15-flow button.no{border-color:var(--no);background:var(--nobg)}
.pt-lesson .b15-flow button.skip{border-style:dashed;opacity:.75}.pt-lesson .b15-flow button.skip b{text-decoration:line-through;color:var(--mute)}
.b15-flow .run i{color:var(--blue)}.b15-flow .ok i{color:var(--ok)}.b15-flow .ok i::before{background:var(--ok);color:var(--bg)}.b15-flow .no i{color:var(--no)}.b15-flow .no i::before{background:var(--no);color:var(--bg)}.b15-flow .skip i,.b15-flow .wait i{color:var(--mute)}
.b15-flow .ok+button::before,.b15-flow .ok+button::after{--line:var(--ok)}.b15-flow .no+button::before,.b15-flow .no+button::after{--line:var(--no)}
.pt-lesson .b15-flow button.ok+button::before{background:var(--ok)}.pt-lesson .b15-flow button.ok+button::after{border-left-color:var(--ok)}.pt-lesson .b15-flow button.no+button::before{background:repeating-linear-gradient(90deg,var(--no) 0 4px,transparent 4px 8px)}.pt-lesson .b15-flow button.no+button::after{border-left-color:var(--no)}
.pt-lesson .b15-flow button[aria-pressed=true]{background:var(--card);color:var(--ink);box-shadow:0 0 0 3px var(--blue)}.pt-lesson .b15-flow button.no[aria-pressed=true]{background:var(--nobg)}
.b15-flow em{font-style:normal;font-size:11px;font-weight:400;color:var(--mute);justify-self:start}.b15-flow em.real{color:var(--blue);border-color:currentColor}
@media(max-width:820px){.b15-flow{grid-template-columns:minmax(0,1fr);gap:16px}.pt-lesson .b15-flow button{min-height:0;grid-template-columns:minmax(0,1fr) auto auto;gap:2px 8px;padding:7px 10px;align-items:center}.pt-lesson .b15-flow button b{grid-row:1;grid-column:1}.b15-flow button>span{grid-column:1/-1}.b15-flow button>span:empty{display:none}
.b15-flow button i{grid-row:1;grid-column:3}.b15-flow em{grid-row:1;grid-column:2;justify-self:end}.b15-flow button+button::before{right:auto;left:26px;top:auto;bottom:100%;margin:0 0 2px;width:3px;height:13px;transform:none}.b15-flow button+button::after{right:auto;left:21.5px;top:auto;bottom:100%;margin-bottom:2px;border:6px solid transparent!important;border-top:8px solid var(--line)!important;border-bottom:0!important;transform:none}
.pt-lesson .b15-flow button.ok+button::after{border-top-color:var(--ok)!important}.pt-lesson .b15-flow button.no+button::after{border-top-color:var(--no)!important}.pt-lesson .b15-flow button.no+button::before{background:var(--no)}}`;

const WORDS = { wait: ["", "waiting"], run: ["…", "running"], ok: ["✓", "passed"], no: ["✕", "failed"], skip: ["", "not reached"] };
export function makeFlow(steps, pick) {
  const box = el("div", { className: "b15-flow", style: `--n:${steps.length}` });
  const nodes = steps.map((s, i) => {
    const state = el("i"), line = el("span"), b = make("button", { type: "button" }, el("b", { textContent: s.name }), el("em", { className: s.mock ? "" : "real", textContent: s.mock ?? "Runs here" }), state, line);
    b.addEventListener("click", () => pick(i));
    box.append(b);
    return { b, state, line };
  });
  return {
    box,
    set(i, kind, line = "", words) { const n = nodes[i]; n.b.className = kind; n.state.dataset.mark = WORDS[kind][0] || "·"; n.state.textContent = words ?? WORDS[kind][1]; n.line.textContent = line; },
    show(i) { nodes.forEach((n, k) => n.b.setAttribute("aria-pressed", k === i)); },
  };
}
