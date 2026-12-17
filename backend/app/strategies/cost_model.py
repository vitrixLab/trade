"""Transaction cost model for baseline strategies.

Includes commissions, exchange fees, spread, slippage, and taxes.

Rounding policy: currency components are quantized to cents with
round-half-up, and ``total`` is the sum of those displayed components, so
every persisted record reconciles. ``total_rate`` is the scheduled rate from
the fee schedule and excludes the minimum-commission top-up;
``effective_rate`` is the displayed total divided by notional and includes
the top-up. Non-positive notional is rejected rather than charged a minimum
commission.

Persisted cost records carry ``cost_model_version``. Records without a
non-empty tag resolve to ``legacy-unversioned`` and must not be assumed to
match the current schedule.
"""

from dataclasses import dataclass
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import Optional
import re

COST_MODEL_VERSION = "pse-illustrative-v1"
LEGACY_COST_MODEL_VERSION = "legacy-unversioned"

_CENT = Decimal("0.01")
_RATE = Decimal("0.000001")


def quoted_price(value: float) -> Decimal:
    """Use the same cent quote for validation, display and order sizing."""
    try:
        price = Decimal(str(value)).quantize(_CENT, rounding=ROUND_HALF_UP)
    except InvalidOperation as exc:
        raise ValueError("Invalid quoted price") from exc
    if not price.is_finite() or price <= 0:
        raise ValueError("Quoted price must be positive after rounding")
    return price


def _quantize_amount(value: float | Decimal) -> Decimal:
    """Quantize a currency amount to cents using half-up money rounding."""
    return Decimal(str(value)).quantize(_CENT, rounding=ROUND_HALF_UP)


def _quantize_rate(value: float | Decimal) -> Decimal:
    """Quantize a rate to six decimal places using half-up rounding."""
    return Decimal(str(value)).quantize(_RATE, rounding=ROUND_HALF_UP)


def resolve_cost_model_version(payload: Optional[dict]) -> str:
    """Return the cost-model version recorded in a persisted payload.

    Missing, empty and non-string tags are legacy records whose schedule is
    unknown; they must not be treated as the current version.
    """
    if isinstance(payload, dict):
        version = payload.get("cost_model_version")
        if isinstance(version, str) and version:
            return version
    return LEGACY_COST_MODEL_VERSION


def validate_instrument(instrument_id: str) -> str:
    """The illustrative PHP schedule covers PSE identifiers and synthetic examples."""
    if instrument_id not in {"EXAMPLE", "SYN"} and not re.fullmatch(
        r"INSTR-PSE-[A-Z0-9]+-[0-9]+", instrument_id
    ):
        raise ValueError("Baseline plans require an INSTR-PSE identifier or synthetic EXAMPLE/SYN")
    return instrument_id


@dataclass(frozen=True)
class CostModel:
    """Transaction cost parameters per trade side."""

    commission_rate: float  # % of notional (e.g., 0.001 = 0.1%)
    exchange_fee_rate: float  # % of notional
    spread_bps: float  # basis points (half-spread)
    slippage_bps: float  # basis points
    tax_rate: float  # % of notional (sell side only typically)
    min_commission: float  # minimum commission per trade in currency
    version: str = COST_MODEL_VERSION

    def total_cost_rate(self, is_buy: bool = True) -> float:
        """Scheduled cost rate as a fraction of notional.

        Excludes the minimum-commission top-up. Use ``effective_rate`` from
        :meth:`compute_costs` for the realized rate on a specific order.
        """
        rate = self.commission_rate + self.exchange_fee_rate + self.spread_bps / 10000 + self.slippage_bps / 10000
        if not is_buy:
            rate += self.tax_rate
        return rate

    def compute_costs(
        self,
        notional: float | Decimal,
        is_buy: bool = True,
        quantity: Optional[int] = None,
        *, include_cents: bool = False,
    ) -> dict:
        """Compute all cost components.

        Returns dict with commission, exchange_fee, spread, slippage, tax,
        total, total_rate, effective_rate, min_commission_applied and
        cost_model_version. Component amounts are rounded to cents and
        ``total`` equals their displayed sum. ``notional`` must be positive;
        zero and negative values raise ``ValueError``.
        """
        notional = Decimal(str(notional))
        if not notional.is_finite() or notional <= 0:
            raise ValueError("notional must be positive")

        commission_due = Decimal(str(self.commission_rate)) * notional
        commission = _quantize_amount(max(commission_due, Decimal(str(self.min_commission))))
        exchange_fee = _quantize_amount(Decimal(str(self.exchange_fee_rate)) * notional)
        spread = _quantize_amount((Decimal(str(self.spread_bps)) / 10000) * notional)
        slippage = _quantize_amount((Decimal(str(self.slippage_bps)) / 10000) * notional)
        tax = _quantize_amount(Decimal(str(self.tax_rate)) * notional if not is_buy else 0.0)
        total = (commission + exchange_fee + spread + slippage + tax).quantize(_CENT)
        effective_rate = _quantize_rate(
            Decimal(str(total)) / Decimal(str(notional))
        )

        amounts = dict(commission=commission, exchange_fee=exchange_fee, spread=spread,
                       slippage=slippage, tax=tax, total=total)
        result = {
            **{name: float(value) for name, value in amounts.items()},
            "total_rate": float(_quantize_rate(self.total_cost_rate(is_buy))),
            "effective_rate": float(effective_rate),
            "min_commission_applied": (
                Decimal(str(self.min_commission)) > Decimal(str(commission_due))
            ),
            "cost_model_version": self.version,
        }
        if include_cents:
            result["amounts_cents"] = {name: int(value * 100) for name, value in amounts.items()}
        return result


# Default cost model: Philippine equities (PSE) illustrative
DEFAULT_COST_MODEL = CostModel(
    commission_rate=0.0025,      # 0.25% commission
    exchange_fee_rate=0.0001,    # 0.01% exchange fee
    spread_bps=5.0,              # 5 bps half-spread
    slippage_bps=2.0,            # 2 bps slippage
    tax_rate=0.006,              # 0.6% stock transaction tax (sell side)
    min_commission=20.0,         # PHP 20 minimum commission
)
