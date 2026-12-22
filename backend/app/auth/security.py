"""Hachage des mots de passe (PBKDF2) et jetons JWT."""
import hashlib
import hmac
import logging
import os
import secrets
from datetime import datetime, timedelta, timezone

import jwt

import app.config  # noqa: F401  (charge le .env)

logger = logging.getLogger("codecheck.auth")

ITERATIONS = 600_000
ALGORITHM = "HS256"
# Utilisee seulement si JWT_SECRET_KEY est vide : les jetons expirent au redemarrage
_EPHEMERAL_KEY = secrets.token_hex(32)


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)
    return f"pbkdf2_sha256${ITERATIONS}${salt.hex()}${key.hex()}"


def verify_password(password: str, stored_hash: str | None) -> bool:
    try:
        scheme, iterations, salt, expected = (stored_hash or "").split("$")
        if scheme != "pbkdf2_sha256":
            return False
        key = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), int(iterations))
        return hmac.compare_digest(key.hex(), expected)
    except ValueError:
        return False


def _secret() -> str:
    key = os.getenv("JWT_SECRET_KEY", "")
    if not key:
        logger.warning("JWT_SECRET_KEY vide : cle temporaire utilisee.")
        return _EPHEMERAL_KEY
    return key


def create_access_token(user_id: str, role: str) -> str:
    now = datetime.now(timezone.utc)
    minutes = int(os.getenv("JWT_EXPIRE_MINUTES") or 240)
    payload = {"sub": user_id, "role": role, "iat": now, "exp": now + timedelta(minutes=minutes)}
    return jwt.encode(payload, _secret(), algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict:
    """Leve jwt.InvalidTokenError si le jeton est faux ou expire."""
    return jwt.decode(token, _secret(), algorithms=[ALGORITHM], options={"require": ["exp", "sub"]})
