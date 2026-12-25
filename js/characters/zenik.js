// Build data for Morok Zenovich Nikolov, codename Zenik, the Hexblood Monk (Warrior of Shadow). Claude edits this on level-ups; the app never does.
// Every number shown on the sheet must match Characters/Zenik.md.
export const ZENIK = {
  buildVersion: 9,
  id: 'zenik',
  // Saves, backups and the storage probe live under this name. Never change it: saved data would be lost.
  storageId: 'zenik-sheet',
  // The Home Screen app keeps the codename; the header shows the full name.
  label: 'Zenik',
  name: 'Morok Zenovich Nikolov',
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
      // The pipe-baton and an Unarmed Strike share every number (Martial Arts d6, Dex, bludgeoning).
      id: 'shot', name: 'Unarmed Strike or Pipe-baton', ref: 'Light Hammer|XPHB', martialArts: true,
      kind: 'melee', ability: 'dex', die: '1d6', damageType: 'bludgeoning', main: true,
      reach: 5, note: 'baton thrown 20/60 · Unarmed: Grapple (free hand) or Shove DC {dc:dex}',
    },
    { id: 'bonusStrike', name: 'Unarmed Strike, Bonus Action', noRef: 'Unarmed Strike, Martial Arts die', reach: 5, kind: 'melee', ability: 'dex', die: '1d6' },
    // Simple ranged, so not a Monk weapon: its own 1d4 (Finesse, Dex).
    { id: 'dart', name: 'Dart, 20/60', ref: 'Dart|XPHB', kind: 'ranged', ability: 'dex', die: '1d4', range: [20, 60] },
  ],

  // Hex chip on the attack card: +1d6 necrotic on every hit while it is on. It never spends a use.
  effects: { hex: { damage: '1d6 necrotic' } },

  resources: [
    // focus: shown in the Focus panel (middle column) instead of Daily uses.
    { id: 'focus', name: 'Focus Points', focus: true, max: 'level', recharge: 'short' },
    // Once per long rest, so it stays in Daily uses; the Focus panel says what it does.
    { id: 'metabolism', name: 'Uncanny Metabolism', max: 1, recharge: 'long' },
    { id: 'portalStep', name: 'Portal Step', max: 'prof', recharge: 'long' },
    { id: 'hex', name: 'Hex (free)', max: 1, recharge: 'long' },
    { id: 'disguiseSelf', name: 'Disguise Self (free)', max: 1, recharge: 'long' },
    { id: 'eerieToken', name: 'Eerie Token', max: 1, recharge: 'long' },
  ],
  // Focus panel on the Play tab: what Focus Points buy, with the numbers (PHB'24 p101-102, Shadow Arts p105).
  focusPanel: {
    title: 'Focus · save DC {dc}',
    items: [
      { name: 'Uncanny Metabolism', text: 'on Initiative: all FP back, heal 1d6 + 3' },
      { name: 'Darkness, 1 FP', text: 'Concentration · 15-ft sphere, you see in, moves 60 ft' },
      { name: 'Flurry of Blows, 1 FP', text: 'Bonus Action: 2 Unarmed Strikes, +5, 1d6 + 3 each' },
      { name: 'Patient Defense', text: 'Bonus Action Disengage · 1 FP: + Dodge' },
      { name: 'Step of the Wind', text: 'Bonus Action Dash · 1 FP: + Disengage, jump ×2' },
      { name: 'Deflect Attacks', text: 'Reaction −1d10 + 6 · at 0, 1 FP: Dex DC {dc} or 2d6 + {mod:dex}' },
    ],
  },

  // Hold a foe table on the Play tab: who rolls to hold it, then the foe's escape check (an action).
  // Ath = Athletics, Acro = Acrobatics, SoH = Sleight of Hand.
  // Net p227, Unarmed Strike p377, Grappling p367, Rope p228, Manacles p226 (PHB'24).
  holdPanel: {
    title: 'Hold a foe',
    note: '* Utilize, once held',
    items: [
      { name: 'Net, 15 ft', hold: 'Foe: Dex save {dc:dex}', escape: 'Ath 10/AC 10, 5 HP' },
      { name: 'Grapple', hold: 'Foe: Str/Dex save {dc:dex}', escape: 'Ath/Acro {dc:dex}' },
      { name: 'Rope*', hold: 'You: SoH {skill:sleightOfHand} vs 10', escape: 'Acro 15/Ath 20' },
      { name: 'Manacles*', hold: 'You: SoH {skill:sleightOfHand} vs 13', escape: 'SoH 20/Ath 25' },
    ],
  },

  spells: [
    {
      name: 'Minor Illusion', ref: 'Minor Illusion|XPHB', meta: 'cantrip · action · 30 ft · Shadowy Figments',
      text: 'A sound or an image in a 5-ft cube for 1 minute · seeing through it: Study action, Int (Investigation) DC {dc}',
    },
    {
      name: 'Hex', ref: 'Hex|XPHB', meta: 'level 1 · Bonus Action · 90 ft · Concentration, 1 hour · free 1 per long rest',
      text: '+1d6 necrotic on your hits against the target · it has Disadvantage on checks with one ability you choose',
    },
    {
      name: 'Disguise Self', ref: 'Disguise Self|XPHB', meta: 'level 1 · action · self · 1 hour · free 1 per long rest',
      text: 'Change your look, clothes and gear · seeing through it: Study action, Int (Investigation) DC {dc}',
    },
    {
      name: 'Darkness', ref: 'Darkness|XPHB', meta: 'level 2 · action · 60 ft · Concentration, 10 minutes · 1 Focus Point',
      text: 'A 15-ft-radius sphere of magical Darkness · you see inside it · at the start of each of your turns, move it to a space within 60 ft · one Concentration at a time: ends Hex',
    },
  ],
  features: [
    { name: 'Codename', text: 'Zenik, his old agency name' },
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
    'Matchless Pipe lights the Hooded Lantern, no Tinderbox',
    'Boot switchblade: a normal Dagger in a spring sheath made with Tinker\'s Tools',
    'Rope: tied with one hand while the other holds the grapple · one check binds both legs',
    'Fairy Trickster (level 4) and the 2014 items are allowed',
  ],
  // Last line of the abilities box on the Play tab.
  traitsLine: 'Fey · Resistance to psychic · Darkvision 120 ft',
  languages: 'Common, Elvish, Common Sign Language',
  armorWeapons: 'Armor: none · Weapons: simple, martial with the Light property',
  nextLevel: 'Next level: Monk 4 adds Slow Fall and a feat (Fairy Trickster, Dex 18)',

  // One item per line, its use in brackets (2024 text unless marked 2014).
  gearDefaults: {
    equipped: [
      'Matchless Pipe-baton (Light Hammer: 1d6 + 3 bludgeoning, thrown 20/60 · lights itself)',
      'Dagger (switchblade in the boot: 1d6 + 3 piercing, thrown 20/60)',
      'Dart ×21 (1d4 + 3 piercing, 20/60)',
      'Devil Mask (Disadvantage on Insight or Investigation checks to discern your identity or intentions)',
      "Traveler's Clothes",
      'Backpack (holds 30 lb)',
    ],
    pack: [
      'Black Ghost Orchid Seed ×2 (2014 · eaten: Feign Death, 1 hour · unwilling: Con save DC 16)',
      'Potion of Healing ×2 (Bonus Action, drink or give within 5 ft: 2d4 + 2)',
      'Acid (replaces an attack: 20 ft, Dex save DC 13 or 2d6 acid)',
      'Oil ×6 (replaces an attack: 20 ft, Dex save DC 13 or oiled, +5 fire if it takes fire within 1 min · Utilize: 5-ft square, lit: 5 fire · lantern: 6 hours)',
      'Net ×2 (replaces an attack: 15 ft, Dex save DC 13 or Restrained · escape: action, DC 10 Athletics, or destroy it: AC 10, 5 HP, immune to bludgeoning, poison and psychic)',
      'Theki Root ×5 (2014 · action: Advantage on saves vs poison for 8 hours)',
      'Wildroot ×2 (2014 · rub on a wound: ends Poisoned)',
      "Tinker's Tools (Dex +5 · Utilize: Tiny scrap item, DC 20)",
      "Weaver's Tools (Dex +5 · Utilize: mend clothing or sew a Tiny design, DC 10)",
      "Healer's Kit (10 uses · Utilize: stabilize a creature at 0 HP, no check)",
      "Climber's Kit (Utilize: anchor, fall at most 25 ft · Bonus Action to undo)",
      'Hooded Lantern (bright 30 ft + dim 30 ft · Bonus Action: hood down, dim 5 ft)',
      'Rope ×2 (Utilize: tie a knot, DC 10 Sleight of Hand · bind a Grappled, Incapacitated or Restrained creature · escape: action, DC 15 Acrobatics, or burst DC 20 Athletics)',
      'Grappling Hook (Utilize: throw 50 ft, DC 13 Acrobatics to catch · climb the Rope)',
      'Iron Spikes ×10 (Utilize: hammer into wood or earth with the baton · jam a door, or then tie a Rope or Chain)',
      'Manacles (Utilize: bind a Grappled, Incapacitated or Restrained creature, DC 13 Sleight of Hand · escape DC 20)',
      'Caltrops ×2 (bags · Utilize: 5-ft square · on entering: Dex save DC 15 or 1 piercing and Speed 0 until its next turn)',
      'Ball Bearings (Utilize: 10-ft square, Dex save DC 10 or Prone)',
      'String ×2 (10 ft each · tripwire with the Bell)',
      'Dice Set (Wis +3 · Utilize: discern whether someone is cheating, DC 10, or win the game, DC 20)',
      'Bell (Utilize: heard 60 ft)',
      'Signal Whistle (Utilize: heard 600 ft)',
      'Perfume ×3 (1 hour: Advantage on Persuasion to influence an Indifferent Humanoid within 5 ft)',
      'Bedroll (auto-succeed on saves vs extreme cold)',
      'Fine Clothes (some events and places admit only people wearing them)',
      'Clothing, cold weather (2014 · while dry: auto-succeed on saves vs extreme cold)',
      'Desert Clothing (no Medium or Heavy armor: auto-succeed on saves vs extreme heat)',
      'Component Pouch (Material components for Hex and Minor Illusion)',
    ],
  },
  coinDefaults: { cp: 0, sp: 0, ep: 0, gp: 100, pp: 0 },
  // Build 1's gear lists: a save that still has them exactly gets the new lists.
  legacyDefaults: [
    { gear: {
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
      } },
  ],
  attunementSlots: 3,
};

