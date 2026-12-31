// The board as a PNG: its HTML inside an SVG, drawn on a canvas. What the browser shows is what the image has.
import { $, h } from './dom.js';

const MAX_SIDE = 16000, MAX_AREA = 120e6; // limits of a canvas in Chromium
const HIDE = '.add,.newrow,.port,.fold,#under,[data-newscene],.head [data-only],.tabs [data-only]{visibility:hidden}#heads{position:static}.box{transition:none}.fold+*{transform:translateX(-22px)}h2 .fold+*{transform:translateX(-10px)}.sub .fold+*{transform:translateX(-18px)}';

/** title and subtitle go above the board. → { blob, canvas } */
export async function boardImage(title, subtitle, scale = 2) {
  const board = $('board'), min = board.style.minHeight, root = getComputedStyle(document.documentElement);
  board.style.minHeight = 0;
  const w = board.offsetWidth, tall = board.offsetHeight, head = 58, height = tall + head;
  board.style.minHeight = min;
  const copy = board.cloneNode(true);
  copy.style.cssText = `position:relative;width:${w}px;height:${tall}px`;
  const css = await (await fetch('styles.css')).text();
  const page = h('div', { style: `width:${w}px;height:${height}px;background:var(--bar);color:var(--ink);font:${getComputedStyle(document.body).font};line-height:1.4;${document.documentElement.style.cssText};--accent:${root.getPropertyValue('--accent')};--on-accent:${root.getPropertyValue('--on-accent')}` },
    h('style', css + HIDE), h('div', { style: `height:${head}px;display:flex;align-items:center;gap:14px;padding:0 18px` }, h('b', { style: 'font-size:20px' }, title), h('span', { style: 'color:var(--mut)' }, subtitle)), copy);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${height}"><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(page)}</foreignObject></svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const k = Math.min(scale, MAX_SIDE / w, MAX_SIDE / height, Math.sqrt(MAX_AREA / (w * height)));
  const canvas = h('canvas', { width: Math.round(w * k), height: Math.round(height * k) }), g = canvas.getContext('2d');
  g.scale(k, k); g.drawImage(img, 0, 0);
  const blob = await new Promise((ok, no) => { canvas.toBlob((b) => (b ? ok(b) : no(new Error('PNG'))), 'image/png'); });
  return { blob, canvas };
}
