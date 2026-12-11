// Couches de carte réelles de Geloux dessinées sur le relief : limite communale, routes,
// pistes DFCI, cours d'eau, villages et lieux connus, plus les éclairs de l'effet « orage sec ».
import React, { useMemo } from "react";
import { observer } from "mobx-react";
import { Html, Line } from "@react-three/drei";
import { useStores } from "../../use-stores";
import { SimulationModel } from "../../models/simulation";
import { elevationToViewUnit, ftToViewUnit } from "./helpers";
import { DEMO } from "../../geloux/demo";
import { getEffets } from "../../geloux/effets";
import { KM_EN_PIEDS } from "../../geloux/preset";
import geo from "../../geloux/donnees-geo.json";
import css from "./geloux-carte.scss";

const LIFT = 0.0015; // les lignes flottent juste au-dessus du sol

// Convertit des polylignes (pieds) en segments 3D [x, y, z] posés sur le relief.
const enSegments = (sim: SimulationModel, lignes: number[][][], lift = LIFT) => {
  const r = ftToViewUnit(sim);
  const rz = elevationToViewUnit(sim);
  const maxX = sim.config.modelWidth - 1, maxY = sim.config.modelHeight - 1;
  const pt = (p: number[]): [number, number, number] => {
    const x = Math.min(Math.max(p[0], 0), maxX), y = Math.min(Math.max(p[1], 0), maxY);
    return [x * r, y * r, sim.cellAt(x, y).baseElevation * rz + lift];
  };
  const pts: [number, number, number][] = [];
  lignes.forEach(l => {
    for (let i = 0; i < l.length - 1; i++) {
      pts.push(pt(l[i]), pt(l[i + 1]));
    }
  });
  return pts;
};

const Couche = ({ points, couleur, epaisseur, opacite = 1, pointilles = false }: {
  points: [number, number, number][]; couleur: string; epaisseur: number; opacite?: number; pointilles?: boolean;
}) => points.length === 0 ? null : (
  <Line
    points={points} segments={true} color={couleur} lineWidth={epaisseur}
    transparent={opacite < 1} opacity={opacite} dashed={pointilles} dashSize={0.004} gapSize={0.003}
    depthTest={false} renderOrder={1}
  />
);

// En mode souris (touches L et A), les étiquettes laissent passer les clics vers la carte.
// observer : l'étiquette se redessine seule quand le mode souris change.
const Etiquette = observer(function Etiquette({ sim, x, y, texte, classe, info }: {
  sim: SimulationModel; x: number; y: number; texte: string; classe: string; info?: string;
}) {
  const traversable = getEffets().modeSouris !== null;
  const fx = x * sim.config.modelWidth, fy = y * sim.config.modelHeight;
  const z = sim.cellAt(fx, fy).baseElevation * elevationToViewUnit(sim) + 0.004;
  const r = ftToViewUnit(sim);
  return (
    <Html position={[fx * r, fy * r, z]} center={false} zIndexRange={[20, 10]} className={css.ancre}>
      <div className={`${classe} ${css.survolable} ${traversable ? css.traversable : ""}`}>
        <span className={css.nom}>{texte}</span>
        {info && <span className={css.infobulle}>{info}</span>}
      </div>
    </Html>
  );
});

// Lieux mis en avant, avec un nom lisible pour le public.
const LIEUX_AFFICHES: Record<string, string> = {
  "Eglise Saint-Medard": "Église Saint-Médard",
  "Mairie de Geloux": "Mairie de Geloux",
  "Gare de Saint-Martin-d'Oney": "Gare",
  "Château de Campet": "Château de Campet",
  "Stade André Vives": "Stade",
  "Circuit motocross Geloux Plages, mx sand park": "Circuit de motocross",
};

// Hameaux retenus : au moins 1,3 km entre deux étiquettes (et des villages) pour rester lisible.
const ESPACEMENT_KM = 1.3;
const hameauxEspaces = (() => {
  const W = geo.emprise.largeurM / 1000, H = geo.emprise.hauteurM / 1000;
  const retenus: { x: number; y: number }[] = [...geo.villages];
  return geo.hameaux.filter(h => {
    const libre = retenus.every(r => Math.hypot((r.x - h.x) * W, (r.y - h.y) * H) >= ESPACEMENT_KM);
    if (libre) retenus.push(h);
    return libre;
  });
})();

