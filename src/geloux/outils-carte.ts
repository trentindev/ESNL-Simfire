// Opérations sur la grille de la simulation, sans état propre : tracer un pare-feu, allumer
// une cellule, trouver le centre du feu, mesurer une longueur. Coordonnées en pieds.
import { Vector2 } from "three";
import { SimulationModel } from "../models/simulation";
import { FireState } from "../models/cell";
import { Vegetation } from "../types";
import { getGridIndexForLocation } from "../models/utils/grid-utils";
import { PIEDS_PAR_METRE } from "./preset";

export type Ligne = number[][];   // suite de points [x, y], en pieds

// Allume une cellule, que la simulation tourne déjà ou non.
export const allumerCellule = (sim: SimulationModel, x: number, y: number) => {
  if (!sim.dataReady) return;
  if (!sim.engine) {
    // Avant le démarrage : on ajoute un foyer sans la limite de l'interface d'origine.
    sim.sparks.push(new Vector2(x, y));
    return;
  }
  const cell = sim.cellAt(x, y);
  if (cell.fireState === FireState.Unburnt && !cell.isNonburnable) {
    cell.ignitionTime = sim.time;
    sim.engine.fireDidStop = false;
  }
};

// Rend non combustible une bande de 3 cellules (150 m) le long d'une ligne.
export const tracerPareFeu = (sim: SimulationModel, ligne: Ligne) => {
  const cs = sim.config.cellSize;
  for (let k = 0; k < ligne.length - 1; k++) {
    const [x0, y0] = ligne[k], [x1, y1] = ligne[k + 1];
    const pas = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (cs / 2));
    for (let s = 0; s <= pas; s++) {
      const gx = Math.floor((x0 + (x1 - x0) * s / pas) / cs);
      const gy = Math.floor((y0 + (y1 - y0) * s / pas) / cs);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const x = gx + dx, y = gy + dy;
          if (x < 0 || y < 0 || x >= sim.gridWidth || y >= sim.gridHeight) continue;
          const cell = sim.cells[getGridIndexForLocation(x, y, sim.gridWidth)];
          if (cell.fireState === FireState.Unburnt && !cell.isRiver) {
            cell.isPareFeu = true;
            cell.ignitionTime = Infinity;
          }
        }
      }
    }
  }
};

// Efface toutes les bandes de pare-feu de la grille.
export const effacerPareFeux = (sim: SimulationModel) => {
  sim.cells.forEach(c => { c.isPareFeu = false; });
};

// Tire au hasard une cellule de pinède non brûlée (pour placer les éclairs).
export const cellulePinedeAuHasard = (sim: SimulationModel): [number, number] | null => {
  for (let essai = 0; essai < 500; essai++) {
    const x = 8 + Math.floor(Math.random() * (sim.gridWidth - 16));
    const y = 8 + Math.floor(Math.random() * (sim.gridHeight - 16));
    const cell = sim.cells[getGridIndexForLocation(x, y, sim.gridWidth)];
    if (cell.vegetation === Vegetation.Forest && cell.fireState === FireState.Unburnt && !cell.isNonburnable) {
      const cs = sim.config.cellSize;
      return [(x + 0.5) * cs, (y + 0.5) * cs];
    }
  }
  return null;
};

// Centre des cellules en feu, ou null si rien ne brûle.
export const centreDuFeu = (sim: SimulationModel): [number, number] | null => {
  let sx = 0, sy = 0, n = 0;
  sim.cells.forEach(c => {
    if (c.fireState === FireState.Burning) { sx += c.x; sy += c.y; n++; }
  });
  if (n === 0) return null;
  const cs = sim.config.cellSize;
  return [(sx / n + 0.5) * cs, (sy / n + 0.5) * cs];
};

// Longueur totale d'un ensemble de lignes, en mètres.
export const longueurM = (lignes: Ligne[]) => {
  let pieds = 0;
  lignes.forEach(l => {
    for (let k = 0; k < l.length - 1; k++) pieds += Math.hypot(l[k + 1][0] - l[k][0], l[k + 1][1] - l[k][1]);
  });
  return pieds / PIEDS_PAR_METRE;
};

// Applique un vent (unités internes du modèle) à l'affichage et au moteur de calcul.
export const reglerVentModele = (sim: SimulationModel, speed: number, direction: number) => {
  sim.setWindSpeed(speed);
  sim.setWindDirection(direction);
  if (sim.engine) {
    sim.engine.wind.speed = speed;
    sim.engine.wind.direction = direction;
  }
};
