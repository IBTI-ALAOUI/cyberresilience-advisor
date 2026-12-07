import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { Chargement, Erreur, Vide } from "../components/Etats.jsx";
import { dateCourte, phrase, pourcent } from "../format.js";

const classeScore = (s) => (s >= 80 ? "BON" : s >= 60 ? "ATTENTION" : "CRITIQUE");

/** Courbe d'évolution du score, du plus ancien au plus récent. */
function Evolution({ points }) {
  const L = 560, H = 120, m = 14;
  const x = (i) => m + (points.length === 1 ? (L - 2 * m) / 2 : (i * (L - 2 * m)) / (points.length - 1));
  const y = (s) => H - m - (s / 100) * (H - 2 * m);
  const trace = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(" ");
  return (
    <svg className="evolution" viewBox={`0 0 ${L} ${H}`} role="img"
         aria-label={`Évolution du score : de ${points[0].score} à ${points[points.length - 1].score} sur ${points.length} diagnostics`}>
      {[0, 50, 100].map((v) => (
        <line key={v} x1={m} x2={L - m} y1={y(v)} y2={y(v)} className="evolution__grille" />
      ))}
      <path d={trace} className="evolution__trace" />
      {points.map((p, i) => (
        <circle key={p.id} cx={x(i)} cy={y(p.score)} r="4.5" className="evolution__point" />
      ))}
    </svg>
  );
}

export default function Historique() {
  const [liste, setListe] = useState(null);
  const [erreur, setErreur] = useState("");

  const charger = useCallback(() => {
    setErreur("");
    setListe(null);
    api.historique().then(setListe).catch((e) => setErreur(e.message));
  }, []);
  useEffect(charger, [charger]);

  if (erreur) return <div className="page"><Erreur message={erreur} onReessayer={charger} /></div>;
  if (!liste) return <div className="page"><Chargement lignes={5} /></div>;
  if (liste.length === 0)
    return (
      <div className="page">
        <Vide
          titre="Aucun diagnostic pour le moment"
          texte="Votre premier diagnostic apparaîtra ici. Les suivants permettront de mesurer vos progrès."
          lien="/evaluation"
          libelle="Faire le premier diagnostic"
        />
      </div>
    );

  const chrono = [...liste].reverse();
  const premier = chrono[0].score;
  const dernier = chrono[chrono.length - 1].score;

  return (
    <div className="page">
      <header className="entete">
        <h1>Suivi de vos diagnostics</h1>
        <p className="lead">
          {liste.length > 1
            ? `Votre score est passé de ${premier} à ${dernier} depuis le premier diagnostic.`
            : "Refaites le diagnostic après avoir appliqué des actions pour voir votre score évoluer."}
        </p>
        <p className="muet">Vos diagnostics sont enregistrés dans ce navigateur, sur cet appareil.</p>
      </header>

      {liste.length > 1 && (
        <section className="bloc" aria-labelledby="t-evol">
          <h2 id="t-evol">Évolution du score</h2>
          <Evolution points={chrono} />
        </section>
      )}

      <section className="bloc" aria-labelledby="t-liste">
        <h2 id="t-liste">Tous les diagnostics</h2>
        <div className="tableau-defile">
          <table className="tableau">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Entreprise</th>
                <th scope="col" className="num">Score</th>
                <th scope="col">Posture</th>
                <th scope="col">Risque estimé</th>
                <th scope="col"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {liste.map((e) => (
                <tr key={e.id}>
                  <td data-label="Date">{dateCourte(e.date)}</td>
                  <td data-label="Entreprise">{e.nomPme || <span className="muet">Sans nom</span>}</td>
                  <td className="num" data-label="Score">
                    <span className={`score-chip score-chip--${classeScore(e.score)}`}>{e.score}</span>
                  </td>
                  <td data-label="Posture">{phrase(e.niveauPosture)}</td>
                  <td data-label="Risque estimé">{e.risqueMl != null ? `${pourcent(e.risqueMl)}, ${e.niveauRisqueMl.toLowerCase()}` : <span className="muet">Non calculé</span>}</td>
                  <td className="num" data-label=""><Link className="lien" to={`/resultats/${e.id}`}>Ouvrir le détail</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
