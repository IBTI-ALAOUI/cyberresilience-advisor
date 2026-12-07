"""API de démonstration (Vercel) : même questionnaire, mêmes règles et même modèle que la version Spring Boot.

Le moteur de règles est le portage Python de MoteurRecommandation.java ; le Random Forest est évalué
avec numpy à partir des arbres exportés (modele_rf.npz), sans scikit-learn ni pandas.
L'historique des diagnostics est conservé par le navigateur : ce serveur ne stocke rien.
"""
import json
import math
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Optional

import numpy as np
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from pydantic import BaseModel

DATA = Path(__file__).parent / "data"

# ---------- questionnaire et règles ----------
REF = json.loads((DATA / "questionnaire.json").read_text(encoding="utf-8"))
QUESTIONS = REF["questions"]
QMAP = {q["code"]: q for q in QUESTIONS}
REGLES = REF["regles"]
POIDS = {"Haute": 20, "Moyenne": 10}
ORDRE = {"Haute": 0, "Moyenne": 1, "Basse": 2}

_max_groupe = {}
for _r in REGLES:
    _max_groupe[_r["groupe"]] = max(_max_groupe.get(_r["groupe"], 0), POIDS.get(_r["priorite"], 5))
PENALITE_MAX = sum(_max_groupe.values())

DOMAINES = []
for _q in QUESTIONS:
    if _q["bloc"] == "Pratiques" and _q["categorie"] not in DOMAINES:
        DOMAINES.append(_q["categorie"])


def valider(profil: Dict[str, str]):
    erreurs = []
    for q in QUESTIONS:
        val = profil.get(q["code"])
        if val is None:
            erreurs.append(f"Réponse manquante pour {q['code']} ({q['texte']})")
        elif val not in q["reponses"]:
            erreurs.append(f"Réponse invalide pour {q['code']} : '{val}' (attendu parmi {q['reponses']})")
    return erreurs


def generer(profil: Dict[str, str]):
    recs = []
    for r in REGLES:
        if all(profil[code] in rep for code, rep in r["si"].items()):
            recs.append({"texte": r["recommandation"], "priorite": r["priorite"],
                         "reference": r["reference"], "categorie": r["categorie"]})
    if not recs:
        return [{"texte": REF["messageToutFavorable"], "priorite": "Info",
                 "reference": REF["referenceToutFavorable"], "categorie": "Général"}]
    recs.sort(key=lambda x: ORDRE.get(x["priorite"], 99))  # tri stable, comme en Java
    return recs


def score(recs):
    if len(recs) == 1 and recs[0]["texte"] == REF["messageToutFavorable"]:
        return 100
    penalite = sum(POIDS.get(r["priorite"], 5) for r in recs)
    return max(5, math.floor(100.0 * (1.0 - penalite / PENALITE_MAX) + 0.5))


def posture(s):
    return "Bonne Posture" if s >= 80 else "À Améliorer" if s >= 60 else "Posture Vulnérable"


def categories(recs):
    cats = {d: {"categorie": d, "score": 100, "statut": "BON"} for d in DOMAINES}
    for r in recs:
        c = cats.get(r["categorie"])
        if c is None:
            continue
        if r["priorite"] == "Haute":
            c["score"], c["statut"] = min(c["score"], 35), "CRITIQUE"
        else:
            c["score"] = min(c["score"], 62)
            if c["statut"] != "CRITIQUE":
                c["statut"] = "ATTENTION"
    return list(cats.values())


# ---------- Random Forest (inférence numpy) ----------
_M = np.load(DATA / "modele_rf.npz")
_LEFT, _RIGHT, _FEAT = _M["left"], _M["right"], _M["feat"]
_THR, _PROB, _OFF = _M["thr"], _M["prob"], _M["offsets"]
_CODES = [str(c) for c in _M["codes"]]
_CATS = [str(s).split(";") for s in _M["categories"]]
_DECAL = np.cumsum([0] + [len(c) for c in _CATS])


def risque(profil: Dict[str, str]):
    x = np.zeros(int(_DECAL[-1]), dtype=np.float32)
    for i, code in enumerate(_CODES):
        x[_DECAL[i] + _CATS[i].index(profil[code])] = 1.0
    total = 0.0
    n_arbres = len(_OFF) - 1
    for t in range(n_arbres):
        off = int(_OFF[t])
        node = 0
        while _LEFT[off + node] != -1:
            node = _LEFT[off + node] if x[_FEAT[off + node]] <= _THR[off + node] else _RIGHT[off + node]
        total += float(_PROB[off + node])
    p = total / n_arbres
    niveau = "Faible" if p < 0.25 else "Moyen" if p < 0.45 else "Élevé"
    return round(p, 4), niveau


# ---------- API ----------
app = FastAPI(title="CyberResilience Advisor (démo Vercel)")


class EvaluationRequest(BaseModel):
    nomPme: Optional[str] = None
    reponses: Dict[str, str] = {}


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/questions")
def questions():
    return QUESTIONS


@app.get("/api/profils-demo")
def profils_demo():
    return REF["profilsDemo"]


@app.post("/api/evaluations")
def evaluer(req: EvaluationRequest):
    erreurs = valider(req.reponses)
    if erreurs:
        return JSONResponse(status_code=400, content={"message": "Profil invalide : " + " ; ".join(erreurs)})
    recs = generer(req.reponses)
    s = score(recs)
    p, niveau = risque(req.reponses)
    nom = (req.nomPme or "").strip() or None
    return {
        "id": int(time.time() * 1000),
        "nomPme": nom,
        "date": datetime.now(timezone.utc).isoformat(),
        "reponses": req.reponses,
        "score": s,
        "niveauPosture": posture(s),
        "recommandations": recs,
        "categories": categories(recs),
        "risqueMl": p,
        "niveauRisqueMl": niveau,
    }
