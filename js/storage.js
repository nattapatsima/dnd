// Saving table state on the device, carrying it across updates, and backup files.
import { defaultState, STATE_VERSION } from './state.js';
import { companionMax, resourceMax, tranceChoice } from './derive.js';

// Every build saves under its own name, so two characters on one site never share data.
// The sniper keeps 'quickstep-sheet' so saves made before this change still load.
export function storageKeys(c) {
  const app = c.storageId;
  return {
    app,
    state: `${app}/state`,
    corrupt: `${app}/corrupt`,
    probe: `${app}/probe`,
  };
}

const UNREADABLE = 'Saved data was unreadable, so the sheet started fresh. The old copy was kept.';
export const NOT_SAVING = "This device isn't saving. Export a backup before closing.";
// A Fresh sheet: nothing saved for this character on this device (new, or the data was deleted).
export const FRESH_SHEET = 'No saved sheet on this device. Have a backup? Import it on Notes.';
const notBackup = (c) => `Not ${/^[AEIOU]/i.test(c.label) ? 'an' : 'a'} ${c.label} backup file`;

const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const isCount = (v) => Number.isInteger(v) && v >= 0;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
// A flag array of length n, keeping whatever was set in the old array.
const fitFlags = (old, n) => Array.from({ length: n }, (_, i) => Boolean(Array.isArray(old) && old[i]));
const strings = (v, fallback) => (Array.isArray(v) && v.every((x) => typeof x === 'string') ? [...v] : fallback);
// Same plain data (key order matters, which holds for anything this app saved).
const same = (a, b) => a !== undefined && JSON.stringify(a) === JSON.stringify(b);

export function loadState(storage, c) {
  let raw;
  try {
    raw = storage.getItem(storageKeys(c).state);
  } catch {
    return { state: defaultState(c), warning: NOT_SAVING };
  }
  if (raw === null || raw === undefined) return { state: defaultState(c), warning: null, fresh: true };
  let parsed;
  try {
    parsed = JSON.parse(raw);
    if (!isObject(parsed)) throw new Error('not an object');
  } catch {
    try { storage.setItem(storageKeys(c).corrupt, raw); } catch { /* nothing more we can do */ }
    return { state: defaultState(c), warning: UNREADABLE };
  }
  return { state: migrateState(parsed, c), warning: null };
}

export function saveState(storage, state, c) {
  try {
    storage.setItem(storageKeys(c).state, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

// Bring saved state in line with the current build without losing anything the player set.
// HP current moves by the same amount as HP max; new uses start unspent; removed ones disappear.
export function migrateState(raw, c) {
  const r = isObject(raw) ? raw : {};
  const s = defaultState(c);
  s.stateVersion = STATE_VERSION;
  s.lastSeenBuild = Number.isInteger(r.lastSeenBuild) ? r.lastSeenBuild : null;

  if (isObject(r.hp)) {
    const oldMax = isCount(r.hp.max) ? r.hp.max : c.hp.max;
    const current = isCount(r.hp.current) ? r.hp.current : oldMax;
    s.hp.current = clamp(current + (c.hp.max - oldMax), 0, c.hp.max);
    s.hp.temp = isCount(r.hp.temp) ? r.hp.temp : 0;
  }
  s.deathSaves = {
    success: fitFlags(r.deathSaves && r.deathSaves.success, 3),
    failure: fitFlags(r.deathSaves && r.deathSaves.failure, 3),
  };
  // Per die type. A first-version save kept one flat list, which belonged to the first die type.
  s.hitDiceSpent = Object.fromEntries(c.hp.hitDice.map((h, i) => {
    const key = `d${h.die}`;
    let old = null;
    if (isObject(r.hitDiceSpent)) old = r.hitDiceSpent[key];
    else if (i === 0 && Array.isArray(r.hitDiceSpent)) old = r.hitDiceSpent;
    return [key, fitFlags(old, h.count)];
  }));
  for (const res of c.resources) s.uses[res.id] = fitFlags(isObject(r.uses) ? r.uses[res.id] : null, resourceMax(c, res));
  for (const key of Object.keys(s.toggles)) {
    if (isObject(r.toggles) && typeof r.toggles[key] === 'boolean') s.toggles[key] = r.toggles[key];
  }
  // Arrows from the Quickstep build are not carried over; the rifle starts with its defaults.
  if (c.rifle) {
    s.shotsFired = fitFlags(r.shotsFired, c.rifle.shots);
    if (isCount(r.bullets)) s.bullets = r.bullets;
  }
  if (c.shadowBind) {
    if (r.bind === 'cold' || r.bind === 'cover') s.bind = r.bind;
    else if (isObject(r.toggles) && r.toggles.coldStrike === true) s.bind = 'cold';
  }
  if (c.trance && typeof r.trancePick === 'string' && (tranceChoice(r.trancePick).weapon || tranceChoice(r.trancePick).tool)) {
    s.trancePick = r.trancePick;
  }
  if (c.effects?.hex && ['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(r.hexAbility)) s.hexAbility = r.hexAbility;
  if (c.magicItems && Array.isArray(r.items)) {
    const known = c.magicItems.items.map((i) => i.id);
    s.items = [...new Set(r.items)].filter((id) => known.includes(id)).slice(0, c.magicItems.max);
  }
  // Like the character's own HP, a companion's moves with its maximum; one at 0 stays at 0.
  for (const p of c.companions ?? []) {
    const old = isObject(r.companions) ? r.companions[p.id] : null;
    if (!isObject(old) || !isCount(old.current)) continue;
    const max = companionMax(c, p);
    const oldMax = isCount(old.max) ? old.max : max;
    s.companions[p.id] = {
      current: old.current === 0 ? 0 : clamp(old.current + (max - oldMax), 1, max),
      temp: isCount(old.temp) ? old.temp : 0,
      max,
    };
  }
  // Gear and coins the player never touched follow the build; anything edited is kept.
  const untouched = (key) => (c.legacyDefaults ?? []).some((d) => same(r[key], d[key]));
  for (const coin of Object.keys(s.coins)) {
    if (!untouched('coins') && isObject(r.coins) && isCount(r.coins[coin])) s.coins[coin] = r.coins[coin];
  }
  if (!untouched('gear') && isObject(r.gear)) {
    s.gear.equipped = strings(r.gear.equipped, s.gear.equipped);
    s.gear.pack = strings(r.gear.pack, s.gear.pack);
  }
  for (const field of Object.keys(s.notes)) {
    if (isObject(r.notes) && typeof r.notes[field] === 'string') s.notes[field] = r.notes[field];
  }
  // Saves from before version 5 (or a damaged record) count as never backed up.
  if (isObject(r.backup) && typeof r.backup.at === 'string' && typeof r.backup.mark === 'string') {
    s.backup = { at: r.backup.at, mark: r.backup.mark };
  }
  return s;
}

// The file is named after the character; the app name inside it, which import checks, never changes.
export function exportBackup(state, now, c) {
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return {
    filename: `${c.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-backup-${date}.json`,
    text: JSON.stringify({ app: storageKeys(c).app, exportedAt: now.toISOString(), state }, null, 2),
  };
}

export function parseBackup(text, c) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(notBackup(c));
  }
  if (!isObject(data) || data.app !== storageKeys(c).app || !isObject(data.state)) throw new Error(notBackup(c));
  return migrateState(data.state, c);
}
