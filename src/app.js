// State, commands and event wiring. The rules live in plan.js, the drawing in ui/.
import { $, h, toast } from './ui/dom.js';
import { modal, confirm, prompt, modalOpen } from './ui/modal.js';
import { FOLDS, MODES, drawLines, drawWire, isSel, layout, modeOf, renderBoard, zoomFit, zoomTo } from './ui/board.js';
import { panelHTML } from './ui/panel.js';
import { boardImage } from './ui/image.js';
import * as P from './plan.js';
import { samplePlan } from './sample.js';
import { MARK, agentText, briefText } from './brief.js';
import * as io from './io.js';
import { base, onBaseChange, t } from './setup.js';

const S = {
  plan: P.emptyPlan(), path: null, dirty: false, diskText: null, saving: null, saveTimer: 0,
  mode: 'structure', zoom: 1, sel: null, hover: null, panel: false, query: '',
  undo: [], redo: [], lastKey: '',
  only: '', folded: new Set(), // how the board is seen, not part of the plan: scene shown alone, and parts that show only names
};

// ---------- drawing ----------
function render() {
  if (S.only && (S.plan.scenes.length < 2 || !S.plan.scenes.some((s) => s.id === S.only))) S.only = '';
  renderBoard(S);
  $('modes').innerHTML = Object.keys(MODES).map((k, i) => `<button data-mode="${k}" title="${t('key', i + 1)}" aria-pressed="${k === S.mode}">${t('mode.' + k)}</button>`).join('');
  const n = P.problems(S.plan).length;
  $('warn').textContent = t('warnings', n);
  $('warn').className = n ? 'on' : '';
  renderBar();
}
function renderBar() {
  $('undo').disabled = !S.undo.length; $('redo').disabled = !S.redo.length;
  $('name').textContent = S.plan.name;
  $('save').className = S.dirty ? 'dirty' : '';
  io.setTitle(`${S.dirty ? '• ' : ''}${S.plan.name} - Strata`);
}
function renderPanel() {
  $('panel').classList.toggle('shut', !S.panel);
  $('panel').innerHTML = panelHTML(S);
}
function select(k, id) {
  S.sel = k ? { k, id } : null; S.panel = !!k; S.lastKey = '';
  render(); renderPanel();
}
function setMode(mode) {
  S.mode = mode;
  if (S.sel?.k === 'link' || (S.sel?.k === 'so' && mode !== 'data')) { S.sel = null; S.panel = false; }
  render(); renderPanel();
}

// ---------- one scene, and parts that show only names ----------
function showOnly(id) {
  S.only = id;
  render(); renderPanel();
  $('pane').scrollLeft = 0;
}
const foldedPlans = () => { try { return JSON.parse(localStorage.getItem('strata.folded')) ?? {}; } catch { return {}; } };
/** What is folded is remembered on this PC for each plan file. */
function keepFolded() {
  if (!S.path) return;
  const { [S.path]: _, ...rest } = foldedPlans();
  localStorage.setItem('strata.folded', JSON.stringify(Object.fromEntries([[S.path, [...S.folded]], ...Object.entries(rest)].slice(0, 20))));
}
function fold(keys, on) {
  keys.forEach((k) => (on ? S.folded.add(k) : S.folded.delete(k)));
  render(); keepFolded();
}
/** Everything as names, or everything open again. */
function compact() {
  const on = !FOLDS.every((k) => S.folded.has(k));
  if (!on) S.folded.clear();
  fold(FOLDS, on);
}

// ---------- edits and undo ----------
/** Every change to the plan goes through here. Edits in a row with the same `key` (typing) are one undo step. */
function edit(fn, key = '') {
  if (!key || key !== S.lastKey) {
    S.undo.push(JSON.stringify(S.plan));
    if (S.undo.length > 200) S.undo.shift();
  }
  S.lastKey = key; S.redo = [];
  fn(S.plan);
  touch(); render();
  if (!key) renderPanel();
}
function step(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(S.plan));
  S.plan = JSON.parse(from.pop()); S.lastKey = '';
  if (!P.itemOf(S.plan, S.sel)) S.sel = null;
  touch(); render(); renderPanel();
}
const undo = () => step(S.undo, S.redo), redo = () => step(S.redo, S.undo);

