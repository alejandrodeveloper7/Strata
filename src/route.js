// Path of a connection around the boxes, through the gaps between them. Pure.
const OUT = 9, EDGE = 6, TURN = 34, REACH = 260;
const uniq = (list) => [...new Set(list.map(Math.round))].sort((a, b) => a - b);

/** Small binary heap of [cost, state]. */
function heap() {
  const a = [];
  return {
    push(x) { let i = a.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= x[0]) break; a[i] = a[p]; i = p; } a[i] = x; },
    pop() {
      const top = a[0], x = a.pop();
      if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= x[0]) break; a[i] = a[c]; i = c; } a[i] = x; }
      return top;
    },
    get size() { return a.length; },
  };
}

/**
 * from, to: { x, y, side: 'top' | 'bottom' } · boxes: [{ l, r, top, bottom }] → corners of the path [[x, y]…], only horizontal and vertical pieces.
 */
export function route(from, to, boxes) {
  const out = (p) => ({ x: Math.round(p.x), y: Math.round(p.y + (p.side === 'top' ? -OUT : OUT)) }), a = out(from), b = out(to);
  const near = boxes.filter((o) => o.r > Math.min(a.x, b.x) - REACH && o.l < Math.max(a.x, b.x) + REACH && o.bottom > Math.min(a.y, b.y) - REACH && o.top < Math.max(a.y, b.y) + REACH);
  const xs = uniq([a.x, b.x, ...near.flatMap((o) => [o.l - EDGE, o.r + EDGE])]), ys = uniq([a.y, b.y, ...near.flatMap((o) => [o.top - OUT, o.bottom + OUT])]);
  const W = xs.length, H = ys.length, wallX = new Uint8Array(W * H), wallY = new Uint8Array(W * H); // piece to the right of / below each crossing
  for (const o of near) {
    const l = o.l - 3, r = o.r + 3, t = o.top - 3, d = o.bottom + 3;
    for (let j = 0; j < H; j++) if (ys[j] > t && ys[j] < d) for (let i = 0; i < W - 1; i++) if (xs[i] < r && xs[i + 1] > l) wallX[j * W + i] = 1;
    for (let i = 0; i < W; i++) if (xs[i] > l && xs[i] < r) for (let j = 0; j < H - 1; j++) if (ys[j] < d && ys[j + 1] > t) wallY[j * W + i] = 1;
  }
  const start = ys.indexOf(a.y) * W + xs.indexOf(a.x), goal = ys.indexOf(b.y) * W + xs.indexOf(b.x);
  const cost = new Float64Array(W * H * 2).fill(Infinity), back = new Int32Array(W * H * 2).fill(-1), q = heap();
  cost[start * 2 + 1] = 0; q.push([0, start * 2 + 1]); // it leaves going up or down
  let end = -1;
  while (q.size) {
    const [c, s] = q.pop();
    if (c > cost[s]) continue;
    const n = s >> 1, dir = s & 1, i = n % W, j = (n / W) | 0;
    if (n === goal) { end = s; break; }
    const go = (m, len, d) => {
      const v = c + len + (d !== dir ? TURN : 0) + (m === goal && !d ? TURN : 0), k = m * 2 + d;
      if (v < cost[k]) { cost[k] = v; back[k] = s; q.push([v, k]); }
    };
    if (i + 1 < W && !wallX[n]) go(n + 1, xs[i + 1] - xs[i], 0);
    if (i && !wallX[n - 1]) go(n - 1, xs[i] - xs[i - 1], 0);
    if (j + 1 < H && !wallY[n]) go(n + W, ys[j + 1] - ys[j], 1);
    if (j && !wallY[n - W]) go(n - W, ys[j] - ys[j - 1], 1);
  }
  const mid = [];
  if (end < 0) mid.push([a.x, a.y], [b.x, b.y]); // closed in on every side: straight
  else {
    for (let s = end; s >= 0; s = back[s]) {
      const n = s >> 1;
      mid.unshift([xs[n % W], ys[(n / W) | 0]]);
    }
  }
  const all = [[from.x, from.y], ...mid, [to.x, to.y]];
  return all.filter(([x, y], i) => { // keep the corners only
    const p = all[i - 1], n = all[i + 1];
    return !p || !n || !((Math.abs(p[0] - x) < 1 && Math.abs(x - n[0]) < 1) || (Math.abs(p[1] - y) < 1 && Math.abs(y - n[1]) < 1));
  });
}

/** Corners → SVG path with round corners. */
export function pathOf(points, radius = 9) {
  let d = `M${points[0].join(' ')}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [p, c, n] = [points[i - 1], points[i], points[i + 1]], cut = (q) => { const len = Math.hypot(q[0] - c[0], q[1] - c[1]), k = Math.min(radius, len / 2) / (len || 1); return `${c[0] + (q[0] - c[0]) * k} ${c[1] + (q[1] - c[1]) * k}`; };
    d += `L${cut(p)}Q${c.join(' ')} ${cut(n)}`;
  }
  return `${d}L${points.at(-1).join(' ')}`;
}
/** Lines that share a gap are drawn side by side instead of one over the other. Changes the paths in place. */
export function separate(paths) {
  for (const [axis, room] of [[1, 6], [0, 4]]) { // horizontal pieces, then vertical ones; the first and last piece stay
    const along = 1 - axis, pieces = [];
    paths.forEach((pts, path) => { for (let i = 1; i < pts.length - 2; i++) if (pts[i][axis] === pts[i + 1][axis] && pts[i][along] !== pts[i + 1][along]) pieces.push({ path, at: pts[i][axis], a: Math.min(pts[i][along], pts[i + 1][along]), b: Math.max(pts[i][along], pts[i + 1][along]), ends: [pts[i], pts[i + 1]] }); });
    pieces.sort((x, y) => x.at - y.at || x.a - y.a);
    while (pieces.length) {
      const group = [pieces.shift()];
      let { b } = group[0];
      while (pieces.length && pieces[0].at === group[0].at && pieces[0].a < b) { group.push(pieces.shift()); b = Math.max(b, group.at(-1).b); }
      const step = group.length > 1 ? Math.min(4, room * 2 / (group.length - 1)) : 0;
      group.forEach((x, i) => x.ends.forEach((p) => { p[axis] += (i - (group.length - 1) / 2) * step; }));
    }
  }
}
/** Where the text of a line goes: on a horizontal piece, the longest first, where it covers nothing in `taken`. → [x, y] of its middle */
export function labelAt(points, width, taken, height = 14) {
  const spots = points.slice(1).map((q, i) => [points[i], q]).filter(([p, q]) => p[1] === q[1]).sort((m, n) => Math.abs(n[0][0] - n[1][0]) - Math.abs(m[0][0] - m[1][0]))
    .flatMap(([p, q]) => [0.5, 0.3, 0.7, 0.1, 0.9].map((k) => [p[0] + (q[0] - p[0]) * k, p[1]]));
  points.slice(1).forEach((q, i) => { const p = points[i]; if (p[0] === q[0]) spots.push([p[0], (p[1] + q[1]) / 2]); });
  if (!spots.length) spots.push([(points[0][0] + points.at(-1)[0]) / 2, (points[0][1] + points.at(-1)[1]) / 2]);
  const covers = ([x, y]) => taken.reduce((sum, o) => sum + Math.max(0, Math.min(o.r, x + width / 2) - Math.max(o.l, x - width / 2)) * Math.max(0, Math.min(o.bottom, y + height / 2) - Math.max(o.top, y - height / 2)), 0);
  const cost = spots.map(covers);
  return spots[cost.indexOf(Math.min(...cost))];
}
