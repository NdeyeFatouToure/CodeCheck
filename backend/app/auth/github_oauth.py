"""Connexion GitHub OAuth 2.0 : toujours le role student."""
import os
import secrets
import uuid
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.security import create_access_token
from app.config import FRONTEND_ORIGIN
from app.db.database import get_db
from app.db.models import User

router = APIRouter(prefix="/api/auth/github", tags=["Auth"])
STATE_COOKIE = "github_oauth_state"


def _redirect_uri() -> str:
    return os.getenv("GITHUB_REDIRECT_URI") or "http://localhost:8000/api/auth/github/callback"


@router.get("/login")
def github_login():
    client_id = os.getenv("GITHUB_CLIENT_ID")
    if not client_id:
        raise HTTPException(status_code=503, detail="Connexion GitHub non configurée.")
    state = secrets.token_urlsafe(24)
    query = urlencode(
        {"client_id": client_id, "redirect_uri": _redirect_uri(), "scope": "read:user", "state": state}
    )
    response = RedirectResponse(f"https://github.com/login/oauth/authorize?{query}", status_code=302)
    response.set_cookie(STATE_COOKIE, state, max_age=600, httponly=True, samesite="lax")
    return response


def fetch_github_profile(code: str) -> dict:
    """Echange le code contre un token, lit le profil. Le token n'est jamais stocke."""
    with httpx.Client(timeout=10) as client:
        token_res = client.post(
            "https://github.com/login/oauth/access_token",
            data={
                "client_id": os.getenv("GITHUB_CLIENT_ID"),
                "client_secret": os.getenv("GITHUB_CLIENT_SECRET"),
                "code": code,
                "redirect_uri": _redirect_uri(),
            },
            headers={"Accept": "application/json"},
        )
        token_res.raise_for_status()
        token = token_res.json().get("access_token")
        if not token:
            raise HTTPException(status_code=400, detail="Code GitHub refusé ou expiré.")
        user_res = client.get("https://api.github.com/user", headers={"Authorization": f"Bearer {token}"})
        user_res.raise_for_status()
        return user_res.json()


@router.get("/callback")
def github_callback(request: Request, code: str = "", state: str = "", db: Session = Depends(get_db)):
    expected = request.cookies.get(STATE_COOKIE, "")
    if not state or not expected or not secrets.compare_digest(state.encode(), expected.encode()):
        raise HTTPException(status_code=400, detail="State OAuth invalide.")
    if not code:
        raise HTTPException(status_code=400, detail="Autorisation GitHub annulée.")
    try:
        profile = fetch_github_profile(code)
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="GitHub est injoignable.")

    github_id = str(profile["id"])
    user = db.scalar(select(User).where(User.github_id == github_id))
    if user is None:
        user = User(id=str(uuid.uuid4()), role="student", github_id=github_id, username=profile["login"])
        db.add(user)
    user.username = profile["login"]
    user.avatar_url = profile.get("avatar_url")
    db.commit()

    token = create_access_token(user.id, user.role)
    response = RedirectResponse(f"{FRONTEND_ORIGIN}/auth/callback?token={token}", status_code=302)
    response.delete_cookie(STATE_COOKIE)
    return response
