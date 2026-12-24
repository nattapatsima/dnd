// Victor: every number here must match Characters/Victor.md.
import { test, eq, ok } from './runner.js';
import { mem, mountFresh, click, text } from './helpers.js';
import { VICTOR as c } from '../js/characters/victor.js';
import { CHARACTER as SNIPER } from '../js/character.js';
import { DYME } from '../js/characters/dyme.js';
import { BARD } from '../js/characters/bard.js';
import { ZENIK } from '../js/characters/zenik.js';
import * as d from '../js/derive.js';
import { defaultState } from '../js/state.js';
import { exportBackup, migrateState, parseBackup } from '../js/storage.js';
import { renderPlay } from '../js/render-play.js';
import { renderChecks, renderCompanions, renderFeatures, renderGear, renderHeader, renderSpells } from '../js/render-tabs.js';

const KEY = 'victor-sheet/state';
const s0 = defaultState(c);
const open = (state) => {
  const storage = state ? mem({ [KEY]: JSON.stringify(state) }) : mem();
  const { root } = mountFresh({ character: c, storage });
  return { root, storage, saved: () => JSON.parse(storage.getItem(KEY)) };
};
// The value under a label in the Play tab's stat grid, e.g. AC.
const statOf = (root, label) => [...root.querySelectorAll('.stats .label')].find((l) => l.textContent === label).nextElementSibling.textContent;
const rowOf = (root, name) => [...root.querySelectorAll('.row')].find((r) => r.textContent.startsWith(name)).textContent;
const hpOf = (root, id) => text(root, `[data-companion="${id}"] [data-hp]`);
function change(root, id, action, amount) {
  root.querySelector(`[data-companion-amount="${id}"]`).value = amount;
  click(root, action, id);
}

test('Victor: saves, skills, spellcasting and tools', () => {
  eq(['str', 'dex', 'con', 'int', 'wis', 'cha'].map((a) => d.saveBonus(c, a)), [-1, 2, 5, 6, 0, -1]);
  eq(['arcana', 'investigation', 'sleightOfHand', 'animalHandling', 'perception'].map((k) => d.skillBonus(c, k)), [6, 6, 4, 2, 0]);
  eq([d.passive(c, 'perception'), d.passive(c, 'investigation')], [10, 16]);
  eq([d.spellDC(c), d.spellAttack(c)], [14, 6]);
  eq(['thieves', 'tinker', 'calligrapher', 'alchemist', 'dice'].map((id) => d.toolBonus(c, id)), [4, 4, 4, 6, 2]);
});

test('Victor: hit points, coins and daily uses at level 4', () => {
  eq(s0.hp, { current: 35, temp: 0, max: 35 });
  eq(s0.coins.gp, 10);
  eq(c.resources.map((r) => [r.id, s0.uses[r.id].length]), [
    ['slot1', 3], ['jolt', 4], ['tinkersMagic', 4], ['deathMask', 3], ['ghostlyFlesh', 1], ['createPatch', 1], ['findFamiliar', 1], ['helpfulFriend', 2],
  ]);
});

test('Victor Play tab: attacks with the shield and wand made', () => {
  const { root } = open();
  eq([statOf(root, 'AC'), statOf(root, 'Init'), statOf(root, 'Darkvision')], ['17', '+2', '60 ft']);
  ok(root.textContent.includes('d20 +6') && root.textContent.includes('1d6 + 4 bludgeoning'), 'Magic Stone');
  eq(rowOf(root, 'Shocking Grasp'), 'Shocking Grasp, touch+6 · 1d8+1');
  eq(rowOf(root, 'Witch Bolt'), 'Witch Bolt, slot, 60 ft+6 · 2d12+1');
  eq(rowOf(root, 'Chromatic Orb'), 'Chromatic Orb, slot, 90 ft+6 · 3d8');
  eq(rowOf(root, 'Dagger'), 'Dagger, thrown 20/60+4 · 1d4+2');
  eq(rowOf(root, 'Quarterstaff'), 'Quarterstaff (two hands 1d8)+1 · 1d6−1');
});

test('Victor: companion uses sit on the Companions tab, not under Daily uses', () => {
  const { root } = open();
  ok(root.querySelector('[data-arg="jolt:3"]') && !root.querySelector('[data-arg="createPatch:0"]'), 'Play');
  click(root, 'tab', 'companions');
  ok(root.querySelector('[data-companion="patch"] [data-arg="createPatch:0"]'), 'Patch');
  ok(root.querySelector('[data-companion="soot"] [data-arg="helpfulFriend:1"]'), 'Soot');
});

