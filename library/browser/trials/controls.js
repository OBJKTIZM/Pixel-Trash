// Trials: four sliders and three toolsets, side by side, all live on one set of sizes.
// The sizes are the beer bottle's facts (field-guide/probes/beer-bottle/spec.json, draft 0.5), copied here
// so the page needs nothing else. A trial only: nothing here is used by the browser.

// ---- The bottle

const SIZES = [
  { key: 'body diameter', low: 55, high: 96 },
  { key: 'height', low: 150, high: 305 },
  { key: 'neck base width', low: 28, high: 45 },
  { key: 'neck top width', low: 21, high: 25 },
  { key: 'finish height', low: 5, high: 8 },
  { key: 'glass wall', low: 2, high: 5 },
];
const BASE = { 'body diameter': 61, height: 229, 'neck base width': 32, 'neck top width': 23, 'finish height': 6, 'glass wall': 3 };
const BASE_SHARES = { 'body height': .52, 'shoulder length': .11 };   // of the height
const FINISH_DIAMETER = 26;
const VARIANTS = {
  'Longneck 12 oz': { shoulder: 'rounded' },
  Stubby: { 'body diameter': 66, height: 157, 'body height': .64, 'shoulder length': .1, 'neck base width': 40, shoulder: 'rounded' },
  'Bomber 22 oz': { 'body diameter': 74, height: 280, 'body height': .54, 'shoulder length': .15, shoulder: 'long and sloped' },
  'Forty 40 oz': { 'body diameter': 95, height: 300, 'body height': .58, 'shoulder length': .13, shoulder: 'long and sloped' },
};
const BUDGET = [100, 300], TRIANGLES = 236;

const bottle = {
  variant: 'Longneck 12 oz',
  standard: {}, values: {}, shares: {},
  state: 'sealed', shoulder: 'rounded', neckLabel: true,
};

function choose(variant) {
  const own = VARIANTS[variant];
  bottle.variant = variant;
  bottle.standard = Object.fromEntries(SIZES.map(({ key }) => [key, own[key] ?? BASE[key]]));
  bottle.values = { ...bottle.standard };
  bottle.shares = Object.fromEntries(Object.keys(BASE_SHARES).map(key => [key, own[key] ?? BASE_SHARES[key]]));
  bottle.shoulder = own.shoulder;
}
choose('Longneck 12 oz');

const sizeOf = key => SIZES.find(size => size.key === key);
const stepOf = ({ low, high }) => (high - low <= 20 ? .5 : 1);
const round = n => Math.round(n * 10) / 10;
const upper = text => text.charAt(0).toUpperCase() + text.slice(1);
const along = (key, value = bottle.values[key]) => { const { low, high } = sizeOf(key); return (value - low) / (high - low); };
const changedCount = () => SIZES.filter(({ key }) => bottle.values[key] !== bottle.standard[key]).length;

function setSize(key, value) {
  const { low, high } = sizeOf(key), step = stepOf(sizeOf(key));
  bottle.values[key] = Math.min(high, Math.max(low, Math.round(value / step) * step));
  refresh();
}


// ---- The sliders: each draws one size as a row. Every row carries data-size, and refresh() moves them all.

const vars = key => `--at:${along(key, bottle.standard[key])};--v:${along(key)}`;
const valueHtml = key => `<b data-value${bottle.values[key] !== bottle.standard[key] ? ' class="changed"' : ''}>${round(bottle.values[key])}</b>`;
const rangeInput = key => { const s = sizeOf(key); return `<input type="range" data-size-input="${s.key}" min="${s.low}" max="${s.high}" step="${stepOf(s)}" value="${bottle.values[key]}" aria-label="${upper(key)}">`; };
const track = key => { const s = sizeOf(key); return `<div class="slider-track"><i class="slider-off"></i><i class="slider-mark"></i>${rangeInput(key)}<div class="slider-range"><span>${s.low}</span><span>${s.high}</span></div></div>`; };

