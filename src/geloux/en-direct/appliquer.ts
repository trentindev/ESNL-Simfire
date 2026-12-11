// Applique à chaud les réglages en direct (reglages.ts) et la météo (meteo-api.json).
// Grâce au remplacement de modules à chaud de webpack, enregistrer l'un de ces deux fichiers
// met à jour la simulation SANS recharger la page.
import { EffetsStore } from "../effets";
import type { REGLAGES as TypeReglages } from "./reglages";

// Fournis par webpack à l'exécution (format de modules CommonJS du projet).
declare const module: { hot?: { accept: (deps: string[], cb: () => void) => void } };
declare const require: (chemin: string) => any;

export interface IMeteoApi {
  current: { time: string; wind_speed_10m: number; wind_direction_10m: number };
}

const lire = () => ({
  reglages: require("./reglages").REGLAGES as typeof TypeReglages,
  meteo: require("./meteo-api.json") as IMeteoApi,
});

export const initEnDirect = (effets: EffetsStore) => {
  const { reglages, meteo } = lire();
  effets.appliquerEnDirect(reglages, meteo, false);
  if (module.hot) {
    module.hot.accept(["./reglages", "./meteo-api.json"], () => {
      const maj = lire();
      effets.appliquerEnDirect(maj.reglages, maj.meteo, true);
    });
  }
};
