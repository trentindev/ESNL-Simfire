// Habillage plein écran de la démo Geloux : bandeau de titre, logos, indicateurs géants,
// légende et bandeaux d'effets. Tout est dimensionné pour être lu à plusieurs mètres.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { observer } from "mobx-react";
import { useStores } from "../../use-stores";
import { FireState } from "../../models/cell";
import { DEMO } from "../../geloux/demo";
import { getEffets } from "../../geloux/effets";
import { DroughtLevel, droughtDisplayLabels } from "../../types";
import { KMH_EN_MPH, PIEDS_PAR_METRE } from "../../geloux/preset";
import geo from "../../geloux/donnees-geo.json";
import { COULEURS_SECHERESSE, PanneauPilotage, TEXTE_SECHERESSE } from "./panneau";
import { AnalyseIA } from "./analyse-ia";
import css from "./hud.scss";

const HA_PAR_TERRAIN_DE_FOOT = 0.714; // terrain de 105 m x 68 m
const HAUT_COLONNE_PX = 86;  // sous le header (71 px) avec une marge
const BAS_COLONNE_PX = 64;   // au-dessus de la barre des sources

const nombre = (n: number) => Math.round(n).toLocaleString("fr-FR");

const Logo = ({ src, nom }: { src: string; nom: string }) => {
  const [absent, setAbsent] = useState(false);
  return absent
    ? <div className={css.logoVide}>Logo {nom}</div>
    : <img className={css.logo} src={src} alt={nom} onError={() => setAbsent(true)} />;
};

