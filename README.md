# TradeX — Simulated Stock Paper-Trading Platform

Everything for TradeX is now organized in one unified workspace:

```text
tradex/
├── docker-compose.yml     <-- Launches PostgreSQL, Redis, Java Spring Boot & Python ADK together
├── tradex-backend/        <-- Core Modular Monolith (Java 21 + Spring Boot 3.3.4, port 8080)
├── tradex-ai-python/      <-- Google ADK Agentic AI Sidecar (Python + FastAPI, port 8000)
└── tradex-frontend/       <-- React + TypeScript + Tailwind CSS UI (port 5173)
```

## How the Unified Backend Works

* **Single Entry Point (`http://localhost:8080`)**: The frontend and Postman only talk to Spring Boot on port `8080`.
* **Python Google ADK AI Gateway (`/api/ai/**`)**:
  - Spring Boot forwards all `/api/ai/**` requests (chat, SSE streaming, and conversation history) directly to `tradex-ai-python` (`port 8000`) via `PythonAdkBridgeService`.
  - Run both `tradex-backend` (`8080`) and `tradex-ai-python` (`8000`) so AI endpoints are active.

## Option 1: Run Entire Backend Stack with Docker Compose
```powershell
cd C:\Users\Tarun\.gemini\antigravity\scratch\tradex
docker compose up --build
```

## Option 2: Run Manually (IntelliJ + VS Code)
1. **PostgreSQL & Redis**: Ensure Postgres (`tradex_db`) and Redis (`6379`) are running.
2. **Java Backend (IntelliJ IDEA)**: Open `tradex/tradex-backend` and run `TradeXApplication` (`8080`).
3. **Python Google ADK Agent (VS Code)**: Open `tradex/tradex-ai-python` and run `uvicorn app.main:app --reload --port 8000`.
4. **React Frontend**: Open `tradex/tradex-frontend` and run `npm run dev` (`5173`).
