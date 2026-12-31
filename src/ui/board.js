// Draws the plan: layers, blocks, rows, boxes, connection lines and zoom. Reads the state `S` and never changes the plan.
import { $, esc } from './dom.js';
import * as P from '../plan.js';
import { labelAt, pathOf, route, separate } from '../route.js';
import { t } from '../setup.js';

/** Views: the boxes stay, the lines and the information change. `link` is the kind of connection each one shows. */
export const MODES = { structure: { link: 'uses' }, creation: { link: 'creates' }, events: { link: 'event' }, data: {}, status: {} };
export const modeOf = (linkType) => Object.keys(MODES).find((m) => MODES[m].link === linkType);
export const LOLLIPOP = '<svg width="17" height="10" aria-hidden="true"><circle cx="5" cy="5" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 5h8" stroke="currentColor" stroke-width="1.8"/></svg>';
const MIN_ZOOM = 0.2, MAX_ZOOM = 2, TINTS = 8;
/** Parts of the board that can show only names. Named rows can too, with their id. */
export const FOLDS = ['app', 'logic', 'scene', 'ui', 'data'];

export const isSel = (S, k, id) => S.sel?.k === k && S.sel.id === id;

// ---------- folding and colors of the scenes ----------
const foldButton = (S, key) => { const on = S.folded.has(key), say = t(on ? 'unfoldThis' : 'foldThis'); return `<button class="fold" data-fold="${esc(key)}" aria-expanded="${!on}" aria-label="${say}" title="${say}"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="${on ? 'M4 2l4 4-4 4' : 'M2 4l4 4 4-4'}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`; };
const tint = (i) => `var(--s${i % TINTS})`;
/** Background of a cell: the color of its scenes, each one under its own column. */
function tintOf(from, to) {
  const n = to - from + 1, soft = (i) => `color-mix(in srgb, ${tint(i)} var(--soft), transparent)`;
  return n === 1 ? `background-image:linear-gradient(${soft(from)},${soft(from)})` : `background-image:linear-gradient(90deg,${Array.from({ length: n }, (_, i) => `${soft(from + i)} ${i / n * 100}% ${(i + 1) / n * 100}%`).join()})`;
}

// ---------- boxes and rows ----------
const soChip = (S, id) => `<span class="chip so ${isSel(S, 'so', id) ? 'on' : ''}" data-so="${esc(id)}">${esc(P.dataOf(S.plan, id).name)}</span>`;

function boxHTML(S, b, ctx, mini, ghost = false) {
  const hit = ctx.query && [b.name, b.what, b.iface, ...b.comps.map((c) => c.name)].join(' ').toLowerCase().includes(ctx.query);
  const cls = `box ${b.k} ${b.status} ${isSel(S, 'box', b.id) ? 'sel' : ''} ${ghost ? 'ghost' : ''} ${hit ? 'hit' : ''} ${mini ? 'mini' : ''}`;
  if (ghost) return `<div class="${cls}" data-ghost="${esc(b.id)}"><b>${esc(b.name)}</b>${mini ? '' : `<div class="if">${t('sameOne')}</div>`}</div>`;
  const bad = ctx.bad.has(b.id), open = `<div class="${cls} ${mini && bad ? 'bad' : ''}" data-box="${esc(b.id)}" tabindex="0" role="button" aria-label="${esc(b.name)}">`, port = `<span class="port" data-port title="${t('port')}"></span></div>`;
  if (mini) return `${open}<b>${esc(b.name)}</b>${port}`;
  const data = S.mode === 'data', status = S.mode === 'status';
  let body = esc(b.what), tag = '';
  if (data) body = `<div class="chips flat">${b.so.map((s) => soChip(S, s)).join('')}${b.state.map((s) => `<span class="chip st">${esc(s.n)}${s.s ? t('savedTag') : ''}</span>`).join('')}</div>`;
  if (status) body = `<button class="s" data-cycle="${esc(b.id)}">${t('status.' + b.status)}</button>`;
  if (S.mode === 'creation') tag = b.entry ? t('entry') : b.runtime ? t('runtime') : ctx.steps[b.id] ? t('stepN', ctx.steps[b.id]) : '';
  else if (b.runtime) tag = t('runtime');
  else if (b.ui && b.layer !== 'scene') tag = 'UI';
  const comps = b.comps.map((c) => `<span class="chip ${c.k}" data-comp="${esc(c.id)}">${esc(c.name)}</span>${data ? c.so.map((s) => soChip(S, s)).join('') : ''}`).join('');
  const showBody = b.k !== 'obj' || b.what || status || (data && (b.so.length || b.state.length));
  return `${open}${bad ? `<span class="err">${t('warning')}</span>` : ''}${tag ? `<span class="tag">${tag}</span>` : ''}`
    + `<b>${esc(b.name)}</b>${b.iface ? `<div class="if">${LOLLIPOP}${esc(b.iface)}</div>` : ''}${comps ? `<div class="chips">${comps}</div>` : ''}${showBody ? `<div class="body">${body}</div>` : ''}`
    + port;
}

