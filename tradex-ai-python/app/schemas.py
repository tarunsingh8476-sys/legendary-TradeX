from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[str] = Field(default=None, alias="conversationId")

    model_config = {"populate_by_name": True}


class ChatResponse(BaseModel):
    conversation_id: str
    reply: str
    tools_used: List[str] = Field(default_factory=list)
    live_llm_used: bool
    disclaimer: str
    timestamp: datetime


class MessageItem(BaseModel):
    role: str
    content: str
    timestamp: datetime


class ConversationDetail(BaseModel):
    conversation_id: str
    title: str
    messages: List[MessageItem]
    updated_at: datetime


class ConversationSummary(BaseModel):
    conversation_id: str
    title: str
    message_count: int
    updated_at: datetime
