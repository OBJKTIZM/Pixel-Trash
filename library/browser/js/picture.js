// The picture: the chosen version's model in 3D, with a few tools on it. The peek and the full page show the
// same picture, one at a time, so they share how you look at it: the surface, the sizes and the view stay
// as you left them when you open or close the full page.
// Along the top right, a column of icons: the surface (textured, gray, wire or wireframe), the sizes, the
// grid, the view, and turning by itself. In the bottom right corner, the info icon. The info itself is under
// the picture, in the peek and on the full page (the owner's asking, 2026-12-05): what you are looking at, in
// three groups (the version, the model's numbers, where it comes from). The icon opens and closes that area
// (js/object.js, js/full-page.js).
import { state } from './state.js';
import { specOf, versionNames, shapeOf, AXES, damageGone } from './specs.js';
import { escapeHtml } from './catalog.js';
import { modelFor, loadedViewer, withViewer } from './models.js';
import { exportModel } from './export.js';
import { setOutlineOn } from './outline.js';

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
  Export: icon(`<g transform="translate(12 8.4) scale(.6) translate(-12 -12)"><path d="${CUBE}" vector-effect="non-scaling-stroke"/></g><path d="M12 15.4V21M9.4 18.6L12 21.2L14.6 18.6"/>`),
  All: icon([[7.6, 7.4], [16.4, 7.4], [7.6, 16.6], [16.4, 16.6]].map(([x, y]) =>
    `<g transform="translate(${x} ${y}) scale(.42) translate(-12 -12)"><path d="${CUBE}" vector-effect="non-scaling-stroke"/></g>`).join('')),
  // The outline: the cube's outline, with a dot on each corner to drag
  Outline: icon('<path d="M12 3L19.8 7.5V16.5L12 21L4.2 16.5V7.5Z" stroke-opacity=".55"/>' + [[12, 3], [19.8, 7.5], [19.8, 16.5], [12, 21], [4.2, 16.5], [4.2, 7.5]]
    .map(([x, y]) => `<circle class="fill" cx="${x}" cy="${y}" r="1.7"/>`).join('')),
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
let outlineOn = false;  // the outline's points on the model, to drag (js/outline.js)
let viewAngle = null;   // Front, Side or Top; null when turned by hand
let allOn = false;      // every version with a model at once, as a lineup
let lineupShown = null; // while the lineup shows: {shown, total}
const nextSurface = () => SURFACES[(SURFACES.indexOf(surface) + 1) % SURFACES.length];
const nextView = () => (viewAngle ? VIEWS[(VIEWS.indexOf(viewAngle) + 1) % VIEWS.length] : 'Front');

let current = null;     // the picture showing now: the peek's or the full page's
let infoHost = null;    // where its info is: under it
let shownObject = null; // the object it last showed: another one starts at the chosen view again
let backToView = false;  // a new object is on its way: once its model is found, the camera goes to the chosen view
let asked = 0;          // counts the models asked for, so only the last one asked for is shown

// The info: the version, the model's numbers and where it comes from.
export function infoHtml() {
  return `<section><h4>Version</h4><dl class="info-rows version-name"></dl></section>
        <section data-info-model hidden><h4>Model</h4><dl class="info-rows model-rows"></dl></section>
        <section data-info-source hidden><h4>From</h4><div class="picture-note"></div></section>`;
}

// What goes inside a picture: the tools, the info icon and the note for no model. The tools are in two groups
// (the owner's pick from the review, 2026-12-05): how the model looks (its surface and the view), then what
// is shown with it (sizes, grid, turning by itself, all versions). Pointing at the surface opens the four
// surfaces as a row beside it, to pick one at once; a click on the surface itself still steps on.
export function pictureHtml() {
  return `<div class="picture-tools">
      <div class="tool-group">
        <div class="surface-pick">
          <button class="icon-tool on" data-surface-step></button>
          <div class="surface-row" role="group" aria-label="Surface">${SURFACES.map(name =>
            `<button class="icon-tool" data-surface="${name}" title="${SURFACE_NAMES[name]}" aria-label="${name}">${ICONS[name]}</button>`).join('')}</div>
        </div>
        <button class="icon-tool view-button" data-view-step></button>
      </div>
      <div class="tool-group">
        <button class="icon-tool" data-sizes title="Sizes, in mm" aria-label="Sizes"></button>
        <button class="icon-tool" data-grid title="Grid" aria-label="Grid"></button>
        <button class="icon-tool" data-outline title="Outline: drag a point to change its sizes" aria-label="Outline"></button>
        <button class="icon-tool" data-spin title="Turn by itself" aria-label="Turn by itself"></button>
        <button class="icon-tool" data-all title="All versions: point at one to name it, click to pick it" aria-label="All versions"></button>
        <button class="icon-tool" data-export title="Export this model as a .glb file" aria-label="Export model">${ICONS.Export}</button>
      </div>
    </div>
    <span class="no-picture"></span>
    <div class="picture-info"><button class="icon-tool" data-info title="Info" aria-label="Info">${ICONS.Info}</button></div>`;
}

