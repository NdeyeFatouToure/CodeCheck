# CodeCheck — Backend API (FastAPI + MySQL)

Socle backend du projet **CodeCheck** (Hackathon ISI — Génie Logiciel).

## Prérequis (MySQL — ex. Laragon)
1. Démarrer **MySQL** dans Laragon.
2. Créer la base une seule fois :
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

## Lancer les tests

```bash
pytest -v
```

## Organisation des branches Git
- `main` : socle FastAPI + MySQL/SQLAlchemy + contrat API + Mocks
- `feat/sandbox` : exécution isolée Docker (`--network none`, `--read-only`, `pytest`, `probe.py`)
- `feat/analysis` : analyse statique Python avec `ast` (+ `radon`/`ruff`)
- `feat/scoring` : formule de note fixe (40 % tests + 30 % questions + 30 % défi) + flags
- `feat/llm` : intégration Gemini API (JSON structuré + Pydantic) + fallback
