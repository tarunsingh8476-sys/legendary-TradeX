import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Bot, Loader2, MessageSquarePlus, Send, ShieldAlert, Sparkles, Trash2, Wrench } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { aiApi } from '../api/services';
import { Navbar } from '../components/Navbar';
import type { AiConversation, AiMessage } from '../types/api';
import { formatDateTime } from '../utils/format';
import { renderMarkdownBlocks } from '../utils/markdown';

interface DisplayMessage extends AiMessage {
  toolsUsed?: string[];
  liveLlmUsed?: boolean;
}

const TOOL_LABELS: Record<string, string> = {
  get_wallet_balance: 'Checked Wallet',
  get_portfolio_summary: 'Analyzed Portfolio',
  get_user_holdings: 'Reviewed Holdings',
  get_recent_orders: 'Reviewed Orders',
  search_stocks: 'Scanned Market',
  get_stock_details: 'Inspected Quote',
  search_tradex_knowledge: 'Referenced Guide',
};

function formatToolLabel(name: string): string {
  return TOOL_LABELS[name] || name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

const SAMPLE_PROMPTS = [
  'Analyze my current portfolio and P&L',
  'Check my virtual wallet balance and recent orders',
  'Tell me the current simulated details for RELIANCE',
  'Explain the difference between Market and Limit orders',
];

export function AiAssistantPage() {
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [input, setInput] = useState('');
  const [useStreaming, setUseStreaming] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const loadConversations = useCallback(async () => {
    try {
      const list = await aiApi.listConversations();
      setConversations(list);
    } catch {
      // Python ADK service may be offline locally
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const selectConversation = async (id: string) => {
    setError(null);
    setActiveConversationId(id);
    try {
      const detail = await aiApi.getConversation(id);
      setMessages(detail.messages || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load conversation history.'));
    }
  };

  const handleDeleteConversation = async (id: string) => {
    setError(null);
    try {
      await aiApi.deleteConversation(id);
      if (activeConversationId === id) {
        setActiveConversationId(undefined);
        setMessages([]);
      }
      await loadConversations();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete conversation.'));
    }
  };

  const handleNewChat = () => {
    setActiveConversationId(undefined);
    setMessages([]);
    setError(null);
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setError(null);
    setInput('');
    setSending(true);

    const userMsg: DisplayMessage = {
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      if (useStreaming) {
        let streamedText = '';
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: '', createdAt: new Date().toISOString() },
        ]);

        await aiApi.streamChat(
          { message: trimmed, conversationId: activeConversationId },
          (chunk) => {
            streamedText += (streamedText ? '\n' : '') + chunk;
            setMessages((prev) => {
              const updated = [...prev];
              updated[updated.length - 1] = {
                ...updated[updated.length - 1],
                content: streamedText,
              };
              return updated;
            });
          }
        );

        const updatedConvs = await aiApi.listConversations();
        setConversations(updatedConvs);
        if (!activeConversationId && updatedConvs.length > 0) {
          setActiveConversationId(updatedConvs[0].conversationId);
        }
      } else {
        const res = await aiApi.chat({
          message: trimmed,
          conversationId: activeConversationId,
        });

        setActiveConversationId(res.conversationId);
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: res.reply,
            createdAt: res.timestamp || new Date().toISOString(),
            toolsUsed: res.toolsUsed,
            liveLlmUsed: res.liveLlmUsed,
          },
        ]);
        await loadConversations();
      }
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          'AI Copilot is temporarily busy. Please try again in a few seconds.'
        )
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="hero-gradient hero-mesh mb-5 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl p-6 text-white">
          <div className="flex items-center gap-3.5">
            <div className="glass-pill shape-diamond flex h-12 w-12 shrink-0 items-center justify-center text-amber-200">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">TradeX AI Copilot</h1>
              <p className="mt-0.5 text-xs text-white/85 sm:text-sm">
                Your personal read-only assistant for portfolio insights, stock quotes &amp; market concepts.
              </p>
            </div>
          </div>

          <label className="glass-pill inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white">
            <input
              type="checkbox"
              checked={useStreaming}
              onChange={(e) => setUseStreaming(e.target.checked)}
              className="rounded text-indigo-600"
            />
            Live Typing Stream
          </label>
        </header>

        <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            Read-only educational assistant: cannot execute orders, move wallet cash, or provide guaranteed financial advice.
          </span>
        </div>

        <div className="grid gap-5 lg:grid-cols-4">
          {/* Sidebar */}
          <aside className="card-elevated p-4">
            <button
              onClick={handleNewChat}
              className="btn-primary-gradient w-full px-3 py-2.5 text-xs"
            >
              <MessageSquarePlus className="h-4 w-4" />
              New Conversation
            </button>

            <p className="mt-4 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Recent Sessions
            </p>
            {conversations.length === 0 ? (
              <p className="py-4 text-xs text-slate-400">No conversations yet.</p>
            ) : (
              <div className="space-y-1">
                {conversations.map((c) => (
                  <div
                    key={c.conversationId}
                    className={`group flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition ${
                      activeConversationId === c.conversationId
                        ? 'bg-indigo-50 font-bold text-indigo-800 ring-1 ring-indigo-100'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <button
                      onClick={() => selectConversation(c.conversationId)}
                      className="flex-1 truncate text-left"
                    >
                      {c.title}
                    </button>
                    <button
                      onClick={() => handleDeleteConversation(c.conversationId)}
                      className="ml-2 text-slate-400 opacity-0 group-hover:opacity-100 hover:text-rose-600"
                      title="Delete session"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>

          {/* Chat Workspace */}
          <section className="card-elevated flex h-[580px] flex-col lg:col-span-3">
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="shape-hex mb-3 flex h-14 w-14 items-center justify-center bg-indigo-50 text-indigo-600">
                    <Bot className="h-6 w-6" />
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900">Ask about stocks, holdings, or P&amp;L</h2>
                  <p className="mt-1 max-w-md text-xs text-slate-500">
                    Private to your account — reads only your own simulated portfolio, wallet, and live market quotes.
                  </p>
                  <div className="mt-5 flex max-w-xl flex-wrap justify-center gap-2">
                    {SAMPLE_PROMPTS.map((p) => (
                      <button
                        key={p}
                        onClick={() => sendMessage(p)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <Sparkles className="h-3 w-3 text-indigo-500" />
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m, idx) => {
                  const isUser = m.role.toLowerCase() === 'user';
                  return (
                  <div
                    key={idx}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                        isUser
                          ? 'whitespace-pre-wrap bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                          : 'border border-slate-200 bg-slate-50 text-slate-800'
                      }`}
                    >
                      {isUser ? (
                        <p>{m.content}</p>
                      ) : m.content ? (
                        renderMarkdownBlocks(m.content)
                      ) : (
                        <p className="text-slate-500">{sending ? 'Thinking...' : ''}</p>
                      )}

                      {m.toolsUsed && m.toolsUsed.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-200/80 pt-2">
                          <Wrench className="h-3 w-3 text-slate-400" />
                          {m.toolsUsed.map((tool) => (
                            <span
                              key={tool}
                              className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-600"
                            >
                              {formatToolLabel(tool)}
                            </span>
                          ))}
                        </div>
                      )}

                      <div
                        className={`mt-1 flex items-center gap-2 text-[10px] ${
                          isUser ? 'text-indigo-100' : 'text-slate-400'
                        }`}
                      >
                        <span>{formatDateTime(m.createdAt)}</span>
                        {!isUser && m.liveLlmUsed !== undefined && (
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${
                              m.liveLlmUsed
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {m.liveLlmUsed ? 'AI Copilot' : 'Quick Summary'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {error && (
              <div className="mx-4 mb-2 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-200 p-4">
              <input
                type="text"
                maxLength={2000}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask TradeX Copilot about your portfolio, RELIANCE, or trading concepts..."
                className="input-refined flex-1"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="btn-primary-gradient px-4 py-2.5 text-sm"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
