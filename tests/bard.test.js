// The Autognome Bard: every number here must match Characters/Autognome Bard.md.
import { test, eq, ok } from './runner.js';
import { mem, mountFresh, click, text } from './helpers.js';
import { BARD as c } from '../js/characters/bard.js';
import { DYME } from '../js/characters/dyme.js';
import * as d from '../js/derive.js';
import { defaultState, reduce } from '../js/state.js';
import { storageKeys, parseBackup, exportBackup } from '../js/storage.js';
import { renderPlay } from '../js/render-play.js';
import { renderChecks, renderCompanions, renderFeatures, renderGear, renderHeader, renderSpells } from '../js/render-tabs.js';
import { CHARACTER as SNIPER } from '../js/character.js';

const s0 = defaultState(c);
const shot = c.attacks.find((a) => a.main);

test('Bard saves under its own name', () => eq(storageKeys(c).state, 'autognome-sheet/state'));

test('Bard: saves, spellcasting and tools', () => {
  eq(['str', 'dex', 'con', 'int', 'wis', 'cha'].map((a) => d.saveBonus(c, a)), [-1, 5, 2, 0, 0, 7]);
  eq([d.spellDC(c), d.spellAttack(c)], [15, 7]);
  eq(['disguise', 'tinker', 'weaver', 'harp'].map((id) => d.toolBonus(c, id)), [7, 5, 5, 7]);
});

test('Bard: Jack of All Trades on skills without proficiency only', () => {
  eq(['performance', 'persuasion', 'acrobatics', 'insight', 'investigation'].map((k) => d.skillBonus(c, k)), [10, 10, 5, 3, 3]);
  eq(['deception', 'stealth', 'arcana', 'perception', 'athletics'].map((k) => d.skillBonus(c, k)), [5, 3, 1, 1, 0]);
  eq([d.passive(c, 'perception'), d.passive(c, 'insight'), d.passive(c, 'investigation')], [11, 13, 13]);
  eq(d.skillBonus(DYME, 'athletics'), -1, 'other builds unchanged');
});

test('Bard: Starry Wisp', () => {
  eq([d.toHit(c, shot), d.damageText(c, shot)], [7, '2d8']);
});

test('Bard: daily uses and slots at level 6', () => {
  eq(c.resources.map((r) => [r.id, d.resourceMax(c, r)]), [
    ['slot1', 4], ['slot2', 3], ['slot3', 3], ['inspiration', 4], ['builtForSuccess', 3], ['secondSkin', 1], ['creation', 1], ['animating', 1],
  ]);
  for (const key of ['shotsFired', 'bullets', 'bind', 'trancePick']) ok(!(key in s0), `no ${key}`);
  eq(s0.hp, { current: 45, temp: 0, max: 45 });
  eq(s0.coins.gp, 106);
});

test('Bard Play tab', () => {
  const h = renderPlay(c, s0, {});
  for (const t of [
    'Spell · Starry Wisp', 'd20 +7', '2d8 radiant', '60 ft · target sheds dim light, can\'t be Invisible',
    'Key spells', 'Healing Word', 'Bonus Action · 2d4 + 4', 'Command', 'Wis save DC 15', 'Silvery Barbs', 'Reaction',
    'Spell slots', 'Level 1', 'Level 2', 'Level 3', 'Bardic Insp. d8', 'Built for Success', 'Second Skin', 'Performance of Creation',
    'Mote: check, roll the die twice · attack, thunder (Con save DC 15) · save, temp HP die + 4',
    'Hit dice 6d8 + 2', 'Size</div><b>S</b>', 'Performance +10 ●●', 'save +7 ●',
  ]) ok(h.includes(t), t);
  for (const t of ['Sneak Attack', 'Assisted Aim', 'Reload', 'Steady Aim', 'Other attacks', 'Darkvision', 'label">Size S']) ok(!h.includes(t), `no ${t}`);
});

test('Bard Features, Checks and Gear', () => {
  const f = renderFeatures(c);
  for (const t of ['Specialized Design', 'Mass Healing Word',
    'Armored Casing', 'Mote of Potential', 'Performance of Creation', 'Actor', 'Wis (Insight) DC 15', 'Second Skin', 'Cha save DC 16', 'up to 120 gp, Large', 'Animating Performance', 'Font of Inspiration']) ok(f.includes(t), t);
  ok(!f.includes('Sharp Eye:'), 'Sharp Eye not taken');
  const ch = renderChecks(c, s0);
  for (const t of ['Disguise kit', "Tinker's tools", "Weaver's tools", 'Harp', 'Lute', 'Viol', 'Deception</span><span>+5', 'Common, Dwarvish, Halfling']) ok(ch.includes(t), t);
  const g = renderGear(c, s0);
  for (const t of ['Lute (spellcasting focus)', 'Disguise kit', 'Manacles', 'Shovel', '3 vials', 'value="106"']) ok(g.includes(t), t);
});

