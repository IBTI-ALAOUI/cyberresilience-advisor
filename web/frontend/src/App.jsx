import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Icone, Logo } from "./components/Marque.jsx";
import Accueil from "./pages/Accueil.jsx";
import Evaluation from "./pages/Evaluation.jsx";
import Resultats from "./pages/Resultats.jsx";
import Historique from "./pages/Historique.jsx";

const LIENS = [
  { to: "/", libelle: "Accueil", icone: "accueil", end: true },
  { to: "/evaluation", libelle: "Diagnostic", icone: "diagnostic" },
  { to: "/historique", libelle: "Suivi", icone: "suivi" },
];

function RetourEnHaut() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <div className="shell">
      <a className="skip" href="#contenu">Aller au contenu</a>
      <RetourEnHaut />
      <aside className="rail">
        <NavLink to="/" className="rail__logo" aria-label="CyberResilience, accueil">
          <Logo />
        </NavLink>
        <nav className="rail__nav" aria-label="Navigation principale">
          {LIENS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className="rail__lien">
              <Icone nom={l.icone} />
              <span>{l.libelle}</span>
            </NavLink>
          ))}
        </nav>
        <p className="rail__source">
          Recommandations tirées du guide de bonnes pratiques CMRPI/AUSIM pour les PME marocaines.
        </p>
      </aside>

      <main id="contenu" className="contenu">
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/evaluation" element={<Evaluation />} />
          <Route path="/resultats/:id" element={<Resultats />} />
          <Route path="/historique" element={<Historique />} />
          <Route
            path="*"
            element={
              <div className="etat">
                <h1 className="etat__titre">Page introuvable</h1>
                <p>L'adresse demandée n'existe pas.</p>
                <NavLink className="btn" to="/">Retour à l'accueil</NavLink>
              </div>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