test('magic items: turning one off changes AC, damage and Attunement', () => {
  const { root, saved } = open();
  click(root, 'item', 'shield');
  eq(statOf(root, 'AC'), '14', 'no shield');
  click(root, 'item', 'wand');
  eq(rowOf(root, 'Shocking Grasp'), 'Shocking Grasp, touch+6 · 1d8', 'no wand');
  eq(saved().items, []);
  click(root, 'tab', 'gear');
  ok(root.textContent.includes('Attunement 0 / 3'), 'nothing attuned');
  click(root, 'tab', 'play');
  click(root, 'item', 'wand');
  click(root, 'tab', 'gear');
  ok(root.textContent.includes('Attunement 1 / 3'), 'the wand is attuned');
});

test('magic items: a third is refused with a message', () => {
  const { root, saved } = open();
  click(root, 'item', 'bag');
  eq(saved().items, ['shield', 'wand']);
  ok(text(root, '#message').includes('2 magic items at most'), text(root, '#message'));
  click(root, 'item', 'wand');
  click(root, 'item', 'bag');
  eq(saved().items, ['shield', 'bag']);
});

test('magic items stay through a long rest, an update and a backup', () => {
  const { root, saved } = open();
  click(root, 'item', 'shield');
  click(root, 'item', 'wonder');
  click(root, 'long-rest');
  eq(saved().items, ['wand', 'wonder'], 'long rest');
  // Reopened by an older build's save, so the app migrates it and writes the result back.
  eq(open({ ...saved(), lastSeenBuild: 0 }).saved().items, ['wand', 'wonder'], 'after an update');
  eq(parseBackup(exportBackup(saved(), new Date(), c).text, c).items, ['wand', 'wonder'], 'backup');
});

test('a damaged item list keeps only real items, two at most', () => {
  eq(migrateState({ ...s0, items: ['bag', 'crown', 'bag', 'wand', 'shield'] }, c).items, ['bag', 'wand']);
  eq(migrateState({ ...s0, items: 'shield' }, c).items, ['shield', 'wand'], 'unreadable: the usual pair');
});

test('Companions tab: stat blocks with worked numbers', () => {
  const { root } = open();
  click(root, 'tab', 'companions');
  eq(['patch', 'soot'].map((id) => hpOf(root, id)), ['25 / 25', '9 / 9']);
  const patch = root.querySelector('[data-companion="patch"]').textContent;
  for (const t of ['AC14', '+6, 5 ft, 1d4 + 4 necrotic', 'Dex save DC 14', 'Str 11', '+0', 'Con 16', '+3', 'yours too: Shocking Grasp', 'Passive Perception 10', 'he dies and bursts']) ok(patch.includes(t), t);
  ok(root.querySelector('[data-companion="soot"]').textContent.includes('Passive Perception 15'), 'Soot');
});

test('Flying Wonder: hit points only while that item is made', () => {
  const { root } = open();
  click(root, 'tab', 'companions');
  ok(!root.querySelector('[data-companion="wonder"] [data-hp]'), 'not made');
  ok(root.querySelector('[data-companion="wonder"]').textContent.includes('Not made'), 'says so');
  click(root, 'tab', 'play');
  click(root, 'item', 'wand');
  click(root, 'item', 'wonder');
  click(root, 'tab', 'companions');
  eq(hpOf(root, 'wonder'), '2 / 2');
});

test('making the Flying Wonder again gives a new one at full HP, and Undo takes it back', () => {
  const { root, saved } = open({ ...s0, items: ['wonder'], companions: { ...s0.companions, wonder: { current: 0, temp: 0, max: 2 } } });
  click(root, 'item', 'wonder');
  click(root, 'item', 'wonder');
  eq(saved().companions.wonder.current, 2);
  click(root, 'undo');
  eq([saved().items, saved().companions.wonder.current], [[], 0], 'undone');
});

test('companion damage takes temporary HP first, healing stops at the maximum, Undo works', () => {
  const { root, saved } = open();
  click(root, 'tab', 'companions');
  change(root, 'patch', 'companion-temp', '5');
  change(root, 'patch', 'companion-damage', '12');
  eq(saved().companions.patch, { current: 18, temp: 0, max: 25 });
  eq(saved().hp.current, 35, "Victor's own HP untouched");
  eq(saved().companions.soot.current, 9, 'Soot untouched');
  click(root, 'undo');
  eq(saved().companions.patch, { current: 25, temp: 5, max: 25 });
  change(root, 'patch', 'companion-damage', '10');
  change(root, 'patch', 'companion-heal', '99');
  eq(hpOf(root, 'patch'), '25 / 25');
});

