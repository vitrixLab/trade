"""Read-only, independent passive order examples for one simulated USD wallet.

The caller supplies a single authorized snapshot. Alternatives share the same
cash and cannot be added together. This module never reserves funds or fills.
"""

from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass, fields
from decimal import Context, Decimal, localcontext
from fractions import Fraction
import re


ZERO = Decimal(0)


def _normalize_amounts(snapshot):
    """Accept JSON decimal strings and integers. Reject ambiguous float inputs."""
    for field in fields(snapshot):
        if field.type is not Decimal:
            continue
        value = getattr(snapshot, field.name)
        if isinstance(value, str) and re.fullmatch(r"[0-9]{1,18}(?:\.[0-9]{1,18})?", value):
            value = Decimal(value)
        elif type(value) is int and 0 <= value < 10**18:
            value = Decimal(value)
        if (not isinstance(value, Decimal) or not value.is_finite()
                or not -18 <= value.as_tuple().exponent <= 18 or value.adjusted() >= 18 or value < 0):
            raise ValueError(f"Invalid paper amount for {field.name}")
        object.__setattr__(snapshot, field.name, value)


@dataclass(frozen=True)
class PaperWallet:
    cash: Decimal
    reserved_cash: Decimal
    buffer: Decimal
    order_cap: Decimal

    def __post_init__(self):
        _normalize_amounts(self)
        if self.reserved_cash > self.cash:
            raise ValueError("Reserved cash exceeds settled paper cash")


@dataclass(frozen=True)
class PaperMarket:
    """Liquidity uses comparable USD volume. Fixed and proportional fees share an asset."""

    symbol: str
    quoted_at: int
    bid: Decimal
    ask: Decimal
    liquidity: Decimal
    tick: Decimal
    lot: Decimal
    min_units: Decimal
    min_value: Decimal
    fee_rate: Decimal
    remaining_exposure: Decimal
    holdings: Decimal
    reserved_units: Decimal
    requested_sell: Decimal
    fixed_fee: Decimal = ZERO
    fee_asset: str = "quote"

    def __post_init__(self):
        _normalize_amounts(self)
        if (not isinstance(self.symbol, str) or not re.fullmatch(r"[A-Z0-9]{1,16}USD", self.symbol)
                or self.symbol == "USDUSD"):
            raise ValueError("Expected a paper pair quoted in USD")
        if type(self.quoted_at) is not int or self.quoted_at <= 0:
            raise ValueError("Expected quote time in Unix seconds")


@dataclass(frozen=True)
class PaperProposal:
    symbol: str
    quoted_at: int
    bid: Decimal
    ask: Decimal
    spendable: Decimal
    available_units: Decimal
    buy_budget: Decimal
    bid_units: Decimal = ZERO
    bid_cost: Decimal = ZERO
    ask_units: Decimal = ZERO
    ask_proceeds: Decimal = ZERO
    bid_skip: str | None = None
    ask_skip: str | None = None

    @property
    def eligible(self) -> bool:
        return self.bid_units > 0 or self.ask_units > 0


def _skip_market(m: PaperMarket, age: int, max_age: int) -> str | None:
    if age < 0:
        return "future_quote"
    if age > max_age:
        return "stale_quote"
    if not 0 < m.bid < m.ask or not m.liquidity:
        return "invalid_quote"
    if not m.tick or not m.lot or not m.min_units or not m.min_value:
        return "invalid_market_rules"
    if m.bid % m.tick or m.ask % m.tick:
        return "off_tick"
    if m.fee_rate >= 1 or m.fee_asset not in ("base", "quote"):
        return "unsupported_fees"
    if m.reserved_units > m.holdings:
        return "invalid_reservation"
    return None


def _minimum(m: PaperMarket, units: Decimal, price: Decimal) -> str | None:
    if units < m.min_units:
        return "below_min_units"
    if units * price < m.min_value:
        return "below_min_value"
    return None


def _size(m: PaperMarket, wallet: PaperWallet, age: int, max_age: int, duplicate: bool):
    spendable = max(ZERO, wallet.cash - wallet.reserved_cash - wallet.buffer)
    available = max(ZERO, m.holdings - m.reserved_units)
    budget = min(spendable, wallet.order_cap, m.remaining_exposure)
    common = (m.symbol, m.quoted_at, m.bid, m.ask, spendable, available, budget)
    reason = "duplicate_quote" if duplicate else _skip_market(m, age, max_age)
    if reason:
        return PaperProposal(*common, bid_skip=reason, ask_skip=reason)

    # Floor in whole lots without rounding a fractional quotient beforehand.
    rate, fixed = (m.fee_rate, m.fixed_fee) if m.fee_asset == "quote" else (ZERO, ZERO)
    base_rate, base_fixed = (m.fee_rate, m.fixed_fee) if m.fee_asset == "base" else (ZERO, ZERO)
    buy = (max(ZERO, budget - fixed) // (m.bid * (1 + rate) * m.lot)) * m.lot
    bid_skip = "no_budget" if not budget else _minimum(m, buy, m.bid)
    if not bid_skip and buy * (1 - base_rate) <= base_fixed:
        bid_skip = "fees_exceed_units"
    cost = buy * m.bid * (1 + rate) + fixed

    sell_lots = max(ZERO, available - base_fixed) // ((1 + base_rate) * m.lot)
    sell = min(sell_lots, m.requested_sell // m.lot) * m.lot
    proceeds = sell * m.ask * (1 - rate) - fixed
    ask_skip = ("no_holdings" if not available else "no_sell_requested" if not m.requested_sell
                else _minimum(m, sell, m.ask))
    if not ask_skip and proceeds <= 0:
        ask_skip = "fees_exceed_proceeds"
    return PaperProposal(*common, ZERO if bid_skip else buy, ZERO if bid_skip else cost,
                         ZERO if ask_skip else sell, ZERO if ask_skip else proceeds,
                         bid_skip, ask_skip)


def plan_paper(wallet: PaperWallet, markets: Sequence[PaperMarket], *,
               favorites: Sequence[str], now: int, max_age: int = 120) -> tuple[PaperProposal, ...]:
    """Rank eligible alternatives by favorite order, USD liquidity and relative spread."""
    if type(now) is not int or now <= 0 or type(max_age) is not int or max_age <= 0:
        raise ValueError("Expected a positive clock and quote age in seconds")
    priority = {symbol: i for i, symbol in enumerate(dict.fromkeys(favorites))}
    counts = Counter(m.symbol for m in markets)
    # Each input has at most 36 significant digits. Allow exact products of three.
    with localcontext(Context(prec=128)):
        ranked = []
        for m in markets:
            proposal = _size(m, wallet, now - m.quoted_at, max_age, counts[m.symbol] > 1)
            spread = Fraction(m.ask - m.bid) / Fraction(m.bid) if proposal.eligible else 0
            key = (not proposal.eligible, priority.get(m.symbol, len(priority)),
                   -m.liquidity, spread, m.symbol, m.quoted_at)
            ranked.append((key, proposal))
        return tuple(p for _, p in sorted(ranked, key=lambda item: item[0]))
