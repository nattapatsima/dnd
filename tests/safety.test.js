// Never losing a sheet silently: update-ready prompt, fresh-sheet notice, icon-removal warning,
// and the backup record with its long-rest reminder.
import { test, eq, ok } from './runner.js';
import { mem, mountFresh, click, text } from './helpers.js';
import { CHARACTER as SNIPER } from '../js/character.js';
import { DYME } from '../js/characters/dyme.js';
import { BARD } from '../js/characters/bard.js';
import { ZENIK } from '../js/characters/zenik.js';
import { VICTOR } from '../js/characters/victor.js';
import { defaultState, reduce, BACKUP_REMINDER, STATE_VERSION } from '../js/state.js';
import {
  storageKeys, loadState, migrateState, parseBackup, exportBackup, FRESH_SHEET, NOT_SAVING,
} from '../js/storage.js';
import { renderNotes } from '../js/render-tabs.js';
import { watchForUpdates } from '../js/start.js';

const savedSheet = (c = SNIPER) => mem({ [storageKeys(c).state]: JSON.stringify({ ...defaultState(c), lastSeenBuild: c.buildVersion }) });
const saved = (storage, c = SNIPER) => JSON.parse(storage.getItem(storageKeys(c).state));
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const NOW = new Date('2026-10-30T12:00:00'); // the clock mountFresh gives the sheet

// Update-ready prompt.

test('update ready: Reload in the message line, and tapping it reloads', () => {
  let reloads = 0;
  const { root, app } = mountFresh({ storage: savedSheet(), reload: () => { reloads += 1; } });
  ok(!root.querySelector('[data-action="reload-app"]'), 'no prompt before');
  app.updateReady();
  eq(text(root, '#message span'), 'New version ready');
  eq(text(root, '[data-action="reload-app"]'), 'Reload');
  click(root, 'reload-app');
  eq(reloads, 1);
});

test('the update prompt stays through other actions and shows on Notes', () => {
  const { root, app } = mountFresh({ storage: savedSheet() });
  app.updateReady();
  click(root, 'long-rest');
  ok(text(root, '#message span').startsWith('Long rest:'), 'the rest message still shows');
  eq(text(root, '[data-action="reload-app"]'), 'Update');
  ok(root.querySelector('[data-action="undo"]'), 'Undo still offered');
  click(root, 'tab', 'notes');
  ok(root.querySelector('[data-action="reload-app"]'), 'on Notes too');
});

function fakeWorkers(controller) {
  const sw = new EventTarget();
  sw.controller = controller;
  sw.updates = 0;
  sw.getRegistration = async () => ({ update: () => { sw.updates += 1; } });
  return sw;
}
function fakeDoc() {
  const doc = new EventTarget();
  doc.visibilityState = 'visible';
  return doc;
}

test('a new worker taking over an open page means an update is ready', () => {
  const sw = fakeWorkers({});
  let ready = 0;
  watchForUpdates(sw, () => { ready += 1; }, fakeDoc());
  sw.dispatchEvent(new Event('controllerchange'));
  eq(ready, 1);
});

test('a first install is not an update', () => {
  const sw = fakeWorkers(null);
  let ready = 0;
  watchForUpdates(sw, () => { ready += 1; }, fakeDoc());
  sw.dispatchEvent(new Event('controllerchange'));
  eq(ready, 0);
});

test('a page that began as a first install still gets later updates', () => {
  const sw = fakeWorkers(null);
  let ready = 0;
  watchForUpdates(sw, () => { ready += 1; }, fakeDoc());
  sw.dispatchEvent(new Event('controllerchange'));
  eq(ready, 0, 'the first worker taking over is the install');
  sw.dispatchEvent(new Event('controllerchange'));
  eq(ready, 1, 'the next one is an update');
});

test('the update prompt never interrupts typing', () => {
  const { root, app } = mountFresh({ storage: savedSheet() });
  document.body.appendChild(root);
  try {
    click(root, 'tab', 'notes');
    const field = root.querySelector('[data-note="session"]');
    field.focus();
    field.value = 'Met Ku';
    app.updateReady();
    ok(document.activeElement === field, 'still typing in the same field');
    eq(field.value, 'Met Ku');
    ok(root.querySelector('[data-action="reload-app"]'), 'Reload shown');
  } finally {
    root.remove();
  }
});