// Shows the chosen version's model in this picture, loading the viewer the first time. Finding the model can
// take a moment the first time (a probe is read), so the version's name shows first. "info": where the
// picture's info is, under it.
export function showPicture(picture, info) {
  if (!picture || !state.object) return;
  current = picture;
  infoHost = info;
  if (state.object !== shownObject) {
    backToView = true;
    if (shownObject) {   // a part picked belongs to its object
      loadedViewer()?.choosePart(null);
      document.dispatchEvent(new CustomEvent('pick-part', { detail: { part: null } }));
    }
  }
  shownObject = state.object;
  nameVersion();
  markTools();
  const mine = ++asked;
  (allOn ? lineupModel(state.object) : modelFor(state.object, state.version, shapeOf(state.object))).then(model => {
    if (mine !== asked || picture !== current || !picture.isConnected) return;
    lineupShown = model.lineup || null;
    picture.classList.toggle('has-model', !!model.source);
    info.querySelector('.picture-note').replaceChildren(...(model.notes || []).map(line => Object.assign(document.createElement('span'), { textContent: line })));
    info.querySelector('[data-info-source]').hidden = !model.notes?.length;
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
          nameVersion(version || state.version);
          return;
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
      }, { surface, sizes: sizesOn, grid: gridOn, spin: spinOn, outline: outlineOn && !allOn, ...view });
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
    notes: ['All versions, a row for each variant and a column for each damage; a dashed place has no model yet', 'Point at one to name it; click it to pick it'],
  };
}

// The info names the version, a row each for the variant, the damage and the look (and the state, if
// chosen): the chosen one, or "version", one pointed at for a moment.
export function nameVersion(version = state.version) {
  const rows = infoHost?.querySelector('.version-name');
  if (!rows || !state.object) return;
  const names = versionNames(specOf(state.object), version);
  rows.innerHTML = AXES.map((axis, i) => `<dt>${axis.title}</dt><dd>${escapeHtml(names[i] ?? '—')}</dd>`).join('')
    + (version.state ? `<dt>State</dt><dd>${escapeHtml(version.state.charAt(0).toUpperCase() + version.state.slice(1))}</dd>` : '');
}

// The buttons show what they are on, and say what comes next.
function markTools() {
  const find = selector => current?.querySelector(selector);
  const surfaceButton = find('[data-surface-step]');
  if (!surfaceButton) return;
  surfaceButton.innerHTML = ICONS[surface];
  surfaceButton.title = `${SURFACE_NAMES[surface]} · click for ${nextSurface()}`;
  surfaceButton.setAttribute('aria-label', `Surface: ${surface}. Show ${nextSurface()}`);
  current.querySelectorAll('[data-surface]').forEach(button => {
    button.classList.toggle('on', button.dataset.surface === surface);
    button.setAttribute('aria-pressed', button.dataset.surface === surface);
  });

  const sizesButton = find('[data-sizes]');
  sizesButton.innerHTML ||= ICONS.Sizes;
  sizesButton.classList.toggle('on', sizesOn);
  sizesButton.setAttribute('aria-pressed', sizesOn);

  for (const [selector, on, iconName] of [['[data-grid]', gridOn, 'Grid'], ['[data-outline]', outlineOn, 'Outline'], ['[data-spin]', spinOn, 'Spin'], ['[data-all]', allOn, 'All']]) {
    const button = find(selector);
    button.innerHTML ||= ICONS[iconName];
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', on);
  }

  find('[data-export]').disabled = allOn;   // one version at a time: pick one from the lineup first
  find('[data-outline]').disabled = allOn;
  const viewButton = find('[data-view-step]'), next = nextView();
  viewButton.classList.toggle('on', !!viewAngle);
  viewButton.innerHTML = cubeIcon(viewAngle);
  viewButton.title = (viewAngle ? viewAngle + ' view' : 'Turned by hand') + ` · click for ${next}, double-click the model to start again`;
  viewButton.setAttribute('aria-label', `View: ${viewAngle || 'turned by hand'}. Show ${next}`);

  fillInfo();   // the info icon is lit by the page it is on, while the info under the picture is open
}

