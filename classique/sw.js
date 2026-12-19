/* Carnet Chine, version classique v6.11.0 (dossier classique/). Carnet Chine V5 : service worker « cache d'abord ». Tout l'app tient dans index.html ;
   ce fichier met en cache le paquet à l'installation, puis sert tout depuis le cache, sans réseau.
   Une nouvelle version (nouveau sw.js publié) remplace le cache à la prochaine ouverture en ligne ;
   tes données (localStorage) ne sont jamais touchées. */
const CACHE = 'classique-v6.11.0';   // copie figée de la v6.11.0, gardée pour revenir en arrière
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-512.png'];
self.addEventListener('install', e => {
  /* v5.20 : cache:'reload' : les fichiers sont relus sur le réseau, jamais pris dans le cache HTTP du navigateur (GitHub Pages le garde
     10 minutes) ; sinon une nouvelle version pouvait mettre en cache l'ancien index.html */
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('classique-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // liens Amap, OSM : jamais interceptés
  if (url.searchParams.has('frais')) return;                 // v5.20 : « Vérifier les mises à jour » lit la version en ligne, sans le cache
  e.respondWith(
    caches.match(req, {ignoreSearch: true}).then(hit => {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('./index.html').then(r => r || fetch(req));
      return fetch(req);
    })
  );
});
