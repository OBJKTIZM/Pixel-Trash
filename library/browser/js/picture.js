// The picture: the chosen version's model in 3D, with a few tools on it. The peek and the full page show the
// same picture, one at a time, so they share how you look at it: the surface, the sizes and the view stay
// as you left them when you open or close the full page.
// The tools sit in the picture's corners (the owner's pick from the mock-ups, 2026-12-06, mockups/picture-tools.html):
// top left the surface, its four opening downward; top right the view, with the sizes, outline and all
// versions in a column under it; bottom right turning by itself (and, in the peek, the sliders that open the
// area under the picture, js/object.js); bottom left the info icon. The info is the model's numbers alone, a
// small stack on the picture that takes the icon's place while it shows; a click on it hides it again.
import { state } from './state.js';
import { specOf, versionNames, shapeOf, damageGone } from './specs.js';
import { escapeHtml } from './catalog.js';
import { modelFor, loadedViewer, withViewer } from './models.js';
import { setOutlineOn } from './outline.js';

const VIEWS = ['Front', 'Side', 'Top'];   // one button steps through them
// The owner's order (2026-12-08): the paint, then its triangles drawn on it, then the paint taken off, then the
// triangles alone; and back to the paint
const SURFACES = ['Textured', 'TexturedWire', 'Wire', 'Wireframe'];
const SURFACE_WORDS = { TexturedWire: 'Textured wire' };   // a surface's name in words, where it isn't its key
const surfaceWord = name => SURFACE_WORDS[name] || name;
const SURFACE_NAMES = { Textured: 'Textured', TexturedWire: 'Textured wire: the paint with its triangles', Wire: 'Wire: the gray shape with its triangles', Wireframe: 'Wireframe: its triangles alone, see-through' };

