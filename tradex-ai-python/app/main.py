from typing import List, Optional
from fastapi import FastAPI, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from app.agent import run_agent_chat, stream_agent_chat
from app.config import settings
from app.memory import memory_store
from app.schemas import (
    ChatRequest,
    ChatResponse,
    ConversationDetail,
    ConversationSummary,
    MessageItem,
)
from app.tradex_client import backend_client

app = FastAPI(
    title="TradeX Python Google ADK Agentic AI Service",
    description="FastAPI + Google ADK (LlmAgent, Runner, ToolContext) read-only financial research & portfolio analysis assistant.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    provider_mode = (
        "vertex-ai"
        if settings.use_vertexai
        else ("gemini-api" if settings.is_live_llm_configured else "demo-mode")
    )
    return {
        "success": True,
        "message": "TradeX Python Google ADK Agentic AI Service is running",
        "data": {
            "status": "UP",
            "engine": "FastAPI + Google ADK",
            "model": settings.gemini_model,
            "liveLlmConfigured": settings.is_live_llm_configured,
            "providerMode": provider_mode,
        },
    }


@app.post("/ai/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    authorization: Optional[str] = Header(default=None),
):
    user = await backend_client.verify_user(authorization)
    result = await run_agent_chat(
        user_email=user["email"],
        auth_header=authorization or "",
        conversation_id=request.conversation_id,
        user_message=request.message,
    )
    return ChatResponse(**result)


@app.post("/ai/chat/stream")
async def chat_stream(
    request: ChatRequest,
    authorization: Optional[str] = Header(default=None),
):
    user = await backend_client.verify_user(authorization)
    return StreamingResponse(
        stream_agent_chat(
            user_email=user["email"],
            auth_header=authorization or "",
            conversation_id=request.conversation_id,
            user_message=request.message,
        ),
        media_type="text/event-stream",
    )


@app.get("/ai/conversations", response_model=List[ConversationSummary])
async def list_conversations(authorization: Optional[str] = Header(default=None)):
    user = await backend_client.verify_user(authorization)
    records = memory_store.list_for_user(user["email"])
    return [
        ConversationSummary(
            conversation_id=r.conversation_id,
            title=r.title,
            message_count=len(r.messages),
            updated_at=r.updated_at,
        )
        for r in records
    ]


@app.get("/ai/conversations/{conversation_id}", response_model=ConversationDetail)
async def get_conversation(
    conversation_id: str,
    authorization: Optional[str] = Header(default=None),
):
    user = await backend_client.verify_user(authorization)
    r = memory_store.get_for_user(user["email"], conversation_id)
    return ConversationDetail(
        conversation_id=r.conversation_id,
        title=r.title,
        messages=[MessageItem(role=m.role, content=m.content, timestamp=m.timestamp) for m in r.messages],
        updated_at=r.updated_at,
    )


@app.delete("/ai/conversations/{conversation_id}")
async def delete_conversation(
    conversation_id: str,
    authorization: Optional[str] = Header(default=None),
):
    user = await backend_client.verify_user(authorization)
    memory_store.delete_for_user(user["email"], conversation_id)
    return {"success": True, "message": "Conversation deleted successfully"}