export const GelouxHud = observer(function GelouxHud() {
  const { simulation: sim } = useStores();
  const effets = getEffets();
  const [flash, setFlash] = useState(false);
  // La colonne de gauche (mini-interface et légende) se réduit si l'écran n'est pas assez haut,
  // pour ne jamais passer sous le header.
  const colonne = useRef<HTMLDivElement>(null);
  const [echelle, setEchelle] = useState(1);
  useLayoutEffect(() => {
    const ajuster = () => {
      if (!colonne.current) return;
      const disponible = window.innerHeight - HAUT_COLONNE_PX - BAS_COLONNE_PX;
      setEchelle(Math.min(1, disponible / colonne.current.offsetHeight));
    };
    ajuster();
    const obs = new ResizeObserver(ajuster);
    if (colonne.current) obs.observe(colonne.current);
    window.addEventListener("resize", ajuster);
    return () => { obs.disconnect(); window.removeEventListener("resize", ajuster); };
  }, []);

  useEffect(() => {
    if (effets.flash === 0) {
      return;
    }
    setFlash(true);
    const t = window.setTimeout(() => setFlash(false), 120);
    return () => window.clearTimeout(t);
  }, [effets.flash]);

  // Surface brûlée : chaque cellule fait 50 m x 50 m.
  void sim.cellsStateFlag; // abonnement aux changements d'état des cellules
  const cellM = sim.config.cellSize / PIEDS_PAR_METRE;
  const haParCellule = cellM * cellM / 10000;
  let touchees = 0, enFeu = 0;
  sim.cells.forEach(c => {
    if (c.fireState === FireState.Burnt) {touchees++;}
    else if (c.fireState === FireState.Burning) { touchees++; enFeu++; }
  });
  const ha = touchees * haParCellule;
  const heures = Math.floor(sim.time / 60), minutes = Math.floor(sim.time % 60);
  const ventKmh = sim.wind.speed / sim.config.windScaleFactor / KMH_EN_MPH;
  const niveauSecheresse = sim.zones[0]?.droughtLevel ?? DroughtLevel.MediumDrought;
  const secheresse = droughtDisplayLabels[niveauSecheresse];
  const charte = { "--principale": DEMO.charte.couleurPrincipale, "--accent": DEMO.charte.couleurAccent } as React.CSSProperties;

  return (
    <div className={css.hud} style={charte}>
      <div className={css.bandeauTitre}>
        <Logo src="logos/esnl.png" nom="ESNL" />
        <div className={css.titres}>
          <div className={css.titre}>{DEMO.titre}</div>
          <div className={css.sousTitre}>{DEMO.sousTitre}</div>
        </div>
        <Logo src="logos/trentin-dev.png" nom="Trentin Dev" />
      </div>

      <div className={css.indicateurs}>
        <div className={css.tuile}>
          <div className={css.etiquette}>Temps écoulé</div>
          <div className={css.valeur}>{heures} h {String(minutes).padStart(2, "0")}</div>
        </div>
        <div className={`${css.tuile} ${enFeu > 0 ? css.alerte : ""}`}>
          <div className={css.etiquette}>Surface brûlée</div>
          <div className={css.valeur}>{nombre(ha)} ha</div>
          <div className={css.detail}>soit {nombre(ha / HA_PAR_TERRAIN_DE_FOOT)} terrains de football</div>
        </div>
        <div className={`${css.tuile} ${effets.tempeteEnCours ? css.alerte : ""}`}>
          <div className={css.etiquette}>Vent</div>
          <div className={css.valeur}>
            {nombre(ventKmh)} km/h
          </div>
        </div>
        <div className={`${css.tuile} ${effets.caniculeEnCours ? css.alerte : ""}`}>
          <div className={css.etiquette}>Végétation</div>
          <div className={css.valeurMoyenne}>
            <span className={css.pastilleSecheresse}
              style={{ background: COULEURS_SECHERESSE[niveauSecheresse], color: TEXTE_SECHERESSE[niveauSecheresse] }}>{secheresse}
            </span>
          </div>
        </div>
        <div className={css.tuile}>
          <div className={css.etiquette}>Nouveaux coupe-feux</div>
          <div className={css.valeurMoyenne}>{nombre(Math.round(effets.longueurCoupeFeuxM / 10) * 10)} m</div>
        </div>
      </div>

      <div ref={colonne} className={css.colonneGauche} style={{ transform: `scale(${echelle})` }}>
      <PanneauPilotage />
      <div className={css.legende}>
        <div><span style={{ background: DEMO.couleurs.pinede }} />Pinède</div>
        <div><span style={{ background: DEMO.couleurs.lande }} />Landes et coupes</div>
        <div><span style={{ background: DEMO.couleurs.cultures }} />Cultures et prairies</div>
        <div><span style={{ background: DEMO.couleurs.feu }} />Front de flammes</div>
        <div><span style={{ background: DEMO.couleurs.brule }} />Brûlé</div>
        <div><span style={{ background: DEMO.couleurs.pareFeu }} />Pare-feu</div>
        <div><span className={css.trait} style={{ background: "#ff4fd8" }} />Limite de la commune</div>
        <div><span className={css.trait} style={{ background: "#ffd23f" }} />Routes principales</div>
        <div><span className={css.trait} style={{ background: "#f4ead0" }} />Pistes forestières (DFCI)</div>
        <div><span className={css.trait} style={{ background: DEMO.couleurs.eau }} />Midouze et ruisseaux</div>
      </div>
      </div>

      <div className={css.sources}>
        <strong>Projet école ESNL à but pédagogique : scénario fictif, sans valeur opérationnelle.</strong>
        {" "}Zone réelle de {Math.round(geo.emprise.largeurM / 1000)} x {Math.round(geo.emprise.hauteurM / 1000)} km.
        <br />
        © contributeurs OpenStreetMap, Overture Maps Foundation · © ESA WorldCover project / Contains modified Copernicus
        Sentinel data (2021) processed by ESA WorldCover consortium · Relief : EU-DEM (Copernicus), SRTM (USGS), Mapzen
      </div>

      {effets.bandeau &&
        <div key={effets.bandeau.id} className={css.bandeauEffet}>
          <div className={css.effetTitre}>{effets.bandeau.titre}</div>
          <div className={css.effetTexte}>{effets.bandeau.texte}</div>
        </div>
      }
      <AnalyseIA />
      {effets.boucleActive && <div className={css.pastilleBoucle}>Boucle</div>}
      {effets.modeSouris &&
        <div className={css.pastilleSouris}>
          {{ coupeFeu: "Clic : tracer un coupe-feu", allumer: "Clic : allumer un feu", depart: "Clic : choisir le départ du feu" }[effets.modeSouris]}
        </div>}
      <div className={`${css.flash} ${flash ? css.flashActif : ""}`} />
    </div>
  );
});
