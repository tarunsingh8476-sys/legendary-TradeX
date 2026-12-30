from datetime import datetime, timezone
from typing import AsyncGenerator, List, Tuple

from google.adk.agents import LlmAgent
from google.adk.events import Event, EventActions
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

from app.config import settings
from app.memory import memory_store
from app.rag import search_knowledge_base
from app.tools import READ_ONLY_TOOLS
from app.tradex_client import backend_client

APP_NAME = "tradex_adk_agent"

DISCLAIMER = (
    "Educational simulation only — TradeX uses simulated market data "
    "and does not provide guaranteed financial advice."
)

SYSTEM_INSTRUCTION = """You are TradeX Agentic AI (powered by Google ADK), an intelligent, educational, and strictly READ-ONLY stock research and portfolio analysis assistant for the TradeX paper-trading platform.

Core Rules:
1. All prices, balances, orders, and trades on TradeX are SIMULATED for paper trading. Always clarify that data is simulated.
2. You are strictly READ-ONLY. You CANNOT place buy/sell orders, cancel orders, deposit, or withdraw money. If asked to perform a trade or money transfer, politely decline and explain how to do it in the TradeX UI.
3. Think step-by-step and call your available tools autonomously whenever the user asks about stocks, portfolio P&L, holdings, wallet balance, orders, or TradeX rules. Never invent numbers.
4. You may call multiple tools in sequence (for example: fetch holdings first, then inspect stock details for the top holding to compare sectors) before writing your final analysis.
5. Never claim AI output is guaranteed financial advice. Keep answers clear, structured, and beginner-friendly.
6. Format responses using clean standard Markdown (bold text, bullet lists, inline code) and avoid raw HTML tags like <span> or <div>."""

root_agent = LlmAgent(
    name="tradex_assistant",
    model=settings.gemini_model,
    description="Read-only TradeX paper-trading research and portfolio analysis assistant.",
    instruction=SYSTEM_INSTRUCTION,
    tools=READ_ONLY_TOOLS,
)

session_service = InMemorySessionService()
runner = Runner(
    app_name=APP_NAME,
    agent=root_agent,
    session_service=session_service,
)


async def _ensure_adk_session(user_email: str, session_id: str, auth_header: str):
    session = None
    try:
        session = await session_service.get_session(
            app_name=APP_NAME,
            user_id=user_email,
            session_id=session_id,
        )
    except Exception:
        session = None

    state_payload = {
        "auth_header": auth_header,
        "tools_used": [],
    }

    if session is None:
        session = await session_service.create_session(
            app_name=APP_NAME,
            user_id=user_email,
            session_id=session_id,
            state=state_payload,
        )
    else:
        update_event = Event(
            author="system",
            actions=EventActions(state_delta=state_payload),
        )
        await session_service.append_event(session, update_event)

    return session


def _run_offline_demo(auth_header: str, user_message: str) -> Tuple[str, List[str]]:
    """
    Runs a deterministic read-only summary using live Spring Boot APIs and local RAG
    whenever GEMINI_API_KEY is not configured yet.
    """
    lower = user_message.lower()
    tools_used: List[str] = []
    parts: List[str] = [
        "[TradeX Google ADK Agent - Demo Mode | Set GEMINI_API_KEY in .env for full Gemini ADK reasoning]\n"
    ]

    if any(k in lower for k in ["portfolio", "holding", "p&l", "profit", "loss", "wallet", "balance"]):
        tools_used.extend(["get_portfolio_summary", "get_user_holdings"])
        summary = backend_client.get_sync("/api/portfolio/summary", auth_header=auth_header)
        holdings = backend_client.get_sync("/api/portfolio/holdings", auth_header=auth_header)
        parts.append(f"Live Simulated Portfolio Summary (from Spring Boot):\n{summary}")
        parts.append(f"Active Holdings:\n{holdings}")
    elif any(k in lower for k in ["order", "trade", "pending"]):
        tools_used.append("get_order_history")
        orders = backend_client.get_sync("/api/orders", auth_header=auth_header, params={"size": 5})
        parts.append(f"Recent Orders (from Spring Boot):\n{orders}")
    else:
        for sym in ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "TATAMOTORS", "ITC", "SBIN", "WIPRO"]:
            if sym.lower() in lower:
                tools_used.append("get_stock_details")
                stock = backend_client.get_sync(f"/api/market/stocks/{sym}")
                parts.append(f"Live Simulated Quote for {sym}:\n{stock}")
                break

        tools_used.append("search_tradex_knowledge")
        docs = search_knowledge_base(user_message, top_k=2)
        if docs:
            parts.append("Knowledge Base Context:\n" + "\n".join(f"- {d.title}: {d.content}" for d in docs))

    return "\n\n".join(parts), list(dict.fromkeys(tools_used))


