import os
import sys
import tempfile
from pathlib import Path

# Base SQLite temporaire si ce fichier est lance seul
if "app.config" not in sys.modules:
    _db = Path(tempfile.gettempdir()) / "codecheck_test_auth.db"
    _db.unlink(missing_ok=True)
    os.environ["DATABASE_URL"] = f"sqlite:///{_db}"

PASSWORD = "test-only-password"
os.environ["DEMO_TEACHER_PASSWORD"] = PASSWORD

from fastapi.testclient import TestClient  # noqa: E402

from app.auth import github_oauth  # noqa: E402
from app.auth.security import hash_password, verify_password  # noqa: E402
from app.main import app  # noqa: E402


def _login(client, email):
    res = client.post("/api/auth/teacher/login", json={"email": email, "password": PASSWORD})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_password_hash():
    stored = hash_password("abc")
    assert verify_password("abc", stored)
    assert not verify_password("abd", stored)


def test_teacher_login_and_isolation():
    with TestClient(app) as client:
        diop = _login(client, "prof.diop@isi.sn")
        ndiaye = _login(client, "prof.ndiaye@isi.sn")
        assert client.get("/api/auth/me", headers=diop).json()["role"] == "teacher"
        assert client.get("/api/submissions?assignment_id=tp1", headers=diop).status_code == 200
        assert client.get("/api/submissions?assignment_id=tp1", headers=ndiaye).status_code == 403
        assert client.get("/api/submissions", headers=ndiaye).json() == []

        sub = client.post(
            "/api/submissions",
            json={"assignment_id": "tp1", "repo_url": "https://github.com/demo/bon", "student_name": "X"},
        ).json()["submission_id"]
        report = client.get(f"/api/submissions/{sub}/report", headers=diop).json()
        assert client.get(f"/api/submissions/{sub}/report", headers=ndiaye).status_code == 403
        res = client.post(
            f"/api/reports/{report['report_id']}/validate",
            json={"decision": "approved"},
            headers=ndiaye,
        )
        assert res.status_code == 403


def test_github_login_creates_student(monkeypatch):
    monkeypatch.setenv("GITHUB_CLIENT_ID", "fake-id")
    monkeypatch.setattr(github_oauth, "fetch_github_profile", lambda code: {"id": 42, "login": "octo"})
    with TestClient(app) as client:
        res = client.get("/api/auth/github/login", follow_redirects=False)
        assert res.status_code == 302
        state = res.cookies["github_oauth_state"]
        assert client.get("/api/auth/github/callback?code=x&state=faux").status_code == 400
        res = client.get(f"/api/auth/github/callback?code=x&state={state}", follow_redirects=False)
        token = res.headers["location"].split("token=")[1]
        headers = {"Authorization": f"Bearer {token}"}
        assert client.get("/api/auth/me", headers=headers).json()["role"] == "student"
        assert client.get("/api/submissions", headers=headers).status_code == 403
        assert client.post("/api/reports/x/validate", json={"decision": "approved"}, headers=headers).status_code == 403


def test_invalid_token_and_demo_disabled(monkeypatch):
    monkeypatch.setenv("AUTH_DEMO_FALLBACK", "false")
    with TestClient(app) as client:
        assert client.get("/api/auth/me", headers={"Authorization": "Bearer faux"}).status_code == 401
        assert client.post("/api/auth/demo-student").status_code == 404
