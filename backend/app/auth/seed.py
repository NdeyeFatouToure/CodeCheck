"""Cree les 2 enseignants de demo et leurs classes."""
import os
import uuid

from sqlalchemy import select

from app.auth.security import hash_password
from app.db.database import SessionLocal
from app.db.models import Classe, User

DEMO_TEACHERS = [
    ("prof.diop@isi.sn", "Prof. Diop", "L3GL-ISI"),
    ("prof.ndiaye@isi.sn", "Prof. Ndiaye", "L2GL-ISI"),
]


def seed_demo_teachers() -> None:
    # Sans DEMO_TEACHER_PASSWORD, les comptes existent mais la connexion est impossible
    password = os.getenv("DEMO_TEACHER_PASSWORD")
    with SessionLocal() as db:
        for email, name, code in DEMO_TEACHERS:
            teacher = db.scalar(select(User).where(User.email == email))
            if teacher is None:
                teacher = User(id=str(uuid.uuid4()), role="teacher", username=name, email=email)
                db.add(teacher)
                db.flush()
            if password and not teacher.password_hash:
                teacher.password_hash = hash_password(password)
            if db.get(Classe, code) is None:
                db.add(Classe(code=code, teacher_id=teacher.id))
                db.flush()
        db.commit()