/** Add something, select it and leave its name ready to type. `make` → the new item. */
function create(k, make) {
  edit((p) => { S.sel = { k, id: make(p).id }; S.panel = true; });
  $('f-name').focus(); $('f-name').select();
}
const push = (list, item) => { list.push(item); return item; };
function remove() {
  if (S.sel.k === 'scene' && S.plan.scenes.length < 2) return;
  const sel = S.sel;
  edit((p) => { P.removeItem(p, sel); S.sel = null; S.panel = false; });
  toast(t('deleted'));
}
function connect(from, to, type, fc = '', tc = '') {
  if (from === to) return;
  if (S.plan.links.some((l) => l.t === type && l.from === from && l.fc === fc && l.to === to && l.tc === tc)) { toast(t('already')); return; }
  edit((p) => { S.sel = { k: 'link', id: P.connect(p, type, from, to, fc, tc).id }; S.panel = true; S.mode = modeOf(type); });
}
const placeOf = (d) => ({ layer: d.layer, scenes: d.sc ? d.sc.split(',') : [], ui: !!d.ui, row: d.row ?? '' });

/** Buttons "data-set" of the panel: field and value for the selected item. */
function setField(item, name, v) {
  if (name === 'scene') {
    if (item.scenes.length === 1 && item.scenes[0] === v) { toast(t('oneScene')); return; }
    edit((p) => P.toggleScene(p, item, v));
  } else {
    edit((p) => {
      if (name === 'flag') item[v] = !item[v];
      else if (name === 'layer') P.setLayer(p, item, v);
      else item[name] = v;
      if (name === 't') S.mode = modeOf(v);
    });
  }
}

// ---------- clicks: each button says what it does with a data attribute ----------
const item = () => P.itemOf(S.plan, S.sel);
const linkById = (id) => S.plan.links.find((l) => l.id === id);
const addNamed = (id, fn) => { const v = $(id).value.trim(); if (v) edit(() => fn(v)); $(id).focus(); };
const ACTIONS = {
  mode: (v) => setMode(v),
  cycle: (v) => edit((p) => { const b = P.boxOf(p, v), all = Object.keys(P.STATUS); b.status = all[(all.indexOf(b.status) + 1) % all.length]; }),
  so: (v) => select('so', v),
  box: (v) => (isSel(S, 'box', v) ? select() : select('box', v)),
  ghost: (v) => select('box', v), gob: (v) => select('box', v),
  only: (v) => showOnly(v), fold: (v) => fold([v], !S.folded.has(v)), compact: () => compact(),
  link: (v) => select('link', v), scene: (v) => select('scene', v),
  rowsel: (v) => (isSel(S, 'row', v) ? select() : select('row', v)),
  go: (v) => { S.mode = modeOf(linkById(v).t); select('link', v); },
  fix: (v) => { edit(() => { Object.assign(P.flip(linkById(v)), { t: 'event' }); S.sel = { k: 'link', id: v }; S.panel = true; S.mode = 'events'; }); },
  add: (_, d) => { const { layer, scenes, ui, row } = placeOf(d); create('box', (p) => push(p.boxes, P.newBox({ k: layer === 'scene' ? 'mono' : 'plain', layer, scenes, ui, row }))); },
  newrow: (_, d) => { const { layer, scenes, ui } = placeOf(d); create('row', (p) => P.addRow(p, layer, scenes, ui, t('newRow'), t('general'))); },
  newso: () => create('so', (p) => push(p.data, { id: P.uid(), name: 'NewConfig', what: '', mut: false })),
  newscene: () => create('scene', (p) => { S.only = ''; return push(p.scenes, { id: P.uid(), name: t('newScene') }); }),
  close: () => select(),
  del: () => remove(),
  flip: () => edit(() => P.flip(item())),
  move: (v) => edit((p) => (S.sel.k === 'row' ? P.moveRow : P.moveScene)(p, item(), +v)),
  set: (field, d) => setField(item(), field, d.v),
  addc: (v) => addNamed('f-comp', (name) => item().comps.push({ id: P.uid(), name, k: v, so: [] })),
  adds: () => addNamed('f-state', (n) => item().state.push({ n, s: false })),
  delc: (v) => edit((p) => P.removeComp(p, item(), v)),
  unso: (v, d) => edit(() => { const x = d.c ? item().comps.find((c) => c.id === d.c) : item(); x.so = x.so.filter((s) => s !== v); }),
  saved: (v) => edit(() => { const s = item().state[v]; s.s = !s.s; }),
  dels: (v) => edit(() => item().state.splice(v, 1)),
  z: (v) => { if (v === 'fit') zoomFit(S); else zoomTo(S, v === 'one' ? 1 : S.zoom * (v === 'in' ? 1.2 : 1 / 1.2)); },
  start: (v) => ({ new: newPlan, open: openDialog, sample: () => startPlan(samplePlan()) })[v](),
};
const CLICKABLE = Object.keys(ACTIONS).map((k) => `[data-${k}]`).join();
let skipClick = false; // the click that follows a drag
document.addEventListener('click', (e) => {
  if (skipClick) { skipClick = false; return; }
  const el = e.target.closest(CLICKABLE);
  if (!el) { if (S.sel && e.target.closest('#pane')) select(); return; }
  const key = Object.keys(ACTIONS).find((k) => k in el.dataset); // the order of ACTIONS decides when there are several
  ACTIONS[key](el.dataset[key], el.dataset);
});
$('undo').onclick = undo; $('redo').onclick = redo;
$('warn').onclick = () => { S.sel = null; S.panel = true; render(); renderPanel(); };
$('name').onclick = async () => {
  const name = await prompt(t('renameTitle'), { label: t('name'), value: S.plan.name, ok: t('rename'), check: (v) => (v.trim() ? '' : t('writeName')) });
  if (name) edit((p) => { p.name = name.trim(); });
};
$('find').addEventListener('input', () => { S.query = $('find').value; render(); document.querySelector('.box.hit')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });

