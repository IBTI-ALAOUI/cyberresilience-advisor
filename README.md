# CyberResilience Advisor

Système de recommandation IA pour le renforcement de la cyber-résilience des PME.
Stage PFA (juillet – août 2026) au CMRPI, Espace Maroc Cyberconfiance.

Une PME répond à 18 questions et obtient un score sur 100, des actions classées par priorité
(chacune liée au guide de bonnes pratiques CMRPI/AUSIM) et une estimation du risque d’incident.

![Page d’accueil](docs/ui_accueil.png)

![Résultats d’un diagnostic](docs/ui_resultats_haut.png)

## Architecture

![Architecture](docs/arch_nouvelle.png)

| Dossier | Rôle | Port |
|---|---|---|
| `web/frontend/` | Interface React + Vite | 5173 |
| `web/backend/` | API Spring Boot 3 : moteur de 19 règles, historique PostgreSQL | 8080 |
| `web/ml-service/` | Service FastAPI : modèle Random Forest | 8000 |
| `ml/` | Données simulées, entraînement et modèle | |
| `web/vercel-deploy/` | Variante préparée pour Vercel | |

## Lancer le projet

Prérequis : Docker, Java 21 ou plus, Python et Node.js.
Depuis la racine du dépôt, chaque commande dans son propre terminal :

```bash
cd web && docker compose up -d
```

```bash
cd web/ml-service && pip install -r requirements.txt && uvicorn service:app --port 8000
```

```bash
cd web/backend && ./mvnw spring-boot:run
```

Sous Windows, remplacer `./mvnw` par `.\mvnw.cmd`.

```bash
cd web/frontend && npm install && npm run dev
```

Puis ouvrir http://localhost:5173. Plus de détails dans [web/README.md](web/README.md).

## Tests

```bash
cd web/backend && ./mvnw test
```

Les tests utilisent une base en mémoire : ni Docker ni PostgreSQL ne sont nécessaires.

## Limite

Le modèle Random Forest est entraîné sur des **données simulées** (AUC 0,869). Il doit encore
être vérifié avec les réponses de vraies PME.

## Première version

Le prototype Streamlit et son moteur à 7 règles sont dans le dépôt
[moteur-recommandation-cybersecurite](https://github.com/IBTI-ALAOUI/moteur-recommandation-cybersecurite).

## Auteure

Ibtissam Alaoui — FST Marrakech.
Encadrantes : Pr. Mehdia Ajana (CMRPI) et Pr. Sara Qassimi (FST).
