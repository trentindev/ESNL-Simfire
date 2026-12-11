# Projet école ESNL : simulation pédagogique d'un feu de forêt à Geloux (Landes)

> **Projet école, à but uniquement pédagogique.**
> Ce dépôt est un projet de démonstration de l'ESNL (École Supérieure du Numérique des Landes), destiné à l'école
> pour des études de cas avec les élèves et pour les journées portes ouvertes. Les scénarios affichés sont fictifs et
> la simulation n'a aucune valeur scientifique ni opérationnelle : elle ne doit en aucun cas servir à évaluer
> un risque réel d'incendie. Voir l'[avertissement complet](AVERTISSEMENT.md).

Application tournant entièrement en local. Elle simule la propagation d'un feu de forêt sur la géographie réelle de
Geloux et de ses alentours (10 km x 14 km, du bourg jusqu'à la Midouze), afin de montrer en direct le travail
d'un développeur : on modifie le code, la carte change sous les yeux du public.

Ce projet est une adaptation de [wildfire-model](https://github.com/concord-consortium/wildfire-model)
(Concord Consortium, licence MIT). Le README d'origine est conservé dans [docs/origine](docs/origine/README-wildfire-model.md).

## Ce que l'on peut montrer

- une carte 3D construite à partir de données ouvertes réelles : relief, végétation, routes, pistes DFCI,
  ruisseaux, limite communale et localités ;
- la propagation du feu selon la végétation, la sécheresse, le vent et la pente ;
- des effets déclenchés au clavier (orage sec, pare-feux, tempête, canicule) ;
- la modification du code en direct dans VS Code, avec rechargement automatique ;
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

Le fichier `src/geloux/demo.ts` regroupe tous les réglages, commentés en français : vent, sécheresse, couleurs,
exagération du relief, inclinaison de la caméra, départs de feu, éléments affichés et scénario du mode boucle.
Chaque enregistrement (Ctrl+S) recompile l'application et recharge la page en une à deux secondes.

## Touches du clavier (dans la fenêtre de l'application)

| Touche | Effet |
|---|---|
| F | Départ de feu |
| O | Orage sec (impacts de foudre) |
| P | Pare-feux le long des pistes DFCI réelles |
| T | Tempête (vent à 80 km/h pendant 20 s) |
| C | Canicule (sécheresse sévère pendant 25 s) |
| Espace | Pause / reprise |
| R | Recommencer |
| B | Mode boucle (scénario automatique) |
| H | Afficher la barre d'outils d'origine |

## Pile technique

TypeScript, React 18, Three.js (react-three-fiber), MobX, Sass, webpack, Jest. Le moteur de propagation, hérité du
projet d'origine, s'appuie sur le modèle de Rothermel, la formule de référence pour la vitesse de propagation d'un feu
de végétation, appliqué ici sur une grille de cellules de 50 m.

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
