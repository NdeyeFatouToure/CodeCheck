from app.scoring.engine import compute_scores


def test_copie_ia_scenario_scores_40_with_flag():
    result = compute_scores(
        tests_passed=4,
        tests_total=4,
        questions_correct=0,
        questions_total=3,
        challenge_passed=0,
        challenge_total=4,
    )

    assert result["scores"] == {
        "tests": 40.0,
        "questions": 0.0,
        "challenge": 0.0,
        "total": 40.0,
    }
    assert result["flags"] == ["tests_ok_but_low_understanding"]
    assert result["formula"] == "40/30/30"


def test_perfect_scenario_scores_100_without_flags():
    result = compute_scores(
        tests_passed=4,
        tests_total=4,
        questions_correct=3,
        questions_total=3,
        challenge_passed=4,
        challenge_total=4,
    )

    assert result["scores"] == {
        "tests": 40.0,
        "questions": 30.0,
        "challenge": 30.0,
        "total": 100.0,
    }
    assert result["flags"] == []
    assert result["formula"] == "40/30/30"


def test_no_tests_executed_sets_flag():
    result = compute_scores(
        tests_passed=0,
        tests_total=0,
        questions_correct=2,
        questions_total=3,
        challenge_passed=2,
        challenge_total=4,
    )

    assert result["scores"] == {
        "tests": 0.0,
        "questions": 20.0,
        "challenge": 15.0,
        "total": 35.0,
    }
    assert result["flags"] == ["no_tests_executed"]


def test_partial_scores_with_rounding():
    result = compute_scores(
        tests_passed=2,
        tests_total=3,
        questions_correct=2,
        questions_total=3,
        challenge_passed=1,
        challenge_total=4,
    )

    assert result["scores"] == {
        "tests": 26.7,
        "questions": 20.0,
        "challenge": 7.5,
        "total": 54.2,
    }
    assert result["flags"] == []


def test_zero_totals_avoid_zero_division():
    all_zero = compute_scores(
        tests_passed=0,
        tests_total=0,
        questions_correct=0,
        questions_total=0,
        challenge_passed=0,
        challenge_total=0,
    )
    assert all_zero["scores"] == {
        "tests": 0.0,
        "questions": 0.0,
        "challenge": 0.0,
        "total": 0.0,
    }
    assert all_zero["flags"] == ["no_tests_executed"]

    no_questions_or_challenge = compute_scores(
        tests_passed=4,
        tests_total=4,
        questions_correct=0,
        questions_total=0,
        challenge_passed=0,
        challenge_total=0,
    )
    assert no_questions_or_challenge["scores"] == {
        "tests": 40.0,
        "questions": 0.0,
        "challenge": 0.0,
        "total": 40.0,
    }
    assert no_questions_or_challenge["flags"] == ["tests_ok_but_low_understanding"]


def test_formula_key_is_40_30_30():
    result = compute_scores(1, 2, 1, 2, 1, 2)
    assert "formula" in result
    assert result["formula"] == "40/30/30"
