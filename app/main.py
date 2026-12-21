import json
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router as api_router
from app.config import ASSIGNMENTS_DIR, FRONTEND_ORIGIN
from app.db.database import SessionLocal, engine
from app.db.models import Assignment, Base

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
)
logger = logging.getLogger("codecheck")


def seed_default_assignments() -> None:
    """Charge automatiquement les TP presents dans assignments/ (ex: tp1) dans la base."""
    if not ASSIGNMENTS_DIR.exists():
        return

    with SessionLocal() as db:
        for tp_dir in ASSIGNMENTS_DIR.iterdir():
            defi_file = tp_dir / "defi.json"
            if not (tp_dir.is_dir() and defi_file.exists()):
                continue
            cfg = json.loads(defi_file.read_text(encoding="utf-8"))
            if db.get(Assignment, cfg["id"]) is None:
                db.add(
                    Assignment(
                        id=cfg["id"],
                        class_code=cfg["class_code"],
                        teacher_name=cfg["teacher_name"],
                        title=cfg["title"],
                        language=cfg.get("language", "python"),
                        public_tests_path=str((tp_dir / "tests_publics").resolve()),
                        hidden_tests_path=str((tp_dir / "tests_caches").resolve()),
                        challenge_prompt=cfg["challenge_prompt"],
                        challenge_target_file=cfg["challenge_target_file"],
                    )
                )
        db.commit()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed_default_assignments()
    logger.info("CodeCheck API demarree (tables initialisees et TP1 charge).")
    yield


app = FastAPI(
    title="CodeCheck API",
    version="0.1.0",
    description="API d'evaluation de comprehension de code — Hackathon ISI Genie Logiciel.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/health", tags=["System"])
def healthcheck():
    return {"status": "ok", "service": "codecheck-backend"}
