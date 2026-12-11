import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    tradex_backend_url: str = "http://localhost:8080"
    gemini_api_key: str = "demo-key-not-configured"
    gemini_model: str = "gemini-2.5-flash"
    port: int = 8000

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def is_live_llm_configured(self) -> bool:
        key = (
            self.gemini_api_key
            or os.environ.get("GEMINI_API_KEY", "")
            or os.environ.get("GOOGLE_API_KEY", "")
        ).strip()
        return bool(key and key != "demo-key-not-configured")


settings = Settings()

if settings.is_live_llm_configured and not os.environ.get("GEMINI_API_KEY"):
    os.environ["GEMINI_API_KEY"] = settings.gemini_api_key
