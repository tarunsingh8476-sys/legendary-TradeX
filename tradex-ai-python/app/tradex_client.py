from typing import Any, Dict, Optional
import httpx
from fastapi import HTTPException, status
from app.config import settings


class TradeXBackendClient:
    """
    HTTP client that talks to the Spring Boot core trading backend (port 8080).
    Always forwards the caller's JWT Authorization header so Spring Security
    enforces authentication and resource ownership.
    """

    def __init__(self, base_url: str = settings.tradex_backend_url) -> None:
        normalized = base_url.strip().rstrip("/")
        if normalized and not normalized.startswith(("http://", "https://")):
            if "." not in normalized and ":" not in normalized and normalized != "localhost":
                normalized = f"{normalized}.onrender.com"
            normalized = f"https://{normalized}"
        self.base_url = normalized

    async def verify_user(self, auth_header: Optional[str]) -> Dict[str, Any]:
        if not auth_header or not auth_header.startswith("Bearer "):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Missing or invalid Authorization Bearer token",
            )

        async with httpx.AsyncClient(timeout=25.0) as client:
            try:
                resp = await client.get(
                    f"{self.base_url}/api/auth/me",
                    headers={"Authorization": auth_header},
                )
            except httpx.RequestError as exc:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail=f"TradeX Java backend unreachable at {self.base_url}: {exc}",
                )

        if resp.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired JWT token",
            )

        payload = resp.json()
        return payload.get("data", {})

    def get_sync(self, path: str, auth_header: Optional[str] = None, params: Optional[Dict[str, Any]] = None) -> Any:
        """Synchronous GET helper used inside LangGraph/LangChain tool execution."""
        headers = {}
        if auth_header:
            headers["Authorization"] = auth_header

        with httpx.Client(timeout=25.0) as client:
            resp = client.get(f"{self.base_url}{path}", headers=headers, params=params)
            if resp.status_code >= 400:
                try:
                    msg = resp.json().get("message", resp.text)
                except Exception:
                    msg = resp.text
                return {"error": True, "status": resp.status_code, "message": msg}
            return resp.json().get("data")


backend_client = TradeXBackendClient()
