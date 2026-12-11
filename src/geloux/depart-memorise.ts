// Départ de feu choisi à la souris, mémorisé dans le stockage du navigateur (localStorage).
// Positions en kilomètres depuis le coin sud-ouest de la carte.
export interface IPointKm { x: number; y: number; }

const CLE_DEPART = "geloux.depart";

export const lireDepart = (): IPointKm | null => {
  try {
    const d = JSON.parse(window.localStorage.getItem(CLE_DEPART) ?? "null");
    return d && typeof d.x === "number" && typeof d.y === "number" ? d : null;
  } catch { return null; }
};

export const ecrireDepart = (d: IPointKm | null) => {
  try {
    if (d) window.localStorage.setItem(CLE_DEPART, JSON.stringify(d)); else window.localStorage.removeItem(CLE_DEPART);
  } catch { /* stockage indisponible : le départ ne sera simplement pas mémorisé */ }
};
