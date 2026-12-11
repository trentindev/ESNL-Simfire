// Mini-carte des zones d'intervention préconisées par l'analyse (scénario de référence).
// Dessinée à partir des vraies données de la carte (donnees-geo.json, coordonnées en pieds,
// y vers le nord) et de la zone brûlée calculée par le modèle (analyse-zone-reference.json).
import React from "react";
import geo from "../../geloux/donnees-geo.json";
import zone from "../../geloux/analyse-zone-reference.json";
import { DEMO } from "../../geloux/demo";
import { KM_EN_PIEDS, PIEDS_PAR_METRE } from "../../geloux/preset";
import css from "./mini-carte.scss";

const L = 32800, H = 45920;                       // dimensions du modèle en pieds
const DEPART = DEMO.departsDeFeu[0];              // départ de feu de référence (km)
const RAYON_PISTES = DEMO.effets.pareFeux.rayonKm * KM_EN_PIEDS;
const COUPURE = { x: 4.5 * KM_EN_PIEDS, y0: 7 * KM_EN_PIEDS, y1: 14 * KM_EN_PIEDS, largeur: 150 * PIEDS_PAR_METRE };

const chemin = (l: number[][]) => l.map((p, i) => `${i ? "L" : "M"}${p[0]} ${H - p[1]}`).join(" ");
const centre = [DEPART.x * KM_EN_PIEDS, DEPART.y * KM_EN_PIEDS];
const pistesPrioritaires = (geo.pistes as number[][][])
  .filter(l => l.some(p => Math.hypot(p[0] - centre[0], p[1] - centre[1]) < RAYON_PISTES));
const bourg = geo.villages.find(v => v.name === "Geloux");

export const MiniCarte = ({ grand }: { grand?: boolean }) => (
  <div className={`${css.miniCarte} ${grand ? css.grand : ""}`}>
    <svg viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="xMidYMid meet">
      <rect width={L} height={H} className={css.fond} />
      {(geo.ruisseaux as number[][][]).map((l, i) => <path key={i} d={chemin(l)} className={css.ruisseau} />)}
      {(geo.midouze as number[][][]).map((l, i) => <path key={i} d={chemin(l)} className={css.midouze} />)}
      {(geo.routesPrincipales as number[][][]).map((l, i) => <path key={i} d={chemin(l)} className={css.route} />)}
      {(geo.communeGeloux as number[][][]).map((l, i) => <path key={i} d={chemin(l)} className={css.commune} />)}
      {zone.runs.map(([y, x0, x1], i) =>
        <rect key={i} x={x0 * zone.cellSize} y={H - (y + 1) * zone.cellSize}
          width={(x1 - x0 + 1) * zone.cellSize} height={zone.cellSize} className={css.brule} />)}
      {pistesPrioritaires.map((l, i) => <path key={i} d={chemin(l)} className={css.piste} />)}
      <rect x={COUPURE.x - COUPURE.largeur / 2} y={H - COUPURE.y1} width={COUPURE.largeur}
        height={COUPURE.y1 - COUPURE.y0} className={css.coupure} />
      <circle cx={centre[0]} cy={H - centre[1]} r={600} className={css.depart} />
      {bourg && <>
        <circle cx={bourg.x * L} cy={H - bourg.y * H} r={500} className={css.bourg} />
        <text x={bourg.x * L + 900} y={H - bourg.y * H + 600} className={css.nom}>Geloux</text>
                </>}
    </svg>
    {grand &&
      <div className={css.legende}>
        <div><span className={css.lBrule} />Zone brûlée sans mesure ({Math.round(zone.ha).toLocaleString("fr-FR")} ha en 24 h)</div>
        <div><span className={css.lPiste} />Pistes DFCI prioritaires (lignes d&apos;appui)</div>
        <div><span className={css.lCoupure} />Coupure de combustible de 150 m sur 7 km</div>
        <div><span className={css.lDepart} />Départ du feu de référence</div>
        <div><span className={css.lCommune} />Limite de la commune</div>
      </div>}
  </div>
);
