from typing import Protocol


class LLMClient(Protocol):
    """Port Hexagonal : permet de brancher Gemini, Groq, Ollama ou Fallback sans toucher au coeur."""

    def format_question(
        self, code_snippet: str, raw_prompt: str, computed_answer: str
    ) -> dict: ...

    def generate_explanation(self, report_facts: dict) -> str: ...
