// The Texture tab: what the spec says about the object's look, from the texture fields' first version (map
// part 6, proposed 2026-12-05), in folding sections like the Shape tab's:
// - Tints: each zone that takes a color, its choices in a row, the default first (format 7). Choosing one
//   recolors the model where the probe's build reads the spec's tints; elsewhere the choices are stand-ins.
// - Textures: the model's own texture images, small, with their sizes against the size class's.
// - Label slots: each label the spec places, with its print area worked out in mm from its band and degrees
//   at the sizes shown, so an image can be fitted.
// - Finish: the finish pick, where the spec has one. It is the same pick as in the Shape tab.
// - Wear: one slider from new to ruined, shown but off: nothing builds wear yet.
// Regions, the spots of the texture sheet named like the parts, wait for named parts in the builds.
import { escapeHtml } from './catalog.js';
import { state } from './state.js';
import { specOf, tintChoices, tintsOf } from './specs.js';
import { probeOf, loadedViewer } from './models.js';
import { settingOf, picksOf, choosePick, sliderHtml } from './shape.js';
import { foldHtml, orderSections } from './sections.js';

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

function labelsHtml(slots, takesLabels) {
  if (!slots.length) return `<p class="note">${takesLabels ? 'The spec says it takes labels, but places none in mm yet: see its Labels section.' : 'No labels.'}</p>`;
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
  const [probe, setting, picks] = await Promise.all([probeOf(object), settingOf(object), picksOf(object)]);
  if (mine !== asked || !body.isConnected || state.object !== object) return;
  const facts = spec.facts;
  if (!facts) {
    body.innerHTML = '<p class="note">No spec facts yet, so nothing to show for the look.</p>';
    return;
  }
  const parts = [];

  // Tints
  const choices = Object.entries(tintChoices(spec)), live = !!probe?.readsTints, on = tintsOf(object);
  if (choices.length) {
    const rows = choices.map(([zone, words]) => `<div class="choice-row${live ? '' : ' off'}"><span class="slider-name">${escapeHtml(upper(zone))}</span><div class="format-choice tints">${words.map(word =>
      `<button data-tint="${escapeHtml(zone)}" data-option="${escapeHtml(word)}"${word === on[zone] && words.length > 1 ? ' class="on"' : ''}${live && words.length > 1 ? '' : ' disabled'}>${swatch(word)}${escapeHtml(upper(word))}</button>`).join('')}</div></div>`);
    const why = live ? '' : `<p class="note stand-in">${probe ? 'Stand-ins: this probe paints its own colors for now.' : 'Stand-ins: no probe builds this object yet.'}</p>`;
    parts.push(foldHtml('tints', 'Tints', tintsSummary(object), `<div class="${live ? '' : 'stand-ins'}">${why}${rows.join('')}${tintReset(object)}</div>`, { startsOpen: true }));
  }

  // Textures: drawn once the model is shown (drawTextures)
  parts.push(foldHtml('textures', 'Textures', spec.texture ? `Class ${spec.texture}` : '—', '<div data-textures></div>', { startsOpen: true }));

  // Label slots
  const slots = labelSlots(facts, setting?.sizes || {});
  if (slots.length || facts.labels) {
    const summary = slots.length ? `${slots.length} ${slots.length > 1 ? 'slots' : 'slot'}` : facts.labels ? 'Not placed yet' : 'None';
    parts.push(foldHtml('labels', 'Label slots', summary, labelsHtml(slots, facts.labels)));
  }

  // Finish
  if (picks.finish) {
    const { options, on: chosen, fixed } = picks.finish;   // a variant may fix it, as in Shape
    parts.push(foldHtml('finish', 'Finish', escapeHtml(upper(chosen)), `<div class="choice-row${fixed ? ' fixed" title="Fixed by this variant' : ''}"><span class="slider-name">Finish</span><div class="format-choice">${options.map(option =>
      `<button data-texture-pick="finish" data-option="${escapeHtml(option)}"${option === chosen ? ' class="on"' : ''}${probe && !(fixed && option !== chosen) ? '' : ' disabled'}>${escapeHtml(upper(option))}</button>`).join('')}</div></div>
      <p class="note">The same pick as in Shape. How it ages comes from the shared lists’ finishes.</p>`));
  }

  // Wear
  parts.push(foldHtml('wear', 'Wear', 'Not built yet', `<div class="stand-ins">${sliderHtml('wear', 'New to ruined', 0, 0, 1, 0, { off: true })}</div>
    <p class="note">One slider, from new to ruined. Nothing builds wear yet: how it looks will come from each material’s and finish’s aging in the shared lists, where its cause acts.</p>`));

  body.innerHTML = `<div class="texture-panel">${parts.join('')}</div>`;
  orderSections(body.querySelector('.texture-panel'));
  drawTextures();
}

