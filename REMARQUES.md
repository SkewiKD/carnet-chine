# Nouveautés et remarques : mode d'emploi pour l'IA qui maintient l'app

## Deux dépôts
- `skewikd/carnet-chine` (public) : l'app (GitHub Pages) et ce fichier, avec `CHANGELOG.json` à la racine.
- `skewikd/carnet-chine-remarques` (privé) : les remarques envoyées depuis l'app, en issues.

## Côté app
- « Réglages » > « Mes remarques » : saisie, liste, état (en attente, envoyée avec numéro d'issue).
- Envoi seulement si le dépôt et un jeton sont saisis dans « Envoi sur GitHub ». Le jeton reste sur le téléphone (clé `carnet-chine-github`), jamais dans l'export.
- Jeton conseillé : jeton à portée fine, seul dépôt `carnet-chine-remarques`, permission « Issues : lecture et écriture », date d'expiration.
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