test('a companion button without an amount asks for one, on that card only', () => {
  const { root } = open();
  click(root, 'tab', 'companions');
  click(root, 'companion-damage', 'soot');
  eq(text(root, '[data-companion="soot"] .error'), 'Enter an amount first');
  eq(text(root, '[data-companion="patch"] .error'), '');
});

test('at 0 HP the card says how to get the companion back; the button does it', () => {
  const { root } = open();
  click(root, 'tab', 'companions');
  change(root, 'soot', 'companion-damage', '20');
  eq(hpOf(root, 'soot'), '0 / 9');
  ok(root.querySelector('[data-companion="soot"]').textContent.includes('cast Find Familiar again'), 'says how');
  change(root, 'soot', 'companion-heal', '3');
  eq(hpOf(root, 'soot'), '0 / 9', 'healing does not bring him back');
  ok(root.querySelector('#message').textContent.includes('Find Familiar again'), 'the message says why');
  click(root, 'companion-renew', 'soot');
  eq(hpOf(root, 'soot'), '9 / 9');
});

test('long rest: Patch is ready to create, a hurt Soot heals, a gone Soot stays gone', () => {
  const hurt = open({ ...s0, companions: { ...s0.companions, patch: { current: 0, temp: 0, max: 25 }, soot: { current: 3, temp: 2, max: 9 } } });
  click(hurt.root, 'long-rest');
  ok(text(hurt.root, '#message').includes('Create Patch again'), text(hurt.root, '#message'));
  eq([hurt.saved().companions.patch, hurt.saved().companions.soot], [{ current: 25, temp: 0, max: 25 }, { current: 9, temp: 0, max: 9 }]);
  const gone = open({ ...s0, companions: { ...s0.companions, soot: { current: 0, temp: 0, max: 9 } } });
  click(gone.root, 'long-rest');
  eq(gone.saved().companions.soot.current, 0);
});

test('companions follow a level-up, keep damage, and survive a backup', () => {
  const state = { ...s0, companions: { ...s0.companions, patch: { current: 20, temp: 3, max: 25 }, soot: { current: 0, temp: 0, max: 9 } } };
  eq(parseBackup(exportBackup(state, new Date(), c).text, c).companions, state.companions, 'backup');
  const level5 = migrateState(state, { ...c, level: 5 });
  eq([level5.companions.patch, level5.companions.soot], [{ current: 25, temp: 3, max: 30 }, { current: 0, temp: 0, max: 11 }], 'Patch 20 of 25 becomes 25 of 30; a gone Soot stays gone');
  eq(migrateState({ ...s0, companions: 'x' }, c).companions, s0.companions, 'damaged record');
});

test('Victor Features, Spells, Checks and Gear', () => {
  const f = renderFeatures(c);
  for (const t of ['regains 4 HP', 'Dex save DC 14', '4 per long rest', 'Wis save DC 13', '3 per day', 'Hunting Trap', 'DM rulings', '2014 picks, allowed', '(+1 with the wand)']) ok(f.includes(t), t);
  const sp = renderSpells(c, s0);
  for (const t of ['Intelligence · save DC 14 · spell attack +6 · slots: Level 1 ×3', 'needs a pearl worth 100+ gp', '2d8 + 4 HP', '2014, XGE p160', '1d6 + 4 bludgeoning', '+4 plus their own Proficiency Bonus', '1 hour · 10 ft']) ok(sp.includes(t), t);
  ok(renderChecks(c, s0).includes('Common, Draconic, Dwarvish, Umbral, Abyssal'), 'languages');
  ok(renderGear(c, s0).includes('Diamond, 50 gp'), 'gear');
});

test('Victor: no unfilled number placeholders anywhere', () => {
  const all = renderPlay(c, s0, {}) + renderFeatures(c) + renderSpells(c, s0) + renderChecks(c, s0) + renderCompanions(c, { ...s0, items: ['wonder'] }, {});
  ok(!/\{[^}]*\}/.test(all), all.match(/\{[^}]*\}/)?.[0] ?? 'none');
});

test('other characters get no Companions tab, item chips or new saved fields', () => {
  for (const other of [SNIPER, DYME, BARD, ZENIK]) {
    const s = defaultState(other);
    ok(!('items' in s) && !('companions' in s), `${other.name}: save`);
    ok(!renderHeader(other, s, 'play').includes('data-arg="companions"'), `${other.name}: tab`);
    ok(!renderPlay(other, s, {}).includes('data-action="item"'), `${other.name}: chips`);
    ok(renderGear(other, s).includes('Attunement 0 / 3'), `${other.name}: attunement`);
  }
});