// The icons, all from one isometric cube: the surfaces as a cube with checkered sides; checkered with a
// diagonal across each face, its triangles; shaded with the diagonals; or its edges with the hidden ones too; the sizes as a corner gauge, three measured arms; the view as
// the cube's three faces, with no edges, filled lightly
// and the one it shows filled in (none when turned by hand); turning as a small cube on its orbit.
const CUBE = 'M12 3L19.8 7.5V16.5L12 21L4.2 16.5V7.5Z M4.2 7.5L12 12L19.8 7.5M12 12V21';
const TRIANGLES = 'M4.2 7.5H19.8M4.2 7.5L12 21M19.8 7.5L12 21';   // a diagonal across each face
const CHECKERS = ['4.2,7.5 8.1,9.75 8.1,14.25 4.2,12', '8.1,14.25 12,16.5 12,21 8.1,18.75', '15.9,9.75 19.8,7.5 19.8,12 15.9,14.25', '12,16.5 15.9,14.25 15.9,18.75 12,21'];
const CUBE_FACES = {
  Top: '12,3 19.8,7.5 12,12 4.2,7.5',
  Front: '4.2,7.5 12,12 12,21 4.2,16.5',
  Side: '12,12 19.8,7.5 19.8,16.5 12,21',
};
const icon = paths => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const face = (points, strength) => `<polygon class="fill" points="${points}" fill-opacity="${strength}"/>`;
const ICONS = {
  Textured: icon(CHECKERS.map(square => face(square, .9)).join('') + `<path d="${CUBE}"/>`),
  TexturedWire: icon(CHECKERS.map(square => face(square, .9)).join('') + `<path d="${CUBE}"/><path d="${TRIANGLES}" stroke-opacity=".8"/>`),
  Wire: icon(face(CUBE_FACES.Top, .55) + face(CUBE_FACES.Front, .35) + face(CUBE_FACES.Side, .2) + `<path d="${CUBE}"/><path d="${TRIANGLES}" stroke-opacity=".8"/>`),
  Wireframe: icon(`<path d="${CUBE}"/><path d="M12 3V12M4.2 16.5L12 12L19.8 16.5" stroke-dasharray="1.4 1.6" stroke-opacity=".7"/>`),
  Spin: icon(`<g transform="translate(12 9.6) scale(.5) translate(-12 -12)"><path d="${CUBE}" vector-effect="non-scaling-stroke"/></g><path d="M5.2 13.6A8.5 3.6 0 1 0 18.8 13.6M18.8 13.6L18.9 11.2M18.8 13.6L16.6 13"/>`),
  Sizes: icon('<path d="M12 13V4M12 13L4.2 17.5M12 13L19.8 17.5M10.6 4H13.4M3.5 16.3L4.9 18.7M20.5 16.3L19.1 18.7"/>'),
  All: icon([[7.6, 7.4], [16.4, 7.4], [7.6, 16.6], [16.4, 16.6]].map(([x, y]) =>
    `<g transform="translate(${x} ${y}) scale(.42) translate(-12 -12)"><path d="${CUBE}" vector-effect="non-scaling-stroke"/></g>`).join('')),
  // The outline: the cube's outline, with a dot on each corner to drag
  Outline: icon('<path d="M12 3L19.8 7.5V16.5L12 21L4.2 16.5V7.5Z" stroke-opacity=".55"/>' + [[12, 3], [19.8, 7.5], [19.8, 16.5], [12, 21], [4.2, 16.5], [4.2, 7.5]]
    .map(([x, y]) => `<circle class="fill" cx="${x}" cy="${y}" r="1.7"/>`).join('')),
  Info: icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 11V16.5"/><circle class="fill" cx="12" cy="7.8" r="1"/>'),
  // The peek's lower tools (versions, shape, texture, export): two sliders
  Sliders: icon('<path d="M4.5 8.5H19.5M4.5 15.5H19.5"/><circle class="fill" cx="9" cy="8.5" r="2.1"/><circle class="fill" cx="15" cy="15.5" r="2.1"/>'),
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
let spinOn = false;
let outlineOn = false;  // the outline's points on the model, to drag (js/outline.js)
let viewAngle = null;   // Front, Side or Top; null when turned by hand
let allOn = false;      // every version with a model at once, as a lineup
let lineupShown = null; // while the lineup shows: {shown, total}
const INFO_KEY = 'pixel-trash-info';
let infoOn = false;     // the model's numbers on the picture; off at first, and kept for the next visit
try { infoOn = localStorage.getItem(INFO_KEY) === 'on'; } catch {}
const nextSurface = () => SURFACES[(SURFACES.indexOf(surface) + 1) % SURFACES.length];
const nextView = () => (viewAngle ? VIEWS[(VIEWS.indexOf(viewAngle) + 1) % VIEWS.length] : 'Front');

let current = null;     // the picture showing now: the peek's or the full page's
let shownObject = null; // the object it last showed: another one starts at the chosen view again
let backToView = false;  // a new object is on its way: once its model is found, the camera goes to the chosen view
let asked = 0;          // counts the models asked for, so only the last one asked for is shown

// What goes inside a picture: the tools in three corners, the info in the fourth, and the note for no model.
// Pointing at the surface opens the four surfaces in a column under it, to pick one at once; a click on the
// surface itself still steps on. "lowerTools": the peek's sliders, which open the area under its picture.
export function pictureHtml({ lowerTools = false } = {}) {
  return `<div class="picture-tools at-top-left">
      <div class="surface-pick">
        <button class="icon-tool on" data-surface-step></button>
        <div class="surface-row" role="group" aria-label="Surface">${SURFACES.map(name =>
          `<button class="icon-tool" data-surface="${name}" title="${SURFACE_NAMES[name]}" aria-label="${surfaceWord(name)}">${ICONS[name]}</button>`).join('')}</div>
      </div>
    </div>
    <div class="picture-tools at-top-right">
      <button class="icon-tool view-button" data-view-step></button>
      <button class="icon-tool" data-sizes title="Sizes, in mm" aria-label="Sizes"></button>
      <button class="icon-tool" data-outline title="Outline: drag a point to change its sizes" aria-label="Outline"></button>
      <button class="icon-tool" data-all title="All versions: click one to pick it" aria-label="All versions"></button>
    </div>
    <div class="picture-tools at-bottom-right">
      ${lowerTools ? `<button class="icon-tool" data-lower-tools title="Versions, shape, texture and export" aria-label="Versions, shape, texture and export">${ICONS.Sliders}</button>` : ''}
      <button class="icon-tool" data-spin title="Turn by itself" aria-label="Turn by itself"></button>
    </div>
    <span class="no-picture"></span>
    <div class="picture-info">
      <dl class="info-stack" data-info-stack title="Click to hide the info"></dl>
      <button class="icon-tool" data-info title="Info: the model's numbers" aria-label="Show the model's numbers">${ICONS.Info}</button>
    </div>`;
}

// Shows the chosen version's model in this picture, loading the viewer the first time. Finding the model can
// take a moment the first time (a probe is read).
export function showPicture(picture) {
  if (!picture || !state.object) return;
  current = picture;
  if (state.object !== shownObject) {
    backToView = true;
    if (shownObject) {   // a part picked belongs to its object
      loadedViewer()?.choosePart(null);
      document.dispatchEvent(new CustomEvent('pick-part', { detail: { part: null } }));
    }
  }
  shownObject = state.object;
  markTools();
  const mine = ++asked;
  (allOn ? lineupModel(state.object) : modelFor(state.object, state.version, shapeOf(state.object))).then(model => {
    if (mine !== asked || picture !== current || !picture.isConnected) return;
    lineupShown = model.lineup || null;
    picture.classList.toggle('has-model', !!model.source);
    picture.querySelector('.no-picture').textContent = model.missing || '';
    fillInfo();
    if (!model.source && !loadedViewer()) return;
    withViewer(viewer => {
      if (mine !== asked || picture !== current || !picture.isConnected) return;
      // The lineup is seen from the front and a little above, so its rows and columns line up with the
      // picture; back to the single model, the camera goes back to the view chosen.
      const view = model.lineup ? { view: 'Lineup' } : backToView ? { view: viewAngle } : {};
      backToView = !!model.lineup;
      viewer.show(picture, model.source, (event, version) => {
        if (event === 'turned') {
          viewAngle = null;
          markTools();
        } else if (event === 'pointed') {
          return;   // the lineup names its rows and columns on the picture
        } else if (event === 'part') {
          // A part picked on the model, or none: its controls open in the Shape panel (js/shape.js)
          viewer.choosePart(version);
          document.dispatchEvent(new CustomEvent('pick-part', { detail: { part: version } }));
          return;
        } else if (event === 'picked') {
          // A version picked in the lineup: back to it alone (js/object.js picks it everywhere)
          allOn = false;
          markTools();
          document.dispatchEvent(new CustomEvent('pick-version', { detail: { variant: version.variant, damage: version.damage } }));
          return;
        }
        fillInfo();
      }, { surface, sizes: sizesOn, grid: true,   // the grid on the ground always shows (the owner's asking, 2026-12-06)
        spin: spinOn, outline: outlineOn && !allOn, ...view });
    });
  });
}

// Every version, as one lineup: a row for each variant, a column for each damage, in the look and state
// chosen (probes build one look only). Built from the same models as the single picture; a version with no
// model yet keeps its place, empty.
async function lineupModel(object) {
  const spec = specOf(object);
  const versions = spec.variants.flatMap((_, variant) => spec.damage.map((_, damage) =>
    ({ object, variant, damage, look: state.version.look, state: state.version.state })))
    .filter(version => !damageGone(spec, version.variant, version.damage));   // a damage the variant can't take
  const found = await Promise.all(versions.map(version => modelFor(object, version).catch(() => ({}))));
  const entries = versions.map((version, i) => {
    const [variant, damage] = versionNames(spec, version);
    return { version, source: found[i].source, names: { variant, damage } };
  });
  const shown = entries.filter(each => each.source).length;
  if (!shown) return { missing: 'No version has a model yet' };
  const source = await withViewer(viewer => viewer.lineupOf(entries));
  return {
    source,
    lineup: { shown, total: versions.length },
  };
}

// The buttons show what they are on, and say what comes next.
function markTools() {
  const find = selector => current?.querySelector(selector);
  const surfaceButton = find('[data-surface-step]');
  if (!surfaceButton) return;
  surfaceButton.innerHTML = ICONS[surface];
  surfaceButton.title = `${SURFACE_NAMES[surface]} · click for ${surfaceWord(nextSurface())}`;
  surfaceButton.setAttribute('aria-label', `Surface: ${surfaceWord(surface)}. Show ${surfaceWord(nextSurface())}`);
  current.querySelectorAll('[data-surface]').forEach(button => {
    button.classList.toggle('on', button.dataset.surface === surface);
    button.setAttribute('aria-pressed', button.dataset.surface === surface);
  });

  const sizesButton = find('[data-sizes]');
  sizesButton.innerHTML ||= ICONS.Sizes;
  sizesButton.classList.toggle('on', sizesOn);
  sizesButton.setAttribute('aria-pressed', sizesOn);

  for (const [selector, on, iconName] of [['[data-outline]', outlineOn, 'Outline'], ['[data-spin]', spinOn, 'Spin'], ['[data-all]', allOn, 'All']]) {
    const button = find(selector);
    button.innerHTML ||= ICONS[iconName];
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', on);
  }

  find('[data-outline]').disabled = allOn;   // one version at a time: pick one from the lineup first
  const viewButton = find('[data-view-step]'), next = nextView();
  viewButton.classList.toggle('on', !!viewAngle);
  viewButton.innerHTML = cubeIcon(viewAngle);
  viewButton.title = (viewAngle ? viewAngle + ' view' : 'Turned by hand') + ` · click for ${next}, double-click the model to start again`;
  viewButton.setAttribute('aria-label', `View: ${viewAngle || 'turned by hand'}. Show ${next}`);

  // The info: while its numbers show, they take the icon's place
  current.querySelector('.picture-info').classList.toggle('showing', infoOn);
  fillInfo();
}

// The model's numbers, a row each, the number first and its name quiet beside it: triangles, vertices, parts,
// materials and textures. Triangles past the top of the size class's range are bold and say "over"; pointing
// at a row says the rest. On the lineup: the versions with a model, and the triangles and parts of them all.
function fillInfo() {
  const box = current?.querySelector('[data-info-stack]');
  if (!box) return;
  const shown = current.classList.contains('has-model');
  const stats = shown ? loadedViewer()?.stats() : null;
  const spec = state.object && specOf(state.object);
  const rows = [];
  const row = (number, name, title, note = '') => rows.push(`<div title="${escapeHtml(title)}"><dd>${number}</dd><dt>${name}${note ? `<small>${note}</small>` : ''}</dt></div>`);
  const plural = (n, word) => (n === 1 ? word : word + 's');
  if (stats && spec && lineupShown) {
    row(`${lineupShown.shown} of ${lineupShown.total}`, 'versions', 'Versions with a model, of all the versions');
    row(stats.triangles.toLocaleString(), 'triangles', 'Triangles, of all the versions shown');
    row(stats.parts, plural(stats.parts, 'part'), 'Parts, of all the versions shown');
  } else if (stats && spec) {
    const [fewest, , most] = spec.triangleRange || [];
    const top = state.version.damage ? most * 2 : most;
    const over = spec.triangleRange && stats.triangles > top;
    const count = stats.triangles.toLocaleString();
    row(over ? `<b>${count}</b>` : count, 'triangles',
      `Triangles: ${count}` + (spec.triangleRange ? `, ${over ? 'over' : 'against'} the range of ${fewest} to ${top}` : ''), over ? 'over' : '');
    row(stats.vertices.toLocaleString(), 'vertices', 'Vertices, as drawn');
    row(stats.parts, plural(stats.parts, 'part'), 'Parts: the meshes');
    row(stats.materials, plural(stats.materials, 'material'), 'Materials');
    // Textures: the largest size; pointing says every size and the class's
    const sizes = [...new Set(stats.textures.map(([w, h]) => (w === h ? `${w}` : `${w} × ${h}`)))];
    const classTexture = String(spec.texture || '').match(/\d+/)?.[0];
    const many = stats.textures.length;
    const title = many ? `${many > 1 ? `${many} textures` : 'Texture'}: ${[...new Set(stats.textures.map(([w, h]) => `${w} × ${h}`))].join(', ')}${classTexture ? `; the size class's is ${classTexture}` : ''}` : 'No textures';
    // The px with its number, so the row reads either way round: "512 px textures" here, "texture 512 px" on a phone
    row(many ? `${sizes[0]} px` : '0', many ? `${plural(many, 'texture')}${many > 1 ? ` (${many})` : ''}` : 'textures', title);
  }
  box.innerHTML = rows.join('');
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
  } else if (on('[data-surface-step]') || on('[data-surface]')) {
    surface = on('[data-surface]')?.dataset.surface || nextSurface();
    loadedViewer()?.setSurface(surface);
  } else if (on('[data-sizes]')) {
    sizesOn = !sizesOn;
    loadedViewer()?.setSizes(sizesOn);
  } else if (on('[data-outline]')) {
    outlineOn = !outlineOn;
    setOutlineOn(outlineOn);
    loadedViewer()?.setOutline(outlineOn);
  } else if (on('[data-all]')) {
    allOn = !allOn;
    markTools();
    showPicture(current);   // the lineup, or the chosen version again
    return;
  } else if (on('[data-spin]')) {
    spinOn = !spinOn;
    loadedViewer()?.setSpin(spinOn);
  } else if (on('[data-info]') || on('[data-info-stack]')) {
    // The icon shows the numbers; a click on the numbers hides them and brings the icon back
    infoOn = !!on('[data-info]');
    try { localStorage.setItem(INFO_KEY, infoOn ? 'on' : 'off'); } catch {}
  } else if (on('[data-lower-tools]')) {
    document.dispatchEvent(new Event('lower-tools'));   // the peek opens or folds the area under its picture
    return;
  } else {
    return;
  }
  markTools();
});