// Gear lists from earlier builds: a save that still has one exactly gets the new list.
const olderPack = (pack, changes) => pack.flatMap((line) => changes[line] ?? line);
// Build 9 spent the last 3 sp 5 cp: one Oil, String, Dice Set and Dart.
const BUILD_8_EQUIPPED = ZENIK.gearDefaults.equipped.map((line) => line.replace('Dart ×21 (', 'Dart ×20 ('));
const BUILD_8_PACK = ZENIK.gearDefaults.pack
  .filter((line) => !line.startsWith('Dice Set ('))
  .map((line) => line.replace('Oil ×6 (', 'Oil ×5 (').replace('String ×2 (10 ft each ', 'String (10 ft '));
// Build 8 added a second seed, a Perfume and the Component Pouch, and returned one Acid.
const BUILD_7_PACK = olderPack(BUILD_8_PACK, {
  'Black Ghost Orchid Seed ×2 (2014 · eaten: Feign Death, 1 hour · unwilling: Con save DC 16)':
    'Black Ghost Orchid Seed (2014 · eaten: Feign Death, 1 hour · unwilling: Con save DC 16)',
  'Acid (replaces an attack: 20 ft, Dex save DC 13 or 2d6 acid)':
    'Acid ×2 (replaces an attack: 20 ft, Dex save DC 13 or 2d6 acid)',
  'Perfume ×3 (1 hour: Advantage on Persuasion to influence an Indifferent Humanoid within 5 ft)':
    'Perfume ×2 (1 hour: Advantage on Persuasion to influence an Indifferent Humanoid within 5 ft)',
  'Component Pouch (Material components for Hex and Minor Illusion)':
    ['Petrified eye of a newt (Hex component)', 'Bit of fleece (Minor Illusion component)'],
});
const BUILD_5_PACK = olderPack(BUILD_7_PACK, {
  'Net ×2 (replaces an attack: 15 ft, Dex save DC 13 or Restrained · escape: action, DC 10 Athletics, or destroy it: AC 10, 5 HP, immune to bludgeoning, poison and psychic)':
    'Net ×2 (replaces an attack: 15 ft, Dex save DC 13 or Restrained · escape: action, DC 10 Athletics)',
  'Rope ×2 (Utilize: tie a knot, DC 10 Sleight of Hand · bind a Grappled, Incapacitated or Restrained creature · escape: action, DC 15 Acrobatics, or burst DC 20 Athletics)':
    'Rope (Utilize: tie a knot, DC 10 Sleight of Hand · bind a Grappled, Incapacitated or Restrained creature · escape: action, DC 15 Acrobatics, or burst DC 20 Athletics)',
  'Iron Spikes ×10 (Utilize: hammer into wood or earth with the baton · jam a door, or then tie a Rope or Chain)':
    'Iron Spikes ×20 (Utilize: hammer into wood or earth with the baton · jam a door, or then tie a Rope or Chain)',
  'Manacles (Utilize: bind a Grappled, Incapacitated or Restrained creature, DC 13 Sleight of Hand · escape DC 20)':
    'Manacles ×2 (Utilize: bind a Grappled, Incapacitated or Restrained creature, DC 13 Sleight of Hand · escape DC 20)',
});
const BUILD_2_PACK = olderPack(BUILD_5_PACK, {
  'Rope (Utilize: tie a knot, DC 10 Sleight of Hand · bind a Grappled, Incapacitated or Restrained creature · escape: action, DC 15 Acrobatics, or burst DC 20 Athletics)':
    'Rope (Utilize: tie a knot, DC 10 Sleight of Hand · bind a Grappled creature, escape DC 15 Acrobatics)',
  'Iron Spikes ×20 (Utilize: hammer into wood or earth with the baton · jam a door, or then tie a Rope or Chain)':
    'Iron Spikes ×20 (Utilize: hammer in with the baton · jam a door, tie a Rope)',
  'Caltrops ×2 (bags · Utilize: 5-ft square · on entering: Dex save DC 15 or 1 piercing and Speed 0 until its next turn)':
    'Caltrops ×2 (bags · Utilize: 5-ft square, Dex save DC 15 or 1 piercing and Speed 0)',
});
// Build 7 added the Dagger.
const BUILD_6_EQUIPPED = BUILD_8_EQUIPPED.filter((line) => !line.startsWith('Dagger ('));
for (const pack of [BUILD_2_PACK, BUILD_5_PACK, BUILD_7_PACK]) {
  ZENIK.legacyDefaults.push({ gear: { equipped: BUILD_6_EQUIPPED, pack } });
}
for (const pack of [BUILD_7_PACK, BUILD_8_PACK]) {
  ZENIK.legacyDefaults.push({ gear: { equipped: BUILD_8_EQUIPPED, pack } });
}
