# Nouveautés et remarques : mode d'emploi pour l'IA qui maintient l'app

## Deux dépôts
- `skewikd/carnet-chine` (public) : l'app (GitHub Pages) et ce fichier, avec `CHANGELOG.json` à la racine.
- `skewikd/carnet-chine-remarques` (privé) : les remarques envoyées depuis l'app, en issues.

## Côté app
- « Réglages » > « Mes remarques » : saisie, liste, état (en attente, envoyée avec numéro d'issue).
- Envoi seulement si le dépôt et un jeton sont saisis dans « Envoi sur GitHub ». Le jeton reste sur le téléphone (clé `carnet-chine-github`), jamais dans l'export.
- Jeton conseillé : jeton à portée fine, seul dépôt `carnet-chine-remarques`, permissions « Issues » (messages) et « Contents » (photos, et synchro depuis la 7.31.0) en « Read and write », date d'expiration.
- Une issue = une remarque. Titre `Remarque : <1re ligne>`, corps = texte complet + version de l'app, date (UTC) et identifiant `rq-…`.

## Réponses dans le carnet depuis la v5.21

- Répondre dans l’issue du dépôt privé avec le compte propriétaire, même si aucune nouvelle version du site n’est nécessaire. Donner une réponse autonome, car le carnet affiche le dernier commentaire du propriétaire par remarque, selon la date de modification.
- « Nouveautés » et « Mes remarques » relisent les commentaires des issues à l’ouverture, au retour au premier plan ou en ligne, toutes les 45 secondes quand la rubrique est visible, et sur demande avec « Actualiser ». Seules les remarques envoyées depuis le carnet local ou importées et associées au dépôt configuré sont affichées.
- Le cache des réponses reste sur le téléphone, en dehors de l’export. Le changement de dépôt ou de jeton, l’oubli du jeton et « Tout effacer » suppriment ce cache.

## Maintenance

1. Vérifier la remarque et son historique. Si elle est ambiguë, demander une précision dans l’issue privée et la laisser ouverte.
2. En cas de changement du site, tester la modification, actualiser la version, le cache de sw.js et le journal public dans CHANGELOG.json et DATA.changelog dans index.html. Ne jamais publier les messages privés, les codes de test ou les identifiants personnels.
3. Après vérification, répondre dans l’issue privée puis la fermer si la demande est résolue. Fermer la PR de notification sans la fusionner.

## Demandes de vérification d'un lieu (depuis la v5.22)

- Le bouton « Vérifier les informations » d'une fiche crée une issue privée ordinaire : titre `Remarque : Vérifier les informations · <nom> [<identifiant>]`, corps qui commence par `<!-- carnet-verif v1 lieu=<identifiant> rq=<rq-…> -->`, puis ce que dit la fiche, la date de la demande et ce qu'il faut vérifier.
- Répondre dans l'issue avec le compte propriétaire, en un commentaire final autonome qui commence par deux lignes :
  `Statut : vérifié` (ou `partiel`, ou `impossible`)
  `Vérifié le : AAAA-MM-JJ`
  puis les changements, les sources datées et les incertitudes. Un message sans ligne « Statut : » (par exemple « Reçu, en cours ») s'affiche « Vérification en cours » : la vérification ne se termine qu'avec un message qui commence par « Statut : … ».
- Le carnet lit le dernier commentaire du propriétaire : le commentaire final avec « Statut : … » doit donc être le dernier. Fermer l'issue ensuite.
- Depuis la v5.23, la demande dit de répondre seulement dans le ticket, sans toucher au site. Si la fiche doit changer, le dire dans la réponse. La correction de index.html (champs `prix`, `horaires`, `h`, `adresse`, et `verifie` en AAAA-MM-JJ) se fait ensuite, sur une demande séparée du propriétaire.
- Une demande sans réponse peut être renvoyée depuis la fiche (après confirmation) : un nouveau ticket est créé. L'ancien peut être fermé sans réponse.

## v5.28 : la discussion

- « Mes remarques » s'affiche maintenant comme une discussion. Le fonctionnement ne change pas : chaque message crée un ticket « Remarque : … », et la dernière réponse du propriétaire du dépôt s'affiche comme réponse.
- Les messages ordinaires (hors vérification) se terminent par une section « Échanges précédents » : les 3 derniers échanges, question et réponse résumées. Elle sert seulement de contexte : répondre au message du haut.
- Avant de répondre, lire CONTEXTE.md dans le dépôt des remarques.

## v5.30 : discussion continue

- Une discussion = une issue. Les messages suivants sont des commentaires de SkewiKD terminés par `<!-- carnet-suite rq=… -->` ; le workflow ouvre alors une nouvelle PR « Carnet Chine - remarque #N ». Relire tout le fil et répondre au dernier message ; laisser l'issue ouverte.
- « Fiche jointe » : le lieu dont parle le message.

## v5.36 : choix de l'IA qui répond

- Sous le champ de la discussion, trois boutons : GPT principal (`gpt1`), GPT secondaire (`gpt2`), Claude Max (`claude`). Le choix est gardé sur le téléphone (clé `carnet-chine-ia`, hors export) et n'envoie rien.
- Chaque message (ouverture d'issue, commentaire de suite, demande de vérification) se termine par `<!-- carnet-demande v1 id=rq-… ia=… -->`, après `carnet-suite`. Le workflow du dépôt privé lit ce marqueur et ne déclenche que l'IA choisie (détails : `ROUTAGE.md` du dépôt privé). Message sans marqueur (app plus ancienne) = GPT principal.
- Réponses : terminer par `<!-- carnet-reponse v1 id=<rq de la demande> ia=gpt1|gpt2|claude -->`. L'app affiche le nom de l'IA ; une réponse sans marqueur est attribuée à l'IA du dernier message qui la précède. Les marqueurs sont cachés à l'affichage.
- Claude répond avec le bot github-actions (seules ses réponses et erreurs signées par marqueur sont lues). États lus dans les commentaires `carnet-routage … etat=routage|transmise|encours|erreur` du bot.
- « Transférer à » : nouveau commentaire `ia=<autre> transfert=<rq d'origine>`, qui reprend texte, fiche et chemins des photos déjà envoyées. Répondre à la demande d'origine.
- Fichier modifié directement dans index.html (pas de reconstruction) : `IAS`, `iaChoisie`, `marqueDemande`, `etatDemande`, `transfererDemande`, `verifDerniere`.

## v5.39 : habitués, « seulement les nouveaux », « à redécouvrir »

- Nouveau statut `habitue` dans `P.statuts` (à côté de `envie`, `plus`, `non`), exporté comme les autres. Un tampon ne fait plus reculer une sortie dans le classement (`rankKey`) ; seule « Pas pour moi » la fait passer après.
- `S.nouveaux` (gardé dans l'état d'écran, clé `carnet-chine-v5-etat`) : écarte les sorties dont l'étape principale est tamponnée (`kind:'fait'`).
- Rotation : `choixRedec` dans `compute()` ; mémoire des sorties déjà montrées à l'accueil dans `carnet-chine-en-avant` (sur le téléphone, hors export).

## v5.40 : budget

- Menu > « Budget » (rien à l'accueil). `P.depenses` : `{id:'dp-…', d, m, dev:'CNY'|'EUR', cat:repas|transport|logement|sorties|achats|autre, voy:''|'avant'|id de DEST|'autre', note?, t}`. `P.budget` : `{total (€, null = aucun), taux (1 € = x ¥), dev (dernière devise), t, suppr (ids supprimés)}`. Les deux sont dans l'export.
- Import : fusion par identifiant ; une dépense supprimée (dans `suppr`) ne revient pas ; réglages du budget : le plus récent (`t`) gagne.
- Valeurs de départ : 5 100 € (scénario moyen du 12 déc. 2026) et 7,20 ¥ (BCE, 4 déc. 2026). Avant le 23 févr. 2027 : devise € et voyage « Avant le départ » par défaut.
- Fonctions : `openBudget`, `budAjouter`, `budSuppr`, `budModifier`, `budReglage`, `cleanDepense`, `cleanBudget`.

## v5.41 : mode voyage

- Séjour gardé dans `P.voyages[dest].sej` : `{du, au, ok (dates confirmées), pause (retour à Xi'an forcé), heb (id de la fiche d'hébergement), fait:{clé:1}}` ; exporté avec `P.voyages`, fusion à l'import par destination (le plus récent `t` gagne), nettoyé par `cleanSej`.
- Actif si `ok` et `todayISO()` (date simulée comprise) entre `du` et `au`, sans `pause` : `voyActif()`. Accueil (`voyAccueilHTML`), carte (`carteVoyHTML`, en surcouche de la carte de Xi'an) et budget (voyage par défaut) basculent.
- Données de préparation : `VYP` (réservations avec `j` = jours d'ouverture avant la date, `h` = heure, niveau et source ; périodes `ev` ; jours `fe` ; budget), tirées des dossiers `knowledge/claude/dossier-*.md` le 13 déc. 2026. Jours fériés : `DATA.dated`. Train : ouverture à J-14 (15 jours, jour du départ compris ; 新华网, 9 sept. 2026).
- Fonctions : `sejHTML`, `vyResa`, `vyAlertes`, `vyReserve`, `sejMaj`, `voyPause`, `vyConfirmer`, `vyCocher`.

## v5.42 : journées programmées

- `VYD[dest]` : journées `{id, t, z (coin), meteo (dehors|dedans|mixte), pas (jours fermés), s:[[moment, à ne pas rater, manger, options]], manque}` ; une référence = id de fiche ou code de `VYL[dest]` (adresses des dossiers sans fiche : zh, fr, h, a, x, n, w/pas). Tirées des dossiers le 13 déc. 2026.
- Journée du jour : `vyJourneeDuJour` (rotation selon le jour du voyage, sans les journées fermées ce jour-là ni, si « Il pleut », celles en plein air) ; « Autre journée » enregistre le choix dans `sej.choix[date]` (exporté).
- « Et après ? » : même coin d'après le dossier (pas de coordonnées hors Xi'an), sans ce qui est fermé aujourd'hui.

## v5.43 : distances et trajets

- `VYT[idJournée][indexMoment] = {v, e}` : `v` = trajet depuis le moment d'avant (affiché « ↳ » avant le moment), `e` = écart entre les choix du moment (« ↔ » après les options). Affiché seulement quand c'est utile.
- Toutes les valeurs sont ESTIMÉES par Claude d'après les adresses des dossiers (13 déc. 2026), non mesurées : OpenStreetMap n'a pas répondu et les fiches hors Xi'an n'ont pas de coordonnées. L'app le dit sous la journée. À remplacer par des mesures si des coordonnées sont ajoutées.

## v5.44 : positions hors de Xi'an

- `VYC[dest][ref] = {g: GCJ-02 [lon, lat], w: WGS-84, p: 'lieu'|'proche'|'zone', ou: ce que représente le point, s: source}`. Source : OpenStreetMap (élément cité par son id), lu dans Overture Maps 2026-11-18 le 13 déc. 2026 ; conversion WGS-84 → GCJ-02 (algorithme habituel, contrôlé sur xian-001).
- `vyMesures` calcule, par moment, l'écart max entre choix localisés et le trajet depuis le moment d'avant (lieu principal à lieu principal, affiché à partir de 300 m). Distance à vol d'oiseau ; durée déduite (à pied 4,5 km/h + 25 % de détours jusqu'à 25 min, sinon DiDi 22 km/h en ville + 5 min, route au-delà de 40 km).
- Affichage : calculé d'abord ; l'estimation `VYT` reste quand rien n'est calculé ou quand des choix n'ont pas de position.
- Fiches complètes hors Xi'an : `coord` ajouté au chargement (sans `xy`, donc jamais sur la carte de Xi'an), sauf `zone`.
- 78 lieux sans position fiable : ne pas en inventer ; à compléter par un relevé Amap vérifiable.

## v6.1 : cinq onglets, onglet IA, envoi sans perte ni doublon

- Navigation : onglets `accueil` (Aujourd'hui), `explorer` (vues Lieux, Carte, Guides : `xVue`), Montrer (carton), `ia`, `carnet`. Le menu n'existe plus : les réglages sont dans Carnet (`openSettings` = séjour et campus, `openReglagesGH` = IA et GitHub, `openDonnees`, `openTheme`, `openVersion`). « Mes remarques » est devenu l'onglet IA.
- Onglet IA : `renderIA`, vues `IA_VUE` = `disc` | `verif` | `nouv` (`iaVue`). Brouillon du champ : clé `carnet-chine-brouillon` ; dernier contact réussi avec GitHub : `carnet-chine-github-contact` ; réponses reçues par IA : `carnet-chine-ia-preuves`. Les trois restent sur le téléphone, hors export.
- Messages (`P.remarques`) : `ia`, `transfertDe`, `lieuDe` et l'état d'envoi `envoi` {t0, n, der, proch, inc, cree, def, cible, err} survivent au redémarrage (avant, l'IA choisie était perdue). `rqBorne` ne retire jamais un message en attente.
- Envoi (`envoyerRemarques`, puis `envoyerSousVerrou`) : un seul envoi à la fois et dans l'ordre (verrou Web Locks `carnet-chine-envoi`, sinon bail `carnet-chine-envoi-verrou`). `envoi.inc` est écrit AVANT chaque création. Après une coupure, un délai dépassé ou une erreur 5xx, `rqRetrouver` cherche le marqueur `carnet-demande v1 id=<rq> ` (tickets les plus récents, ou commentaires du ticket depuis 24 h) : trouvé = envoyé ; absent = nouvel essai ; impossible de conclure = on attend. 401, 403, 404, 410, 422 : arrêt, sans nouvel essai automatique. Ne jamais changer ce marqueur ni le retirer d'un corps de message : il empêche les doublons.
- Deux onglets ouverts : `rqFusion` reprend ce que l'autre a écrit sur les messages, sans jamais reculer ; un message retiré ne revient pas.
- Séjour : `P.reglages.sejour` {du, au, ok} (par défaut 2027-03-01 → 2027-06-30, non confirmé) ; `CHINE` en découle.
- Journal : `DATA.changelog` n'embarque que les 4 dernières versions et celles qui répondent à des remarques ; l'historique complet reste dans `CHANGELOG.json`.
- Tests avant publication : `tests/gardefous.mjs` (poids, erreurs, système visuel, hors ligne, migration) et `tests/ia-coupures.mjs` (23 scénarios de coupure avec un faux GitHub : chaque message part exactement une fois).

## v6.2 : écrans clés

- Fiches compactes : `DATA.fiches` n'écrit plus les valeurs par défaut listées dans `FDEF` (faux, null, chaîne vide, liste vide) ni `v5` quand il vaut l'identifiant ; le chargement les remet à l'identique avant toute lecture. En ajoutant une fiche, on peut omettre ces champs ; ne jamais lire `DATA.fiches` directement, passer par `FICHES`.
- Accueil avant l'arrivée (`prepHTML`) : titre, ligne de séjour, carte « Ta préparation » (tri, installation, export ; touche → `openDonnees`), tri un par un (`[data-tri]`, progression « n / 20 »). Pas de billets de la semaine avant l'arrivée.
- Accueil sur place (`soirHTML`) : date, titre du créneau, puces `.cx-p` (`data-ctl` = quand, dou, sect, wx, nouv) qui ouvrent la feuille unique `openChoix` à la bonne rubrique (`S.choixSec`). `openSect` et `openWx` n'existent plus. La carte dit pourquoi elle est en tête (`choixMot`) et garde « Comment je choisis » (`openClassement`). Faits : seules les valeurs connues, puis « Non trouvé : … ».
- Fiche (`openFiche`) : ligne de provenance (niveau, date de vérification la plus récente via `ficheVerif` : `f.verifie`, `f.rev`, demandes résolues ; « Sources » ouvre le pli des sources), valeurs connues puis `[data-non-trouve]`, actions « Montrer ce lieu » (`openShow('chauffeur', id)`), « Y aller », « Demander à l'IA » (`discuterFiche`). Barre du bas : « Tamponner » et un seul choix de statut (sélecteur natif, `toggleStat(id, '')` = à découvrir). Plus de bouton « Montrer » dans les en-têtes de feuilles.
- Vérification (`verifHTML`) : état et bouton sur la même ligne ; la date de vérification n'est affichée qu'une fois, dans la ligne de provenance.
- Carton (`renderShow`) : onglets `halal`, `chauffeur` (« Ce lieu »), `campus` (« Rentrer »), `plus` (« Phrases ») ; tout autre `S.show` revient à `halal`. « ‹ Fiche » quand une fiche est dessous. Questions halal : `S.qa` {i, r} (`qaRep`), résumé et avis prudent après 5 réponses (jamais en rouge). Écran allumé : `wlMaj` (Screen Wake Lock) à chaque ouverture ou fermeture du carton et au retour au premier plan ; « Écran maintenu allumé » seulement si la demande a réussi. Paysage (`orientation: landscape` et hauteur ≤ 500 px) : texte agrandi, onglets et boutons masqués.
- Voyages : une seule source de dates (`vyDefaut`, `vySug`, `vyGarde`) ; Chengdu calcule son programme sur le voyage confirmé, sinon sur le formulaire (`cdDates`, `cdProgHTML`). Un brouillon pendant « Modifier » ne change rien tant qu'il n'est pas confirmé.
- Éléments principaux marqués `data-principal` (objet du tri, titre de la proposition, phrase ou nom du carton) : `tests/gardefous.mjs` vérifie qu'ils sont visibles sans défiler en 375 × 667 et 390 × 664.

## v6.3 : campus en rubriques, destinations en onglets, pluie

- Campus (`renderNPU`) : index en tuiles `.npu-t` (glyphes `NPU_GZ`), une page par rubrique (`S.npuRub`, `npuVa(id)`, `[data-npu-rub]`) ; `npuOuvrir` ouvre la bonne rubrique. L'état garde `npu`.
- Destinations (`destHTML(id)`) : en-tête `destTeteHTML`, carte `vyCarteHTML` (repliée, formulaire ou voyage confirmé ; `S.vyForm`, `vyOuvrir`, `vyFermer`), onglets `destOngs` / `destO(k)` (`S.vyO` = prog, resa, lieux, infos ; gardé dans l'état sous `vo`), contenus `destProgHTML`, `destResaHTML`, `destLieuxHTML`, `destInfosHTML`. `couvHTML`, `chengduHTML`, `lanzhouHTML`, `sejHTML` et `renderVoyagesBase` n'existent plus.
- Dates en vigueur : `vyDates(id)` (voyage confirmé, sinon formulaire, sinon dates notées, sinon pour Chengdu les dernières choisies ou suggérées). Le programme, les alertes (`destAlHTML`) et la liste à réserver (`vyResa(id, D)`, `D` peut être null : délais seulement) en dépendent. `vyBrouillon` met à jour sur place puis `destMaj()`.
- Lanzhou : `lzVersion(V)` choisit la version d'après les dates ; un choix explicite est gardé avec la clé des dates (`P.voyages.lanzhou.pour`).
- Alertes : `vyAlertes` renvoie `foule` pour un pont ou un jour férié (libellé « Foule ») ; « À éviter » reste pour ce que le dossier dit d'éviter.
- Mode voyage : `vyJourneeInfo(a)` (journée de base, remplacement sous la pluie, `abri`, `rien`) ; `vyPluieHTML`, `vyPluie()` ; l'état garde la pluie du jour sous `pl`. Les lieux fermés ou « pas aujourd'hui » vont dans `[data-vy-autres-jours]`.

## v6.4 : finitions

- Carte : `carteTeteMaj()` construit l'encadré du haut et les boutons (`#mapBtns`) ; l'explication s'affiche à la première visite (`localStorage` « carnet-chine-carte-vu »), puis derrière « ? » (`S.carteAide`). « Me situer » (`meSituer`, `Carte.moi`) n'apparaît qu'après un test noté « ok » (`localStorage` « carnet-chine-me-situer » : ok ou decale, `moiReponse`). La position GPS (WGS-84) est projetée avec `CARTE.origin`, `CARTE.k`, `CARTE.q` ; hors du cadre, rien n'est dessiné.
- Légende des points : `LEG_HTML`, en tête des listes qui en ont (Explorer, `openListe`, lieux des destinations). Retirée en v6.6 (voir plus bas).
- Import : `importText(texte, 'texte' | 'fichier')` adapte le message ; le résumé cite toujours les dépenses.
- Version : `version.json` (écrit par le script de version) est lu par `verifierMaj` ; la page entière n'est relue que s'il manque.
- `tests/gardefous.mjs` (LOT 4) : débordement et chevauchements à 320, 375, 390 et 430 px, cartons en paysage.

## v6.4.1 : doublons créés par le navigateur

- Constat (banc d'essai local, Chrome) : si la connexion est coupée juste après que GitHub a reçu une écriture, sur une connexion déjà utilisée, Chrome renvoie lui-même la requête. GitHub reçoit alors deux exemplaires portant le même marqueur `carnet-demande v1 id=rq-…`. Safari ne devrait pas le faire pour un POST (règle HTTP), mais ce n'est pas vérifié.
- L'app fait le ménage pendant la lecture des réponses (`menageDoublons`) : elle garde toujours l'exemplaire qu'elle connaît (`r.cid` pour un commentaire, `r.issue` pour un ticket), supprime les autres commentaires du propriétaire portant le même marqueur, et ferme (`state_reason: not_planned`) les autres tickets ouverts portant le même marqueur. Un ticket ou un commentaire sans ce marqueur exact n'est jamais touché. Refus 403 ou 404 : l'app n'insiste pas.
- Pour le routage : un ticket fermé par ce ménage est un doublon ; sa réponse éventuelle n'est pas affichée par l'app.
- Tests : `tests/ia-coupures.mjs`, scénarios 24 et 25 (25 scénarios en tout).

## v6.4.2 : « Vérifiée » exige une source

- Une réponse de vérification ne s'affiche « Vérifiée » que si elle cite au moins une source : un lien, ou une ligne `Sources : …` qui n'est pas « aucune ». Sinon : « Réponse sans source », et la date de vérification de la fiche ne bouge pas. Écrire donc les sources sur une ligne `Sources : …` (liens, ou plateformes avec leur date).
- `Statut : terminé` n'est plus lu comme `vérifié` (il compte comme `partiel`) : s'en tenir à `vérifié`, `partiel` ou `impossible`.
- La date de vérification affichée est le jour de réception de la réponse, à l'heure du téléphone. La ligne `Vérifié le : AAAA-MM-JJ` reste demandée.
- Le premier message d'une discussion écrit avant le réglage GitHub reste la discussion affichée après le réglage. Tests : `tests/ia-coupures.mjs`, scénarios 26 à 28 (28 en tout).

## v6.5 : lot 2 de l'audit (IA)

- Réponses non lues : `vuNonLues()` compte les réponses plus récentes que `vu.rep` (tout est lu quand la discussion est à l'écran) et que `vu.lus[numéro]` (une vérification est lue quand sa fiche ou la liste des vérifications est à l'écran). La pastille de l'onglet IA affiche ce nombre ; les nouveautés n'y comptent plus.
- Erreur d'une IA : un commentaire `carnet-erreur v1 id=rq-… ia=…` remplace la bulle d'attente de cette demande (une seule bulle) ; « Actualiser » et « Transférer » s'affichent dessous.
- Jeton refusé : toute réponse 401 de GitHub est notée (`carnet-chine-github-contact`, champ `refus`) et effacée par le premier succès ou un changement de dépôt ou de jeton. Une demande « à confirmer » est revérifiée tout de suite, en lecture seule : trouvée, elle est confirmée sans attendre ; absente avant la fin du délai, on attend sans renvoyer.
- Délai de première réponse par IA : médiane, sur ce téléphone, entre l'envoi (`r.te`, nouveau champ des messages envoyés) et le premier commentaire `carnet-reponse` qui porte l'identifiant de la demande.
- « Demander à l'IA » (`demanderIA(texte, fiche)`) préremplit la discussion en cours, sans rien envoyer. Tests : `tests/ia-coupures.mjs`, scénarios 29 à 32 (32 en tout) ; `SEUL=29,30` ne rejoue que ces scénarios.

## v6.6 : lot 3 de l'audit (signes, listes, carte)

- Un signe, un sens : le rond (`.fia`, dessiné en CSS ; `.fia.c` plein, `.fia.e` à moitié, `.fia` ou `.fia.i` vide) ne dit que la fiabilité, et il est toujours suivi de son mot (confirmé, envisagé, simple idée, ou la règle). `FIA` passe du niveau à la classe, `FIA_MOT` du mot à la classe ; `semMark(r)` sert aux marques de la semaine. Ne pas remettre de rond ailleurs : le halal s'écrit avec `hTag(lvl)` (`HTAG` : « 清真 confirmé », « 清真 probable », « halal non vérifié », « non adapté »), l'ouverture avec `.ouv.on`, `.ouv.maybe` ou `.ouv.off` (« ouvert jusqu'à… »), une vérification demandée par un mot. Les étoiles passent par `starsHTML(s)`, lues « incontournable, 3 étoiles sur 3, avis de Claude ».
- Page « Signes et sources » (`openNiveaux`, ex « Comment lire les fiches ») : fiabilité, halal, ouverture, ★, mentions grises, symboles de la carte, GCJ-02 / WGS-84 et position du campus, licence OSM, sources.
- Explorer : deux lignes par lieu (`xRow`) : le nom court, puis halal écrit, station (`xStation`, coupée à la première virgule), distance, prix et ★. Les noms courts sont dans `NOMC` (ligne longue juste avant `TXU`) et passent par `nomListe(id, f)` : `NOMC`, sinon `SHORT.nom`, sinon l'accroche. `SHORT.nom` reste le nom des sorties. Un nouveau lieu sans nom court affiche son accroche : lui en écrire un, assez court pour tenir sur une ligne à 375 px. Le tri est au-dessus de la liste (`xTriHTML`, sélecteur `#xs-ordre` : recommandés ou près d'une station) et n'est plus dans la feuille des filtres.
- Carte : titre « Lieux par station de métro » (`[data-carte-titre]`) ; légende de 3 symboles (`LEG_SVG`, `LEG_MOTS`, `carteLegHTML`) derrière « ? » et dans « Signes et sources » ; les adresses relevées (`nPunaises()`) ont une punaise. Le « ≈ » du sceau est retiré ; son étiquette lue dit « N lieux posés à cette station ».
- Tests : `tests/gardefous.mjs`, section H. Sur 10 écrans en 390 × 664 : aucun petit rond sans texte, aucun ● ◐ ○ dans le texte, aucun `.fia` sans mot, aucun `::before` rond hors de `.fia`. Explorer : 169 lieux, médiane ≤ 70 px par lieu, au moins 5 lieux entiers à l'écran, pas de légende, tri visible.

## v6.7 : lot 4 de l'audit (la fiche)

- La fiche commence par ce qui sert à décider. Ordre : nom court (`[data-fiche-nom]`, `nomListe(id, f)`), chinois (`.zhname.f-zh`) et pinyin, ★ · type · quartier, une ligne de fiabilité (`fiabTeteHTML`), le bloc de décision (`decHTML`, `[data-dec]`), l'alerte, puis les boutons. Le résumé (`[data-avis]`, en romain, 3 lignes, un toucher l'ouvre), « À commander » et les plis viennent après. L'accroche sert de résumé quand la fiche n'en a pas.
- Bloc de décision, une ligne par point (`.dec-r[data-dec-k]`) : Halal (`hTag` et la preuve sur une ligne, `halalLigne` ; une mise en garde sur l'alcool ou le porc loin dans le texte remonte en ocre), Ouvert ? ou Horaires (`ouvFiche`), Prix et Station ou Accès (`stInfo`), sans les parenthèses de source (`sansSourcesPar`, mots dans `MOTS_SRC`). « Ouvert ? » n'est calculé que sur place (ou en aperçu) et seulement si chaque version des horaires ne contient que des plages simples (`plagesSimples`) ; sinon le texte des horaires s'affiche, une version par ligne. Jours de fermeture et dernière entrée restent sous la ligne.
- Ligne de fiabilité : le niveau, puis la vérification la plus récente avec son origine : dossier (`f.rev.label`, `f.verifie` ou « Vérifié le … » de `f.fiab`), IA (réponse au statut « vérifié », datée du jour de réception) ou ton dernier tampon. Le lien « Sources » ouvre le pli « Sources et fiabilité » (`sourcesFicheHTML`) : adresse, fiabilité, revérification, halal, horaires, prix, accès, source du résumé (`AVIS_SRC`), position sur la carte (coordonnées repliées), ce qui n'est pas encore relevé.
- Résumés : 17 résumés de Xi'an qui citaient leurs sources ont une version sans source dans `AVIS_NET` (ligne juste après `NOMC`) ; la source est dans `AVIS_SRC`. `avisDe(id, f)` sert à la fiche et à la carte du tri. Corriger un résumé de la liste : modifier `AVIS_NET`, pas `avis`.
- Réponse de vérification, en plus des lignes `Statut :` et `Vérifié le :` : une ligne par point, qui commence par `vérifié`, `changé` ou `pas trouvé`, puis la valeur et sa source datée :
  `Halal : vérifié · 清真 sur l'enseigne (photo Dianping, 2027-03-01)`
  `Horaires : changé · 7 h-21 h (Amap, 2027-03-02)`
  `Prix : …` et `Adresse : …`
  Le carnet les affiche point par point (`verifPoints`, `[data-verif-points]`) et met un point « changé » sous la ligne concernée du bloc de décision (`[data-ia-change]`). La fiche elle-même ne change pas : la correction d'index.html reste une demande séparée.
- Mots : « Pas encore relevé » au lieu de « Non trouvé : … », plus de numéro de ticket (lien « sur GitHub »), plus de coordonnées dans les réglages du campus, « un export du Carnet Chine » au lieu de « export de la V5 », empreinte de version dans « Détails techniques ».
- Noms écrits seulement en caractères (demande du 14 décembre 2026) : `STPY` (juste avant `latTexte`) donne à chaque nom connu ses lettres latines et, au besoin, son sens, au format compact `clé=latin=sens;…` (`钟楼=Zhonglou=tour de la Cloche`) : stations, gares, villes, quartiers, rues, plats et sources les plus cités (255 noms). `stTexte(zh, sens)` écrit le tri « près du métro Zhonglou, tour de la Cloche » et les stations des listes ; `stLat` sert à la carte et aux cases « Station ». Ailleurs, `latiniser` (un `MutationObserver`) met les lettres latines devant chaque nom connu, sauf s'il est déjà écrit juste avant ou juste après, et jamais dans les cartons (`#show`), la ligne chinoise des fiches (`.zhname`), « À commander » (`[data-cmd]`), les saisies, ni un élément écrit avec `lang="zh-Hans"` dans le gabarit. Ajouter un nom : une entrée dans `STPY`. Les 35 lieux dont l'accroche commençait par les caractères prennent leur nom de `NOMC` (boucle juste après `NOMC` ; ce qui suivait le nom chinois passe dans `ACC_SUITE`, utilisé comme résumé) ; les 33 adresses des dossiers de voyage ont leur nom dans `COUV_FR`, les caractères en seconde ligne. Le bus « 346区间 » s'écrit « 346 court », expliqué une fois dans sa rubrique du campus. Restent en caractères : les citations entre guillemets (traduites quand un prix en dépendait) et des noms secondaires dans le texte des dossiers des autres villes.
- Tests : `tests/gardefous.mjs`, section I (343 fiches ; « Montrer » au premier écran en 390 × 664 pour au moins 150 fiches de Xi'an, pas de « Non trouvé », une seule fiabilité, résumé de 3 lignes, halal dans le bloc) ; `tests/ia-coupures.mjs`, scénario 33 (33 en tout) ; `tests/gardefous.mjs`, section J (noms lisibles : tri, lignes de l'Explorer dans 7 villes, 343 fiches, étapes et repas d'Aujourd'hui, stations de la carte).

## v6.8 : lot 4 de l'audit (tes lieux et tes questions halal)

- Questions halal (écran « 清真 », « Phrases », `PH.cards.halal.questions`) : dès qu'une réponse n'est pas la bonne (`good`), le bilan dit en rouge « ✕ À éviter : N réponse(s) pose(nt) problème. Dans le doute, ne mange pas ici. » ; sinon « Réponses rassurantes, mais ce n'est pas une preuve : seule l'enseigne 清真 compte. ». « Noter sur « … » » (le lieu ouvert sous l'écran, fiche de restauration ou lieu à toi : `hqIci`) ou « Noter dans un lieu » (sélecteur `S.plus==='qnote'`, recherche par nom, caractères ou pinyin) enregistre le bilan dans `P.halalQ[id] = {d, t, ko, n}` : date AAAA-MM-JJ, horodatage, nombre de réponses qui posent problème, nombre de questions. Il est exporté et importé (le plus récent gagne).
- Un bilan avec au moins un « non » (`ko > 0`) met le lieu « ✕ À éviter » partout : `hqApplique()` remplace `FICHES[id].h` par `{…h, lvl:'evite', t:'À éviter'}` et garde l'ancien dans `h0`. Le niveau `evite` (`HRANK` -1, `HWORD` et `HTAG` « ✕ À éviter », puce `.hc.evite` rouge avec `data-rouge`) passe après tous les autres dans les tris, n'est jamais proposé comme repas (`halalSite`, `isFood`), perd son « 清 » sur la carte et 40 points dans la réserve d'un voyage. La fiche dit la date, le nombre de réponses en cause et le statut d'avant (`hqLigne`, `[data-hq]`), avec « Annuler » (`hqAnnuler`, toast avec retour). Un bilan rassurant reste une note sur la fiche et ne change jamais le statut : jamais « 清真 confirmé », seule l'enseigne compte.
- Tes lieux (`P.mine`) ont une fiche (`openMine`) : nom, caractères, « Lieu ajouté par toi le … · rien n'est encore vérifié », bloc de décision (Halal, Adresse, Note), « Montrer ce lieu », « Y aller » (recherche Amap par le nom), « Demander à l'IA » (question préremplie avec le nom et l'adresse) et « Faire vérifier et compléter » (`verifHTML` ; `lieuV(id)` donne une pseudo-fiche, et la demande ajoute une ligne « À compléter » : nom exact, adresse, station et sortie, horaires, prix moyen). « Supprimer ce lieu » est un lien rouge à part (`data-danger`), avec retour.
- Collage d'un partage (`cleanPaste`) : « 商户 », « 店铺 », « 店名 », « 名称 » ou « 我在这里 » suivis de « ： » donnent le nom, « 地址 » ou « 位置 » l'adresse ; téléphone, horaires, prix moyen, note, liens et phrases d'invitation de Dianping sont retirés. L'adresse tapée ou collée à la main est nettoyée de même (`cleanAdr`).
- Tests : `tests/gardefous.mjs`, section K (collages Amap et Dianping ; un « non » visible sur la fiche, dans l'Explorer et le Carnet, et retiré des repas proposés ; « Annuler » ; bilan rassurant sans effet sur le statut ; fiche d'un lieu à toi et son « non » ; export puis import du bilan).

## v6.9 : lot 5 de l'audit (Aujourd'hui, campus, retour)

- Avant le départ, le titre d'Aujourd'hui compte les jours (`data-compte`, « Xi'an dans N jours », `j = vyDiff(aujourd'hui, sejourDe().du)`) ; le sous-titre garde « date à confirmer » tant que « Dates confirmées » n'est pas coché (`sejourDe().ok`). Pas de liste de tâches : « Ta préparation » reste comme en v6.8 (point 3 refusé).
- Barre « Demander à l'IA… » (`iaBarreHTML`, `data-ia-barre`) : sous le sous-titre avant le départ, sous les sorties sur place, en bas en voyage. Elle appelle `demanderIA('')` : onglet IA, saisie prête, rien ne part sans « Envoyer ». Aucune question suggérée (refusé).
- Retour avant minuit sans point de départ supposé : `rmGare()` donne l'heure limite au métro d'arrivée (`RMD.gare`, 西安国际医学中心 : `limite - didiMax - marge` = 23 h 15), puis « DiDi 25-35 min et 10 min de marge ». Les stations connues deviennent des repères (« pour y être à temps, pars au plus tard de : Zhonglou 钟楼 22 h 36… »). Même règle sur le campus, le carton Rentrer, Aujourd'hui, le repère « Rentrer le soir » et Mes repères.
- Campus « réponse d'abord » : chaque élément d'une rubrique commence par sa question (`.npu-q`) et sa réponse en gras (`.npu-rep`, `NPU_REP` ou la 1re ligne sans le nom ni la source) ; le reste et les sources se replient (`npuPli`, `details.npu-f`), sauf « À éviter », « Attention » et les téléphones. Transports : 749 → 399 mots à l'écran.
- Ouverts depuis Aujourd'hui (« Ma vie à NPU », « N idées de week-end », carte « Le campus maintenant », « Le guide de … » en voyage), le campus et les week-ends restent dans Aujourd'hui : `S.via = 'accueil'` (`showTab(t, via)`, `depuisAccueil`, `VIA_A` = npu, guides, voyages), l'onglet Aujourd'hui reste allumé, retour « ‹ Aujourd'hui » à la même place (défilement à part, clé `accueil:<écran>`), « ‹ Week-ends et voyages » depuis une destination. La liste des destinations (`destListeHTML`) est partagée avec Explorer › Guides, inchangé. L'origine (`via`, `de`) est gardée dans l'état de session.
- Bug de la v6.7 corrigé : les grands caractères des destinations (`.zz`) recevaient leurs lettres latines (« Chengdu 成都 » débordait sur le nom) ; `.zz` rejoint `LAT_SAUF`.
- Description de l'app (manifeste) : « … cartons à montrer. Questions à l'IA quand le réseau passe. » La barre d'onglets ne change pas (point 6 refusé).
- Poids : CSS mort retiré (`.ia-choix`, `.regl`, `.dep-s`), quatre aides jamais appelées retirées, commentaires d'historique raccourcis (le détail reste ici). index.html : 1,899 Mo pour une limite de 1,9 Mo : le prochain lot doit faire de la place avant d'ajouter.
- Tests : `tests/gardefous.mjs`, section L (titre et date à confirmer ; barre IA sans suggestion et sans envoi ; campus et week-ends depuis Aujourd'hui, retour à la même place ; Explorer inchangé ; règle du retour sur cinq écrans ; réponse d'abord dans les six rubriques ; caractères des destinations), et l'écran « week-ends depuis Aujourd'hui » dans les sections B et G.

## v6.10 : lot 6 de l'audit (recherche des phrases, sauvegarde, mises à jour, coulisses, typographie, grand écran)

- Refusés le 14 décembre 2026 : le carton « Urgence » (déjà écarté avec le lot 1, rien n'a été codé) et les notifications quand une IA répond (le routeur privé ne change pas).
- Recherche (P32) : `phrasesTrouvees(raw)` cherche dans `PH.groups` (78 phrases) et deux cartons (`PH_CARTES` : les 5 questions halal, « Ce que je ne mange pas »). Les synonymes de moins de 4 lettres sont écartés (« hui », du groupe halal, trouvait « aujourd'hui ») ; le pinyin n'est comparé qu'au mot tapé (3 lettres au moins). 12 résultats au plus, groupe « Phrases à montrer » (`data-res-phrase`). Une phrase s'ouvre en grand : `ouvrirPhrase(gi, i)`, `S.plus = 'phrase'`, `S.phr`, `S.phG` (groupe rouvert au retour, `data-phrases-retour`). Dans Montrer › Phrases utiles, chaque phrase est un bouton (`.phb`, 48 px au moins).
- Sauvegarde (P29) : à l'export, `P.exportT` (heure exacte) et `P.exportN` (empreinte des notes, `notesEmpreinte()`, les notes n'ont pas d'heure) ; gardés par `cleanStoreV5`, jamais exportés. `depuisCopie()` compte statuts, tampons, lieux à toi, dépenses, voyages et bilans halal plus récents que la copie, et « des notes » si l'empreinte a changé. Le Carnet (`donneesLigne()`) passe en ocre (`.rappel`) dès 14 jours sans copie, ou sans copie du tout, s'il y a au moins un changement. « Mes données » (`copieHTML()`) dit la date et le détail ; la protection du stockage est lue par `navigator.storage.persisted()` à chaque ouverture (`protectionMaj`), bouton « Demander la protection » (`proteger()`) si elle manque. Source : WebKit, « Updates to Storage Policy », 10 août 2023 (persist() accordé selon des heuristiques, par exemple une app ouverte depuis l'écran d'accueil).
- Mises à jour (P28) : `localStorage['carnet-chine-maj']` = `{ok, ko}` (heures de la dernière vérification réussie et du dernier essai sans réponse), écrit par `verifierMaj` (`majNoter`) ; « Version » l'affiche (`#maj-der`, `majDerLigne()`), le Carnet aussi (« vérifiée aujourd'hui / hier / le 11 déc. », `majQuand`, déclarée en `function` car le Carnet est dessiné avant la fin du script). Conseil pour la Chine : GitHub n'est pas bloqué en bloc mais peut être lent ou coupé (Wikipédia, « Censorship of GitHub », état 2024 : envisagé) ; données mobiles d'une carte française en itinérance (récits de voyageurs et vendeurs d'eSIM : envisagé).
- Coulisses (P10) : « à ta demande (exception au plafond) » retiré de la Grande Mosquée ; titres des deux repères « ancienne synthèse » nettoyés, niveau et source d'origine dans une ligne à part (`data-rep-niveau`) ; « ancienne note » devient « simple idée » (marques `horM`, `backM`, `TXU['ancienne-note']`, `RES_HOR` les reconnaît) ; « non écrit dans le dossier » devient « non relevé(s) » dans les données (`NT_RE` le reconnaît) et « pas encore relevé » dans le code ; « dossier » devient « guide » dans les textes des voyages (les sources gardent « dossier Chengdu, 28 nov. 2026 ») ; « Mes mots, ceux de l'ancien carnet » devient « Tes statuts » ; « recopiés des dossiers » disparaît ; « fiche vérifiée le … » dans la ligne de fiabilité.
- Typographie (P17) : `typoFr` passe dans le même observateur que `latiniser` : espace insécable (U+00A0) après « et devant » : ; ! ?, entre un nombre et son unité (h, min, km, m, kg, ¥, €, %, an, jour, nuit, semaine, mois, heure, minute), dans « 8 h 30 » et après « ≈ ». Jamais dans `textarea, input, select, option, script, style, svg, code, pre, [contenteditable]`. Césure (`hyphens:auto`, `lang="fr"`) des paragraphes `.txt, .note, .sub, .why, .pq, .dest-lead, .prep-sej`, jamais des titres. Dans les tests, lire le texte avec `\s` ou en remplaçant U+00A0 par une espace.
- Grand écran (P26), à partir de 700 px de large (iPad, iPhone couché) : chaque écran (sauf la carte) en colonne de 640 px centrée, feuilles et toast aussi ; la barre d'onglets ramène ses cinq onglets dans la colonne ; le carton Montrer reste en pleine largeur (il sert couché, en grand).
- Cibles de 44 px : segments (`.seg button`), pastilles (`.pill`), puces (`.xchip`) et le bouton « Revenir » de l'aperçu gardent leur dessin ; un `::after` invisible agrandit leur zone de toucher à 44 px (les `select` des puces débordent de 5 px ; `.xpuces` a 4 px de marge intérieure pour ne pas les couper). Lien « Sources » de la fiche : 44 px. Raison : grossir le dessin faisait perdre une ligne entière dans l'Explorer (5 lieux entiers en 390 × 664).
- « Ma vie à NPU » reste sous « Les incontournables » : remonté sous « Ta préparation », il repoussait la carte du tri hors du premier écran (garde-fou « objet du tri visible sans défiler » en 375 × 667 et 390 × 664).
- Barre d'onglets (choix B, fait le 14 décembre 2026 entre « A · disque dans la barre », « B · sceau rectangulaire » et « garder l'actuel ») : « Montrer » est un sceau de 44 × 30 px (rayon 8, `--t15`, sans bordure) posé dans la barre ; plus de disque qui dépasse au-dessus. Tous les onglets font 52 px ; icône 24 px + 3 px de marge en haut et en bas = hauteur du sceau, d'où une seule ligne de base pour les cinq libellés. Colonne centrale de 64 px ; sous 340 px, 56 px et libellés à −0,02 em : « Aujourd'hui » en gras reste à 3,5 px du bord de l'écran (il en dépassait de 0,6 px), 9 px au moins entre deux libellés. `ajusteAccueil` mesure toujours le haut du sceau : il est maintenant dans la barre, le premier écran d'Aujourd'hui gagne environ 12 px. Règles mortes `.tabbar.t6` retirées.
- Nom lu = texte vu (WCAG 2.5.3, règle axe `label-content-name-mismatch`) : « Ma vie à NPU » (raccourci campus) n'a plus d'`aria-label` ; son texte visible est lu, suivi de « Ouvrir Ma vie à NPU » pour les lecteurs d'écran (`.sr`), seul 校 reste caché. Carte : la bulle d'une station est le premier enfant de son groupe et son texte finit par une espace (invisible en SVG), si bien que le texte vu « près de Sajinqiao 7 » est le début du nom lu « près de Sajinqiao : 7 lieux posés à cette station… ». La bulle se place à 21 px du centre quand la station a l'anneau 清真 (16 px sinon), et l'anneau compte pour 19 px dans le calcul de place : plus aucune bulle ne touche un anneau ou un sceau (avant : 1 à 4 chevauchements de 2 à 4 px selon l'écran et le zoom ; mêmes bulles affichées, une de plus en 320 px).
- Poids : limite relevée de 1,9 à 1,95 Mo (garde-fou A) ; ce lot ajoute ≈ 11 Ko de fonctions. index.html : 1,910 Mo.
- Tests : `tests/gardefous.mjs`, section M (recherche des phrases et ouverture en grand ; sauvegarde, rappel et protection ; dernière vérification des mises à jour ; aucune note de coulisses dans le code ni les données ; typographie et césure ; cibles de 44 px ; aucune requête externe), grand écran en 1024 × 768 et 844 × 390 ; barre d'onglets et bulles de la carte en 320 × 568 et 390 × 844 (le test échoue sur la v6.9 : sceau hors de la barre, deux lignes de base). 13 garde-fous de plus, 63 en tout.

## v6.11 : Claude par l'abonnement Max ou par les crédits API

- « Qui répond ? » : sous les trois IA, trois choix pour Claude (clé `carnet-chine-claude-src`, hors export) : `auto` (Max, puis crédits API si Max n'a pas pu), `max`, `api`. Le choix part dans le marqueur : `<!-- carnet-demande v1 id=rq-… ia=claude [transfert=rq-…] src=auto|max|api -->` (jamais pour GPT). Détails côté workflow : `ROUTAGE.md` du dépôt privé.
- Réponse de Claude : `<!-- carnet-cout v1 src=api modele=… usd=… -->` ou `<!-- carnet-cout v1 src=max -->` juste avant `carnet-reponse`. L'app affiche « Claude (crédits API) » et le coût estimé, et dans « Qui répond ? » les dépenses du mois (réponses relevées sur ce téléphone) et une estimation des réponses restantes sur 100 $.
- Fonctions : `CSRC`, `claudeSrc`, `choisirSrc`, `marqueDemande`, `iaNomRep`, `dollars`, `depensesApi`, `claudeSrcHTML`. Test : `tests/credits-api.mjs`.

## v7.8 : Hong Kong

- Destination `hongkong` (DEST, `X_VILLES`, `RECH_VILLES`, `VY_VILLE`, `CODE_FICHE`) : 38 fiches `hongkong-…` (codes du dossier R1-R7, H1-H4, A1-A10, N1-N4, F1-F6, M1 ; sans code : `cc` Cuisine Cuisine, `ck` et `ckd` Chungking, `l13` Lady 13, `mq` mosquée de Kowloon, `mira`), listées dans `DATA.villes5.hongkong`, zones dans `DATA.quartiersV.hongkong`. Source : `knowledge/claude/dossier-hong-kong.md` (21 déc. 2026) et la ligne Hong Kong de `reserve-chine.md`.
- Couverture : deux champs facultatifs, affichés seulement s'ils existent : `alerte` {titre, texte, points:[{k, t, f, l, niveau}]} (le visa, en tête de « L'essentiel » et d'« Infos », `destVisaHTML`) et `aSavoir` [{k, x:[citations avec niveau], avis}] (« À savoir avant de partir », `destSavoirHTML`). Toutes les citations {t, f, l} sont des extraits exacts du dossier.
- « À réserver » (`VYP[dest].res`) : `qd` = moment fixe écrit tel quel (ex. au dépôt du visa) ; `av` = date limite, N jours avant le départ (« au plus tard le … », « trop tard pour ces dates »). `ev` accepte `k:'foule'` : jours fériés propres à la destination (fériés de Hong Kong 2027 ; `DATA.dated` reste la Chine continentale).
- Cartes : `PLANS_DEST` (Hong Kong). Pas de décalage GCJ-02 à Hong Kong : dans `VYC.hongkong`, `g` = `w` (WGS-84), `coord.crs` = `wgs84`. « Y aller » ouvre Plans sur iPhone (maps.apple.com) et Google Maps ailleurs (`plansLiens`, `plansAutour`, attribut `data-plans`, pas de message « Amap ne s'est pas ouvert ») ; Xi'an et les villes du continent gardent Amap.
- Positions : 21 points d'OpenStreetMap (Overture 2026-11-18, lu le 21 déc. 2026), 13 « lieu » donnent un itinéraire, 8 « zone ». Restos sans élément OSM (Islam Food, Wu Zhi Jian, Marouf…) : sans position.
- `sansIllu:true` sur une fiche : pas d'illustration générique (cour chinoise pour une auberge de Kowloon, marché de nuit pour le Star Ferry…).

## v7.10.0 : classement des voyages et « J'ai X jours » (21 déc. 2026)
- `DEST` est dans l'ordre du classement de Claude pour un premier voyage en Chine (`rang`), avec une ligne `pq` (la raison) affichée sous le nom dans la liste des destinations (`destListeHTML`). Pour changer l'ordre : déplacer la ligne et renuméroter `rang`.
- `JX` (juste avant `destListeHTML`) : pour 2, 3, 4, 5 et 7 jours et plus, le créneau conseillé et trois destinations dans l'ordre (conseil, puis deux autres choix), avec raison et budget. `jxHTML()` dessine le bloc `#jx` en haut de la liste, `jxChoisir(k)` le redessine seul ; choix gardé dans `S.jx` (pas exporté). Une destination dont le séjour (`sejOf`) est terminé est « déjà faite » et passe la main.
- Créneaux 2027 (gov.cn, 5 nov. 2026) : Qingming 3-5 avril ; 1er mai 1er-5 mai, sam. 8 mai travaillé ; Dragon Boat seulement le mer. 9 juin.

## v7.12.0 : Shenzhen (21 déc. 2026)
- Destination « avec dossier » comme Hong Kong (source : knowledge/claude/dossier-shenzhen.md) : `DEST` (rang 12), couverture citée, 9 fiches `shenzhen-…`, 3 quartiers (`sz-futian`, `sz-luohu`, `sz-nanshan`), `VYP.shenzhen`, 2 journées dans `VYD`, `RECH_VILLES`, `X_VILLES`, `VY_VILLE`, `CODE_FICHE`. Amap (GCJ-02) comme les autres villes du continent ; pas de positions relevées.
- `JX` : une entrée peut porter `titre` (combinaison, ex. « Shenzhen puis Hong Kong ») ; le bouton ouvre la destination `id`. Jusqu'à 4 idées par durée.

## v7.13.0 : voyages à plusieurs villes (21 déc. 2026)
- Un voyage du Sud peut combiner Guangzhou, Shenzhen et Hong Kong. Rangé sous la ville de la page (`P.voyages[main].sej`) : `sej.villes = [{id, n}]` (ordre du trajet, somme = nombre de jours ; sinon ignoré par `cleanSej`) et `sej.hebs = {ville: fiche}` pour le logement des autres villes (`s.heb` reste celui de la ville principale).
- Ordre fixe `VY_SUD` : Guangzhou, Shenzhen, Hong Kong en dernier (une seule traversée de la frontière). Répartition `vyRepartir(ids, n, main)` au plus fort reste selon `VY_POIDS` (2, 2, 3 : Hong Kong a 6 journées écrites) ; si n < nombre de villes, la ville de la page passe d'abord. Trajets entre villes : `VY_TRANSF` (sources et niveaux dedans).
- `voyActif()` renvoie `main` (la clé du voyage) et `id`/`d` = ville du jour, `seg`, `segs`, `si`, `multi`, `ni` (jour dans la ville). Tout ce qui écrit dans le voyage passe par `a.main` (pause, « Autre journée »).
- `vyPlanVille(id, du, n)` : une journée de `VYD` par jour, sans doublon tant qu'il en reste, hors jours de fermeture (`pas`), en respectant `pref` (jours de la semaine, ou jour férié) ; sert au « Jour par jour » et au mode voyage. `sz-baie` a `pref:[5,6]` (lumières du parc des Talents).
- Page : formulaire avec les villes (− / + / Retirer / + ville), `destProgVHTML` (jour par jour, visa de Hong Kong en tête si besoin), `vyResaV` (un seul aller, un seul retour, transferts datés, un logement par ville, les réservations de chaque ville préfixées ; `hk:1` = conseil masqué quand Hong Kong est dans le voyage ; ce qui demande 7 jours ou plus compte depuis le départ du voyage), Lieux et Infos par ville. Une ville incluse dans le voyage d'une autre affiche « Dans ton voyage … » (`voyDe`).
- `JX` : `villes` sur les combinaisons ; chaque carte ouvre la destination avec le formulaire prérempli (`jxOuvrir(k, i)`, la durée choisie et la répartition).
- Test : `tests/multi-villes.mjs` (118 vérifications : chaque carte de « J'ai X jours », dates, durée plus courte, villes ajoutées et retirées, À réserver, Lieux, Infos, mode voyage jour par jour, carte, pause, export, modifier, annuler).

## v7.17.1 : « Rentrer » en voyage et recherche du quotidien (21 déc. 2026)
- Carton « Rentrer » : pendant un voyage (`voyActif()`), `rentrerVoyage(a)` montre le logement de la ville du jour. Ordre : adresse collée (`sej.adrs = {ville: texte}`, 200 caractères, gardée par `cleanSej`), puis hôtel du guide (`vyHebOf`), sinon il demande où tu dors. Choisir un hôtel du guide efface l'adresse collée de cette ville. Le campus reste à un geste (`S.rentrerNPU`, remis à zéro à chaque ouverture). Voyage en pause ou hors dates : campus, comme avant.
- Recherche : synonymes niujie = 牛街, pharmacie, distributeur (ATM, DAB, ICBC), SIM. Les mots précis (pharmacie, banque, colis…) ne ramènent plus toutes les fiches « pratique ». `RECH_AUTOUR` : pour 药店, 取款机 et 医院, un bouton cherche autour de toi dans Amap (Plans ou Google Maps à Hong Kong), car le carnet n'a pas de fiche de pharmacie.
- Test : `tests/rentrer-recherche.mjs` (24 contrôles).

## v7.18.0 : « Manger maintenant » (21 déc. 2026)
- Aucun écran ni bouton nouveau : quand « Type » vaut « Manger » seul, pendant le séjour (ou en « Aperçu de mars »), `P.tri` passe à `maintenant` et `xMaj` dessine `manHTML(L, v)`. Avant le départ, rien ne change. La recherche « j'ai faim », « manger ce soir » (`manFaim`) réutilise la même liste.
- Classement `manEtat` + distance : mètres, + 1 500 si horaires inconnus, + 700 si « peut-être ouvert », + 3 000 si ça ferme avant d'avoir le temps d'y manger, + 300 si 清真 seulement probable. Fermés et halal non vérifié ou non adapté : dans des plis. Jamais « ouvert » sans horaire écrit. Quand deux heures de fermeture se contredisent, la plus tôt est affichée.
- Origine (`manOrigine`) : position si elle est à moins de 60 km d'une adresse de la ville affichée, sinon campus (`campusOf()`) à Xi'an, sinon pas de distance. La position reste en mémoire (`MOIP`) ; seul l'accord est noté (`carnet-chine-position-ok`). `MOI_KEY='decale'` : position reconvertie en WGS-84.
- `MANP` : 152 repères WGS-84 pour les distances seulement (`l` bâtiment, `r` rue courte ou carrefour, `z` quartier ou rue longue). Ne jamais s'en servir pour « Y aller » ni pour une épingle : ce n'est pas la porte. Sans repère : quelques adresses hors de Xi'an ou à rue trop longue, classées en dernier.
- Test : `tests/manger.mjs` (32 contrôles).
- Bouton flottant IA (`.ia-haut`), remplacé par l'onglet IA : CSS mort retiré, avec la marge de 78 px qu'il réservait en haut des écrans.
- `ZONES[].eat` : est, nord, ouest, porte Sud et grande pagode disent « rien de confirmé, des adresses probables ».

## v7.19.0 : enseignes, tri, fiches, campus (22 déc. 2026)
- `ENS = {id: [enseigne, plat]}` : enseigne lue en pinyin sans tons. Au chargement `f.acc = NOMC[id] = 'Enseigne, plat'` et l'ancienne accroche passe dans `f.plat` (affichée sous le nom dans la fiche, indexée par la recherche). Un nouveau restaurant : ajouter sa ligne dans `ENS`. Sans enseigne propre (« 兰州牛肉面 ») : pas de ligne.
- Tri : `P.tri` vaut `etoiles` ou `maintenant` ; `station` n'existe plus. « Près d'ici » hors « Manger » (`presHTML`) n'est proposé que si 60 % des lieux du type ont une position (`presOk`).
- Fiche : `sansRefs` retire du corps les parenthèses faites SEULEMENT de sources et de dates ; un degré de confiance reste écrit. Le texte d'origine est dans « Sources et vérifications » › « Textes complets ». `estLien` y envoie les liens Amap et Dianping ; « Amap renvoie une autre succursale » reste dans « Bon à savoir ».
- `xian-256` à `xian-267` : relevé Amap du 22 déc. 2026 (`npu-campus-halal-amap.md`). Halal « probable » au mieux. `xian-264` (同盛源) est « non vérifié » : Amap se contredit. 葫芦头泡馍 n'a pas de fiche, il est signalé « à éviter » dans `xian-110`.

## v7.20.0 : horaires de Xi'an (22 déc. 2026)
- Relevé `xian-halal-horaires-amap.md` : horaires « (Amap) » ajoutés aux restaurants halal de Xi'an, adresse quand elle a un numéro de rue, `amapId` corrigé si le relevé a trouvé la bonne fiche.
- Amap montre une AUTRE succursale pour 10 fiches (127-b, 169, 186, 213, 216, 219, 221, 230, 251, 253) : pas d'horaires sur la fiche ; ceux de l'autre succursale sont écrits dans « Bon à savoir ». Ne pas les recopier dans `horaires`.
- Halal : `why` dit si 清真 est sur Dianping et Amap, ou sur Dianping seulement. Aucun passage à « confirmé » : le nom est déclaré par le commerce, l'enseigne n'est pas vue.
- `q:'train'` (Hancheng, Yan'an, Ankang, Luoyang, Tianshui) : pli « Hors de Xi'an, à la journée » dans `manHTML`, jamais mêlé à la liste.
- `manEtat` : horaires écrits mais trop complexes pour être lus → « voir la fiche », pas « horaires inconnus ».
- Test : `tests/manger.mjs` (48 contrôles).

## v7.21.0 : prévenir à temps (22 déc. 2026)
- `voyAVenirHTML` : le prochain voyage à partir de 21 jours, et TOUT voyage confirmé dont une réservation est ouverte ou ouvre sous 7 jours (`voyUrgent`). Deux cartes au plus, puis un lien vers la liste.
- `quand.d = {iso, m, lim}` (dans `vyQuand` et les trains) : date exacte d'une ouverture (`m` = minutes, heure de Chine, 0 si non écrite) ou d'une limite (`lim`). Sert à `voyUrgent` et au calendrier.
- Une réservation hors programme dont la fiche est en « envie » passe dans la liste principale, comptée depuis le premier jour du voyage.
- `semAgenda` : un pont s'annonce 21 jours avant (`pontHTML`, trains 15 jours avant, jour du départ compris), sauf si un voyage est déjà prévu dessus.
- `calICS` : fichier .ics fabriqué sur le téléphone, heures en UTC. Partage natif, sinon téléchargement. Pas testé sur un vrai iPhone.
- Test : `tests/rappels.mjs` (20 contrôles).

## v7.22.0 : le bon moment pour partir (22 déc. 2026)
- Données `PER` (source : `evenements-2027/evenements.json` du projet) : `b` bonnes périodes (ponts exclus, poids 1,5 ou 1), `m` à éviter, `ev` événements (`e` effet 0 à 2, `v` année des dates quand 2027 n'est pas publié : affiché « vers le … », « d'après 2026 »). Les périodes sont un avis, pas une donnée officielle.
- `perLigne(id)` : « Plutôt … : raison », dans la liste des destinations et la carte « Mon voyage » sans dates. `perSug(id)` : départs suggérés. Liste complète dans Infos (`data-per-ev`).
- « J'ai X jours » : `S.jxQ` = `4s` (défaut ; début du séjour avant l'arrivée), `2027-MM` ou `tout`. `jxClasse` = saison + événement − 0,7 par rang d'origine : le choix de Claude reste la base. `perDepart` : jamais plus de n − 2 jours de cours manqués, évite les ponts, part au plus tôt après-demain.
- Un événement « simple idée » ou d'effet 1 ne masque pas « mieux à partir de … ».
- Garde-fou de poids porté à 2,95 Mo.
- Test : `tests/quand.mjs` (23 contrôles).

## v7.23.0 : le programme suit la raison du conseil (22 déc. 2026)
- Un événement de `PER[id].ev` entre dans le programme s'il a `j` (journées qui l'accueillent), `m` (moment), `l` (lieu, copié dans `EVL`), et au besoin `tt` (titre du jour), `jr` (jours exacts), `fin` (pas le jour du retour), `si` (que faire si les fleurs ne sont pas là), `res` (ligne dans « À réserver »).
- Calculé à chaque affichage par `vyProg`, jamais enregistré : changer les dates suffit à l'ajouter ou à l'enlever. `evAvec` copie la journée, `VYD` n'est jamais modifié. Journées `evj:1` (`sh-f1`, `hk-cheungchau`) : seulement à leur date, jamais dans « Autre journée ».
- `perDepart` et `jxClasse` ne citent un événement que si le programme calculé pour ce départ le contient. Un événement sans `j` ne peut donc pas être une raison de partir.
- Les quatre premiers et derniers jours d'une période reprise d'une autre année comptent moins (`perPoids`). Un samedi de rattrapage compte comme un jour de cours.
- Un programme sans dates (exemple) ne montre aucun événement.
- Test : `tests/concorde.mjs` (19 contrôles : tous les conseils ouverts un par un, 13 536 voyages calculés, chaque événement avant, pendant et après, à l'écran).
- Mise en ligne : après un push, vérifier que l'exécution « pages build and deployment » porte bien le numéro du dernier commit. Le 22 déc. 2026, celle de la v7.23.0 a pris le bon contenu mais gardé le numéro du commit d'avant.

## v7.24.0 (22 déc. 2026) : contrôle complet, tout se coordonne

Liste commune des deux contrôleurs (53 points) traitée, sauf Q25. Tests : `tests/controle.mjs` (au moins un par point grave, chacun échoue sur la 7.23.0).

- **Où es-tu ce jour-là** : une seule fonction, `voyLe(iso)` (voyage confirmé, ville, étape, journée). Accueil, « Quand », `compute`, Explorer (`xSuit`), « Rentrer », budget et pluie passent par elle. Ne pas recalculer la ville ailleurs.
- **Étapes** (`ETAPES`, `vyEtape`, `vyNuits`) : clés de logement `ville` ou `ville-etape`. Un ancien choix unique est rangé à la bonne étape par `vyLogDe`, sans rien perdre.
- **Réservations** : `dem` = démarche, `lieux` = plusieurs fiches pour un même billet, `ob` = obligatoire, délai inconnu. Chaque ligne a une signature `sg` ; si elle change avec les dates, la case se décoche (`sejChange`). `P.unefois` : compte 12306, visa.
- **Trains de nuit** (`VYN`, `vyDepart`) : la vente se compte depuis le jour où l'on monte dans le train.
- **Traces** : un voyage annulé garde sa trace `{t}`, sinon une vieille sauvegarde le ramène. Voyages finis dans `passes`.
- **Adresse de retour** : les retours des sorties sont écrits pour Chang'an. Pour Youyi ou une autre adresse, `backAilleurs` ne donne que ce qui reste vrai.
- **Dernières entrées** : table `ENTREE`, à compléter quand une fiche en donne une.
- **Saisons** : `etapeHors` contrôle chaque étape à sa date ; `semPeriodes` change « de la mi-mars à début avril » en dates.
- **Envies** : `envieVive` partout (accueil, Carnet, « Cette semaine »). « Plus tard » ne passe jamais en tête.
- Estimations, écrites comme telles : trains de nuit, durée gare → campus, réouverture de Niubeiliang, fin de la Fête des lanternes 2027 (11 mars, calée sur le Nouvel An).
- **Q25 non traité** : « Ma semaine » reste retirée ; son code et ses données restent dans la sauvegarde. À voir avec SkewiK.


## 7.24.1 · relecture de la 7.24.0 par les deux contrôleurs (22 décembre 2026)

Listes : `RESTE-7.24.0.md` dans les dossiers `controle-voyages` (R1 à R11) et `controle-quotidien` (6 points). Tests à la fin de `tests/controle.mjs`.

- **Nom d'un voyage** : `vyTitre(id, s)`, partout. Il vient des nuits (`vyNuits`), pas du nom de la destination.
- **Conseils** : `jxClasse` ajoute le pont (`jxPont`) à toute date conseillée. `du` vide = impossible : jamais « Mon conseil » ni « Préparer ».
- **Ancien carnet** : `etapesSync` déplace une seule fois la case « Logement » vers l'étape de l'hôtel (marque `et` sur le voyage).
- **Jour passé jamais montré** : `choix[jour] = 'vide'`, posé par `vyConfirmer` ; le programme commence après.
- **Fermeture** : `finTard` écarte à tout moment ce qui ne peut plus finir, trajet compté 0 min. Le soir depuis Chang'an, `tientSoir` et `tientVille` gardent la main avec le vrai trajet.
- **Horaire d'une période non relevé** : `null` dans `ferm[id].per` (remparts de novembre à février). `closeMin` rend alors `null`, `hiverInc` marque la carte et l'empêche de passer en tête.
- **Q25 clos** : SkewiK laisse « Ma semaine » retirée. Ne pas la reproposer.


## 7.24.2 · relecture de la 7.24.1 (22 décembre 2026)

- **Voyage noté en route** : dans les villes à programme écrit (`VYR[id].plan`), un jour passé vaut `choix[jour] = 'passe-<journée>'` : il tient sa place, il n'est pas montré. Ailleurs, ou quand on avance le départ d'un voyage déjà suivi, il vaut `'vide'` et le programme commence après.
- **`vyNuits`** saute les jours passés masqués ; `vyNuits(P, true)` les compte, pour le titre du voyage seulement.
- **Voyage terminé** : `vyNeuf` (en mémoire) le met de côté pendant le formulaire ; `sejOf` rend alors `null`, `sejBrut` rend toujours le vrai. Rangé dans `passes` par `vyConfirmer`, jamais avant.
- **`etapesClefs`** : la première étape d'une sortie ne compte pour la dernière entrée et la fermeture que si elle est obligatoire (`must`).


## 7.25.0 · rapport des deux contrôleurs d'interface, première version (22 décembre 2026)

Demande : `app-refonte/controle-interface/A-APPLIQUER.md`, lots 0 et 1. SkewiK a choisi « Tout, en deux versions ». Le lot 2 (Xi'an et voyages) suit en 7.26.0.

- **Halal** : `h.lvl` vaut `na` pour un lieu où l'on ne mange pas : jamais d'étiquette, « Manger : » suivi de la note (`srcHalal`). `none` reste « non vérifié » pour ce qui se mange. Ne jamais monter un niveau sans preuve.
- **`VYF`** : ville, code du programme, fiche. `vyFiche(id, r)` et `vyCode(id, k)` font le lien dans les deux sens. Une nouvelle adresse de programme qui a déjà une fiche s'ajoute ici, pas dans `VYL`.
- **Accueil d'avant le départ** : `avantHTML` (la première chose de `CHECK[0]` qui reste, puis la suivante) et la carte de tri. Pas de champ IA : l'onglet du bas suffit.
- **Tri** : pas de bulle (elle couvrait les boutons), `triPhraseHTML` écrit le choix dans la page avec « Annuler ».
- **Fiche** : barre `.fbar`, trois boutons au plus. Le tampon est dans la page (`.f-act`).
- **Explorer** : `xCase` pour la grille, `xRow` pour « Manger », la recherche et « près d'ici ».
- **Réservations** : `openResa(id, k)` ouvre la ligne `k` et la rend visible (`vise`). `vyEtatsJour` donne l'état d'une ligne du programme du jour.
- **Photo absente** : `phKo` met le caractère du lieu dans le cadre.
- **Train Z166** : la source donnait 15 h 26 de trajet, les heures écrites donnent 15 h 14 ; c'est 15 h 14 qui est affiché, à revérifier sur 12306.
- **Tests changés avec l'écran** : lignes de « Manger » (rien de coupé, au lieu de 70 px), grille d'Explorer, plus de barre IA sur l'accueil, poids limité à 3,2 Mo.


## 7.26.0 · rapport des deux contrôleurs d'interface, deuxième version (22 décembre 2026)

Lot 2 de `app-refonte/controle-interface/A-APPLIQUER.md` et liste `RETOURS-7.25.0.md`.

- **Carte de l'accueil** : `carteHTML` (`.ca-*`), une ligne par sujet. `retourLignes` nomme toujours la station de l'heure limite. `ajusteAccueil` réduit la photo pour garder le bouton visible (vérifié par `gardefous` en 375×667, 390×664 et 390×844).
- **Tard le soir** : on ne suppose jamais que le départ se fait de Zhonglou. La limite est celle de la gare du campus, 西安国际医学中心.
- **Voyage** : `voyAccueilHTML` (`.va-*`). `vyOu` donne le moment, « tot » avant 4 h 30 : la journée du jour est encore à venir. Un retour tard reste écrit hors des plis (`data-vy-tard`).
- **Page d'une ville** : `destAlHTML` laisse visibles la foule, les fermetures et ce qui est à éviter ; le reste est plié, rien n'est retiré.
- **`amapG`** rend `null` pour une position « proche » : Amap cherche alors le nom. Seule exception relue : `chengdu-A3`.
- **`essNet` et `essNiv`** : nettoient les codes internes d'un essentiel et reprennent le niveau de sa fiche.
- **Montrer** : `lieuxDuMoment()` propose les étapes et les tables de la sortie ouverte, sinon de la sortie proposée, sinon du jour de voyage.
- **Écarts voulus avec la maquette** : la station est nommée au lieu de « au métro », le prix s'appelle « le prix », le bouton retour garde son texte sur la photo.
- **Reste à faire** : 11 trajets et 47 durées affichés « pas encore relevé », à compléter avec une source.


## 7.26.1 · relecture de la 7.26.0, défauts nouveaux (22 décembre 2026)

Partie 1 de `app-refonte/controle-interface/RETOURS-7.26.0.md`. La partie 2 (défauts plus anciens) attend la réponse de SkewiK.

- **Navette** : la flèche ne disparaît que pour le sens qui ramène chez soi (`campusFlashHTML`), la page NPU dit les deux.
- **`RETOUR_COURT`** : quatre retours dont la phrase ne tient pas sur la carte, pour Chang'an seulement. Si l'heure change dans la donnée `back`, la changer ici aussi.
- **Étape d'une sortie** : `vide` et `quoi` disent ce qui manque en toutes lettres, une seule fois.


## 7.27.0 · durées de métro (22 décembre 2026)

- **`METRO`** : pour chaque station, minutes jusqu'à 西安国际医学中心, dernière heure utile, changements. Calculé avec les heures de dernier passage par station de travelchinaguide.com (lignes 1 à 6, 8, 9, 14) et 10 min par changement (choix de Claude). La page de la ligne 4 date de septembre 2024, celle de la ligne 9 d'août 2025, les autres de 2026.
- **Contrôle du calcul** : pour 钟楼, 广济街, 大差市, 科技路 et 纺织城, il retombe à la minute sur les heures déjà dans `RMD.st`.
- **Pas dans la table** : 航天城, 韦曲南 et 何家营, au sud du côté du campus. Passer par le métro y donnerait un détour de 1 h 40 ; la voiture n'est pas mesurée.
- **`allerDe`** rend `gare` pour une sortie en train : la durée s'arrête à la gare de départ, sans l'attente. Une sortie dont le retour est un DiDi reste non mesurée.
- **`stRetour`** : plus de repli sur une station de la ligne 6, la station de la sortie est connue.
- **Encore non mesuré** : les accès en bus et en voiture (Jingye, Xiangyu, Taiping, Cuihua, Chepao, Huaxu, Aguquan, Weiqu, Nanwutai, Guodu, Baye), la Petite Porte Sud et la salle d'escalade.

- **7.27.2** : `resteBus` lit `stFull` : s'il reste un bus ou un taxi après le métro, la carte dit « jusqu'au métro » et la page « il reste un trajet après le métro ». « Rentrer » écrit une ligne par métro.
- **7.27.3** : `directDe` donne la station où la ligne 6 mène sans changer ; la carte et `allerDe` la prennent d'abord, puis la station de la sortie, puis `from` (qui reste la station du retour). Une sortie de `R.b1.non` ne reste pas en tête quand l'heure avance.
- **Lintong** : 22 h 42 à 华清池 arrive à 纺织城 2 min avant la dernière ligne 6 (23 h 15). L'app donne 22 h 34, avec 10 min de changement.
- **`METRO`** : 西安科技大学 est sur la ligne 4 ; la station de la ligne 2 à cette place est 三爻. `app-refonte/metro/calc2.py` est corrigé et retombe sur la table.
- **`utileDe`** : la dernière heure utile de la station s'ajoute au dernier passage à 钟楼. `RETOUR_RESERVE` garde une réserve à côté de l'heure limite.
- **7.28.0** : `SUR_PLACE` (40 min) dans `tientSoir` : une sortie du soir qui laisserait moins de temps sur place, entre l'arrivée et la fermeture ou le dernier retour, est rendue `non` avec sa raison (oui de SkewiK, 22 décembre 2026). Une durée non écrite garde `arr`, l'heure d'arrivée, que la carte affiche. `arriveeDabord` met devant celles dont l'heure d'arrivée est connue.
- **桥梓口** : petit-déjeuner à 洒金桥 et 西仓 passent par la ligne 6 directe ; les 15 min à pied sont une estimation.
- **7.29.0** : la partie 2 de la relecture de la 7.26.0 et les défauts O1 à O4, acceptés par SkewiK le 22 décembre 2026 (« Oui, tout corriger »). `COURTS` complète `SHORT` (prix, horaires, accès des étapes) sans écraser ce qui y est ; `xPrixCourt` et `prixRang` ne coupent plus une phrase et gardent la monnaie et l'année.
- **`jourNeuf`** : l'app rouverte un autre jour repart du jour et de la première proposition. `S.mainRef.j` garde le jour et le moment de la carte regardée.
- **7.29.1** : `AVANT_HEURE` (30 min) entre l'arrivée au métro et une heure fixe (`seance`). Un spectacle se rejoint en partant plus tôt (`part`, écrit sur la carte) ; la location de vélo des remparts, elle, rend la sortie `non`. Un budget calculé dans une fiche doit rester en tête du texte court de `COURTS`, c'est lui que lit la carte.
- **7.29.2** : les euros écrits dans les fiches, les voyages et les conseils sont calculés à 7,2 ¥ pour 1 €, le taux de départ du Budget (BCE : 7,18 le 21 décembre 2026). Un nouveau prix en yuans s'écrit avec ce taux ; un test le vérifie. Les dossiers du projet sont encore à 7,6 : recalculer en les recopiant. `ntext` garde `<` et `>` dans les notes, toujours passées par `esc` à l'affichage ; `ctext` reste pour le reste.
- **Partage** : pas de `title` avec un fichier dans `navigator.share`, iOS en fait un « texte.txt ».
- **App installée sur iPhone** : son stockage est séparé de celui de Safari, elle démarre vide.
- **7.29.3** : tout choix de fichier passe par `choisirFichier` (sauf `#impFile`, déjà dans la page) : l'`input` reste dans la page jusqu'au choix ou à l'annulation. Dans Safari simulé, un `input` créé à part a perdu la première photo choisie, la seconde est passée ; la cause est probable, pas prouvée. `exportName` met l'heure du téléphone dans le nom.


## 7.30.0 · la version ordinateur (22 décembre 2026)

Demande de SkewiK : une version pour ordinateur, l'ancienne étant l'écran du téléphone étiré. Même fichier, même adresse, mêmes données ; la version téléphone ne change pas (392 écrans comparés dans huit tailles, HTML identique).

- **Seuil** : une fenêtre d'au moins 900 × 500 px (`PCQ`, `PC`). En dessous, `PC` vaut faux et tout le style est dans une `@media` : rien ne change. Une règle pour l'ordinateur se met dans ce bloc (« v7.30 », à la fin de `<style>`) ; un ajout dans une fonction commune commence par `PC`.
- **Code** : tout est à la suite de « v7.30 : la version ordinateur », noms en `pc…`. Certains écrans sont ceux du téléphone rangés en colonnes (`pcAccueil`, `pcCarte`, `pcDestContenu`, `pcCarnet`), d'autres sont dessinés à part avec les mêmes données (`pcLieux`, `pcVoyages`, `pcNPU`, l'IA). Changer un écran du téléphone : regarder aussi ces fonctions.
- **Panneau ou fenêtre** : `PC_PAN` dit ce qui s'ouvre à droite de la liste (fiche, sortie) ; le reste est une fenêtre au centre. Sous 1430 px de large, le panneau se pose sur la page (`PC_DESSUS`).
- **Bouton Précédent** : sur ordinateur, `PILE` contient aussi des entrées `k:'page'`, une par changement d'écran (`pcPage`, `pcRecule`, `pcAvance`).
- **Appareil** : `PC_ORDI` (grand écran et souris) et `PC_GRAND` (écran d'au moins 600 px) ne dépendent pas de la taille de la fenêtre. Ils décident des mots (« clique » au lieu de « touche », `PC_MOTS`), du tampon au clic et du fichier de sauvegarde. Les textes écrits par SkewiK ne passent jamais par `PC_MOTS` (`PC_MOTS_SAUF`).
- **Sauvegarde GitHub** : le téléphone garde `sauvegardes/carnet.json`, l'ordinateur écrit `carnet-ordinateur.json`, la tablette `carnet-tablette.json`. Un carnet vide ouvert sur l'ordinateur n'écrase donc rien. « Restaurer » lit les trois et les fusionne ; les messages pas encore envoyés restent à l'appareil qui les a écrits.
- **Accueil d'avant le départ** : `pcTri` met d'abord les lieux dont la photo existe en grand. L'ordre du téléphone (`TRI`) ne bouge pas.
- **`photos/grand/`** : 25 des photos de `photos/`, mêmes auteurs et mêmes licences, en 1600 px (liste `PC_GRANDES`). La petite s'affiche d'abord, la grande se pose dessus ; hors ligne sans la grande, la petite reste.
- **Carte** : `pcPunaise`, la photo d'un lieu par station, gardée d'un dessin à l'autre (`PC_NOEUDS`) pour ne pas clignoter ; de loin, de simples points.
- **Tests** : `node tests/pc.mjs`. Dans `gardefous`, la colonne de 640 px est vérifiée sur tablette debout et téléphone couché, puisqu'un écran de 1024 px a maintenant la version ordinateur. Dans `v7`, le contrôle des photos lit aussi `photos/grand/`.
- **Empreinte de version** : les 10 premiers caractères du SHA-256 de `index.html` où la version complète est remplacée par `X`.
- **Poids** : 3,15 Mo, la limite du garde-fou est à 3,2.
- **Téléphone, trouvé en passant, pas changé** : recharger la page avec une fiche ouverte la referme. `openFiche` lit `verifsDe`, déclaré plus bas, pendant `etatRestaure`. Sur ordinateur la réouverture attend la fin du chargement (`rouvre`).
- **Téléphone, trouvé en passant, pas changé (2)** : dans l'« Aperçu de mars », la première carte est mesurée avant que le bandeau n'apparaisse ; ses boutons passent sous la barre du bas jusqu'à la minute suivante.

### 7.30.1 · trois détails, fiche ouverte (22 décembre 2026)

- **Lieux** : sous 950 px de colonne, « Ajouter un lieu » devient un « + » et le titre rétrécit un peu ; l'en-tête reste sur une ligne pour les treize villes.
- **Accueil** : la taille du nom vertical dépend du nombre de caractères (`--n`), il ne sort plus de la photo.
- **Fiche** : « Adresse décrite dans… » tient sur trois lignes sans toucher son cadre (treize fiches).
- Trois contrôles de plus dans `tests/pc.mjs` (56).

### 7.30.2 · les boutons ne se surlignent plus (22 décembre 2026)

- Sur une capture de SkewiK, le 记 du menu était surligné comme un texte. Sur ordinateur, menu, boutons, plis et vignettes sont maintenant en `user-select:none`, et leurs photos ne se laissent plus traîner ; les textes des fiches restent copiables. Une étiquette qui contient un champ de saisie ne doit pas recevoir cette règle : Safari peut bloquer la frappe.
- Le dessin à gauche du menu est la reliure cousue des livres chinois (线装) : fil vertical, quatre points de couture, étiquette du titre. Question de SkewiK : c'est voulu, et c'est seulement du décor.

## 7.31.0 · la synchro entre téléphone et ordinateur (22 décembre 2026)

Demande de SkewiK : le même carnet sur les deux appareils, sans que rien passe par le public.

- **Chemin** : la branche `synchro` du dépôt privé des remarques, fichier `synchro/carnet.json`, photos de lieux dans `synchro/photos/<empreinte>.jpg`. Jamais `main` : les IA y écrivent et leurs actions l'écoutent. La branche est créée au premier envoi, sans historique commun avec `main`.
- **Rien ne part tout seul** : il faut « Activer » (Carnet, Synchro) ou coller le code d'un autre appareil. Le code `CC1-…` contient le dépôt et le jeton : il se copie d'un appareil à l'autre, il ne va dans aucun fichier.
- **Privé** : `syPrive` relit le dépôt avant chaque écriture et exige `private===true` ; sinon rien ne part et la synchro s'arrête. Toute nouvelle écriture vers GitHub doit passer par lui.
- **Code** : deux blocs marqués v7.31. Le noyau, après `loadStore` : `syPlat` et `syPose` (le carnet vu comme une liste de clés), `syNote` (ce qui a changé ici), `syFond` et `syReunir` (la réunion), `syRepare`. Le réseau et l'écran : `syEchange`, `syTour`, `syPhoto`, `syHTML`.
- **Format** : une ligne par clé, `"notes/xian-001":[date, valeur]`, `null` pour une chose effacée. `a` : les appareils et l'heure de leur dernier envoi. Sur l'appareil, `carnet-chine-synchro-copie` garde la dernière version commune : c'est elle qui permet de savoir qui a changé quoi.
- **Ajouter une donnée au carnet** : la ranger dans `syPlat` et `syPose`, avec des identifiants en lettres, chiffres, `_` et `-`. Sinon elle reste sur son appareil ; `gardefous` le signale. Un champ de plus dans une donnée existante suit tout seul, et une version qui ne le connaît pas ne l'efface pas (`i`).
- **Des deux côtés à la fois** : les notes ligne par ligne, les fiches et les lieux champ par champ, les listes réunies. Un voyage va avec ses dates : ce qui est coché ne vaut que pour elles. Pour le reste, le plus récent est gardé, l'autre est écrit dans « Changé des deux côtés ». Effacé d'un côté et changé de l'autre : ce qui a changé reste.
- **Coupures** : un envoi sans réponse est peut-être arrivé (`env`). À la lecture suivante, l'heure de notre dernier envoi le dit. Une lecture plus vieille que ce qu'on connaît est ignorée.
- **Carnet vidé** : un stockage effacé par iOS, ou un carnet écrit par la version classique, n'efface rien ailleurs : la copie rend ce qui manque (`reglages.w`, `syRepare`). « Tout effacer » arrête d'abord la synchro, l'autre appareil garde tout.
- **Restent sur leur appareil** : un message pas encore parti, le thème, les filtres, la discussion ouverte, les archives d'import, le jeton.
- **Ancienne sauvegarde GitHub** (`sauvegardes/carnet…json`, 7.0 et 7.30.0) : retirée, la synchro fait mieux. Les fichiers déjà écrits ne sont pas touchés.
- **Chine** : tout passe par `api.github.com`, le seul domaine de GitHub donné comme passant sans VPN dans un test du 8 août 2026 (maoruoyu.github.io) ; `*.github.io` et `raw.githubusercontent.com` n'y passent presque jamais. À revérifier sur place : sans GitHub, chaque appareil garde son carnet et tout part au retour du réseau.
- **Photos libres** : `lphPrecharger` remplissait `photos-carnet-v4`, que `sw.js` efface depuis le passage à `v5`. Les deux noms vont ensemble.
- **Tests** : `node tests/synchro.mjs`, un faux GitHub, un téléphone et un ordinateur simulés, 18 scénarios (`SEUL=4,12` pour quelques-uns, `GRAINE=7` pour un autre tirage au sort). Le dernier contrôle lit les fichiers publics du dépôt : ni jeton, ni carnet.

## 7.32.0 · se mettre à jour depuis la Chine (22 décembre 2026)

- **Constat** : le site de l'app (`*.github.io`) répond souvent mal depuis la Chine. Confirmé par trois sources : GreatFire (page lue le 22 décembre 2026 : 929 adresses `github.io` sur 1 169 perturbées ou bloquées), tanqingbo.cn (21 octobre 2026 : 8 essais ratés sur 16), maoruoyu.github.io (8 août 2026 : « presque toujours » coupé). `api.github.com` : stable dans ce dernier test, seule mesure trouvée, donc envisagé.
- **Solution** : la même adresse et la même app, avec une seconde route. `majEnLigne` lit `version.json` sur le site, sinon par `api.github.com` (`MAJ_API`, dépôt public, sans jeton ; le jeton ne sert que si GitHub limite les lectures anonymes). Si le site ne livre pas la page, `majParApi` lit `index.html` par l'API, contrôle l'empreinte git que GitHub annonce (`ETag`) et la fin du fichier, puis remplace `./` et `./index.html` dans le cache que `sw.js` sert. Page coupée ou abîmée : refusée, rien ne change.
- **Toute seule** : `majAuto`, au plus toutes les 12 heures, prépare la version pour la prochaine ouverture (3 Mo). Si le site répond, `sw.js` reste seul à s'en occuper ; l'autre route n'aide que si la même version attend encore 12 heures après. Pas en mode économie de données.
- **À respecter à chaque version** : `<meta name="carnet-version">` et `version.json` portent la même version complète, sinon les téléphones en Chine ne la voient pas. `index.html` peut arriver sans le nouveau `sw.js` : il doit marcher avec l'ancien. Garder les noms de cache `carnet-chine-…` et les fichiers `./` et `./index.html`. Si le dépôt change de nom ou de branche, corriger `MAJ_API`.
- **Photos libres ajoutées** : `lphPrecharger` prend la même route quand le site ne répond pas.
- **Pas couvert** : la première installation, et une réinstallation si iOS efface l'app. Il faut alors le site, donc une connexion qui sort de Chine (itinérance).
- **Poids** : le garde-fou passe de 3,2 à 3,3 Mo, la 7.31.0 était à 7 Ko de la limite.
- **Tests** : `node tests/maj.mjs` (sert lui-même l'app et joue l'API, 24 contrôles, moins de 10 secondes).

## 7.32.1 · la fiche ouverte reste au rechargement (22 décembre 2026)

- **Défaut** : sur téléphone, `etatRestaure` rouvrait la fiche au milieu du script, avant la déclaration de `verifsDe` et des suivantes. L'erreur était avalée, la fiche restait fermée et un « retour » de trop restait dans la pile.
- **Correction** : `ETAT_FIN` garde la réouverture pour la toute fin du script, avant le premier affichage. L'ordinateur la faisait déjà après le script. Une feuille ajoutée à `ETAT_ROUVRE` peut donc utiliser tout le code.
- **Test** : fin de `tests/gardefous.mjs`, téléphone et ordinateur.

## 7.33.0 · l'IA de l'app (23 décembre 2026)

Demande de SkewiK : « une IA de l'application, pas juste une IA intégrée à l'application ». Avant, les IA recevaient ses goûts et la fiche jointe, mais ni les lieux, ni le campus, ni le métro, ni où il est.

- **Ce que l'IA sait de l'app** ne part pas du téléphone. Le dépôt privé relit `index.html` en ligne (`.github/carnet/reperes.mjs`) : `DATA`, `CARTE`, `DEST`, `ENS`, `NOMC`, `MANP`, `VYC`, `METRO`. Changer le nom ou la forme d'une de ces constantes casse la lecture : lancer alors `test_reperes.mjs` du dépôt privé sur la nouvelle page.
- **Ce qui part avec chaque message** : `iaSituation`, rangée dans `r.sit` jusqu'à l'envoi, puis effacée (`rqEnvoyee`, `cleanRemarque`). Tout (envies, visites, notes) à l'ouverture d'une discussion et après 12 h de silence, sinon seulement l'heure, la position, le voyage et les épingles du jour et du lendemain. 4 000 caractères au plus (`SIT_MAX`). La bulle ne la montre pas ; « Comment ça marche » en donne l'aperçu.
- **Textes écrits par lui** : `<`, `>` et `@` y sont remplacés, pour qu'une note ne puisse ni ajouter un marqueur du routeur ni citer un compte GitHub.
- **Position** : puce « Ma position » (`IAPOS`), éteinte au départ. Relue à l'ouverture de l'onglet, au toucher du champ et au retour dans l'app. Elle ne part que si elle a moins de 10 minutes et se trouve en Chine (`enChine`). Même lecture que la carte (`manMoi`), décalage GCJ-02 compris.
- **`MANP`** : 27 grands lieux de Xi'an en tête, positions de Wikidata et Wikimedia Commons lues le 23 décembre 2026. La Grande Mosquée est à 660 m de la station 钟楼 à vol d'oiseau.
- **Tests** : `node tests/situation.mjs` (20 contrôles).

## 7.33.1 · la saison du car de Jinshanling (23 décembre 2026)

- **Deux cars vers 金山岭**, à ne pas confondre. 1. Ligne publique 通游专线33 : 望京西枢纽站 8 h, retour 16 h, samedis, dimanches et fériés, du 4 avril au 25 octobre 2026, 90 ¥ le trajet ou 50 ¥ par carte ou QR (beijing.gov.cn et Beijing Daily, 3 avril 2026 : confirmé pour 2026). 2. Car touristique depuis 东直门, ≈ 120 ¥ aller-retour (Qunar, 22 décembre 2026) : départ à 7 h, 7 h 40, 8 h ou 8 h 20 selon les sources, à vérifier.
- **Saison** : `hs` dans une journée (`s` : premier et dernier jour en MM-JJ, `m` remplace `manque`, `e` remplace l'écart du premier moment). Dans `VYP.fe` : `s` limite une alerte à la saison, `hs` la montre seulement hors saison.
- **2027** : dates pas publiées. L'app suppose un début le 3 avril, premier jour de Qingming, comme en 2026. À corriger (`hs.s` de `pk-muraille` et les deux lignes de `VYP.pekin.fe`) quand 北京公交 publie la saison, vers fin mars.
- **Mutianyu en mars** : car depuis 前门 le matin, ≈ 80 ¥ aller-retour (travelchinaguide, 9 décembre 2026 ; chinadiscovery, juillet 2026) : envisagé.
- **Test** : fin de `tests/programmes.mjs`.

## 7.34.0 · la mémoire de l'IA (23 décembre 2026)

Demande de SkewiK : une mémoire entre les discussions, comme sur Claude ou ChatGPT, un peu plus longue que 40 lignes.

- **Où** : `memoire.json`, branche principale du dépôt privé. `{v, actif, n, lignes:[{id, t, k, fin, x}]}`, 80 lignes de 220 caractères au plus. Types : `reservation`, `voyage`, `decision`, `gout`, `pratique`. `n` : dernier numéro donné, jamais réutilisé.
- **Qui écrit** : l'IA propose un bloc à la fin de sa réponse, `.github/carnet/memoire.mjs` (dépôt privé) le range. L'app écrit le même fichier (`memChanger`) : elle relit, change, renvoie, et recommence si l'IA vient d'écrire. Changer le format d'un côté oblige à changer l'autre (`memNet` ici, `normaliser` là-bas).
- **Dans l'app** : `openMemoire` (liste) et `openMemLigne` (une ligne). Copie de lecture dans `localStorage['carnet-chine-memoire']`, hors export et hors synchro, effacée avec le jeton. Écrire demande du réseau et passe par `syPrive`.
- **Ménage** : une ligne dont la date `fin` est passée n'est plus lue ni affichée, et part à l'écriture suivante.
- **Situation** : ce qui est coché dans la liste de réservations d'un voyage (`vyFait`) part avec le message, sans passer par la mémoire.
- **Tests** : `node tests/memoire.mjs` (20 contrôles) ; `test_memoire.mjs` dans le dépôt privé (22).

## 7.34.1 · une ou deux sorties seulement, sur ordinateur (23 décembre 2026)

Remarque de SkewiK : avec deux sorties proposées, la carte de droite prenait toute la hauteur, photo en bande et texte perdu dans le vide.

- **Deux sorties** : `.pca-cote.seule`, la carte de droite passe en colonne, photo en haut. Avec deux ou trois cartes à droite, rien ne change.
- **Une seule** : `.pca-g.une`, photo à gauche et texte à droite (avant : un bandeau et un bouton sur toute la largeur).
- **Pour le revoir** : aperçu du jeudi 25 mars 2027, En ville, 20 h 45 (deux) ou 21 h 10 (une).
- **Test** : partie 14 de `tests/pc.mjs`.

## 7.35.0 · le relevé halal Dianping (24 décembre 2026)

Source : `dianping-xian-avis-halal-20261224T185724-2836.md` (fichiers du projet), 21 fiches Dianping lues le 24 décembre 2026.

- **Confirmé** demande 清真 lu sur place, sur une photo datée de moins d'un an. Le nom d'une fiche ne suffit pas, une photo sans date non plus : ces adresses restent « probablement adapté », et `h.why` dit ce qui manque.
- **Alcool** : deux formules. « Vend de l'alcool » dans `alert`, quand la vente a été vue (261, 263). « Indice d'alcool, à demander sur place » quand ce n'est qu'un signe (143, 184, 185, 203), en phrase à part dans `h.why` après les 90 premiers caractères : `halalLigne` la remonte dans le bloc de décision. Un restaurant peut être 清真 et vendre de la bière.
- **Horaires** : deux plateformes en désaccord, seule la plage commune est écrite. Un doute sur l'ouverture s'écrit dans `doute` : pendant ses heures, la fiche dit « peut-être ouvert » et ce texte, jamais « ouvert ».
- **Fermé jusqu'à nouvel ordre** : `ferme:[0..6]` et `fermeLab` (老义烤肉). À retirer si une réouverture est trouvée.
- **Pas ajoutées**, faute de position relevée : 建基泡馍(乔良寨店), 伊杰兰州牛肉面(东大店), Mughal Palace(东大村十一街店).
- **À vérifier** : le numéro de 米莱·玛莎拉 dans 案板街 (14, 16 ou 216) ; l'adresse de 京顺祥(曲江店).
- **Relecture** : les photos des adresses confirmées ont été relues à l'aveugle deux fois, d'accord sur 清真.

## 7.36.0 · les astuces de tous les jours (24 décembre 2026)

Demande de SkewiK : garder les bons et tous les petits tips de ses TikTok.

- **Où** : `DATA.infos`, repère `chine-astuces`, en tête de Repères. Phrases dans `DATA.phrases.groups` : groupe `achats` et une phrase de plus dans `payer`.
- **Niveaux** : écrits dans chaque ligne. Une astuce vue seulement en vidéo reste « simple idée ».
- **12306** : les cartes étrangères passent en ligne (北京日报, 20 novembre 2026). Un guide de mars 2026 disait le contraire.
- **Pas repris** : les lieux, les hôtels et les programmes tirés des mêmes vidéos.

## 7.37.0 · cinq points vérifiés (24 décembre 2026)

Trouvés par le fil « Trouver l'angle jamais exploré », sources rouvertes avant d'écrire.

- **Halal** : 大肉 (porc) dans `xian-manger` et `cards.diet`. 是清真鸡肉吗 et 有清真的吗 remplacés par 有清真牌子吗 dans les onze fiches de fast-food : la confusion avec 清蒸 est une déduction.
- **Carte SIM, batterie, filmer** : dans `chine-astuces`.
- **À revérifier au printemps 2027** : la règle définitive de l'aviation civile sur les batteries (projet de décembre 2026, sans date d'application). La norme GB 47372-2026 s'applique le 1er avril 2027.

## 7.38.0 · une photo en grand (25 décembre 2026)

Demande de SkewiK : toucher une photo pour l'afficher en grand.

- **Où** : `visuAttr(id)` rend une image touchable (fiche, page d'une ville, photos des discussions et des réponses). Dans les listes et sur l'accueil, toucher la photo ouvre toujours la fiche.
- **Comment** : `#visu`, une entrée `{k:'photo'}` en haut de `PILE`, jamais gardée dans l'état. Précédent, Échap, la croix, un toucher à côté et un glissé vers le bas la ferment, la fiche reste. `navFeuille` la retire si une fiche se redessine derrière.
- **Le haut d'une fiche** : la poignée passe devant la photo, `visuTete` transmet le toucher.
- **Définition** : les 25 photos de `photos/grand/` s'ouvrent en 1600 px, les autres font 450 à 1280 px.
- **Tests** : `node tests/photo.mjs`.

## 7.39.0 · relevés Amap du 25 décembre 2026

- **Nouvelles fiches** : `xian-268` 建基泡馍(乔良寨店), `xian-269` 伊杰兰州牛肉面(东大店), `xian-270` Mughal Palace(东大村十一街店). Position en GCJ-02 lue sur la carte Amap, à environ 20 m près.
- **建基** : le repère Amap tombe dans un champ. Position en `precision:'proche'`, donc Amap cherche le nom au lieu d'ouvrir le point.
- **Positions** : remplacées en 7.40.0, le repère d'une recherche sur le site d'Amap tombe à environ 100 m du lieu.

## 7.40.0 · « Rentrer » et les repères, moins de texte à la fois (25 décembre 2026)

Remarque de SkewiK : certaines pages sont de gros blocs de texte, « Rentrer » surtout. Il veut comprendre sans décoder, et que ce soit agréable à regarder.

- **Modèle** : dans `DATA.infos`, chaque bloc garde `items` (le texte complet, inchangé) et gagne `court`, une ligne par point : `[repère, titre, ligne, fiabilité]`. Repère : une heure, une date, un prix ou un caractère ; un `!` devant le met en rouge. Fiabilité : `c`, `e`, `i` ou vide. `zh`, `res` et `tc` : le caractère, le résumé et le titre court de la page.
- **Ajouter un point** : écrire l'item et sa ligne `court`, au même rang. Un test refuse un titre de plus de 60 caractères ou une ligne de plus de 115.
- **« Rentrer »** : `rentrerVisuel(direct)` sert à la feuille (heure du moment) et au repère (règle générale).
- **`xian-rentrer`** : les 19 pavés sont coupés en 26 points, sans rien retirer.
- **Positions du campus** : `xian-256` à `xian-270` viennent de `positions-campus-amap-2026-12-25.md` (dossier du projet), lues sur les étiquettes de la carte Amap. À 150 m près : `precision:'proche'`, donc Amap cherche le nom. La porte Nord est à 108.76485, 34.03766 (GCJ-02).

## 7.41.0 · les autres textes longs (25 décembre 2026)

Suite de la même remarque : les fiches, les sorties, les villes et les pages d'explication avaient encore des textes de vingt lignes.

- **`pli(texte, rendu, max)`** : écrit le début (environ 220 signes, coupé à une fin de phrase), puis « Lire la suite ». `morceaux` coupe en phrases ; une phrase de plus de 260 signes se coupe à ses points-virgules, jamais dans une parenthèse. Un texte court reste entier. Les textes de `DATA` ne changent pas.
- **« Bon à savoir »** : `ptLigne(titre, texte, station)`. Jusqu'à 130 signes, tout est écrit ; au-delà, une ligne qui s'ouvre.
- **Ailleurs** : durée et retour en lignes (`.f-dl`), ramadan et « Mes repères » en lignes, règles du classement repliées.
- **Les avertissements** (`.alert`) restent entiers.
- **Tests** : dans `controle.mjs`, chaque texte des fiches est comparé à l'original ; aucun texte de plus de onze lignes avant un appui.
- **« Rentrer » dans une sortie** : `rentrerSortie`, le bloc que SkewiK montrait sur sa capture (la 7.40.0 avait refait la page, pas ce bloc). Même heure que la ligne « Retour », deux étapes, le 晚归 une seule fois, le texte d'origine sous « Le détail ».
- **La page « Rentrer »** : elle ne s'ouvrait que le soir depuis l'accueil. Elle s'ouvre maintenant du bouton en bas d'une sortie, du carton (« Comment rentrer ») et de « Ma vie à NPU ». Pendant un voyage, le bouton d'une sortie garde le carton du logement.

## 7.42.0 · « Rentrer » depuis ta position (25 décembre 2026)

Idée de SkewiK : que « Rentrer » dise le chemin selon l'endroit où il est.

- **`trajetDepuis(c, now)`** : un point WGS-84 et une heure donnent `pied`, `metro`, `direct` (DiDi) ou `loin`. La station choisie est celle qui fait arriver le plus tôt, parmi les six plus proches à moins de 2,5 km.
- **`METRO_CALC`** : 144 stations calculées, en plus des temps relevés de `RMD.st`. 1,1 min par arrêt, 1 min par km le long du tracé OpenStreetMap, 10 min par changement. Comparé à 58 temps relevés : 0,4 min d'écart en moyenne, 2,8 au pire. L'heure du dernier métro n'y est pas relevée, l'app le dit après 22 h 15.
- **Ligne 15** : ouverte le 29 décembre 2025 (澎湃, 27 décembre 2025). Elle relie 航天城 (ligne 2) et 东长安街 (ligne 4) à 郭杜西 (ligne 6).
- **DiDi direct** : 1,3 fois la distance à vol d'oiseau, 2,6 ¥ par km, réglé sur les trois prix déjà estimés dans l'app. C'est une estimation.
- **Position** : `manMoi(true, suite)`, la même que « Manger ». Elle reste sur le téléphone et suit le test « Me situer » pour le décalage GCJ-02. Demandée seulement après un appui ; ensuite, reprise à l'ouverture de la page.
- **Tests** : `node tests/position.mjs`.

## 7.43.0 · choisir une sortie et la suivre (25 décembre 2026)

Demande de SkewiK : pouvoir sélectionner une sortie, puis que l'app dise « fais ça, fais ça, fais ça ».

- **`sgChoisir(id)`** : bouton « J'y vais » de la carte d'accueil et de la page d'une sortie. `sgHTML` remplace alors l'accueil ; un voyage en cours passe avant.
- **Où c'est gardé** : `carnet-chine-sortie` dans le téléphone (`{id, iso, slot, i}`), hors export et hors synchro. Pendant un aperçu, en mémoire seulement. Avant le départ, le choix ouvre un essai le 25 mars.
- **Les étapes** : `sgEtapes`, l'ordre de `chronoItems` avec l'aller et le retour autour. Les infos d'un lieu viennent de `etapeInfos`, partagé avec la page de la sortie : rien n'est réécrit.
- **Durée** : la sortie reste affichée le jour même, jusqu'à 6 h le lendemain, ou le lendemain entier pour une sortie de deux jours.
- **« Ma semaine »** : le code de l'écran, retiré en 7.3, est enlevé (10 Ko). Les données (`P.plan`) restent lues, exportées et fusionnées.
- **Tests** : `node tests/guide.mjs`, toutes les sorties et toutes les étapes.

## v7.43.1 : une image dans une réponse
- Une réponse peut montrer une image du dépôt privé : `![texte](photos/dossier/nom.jpg)`, minuscules, chiffres et tirets seulement. `mdInline` pose l'image, `phRemplir` la lit avec le jeton (`syMini`, 1280 px au plus) et la garde sur le téléphone. Une image d'un autre site reste du texte. Un toucher l'ouvre en grand.
- Sert aux miniatures des vlogs. Test : `node tests/image-reponse.mjs`.

## 7.44.0 · les discussions de l'onglet IA (25 décembre 2026)

Demande de SkewiK : trois petits points à côté des discussions pour épingler, renommer ou supprimer, et un titre qui vient tout seul.

- **Où c'est gardé** : dans le premier message de la discussion, `m = {n, a, p, t}` (nom choisi, titre de l'IA, épinglée, heure du dernier geste). La synchro réunit ces champs un par un ; `mFusion` fait de même entre deux onglets. `titreDisc` prend `n`, sinon `a`, sinon `titreAuto` (la première phrase, sans « salut » ni « tu peux me dire »).
- **Titre de l'IA** : le premier message d'un ticket demande de finir la réponse par une ligne « [titre] … ». `actualiserReponses` retire la ligne, `titresRecus` la garde une seule fois. Rien à changer dans le dépôt privé : ses scripts retirent les commentaires `carnet-…`, pas cette ligne. Si l'IA ne la met pas, le titre tiré de la phrase reste.
- **Supprimer** : les messages partent de `P.remarques` et leurs identifiants vont dans `P.rqSuppr`, pour ne revenir ni d'un autre onglet, ni d'un vieil export. Le ticket GitHub n'est ni fermé ni effacé : le jeton de l'app ne peut pas effacer un ticket, et les IA exigent un ticket ouvert. Refusé pendant un envoi.
- **Menu** : feuille en bas sur téléphone (`openDisc`), petit menu `#dm` sur ordinateur. Appui long : voir 7.44.3.
- **Poids** : garde-fou monté à 3,4 Mo.
- **Tests** : `node tests/discussions.mjs`, et le dernier scénario de `synchro.mjs`.

## 7.44.2 · l'heure de Chine partout (26 décembre 2026)
- **Le défaut** : hors des dates du séjour, `phoneNow()` rendait l'heure du téléphone, et la situation jointe aux messages l'appelait « Heure en Chine ». Vu par l'IA elle-même le 25 décembre à 22 h 52 UTC.
- **Règle** : `phoneNow()`, `todayISO()` et `clockNow()` sont toujours à l'heure de Chine (UTC+8, sans heure d'été), quel que soit le fuseau du téléphone. Tout ce qui parle d'un lieu, d'une sortie, d'un retour, d'une réservation ou du campus passe par elles.
- **Exceptions** : `realToday()` est ton calendrier à toi (date et compte à rebours de l'accueil avant le départ, dépenses, tampons). Il suit le téléphone, sauf pendant le séjour, où il suit la Chine.
- **À l'écran** : quand le téléphone n'est pas à l'heure de Chine, l'heure porte la mention « en Chine » (`enChineMot`). La situation donne aussi à l'IA la date et l'heure du téléphone.
- **Codes des fiches** : `codesEnNoms` retire un « (xian-008) » qui suit déjà le lien de la même fiche, et remplace un code seul par le nom du lieu. Un code inconnu reste tel quel.
- **Tests** : `node tests/fuseau.mjs` (France, Chine, New York ; avant, pendant et après le séjour) et `liens-fiches.mjs`.

## 7.44.3 · appui long, menu ouvert sous le doigt (26 décembre 2026)
- **Demande de SkewiK** : que le menu s'ouvre pendant l'appui, sans avoir à lever le doigt. Le blocage de la sélection de la 7.44.2 est vérifié sur son iPhone.
- **Fonctionnement** : `.sel-non` bloque la sélection de toute la page dès le contact, le menu s'ouvre à 450 ms (`appuiOuvre`), le blocage tombe 500 ms après le relâchement. La ligne touchée quitte la page à l'ouverture, donc ses événements ne remontent plus au document : les écoutes du geste sont posées sur elle. Lever ou glisser le doigt n'active rien (`garde`, et les clics avalés 400 ms, sauf nouveau toucher).
- **Si la sélection revient sur iPhone** : reprendre le bloc « appui long » de la 7.44.2 (commit 2058e93), qui ouvre au lever du doigt.
- **Vibration** : écartée. Safari sur iPhone n'a pas `navigator.vibrate`, et le contournement par un interrupteur caché (`input switch`) est bloqué par Apple depuis iOS 26.5 (README de ios-haptics 3.1.1, lu le 25 décembre 2026).

## 7.45.0 · documents joints et fichiers créés par l'IA (26 décembre 2026)
- **Demande de SkewiK** : joindre des fichiers dans l'onglet IA et en recevoir.
- **Joindre** : un seul bouton (trombone) pour photos et documents (`FI_ACCEPTE`, `ajoutPieces`). 4 documents par message (`FI_N`), 20 Mo chacun (`FI_MAX`). Refus dits un par un, avec la raison. Coller et déposer marchent sur ordinateur.
- **Limite de 20 Mo** : choisie, pas mesurée sur un téléphone. GitHub ne publie pas de limite pour cet envoi ; sa lecture s'arrête à 100 Mo. Un refus de GitHub pour la taille est dit à l'écran.
- **Trajet** : le document part sur la branche `fichiers` du dépôt privé (`fiEnvoie`), jamais sur `main`, que chaque travail GitHub télécharge en entier. Dépôt devenu public : rien ne part. Le message cite `fichiers/AAAA-MM/<rq>-<n>-<nom>` (`fichiersTexte`).
- **Recevoir** : la réponse porte `<!-- carnet-fichiers v1 … -->`, lu par `fiLit` seulement dans les commentaires du bot, chemins contrôlés par `FI_CH`. Une carte par fichier (`fiCarte`), une feuille avec aperçu pour CSV, texte, Markdown, page web isolée, et PDF sur ordinateur (`fiApercu`). Enregistrer : feuille de partage sur téléphone, téléchargement sur ordinateur.
- **Hors connexion** : copies dans IndexedDB, clés `<id ou chemin>:doc`, 150 Mo au plus (`fiMenage`, jamais ceux qui attendent d'être envoyés). Les fichiers reçus de 5 Mo au plus sont rangés d'avance (`fiAvance`).
- **Supprimer une discussion** retire ses fichiers du téléphone, pas de GitHub ; la feuille le dit. L'export garde noms et chemins, pas le contenu.
- **Côté dépôt privé** : lecture, conversions et création, voir ROUTAGE.md là-bas. Seul Claude crée des fichiers ; les GPT lisent le texte extrait.
- **Tests** : `node tests/fichiers.mjs`.


## 7.46.0 : les textes longs, sur tous les écrans

- Règle : avant un appui, aucun bloc de texte de plus de six lignes sur un iPhone de 390 px. L'essentiel d'abord, le reste dans « Lire la suite » ou une ligne à ouvrir. Les textes de `DATA` ne changent pas. Les avertissements (`.alert`, `.dec-att`) restent entiers.
- `pli(texte, rendu, max)` : 110 à 120 caractères sur les écrans qu'on lit dehors (guide, repas, point faible, infos d'une ville), 160 à 220 dans un détail déjà ouvert. La coupe se fait à la fin d'une phrase, sinon avant une parenthèse, sinon à une virgule.
- `paras(texte)` coupe un long texte ouvert en petits paragraphes ; `ligneTexte(titre, texte)` fait une ligne à ouvrir sans retirer les sources ; `ligneOuvre(titre, ligne, corps)` pour un corps déjà en HTML.
- `titreCourt(titre)` : dans le classement et la liste, le nom d'une sortie s'arrête à la virgule ou aux deux-points. Le titre entier est dans la sortie.
- `tests/textes.mjs` ouvre chaque écran, refuse un bloc trop long et vérifie que les textes sont entiers. Un nouvel écran avec du texte s'ajoute à ce test.

## 7.46.1 : le classement, le soir

- `b1Court(raison)` écrit en quelques mots si la sortie tient (« tient avant 22 h 24 ») ; la raison entière de `b1Why` est dans « Les calculs » (`b1Calculs`), et `B1_REGLE` dans « La règle du soir ».
- `tests/textes.mjs` ouvre aussi ces deux feuilles à 18 h, 19 h 30 et 21 h 30.

## 7.47.0 : la réponse dès qu'elle arrive

- **Rythme** : `repSuite` relance `suivreReponses` toutes les 4 secondes pendant trois minutes après l'envoi, toutes les 15 secondes jusqu'à un quart d'heure, puis toutes les 45 secondes (`repRythme`, d'après l'âge de la dernière demande sans réponse, `repAttendue`).
- **Lecture rapide** : `actualiserReponses(false, true)` ne demande que les commentaires changés depuis `cacheRep.vu` (date de GitHub, moins 30 secondes) et les ajoute à la copie, par numéro de commentaire (`k`). Même adresse que la fois d'avant : `If-None-Match`, donc une réponse vide et gratuite quand rien n'a bougé. Après un échec, sans `If-None-Match`.
- **À l'écran** : rien n'est redessiné tant que rien n'arrive. `repLit()` est vrai seulement pendant une lecture entière (ouverture, bouton « Actualiser », rythme de 45 secondes), qui reprend la main sur une lecture rapide.
- **Copie d'avant la 7.47** : sans numéros de commentaire, elle est relue en entier une fois.
- **Délais annoncés** : `repDuree`, moins d'une minute pour Claude, quelques minutes pour ChatGPT.
- **Corrections dans les documents** : le dépôt privé tient `documents/changements.json` ; « Ce que l'IA retient » en montre les 30 dernières (`docsHTML`, `docsCharger`), avec une copie sur l'appareil, effacée avec le jeton.
- **Tests** : `node tests/reponse-rapide.mjs` (20 vérifications). `tests/multi-villes.mjs` se passe maintenant toujours à 10 h 30 en Chine : lancé pendant la nuit chinoise, il échouait, parce que l'accueil n'y propose pas « Autre journée ».

## 7.47.1 : grille officielle de la navette et calendrier de NPU

- Source : page officielle de NPU du 27 août 2026 (https://xygg.nwpu.edu.cn/info/1003/22073.htm), lue le 30 décembre 2026.
- `DATA.npu` : chaque sens de la navette (`der`) porte `h` (dernier départ en semaine) et `hw` (week-end et jours fériés), en minutes. `nav5.vac` liste les vacances de NPU, où l'app dit « à vérifier » au lieu d'une heure. `nav5.h25` est la mention de source affichée.
- Si la grille change : `der`, `navette.h`, `NPU_REP.navette`, les fiches xian-129 et xian-130, les repères xian-campus et xian-rentrer, et les deux tests « navette » de `tests/controle.mjs`.
