// Pure functions that turn build data (js/character.js) into the numbers the sheet shows.
import { TRANCE_TOOLS, TRANCE_WEAPONS } from './trance-options.js';

export const SKILLS = {
  athletics: { name: 'Athletics', ability: 'str' },
  acrobatics: { name: 'Acrobatics', ability: 'dex' },
  sleightOfHand: { name: 'Sleight of Hand', ability: 'dex' },
  stealth: { name: 'Stealth', ability: 'dex' },
  arcana: { name: 'Arcana', ability: 'int' },
  history: { name: 'History', ability: 'int' },
  investigation: { name: 'Investigation', ability: 'int' },
  nature: { name: 'Nature', ability: 'int' },
  religion: { name: 'Religion', ability: 'int' },
  animalHandling: { name: 'Animal Handling', ability: 'wis' },
  insight: { name: 'Insight', ability: 'wis' },
  medicine: { name: 'Medicine', ability: 'wis' },
  perception: { name: 'Perception', ability: 'wis' },
  survival: { name: 'Survival', ability: 'wis' },
  deception: { name: 'Deception', ability: 'cha' },
  intimidation: { name: 'Intimidation', ability: 'cha' },
  performance: { name: 'Performance', ability: 'cha' },
  persuasion: { name: 'Persuasion', ability: 'cha' },
};

