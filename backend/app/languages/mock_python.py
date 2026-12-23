from pathlib import Path

from app.config import DEMO_REPOS_DIR
from app.sandbox.repo_fetcher import ALLOWED_LOCAL_DEMOS, RepoFetchError


# Mode simulation strict : autorise UNIQUEMENT les 3 depots locaux de demo
# (local://bon, local://copie_ia, local://casse). Toute autre URL est refusee
# pour eviter de renvoyer de faux resultats sur un depot GitHub reel ou inexistant.
class MockPythonAdapter:
    supports_server_side_cases = False

    def checkout_repo(self, repo_url: str) -> Path:
        cleaned = repo_url.strip()
        if not cleaned.startswith("local://"):
            raise RepoFetchError(
                "Mode simulation actif (LANGUAGE_ADAPTER=mock) : seuls les dépôts de démo "
                "local://bon, local://copie_ia et local://casse sont autorisés. "
                "Activez LANGUAGE_ADAPTER=docker pour analyser un vrai dépôt GitHub."
            )
        demo_name = cleaned.removeprefix("local://").strip("/")
        if demo_name not in ALLOWED_LOCAL_DEMOS:
            raise RepoFetchError(
                f"Dépôt local de démo inconnu : `{demo_name}`. "
                f"Valeurs autorisées : {', '.join(sorted(ALLOWED_LOCAL_DEMOS))}."
            )
        demo_path = DEMO_REPOS_DIR / demo_name
        if not demo_path.exists():
            raise RepoFetchError(f"Dépôt local de démo introuvable : {demo_name}")
        return demo_path

    def cleanup_repo(self, repo_dir: Path | None) -> None:
        # En mode mock on pointe sur demo_repos/ : on ne supprime rien
        return None

    def fetch_source_snapshot(self, repo_dir: Path, target_file: str) -> str:
        demo_file = repo_dir / Path(target_file).name
        if not demo_file.exists():
            raise FileNotFoundError(
                f"Fichier `{target_file}` introuvable dans le dépôt de démo `{repo_dir.name}`."
            )
        return demo_file.read_text(encoding="utf-8")

    def run_tests(self, repo_dir: Path, tests_dir: Path) -> dict:
        if repo_dir.name == "casse":
            return {
                "status": "timeout",
                "passed": 0,
                "failed": 0,
                "total": 4,
                "error": "Délai d'exécution dépassé (30s) : boucle infinie détectée dans la sandbox.",
                "test_errors": [],
            }
        if repo_dir.name == "triche":
            return {
                "status": "ok",
                "passed": 0,
                "failed": 4,
                "total": 4,
                "error": None,
                "test_errors": [
                    {
                        "test": "test_anti_triche",
                        "file": "stats.py",
                        "line": None,
                        "error": "Sortie anormale du processus (tentative de sortie anticipée os._exit).",
                    }
                ],
            }
        return {"status": "ok", "passed": 4, "failed": 0, "total": 4, "error": None, "test_errors": []}

    def call_function(self, repo_dir: Path, target_file: str, func_name: str, args: list) -> dict:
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
        args_display = ", ".join(repr(a) for a in args)
        return {
            "ok": True,
            "value": "[10, 15]",
            "exception": None,
            "evidence": f"{func_name}({args_display}) -> [10, 15]",
        }

    def run_challenge_tests(self, modified_code: str, target_file: str, hidden_tests_dir: Path) -> dict:
        has_none_filter = "is not None" in modified_code or "!= None" in modified_code
        has_value_error = "ValueError" in modified_code
        if has_none_filter and has_value_error:
            return {"status": "ok", "passed": 4, "total": 4}
        if has_none_filter or has_value_error:
            return {"status": "ok", "passed": 2, "total": 4}
        return {"status": "ok", "passed": 0, "total": 4}
