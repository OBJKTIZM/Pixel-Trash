// The full page: the peek's picture grows until the object fills the window. Three columns. Left: the
// gallery's objects as a small gallery of their own, so you can jump to any of them without leaving.
// Middle: the picture, as big as it gets. Right: the versions, the shape and the export, one tab at a time.
// Esc, the ✕ or the browser's back go back to the peek, with the gallery where you left it.
import { groups, objectById, escapeHtml, editorLink } from './catalog.js';
import { state, el, searching } from './state.js';
import { reducedMotion, SLIDE } from './util.js';
import { specOf, versionText, sizesOf, changedCount, specMarkdown } from './specs.js';
import { tileFor } from './gallery.js';
import { matchedObjects, fitQuery } from './results.js';
import { openObject, onObjectClick, versionsHtml, fitName, ICON_CLOSE } from './object.js';
import { writeAddress, enterFullStep } from './route.js';

const page = el.fullPage;
const part = id => document.getElementById(id);   // the page's frame is built each time it opens

const TABS = [['versions', 'Versions'], ['shape', 'Shape'], ['export', 'Export']];
const VIEWS = ['Front', 'Side', 'Top'];   // one button steps through them
const SURFACES = ['Textured', 'Gray', 'Wire'];

// The picture's tools, drawn as small icons, all from one isometric cube: the surfaces as a cube with
// checkered sides, shaded, or bare edges; the sizes as a corner gauge, three measured arms; the view as the
// cube's three faces, with no edges, filled lightly and the one it shows filled in (none when turned by hand).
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
const SURFACE_NAMES = { Textured: 'Textured', Gray: 'Gray: the shape, with no paint', Wire: 'Wire: its triangles' };
const nextSurface = () => SURFACES[(SURFACES.indexOf(surface) + 1) % SURFACES.length];

// No models are made from specs yet. Until they are, the drink can borrows the owner's test models from the
// Field Guide's shared set (field-guide/docs/test-assets.md), copied unchanged into test-models/, so the
// picture's tools have something real to work on. By object, then by damage.
const TEST_MODELS = {
  drink_can: { 'Whole': 'test-models/a-drinks-can.glb', 'Crushed end-on': 'test-models/a-drinks-can-crushed.glb' },
};
const FORMATS = ['GLB', 'FBX', 'OBJ'];

let tab = 'versions';        // the open tab
let viewAngle = null;         // Front, Side or Top; null when turned by hand
let surface = 'Textured';
let sizesOn = false;
let infoOn = false;           // the version's name and the triangles, along the bottom of the picture
let viewer = null;           // the 3D picture (js/viewer.js), loaded the first time there is a model to show
let viewerLoading = null;
let previewOpen = false;     // the spec preview stays open or folded as the version changes
let smallGallery = null;     // the small gallery itself, kept from one opening to the next: with every object in it, it is slow to build
let smallGalleryFor = null;  // which list it shows: every group, or a search
let smallGalleryHome = 0;    // where it was scrolled to when the page opened


// ---- Opening and closing
// The peek's picture grows into the full page's, and on the way back shrinks onto the peek again. The name
// travels along the top line with it, the peek's plus turns into the ✕ at the far right, and the search is
// in the same corner on both, so those never blink. What the two don't share comes and goes in turn, so they never show
// through each other: opening, the page behind goes dark first, then the two side columns rise from the
// bottom; closing, the columns go first and then the page behind comes back.

const FLIGHT = 420;        // how long the picture takes, in ms
let flight = null;         // the move still running: {moves, land}

// Finish a move at once, where it was going.
function land() {
  if (!flight) return;
  const { moves, done } = flight;
  flight = null;
  moves.forEach(move => move.cancel());
  setDown();
  done?.();
}

// The picture has arrived: the real one takes over from the stand-in.
function setDown() {
  page.querySelector('.picture-in-flight')?.remove();
  page.classList.remove('in-flight');
  el.peek.classList.remove('lifted');
}

