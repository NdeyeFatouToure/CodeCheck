# CodeCheck — Backend API (FastAPI + MySQL)

Moteur backend du projet **CodeCheck** (Hackathon ISI — Génie Logiciel).

## Prérequis (MySQL — ex. Laragon)
1. Démarrer **MySQL** dans Laragon.
2. Créer la base vide une seule fois :
   ```sql
   CREATE DATABASE IF NOT EXISTS codecheck CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

## Lancer le projet en local

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

Ouvrir Swagger UI : `http://localhost:8000/docs`

## Lancer les tests automatiques

```bash
pytest -v
```

## Organisation des branches Git
- `main` : socle FastAPI + MySQL/SQLAlchemy + AST + Scoring fixe 40/30/30 + Mocks (ce dépôt)
- `feat/sandbox` : exécution isolée Docker (`--network none`, `--read-only`, `pytest`, `probe.py`)
- `feat/llm` : intégration Gemini API (JSON structuré + Pydantic) + fallback
- `feat/quality` : suggestions refactorisation (`ruff`, `radon`)
