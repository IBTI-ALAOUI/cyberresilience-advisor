import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { Chargement, Erreur } from "../components/Etats.jsx";

/** Regroupe les questions par domaine (ordre d'apparition), le contexte en dernier. */
function grouper(questions) {
  const parDomaine = new Map();
  questions.forEach((q) => {
    const cle = q.bloc === "Contexte" ? "Votre entreprise" : q.categorie;
    if (!parDomaine.has(cle)) parDomaine.set(cle, []);
    parDomaine.get(cle).push(q);
  });
  const entrees = [...parDomaine.entries()];
  entrees.sort(([a], [b]) => (a === "Votre entreprise") - (b === "Votre entreprise"));
  let numero = 0;
  return entrees.map(([titre, qs]) => ({ titre, questions: qs.map((q) => ({ ...q, numero: ++numero })) }));
}

export default function Evaluation() {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState(null);
  const [profils, setProfils] = useState([]);
  const [reponses, setReponses] = useState({});
  const [nomPme, setNomPme] = useState("");
  const [erreurChargement, setErreurChargement] = useState("");
  const [erreurEnvoi, setErreurEnvoi] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(() => {
    setErreurChargement("");
    Promise.all([api.questions(), api.profilsDemo()])
      .then(([q, p]) => {
        setQuestions(q);
        setProfils(p);
      })
      .catch((e) => setErreurChargement(`Le serveur ne répond pas (${e.message}).`));
  }, []);
  useEffect(charger, [charger]);

  const groupes = useMemo(() => (questions ? grouper(questions) : []), [questions]);
  const total = questions?.length ?? 0;
  const repondues = questions ? questions.filter((q) => reponses[q.code]).length : 0;
  const complet = total > 0 && repondues === total;

  async function soumettre(e) {
    e.preventDefault();
    if (!complet || envoi) return;
    setErreurEnvoi("");
    setEnvoi(true);
    try {
      const res = await api.evaluer(nomPme, reponses);
      navigate(`/resultats/${res.id}`);
    } catch (err) {
      setErreurEnvoi(err.message);
      setEnvoi(false);
    }
  }

  if (erreurChargement) return <div className="page"><Erreur message={erreurChargement} onReessayer={charger} /></div>;
  if (!questions) return <div className="page"><Chargement lignes={6} /></div>;

  return (
    <form className="page page--formulaire" onSubmit={soumettre} noValidate>
      <header className="entete">
        <h1>Diagnostic de votre entreprise</h1>
        <p className="lead">
          Répondez selon la situation actuelle, pas celle que vous prévoyez. En cas de doute, choisissez la
          réponse la plus prudente : le diagnostic n'en sera que plus utile.
        </p>
      </header>

      <div className="champs-tete">
        <label className="champ">
          <span className="champ__libelle">Nom de l'entreprise (facultatif)</span>
          <input
            className="champ__saisie"
            value={nomPme}
            onChange={(e) => setNomPme(e.target.value)}
            placeholder="Ex. Atlas Distribution"
            autoComplete="organization"
          />
        </label>

        <details className="demo">
          <summary>Mode démonstration</summary>
          <label className="champ">
            <span className="champ__libelle">Remplir avec un profil d'exemple</span>
            <select
              className="champ__saisie"
              value=""
              onChange={(e) => {
                const p = profils.find((x) => x.nom === e.target.value);
                if (p) {
                  setReponses(p.reponses);
                  setNomPme(p.nom);
                }
              }}
            >
              <option value="">Choisir un profil</option>
              {profils.map((p) => <option key={p.nom}>{p.nom}</option>)}
            </select>
          </label>
        </details>
      </div>

      {groupes.map((g) => (
        <section key={g.titre} className="domaine" aria-labelledby={`d-${g.questions[0].code}`}>
          <h2 id={`d-${g.questions[0].code}`} className="domaine__titre">{g.titre}</h2>
          {g.questions.map((q) => {
            const fait = Boolean(reponses[q.code]);
            return (
              <fieldset key={q.code} className={`question${fait ? " question--faite" : ""}`}>
                <legend className="question__texte">
                  <span className="question__n">{q.numero}</span>
                  {q.texte}
                </legend>
                <div className="choix" role="radiogroup">
                  {q.reponses.map((r) => (
                    <label key={r} className="choix__option">
                      <input
                        type="radio"
                        name={q.code}
                        checked={reponses[q.code] === r}
                        onChange={() => setReponses({ ...reponses, [q.code]: r })}
                      />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}
        </section>
      ))}

      <div className="barre-action">
        <div className="progres" aria-live="polite">
          <div className="progres__texte">
            {complet ? "Toutes les réponses sont données." : `${repondues} sur ${total} réponses`}
          </div>
          <div className="progres__piste" aria-hidden="true">
            <div className="progres__barre" style={{ width: `${(repondues / total) * 100}%` }} />
          </div>
        </div>
        <button className="btn" type="submit" disabled={!complet || envoi}>
          {envoi ? "Calcul en cours…" : "Calculer mon score"}
        </button>
      </div>
      {erreurEnvoi && (
        <p className="message-erreur" role="alert">
          Le diagnostic n'a pas pu être enregistré : {erreurEnvoi}
        </p>
      )}
    </form>
  );
}