const SLIDERS = {
  A: {
    name: 'Line',
    today: true,
    note: 'Today’s. Name, a thin line with a circle, the value. A tick is the standard; the ends show on hover.',
    row: key => `<div class="slider" data-size="${key}" style="${vars(key)}"><span class="slider-name">${upper(key)}</span>${track(key)}${valueHtml(key)}</div>`,
  },
  B: {
    name: 'Stacked',
    note: 'The name and value on one line, the line under them the panel’s full width, its ends always shown. Finer to drag in a narrow panel.',
    row: key => `<div class="slider-b" data-size="${key}" style="${vars(key)}"><div class="b-top"><span class="slider-name">${upper(key)}</span>${valueHtml(key)}</div>${track(key)}</div>`,
  },
  C: {
    name: 'Bar',
    note: 'The whole row is the control, filled to the value, as in most 3D tools. Drag anywhere on it. The tick is the standard.',
    row: key => `<label class="slider-c" data-size="${key}" style="${vars(key)}"><span class="c-fill"></span><i class="c-mark"></i><span class="c-name">${upper(key)}</span>${valueHtml(key)}${rangeInput(key)}</label>`,
  },
  D: {
    name: 'Scrub',
    note: 'Only the name and value: drag the value left or right, or use the arrow keys. A line shows where it is while you point at it. The densest, for long lists.',
    row: key => { const s = sizeOf(key); return `<div class="slider-d" data-size="${key}" style="${vars(key)}"><span class="slider-name">${upper(key)}</span><span class="d-value" data-scrub="${key}" tabindex="0" role="slider" aria-label="${upper(key)}" aria-valuemin="${s.low}" aria-valuemax="${s.high}" aria-valuenow="${bottle.values[key]}">${valueHtml(key)}</span><i class="d-line"><i class="d-mark"></i><i class="d-dot"></i></i></div>`; },
  },
};

let toolsetSlider = 'A';

// The sizes that follow the height, and the fixed one: plain text, as today.
const sharesHtml = () => `<dl class="facts fixed-sizes">${Object.entries(bottle.shares).map(([key, ratio]) =>
  `<dt>${upper(key)}</dt><dd data-share="${key}">${shareText(key, ratio)}</dd>`).join('')}<dt>Finish diameter</dt><dd>${FINISH_DIAMETER}</dd></dl>`;
const shareText = (key, ratio) => `${round(ratio * bottle.values.height)}, ${ratio} of height`;
const sizesBody = style => SIZES.map(({ key }) => SLIDERS[style].row(key)).join('') + sharesHtml();
// Back to standard, where the sizes are: a slot that refresh() fills while any size is changed.
const resetButton = () => (changedCount() ? `<button data-reset>Back to standard (${changedCount()})</button>` : '');
const resetHtml = () => `<span class="reset-slot" data-reset-slot>${resetButton()}</span>`;


// ---- The sections of the Shape panel, with a summary each for when it is folded

const buttonRow = (options, on, attribute) => `<div class="format-choice">${options.map(option =>
  `<button ${attribute}="${option}"${option === on ? ' class="on"' : ''}>${upper(option)}</button>`).join('')}</div>`;

const SECTIONS = [
  { id: 'preset', name: 'Preset', summary: () => bottle.variant,
    body: () => `<div class="format-choice presets">${Object.keys(VARIANTS).map(name => `<button data-preset="${name}"${name === bottle.variant ? ' class="on"' : ''}>${name}</button>`).join('')}</div>` },
  { id: 'state', name: 'State', summary: () => upper(bottle.state),
    body: () => buttonRow(['sealed', 'opened'], bottle.state, 'data-state') },
  { id: 'sizes', name: 'Sizes, mm', summary: () => (changedCount() ? `${changedCount()} changed` : 'Standard'), sliders: true,
    body: style => sizesBody(style) },
  { id: 'picks', name: 'Picks and switches', summary: () => `${upper(bottle.shoulder)} · neck label ${bottle.neckLabel ? 'on' : 'off'}`,
    body: () => `<div class="choice-row"><span class="slider-name">Shoulder</span>${buttonRow(['rounded', 'long and sloped'], bottle.shoulder, 'data-pick')}</div>
      <div class="choice-row"><span class="slider-name">Neck label</span>${buttonRow(['on', 'off'], bottle.neckLabel ? 'on' : 'off', 'data-switch')}</div>` },
  { id: 'triangles', name: 'Triangles', summary: () => `${TRIANGLES} of ${BUDGET[1]}`,
    body: () => `<div class="budget-line" style="--v:${(TRIANGLES - BUDGET[0]) / (BUDGET[1] - BUDGET[0])}"><span class="slider-name">This model</span><i class="budget-track"><i></i></i><b>${TRIANGLES}</b></div>
      <p class="note budget-note">The size class allows ${BUDGET[0]} to ${BUDGET[1]}. Set by the class, not here.</p>` },
];

