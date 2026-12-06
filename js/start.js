// Starts a character's sheet on the page. Each character page has a tiny entry module
// that passes its build here.
import { mount } from './main.js';
import { storageKeys } from './storage.js';

// localStorage when the device allows it. If it's blocked, hand over a store that
// always fails, so the sheet still works for this session and warns that it isn't saving.
function deviceStorage(c) {
  const { probe } = storageKeys(c);
  try {
    const store = window.localStorage;
    store.setItem(probe, '1');
    store.removeItem(probe);
    return store;
  } catch {
    const blocked = () => { throw new Error('storage blocked'); };
    return { getItem: blocked, setItem: blocked, removeItem: () => {} };
  }
}

// A new service worker takes over as soon as it is installed, but this page keeps running the
// old version until it reloads. Tell the sheet when that happens, so it can offer Reload.
// A page with no controller at start is a first install: its first controller is not an update,
// but any controller after that is (the page may live on for days in the background).
// Also check for a new version whenever the page comes back to the front: an iPad Home Screen
// app resumes from the background instead of starting again, so it would rarely check otherwise.
export function watchForUpdates(container, onReady, doc = document) {
  if (!container) return;
  let controlled = Boolean(container.controller);
  container.addEventListener('controllerchange', () => {
    if (controlled) onReady();
    controlled = true;
  });
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState !== 'visible') return;
    Promise.resolve(container.getRegistration()).then((reg) => reg && reg.update()).catch(() => {});
  });
}

// swUrl: the site's one service worker, relative to the page (e.g. './sw.js' or '../sw.js').
export function start(character, { swUrl }) {
  const app = mount(document.getElementById('app'), { character, storage: deviceStorage(character), now: () => new Date() });

  // Cache every file so the sheet opens with no signal at the table.
  if ('serviceWorker' in navigator) {
    watchForUpdates(navigator.serviceWorker, () => app.updateReady());
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(swUrl).catch(() => {});
    });
  }
}
