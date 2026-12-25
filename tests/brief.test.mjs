import test from 'node:test';
import assert from 'node:assert/strict';
import { MARK, agentText, briefText } from '../src/brief.js';
import { normalize } from '../src/plan.js';
import { samplePlan } from '../src/sample.js';

const text = briefText(samplePlan(), 'architecture.strata.json');
const box = (name) => text.split(`#### ${name}\n`)[1].split('\n\n')[0];

test('starts with the mark that allows Strata to overwrite it', () => assert.ok(text.startsWith(MARK)));

test('every box is there once', () => {
  for (const b of samplePlan().boxes) assert.equal(text.split(`#### ${b.name}\n`).length, 2, b.name);
});

test('a box says how long it lives, what it needs and through which interface', () => {
  const hud = box('Hud');
  assert.match(hud, /Type: MonoBehaviour, UI/);
  assert.match(hud, /Lives in: Level 1 \+ Level 2/);
  assert.match(hud, /Uses: PlayerHealth through `IDamageable` \(reads health\); PlayerProgress \(reads coins\)/);
  assert.match(hud, /Listens to: PlayerHealth \(health changed\)/);
  assert.match(box('SaveService'), /`ISaveService`, implemented by LocalSave, CloudSave/);
  assert.match(box('Slime'), /EnemyAI \(own script\), reads SlimeStats/);
  assert.match(box('Slime'), /Uses: HitReceiver: CombatService through `ICombat`/);
});

test('a text cannot break the structure of the document', () => {
  const { plan } = normalize({ scenes: [{ name: 'S' }], boxes: [{ name: 'A', what: 'one\n# two' }] });
  assert.ok(!briefText(plan, 'x').includes('\n# two'));
});

test('the instructions name both files', () => assert.match(agentText('a.strata.json', 'a.md'), /docs\/a\.md[^]*docs\/a\.strata\.json/));