// The model's numbers, in the info, each against the size class where the spec gives one: its triangles,
// vertices, parts, materials and textures; its size in mm; the size class; and the grid's square, so the
// grid reads as a scale.
function fillInfo() {
  const box = infoHost?.querySelector('.model-rows');
  if (!box) return;
  const shown = current.classList.contains('has-model');
  const stats = shown ? loadedViewer()?.stats() : null;
  const spec = state.object && specOf(state.object);
  const rows = [];
  const row = (name, value, note = '') => rows.push(`<dt>${name}</dt><dd>${value}${note ? ` <small>${note}</small>` : ''}</dd>`);
  if (stats && spec && lineupShown) {
    row('Versions', `${lineupShown.shown} with a model`, `of ${lineupShown.total}`);
    row('Triangles, all', stats.triangles.toLocaleString());
    row('Parts, all', stats.parts);
    const square = loadedViewer()?.gridSquare();
    if (square) row('Grid', `${square.toLocaleString()} mm squares`);
  } else if (stats && spec) {
    const [fewest, , most] = spec.triangleRange || [];
    const top = state.version.damage ? most * 2 : most;
    const over = spec.triangleRange && stats.triangles > top;
    row('Triangles', `${over ? '<b>' : ''}${stats.triangles.toLocaleString()}${over ? '</b>' : ''}`,
      spec.triangleRange ? `of ${fewest} to ${top}${over ? ', over' : ''}` : '');
    row('Vertices', stats.vertices.toLocaleString());
    row('Parts', stats.parts);
    row('Materials', stats.materials);
    // Textures: each size once, with how many there are when more than one; against the class's size
    const sizes = [...new Set(stats.textures.map(([w, h]) => `${w} × ${h}`))];
    const classTexture = String(spec.texture || '').match(/\d+/)?.[0];
    row(stats.textures.length > 1 ? `Textures (${stats.textures.length})` : 'Texture', sizes.join(', ') || 'None', classTexture ? `class ${classTexture}` : '');
    row('w × h × d, mm', stats.size.join(' × '));
    const sizeClass = (spec.shared || []).map(line => line.match(/^Size class:\s*(\w+)/)?.[1]).find(Boolean);
    if (sizeClass) row('Size class', sizeClass.charAt(0).toUpperCase() + sizeClass.slice(1));
    const square = loadedViewer()?.gridSquare();
    if (square) row('Grid', `${square.toLocaleString()} mm squares`);
  }
  box.innerHTML = rows.join('');
  box.closest('section').hidden = !rows.length;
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
  } else if (on('[data-grid]')) {
    gridOn = !gridOn;
    loadedViewer()?.setGrid(gridOn);
  } else if (on('[data-outline]')) {
    outlineOn = !outlineOn;
    setOutlineOn(outlineOn);
    loadedViewer()?.setOutline(outlineOn);
  } else if (on('[data-all]')) {
    allOn = !allOn;
    markTools();
    showPicture(current, infoHost);   // the lineup, or the chosen version again
    return;
  } else if (on('[data-spin]')) {
    spinOn = !spinOn;
    loadedViewer()?.setSpin(spinOn);
  } else if (on('[data-export]')) {
    const button = on('[data-export]');
    exportModel().then(({ name, problem }) => {
      button.title = problem || `Exported ${name}`;
      button.classList.add(problem ? 'refused' : 'done');
      setTimeout(() => { button.classList.remove('refused', 'done'); button.title = 'Export this model as a .glb file'; }, 1600);
    });
    return;
  } else if (on('[data-info]')) {
    document.dispatchEvent(new Event('info-below'));   // it opens or closes the area under the picture
    return;
  } else {
    return;
  }
  markTools();
});
