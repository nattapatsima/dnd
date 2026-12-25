// Zenik, the Hexblood Monk (Warrior of Shadow): every number here must match Characters/Zenik.md.
import { test, eq, ok } from './runner.js';
import { mem, mountFresh, click } from './helpers.js';
import { reduce } from '../js/state.js';
import { ZENIK as c } from '../js/characters/zenik.js';
import { DYME } from '../js/characters/dyme.js';
import * as d from '../js/derive.js';
import { defaultState } from '../js/state.js';
import { migrateState } from '../js/storage.js';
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
  for (const id of ['shot', 'bonusStrike']) {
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
  for (const want of ['24</span>', 'Darkvision', '120 ft', 'Unarmed Strike or Pipe-baton', 'baton thrown 20/60 · Unarmed: Grapple (free hand) or Shove DC 13', 'baton thrown 20/60']) {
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
  eq(root.querySelector('.title b').textContent, 'Morok Zenovich Nikolov', 'name shown');
});

test('Zenik: the Features tab gives the codename', () => {
  const { root } = mountFresh({ character: c });
  click(root, 'tab', 'features');
  const entry = [...root.querySelectorAll('.feature')].find((f) => f.textContent.startsWith('Codename'));
  ok(entry && entry.textContent.includes('Zenik'), 'codename entry');
});

test('Zenik: a sheet saved before the new name keeps its table state; a typed name wins', () => {
  const before = { ...defaultState(c), lastSeenBuild: 3 };
  before.hp.current = 11;
  before.coins.gp = 42;
  before.gear.pack.push('Stolen ledger');
  const open = (state) => mountFresh({ character: c, storage: mem({ 'zenik-sheet/state': JSON.stringify(state) }) });
  const { root, storage } = open(before);
  const after = JSON.parse(storage.getItem('zenik-sheet/state'));
  eq([after.hp.current, after.coins.gp, after.gear.pack.at(-1)], [11, 42, 'Stolen ledger'], 'table state kept');
  eq(root.querySelector('.title b').textContent, 'Morok Zenovich Nikolov', 'new name on an old save');
  ok(root.querySelector('#message').textContent.includes(`Updated to v${c.buildVersion}`), 'update notice');
  const typed = open({ ...before, notes: { ...before.notes, name: 'The Major' } });
  eq(typed.root.querySelector('.title b').textContent, 'The Major', 'typed name');
});

test('Zenik: a backup made before the new name still imports', () => {
  const old = defaultState(c);
  old.coins.gp = 42;
  const back = parseBackup(exportBackup(old, new Date(), { ...c, name: 'Zenik', buildVersion: 3 }).text, c);
  eq(back.coins.gp, 42);
});

test('Zenik: Focus panel holds the points and what they buy', () => {
  const h = renderPlay(c, s0, {});
  const focus = h.slice(h.indexOf('data-box="focus"'), h.indexOf('</section>', h.indexOf('data-box="focus"')));
  for (const want of ['Focus · save DC 13', 'data-arg="focus:2"', 'on Initiative: all FP back, heal 1d6 + 3', 'Darkness, 1 FP', 'Concentration · 15-ft sphere',
    'Flurry of Blows, 1 FP', '2 Unarmed Strikes, +5, 1d6 + 3 each', 'Patient Defense', 'Step of the Wind',
    'Deflect Attacks', '−1d10 + 6', 'Dex DC 13 or 2d6 + 3']) ok(focus.includes(want), want);
  const daily = h.slice(h.indexOf('Daily uses'));
  ok(!daily.includes('data-arg="focus:0"'), 'Focus Points left Daily uses');
  ok(daily.includes('data-arg="metabolism:0"'), 'Uncanny Metabolism dot stays in Daily uses');
  ok(daily.includes('Portal Step') && daily.includes('Eerie Token'), 'other uses stay');
  ok(!h.includes('Flurry of Blows ×2'), 'Flurry row left Other attacks');
});

test('Zenik: one gear item per line, uses in brackets', () => {
  const { equipped, pack } = c.gearDefaults;
  // "Clothing, cold weather" is the item's own name (IDRotF p20); no other name has a comma.
  for (const line of [...equipped, ...pack]) {
    const name = line.split(' (')[0];
    ok(name === 'Clothing, cold weather' || !name.includes(','), `one item: ${line}`);
  }
  ok(pack.some((l) => l.startsWith('Perfume ×3 (1 hour: Advantage on Persuasion')), 'perfume use');
  ok(pack.some((l) => l.startsWith('Rope ×2 (')), 'rope bought');
  ok(equipped.some((l) => l.startsWith('Devil Mask (Disadvantage')), 'mask use');
});

