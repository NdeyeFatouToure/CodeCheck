import json
import logging
from pathlib import Path
from sqlalchemy.orm import Session

from app.analysis.ast_analyzer import analyze_python_source
from app.db.database import SessionLocal
from app.db.models import Assignment, Question, Submission
from app.languages.base import LanguageAdapter
from app.languages.mock_python import MockPythonAdapter
from app.llm.base import LLMClient
from app.llm.fallback import FallbackLLMClient
from app.questions.generator import generate_qlc_questions

logger = logging.getLogger("codecheck.orchestrator")

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "queued": {"testing", "failed"},
    "testing": {"analyzing", "failed"},
    "analyzing": {"ready", "failed"},
    "ready": set(),
    "failed": set(),
}


def get_language_adapter() -> LanguageAdapter:
    # Sur main : MockPythonAdapter. Sur feat/sandbox : branchement de PythonDockerAdapter.
    return MockPythonAdapter()


def get_llm_client() -> LLMClient:
    # Sur main : FallbackLLMClient. Sur feat/llm : branchement de GeminiLLMClient.
    return FallbackLLMClient()


def transition_status(submission: Submission, new_status: str, error_msg: str | None = None) -> None:
    allowed = ALLOWED_TRANSITIONS.get(submission.status, set())
    if new_status not in allowed:
        raise ValueError(f"Transition interdite : {submission.status} -> {new_status}")
    submission.status = new_status
    if error_msg:
        submission.error_message = error_msg


def process_submission_pipeline(submission_id: str, session_factory=SessionLocal) -> None:
    """Pipeline asynchrone (BackgroundTasks) : queued -> testing -> analyzing -> ready/failed."""
    adapter = get_language_adapter()
    llm = get_llm_client()

    with session_factory() as db:  # Nouvelle session DB dediee a la tache de fond
        sub: Submission | None = db.get(Submission, submission_id)
        if not sub:
            return
        assignment: Assignment | None = db.get(Assignment, sub.assignment_id)
        if not assignment:
            transition_status(sub, "failed", f"TP introuvable : {sub.assignment_id}")
            db.commit()
            return

        try:
            # 1. Execution des tests publics
            transition_status(sub, "testing")
            db.commit()

            test_res = adapter.run_tests(sub.repo_url, Path(assignment.public_tests_path))
            sub.tests_passed = test_res.get("passed", 0)
            sub.tests_total = test_res.get("total", 0)
            sub.tests_raw_json = json.dumps(test_res, ensure_ascii=False)

            if test_res.get("status") != "ok":
                transition_status(sub, "failed", test_res.get("error") or "Échec d'exécution des tests.")
                db.commit()
                return

            # 2. Sauvegarde snapshot + Analyse AST + Generation des 3 QLC
            transition_status(sub, "analyzing")
            db.commit()

            snapshot = adapter.fetch_source_snapshot(sub.repo_url, assignment.challenge_target_file)
            sub.source_code_snapshot = snapshot

            try:
                functions = analyze_python_source(snapshot, assignment.challenge_target_file)
            except SyntaxError as exc:
                transition_status(sub, "failed", f"Erreur de syntaxe Python : {exc.msg} (ligne {exc.lineno})")
                db.commit()
                return

            if not functions:
                transition_status(sub, "failed", "Aucune fonction Python analysable trouvée dans le dépôt.")
                db.commit()
                return

            generated = generate_qlc_questions(
                repo_url=sub.repo_url,
                target_file=assignment.challenge_target_file,
                source_code=snapshot,
                functions=functions,
                adapter=adapter,
                llm=llm,
            )

            for q_data in generated:
                db.add(Question(submission_id=sub.id, **q_data))

            transition_status(sub, "ready")
            db.commit()
            logger.info("Submission %s ready (%d questions)", sub.id, len(generated))

        except Exception as exc:
            logger.exception("Pipeline error for submission %s", submission_id)
            if sub.status not in {"ready", "failed"}:
                transition_status(sub, "failed", f"Erreur interne contrôlée : {exc}")
                db.commit()
