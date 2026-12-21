/* Carnet Chine V5 : service worker « cache d'abord ». Tout l'app tient dans index.html ;
   ce fichier met en cache le paquet à l'installation, puis sert tout depuis le cache, sans réseau.
   Une nouvelle version (nouveau sw.js publié) remplace le cache à la prochaine ouverture en ligne ;
   tes données (localStorage) ne sont jamais touchées. */
const CACHE = 'carnet-chine-v7.8.0-359c1e514d';   // v7.8.0 (Hong Kong) ;   // v7.7.2 (sorties sans double repas) ;   // v7.7.0 (adresses Dianping et sorties) ;   // v7.6.1 (avis des gens) ;   // v7.6.0 (fast-food et sucré) ;   // v7.5.3 (liens des sous-fiches) ;   // v7.5.1 (lien sur le nom du lieu) ;   // v7.4.7 (liens vers les fiches dans les réponses) ;   // v7.4.5 (retrait du texte de test) ;   // v7.4.4 (correction depuis la discussion) ;   // v7.3.3 (photos uniques) ;   // v7.3.0 (Sans onglet Semaine) ;   // v7.1.0 (Nouveau style et photos) ;   // v7.0.0 (refonte : Semaine, IA en haut, Montrer, Explorer, Carnet, sauvegarde) ;   // v6.11.0 (Claude : abonnement Max ou crédits API) ;   // v6.10.0 (recherche des phrases, sauvegarde, mises à jour, typographie, grand écran, barre Montrer) ;   // v6.9.0 (lot 5 : Aujourd'hui, campus, retour) ;   // v6.8.0 (tes lieux et le bilan de tes questions halal) ;   // v6.7.0 (Carnet Chine v6.7.0 : la fiche « décider d'abord » et des noms lisibles) ;   // v6.6.0 (lot 3 de l'audit : signes, listes et carte) ;   // v6.5.0 (lot 2 de l'audit : l'IA) ;   // v6.4.3 (une source pour « Vérifiée ») ;   // v6.4.2 (défauts relevés par l'audit) ;   // v6.4.1 (doublons du navigateur) ;   // v6.4 (finitions) ;   // v6.3 (campus en rubriques, destinations en onglets, pluie) ;   // v6.2 (écrans clés) ;   // v6.1.1 (voyage : modifier, annuler) ;   // v6.1 (nouvelle organisation) ;   // v6.0 (V6 · fondations) ;   // v5.44 (positions hors de Xi'an, distances calculées) ;   // v5.43 (distances et trajets estimés) ;   // v5.42 (journées programmées) ;   // v5.41 (mode voyage) ;   // v5.40 (budget : dépenses ¥/€, voyages) ;   // v5.39 (habitués, seulement les nouveaux, à redécouvrir) ;   // v5.38 (ouvrir Amap sur iPhone) ;   // v5.37 (choix de l'IA sur les fiches) ;   // v5.36 (choix de l'IA, transfert) ;   // v5.35 (historique, photos) ;   // v5.34 (boutons discussion) ;   // v5.33 (champ discussion éditable) ;   // v5.32 (réglages GitHub à part) ;   // v5.31 (champs texte iPhone) ;   // v5.30 (discussion continue) ;   // v5.29 (Nouveautés sans réponses) ;   // v5.28 (discussion) ;   // v5.27 (fiches des 4 destinations) ;   // v5.26 (réponses mises en forme) ;   // v5.25 (« Reçu, en cours » = vérification en cours) ;   // v5.24 (renvoi d'une vérification tout de suite, avec confirmation) ;   // v5.23 (demande de vérification allégée, renvoi possible) ;   // v5.22 (bouton « Vérifier les informations », 4 destinations, menu plus clair) ;   // v5.21 (réponses privées synchronisées) ; v5.20 (mise à jour : fichiers relus sur le réseau à l'installation, bouton « Vérifier les mises à jour ») ; v5.19 (réponse à la remarque n° 1, publiée sur GitHub) ; v5.18 (« Nouveautés » et « Mes remarques », envoi GitHub seulement si réglé) ; v5.17 (finir avant la fermeture ; « déjà en ville » vérifié aussi) ; v5.16 (faisabilité : horaires à l'heure d'arrivée, trajets entre étapes, durée totale non écrite = inconnue, garde-fous le week-end et par secteur, « serré » jamais caché) ; v5.15 (retours de GPT : campus, à pied du campus ou vrai trajet ; faisabilité avec la durée longue, « serré » ; accueil refait chaque minute) ; v5.14 (corrections après contre-vérification : soir halal, « Manger » jamais caché, « À commander » des données, « Cette semaine » à venir) ; v5.13 (trois ajouts : d'où tu pars, 清真 autour de moi dans Amap, cette semaine) ; v5.12 (lot A de la refonte, 2de partie : fiche réordonnée et « À commander » visible, sceaux et carnet par mois, feuilles qu'on tire et retour arrière, mémoire d'état, une seule recherche, retouches) ; v5.11 (lot A de la refonte, 1re partie : rotation et garde-fous de l'accueil, carte d'accueil recomposée, sortie de secours halal de l'Explorer, pastille « Montrer », carton « Rentrer », « Tout effacer » sécurisé, système visuel réduit) ; v5.10 (contre-vérification « Ma vie à NPU » : retour avant minuit lisible sur la carte à 375 px, lignes 4 et 9, jours fériés de 3 musées, hôpital un jour férié) ; v5.9 (fiches 130-133 dans « Ma vie à NPU » : navette, résidence, colis, laverie, calendrier ; samedi 8 mai = jour ouvré) ; v5.8 (onglet « Ma vie à NPU » ; retour avant minuit : un seul calcul, DiDi et marge compris) ; v5.7 (écran « Explorer » : tous les lieux par type, secteur, halal, jour, statut) ; v5.6 (campus de Chang'an : position, village de 东大, piscine, DiDi estimé) ; v5.5 (variété de l'accueil, 22 h 30, matin tôt, grande prière, sorties ★) (le numéro change à chaque version publiée)
const PHOTO_CACHE = 'photos-carnet-v4';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-512.png'];
self.addEventListener('install', e => {
  /* v5.20 : cache:'reload' : les fichiers sont relus sur le réseau, jamais pris dans le cache HTTP du navigateur (GitHub Pages le garde
     10 minutes) ; sinon une nouvelle version pouvait mettre en cache l'ancien index.html */
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => (k.startsWith('carnet-chine-') && k !== CACHE) || (k.startsWith('photos-carnet-') && k !== PHOTO_CACHE)).map(k => caches.delete(k))))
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
      /* v7.1 : les photos libres se gardent au premier affichage, dans un cache à part qui survit aux mises à jour */
      if (url.pathname.includes('/photos/')) return fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(PHOTO_CACHE).then(k => k.put(req, c)); } return r; });
      return fetch(req);
    })
  );
});