test('update prompt and fresh-sheet notice on every page', () => {
  for (const c of [SNIPER, DYME, BARD, ZENIK, VICTOR]) {
    const fresh = mountFresh({ character: c });
    eq(text(fresh.root, '#message span'), FRESH_SHEET, `${c.name}: fresh notice`);
    const { root, app } = mountFresh({ character: c, storage: savedSheet(c) });
    app.updateReady();
    ok(root.querySelector('[data-action="reload-app"]'), `${c.name}: Reload`);
  }
});

test('coming back to the front checks for a new version', async () => {
  const sw = fakeWorkers({});
  const doc = fakeDoc();
  watchForUpdates(sw, () => {}, doc);
  doc.visibilityState = 'hidden';
  doc.dispatchEvent(new Event('visibilitychange'));
  await flush();
  eq(sw.updates, 0, 'going to the background does not check');
  doc.visibilityState = 'visible';
  doc.dispatchEvent(new Event('visibilitychange'));
  await flush();
  eq(sw.updates, 1);
});

test('no service worker support: nothing to watch, nothing breaks', () => {
  watchForUpdates(undefined, () => { throw new Error('should not run'); }, fakeDoc());
  ok(true);
});

// Fresh-sheet notice.

test('a sheet with no save on the device says so', () => {
  const { root } = mountFresh();
  eq(text(root, '#message span'), FRESH_SHEET);
});

test('a saved sheet shows no fresh-sheet notice', () => {
  const { root } = mountFresh({ storage: savedSheet() });
  ok(!text(root, '#message').includes('No saved sheet'));
});

test('the notice shows once: the fresh sheet is saved right away', () => {
  const storage = mem();
  mountFresh({ storage });
  const { root } = mountFresh({ storage });
  ok(!text(root, '#message').includes('No saved sheet'));
});

test('unreadable saved data outranks the fresh-sheet notice', () => {
  const { root } = mountFresh({ storage: mem({ [storageKeys(SNIPER).state]: '{oops' }) });
  ok(text(root, '#message span').startsWith('Saved data was unreadable'), text(root, '#message span'));
});

test('loadState says fresh only when nothing was saved', () => {
  ok(loadState(mem(), SNIPER).fresh, 'empty storage');
  ok(!loadState(savedSheet(), SNIPER).fresh, 'a save exists');
});

test('not saving outranks the fresh-sheet notice', () => {
  const full = { getItem: () => null, setItem() { throw new Error('full'); }, removeItem() {} };
  eq(text(mountFresh({ storage: full }).root, '#message span'), NOT_SAVING, 'cannot write');
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() {} };
  eq(text(mountFresh({ storage: blocked }).root, '#message span'), NOT_SAVING, 'cannot read');
});

// Icon-removal warning.

test('Notes warns that removing the icon deletes the saved sheet, on every page', () => {
  for (const c of [SNIPER, DYME, BARD, ZENIK, VICTOR]) {
    ok(renderNotes(c, defaultState(c), {}, NOW).includes("Removing the Home Screen icon deletes this sheet's saved data. Export first."), c.name);
  }
});

// Backup record and reminder.

test('table state version 5 starts with no backup', () => {
  eq(STATE_VERSION, 5);
  eq(defaultState(BARD).backup, { at: null, mark: null });
});

test('older saves and damaged records load as never backed up, losing nothing else', () => {
  const old = { ...defaultState(BARD), gear: { equipped: ['Lute'], pack: ['Ruby'] }, coins: { ...defaultState(BARD).coins, gp: 412 } };
  delete old.backup;
  const s = migrateState(old, BARD);
  eq(s.backup, { at: null, mark: null });
  eq([s.gear.equipped, s.gear.pack, s.coins.gp], [['Lute'], ['Ruby'], 412]);
  eq(migrateState({ ...old, backup: { at: 5, mark: [] } }, BARD).backup, { at: null, mark: null }, 'damaged record');
  const kept = { at: '2026-12-01T10:00:00.000Z', mark: 'm' };
  eq(migrateState({ ...old, backup: kept }, BARD).backup, kept, 'a good record is kept');
});

