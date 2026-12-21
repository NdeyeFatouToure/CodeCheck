"""Moteur de notation 100 % deterministe (le LLM ne touche JAMAIS a la note)."""

WEIGHT_TESTS = 40.0
WEIGHT_QUESTIONS = 30.0
WEIGHT_CHALLENGE = 30.0


def compute_scores(
    tests_passed: int,
    tests_total: int,
    questions_correct: int,
    questions_total: int,
    challenge_passed: int,
    challenge_total: int,
) -> dict:
    score_tests = round(WEIGHT_TESTS * (tests_passed / tests_total), 1) if tests_total > 0 else 0.0
    score_questions = (
        round(WEIGHT_QUESTIONS * (questions_correct / questions_total), 1)
        if questions_total > 0
        else 0.0
    )
    score_challenge = (
        round(WEIGHT_CHALLENGE * (challenge_passed / challenge_total), 1)
        if challenge_total > 0
        else 0.0
    )
    score_total = round(score_tests + score_questions + score_challenge, 1)

    flags: list[str] = []
    if score_tests >= 32.0 and (score_questions + score_challenge) < 25.0:
        flags.append("tests_ok_but_low_understanding")
    if tests_total == 0:
        flags.append("no_tests_executed")

    return {
        "scores": {
            "tests": score_tests,
            "questions": score_questions,
            "challenge": score_challenge,
            "total": score_total,
        },
        "flags": flags,
        "formula": "0.40*tests + 0.30*questions + 0.30*challenge",
    }
