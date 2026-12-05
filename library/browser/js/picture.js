// The picture: the chosen version's model in 3D, with a few tools on it. The peek and the full page show the
// same picture, one at a time, so they share how you look at it: the surface, the sizes, the view and the
// info stay as you left them when you open or close the full page.
// Along the top right, a column of icons: the surface (textured, gray, wire or wireframe), the sizes, the
// grid, the view, and turning by itself. In the bottom right corner, the info icon, and above it, while it
// is on, what you are looking at, a line each.
import { state } from './state.js';
import { specOf, versionNames, shapeOf } from './specs.js';
import { modelFor, loadedViewer, withViewer } from './models.js';

const VIEWS = ['Front', 'Side', 'Top'];   // one button steps through them
const SURFACES = ['Textured', 'Gray', 'Wire', 'Wireframe'];
const SURFACE_NAMES = { Textured: 'Textured', Gray: 'Gray: the shape, with no paint', Wire: 'Wire: the gray shape with its triangles', Wireframe: 'Wireframe: its triangles alone, see-through' };

// The icons, all from one isometric cube: the surfaces as a cube with checkered sides, shaded, or bare
// edges, or its edges with the hidden ones too; the sizes as a corner gauge, three measured arms; the grid as
// the cube's top face laid flat in squares; the view as the cube's three faces, with no edges, filled lightly
// and the one it shows filled in (none when turned by hand); turning as a small cube on its orbit.
const CUBE = 'M12 3L19.8 7.5V16.5L12 21L4.2 16.5V7.5Z M4.2 7.5L12 12L19.8 7.5M12 12V21';
const CUBE_FACES = {
  Top: '12,3 19.8,7.5 12,12 4.2,7.5',
  Front: '4.2,7.5 12,12 12,21 4.2,16.5',
  Side: '12,12 19.8,7.5 19.8,16.5 12,21',
};
const icon = paths => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const face = (points, strength) => `<polygon class="fill" points="${points}" fill-opacity="${strength}"/>`;
const ICONS = {
  Textured: icon(['4.2,7.5 8.1,9.75 8.1,14.25 4.2,12', '8.1,14.25 12,16.5 12,21 8.1,18.75', '15.9,9.75 19.8,7.5 19.8,12 15.9,14.25', '12,16.5 15.9,14.25 15.9,18.75 12,21']
    .map(square => face(square, .9)).join('') + `<path d="${CUBE}"/>`),
  Gray: icon(face(CUBE_FACES.Top, .9) + face(CUBE_FACES.Front, .55) + face(CUBE_FACES.Side, .3) + `<path d="${CUBE}"/>`),
  Wire: icon(`<path d="${CUBE}"/>`),
  Wireframe: icon(`<path d="${CUBE}"/><path d="M12 3V12M4.2 16.5L12 12L19.8 16.5" stroke-dasharray="1.4 1.6" stroke-opacity=".7"/>`),
  Grid: icon('<path d="M12 9L19.8 13.5L12 18L4.2 13.5Z M6.8 15L14.6 10.5M9.4 16.5L17.2 12M6.8 12L14.6 16.5M9.4 10.5L17.2 15"/>'),
  Spin: icon(`<g transform="translate(12 9.6) scale(.5) translate(-12 -12)"><path d="${CUBE}" vector-effect="non-scaling-stroke"/></g><path d="M5.2 13.6A8.5 3.6 0 1 0 18.8 13.6M18.8 13.6L18.9 11.2M18.8 13.6L16.6 13"/>`),
  Sizes: icon('<path d="M12 13V4M12 13L4.2 17.5M12 13L19.8 17.5M10.6 4H13.4M3.5 16.3L4.9 18.7M20.5 16.3L19.1 18.7"/>'),
  Info: icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 11V16.5"/><circle class="fill" cx="12" cy="7.8" r="1"/>'),
};
// The view cube has no edges: its three faces, each drawn a little in from the cube's edges so a thin gap
// shows between them.
const inset = (points, by) => {
  const corners = points.split(' ').map(corner => corner.split(',').map(Number));
  const [cx, cy] = [0, 1].map(axis => corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length);
  return corners.map(([x, y]) => [cx + (x - cx) * by, cy + (y - cy) * by].map(n => n.toFixed(2)).join(',')).join(' ');
};
// Drawn a size up, so its faces reach as far as the edges of the outlined cubes above it.
const cubeIcon = view => icon(`<g transform="translate(12 12) scale(1.16) translate(-12 -12)">${Object.entries(CUBE_FACES).map(([name, points]) => face(inset(points, .86), name === view ? 1 : .35)).join('')}</g>`);

// How you look at it, shared by the peek and the full page.
let surface = 'Textured';
let sizesOn = false;
let gridOn = true;
let spinOn = false;
let viewAngle = null;   // Front, Side or Top; null when turned by hand
let infoOn = false;
const nextSurface = () => SURFACES[(SURFACES.indexOf(surface) + 1) % SURFACES.length];
const nextView = () => (viewAngle ? VIEWS[(VIEWS.indexOf(viewAngle) + 1) % VIEWS.length] : 'Front');

let current = null;     // the picture showing now: the peek's or the full page's
let shownObject = null; // the object it last showed: another one starts at the chosen view again
let backToView = false;  // a new object is on its way: once its model is found, the camera goes to the chosen view
let asked = 0;          // counts the models asked for, so only the last one asked for is shown