// The side columns build in from the bottom: their blocks rise into place one after another, and go on
// settling gently after the picture has landed. "frame" is the column, "wait" how long before the first block starts.
function rise(blocks, frame, wait, moves) {
  const box = frame.getBoundingClientRect();
  const from = `translateY(${Math.round(box.height * .3)}px)`;
  let turn = 0;
  for (const block of blocks) {
    const at = block.getBoundingClientRect();
    if (at.bottom < box.top || at.top > box.bottom) continue;
    moves.push(block.animate({ transform: [from, 'none'], opacity: [0, 1] }, { delay: wait + turn++ * 45, duration: 750, easing: SLIDE.easing, fill: 'both' }));
  }
}

// The small gallery's blocks: its category names and blocks of pictures, out of the fade at its foot. Only
// the groups in view are looked into: the others are not drawn.
function smallGalleryBlocks(gallery) {
  const frame = gallery.getBoundingClientRect();
  const sections = [...gallery.querySelectorAll('.small-group')].filter(section => { const box = section.getBoundingClientRect(); return box.bottom > frame.top && box.top < frame.bottom; });
  return (sections.length ? sections : [gallery]).flatMap(section => [...section.querySelectorAll('h3, .small-grid, .note')]);
}

// The right panel's blocks: the tabs, then the parts of the open tab (for the versions, the three columns).
function panelBlocks(panel) {
  const body = panel.querySelector('.tab-body');
  const only = body.children.length === 1 && body.firstElementChild.matches('.version-columns, .export') ? body.firstElementChild : body;
  return [...only.children];
}

// Where the peek's picture, name and plus are, to fly from or to.
function peekParts() {
  const find = selector => el.peek.querySelector(selector)?.getBoundingClientRect();
  const parts = { picture: find('.peek-picture'), name: find('.peek-top .object-name'), close: find('[data-open-full] svg') };
  return el.peek.classList.contains('open') && parts.picture && parts.name && parts.close ? parts : null;
}

function fly(peekAt, opening, done) {
  const picture = page.querySelector('.viewport'), name = page.querySelector('#full-title .object-name'), close = page.querySelector('.close-full svg');
  const here = { picture: picture.getBoundingClientRect(), name: name.getBoundingClientRect(), close: close.getBoundingClientRect() };
  const way = frames => (opening ? frames : [...frames].reverse());   // closing is opening run backwards
  // Opening, the picture starts gently, so the page behind is dark before it crosses it. Closing, it leaves
  // at once, so it is out of the way before the page behind is back.
  const timing = { duration: FLIGHT, easing: opening ? 'cubic-bezier(.45, 0, .15, 1)' : SLIDE.easing, fill: 'both' };
  const moves = [];

  // The picture: a stand-in flies between the two places, while both real ones wait empty.
  const box = at => ({ left: at.left + 'px', top: at.top + 'px', width: at.width + 'px', height: at.height + 'px' });
  const standIn = document.createElement('div');
  standIn.className = 'picture-in-flight';
  standIn.textContent = 'No picture yet';
  page.prepend(standIn);
  page.classList.add('in-flight');
  el.peek.classList.add('lifted');
  const pictureMove = standIn.animate(way([{ ...box(peekAt.picture), borderRadius: '14px' }, { ...box(here.picture), borderRadius: '16px' }]), timing);
  moves.push(pictureMove);

  // The name moves from its place in the peek to its place here.
  const from = (now, was) => `translate(${was.left - now.left}px, ${was.top - now.top}px) scale(${was.height / now.height})`;
  moves.push(name.animate({ transform: way([from(here.name, peekAt.name), 'none']), transformOrigin: ['0 0', '0 0'] }, timing));

  // The peek's plus turns an eighth and is the ✕ here, in the same corner. (The ✕ is drawn a little longer
  // than the plus, so it also grows by that much.)
  const middle = box => [box.left + box.width / 2, box.top + box.height / 2];
  const [x, y] = middle(peekAt.close), [toX, toY] = middle(here.close);
  moves.push(close.animate({ transform: way([`translate(${x - toX}px, ${y - toY}px) rotate(-45deg) scale(.909)`, 'none']) }, timing));

  // The page behind goes dark quickly, then the words on the picture fade in and the two side columns rise
  // from the bottom, the right one a moment after the left, once the picture has cleared it. On the way back
  // the columns go quickly, then the page behind returns.
  const ground = getComputedStyle(page).backgroundColor;
  const fade = (part, keyframes, delay, duration) => moves.push(part.animate(keyframes, { delay, duration, easing: 'ease-out', fill: 'both' }));
  fade(page, { backgroundColor: way(['transparent', ground]) }, opening ? 0 : 150, opening ? 130 : 250);
  for (const part of page.querySelectorAll((opening ? '' : '.small-gallery, .full-panel, ') + '.tabs, .viewport > *')) {
    fade(part, { opacity: way([0, 1]) }, opening ? 200 : 0, opening ? 220 : 110);
  }
  if (opening) {
    const gallery = page.querySelector('.small-gallery'), panel = page.querySelector('.full-panel');
    rise(smallGalleryBlocks(gallery), gallery, 150, moves);
    rise(panelBlocks(panel), panel, 240, moves);
  }

  const mine = flight = { moves, done };
  if (opening) pictureMove.finished.then(() => { if (flight === mine) setDown(); }, () => {});   // the small gallery is still settling
  Promise.all(moves.map(move => move.finished)).then(() => { if (flight === mine) land(); }, () => {});
}