async def run_agent_chat(
    user_email: str,
    auth_header: str,
    conversation_id: str | None,
    user_message: str,
) -> dict:
    conv = memory_store.get_or_create(user_email, conversation_id, user_message)

    if not settings.is_live_llm_configured:
        reply, tools_used = _run_offline_demo(auth_header, user_message)
        memory_store.append_turn(conv.conversation_id, user_message, reply)
        return {
            "conversation_id": conv.conversation_id,
            "reply": reply,
            "tools_used": tools_used,
            "live_llm_used": False,
            "disclaimer": DISCLAIMER,
            "timestamp": datetime.now(timezone.utc),
        }

    try:
        await _ensure_adk_session(user_email, conv.conversation_id, auth_header)

        content = types.Content(
            role="user",
            parts=[types.Part.from_text(text=user_message)],
        )

        final_reply = "No response generated."
        async for event in runner.run_async(
            user_id=user_email,
            session_id=conv.conversation_id,
            new_message=content,
        ):
            if event.is_final_response() and event.content and event.content.parts:
                final_reply = "".join(
                    part.text for part in event.content.parts if getattr(part, "text", None)
                )

        updated_session = await session_service.get_session(
            app_name=APP_NAME,
            user_id=user_email,
            session_id=conv.conversation_id,
        )
        tools_used = []
        if updated_session and isinstance(updated_session.state.get("tools_used"), list):
            tools_used = list(dict.fromkeys(updated_session.state["tools_used"]))

        memory_store.append_turn(conv.conversation_id, user_message, final_reply)
        return {
            "conversation_id": conv.conversation_id,
            "reply": final_reply,
            "tools_used": tools_used,
            "live_llm_used": True,
            "disclaimer": DISCLAIMER,
            "timestamp": datetime.now(timezone.utc),
        }
    except Exception as exc:
        fallback_reply, demo_tools = _run_offline_demo(auth_header, user_message)
        combined = f"{fallback_reply}\n\n*(Note: Live Google ADK Gemini call failed: {exc})*"
        memory_store.append_turn(conv.conversation_id, user_message, combined)
        return {
            "conversation_id": conv.conversation_id,
            "reply": combined,
            "tools_used": demo_tools,
            "live_llm_used": False,
            "disclaimer": DISCLAIMER,
            "timestamp": datetime.now(timezone.utc),
        }


def _format_sse_data(text: str) -> str:
    lines = text.splitlines() or [""]
    return "".join(f"data: {line}\n" for line in lines) + "\n"


async def stream_agent_chat(
    user_email: str,
    auth_header: str,
    conversation_id: str | None,
    user_message: str,
) -> AsyncGenerator[str, None]:
    conv = memory_store.get_or_create(user_email, conversation_id, user_message)

    if not settings.is_live_llm_configured:
        reply, _ = _run_offline_demo(auth_header, user_message)
        memory_store.append_turn(conv.conversation_id, user_message, reply)
        yield _format_sse_data(reply)
        return

    try:
        await _ensure_adk_session(user_email, conv.conversation_id, auth_header)
        content = types.Content(
            role="user",
            parts=[types.Part.from_text(text=user_message)],
        )

        collected_parts: List[str] = []
        async for event in runner.run_async(
            user_id=user_email,
            session_id=conv.conversation_id,
            new_message=content,
        ):
            if event.content and event.content.parts:
                text_chunk = "".join(
                    part.text for part in event.content.parts if getattr(part, "text", None)
                )
                if text_chunk and event.is_final_response():
                    collected_parts.append(text_chunk)
                    yield _format_sse_data(text_chunk)

        full_reply = "".join(collected_parts)
        if full_reply:
            memory_store.append_turn(conv.conversation_id, user_message, full_reply)
    except Exception as exc:
        fallback_reply, _ = _run_offline_demo(auth_header, user_message)
        combined = f"{fallback_reply}\n\n*(Note: Live Google ADK Gemini stream failed: {exc})*"
        memory_store.append_turn(conv.conversation_id, user_message, combined)
        yield _format_sse_data(combined)
