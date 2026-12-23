"""Fixed, synthetic BTC/USD research sample. No external data or orders."""

from decimal import Decimal, ROUND_HALF_UP


def scenario():
    entry, quantity, fee = Decimal("45000"), Decimal("0.01"), Decimal("0.001")
    closes = [44980, 45000, 45180, 45200, 45100]
    lines = [
        "SIMULATION | BTC/USD | Paper long | No live quotes or orders",
        "One-minute closes (USD): " + " -> ".join(map(str, closes)),
        "Entry at second close: 0.01 BTC at $45,000. Resistance: $45,150.",
        "Fee: 0.10% on each fill. Exact fills assumed. No slippage or funding.",
        "Hypothetical exits | gross P&L | net P&L after both fees",
    ]
    for label, price in [("Last close", closes[-1]), ("Stop", 44500), ("Target", 46000)]:
        gross = (price - entry) * quantity
        net = gross - (entry + price) * quantity * fee
        cents = net.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        lines.append(f"{label} at ${price:,} | {gross:+.2f} USD | {cents:+.2f} USD")
    return "\n".join(lines)


def paper_request():
    from app.schemas.ai_research import ResearchMemoRequest

    return ResearchMemoRequest(
        instrument_id="BTCUSD",
        market_context=scenario(),
        research_question=(
            "In this fictional paper trade, what does the move back below resistance "
            "suggest? Explain how fees affect the apparent profit. Compare a reclaim, "
            "consolidation and failed breakout. What would invalidate each hypothesis? "
            "Use only the supplied simulation. Do not invent news, volume or probabilities."
        ),
    )
