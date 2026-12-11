// Effets spectaculaires de la démo Geloux, déclenchés au clavier ou par le mode boucle.
import { action, makeObservable, observable } from "mobx";
import { Vector2 } from "three";
import { SimulationModel } from "../models/simulation";
import { FireState } from "../models/cell";
import { DroughtLevel, Vegetation } from "../types";
import { getGridIndexForLocation } from "../models/utils/grid-utils";
import { DEMO } from "./demo";
import { KM_EN_PIEDS, KMH_EN_MPH, WIND_SCALE_FACTOR, kmEnPieds, secheresseVersNiveau } from "./preset";
import type { REGLAGES as TypeReglages, TypeVegetation } from "./en-direct/reglages";
import type { IMeteoApi } from "./en-direct/appliquer";

const VEGETATION: Record<TypeVegetation, Vegetation> = {
  pinede: Vegetation.Forest, lande: Vegetation.Shrub, cultures: Vegetation.Grass,
};
import geo from "./donnees-geo.json";

export interface IEclair { x: number; y: number; id: number; } // position en pieds

export class EffetsStore {
  @observable public bandeau: { titre: string; texte: string; id: number } | null = null;
  @observable public flash = 0;              // incrémenté à chaque éclair : déclenche le flash blanc
  @observable public eclairs: IEclair[] = [];
  @observable public pistesOuvertes: number[][][] = []; // pistes DFCI déjà transformées en pare-feux
  @observable public boucleActive = DEMO.boucle.activeAuDemarrage;
  @observable public barreOutils = false;
  @observable public tempeteEnCours = false;
  @observable public caniculeEnCours = false;
  @observable public modeSouris: "coupeFeu" | "allumer" | null = null;
  @observable public pointCoupeFeu: [number, number] | null = null;

  // Valeurs de référence, venant des réglages en direct (le vent vient de l'« API météo »).
  private ventDeBase = { speed: 0, direction: 270 };
  private secheresseDeBase: DroughtLevel = DroughtLevel.MediumDrought;
  private coupeFeuxCode: number[][][] = [];      // tracés du fichier reglages.ts (en pieds)
  private coupeFeuxSouris: number[][][] = [];    // tracés à la souris (en pieds)
  private foyersAllumes = new Set<string>();

  private simulation: SimulationModel;
  private minuteurs: number[] = [];
  private compteur = 0;

  constructor(simulation: SimulationModel) {
    makeObservable(this);
    this.simulation = simulation;
  }

  // ------------------------------------------------------------------ outils
  private plusTard(fn: () => void, ms: number) {
    this.minuteurs.push(window.setTimeout(fn, ms));
  }

  @action.bound public afficherBandeau(titre: string, texte: string, dureeS = 6) {
    const id = ++this.compteur;
    this.bandeau = { titre, texte, id };
    this.plusTard(action(() => { if (this.bandeau?.id === id) this.bandeau = null; }), dureeS * 1000);
  }

  // Allume une cellule (coordonnées en pieds), que la simulation tourne déjà ou non.
  @action.bound public allumer(x: number, y: number) {
    const sim = this.simulation;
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
  }

  @action.bound public lancer() {
    const sim = this.simulation;
    if (!sim.dataReady || sim.sparks.length === 0) return;
    if (!sim.simulationRunning) sim.start();
  }

  // Tire au hasard une cellule de pinède non brûlée (pour placer les éclairs).
  private cellulePinedeAuHasard(): [number, number] | null {
    const sim = this.simulation;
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
  }

  // ------------------------------------------------------------------ effets
  @action.bound public departDeFeu() {
    DEMO.departsDeFeu.forEach(p => this.allumer(...kmEnPieds(p)));
    this.lancer();
    this.afficherBandeau("Départ de feu", "En pleine pinède");
  }

  @action.bound public orageSec() {
    const n = DEMO.effets.orageSec.nombreEclairs;
    this.afficherBandeau("Orage sec", `${n} impacts de foudre`, 8);
    for (let i = 0; i < n; i++) {
      this.plusTard(action(() => {
        const p = this.cellulePinedeAuHasard();
        if (!p) return;
        const id = ++this.compteur;
        this.eclairs.push({ x: p[0], y: p[1], id });
        this.flash++;
        this.allumer(p[0], p[1]);
        this.lancer();
        this.plusTard(action(() => { this.eclairs = this.eclairs.filter(e => e.id !== id); }), 450);
      }), 300 + i * 650 + Math.random() * 300);
    }
  }

