/**
 * ============================================================================
 *  PANNEAU DE CONTRÔLE DE LA DÉMONSTRATION : GELOUX (LANDES)
 * ============================================================================
 *
 *  C'est le fichier à ouvrir dans VS Code devant le public.
 *  Chaque modification enregistrée (Ctrl+S) recompile l'application et
 *  recharge la simulation en une ou deux secondes.
 *
 *  Pour modifier SANS recharger (le feu continue de brûler), utiliser le
 *  dossier en-direct/ : reglages.ts (vitesse, végétation, sécheresse,
 *  coupe-feux, foyers) et meteo-api.json (vent, venant de l'API météo).
 *
 *  Idées de modifications spectaculaires dans ce fichier :
 *    - changer couleurs.pinede en "#8e44ad" (forêt violette) ;
 *    - passer relief.exageration de 1 (réalité) à 40 ;
 *    - ajouter un départ de feu dans departsDeFeu.
 *
 *  Positions : en kilomètres depuis le coin sud-ouest de la carte
 *  (x vers l'est, de 0 à 10 ; y vers le nord, de 0 à 14).
 *  Repères : bourg de Geloux (5 ; 9), Saint-Martin-d'Oney (4,9 ; 3,2),
 *  Midouze tout au sud (y proche de 0,5).
 * ============================================================================
 */

export type { Secheresse } from "./en-direct/reglages";

export const DEMO = {
  // ---------------------------------------------------------------- Textes
  titre: "Étude de propagation : Zone A2 - Geloux",
  sousTitre: "Projet école ESNL : simulation pédagogique d'un feu de forêt",

  // Le vent et la sécheresse se règlent dans en-direct/ (sans rechargement).

  // ---------------------------------------------------------------- Départs de feu au lancement
  departsDeFeu: [
    { x: 2.5, y: 11.5 },    // en forêt, au nord-ouest du bourg
  ],
  demarrageAutomatique: false, // true : le feu part seul au chargement ; false : bouton « (Re)Lancer l'incendie »

  // ---------------------------------------------------------------- Rythme
  // Durée réelle, en secondes, d'une journée simulée. Plus petit = feu plus rapide à l'écran.
  secondesParJourSimule: 40,

  // ---------------------------------------------------------------- Couleurs (format CSS)
  couleurs: {
    pinede: "#1e6b34",
    lande: "#a7a24a",
    cultures: "#e3d79a",
    batiEtEau: "#9aa3ad",
    eau: "#1e78dc",
    feu: "#ff3b00",
    braise: "#ffb000",
    brule: "#262626",
    pareFeu: "#fffaf0",     // sable clair mis à nu par les engins (bien distinct des cultures)
  },

  // ---------------------------------------------------------------- Relief
  // 1 = échelle réelle (de 20 à 104 m d'altitude sur 14 km : la carte paraît plate).
  // L'exagération ne change que l'affichage, pas le calcul du feu.
  relief: {
    exageration: 12,
  },

  // ---------------------------------------------------------------- Caméra
  // Inclinaison de la vue en degrés : 0 = vue de dessus, 60 = vue rasante.
  camera: {
    inclinaison: 32,
  },

  // ---------------------------------------------------------------- Éléments de carte
  carte: {
    limiteCommune: true,
    routes: true,
    pistesDFCI: true,
    ruisseaux: true,
    villages: true,
    hameaux: true,
    vent: true,             // traînées animées dans le sens du vent
    lieux: true,
  },

  // ---------------------------------------------------------------- Effets (touches clavier)
  effets: {
    orageSec: {             // touche O
      nombreEclairs: 7,
    },
    pareFeux: {             // touche P
      rayonKm: 2.5,         // pistes DFCI ouvertes autour du foyer principal
      dureeOuvertureS: 6,   // durée de l'animation d'ouverture
    },
    tempete: {              // touche T
      ventKmh: 80,
      dureeS: 20,
    },
    canicule: {             // touche C
      dureeS: 25,
    },
  },

  // ---------------------------------------------------------------- Mode boucle (touche B)
  // Scénario rejoué en continu quand personne ne pilote. Temps en secondes réelles.
  boucle: {
    activeAuDemarrage: false,
    scenario: [
      { t: 0, action: "departDeFeu" },
      { t: 12, action: "tempete" },
      { t: 35, action: "orageSec" },
      { t: 55, action: "pareFeux" },
      { t: 90, action: "recommencer" },
    ],
  },

  // ---------------------------------------------------------------- Charte graphique
  // Couleurs relevées sur les logos fournis : orange ESNL et anthracite Trentin Dev.
  charte: {
    couleurPrincipale: "#2b303a",
    couleurAccent: "#ff7200",
  },
};
