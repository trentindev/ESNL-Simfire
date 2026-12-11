// Pilotage de la démo Geloux : raccourcis clavier, démarrage automatique et mode boucle.
import { useEffect, useRef } from "react";
import { reaction } from "mobx";
import { useStores } from "../../use-stores";
import { DEMO } from "../../geloux/demo";
import { getEffets } from "../../geloux/effets";

export const TOUCHES: Record<string, string> = {
  F: "Départ de feu",
  O: "Orage sec",
  P: "Pare-feux",
  T: "Tempête",
  C: "Canicule",
  Espace: "Pause / reprise",
  R: "(Re)Lancer l'incendie",
  B: "Mode boucle",
  L: "Tracer un coupe-feu à la souris",
  A: "Allumer un feu à la souris",
  I: "Afficher ou masquer la mini-interface",
  H: "Barre d'outils d'origine",
};

export const useGelouxPilotage = () => {
  const { simulation } = useStores();
  const effets = getEffets();
  // Inactif hors de la démo Geloux (préréglages d'origine, tests automatiques).
  const actif = !!effets && simulation.config.modeGeloux;
  const debutCycle = useRef(performance.now());
  const etapesFaites = useRef(new Set<number>());

  // Démarrage automatique dès que la carte est chargée.
  useEffect(() => !actif ? undefined : reaction(
    () => simulation.dataReady,
    pret => {
      if (pret && DEMO.demarrageAutomatique && !effets.boucleActive && !simulation.simulationStarted) {
        window.setTimeout(() => effets.lancer(), 800);
      }
    },
    { fireImmediately: true }
  ), [simulation, effets, actif]);

  // Raccourcis clavier.
  useEffect(() => {
    if (!actif) return;
    const actions: Record<string, () => void> = {
      f: effets.departDeFeu, o: effets.orageSec, p: effets.pareFeux, t: effets.tempete, c: effets.canicule,
      " ": effets.pauseOuReprise, r: effets.relancer, b: effets.basculerBoucle, h: effets.basculerBarreOutils,
      l: effets.basculerModeCoupeFeu, a: effets.basculerModeAllumer, i: effets.basculerPanneau,
    };
    const surTouche = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const fn = actions[e.key.toLowerCase()];
      if (fn) {
        e.preventDefault();
        fn();
        if (e.key.toLowerCase() === "b" || e.key.toLowerCase() === "r") {
          debutCycle.current = performance.now();
          etapesFaites.current.clear();
        }
      }
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [effets, actif]);

  // Mode boucle : rejoue le scénario de demo.ts en continu.
  useEffect(() => {
    if (!actif) return;
    const id = window.setInterval(() => {
      if (!effets.boucleActive || !simulation.dataReady) return;
      const t = (performance.now() - debutCycle.current) / 1000;
      DEMO.boucle.scenario.forEach((etape, i) => {
        if (t < etape.t || etapesFaites.current.has(i)) return;
        etapesFaites.current.add(i);
        if (etape.action === "recommencer") {
          effets.recommencer();
          debutCycle.current = performance.now();
          etapesFaites.current.clear();
          return;
        }
        const fn = (effets as unknown as Record<string, () => void>)[etape.action];
        if (typeof fn === "function") fn.call(effets);
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [simulation, effets, actif]);
};
