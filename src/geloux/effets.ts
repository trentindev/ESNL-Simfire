// État de la démo Geloux et effets spectaculaires (clavier, mini-interface, mode boucle, souris).
// Les opérations sur la grille sont dans outils-carte.ts, la lecture des fichiers du dossier
// en-direct/ dans en-direct/appliquer-reglages.ts, le départ mémorisé dans depart-memorise.ts.
import { action, makeObservable, observable, when } from "mobx";
import { Vector2 } from "three";
import { SimulationModel } from "../models/simulation";
import { DroughtLevel } from "../types";
import { DEMO } from "./demo";
import { KM_EN_PIEDS, KMH_EN_MPH, WIND_SCALE_FACTOR, kmEnPieds } from "./preset";
import { IPointKm, ecrireDepart, lireDepart } from "./depart-memorise";
import {
  Ligne, allumerCellule, cellulePinedeAuHasard, centreDuFeu, effacerPareFeux, longueurM, reglerVentModele, tracerPareFeu
} from "./outils-carte";
import geo from "./donnees-geo.json";

export interface IEclair { x: number; y: number; id: number; } // position en pieds
export type ModeSouris = "coupeFeu" | "allumer" | "depart" | null;

export class EffetsStore {
  // Affichage
  @observable public bandeau: { titre: string; texte: string; id: number } | null = null;
  @observable public flash = 0;              // incrémenté à chaque éclair : déclenche le flash blanc
  @observable public eclairs: IEclair[] = [];
  @observable public barreOutils = false;
  @observable public panneauVisible = true;  // mini-interface (touche I)
  @observable public afficherVent = DEMO.carte.vent;
  @observable public afficherNoms = true;
  @observable public analyseOuverte = false; // fenêtre « Analyse IA » (prototype)

  // Effets en cours
  @observable public boucleActive = DEMO.boucle.activeAuDemarrage;
  @observable public tempeteEnCours = false;
  @observable public caniculeEnCours = false;

  // Souris
  @observable public modeSouris: ModeSouris = null;
  @observable public pointCoupeFeu: [number, number] | null = null;
  @observable public departChoisi: IPointKm | null = lireDepart(); // null = départ de demo.ts

  // Valeurs de référence (code ou mini-interface : la dernière action l'emporte).
  // Le vent est en unités internes du modèle.
  @observable public ventDeBase = { speed: 0, direction: 270 };
  @observable public secheresseDeBase: DroughtLevel = DroughtLevel.MediumDrought;

  // Pare-feux, en pieds : pistes DFCI ouvertes (touche P), tracés du code, tracés à la souris.
  @observable public pistesOuvertes: Ligne[] = [];
  @observable private coupeFeuxCode: Ligne[] = [];
  @observable private coupeFeuxSouris: Ligne[] = [];

  // Prévenus par les réglages en direct (en-direct/appliquer.ts).
  public ecouteurs: { surRemiseAZero?: () => void; surEffacementCoupeFeux?: () => void } = {};

  public readonly simulation: SimulationModel;
  private minuteurs: number[] = [];
  private compteur = 0;

