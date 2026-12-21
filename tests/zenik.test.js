// Zenik, the Hexblood Monk (Warrior of Shadow): every number here must match Characters/Zenik.md.
import { test, eq, ok } from './runner.js';
import { mem, mountFresh, click } from './helpers.js';
import { ZENIK as c } from '../js/characters/zenik.js';
import { DYME } from '../js/characters/dyme.js';
import * as d from '../js/derive.js';
import { defaultState } from '../js/state.js';
import { storageKeys, parseBackup, exportBackup } from '../js/storage.js';
import { renderPlay } from '../js/render-play.js';
import { renderFeatures, renderGear } from '../js/render-tabs.js';

const attack = (id) => c.attacks.find((a) => a.id === id);
const s0 = defaultState(c);

test('Zenik saves under its own name', () => eq(storageKeys(c).state, 'zenik-sheet/state'));

test('Zenik: level 3 saves, skills and tools', () => {
  eq(['str', 'dex', 'con', 'int', 'wis', 'cha'].map((a) => d.saveBonus(c, a)), [1, 5, 2, -1, 3, 0]);
  eq(['acrobatics', 'stealth', 'insight', 'survival', 'perception', 'athletics', 'investigation']
    .map((k) => d.skillBonus(c, k)), [5, 5, 5, 5, 3, -1, -1]);
  eq([d.passive(c, 'perception'), d.passive(c, 'insight'), d.passive(c, 'investigation')], [13, 15, 9]);
  eq([d.toolBonus(c, 'tinker'), d.toolBonus(c, 'weaver')], [5, 5]);
});

test('Zenik: Monk weapons use Dex and the Martial Arts d6', () => {
  for (const id of ['shot', 'bonusStrike', 'flurry', 'baton']) {
    eq([d.toHit(c, attack(id)), d.damageText(c, attack(id), { compact: true })], [5, '1d6+3'], id);
  }
  eq([d.toHit(c, attack('dart')), d.damageText(c, attack('dart'), { compact: true })], [5, '1d4+3'], 'dart is not a Monk weapon');
  eq(d.rangeText(attack('dart')), '20 / 60 ft');
});

test('Zenik: Focus DC, spell numbers and uses', () => {
  eq([d.spellDC(c), d.spellAttack(c), d.fillNumbers(c, '{dc:dex}')], [13, 5, '13']);
  eq(c.resources.map((r) => d.resourceMax(c, r)), [3, 1, 2, 1, 1, 1]);
  eq(c.resources.find((r) => r.id === 'focus').recharge, 'short');
});

test('Zenik: Play tab shows the Monk numbers', () => {
  const h = renderPlay(c, s0, {});
  for (const want of ['24</span>', 'Darkvision', '120 ft', 'Unarmed Strike', 'Grapple or Shove DC 13 · Focus DC 13', 'Deflect −1d10 + 6', 'Flurry of Blows ×2, 1 FP']) {
    ok(h.includes(want), want);
  }
  ok(!h.includes('{'), 'no unfilled placeholders on Play');
  ok(!h.includes('data-box="slots"'), 'no spell slots panel');
});

test('Zenik: Features and Gear tabs', () => {
  const f = renderFeatures(c);
  ok(!f.includes('{'), 'no unfilled placeholders on Features');
  for (const want of ['save DC 13', 'Deflect Attacks', 'reduce the damage by 1d10 + 6', 'Portal Step', 'psychic', 'Darkness']) ok(f.includes(want), want);
  const g = renderGear(c, s0);
  ok(g.includes('Black Ghost Orchid Seed') && g.includes('Devil Mask'), 'starting gear listed');
  eq(s0.coins.gp, 100);
});

test("other characters' backups are refused by Zenik", () => {
  let msg = '';
  try { parseBackup(exportBackup(defaultState(DYME), new Date(), DYME).text, c); } catch (e) { msg = e.message; }
  ok(msg.includes('Zenik'), msg);
});

test('Zenik mounts and spends a Focus Point', () => {
  const storage = mem();
  const { root } = mountFresh({ character: c, storage });
  click(root, 'use', 'focus:0');
  ok(JSON.parse(storage.getItem('zenik-sheet/state')).uses.focus[0], 'Focus Point spent and saved');
  ok(root.textContent.includes('Zenik'), 'name shown');
});
