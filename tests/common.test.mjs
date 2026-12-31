import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/common/core.js';
import { TEXTS as BASE } from '../src/common/texts.js';
import { TEXTS } from '../src/i18n.js';
import * as P from '../src/plan.js';

test('every text is in both languages, with the same kind of value', () => {
  for (const all of [BASE, TEXTS]) {
    assert.deepEqual(Object.keys(all.es), Object.keys(all.en));
    for (const k of Object.keys(all.en)) assert.equal(typeof all.es[k], typeof all.en[k], k);
  }
  assert.deepEqual(Object.keys(TEXTS.es.problems), Object.keys(TEXTS.en.problems));
  for (const [kind, set] of [['layer', P.LAYERS], ['kind', P.KINDS], ['status', P.STATUS], ['link', P.LINKS]]) for (const k of Object.keys(set)) assert.ok(TEXTS.en[`${kind}.${k}`], `${kind}.${k}`);
});
test('texts: functions, and an unknown key is shown as it is', () => {
  assert.equal(C.textIn([TEXTS, BASE], 'es', 'warnings', 2), '2 avisos');
  assert.equal(C.textIn([TEXTS, BASE], 'es', 'base.found', '1.2.3'), 'Ha salido la versión 1.2.3');
  assert.equal(C.textIn([TEXTS, BASE], 'es', 'nothing'), 'nothing');
  assert.equal(C.systemLang('es-MX'), 'es'); assert.equal(C.systemLang('fr'), 'en');
});
test('newer versions are compared as numbers', () => {
  assert.ok(C.isNewer('0.10.0', '0.9.9')); assert.ok(!C.isNewer('0.2.0', '0.2.0')); assert.ok(!C.isNewer('0.1.9', '0.2.0')); assert.ok(!C.isNewer('x', '0.2.0'));
  assert.equal(C.versionOf({ tag_name: 'v1.2.3' }), '1.2.3'); assert.equal(C.versionOf({ tag_name: 'v1.2.3', prerelease: true }), null); assert.equal(C.versionOf(null), null);
});
test('it asks once a day, also when the clock was moved back', () => {
  assert.ok(!C.isDue(1000, 1000 + C.DAY - 1)); assert.ok(C.isDue(1000, 1000 + C.DAY)); assert.ok(C.isDue(5000, 1000));
});
test('any accent can be read, on the bar and under its own text', () => {
  for (const c of ['#000000', '#0000ff', '#7a0000', ...Object.values(C.ACCENTS)]) { const r = C.readable(c); assert.ok(C.contrast(r, '#1d1f20') >= 4.5, c); assert.ok(C.contrast(r, C.onAccent(r)) >= 4.5, c); }
});
test('broken settings become valid ones', () => {
  assert.deepEqual(C.cleanSettings('x'), C.DEFAULTS);
  assert.deepEqual(C.cleanSettings({ lang: 'constructor', accent: 'red;}', updates: false, latest: '<b>', lastCheck: 'x' }), { ...C.DEFAULTS, updates: false });
});
