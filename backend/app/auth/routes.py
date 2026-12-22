"""Connexion enseignant, profil connecte, depots GitHub et mode demo."""
import os
import uuid

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user, require_student
from app.auth.security import create_access_token, verify_password
from app.db.database import get_db
from app.db.models import User

router = APIRouter(prefix="/api/auth", tags=["Auth"])


class TeacherLogin(BaseModel):
    email: str
    password: str


def _user_out(user: User) -> dict:
    return {"id": user.id, "username": user.username, "role": user.role, "avatar_url": user.avatar_url}


def _token_out(user: User) -> dict:
    return {
        "access_token": create_access_token(user.id, user.role),
        "token_type": "bearer",
        "user": _user_out(user),
    }


@router.post("/teacher/login")
def teacher_login(payload: TeacherLogin, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.strip().lower()))
    if not user or user.role != "teacher" or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect.")
    return _token_out(user)


@router.get("/me")
def me(user: User = Depends(get_current_user)):
    return _user_out(user)


@router.get("/github/repos")
def github_repos(user: User = Depends(require_student)):
    try:
        res = httpx.get(
            f"https://api.github.com/users/{user.username}/repos",
            params={"sort": "updated"},
            timeout=10,
        )
        res.raise_for_status()
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Impossible de lire les dépôts GitHub.")
    return [{"name": r["name"], "url": r["html_url"]} for r in res.json()]


# Plan B hors-ligne : donne uniquement le role student
@router.post("/demo-student")
def demo_student(db: Session = Depends(get_db)):
    if os.getenv("AUTH_DEMO_FALLBACK", "false").lower() != "true":
        raise HTTPException(status_code=404, detail="Mode démo désactivé.")
    user = db.scalar(select(User).where(User.github_id == "demo"))
    if user is None:
        user = User(id=str(uuid.uuid4()), role="student", github_id="demo", username="etudiant-demo")
        db.add(user)
        db.commit()
    return _token_out(user)