$('panel').addEventListener('input', (e) => {
  const key = e.target.dataset.key;
  if (key) edit(() => { item()[key] = e.target.value; }, key + S.sel.id);
});
$('panel').addEventListener('change', (e) => {
  const { id, value } = e.target;
  if (!value) return;
  if (id === 'f-to') connect(S.sel.id, value, $('f-lt').value);
  else if (id === 'f-so' || id.startsWith('cs-')) {
    edit((p) => {
      const reader = id === 'f-so' ? item() : item().comps.find((c) => c.id === id.slice(3));
      if (value !== '+') { reader.so.push(value); return; }
      const d = push(p.data, { id: P.uid(), name: 'NewConfig', what: '', mut: false });
      reader.so.push(d.id); S.sel = { k: 'so', id: d.id }; S.mode = 'data';
    });
    if (value === '+') { $('f-name').focus(); $('f-name').select(); }
  }
});
$('panel').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'f-comp') $('panel').querySelector('[data-addc=mono]').click();
  else if (e.target.id === 'f-state') $('panel').querySelector('[data-adds]').click();
  else if (e.target.dataset.key) e.target.blur();
});

// ---------- keyboard ----------
document.addEventListener('keydown', (e) => {
  if (modalOpen()) return;
  const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
  const file = { s: () => save({ as: e.shiftKey }), o: openDialog, n: newPlan }[k];
  if (ctrl && file) { e.preventDefault(); file(); return; }
  if (!$('start').hidden) return;
  if (ctrl && k === 'f') { e.preventDefault(); $('find').focus(); return; }
  if (typing) return;
  if (ctrl) {
    if (k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    if (k === 'y') { e.preventDefault(); redo(); }
  } else if (k === 'escape') { if (S.sel) select(); else if (S.only) showOnly(''); }
  else if (k === 'delete') { if (S.sel) remove(); }
  else if (k === 'enter' && e.target.dataset.box) select('box', e.target.dataset.box);
  else if (k === 'enter' && e.target.dataset.card) select('so', e.target.dataset.card);
  else if (k === '+' || k === '=') zoomTo(S, S.zoom * 1.2);
  else if (k === '-') zoomTo(S, S.zoom / 1.2);
  else if (k === '0') zoomTo(S, 1);
  else if (k === 'c') compact();
  else if (Object.keys(MODES)[k - 1]) setMode(Object.keys(MODES)[k - 1]);
});

// ---------- pointer: hover, drag a box, connect, move around ----------
let drag = null, pan = null;
/** What is under the pointer, ignoring the lines, which are drawn over the rows. */
const under = (e) => document.elementsFromPoint(e.clientX, e.clientY).find((x) => !x.closest('svg'));
const endDrag = () => { skipClick = true; setTimeout(() => { skipClick = false; }, 0); };
function hover(sel) {
  if (drag || S.hover?.id === sel?.id) return;
  S.hover = sel;
  drawLines(S);
}
$('board').addEventListener('pointerover', (e) => {
  const box = e.target.closest('[data-box]'), card = e.target.closest('[data-card]');
  hover(box ? { k: 'box', id: box.dataset.box } : card ? { k: 'so', id: card.dataset.card } : null);
});
$('board').addEventListener('pointerleave', () => hover(null));
$('pane').addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' || e.button > 1) return;
  skipClick = false;
  const el = e.button ? null : e.target.closest('[data-box]');
  if (el) {
    if (e.target.closest('[data-so],[data-cycle]')) return;
    const comp = e.target.closest('[data-comp]')?.dataset.comp ?? '';
    drag = { el, id: el.dataset.box, comp, wire: !!comp || 'port' in e.target.dataset, x: e.clientX, y: e.clientY, at: e.clientY };
    return;
  }
  const pane = $('pane'), r = pane.getBoundingClientRect(), onScrollbar = e.clientX > r.left + pane.clientWidth || e.clientY > r.top + pane.clientHeight;
  if (onScrollbar || (!e.button && e.target.closest(CLICKABLE))) return;
  e.preventDefault();
  document.activeElement?.blur?.();
  pan = { x: e.clientX, y: e.clientY, left: pane.scrollLeft, top: pane.scrollTop };
});
addEventListener('pointermove', (e) => {
  if (pan) {
    const x = e.clientX - pan.x, y = e.clientY - pan.y, pane = $('pane');
    if (!pan.on && Math.hypot(x, y) < 5) return;
    pan.on = true; pane.classList.add('pan');
    pane.scrollLeft = pan.left - x; pane.scrollTop = pan.top - y;
  }
  if (!drag) return;
  drag.at = e.clientY;
  if (!drag.on) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    drag.on = true;
    if (!drag.wire) {
      drag.ghost = drag.el.cloneNode(true);
      drag.ghost.id = 'drag';
      drag.ghost.style.cssText = `width:${drag.el.offsetWidth}px;transform:scale(${S.zoom});transform-origin:40px 14px`;
      document.body.append(drag.ghost);
    }
  }
  if (drag.wire) { drawWire(S, drag.x, drag.y, e.clientX, e.clientY); return; }
  drag.ghost.style.left = e.clientX - 40 + 'px'; drag.ghost.style.top = e.clientY - 14 + 'px';
  document.querySelector('.over')?.classList.remove('over');
  under(e)?.closest('[data-zone]')?.classList.add('over');
});
setInterval(() => { // scroll while dragging a box near the top or bottom edge
  if (!drag?.ghost) return;
  const r = $('pane').getBoundingClientRect();
  $('pane').scrollTop += drag.at < r.top + 50 ? -14 : drag.at > r.bottom - 50 ? 14 : 0;
}, 16);
function release(e) {
  if (pan?.on) endDrag();
  pan = null; $('pane').classList.remove('pan');
  const d = drag;
  drag = null;
  if (!d?.on) return;
  d.ghost?.remove();
  document.querySelector('.over')?.classList.remove('over');
  endDrag();
  const el = e.type === 'pointerup' ? under(e) : null, target = el?.closest('[data-box]')?.dataset.box ?? '';
  if (d.wire) {
    if (target && target !== d.id) connect(d.id, target, MODES[S.mode].link ?? 'uses', d.comp, el.closest('[data-comp]')?.dataset.comp);
    else drawLines(S);
    return;
  }
  const zone = el?.closest('[data-zone]');
  if (zone && target !== d.id) edit((p) => { P.moveBox(p, d.id, placeOf(zone.dataset), target); S.sel = { k: 'box', id: d.id }; S.panel = true; });
}
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
$('pane').addEventListener('wheel', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  zoomTo(S, S.zoom * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.003), e.clientX, e.clientY);
}, { passive: false });
const resized = new ResizeObserver(() => { layout(S); drawLines(S); });
resized.observe($('board')); resized.observe($('pane'));

