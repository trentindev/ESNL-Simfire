# Licences et attributions

Ce projet école de l'ESNL rassemble du code et des données sous plusieurs licences. Chaque élément garde la sienne.

## Code source

| Élément | Licence | Détail |
|---|---|---|
| Projet d'origine [wildfire-model](https://github.com/concord-consortium/wildfire-model) | MIT | Copyright (c) 2018 Concord Consortium. Texte complet : [LICENSE](LICENSE). |
| Adaptation « Geloux » (dossiers `src/geloux`, `src/components/geloux`, `scripts/geloux` et modifications du code d'origine) | MIT | Même licence que le projet d'origine. |
| Bibliothèques installées par `npm` (React, Three.js, MobX, etc.) | Licences propres à chaque paquet (majoritairement MIT, BSD, Apache 2.0) | Elles ne sont pas incluses dans ce dépôt : `npm ci` les télécharge. |
| Polices Lato et Roboto Condensed (paquets `@fontsource`) | SIL Open Font License 1.1 | Téléchargées par `npm`, non incluses dans ce dépôt. |

La licence MIT ne donne aucun droit sur les noms et marques du Concord Consortium. Leur présence dans le code
d'origine ne signifie aucun soutien de leur part à ce projet.

## Logos

Les fichiers `src/public/logos/esnl.png` et `src/public/logos/trentin-dev.png` sont la propriété de leurs titulaires
respectifs (ESNL et Trentin Dev). **Ils ne sont pas couverts par la licence MIT** : tous droits réservés.
Toute réutilisation de ce dépôt doit les retirer ou les remplacer.

## Données géographiques

Les fichiers `src/public/data/geloux/*.png` et `src/geloux/donnees-geo.json` sont produits par
`scripts/geloux/extraire-donnees.py` à partir des sources suivantes.

| Donnée | Source | Licence | Attribution requise |
|---|---|---|---|
| Relief (`relief.png`) | [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (projet Joerd de Mapzen), construites pour l'Europe à partir d'EU-DEM et de modèles mondiaux dont SRTM | Données ouvertes, voir [la page d'attribution Joerd](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) | « Produced using Copernicus data and information funded by the European Union - EU-DEM layers » ; SRTM : « courtesy of the U.S. Geological Survey » ; Mapzen |
| Occupation du sol (`vegetation.png`, `non-combustible.png`) | [ESA WorldCover 10 m 2021 v200](https://esa-worldcover.org/) | [CC BY 4.0](LICENCES/CC-BY-4.0.txt) | « © ESA WorldCover project / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium » |
| Routes, pistes, cours d'eau, limites communales, localités (`rivieres.png`, `donnees-geo.json`) | [Overture Maps Foundation](https://overturemaps.org), version 2026-11-18.0, thèmes transportation, base et divisions, dérivés d'OpenStreetMap | [ODbL 1.0](LICENCES/ODbL-1.0.txt) | « © contributeurs OpenStreetMap, Overture Maps Foundation » |
| Six lieux nommés (église, mairie, gare, château, stade, circuit) dans `donnees-geo.json` | Overture Maps, thème places | [CDLA Permissive 2.0](LICENCES/CDLA-Permissive-2.0.txt) | Texte de la licence fourni avec les données |

### Partage à l'identique (ODbL)

`src/geloux/donnees-geo.json` et `src/public/data/geloux/rivieres.png` sont des bases de données dérivées
d'OpenStreetMap. Ils sont mis à disposition sous la même licence ODbL 1.0. L'application affiche en permanence
les attributions ci-dessus en bas de l'écran.