function rowsHTML(S, layer, scenes, ui, boxes, ctx) {
  const place = `data-layer="${layer}" data-sc="${esc(scenes.join())}" data-ui="${ui ? 1 : ''}"`;
  const rows = P.rowsOf(S.plan, layer, scenes, ui), whole = S.folded.has(ui ? 'ui' : layer);
  return (rows.length ? rows : [null]).map((r) => {
    const mine = r ? boxes.filter((b) => P.rowOf(S.plan, b) === r) : boxes, tiers = P.tiersOf(S.plan, mine), mini = whole || S.folded.has(r?.id);
    const at = `${place} data-row="${esc(r?.id)}"`, add = `<button class="add" data-add ${at} aria-label="${t('addBox')}" title="${t('addBox')}">+</button>`;
    return `<div class="zone ${mini ? 'tight' : ''}" data-zone ${at}>${r ? `<div class="rowhead">${whole ? '' : foldButton(S, r.id)}<button class="name ${isSel(S, 'row', r.id) ? 'sel' : ''}" data-rowsel="${esc(r.id)}">${esc(r.name)}</button></div>` : ''}`
      + `${(tiers.length ? tiers : [[]]).map((t, i, all) => `<div class="tier">${t.map((b) => boxHTML(S, b, ctx, mini)).join('')}${i === all.length - 1 ? add : ''}</div>`).join('')}</div>`;
  }).join('') + `<button class="newrow" data-newrow ${place}>${t('addRow')}</button>`;
}

const grid = (S, inner) => `<div class="lane" style="grid-template-columns:repeat(${S.only ? 1 : S.plan.scenes.length},minmax(0,1fr))">${inner}</div>`;

function lanesHTML(S, layer, ui, ctx) {
  const all = S.plan.scenes, mini = S.folded.has(ui ? 'ui' : layer), one = all.findIndex((s) => s.id === S.only), names = (ids) => esc(P.sceneNames(S.plan, ids));
  return P.lanesOf(S.plan, layer, ui, S.only).map((lane) => grid(S, lane.map((block) => block.runs.map((run, i) => {
    const col = `style="grid-column:${run.from + 1}/span ${run.to - run.from + 1};${S.only ? tintOf(one, one) : tintOf(run.from, run.to)}"`;
    if (!run.on) return `<div class="gap" style="grid-column:${run.from + 1}/span ${run.to - run.from + 1}">${t('notIn', names(all.slice(run.from, run.to + 1).map((s) => s.id)))}</div>`;
    const multi = block.scenes.length > 1;
    // Only the first run holds the boxes; the others remind that they also live there.
    const inner = i ? `<div class="tier">${block.boxes.map((b) => boxHTML(S, b, ctx, mini, true)).join('')}</div>` : rowsHTML(S, layer, block.scenes, ui, block.boxes, ctx);
    return `<div class="cell ${multi ? 'multi' : ''}" ${col}>${multi ? `<i>${S.only ? t('alsoIn', names(block.scenes.filter((s) => s !== S.only))) : names(block.scenes)}</i>` : ''}${inner}</div>`;
  }).join('')).join(''))).join('');
}

