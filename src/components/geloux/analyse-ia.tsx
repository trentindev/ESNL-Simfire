// Fenêtre « Analyse IA » (prototype) : étapes d'analyse puis rédaction progressive du texte
// préparé dans src/geloux/analyse-ia.ts. Aucun appel réseau.
import React, { useEffect, useRef, useState } from "react";
import { observer } from "mobx-react";
import { getEffets } from "../../geloux/effets";
import { ANALYSE_IA } from "../../geloux/analyse-ia";
import { MiniCarte } from "./mini-carte";
import css from "./analyse-ia.scss";

const DUREE_ETAPE_MS = 900;
const CARACTERES_PAR_SECONDE = 140;

// Tout le texte à « rédiger », dans l'ordre d'affichage.
const BLOCS = [
  ANALYSE_IA.conditions,
  ...ANALYSE_IA.sections.reduce<string[]>((l, s) => l.concat([s.titre, s.texte, s.reference ?? ""]), []),
];
const TOTAL = BLOCS.reduce((n, b) => n + b.length, 0);

export const AnalyseIA = observer(function AnalyseIA() {
  const effets = getEffets();
  const [etape, setEtape] = useState(0);
  const [ecrits, setEcrits] = useState(0);
  const [agrandie, setAgrandie] = useState(false);
  const corps = useRef<HTMLDivElement>(null);
  const ouverte = effets.analyseOuverte;

  // Remise à zéro à chaque ouverture, puis déroulé des étapes et de la rédaction.
  useEffect(() => {
    if (!ouverte) return;
    setEtape(0); setEcrits(0); setAgrandie(false);
    let t: number;
    const debut = performance.now();
    const boucle = () => {
      const ecoule = performance.now() - debut;
      const n = Math.floor(ecoule / DUREE_ETAPE_MS);
      setEtape(Math.min(n, ANALYSE_IA.etapes.length));
      const tempsRedaction = ecoule - ANALYSE_IA.etapes.length * DUREE_ETAPE_MS;
      if (tempsRedaction > 0) setEcrits(c => Math.max(c, Math.min(TOTAL, Math.floor(tempsRedaction / 1000 * CARACTERES_PAR_SECONDE))));
      t = requestAnimationFrame(boucle);
    };
    t = requestAnimationFrame(boucle);
    // Échap ferme d'abord la carte agrandie, puis la fenêtre.
    const surTouche = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAgrandie(a => { if (!a) effets.fermerAnalyse(); return false; });
    };
    window.addEventListener("keydown", surTouche);
    return () => { cancelAnimationFrame(t); window.removeEventListener("keydown", surTouche); };
  }, [ouverte, effets]);

  // Le texte défile tout seul pendant la rédaction.
  useEffect(() => {
    if (corps.current) corps.current.scrollTop = corps.current.scrollHeight;
  }, [ecrits]);

  if (!ouverte) return null;

  // Découpe le nombre de caractères écrits entre les blocs.
  let reste = ecrits;
  const morceau = (texte: string) => {
    const n = Math.max(0, Math.min(texte.length, reste));
    reste -= texte.length;
    return n > 0 ? texte.slice(0, n) : null;
  };
  const enRedaction = etape >= ANALYSE_IA.etapes.length;
  const fini = ecrits >= TOTAL;
  const conditions = enRedaction ? morceau(ANALYSE_IA.conditions) : null;

  return (
    <>
    <div className={css.fenetre}>
      <div className={css.entete}>
        <div className={css.titre}>{ANALYSE_IA.titre}</div>
        <div className={css.actions}>
          {!fini && enRedaction && <button onMouseDown={e => e.preventDefault()} onClick={() => setEcrits(TOTAL)}>Tout afficher</button>}
          <button onMouseDown={e => e.preventDefault()} onClick={effets.fermerAnalyse}>Fermer</button>
        </div>
      </div>
      <div ref={corps} className={css.corps}>
        <ul className={css.etapes}>
          {ANALYSE_IA.etapes.map((e, i) => i <= etape &&
            <li key={e} className={i < etape ? css.faite : css.enCours}>{e}{i < etape ? "" : "…"}</li>)}
        </ul>
        {enRedaction &&
          <div className={css.vignette} onClick={() => setAgrandie(true)} title="Cliquer pour agrandir">
            <MiniCarte />
            <div className={css.vignetteTexte}>Zones d&apos;intervention préconisées<br /><small>Cliquer pour agrandir</small></div>
          </div>}
        {conditions && <p className={css.conditions}>{conditions}</p>}
        {enRedaction && ANALYSE_IA.sections.map(s => {
          const titre = morceau(s.titre), texte = morceau(s.texte), ref = morceau(s.reference ?? "");
          if (!titre) return null;
          return (
            <div key={s.titre} className={css.section}>
              <div className={css.chiffre}>{s.chiffre}</div>
              <div>
                <div className={css.sectionTitre}>{titre}</div>
                {texte && <p>{texte}</p>}
                {ref && <p className={css.reference}>{ref}</p>}
              </div>
            </div>
          );
        })}
        {!fini && enRedaction && <span className={css.curseur} />}
      </div>
      <div className={css.avertissement}>{ANALYSE_IA.avertissement}</div>
    </div>
    {agrandie &&
      <div className={css.popup} onClick={() => setAgrandie(false)}>
        <div className={css.popupTitre}>Zones d&apos;intervention préconisées : scénario de référence</div>
        <MiniCarte grand={true} />
      </div>}
    </>
  );
});