// ---------- files ----------
const filter = () => [{ name: t('planFile'), extensions: ['json'] }];
/** Text of an error for the user. Those of plan.js have a key. */
const why = (e) => (e?.key ? t(e.key) : e?.message ?? String(e));
const recoveryPath = async () => io.join(await io.dataDir(), 'recovery' + P.FILE_EXT);
const dropRecovery = async () => { if (io.IS_TAURI) await recoveryPath().then(io.removeFile).catch(() => {}); };
const readText = async (src) => new TextDecoder().decode(await io.readBytes(src));
/** Git may change the line ends of the file on Windows; that is not a change of the plan. */
const sameText = (a, b) => a.replace(/\r\n/g, '\n') === b.replace(/\r\n/g, '\n');

function startPlan(plan, { path = null, diskText = null, dirty = false } = {}) {
  clearTimeout(S.saveTimer);
  Object.assign(S, { plan, path, diskText, dirty, sel: null, hover: null, panel: false, query: '', undo: [], redo: [], lastKey: '', only: '', folded: new Set(path ? foldedPlans()[path] : []) });
  $('find').value = ''; $('start').hidden = true;
  render(); renderPanel();
  $('pane').scrollTop = $('pane').scrollLeft = 0;
}
/** Something changed: autosave to the file, or to a recovery copy while there is none. */
function touch() {
  S.dirty = true;
  clearTimeout(S.saveTimer);
  S.saveTimer = setTimeout(saveNow, S.path ? 1000 : 2000);
}

