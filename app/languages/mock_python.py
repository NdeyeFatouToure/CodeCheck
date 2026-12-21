from pathlib import Path

from app.config import DEMO_REPOS_DIR


class MockPythonAdapter:
    """Adapter de developpement sur main : permet de tester toute l'API sans Docker.
    Sera remplace par PythonDockerAdapter sur la branche feat/sandbox.
    """

    def _pick_demo_file(self, repo_url: str, target_file: str) -> Path:
        lower = repo_url.lower()
        if "casse" in lower:
            return DEMO_REPOS_DIR / "casse" / target_file
        if "copie_ia" in lower:
            return DEMO_REPOS_DIR / "copie_ia" / target_file
        return DEMO_REPOS_DIR / "bon" / target_file

    def fetch_source_snapshot(self, repo_url: str, target_file: str) -> str:
        demo_file = self._pick_demo_file(repo_url, target_file)
        if demo_file.exists():
            return demo_file.read_text(encoding="utf-8")
        return "def moyenne(notes):\n    return sum(notes) / len(notes)\n"

    def run_tests(self, repo_url: str, tests_dir: Path) -> dict:
        if "casse" in repo_url.lower():
            return {
                "status": "timeout",
                "passed": 0,
                "failed": 0,
                "total": 4,
                "error": "Délai d'exécution dépassé (15s) : boucle infinie détectée dans la sandbox.",
            }
        return {"status": "ok", "passed": 4, "failed": 0, "total": 4, "error": None}

    def call_function(self, repo_url: str, target_file: str, func_name: str, args: list) -> dict:
        if func_name == "moyenne" and args == [[]]:
            return {
                "ok": False,
                "value": None,
                "exception": "ZeroDivisionError",
                "evidence": "moyenne([]) -> ZeroDivisionError",
            }
        if func_name == "moyenne" and args == [[10, 14, 16]]:
            return {
                "ok": True,
                "value": "13.33",
                "exception": None,
                "evidence": "moyenne([10, 14, 16]) -> 13.33",
            }
        return {
            "ok": True,
            "value": "[10, 15]",
            "exception": None,
            "evidence": f"{func_name}({args}) -> [10, 15]",
        }

    def run_challenge_tests(self, modified_code: str, target_file: str, hidden_tests_dir: Path) -> dict:
        # Simulation simple sur main : verifie la presence de ValueError et du filtrage de None.
        # Sur feat/sandbox, les vrais tests caches pytest tournent dans Docker.
        has_none_filter = "is not None" in modified_code or "!= None" in modified_code
        has_value_error = "ValueError" in modified_code
        if has_none_filter and has_value_error:
            return {"status": "ok", "passed": 4, "total": 4}
        if has_none_filter or has_value_error:
            return {"status": "ok", "passed": 2, "total": 4}
        return {"status": "ok", "passed": 0, "total": 4}
