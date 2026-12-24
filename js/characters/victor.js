// Build data for Victor, the Shade Artificer (Reanimator). Claude edits this on level-ups; the app never does.
// Every number shown on the sheet must match Characters/Victor.md.
export const VICTOR = {
  buildVersion: 1,
  id: 'victor',
  // Saves, backups and the storage probe live under this name. Never change it: saved data would be lost.
  storageId: 'victor-sheet',
  label: 'Victor',
  name: 'Victor',
  level: 4,
  classLine: 'Artificer 4 (Reanimator)',
  classes: { artificer: 4 },

  abilities: { str: 8, dex: 14, con: 16, int: 18, wis: 10, cha: 8 },
  saveProf: ['con', 'int'],
  skillProf: ['arcana', 'investigation', 'sleightOfHand', 'animalHandling'],
  expertise: [],
  // Order of the "Your skills" strip on the Play tab.
  playSkills: ['arcana', 'investigation', 'sleightOfHand', 'animalHandling', 'perception'],
  tools: [
    { id: 'thieves', name: "Thieves' tools", ability: 'dex', use: 'pick a lock or disarm a trap (DC 15)' },
    { id: 'tinker', name: "Tinker's tools", ability: 'dex', use: 'assemble a Tiny item composed of scrap, which falls apart in 1 minute (DC 20)' },
    { id: 'calligrapher', name: "Calligrapher's supplies (not owned)", ability: 'dex', use: 'write text guarded against forgery (DC 15)' },
    { id: 'alchemist', name: "Alchemist's supplies (not owned)", ability: 'int', use: 'identify a substance (DC 15), or start a fire (DC 15)' },
    { id: 'dice', name: 'Dice set', ability: 'wis', use: 'spot cheating (DC 10), or win the game (DC 20)' },
  ],

  // Studded Leather 12 + Dex. Shield +1 adds its own 3 while its chip is on (magicItems).
  ac: 14,
  speed: 30,
  size: 'M',
  darkvision: 60,
  // Fixed average: 8 + 3 at level 1, then 5 + 3 per level.
  hp: { max: 35, hitDice: [{ die: 8, count: 4 }] },
  rangedBonus: 0,
  spellcasting: { ability: 'int', label: "Artificer · focus in hand: Tinker's Tools or the wand" },

  attacks: [
    {
      id: 'shot', name: 'Magic Stone (2014)', noRef: 'a spell, checked under spells', kind: 'spell', ability: 'int', die: '1d6', damageType: 'bludgeoning', main: true,
      rangeLabel: 'thrown 60 ft', note: 'Bonus Action: 3 pebbles, 1 minute · needs a free hand',
    },
    // Cantrips and spells: no ability modifier on their damage. boostedBy: the magic item that adds to it.
    { id: 'shockingGrasp', name: 'Shocking Grasp, touch', noRef: 'a spell, checked under spells', kind: 'spell', ability: 'int', die: '1d8', noModDamage: true, boostedBy: 'wand' },
    { id: 'witchBolt', name: 'Witch Bolt, slot, 60 ft', noRef: 'a spell, checked under spells', kind: 'spell', ability: 'int', die: '2d12', noModDamage: true, boostedBy: 'wand' },
    { id: 'chromaticOrb', name: 'Chromatic Orb, slot, 90 ft', noRef: 'a spell, checked under spells', kind: 'spell', ability: 'int', die: '3d8', noModDamage: true },
    { id: 'dagger', name: 'Dagger, thrown 20/60', ref: 'Dagger|XPHB', kind: 'melee', ability: 'dex', die: '1d4', range: [20, 60] },
    { id: 'quarterstaff', name: 'Quarterstaff (two hands 1d8)', ref: 'Quarterstaff|XPHB', kind: 'melee', ability: 'str', die: '1d6' },
  ],

  // Replicate Magic Item (EFA p8): plans known, and how many made items can exist at once.
  // Short chip names, so all four stay on one row. on: made on a new sheet. ac: added to AC. damage: added to attacks naming the item in boostedBy.
  magicItems: {
    max: 2,
    items: [
      { id: 'shield', name: 'Shield +1', on: true, ac: 3 },
      { id: 'wand', name: 'Oak wand', on: true, damage: 1, attune: true },
      { id: 'bag', name: 'Bag' },
      { id: 'wonder', name: 'Wonder' },
    ],
  },

  resources: [
    // slot: shown in the Spell slots panel (middle column) instead of Daily uses.
    { id: 'slot1', name: 'Level 1', slot: true, max: 3, recharge: 'long' },
    { id: 'jolt', name: 'Jolt to Life', max: 'mod:int', recharge: 'long' },
    { id: 'tinkersMagic', name: "Tinker's Magic", max: 'mod:int', recharge: 'long' },
    { id: 'deathMask', name: 'Death Mask', max: 'mod:con', recharge: 'long' },
    { id: 'ghostlyFlesh', name: 'Ghostly Flesh', max: 1, recharge: 'long' },
    // companion: shown on that companion's card (Companions tab) instead of Daily uses.
    { id: 'createPatch', name: 'Create Patch (free)', companion: 'patch', max: 1, recharge: 'long' },
    { id: 'findFamiliar', name: 'Find Familiar (free)', companion: 'soot', max: 1, recharge: 'long' },
    { id: 'helpfulFriend', name: 'Helpful Friend', companion: 'soot', max: 'prof', recharge: 'long' },
  ],
  // One line under the daily uses on the Play tab.
  playNote: 'Fueled Evocation: once per turn, add up to 2 Hit Dice to an Evocation spell\'s damage',
  longRestNote: 'Create Patch again: he ended with the rest. Magic items stay.',

  // Companions tab. hp: base + perLevel × character level, worked out by the sheet.
  // renew: the button that brings one back at full HP. restRenews: a long rest does the same even from 0 HP.
  // item: only there while that magic item is made.
  companions: [
    {
      id: 'patch', name: 'Patch', kind: 'Reanimated Companion · Medium Undead', source: 'RHW p15',
      hp: { base: 5, perLevel: 5 }, renew: 'Create', restRenews: true, gone: 'Dead: create him again (Magic action, free use or a slot)',
      stats: [['AC', '{10+mod}'], ['Speed', '30 ft'], ['Swipe', '{atk}'], ['Burst DC', '{dc}']],
      abilities: { str: 11, dex: 10, con: 16, int: 4, wis: 10, cha: 6 },
      lines: [
        { name: 'Command (your Bonus Action)', text: 'he takes the action you choose; without it he only Dodges · he moves and uses his Reaction on his own · Incapacitated: he acts freely' },
        { name: 'Dreadful Swipe', text: '{atk}, 5 ft, 1d4 + {mod} necrotic · no Opportunity Attacks until its next turn starts' },
        { name: 'Lightning Absorption', text: 'any lightning damage heals him by the same amount, yours too: Shocking Grasp, Witch Bolt, Jolt to Life' },
        { name: 'Death Burst', text: 'when he dies: each creature within 10 ft, Dex save DC {dc}, 2d4 necrotic, half on a success' },
        { name: 'Defenses', text: 'Resistance to necrotic and poison · Immunity to lightning, Charmed, Exhaustion, Poisoned' },
        { name: 'Senses', text: 'Blindsight 60 ft · Passive Perception 10 · understands your languages' },
        { name: 'Create', text: "Magic action with Tinker's Tools, within 5 ft · free once per long rest, then a slot · one at a time" },
        { name: 'Ends', text: 'at your long rest, or when you dismiss him (Magic action, no Death Burst) · if you die, he dies and bursts' },
      ],
    },
    {
      id: 'soot', name: 'Soot', kind: 'Owl familiar · Tiny Fey', source: "XMM p366, PHB'24 p272",
      hp: { base: 1, perLevel: 2 }, renew: 'Summon', gone: 'Gone until you cast Find Familiar again (1 hour)',
      stats: [['AC', '11'], ['Fly', '60 ft'], ['Perception', '+5'], ['Stealth', '+5']],
      abilities: { str: 3, dex: 13, con: 8, int: 2, wis: 12, cha: 7 },
      lines: [
        { name: 'Help', text: "Advantage on an ally's next attack against an enemy within 5 ft of him · he can't attack · own Initiative" },
        { name: 'Flyby', text: 'no Opportunity Attacks when he flies out of reach' },
        { name: 'Helpful Friend', text: 'while he is within 5 ft of you: Advantage on a check with a proficient skill' },
        { name: 'Within 100 ft', text: 'telepathy · delivers a touch spell with his Reaction · Bonus Action: see and hear through him until your next turn' },
        { name: 'Senses', text: 'Darkvision 120 ft · Passive Perception 15' },
      ],
    },
    {
      id: 'wonder', name: 'Flying Wonder', kind: 'Mechanical Wonder · Tiny Construct', source: 'FRAiF p246', item: 'wonder',
      hp: { base: 2, perLevel: 0 }, renew: 'New one', gone: 'Destroyed: make a new one after a long rest',
      stats: [['AC', '12'], ['Fly', '30 ft'], ['Carries', '100 lb'], ['Runs', '24 h']],
      abilities: { str: 2, dex: 15, con: 10, int: 3, wis: 10, cha: 1 },
      lines: [
        { name: 'Wind up', text: '1 minute, Utilize each turn' },
        { name: 'In combat', text: 'acts right after you, obeys spoken commands (no action), otherwise Dodges' },
        { name: 'Chime (its Bonus Action)', text: "an ally it sees within 60 ft: Advantage on its next Musical Instrument or Tinker's Tools check" },
        { name: 'Sprint (its Bonus Action)', text: 'Dash' },
        { name: 'Defenses', text: 'Immunity to poison, Exhaustion, Poisoned · Blindsight 60 ft' },
      ],
    },
  ],

  // The Spells tab groups these by level and sorts them by cast (action, bonus, reaction, long), then name.
  spells: [
    {
      name: 'Magic Stone', ref: 'Magic Stone|XGE', allow2014: true, level: 0, cast: 'bonus', castText: 'Bonus Action', range: 'Touch', components: 'V, S', duration: '1 minute', source: '2014, XGE p160',
      text: '3 pebbles · throw one 60 ft: {atk}, 1d6 + {mod} bludgeoning · anyone else throws with +{mod} plus their own Proficiency Bonus, same damage',
    },
    {
      name: 'Shocking Grasp', ref: 'Shocking Grasp|XPHB', level: 0, cast: 'action', castText: 'Action', range: 'Touch', components: 'V, S', duration: 'Instantaneous', source: "PHB'24 p316",
      text: "Spell attack {atk}, 1d8 lightning; the target can't make Opportunity Attacks until its next turn starts",
      upcast: 'Cantrip: 2d8 at level 5, 3d8 at 11, 4d8 at 17',
      tag: 'Wand: +1 damage · Fueled Evocation works',
    },
    {
      name: 'Spare the Dying', ref: 'Spare the Dying|XPHB', level: 0, cast: 'action', castText: 'Action', range: '15 ft', components: 'V, S', duration: 'Instantaneous', source: "PHB'24 p318",
      text: 'A creature at 0 HP that is not dead becomes Stable',
      upcast: 'Cantrip: 30 ft at level 5, 60 ft at 11, 120 ft at 17',
      tag: 'Jolt to Life: it also regains {level} HP, and creatures you choose within 10 ft of it take 2d4 lightning, +1 with the wand (Dex save DC {dc}, half)',
    },
    {
      name: 'Mending', ref: 'Mending|XPHB', level: 0, cast: 'long', castText: '1 minute', range: 'Touch', components: 'V, S, M (two lodestones)', duration: 'Instantaneous', source: "PHB'24 p297",
      text: 'Repair one break or tear up to 1 ft',
    },
    {
      name: 'Witch Bolt', ref: 'Witch Bolt|XPHB', level: 1, cast: 'action', castText: 'Action', range: '60 ft', components: 'V, S, M (a twig struck by lightning)', duration: '1 minute', concentration: true, source: "PHB'24 p343",
      text: 'Spell attack {atk}, 2d12 lightning · each later turn, Bonus Action: 1d12 automatically, even after a miss · ends out of range or behind Total Cover',
      upcast: '+1d12 on the first hit per slot level above 1',
      tag: 'Always prepared (Reanimator) · Wand: +1 damage · Fueled Evocation works on the first hit',
    },
    {
      name: 'Chromatic Orb', ref: 'Chromatic Orb|XPHB', level: 1, cast: 'action', castText: 'Action', range: '90 ft', components: 'V, S, M (a diamond worth 50+ gp, not used up)', duration: 'Instantaneous', source: "PHB'24 p249",
      text: 'Spell attack {atk}, 3d8 acid, cold, fire, lightning, poison or thunder · two d8s match: attack and roll damage against a new target within 30 ft, once',
      upcast: '+1d8 per slot level above 1, and one more leap; each creature only once',
      tag: 'Always prepared (Evocation Adept) · hold the diamond, not the wand · Fueled Evocation works',
    },
    {
      name: 'False Life', ref: 'False Life|XPHB', level: 1, cast: 'action', castText: 'Action', range: 'Self', components: 'V, S, M (a drop of alcohol)', duration: 'Instantaneous', source: "PHB'24 p271",
      text: 'Gain 2d4 + 4 temporary HP',
      upcast: '+5 temporary HP per slot level above 1',
      tag: 'Always prepared (Reanimator)',
    },
    {
      name: 'Cure Wounds', ref: 'Cure Wounds|XPHB', level: 1, cast: 'action', castText: 'Action', range: 'Touch', components: 'V, S', duration: 'Instantaneous', source: "PHB'24 p259",
      text: 'A creature regains 2d8 + {mod} HP · works on Patch',
      upcast: '+2d8 per slot level above 1',
    },
    {
      name: 'Detect Magic', ref: 'Detect Magic|XPHB', level: 1, cast: 'action', castText: 'Action', range: '30 ft', components: 'V, S', duration: '10 minutes', concentration: true, ritual: true, source: "PHB'24 p262",
      text: 'Sense magic within 30 ft · Magic action: see its aura and learn the school of a spell',
    },
    {
      name: 'Absorb Elements', ref: 'Absorb Elements|XGE', allow2014: true, level: 1, cast: 'reaction', castText: 'Reaction', range: 'Self', components: 'S', duration: '1 round', source: '2014, XGE p150',
      text: 'Taking acid, cold, fire, lightning or thunder damage: Resistance to it until your next turn starts · your first melee hit next turn deals +1d6 of it',
      upcast: '+1d6 per slot level above 1',
    },
    {
      name: 'Alarm', ref: 'Alarm|XPHB', level: 1, cast: 'long', castText: '1 minute', range: '30 ft', components: 'V, S, M (a bell and silver wire)', duration: '8 hours', ritual: true, source: "PHB'24 p239",
      text: 'A door, a window or a 20-ft cube · audible (heard 60 ft away) or a mental ping within 1 mile · you choose who does not set it off',
    },
    {
      name: 'Find Familiar', ref: 'Find Familiar|XPHB', level: 1, cast: 'long', castText: '1 hour', range: '10 ft', components: 'V, S, M (burning incense worth 10+ gp, used up)', duration: 'Instantaneous', ritual: true, source: "PHB'24 p272",
      text: 'Soot appears, or takes a new form',
      tag: 'Always prepared (Familiar Friend) · free once per long rest with no slot and no incense, still 1 hour',
    },
    {
      name: 'Identify', ref: 'Identify|XPHB', level: 1, cast: 'long', castText: '1 minute', range: 'Touch', components: 'V, S, M (a pearl worth 100+ gp, not used up)', duration: 'Instantaneous', ritual: true, source: "PHB'24 p287",
      text: "Learn a magic item's properties, Attunement and charges, and the spells on it",
      tag: "Can't cast it yet: needs a pearl worth 100+ gp",
    },
  ],
  features: [
    { name: "Tinker's Magic", text: "Magic action with Tinker's Tools: create one item within 5 ft until your next long rest · Ball Bearings, Basket, Bedroll, Bell, Blanket, Block and Tackle, Glass Bottle, Bucket, Caltrops, Candle, Crowbar, Flask, Grappling Hook, Hunting Trap, Jug, Lamp, Manacles, Net, Oil, Paper, Parchment, Pole, Pouch, Rope, Sack, Shovel, Iron Spikes, String, Tinderbox, Torch, Vial" },
    { name: 'Replicate Magic Item', text: "At the end of a long rest with Tinker's Tools: make 1 or 2 different items from your plans · 2 at most, the oldest vanishes · they stay through long rests · attune the instant you make one" },
    { name: 'Shield +1', text: '+3 AC while you wield it' },
    { name: 'Lamannian Oak wand (2014)', text: 'Attunement · a focus · +1 to one lightning or thunder damage roll of a spell cast through it' },
    { name: 'Bag of Holding', text: '500 lb, 64 cubic ft · Utilize to take something out' },
    { name: 'Jolt to Life', text: 'With Spare the Dying: the target also regains {level} HP, and each creature you choose within 10 ft of it makes a Dex save DC {dc} or takes 2d4 lightning (+1 with the wand), half on a success; it heals Patch instead · {mod:int} per long rest' },
    { name: 'Familiar Friend (feat)', text: 'Find Familiar always prepared, free once per long rest · Soot has extra HP · Helpful Friend {pb} per long rest' },
    { name: 'Evocation Adept (feat)', text: '+1 Int · Chromatic Orb always prepared · Fueled Evocation: once per turn, when you cast an Evocation spell and deal damage, spend up to two Hit Dice and add them to one damage roll' },
    { name: 'Death Mask', text: "Action: each creature within 30 ft that sees you and isn't Undead makes a Wis save DC 13 or is Frightened for 1 minute, repeating the save at the end of its turns · then immune for 24 hours · {mod:con} per day" },
    { name: 'Ghostly Flesh', text: "Action, 1 minute: fly 30 ft and hover · Resistance to nonmagical, non-silvered bludgeoning, piercing and slashing · Advantage to escape a grapple or avoid being Restrained · pass through creatures and objects (Difficult Terrain; 1d10 force if you end your turn inside an object)" },
    { name: 'Imperfect Undeath', text: 'Effects that target Undead, like Turn Undead, affect you · healing spells work on you · raised, you come back as a shade' },
    { name: 'Mysterious Origin', text: 'you know the answer to one question about your old life, and seek the rest' },
    { name: 'Spectral Resilience', text: 'Resistance to necrotic · Advantage on saves against poison and disease' },
  ],
  bonusActions: [
    { name: 'Command Patch', text: 'he takes the action you choose' },
    { name: 'Magic Stone', text: '3 pebbles for 1 minute' },
    { name: 'Witch Bolt', text: 'on later turns: 1d12 lightning automatically' },
    { name: 'See through Soot', text: 'within 100 ft, until your next turn starts' },
    { name: 'End Ghostly Flesh', text: 'before its minute is up' },
  ],
  dmRulings: [
    'Stygian Shade: Book of Ebon Tides homebrew, its ability increases ignored',
    'Magic Stone, Absorb Elements and the Lamannian Oak wand: 2014 picks, allowed',
    'The Oak wand counts as a "Wand" from Replicate Magic Item',
    "The wand's +1 applies to Jolt to Life's lightning",
    "Evocation Adept's spells use Intelligence",
  ],
  // Last line of the abilities box on the Play tab.
  traitsLine: 'Resistance to necrotic · Advantage on saves vs poison and disease · counts as Undead for effects that target Undead',
  languages: 'Common, Draconic, Dwarvish, Umbral, Abyssal',
  armorWeapons: 'Armor: light, medium, Shields · Weapons: simple',
  nextLevel: 'Next level: Artificer 5 adds Strange Modifications, level 2 slots and Shatter',

  gearDefaults: {
    equipped: [
      'Studded Leather Armor (AC 12 + Dex)',
      'Dagger (1d4 + 2 piercing, thrown 20/60)',
      'Quarterstaff (1d6 − 1 bludgeoning, two hands 1d8 − 1)',
      "Tinker's Tools (spellcasting focus · create Patch and Tinker's Magic items · Utilize: Tiny scrap item, DC 20)",
      "Traveler's Clothes",
      'Backpack (holds 30 lb)',
    ],
    pack: [
      'Diamond, 50 gp (Chromatic Orb, not used up)',
      "Thieves' Tools (Utilize: pick a lock or disarm a trap, DC 15)",
      'Dice Set (Utilize: spot cheating, DC 10, or win, DC 20)',
      'Caltrops (Utilize: 5-ft square · on entering: Dex save DC 15 or 1 piercing and Speed 0 until its next turn)',
      'Crowbar (Advantage on Strength checks where leverage helps)',
      'Oil ×2 (replaces an attack, 20 ft, Dex save DC 12 or oiled, +5 fire if it takes fire within 1 minute · Utilize: pour a 5-ft square, lit: 5 fire)',
      'Rations ×10 (1 day each)',
      'Rope (Utilize: tie a knot, DC 10 Sleight of Hand · bind a Grappled, Incapacitated or Restrained creature · escape: action, DC 15 Acrobatics, or burst DC 20 Athletics)',
      'Tinderbox ×2 (Bonus Action: light a torch or lamp)',
      'Torch ×10 (1 hour, bright 20 ft + dim 20 ft)',
      'Waterskin ×2 (4 pints each)',
      'Bedroll (automatically succeed on saves vs extreme cold)',
      'Bell (Utilize: heard 60 ft)',
      'String (10 ft)',
    ],
  },
  coinDefaults: { cp: 0, sp: 0, ep: 0, gp: 10, pp: 0 },
  legacyDefaults: [],
  attunementSlots: 3,
};