export function openFull(instant) {
  if (!state.object || state.fullOpen) return;
  land();   // a close still running: it finishes first
  state.fullOpen = true;
  enterFullStep();   // a second step in the browser's history, so back goes to the peek first
  const peekAt = instant || reducedMotion.matches ? null : peekParts();
  page.hidden = false;
  renderFull();   // once it is showing, so the small gallery can bring the open object into view
  if (peekAt) fly(peekAt, true);
  writeAddress();
}

// "instant" also cuts short a close that is still running.
export function closeFull(instant) {
  if (!state.fullOpen) {
    if (instant) land();
    return;
  }
  land();   // an opening still running: it finishes first
  state.fullOpen = false;
  const empty = () => {
    el.sidebar.prepend(el.search);   // the search goes back to the main page's corner, where it looks the same
    fitQuery();
    page.hidden = true;
    smallGallery?.remove();   // kept for next time
    page.innerHTML = '';
  };
  const peekAt = instant || reducedMotion.matches ? null : peekParts();
  if (peekAt) fly(peekAt, false, empty);
  else empty();
  writeAddress();
}


// ---- Drawing it

// The frame is built once when the page opens. Stepping to another object fills its parts again, and the
// small gallery keeps its place, only moving which one is lit.
function frameHtml() {
  const tabs = TABS.map(([key, name]) => `<button data-tab="${key}"${key === tab ? ' class="on"' : ''}>${name}</button>`).join('');
  return `<div class="full-search" id="full-search"></div>
  <div class="title-row" id="full-title"></div>
  <div class="full-close"><nav class="tabs">${tabs}</nav><button class="icon-button close-full" data-close aria-label="Back to the peek">${ICON_CLOSE}</button></div>
  <nav class="small-gallery" id="small-gallery" aria-label="Objects"></nav>
  <section class="full-view" id="full-view"></section>
  <aside class="full-panel"><div class="tab-body" id="tab-body"></div></aside>`;
}

