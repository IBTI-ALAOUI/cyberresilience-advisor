import { useMemo } from "react";

const R_INNER = 40;
const R_OUTER = 90;

/** Triangle d'une pointe : base sur le cercle central, sommet vers l'extérieur. */
function pointe(i, n) {
  const pas = (2 * Math.PI) / n;
  const centre = i * pas - Math.PI / 2;
  const demi = pas * 0.5; // les bases se touchent : étoile pleine, séparée par un filet
  const pt = (angle, r) => `${(Math.cos(angle) * r).toFixed(2)},${(Math.sin(angle) * r).toFixed(2)}`;
  return `${pt(centre - demi, R_INNER)} ${pt(centre, R_OUTER)} ${pt(centre + demi, R_INNER)}`;
}

/**
 * Sceau de résilience : une pointe par domaine, colorée selon son statut (BON, ATTENTION, CRITIQUE).
 * Le score est au centre. Décoratif pour les lecteurs d'écran : l'information est reprise en texte.
 */
export default function Star({ domaines, score, sur = "sur 100", taille = 280, animer = false, actif = null, onActif, titre }) {
  const n = domaines.length;
  const pointes = useMemo(() => domaines.map((_, i) => pointe(i, n)), [domaines, n]);

  return (
    <svg
      className={`star${animer ? " star--anime" : ""}`}
      viewBox="-100 -100 200 200"
      width={taille}
      height={taille}
      role="img"
      aria-label={titre}
    >
      <circle r="98" className="star__anneau" />
      {domaines.map((d, i) => (
        <polygon
          key={d.categorie}
          points={pointes[i]}
          className={`star__pointe star__pointe--${d.statut}${actif === i ? " is-actif" : ""}${
            actif !== null && actif !== i ? " is-attenue" : ""
          }`}
          style={{ animationDelay: `${i * 90}ms` }}
          onMouseEnter={onActif ? () => onActif(i) : undefined}
          onMouseLeave={onActif ? () => onActif(null) : undefined}
        >
          <title>{`${d.categorie} : ${d.libelle ?? d.statut.toLowerCase()}`}</title>
        </polygon>
      ))}
      <circle r={R_INNER - 2} className="star__centre" />
      <text className="star__score" y="6" textAnchor="middle">{score}</text>
      <text className="star__sur" y="21" textAnchor="middle">{sur}</text>
    </svg>
  );
}