/** The Markdown version next to the plan. A file with that name that Strata did not write is left alone. */
async function writeBrief(plan, path) {
  const base = path.slice(0, -P.FILE_EXT.length), text = briefText(plan, io.fileName(path));
  let old = '';
  let to = base + '.md';
  if (await io.exists(to)) old = await readText(to);
  if (old && !old.startsWith(MARK)) { to = base + '.strata.md'; old = await io.exists(to) ? await readText(to) : ''; }
  if (!sameText(old, text)) await io.writeText(to, text);
}
/** The file changed outside Strata, for example by a coding agent. Without own changes, just take it. → false = stop saving */
async function takeDiskChanges() {
  if (!S.path || !await io.exists(S.path)) return true;
  const text = await readText(S.path);
  if (S.diskText !== null && sameText(text, S.diskText)) return true;
  if (S.dirty) {
    const v = await modal({ title: t('changedTitle'), body: h('p', t('changedText')), buttons: [{ label: t('keepMine'), value: 'mine' }, { label: t('useFile'), value: 'file', primary: true }] });
    if (!v) return false;
    if (v === 'mine') { S.diskText = text; return true; }
  }
  let loaded;
  try { loaded = P.loadText(text); } catch (e) { toast(t('changedBad', why(e)), true); return false; }
  S.undo.push(JSON.stringify(S.plan));
  Object.assign(S, { plan: loaded.plan, diskText: text, dirty: false, redo: [], lastKey: '' });
  if (!P.itemOf(S.plan, S.sel)) S.sel = null;
  render(); renderPanel();
  await writeBrief(S.plan, S.path).catch(() => {});
  toast(loaded.dropped.length ? t('updatedDropped', loaded.dropped.slice(0, 3).join(', ')) : t('updated'), !!loaded.dropped.length);
  return true;
}
/** Write pending changes now. One write at a time. → false when it failed. */
async function saveNow() {
  clearTimeout(S.saveTimer);
  while (S.saving) await S.saving;
  if (!S.dirty || !io.IS_TAURI) return true;
  S.saving = (async () => {
    try {
      if (!await takeDiskChanges()) return false;
      if (!S.dirty) return true;
      const text = P.saveText(S.plan), { path, plan } = S;
      if (!path) { await io.writeText(await recoveryPath(), text); return true; }
      await io.writeText(path, text);
      S.diskText = text;
      if (P.saveText(S.plan) === text) S.dirty = false;
      await writeBrief(plan, path);
      return true;
    } catch (e) { toast(t('saveFailed', why(e)), true); return false; }
  })();
  const ok = await S.saving;
  S.saving = null;
  renderBar();
  return ok;
}
async function save({ as = false } = {}) {
  if (!$('start').hidden) return false;
  if (S.path && !as) { S.dirty = true; return saveNow(); }
  let path = await io.pickSave(S.path ?? 'architecture' + P.FILE_EXT, filter());
  if (!path) return false;
  if (!path.toLowerCase().endsWith(P.FILE_EXT)) {
    path = path.replace(/(\.strata)?(\.json)?$/i, '') + P.FILE_EXT;
    if (await io.exists(path) && !await confirm(t('replaceTitle'), t('replaceText', io.fileName(path)), t('replace'), true)) return false;
  }
  if (!io.IS_TAURI) { await io.writeText(path, P.saveText(S.plan)); S.dirty = false; renderBar(); return true; }
  clearTimeout(S.saveTimer);
  while (S.saving) await S.saving;
  const first = !S.path;
  // The dialog already asked about replacing, so what is on disk now is not a change to ask about.
  Object.assign(S, { path, dirty: true, diskText: await io.exists(path) ? await readText(path) : null });
  const ok = await saveNow();
  if (ok) { remember(path); keepFolded(); if (first) await dropRecovery(); toast(t('savedFirst')); }
  return ok;
}
/** Before replacing the plan. → false = stay */
async function leave() {
  if (!$('start').hidden || !S.dirty) return true;
  if (S.path) return (await saveNow()) || !!await confirm(t('notSavedTitle'), t('notSavedText'), t('discardChanges'), true);
  const v = await modal({ title: t('saveTitle'), body: h('p', t('saveText', S.plan.name)), buttons: [{ label: t('discard'), value: 'no', danger: true }, { label: t('save'), value: 'yes', primary: true }] });
  if (v === 'yes') return save();
  if (v === 'no') await dropRecovery();
  return v === 'no';
}
async function newPlan() { if (await leave()) startPlan(P.emptyPlan(t('newPlan'), t('scene'))); }
async function openDialog() { const [src] = await io.pickFiles(filter()); if (src) await openSource(src); }
async function openSource(src) {
  let text, loaded;
  try { text = await readText(src); loaded = P.loadText(text); } catch (e) { toast(t('openFailed', why(e)), true); return false; }
  if (!await leave()) return false;
  // Any .json can be opened, but only a .strata.json is saved in place.
  const path = typeof src === 'string' && src.toLowerCase().endsWith(P.FILE_EXT) ? src : null;
  startPlan(loaded.plan, { path, diskText: path && text, dirty: !path });
  if (path) { remember(path); await writeBrief(S.plan, path).catch((e) => toast(t('textFailed', why(e)), true)); }
  if (loaded.dropped.length) toast(t('dropped', loaded.dropped.slice(0, 3).join(', ')), true);
  return true;
}
const recent = () => { try { return JSON.parse(localStorage.getItem('strata.recent')) ?? []; } catch { return []; } };
const setRecent = (list) => localStorage.setItem('strata.recent', JSON.stringify(list.slice(0, 8)));
const remember = (path) => setRecent([path, ...recent().filter((p) => p !== path)]);
function showStart() {
  $('recent').replaceChildren(...recent().map((p) => h('button', { title: p, onclick: () => openSource(p) }, io.fileName(p), h('small', io.dirOf(p)))));
  $('start').hidden = false;
}
$('new').onclick = newPlan; $('open').onclick = openDialog; $('save').onclick = () => save();
$('agents').onclick = async () => {
  const file = S.path ? io.fileName(S.path) : 'architecture' + P.FILE_EXT, brief = file.slice(0, -P.FILE_EXT.length) + '.md';
  const v = await modal({
    title: t('agentsTitle'), wide: true,
    body: [h('p', t('agents1', brief)), h('p', t('agents2')), h('textarea', { value: agentText(file, brief), readOnly: true })],
    buttons: [{ label: t('copyPlan'), value: 'plan' }, { label: t('copyRules'), value: 'rules', primary: true }],
  });
  if (!v) return;
  try { await navigator.clipboard.writeText(v === 'plan' ? briefText(S.plan, file) : agentText(file, brief)); toast(t('copied')); } catch { toast(t('copyFailed'), true); }
};
$('image').onclick = async () => {
  if (!$('start').hidden) return;
  const scene = S.plan.scenes.find((s) => s.id === S.only)?.name;
  try {
    const { blob, canvas } = await boardImage(S.plan.name, [t('mode.' + S.mode), scene].filter(Boolean).join(' · '));
    canvas.className = 'preview';
    const v = await modal({ title: t('imageTitle'), wide: true, body: [h('p', t('imageText')), canvas], buttons: [{ label: t('imageCopy'), value: 'copy' }, { label: t('imageSave'), value: 'save', primary: true }] });
    if (v === 'copy') { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast(t('imageCopied')); }
    if (v !== 'save') return;
    const name = (S.path ? io.fileName(S.path).slice(0, -P.FILE_EXT.length) : 'architecture') + '.png';
    let path = await io.pickSave(S.path ? io.join(io.dirOf(S.path), name) : name, [{ name: t('imageFile'), extensions: ['png'] }]);
    if (!path) return;
    if (!/\.png$/i.test(path)) {
      path += '.png';
      if (await io.exists(path) && !await confirm(t('replaceTitle'), t('replaceText', io.fileName(path)), t('replace'), true)) return;
    }
    await io.writeBytes(path, blob);
    toast(t('imageSaved'));
  } catch (e) { toast(t('imageFailed', why(e)), true); }
};

