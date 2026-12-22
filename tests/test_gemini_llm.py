from types import SimpleNamespace
from unittest.mock import MagicMock

from app.llm.fallback import FallbackLLMClient
from app.llm.gemini import (
    FALLBACK_DISTRACTORS,
    FormattedQuestion,
    GeminiLLMClient,
    _build_safe_choices,
)


def _make_client_with_mock_response(
    side_effect=None,
    return_value=None,
    fallback: FallbackLLMClient | None = None,
) -> tuple[GeminiLLMClient, MagicMock, FallbackLLMClient]:
    """Cree un GeminiLLMClient sans appel reseau ni SDK reel."""
    wrapped_fallback = fallback or MagicMock(wraps=FallbackLLMClient())
    client = GeminiLLMClient(api_key="", fallback=wrapped_fallback)

    generate_mock = MagicMock(side_effect=side_effect, return_value=return_value)
    client._client = SimpleNamespace(models=SimpleNamespace(generate_content=generate_mock))
    client._types = SimpleNamespace(GenerateContentConfig=lambda **kwargs: kwargs)
    return client, generate_mock, wrapped_fallback


def test_missing_api_key_uses_fallback(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    fallback = MagicMock(wraps=FallbackLLMClient())
    client = GeminiLLMClient(fallback=fallback)

    q = client.format_question("def f(): return 1", "Que renvoie f() ?", "1")
    assert q["text"] == "Que renvoie f() ?"
    assert q["correct_answer"] == "1"
    assert len(q["choices"]) == 4
    assert len(set(q["choices"])) == 4
    assert "1" in q["choices"]
    fallback.format_question.assert_called_once()

    facts = {"scores": {"tests": 40.0, "questions": 0.0, "challenge": 0.0}, "flags": []}
    explanation = client.generate_explanation(facts)
    assert isinstance(explanation, str) and explanation.strip()
    fallback.generate_explanation.assert_called_once_with(facts)


def test_network_error_uses_fallback():
    client, generate_mock, fallback = _make_client_with_mock_response(
        side_effect=ConnectionError("Wi-Fi disconnected")
    )

    result = client.format_question("def f(): pass", "Que renvoie f() ?", "None")
    generate_mock.assert_called_once()
    fallback.format_question.assert_called_once()
    assert result["correct_answer"] == "None"
    assert len(result["choices"]) == 4
    assert len(set(result["choices"])) == 4
    assert "None" in result["choices"]


def test_http_429_quota_error_uses_fallback():
    client, generate_mock, fallback = _make_client_with_mock_response(
        side_effect=RuntimeError("HTTP 429: Resource exhausted / quota exceeded")
    )

    result = client.format_question("def f(): return 42", "Que renvoie f() ?", "42")
    generate_mock.assert_called_once()
    fallback.format_question.assert_called_once()
    assert result["correct_answer"] == "42"
    assert len(result["choices"]) == 4
    assert len(set(result["choices"])) == 4
    assert "42" in result["choices"]


def test_valid_gemini_response_returns_expected_structure():
    parsed = FormattedQuestion(
        text="Quelle valeur retourne `moyenne([10, 14, 16])` ?",
        distractors=["12.0", "14.0", "15.0"],
    )
    client, generate_mock, fallback = _make_client_with_mock_response(
        return_value=SimpleNamespace(parsed=parsed, text=None)
    )

    result = client.format_question(
        "def moyenne(notes): return sum(notes) / len(notes)",
        "Que renvoie moyenne([10, 14, 16]) ?",
        "13.33",
    )

    generate_mock.assert_called_once()
    fallback.format_question.assert_not_called()
    assert set(result.keys()) == {"text", "choices", "correct_answer"}
    assert result["text"] == "Quelle valeur retourne `moyenne([10, 14, 16])` ?"
    assert result["correct_answer"] == "13.33"
    assert len(result["choices"]) == 4
    assert len(set(result["choices"])) == 4
    assert "13.33" in result["choices"]
    assert {"12.0", "14.0", "15.0"}.issubset(set(result["choices"]))


def test_valid_json_text_response_is_parsed_with_pydantic():
    raw_json = (
        '{"text": "Que retourne la fonction ?", '
        '"distractors": ["1", "2", "3"]}'
    )
    client, _, fallback = _make_client_with_mock_response(
        return_value=SimpleNamespace(parsed=None, text=raw_json)
    )

    result = client.format_question("def g(): return 4", "Que renvoie g() ?", "4")
    fallback.format_question.assert_not_called()
    assert result["text"] == "Que retourne la fonction ?"
    assert result["correct_answer"] == "4"
    assert result["choices"] == ["4", "1", "2", "3"]


def test_computed_answer_is_strictly_unchanged():
    answer = "ZeroDivisionError"
    parsed = FormattedQuestion(
        text="Question reformulée",
        distractors=["0", "None", "ValueError"],
    )
    client, _, _ = _make_client_with_mock_response(
        return_value=SimpleNamespace(parsed=parsed, text=None)
    )

    result = client.format_question("def m(n): return sum(n)/len(n)", "m([]) ?", answer)
    assert result["correct_answer"] == answer
    assert answer in result["choices"]


def test_duplicates_and_answer_in_distractors_are_removed():
    parsed = FormattedQuestion(
        text="Question avec doublons",
        distractors=["13.33", " 13.33 ", "12.0", "12.0", "  ", "14.0", "15.0"],
    )
    client, _, fallback = _make_client_with_mock_response(
        return_value=SimpleNamespace(parsed=parsed, text=None)
    )

    result = client.format_question("def m(n): pass", "m([10, 14, 16]) ?", "13.33")
    fallback.format_question.assert_not_called()
    assert result["choices"] == ["13.33", "12.0", "14.0", "15.0"]
    assert len(result["choices"]) == 4
    assert len(set(result["choices"])) == 4


def test_missing_distractors_are_completed_to_four_unique_choices():
    parsed = FormattedQuestion(
        text="Question avec un seul distracteur",
        distractors=["42"],
    )
    client, _, fallback = _make_client_with_mock_response(
        return_value=SimpleNamespace(parsed=parsed, text=None)
    )

    result = client.format_question("def f(): return 10", "Que renvoie f() ?", "10")
    fallback.format_question.assert_not_called()
    assert result["correct_answer"] == "10"
    assert len(result["choices"]) == 4
    assert len(set(result["choices"])) == 4
    assert "10" in result["choices"]
    assert "42" in result["choices"]


def test_computed_answer_matching_fallback_distractor_keeps_four_unique_choices():
    for answer in FALLBACK_DISTRACTORS:
        choices = _build_safe_choices(answer, [answer, f" {answer} "])
        assert len(choices) == 4
        assert len(set(choices)) == 4
        assert choices.count(answer) == 1

        fallback_result = FallbackLLMClient().format_question("def f(): pass", "f() ?", answer)
        assert len(fallback_result["choices"]) == 4
        assert len(set(fallback_result["choices"])) == 4
        assert fallback_result["correct_answer"] == answer
        assert fallback_result["choices"].count(answer) == 1


def test_empty_or_invalid_gemini_response_uses_fallback():
    invalid_responses = [
        SimpleNamespace(parsed=None, text=""),
        SimpleNamespace(parsed=None, text="   "),
        SimpleNamespace(parsed=None, text="{invalid json"),
        SimpleNamespace(parsed=FormattedQuestion.model_construct(text="   ", distractors=["1", "2", "3"]), text=None),
    ]

    for bad_response in invalid_responses:
        client, _, fallback = _make_client_with_mock_response(return_value=bad_response)
        result = client.format_question("def f(): return 5", "Que renvoie f() ?", "5")
        fallback.format_question.assert_called_once()
        assert result["correct_answer"] == "5"
        assert len(result["choices"]) == 4
        assert len(set(result["choices"])) == 4
        assert "5" in result["choices"]


def test_generate_explanation_falls_back_on_error_and_empty_text():
    facts = {
        "scores": {"tests": 40.0, "questions": 0.0, "challenge": 0.0, "total": 40.0},
        "flags": ["tests_ok_but_low_understanding"],
    }

    client_err, _, fallback_err = _make_client_with_mock_response(
        side_effect=TimeoutError("timeout after 10s")
    )
    explanation_err = client_err.generate_explanation(facts)
    fallback_err.generate_explanation.assert_called_once_with(facts)
    assert "40.0" in explanation_err

    client_empty, _, fallback_empty = _make_client_with_mock_response(
        return_value=SimpleNamespace(text="   ")
    )
    explanation_empty = client_empty.generate_explanation(facts)
    fallback_empty.generate_explanation.assert_called_once_with(facts)
    assert "40.0" in explanation_empty
