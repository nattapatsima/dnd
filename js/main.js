// Mounts the sheet: renders the active tab, routes taps to reduce(), saves after every change.
import { parseAmount, reduce } from './state.js';
import {
  FRESH_SHEET, NOT_SAVING, exportBackup, loadState, parseBackup, saveState,
} from './storage.js';
import { messageLine, renderPlay } from './render-play.js';
import {
  renderChecks, renderCompanions, renderFeatures, renderGear, renderHeader, renderNotes, renderSpells,
} from './render-tabs.js';

// Hand a backup file to the iPad share sheet when it can take files, otherwise download it.
async function offerFile(filename, text) {
  const file = new File([text], filename, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: filename });
    return;
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// reload: shows the new version once it's ready. offer: hands a backup file to the device.
// Both are swapped out in tests.
export function mount(root, {
  character: c, storage, now = () => new Date(), reload = () => window.location.reload(), offer = offerFile,
}) {
  const loaded = loadState(storage, c);
  let state = loaded.state;
  let tab = 'play';
  let previous = null;
  // ui.update stays on once a new version is ready, whatever else happens, until Reload.
  let ui = {
    error: null, message: loaded.warning ?? (loaded.fresh ? FRESH_SHEET : null), canUndo: false, update: false,
  };

  // Remember which build this device has seen; after an update, say so once.
  if (state.lastSeenBuild !== c.buildVersion) {
    if (state.lastSeenBuild !== null && !ui.message) ui.message = `Updated to v${c.buildVersion}`;
    state = reduce(state, { type: 'seenBuild', version: c.buildVersion }, c).state;
    // Not saving outranks the fresh-sheet notice.
    if (!saveState(storage, state, c) && (!ui.message || loaded.fresh)) ui.message = NOT_SAVING;
  }

  function save() {
    if (!saveState(storage, state, c)) ui = { ...ui, message: NOT_SAVING };
  }

  function body() {
    switch (tab) {
      case 'checks': return renderChecks(c, state);
      case 'features': return renderFeatures(c);
      case 'spells': return renderSpells(c, state);
      case 'companions': return renderCompanions(c, state, ui);
      case 'gear': return renderGear(c, state);
      case 'notes': return renderNotes(c, state, ui, now());
      default: return renderPlay(c, state, ui);
    }
  }

  function render() {
    root.innerHTML = renderHeader(c, state, tab) + `<main class="tab-${tab}">${body()}</main>`;
  }

  // Text fields save on every keystroke without redrawing, so the caret stays put.
  // Editing also drops the undo snapshot, so Undo can never roll back what was typed.
  function onInput(event) {
    const el = event.target;
    let action = null;
    if (el.dataset.note) action = { type: 'setNote', field: el.dataset.note, value: el.value };
    else if (el.dataset.gear) action = { type: 'setGear', list: el.dataset.gear, lines: el.value.split('\n') };
    else if (el.dataset.coin) action = { type: 'setCoin', coin: el.dataset.coin, value: el.value };
    if (!action) return;
    state = reduce(state, action, c).state;
    previous = null;
    ui = { ...ui, canUndo: false };
    save();
    if (action.type === 'setNote' && action.field === 'name') {
      const title = root.querySelector('.title b');
      if (title) title.textContent = el.value.trim() || c.name;
    }
  }

  async function onImport(event) {
    if (event.target.id !== 'import-file') return;
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const restored = parseBackup(await file.text(), c);
      // Keep the sheet as it was, so a wrong file pick can be undone.
      previous = state;
      state = restored;
      ui = { ...ui, error: null, message: 'Backup restored', canUndo: true };
      save();
    } catch (error) {
      ui = { ...ui, error: null, message: error.message, canUndo: false };
    }
    render();
  }

  // The exported file already carries its own backup record. The record is kept on the device
  // only once the file was handed over, so a cancelled share sheet changes nothing. It is the
  // record of what went into the file, so it's copied over even if the player tapped something
  // while the share sheet was open. Undo is cleared, so it can't roll the record back.
  // (Where the device can't share files, a download counts as handed over.)
  async function onExport() {
    const at = now();
    const next = reduce(state, { type: 'backedUp', at: at.toISOString() }, c).state;
    const { filename, text } = exportBackup(next, at, c);
    try {
      await offer(filename, text);
      state = { ...state, backup: next.backup };
      previous = null;
      ui = { ...ui, message: 'Backup exported', canUndo: false };
      save();
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      ui = { ...ui, message: "Couldn't export the backup" };
    }
    render();
  }

  function dispatch(action) {
    const out = reduce(state, action, c);
    previous = out.undoable ? state : null;
    state = out.state;
    ui = { ...ui, error: null, message: out.message, canUndo: out.undoable };
    save();
    render();
  }

  function onTap(event) {
    const el = event.target.closest('[data-action]');
    if (!el || !root.contains(el)) return;
    const { action, arg } = el.dataset;
    switch (action) {
      case 'tab':
        tab = arg;
        ui = { ...ui, error: null };
        render();
        return;
      case 'damage':
      case 'heal':
      case 'temp': {
        const amount = parseAmount(root.querySelector('#amount')?.value);
        if (amount === null) {
          ui = { ...ui, error: 'Enter an amount first' };
          render();
          return;
        }
        dispatch({ type: action, amount });
        return;
      }
      case 'companion-damage':
      case 'companion-heal':
      case 'companion-temp': {
        const amount = parseAmount(root.querySelector(`[data-companion-amount="${arg}"]`)?.value);
        if (amount === null) {
          ui = { ...ui, error: 'Enter an amount first', errorAt: arg };
          render();
          return;
        }
        const type = { 'companion-damage': 'companionDamage', 'companion-heal': 'companionHeal', 'companion-temp': 'companionTemp' }[action];
        dispatch({ type, id: arg, amount });
        return;
      }
      case 'companion-renew': dispatch({ type: 'companionRenew', id: arg }); return;
      case 'item': dispatch({ type: 'toggleItem', id: arg }); return;
      case 'undo':
        if (previous) {
          state = previous;
          previous = null;
          ui = { ...ui, error: null, message: 'Undone', canUndo: false };
          save();
          render();
        }
        return;
      case 'short-rest': dispatch({ type: 'shortRest' }); return;
      case 'long-rest': dispatch({ type: 'longRest' }); return;
      case 'death-save': {
        const [kind, index] = arg.split(':');
        dispatch({ type: 'toggleDeathSave', kind, index: Number(index) });
        return;
      }
      case 'hit-die': {
        const [die, index] = arg.split(':');
        dispatch({ type: 'toggleHitDie', die, index: Number(index) });
        return;
      }
      case 'use': {
        const [id, index] = arg.split(':');
        dispatch({ type: 'toggleUse', id, index: Number(index) });
        return;
      }
      case 'toggle': dispatch({ type: 'toggle', key: arg }); return;
      case 'bind': dispatch({ type: 'setBind', bind: arg }); return;
      case 'shot': dispatch({ type: 'toggleShot', index: Number(arg) }); return;
      case 'reload': dispatch({ type: 'reload' }); return;
      case 'bullets': dispatch({ type: 'bullets', delta: Number(arg) }); return;
      case 'reload-app':
        save();
        reload();
        return;
      case 'export': onExport(); return;
      case 'import': root.querySelector('#import-file')?.click(); return;
      default:
    }
  }

  root.addEventListener('click', onTap);
  root.addEventListener('input', onInput);
  root.addEventListener('change', onImport);
  root.addEventListener('change', (event) => {
    if (event.target.dataset && 'trance' in event.target.dataset) dispatch({ type: 'setTrance', id: event.target.value });
    if (event.target.dataset && 'hexAbility' in event.target.dataset) dispatch({ type: 'setHexAbility', ability: event.target.value });
  });
  window.addEventListener('pagehide', save);
  render();
  return {
    getState: () => state,
    now,
    // A new version of the app has taken over this page: offer Reload in the message line.
    // It can arrive at any moment (often just after the app comes back to the front), so only the
    // message line is redrawn: a field being typed in keeps its caret and the keyboard stays up.
    // Tabs without a message line show it on the next redraw.
    updateReady() {
      ui = { ...ui, update: true };
      const line = root.querySelector('#message');
      if (line) line.outerHTML = messageLine(ui);
    },
  };
}
