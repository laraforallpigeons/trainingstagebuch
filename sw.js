// Legt alle Dateien der App auf dem Gerät ab, damit sie ohne Empfang startet.
// Die Trainingsdaten liegen getrennt davon in IndexedDB und werden hier nie angefasst.
const PREFIX = 'trainingstagebuch-'
const CACHE = PREFIX + 'ca58e8d194ff'
const FILES = ["apple-touch-icon.png", "assets/index-CvmQW2Ki.js", "assets/index-bistSbDV.css", "icon-192.png", "icon-512.png", "./", "manifest.webmanifest"]

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('message', (e) => {
  if (e.data === 'aktualisieren') self.skipWaiting()
})
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  const key = e.request.mode === 'navigate' ? './' : e.request
  // ignoreVary: Manche Server schicken "Vary: Origin". Sonst fände der Speicher Skript und Gestaltung offline nicht.
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreVary: true })).then((hit) => hit || fetch(e.request)))
})
