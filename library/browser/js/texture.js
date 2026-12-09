// The Texture section: what the spec says about the object's look, from the texture fields' first version (map
// part 6, proposed 2026-12-05). One section, in this order (the owner's pick of mockups/panel-sections.html,
// 2026-12-09; until then five small sections):
// - Tints: each zone that has a choice of colors, as a row of dots, the default first (format 7), the color
//   chosen named under the zone. Choosing one recolors the model where the probe's build reads the spec's
//   tints; elsewhere the dots are stand-ins. A zone with one color has nothing to choose: those are one line
//   of facts under the rows. A color with no swatch yet keeps its zone's colors as words.
// - Finish: the finish pick, where the spec has one. It is chosen here and not among Shape's picks.
// - Wear: one bar from new to ruined, shown but off: nothing builds wear yet.
// - Textures: the model's own texture images, small, with their sizes against the size class's.
// - Label slots: each label the spec places, with its print area worked out in mm from its band and degrees
//   at the sizes shown, so an image can be fitted. Nothing where the spec places none.
// Regions, the spots of the texture sheet named like the parts, wait for named parts in the builds.
import { escapeHtml } from './catalog.js';
import { state } from './state.js';
import { specOf, tintChoices, tintsOf } from './specs.js';
import { probeOf, loadedViewer } from './models.js';
import { settingOf, picksOf, choosePick } from './shape.js';
import { sectionHtml } from './sections.js';

const upper = text => String(text).charAt(0).toUpperCase() + String(text).slice(1);
const round = number => Math.round(number);

// A swatch for each color word the specs use. Placeholders: the specs name colors in words, and no shared
// list gives them values yet. A build paints its own; these only show which is which.
const SWATCH = {
  white: '#f2f0ea', 'off-white': '#e8e3d6', cream: '#efe4c6', almond: '#e9dfca',
  black: '#1c1c1c', gray: '#8a8c8e', 'pale gray': '#cfd1d2', 'gray-brown': '#8a7a66',
  brown: '#6b4220', tan: '#c8a97a', 'pale tan': '#d8c6a3', coppertone: '#8a5a3b',
  red: '#b3262e', orange: '#e07b2c', yellow: '#e2b93b', gold: '#c9a23a', 'harvest gold': '#d9a330',
  green: '#2f6b34', 'dark green': '#2c4a33', avocado: '#7c8a3a', blue: '#2f5f8f', pastel: '#a9d3c9',
  'plain metal': '#b9bcbf', chrome: '#c9ced3', silver: '#b5b9bd',
};
const hasSwatch = word => word.toLowerCase() === 'clear' || word.toLowerCase() in SWATCH;
const swatch = word => {
  const color = SWATCH[word.toLowerCase()];
  if (word.toLowerCase() === 'clear') return '<i class="swatch clear"></i>';
  return color ? `<i class="swatch" style="--swatch:${color}"></i>` : '<i class="swatch unknown"></i>';
};

// The names the slots of a material go by here, after the texture fields: color, a normal map for small
// bumps, and one map for how shiny and how metal each spot is.
const SLOT_NAMES = { map: 'Color', normalMap: 'Normal', roughnessMap: 'Shine', metalnessMap: 'Metal', aoMap: 'Shade', emissiveMap: 'Glow', alphaMap: 'See-through', bumpMap: 'Bumps' };
const textureName = slots => {
  const names = slots.map(slot => SLOT_NAMES[slot] || slot);
  return names.includes('Shine') && names.includes('Metal') ? names.filter(name => name !== 'Metal').map(name => (name === 'Shine' ? 'Shine and metal' : name)).join(', ') : names.join(', ');
};

// ---- Label slots

// The labels the spec places: fixed details or loose parts whose name says label or decal. A band ("from
// 0.17 to 0.83 of the body height") gives the print area's height, and degrees round ("360 degrees round")
// its width, along the round part's diameter (the body's, for a body label).
function labelSlots(facts, sizes) {
  const phrases = [...(facts.shape?.['fixed details'] || []), ...(facts.shape?.['loose parts'] || [])].map(String);
  return phrases.filter(phrase => /\b(label|decal)\b/i.test(phrase.split(',')[0])).map(phrase => {
    const name = phrase.split(',')[0].trim(), where = phrase.slice(phrase.indexOf(',') + 1).trim();
    const band = phrase.match(/from\s+([\d.]+)\s+to\s+([\d.]+)\s+of\s+(?:the\s+)?([a-z ]+?)\s*(?:,|$)/i);
    const turn = phrase.match(/(\d+)\s+degrees\s+round/i);
    const of = band && sizes[band[3].trim()];
    const height = of != null ? (band[2] - band[1]) * of : null;
    const part = name.replace(/\s*\b(label|decal)\b.*$/i, '').trim();
    const diameter = sizes[`${part} diameter`] ?? sizes.diameter ?? sizes['body diameter'];
    const width = turn && diameter ? Math.PI * diameter * turn[1] / 360 : null;
    return { name, where: where === phrase ? '' : where, height, width, wraps: turn && +turn[1] >= 360 };
  });
}