const tintsSummary = object => Object.values(tintsOf(object)).map(upper).join(' · ');
const tintReset = object => `<div class="reset-slot" data-tint-reset-slot>${Object.keys(state.tints[object.id] || {}).length ? '<button data-tint-reset>Back to defaults</button>' : ''}</div>`;

// The model's textures, each drawn small with its size. Drawn again whenever the picture's model changes.
export function drawTextures() {
  // The peek keeps its panes while the full page is open: the one in view is wanted
  const box = [...document.querySelectorAll('[data-textures]')].find(each => !!each.closest('#full-page') === state.fullOpen);
  if (!box || !state.object) return;
  const spec = specOf(state.object);
  const textures = loadedViewer()?.texturesOf?.() || [];
  if (!textures.length) {
    box.innerHTML = '<p class="note">No textures on the model shown.</p>';
    return;
  }
  const classSize = Number.parseInt(spec.texture, 10);
  box.innerHTML = `<div class="texture-maps">${textures.map((texture, i) => `<figure>
      <canvas data-texture-map="${i}" width="160" height="160"></canvas>
      <figcaption>${escapeHtml(textureName(texture.slots))}<small>${texture.width} × ${texture.height}${classSize && texture.width !== classSize ? `, the class gives ${classSize}` : ''}</small></figcaption>
    </figure>`).join('')}</div>`;
  textures.forEach((texture, i) => {
    const canvas = box.querySelector(`[data-texture-map="${i}"]`);
    const scale = Math.min(canvas.width / texture.width, canvas.height / texture.height);
    canvas.height = Math.max(1, Math.round(texture.height * scale));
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
    markTints(tint.closest('.fold'), object);
    told({ tints: true });
    return true;
  }
  if (e.target.closest('[data-tint-reset]')) {
    delete state.tints[object.id];
    const panel = e.target.closest('.fold');   // the tints' section, wherever it is: the full page moves it into its stack
    const on = tintsOf(object);
    panel.querySelectorAll('[data-tint]').forEach(button => button.classList.toggle('on', on[button.dataset.tint] === button.dataset.option));
    markTints(panel, object);
    told({ tints: true });
    return true;
  }
  const pick = e.target.closest('[data-texture-pick]');
  if (pick && !pick.disabled) {
    pick.parentElement.querySelectorAll('button').forEach(button => button.classList.toggle('on', button === pick));
    const summary = pick.closest('.fold')?.querySelector('[data-summary]');
    if (summary) summary.textContent = upper(pick.dataset.option);
    choosePick(object, pick.dataset.texturePick, pick.dataset.option);
    return true;
  }
  return false;
}

// The tints' folded line and their reset, after a change
function markTints(panel, object) {
  if (!panel) return;
  const summary = panel.querySelector('[data-summary="tints"]');
  if (summary) summary.textContent = tintsSummary(object);
  const slot = panel.querySelector('[data-tint-reset-slot]');
  if (slot) slot.outerHTML = tintReset(object);
}