test('long rest reminds only when gear or gold changed since the last backup', () => {
  const rest = (s) => reduce(s, { type: 'longRest' }, BARD).message;
  const REMINDER = BACKUP_REMINDER;
  const s0 = defaultState(BARD);
  ok(!rest(s0).includes('backup'), 'starting kit, never backed up: no reminder');
  const richer = reduce(s0, { type: 'setCoin', coin: 'gp', value: '250' }, BARD).state;
  ok(rest(richer).endsWith(REMINDER), 'gold changed, never backed up');
  const backed = reduce(richer, { type: 'backedUp', at: '2026-12-06T09:00:00.000Z' }, BARD).state;
  ok(!rest(backed).includes('backup'), 'right after a backup');
  const looted = reduce(backed, { type: 'setGear', list: 'pack', lines: ['Ruby'] }, BARD).state;
  ok(rest(looted).endsWith(REMINDER), 'pack changed after the backup');
  const sniper = reduce(defaultState(SNIPER), { type: 'setCoin', coin: 'gp', value: '1' }, SNIPER).state;
  ok(reduce(sniper, { type: 'longRest' }, SNIPER).message.endsWith(REMINDER), 'the sniper reminder follows its own long-rest note');
});

test('exporting records the date, and the file carries the record', async () => {
  let file = null;
  const { root, storage } = mountFresh({ character: BARD, offer: async (name, body) => { file = { name, body }; } });
  click(root, 'tab', 'notes');
  ok(text(root, '.backup .label').startsWith('Last backup: never'), 'never before');
  click(root, 'export');
  await flush();
  const at = NOW.toISOString();
  eq(saved(storage, BARD).backup.at, at, 'saved on the device');
  eq(JSON.parse(file.body).state.backup.at, at, 'inside the file');
  ok(text(root, '.backup .label').startsWith('Last backup: 30 Oct'), text(root, '.backup .label'));
  eq(text(root, '#message span'), 'Backup exported');
});

test('Undo after an export cannot roll the backup record back', async () => {
  const { root, storage } = mountFresh({ character: BARD });
  click(root, 'long-rest');
  click(root, 'tab', 'notes');
  click(root, 'export');
  await flush();
  ok(!root.querySelector('[data-action="undo"]'), 'Undo cleared');
  eq(saved(storage, BARD).backup.at, NOW.toISOString());
});

test('a device that is not saving keeps saying so after an export', async () => {
  const stuck = mem({ [storageKeys(BARD).state]: JSON.stringify({ ...defaultState(BARD), lastSeenBuild: BARD.buildVersion }) });
  stuck.setItem = () => { throw new Error('full'); };
  const { root } = mountFresh({ character: BARD, storage: stuck });
  click(root, 'tab', 'notes');
  click(root, 'export');
  await flush();
  eq(text(root, '#message span'), NOT_SAVING);
});

test('a cancelled share sheet records nothing', async () => {
  const cancel = Object.assign(new Error('cancelled'), { name: 'AbortError' });
  const { root, storage } = mountFresh({ character: BARD, offer: async () => { throw cancel; } });
  click(root, 'tab', 'notes');
  click(root, 'export');
  await flush();
  eq(saved(storage, BARD).backup, { at: null, mark: null });
  ok(text(root, '.backup .label').startsWith('Last backup: never'));
});

test('a failed export records nothing and says so', async () => {
  const { root, storage } = mountFresh({ character: BARD, offer: async () => { throw new Error('no space'); } });
  click(root, 'tab', 'notes');
  click(root, 'export');
  await flush();
  eq(saved(storage, BARD).backup, { at: null, mark: null });
  eq(text(root, '#message span'), "Couldn't export the backup");
});

test('importing a backup brings its record with it', () => {
  const record = { at: '2026-11-02T10:00:00.000Z', mark: 'm' };
  const file = exportBackup({ ...defaultState(BARD), backup: record }, NOW, BARD).text;
  eq(parseBackup(file, BARD).backup, record);
});

test('last backup date: day and month, with the year when not this year', () => {
  const notes = (at) => renderNotes(BARD, { ...defaultState(BARD), backup: { at, mark: 'm' } }, {}, new Date('2026-12-06T12:00:00'));
  ok(notes('2026-12-06T09:00:00').includes('Last backup: 6 Dec ·'), 'this year');
  ok(notes('2025-11-30T09:00:00').includes('Last backup: 30 Nov 2025 ·'), 'another year');
  ok(notes(null).includes('Last backup: never ·'), 'never');
});

test('every backup file is named after its character and imports again', () => {
  const names = [SNIPER, DYME, BARD, ZENIK, VICTOR].map((c) => {
    const b = exportBackup({ ...defaultState(c), coins: { ...defaultState(c).coins, gp: 77 } }, new Date('2026-12-24T12:00:00'), c);
    eq(parseBackup(b.text, c).coins.gp, 77, c.name);
    return b.filename.replace('-backup-2026-12-24.json', '');
  });
  eq(names, ['phantom-sniper', 'dyme', 'autognome-bard', 'zenik', 'victor']);
});
