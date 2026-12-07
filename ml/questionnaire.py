"""Chargement du questionnaire partagé avec le backend Spring Boot (questionnaire.json)."""
import json
from pathlib import Path

CHEMIN = (Path(__file__).resolve().parent.parent / "web" / "backend" / "src" / "main"
          / "resources" / "questionnaire.json")

with open(CHEMIN, encoding="utf-8") as f:
    _REF = json.load(f)

QUESTIONS = {q["code"]: q for q in _REF["questions"]}
CODES = [q["code"] for q in _REF["questions"]]
REGLES = _REF["regles"]
PROFILS_DEMO = {p["nom"]: p["reponses"] for p in _REF["profilsDemo"]}


def regle_declenchee(regle: dict, profil) -> bool:
    return all(profil[code] in reponses for code, reponses in regle["si"].items())