  // Ouvre des pare-feux le long des pistes DFCI réelles proches du foyer principal.
  @action.bound public pareFeux() {
    const sim = this.simulation;
    const { rayonKm, dureeOuvertureS } = DEMO.effets.pareFeux;
    const centre = this.centreDuFeu() ?? kmEnPieds(DEMO.departsDeFeu[0]);
    const rayon = rayonKm * KM_EN_PIEDS;
    const distance = (p: number[]) => Math.hypot(p[0] - centre[0], p[1] - centre[1]);
    const pistes = geo.pistes
      .filter(l => l.some(p => distance(p) < rayon))
      .sort((a, b) => Math.min(...a.map(distance)) - Math.min(...b.map(distance)));
    this.afficherBandeau("Pare-feux", `${pistes.length} pistes DFCI ouvertes`, 8);
    const pas = (dureeOuvertureS * 1000) / Math.max(pistes.length, 1);
    pistes.forEach((piste, i) => {
      this.plusTard(action(() => {
        this.pistesOuvertes.push(piste);
        this.tracerPareFeu(piste);
        sim.updateCellsStateFlag();
      }), i * pas);
    });
  }

  // Rend non combustible une bande de 3 cellules (150 m) le long d'une piste.
  private tracerPareFeu(piste: number[][]) {
    const sim = this.simulation;
    const cs = sim.config.cellSize;
    for (let k = 0; k < piste.length - 1; k++) {
      const [x0, y0] = piste[k], [x1, y1] = piste[k + 1];
      const pasN = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (cs / 2));
      for (let s = 0; s <= pasN; s++) {
        const gx = Math.floor((x0 + (x1 - x0) * s / pasN) / cs);
        const gy = Math.floor((y0 + (y1 - y0) * s / pasN) / cs);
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
  }

  @action.bound public tempete() {
    if (this.tempeteEnCours) return;
    const { ventKmh, dureeS } = DEMO.effets.tempete;
    this.tempeteEnCours = true;
    this.regler(ventKmh * KMH_EN_MPH * WIND_SCALE_FACTOR, this.ventDeBase.direction);
    this.afficherBandeau("Tempête", `Vent à ${ventKmh} km/h`, 7);
    this.plusTard(action(() => {
      this.tempeteEnCours = false;
      this.regler(this.ventDeBase.speed, this.ventDeBase.direction);
    }), dureeS * 1000);
  }

  @action.bound public canicule() {
    const sim = this.simulation;
    if (this.caniculeEnCours) return;
    this.caniculeEnCours = true;
    sim.zones.forEach(z => { z.droughtLevel = DroughtLevel.SevereDrought; });
    sim.updateCellsStateFlag();
    this.afficherBandeau("Canicule", "Sécheresse sévère", 7);
    this.plusTard(action(() => {
      this.caniculeEnCours = false;
      sim.zones.forEach(z => { z.droughtLevel = this.secheresseDeBase; });
      sim.updateCellsStateFlag();
    }), DEMO.effets.canicule.dureeS * 1000);
  }

  @action.bound public recommencer() {
    const sim = this.simulation;
    this.minuteurs.forEach(t => window.clearTimeout(t));
    this.minuteurs = [];
    this.eclairs = [];
    this.pistesOuvertes = [];
    this.bandeau = null;
    this.tempeteEnCours = false;
    this.caniculeEnCours = false;
    this.modeSouris = null;
    this.pointCoupeFeu = null;
    this.coupeFeuxSouris = [];
    this.foyersAllumes.clear();
    sim.restart();
    sim.zones.forEach(z => { z.droughtLevel = this.secheresseDeBase; });
    sim.sparks.length = 0;
    this.regler(this.ventDeBase.speed, this.ventDeBase.direction);
    // Les coupe-feux écrits dans le code sont reconstruits après la remise à zéro.
    this.coupeFeuxCode.forEach(l => this.tracerPareFeu(l));
    sim.updateCellsStateFlag();
  }

  @action.bound public pauseOuReprise() {
    const sim = this.simulation;
    if (sim.simulationRunning) sim.stop(); else this.lancer();
  }

  @action.bound public basculerBarreOutils() { this.barreOutils = !this.barreOutils; }

  @action.bound public basculerBoucle() {
    this.boucleActive = !this.boucleActive;
    this.afficherBandeau("Mode boucle", this.boucleActive ? "Activé" : "Désactivé", 3);
  }

  // ------------------------------------------------------------------ réglages en direct
  @action.bound public appliquerEnDirect(r: typeof TypeReglages, meteo: IMeteoApi, enCours: boolean) {
    const sim = this.simulation;
    const changements: string[] = [];

    // Vent, lu dans la réponse de l'API météo (km/h et degrés d'où vient le vent).
    const vent = {
      speed: meteo.current.wind_speed_10m * KMH_EN_MPH * WIND_SCALE_FACTOR,
      direction: ((meteo.current.wind_direction_10m % 360) + 360) % 360,
    };
    if (vent.speed !== this.ventDeBase.speed || vent.direction !== this.ventDeBase.direction) changements.push("vent");
    this.ventDeBase = vent;
    if (!this.tempeteEnCours) this.regler(vent.speed, vent.direction);

    // Vitesse d'écoulement du temps.
    if (sim.multiplicateurVitesse !== r.vitesseSimulation) changements.push("vitesse");
    sim.multiplicateurVitesse = r.vitesseSimulation;

    // Végétation de chaque zone (0 pinède, 1 landes, 2 cultures sur la carte réelle).
    const voulues = [r.vegetation.zonePinede, r.vegetation.zoneLande, r.vegetation.zoneCultures].map(v => VEGETATION[v]);
    sim.zones.forEach((z, i) => {
      if (voulues[i] !== undefined && z.vegetation !== voulues[i]) { z.vegetation = voulues[i]; changements.push("végétation"); }
    });

    // Sécheresse.
    const niveau = secheresseVersNiveau[r.secheresse];
    if (niveau !== undefined && niveau !== this.secheresseDeBase) changements.push("sécheresse");
    if (niveau !== undefined) this.secheresseDeBase = niveau;
    if (!this.caniculeEnCours) sim.zones.forEach(z => { z.droughtLevel = this.secheresseDeBase; });

    // Coupe-feux du code : on efface les anciens tracés, puis on trace les nouveaux.
    const nouveaux = r.coupeFeux.map(c => [kmEnPieds({ x: c.de[0], y: c.de[1] }), kmEnPieds({ x: c.a[0], y: c.a[1] })]);
    if (JSON.stringify(nouveaux) !== JSON.stringify(this.coupeFeuxCode)) changements.push("coupe-feux");
    this.coupeFeuxCode = nouveaux;
    if (sim.dataReady) this.reconstruirePareFeux();

    // Nouveaux foyers : chacun n'est allumé qu'une fois.
    r.nouveauxFoyers.forEach(f => {
      const cle = `${f.x};${f.y}`;
      if (this.foyersAllumes.has(cle) || !sim.dataReady) return;
      this.foyersAllumes.add(cle);
      this.allumer(...kmEnPieds(f));
      this.lancer();
      changements.push("foyer");
    });

    sim.updateCellsStateFlag();
    if (enCours) {
      const liste = Array.from(new Set(changements));
      this.afficherBandeau("Code modifié", liste.length ? `${liste.join(", ")} : appliqué sans rechargement` : "Appliqué sans rechargement", 6);
    }
  }

  // Recalcule toutes les bandes de pare-feu : pistes DFCI (touche P), code, souris.
  private reconstruirePareFeux() {
    const sim = this.simulation;
    sim.cells.forEach(c => { c.isPareFeu = false; });
    [...this.pistesOuvertes, ...this.coupeFeuxCode, ...this.coupeFeuxSouris].forEach(l => this.tracerPareFeu(l));
  }

  // ------------------------------------------------------------------ souris
  @action.bound public basculerModeCoupeFeu() {
    this.modeSouris = this.modeSouris === "coupeFeu" ? null : "coupeFeu";
    this.pointCoupeFeu = null;
    if (this.modeSouris) this.afficherBandeau("Coupe-feu", "Cliquer le départ puis l'arrivée", 5);
  }

  @action.bound public basculerModeAllumer() {
    this.modeSouris = this.modeSouris === "allumer" ? null : "allumer";
    if (this.modeSouris) this.afficherBandeau("Allumer", "Cliquer sur la carte", 4);
  }

  @action.bound public clicCarte(x: number, y: number) {
    const sim = this.simulation;
    if (this.modeSouris === "allumer") {
      this.allumer(x, y);
      this.lancer();
      return;
    }
    if (this.modeSouris === "coupeFeu") {
      if (!this.pointCoupeFeu) {
        this.pointCoupeFeu = [x, y];
        return;
      }
      const trace = [this.pointCoupeFeu, [x, y]];
      this.coupeFeuxSouris.push(trace);
      this.tracerPareFeu(trace);
      this.pointCoupeFeu = null;
      sim.updateCellsStateFlag();
    }
  }

  // ------------------------------------------------------------------ mesures
  private regler(speed: number, direction: number) {
    const sim = this.simulation;
    sim.setWindSpeed(speed);
    sim.setWindDirection(direction);
    if (sim.engine) {
      sim.engine.wind.speed = speed;
      sim.engine.wind.direction = direction;
    }
  }

  public centreDuFeu(): [number, number] | null {
    const sim = this.simulation;
    let sx = 0, sy = 0, n = 0;
    sim.cells.forEach(c => {
      if (c.fireState === FireState.Burning) { sx += c.x; sy += c.y; n++; }
    });
    if (n === 0) return null;
    const cs = sim.config.cellSize;
    return [(sx / n + 0.5) * cs, (sy / n + 0.5) * cs];
  }
}

// Instance unique, partagée entre l'interface et la scène 3D.
let instance: EffetsStore | null = null;
export const initEffets = (simulation: SimulationModel) => { instance = new EffetsStore(simulation); return instance; };
export const getEffets = () => instance as EffetsStore;
