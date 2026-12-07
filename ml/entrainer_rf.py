"""Entraînement et évaluation d'un Random Forest de prédiction du risque d'incident.

Usage : python ml/entrainer_rf.py
Produit : ml/modele_rf.joblib, ml/importances.csv
"""
import sys
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import brier_score_loss, roc_auc_score
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))
from generer_donnees import generer  # noqa: E402
from questionnaire import CODES, PROFILS_DEMO, REGLES, regle_declenchee  # noqa: E402

NIVEAUX = [(0.25, "Faible"), (0.45, "Moyen"), (1.01, "Élevé")]
POIDS = {"Haute": 2, "Moyenne": 1}


def niveau(p: float) -> str:
    return next(n for seuil, n in NIVEAUX if p < seuil)


def score_regles(ligne) -> int:
    """Baseline : poids des règles déclenchées (Haute=2, Moyenne=1)."""
    return sum(POIDS.get(r["priorite"], 0) for r in REGLES if regle_declenchee(r, ligne))


def construire_modele() -> Pipeline:
    pre = ColumnTransformer([("oh", OneHotEncoder(handle_unknown="ignore"), CODES)])
    rf = RandomForestClassifier(random_state=42, class_weight="balanced", n_jobs=-1)
    return Pipeline([("pre", pre), ("rf", rf)])


def main():
    df = generer(n=8000, seed=42)
    X, y = df[CODES], df["incident"]
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
    print(f"Taux d'incident : {y.mean():.1%} sur {len(df)} profils, {len(CODES)} questions")

    grille = {
        "rf__n_estimators": [200, 400],
        "rf__max_depth": [6, 10, None],
        "rf__min_samples_leaf": [5, 20],
    }
    gs = GridSearchCV(construire_modele(), grille, scoring="roc_auc", cv=5, n_jobs=-1)
    gs.fit(X_tr, y_tr)
    modele = gs.best_estimator_

    proba = modele.predict_proba(X_te)[:, 1]
    base = X_te.apply(score_regles, axis=1)

    print("Meilleurs hyperparamètres :", gs.best_params_)
    print(f"AUC CV (train)          : {gs.best_score_:.3f}")
    print(f"AUC test Random Forest  : {roc_auc_score(y_te, proba):.3f}")
    print(f"AUC test baseline règles: {roc_auc_score(y_te, base):.3f}")
    print(f"AUC test oracle (proba vraie, plafond théorique): "
          f"{roc_auc_score(y_te, df.loc[X_te.index, 'proba_risque']):.3f}")
    print(f"Brier score RF          : {brier_score_loss(y_te, proba):.3f}")

    noms = modele.named_steps["pre"].get_feature_names_out()
    imp = (pd.Series(modele.named_steps["rf"].feature_importances_, index=noms)
           .sort_values(ascending=False))
    imp.to_csv(ICI / "importances.csv", header=["importance"])
    print("\nTop 8 variables (importance) :")
    print(imp.head(8).round(3).to_string())

    joblib.dump(modele, ICI / "modele_rf.joblib")
    print("\nRisque estimé sur les profils de démonstration :")
    for nom, rep in PROFILS_DEMO.items():
        p = modele.predict_proba(pd.DataFrame([rep])[CODES])[0, 1]
        print(f"  {p:4.0%} ({niveau(p):6}) {nom}")


if __name__ == "__main__":
    main()
