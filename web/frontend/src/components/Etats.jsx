import { Link } from "react-router-dom";

export function Chargement({ lignes = 4 }) {
  return (
    <div className="chargement" role="status" aria-live="polite">
      <span className="sr-only">Chargement en cours</span>
      {Array.from({ length: lignes }, (_, i) => (
        <div key={i} className="chargement__ligne" style={{ width: `${92 - i * 11}%` }} />
      ))}
    </div>
  );
}

export function Erreur({ message, onReessayer }) {
  return (
    <div className="etat etat--erreur" role="alert">
      <h2 className="etat__titre">Le chargement a échoué</h2>
      <p>{message}</p>
      {onReessayer && (
        <button type="button" className="btn btn--secondaire" onClick={onReessayer}>
          Réessayer
        </button>
      )}
    </div>
  );
}

export function Vide({ titre, texte, lien, libelle }) {
  return (
    <div className="etat">
      <h2 className="etat__titre">{titre}</h2>
      <p>{texte}</p>
      {lien && <Link className="btn" to={lien}>{libelle}</Link>}
    </div>
  );
}
