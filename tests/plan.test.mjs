import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/plan.js';
import { samplePlan } from '../src/sample.js';

const plan = (boxes, links = [], rows = []) => P.normalize({ scenes: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }], boxes, links, rows }).plan;
const names = (tiers) => tiers.map((t) => t.map((b) => b.name));

test('a saved plan opens with the same content', () => {
  const p = samplePlan(), { plan: q, dropped } = P.loadText(P.saveText(p));
  assert.deepEqual(q, p);
  assert.deepEqual(dropped, []);
  assert.equal(P.saveText(q), P.saveText(p));
});

test('the web mock-up format opens (no version, no rows)', () => {
  const p = samplePlan();
  delete p.version; delete p.rows; delete p.name;
  const { plan: q } = P.loadText(JSON.stringify(p, null, 2));
  assert.equal(q.boxes.length, p.boxes.length);
  assert.equal(P.rowOf(q, P.boxOf(q, 'PlayerHealth')), null);
});

test('files edited by hand: names as references, defaults, and a list of what was left out', () => {
  const { plan: p, dropped } = P.normalize({
    scenes: [{ id: 's1', name: 'Level' }], data: [{ name: 'Config' }],
    boxes: [{ name: 'Timer', layer: 'logic', scenes: ['Level'], so: ['Config'], state: ['Seconds'] }, { id: 'h', name: 'Hud', k: 'mono', layer: 'logic', scenes: ['Nowhere'], status: 'finished' }],
    links: [{ t: 'uses', from: 'Hud', to: 'Timer' }, { t: 'uses', from: 'Hud', to: 'Ghost' }],
  });
  assert.deepEqual(p.boxes[0].scenes, ['s1']);
  assert.equal(P.dataOf(p, p.boxes[0].so[0]).name, 'Config');
  assert.deepEqual(p.boxes[0].state, [{ n: 'Seconds', s: false }]);
  assert.equal(p.boxes[1].status, 'planned');
  assert.equal(p.links.length, 1);
  assert.deepEqual([p.links[0].from, p.links[0].to], ['h', p.boxes[0].id]);
  assert.equal(dropped.length, 2);
});

test('repeated ids are separated; other files and newer versions are refused', () => {
  const p = plan([{ id: 'x', name: 'One' }, { id: 'x', name: 'Two' }]);
  assert.notEqual(p.boxes[0].id, p.boxes[1].id);
  assert.throws(() => P.loadText('{"a":1}'), /not a Strata plan/);
  assert.throws(() => P.loadText('nope'), /not valid JSON/);
  assert.throws(() => P.normalize({ ...P.emptyPlan(), version: 99 }), /newer version/);
});

test('warnings: only direct uses of something that may not be alive', () => {
  const p = plan([{ id: 'g', name: 'G' }, { id: 'ab', name: 'AB', layer: 'logic', scenes: ['a', 'b'] }, { id: 'a1', name: 'A1', layer: 'logic', scenes: ['a'] }, { id: 'c1', name: 'C1', layer: 'scene', scenes: ['c'] }]);
  const says = (t, from, to) => P.problemOf(p, { t, from, to });
  assert.match(says('uses', 'g', 'a1'), /whole app/);
  assert.match(says('uses', 'ab', 'a1'), /also lives in B/);
  assert.match(says('uses', 'a1', 'c1'), /never in the same scene/);
  assert.equal(says('uses', 'a1', 'ab'), '');
  assert.equal(says('uses', 'a1', 'g'), '');
  assert.equal(says('event', 'a1', 'g'), '');
  assert.equal(says('event', 'g', 'a1'), '');
  assert.equal(says('creates', 'g', 'a1'), '');
  assert.deepEqual(P.problems(samplePlan()), []);
});

