"""Dependances FastAPI compatibles (re-exporte les helpers JWT de app.auth.security)."""

from fastapi import Depends, HTTPException

from app.auth.security import (
    get_optional_user,
    require_teacher,
    require_user as get_current_user,
)
from app.db.models import User


def require_student(user: User = Depends(get_current_user)) -> User:
    if user.role != "student":
        raise HTTPException(status_code=403, detail="Réservé aux étudiants.")
    return user


__all__ = [
    "get_optional_user",
    "get_current_user",
    "require_student",
    "require_teacher",
]
