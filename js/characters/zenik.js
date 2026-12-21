// Build data for Zenik, the Hexblood Monk (Warrior of Shadow). Claude edits this on level-ups; the app never does.
// Every number shown on the sheet must match Characters/Zenik.md.
export const ZENIK = {
  buildVersion: 1,
  id: 'zenik',
  // Saves, backups and the storage probe live under this name. Never change it: saved data would be lost.
  storageId: 'zenik-sheet',
  label: 'Zenik',
  name: 'Zenik',
  level: 3,
  classLine: 'Monk 3 (Warrior of Shadow) · level 3',
  classes: { monk: 3 },

  abilities: { str: 8, dex: 17, con: 14, int: 8, wis: 16, cha: 10 },
  saveProf: ['str', 'dex'],
  skillProf: ['acrobatics', 'survival', 'stealth', 'insight'],
  expertise: [],
  // Order of the "Your skills" strip on the Play tab.
  playSkills: ['stealth', 'acrobatics', 'insight', 'survival', 'perception', 'athletics'],
  tools: [
    { id: 'tinker', name: "Tinker's tools", ability: 'dex', use: 'assemble a Tiny item composed of scrap, which falls apart in 1 minute (DC 20)' },
    { id: 'weaver', name: "Weaver's tools", ability: 'dex', use: 'mend a tear in clothing (DC 10), or sew a Tiny design (DC 10)' },
  ],

  // Unarmored Defense: 10 + Dex + Wis.
  ac: 16,
  // Unarmored Movement: 30 + 10.
  speed: 40,
  size: 'M',
  // Hexblood 60 + Shadow Arts 60.
  darkvision: 120,
  // Fixed average: 8 + 2 at level 1, then 5 + 2 per level.
  hp: { max: 24, hitDice: [{ die: 8, count: 3 }] },
  rangedBonus: 0,
  // Hex Magic and Shadowy Figments use Wisdom, the same as the Focus save DC (8 + Wis + PB).
  spellcasting: { ability: 'wis', label: 'Hex Magic · Shadow Arts', summary: 'Wisdom · save DC {dc} · spell attack {atk} · no spell slots' },

  attacks: [
    {
      id: 'shot', name: 'Unarmed Strike', kind: 'melee', ability: 'dex', die: '1d6', damageType: 'bludgeoning', main: true,
      reach: 5, note: 'Martial Arts d6 · Hex +1d6 necrotic',
      extraLine: 'Grapple or Shove DC {dc:dex} · Focus DC {dc}',
    },
    { id: 'bonusStrike', name: 'Unarmed Strike, Bonus Action', reach: 5, kind: 'melee', ability: 'dex', die: '1d6' },
    { id: 'flurry', name: 'Flurry of Blows ×2, 1 FP', reach: 5, kind: 'melee', ability: 'dex', die: '1d6' },
    // Retractable baton with Light Hammer stats (Light, Thrown 20/60); a Monk weapon, so it uses the Martial Arts die.
    { id: 'baton', name: 'Pipe-baton, thrown 20/60', reach: 5, kind: 'melee', ability: 'dex', die: '1d6' },
    // Simple ranged, so not a Monk weapon: its own 1d4 (Finesse, Dex).
    { id: 'dart', name: 'Dart, 20/60', kind: 'ranged', ability: 'dex', die: '1d4', range: [20, 60] },
  ],

  resources: [
    { id: 'focus', name: 'Focus Points', max: 'level', recharge: 'short' },
    { id: 'metabolism', name: 'Uncanny Metabolism', max: 1, recharge: 'long' },
    { id: 'portalStep', name: 'Portal Step', max: 'prof', recharge: 'long' },
    { id: 'hex', name: 'Hex (free)', max: 1, recharge: 'long' },
    { id: 'disguiseSelf', name: 'Disguise Self (free)', max: 1, recharge: 'long' },
    { id: 'eerieToken', name: 'Eerie Token', max: 1, recharge: 'long' },
  ],
  // One line under the daily uses on the Play tab.
  playNote: 'Deflect −1d10 + 6 · redirect 2d6 + 3 (1 FP)',

  spells: [
    {
      name: 'Minor Illusion', meta: 'cantrip · action · 30 ft · Shadowy Figments',
      text: 'A sound or an image in a 5-ft cube for 1 minute · seeing through it: Study action, Int (Investigation) DC {dc}',
    },
    {
      name: 'Hex', meta: 'level 1 · Bonus Action · 90 ft · Concentration, 1 hour · free 1 per long rest',
      text: '+1d6 necrotic on your hits against the target · it has Disadvantage on checks with one ability you choose',
    },
    {
      name: 'Disguise Self', meta: 'level 1 · action · self · 1 hour · free 1 per long rest',
      text: 'Change your look, clothes and gear · seeing through it: Study action, Int (Investigation) DC {dc}',
    },
    {
      name: 'Darkness', meta: 'level 2 · action · 60 ft · Concentration, 10 minutes · 1 Focus Point',
      text: 'A 15-ft-radius sphere of magical Darkness · you see inside it · at the start of each of your turns, move it to a space within 60 ft · one Concentration at a time: ends Hex',
    },
  ],
  features: [
    { name: 'Martial Arts', text: 'Martial Arts die d6 · Bonus Action Unarmed Strike · Dex for attacks, damage and grapple or shove DC · no armor, no Shield' },
    { name: 'Unarmored Defense · Movement', text: 'AC 10 + Dex + Wis · +10 ft speed' },
    { name: "Monk's Focus", text: '3 Focus Points, all back on a short or long rest · Focus save DC {dc}' },
    { name: 'Flurry of Blows', text: '1 FP: two Unarmed Strikes as a Bonus Action' },
    { name: 'Patient Defense', text: 'Bonus Action Disengage · 1 FP: Disengage and Dodge' },
    { name: 'Step of the Wind', text: 'Bonus Action Dash · 1 FP: Disengage and Dash, jump distance doubled this turn' },
    { name: 'Uncanny Metabolism', text: 'When you roll Initiative: regain all Focus Points and heal 1d6 + 3 · 1 per long rest' },
    { name: 'Deflect Attacks', text: 'Reaction when hit by bludgeoning, piercing or slashing: reduce the damage by 1d10 + 6 · reduced to 0: 1 FP to redirect, Dex save DC {dc} or 2d6 + {mod:dex} (within 5 ft for melee, 60 ft for ranged)' },
    { name: 'Shadow Arts', text: 'Darkness for 1 FP, no components, you see inside it and move it 60 ft each turn · Darkvision +60 ft · Minor Illusion (Wis)' },
    { name: 'Hexblood', text: 'Fey · Medium · Darkvision 60 ft · Hex Magic: Disguise Self and Hex always prepared, each free 1 per long rest (Wis)' },
    { name: 'Eerie Token', text: 'Bonus Action, 1 per long rest: a hair or nail token until a long rest · Magic action: 25-word telepathic message to its holder within 10 miles · Magic action: see and hear through it for 1 minute (then it is destroyed)' },
    { name: 'Portal Jumper (feat)', text: 'Resistance to psychic · Portal Step: spend 15 ft of movement to teleport 15 ft to a space you can see, once per turn, {pb} per long rest' },
  ],
  bonusActions: [
    { name: 'Unarmed Strike', text: 'Martial Arts' },
    { name: 'Flurry of Blows', text: '1 FP: two Unarmed Strikes' },
    { name: 'Patient Defense', text: 'Disengage · 1 FP: Disengage and Dodge' },
    { name: 'Step of the Wind', text: 'Dash · 1 FP: Disengage and Dash, double jump' },
    { name: 'Hex', text: 'free 1 per long rest' },
    { name: 'Potion of Healing', text: 'drink or give one within 5 ft: 2d4 + 2' },
    { name: 'Eerie Token', text: 'make the token, 1 per long rest' },
  ],
  dmRulings: [
    'Matchless Pipe-baton: retractable baton with Light Hammer stats (Light, Thrown 20/60), a Monk weapon',
    'Hex and Minor Illusion: carried Material components, no Component Pouch (DM to confirm)',
  ],
  // Last line of the abilities box on the Play tab.
  traitsLine: 'Fey · Resistance to psychic · Darkvision 120 ft',
  languages: 'Common, Elvish, Common Sign Language',
  armorWeapons: 'Armor: none · Weapons: simple, martial with the Light property',
  nextLevel: 'Next level: Monk 4 adds Slow Fall and a feat (plan: Grappler, Dex 18)',

  gearDefaults: {
    equipped: ['Matchless Pipe-baton', '20 darts', 'Devil Mask', "Traveler's clothes", 'Backpack'],
    pack: [
      'Black Ghost Orchid Seed',
      '2 Potions of Healing (Bonus Action, 2d4 + 2)',
      '2 Acid (replaces an attack, 20 ft, Dex save DC 13, 2d6 acid)',
      '5 Theki Root, 2 Wildroot',
      "Tinker's tools, Weaver's tools",
      "Healer's kit, Climber's kit",
      'Hooded lantern, oil (5 flasks)',
      'Grappling hook, 20 iron spikes, 2 manacles, 2 nets',
      'Caltrops (2 bags), ball bearings, string and bell',
      'Bedroll, signal whistle, 2 perfume',
      'Spell components: petrified eye of a newt (Hex), bit of fleece (Minor Illusion)',
      'Fine clothes, cold-weather clothing, desert clothing',
    ],
  },
  coinDefaults: { cp: 0, sp: 0, ep: 0, gp: 100, pp: 0 },
  legacyDefaults: [],
  attunementSlots: 3,
};
