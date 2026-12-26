// Draws the README animation: draw(t) paints the whole picture for second t of the loop. render.mjs takes the frames.
import { LAYERS, STATUS, boxOf, dataOf } from '../../src/plan.js';
import { briefText } from '../../src/brief.js';
import { FOCUS, heroPlan } from './plan.js';

const W = 1200, H = 488, SCALE = 2, FONT = 'Inter, "Segoe UI", sans-serif';
const C = { bg: '#151617', ink: '#f3f3f0', mut: '#b3b5b2', app: '#586878', logic: '#3f4c59', scene: '#2c3640', mono: '#1f77aa', plain: '#b84e32', obj: '#737d82',
  so: '#e3cf6b', uses: '#f3f3f0', creates: '#7fd6b0', event: '#f2a5cf', done: '#2b8a5e', doing: '#a37c14', planned: '#26292a', paper: '#f3f3f0', text: '#1d1f20', label: '#a8492f' };
const VIEWS = [
  { name: 'Structure', t: 'uses', line: 'Used by', color: C.uses, mark: '#d9dcd8' },
  { name: 'Creation', t: 'creates', line: 'Created by', color: C.creates, mark: '#bfe9d6' },
  { name: 'Events', t: 'event', line: 'Raises events for', color: C.event, mark: '#f7cfe4' },
  { name: 'Data', t: 'data', line: 'Reads data', color: C.so, mark: '#efe3a4' },
  { name: 'Status', t: 'status', line: 'Status', color: '#63c795', mark: '#bfe9d6' },
];
const VIEW = 1.65, CLOSE = 0.55, OPEN = 2.4, VIEWS_END = VIEW * VIEWS.length;
export const DURATION = VIEWS_END + CLOSE + OPEN;

const cv = document.getElementById('c'), g = cv.getContext('2d');
cv.width = W * SCALE; cv.height = H * SCALE; cv.style.width = W + 'px';

