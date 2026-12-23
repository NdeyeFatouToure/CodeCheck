"""Evaluateur de cas de test cote serveur (note infalsifiable — Etape 4).

Principe fondamental :
- Le conteneur Docker execute UNIQUEMENT la fonction de l'etudiant via probe.py.
- Les valeurs attendues n'entrent JAMAIS dans le conteneur.
- La comparaison (obtenu == attendu) se fait strictement sur le serveur hote.
- Un depot falsifie qui ecrit /tmp/report.json ou appelle os._exit(0) obtient 0/N.
"""

import ast
import json
import math
import os
import shutil
import tempfile
from pathlib import Path

from app.languages.base import LanguageAdapter


def _parse_python_value(raw: object) -> tuple[bool, object]:
    if not isinstance(raw, str):
        return True, raw
    text = raw.strip()
    try:
        return True, ast.literal_eval(text)
    except (ValueError, SyntaxError):
        pass
    try:
        return True, json.loads(text)
    except (ValueError, TypeError):
        pass
    return False, text


def values_match(probe_result: dict, expected: object, is_exception: bool = False) -> bool:
    """Compare de maniere deterministe le resultat de la sonde avec la valeur attendue."""
    if is_exception:
        return (
            not probe_result.get("ok")
            and str(probe_result.get("exception") or "").strip() == str(expected).strip()
        )

    if not probe_result.get("ok"):
        return False

    actual_raw = probe_result.get("value")
    if str(actual_raw).strip() == str(expected).strip():
        return True

    ok_a, val_a = _parse_python_value(actual_raw)
    ok_e, val_e = _parse_python_value(expected)

    if ok_a and ok_e:
        # Comparaison numerique avec tolerance (ex. 13.33 vs 13.3333 ou 15 vs 15.0)
        if (
            isinstance(val_a, (int, float))
            and isinstance(val_e, (int, float))
            and not isinstance(val_a, bool)
            and not isinstance(val_e, bool)
        ):
            return math.isclose(float(val_a), float(val_e), rel_tol=1e-2, abs_tol=1e-2)
        if val_a == val_e:
            return True

    # Comparaison chaine sans guillemets repr (ex. "'Très bien'" vs "Très bien")
    if isinstance(actual_raw, str) and isinstance(expected, str):
        if actual_raw.strip().strip("'\"") == expected.strip().strip("'\""):
            return True

    return False


def evaluate_cases_server_side(
    adapter: LanguageAdapter,
    repo_dir: Path,
    target_file: str,
    cases: list[dict],
) -> dict:
    """Execute chaque cas dans la sandbox via call_function (run_probe) et compare cote serveur."""
    if not cases:
        return {"status": "ok", "passed": 0, "failed": 0, "total": 0, "error": None, "test_errors": []}

    passed = 0
    failed = 0
    timeouts = 0
    test_errors: list[dict] = []

    for idx, case in enumerate(cases, start=1):
        func_name = str(case.get("function") or "").strip()
        args = case.get("args")
        if not isinstance(args, list):
            args = []
        expected = case.get("expected")
        is_exc = bool(case.get("is_exception", False))
        case_name = str(case.get("name") or f"cas_{idx}_{func_name}")

        probe = adapter.call_function(repo_dir, target_file, func_name, args)
        if not probe.get("ok") and probe.get("exception") == "TimeoutError":
            timeouts += 1

        if values_match(probe, expected, is_exception=is_exc):
            passed += 1
        else:
            failed += 1
            got = probe.get("value") if probe.get("ok") else probe.get("exception")
            expected_label = f"exception {expected}" if is_exc else repr(expected)
            test_errors.append(
                {
                    "test": case_name,
                    "file": Path(target_file).name,
                    "line": None,
                    "error": f"{func_name}({', '.join(repr(a) for a in args)}) : attendu {expected_label}, obtenu {got}",
                }
            )

    if timeouts == len(cases) and passed == 0:
        return {
            "status": "timeout",
            "passed": 0,
            "failed": failed,
            "total": len(cases),
            "error": "Délai d'exécution dépassé : boucle infinie probable dans le code soumis.",
            "test_errors": test_errors,
        }

    return {
        "status": "ok",
        "passed": passed,
        "failed": failed,
        "total": len(cases),
        "error": None,
        "test_errors": test_errors,
    }


def evaluate_hidden_cases_server_side(
    adapter: LanguageAdapter,
    modified_code: str,
    target_file: str,
    hidden_cases: list[dict],
) -> dict:
    """Evalue le code modifie du defi via run_probe + comparaison serveur (ZERO fuite de logs)."""
    safe_name = Path(target_file).name
    if safe_name != target_file or not safe_name.endswith(".py"):
        raise ValueError(f"Nom de fichier cible invalide : {target_file}")

    tmp_dir = Path(tempfile.mkdtemp(prefix="codecheck_chal_cases_"))
    try:
        try:
            os.chmod(tmp_dir, 0o755)
        except OSError:
            pass
        target_path = tmp_dir / safe_name
        target_path.write_text(modified_code, encoding="utf-8")
        try:
            os.chmod(target_path, 0o644)
        except OSError:
            pass

        result = evaluate_cases_server_side(adapter, tmp_dir, safe_name, hidden_cases)
        # Securite : ne renvoie JAMAIS les valeurs attendues ni les messages d'erreur des tests caches
        return {
            "status": result.get("status", "ok"),
            "passed": result.get("passed", 0),
            "total": result.get("total", len(hidden_cases)),
        }
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
