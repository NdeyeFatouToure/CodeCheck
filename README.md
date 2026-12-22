# CodeCheck

Projet **CodeCheck** (Hackathon ISI — Génie Logiciel).

## Structure du dépôt
- `backend/` : API FastAPI + MySQL (SQLAlchemy) + TP1 + repos de démo + tests `pytest`
- `frontend/` : interface React *(à venir sur branche frontend)*

## Démarrer le backend en local
1. Démarrer **MySQL** (ex. Laragon) et créer la base :
   ```sql
   CREATE DATABASE IF NOT EXISTS codecheck CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Lancer l'API :
   ```bash
   cd backend
   python -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements.txt
   copy ..\.env.example .env
   uvicorn app.main:app --reload
   ```
   Ouvrir Swagger UI : `http://localhost:8000/docs`

## Lancer les tests
```bash
cd backend
pytest -v
```