export function renderFull() {
  const object = state.object;
  const opening = !page.firstChild;
  if (opening) {
    page.innerHTML = frameHtml();
    if (smallGallery) {
      part('small-gallery').replaceWith(smallGallery);
    } else {
      smallGallery = part('small-gallery');
      smallGallery.addEventListener('scroll', fadeSmallGalleryTop, { passive: true });
    }
  }
  if (el.search.parentElement !== part('full-search')) {
    part('full-search').append(el.search);   // the search comes along, in the same corner (also when the page opens again while it is still closing)
    fitQuery();
  }
  page.classList.toggle('searching', searching());

  const name = escapeHtml(object.name);
  part('full-title').innerHTML = `<div><h1 class="object-name" data-close title="${name}">${name}</h1></div>`;
  fitName(document.querySelector('#full-title .object-name'));

  part('full-view').innerHTML = `<div class="viewport">
    <div class="picture-tools">
      <button class="icon-tool on" data-surface-step></button>
      <button class="icon-tool${sizesOn ? ' on' : ''}" data-sizes title="Sizes, in mm" aria-label="Sizes" aria-pressed="${sizesOn}">${ICONS.Sizes}</button>
      <button class="icon-tool view-button" data-view-step></button>
    </div>
    <span class="no-picture"></span>
    <div class="picture-info${infoOn ? ' on' : ''}"><button class="icon-tool${infoOn ? ' on' : ''}" data-info title="Info" aria-label="Info" aria-pressed="${infoOn}">${ICONS.Info}</button><span class="info-text"><span class="version-name">${escapeHtml(versionText(specOf(object)))}</span><span class="picture-note"></span><span class="triangle-count"></span></span></div></div>`;
  markSurface();
  markView();
  showModel(true);

  const gallery = part('small-gallery');
  const showing = searching() ? 'search:' + el.searchInput.value : 'every group';
  const changed = smallGalleryFor !== showing;
  if (changed) {
    smallGalleryFor = showing;
    gallery.innerHTML = smallGalleryHtml();
  }
  if (changed || opening) {
    gallery.scrollTop = 0;
    // Browsing, it holds every group: it starts at the open object's, with the others above and below.
    const group = searching() ? null : gallery.querySelector(`[data-group="${state.group.id}"]`);
    if (group) {
      reserveRoom(gallery, group);
      gallery.scrollTop = group.querySelector('h3').getBoundingClientRect().top - gallery.getBoundingClientRect().top - 4;
    }
    smallGalleryHome = gallery.scrollTop;
    fadeSmallGalleryTop();
  }
  gallery.querySelectorAll('.small-tile').forEach(tile => tile.classList.toggle('on', tile.dataset.object === object.id));
  const lit = gallery.querySelector('.small-tile.on');
  if (lit) {
    // Out of sight, or in the fade at the bottom: bring it up.
    const tile = lit.getBoundingClientRect(), frame = gallery.getBoundingClientRect();
    if (tile.top < frame.top + 24 || tile.bottom > frame.bottom - frame.height * .2) gallery.scrollTop += tile.top - frame.top - frame.height * .3;
  }
  renderTab();
}

// The small gallery fades at the top once it has been scrolled from where it started. The fade is shallow:
// enough to soften the cut edge under the search, not to dim the first name or row.
function fadeSmallGalleryTop() {
  smallGallery.style.setProperty('--top-fade', Math.min(14, Math.abs(smallGallery.scrollTop - smallGalleryHome)) + 'px');
}

// The browser only draws the groups in view (see .small-group in app.css), which keeps the page quick to
// open with the whole library in the small gallery. For the others it needs a height to hold their place:
// worked out here from how many pictures each has, so nothing shifts when they are drawn. "shown" is a
// group that is drawn, to measure a name in.
function reserveRoom(gallery, shown) {
  const style = getComputedStyle(gallery);
  const width = gallery.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const across = Math.max(1, Math.floor((width + 8) / (58 + 8)));   // as .small-grid lays them out: 58px at least, 8px apart
  const tile = (width - 8 * (across - 1)) / across;
  const categoryName = shown.querySelector('h3').offsetHeight + 8;
  gallery.querySelectorAll('.small-group').forEach((section, i) => {
    let height = 0;
    groups[i].categories.forEach((category, j) => {
      const rows = Math.ceil(category.objects.length / across);
      height += (i || j ? 22 : 0) + categoryName + rows * tile + Math.max(0, rows - 1) * 8;
    });
    section.style.containIntrinsicBlockSize = `auto ${Math.round(height)}px`;
  });
}

// Every object, small: group after group, its objects under their category names. The small gallery runs
// through the whole library, so you can go anywhere from here. While searching, only what was found.
function smallGalleryHtml() {
  const grid = objects => `<div class="small-grid">${objects.map(object => {
    const dot = object.started ? '<span class="spec-dot" title="Spec started"></span>' : '';
    return `<button class="small-tile${object === state.object ? ' on' : ''}" data-object="${object.id}" aria-label="${escapeHtml(object.name)}"><span class="small-picture">${dot}<span class="small-caption">${escapeHtml(object.name)}</span></span></button>`;
  }).join('')}</div>`;

  if (!searching()) {
    return groups.map(group => `<section class="small-group" data-group="${group.id}">${group.categories.map(category => `<h3>${escapeHtml(category.name)}</h3>${grid(category.objects)}`).join('')}</section>`).join('');
  }
  const found = matchedObjects();
  return found.length ? `<h3>Found</h3>${grid(found)}` : `<p class="note">Nothing called “${escapeHtml(el.searchInput.value.trim())}” yet.</p>`;
}

