import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    tradex_backend_url: str = "http://localhost:8080"
    gemini_api_key: str = "demo-key-not-configured"
    gemini_model: str = "gemini-3.5-flash-lite"
    google_genai_use_vertexai: str = ""
    port: int = 8000

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def resolved_api_key(self) -> str:
        for candidate in (
            os.environ.get("GOOGLE_API_KEY", ""),
            os.environ.get("GEMINI_API_KEY", ""),
            self.gemini_api_key,
        ):
            cleaned = candidate.strip()
            if cleaned and cleaned != "demo-key-not-configured":
                return cleaned
        return ""

    @property
    def is_live_llm_configured(self) -> bool:
        return bool(self.resolved_api_key)

    @property
    def use_vertexai(self) -> bool:
        val = (
            os.environ.get("GOOGLE_GENAI_USE_VERTEXAI", "")
            or self.google_genai_use_vertexai
        ).strip().lower()
        return val in ("true", "1", "yes")


settings = Settings()

if settings.is_live_llm_configured:
    api_key = settings.resolved_api_key
    if os.environ.get("GOOGLE_API_KEY"):
        os.environ["GOOGLE_API_KEY"] = os.environ["GOOGLE_API_KEY"].strip()
    else:
        os.environ["GEMINI_API_KEY"] = api_key

    # Only enable Vertex AI routing if explicitly requested via GOOGLE_GENAI_USE_VERTEXAI=true.
    # Google AI Studio keys (both legacy AIza... and newer AQ.... keys) default to Gemini Developer API.
    if settings.use_vertexai:
        os.environ["GOOGLE_GENAI_USE_VERTEXAI"] = "true"
    else:
        os.environ.pop("GOOGLE_GENAI_USE_VERTEXAI", None)
