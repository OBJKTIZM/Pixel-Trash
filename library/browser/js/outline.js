// The outline tools (map part 6, outline editing, proposed 2026-12-05): some points of a shape can be dragged
// on the model itself, a spun profile's rings, a tube frame's bends and ends, a panel box's row lines. A point
// moves only where a size in the spec moves it: a drag changes that size, or two of them for a point that
// moves both ways (a ring's width and height), and stops at the ends of their ranges, so an edited outline is
// always one the spec allows. A curve's middle (a bottle's shoulder) drags from straight to about 0.8 round, and
// up and down between its rings. A point no ranged size moves is shown hollow and doesn't drag.
//
// The points come from the probe's build (userData.points), drawn by the viewer; which sizes move each, and
// how far, from the probes' own pointSizes (js/models.js outlineOf), worked out again after each change.
// A drag moves the Shape panel's sliders as it goes, and is kept like a slider's move.
import { state } from './state.js';
import { shapeOf } from './specs.js';
import { outlineOf, loadedViewer } from './models.js';
import { setFromOutline, sizesNow } from './shape.js';

const upper = text => String(text).charAt(0).toUpperCase() + String(text).slice(1);
const round = (value, step) => Math.round(value / step) * step;

let on = false;
let known = null;     // {object, points: Map id → point with its sizes and curveMoves}
let asked = 0;
let drag = null;      // while dragging: {id, element, start {x, y}, movers, values}
let label = null;     // the point's name, or what a drag sets, by the dot

export function setOutlineOn(value) {
  on = value;
  clearTimeout(waiting);
  waiting = null;
  if (!on) known = null;
  learn();
}

// Which sizes move each point, for the model shown; worked out a moment after it changes, never mid-drag
let waiting = null;
function learn() {
  if (!on || drag || waiting) return;   // one wait at a time: the picture may tell of changes every frame while it settles
  waiting = setTimeout(async () => {
    waiting = null;
    const object = state.object, mine = ++asked;
    if (!object || !loadedViewer()?.outlinePoints().length) return mark();
    const points = await outlineOf(object, state.version, shapeOf(object));
    if (mine !== asked || object !== state.object) return;
    known = points ? { object, points: new Map(points.map(point => [point.id, point])) } : null;
    mark();
  }, 250);
}

// Each dot as it is: draggable, through which sizes, or held
function mark() {
  const viewer = loadedViewer();
  if (!viewer) return;
  for (const point of viewer.outlinePoints()) {
    const element = viewer.outlineDot(point.id);
    if (!element) continue;
    const found = known?.object === state.object ? known.points.get(point.id) : null;
    const ranged = found ? found.sizes.filter(size => movable(size) && lineWay(found, size.move))   // as a drag would use them
      .sort((a, b) => reach(b) - reach(a)) : [];   // named by how far each can move it
    const free = ranged.length || found?.curveMoves;
    element.classList.toggle('held', !!found && !free);
    element.classList.toggle('waiting', !found);
    element.dataset.title = `${upper(point.id)}${found ? ' · ' + (free ? [...ranged.slice(0, 2).map(size => size.size), ...(found.curveMoves ? ['curve'] : [])].join(', ') : follower(found) ? `follows ${follower(found).of || follower(found).size}` : 'fixed') : ''}`;
  }
}

document.addEventListener('outline-drawn', () => {
  mark();
  learn();
});
document.addEventListener('picture-changed', learn);


// ---- Dragging a dot

// The screen's move for one unit of a mover (a mm of a size, or a whole step of a curve), in px
function screenStep(point, metres) {
  const viewer = loadedViewer(), at = viewer.shownAt(point), along = viewer.shownMove(point, metres);
  const from = viewer.screenOf(at);
  const to = viewer.screenOf(at.map((value, i) => value + along[i]));
  return { x: to.x - from.x, y: to.y - from.y };
}

// The share a held point follows, if any: a size with no range of its own, moved by its parent
const follower = found => found.sizes.find(size => !size.range && lineWay(found, size.move));

// How far a size can move a point, across its whole range
const reach = size => Math.hypot(...size.move) * (size.range[1] - size.range[0]);

// A size a drag can change: one with a range that has room (a range of 1.0 to 1.0 has none)
const movable = size => size.range && size.range[1] > size.range[0];

// Whether a size's move suits the point: a row line goes only up and down, a column line only side to side
function lineWay(point, [x, y, z]) {
  if (point.kind === 'row') return Math.abs(y) >= Math.max(Math.abs(x), Math.abs(z));
  if (point.kind === 'column') return Math.abs(x) >= Math.max(Math.abs(y), Math.abs(z));
  return true;
}

