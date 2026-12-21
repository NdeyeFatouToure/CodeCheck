import os
import tempfile
from pathlib import Path

# Utilise une base SQLite temporaire dediee aux tests pour ne jamais toucher MySQL en dev
_tmp_db = Path(tempfile.gettempdir()) / "codecheck_test_suite.db"
if _tmp_db.exists():
    _tmp_db.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db}"
os.environ["TEACHER_PIN"] = "2026"

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402


def test_full_student_and_teacher_workflow():
    with TestClient(app) as client:
        # 1. Health & TP1 charge automatiquement
        assert client.get("/health").status_code == 200
        assignments = client.get("/api/assignments").json()
        assert any(a["id"] == "tp1" and a["class_code"] == "L3GL-ISI" for a in assignments)

        # 2. Soumission copie_ia (passe les tests publics, echoue aux questions & defi)
        create_res = client.post(
            "/api/submissions",
            json={
                "assignment_id": "tp1",
                "repo_url": "https://github.com/demo/copie_ia",
                "student_name": "Amadou Test",
            },
        )
        assert create_res.status_code == 200
        sub_id = create_res.json()["submission_id"]

        # 3. Polling : la tache de fond a tourne -> statut ready
        state = client.get(f"/api/submissions/{sub_id}").json()
        assert state["status"] == "ready"
        assert state["tests_passed"] == 4

        # 4. Recuperer les 3 questions : correct_answer ne doit JAMAIS etre exposee !
        questions = client.get(f"/api/submissions/{sub_id}/questions").json()
        assert len(questions) == 3
        for q in questions:
            assert "correct_answer" not in q

        # 5. L'etudiant copie_ia repond faux a toutes les questions
        ans_res = client.post(
            f"/api/submissions/{sub_id}/answers",
            json={"answers": [{"question_id": q["question_id"], "answer": "MAUVAISE_REPONSE"} for q in questions]},
        )
        assert ans_res.status_code == 200
        assert ans_res.json()["correct"] == 0

        # 6. Defi de modification : l'etudiant recupere son snapshot et soumet un code incomplet
        challenge = client.get(f"/api/submissions/{sub_id}/challenge").json()
        assert "def moyenne" in challenge["starter_code"]

        ch_res = client.post(
            f"/api/submissions/{sub_id}/challenge",
            json={"code": challenge["starter_code"]},
        )
        assert ch_res.status_code == 200
        assert ch_res.json()["passed"] is False

        # 7. Rapport : tests=40, questions=0, challenge=0 -> flag tests_ok_but_low_understanding
        report = client.get(f"/api/submissions/{sub_id}/report").json()
        assert report["scores"]["total"] == 40.0
        assert "tests_ok_but_low_understanding" in report["flags"]
        assert all(d["evidence"] for d in report["details"])

        # 8. Enseignant : liste filtree par TP + validation protegee par PIN
        teacher_list = client.get("/api/submissions?assignment_id=tp1").json()
        assert any(item["submission_id"] == sub_id for item in teacher_list)

        # Mauvais PIN -> 403
        bad_pin = client.post(
            f"/api/reports/{report['report_id']}/validate",
            json={"decision": "oral_review_needed", "teacher_note": "A revoir"},
            headers={"X-Teacher-Pin": "0000"},
        )
        assert bad_pin.status_code == 403

        # Bon PIN -> 200
        ok_pin = client.post(
            f"/api/reports/{report['report_id']}/validate",
            json={"decision": "oral_review_needed", "teacher_note": "Convoquer 2 min a l'oral"},
            headers={"X-Teacher-Pin": "2026"},
        )
        assert ok_pin.status_code == 200
        assert ok_pin.json()["teacher_validation"] == "oral_review_needed"


def test_broken_repo_graceful_failure():
    with TestClient(app) as client:
        res = client.post(
            "/api/submissions",
            json={
                "assignment_id": "tp1",
                "repo_url": "https://github.com/demo/casse",
                "student_name": "Moussa Casse",
            },
        )
        assert res.status_code == 200
        sub_id = res.json()["submission_id"]

        state = client.get(f"/api/submissions/{sub_id}").json()
        assert state["status"] == "failed"
        assert "boucle infinie" in (state["error"] or "").lower()
