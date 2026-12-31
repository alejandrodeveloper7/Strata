// The plan: data model, rules and edits. Pure: no DOM, no Tauri. Edits change the plan in place; app.js keeps
// snapshots for undo (D-003).
export const VERSION = 1;
export const FILE_EXT = '.strata.json';
export const KINDS = { plain: 'Plain C#', mono: 'Mono', obj: 'Object' };
export const LINKS = { uses: 'uses', creates: 'creates', event: 'notifies' };
export const STATUS = { planned: 'Planned', doing: 'In progress', done: 'Done' };
export const LAYERS = {
  app: { name: 'Whole app', what: 'Lives until the game closes' },
  logic: { name: 'Scene logic', what: 'Plain classes, and UI shared by scenes' },
  scene: { name: 'Scene', what: 'MonoBehaviours and gameplay objects' },
};

export const uid = () => 'n' + Math.random().toString(36).slice(2, 9);
export const newBox = (o = {}) => ({ id: uid(), name: 'NewScript', k: 'plain', layer: 'app', scenes: [], row: '', what: '', iface: '', impls: '', so: [], state: [], comps: [], status: 'planned', entry: false, runtime: false, ui: false, ...o });
export const emptyPlan = (name = 'New plan', scene = 'Scene') => ({ version: VERSION, name, scenes: [1, 2].map((n) => ({ id: uid(), name: `${scene} ${n}` })), rows: [], data: [], boxes: [], links: [] });

// ---------- reading ----------
const byId = (list, id) => list.find((x) => x.id === id);
export const boxOf = (p, id) => byId(p.boxes, id);
export const dataOf = (p, id) => byId(p.data, id);
const LISTS = { box: 'boxes', so: 'data', link: 'links', scene: 'scenes', row: 'rows' };
/** The thing a selection { k, id } points to. */
export const itemOf = (p, sel) => (sel ? byId(p[LISTS[sel.k]], sel.id) : undefined);
export const sceneNames = (p, ids) => ids.map((i) => byId(p.scenes, i)?.name ?? '').join(' + ');
export const endName = (p, id, comp) => {
  const b = boxOf(p, id), c = comp && b?.comps.find((x) => x.id === comp);
  return (b?.name ?? '') + (c ? ' / ' + c.name : '');
};
/** Is this box in the additive UI area of the scene layer? */
export const inUi = (b) => b.layer === 'scene' && !!b.ui;
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
/** Rows the user made in one block (layer + set of scenes + UI area). */
export const rowsOf = (p, layer, scenes, ui) => p.rows.filter((r) => r.layer === layer && !!r.ui === !!ui && sameSet(r.sc, scenes));
/** Row of a box, or null when its block has no rows. A box without a valid row belongs to the first one. */
export const rowOf = (p, b) => { const rs = rowsOf(p, b.layer, b.scenes, inUi(b)); return byId(rs, b.row) ?? rs[0] ?? null; };

/** Texts of the warnings. The interface passes its own, in the language of the user. */
const WARNINGS = {
  outlives: (a, b, scenes) => `${a} lives for the whole app, but ${b} disappears with ${scenes}.`,
  never: (a, b) => `${a} and ${b} are never in the same scene.`,
  also: (a, b, scenes) => `${a} also lives in ${scenes}, where ${b} does not exist.`,
};
/** Why a link is wrong, or ''. What a box uses must be alive wherever the box is alive. Events and creation are fine. */
export function problemOf(p, l, says = WARNINGS) {
  if (l.t !== 'uses') return '';
  const a = boxOf(p, l.from), b = boxOf(p, l.to);
  if (!a || !b || b.layer === 'app') return '';
  if (a.layer === 'app') return says.outlives(a.name, b.name, sceneNames(p, b.scenes));
  const miss = a.scenes.filter((s) => !b.scenes.includes(s));
  if (!miss.length) return '';
  return miss.length === a.scenes.length ? says.never(a.name, b.name) : says.also(a.name, b.name, sceneNames(p, miss));
}
export const problems = (p, says) => p.links.map((link) => ({ link, text: problemOf(p, link, says) })).filter((x) => x.text);

