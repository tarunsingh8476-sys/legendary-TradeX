from dataclasses import dataclass, field
from datetime import datetime, timezone
from threading import Lock
from typing import Dict, List, Optional
import uuid
from fastapi import HTTPException, status


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


@dataclass
class StoredMessage:
    role: str
    content: str
    timestamp: datetime = field(default_factory=_utc_now)


@dataclass
class ConversationRecord:
    conversation_id: str
    user_email: str
    title: str
    messages: List[StoredMessage] = field(default_factory=list)
    updated_at: datetime = field(default_factory=_utc_now)


class ConversationMemoryStore:
    """Thread-safe conversation memory store strictly partitioned by authenticated user email."""

    def __init__(self, max_messages_window: int = 20) -> None:
        self._store: Dict[str, ConversationRecord] = {}
        self._lock = Lock()
        self.max_messages_window = max_messages_window

    def get_or_create(self, user_email: str, conversation_id: Optional[str], first_message: str) -> ConversationRecord:
        with self._lock:
            if conversation_id and conversation_id.strip():
                cid = conversation_id.strip()
                record = self._store.get(cid)
                if not record or record.user_email != user_email:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail=f"Conversation not found with id: {cid}",
                    )
                return record

            cid = f"PYCONV-{uuid.uuid4().hex[:8].upper()}"
            title = first_message[:47] + "..." if len(first_message) > 50 else first_message
            record = ConversationRecord(
                conversation_id=cid,
                user_email=user_email,
                title=title,
            )
            self._store[cid] = record
            return record

    def append_turn(self, conversation_id: str, user_text: str, assistant_text: str) -> None:
        with self._lock:
            record = self._store.get(conversation_id)
            if not record:
                return
            record.messages.append(StoredMessage(role="USER", content=user_text))
            record.messages.append(StoredMessage(role="ASSISTANT", content=assistant_text))
            record.updated_at = _utc_now()

    def get_window(self, conversation_id: str) -> List[StoredMessage]:
        with self._lock:
            record = self._store.get(conversation_id)
            if not record:
                return []
            return list(record.messages[-self.max_messages_window :])

    def list_for_user(self, user_email: str) -> List[ConversationRecord]:
        with self._lock:
            records = [r for r in self._store.values() if r.user_email == user_email]
            return sorted(records, key=lambda r: r.updated_at, reverse=True)

    def get_for_user(self, user_email: str, conversation_id: str) -> ConversationRecord:
        with self._lock:
            record = self._store.get(conversation_id)
            if not record or record.user_email != user_email:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Conversation not found with id: {conversation_id}",
                )
            return record

    def delete_for_user(self, user_email: str, conversation_id: str) -> None:
        with self._lock:
            record = self._store.get(conversation_id)
            if not record or record.user_email != user_email:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Conversation not found with id: {conversation_id}",
                )
            del self._store[conversation_id]


memory_store = ConversationMemoryStore()
