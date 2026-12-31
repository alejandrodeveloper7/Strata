// Right panel: details of the selection, or the current view and its warnings. Returns HTML; app.js handles the clicks.
import { esc } from './dom.js';
import * as P from '../plan.js';
import { t } from '../setup.js';
import { LOLLIPOP, MODES } from './board.js';

const options = (list, value) => list.map(([v, text]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(text)}</option>`).join('');
/** Buttons that set `field` of the selection. `on(value)` says which are pressed. */
const seg = (field, list, on) => `<div class="seg">${list.map(([v, text]) => `<button data-set="${field}" data-v="${esc(v)}" aria-pressed="${!!on(v)}">${esc(text)}</button>`).join('')}</div>`;
/** Text field bound to `key` of the selection. */
const field = (key, label, value, hint = '') => `<label>${label}<input id="f-${key}" data-key="${key}" value="${esc(value)}" placeholder="${esc(hint)}" spellcheck="false"></label>`;
const line = (text, ...buttons) => `<div class="row"><span>${text}</span>${buttons.join('')}</div>`;
/** Values of a field with the text shown for each one: names('status', P.STATUS). */
const names = (kind, set) => Object.keys(set).map((k) => [k, t(`${kind}.${k}`)]);
const CLOSE = () => `<button id="x" data-close>${t('close')}</button>`;
const problems = (p) => P.problems(p, t('problems'));

function warnHTML(p, { link, text }) {
  return `<div class="warn"><p>${esc(text)}</p><p>${esc(t('eventHelp', P.boxOf(p, link.from).name, P.boxOf(p, link.to).name))}</p><button class="solid" data-fix="${esc(link.id)}">${t('asEvent')}</button> <button data-go="${esc(link.id)}">${t('show')}</button></div>`;
}
const addData = (p, id, used) => `<select id="${esc(id)}" aria-label="${t('addAsset')}"><option value="">${t('pickAsset')}</option>${options(p.data.filter((d) => !used.includes(d.id)).map((d) => [d.id, d.name]))}<option value="+">${t('newAsset')}</option></select>`;
const linkText = (p, l) => `${esc(P.endName(p, l.from, l.fc))} ${t('link.' + l.t)} ${esc(P.endName(p, l.to, l.tc))}`;

function overview(S) {
  return `${S.panel ? CLOSE() : ''}<h3>${t('mode.' + S.mode)}</h3><p>${t('what.' + S.mode)}</p>${problems(S.plan).map((w) => warnHTML(S.plan, w)).join('')}
    <h4>${t('boxes')}</h4><ul class="key">${[['mono', 'kind.mono'], ['plain', 'chip.plain'], ['obj', 'kind.obj', 'object'], ['unity', 'chip.unity'], ['so', 'chip.so']].map(([k, name, cls]) => `<li><span class="chip ${cls ?? k}">${t(name)}</span>${t('legend.' + k)}</li>`).join('')}<li>${LOLLIPOP} &nbsp;${t('legend.iface')}</li></ul>
    <h4>${t('how')}</h4><p>${t('how1')}</p><p>${t('how2')}</p><p>${t('how3')}</p>`;
}
function boxPanel(S, b) {
  const p = S.plan, mine = (l) => l.from === b.id || l.to === b.id, rows = P.rowsOf(p, b.layer, b.scenes, P.inUi(b));
  const comps = () => `<h4>${t('components')}</h4>${b.comps.map((c) => `<div class="row"><span><span class="chip ${c.k}">${esc(c.name)}</span> ${c.so.map((s) => `<button class="chip so" data-unso="${esc(s)}" data-c="${esc(c.id)}" title="${t('remove')}">${esc(P.dataOf(p, s).name)} ×</button>`).join(' ')}</span><button data-delc="${esc(c.id)}" aria-label="${esc(t('removeX', c.name))}">×</button></div>${c.k === 'mono' ? addData(p, 'cs-' + c.id, c.so) : ''}`).join('')}
    <div class="row"><input id="f-comp" placeholder="${t('compName')}" aria-label="${t('compName')}" spellcheck="false"><button data-addc="mono">${t('script')}</button><button data-addc="unity">Unity</button></div>`;
  const data = () => `<h4>${t('reads')}</h4>${b.so.map((s) => line(`<span class="chip so">${esc(P.dataOf(p, s).name)}</span>`, `<button data-unso="${esc(s)}" aria-label="${t('remove')}">×</button>`)).join('')}${addData(p, 'f-so', b.so)}`;
  return `${CLOSE()}<h3>${esc(b.name)}</h3>${problems(p).filter((x) => mine(x.link)).map((w) => warnHTML(p, w)).join('')}${field('name', t('name'), b.name)}
    <h4>${t('type')}</h4>${seg('k', names('kind', P.KINDS), (v) => b.k === v)}
    <h4>${t('livesIn')}</h4>${seg('layer', names('layer', P.LAYERS), (v) => b.layer === v)}${b.layer !== 'app' ? seg('scene', p.scenes.map((s) => [s.id, s.name]), (v) => b.scenes.includes(v)) : ''}
    ${rows.length ? `<h4>${t('row')}</h4>${seg('row', rows.map((r) => [r.id, r.name]), (v) => P.rowOf(p, b).id === v)}` : ''}
    <h4>${t('optional')}</h4>${field('what', t('does'), b.what, t('doesHint'))}${field('iface', t('iface'), b.iface, t('ifaceHint'))}${field('impls', t('impls'), b.impls, t('implsHint'))}
    <h4>${t('marks')}</h4>${seg('flag', [['entry', t('entry')], ['runtime', t('runtimeMark')], ['ui', 'UI']], (v) => b[v])}
    <h4>${t('status')}</h4>${seg('status', names('status', P.STATUS), (v) => b.status === v)}
    ${b.k === 'obj' ? comps() : ''}${b.k !== 'obj' || b.so.length ? data() : ''}
    <h4>${t('owns')}</h4>${b.state.map((s, i) => line(esc(s.n), `<button data-saved="${i}">${t(s.s ? 'saved' : 'notSaved')}</button>`, `<button data-dels="${i}" aria-label="${t('remove')}">×</button>`)).join('')}<div class="row"><input id="f-state" placeholder="${t('valueHint')}" aria-label="${t('valueName')}" spellcheck="false"><button data-adds>${t('add')}</button></div>
    <h4>${t('connections')}</h4>${p.links.filter(mine).map((l) => line(linkText(p, l), `<button data-go="${esc(l.id)}">${t('edit')}</button>`)).join('')}
    <div class="row"><select id="f-lt" aria-label="${t('linkKind')}">${options(names('link', P.LINKS), MODES[S.mode].link)}</select><select id="f-to" aria-label="${t('target')}"><option value="">${t('chooseBox')}</option>${options(p.boxes.filter((x) => x !== b).map((x) => [x.id, x.name]))}</select></div>
    <button class="del" data-del>${t('deleteBox')}</button>`;
}
function dataPanel(S, d) {
  const users = S.plan.boxes.filter((b) => P.readsOf(b).some((r) => r.so === d.id));
  return `${CLOSE()}<h3>${esc(d.name)}</h3>${d.mut ? `<div class="warn"><p>${t('mutHelp')}</p></div>` : ''}
    ${field('name', t('name'), d.name)}${field('what', t('holds'), d.what)}<h4>${t('marks')}</h4>${seg('flag', [['mut', t('changes')]], () => d.mut)}
    <h4>${t('readBy')}</h4>${users.map((b) => line(esc(b.name), `<button data-gob="${esc(b.id)}">${t('show')}</button>`)).join('') || `<p>${t('nobody')}</p>`}<button class="del" data-del>${t('deleteAsset')}</button>`;
}
function linkPanel(S, l) {
  const text = P.problemOf(S.plan, l, t('problems'));
  return `${CLOSE()}<h3>${linkText(S.plan, l)}</h3>${text ? warnHTML(S.plan, { link: l, text }) : ''}${field('why', t('reason'), l.why, t('reasonHint'))}
    <h4>${t('linkKind')}</h4>${seg('t', names('link', P.LINKS), (v) => l.t === v)}<button class="wide" data-flip>${t('reverse')}</button><button class="del" data-del>${t('deleteLink')}</button>`;
}
const place = (title, item, a, b, del, extra = '') => `${CLOSE()}<h3>${title}</h3>${field('name', t('name'), item.name)}${extra}<h4>${t('position')}</h4><div class="seg"><button data-move="-1">${a}</button><button data-move="1">${b}</button></div>${del ? `<button class="del" data-del>${del}</button>` : ''}`;

export function panelHTML(S) {
  const x = P.itemOf(S.plan, S.sel);
  if (!x) return overview(S);
  switch (S.sel.k) {
    case 'box': return boxPanel(S, x);
    case 'so': return dataPanel(S, x);
    case 'link': return linkPanel(S, x);
    case 'row': return place(t('row'), x, t('up'), t('down'), t('deleteRow'));
    default: return place(t('scene'), x, t('left'), t('right'), S.plan.scenes.length > 1 && t('deleteScene'), S.only || S.plan.scenes.length < 2 ? '' : `<button class="wide" data-only="${esc(x.id)}">${t('onlyThis')}</button>`);
  }
}
