# CodeCheck

Projet **CodeCheck** — Hackathon Agents IA ISI 2026.

> **Principe :** L'IA mène l'entretien. Le code exécuté dit qui a raison. L'enseignant décide.

CodeCheck aide les enseignants à vérifier si un étudiant comprend réellement le code qu'il rend, grâce à une exécution isolée dans Docker (`--network none`, `--read-only`, sans privilèges), une comparaison des résultats côté serveur, un questionnement ciblé fondé sur des preuves d'exécution et une validation finale par l'enseignant.

---

## Structure du dépôt

- `backend/` : API FastAPI, SQLAlchemy (MySQL / MariaDB / SQLite en test), sandbox Docker (`docker/Dockerfile.runner`, `docker/probe.py`), agents, générateur de questions, TP d'exemple (`assignments/tp1`, `assignments/tp2`), dépôts de démo hors-ligne (`demo_repos/`) et suite `pytest`.
- `frontend/` : interface React + TypeScript (Vite) pour les étudiants (soumission, suivi, questions, défi chronométré, rapport) et les enseignants (espace classe, création de TP, inspection manuelle du code cloné, validation).

---

## Démarrage en mode réel (Docker + Gemini + MySQL)

### 1. Base de données MySQL / MariaDB
Démarrez MySQL (ex. Laragon ou Docker) puis créez la base :
```sql
CREATE DATABASE IF NOT EXISTS codecheck CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Construire l'image Docker de la sandbox (obligatoire pour le mode réel)
```bash
cd backend/docker
docker build -f Dockerfile.runner -t codecheck-runner:latest .
```
Les exécutions de code étudiant tournent dans un conteneur éphémère avec :
- `--network none` (aucun accès réseau),
- `--read-only` + `--tmpfs /tmp` limité,
- `--user 1000:1000` (non-root),
- `--memory 256m --cpus 0.5 --pids-limit 64`,
- timeout strict avec suppression forcée du conteneur.

### 3. Configurer `backend/.env`
Copiez `.env.example` vers `backend/.env` (ne jamais commiter `.env`) :
```bash
copy .env.example backend\.env
```
Variables clés pour le mode réel :
- `DATABASE_URL=mysql+pymysql://root:@127.0.0.1:3306/codecheck`
- `LANGUAGE_ADAPTER=docker` *(recommandé ; en mode `mock`, seuls `local://bon`, `local://copie_ia` et `local://casse` sont acceptés)*
- `LLM_PROVIDER=gemini` et `GEMINI_API_KEY=<votre_cle_google_ai_studio>`
- `GEMINI_MODEL=gemini-3.5-flash-lite`
- `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` *(optionnel, pour la connexion étudiant GitHub OAuth)*
- `TEACHER_INVITE_CODE=<code_secret_ecole>` *(protège la création de comptes enseignants)*

### 4. Démarrer le backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate      # Linux/macOS : source .venv/bin/activate
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Documentation interactive API : `http://localhost:8000/docs`

### 5. Démarrer le frontend
```bash
cd frontend
npm install
npm run dev
```
Interface web : `http://localhost:5173`

---

## Mode secours hors-ligne (sans internet)
Si le réseau est coupé lors d'une démonstration, les dépôts locaux `local://bon`, `local://copie_ia` et `local://casse` fonctionnent aussi dans la vraie sandbox Docker (`LANGUAGE_ADAPTER=docker`).
En mode `LANGUAGE_ADAPTER=mock`, tout dépôt GitHub externe est explicitement refusé pour garantir qu'aucune analyse n'est simulée à l'insu de l'utilisateur.

---

## Lancer les tests
```bash
cd backend
python -m pytest -v
```
```bash
cd frontend
npx tsc --noEmit
npm run build
```
