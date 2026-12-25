// Right panel: details of the selection, or the current view and its warnings. Returns HTML; app.js handles the clicks.
import { esc } from './dom.js';
import * as P from '../plan.js';
import { LOLLIPOP, MODES } from './board.js';

const options = (list, value) => list.map(([v, text]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(text)}</option>`).join('');
/** Buttons that set `field` of the selection. `on(value)` says which are pressed. */
const seg = (field, list, on) => `<div class="seg">${list.map(([v, text]) => `<button data-set="${field}" data-v="${esc(v)}" aria-pressed="${!!on(v)}">${esc(text)}</button>`).join('')}</div>`;
/** Text field bound to `key` of the selection. */
const field = (key, label, value, hint = '') => `<label>${label}<input id="f-${key}" data-key="${key}" value="${esc(value)}" placeholder="${esc(hint)}" spellcheck="false"></label>`;
const line = (text, ...buttons) => `<div class="row"><span>${text}</span>${buttons.join('')}</div>`;
const names = (set) => Object.entries(set).map(([k, v]) => [k, v.name ?? v]);
const CLOSE = '<button id="x" data-close>Close</button>';

function warnHTML(p, { link, text }) {
  const a = esc(P.boxOf(p, link.from).name), b = esc(P.boxOf(p, link.to).name);
  return `<div class="warn"><p>${esc(text)}</p><p>This is drawn as a direct reference. If ${a} only listens to what ${b} announces, it is an event and there is no problem.</p><button class="solid" data-fix="${esc(link.id)}">Make it an event</button> <button data-go="${esc(link.id)}">Show</button></div>`;
}
const addData = (p, id, used) => `<select id="${esc(id)}" aria-label="Add a data asset"><option value="">Add data asset</option>${options(p.data.filter((d) => !used.includes(d.id)).map((d) => [d.id, d.name]))}<option value="+">New data asset…</option></select>`;
const linkText = (p, l) => `${esc(P.endName(p, l.from, l.fc))} ${P.LINKS[l.t]} ${esc(P.endName(p, l.to, l.tc))}`;

function overview(S) {
  return `${S.panel ? CLOSE : ''}<h3>${MODES[S.mode].name}</h3><p>${MODES[S.mode].what}</p>${P.problems(S.plan).map((w) => warnHTML(S.plan, w)).join('')}
    <h4>Boxes</h4><ul class="key"><li><span class="chip mono">Mono</span>MonoBehaviour</li><li><span class="chip">Plain</span>Normal C# class</li><li><span class="chip object">Object</span>Gameplay object</li><li><span class="chip unity">Unity</span>Built-in component</li><li><span class="chip so">Data</span>ScriptableObject</li><li>${LOLLIPOP} &nbsp;Used through an interface</li></ul>
    <h4>How it works</h4><p>Point at a box to see its connections. Click to keep them on screen.</p><p>Drag a box to another layer, scene or row. Drag the dot under a box, or a component, to connect it.</p><p>Zoom with Ctrl and the wheel. Drag the background to move around. Keys 1 to 5 change the view.</p>`;
}
function boxPanel(S, b) {
  const p = S.plan, mine = (l) => l.from === b.id || l.to === b.id, rows = P.rowsOf(p, b.layer, b.scenes, P.inUi(b));
  const comps = () => `<h4>Components</h4>${b.comps.map((c) => `<div class="row"><span><span class="chip ${c.k}">${esc(c.name)}</span> ${c.so.map((s) => `<button class="chip so" data-unso="${esc(s)}" data-c="${esc(c.id)}" title="Remove">${esc(P.dataOf(p, s).name)} ×</button>`).join(' ')}</span><button data-delc="${esc(c.id)}" aria-label="Remove ${esc(c.name)}">×</button></div>${c.k === 'mono' ? addData(p, 'cs-' + c.id, c.so) : ''}`).join('')}
    <div class="row"><input id="f-comp" placeholder="Component name" aria-label="Component name" spellcheck="false"><button data-addc="mono">Script</button><button data-addc="unity">Unity</button></div>`;
  const data = () => `<h4>Data assets it reads</h4>${b.so.map((s) => line(`<span class="chip so">${esc(P.dataOf(p, s).name)}</span>`, `<button data-unso="${esc(s)}" aria-label="Remove">×</button>`)).join('')}${addData(p, 'f-so', b.so)}`;
  return `${CLOSE}<h3>${esc(b.name)}</h3>${P.problems(p).filter((x) => mine(x.link)).map((w) => warnHTML(p, w)).join('')}${field('name', 'Name', b.name)}
    <h4>Type</h4>${seg('k', names(P.KINDS), (v) => b.k === v)}
    <h4>Lives in</h4>${seg('layer', names(P.LAYERS), (v) => b.layer === v)}${b.layer !== 'app' ? seg('scene', p.scenes.map((s) => [s.id, s.name]), (v) => b.scenes.includes(v)) : ''}
    ${rows.length ? `<h4>Row</h4>${seg('row', rows.map((r) => [r.id, r.name]), (v) => P.rowOf(p, b).id === v)}` : ''}
    <h4>Optional</h4>${field('what', 'What it does', b.what, 'One short line')}${field('iface', 'Interface', b.iface, 'IExample')}${field('impls', 'Interface implemented by', b.impls, 'LocalSave, CloudSave')}
    <h4>Marks</h4>${seg('flag', [['entry', 'Entry point'], ['runtime', 'Created while playing'], ['ui', 'UI']], (v) => b[v])}
    <h4>Status</h4>${seg('status', names(P.STATUS), (v) => b.status === v)}
    ${b.k === 'obj' ? comps() : ''}${b.k !== 'obj' || b.so.length ? data() : ''}
    <h4>Values it owns</h4>${b.state.map((s, i) => line(esc(s.n), `<button data-saved="${i}">${s.s ? 'Saved' : 'Not saved'}</button>`, `<button data-dels="${i}" aria-label="Remove">×</button>`)).join('')}<div class="row"><input id="f-state" placeholder="Health" aria-label="Value name" spellcheck="false"><button data-adds>Add</button></div>
    <h4>Connections</h4>${p.links.filter(mine).map((l) => line(linkText(p, l), `<button data-go="${esc(l.id)}">Edit</button>`)).join('')}
    <div class="row"><select id="f-lt" aria-label="Kind">${options(names(P.LINKS), MODES[S.mode].link)}</select><select id="f-to" aria-label="Target"><option value="">Choose box</option>${options(p.boxes.filter((x) => x !== b).map((x) => [x.id, x.name]))}</select></div>
    <button class="del" data-del>Delete box</button>`;
}
function dataPanel(S, d) {
  const users = S.plan.boxes.filter((b) => P.readsOf(b).some((r) => r.so === d.id));
  return `${CLOSE}<h3>${esc(d.name)}</h3>${d.mut ? '<div class="warn"><p>This asset changes while the game runs, so every script that reads it shares hidden global state. Consider moving those values to the script that owns them.</p></div>' : ''}
    ${field('name', 'Name', d.name)}${field('what', 'What it holds', d.what)}<h4>Marks</h4>${seg('flag', [['mut', 'Changes in play']], () => d.mut)}
    <h4>Read by</h4>${users.map((b) => line(esc(b.name), `<button data-gob="${esc(b.id)}">Show</button>`)).join('') || '<p>Nobody yet.</p>'}<button class="del" data-del>Delete asset</button>`;
}
function linkPanel(S, l) {
  const text = P.problemOf(S.plan, l);
  return `${CLOSE}<h3>${linkText(S.plan, l)}</h3>${text ? warnHTML(S.plan, { link: l, text }) : ''}${field('why', 'Reason', l.why, 'reads health')}
    <h4>Kind</h4>${seg('t', names(P.LINKS), (v) => l.t === v)}<button class="wide" data-flip>Reverse direction</button><button class="del" data-del>Delete connection</button>`;
}
const place = (title, item, a, b, del) => `${CLOSE}<h3>${title}</h3>${field('name', 'Name', item.name)}<h4>Position</h4><div class="seg"><button data-move="-1">${a}</button><button data-move="1">${b}</button></div>${del ? `<button class="del" data-del>${del}</button>` : ''}`;

export function panelHTML(S) {
  const x = P.itemOf(S.plan, S.sel);
  if (!x) return overview(S);
  switch (S.sel.k) {
    case 'box': return boxPanel(S, x);
    case 'so': return dataPanel(S, x);
    case 'link': return linkPanel(S, x);
    case 'row': return place('Row', x, 'Move up', 'Move down', 'Delete row, keep its boxes');
    default: return place('Scene', x, 'Move left', 'Move right', S.plan.scenes.length > 1 && 'Delete scene and what lives only there');
  }
}