test("Zenik: an untouched build-1 gear list updates; an edited one is kept", () => {
  const old = c.legacyDefaults[0].gear;
  const saved = (gear) => ({ ...JSON.parse(JSON.stringify(defaultState(c))), version: 5, buildVersion: 1, gear });
  eq(migrateState(saved(old), c).gear, c.gearDefaults, 'untouched: new lists');
  const build4 = c.legacyDefaults[1].gear;
  ok(build4.pack.includes('Rope (Utilize: tie a knot, DC 10 Sleight of Hand · bind a Grappled creature, escape DC 15 Acrobatics)'), 'build 4 list kept as it was');
  eq(migrateState(saved(build4), c).gear, c.gearDefaults, 'untouched build 4: new lists');
  const build5 = c.legacyDefaults[2].gear;
  ok(build5.pack.some((l) => l.startsWith('Manacles ×2 (')), 'build 5 list kept as it was');
  eq(migrateState(saved(build5), c).gear, c.gearDefaults, 'untouched build 5: new lists');
  const build6 = c.legacyDefaults[3].gear;
  ok(!build6.equipped.some((l) => l.startsWith('Dagger')), 'build 6 had no Dagger');
  eq(migrateState(saved(build6), c).gear, c.gearDefaults, 'untouched build 6: new lists');
  const build7 = c.legacyDefaults[4].gear;
  ok(['Black Ghost Orchid Seed (', 'Acid ×2 (', 'Perfume ×2 (', 'Petrified eye of a newt (', 'Bit of fleece ('].every((n) => build7.pack.some((l) => l.startsWith(n))), 'build 7 list kept as it was');
  eq(migrateState(saved(build7), c).gear, c.gearDefaults, 'untouched build 7: new lists');
  const build8 = c.legacyDefaults[5].gear;
  ok(build8.equipped.some((l) => l.startsWith('Dart ×20 (')), 'build 8 had 20 Darts');
  ok(build8.pack.includes('String (10 ft · tripwire with the Bell)') && build8.pack.some((l) => l.startsWith('Oil ×5 (')) && !build8.pack.some((l) => l.startsWith('Dice Set')), 'build 8 list kept as it was');
  eq(migrateState(saved(build8), c).gear, c.gearDefaults, 'untouched build 8: new lists');
  const edited = { equipped: old.equipped, pack: [...old.pack, 'Stolen ledger'] };
  eq(migrateState(saved(edited), c).gear.pack.at(-1), 'Stolen ledger', 'edited: kept');
});

test('Zenik: the Hex chip adds 1d6 necrotic to every attack line, and a long rest clears it', () => {
  ok(!renderPlay(c, s0, {}).includes('necrotic'), 'off: no Hex damage');
  ok(renderPlay(c, s0, {}).includes('data-arg="hex" aria-pressed="false"'), 'Hex chip shown');
  const on = reduce(s0, { type: 'toggle', key: 'hex' }, c).state;
  const h = renderPlay(c, on, {});
  ok(h.includes('1d6 + 3 bludgeoning + 1d6 necrotic'), 'main card');
  ok(h.includes('+5 · 1d6+3+1d6') && h.includes('+5 · 1d4+3+1d6'), 'other attacks');
  ok(!reduce(on, { type: 'longRest' }, c).state.toggles.hex, 'long rest ends Hex');
  eq(on.uses.hex, s0.uses.hex, 'the chip spends no use');
});

test('Zenik: Hex picks the ability for Disadvantage; it is kept, and cleared by a long rest', () => {
  eq(s0.hexAbility, '');
  ok(!renderPlay(c, s0, {}).includes('data-hex-ability'), 'no picker while Hex is off');
  let s = reduce(s0, { type: 'toggle', key: 'hex' }, c).state;
  ok(renderPlay(c, s, {}).includes('Disadv. on…'), 'picker shows with Hex on');
  s = reduce(s, { type: 'setHexAbility', ability: 'wis' }, c).state;
  ok(renderPlay(c, s, {}).includes('<option value="wis" selected>Disadv. Wis checks</option>'), 'Wis picked');
  eq(reduce(s, { type: 'setHexAbility', ability: 'luck' }, c).state.hexAbility, '', 'unknown ability refused');
  eq(migrateState(JSON.parse(JSON.stringify(s)), c).hexAbility, 'wis', 'kept across reloads');
  eq(reduce(s, { type: 'longRest' }, c).state.hexAbility, '', 'long rest clears it');
});

test('Zenik: choosing on the page saves the Hex ability', () => {
  const storage = mem();
  const { root } = mountFresh({ character: c, storage });
  click(root, 'toggle', 'hex');
  const pick = root.querySelector('[data-hex-ability]');
  pick.value = 'str';
  pick.dispatchEvent(new Event('change', { bubbles: true }));
  eq(JSON.parse(storage.getItem('zenik-sheet/state')).hexAbility, 'str');
});

test('Zenik: the Hold a foe table says who rolls, and its numbers follow the build', () => {
  const rows = (build) => {
    const box = document.createElement('div');
    box.innerHTML = renderPlay(build, defaultState(build), {});
    return [...box.querySelectorAll('[data-box="hold"] tr')].map((tr) => [...tr.children].map((td) => td.textContent));
  };
  eq(rows(c), [
    ['Hold a foe', '* Utilize, once held', 'Foe escapes'],
    ['Net, 15 ft', 'Foe: Dex save 13', 'Ath 10/AC 10, 5 HP'],
    ['Grapple', 'Foe: Str/Dex save 13', 'Ath/Acro 13'],
    ['Rope*', 'You: SoH +3 vs 10', 'Acro 15/Ath 20'],
    ['Manacles*', 'You: SoH +3 vs 13', 'SoH 20/Ath 25'],
  ]);
  const next = rows({ ...c, abilities: { ...c.abilities, dex: 18 } });
  eq([next[1][1], next[2][2], next[3][1]], ['Foe: Dex save 14', 'Ath/Acro 14', 'You: SoH +4 vs 10'], 'Dex 18');
  ok(!renderPlay(DYME, defaultState(DYME), {}).includes('data-box="hold"'), 'only on builds that have it');
});