test('Bard long rest restores slots and uses', () => {
  let s = s0;
  for (const id of ['slot1', 'slot2', 'inspiration', 'creation']) s = reduce(s, { type: 'toggleUse', id, index: 0 }, c).state;
  const o = reduce(s, { type: 'longRest' }, c);
  ok(Object.values(o.state.uses).every((u) => u.every((x) => !x)), 'all back');
});

test('Bard and Dyme backups do not cross', () => {
  let msg = '';
  try { parseBackup(exportBackup(defaultState(DYME), new Date(), DYME).text, c); } catch (e) { msg = e.message; }
  eq(msg, 'Not an Autognome Bard backup file');
});

test('Bard mounts and saves under its own key', () => {
  const storage = mem();
  const { root } = mountFresh({ character: c, storage });
  click(root, 'use', 'slot1:0');
  ok(JSON.parse(storage.getItem('autognome-sheet/state')).uses.slot1[0], 'bard save written');
  ok(storage.getItem('dyme-sheet/state') === null, 'Dyme save untouched');
  eq(text(root, '#hp'), '45');
});

test('spell slots sit in their own panel, not under Daily uses', () => {
  const el = document.createElement('div');
  el.innerHTML = renderPlay(c, s0, {});
  const slots = el.querySelector('[data-box="slots"]');
  ok(slots && slots.querySelectorAll('[data-action="use"]').length === 10, 'four level 1, three level 2 and three level 3 dots');
  ok(!el.querySelectorAll('.play > .col')[2].textContent.includes('Level 1'), 'not in the right column');
});

// Spells tab: a spellbook by level, numbers worked out from the build.

const order = (h) => [...h.matchAll(/data-spell="([^"]+)"/g)].map((m) => m[1]);

test('the bard gets separate Features and Spells tabs; the others keep theirs', () => {
  const h = renderHeader(c, s0, 'play');
  ok(h.includes('>Features<') && h.includes('data-arg="spells"'), 'bard: Features + Spells');
  for (const other of [SNIPER, DYME]) {
    const o = renderHeader(other, defaultState(other), 'play');
    ok(o.includes('Features and spells') && !o.includes('data-arg="spells"'), `${other.name} unchanged`);
  }
  const f = renderFeatures(c);
  ok(!f.includes('data-spell=') && !f.includes('Spellcasting ·'), 'spells and spellcasting moved off Features');
});

test('Spells tab: spellcasting line, levels with slot dots, casting-time order', () => {
  const h = renderSpells(c, s0);
  ok(h.includes('Charisma · save DC 15 · spell attack +7 · slots: Level 1 ×4, Level 2 ×3, Level 3 ×3'), 'spellcasting line on top');
  for (const t of ['Cantrips', 'Level 1', 'Level 2', 'Level 3']) ok(h.includes(`>${t}<`), t);
  ok(h.includes('data-arg="slot1:3"') && h.includes('data-arg="slot2:2"') && h.includes('data-arg="slot3:2"'), 'slot dots on the level headers');
  eq(order(h), ['Prestidigitation', 'Starry Wisp', 'Mending', 'Command', 'Creeping Touch', 'Healing Word',
    'Feather Fall', 'Silvery Barbs', 'Alter Self', 'Enlarge/Reduce', 'Silence', 'Dispel Magic', 'Feign Death', 'Hypnotic Pattern']);
});

test('Spells tab: stat lines, worked numbers, upcast and tags', () => {
  const h = renderSpells(c, s0);
  for (const t of [
    'Bonus Action · 60 ft', 'V · Instantaneous', '2d4 + 4', 'Upcast: +2d4 per slot level above 1',
    'Wis save DC 15', 'Upcast: +1 creature per slot level above 1', 'Spell attack +7, 2d8 radiant',
    'Cantrip: 2d8 at level 5, 3d8 at 11, 4d8 at 17', 'Concentration', 'Ritual', 'V, S, M (a pinch of graveyard dirt)', 'Cha check +4, DC 10 + its level',
    'Second Skin: free 1 per long rest, no Concentration',
  ]) ok(h.includes(t), t);
});

