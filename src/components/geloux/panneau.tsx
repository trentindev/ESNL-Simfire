// Mini-interface de pilotage de la démo Geloux (touche I pour l'afficher ou la masquer).
// Les réglages faits ici et ceux du dossier src/geloux/en-direct/ agissent sur les mêmes valeurs :
// la dernière action l'emporte, et l'interface affiche toujours la valeur en cours.
import React, { useRef } from "react";
import { observer } from "mobx-react";
import { getEffets } from "../../geloux/effets";
import { degToCompassFr } from "../wind-dial";
import { DroughtLevel } from "../../types";
import css from "./panneau.scss";

const TAILLE = 156;            // taille du cadran en pixels
const CENTRE = TAILLE / 2;
const RAYON = 54;
const PAS_DEGRES = 5;
const VENT_MAX_KMH = 100;
const SECHERESSES: [DroughtLevel, string][] = [
  [DroughtLevel.NoDrought, "Aucune"], [DroughtLevel.MildDrought, "Légère"],
  [DroughtLevel.MediumDrought, "Moyenne"], [DroughtLevel.SevereDrought, "Sévère"],
];
const POINTS_CARDINAUX = [["N", 0], ["E", 90], ["S", 180], ["O", 270]] as const;

// Position sur le cadran d'un angle en degrés (0 = nord, sens des aiguilles d'une montre).
const surCercle = (degres: number, r: number) => {
  const a = (degres * Math.PI) / 180;
  return { x: CENTRE + r * Math.sin(a), y: CENTRE - r * Math.cos(a) };
};

// Cadran circulaire : on clique ou on fait glisser le point d'où vient le vent.
const Cadran = observer(function Cadran() {
  const effets = getEffets();
  const svg = useRef<SVGSVGElement>(null);
  const direction = effets.ventDeBase.direction;

  const choisir = (e: React.PointerEvent) => {
    if (!svg.current) return;
    const r = svg.current.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const degres = (Math.atan2(dx, -dy) * 180) / Math.PI;
    effets.reglerVent(effets.ventDeBaseKmh, Math.round(degres / PAS_DEGRES) * PAS_DEGRES);
  };

  const origine = surCercle(direction, RAYON);
  const pointe = surCercle(direction + 180, RAYON - 14);
  const angleFleche = direction + 180;

  return (
    <svg ref={svg} className={css.cadran} width={TAILLE} height={TAILLE}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); choisir(e); }}
      onPointerMove={e => { if (e.buttons) choisir(e); }}>
      <circle cx={CENTRE} cy={CENTRE} r={RAYON} className={css.cercle} />
      {Array.from({ length: 24 }, (_, i) => {
        const a = surCercle(i * 15, RAYON), b = surCercle(i * 15, RAYON - (i % 6 === 0 ? 10 : 5));
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={css.graduation} />;
      })}
      {POINTS_CARDINAUX.map(([nom, deg]) => {
        const p = surCercle(deg, RAYON + 16);
        return <text key={nom} x={p.x} y={p.y} className={css.cardinal}>{nom}</text>;
      })}
      <line x1={origine.x} y1={origine.y} x2={pointe.x} y2={pointe.y} className={css.aiguille} />
      <polygon points="0,-9 7,5 -7,5" className={css.pointe}
        transform={`translate(${pointe.x} ${pointe.y}) rotate(${angleFleche})`} />
      <circle cx={origine.x} cy={origine.y} r={7} className={css.origine} />
    </svg>
  );
});

const Bouton = ({ actif, onClick, children }: { actif?: boolean; onClick: () => void; children: React.ReactNode }) => (
  // preventDefault évite que le bouton garde le focus (sinon la barre d'espace le redéclencherait).
  <button className={`${css.bouton} ${actif ? css.actif : ""}`} onMouseDown={e => e.preventDefault()} onClick={onClick}>
    {children}
  </button>
);

export const PanneauPilotage = observer(function PanneauPilotage() {
  const effets = getEffets();
  if (!effets.panneauVisible) return null;
  const kmh = Math.round(effets.ventDeBaseKmh);
  const direction = effets.ventDeBase.direction;

  return (
    <div className={css.panneau}>
      <div className={css.titre}>Vent</div>
      <div className={css.ligneVent}>
        <Cadran />
        <div className={css.valeurs}>
          <div className={css.grand}>{direction}°</div>
          <div className={css.petit}>venant {degToCompassFr(direction)}</div>
          <div className={css.grand}>{kmh} km/h</div>
        </div>
      </div>
      <input className={css.curseur} type="range" min={0} max={VENT_MAX_KMH} step={PAS_DEGRES} value={kmh}
        onChange={e => effets.reglerVent(Number(e.target.value), direction)}
        onPointerUp={e => e.currentTarget.blur()} />

      <div className={css.titre}>Sécheresse</div>
      <div className={`${css.boutons} ${css.serres}`}>
        {SECHERESSES.map(([niveau, nom]) =>
          <Bouton key={nom} actif={effets.secheresseDeBase === niveau} onClick={() => effets.reglerSecheresse(niveau)}>{nom}</Bouton>)}
      </div>

      <div className={css.titre}>Affichage</div>
      <div className={css.boutons}>
        <Bouton actif={effets.afficherVent} onClick={effets.basculerAfficherVent}>Flèches de vent</Bouton>
        <Bouton actif={effets.afficherNoms} onClick={effets.basculerAfficherNoms}>Noms des lieux</Bouton>
      </div>

      <div className={css.titre}>Coupe-feux</div>
      <div className={css.boutons}>
        <Bouton actif={effets.modeSouris === "coupeFeu"} onClick={effets.basculerModeCoupeFeu}>Tracer</Bouton>
        <Bouton onClick={effets.effacerCoupeFeux}>Tout effacer</Bouton>
      </div>

      <div className={css.titre}>Incendie</div>
      <div className={css.boutons}>
        <Bouton onClick={effets.relancer}>Relancer l&apos;incendie</Bouton>
        <Bouton actif={effets.analyseOuverte} onClick={effets.basculerAnalyse}>Analyse IA</Bouton>
      </div>
    </div>
  );
});
