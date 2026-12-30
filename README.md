# TradeX — Simulated Stock Paper-Trading Platform

**Live Demo:** [https://tradex-frontend-kappa.vercel.app](https://tradex-frontend-kappa.vercel.app)

**TradeX** is a full-stack simulated stock paper-trading platform, built for practicing equity trading, order management, portfolio analytics, and AI-assisted market research using virtual money (`₹1,00,000` starter balance).

All stock prices, wallet balances, orders, and trades in TradeX are simulated for educational and demonstration purposes. No real money or real brokerage transactions are involved.

---

## Tech Stack

- **Backend:** Java 21, Spring Boot 3.3.4, Spring Web, Spring Data JPA, Hibernate, Spring Security, Spring Validation, Spring Mail, Spring Cache, Spring Data Redis, Spring WebSocket (STOMP), JJWT, OAuth2 JOSE
- **Database:** PostgreSQL 16
- **Caching & Messaging:** Redis 7 (Cache-Aside & Pub/Sub)
- **AI Sidecar:** Python 3.11+, FastAPI, Google Agent Development Kit (`google-adk`), Gemini API
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, STOMP WebSockets, Axios, React Router
- **Containerization & Cloud Deployment:** Docker, Docker Compose, Render Blueprint (`render.yaml`), Vercel (Frontend SPA), Neon (Managed PostgreSQL 16), Upstash (Managed TLS Redis)

---

## How Each Technology Is Used in TradeX

- **Spring Boot (Modular Monolith Backend):** Powers the core REST APIs across authentication, simulated stock market, watchlists, virtual wallet, trading engine, holdings/portfolio P&L, immutable audit ledger, and role-based admin management.
- **PostgreSQL & Hibernate JPA (Financial Consistency & Concurrency):** Serves as the single source of truth for users, wallets, holdings, orders, trades, and double-entry ledger records. Uses `BigDecimal` precision, optimistic (`@Version`) and pessimistic (`PESSIMISTIC_WRITE`) locking, transactional ledger enforcement (`Propagation.MANDATORY`), and database-enforced `Idempotency-Key` uniqueness to prevent double-spending and duplicate orders under concurrent requests.
- **Spring Security, JWT, Email OTP, Google OAuth & reCAPTCHA v3:** Secures endpoints using stateless JWT access and refresh tokens, BCrypt password hashing, `ROLE_USER`/`ROLE_ADMIN` authorization, anti-IDOR resource-ownership checks, optional 6-digit email OTP verification (with brute-force lockout and resend cooldown), cryptographic Google ID Token login/signup via JWKS, and invisible Google reCAPTCHA v3 score/action validation.
- **Redis & STOMP WebSockets (Caching & Real-Time Updates):** Implements Cache-Aside (`@Cacheable`) with TTLs and `@CacheEvict` invalidation for stock details and user watchlists. Uses a scheduled market simulator (`@Scheduled`) and Spring application events to match pending limit orders and publish price ticks via Redis Pub/Sub to WebSocket/STOMP subscribers (`/topic/market-ticks` and `/topic/trades`).
- **Python FastAPI + Google ADK (Read-Only AI Assistant):** Runs as an isolated AI sidecar behind Spring Boot (`/api/ai/**`) with Server-Sent Events (SSE) streaming. Verifies the caller's Spring Boot JWT and delegates read-only tools via ADK `ToolContext` to analyze stocks, holdings, portfolio P&L, and order history without exposing write or trading actions.
- **React, TypeScript & Tailwind CSS (Frontend):** Provides the full paper-trading web interface including landing, login/registration, optional 6-digit email OTP verification, Google Sign-In/Sign-Up, invisible reCAPTCHA v3, Axios JWT refresh handling, live STOMP WebSocket market ticks, Recharts stock and portfolio charts, watchlists, idempotent buy/sell order execution, virtual wallet and ledger views, read-only AI assistant chat (with SSE streaming), notifications, profile, and role-based admin controls.
- **Docker & Cloud Deployment:** Packages the Spring Boot backend (multi-stage Maven/JRE build) and Python AI service alongside PostgreSQL and Redis for local Docker Compose, and deploys live across Vercel (`tradex-frontend`), Render Docker Blueprint (`tradex-backend` & `tradex-ai-python`), Neon PostgreSQL (direct TCP), and Upstash Redis (`rediss://` TLS).