export const abilityMod = (score) => Math.floor((score - 10) / 2);
export const profBonus = (level) => Math.ceil(level / 4) + 1;
// Negative numbers use a real minus sign (U+2212), as in the approved layout.
export const fmt = (n) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`);

const mod = (c, ability) => abilityMod(c.abilities[ability]);
const prof = (c) => profBonus(c.level);

export function saveBonus(c, ability) {
  return mod(c, ability) + (c.saveProf.includes(ability) ? prof(c) : 0);
}

export function skillBonus(c, id) {
  const times = c.expertise.includes(id) ? 2 : c.skillProf.includes(id) ? 1 : 0;
  // Jack of All Trades (Bard): half proficiency, rounded down, on skills without proficiency.
  const jack = times === 0 && c.jackOfAllTrades ? Math.floor(prof(c) / 2) : 0;
  return mod(c, SKILLS[id].ability) + times * prof(c) + jack;
}

export function skillMark(c, id) {
  if (c.expertise.includes(id)) return '●●';
  return c.skillProf.includes(id) ? '●' : '';
}

export const passive = (c, id) => 10 + skillBonus(c, id);

export function toolBonus(c, id) {
  const tool = c.tools.find((t) => t.id === id) ?? TRANCE_TOOLS.find((t) => t.id === id);
  return mod(c, tool.ability) + prof(c);
}

// The Trance second pick: { weapon } or { tool } or {} when nothing is picked.
export function tranceChoice(id) {
  const weapon = TRANCE_WEAPONS.find((w) => w.id === id);
  if (weapon) return { weapon };
  const tool = TRANCE_TOOLS.find((t) => t.id === id);
  return tool ? { tool } : {};
}

// Tools shown on the Checks tab: the build's own plus a Trance tool.
export const toolsWithTrance = (c, state) => [...c.tools, ...(tranceChoice(state.trancePick).tool ? [tranceChoice(state.trancePick).tool] : [])];

// Other attacks on the Play tab: the build's own plus a Trance weapon.
export function otherAttacks(c, state) {
  const others = c.attacks.filter((a) => !a.main);
  const { weapon } = tranceChoice(state.trancePick);
  if (!weapon) return others;
  const name = weapon.range && weapon.kind === 'melee' ? `${weapon.name} (Trance), thrown ${weapon.range.join('/')}` : `${weapon.name} (Trance)`;
  return [...others, { id: `trance-${weapon.id}`, name, kind: weapon.kind, ability: weapon.ability, die: weapon.die, range: weapon.range }];
}

// Shadow Bind effects for the current state.
export const coldStrikeBonus = (c, state) => (c.shadowBind && state.bind === 'cold' ? prof(c) : 0);
export const coverBonus = (c, state) => (c.shadowBind && state.bind === 'cover' && state.toggles.moved ? 2 : 0);

// Magic items the character makes (Victor): the ones that are on, and what they add.
export const madeItems = (c, state) => (c.magicItems?.items ?? []).filter((i) => state.items.includes(i.id));
export const acNow = (c, state) => c.ac + coverBonus(c, state) + madeItems(c, state).reduce((n, i) => n + (i.ac ?? 0), 0);
export const itemDamage = (c, state, attack) => madeItems(c, state).find((i) => i.id === attack.boostedBy)?.damage ?? 0;
export const attunedCount = (c, state) => madeItems(c, state).filter((i) => i.attune).length;

// A companion's maximum HP follows the character's level.
export const companionMax = (c, companion) => companion.hp.base + companion.hp.perLevel * c.level;

export const spellAttack = (c) => mod(c, c.spellcasting.ability) + prof(c);
export const spellDC = (c) => 8 + spellAttack(c);

export const sneakDice = (c) => `${Math.ceil(c.classes.rogue / 2)}d6`;

// Ferocious Strike's extra dice by character level.
export function cantripDice(level) {
  if (level >= 17) return 4;
  if (level >= 11) return 3;
  if (level >= 5) return 2;
  return 1;
}

export function resourceMax(c, resource) {
  if (resource.max === 'level') return c.level;
  if (resource.max === 'prof') return profBonus(c.level);
  // 'mod:cha': an ability modifier, at least 1 (e.g. Bardic Inspiration uses).
  const ability = /^mod:(str|dex|con|int|wis|cha)$/.exec(resource.max ?? '');
  if (ability) return Math.max(1, abilityMod(c.abilities[ability[1]]));
  return resource.max;
}

// Assisted Aim and rangedBonus (Archery) only apply to ranged weapons, not thrown melee weapons.
export function toHit(c, attack, { assistedAim = false } = {}) {
  const rangedExtra = attack.kind === 'ranged' ? c.rangedBonus + (assistedAim ? (c.assistedAimBonus ?? 1) : 0) : 0;
  return mod(c, attack.ability) + prof(c) + rangedExtra;
}

// Assisted Aim doubles a ranged weapon's normal and long range.
export function rangeText(attack, { assistedAim = false } = {}) {
  const k = assistedAim && attack.kind === 'ranged' ? 2 : 1;
  return `${attack.range[0] * k} / ${attack.range[1] * k} ft`;
}

// bonus: a flat extra on the damage roll, such as a magic item's (itemDamage).
export function damageText(c, attack, { compact = false, bonus = 0 } = {}) {
  const m = (attack.noModDamage ? Math.min(0, mod(c, attack.ability)) : mod(c, attack.ability)) + bonus;
  const sign = m < 0 ? '−' : '+';
  const dice = [attack.die];
  // No (positive) ability modifier on the damage: the Light extra attack, and cantrips like Starry Wisp.
  if (attack.cantripDie && !attack.noModDamage) dice.push(`${cantripDice(c.level)}${attack.cantripDie}`);
  if (attack.noModDamage && m === 0) return compact ? dice.join('+') : dice.join(' + ');
  return compact ? `${dice.join('+')}${sign}${Math.abs(m)}` : `${dice.join(' + ')} ${sign} ${Math.abs(m)}`;
}

// Effect chips a build declares (Dyme: Steady Aim, Lengthened Strike, Burst of Speed; Zenik: Hex).
const EFFECT_KEYS = ['steadyAim', 'lengthened', 'burst', 'hex'];

// Extra damage on every attack hit while the Hex chip is on, e.g. '1d6 necrotic'.
export const hexDamage = (c, t) => (t.hex && c.effects?.hex ? c.effects.hex.damage : '');
export const effectKeys = (c) => EFFECT_KEYS.filter((key) => c.effects?.[key]);

// Either the Advantage chip or Steady Aim gives Advantage.
export const hasAdvantage = (toggles) => Boolean(toggles.advantage || toggles.steadyAim);

const burstBonus = (c, t) => (t.burst && c.effects?.burst ? c.effects.burst.speed : 0);

// Steady Aim sets Speed to 0, which beats Burst of Speed.
export const speedNow = (c, t) => (t.steadyAim ? 0 : c.speed + burstBonus(c, t));
export const climbNow = (c, t) => (t.steadyAim ? 0 : c.climb + burstBonus(c, t));

const lengthenedReach = (c) => c.effects?.lengthened?.reach ?? 0;
export const reachNow = (c, attack, t) => attack.reach + (t.lengthened ? lengthenedReach(c) : 0);

// The main melee attack's reach line, e.g. "15 ft · 10 on Opportunity Attacks · 25 with Lengthened Strike".
export function reachText(c, attack, t) {
  const extra = lengthenedReach(c);
  const oa = attack.oaReach === undefined ? '' : ` · ${attack.oaReach} on Opportunity Attacks`;
  if (t.lengthened && extra) return `${attack.reach + extra} ft with Lengthened Strike${oa}`;
  return `${attack.reach} ft${oa}${extra ? ` · ${attack.reach + extra} with Lengthened Strike` : ''}`;
}

// An attack row's name, with its current reach when it has one.
export const attackLabel = (c, attack, t) => (attack.reach ? `${attack.name}, ${reachNow(c, attack, t)} ft` : attack.name);

// Builds with spell slots get a Spells tab and a Spell slots panel.
export const hasSpellSlots = (c) => c.resources.some((r) => r.slot);

// Fill a build's number placeholders so typed text can never drift from the build. The one legend:
// {dc} spell save DC · {atk} spell attack · {mod} spellcasting modifier · {mod:cha} any ability modifier
// {dc:cha} 8 + that ability's modifier + proficiency · {pb} proficiency bonus · {halfpb} half of it, rounded down
// {13+pb} a number plus proficiency · {10+mod} a number plus the spellcasting modifier · {level} character level.
export function fillNumbers(c, text) {
  return String(text)
    .replace(/\{dc\}/g, () => String(spellDC(c)))
    .replace(/\{atk\}/g, () => fmt(spellAttack(c)))
    .replace(/\{mod\}/g, () => String(mod(c, c.spellcasting.ability)))
    .replace(/\{mod:(str|dex|con|int|wis|cha)\}/g, (_, ability) => String(mod(c, ability)))
    .replace(/\{dc:(str|dex|con|int|wis|cha)\}/g, (_, ability) => String(8 + mod(c, ability) + prof(c)))
    .replace(/\{skill:(\w+)\}/g, (_, id) => fmt(skillBonus(c, id)))
    .replace(/\{halfpb\}/g, () => String(Math.floor(prof(c) / 2)))
    .replace(/\{pb\}/g, () => String(prof(c)))
    .replace(/\{(\d+)\+pb\}/g, (_, n) => String(Number(n) + prof(c)))
    .replace(/\{(\d+)\+mod\}/g, (_, n) => String(Number(n) + mod(c, c.spellcasting.ability)))
    .replace(/\{level\}/g, () => String(c.level));
}