// ---- The picture: the version's model, if there is one, in 3D

function testModelFor(object) {
  const models = TEST_MODELS[object.id];
  if (!models) return { url: null, some: false };
  const damage = specOf(object).damage?.[state.version.damage];
  return { url: models[Array.isArray(damage) ? damage[0] : damage] || null, some: true };
}

// Shows the chosen version's model, loading the viewer the first time. "fresh" is a new object: the camera
// goes back to the chosen view.
function showModel(fresh) {
  const viewport = page.querySelector('.viewport');
  if (!viewport || !state.object) return;
  const { url, some } = testModelFor(state.object);
  viewport.classList.toggle('has-model', !!url);
  viewport.querySelector('.picture-note').textContent = url ? 'Test model' : '';
  viewport.querySelector('.no-picture').textContent = url ? '' : some ? 'No test model for this version' : 'No picture yet';
  countTriangles();
  if (!url && !viewer) return;
  viewerLoading ??= import('./viewer.js').then(module => {
    viewer = module;
    viewer.setSurface(surface);
    viewer.setSizes(sizesOn);
  });
  viewerLoading.then(() => {
    if (!viewport.isConnected) return;
    if (fresh) viewer.setView(viewAngle);
    viewer.show(viewport, url, event => {
      if (event === 'turned') {
        viewAngle = null;
        markView();
      }
      countTriangles();
    });
  });
}

// The surface button shows the surface it is on, and says which comes next.
function markSurface() {
  const button = page.querySelector('[data-surface-step]');
  if (!button) return;
  button.innerHTML = ICONS[surface];
  button.title = `${SURFACE_NAMES[surface]} · click for ${nextSurface()}`;
  button.setAttribute('aria-label', `Surface: ${surface}. Show ${nextSurface()}`);
}

// The view button shows the view it is on, and says which comes next.
function markView() {
  const button = page.querySelector('[data-view-step]');
  if (!button) return;
  const next = nextView();
  button.classList.toggle('on', !!viewAngle);
  button.innerHTML = cubeIcon(viewAngle);
  button.title = (viewAngle ? viewAngle + ' view' : 'Turned by hand') + ` · click for ${next}, double-click the model to start again`;
  button.setAttribute('aria-label', `View: ${viewAngle || 'turned by hand'}. Show ${next}`);
}
const nextView = () => (viewAngle ? VIEWS[(VIEWS.indexOf(viewAngle) + 1) % VIEWS.length] : 'Front');

// The triangle count shows in the corner while the wires do.
function countTriangles() {
  const count = page.querySelector('.triangle-count');
  const triangles = viewer?.triangles();
  if (count) count.textContent = surface === 'Wire' && triangles && page.querySelector('.viewport.has-model') ? triangles.toLocaleString() + ' triangles' : '';
}

function renderTab() {
  const body = part('tab-body');
  if (!body || !state.object) return;
  const object = state.object, spec = specOf(object);
  body.className = 'tab-body' + (spec.isTemplate ? ' is-template' : '');
  body.innerHTML = tab === 'versions' ? versionsHtml(spec) : tab === 'shape' ? shapeHtml(object, spec) : exportHtml(object, spec);
}

// A version was picked: the Export tab names it, so it is drawn again.
export function versionPicked() {
  if (state.fullOpen) showModel();
  if (state.fullOpen && tab === 'export') renderTab();
}


// ---- Shape: the spec's sizes as sliders. Nothing is made yet: they show what a generator could be asked for.

// One row: the name, a thin line with a circle on it, and the value. --at is where the standard sits on the
// line and --v where the circle is, both from 0 to 1; the line is lit between the two.
function sliderHtml(key, label, value, low, high, standard, disabled, unmarked) {
  const step = high - low <= 20 ? .5 : 1;
  const along = number => (number - low) / (high - low);
  const marked = !disabled && !unmarked;
  return `<div class="slider${marked ? '' : ' unmarked'}" style="--at:${along(standard)};--v:${along(value)}">
    <span class="slider-name">${escapeHtml(label)}</span>
    <div class="slider-track">${marked ? `<i class="slider-off"></i><i class="slider-mark" title="Standard ${standard}"></i>` : ''}<input type="range" data-size="${key}" min="${low}" max="${high}" step="${step}" value="${value}"${disabled ? ' disabled' : ''} aria-label="${escapeHtml(label)}">${disabled ? '' : `<div class="slider-range"><span>${low}</span><span>${high}</span></div>`}</div>
    <b${value !== standard ? ' class="changed"' : ''} data-value-of="${key}">${disabled ? '—' : value}</b></div>`;
}

