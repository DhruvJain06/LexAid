import os
from typing import Generator, Iterator
from dotenv import load_dotenv

load_dotenv()


class LLMClient:
    """Cerebras API client wrapper supporting streaming and non-streaming calls."""

    def __init__(self):
        api_key = os.getenv("CEREBRAS_API_KEY")
        if not api_key:
            raise ValueError("CEREBRAS_API_KEY environment variable not set.")
        from cerebras.cloud.sdk import Cerebras
        self.client = Cerebras(api_key=api_key)
        self.model = "llama3.1-8b"

    def stream(self, messages: list[dict], temperature: float = 0.3) -> Iterator[str]:
        """Stream tokens from Cerebras. Yields token strings."""
        response = self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            temperature=temperature,
            stream=True,
        )
        for chunk in response:
            delta = chunk.choices[0].delta
            if delta and delta.content:
                yield delta.content

    def complete(self, messages: list[dict], temperature: float = 0.3) -> str:
        """Non-streaming completion. Returns full response string."""
        response = self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            temperature=temperature,
            stream=False,
        )
        return response.choices[0].message.content or ""


# Singleton instance
_client_instance: LLMClient | None = None


def get_llm_client() -> LLMClient:
    global _client_instance
    if _client_instance is None:
        _client_instance = LLMClient()
    return _client_instance