function labelsHtml(slots) {
  if (!slots.length) return '';
  return `<dl class="facts label-slots">${slots.map(slot => {
    const area = slot.width != null && slot.height != null ? `${round(slot.width)} × ${round(slot.height)} mm` : 'Size not given';
    const how = slot.width != null ? (slot.wraps ? 'all the way round, the seam at the back' : 'part way round, centered on the front') : slot.where;
    return `<dt>${escapeHtml(upper(slot.name))}</dt><dd>${area}<small>${escapeHtml(how)}</small></dd>`;
  }).join('')}</dl>`;
}

// ---- Drawing the panel

let asked = 0;

export async function fillTexture(body) {
  const object = state.object, spec = specOf(object);
  const mine = ++asked;
  const folds = !!body.stackedIn;   // the full page's stack; a phone's sheet shows the contents alone
  const [probe, setting, picks] = await Promise.all([probeOf(object), settingOf(object), picksOf(object)]);
  if (mine !== asked || !body.isConnected || state.object !== object) return;
  const facts = spec.facts;
  if (!facts) {
    body.innerHTML = '<p class="note">No spec facts yet, so nothing to show for the look.</p>';
    return;
  }

  // Tints: a row of dots for each zone with a choice; the zones with one color, as one line
  const live = !!probe?.readsTints, on = tintsOf(object);
  const rows = [], one = [];
  for (const [zone, words] of Object.entries(tintChoices(spec))) {
    if (words.length < 2) {
      if (words.length) one.push(`${upper(zone)} ${words[0].toLowerCase()}`);
      continue;
    }
    const dots = words.every(hasSwatch);
    rows.push(`<div class="choice-row tint-row${live ? '' : ' off'}"><span class="slider-name">${escapeHtml(upper(zone))}${dots ? `<small data-tint-name="${escapeHtml(zone)}">${escapeHtml(upper(on[zone]))}</small>` : ''}</span><div class="format-choice tints${dots ? ' dots' : ''}">${words.map(word =>
      `<button data-tint="${escapeHtml(zone)}" data-option="${escapeHtml(word)}"${word === on[zone] ? ' class="on"' : ''}${live ? '' : ' disabled'}${dots ? ` title="${escapeHtml(upper(word))}" aria-label="${escapeHtml(upper(word))}"` : ''}>${swatch(word)}${dots ? '' : escapeHtml(upper(word))}</button>`).join('')}</div></div>`);
  }
  const why = live || !rows.length ? '' : `<p class="note stand-in">${probe ? 'Stand-ins: this probe paints its own colors for now.' : 'Stand-ins: no probe builds this object yet.'}</p>`;
  const tints = rows.length || one.length ? `<div class="${live ? '' : 'stand-ins'}">${why}${rows.join('')}${one.length ? `<p class="tint-facts">${escapeHtml(one.join(' · '))}</p>` : ''}</div>` : '';

  // Finish: a variant may fix it
  let finish = '';
  if (picks.finish) {
    const { options, on: chosen, fixed } = picks.finish;
    finish = `<div class="choice-row${fixed ? ' fixed" title="Fixed by this variant' : ''}"><span class="slider-name">Finish</span><div class="format-choice">${options.map(option =>
      `<button data-texture-pick="finish" data-option="${escapeHtml(option)}"${option === chosen ? ' class="on"' : ''}${probe && !(fixed && option !== chosen) ? '' : ' disabled'}>${escapeHtml(upper(option))}</button>`).join('')}</div></div>`;
  }

  // Wear: a bar that is off. What it will be, on its hover
  const wear = `<div class="slider off wear" style="--v:0" title="One slider, from new to ruined. Nothing builds wear yet: how it looks will come from each material’s and finish’s aging in the shared lists, where its cause acts.">
    <span class="slider-fill"></span><span class="slider-name">Wear</span><small>Not built yet</small></div>`;

  // Textures: drawn once the model is shown (drawTextures). Then the label slots
  const labels = labelsHtml(labelSlots(facts, setting?.sizes || {}));
  // The way back to the default colors sits at the section's foot, as Shape's does: there it moves nothing
  // above it when it comes and goes
  const contents = `<div class="texture-panel">${tints}${finish}${wear}<div data-textures></div>${labels}${rows.length ? tintReset(object) : ''}</div>`;
  body.innerHTML = sectionHtml('texture', 'Texture', contents, { folds });
  drawTextures();
}