const resetButton = count => `<button data-reset>Back to standard (${count})</button>`;

function shapeHtml(object, spec) {
  const shape = state.shapes[object.id] || {};
  const sizes = sizesOf(spec);

  if (spec.isTemplate) {
    return `<div class="section-head">Sizes</div><section class="card">${sizes.map(size => sliderHtml(size.row, size.name, 50, 0, 100, 50, true)).join('')}</section>
    <section class="card">${sliderHtml('triangles', 'Triangles', 50, 0, 100, 50, true)}</section>`;
  }

  const changed = changedCount(object);
  const sliders = sizes.filter(size => size.slides).map(size => sliderHtml(size.row, size.name, shape[size.row] ?? size.standard, size.low, size.high, size.standard));
  const fixed = sizes.filter(size => !size.slides);
  const fixedList = fixed.length ? `<dl class="facts fixed-sizes">${fixed.map(size => `<dt>${escapeHtml(size.name)}</dt><dd>${escapeHtml([size.standardText, size.rangeText].filter(Boolean).join(', '))}</dd>`).join('')}</dl>` : '';
  // The size class gives a range of triangles but no standard yet, so this slider starts in the middle, unmarked.
  const [fewest, middle, most] = spec.triangleRange || [];
  const triangles = spec.triangleRange ? `<section class="card">${sliderHtml('triangles', 'Triangles', shape.triangles ?? middle, fewest, most, middle, false, true)}</section>` : '';

  return `<div class="section-head">Sizes, mm${changed ? resetButton(changed) : ''}</div><section class="card">
    ${sliders.join('')}
    ${fixedList}</section>
    ${triangles}`;
}

// Moving a slider changes only its own value and the count, so the drag is never interrupted.
page.addEventListener('input', e => {
  const slider = e.target.closest('input[data-size]');
  if (!slider || !state.object) return;
  const object = state.object, spec = specOf(object);
  const key = slider.dataset.size, value = +slider.value;
  slider.closest('.slider').style.setProperty('--v', (value - slider.min) / (slider.max - slider.min));
  const forTriangles = key === 'triangles';
  (state.shapes[object.id] ??= {})[forTriangles ? key : +key] = value;

  const standard = forTriangles ? spec.triangleRange[1] : sizesOf(spec)[+key].standard;
  const shownValue = page.querySelector(`[data-value-of="${key}"]`);
  if (shownValue) {
    shownValue.textContent = value;
    shownValue.classList.toggle('changed', value !== standard);
  }
  const changed = changedCount(object);
  const head = page.querySelector('.section-head');
  if (head) {
    head.querySelector('[data-reset]')?.remove();
    if (changed) head.insertAdjacentHTML('beforeend', resetButton(changed));
  }
});


// ---- Export: the model, what you would get and in which format; then the spec, to copy or download for a generator.

function exportHtml(object, spec) {
  const changed = changedCount(object);
  const triangles = state.shapes[object.id]?.triangles ?? spec.triangleRange?.[1];
  const texture = spec.texture || '—';
  const formats = FORMATS.map(format => `<button data-format="${format}"${format === state.format ? ' class="on"' : ''}>${format}</button>`).join('');
  const unavailable = spec.isTemplate ? ' disabled' : '';

  return `<div class="export"><div class="section-head">Model</div><section class="card"><dl class="facts">
      <dt>Version</dt><dd>${escapeHtml(versionText(spec))}</dd>
      <dt>Sizes</dt><dd>${changed ? changed + ' changed' : 'Standard'}</dd>
      <dt>Triangles</dt><dd>${triangles ?? '—'}</dd>
      <dt>Texture</dt><dd>${escapeHtml(texture)}</dd>
      <dt>Format</dt><dd><div class="format-choice">${formats}</div></dd>
    </dl>
    <button class="primary-button" disabled>Export model</button>
    <p class="note">No models are made yet. Once they are, this exports the version and shape chosen here.</p>
    </section><div class="section-head">Spec</div><section class="card">
    <p class="note before-actions">${spec.isTemplate ? 'No spec yet: below is the template every spec follows.' : 'What a generator builds from: the spec file, with the version and sizes chosen here on top.'}</p>
    <div class="actions"><button class="primary-button" data-copy-spec${unavailable}>Copy for AI</button><button class="text-link" data-download-spec${unavailable}>Download (.md)</button></div>
    <details class="spec-preview"${previewOpen ? ' open' : ''}><summary>Preview</summary><pre>${escapeHtml(specMarkdown(object, spec))}</pre></details>
    <a class="text-link edit-link" href="${editorLink(object)}">Edit the spec file</a></section></div>`;
}

