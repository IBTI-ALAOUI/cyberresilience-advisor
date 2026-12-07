"""Micro-service FastAPI qui expose le Random Forest entraîné (ml/modele_rf.joblib).

Lancement : uvicorn service:app --port 8000
"""
import sys
from pathlib import Path
from typing import Dict

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException

ML_DIR = Path(__file__).resolve().parents[2] / "ml"
sys.path.insert(0, str(ML_DIR))
from questionnaire import CODES  # noqa: E402  (même questionnaire que le backend)

MODELE = ML_DIR / "modele_rf.joblib"
NIVEAUX = [(0.25, "Faible"), (0.45, "Moyen"), (1.01, "Élevé")]

app = FastAPI(title="CyberResilience ML service")
modele = joblib.load(MODELE)


def niveau(p: float) -> str:
    return next(n for seuil, n in NIVEAUX if p < seuil)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/predict")
def predict(reponses: Dict[str, str]):
    manquants = [c for c in CODES if c not in reponses]
    if manquants:
        raise HTTPException(422, f"Réponses manquantes : {manquants}")
    p = float(modele.predict_proba(pd.DataFrame([{c: reponses[c] for c in CODES}]))[0, 1])
    return {"risque": round(p, 4), "niveau": niveau(p)}
