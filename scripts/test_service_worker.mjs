import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(ROOT, 'service-worker.js'), 'utf8');
const listeners = {};
const stores = new Map();
const scope = 'https://example.github.io/buhariki/';
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const fetchLog = [];

function keyOf(request) { return typeof request === 'string' ? request : request.url; }
const caches = {
  async open(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const map = stores.get(name);
    return {
      async put(request, response) { map.set(keyOf(request), response.clone()); },
      async match(request) { const response = map.get(keyOf(request)); return response ? response.clone() : undefined; }
    };
  },
  async keys() { return [...stores.keys()]; },
  async delete(name) { return stores.delete(name); }
};

const self = {
  registration: { scope },
  location: new URL(scope),
  navigator: { onLine: true },
  clients: { async claim() {} },
  async skipWaiting() {},
  addEventListener(type, callback) { listeners[type] = callback; }
};

async function fakeFetch(request) {
  const url = keyOf(request);
  fetchLog.push(url);
  if (url === new URL('index.html', scope).href || url === scope) {
    return new Response(html, { status: 200, headers: { 'content-type': 'text/html' } });
  }
  const parsed = new URL(url);
  if (parsed.origin === 'https://cdn.example.com') return new Response('cached bottle image', { status: 200, headers: { 'content-type': 'image/jpeg' } });
  const rel = parsed.pathname.replace('/buhariki/', '');
  const local = path.join(ROOT, rel);
  if (fs.existsSync(local) && fs.statSync(local).isFile()) {
    return new Response(fs.readFileSync(local), { status: 200 });
  }
  return new Response('missing: ' + rel, { status: 404 });
}

const context = {
  self, caches, fetch: fakeFetch, URL, Response, AbortController,
  Promise, Map, Headers, setTimeout, clearTimeout, console
};
vm.createContext(context);
vm.runInContext(source, context, { filename: 'service-worker.js' });

let installPromise;
listeners.install({ waitUntil(p) { installPromise = p; } });
await installPromise;
const cacheNames = await caches.keys();
if (cacheNames.length !== 1) throw new Error('Expected one versioned cache, got ' + cacheNames.length);
const cache = await caches.open(cacheNames[0]);
const required = [
  'index.html', 'styles.css', 'app.js', 'agora-voice.js', 'firebase-config.js', 'manifest.webmanifest',
  'assets/icon-192.png', 'assets/icon-512.png', 'assets/apple-touch-icon.png',
  'assets/art/table-scene.webp', 'assets/art/paper.webp', 'assets/art/club-wall.webp', 'assets/art/club-food.webp', 'assets/ai-avatar.svg',
  'assets/food/sandwiches.svg', 'assets/food/salad.svg', 'assets/food/fruit.svg', 'assets/food/cheese.svg', 'assets/food/canapes.svg',
  ...['male', 'female'].flatMap(kind => Array.from({ length: 10 }, (_, i) => `assets/avatars/${kind}-${String(i + 1).padStart(2, '0')}.webp`))
];
for (const file of required) {
  const hit = await cache.match(new URL(file, scope).href);
  if (!hit) throw new Error('Not cached: ' + file);
}
const rootHit = await cache.match(scope);
if (!rootHit) throw new Error('Root navigation alias was not cached');

// Offline navigation must return the cached current document.
self.navigator.onLine = false;
let offlineResponse;
listeners.fetch({
  request: { method: 'GET', mode: 'navigate', url: scope, headers:new Headers() },
  respondWith(p) { offlineResponse = p; }
});
const offline = await offlineResponse;
if (!offline || !offline.ok || !(await offline.text()).includes('name="yuch-version" content="0.3.5"')) {
  throw new Error('Offline navigation did not return the current cached document');
}

// With network restored, navigation must request a fresh document before falling back.
self.navigator.onLine = true;
const before = fetchLog.length;
let onlineResponse;
listeners.fetch({
  request: { method: 'GET', mode: 'navigate', url: scope, headers:new Headers() },
  respondWith(p) { onlineResponse = p; }
});
const online = await onlineResponse;
if (!online || !online.ok || fetchLog.length <= before) throw new Error('Network-first navigation did not fetch the current document');

console.log('PASS: Service Worker install and complete static precache');
console.log('PASS: cached root navigation alias');
console.log('PASS: offline navigation fallback returns version 0.3.5');
console.log('PASS: online navigation attempts network before cache fallback');
// Activation removes caches left by superseded builds.
stores.set(`buhariki:${scope}:0.1.6`, new Map());
stores.set(`buhariki:${scope}:0.1.5`, new Map());
stores.set(`buhariki:https://example.github.io/other/:0.1.6`, new Map());
let activationPromise;
listeners.activate({ waitUntil(p) { activationPromise = p; } });
await activationPromise;
const afterActivation = await caches.keys();
if (afterActivation.includes(`buhariki:${scope}:0.1.6`) || afterActivation.includes(`buhariki:${scope}:0.1.5`) || !afterActivation.includes('buhariki:https://example.github.io/other/:0.1.6')) throw new Error('Legacy draft cache was not removed');
console.log('PASS: superseded draft caches removed on activation');
// Cross-origin branded product images are cached after their first online view.
const remoteUrl = 'https://cdn.example.com/jack-daniels.jpg';
let remoteResponse;
listeners.fetch({
  request: { method: 'GET', mode: 'no-cors', destination: 'image', url: remoteUrl },
  respondWith(p) { remoteResponse = p; }
});
const remote = await remoteResponse;
if (!remote || !remote.ok) throw new Error('Remote bottle image fetch failed');
const cachedRemote = await cache.match(remoteUrl);
if (!cachedRemote) throw new Error('Remote bottle image was not cached');
console.log('PASS: cached assets:', required.length + 1);
console.log('PASS: remote bottle images cached after first online load');
