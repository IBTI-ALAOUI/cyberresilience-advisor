import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import Star from "../components/Star.jsx";
import { Chargement, Erreur } from "../components/Etats.jsx";
import { Icone } from "../components/Marque.jsx";
import { dateLongue, phrase, pourcent, resumePosture } from "../format.js";

const LIBELLE_STATUT = { BON: "En place", ATTENTION: "À améliorer", CRITIQUE: "À corriger" };
const GROUPES = [
  { priorite: "Haute", titre: "À traiter en premier", etiquette: "Priorité haute" },
  { priorite: "Moyenne", titre: "À planifier", etiquette: "Priorité moyenne" },
  { priorite: "Info", titre: "Pour information", etiquette: "Information" },
];

/** Jauge du risque : trois zones (faible, moyen, élevé) et un repère à la valeur estimée. */
function JaugeRisque({ valeur, niveau }) {
  return (
    <div className="risque">
      <p className="risque__texte">
        Risque d'incident estimé : <strong>{pourcent(valeur)}</strong>, niveau {niveau.toLowerCase()}
      </p>
      <div className="risque__piste" role="img" aria-label={`Risque estimé à ${pourcent(valeur)}, niveau ${niveau.toLowerCase()}`}>
        <span className="risque__zone risque__zone--faible" style={{ width: "25%" }} />
        <span className="risque__zone risque__zone--moyen" style={{ width: "20%" }} />
        <span className="risque__zone risque__zone--eleve" style={{ width: "55%" }} />
        <span className="risque__repere" style={{ left: `${Math.min(Math.max(valeur, 0.01), 0.99) * 100}%` }} />
      </div>
      <p className="risque__note">
        Estimation indicative, calculée par un modèle entraîné sur des données simulées. Elle complète les
        recommandations du guide, elle ne les remplace pas.
      </p>
    </div>
  );
}

export default function Resultats() {
  const { id } = useParams();
  const [ev, setEv] = useState(null);
  const [erreur, setErreur] = useState("");
  const [actif, setActif] = useState(null);

  const charger = useCallback(() => {
    setErreur("");
    setEv(null);
    api.evaluation(id).then(setEv).catch((e) => setErreur(e.message));
  }, [id]);
  useEffect(charger, [charger]);

  if (erreur) return <div className="page"><Erreur message={erreur} onReessayer={charger} /></div>;
  if (!ev) return <div className="page"><Chargement lignes={5} /></div>;

  const nbHaute = ev.recommandations.filter((r) => r.priorite === "Haute").length;
  const nbMoyenne = ev.recommandations.filter((r) => r.priorite === "Moyenne").length;
  const toutFavorable = ev.recommandations.length === 1 && ev.recommandations[0].priorite === "Info";
  const resumeAria = `Score ${ev.score} sur 100. ${ev.categories
    .map((c) => `${c.categorie} : ${LIBELLE_STATUT[c.statut].toLowerCase()}`)
    .join(", ")}.`;

  return (
    <div className="page">
      <section className="synthese">
        <Star domaines={ev.categories} score={ev.score} taille={272} animer actif={actif} onActif={setActif} titre={resumeAria} />
        <div className="synthese__texte">
          <p className="meta">
            {ev.nomPme ? `${ev.nomPme}, ` : ""}diagnostic du {dateLongue(ev.date)}
          </p>
          <h1>{phrase(ev.niveauPosture)}</h1>
          <p className="lead">{resumePosture(ev.score)}</p>
          {!toutFavorable && (
            <p className="decompte">
              {nbHaute > 0 && <span><strong>{nbHaute}</strong> {nbHaute > 1 ? "actions prioritaires" : "action prioritaire"}</span>}
              {nbMoyenne > 0 && <span><strong>{nbMoyenne}</strong> {nbMoyenne > 1 ? "actions à planifier" : "action à planifier"}</span>}
            </p>
          )}
          {ev.risqueMl != null ? (
            <JaugeRisque valeur={ev.risqueMl} niveau={ev.niveauRisqueMl} />
          ) : (
            <p className="risque__note">L'estimation du risque par le modèle est indisponible pour ce diagnostic.</p>
          )}
        </div>
      </section>

      <section className="bloc" aria-labelledby="t-domaines">
        <h2 id="t-domaines">Vos {ev.categories.length} domaines</h2>
        <ul className="domaines">
          {ev.categories.map((c, i) => (
            <li
              key={c.categorie}
              className={`ligne-domaine${actif === i ? " is-actif" : ""}`}
              onMouseEnter={() => setActif(i)}
              onMouseLeave={() => setActif(null)}
            >
              <span className={`pastille pastille--${c.statut}`} aria-hidden="true" />
              <span className="ligne-domaine__nom">{c.categorie}</span>
              <span className={`statut statut--${c.statut}`}>{LIBELLE_STATUT[c.statut]}</span>
              <span className="ligne-domaine__piste" aria-hidden="true">
                <span className={`ligne-domaine__barre ligne-domaine__barre--${c.statut}`} style={{ width: `${c.score}%` }} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bloc" aria-labelledby="t-actions">
        <h2 id="t-actions">Actions recommandées</h2>
        {toutFavorable ? (
          <p className="reussite">
            {ev.recommandations[0].texte}
            <span className="reco__ref">{ev.recommandations[0].reference}</span>
          </p>
        ) : (
          GROUPES.map((g) => {
            const liste = ev.recommandations.filter((r) => r.priorite === g.priorite);
            if (liste.length === 0) return null;
            return (
              <div key={g.priorite} className="groupe-reco">
                <h3>{g.titre}</h3>
                <ul className="recos">
                  {liste.map((r) => (
                    <li key={r.texte} className={`reco reco--${r.priorite}`}>
                      <p className="reco__tete">
                        <span className="reco__etiquette">{g.etiquette}</span>
                        <span className="reco__domaine">{r.categorie}</span>
                      </p>
                      <p className="reco__texte">{r.texte}</p>
                      <p className="reco__ref">{r.reference}</p>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </section>

      <div className="actions-fin">
        <Link className="btn" to="/evaluation"><Icone nom="retour" /> Refaire le diagnostic</Link>
        <button type="button" className="btn btn--secondaire" onClick={() => window.print()}>
          <Icone nom="imprimer" /> Imprimer le rapport
        </button>
        <Link className="lien" to="/historique">Voir le suivi</Link>
      </div>
    </div>
  );
}