/** Start-up step of each box: entry points are 1, what they create 2, and so on. */
export function creationSteps(p) {
  const steps = {}, queue = p.boxes.filter((b) => b.entry).sort((a, b) => (b.layer === 'app') - (a.layer === 'app')).map((b) => [b.id, 1]);
  while (queue.length) {
    const [id, n] = queue.shift();
    if (steps[id]) continue;
    steps[id] = n;
    p.links.filter((l) => l.t === 'creates' && l.from === id).forEach((l) => queue.push([l.to, n + 1]));
  }
  return steps;
}

/** Lines of boxes inside a row: entry points, plain classes, MonoBehaviours, objects. A creator goes above what it creates. */
export function tiersOf(p, boxes) {
  const rank = { plain: 0, mono: 1000, obj: 2000 }, at = new Map(), out = new Map();
  boxes.forEach((b) => at.set(b.id, b.entry ? -1 : rank[b.k]));
  const made = p.links.filter((l) => l.t === 'creates' && l.from !== l.to && at.has(l.from) && at.has(l.to));
  for (let i = 0; i < boxes.length; i++) { // bounded, so a circle of creators cannot loop forever
    made.forEach((l) => { if (at.get(l.to) <= at.get(l.from)) at.set(l.to, at.get(l.from) + 1); });
  }
  boxes.forEach((b) => out.set(at.get(b.id), [...(out.get(at.get(b.id)) ?? []), b]));
  return [...out.keys()].sort((a, b) => a - b).map((k) => out.get(k));
}

/**
 * Blocks of one area. Every set of scenes in use is a block; blocks with several scenes are packed in lanes without
 * overlapping, and the last lane has one block per scene.
 * With `only`, the id of a scene: the blocks of that scene, one per lane and one column wide.
 * → [[{ scenes, boxes, from, to, runs: [{ from, to, on }] }]]
 */
export function lanesOf(p, layer, ui, only = '') {
  const ids = p.scenes.map((s) => s.id), sets = new Map(ids.map((i) => [i, []]));
  const at = (list) => { const k = ids.filter((i) => list.includes(i)).join(); if (!sets.has(k)) sets.set(k, []); return sets.get(k); };
  p.boxes.filter((b) => b.layer === layer && inUi(b) === !!ui).forEach((b) => at(b.scenes).push(b));
  p.rows.filter((r) => r.layer === layer && !!r.ui === !!ui).forEach((r) => at(r.sc));
  const blocks = [...sets].map(([k, boxes]) => {
    const scenes = k.split(','), cols = scenes.map((s) => ids.indexOf(s)), from = cols[0], to = cols.at(-1), runs = [];
    for (let i = from; i <= to; i++) {
      const on = cols.includes(i), last = runs.at(-1);
      if (last?.on === on) last.to = i; else runs.push({ from: i, to: i, on });
    }
    return { scenes, boxes, from, to, runs };
  });
  if (only) return blocks.filter((b) => b.scenes.includes(only)).sort((a, b) => b.scenes.length - a.scenes.length).map((b) => [{ ...b, from: 0, to: 0, runs: [{ from: 0, to: 0, on: true }] }]);
  const lanes = [];
  blocks.filter((b) => b.scenes.length > 1).sort((a, b) => b.scenes.length - a.scenes.length).forEach((b) => {
    const lane = lanes.find((l) => l.every((x) => x.to < b.from || x.from > b.to));
    if (lane) lane.push(b); else lanes.push([b]);
  });
  return [...lanes, blocks.filter((b) => b.scenes.length === 1)];
}

/** Data assets read by a box: [{ so, comp }], comp is the component id or ''. */
export const readsOf = (b) => [...b.so.map((so) => ({ so, comp: '' })), ...b.comps.flatMap((c) => c.so.map((so) => ({ so, comp: c.id })))];

