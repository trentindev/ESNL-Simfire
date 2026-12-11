# Projet école ESNL : simulation pédagogique d'un feu de forêt à Geloux (Landes)

[![Vérifications](https://github.com/trentindev/ESNL-Simfire/actions/workflows/verifications.yml/badge.svg)](https://github.com/trentindev/ESNL-Simfire/actions/workflows/verifications.yml)

> **Projet école, à but uniquement pédagogique.**
> Ce dépôt est un projet de démonstration de l'ESNL (École Supérieure du Numérique des Landes), destiné à l'école
> pour des études de cas avec les élèves et pour les journées portes ouvertes. Les scénarios affichés sont fictifs et
> la simulation n'a aucune valeur scientifique ni opérationnelle : elle ne doit en aucun cas servir à évaluer
> un risque réel d'incendie. Voir l'[avertissement complet](AVERTISSEMENT.md).

Application tournant entièrement en local. Elle simule la propagation d'un feu de forêt sur la géographie réelle de
Geloux et de ses alentours (10 km x 14 km, du bourg jusqu'à la Midouze), afin de montrer en direct le travail
d'un développeur : on modifie le code, la carte change sous les yeux du public.

Ce projet est une adaptation de [wildfire-model](https://github.com/concord-consortium/wildfire-model)
(Concord Consortium, licence MIT). Le README d'origine et les fichiers du projet d'origine qui ne servent pas à la démo (tests Cypress, historique,
spécifications) sont conservés dans [docs/origine](docs/origine/LISEZMOI.md).

## Ce que l'on peut montrer

- une carte 3D construite à partir de données ouvertes réelles : relief, végétation, routes, pistes DFCI,
  ruisseaux, limite communale et localités ;
- la propagation du feu selon la végétation, la sécheresse, le vent et la pente ;
- des effets déclenchés au clavier (orage sec, pare-feux, tempête, canicule) ;
- la modification du code en direct dans VS Code : vent, vitesse, végétation, sécheresse, coupe-feux et
  départs de feu changent pendant que le feu brûle, sans recharger la page ;
- une mini-interface de pilotage : cadran de direction du vent en degrés, curseur de force, sélecteur de
  sécheresse, affichage des flèches de vent et des noms de lieux, tracé et effacement des coupe-feux (avec leur
  longueur totale affichée), choix du départ du feu à la souris (mémorisé dans le stockage du navigateur,
  bouton « Départ d'origine » pour revenir à celui de `demo.ts`), bouton « (Re)Lancer l'incendie » sans
  rechargement de la page. La colonne de gauche se réduit automatiquement si l'écran n'est pas assez haut ;
- le tracé d'un coupe-feu ou l'allumage d'un feu à la souris ;
- un bouton « Analyse IA » (prototype en cours de développement) qui affiche les axes d'effort prioritaires
  contre l'incendie. Le texte est préparé à l'avance dans `src/geloux/analyse-ia.ts` à partir de 13 simulations
  réelles du modèle et des textes réglementaires cités, avec une mini-carte des zones d'intervention
  préconisées (agrandissement au clic). Aucun appel réseau, aucune clé d'API ;
- les tests automatisés lancés dans le terminal.

## Installation (une seule fois, avec une connexion Internet)

Prérequis : Node.js 22 ou plus récent.

```bash
npm ci
```

Le fichier `.npmrc` active l'option `legacy-peer-deps`, nécessaire à cause d'un conflit de versions entre deux bibliothèques.

## Lancement (sans connexion Internet)

```bash
npm start
```

Ouvrir ensuite http://localhost:8080 dans le navigateur, puis passer en plein écran avec F11.

## Disposition sur trois écrans

| Écran | Contenu |
|---|---|
| 24 pouces n°1 | Le navigateur en plein écran (l'application) |
| 24 pouces n°2 | VS Code, ouvert sur `src/geloux/demo.ts` |
| Écran du portable | Le terminal où tourne `npm start` (on peut y lancer `npm test` pendant la démonstration) |

## Modifier le code en direct

Deux familles de réglages, commentés en français.

Réglages en direct, appliqués sans recharger la page (le feu continue de brûler), dans `src/geloux/en-direct/` :

| Fichier | Ce que l'on y change |
|---|---|
| `meteo-api.json` | Le vent : `wind_speed_10m` (km/h) et `wind_direction_10m` (degrés d'où vient le vent : 0 nord, 90 est, 180 sud, 270 ouest) |
| `reglages.ts` | `vitesseSimulation` (0.5, 1 ou 3), végétation de chaque zone (`"pinede"`, `"lande"`, `"cultures"`), `secheresse` (`"aucune"`, `"legere"`, `"moyenne"`, `"severe"`), `coupeFeux` (tracés de point à point, en km) et `nouveauxFoyers` (en km) |

Le fichier `meteo-api.json` reprend le format de réponse de l'API publique Open-Meteo, mais c'est une réponse
enregistrée et modifiable à la main : l'application n'appelle aucun service en ligne. Chaque enregistrement
(Ctrl+S) est appliqué en une à deux secondes et un bandeau « Code modifié » le signale à l'écran.

La mini-interface (en bas à gauche, au-dessus de la légende) agit sur le vent et les coupe-feux. Code et interface
modifient les mêmes valeurs : la dernière action l'emporte et l'interface affiche toujours la valeur en cours.
Un enregistrement du code ne change que les réglages réellement modifiés dans le fichier. L'interface ne réécrit
pas les fichiers du dossier `en-direct/`.

Réglages d'apparence, appliqués avec un rechargement de la page, dans `src/geloux/demo.ts` : couleurs, exagération
du relief, inclinaison de la caméra, départ de feu initial, éléments affichés et scénario du mode boucle.

Positions : en kilomètres depuis le coin sud-ouest de la carte (x vers l'est, de 0 à 10 ; y vers le nord, de 0 à 14).
Repères : bourg de Geloux (5 ; 9), Saint-Martin-d'Oney (4,9 ; 3,2).

## Touches du clavier (dans la fenêtre de l'application)

| Touche | Effet |
|---|---|
| F | Départ de feu |
| O | Orage sec (impacts de foudre) |
| P | Pare-feux le long des pistes DFCI réelles |
| T | Tempête (vent à 80 km/h pendant 20 s) |
| C | Canicule (sécheresse sévère pendant 25 s) |
| Espace | Pause / reprise |
| R | (Re)Lancer l'incendie : remet la carte à zéro et rallume le départ choisi (comme le bouton) |
| B | Mode boucle (scénario automatique) |
| L | Coupe-feu à la souris : un clic pour le départ, un clic pour l'arrivée (L à nouveau pour quitter) |
| A | Allumer un feu à chaque clic sur la carte (A à nouveau pour quitter) |
| I | Afficher ou masquer la mini-interface de pilotage |
| H | Afficher la barre d'outils d'origine |

## Pile technique

TypeScript, React 18, Three.js (react-three-fiber), MobX, Sass, webpack, Jest. Le moteur de propagation, hérité du
projet d'origine, s'appuie sur le modèle de Rothermel, la formule de référence pour la vitesse de propagation d'un feu
de végétation, appliqué ici sur une grille de cellules de 50 m.

## Organisation du code Geloux

| Fichier | Rôle |
|---|---|
| `src/geloux/demo.ts` | Panneau de réglages d'apparence (ouvert dans l'IDE pendant la démo) |
| `src/geloux/en-direct/reglages.ts`, `meteo-api.json` | Réglages appliqués sans recharger la page |
| `src/geloux/en-direct/appliquer.ts`, `appliquer-reglages.ts` | Rechargement à chaud et application des seuls réglages modifiés |
| `src/geloux/effets.ts` | Effets de la démo (orage sec, tempête, coupe-feux, relance...) |
| `src/geloux/outils-carte.ts` | Fonctions de calcul sur la grille (allumer, tracer un coupe-feu, longueur, vent) |
| `src/geloux/depart-memorise.ts` | Mémorisation du départ de feu dans le navigateur |
| `src/components/geloux/` | Bandeaux, mini-interface, analyse IA, mini-carte |
| `src/components/view-3d/geloux-carte.tsx` | Couches de la carte (rivières, routes, noms) |

## Qualité du code et limites connues

À chaque envoi sur GitHub, une intégration continue (GitHub Actions) lance le lint et les 1 249 tests hérités du
projet d'origine (badge en haut de page).

Limites assumées pour une démo :

- le code propre à Geloux n'a pas de tests automatiques dédiés ; il est vérifié à la main avant chaque salon ;
- `npm audit` signale des vulnérabilités dans les dépendances, surtout dans l'outillage de compilation (Babel
  notamment). Elles ne sont pas corrigées volontairement : l'application tourne uniquement en local, sans données
  personnelles ni accès extérieur, et une mise à jour massive risquerait de casser la démo.

## Données réelles

Relief : EU-DEM (Copernicus) et SRTM (USGS) via AWS Terrain Tiles. Occupation du sol : ESA WorldCover 2021.
Routes, pistes, cours d'eau, limites communales, localités : © contributeurs OpenStreetMap, Overture Maps Foundation.
Les licences et attributions détaillées figurent dans [LICENCES-ET-ATTRIBUTIONS.md](LICENCES-ET-ATTRIBUTIONS.md).

Pour régénérer les données (connexion Internet nécessaire) :

```bash
python3 -m venv venv
venv/bin/pip install numpy pillow rasterio pyarrow shapely
venv/bin/python scripts/geloux/extraire-donnees.py cache-geo .
```

## Licences

Code : MIT (voir [LICENSE](LICENSE)). Données : licences propres à chaque source, dont l'ODbL pour les données
dérivées d'OpenStreetMap. Logos ESNL et Trentin Dev : tous droits réservés, hors licence MIT.
Détails dans [LICENCES-ET-ATTRIBUTIONS.md](LICENCES-ET-ATTRIBUTIONS.md).
