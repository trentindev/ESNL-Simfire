// Effets spectaculaires de la démo Geloux, déclenchés au clavier ou par le mode boucle.
import { action, makeObservable, observable } from "mobx";
import { Vector2 } from "three";
import { SimulationModel } from "../models/simulation";
import { FireState } from "../models/cell";
import { DroughtLevel, Vegetation } from "../types";
import { getGridIndexForLocation } from "../models/utils/grid-utils";
import { DEMO } from "./demo";
import { KM_EN_PIEDS, KMH_EN_MPH, WIND_SCALE_FACTOR, kmEnPieds, secheresseVersNiveau } from "./preset";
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
    const sim = this.simulation;
    if (this.tempeteEnCours) return;
    const { ventKmh, dureeS } = DEMO.effets.tempete;
    const avant = { speed: sim.wind.speed, direction: sim.wind.direction };
    this.tempeteEnCours = true;
    this.regler(ventKmh * KMH_EN_MPH * WIND_SCALE_FACTOR, avant.direction);
    this.afficherBandeau("Tempête", `Vent à ${ventKmh} km/h`, 7);
    this.plusTard(action(() => {
      this.regler(avant.speed, avant.direction);
      this.tempeteEnCours = false;
    }), dureeS * 1000);
  }

  @action.bound public canicule() {
    const sim = this.simulation;
    if (this.caniculeEnCours) return;
    this.caniculeEnCours = true;
    const avant = sim.zones.map(z => z.droughtLevel);
    sim.zones.forEach(z => { z.droughtLevel = DroughtLevel.SevereDrought; });
    sim.updateCellsStateFlag();
    this.afficherBandeau("Canicule", "Sécheresse sévère", 7);
    this.plusTard(action(() => {
      sim.zones.forEach((z, i) => { z.droughtLevel = avant[i]; });
      sim.updateCellsStateFlag();
      this.caniculeEnCours = false;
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
    sim.restart();
    const niveau = secheresseVersNiveau[DEMO.meteo.secheresse];
    sim.zones.forEach(z => { z.droughtLevel = niveau; });
    sim.sparks.length = 0;
    this.regler(DEMO.meteo.ventKmh * KMH_EN_MPH * WIND_SCALE_FACTOR, DEMO.meteo.ventVenantDe);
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