// What goes inside a picture: the tools, the info and the note for no model.
export function pictureHtml() {
  return `<div class="picture-tools">
      <button class="icon-tool on" data-surface-step></button>
      <button class="icon-tool" data-sizes title="Sizes, in mm" aria-label="Sizes"></button>
      <button class="icon-tool" data-grid title="Grid" aria-label="Grid"></button>
      <button class="icon-tool view-button" data-view-step></button>
      <button class="icon-tool" data-spin title="Turn by itself" aria-label="Turn by itself"></button>
    </div>
    <span class="no-picture"></span>
    <div class="picture-info"><button class="icon-tool" data-info title="Info" aria-label="Info">${ICONS.Info}</button><div class="info-text"><span class="version-name"></span><span class="picture-note"></span><span class="triangle-count"></span><span class="grid-note"></span></div></div>`;
}

// Shows the chosen version's model in this picture, loading the viewer the first time. Finding the model can
// take a moment the first time (a probe is read), so the version's name shows first.
export function showPicture(picture) {
  if (!picture || !state.object) return;
  current = picture;
  if (state.object !== shownObject) backToView = true;
  shownObject = state.object;
  nameVersion();
  markTools();
  const mine = ++asked;
  modelFor(state.object, state.version, shapeOf(state.object)).then(model => {
    if (mine !== asked || picture !== current || !picture.isConnected) return;
    picture.classList.toggle('has-model', !!model.source);
    picture.querySelector('.picture-note').replaceChildren(...(model.notes || []).map(line => Object.assign(document.createElement('span'), { textContent: line })));
    picture.querySelector('.no-picture').textContent = model.missing || '';
    countTriangles();
    if (!model.source && !loadedViewer()) return;
    withViewer(viewer => {
      if (mine !== asked || picture !== current || !picture.isConnected) return;
      const view = backToView ? { view: viewAngle } : {};
      backToView = false;
      viewer.show(picture, model.source, event => {
        if (event === 'turned') {
          viewAngle = null;
          markTools();
        }
        countTriangles();
      }, { surface, sizes: sizesOn, grid: gridOn, spin: spinOn, ...view });
    });
  });
}

// The info names the version, a line each for the variant, the damage and the look: the chosen one, or
// "version", one pointed at for a moment.
export function nameVersion(version = state.version) {
  const name = current?.querySelector('.version-name');
  if (!name || !state.object) return;
  name.replaceChildren(...versionNames(specOf(state.object), version).map(text => Object.assign(document.createElement('span'), { textContent: text })));
}

// The buttons show what they are on, and say what comes next.
function markTools() {
  const find = selector => current?.querySelector(selector);
  const surfaceButton = find('[data-surface-step]');
  if (!surfaceButton) return;
  surfaceButton.innerHTML = ICONS[surface];
  surfaceButton.title = `${SURFACE_NAMES[surface]} · click for ${nextSurface()}`;
  surfaceButton.setAttribute('aria-label', `Surface: ${surface}. Show ${nextSurface()}`);

  const sizesButton = find('[data-sizes]');
  sizesButton.innerHTML ||= ICONS.Sizes;
  sizesButton.classList.toggle('on', sizesOn);
  sizesButton.setAttribute('aria-pressed', sizesOn);

  for (const [selector, on, iconName] of [['[data-grid]', gridOn, 'Grid'], ['[data-spin]', spinOn, 'Spin']]) {
    const button = find(selector);
    button.innerHTML ||= ICONS[iconName];
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', on);
  }

  const viewButton = find('[data-view-step]'), next = nextView();
  viewButton.classList.toggle('on', !!viewAngle);
  viewButton.innerHTML = cubeIcon(viewAngle);
  viewButton.title = (viewAngle ? viewAngle + ' view' : 'Turned by hand') + ` · click for ${next}, double-click the model to start again`;
  viewButton.setAttribute('aria-label', `View: ${viewAngle || 'turned by hand'}. Show ${next}`);

  const infoButton = find('[data-info]');
  infoButton.classList.toggle('on', infoOn);
  infoButton.setAttribute('aria-pressed', infoOn);
  infoButton.parentElement.classList.toggle('on', infoOn);
  countTriangles();
}

// The model's triangle count, in the info, and the grid's square, so the grid reads as a scale.
function countTriangles() {
  const count = current?.querySelector('.triangle-count');
  const triangles = loadedViewer()?.triangles();
  const shown = current?.classList.contains('has-model');
  if (count) count.textContent = triangles && shown ? triangles.toLocaleString() + ' triangles' : '';
  const square = loadedViewer()?.gridSquare();
  const gridNote = current?.querySelector('.grid-note');
  if (gridNote) gridNote.textContent = square && shown ? `Grid: ${square.toLocaleString()} mm squares` : '';
  document.dispatchEvent(new Event('picture-changed'));   // the Shape tab shows the count against the budget
}

// A click on one of the tools, wherever the picture is.
document.addEventListener('click', e => {
  const on = selector => e.target.closest(selector);
  if (!current?.contains(e.target)) return;
  if (on('[data-view-step]')) {
    viewAngle = nextView();
    spinOn = false;   // a view holds still
    loadedViewer()?.setSpin(false);
    loadedViewer()?.setView(viewAngle);
  } else if (on('[data-surface-step]')) {
    surface = nextSurface();
    loadedViewer()?.setSurface(surface);
  } else if (on('[data-sizes]')) {
    sizesOn = !sizesOn;
    loadedViewer()?.setSizes(sizesOn);
  } else if (on('[data-grid]')) {
    gridOn = !gridOn;
    loadedViewer()?.setGrid(gridOn);
  } else if (on('[data-spin]')) {
    spinOn = !spinOn;
    loadedViewer()?.setSpin(spinOn);
  } else if (on('[data-info]')) {
    infoOn = !infoOn;
  } else {
    return;
  }
  markTools();
});