const TOOLSETS = {
  1: {
    name: 'All open',
    today: true,
    note: 'Today’s. Each section a panel with its heading above it, all open, and the column scrolls.',
    draw: style => SECTIONS.map(section => `<div class="section-head">${section.name}${section.id === 'sizes' ? resetHtml() : ''}</div><section class="card">${section.body(style)}</section>`).join(''),
  },
  2: {
    name: 'Folding',
    note: 'Each section folds. Folded, it says what it holds on one line, so the panel stays short and any section can open beside another.',
    draw: style => SECTIONS.map(section => {
      const open = folds.has(section.id);
      return `<section class="card fold${open ? ' open' : ''}"><button class="fold-head" data-fold="${section.id}" aria-expanded="${open}"><span>${section.name}</span><span class="fold-summary" data-summary="${section.id}">${section.summary()}</span><i class="chevron"></i></button>${open ? `<div class="fold-body">${section.body(style)}${section.id === 'sizes' ? resetHtml() : ''}</div>` : ''}</section>`;
    }).join(''),
  },
  3: {
    name: 'One at a time',
    note: 'The sections’ names down the left; one shows at a time, with the whole height to itself. Nothing scrolls past anything else.',
    draw: style => {
      const open = SECTIONS.find(section => section.id === railOn);
      return `<div class="rail-set"><nav class="rail">${SECTIONS.map(section => `<button data-rail="${section.id}"${section.id === railOn ? ' class="on"' : ''}>${section.name.replace(', mm', '')}<small data-summary="${section.id}">${section.summary()}</small></button>`).join('')}</nav>
        <div class="rail-body"><div class="section-head">${open.name}${open.id === 'sizes' ? resetHtml() : ''}</div><section class="card">${open.body(style)}</section></div></div>`;
    },
  },
};

const folds = new Set(['sizes']);
let railOn = 'sizes';


// ---- Drawing the page

const sliders = document.getElementById('sliders');
const toolsets = document.getElementById('toolsets');

function drawAll() {
  sliders.innerHTML = Object.entries(SLIDERS).map(([letter, slider]) => `<div class="option">
      <button class="option-name${letter === toolsetSlider ? ' used' : ''}" data-use-slider="${letter}" title="Use in the toolsets"><span class="letter">${letter}</span>${slider.name}${slider.today ? '<small>today</small>' : ''}</button>
      <p class="note">${slider.note}</p>
      <div class="panel slider-panel"><div class="section-head">Sizes, mm${resetHtml()}</div><section class="card">${sizesBody(letter)}</section></div>
    </div>`).join('');
  toolsets.innerHTML = Object.entries(TOOLSETS).map(([number, toolset]) => `<div class="option">
      <div class="option-name"><span class="letter">${number}</span>${toolset.name}${toolset.today ? '<small>today</small>' : ''}</div>
      <p class="note">${toolset.note}</p>
      <div class="panel toolset-panel">${toolset.draw(toolsetSlider)}</div>
    </div>`).join('');
  document.getElementById('toolsets-note').textContent = `Three ways to lay out the Shape panel’s sections, each drawn with slider ${toolsetSlider} (${SLIDERS[toolsetSlider].name}). Click a slider’s letter above to swap.`;
  drawOutline();
}

