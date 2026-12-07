"""Génération d'un jeu de données synthétique de PME (18 questions de questionnaire.json + incident).

IMPORTANT : ces données sont SIMULÉES. Les coefficients ci-dessous sont des
hypothèses d'expert (ordre de grandeur issu de la littérature sur les PME et du
Guide CMRPI/AUSIM), pas des mesures. Elles servent à prototyper la chaîne ML et
doivent être remplacées/recalibrées par de vraies réponses de PME dès que
possible (voir ../web/README.md).

Deux facteurs latents non observés créent des corrélations réalistes :
  - m : maturité sécurité (une PME négligente l'est souvent sur plusieurs plans) ;
  - e : exposition/taille/digitalisation (grande PME, en ligne, données sensibles...).

Le label `incident` N'EST PAS dérivé de REGLES : il est tiré au hasard à partir
d'une probabilité de risque (modèle logistique avec interactions + bruit), pour
que le Random Forest ait quelque chose à apprendre au-delà de la grille de règles.
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from questionnaire import CODES, QUESTIONS  # noqa: E402

# Utilité de chaque réponse : (constante, pente sur le facteur latent), dans l'ordre des réponses.
# Facteur "m" = maturité, "e" = exposition.
PROFIL_REPONSES = {
    "Q1": ("m", [(1.2, 1.0), (-0.3, -0.7), (-0.6, -0.4)]),
    "Q2": ("m", [(-0.5, 1.2), (0.2, 0.0), (-0.8, -1.0)]),
    "Q3": ("m", [(0.9, 0.9), (0.0, 0.0)]),
    "Q4": ("m", [(-0.6, 1.0), (0.0, 0.0)]),
    "Q5": ("e", [(0.2, 0.6), (0.0, 0.0)]),
    "Q6": ("m", [(-1.0, 1.0), (0.0, 0.0)]),
    "Q7": ("m", [(0.0, 1.1), (0.3, 0.1), (-0.5, -0.9)]),
    "Q8": ("m", [(-0.3, 1.0), (0.4, 0.1), (-0.2, -0.9)]),
    "Q9": ("m", [(-0.2, 0.9), (0.2, -0.7), (0.0, 0.0)]),
    "Q10": ("m", [(0.8, 0.8), (0.0, 0.0)]),
    "Q11": ("m", [(-0.2, 0.9), (0.4, -0.4)]),
    "Q12": ("m", [(-0.4, 1.0), (0.0, -0.3), (0.0, -0.6)]),
    "Q13": ("m", [(0.0, 0.3), (0.0, 0.8), (0.2, -0.8)]),
    "Q14": ("e", [(0.3, -1.0), (0.2, 0.0), (-0.2, 1.0)]),
    "Q15": ("e", [(0.2, -0.9), (0.3, 0.1), (-0.3, 0.9)]),
    "Q16": ("e", [(0.2, -0.8), (0.3, 0.0), (-0.4, 0.9)]),
    "Q17": ("m", [(-0.8, 1.2), (0.1, 0.2), (0.2, -0.9)]),
    "Q18": ("e", [(0.4, -0.8), (0.2, 0.2), (-0.5, 0.9)]),
}

# Contribution de chaque réponse au log-odds d'incident (hypothèses d'expert).
# Q15 (impact d'une panne) n'influence pas la probabilité d'incident, seulement sa gravité.
EFFETS = {
    "Q1": {"Non": 0.9, "Je ne sais pas": 0.6},
    "Q2": {"Non": 0.9, "Oui, occasionnelles": 0.35},
    "Q3": {"Non": 0.7},
    "Q4": {"Non": 0.8},
    "Q5": {"Oui": 0.25},
    "Q6": {"Non": 0.3},
    "Q7": {"Non / rarement": 0.7, "Oui, manuellement": 0.25},
    "Q8": {"Non": 0.5, "Protégé mais non séparé": 0.2},
    "Q9": {"Non": 0.35},
    "Q10": {"Non": 0.3},
    "Q11": {"Oui, librement": 0.35},
    "Q12": {"Non": 0.4, "Pas de procédure": 0.4},
    "Q13": {"Oui, sans contrat spécifique": 0.3},
    "Q14": {"Oui, fortement": 0.4, "Partiellement": 0.15},
    "Q16": {"Oui, beaucoup": 0.3, "Oui, quelques-unes": 0.1},
    "Q17": {"Non": 0.3},
    "Q18": {"Plus de 20": 0.3, "6 à 20": 0.15},
}
INTERCEPT = -4.1


def _sigmoid(x):
    return 1.0 / (1.0 + np.exp(-x))


def generer(n: int = 8000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    latents = {"m": rng.normal(0, 1, n), "e": rng.normal(0, 1, n)}

    cols = {}
    for code in CODES:
        facteur, params = PROFIL_REPONSES[code]
        reponses = QUESTIONS[code]["reponses"]
        assert len(params) == len(reponses), code
        util = np.column_stack([a + b * latents[facteur] for a, b in params])
        p = np.exp(util - util.max(axis=1, keepdims=True))
        p /= p.sum(axis=1, keepdims=True)
        idx = (rng.random(n)[:, None] > p.cumsum(axis=1)).sum(axis=1).clip(0, len(reponses) - 1)
        cols[code] = np.array(reponses, dtype=object)[idx]
    df = pd.DataFrame(cols)[CODES]

    z = np.full(n, INTERCEPT)
    for code, effets in EFFETS.items():
        for rep, poids in effets.items():
            z += np.where(df[code] == rep, poids, 0.0)
    # Interactions (effets non linéaires que le RF peut capter, pas les règles seules)
    z += np.where((df.Q1 != "Oui") & (df.Q2 == "Non"), 0.8, 0)                # ransomware sans reprise
    z += np.where((df.Q5 == "Oui") & (df.Q3 == "Non"), 0.7, 0)                # cloud + mots de passe partagés
    z += np.where((df.Q4 == "Non") & (df.Q3 == "Non"), 0.4, 0)                # phishing + comptes partagés
    z += np.where((df.Q16 == "Oui, beaucoup") & (df.Q17 == "Non"), 0.6, 0)    # données sensibles en clair
    z += np.where((df.Q7 == "Non / rarement") & (df.Q1 != "Oui"), 0.5, 0)     # failles + pas d'antivirus
    z -= np.where((df.Q6 == "Oui") & (df.Q2 == "Oui, automatiques"), 0.3, 0)  # bonne résilience
    z += rng.normal(0, 0.6, n)  # facteurs non observés (secteur, hasard...)

    df["proba_risque"] = _sigmoid(z).round(4)
    df["incident"] = (rng.random(n) < df["proba_risque"]).astype(int)
    return df


if __name__ == "__main__":
    out = Path(__file__).resolve().parent / "donnees_pme_synthetiques.csv"
    d = generer()
    d.to_csv(out, index=False, encoding="utf-8")
    print(f"{len(d)} profils écrits dans {out}")
    print(f"Taux d'incident : {d.incident.mean():.1%}")
