import os
import unittest
from unittest.mock import patch

from fastapi import HTTPException

from app.agent import _format_sse_data
from app.config import Settings
from app.memory import ConversationMemoryStore
from app.rag import search_knowledge_base
from app.tradex_client import TradeXBackendClient


class TestAiService(unittest.TestCase):
    def test_memory_store_isolates_conversations_by_user(self):
        store = ConversationMemoryStore(max_messages_window=4)
        conv = store.get_or_create("alice@tradex.com", None, "Analyze my portfolio")
        store.append_turn(conv.conversation_id, "Analyze my portfolio", "Simulated summary")

        self.assertEqual(len(store.list_for_user("alice@tradex.com")), 1)
        self.assertEqual(len(store.list_for_user("bob@tradex.com")), 0)

        with self.assertRaises(HTTPException) as ctx:
            store.get_for_user("bob@tradex.com", conv.conversation_id)
        self.assertEqual(ctx.exception.status_code, 404)

        with self.assertRaises(HTTPException) as del_ctx:
            store.delete_for_user("bob@tradex.com", conv.conversation_id)
        self.assertEqual(del_ctx.exception.status_code, 404)

    def test_memory_store_enforces_sliding_window(self):
        store = ConversationMemoryStore(max_messages_window=4)
        conv = store.get_or_create("alice@tradex.com", None, "Turn 1")
        for i in range(1, 5):
            store.append_turn(conv.conversation_id, f"Q{i}", f"A{i}")

        window = store.get_window(conv.conversation_id)
        self.assertEqual(len(window), 4)
        self.assertEqual([m.content for m in window], ["Q3", "A3", "Q4", "A4"])

    def test_rag_search_matches_relevant_topics(self):
        order_docs = search_knowledge_base("How does a limit order differ from market order?", top_k=1)
        self.assertEqual(order_docs[0].topic, "orders")

        wallet_docs = search_knowledge_base("What is reserved balance in virtual wallet?", top_k=1)
        self.assertEqual(wallet_docs[0].topic, "wallet")

        default_docs = search_knowledge_base("   ", top_k=2)
        self.assertEqual(len(default_docs), 2)

    def test_settings_key_resolution_and_vertex_opt_in(self):
        with patch.dict(os.environ, {}, clear=True):
            demo = Settings(_env_file=None, gemini_api_key="demo-key-not-configured")
            self.assertFalse(demo.is_live_llm_configured)
            self.assertFalse(demo.use_vertexai)

            aq_key = Settings(_env_file=None, gemini_api_key="AQ.sample-google-ai-studio-key")
            self.assertTrue(aq_key.is_live_llm_configured)
            self.assertFalse(aq_key.use_vertexai)

            vertex = Settings(
                _env_file=None,
                gemini_api_key="AQ.sample-vertex-key",
                google_genai_use_vertexai="true",
            )
            self.assertTrue(vertex.use_vertexai)

    def test_sse_multiline_formatting(self):
        payload = _format_sse_data("Line 1\nLine 2")
        self.assertEqual(payload, "data: Line 1\ndata: Line 2\n\n")

    def test_backend_client_normalizes_render_slug_and_urls(self):
        self.assertEqual(
            TradeXBackendClient("tradex-backend-2gg3").base_url,
            "https://tradex-backend-2gg3.onrender.com",
        )
        self.assertEqual(
            TradeXBackendClient("tradex-backend-2gg3.onrender.com/").base_url,
            "https://tradex-backend-2gg3.onrender.com",
        )
        self.assertEqual(
            TradeXBackendClient("http://backend:8080/").base_url,
            "http://backend:8080",
        )
        self.assertEqual(
            TradeXBackendClient("https://tradex-backend-2gg3.onrender.com/").base_url,
            "https://tradex-backend-2gg3.onrender.com",
        )


if __name__ == "__main__":
    unittest.main()