test('no unfilled number placeholders anywhere on the bard sheet', () => {
  const all = renderPlay(c, s0, {}) + renderFeatures(c) + renderSpells(c, s0) + renderChecks(c, s0) + renderCompanions(c, s0);
  ok(!/\{[^}]*\}/.test(all), all.match(/\{[^}]*\}/)?.[0] ?? 'none');
});

test('worked numbers follow the build: Cha 20 makes DC 16 and +8 everywhere', () => {
  const cha20 = { ...c, abilities: { ...c.abilities, cha: 20 } };
  const all = renderPlay(cha20, s0, {}) + renderSpells(cha20, s0) + renderFeatures(cha20);
  for (const t of ['Wis save DC 16', '2d4 + 5', 'Con save DC 16', 'Spell attack +8', 'Wis (Insight) DC 16', 'Cha check +5']) ok(all.includes(t), t);
  ok(!all.includes('DC 15'), 'no stale DC 15');
});

test('a slot spent on the Spells tab shows on Play', () => {
  const storage = mem();
  const { root } = mountFresh({ character: c, storage });
  click(root, 'tab', 'spells');
  click(root, 'use', 'slot1:0');
  click(root, 'tab', 'play');
  ok(!root.querySelector('[data-arg="slot1:0"]').classList.contains('on'), 'Play shows the slot spent');
  ok(JSON.parse(storage.getItem('autognome-sheet/state')).uses.slot1[0], 'saved');
});

test('Bardic Inspiration uses follow the Cha modifier', () => {
  const cha20 = { ...c, abilities: { ...c.abilities, cha: 20 } };
  const insp = c.resources.find((r) => r.id === 'inspiration');
  eq([d.resourceMax(c, insp), d.resourceMax(cha20, insp)], [4, 5]);
  ok(renderFeatures(cha20).includes('5 uses, all back on a short or long rest'), 'text agrees with the dots');
});

test('Font of Inspiration: a short rest restores Bardic Inspiration, not slots', () => {
  let s = s0;
  for (const id of ['inspiration', 'slot1']) s = reduce(s, { type: 'toggleUse', id, index: 0 }, c).state;
  const o = reduce(s, { type: 'shortRest' }, c).state;
  ok(o.uses.inspiration.every((x) => !x), 'inspiration back');
  ok(o.uses.slot1[0], 'slot still spent');
});

test('a level 5 save keeps its damage and spent slots after the level 6 update', () => {
  const old = JSON.stringify({ ...s0, lastSeenBuild: 3, companions: undefined, hp: { current: 20, temp: 0, max: 38 }, uses: { ...s0.uses, slot3: [true, true], animating: undefined } });
  const storage = mem();
  storage.setItem('autognome-sheet/state', old);
  const { root } = mountFresh({ character: c, storage });
  eq(text(root, '#hp'), '27', '20 of 38 becomes 27 of 45');
  const saved = JSON.parse(storage.getItem('autognome-sheet/state'));
  eq([saved.uses.slot3, saved.uses.animating, saved.companions.item], [[true, true, false], [false], { current: 40, temp: 0, max: 40 }], 'new slot unspent, item ready');
});

test('a level 4 save keeps everything the player typed', () => {
  const old = { ...s0, gear: { equipped: ['My cloak'], pack: ['Chalk'] }, notes: { ...s0.notes, bio: 'Clockwork', session: 'Met Kueg' }, coins: { ...s0.coins, gp: 12 } };
  const storage = mem();
  storage.setItem('autognome-sheet/state', JSON.stringify(old));
  const { app } = mountFresh({ character: c, storage });
  const s = app.getState();
  eq([s.gear.equipped, s.gear.pack, s.notes.bio, s.notes.session, s.coins.gp], [['My cloak'], ['Chalk'], 'Clockwork', 'Met Kueg', 12]);
});

test('Companions tab: the Dancing Item with worked numbers and its own free use', () => {
  const { root } = mountFresh({ character: c, storage: mem() });
  ok(!root.querySelector('[data-arg="animating:0"]'), 'not under Daily uses');
  click(root, 'tab', 'companions');
  const card = root.querySelector('[data-companion="item"]');
  eq(text(root, '[data-companion="item"] [data-hp]'), '40 / 40');
  for (const t of ['AC16', '+7, 5 ft, a target you can see, 1d10 + 3 force', 'Str 18', 'Bardic Inspiration commands it too']) ok(card.textContent.includes(t), t);
  ok(card.querySelector('[data-arg="animating:0"]'), 'free use on the card');
});