const clamp = (x) => Math.min(1, Math.max(0, x)), prog = (t, from, len) => clamp((t - from) / len);
const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2), out = (x) => 1 - (1 - x) ** 3;
const spring = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);
const mix = (a, b, k) => { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k))})`; };

const font = (size, weight = 400) => { g.font = `${weight} ${size}px ${FONT}`; };
function text(s, x, y, color, size, weight, align = 'left') { font(size, weight); g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); }
function poly(points, fill) { g.beginPath(); points.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); }
function round(x, y, w, h, r, fill, stroke, dash = []) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.setLineDash(dash); g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); g.setLineDash([]); }
}

// The stack. Every layer is one or more slabs; a slab spans the scenes of its boxes.
const X = 156, SKEW = 46, DEPTH = 66, THICK = 22, GAP = 10, FRONT = { app: 188, logic: 319, scene: 450 }, KEYS = ['app', 'logic', 'scene'];
const SLABS = [
  { layer: 'app', x: 0, w: 640, name: 'Every scene', sc: [] },
  { layer: 'logic', x: 0, w: 178, name: 'Main menu', sc: ['menu'] }, { layer: 'logic', x: 188, w: 452, name: 'Level 1 + Level 2', sc: ['l1', 'l2'] },
  { layer: 'scene', x: 0, w: 178, name: 'Main menu', sc: ['menu'] }, { layer: 'scene', x: 188, w: 236, name: 'Level 1', sc: ['l1'] }, { layer: 'scene', x: 434, w: 206, name: 'Level 2', sc: ['l2'] },
];
const plan = heroPlan(), CARD = 34, cards = new Map();

function placeCards() {
  font(15, 600);
  for (const s of SLABS) {
    const bs = plan.boxes.filter((b) => b.layer === s.layer && b.scenes.join() === s.sc.join());
    const ws = bs.map((b) => g.measureText(b.name).width + 22), free = s.w - ws.reduce((a, b) => a + b, 0), gap = Math.min(26, free / (bs.length + 1));
    let x = X + s.x + SKEW / 2 + (free - gap * (bs.length - 1)) / 2;
    bs.forEach((b, i) => { cards.set(b.id, { b, x, w: ws[i], order: cards.size }); x += ws[i] + gap; });
  }
}

/** Distance of each layer from its place, and how much of it is lit. */
function layerState(t) {
  const o = t - VIEWS_END - CLOSE;
  return Object.fromEntries(KEYS.map((k, i) => {
    const closed = (FRONT.logic - FRONT[k]) * 0.78, start = 0.1 + i * 0.5;
    const away = o < 0 ? ease(prog(t, VIEWS_END, CLOSE)) : 1 - spring(prog(o, start, 0.6));
    const lit = o < 0 ? 0 : Math.min(prog(o, start, 0.25), 1 - prog(o, start + 0.65, 0.35));
    const cardsIn = (j) => (o < 0 ? 1 - prog(t, VIEWS_END - 0.1 + j * 0.02, 0.2) : spring(prog(o, start + 0.3 + j * 0.07, 0.35)));
    return [k, { dy: closed * away, lit, cardsIn, label: o < 0 ? 1 - prog(t, VIEWS_END, 0.3) : prog(o, start + 0.1, 0.3) }];
  }));
}

function drawLayer(k, st) {
  const y = FRONT[k] + st.dy, base = C[k];
  for (const s of SLABS.filter((q) => q.layer === k)) {
    const x = X + s.x, r = x + s.w, top = mix(base, '#8f989b', st.lit * 0.45);
    poly([[x, y], [r, y], [r + SKEW, y - DEPTH], [x + SKEW, y - DEPTH]], top);
    poly([[x, y], [r, y], [r, y + THICK], [x, y + THICK]], mix(base, '#000000', 0.32));
    poly([[r, y], [r + SKEW, y - DEPTH], [r + SKEW, y - DEPTH + THICK], [r, y + THICK]], mix(base, '#000000', 0.48));
    text(s.name, x + 10, y + 16, C.ink, 13, 600);
  }
  g.globalAlpha = st.label;
  text(LAYERS[k].name, 24, y - 34, C.ink, 18, 700);
  RAIL[k].forEach((l, i) => text(l, 24, y - 13 + i * 18, C.mut, 14, 400));
  g.globalAlpha = 1;
}
const RAIL = { app: ['Lives until the', 'game closes'], logic: ['Shared by the', 'scenes it spans'], scene: ['Dies with', 'its scene'] };
const cardY = (b, st) => FRONT[b.layer] + st[b.layer].dy - 22 - CARD;

function drawCard({ b, x, w }, st, j, view, k) {
  const show = st[b.layer].cardsIn(j); if (show <= 0) return;
  const base = cardY(b, st) + CARD, h = CARD * show, y = base - h, status = view?.t === 'status' ? k : 0;
  poly([[x + 2, base], [x + w - 2, base], [x + w + 10, base - 12], [x + 14, base - 12]], '#00000055');
  round(x, y, w, h, Math.min(7, h / 2), status ? mix(C[b.k], C[b.status], status) : C[b.k]);
  if (status && b.status === 'planned') { g.globalAlpha = status; round(x + 1, y + 1, w - 2, h - 2, 7, null, '#a5a9a7', [5, 4]); g.globalAlpha = 1; }
  if (show > 0.6) text(b.name, x + w / 2, y + h / 2 + 5.5, '#fff', 15, 600, 'center');
  if (b.id === FOCUS && show > 0.95) round(x - 3, y - 3, w + 6, h + 6, 10, null, '#fff');
}

function drawChips(st, k) {
  if (k <= 0) return;
  for (const { b, x, w } of cards.values()) b.so.forEach((id) => {
    const name = dataOf(plan, id).name; font(13, 600);
    const cw = g.measureText(name).width + 16, y = cardY(b, st) + CARD - 20 + 21 * spring(k);
    g.save(); g.beginPath(); g.rect(0, cardY(b, st) + CARD, W, 60); g.clip();
    round(x + w / 2 - cw / 2, y, cw, 19, 6, C.so); text(name, x + w / 2, y + 14, '#26220c', 13, 600, 'center'); g.restore();
  });
}

function curve(l, st) {
  const a = cards.get(l.from), z = cards.get(l.to), ya = cardY(a.b, st), yz = cardY(z.b, st), ca = a.x + a.w / 2, cz = z.x + z.w / 2;
  if (a.b.layer === z.b.layer) { // side by side: an arc over the boxes, or straight when they are neighbors
    const s = Math.sign(cz - ca), off = z.b.id === FOCUS || a.b.id === FOCUS ? 14 : 0;
    const p = [ca + s * off, ya], q = [cz - s * 14, yz], lift = 30;
    return [p, [p[0] + s * 8, ya - lift], [q[0] - s * 8, yz - lift], q];
  }
  const up = yz < ya, p = [ca, up ? ya : ya + CARD], q = [cz + clampTo((ca - cz) * 0.12, z.w / 2 - 14), up ? yz + CARD : yz], d = (q[1] - p[1]) * 0.5;
  return [p, [p[0], p[1] + d], [q[0], q[1] - d], q];
}
const clampTo = (v, m) => Math.max(-m, Math.min(m, v));
const at = ([a, b, c, d], u) => [0, 1].map((i) => (1 - u) ** 3 * a[i] + 3 * (1 - u) ** 2 * u * b[i] + 3 * (1 - u) * u * u * c[i] + u ** 3 * d[i]);

function drawLinks(view, st, local) {
  const fade = 1 - prog(local, VIEW - 0.2, 0.2);
  plan.links.filter((l) => l.t === view.t).forEach((l, i) => {
    const pts = curve(l, st), mine = l.from === FOCUS || l.to === FOCUS, u = out(prog(local, 0.12 + i * 0.05, 0.45));
    if (u <= 0) return;
    g.globalAlpha = fade * (mine ? 1 : 0.5); g.strokeStyle = g.fillStyle = view.color; g.lineWidth = mine ? 3 : 2.2;
    g.beginPath(); for (let k = 0; k <= 40; k++) g.lineTo(...at(pts, (k / 40) * u)); g.stroke();
    const tip = at(pts, u), prev = at(pts, Math.max(0, u - 0.06)), ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
    g.save(); g.translate(...tip); g.rotate(ang); poly([[1, 0], [-10, -6], [-10, 6]], view.color); g.restore();
    if (u === 1) { const v = ((local - 0.6) * 1.3) % 1; if (v < 0.92) { const [x, y] = at(pts, v); g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } }
    g.globalAlpha = 1;
  });
}

function drawTabs(t) {
  const y = 20, h = 36; font(16, 600);
  const ws = VIEWS.map((v) => g.measureText(v.name).width + 30), xs = ws.map((_, i) => X + SKEW + 4 + ws.slice(0, i).reduce((a, b) => a + b, 0));
  text('5 views', 24, y + 24, C.ink, 18, 700);
  round(X + SKEW, y, ws.reduce((a, b) => a + b, 0) + 8, h, 10, '#0c0d0e');
  const i = Math.min(VIEWS.length - 1, Math.floor(t / VIEW)), back = t > VIEWS_END;
  const from = back ? VIEWS.length - 1 : Math.max(0, i - 1), to = back ? 0 : i, k = back ? ease(prog(t, VIEWS_END + CLOSE, 0.5)) : ease(prog(t - i * VIEW, 0, 0.25));
  const x = xs[from] + (xs[to] - xs[from]) * k, w = ws[from] + (ws[to] - ws[from]) * k;
  round(x, y + 4, w, h - 8, 7, mix(VIEWS[from].color, VIEWS[to].color, k));
  VIEWS.forEach((v, j) => { const on = clamp(1 - Math.abs(x + w / 2 - xs[j] - ws[j] / 2) / (ws[j] * 0.6)); text(v.name, xs[j] + ws[j] / 2, y + 24, mix(C.mut, '#151617', on), 16, 600, 'center'); });
}

// The text comes from the app's own Markdown, only the lines that the views talk about.
const PX = 872, PW = 304, PY = 66, SHOWN = ['Lives in', 'Status', 'Created by', 'Used by', 'Raises events for', 'Reads data'];
const brief = briefText(plan, 'architecture.strata.json').split(`#### ${FOCUS}\n`)[1].split('\n\n')[0].split('\n').map((l) => l.slice(2).split(/: (.*)/s));
const lines = [];
function layText() {
  let y = PY + 82; font(15, 400);
  for (const key of SHOWN) {
    const value = brief.find(([k]) => k === key)[1], rows = [''];
    for (const word of value.split(' ')) { const last = rows.at(-1), next = last ? `${last} ${word}` : word; if (g.measureText(next).width > PW - 40) rows.push(word); else rows[rows.length - 1] = next; }
    lines.push({ key, rows, y, h: 24 + rows.length * 19, n: rows.join('').length }); y += 24 + rows.length * 19 + 3;
  }
}

