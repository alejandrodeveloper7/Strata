// README screenshot: NODE_PATH=$(npm root -g) node scripts/screenshot.mjs [out.png]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const src = new URL('../src/', import.meta.url), TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const server = createServer(async (q, r) => {
  const f = q.url === '/' ? 'index.html' : q.url.slice(1);
  try { const body = await readFile(new URL(f, src)); r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] }); r.end(body); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, locale: 'en-US' });
await page.goto(`http://localhost:${server.address().port}/`);
await page.click('[data-start=sample]');
await page.click('[data-box=Hud] b');
await page.mouse.move(5, 5);
await page.screenshot({ path: process.argv[2] ?? fileURLToPath(new URL('../docs/images/screenshot.png', import.meta.url)), animations: 'disabled' });
await browser.close(); server.close();