test('order in a row: entry points, plain, mono, objects; a creator above what it creates', () => {
  const boxes = [{ id: 'o', name: 'Obj', k: 'obj' }, { id: 'm2', name: 'Bullet', k: 'mono' }, { id: 'm', name: 'Gun', k: 'mono' }, { id: 'p', name: 'Plain' }, { id: 'e', name: 'Boot', k: 'mono', entry: true }];
  const p = plan(boxes, [{ t: 'creates', from: 'm', to: 'm2' }, { t: 'creates', from: 'e', to: 'p' }]);
  assert.deepEqual(names(P.tiersOf(p, p.boxes)), [['Boot'], ['Plain'], ['Gun'], ['Bullet'], ['Obj']]);
  const loop = plan(boxes, [{ t: 'creates', from: 'm', to: 'm2' }, { t: 'creates', from: 'm2', to: 'm' }]);
  assert.equal(P.tiersOf(loop, loop.boxes).flat().length, 5);
});

test('blocks: one per set of scenes, packed without overlapping, with gaps', () => {
  const p = plan([{ id: '1', name: '1', layer: 'logic', scenes: ['a', 'c'] }, { id: '2', name: '2', layer: 'logic', scenes: ['a', 'b'] }, { id: '3', name: '3', layer: 'logic', scenes: ['b', 'c'] }]);
  const lanes = P.lanesOf(p, 'logic', false);
  assert.equal(lanes.length, 4);
  assert.deepEqual(lanes.at(-1).map((b) => b.scenes[0]), ['a', 'b', 'c']);
  const gap = lanes.flat().find((b) => b.scenes.join() === 'a,c');
  assert.deepEqual(gap.runs.map((r) => r.on), [true, false, true]);
});

test('rows: the first one made moves the old boxes to "General"; a deleted row keeps its boxes', () => {
  const p = plan([{ id: 'x', name: 'X', layer: 'logic', scenes: ['a', 'b'] }]);
  const r = P.addRow(p, 'logic', ['a', 'b'], false, 'Player');
  assert.deepEqual(P.rowsOf(p, 'logic', ['b', 'a'], false).map((x) => x.name), ['General', 'Player']);
  assert.equal(P.rowOf(p, P.boxOf(p, 'x')).name, 'General');
  P.moveBox(p, 'x', { layer: 'logic', scenes: ['a', 'b'], ui: false, row: r.id });
  assert.equal(P.rowOf(p, P.boxOf(p, 'x')).name, 'Player');
  P.moveRow(p, r, -1);
  assert.equal(P.rowsOf(p, 'logic', ['a', 'b'], false)[0], r);
  P.removeItem(p, { k: 'row', id: r.id });
  assert.equal(P.rowOf(p, P.boxOf(p, 'x')).name, 'General');
});

test('deleting a scene removes only what lived just there, and its connections', () => {
  const p = samplePlan();
  P.removeItem(p, { k: 'scene', id: 'l2' });
  assert.equal(P.boxOf(p, 'BossBrain'), undefined);
  assert.deepEqual(P.boxOf(p, 'Hud').scenes, ['l1']);
  assert.ok(p.links.every((l) => P.boxOf(p, l.from) && P.boxOf(p, l.to)));
  P.removeItem(p, { k: 'so', id: 'PlayerConfig' });
  assert.ok(p.boxes.every((b) => P.readsOf(b).every((r) => P.dataOf(p, r.so))));
});

test('scenes of a box, layers, connections and start-up steps', () => {
  const p = samplePlan(), hud = P.boxOf(p, 'Hud'), spawner = P.boxOf(p, 'EnemySpawner');
  assert.equal(P.toggleScene(p, spawner, 'l1'), false);
  assert.equal(P.toggleScene(p, hud, 'menu'), true);
  assert.deepEqual(hud.scenes, ['menu', 'l1', 'l2']);
  P.setLayer(p, hud, 'app');
  assert.deepEqual(hud.scenes, []);
  assert.equal(P.connect(p, 'uses', 'Hud', 'Hud'), null);
  assert.ok(P.connect(p, 'uses', 'Hud', 'SaveService'));
  assert.equal(P.connect(p, 'uses', 'Hud', 'SaveService'), null);
  assert.equal(P.creationSteps(p).GameBootstrap, 1);
  assert.equal(P.creationSteps(p).SaveService, 2);
});
