# Nouveautés et remarques : mode d'emploi pour l'IA qui maintient l'app

## Deux dépôts
- `skewikd/carnet-chine` (public) : l'app (GitHub Pages) et ce fichier, avec `CHANGELOG.json` à la racine.
- `skewikd/carnet-chine-remarques` (privé) : les remarques envoyées depuis l'app, en issues.

## Côté app
- « Réglages » > « Mes remarques » : saisie, liste, état (en attente, envoyée avec numéro d'issue).
- Envoi seulement si le dépôt et un jeton sont saisis dans « Envoi sur GitHub ». Le jeton reste sur le téléphone (clé `carnet-chine-github`), jamais dans l'export.
- Jeton conseillé : jeton à portée fine, seul dépôt `carnet-chine-remarques`, permission « Issues : lecture et écriture », date d'expiration.
- Une issue = une remarque. Titre `Remarque : <1re ligne>`, corps = texte complet + version de l'app, date (UTC) et identifiant `rq-…`.

## Côté IA, à chaque passage
1. Lire les issues ouvertes de `carnet-chine-remarques`.
2. Pour chacune : appliquer (correction ciblée, tests) ou recommander (expliquer, proposer, attendre l'accord de l'utilisateur pour tout changement de fond).
3. Ajouter une entrée en tête de `CHANGELOG.json` pour la nouvelle version : `modifie`, `trouve`, et dans `remarques` une ligne par issue traitée :
   `{"issue": 12, "reponse": "appliquée" | "recommandation", "texte": "une phrase"}`.
   L'app affiche cette réponse sous la remarque correspondante (« réponse en v5.19 : appliquée »).
4. Reconstruire l'app (le journal est embarqué dans index.html à la construction : il se lit hors connexion), publier, puis commenter et fermer l'issue si elle est appliquée.

## Rappels
- L'app ne lit jamais les issues : la réponse arrive par la nouvelle version (Nouveautés) et sur la page de l'issue.
- Claude n'est pas disponible en Chine continentale : pendant le séjour, une autre IA devra faire ce passage.