  constructor(simulation: SimulationModel) {
    makeObservable(this);
    this.simulation = simulation;
    // Dès que la carte est chargée : départ mémorisé et coupe-feux du code.
    when(() => simulation.dataReady, () => {
      if (this.departChoisi) {
        simulation.sparks.length = 0;
        simulation.sparks.push(new Vector2(...kmEnPieds(this.departChoisi)));
      }
      this.reconstruirePareFeux();
      simulation.updateCellsStateFlag();
    });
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

  @action.bound public allumer(x: number, y: number) { allumerCellule(this.simulation, x, y); }

  @action.bound public lancer() {
    const sim = this.simulation;
    if (!sim.dataReady || sim.sparks.length === 0) return;
    if (!sim.simulationRunning) sim.start();
  }

  private regler(speed: number, direction: number) { reglerVentModele(this.simulation, speed, direction); }

  private reconstruirePareFeux() {
    effacerPareFeux(this.simulation);
    [...this.pistesOuvertes, ...this.coupeFeuxCode, ...this.coupeFeuxSouris].forEach(l => tracerPareFeu(this.simulation, l));
  }

  // ------------------------------------------------------------------ incendie
  // Départs utilisés par la relance et la touche F : le départ choisi, sinon ceux de demo.ts.
  public get departsActifs() {
    return this.departChoisi ? [this.departChoisi] : DEMO.departsDeFeu;
  }

  @action.bound public departDeFeu() {
    this.departsActifs.forEach(p => this.allumer(...kmEnPieds(p)));
    this.lancer();
    this.afficherBandeau("Départ de feu", this.departChoisi ? "Départ choisi sur la carte" : "En pleine pinède");
  }

  // Remet la carte à zéro (coupe-feux conservés) et rallume le départ : bouton et touche R.
  @action.bound public relancer() {
    this.recommencer();
    this.departDeFeu();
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
    this.ecouteurs.surRemiseAZero?.();
    sim.restart();
    sim.zones.forEach(z => { z.droughtLevel = this.secheresseDeBase; });
    sim.sparks.length = 0;
    this.regler(this.ventDeBase.speed, this.ventDeBase.direction);
    // Les coupe-feux du code et de la souris sont conservés : on compare le même feu avec et sans.
    this.reconstruirePareFeux();
    sim.updateCellsStateFlag();
  }

  @action.bound public pauseOuReprise() {
    const sim = this.simulation;
    if (sim.simulationRunning) sim.stop(); else this.lancer();
  }

  // ------------------------------------------------------------------ effets spectaculaires
  @action.bound public orageSec() {
    const n = DEMO.effets.orageSec.nombreEclairs;
    this.afficherBandeau("Orage sec", `${n} impacts de foudre`, 8);
    for (let i = 0; i < n; i++) {
      this.plusTard(action(() => {
        const p = cellulePinedeAuHasard(this.simulation);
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
    const centre = centreDuFeu(sim) ?? kmEnPieds(this.departsActifs[0]);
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
        tracerPareFeu(sim, piste);
        sim.updateCellsStateFlag();
      }), i * pas);
    });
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

  @action.bound public basculerBoucle() {
    this.boucleActive = !this.boucleActive;
    this.afficherBandeau("Mode boucle", this.boucleActive ? "Activé" : "Désactivé", 3);
  }

  // ------------------------------------------------------------------ réglages (code et mini-interface)
  // Vent de référence en km/h et en degrés (direction d'où vient le vent, 0 = nord).
  @action.bound public reglerVent(kmh: number, degres: number) {
    this.ventDeBase = {
      speed: Math.max(0, kmh) * KMH_EN_MPH * WIND_SCALE_FACTOR,
      direction: ((Math.round(degres) % 360) + 360) % 360,
    };
    if (!this.tempeteEnCours) this.regler(this.ventDeBase.speed, this.ventDeBase.direction);
  }

  public get ventDeBaseKmh() {
    return this.ventDeBase.speed / WIND_SCALE_FACTOR / KMH_EN_MPH;
  }

  @action.bound public reglerSecheresse(niveau: DroughtLevel) {
    const sim = this.simulation;
    this.secheresseDeBase = niveau;
    if (!this.caniculeEnCours) sim.zones.forEach(z => { z.droughtLevel = niveau; });
    sim.updateCellsStateFlag();
  }

  @action.bound public definirCoupeFeuxCode(lignes: Ligne[]) {
    this.coupeFeuxCode = lignes;
    if (this.simulation.dataReady) this.reconstruirePareFeux();
  }

  // Longueur totale des coupe-feux tracés (code et souris), en mètres.
  public get longueurCoupeFeuxM() {
    return longueurM([...this.coupeFeuxCode, ...this.coupeFeuxSouris]);
  }

  // Efface tous les coupe-feux : souris, code (jusqu'au prochain enregistrement) et pistes ouvertes.
  @action.bound public effacerCoupeFeux() {
    this.coupeFeuxSouris = [];
    this.coupeFeuxCode = [];
    this.pistesOuvertes = [];
    this.pointCoupeFeu = null;
    this.ecouteurs.surEffacementCoupeFeux?.();
    effacerPareFeux(this.simulation);
    this.simulation.updateCellsStateFlag();
  }

  @action.bound public departOrigine() {
    this.departChoisi = null;
    ecrireDepart(null);
    this.afficherBandeau("Départ d'origine", "Rétabli pour la prochaine relance", 4);
  }

  @action.bound public basculerBarreOutils() { this.barreOutils = !this.barreOutils; }
  @action.bound public basculerAnalyse() { this.analyseOuverte = !this.analyseOuverte; }
  @action.bound public fermerAnalyse() { this.analyseOuverte = false; }
  @action.bound public basculerPanneau() { this.panneauVisible = !this.panneauVisible; }
  @action.bound public basculerAfficherVent() { this.afficherVent = !this.afficherVent; }
  @action.bound public basculerAfficherNoms() { this.afficherNoms = !this.afficherNoms; }

  // ------------------------------------------------------------------ souris
  private basculerMode(mode: ModeSouris, titre: string, texte: string) {
    this.modeSouris = this.modeSouris === mode ? null : mode;
    this.pointCoupeFeu = null;
    if (this.modeSouris) this.afficherBandeau(titre, texte, 5);
  }

  @action.bound public basculerModeCoupeFeu() { this.basculerMode("coupeFeu", "Coupe-feu", "Cliquer le départ puis l'arrivée"); }
  @action.bound public basculerModeAllumer() { this.basculerMode("allumer", "Allumer", "Cliquer sur la carte"); }
  @action.bound public basculerModeDepart() { this.basculerMode("depart", "Départ du feu", "Cliquer sur la carte"); }

  // Clic sur la carte (coordonnées en pieds), selon le mode choisi.
  @action.bound public clicCarte(x: number, y: number) {
    if (this.modeSouris === "depart") {
      this.departChoisi = { x: Math.round(x / KM_EN_PIEDS * 100) / 100, y: Math.round(y / KM_EN_PIEDS * 100) / 100 };
      ecrireDepart(this.departChoisi);
      this.modeSouris = null;
      this.afficherBandeau("Nouveau départ", "Enregistré : cliquer sur (Re)Lancer", 5);
    } else if (this.modeSouris === "allumer") {
      this.allumer(x, y);
      this.lancer();
    } else if (this.modeSouris === "coupeFeu") {
      if (!this.pointCoupeFeu) {
        this.pointCoupeFeu = [x, y];
        return;
      }
      const trace = [this.pointCoupeFeu, [x, y]];
      this.coupeFeuxSouris.push(trace);
      tracerPareFeu(this.simulation, trace);
      this.pointCoupeFeu = null;
      this.simulation.updateCellsStateFlag();
    }
  }
}

// Instance unique, partagée entre l'interface et la scène 3D.
let instance: EffetsStore | null = null;
export const initEffets = (simulation: SimulationModel) => { instance = new EffetsStore(simulation); return instance; };
export const getEffets = () => instance as EffetsStore;
