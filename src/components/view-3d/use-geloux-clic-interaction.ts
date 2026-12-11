// Démo Geloux : clic sur la carte pour tracer un coupe-feu (touche L) ou allumer un feu (touche A).
import { Event } from "three";
import { ftToViewUnit } from "./helpers";
import { useStores } from "../../use-stores";
import { getEffets } from "../../geloux/effets";

export const useGelouxClicInteraction = () => {
  const { simulation } = useStores();
  const effets = getEffets();
  return {
    active: !!effets && simulation.config.modeGeloux && effets.modeSouris !== null,
    onPointerDown: (e: Event) => {
      const r = ftToViewUnit(simulation);
      effets.clicCarte(e.point.x / r, e.point.y / r);
    }
  };
};
