// Branche les fichiers du dossier en-direct/ (reglages.ts, meteo-api.json) sur la démo.
// Grâce au remplacement de modules à chaud de webpack, enregistrer l'un de ces deux fichiers
// met à jour la simulation SANS recharger la page. Ces deux fichiers ne doivent être importés
// nulle part ailleurs : sinon webpack rechargerait la page entière.
import { EffetsStore } from "../effets";
import { IMeteoApi, ReglagesEnDirect } from "./appliquer-reglages";
import type { REGLAGES as TypeReglages } from "./reglages";

// Fournis par webpack à l'exécution (format de modules CommonJS du projet).
declare const module: { hot?: { accept: (deps: string[], cb: () => void) => void } };
declare const require: (chemin: string) => any;

const lire = () => ({
  reglages: require("./reglages").REGLAGES as typeof TypeReglages,
  meteo: require("./meteo-api.json") as IMeteoApi,
});

export const initEnDirect = (effets: EffetsStore) => {
  const enDirect = new ReglagesEnDirect();
  effets.ecouteurs = {
    surRemiseAZero: () => enDirect.oublierFoyers(),
    surEffacementCoupeFeux: () => enDirect.oublierCoupeFeux(),
  };
  const { reglages, meteo } = lire();
  enDirect.appliquer(effets, reglages, meteo, false);
  if (module.hot) {
    module.hot.accept(["./reglages", "./meteo-api.json"], () => {
      const maj = lire();
      enDirect.appliquer(effets, maj.reglages, maj.meteo, true);
    });
  }
};
