import { Link } from "react-router-dom";
import Star from "../components/Star.jsx";

const EXEMPLE = [
  { categorie: "Protection des postes", statut: "BON" },
  { categorie: "Sauvegardes", statut: "ATTENTION" },
  { categorie: "Gestion des accès", statut: "BON" },
  { categorie: "Sensibilisation", statut: "CRITIQUE" },
  { categorie: "Cloud & Données", statut: "ATTENTION" },
  { categorie: "Gestion des incidents", statut: "BON" },
  { categorie: "Réseau & mobilité", statut: "ATTENTION" },
  { categorie: "Prestataires", statut: "BON" },
];

const ETAPES = [
  { titre: "Répondez à 18 questions", texte: "Cinq minutes suffisent. Aucune connaissance technique n'est nécessaire." },
  { titre: "Lisez votre score", texte: "Huit domaines sont évalués, de la protection des postes aux prestataires." },
  { titre: "Appliquez et refaites le test", texte: "Chaque action cite le passage du guide qui la justifie. Le suivi montre vos progrès." },
];

export default function Accueil() {
  return (
    <div className="page">
      <section className="hero">
        <div className="hero__texte">
          <h1>Votre PME résisterait-elle à une cyberattaque ?</h1>
          <p className="lead">
            Obtenez en cinq minutes un score de cyber-résilience, les actions à mener en premier et, pour
            chacune, la page du guide CMRPI/AUSIM qui l'explique.
          </p>
          <div className="hero__actions">
            <Link className="btn btn--grand" to="/evaluation">Lancer le diagnostic</Link>
            <Link className="lien" to="/historique">Voir mes diagnostics précédents</Link>
          </div>
        </div>
        <figure className="hero__figure">
          <Star
            domaines={EXEMPLE}
            score={72}
            taille={320}
            animer
            titre="Exemple de résultat : huit pointes colorées selon l'état de chaque domaine, score 72 sur 100"
          />
          <figcaption>
            Chaque pointe est un domaine de sécurité : vert quand il est maîtrisé, jaune à surveiller, rouge à
            corriger.
          </figcaption>
        </figure>
      </section>

      <section className="etapes" aria-labelledby="titre-etapes">
        <h2 id="titre-etapes">Comment ça marche</h2>
        <ol className="etapes__liste">
          {ETAPES.map((e, i) => (
            <li key={e.titre} className="etape">
              <span className="etape__n" aria-hidden="true">{i + 1}</span>
              <div>
                <h3>{e.titre}</h3>
                <p>{e.texte}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <p className="note-bas">
        Vos réponses restent sur ce serveur et servent uniquement à calculer votre score et à alimenter votre suivi.
      </p>
    </div>
  );
}
