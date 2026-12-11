// Construit la configuration de la simulation à partir du panneau de contrôle (demo.ts)
// et des données géographiques réelles extraites par scripts/geloux/extraire-donnees.py.
import type { ISimulationConfig } from "../config";
import { DroughtLevel, TerrainType, Vegetation } from "../types";
import { DEMO } from "./demo";
import type { Secheresse } from "./en-direct/reglages";
import geo from "./donnees-geo.json";

export const PIEDS_PAR_METRE = 3.28084;
export const KM_EN_PIEDS = 1000 * PIEDS_PAR_METRE;
export const KMH_EN_MPH = 1 / 1.609344;
// Le modèle d'origine atténue le vent (facteur 0,2) : on garde ce réglage, documenté par ses auteurs.
export const WIND_SCALE_FACTOR = 0.2;

export const secheresseVersNiveau: Record<Secheresse, DroughtLevel> = {
  aucune: DroughtLevel.NoDrought,
  legere: DroughtLevel.MildDrought,
  moyenne: DroughtLevel.MediumDrought,
  severe: DroughtLevel.SevereDrought,
};

// Dimensions du modèle en pieds (unité interne du moteur d'origine) : 10 km x 14 km,
// grille de 200 x 280 cellules de 50 m. Doit rester identique au script d'extraction.
export const MODEL_WIDTH_FT = 32800;
export const MODEL_HEIGHT_FT = 45920;

export const kmEnPieds = (p: { x: number; y: number }): [number, number] =>
  [p.x * KM_EN_PIEDS, p.y * KM_EN_PIEDS];

export const gelouxPreset = (): Partial<ISimulationConfig> => {
  // Valeurs de départ : remplacées dès le lancement par les réglages en direct (dossier en-direct/).
  const niveau = DroughtLevel.MediumDrought;
  const altiMin = geo.emprise.altitudeMinM, altiMax = geo.emprise.altitudeMaxM;
  return {
    modeGeloux: true,
    modelWidth: MODEL_WIDTH_FT,
    modelHeight: MODEL_HEIGHT_FT,
    gridWidth: 200,
    elevation: "data/geloux/relief.png",
    // Le noir du relief vaut l'altitude mini, le blanc l'altitude maxi : on encode l'écart réel.
    heightmapMaxElevation: (altiMax - altiMin) * PIEDS_PAR_METRE,
    verticalExaggeration: DEMO.relief.exageration,
    zoneIndex: "data/geloux/vegetation.png",
    unburntIslands: "data/geloux/non-combustible.png",
    unburntIslandProbability: 1,
    riverData: "data/geloux/rivieres.png",
    fillTerrainEdges: false,
    zonesCount: 3,
    zones: [
      { terrainType: TerrainType.Plains, vegetation: Vegetation.Forest, droughtLevel: niveau },
      { terrainType: TerrainType.Plains, vegetation: Vegetation.Shrub, droughtLevel: niveau },
      { terrainType: TerrainType.Plains, vegetation: Vegetation.Grass, droughtLevel: niveau },
    ],
    sparks: DEMO.departsDeFeu.map(kmEnPieds),
    windSpeed: 0,
    windDirection: 270,
    windScaleFactor: WIND_SCALE_FACTOR,
    modelDayInSeconds: DEMO.secondesParJourSimule,
    towns: [],
    showBurnIndex: false,
    fireLineAvailable: true,
    helitackAvailable: true,
  };
};
