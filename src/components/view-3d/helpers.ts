import { SimulationModel } from "../../models/simulation";

export const DEFAULT_UP: [number, number, number] = [0, 0, 1];

export const PLANE_WIDTH = 1;

export const planeHeight = (simulation: SimulationModel) =>
  simulation.config.modelHeight * PLANE_WIDTH / simulation.config.modelWidth;

// Ratio between model unit (feet) and 3D view distance unit (unitless).
export const ftToViewUnit = (simulation: SimulationModel) => PLANE_WIDTH / simulation.config.modelWidth;

// Conversion des altitudes vers l'affichage 3D. Le relief réel des Landes est trop plat pour être visible :
// on l'exagère à l'écran seulement (verticalExaggeration), la simulation garde les altitudes réelles.
export const elevationToViewUnit = (simulation: SimulationModel) =>
  ftToViewUnit(simulation) * (simulation.config.verticalExaggeration ?? 1);