// ---------- common base: settings and new versions ----------
function showUpdate() {
  const v = base.found();
  $('update').hidden = !v;
  if (v) $('update').textContent = t('base.foundShort', v);
}
function openUpdate() {
  const v = base.found();
  if (!v) return;
  modal({ title: t('base.found', v), body: base.updateBody(), cancel: t('base.later'), buttons: [{ label: t('base.skip'), value: 'skip' }, { label: t('base.download'), value: 'get', primary: true }] })
    .then((x) => { if (x === 'skip') { base.skip(v); showUpdate(); } if (x === 'get') base.download().catch(() => toast(t('base.openFailed'), true)); });
}
$('update').onclick = openUpdate;
$('settings').onclick = () => modal({ title: t('base.settings'), body: base.settingsBody({ onFound: showUpdate }), cancel: false, buttons: [{ label: t('close'), value: true, primary: true }] });
onBaseChange((name) => {
  if (name === 'lang') { base.localize(); render(); renderPanel(); }
  showUpdate();
});

document.addEventListener('paste', async (e) => { // a plan copied as JSON
  if (modalOpen() || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  let loaded;
  try { loaded = P.loadText(e.clipboardData.getData('text')); } catch { return; }
  if (await leave()) { startPlan(loaded.plan, { dirty: true }); touch(); toast(t('pasted')); }
});
io.onDrop({ hover: (on) => { $('drop').hidden = !on; }, drop: ([src]) => openSource(src) });
addEventListener('focus', () => {
  if (!io.IS_TAURI || !S.path || S.saving || modalOpen()) return;
  S.saving = takeDiskChanges().catch(() => false).finally(() => { S.saving = null; }); // same lock as saving
});
io.onClose(async () => (!S.path && $('start').hidden && S.dirty ? leave() : (await saveNow()) || !!await confirm(t('closeTitle'), t('closeText'), t('close'), true)));

/** After a crash, offer the recovery copy; otherwise continue with the last plan. */
async function boot() {
  base.localize(); showUpdate();
  base.check().then(showUpdate);
  render(); renderPanel(); showStart();
  if (!io.IS_TAURI) return;
  const path = await recoveryPath();
  if (await io.exists(path)) {
    try {
      const { plan } = P.loadText(await readText(path));
      const v = await modal({ title: t('continueTitle'), body: h('p', t('continueText', plan.name)), buttons: [{ label: t('discard'), value: 'no', danger: true }, { label: t('continue'), value: 'yes', primary: true }] });
      if (v === 'yes') { startPlan(plan, { dirty: true }); return; }
      if (v === 'no') await dropRecovery();
    } catch { await dropRecovery(); }
    return;
  }
  const [last] = recent();
  if (!last) return;
  if (await io.exists(last)) await openSource(last);
}
boot();
