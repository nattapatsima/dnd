import { test, eq, ok } from './runner.js';

const APP_FILES = [
  './js/main.js', './js/boot.js', './js/character.js', './js/derive.js', './js/state.js', './js/storage.js',
  './js/render-play.js', './js/render-tabs.js', './css/sheet.css', './manifest.webmanifest', './icons/icon-180.png',
  './js/start.js', './js/trance-options.js', './dyme/', './dyme/index.html', './dyme/boot.js', './dyme/manifest.webmanifest',
  './js/characters/dyme.js', './bard/', './bard/index.html', './bard/boot.js', './bard/manifest.webmanifest',
  './js/characters/bard.js', './zenik/', './zenik/index.html', './zenik/boot.js', './zenik/manifest.webmanifest',
  './js/characters/zenik.js', './victor/', './victor/index.html', './victor/boot.js', './victor/manifest.webmanifest',
  './js/characters/victor.js',
];

test('every precached file loads', async () => {
  const src = await (await fetch('../sw.js')).text();
  const assets = JSON.parse(src.match(/ASSETS = (\[[\s\S]*?\])/)[1].replace(/'/g, '"'));
  for (const u of APP_FILES) ok(assets.includes(u), u);
  for (const u of assets) eq((await fetch(`../${u.slice(2)}`)).status, 200, u);
});

test('no external requests', async () => {
  for (const f of ['../index.html', '../dyme/index.html', '../dyme/boot.js', '../js/characters/dyme.js', '../bard/index.html', '../bard/boot.js', '../js/characters/bard.js', '../zenik/index.html', '../zenik/boot.js', '../js/characters/zenik.js', '../victor/index.html', '../victor/boot.js', '../js/characters/victor.js', '../css/sheet.css', '../js/main.js', '../js/render-play.js', '../js/render-tabs.js', '../manifest.webmanifest']) {
    ok(!/https?:\/\//.test(await (await fetch(f)).text()), f);
  }
});

test('manifest names the Home Screen app', async () => {
  const m = await (await fetch('../manifest.webmanifest')).json();
  eq([m.name, m.short_name, m.display, m.start_url], ['Phantom Sniper', 'Sniper', 'standalone', './']);
});

test('Dyme has its own Home Screen app', async () => {
  const m = await (await fetch('../dyme/manifest.webmanifest')).json();
  eq([m.name, m.short_name, m.display, m.start_url, m.scope], ['Dyme', 'Dyme', 'standalone', './', './']);
  for (const icon of m.icons) eq((await fetch(new URL(icon.src, new URL('../dyme/', location.href)))).status, 200, icon.src);
});

test('offline page visits fall back to their own page', async () => {
  // Run the real service worker source with a stand-in worker scope, then ask it which shell a visit gets.
  const src = await (await fetch('../sw.js')).text();
  const scope = { location: new URL('https://example.test/dnd/sw.js'), addEventListener() {} };
  const shellFor = new Function('self', 'caches', 'fetch', `${src}
return shellFor;`)(scope, {}, () => {});
  const base = 'https://example.test/dnd/';
  eq([`${base}dyme/`, `${base}dyme`, `${base}dyme/index.html`, `${base}bard/`, `${base}bard`, `${base}zenik/`, `${base}zenik`, `${base}victor/`, `${base}victor`, base, `${base}index.html`].map(shellFor),
    ['./dyme/index.html', './dyme/index.html', './dyme/index.html', './bard/index.html', './bard/index.html', './zenik/index.html', './zenik/index.html', './victor/index.html', './victor/index.html', './index.html', './index.html']);
});

test('the bard has its own Home Screen app', async () => {
  const m = await (await fetch('../bard/manifest.webmanifest')).json();
  eq([m.name, m.short_name, m.display, m.start_url, m.scope], ['Autognome Bard', 'Bard', 'standalone', './', './']);
});

test('Zenik has its own Home Screen app', async () => {
  const m = await (await fetch('../zenik/manifest.webmanifest')).json();
  eq([m.name, m.short_name, m.display, m.start_url, m.scope], ['Zenik', 'Zenik', 'standalone', './', './']);
});

test('every character has its own Home Screen icon, and all of them work offline', async () => {
  const assets = await (await fetch('../sw.js')).text();
  for (const who of ['dyme', 'bard', 'zenik', 'victor']) {
    const m = await (await fetch(`../${who}/manifest.webmanifest`)).json();
    eq(m.icons.map((i) => i.src), [`../icons/${who}-192.png`, `../icons/${who}-512.png`], who);
    const page = await (await fetch(`../${who}/index.html`)).text();
    ok(page.includes(`<link rel="apple-touch-icon" href="../icons/${who}-180.png">`), `${who}: iPad icon`);
    for (const size of [180, 192, 512]) {
      ok(assets.includes(`'./icons/${who}-${size}.png'`), `${who}-${size} saved for offline`);
      eq((await fetch(`../icons/${who}-${size}.png`)).status, 200, `${who}-${size}`);
    }
  }
});

test('Victor has its own Home Screen app', async () => {
  const m = await (await fetch('../victor/manifest.webmanifest')).json();
  eq([m.name, m.short_name, m.display, m.start_url, m.scope], ['Victor', 'Victor', 'standalone', './', './']);
});