// Copies text, falling back to the older way where the clipboard is not allowed.
function copyText(text) {
  const olderWay = () => {
    const box = document.createElement('textarea');
    box.value = text;
    box.style.cssText = 'position:fixed;opacity:0';
    document.body.append(box);
    box.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (e) {}
    box.remove();
    return copied;
  };
  return navigator.clipboard ? navigator.clipboard.writeText(text).then(() => true, olderWay) : Promise.resolve(olderWay());
}

function downloadSpec(object) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([specMarkdown(object, specOf(object))], { type: 'text/markdown' }));
  link.download = object.id + '.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}


// ---- Clicks and hovers

const markOnly = (attribute, chosen) => page.querySelectorAll(`[${attribute}]`).forEach(button => button.classList.toggle('on', button === chosen));

page.addEventListener('click', e => {
  if (onObjectClick(e)) return;
  const on = selector => e.target.closest(selector);
  const object = state.object;

  const smallTile = on('.small-tile');
  if (smallTile) {
    const other = objectById(smallTile.dataset.object);
    if (other !== object) openObject(other, tileFor(other));
    return;
  }
  const tabButton = on('[data-tab]');
  if (tabButton) {
    tab = tabButton.dataset.tab;
    markOnly('data-tab', tabButton);
    renderTab();
    return;
  }
  if (on('[data-view-step]')) {
    viewAngle = nextView();
    markView();
    viewer?.setView(viewAngle);
    return;
  }
  if (on('[data-surface-step]')) {
    surface = nextSurface();
    markSurface();
    viewer?.setSurface(surface);
    return;
  }
  const infoButton = on('[data-info]');
  if (infoButton) {
    infoOn = !infoOn;
    infoButton.classList.toggle('on', infoOn);
    infoButton.setAttribute('aria-pressed', infoOn);
    infoButton.parentElement.classList.toggle('on', infoOn);
    return;
  }
  const sizesButton = on('[data-sizes]');
  if (sizesButton) {
    sizesOn = !sizesOn;
    sizesButton.classList.toggle('on', sizesOn);
    sizesButton.setAttribute('aria-pressed', sizesOn);
    viewer?.setSizes(sizesOn);
    return;
  }
  const formatButton = on('[data-format]');
  if (formatButton) {
    state.format = formatButton.dataset.format;
    renderTab();
    return;
  }
  if (on('[data-reset]')) {
    delete state.shapes[object.id];
    renderTab();
    return;
  }
  if (on('[data-download-spec]')) {
    downloadSpec(object);
    return;
  }
  const copyButton = on('[data-copy-spec]');
  if (copyButton) {
    copyText(specMarkdown(object, specOf(object))).then(copied => {
      copyButton.textContent = copied ? 'Copied' : 'Copy failed';
      setTimeout(() => { copyButton.textContent = 'Copy for AI'; }, 1400);
    });
  }
});

page.addEventListener('toggle', e => {
  if (e.target.matches?.('.spec-preview')) previewOpen = e.target.open;
}, true);

// Pointing at a version's picture names that version on the big picture, for a moment.
function nameHovered(e) {
  const name = page.querySelector('.version-name');
  if (!state.object || !name) return;
  const tile = e.target.closest('[data-axis]');
  const pointedAt = tile && e.type === 'pointerover' ? { ...state.version, [tile.dataset.axis]: +tile.dataset.choice } : state.version;
  name.textContent = versionText(specOf(state.object), pointedAt);
}
page.addEventListener('pointerover', nameHovered);
page.addEventListener('pointerout', nameHovered);
