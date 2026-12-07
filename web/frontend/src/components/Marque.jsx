/** Étoile à 8 pointes (rub el hizb) : deux carrés superposés, tournés de 45°. */
export function Etoile({ taille = 28 }) {
  return (
    <svg viewBox="-12 -12 24 24" width={taille} height={taille} aria-hidden="true" focusable="false">
      <rect x="-7.5" y="-7.5" width="15" height="15" fill="currentColor" />
      <rect x="-7.5" y="-7.5" width="15" height="15" fill="currentColor" transform="rotate(45)" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <Etoile />
      <span className="logo__texte">
        <span className="logo__nom">CyberResilience</span>
        <span className="logo__sous">Diagnostic pour PME</span>
      </span>
    </span>
  );
}

const CHEMINS = {
  accueil: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10",
  diagnostic: "M9 4h6M8 4a2 2 0 0 0-2 2v13.5h12V6a2 2 0 0 0-2-2M9 12.5l2 2 4-4.5",
  suivi: "M4 19.5h16M6.5 16V11M12 16V6.5M17.5 16v-3.5",
  imprimer: "M7 9V4h10v5M7 17H5v-6.5h14V17h-2M7 14h10v6H7z",
  retour: "M4 12a8 8 0 1 0 2.6-5.9M4 4.5v4h4",
};

export function Icone({ nom, taille = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={taille} height={taille} fill="none" stroke="currentColor"
         strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={CHEMINS[nom]} />
    </svg>
  );
}
