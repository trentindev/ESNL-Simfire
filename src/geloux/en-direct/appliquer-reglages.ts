// Traduit les fichiers du dossier en-direct/ en actions sur la démo.
// Règle : seules les valeurs réellement modifiées dans le code sont appliquées, pour qu'un
// réglage fait depuis la mini-interface reste en place tant que le code de ce réglage ne change pas.
import { Vegetation } from "../../types";
import { kmEnPieds, secheresseVersNiveau } from "../preset";
import type { EffetsStore } from "../effets";
import type { REGLAGES as TypeReglages, TypeVegetation } from "./reglages";

export interface IMeteoApi {
  current: { time: string; wind_speed_10m: number; wind_direction_10m: number };
}

const VEGETATION: Record<TypeVegetation, Vegetation> = {
  pinede: Vegetation.Forest, lande: Vegetation.Shrub, cultures: Vegetation.Grass,
};

export class ReglagesEnDirect {
  private derniers: Record<string, string> = {};   // dernière valeur appliquée, par réglage
  private foyersAllumes = new Set<string>();         // chaque nouveau foyer n'est allumé qu'une fois

  // À appeler quand la démo est remise à zéro : les foyers du code pourront être rallumés.
  public oublierFoyers() { this.foyersAllumes.clear(); }

  // À appeler quand les coupe-feux sont effacés depuis l'interface.
  public oublierCoupeFeux() { delete this.derniers.coupeFeux; }

  public appliquer(effets: EffetsStore, r: typeof TypeReglages, meteo: IMeteoApi, enCours: boolean) {
    const sim = effets.simulation;
    const changements: string[] = [];
    const modifie = (cle: string, valeur: unknown) => {
      const texte = JSON.stringify(valeur);
      if (this.derniers[cle] === texte) return false;
      this.derniers[cle] = texte;
      return true;
    };

    // Vent, lu dans la réponse de l'API météo (km/h et degrés d'où vient le vent).
    if (modifie("vent", [meteo.current.wind_speed_10m, meteo.current.wind_direction_10m])) {
      effets.reglerVent(meteo.current.wind_speed_10m, meteo.current.wind_direction_10m);
      changements.push("vent");
    }

    // Vitesse d'écoulement du temps.
    if (modifie("vitesse", r.vitesseSimulation)) {
      sim.multiplicateurVitesse = r.vitesseSimulation;
      changements.push("vitesse");
    }

    // Végétation de chaque zone (0 pinède, 1 landes, 2 cultures sur la carte réelle).
    if (modifie("vegetation", r.vegetation)) {
      const voulues = [r.vegetation.zonePinede, r.vegetation.zoneLande, r.vegetation.zoneCultures].map(v => VEGETATION[v]);
      sim.zones.forEach((z, i) => { if (voulues[i] !== undefined) z.vegetation = voulues[i]; });
      changements.push("végétation");
    }

    // Sécheresse.
    const niveau = secheresseVersNiveau[r.secheresse];
    if (modifie("secheresse", r.secheresse) && niveau !== undefined) {
      effets.reglerSecheresse(niveau);
      changements.push("sécheresse");
    }

    // Coupe-feux du code (km → pieds).
    if (modifie("coupeFeux", r.coupeFeux)) {
      effets.definirCoupeFeuxCode(r.coupeFeux.map(c => [kmEnPieds({ x: c.de[0], y: c.de[1] }), kmEnPieds({ x: c.a[0], y: c.a[1] })]));
      changements.push("coupe-feux");
    }

    // Nouveaux foyers.
    r.nouveauxFoyers.forEach(f => {
      const cle = `${f.x};${f.y}`;
      if (this.foyersAllumes.has(cle) || !sim.dataReady) return;
      this.foyersAllumes.add(cle);
      effets.allumer(...kmEnPieds(f));
      effets.lancer();
      changements.push("foyer");
    });

    sim.updateCellsStateFlag();
    if (enCours) {
      const liste = Array.from(new Set(changements));
      effets.afficherBandeau("Code modifié", liste.length ? `${liste.join(", ")} : appliqué sans rechargement` : "Appliqué sans rechargement", 6);
    }
  }
}
