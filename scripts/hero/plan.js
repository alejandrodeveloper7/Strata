// Small game shown in the README animation. Pure.
import { newBox, normalize, VERSION } from '../../src/plan.js';

export const FOCUS = 'PlayerHealth';

export function heroPlan() {
  const L = ['l1', 'l2'];
  const box = (id, k, layer, scenes, status, o = {}) => newBox({ id, name: id, k, layer, scenes, status, ...o });
  const links = (t, list) => list.map(([from, to, why = '']) => ({ id: `${t}-${from}-${to}`, t, from, to, why, fc: '', tc: '' }));
  return normalize({ version: VERSION, name: 'Sample game', rows: [],
    scenes: [{ id: 'menu', name: 'Main menu' }, { id: 'l1', name: 'Level 1' }, { id: 'l2', name: 'Level 2' }],
    data: ['AudioLibrary', 'PlayerConfig', 'SlimeStats', 'BossConfig'].map((n) => ({ id: n, name: n, what: '', mut: false })),
    boxes: [
      box('GameBootstrap', 'mono', 'app', [], 'done', { entry: true }),
      box('SaveService', 'plain', 'app', [], 'done'),
      box('PlayerProgress', 'plain', 'app', [], 'doing'),
      box('AudioService', 'mono', 'app', [], 'done', { so: ['AudioLibrary'] }),
      box('MenuController', 'plain', 'logic', ['menu'], 'done', { entry: true }),
      box('LevelInstaller', 'plain', 'logic', L, 'doing', { entry: true }),
      box('PlayerHealth', 'plain', 'logic', L, 'done', { so: ['PlayerConfig'] }),
      box('Hud', 'mono', 'logic', L, 'doing', { ui: true }),
      box('MenuView', 'mono', 'scene', ['menu'], 'done', { ui: true }),
      box('EnemySpawner', 'mono', 'scene', ['l1'], 'doing'),
      box('Slime', 'obj', 'scene', ['l1'], 'done', { runtime: true, so: ['SlimeStats'] }),
      box('Boss', 'obj', 'scene', ['l2'], 'planned', { so: ['BossConfig'] }),
      box('ArenaDoor', 'mono', 'scene', ['l2'], 'planned'),
    ],
    links: [
      ...links('uses', [['Hud', 'PlayerHealth', 'reads health'], ['Slime', 'PlayerHealth', 'deals damage'], ['Boss', 'PlayerHealth', 'deals damage'],
        ['PlayerProgress', 'SaveService'], ['MenuView', 'MenuController']]),
      ...links('creates', [['LevelInstaller', 'PlayerHealth'], ['LevelInstaller', 'Hud'], ['GameBootstrap', 'SaveService'],
        ['MenuController', 'MenuView'], ['EnemySpawner', 'Slime']]),
      ...links('event', [['PlayerHealth', 'AudioService', 'player hurt'], ['PlayerHealth', 'Hud', 'health changed'],
        ['PlayerProgress', 'AudioService', 'level unlocked'], ['Boss', 'ArenaDoor', 'boss defeated']]),
    ] }).plan;
}
