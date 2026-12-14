from typing import Any, Dict
from google.adk.tools import ToolContext
from app.rag import search_knowledge_base
from app.tradex_client import backend_client


def _track_tool(tool_context: ToolContext, name: str) -> None:
    used = tool_context.state.get("tools_used")
    if isinstance(used, list):
        if name not in used:
            tool_context.state["tools_used"] = [*used, name]
    else:
        tool_context.state["tools_used"] = [name]


def _get_auth_header(tool_context: ToolContext) -> str:
    return str(tool_context.state.get("auth_header", ""))


def get_stock_details(symbol: str, tool_context: ToolContext) -> Dict[str, Any]:
    """Fetch live simulated stock price, day high/low, sector, and daily change for a ticker symbol (e.g., RELIANCE, TCS, INFY).

    Args:
        symbol: Stock ticker symbol such as RELIANCE, TCS, INFY, or HDFCBANK.
    """
    _track_tool(tool_context, "get_stock_details")
    clean_symbol = (symbol or "").strip().upper()
    if not clean_symbol:
        return {"error": True, "message": "Please provide a valid stock symbol."}
    data = backend_client.get_sync(f"/api/market/stocks/{clean_symbol}")
    return {"stock": data}


def search_stocks(query: str, tool_context: ToolContext) -> Dict[str, Any]:
    """Search simulated stocks on TradeX by symbol or company name, or pass empty string to list top stocks.

    Args:
        query: Search keyword for stock symbol or company name.
    """
    _track_tool(tool_context, "search_stocks")
    data = backend_client.get_sync("/api/market/stocks", params={"query": (query or "").strip(), "size": 10})
    return {"results": data}


def get_portfolio_summary(tool_context: ToolContext) -> Dict[str, Any]:
    """Fetch the authenticated user's portfolio summary including total invested, current value, unrealized P&L, realized P&L, wallet balance, and net worth."""
    _track_tool(tool_context, "get_portfolio_summary")
    data = backend_client.get_sync("/api/portfolio/summary", auth_header=_get_auth_header(tool_context))
    return {"portfolio_summary": data}


def get_user_holdings(tool_context: ToolContext) -> Dict[str, Any]:
    """Fetch the authenticated user's active stock holdings with quantity, average buy price, current simulated price, and unrealized P&L."""
    _track_tool(tool_context, "get_user_holdings")
    data = backend_client.get_sync("/api/portfolio/holdings", auth_header=_get_auth_header(tool_context))
    return {"holdings": data}


def get_wallet_balance(tool_context: ToolContext) -> Dict[str, Any]:
    """Fetch the authenticated user's virtual wallet total balance, reserved balance (pending orders), and available balance."""
    _track_tool(tool_context, "get_wallet_balance")
    data = backend_client.get_sync("/api/wallet", auth_header=_get_auth_header(tool_context))
    return {"wallet": data}


def get_order_history(limit: int, tool_context: ToolContext) -> Dict[str, Any]:
    """Fetch the authenticated user's recent order history (PENDING, COMPLETED, CANCELLED, REJECTED).

    Args:
        limit: Number of recent orders to retrieve (between 1 and 20).
    """
    _track_tool(tool_context, "get_order_history")
    safe_limit = max(1, min(limit if limit else 10, 20))
    data = backend_client.get_sync(
        "/api/orders",
        auth_header=_get_auth_header(tool_context),
        params={"size": safe_limit},
    )
    return {"orders": data}


def search_tradex_knowledge(query: str, tool_context: ToolContext) -> Dict[str, Any]:
    """Search TradeX educational knowledge base for platform rules, Market vs Limit orders, Wallet reserved funds, P&L formulas, and AI policies.

    Args:
        query: Question or keywords about TradeX rules or trading concepts.
    """
    _track_tool(tool_context, "search_tradex_knowledge")
    docs = search_knowledge_base(query, top_k=2)
    return {
        "knowledge": [{"title": d.title, "content": d.content} for d in docs]
    }


READ_ONLY_TOOLS = [
    get_stock_details,
    search_stocks,
    get_portfolio_summary,
    get_user_holdings,
    get_wallet_balance,
    get_order_history,
    search_tradex_knowledge,
]
