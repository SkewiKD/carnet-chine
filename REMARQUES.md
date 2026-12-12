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