/** Names of the scenes over their columns, or as tabs when only one is shown. */
function headsHTML(S) {
  const all = S.plan.scenes, say = t('onlyThis');
  if (S.only) return `<div class="tabs"><button data-only="">${t('allScenes')}</button>${all.map((s, i) => `<button ${s.id === S.only ? `data-scene="${esc(s.id)}" aria-current="true"` : `data-only="${esc(s.id)}"`} style="--c:${tint(i)}">${esc(s.name)}</button>`).join('')}</div>`;
  return grid(S, all.map((s, i) => `<div class="head" style="--c:${tint(i)}"><button data-scene="${esc(s.id)}">${esc(s.name)}</button>${all.length > 1 ? `<button data-only="${esc(s.id)}" aria-label="${say}: ${esc(s.name)}" title="${say}"><svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true"><path d="M1 2v10M15 2v10" stroke="currentColor" stroke-width="1.6" opacity=".45"/><rect x="4.5" y="1" width="7" height="12" rx="1.5" fill="currentColor"/></svg></button>` : ''}</div>`).join(''));
}

export function renderBoard(S) {
  const p = S.plan, ctx = { query: S.query.trim().toLowerCase(), steps: P.creationSteps(p), bad: new Set(P.problems(p).map((x) => x.link.from)) };
  const layer = (k, inner) => `<section class="layer ${k}"><div class="rail"><h2>${foldButton(S, k)}<span>${t('layer.' + k)}</span></h2><p>${t('lives.' + k)}</p></div><div>${inner}</div></section>`;
  const cards = () => p.data.map((d) => `<div class="so-card ${isSel(S, 'so', d.id) ? 'sel' : ''} ${S.folded.has('data') ? 'mini' : ''}" data-so="${esc(d.id)}" data-card="${esc(d.id)}" tabindex="0" role="button">${d.mut ? `<span class="tag hot">${t('changes')}</span>` : ''}<b>${esc(d.name)}</b><span>${esc(d.what)}</span></div>`).join('');
  $('board').className = 'm-' + S.mode;
  $('board').innerHTML = layer('app', `<div class="cell">${rowsHTML(S, 'app', [], false, p.boxes.filter((b) => b.layer === 'app'), ctx)}</div>`)
    + `<div id="heads"><aside><button data-newscene>${t('addScene')}</button></aside>${headsHTML(S)}</div>`
    + layer('logic', lanesHTML(S, 'logic', false, ctx))
    + layer('scene', `${lanesHTML(S, 'scene', false, ctx)}<p class="sub">${foldButton(S, 'ui')}<span>${t('uiScenes')}</span></p>${lanesHTML(S, 'scene', true, ctx)}`)
    + (S.mode === 'data' ? layer('data', `<div class="cell"><div class="tier">${cards()}<button class="add" data-newso aria-label="${t('addAsset')}" title="${t('addAsset')}">+</button></div></div>`) : '')
    + '<svg class="w" id="under"></svg><svg class="w" id="over"></svg>';
  layout(S);
  drawLines(S);
}

// ---------- lines: only those of the box under the pointer, or of the selection ----------
function linesOf(S) {
  if (S.mode === 'data') return S.plan.boxes.flatMap((b) => P.readsOf(b).map((r) => ({ id: '', t: 'data', from: b.id, fc: r.comp, to: '@' + r.so, tc: '' })));
  return S.plan.links.filter((l) => l.t === MODES[S.mode].link);
}
const touches = (l, s) => (s.k === 'box' ? l.from === s.id || l.to === s.id : s.k === 'so' ? l.to === '@' + s.id : s.k === 'link' && l.id === s.id);

export function drawLines(S) {
  const board = $('board'), origin = board.getBoundingClientRect(), els = {};
  if (!$('over')) return;
  board.querySelectorAll('[data-box]').forEach((e) => { els[e.dataset.box] = e; });
  board.querySelectorAll('[data-card]').forEach((e) => { els['@' + e.dataset.card] = e; });
  const rect = (e) => { const r = e.getBoundingClientRect(), x = (v) => (v - origin.left) / S.zoom, y = (v) => (v - origin.top) / S.zoom; return { l: x(r.left), r: x(r.right), top: y(r.top), bottom: y(r.bottom), mid: x((r.left + r.right) / 2) }; };
  const end = (id, comp) => { // a component fixes where the line leaves the box
    const r = rect(els[id]), c = comp && [...els[id].querySelectorAll('[data-comp]')].find((x) => x.dataset.comp === comp);
    if (c) r.x = rect(c).mid;
    return r;
  };
  const focus = S.hover ?? S.sel, ports = {};
  const lines = !focus ? [] : linesOf(S).filter((l) => touches(l, focus) && els[l.from] && els[l.to] && l.from !== l.to).map((l) => {
    const a = end(l.from, l.fc), b = end(l.to, l.tc);
    [a.side, b.side] = a.bottom <= b.top - 6 ? ['bottom', 'top'] : b.bottom <= a.top - 6 ? ['top', 'bottom'] : ['top', 'top'];
    [[a, l.from, b], [b, l.to, a]].forEach(([r, id, other]) => { if (r.x === undefined) (ports[id + r.side] ??= []).push({ r, other: other.mid }); });
    return { l, a, b };
  });
  // Several lines on the same edge are spread, in the order of where they go, so they do not cross.
  Object.values(ports).forEach((list) => list.sort((a, b) => a.other - b.other).forEach(({ r }, i) => { r.x = r.l + (r.r - r.l) * (i + 1) / (list.length + 1); }));

  const colors = ['uses', 'creates', 'event', 'so', 'bad'], colorOf = (l) => (l.t === 'data' ? 'so' : P.problemOf(S.plan, l) ? 'bad' : l.t);
  let over = `<defs>${colors.map((c) => `<marker id="a-${c}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--${c})"/></marker>`).join('')}</defs>`, under = '';
  const near = new Set(), boxes = lines.length ? [...board.querySelectorAll('.box,.so-card')].map(rect) : [], taken = [...boxes];
  const paths = lines.map(({ a, b }) => route({ x: a.x, y: a[a.side], side: a.side }, { x: b.x, y: b[b.side], side: b.side }, boxes));
  separate(paths);
  lines.forEach(({ l }, i) => {
    const c = colorOf(l), d = pathOf(paths[i]);
    near.add(l.from).add(l.to);
    over += `<path d="${d}" style="stroke:var(--${c})" ${l.t === 'event' ? 'stroke-dasharray="6 5"' : ''} marker-end="url(#a-${c})"/>`;
    if (l.id && !S.hover) under += `<path class="h" data-link="${esc(l.id)}" d="${d}"/>`; // wide invisible line to click on
  });
  lines.forEach(({ l }, i) => { // texts over every line
    if (!l.why) return;
    const w = l.why.length * 6.8 + 8, [x, y] = labelAt(paths[i], w, taken);
    taken.push({ l: x - w / 2, r: x + w / 2, top: y - 8, bottom: y + 8 });
    over += `<text x="${x}" y="${y + 4}" text-anchor="middle">${esc(l.why)}</text>`;
  });
  $('under').innerHTML = under;
  $('over').innerHTML = over;
  board.querySelectorAll('[data-box],[data-card]').forEach((e) => {
    const id = e.dataset.box ?? '@' + e.dataset.card;
    e.classList.toggle('dim', lines.length ? !near.has(id) : S.mode === 'data' && !!e.dataset.box && !e.querySelector('.so,.st'));
  });
}
/** Line that follows the pointer while connecting two boxes. */
export function drawWire(S, x1, y1, x2, y2) {
  const o = $('board').getBoundingClientRect(), at = (x, y) => `${(x - o.left) / S.zoom} ${(y - o.top) / S.zoom}`;
  $('over').innerHTML = `<path d="M${at(x1, y1)}L${at(x2, y2)}" stroke="#fff" stroke-dasharray="4 4"/>`;
}

// ---------- zoom ----------
export function layout(S) {
  const pane = $('pane'), board = $('board'), w = Math.max(1080, 142 + (S.only ? 1 : S.plan.scenes.length) * 325, pane.clientWidth);
  board.style.width = w + 'px'; board.style.minHeight = pane.clientHeight + 'px'; board.style.transform = `scale(${S.zoom})`;
  $('size').style.width = w * S.zoom + 'px'; $('size').style.height = board.offsetHeight * S.zoom + 'px';
  $('compact').ariaPressed = String(FOLDS.every((k) => S.folded.has(k)));
  $('zpc').textContent = Math.round(S.zoom * 100) + '%';
}
/** Zoom keeping the point under the pointer still (the middle of the board when there is no pointer). */
export function zoomTo(S, z, cx, cy) {
  const pane = $('pane'), r = pane.getBoundingClientRect(), b = $('board').getBoundingClientRect();
  cx ??= r.left + r.width / 2; cy ??= r.top + r.height / 2;
  const x = (cx - b.left) / S.zoom, y = (cy - b.top) / S.zoom;
  S.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
  layout(S);
  const n = $('board').getBoundingClientRect();
  pane.scrollLeft += n.left + x * S.zoom - cx; pane.scrollTop += n.top + y * S.zoom - cy;
}
export function zoomFit(S) {
  const pane = $('pane'), board = $('board');
  board.style.minHeight = 0;
  zoomTo(S, Math.min(1, pane.clientWidth / board.offsetWidth, pane.clientHeight / board.offsetHeight));
  pane.scrollTop = pane.scrollLeft = 0;
}
