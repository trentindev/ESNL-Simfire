/* eslint-disable max-len */
/**
 * ============================================================================
 *  ANALYSE « IA » AFFICHÉE PAR LE BOUTON « Analyse IA » (PROTOTYPE)
 * ============================================================================
 *  Fonctionnalité en cours de développement : aucun appel réseau, aucune clé.
 *  Le texte ci-dessous a été préparé à l'avance. Ses chiffres viennent de
 *  13 simulations réelles du modèle sur la carte de Geloux (24 h simulées,
 *  départ de feu au nord-ouest de la commune, pas de calcul de 4 minutes).
 *  Les références réglementaires ont été vérifiées le 11/12/2026 :
 *  Règlement interdépartemental de protection de la forêt contre les incendies
 *  (RIPFCI, Gironde, Landes, Lot-et-Garonne, arrêté du 7 juillet 2023) et
 *  service-public.gouv.fr (fiche F33298, obligations de débroussaillement).
 *
 *  Résultats bruts (surface brûlée en 24 h) :
 *   référence vent d'ouest 20 km/h, sécheresse moyenne ........ 1 665 ha
 *   sécheresse légère ...........................................   916 ha
 *   sécheresse sévère ........................................... 4 483 ha
 *   vent 40 km/h ................................................ 3 978 ha
 *   vent 60 km/h ................................................ 4 428 ha
 *   vent 40 km/h et sécheresse sévère ........................... 6 064 ha
 *   vent de nord-ouest 30 km/h .................................. 3 265 ha
 *   départ à 2 km à l'ouest du bourg, vent 40 km/h .............. 3 717 ha
 *   référence avec pistes DFCI utilisées en pare-feu ............    33 ha
 *   vent 40 km/h, sécheresse sévère, pistes DFCI ................    57 ha
 *   vent 40 km/h, coupure nord-sud de 7 km à l'ouest du bourg ... 1 031 ha
 *   idem en sécheresse sévère ................................... 1 949 ha
 *   départ à l'ouest du bourg, vent 40 km/h, avec la coupure ....   682 ha
 * ============================================================================
 */

export interface ISectionAnalyse {
  titre: string;
  chiffre: string;      // chiffre clé, affiché en grand
  texte: string;
  reference?: string;   // texte réglementaire cité
}

export const ANALYSE_IA = {
  titre: "Analyse IA : axes d'effort prioritaires",
  etapes: [
    "Lecture de 13 simulations (24 h simulées chacune)",
    "Comparaison des surfaces brûlées selon le vent, la sécheresse et les coupures",
    "Croisement avec la réglementation du massif des Landes de Gascogne",
    "Rédaction de la synthèse",
  ],
  conditions: "Conditions de référence : vent d'ouest de 20 km/h, sécheresse moyenne, départ de feu au nord-ouest de la commune : 1 665 ha brûlés en 24 h.",
  sections: [
    {
      titre: "1. Entretenir le réseau de pistes DFCI et s'en servir comme lignes d'appui",
      chiffre: "−98 %",
      texte: "Avec les pistes proches du départ utilisées comme pare-feux, la surface brûlée passe de 1 665 ha à 33 ha. Même avec un vent de 40 km/h et une sécheresse sévère, elle reste à 57 ha au lieu de 6 064 ha. C'est le levier le plus efficace : pistes praticables, bandes débroussaillées le long des pistes, points d'eau entretenus.",
      reference: "RIPFCI du 7 juillet 2023, art. 15 et 16 : entretien des points d'eau par les communes, interdiction de rompre la continuité des ouvrages DFCI ; art. 34 : aucun dépôt de bois à moins de 30 m d'une réserve d'eau DFCI.",
    },
    {
      titre: "2. Créer une coupure de combustible à l'ouest du bourg, face au vent dominant",
      chiffre: "−74 %",
      texte: "Une bande de 150 m mise à nu sur 7 km, du nord au sud, à 500 m à l'ouest du bourg, ramène la surface brûlée de 3 978 ha à 1 031 ha par vent de 40 km/h. Dans un rayon de 1 km autour du bourg, la surface touchée tombe de 224 ha à 4 ha.",
      reference: "RIPFCI, art. 10 : routes débroussaillées sur 4 m de part et d'autre (jusqu'à 20 m sur certains tronçons), voies ferrées sur 7 m.",
    },
    {
      titre: "3. Faire respecter le débroussaillement autour des habitations",
      chiffre: "50 m",
      texte: "Sans coupure de combustible, le feu brûle plus de 100 ha à moins de 1 km du bourg dans 6 des 8 simulations. Le débroussaillement est la dernière protection des maisons : 50 m autour des constructions (jusqu'à 100 m par arrêté du maire), 10 m de part et d'autre des voies privées d'accès, arbres à 3 m au moins des murs, branches basses à 2,5 m du sol.",
      reference: "Code forestier, art. L134-5 à L134-18 ; RIPFCI, art. 8 et 9. Sanctions : amende de 1 500 €, amende administrative jusqu'à 50 € par m² non débroussaillé (art. L135-2), astreinte jusqu'à 100 € par jour, franchise d'assurance majorée jusqu'à 5 000 € (code des assurances, art. L122-8). Depuis le 1er janvier 2025, l'obligation doit figurer dès l'annonce de vente ou de location.",
    },
    {
      titre: "4. Agir dans les premières heures",
      chiffre: "6 %",
      texte: "Six heures après le départ, seuls 101 ha ont brûlé en conditions de référence, soit 6 % de la surface atteinte en 24 h. Par vent de 40 km/h et sécheresse sévère, on compte déjà 990 ha au bout de 6 h. La détection précoce (guet, alerte) et l'attaque rapide comptent donc plus que les moyens engagés tardivement.",
      reference: "RIPFCI, art. 3 à 5 : vigilance verte du 1er octobre à fin février, jaune du 1er mars au 30 septembre, orange, rouge et noire sur décision du préfet ; en orange et rouge, moteurs interdits de 14 h à 22 h dans les espaces exposés.",
    },
    {
      titre: "5. Supprimer les départs de feu d'origine humaine",
      chiffre: "×2,7",
      texte: "Passer d'une sécheresse moyenne à une sécheresse sévère multiplie la surface brûlée par 2,7. Doubler le vent, de 20 à 40 km/h, la multiplie par 2,4. Les jours secs et venteux, chaque départ évité compte.",
      reference: "RIPFCI : brûlage des déchets verts interdit toute l'année (art. 21), lanternes volantes interdites (art. 22), feu interdit dans les bois et à moins de 200 m (art. 25), cigarette interdite dès la vigilance jaune (art. 25), incinérations suspendues dès que le vent dépasse 5 m/s, soit 18 km/h (art. 27).",
    },
  ] as ISectionAnalyse[],
  avertissement: "Prototype en cours de développement. Synthèse rédigée par une IA (Claude) à partir de 13 simulations du modèle pédagogique : scénario fictif, sans valeur opérationnelle.",
};
/* eslint-enable max-len */
