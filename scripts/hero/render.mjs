// README animation: NODE_PATH=$(npm root -g) node scripts/hero/render.mjs [out.gif] [--at=1,2.5 stills folder]
// Needs Playwright (global) and ffmpeg.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import http from 'node:http';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../..', import.meta.url)), FPS = 20;
const args = process.argv.slice(2), stills = args.find((a) => a.startsWith('--at='))?.slice(5).split(',').map(Number);
const target = args.find((a) => !a.startsWith('--')) ?? (stills ? path.join(os.tmpdir(), 'strata-hero') : path.join(root, 'docs/images/hero.gif'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };

const server = http.createServer(async (q, r) => {
  try { const body = await readFile(path.join(root, path.normalize(q.url))); r.writeHead(200, { 'content-type': TYPES[path.extname(q.url)] ?? 'text/plain' }); r.end(body); } catch { r.writeHead(404); r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const browser = await chromium.launch(), page = await browser.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()));
await page.goto(`http://127.0.0.1:${server.address().port}/scripts/hero/hero.html`);
await page.waitForFunction(() => window.hero, null, { timeout: 10000 }).catch(() => {});
if (errors.length) throw new Error(errors.join('\n'));

const dir = stills ? target : await mkdtemp(path.join(os.tmpdir(), 'hero-'));
await mkdir(dir, { recursive: true });
const times = stills ?? Array.from({ length: Math.round(await page.evaluate(() => window.hero.DURATION) * FPS) }, (_, i) => i / FPS);
for (const [i, t] of times.entries()) await writeFile(path.join(dir, `${String(i).padStart(4, '0')}.jpg`), Buffer.from((await page.evaluate((s) => window.hero.png(s), t)).split(',')[1], 'base64'));
await browser.close(); server.close();
if (!stills) {
  const filter = 'scale=1200:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=192:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle';
  const run = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-filter_complex', filter, '-loop', '0', target], { stdio: 'inherit' });
  await rm(dir, { recursive: true, force: true });
  if (run.status) process.exit(run.status);
}
console.log(target);
