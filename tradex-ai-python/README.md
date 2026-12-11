# TradeX Python Google ADK Agentic AI Sidecar (`port 8000`)

This is a **FastAPI + Google Agent Development Kit (`google-adk`)** microservice that runs alongside the core Java Spring Boot backend (`tradex-backend` on `port 8080`).

## Architecture & Security

1. **Zero-Trust Identity Delegation:** The client passes its Spring Boot JWT (`Authorization: Bearer <token>`) to this service.
2. **Backend Verification:** `TradeXBackendClient.verify_user()` verifies the token via `GET http://localhost:8080/api/auth/me`.
3. **Google ADK `LlmAgent` + `Runner` + `ToolContext`:**
   - The `auth_header` is stored safely inside ADK session state (`tool_context.state["auth_header"]`).
   - ADK automatically injects `tool_context: ToolContext` into our read-only tools (`get_portfolio_summary`, `get_user_holdings`, `get_stock_details`, `get_wallet_balance`, `get_order_history`, `search_tradex_knowledge`) without exposing `tool_context` to the LLM.
4. **Offline Demo Fallback:** If `GEMINI_API_KEY` is not set, it still connects to Spring Boot and returns live read-only summaries.

## Setup & Run

### Option A: Local Python (Requires Python 3.11+)
```bash
cd tradex-ai-python
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

### Option B: Docker
```bash
cd tradex-ai-python
docker build -t tradex-ai-python .
docker run -p 8000:8000 -e TRADEX_BACKEND_URL=http://host.docker.internal:8080 -e GEMINI_API_KEY=your_gemini_key tradex-ai-python
```