// ---------- edits ----------
export function setLayer(p, b, layer) {
  b.layer = layer;
  if (layer === 'app') b.scenes = []; else if (!b.scenes.length) b.scenes = [p.scenes[0].id];
}
/** Add or remove a scene of a box. → false when it is its only scene. */
export function toggleScene(p, b, id) {
  const next = b.scenes.includes(id) ? b.scenes.filter((s) => s !== id) : p.scenes.map((s) => s.id).filter((s) => s === id || b.scenes.includes(s));
  if (!next.length) return false;
  b.scenes = next;
  return true;
}
/** Move a box to a block and row, before another box when given. */
export function moveBox(p, id, { layer, scenes, ui, row = '' }, before = '') {
  const b = boxOf(p, id);
  Object.assign(b, { layer, scenes: [...scenes], row });
  if (layer === 'scene') b.ui = !!ui;
  p.boxes = p.boxes.filter((x) => x !== b);
  const i = p.boxes.findIndex((x) => x.id === before);
  p.boxes.splice(i < 0 ? p.boxes.length : i, 0, b);
}
/** New row in a block. The first time, the boxes already there go to a "General" row. → the new row */
export function addRow(p, layer, scenes, ui, name = 'New row', first = 'General') {
  const base = { layer, sc: [...scenes], ui: !!ui }, row = { ...base, id: uid(), name };
  if (!rowsOf(p, layer, scenes, ui).length) {
    const general = { ...base, id: uid(), name: first };
    p.boxes.filter((b) => b.layer === layer && inUi(b) === !!ui && sameSet(b.scenes, scenes)).forEach((b) => { b.row = general.id; });
    p.rows.push(general);
  }
  p.rows.push(row);
  return row;
}
const swap = (list, a, b) => { const i = list.indexOf(a), j = list.indexOf(b); if (i >= 0 && j >= 0) [list[i], list[j]] = [b, a]; };
export const moveScene = (p, s, by) => {
  swap(p.scenes, s, p.scenes[p.scenes.indexOf(s) + by]);
  const ids = p.scenes.map((x) => x.id);
  p.boxes.forEach((b) => { b.scenes = ids.filter((i) => b.scenes.includes(i)); });
};
export const moveRow = (p, r, by) => { const rs = rowsOf(p, r.layer, r.sc, r.ui); swap(p.rows, r, rs[rs.indexOf(r) + by]); };
/** → the new link, or null when it already exists or points to itself */
export function connect(p, t, from, to, fc = '', tc = '') {
  if (from === to || p.links.some((l) => l.t === t && l.from === from && l.fc === fc && l.to === to && l.tc === tc)) return null;
  const link = { id: uid(), t, from, fc, to, tc, why: '' };
  p.links.push(link);
  return link;
}
export const flip = (l) => Object.assign(l, { from: l.to, fc: l.tc, to: l.from, tc: l.fc });
export function removeComp(p, b, id) {
  b.comps = b.comps.filter((c) => c.id !== id);
  p.links.forEach((l) => { if (l.from === b.id && l.fc === id) l.fc = ''; if (l.to === b.id && l.tc === id) l.tc = ''; });
}
/** Delete what a selection { k, id } points to, and everything that only made sense with it. */
export function removeItem(p, { k, id }) {
  p[LISTS[k]] = p[LISTS[k]].filter((x) => x.id !== id);
  const no = (list) => list.filter((x) => x !== id);
  if (k === 'so') p.boxes.forEach((b) => { b.so = no(b.so); b.comps.forEach((c) => { c.so = no(c.so); }); });
  if (k === 'scene') {
    p.boxes.forEach((b) => { b.scenes = no(b.scenes); });
    p.boxes = p.boxes.filter((b) => b.layer === 'app' || b.scenes.length);
    p.rows.forEach((r) => { r.sc = no(r.sc); });
    p.rows = p.rows.filter((r) => r.layer === 'app' || r.sc.length);
  }
  p.links = p.links.filter((l) => boxOf(p, l.from) && boxOf(p, l.to));
}

// ---------- file ----------
/** Error with a `key`, so the interface can say it in the language of the user. */
const fail = (key, text) => Object.assign(new Error(text), { key });
const str = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const arr = (v) => (Array.isArray(v) ? v.filter((x) => x != null) : []);
const oneOf = (v, set, def) => (Object.hasOwn(set, v) ? v : def);

/**
 * Any object → a valid plan. The file may have been edited by hand or by an agent, so missing fields get defaults and
 * references may use names as well as ids. → { plan, dropped } with what could not be understood.
 */
