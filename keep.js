// Lives on the public page: keeps the game's big files on the phone, so only a new version is downloaded again.
// Each file's address ends in its version (?v=...), so a kept file is never an old one. If anything here fails, the page downloads as before.
const ROOM = 400e6; // keep nothing when the phone has less free room for the page than this: the garden's save comes first
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'GET' && url.origin === location.origin && url.pathname.includes('/Build/') && url.searchParams.has('v')) e.respondWith(get(e, url));
});
async function get(e, url) {
  let box;
  try {
    box = await caches.open('purr-and-bloom');
    const kept = await box.match(url.href);
    if (kept) return kept;
  } catch { return fetch(e.request); }
  const fresh = await fetch(e.request);
  if (fresh.status === 200) {
    const copy = fresh.clone();
    e.waitUntil(keep(box, url, copy).catch(() => copy.body && copy.body.cancel().catch(() => {})));
  }
  return fresh;
}
async function keep(box, url, copy) {
  for (const old of await box.keys()) if (new URL(old.url).searchParams.get('v') !== url.searchParams.get('v')) await box.delete(old);
  const { quota = 0, usage = 0 } = await navigator.storage.estimate();
  if (quota - usage < ROOM) throw new Error('little room');
  await box.put(url.href, copy);
}
