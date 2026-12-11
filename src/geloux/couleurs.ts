// Couleurs de la carte de Geloux, calculées pour chaque cellule à partir du panneau de contrôle.
import { Cell, FireState } from "../models/cell";
import { Vegetation } from "../types";
import { DEMO } from "./demo";

// "#1e6b34" -> [0.12, 0.42, 0.20] (valeurs sRGB entre 0 et 1, attendues par le rendu 3D)
export const hexVersRgb = (hex: string): number[] => {
  const h = hex.replace("#", "");
  const plein = h.length === 3 ? h.split("").map(c => c + c).join("") : h;
  return [0, 2, 4].map(i => parseInt(plein.slice(i, i + 2), 16) / 255);
};

const melange = (a: number[], b: number[], t: number) => a.map((v, i) => v * (1 - t) + b[i] * t);

const SEC = hexVersRgb("#b08a4a"); // teinte de végétation desséchée

const couleurVegetation = (cell: Cell) => {
  const c = DEMO.couleurs;
  const base = cell.vegetation === Vegetation.Forest ? hexVersRgb(c.pinede)
    : cell.vegetation === Vegetation.Shrub ? hexVersRgb(c.lande)
      : hexVersRgb(c.cultures);
  // Plus la sécheresse est forte, plus la végétation tire vers le brun.
  return melange(base, SEC, cell.droughtLevel * 0.12);
};

export const couleurCelluleGeloux = (cell: Cell, baseOnly: boolean): number[] => {
  const c = DEMO.couleurs;
  if (!baseOnly && cell.fireState === FireState.Burning) {
    // Le front de flamme scintille entre rouge vif et jaune braise.
    const t = (Math.sin(performance.now() / 90 + cell.x * 1.7 + cell.y * 2.3) + 1) / 2;
    return melange(hexVersRgb(c.feu), hexVersRgb(c.braise), t * 0.7);
  }
  if (!baseOnly && cell.fireState === FireState.Burnt) {
    return cell.isFireSurvivor ? melange(couleurVegetation(cell), hexVersRgb(c.brule), 0.6) : hexVersRgb(c.brule);
  }
  if (cell.isRiver) return hexVersRgb(c.eau);
  if (cell.isPareFeu) return hexVersRgb(c.pareFeu);
  if (cell.isUnburntIsland) return hexVersRgb(c.batiEtEau);
  return couleurVegetation(cell);
};
