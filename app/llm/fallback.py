class FallbackLLMClient:
    """Client deterministe (0 cle API, 0 reseau) : sert de base sur main et de secours en demo."""

    def format_question(
        self, code_snippet: str, raw_prompt: str, computed_answer: str
    ) -> dict:
        candidates = [computed_answer, "None", "0", "ValueError", "TypeError", "[]"]
        choices: list[str] = []
        for item in candidates:
            if item not in choices:
                choices.append(item)
            if len(choices) == 4:
                break
        return {
            "text": raw_prompt,
            "choices": choices,
            "correct_answer": computed_answer,
        }

    def generate_explanation(self, report_facts: dict) -> str:
        scores = report_facts["scores"]
        flags = report_facts.get("flags", [])
        if "tests_ok_but_low_understanding" in flags:
            return (
                f"Les tests automatiques sont réussis ({scores['tests']}/40), mais les résultats "
                f"aux questions de compréhension ({scores['questions']}/30) et au défi ({scores['challenge']}/30) "
                "montrent un écart important. Une vérification orale rapide est recommandée avant validation."
            )
        return (
            f"Score global de {scores['total']}/100 "
            f"(tests : {scores['tests']}/40, questions : {scores['questions']}/30, défi : {scores['challenge']}/30). "
            "Résultats cohérents entre l'exécution du code et la compréhension démontrée."
        )
