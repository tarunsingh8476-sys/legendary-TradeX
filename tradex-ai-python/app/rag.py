from dataclasses import dataclass
from typing import List


@dataclass(frozen=True)
class KnowledgeDoc:
    topic: str
    title: str
    content: str


KNOWLEDGE_BASE: List[KnowledgeDoc] = [
    KnowledgeDoc(
        topic="platform",
        title="TradeX Paper Trading Overview",
        content=(
            "TradeX is a simulated stock paper-trading platform inspired by Zerodha Kite. "
            "All stock prices, wallet balances, orders, and trades on TradeX are 100% simulated "
            "for educational purposes. No real money or real brokerage execution is involved."
        ),
    ),
    KnowledgeDoc(
        topic="orders",
        title="Market Orders vs Limit Orders",
        content=(
            "A Market Order executes immediately at the current simulated stock price. "
            "A Limit Order lets you set a target price (e.g., buy INFY only if price drops to ₹1,600 or below, "
            "or sell only if price rises to ₹1,900 or above). Unfilled limit orders remain PENDING until "
            "the market simulator triggers a matching price tick."
        ),
    ),
    KnowledgeDoc(
        topic="wallet",
        title="Virtual Wallet & Reserved Balance",
        content=(
            "Every new TradeX user starts with ₹1,00,000 in virtual cash. "
            "Available Balance = Total Balance - Reserved Balance. When a Limit Buy order is placed, "
            "required funds move to Reserved Balance so you cannot double-spend. Cancelling a pending order "
            "releases reserved funds back into Available Balance."
        ),
    ),
    KnowledgeDoc(
        topic="portfolio",
        title="Realized vs Unrealized P&L",
        content=(
            "Unrealized P&L (paper gain/loss) = (Current Price - Average Buy Price) x Quantity for shares "
            "currently held. Realized P&L is the profit or loss permanently booked when a SELL order executes. "
            "Average Buy Price updates automatically on every BUY using weighted average cost."
        ),
    ),
    KnowledgeDoc(
        topic="rules",
        title="Order Validation & Rate Limiting",
        content=(
            "Orders are REJECTED if your available wallet balance is less than the required buy amount, "
            "or if you attempt to sell more shares than you own. To prevent spam, TradeX enforces a rate "
            "limit of 10 order placements per 10 seconds."
        ),
    ),
    KnowledgeDoc(
        topic="security",
        title="AI Assistant Read-Only Policy",
        content=(
            "The TradeX AI Assistant is strictly read-only. It can analyze portfolios, check simulated "
            "stock prices, inspect order history, and explain concepts, but it cannot place orders, "
            "cancel orders, or deposit/withdraw wallet funds."
        ),
    ),
]


def search_knowledge_base(query: str, top_k: int = 2) -> List[KnowledgeDoc]:
    if not query or not query.strip():
        return KNOWLEDGE_BASE[:top_k]

    tokens = {t.lower() for t in query.split() if len(t) > 2}

    def score(doc: KnowledgeDoc) -> int:
        haystack = f"{doc.title} {doc.topic} {doc.content}".lower()
        return sum(1 for token in tokens if token in haystack)

    ranked = sorted(KNOWLEDGE_BASE, key=score, reverse=True)
    return ranked[:top_k]