// After a size moves: every row of it, its value, the shares, the summaries and the outline, in place, so a
// drag is never cut off by a redraw.
function refresh() {
  for (const row of document.querySelectorAll('[data-size]')) {
    const key = row.dataset.size;
    row.style.setProperty('--v', along(key));
    row.style.setProperty('--at', along(key, bottle.standard[key]));
    const input = row.querySelector('input');
    if (input && +input.value !== bottle.values[key]) input.value = bottle.values[key];
    row.querySelector('[data-scrub]')?.setAttribute('aria-valuenow', bottle.values[key]);
    const value = row.querySelector('[data-value]');
    value.textContent = round(bottle.values[key]);
    value.classList.toggle('changed', bottle.values[key] !== bottle.standard[key]);
  }
  for (const cell of document.querySelectorAll('[data-share]')) cell.textContent = shareText(cell.dataset.share, bottle.shares[cell.dataset.share]);
  for (const line of document.querySelectorAll('[data-summary]')) line.textContent = SECTIONS.find(section => section.id === line.dataset.summary).summary();
  for (const slot of document.querySelectorAll('[data-reset-slot]')) slot.innerHTML = resetButton();
  drawOutline();
}


// ---- The outline: the bottle's profile from its sizes, in mm, turned about its middle

const outline = document.getElementById('outline');

function drawOutline() {
  const v = bottle.values, H = v.height, R = v['body diameter'] / 2;
  const bodyTop = bottle.shares['body height'] * H, shoulderTop = bodyTop + bottle.shares['shoulder length'] * H;
  const neckBase = v['neck base width'] / 2, neckTop = v['neck top width'] / 2, finish = FINISH_DIAMETER / 2, finishBottom = H - v['finish height'];
  const y = n => -n;
  // One side, bottom to top; the other is its mirror
  const rounded = bottle.shoulder === 'rounded';
  const shoulder = rounded
    ? `C ${R} ${y(bodyTop + (shoulderTop - bodyTop) * .7)} ${neckBase + (R - neckBase) * .12} ${y(shoulderTop)} ${neckBase} ${y(shoulderTop)}`
    : `C ${R} ${y(bodyTop + (shoulderTop - bodyTop) * .15)} ${neckBase + (R - neckBase) * .1} ${y(shoulderTop - (shoulderTop - bodyTop) * .3)} ${neckBase} ${y(shoulderTop)}`;
  const mirror = path => path.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, yy) => `${-x} ${yy}`);
  const side = `L ${R} ${y(bodyTop)} ${shoulder} L ${neckTop} ${y(finishBottom)} L ${finish} ${y(finishBottom)} L ${finish} ${y(H)} L 0 ${y(H)}`;
  const reversed = `L ${-finish} ${y(H)} L ${-finish} ${y(finishBottom)} L ${-neckTop} ${y(finishBottom)} L ${-neckBase} ${y(shoulderTop)} ${mirror(rounded
    ? `C ${neckBase + (R - neckBase) * .12} ${y(shoulderTop)} ${R} ${y(bodyTop + (shoulderTop - bodyTop) * .7)} ${R} ${y(bodyTop)}`
    : `C ${neckBase + (R - neckBase) * .1} ${y(shoulderTop - (shoulderTop - bodyTop) * .3)} ${R} ${y(bodyTop + (shoulderTop - bodyTop) * .15)} ${R} ${y(bodyTop)}`)} L ${-R} 0 Z`;
  const glass = `M 0 0 L ${R} 0 ${side} ${reversed}`;
  // The body label round the middle two thirds of the body; the neck label round the middle half of the neck
  const label = `<rect class="label" x="${-R - .4}" y="${y(bodyTop * 5 / 6)}" width="${2 * R + .8}" height="${bodyTop * 2 / 3}"/>`;
  const neckAt = t => neckBase + (neckTop - neckBase) * t, neckY = t => shoulderTop + (finishBottom - shoulderTop) * t;
  const neckLabel = bottle.neckLabel ? `<path class="label" d="M ${-neckAt(.25) - .4} ${y(neckY(.25))} L ${neckAt(.25) + .4} ${y(neckY(.25))} L ${neckAt(.75) + .4} ${y(neckY(.75))} L ${-neckAt(.75) - .4} ${y(neckY(.75))} Z"/>` : '';
  const cap = bottle.state === 'sealed' ? `<rect class="cap" x="${-finish - .9}" y="${y(H + 1.2)}" width="${2 * finish + 1.8}" height="${v['finish height'] * .9 + 1.2}" rx=".8"/>` : '';
  outline.innerHTML = `<line class="ground" x1="-64" x2="64" y1="0" y2="0"/><path class="glass" d="${glass}"/>${label}${neckLabel}${cap}`;
  document.getElementById('outline-sizes').textContent = `${bottle.variant} · ${round(v['body diameter'])} × ${round(H)} mm`;
}


