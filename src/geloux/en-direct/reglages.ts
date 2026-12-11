/**
 * ============================================================================
 *  RÉGLAGES EN DIRECT : appliqués SANS recharger la page
 * ============================================================================
 *
 *  Enregistrez (Ctrl+S) : la simulation en cours prend les nouvelles valeurs
 *  immédiatement, le feu continue de brûler.
 *
 *  Le vent, lui, arrive de « l'API météo locale » : voir meteo-api.json, dans
 *  ce même dossier (format de l'API publique Open-Meteo, réponse enregistrée
 *  pour fonctionner hors ligne). Modifiez wind_speed_10m (km/h) et
 *  wind_direction_10m (degrés d'où vient le vent : 0 nord, 90 est, 180 sud,
 *  270 ouest).
 *
 *  Positions : en kilomètres depuis le coin sud-ouest de la carte
 *  (x vers l'est, de 0 à 10 ; y vers le nord, de 0 à 14).
 *  Repères : bourg de Geloux (5 ; 9), Saint-Martin-d'Oney (4,9 ; 3,2).
 * ============================================================================
 */

export type TypeVegetation = "pinede" | "lande" | "cultures";
export type Secheresse = "aucune" | "legere" | "moyenne" | "severe";
export type VitesseSimulation = 0.5 | 1 | 3;

export const REGLAGES = {
  // Vitesse d'écoulement du temps simulé : 0.5 (ralenti), 1 (normal), 3 (accéléré)
  vitesseSimulation: 1 as VitesseSimulation,

  // Type de végétation de chacune des trois zones de la carte réelle.
  // Essayez par exemple zonePinede: "cultures" : la forêt devient un champ.
  vegetation: {
    zonePinede: "pinede" as TypeVegetation,
    zoneLande: "lande" as TypeVegetation,
    zoneCultures: "cultures" as TypeVegetation,
  },

  // Sécheresse de la végétation : "aucune", "legere", "moyenne" ou "severe"
  secheresse: "moyenne" as Secheresse,

  // Coupe-feux : bandes de 150 m mises à nu, tracées d'un point à un autre.
  coupeFeux: [
    // { de: [6, 12], a: [6, 8] },
  ] as { de: number[]; a: number[] }[],

  // Nouveaux départs de feu, allumés dès l'enregistrement.
  nouveauxFoyers: [
    // { x: 7.5, y: 6 },
  ] as { x: number; y: number }[],
};