export const GelouxCarte = observer(function GelouxCarte() {
  const { simulation: sim } = useStores();
  const effets = getEffets();
  const carte = DEMO.carte;
  const pret = sim.dataReady;

  const couches = useMemo(() => {
    if (!pret) return null;
    return {
      commune: enSegments(sim, geo.communeGeloux, LIFT * 2),
      routesP: enSegments(sim, geo.routesPrincipales),
      routesL: enSegments(sim, geo.routesLocales),
      pistes: enSegments(sim, geo.pistes),
      ruisseaux: enSegments(sim, geo.ruisseaux),
      midouze: enSegments(sim, geo.midouze),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, pret, sim.cellsElevationFlag]);

  const pistesOuvertes = useMemo(
    () => (pret ? enSegments(sim, effets.pistesOuvertes, LIFT * 1.5) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sim, pret, effets.pistesOuvertes.length]
  );

  if (!couches) return null;
  const r = ftToViewUnit(sim);
  const rz = elevationToViewUnit(sim);

  return (
    <group>
      {carte.ruisseaux && <Couche points={couches.ruisseaux} couleur="#4fa3ff" epaisseur={1.5} opacite={0.9} />}
      {carte.ruisseaux && <Couche points={couches.midouze} couleur={DEMO.couleurs.eau} epaisseur={4} />}
      {carte.pistesDFCI && <Couche points={couches.pistes} couleur="#f4ead0" epaisseur={1} opacite={0.55} />}
      {carte.routes && <Couche points={couches.routesL} couleur="#ffffff" epaisseur={1.8} opacite={0.85} />}
      {carte.routes && <Couche points={couches.routesP} couleur="#ffd23f" epaisseur={3.5} />}
      {carte.limiteCommune && <Couche points={couches.commune} couleur="#ff4fd8" epaisseur={4} pointilles={true} />}
      <Couche points={pistesOuvertes} couleur="#ff9a1f" epaisseur={2.5} />

      {carte.villages && effets.afficherNoms && geo.villages.map(v =>
        <Etiquette key={v.name} sim={sim} x={v.x} y={v.y} texte={v.name.replace(/-/g, "\u2011")}
          classe={v.name === "Geloux" ? css.villagePrincipal : css.village}
          info={v.population ? `${v.population.toLocaleString("fr-FR")} habitants (OpenStreetMap)` : undefined} />
      )}
      {carte.lieux && geo.lieux.filter(l => LIEUX_AFFICHES[l.name]).map(l =>
        <Etiquette key={l.name} sim={sim} x={l.x} y={l.y} texte="" classe={css.lieu} info={LIEUX_AFFICHES[l.name]} />
      )}
      {carte.hameaux && effets.afficherNoms && hameauxEspaces.map(h =>
        <Etiquette key={h.name} sim={sim} x={h.x} y={h.y} texte={h.name} classe={css.hameau} />
      )}
      {carte.ruisseaux && effets.afficherNoms && geo.nomsCoursDEau.map(c =>
        <Etiquette key={c.name} sim={sim} x={c.x} y={c.y} texte={c.name}
          classe={c.name === "La Midouze" ? css.riviere : css.ruisseau}
          info={c.name === "La Midouze" ? "Affluent de l'Adour" : undefined} />
      )}

      {effets.departChoisi &&
        <Etiquette sim={sim} x={effets.departChoisi.x * KM_EN_PIEDS / sim.config.modelWidth}
          y={effets.departChoisi.y * KM_EN_PIEDS / sim.config.modelHeight} texte="Départ Feu" classe={css.depart} />}
      {effets.pointCoupeFeu &&
        <Etiquette sim={sim} x={effets.pointCoupeFeu[0] / sim.config.modelWidth}
          y={effets.pointCoupeFeu[1] / sim.config.modelHeight} texte="Départ du coupe-feu" classe={css.village} />}
      {effets.eclairs.map(e => {
        const x = e.x * r, y = e.y * r, z0 = sim.cellAt(e.x, e.y).baseElevation * rz;
        // Éclair en zigzag, du ciel jusqu'au point d'impact.
        const pts: [number, number, number][] = [];
        const n = 9;
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const ecart = i === n ? 0 : (Math.random() - 0.5) * 0.03 * (1 - t);
          pts.push([x + ecart, y + ecart * 0.6, z0 + 0.35 * (1 - t)]);
        }
        return (
          <group key={e.id}>
            <Line points={pts} color="#ffffff" lineWidth={6} depthTest={false} renderOrder={3} />
            <Line points={pts} color="#9fd4ff" lineWidth={14} transparent={true} opacity={0.35} depthTest={false} renderOrder={2} />
            {/* eslint-disable-next-line react/no-unknown-property */}
            <pointLight position={[x, y, z0 + 0.05]} intensity={4} distance={0.4} color="#cfe8ff" />
          </group>
        );
      })}
    </group>
  );
});