// ---- Moving things

document.addEventListener('input', e => {
  const input = e.target.closest('[data-size-input]');
  if (input) setSize(input.dataset.sizeInput, +input.value);
});

// Double-click a value, or a row of the Bar, to put it back to standard
document.addEventListener('dblclick', e => {
  const row = e.target.closest('[data-size]');
  if (row && (e.target.closest('[data-value], .slider-c, [data-scrub]'))) setSize(row.dataset.size, bottle.standard[row.dataset.size]);
});

document.addEventListener('click', e => {
  const on = selector => e.target.closest(selector);
  let hit;
  if ((hit = on('[data-use-slider]'))) toolsetSlider = hit.dataset.useSlider;
  else if ((hit = on('[data-preset]'))) choose(hit.dataset.preset);
  else if ((hit = on('[data-state]'))) bottle.state = hit.dataset.state;
  else if ((hit = on('[data-pick]'))) bottle.shoulder = hit.dataset.pick;
  else if ((hit = on('[data-switch]'))) bottle.neckLabel = hit.dataset.switch === 'on';
  else if (on('[data-reset]')) bottle.values = { ...bottle.standard };
  else if ((hit = on('[data-fold]'))) folds.has(hit.dataset.fold) ? folds.delete(hit.dataset.fold) : folds.add(hit.dataset.fold);
  else if ((hit = on('[data-rail]'))) railOn = hit.dataset.rail;
  else return;
  drawAll();
});

// The Scrub: drag the value sideways. The whole range is about 240 px of drag.
let scrub = null;
document.addEventListener('pointerdown', e => {
  const handle = e.target.closest('[data-scrub]');
  if (!handle || e.button) return;
  const key = handle.dataset.scrub;
  scrub = { key, x: e.clientX, from: bottle.values[key], row: handle.closest('[data-size]') };
  scrub.row.classList.add('scrubbing');
  handle.setPointerCapture(e.pointerId);
  e.preventDefault();
});
document.addEventListener('pointermove', e => {
  if (!scrub) return;
  const { low, high } = sizeOf(scrub.key);
  setSize(scrub.key, scrub.from + (e.clientX - scrub.x) * (high - low) / 240);
});
const endScrub = () => { scrub?.row.classList.remove('scrubbing'); scrub = null; };
document.addEventListener('pointerup', endScrub);
document.addEventListener('pointercancel', endScrub);
document.addEventListener('keydown', e => {
  const handle = e.target.closest?.('[data-scrub]');
  if (!handle) return;
  const key = handle.dataset.scrub, step = stepOf(sizeOf(key)) * (e.shiftKey ? 10 : 1);
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setSize(key, bottle.values[key] + step);
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setSize(key, bottle.values[key] - step);
  else return;
  e.preventDefault();
});


// ---- Day or night, as on the main page (and kept with it)

const night = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => (document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : night.matches);
const themeButton = document.getElementById('theme-step');
const markTheme = () => {
  themeButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path class="fill" d="M12 4.5A7.5 7.5 0 0 1 12 19.5Z"/></svg>';
  themeButton.title = `${isDark() ? 'Night' : 'Day'} · click for ${isDark() ? 'day' : 'night'}`;
};
themeButton.addEventListener('click', () => {
  const theme = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('pixel-trash-theme', theme); } catch {}
  markTheme();
});
markTheme();

drawAll();