export function normalize(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.boxes) || !Array.isArray(raw.scenes)) throw fail('notPlan', 'This is not a Strata plan.');
  if (raw.version > VERSION) throw fail('newerPlan', 'This plan was made with a newer version of Strata.');
  const dropped = [];
  const list = (v) => { // items with a unique id
    const seen = new Set();
    return arr(v).filter((x) => typeof x === 'object').map((x) => { let id = str(x.id).replace(/,/g, '_') || uid(); if (seen.has(id)) { dropped.push(`id "${id}"`); id = uid(); } seen.add(id); return { ...x, id, name: str(x.name) || str(x.id) || 'Unnamed' }; });
  };
  const ref = (items, v) => (byId(items, v) ?? items.find((x) => x.name === v))?.id;
  const refs = (items, v, where) => [...new Set(arr(v).map((x) => { const id = ref(items, x); if (!id) dropped.push(`"${str(x)}" (${where})`); return id; }).filter(Boolean))];
  const scenes = list(raw.scenes).map(({ id, name }) => ({ id, name }));
  if (!scenes.length) scenes.push({ id: uid(), name: 'Scene 1' });
  const inOrder = (ids) => scenes.map((s) => s.id).filter((i) => ids.includes(i));
  const data = list(raw.data).map((d) => ({ id: d.id, name: d.name, what: str(d.what), mut: !!d.mut }));
  const rows = list(raw.rows).map((r) => {
    const layer = oneOf(r.layer, LAYERS, 'logic');
    return { id: r.id, name: r.name, layer, sc: layer === 'app' ? [] : inOrder(refs(scenes, r.sc, r.name)), ui: layer === 'scene' && !!r.ui };
  }).filter((r) => r.layer === 'app' || r.sc.length);
  const boxes = list(raw.boxes).map((b) => {
    const layer = oneOf(b.layer, LAYERS, 'app'), ids = layer === 'app' ? [] : inOrder(refs(scenes, b.scenes, b.name));
    return newBox({
      id: b.id, name: b.name, k: oneOf(b.k, KINDS, 'plain'), layer, scenes: layer !== 'app' && !ids.length ? [scenes[0].id] : ids,
      row: ref(rows, b.row) ?? '', what: str(b.what), iface: str(b.iface), impls: str(b.impls), so: refs(data, b.so, b.name),
      state: arr(b.state).map((s) => (typeof s === 'object' ? { n: str(s.n), s: !!s.s } : { n: str(s), s: false })),
      comps: list(b.comps).map((c) => ({ id: c.id, name: c.name, k: c.k === 'unity' ? 'unity' : 'mono', so: refs(data, c.so, b.name) })),
      status: oneOf(b.status, STATUS, 'planned'), entry: !!b.entry, runtime: !!b.runtime, ui: !!b.ui,
    });
  });
  const links = list(raw.links).flatMap((l) => {
    const from = ref(boxes, l.from), to = ref(boxes, l.to);
    if (!from || !to || !Object.hasOwn(LINKS, l.t)) { dropped.push(`${str(l.from)} > ${str(l.to)}`); return []; }
    const comp = (id, c) => ref(byId(boxes, id).comps, c) ?? '';
    return [{ id: l.id, t: l.t, from, fc: comp(from, l.fc), to, tc: comp(to, l.tc), why: str(l.why) }];
  });
  return { plan: { version: VERSION, name: str(raw.name) || 'Untitled', scenes, rows, data, boxes, links }, dropped };
}

export const loadText = (text) => {
  let raw;
  try { raw = JSON.parse(text.replace(/^\ufeff/, '')); } catch { throw fail('notJson', 'The file is not valid JSON.'); }
  return normalize(raw);
};
/** One item per line and no empty fields, so Git diffs show exactly what changed. */
export function saveText(p) {
  const keep = (v) => !(v === '' || v === false || (Array.isArray(v) && !v.length));
  const line = (o) => JSON.stringify(Object.fromEntries(Object.entries(o).filter(([, v]) => keep(v)).map(([k, v]) => [k, k === 'comps' ? v.map((c) => Object.fromEntries(Object.entries(c).filter(([, x]) => keep(x)))) : v])));
  const block = (k) => `  "${k}": [${p[k].map((o) => '\n    ' + line(o)).join(',')}${p[k].length ? '\n  ' : ''}]`;
  return `{\n  "version": ${VERSION},\n  "name": ${JSON.stringify(p.name)},\n${['scenes', 'rows', 'data', 'boxes', 'links'].map(block).join(',\n')}\n}\n`;
}