// The one or two movers that carry the point best: the largest on the screen, and a second that moves it
// another way (a ring's height beside its width).
function moversOf(point) {
  const values = sizesNow(state.object), curve = shapeOf(state.object)?.curves?.[point.id] ?? point.curve;
  // A curve's middle drags its curve; the sizes that also move it belong to the rings either side
  const all = [
    // A panel box's row line moves up and down only, and its column line (a side by side's line between its
    // doors) side to side only: the box's depth carries its front face, not the line
    ...(point.curveMoves ? [] : point.sizes).filter(size => movable(size) && values[size.size] != null && lineWay(point, size.move)).map(size => ({
      kind: 'size', name: size.size, range: size.range, start: values[size.size], step: .5,
      screen: screenStep(point, size.move.map(value => value / 1000)),
    })),
    ...Object.entries(point.curveMoves || {}).map(([axis, move]) => ({
      // Out from straight to the curve's max: about 0.8, or the build's own place where that is further out (the
      // spun profile recipe, agreed 2026-12-06, and the probes' curveAt); all the way, one middle ring makes a
      // corner, not a round. Up stays between the rings either side, as the probes keep it.
      kind: 'curve', name: axis, range: axis === 'out' ? [0, point.curve?.max ?? Math.max(.8, curve[axis])] : [.05, .95], start: curve[axis], step: .01, screen: screenStep(point, move),
    })),
  ].filter(mover => Math.hypot(mover.screen.x, mover.screen.y) > .02)   // a mover that hardly shows would leap
    .sort((a, b) => Math.hypot(b.screen.x, b.screen.y) - Math.hypot(a.screen.x, a.screen.y));
  const [first] = all;
  if (!first) return [];
  const length = mover => Math.hypot(mover.screen.x, mover.screen.y);
  const second = all.find(mover => mover !== first && mover.kind === first.kind && length(mover) > length(first) * .3
    && Math.abs(first.screen.x * mover.screen.y - first.screen.y * mover.screen.x) / (length(first) * length(mover)) > .5);
  return second ? [first, second] : [first];
}

// How far each mover goes to carry the point by the drag (dx, dy), as near as they can: one alone along its
// own line, two by solving for both
function solve(movers, dx, dy) {
  const [a, b] = movers;
  if (!b) return [(a.screen.x * dx + a.screen.y * dy) / (a.screen.x ** 2 + a.screen.y ** 2)];
  const det = a.screen.x * b.screen.y - a.screen.y * b.screen.x;
  return [(dx * b.screen.y - dy * b.screen.x) / det, (a.screen.x * dy - a.screen.y * dx) / det];
}

function apply(dx, dy) {
  const amounts = solve(drag.movers, dx, dy);
  const sizes = {}, curves = {};
  drag.movers.forEach((mover, i) => {
    const value = Math.min(mover.range[1], Math.max(mover.range[0], round(mover.start + amounts[i], mover.step)));
    if (mover.kind === 'size' && Math.abs(value - mover.start) < mover.step) return;   // hardly moved: left as it was, so a share still follows
    if (mover.kind === 'size') sizes[mover.name] = +value.toFixed(2);
    else curves[drag.id] = { ...(curves[drag.id] || drag.curve), [mover.name]: +value.toFixed(2) };
  });
  const curve = curves[drag.id];
  const said = curve ? `${upper(drag.id)}: ${Math.round(curve.out * 100)}% round, ${Math.round(curve.up * 100)}% up`
    : Object.entries(sizes).map(([name, value]) => `${upper(name)} ${Math.round(value * 10) / 10}`).join(' · ');
  showLabel(drag.element, said);
  if (JSON.stringify([sizes, curves]) === drag.last) return;
  drag.last = JSON.stringify([sizes, curves]);
  setFromOutline(state.object, { sizes, curves });
}

document.addEventListener('pointerdown', e => {
  const element = e.target.closest('.outline-point');
  if (!element || !on || e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  const point = known?.object === state.object ? known.points.get(element.dataset.point) : null;
  const movers = point ? moversOf(point) : [];
  if (!movers.length) return;
  drag = {
    id: point.id, element, movers, start: { x: e.clientX, y: e.clientY },
    curve: (({ max, ...setting }) => setting)(shapeOf(state.object)?.curves?.[point.id] ?? point.curve ?? {}),   // the setting, without the build's limit
  };
  element.classList.add('dragging');
  loadedViewer()?.holdFrame(true);
  document.querySelectorAll('.part-name').forEach(name => { name.hidden = true; });   // the part's name gives way to the point's
  try { element.setPointerCapture(e.pointerId); } catch {}
});

document.addEventListener('pointermove', e => {
  if (drag) {
    apply(e.clientX - drag.start.x, e.clientY - drag.start.y);
    return;
  }
  const element = e.target.closest?.('.outline-point');
  showLabel(element, element?.dataset.title);
});

const stop = () => {
  if (!drag) return;
  drag.element.classList.remove('dragging');
  loadedViewer()?.holdFrame(false);
  showLabel(null);
  drag = null;
  learn();   // which sizes move each point, at the new setting
};
document.addEventListener('pointerup', stop);
document.addEventListener('pointercancel', stop);

// The label by a dot: its name and sizes on pointing, what it sets while dragged
function showLabel(element, text) {
  if (!element || !text) {
    if (label) label.hidden = true;
    return;
  }
  label ??= Object.assign(document.createElement('span'), { className: 'point-name' });
  const host = element.parentElement;
  if (label.parentElement !== host) host.append(label);
  label.hidden = false;
  label.textContent = text;
  const [x, y] = (element.style.transform.match(/-?[\d.]+(?=px)/g) || [0, 0]).map(Number);
  label.style.transform = `translate(${(x + 12).toFixed(0)}px, ${(y - 10).toFixed(0)}px) translateY(-100%)`;
}
