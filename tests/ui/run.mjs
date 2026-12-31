// UI scenarios in headless Chromium with a fake Tauri that keeps files in memory.
// NODE_PATH=$(npm root -g) node tests/ui/run.mjs [screenshot folder] · ONLY=<part of a name> runs one scenario.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../src/', import.meta.url), shots = process.argv[2];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const csp = JSON.parse(await readFile(new URL('../../src-tauri/tauri.conf.json', import.meta.url))).app.security.csp;
const server = createServer(async (q, r) => {
  const f = q.url === '/' ? 'index.html' : q.url.slice(1);
  try { const body = await readFile(new URL(f, root)); r.writeHead(200, { 'content-type': types[f.split('.').pop()], 'content-security-policy': csp }); r.end(body); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const url = `http://localhost:${server.address().port}/`;

/** Runs in the page. window.fake = { files, picks, closeApp } */
function fakeTauri() {
  window.fetch = ((real) => async (u, o) => (String(u).startsWith('https://api.github.com/') ? (window.fake.asked = u, new Response(JSON.stringify({ tag_name: 'v9.1.0' }))) : real(u, o)))(window.fetch);
  const files = JSON.parse(sessionStorage.getItem('files') ?? '{}'), keep = () => sessionStorage.setItem('files', JSON.stringify(files));
  const fake = window.fake = { files, open: null, saveAs: null, destroyed: false, set(p, t) { files[p] = t; keep(); } };
  const cmd = {
    read_bytes: ({ path }) => { if (!(path in files)) throw new Error('not found'); return new TextEncoder().encode(files[path]).buffer; },
    write_text: ({ path, text }) => fake.set(path, text), file_exists: ({ path }) => path in files, remove_file: ({ path }) => { delete files[path]; keep(); }, data_dir: () => 'C:\\data',
    write_bytes: (body, o) => { fake.bytes = [...body.slice(0, 4)]; fake.bytesTo = decodeURIComponent(o.headers['x-path']); }, open_url: ({ url }) => { fake.opened = url; },
  };
  window.__TAURI__ = {
    core: { invoke: async (c, a, o) => cmd[c](a ?? {}, o) },
    app: { getVersion: async () => '0.2.0' },
    dialog: { open: async () => fake.open, save: async () => fake.saveAs },
    webview: { getCurrentWebview: () => ({ onDragDropEvent: () => {} }) },
    window: { getCurrentWindow: () => ({ setTitle: async () => {}, onCloseRequested: (fn) => { fake.close = () => fn({ preventDefault() {} }); }, destroy: () => { fake.destroyed = true; } }) },
  };
}

const PLAN = 'C:\\game\\docs\\architecture.strata.json', BRIEF = 'C:\\game\\docs\\architecture.md';
const browser = await chromium.launch();
const helpers = (p) => ({
  p, box: (id) => p.locator(`[data-box="${id}"]`), named: (name) => p.locator('.box', { has: p.locator('b', { hasText: new RegExp(`^${name}$`) }) }),
  sample: () => p.click('[data-start=sample]'), lines: () => p.locator('#over>path').count(), file: (f) => p.evaluate((x) => window.fake.files[x], f),
  shot: (n) => shots && p.screenshot({ path: `${shots}/${n}.png` }), until: (fn, arg) => p.waitForFunction(fn, arg, { timeout: 5000 }),
  async drag(from, to, dy = 8) { const a = await from.boundingBox(), b = await to.boundingBox(); await p.mouse.move(a.x + 14, a.y + dy); await p.mouse.down(); await p.mouse.move(a.x + 30, a.y + dy + 12); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 5 }); await p.mouse.up(); },
  async save() { await p.evaluate((x) => { window.fake.saveAs = x; }, PLAN); await p.keyboard.press('Control+s'); await p.waitForFunction((x) => x in window.fake.files, BRIEF); },
});

const scenarios = {
  async 'lines only for the box under the pointer or selected'({ p, sample, box, lines, shot }) {
    await sample();
    assert.equal(await lines(), 0);
    await box('Hud').hover(); assert.equal(await lines(), 2);
    await shot('hover');
    await p.mouse.move(5, 5); assert.equal(await lines(), 0);
    await box('Hud').click(); await p.mouse.move(5, 5); assert.equal(await lines(), 2);
    await p.keyboard.press('3'); assert.equal(await lines(), 1);
    await p.keyboard.press('Escape'); assert.equal(await lines(), 0);
  },
  async 'a new plan: add, name, connect, warn, turn into an event'({ p, named, shot }) {
    await p.click('[data-start=new]');
    await p.click('.app .add'); await p.keyboard.type('Stats');
    await p.click('.logic .add >> nth=0'); await p.keyboard.type('Waves');
    await named('Stats').click();
    await p.selectOption('#f-to', { label: 'Waves' });
    assert.equal(await p.textContent('#warn'), '1 warning');
    await shot('warning');
    await p.click('#panel [data-fix]');
    assert.equal(await p.textContent('#warn'), 'No warnings');
    assert.equal(await p.locator('[data-mode=events]').getAttribute('aria-pressed'), 'true');
    for (let i = 0; i < 6; i++) await p.click('#undo');
    assert.equal(await p.locator('.box').count(), 0);
  },
  async 'rows, dragging at another zoom, scenes with a gap'({ p, sample, box, drag, shot }) {
    await sample();
    await p.click('.logic [data-newrow][data-sc="l1,l2"]'); await p.keyboard.type('Enemies'); await p.keyboard.press('Enter');
    for (let i = 0; i < 4; i++) await p.click('[data-z=out]');
    const zone = p.locator('.zone', { has: p.locator('.name', { hasText: 'Enemies' }) });
    await drag(box('WaveDirector'), zone);
    assert.equal(await zone.locator('[data-box=WaveDirector]').count(), 1);
    await p.click('[data-z=one]');
    await box('MenuController').click(); await p.click('[data-set=scene][data-v=l2]');
    assert.equal(await p.locator('.gap').count(), 1); assert.equal(await p.locator('.ghost').count(), 1);
    await shot('gap');
    await p.click('[data-z=fit]'); await shot('fit');
  },
  async 'connect by dragging the dot'({ p, sample, box }) {
    await sample();
    await box('SceneFlow').hover();
    const a = await box('SceneFlow').locator('.port').boundingBox(), b = await box('Analytics').boundingBox();
    await p.mouse.move(a.x + 8, a.y + 8); await p.mouse.down(); await p.mouse.move(b.x + 30, b.y + 20, { steps: 5 }); await p.mouse.up();
    assert.match(await p.textContent('#panel h3'), /SceneFlow uses Analytics/);
  },
  async 'components, data assets and status'({ p, sample, box, shot }) {
    await sample();
    await box('Boss').locator('b').click();
    await p.fill('#f-comp', 'BossAudio'); await p.keyboard.press('Enter');
    assert.equal(await box('Boss').locator('.chip', { hasText: 'BossAudio' }).count(), 1);
    await p.keyboard.press('Escape'); await p.locator('#panel [data-close]').click();
    await p.keyboard.press('4'); await p.locator('[data-card=PlayerConfig]').click();
    assert.equal(await p.locator('#panel [data-gob]').count(), 2);
    await shot('data');
    await p.keyboard.press('5'); await box('Analytics').locator('[data-cycle]').click();
    assert.equal(await box('Analytics').locator('[data-cycle]').textContent(), 'In progress');
    await shot('status');
  },
  async 'saves the plan and its text version, then by itself'({ p, sample, box, save, file, until }) {
    await sample(); await save();
    assert.match(await file(BRIEF), /#### SaveService/);
    await box('Analytics').click(); await p.fill('#f-name', 'Telemetry');
    await until((f) => window.fake.files[f].includes('#### Telemetry'), BRIEF);
    assert.match(await file(PLAN), /"name":"Telemetry"/);
  },
  async 'takes changes made by an agent, and asks when both changed'({ p, sample, box, save, file, until }) {
    await sample(); await save();
    const edited = (await file(PLAN)).replace(/("name":"Analytics".*?"status":)"planned"/, '$1"done"');
    await p.evaluate(([f, t]) => { window.fake.set(f, t); window.dispatchEvent(new Event('focus')); }, [PLAN, edited]);
    await until((f) => window.fake.files[f].includes('12 done'), BRIEF);
    assert.match(await box('Analytics').getAttribute('class'), /done/);
    await box('Hud').click(); await p.fill('#f-what', 'Mine');
    await p.evaluate(([f, t]) => window.fake.set(f, t.replace('Plays music', 'Theirs')), [PLAN, edited]);
    await p.click('.modal >> text=Keep mine');
    await until((f) => window.fake.files[f].includes('Mine') && !window.fake.files[f].includes('Theirs'), PLAN);
  },
  async 'does not overwrite a document it did not write'({ p, sample, file, until }) {
    await sample();
    await p.evaluate(([b, s]) => { window.fake.set(b, '# My notes'); window.fake.saveAs = s; }, [BRIEF, PLAN]);
    await p.click('#save');
    await until(() => 'C:\\game\\docs\\architecture.strata.md' in window.fake.files);
    assert.equal(await file(BRIEF), '# My notes');
  },
  async 'opens the last plan at start; recovers an unsaved one'({ p, sample, save, until }) {
    await sample(); await save(); await p.reload();
    await until(() => document.getElementById('name').textContent === 'Sample game' && document.getElementById('start').hidden);
    await p.click('#new'); await p.click('.app .add'); await p.keyboard.type('Lost');
    await until(() => 'C:\\data\\recovery.strata.json' in window.fake.files);
    await p.reload(); await p.click('.modal >> text=Continue >> nth=-1');
    assert.equal(await p.locator('.box').count(), 1);
    await p.evaluate(() => { window.fake.close(); }); await p.click('.modal .danger-ghost');
    await until(() => window.fake.destroyed && !('C:\\data\\recovery.strata.json' in window.fake.files));
  },
  async 'a broken file says so and changes nothing'({ p, sample }) {
    await sample();
    await p.evaluate(() => { window.fake.set('C:\\x.json', '{"a":1}'); window.fake.open = 'C:\\x.json'; });
    await p.click('#open'); await p.waitForSelector('#toast.err');
    assert.equal(await p.locator('.box').count(), 26);
  },
  async 'text from a file is never HTML'({ p }) {
    await p.evaluate(() => { const x = '<img src=x onerror=window.bad=1>"'; window.fake.set('C:\\x.json', JSON.stringify({ scenes: [{ id: x, name: x }], data: [{ id: x, name: x }], boxes: [{ id: x, name: x, what: x, iface: x, k: 'obj', layer: 'logic', scenes: [x], so: [x], state: [x], comps: [{ name: x }], ui: 1 }], links: [] })); window.fake.open = 'C:\\x.json'; });
    await p.click('[data-start=open]'); await p.click('.box b'); await p.keyboard.press('4');
    assert.equal(await p.locator('main img').count(), 0); assert.equal(await p.evaluate(() => window.bad), undefined);
  },
  async 'one scene alone: its boxes, the shared ones and the way back'({ p, sample, box, shot }) {
    await sample(); await shot('tints');
    await p.click('.head [data-only=l1]'); await shot('one-scene');
    assert.equal(await box('MenuController').count(), 0); assert.equal(await box('Hud').count(), 1); assert.equal(await box('SaveService').count(), 1);
    assert.match(await p.locator('.cell>i').first().textContent(), /^Also in Level 2/);
    await p.click('.tabs [data-only=l2]'); assert.equal(await box('Boss').count(), 1);
    await p.keyboard.press('Escape'); assert.equal(await box('MenuController').count(), 1);
    await p.click('[data-scene=l1]'); await p.click('#panel [data-only]'); await p.click('#panel .del');
    assert.equal(await p.locator('.tabs').count(), 0);
  },
  async 'folded parts show only names and stay folded'({ p, sample, box, lines, save, until, shot }) {
    await sample(); await save();
    await p.click('[data-fold=app]'); assert.equal(await box('SaveService').locator('.body').count(), 0);
    await p.keyboard.press('c'); assert.equal(await p.locator('.box:not(.mini)').count(), 0);
    await box('Hud').hover(); assert.equal(await lines(), 2); await shot('compact');
    await p.reload(); await until(() => document.querySelectorAll('.box.mini').length > 20);
    await p.click('#compact'); assert.equal(await p.locator('.mini').count(), 0);
  },
  async 'lines go around the boxes'({ p, sample, shot }) {
    await sample();
    for (const mode of ['1', '2', '3', '4']) {
      await p.keyboard.press(mode);
      for (const id of await p.locator('[data-box]').evaluateAll((l) => l.map((e) => e.dataset.box))) {
        await p.evaluate((x) => document.querySelector(`[data-box="${x}"]`).dispatchEvent(new PointerEvent('pointerover', { bubbles: true })), id);
        const hits = await p.evaluate(() => {
          const boxes = [...document.querySelectorAll('.box,.so-card')].map((e) => e.getBoundingClientRect()), o = document.getElementById('board').getBoundingClientRect(), out = [];
          for (const path of document.querySelectorAll('#over>path')) for (let n = path.getTotalLength(), i = 8; i < n - 8; i += 4) { const q = path.getPointAtLength(i), x = q.x + o.left, y = q.y + o.top; if (boxes.some((r) => x > r.left + 2 && x < r.right - 2 && y > r.top + 2 && y < r.bottom - 2)) out.push([x | 0, y | 0]); }
          return out;
        });
        assert.deepEqual(hits, [], `${id} in view ${mode}`);
      }
      if (mode === '1') { await p.locator('[data-box=PlayerHealth]').hover(); await shot('lines'); }
    }
  },
  async 'the board as an image'({ p, sample, box, until, shot }) {
    await sample(); await box('Hud').click();
    await p.click('#image'); await p.waitForSelector('.modal canvas'); await shot('image');
    if (shots) await writeFile(`${shots}/board.png`, Buffer.from((await p.evaluate(() => document.querySelector('.modal canvas').toDataURL())).split(',')[1], 'base64'));
    await p.evaluate(() => { window.fake.saveAs = 'C:\\ñ\\board'; }); await p.click('.modal .primary');
    await until(() => window.fake.bytesTo);
    assert.deepEqual(await p.evaluate(() => [window.fake.bytesTo, window.fake.bytes]), ['C:\\ñ\\board.png', [137, 80, 78, 71]]);
  },
  async 'settings: language, color, new version'({ p, sample, shot, until }) {
    await sample(); await p.waitForSelector('#update:not([hidden])');
    await p.click('#settings'); await p.click('.base-color[title=teal]'); const plain = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await p.click('[data-kind=back] [title=plum]'); assert.notEqual(await p.evaluate(() => getComputedStyle(document.body).backgroundColor), plain, 'the background follows its color'); await shot('settings');
    await p.selectOption('.base select', 'es'); await p.click('.modal .primary');
    assert.equal(await p.textContent('[data-mode=status]'), 'Estado'); await shot('spanish');
    await p.click('#update'); await shot('update'); await p.click('.modal .primary');
    await until(() => window.fake.opened === 'https://github.com/alejandrodeveloper7/Strata/releases/latest');
    await p.click('#update'); await p.click('.modal-foot button:has-text("Saltar")');
    assert.equal(await p.locator('#update').isHidden(), true);
    await p.reload(); await p.waitForSelector('#start:not([hidden])'); assert.equal(await p.textContent('[data-start=new]'), 'Plano nuevo'); assert.equal(await p.locator('#update').isHidden(), true);
  },
  async 'agent instructions'({ p, sample, shot }) {
    await sample(); await p.click('#agents'); await shot('agents');
    assert.match(await p.inputValue('.modal textarea'), /docs\/architecture\.md/);
  },
};

let failed = 0;
await Promise.all(Object.entries(scenarios).filter(([n]) => n.includes(process.env.ONLY ?? '')).map(async ([name, run]) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 880 } }), p = await ctx.newPage(), errors = [];
  p.setDefaultTimeout(6000); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    await p.addInitScript(fakeTauri); await p.goto(url); await p.waitForSelector('#start:not([hidden])');
    await run(helpers(p)); assert.deepEqual(errors, []);
    console.log('ok   ', name);
  } catch (e) { failed++; console.log('FAIL ', name, '\n', e.message, errors); if (shots) await p.screenshot({ path: `${shots}/FAIL-${failed}.png` }); }
  await ctx.close();
}));
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