function drawText(t) {
  text('Your coding agent reads', PX, 45, C.ink, 18, 700);
  round(PX, PY, PW, H - PY - 16, 12, C.paper);
  text('architecture.md', PX + 20, PY + 28, '#666b69', 14, 500);
  const o = t - VIEWS_END - CLOSE, gone = o < 0 ? prog(t, VIEWS_END, 0.35) : 0, i = Math.floor(t / VIEW), view = o < 0 && t < VIEWS_END ? VIEWS[i] : null, local = t - i * VIEW;
  const typed = (start, speed) => Math.max(0, Math.floor((o - start) * speed));
  g.globalAlpha = 1 - gone;
  if (view) {
    const l = lines.find((q) => q.key === view.line), k = Math.min(out(prog(local, 0, 0.25)), 1 - prog(local, VIEW - 0.15, 0.15));
    g.globalAlpha = k; round(PX + 8, l.y - 17, PW - 16, l.h, 7, view.mark); g.globalAlpha = 1;
  }
  text(o < 0 ? FOCUS : FOCUS.slice(0, typed(0.1, 40)), PX + 20, PY + 54, C.text, 22, 700);
  lines.forEach((l, j) => {
    const start = 0.4 + j * 0.27; if (o >= 0 && o < start) return;
    let left = o >= 0 ? typed(start, 130) : view?.line === l.key && local > 0.1 ? Math.floor(Math.max(0, local - 0.15) * 75) : 1e9;
    text(l.key, PX + 20, l.y, C.label, 14, 600);
    l.rows.forEach((r, n) => {
      if (left <= 0) return; const s = r.slice(0, left); text(s, PX + 20, l.y + 19 + n * 19, C.text, 15, 400);
      if (left < r.length) { font(15, 400); g.fillRect(PX + 22 + g.measureText(s).width, l.y + 5 + n * 19, 2, 17); }
      left -= r.length;
    });
  });
  g.globalAlpha = 1;
}

export function draw(t) {
  t %= DURATION; g.setTransform(SCALE, 0, 0, SCALE, 0, 0); g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  const st = layerState(t), i = Math.floor(t / VIEW), view = t < VIEWS_END ? VIEWS[i] : null, local = t - i * VIEW;
  const k = view ? Math.min(prog(local, 0.05, 0.35), 1 - prog(local, VIEW - 0.2, 0.2)) : 0;
  for (const key of [...KEYS].reverse()) { drawLayer(key, st[key]); [...cards.values()].filter((c) => c.b.layer === key).forEach((c, j) => drawCard(c, st, j, view, k)); }
  if (view?.t === 'data') drawChips(st, k);
  if (view && LINKED.has(view.t)) drawLinks(view, st, local);
  drawTabs(t); drawText(t);
}
const LINKED = new Set(['uses', 'creates', 'event']);

await document.fonts.ready; placeCards(); layText();
if (lines.at(-1).y + lines.at(-1).h > H) console.error('The text does not fit');
window.hero = { DURATION, draw, png: (t) => { draw(t); return cv.toDataURL('image/jpeg', 0.97); } };
if (!navigator.webdriver) { const loop = (ms) => { draw(ms / 1000); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
