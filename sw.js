/* Le mie password - funzionamento senza Internet.
   Cambia VERSION a ogni aggiornamento: l'app mostrerà «È disponibile un aggiornamento». */
const VERSION = 'lmp-0.4.3';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/fonts.css',
  'js/vendor/hash-wasm-argon2.umd.min.js', 'js/vendor/jspdf.umd.min.js', 'js/pdf-fonts.js', 'js/pdf.js', 'js/crypto-core.js', 'js/kdbx.js', 'js/words.js', 'js/app.js', 'js/argon2-worker.js',
  'fonts/atkinson-hyperlegible-next-latin-400-normal.woff2', 'fonts/atkinson-hyperlegible-next-latin-600-normal.woff2',
  'fonts/atkinson-hyperlegible-next-latin-700-normal.woff2', 'fonts/atkinson-hyperlegible-next-latin-ext-400-normal.woff2',
  'fonts/atkinson-hyperlegible-next-latin-ext-600-normal.woff2', 'fonts/atkinson-hyperlegible-next-latin-ext-700-normal.woff2',
  'fonts/atkinson-hyperlegible-mono-latin-400-normal.woff2', 'fonts/atkinson-hyperlegible-mono-latin-700-normal.woff2',
  'fonts/atkinson-hyperlegible-mono-latin-ext-400-normal.woff2', 'fonts/atkinson-hyperlegible-mono-latin-ext-700-normal.woff2',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