const tintReset = object => `<div class="reset-slot" data-tint-reset-slot>${Object.keys(state.tints[object.id] || {}).length ? '<button data-tint-reset>Back to default colors</button>' : ''}</div>`;

// The model's textures, each drawn small with its size. Shown again whenever the picture's model changes (a
// tint, a size): the same textures are painted again where they are, so the row doesn't blink.
export function drawTextures() {
  // The peek keeps its panes while the full page is open: the one in view is wanted
  const box = [...document.querySelectorAll('[data-textures]')].find(each => !!each.closest('#full-page') === state.fullOpen);
  if (!box || !state.object) return;
  const spec = specOf(state.object);
  const textures = loadedViewer()?.texturesOf?.() || [];
  const classSize = Number.parseInt(spec.texture, 10);
  const html = textures.length ? `<div class="texture-maps">${textures.map((texture, i) => `<figure>
      <canvas data-texture-map="${i}" width="96" height="96"></canvas>
      <figcaption>${escapeHtml(textureName(texture.slots))}<small>${texture.width} × ${texture.height}${classSize && texture.width !== classSize ? `, the class gives ${classSize}` : ''}</small></figcaption>
    </figure>`).join('')}</div>` : '<p class="note no-textures">No textures on the model shown</p>';
  if (box.shown !== html) box.innerHTML = box.shown = html;
  textures.forEach((texture, i) => {
    const canvas = box.querySelector(`[data-texture-map="${i}"]`);
    const scale = Math.min(canvas.width / texture.width, canvas.height / texture.height);
    const height = Math.max(1, Math.round(texture.height * scale));
    if (canvas.height !== height) canvas.height = height;
    try {
      canvas.getContext('2d').drawImage(texture.image, 0, 0, canvas.width, canvas.height);
    } catch {
      canvas.classList.add('unreadable');
    }
  });
}

document.addEventListener('picture-changed', drawTextures);

// ---- Changing it

const told = detail => document.dispatchEvent(new CustomEvent('shape-changed', { detail }));

// A click in the panel: a tint, the finish, or back to the default tints. True if it was one.
export function onTextureClick(e) {
  const object = state.object;
  if (!object) return false;
  const tint = e.target.closest('[data-tint]');
  if (tint && !tint.disabled) {
    const zone = tint.dataset.tint, word = tint.dataset.option;
    const chosen = (state.tints[object.id] ??= {});
    if (word === tintChoices(specOf(object))[zone]?.[0]) delete chosen[zone];
    else chosen[zone] = word;
    tint.parentElement.querySelectorAll('button').forEach(button => button.classList.toggle('on', button === tint));
    markTints(tint.closest('[data-section]'), object);
    told({ tints: true });
    return true;
  }
  if (e.target.closest('[data-tint-reset]')) {
    delete state.tints[object.id];
    const panel = e.target.closest('[data-section]');   // Texture, wherever it is: the full page moves it into its stack
    const on = tintsOf(object);
    panel.querySelectorAll('[data-tint]').forEach(button => button.classList.toggle('on', on[button.dataset.tint] === button.dataset.option));
    markTints(panel, object);
    told({ tints: true });
    return true;
  }
  const pick = e.target.closest('[data-texture-pick]');
  if (pick && !pick.disabled) {
    pick.parentElement.querySelectorAll('button').forEach(button => button.classList.toggle('on', button === pick));
    choosePick(object, pick.dataset.texturePick, pick.dataset.option);
    return true;
  }
  return false;
}

// Each zone's color named under it, and the tints' reset, after a change
function markTints(panel, object) {
  if (!panel) return;
  const on = tintsOf(object);
  panel.querySelectorAll('[data-tint-name]').forEach(name => { name.textContent = upper(on[name.dataset.tintName]); });
  const slot = panel.querySelector('[data-tint-reset-slot]');
  if (slot) slot.outerHTML = tintReset(object);
}
