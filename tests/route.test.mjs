import test from 'node:test';
import assert from 'node:assert/strict';
import { labelAt, pathOf, route, separate } from '../src/route.js';

const box = (l, top, w = 100, h = 50) => ({ l, top, r: l + w, bottom: top + h });
const inside = (p, q, b) => Math.max(p[0], q[0]) > b.l && Math.min(p[0], q[0]) < b.r && Math.max(p[1], q[1]) > b.top && Math.min(p[1], q[1]) < b.bottom;
const straight = (pts) => pts.slice(1).every((q, i) => pts[i][0] === q[0] || pts[i][1] === q[1]);

test('a clear way is a straight line', () => {
  assert.deepEqual(route({ x: 50, y: 50, side: 'bottom' }, { x: 50, y: 200, side: 'top' }, [box(0, 0), box(0, 200)]), [[50, 50], [50, 200]]);
});
test('a box in the middle is walked around', () => {
  const boxes = [box(0, 0), box(0, 100), box(0, 200)], pts = route({ x: 50, y: 50, side: 'bottom' }, { x: 50, y: 200, side: 'top' }, boxes);
  assert.ok(straight(pts)); assert.ok(pts.length > 4);
  pts.slice(1).forEach((q, i) => boxes.forEach((b) => assert.ok(!inside(pts[i], q, b))));
});
test('boxes in a row are joined over them', () => {
  const pts = route({ x: 50, y: 100, side: 'top' }, { x: 250, y: 100, side: 'top' }, [box(0, 100), box(120, 100), box(200, 100)]);
  assert.deepEqual(pts, [[50, 100], [50, 91], [250, 91], [250, 100]]);
});
test('without a way out it is still drawn', () => {
  const wall = [box(-500, 55, 1200, 200)];
  assert.ok(route({ x: 50, y: 50, side: 'bottom' }, { x: 50, y: 400, side: 'top' }, wall).length >= 2);
});
test('lines in the same gap are separated and keep their ends', () => {
  const a = [[0, 0], [0, 10], [100, 10], [100, 20]], b = [[50, 0], [50, 10], [150, 10], [150, 20]];
  separate([a, b]);
  assert.notEqual(a[1][1], b[1][1]); assert.equal(a[1][1], a[2][1]);
  assert.deepEqual([a[0], a[3], b[0], b[3]], [[0, 0], [100, 20], [50, 0], [150, 20]]);
});
test('a text avoids what is already there', () => {
  const pts = [[0, 0], [0, 10], [300, 10], [300, 20]];
  assert.deepEqual(labelAt(pts, 40, []), [150, 10]);
  assert.deepEqual(labelAt(pts, 40, [{ l: 120, r: 180, top: 0, bottom: 20 }]), [90, 10]);
  assert.match(pathOf(pts), /^M0 0L.*Q.*L300 20$/);
});
