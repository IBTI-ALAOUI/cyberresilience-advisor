# CyberResilience Advisor — Spring Boot + React

Version finale du projet. Trois composants :

| Dossier | Rôle | Port |
|---|---|---|
| `backend/` | API Spring Boot 3 (moteur de règles porté en Java, historique en PostgreSQL) | 8080 |
| `frontend/` | React + Vite (Accueil, Évaluation, Résultats, Suivi) | 5173 |
| `ml-service/` | Micro-service FastAPI qui charge `../ml/modele_rf.joblib` (Random Forest) | 8000 |

## Lancement (4 terminaux)

```bash
# 0. (une fois) entraîner le modèle si ml/modele_rf.joblib n'existe pas
python ml/entrainer_rf.py
```
```bash
# 1. PostgreSQL (port 5433 pour éviter un conflit avec une instance locale sur 5432)
cd web && docker compose up -d
```
```bash
# 2. Service ML
cd web/ml-service && pip install -r requirements.txt && uvicorn service:app --port 8000
```
```bash
# 3. Backend (Java 21+)
cd web/backend && ./mvnw spring-boot:run
```
```bash
# 4. Frontend
cd web/frontend && npm install && npm run dev
```

Ouvrir http://localhost:5173.

## Questionnaire (18 questions)

Source unique : `backend/src/main/resources/questionnaire.json`, lue par le backend Java **et** par le pipeline ML Python (`ml/questionnaire.py`).
- 14 questions « Pratiques » (les 6 initiales + 8 issues des 12 bonnes pratiques du guide) : elles déclenchent les règles et comptent dans le score.
- 4 questions « Contexte » (dépendance à Internet, impact d'une panne, données sensibles, taille) : elles ne donnent pas de recommandation seules mais affinent le risque IA et certaines règles (ex. chiffrement).
- Pour ajouter/modifier une question ou une règle : éditer le JSON, puis relancer `python ml/generer_donnees.py` ; **ajouter aussi la question dans `PROFIL_REPONSES`/`EFFETS` de `ml/generer_donnees.py`** et réentraîner (`python ml/entrainer_rf.py`).
- Score : pénalités des recommandations (Haute 20, Moyenne 10) rapportées au pire cas possible, plancher à 5.
- Les références du guide des nouvelles règles citent la section (§) sans numéro de page.

## Notes
- Si le service ML est arrêté, l'application fonctionne quand même (sans le score de risque IA).
- `ML_URL=` (vide) désactive l'appel ML ; `DB_URL`, `DB_USER`, `DB_PASSWORD` configurent la base.
- Tests backend : `./mvnw test` (H2 en mémoire, aucun serveur requis).
- API : `GET /api/questions`, `GET /api/profils-demo`, `POST /api/evaluations`, `GET /api/evaluations`, `GET /api/evaluations/{id}`.
- Le Random Forest est entraîné sur des données **synthétiques** (voir `ml/generer_donnees.py`) ; à recalibrer avec de vraies réponses de PME.
