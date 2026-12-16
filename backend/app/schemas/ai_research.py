"""Schemas for AI research endpoints."""

import math

from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Dict, Any
from datetime import datetime

from app.strategies.cost_model import (
    quoted_price,
    LEGACY_COST_MODEL_VERSION,
    resolve_cost_model_version,
)


class ResearchMemoRequest(BaseModel):
    instrument_id: str = Field(..., description="Instrument identifier")
    market_context: str = Field(..., description="Current market observations")
    research_question: str = Field(..., description="Question to investigate")
    evidence_classification: str = Field(
        default="HYPOTHESIS",
        pattern="^(FACT|ESTIMATE|HYPOTHESIS|MODEL_OUTPUT|UNKNOWN)$",
        description="Evidence label for the output",
    )


class ResearchMemoResponse(BaseModel):
    memo_id: str
    instrument_id: str
    title: str
    executive_summary: str
    bull_case: str
    base_case: str
    bear_case: str
    invalidation_conditions: List[str]
    confidence: str = Field(..., pattern="^(low|medium|high)$")
    evidence_classification: str
    sources: List[str]
    generated_at: datetime
    model_used: str
    research_only: bool = True
    not_financial_advice: bool = True


class SignalRequest(BaseModel):
    instrument_id: str
    strategy_family: str = Field(
        ..., description="trend|mean_reversion|breakout|fundamental|event_driven|risk_management"
    )
    lookback_period: str = Field(default="90d")
    risk_budget: Optional[float] = Field(default=None, description="Max position risk %")
    prices: Optional[List[float]] = Field(
        default=None, description="Historical price series (most recent last)"
    )
    timestamps: Optional[List[str]] = Field(
        default=None, description="ISO timestamps for each price point"
    )

    @field_validator("prices")
    @classmethod
    def validate_prices(cls, prices):
        if any(
            isinstance(price, bool)
            or not isinstance(price, (int, float))
            or not math.isfinite(price)
            or price <= 0
            for price in prices or ()
        ):
            raise ValueError("Historical prices must be finite positive numbers")
        if prices:
            quoted_price(prices[-1])
        return prices


class EstimatedCosts(BaseModel):
    """Cost breakdown persisted with a proposed order."""

    commission: float
    exchange_fee: float
    spread: float
    slippage: float
    tax: float
    total: float
    total_rate: float = Field(
        ..., description="Scheduled rate as a fraction of notional"
    )
    effective_rate: Optional[float] = Field(
        None,
        description=(
            "Realized rate including the minimum-commission top-up; "
            "null on legacy records"
        ),
    )
    min_commission_applied: Optional[bool] = Field(
        None,
        description=(
            "Whether the minimum commission bound the order; "
            "null on legacy records"
        ),
    )
    cost_model_version: str = LEGACY_COST_MODEL_VERSION

    @field_validator("cost_model_version", mode="before")
    @classmethod
    def normalize_version(cls, value: Any) -> str:
        return resolve_cost_model_version({"cost_model_version": value})


class SuggestedPlan(BaseModel):
    """Proposed order attached to a research signal; human approval required."""

    instrument_id: str
    side: str = Field(..., pattern="^(BUY|SELL)$")
    quantity: int
    price: str
    timestamp: str
    thesis: str
    evidence: str
    human_approval: bool
    estimated_costs: EstimatedCosts


class SignalResponse(BaseModel):
    signal_id: str
    instrument_id: str
    side: Optional[str] = Field(None, pattern="^(BUY|SELL|HOLD)$")
    strength: float = Field(..., ge=0.0, le=1.0, description="Signal confidence 0-1")
    reasoning: str
    evidence_classification: str
    suggested_plan: Optional[SuggestedPlan] = None
    human_review_required: bool = True
    generated_at: datetime
    strategy_family: Optional[str] = None
    cost_model_version: str = Field(
        LEGACY_COST_MODEL_VERSION,
        description=(
            "Cost model schedule used to produce estimated costs; "
            "legacy-unversioned when absent or invalid"
        ),
    )

    @field_validator("cost_model_version", mode="before")
    @classmethod
    def normalize_version(cls, value: Any) -> str:
        return resolve_cost_model_version({"cost_model_version": value})


class SummarizeRequest(BaseModel):
    texts: List[str] = Field(..., min_length=1, description="Texts to summarize")
    topic: str = Field(..., description="Topic area for classification")


class SummarizeResponse(BaseModel):
    summary_id: str
    summary: str
    key_points: List[str]
    evidence_classification: str
    generated_at: datetime


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    conversation_id: Optional[str] = None
    context: Optional[dict] = None


class ChatResponse(BaseModel):
    response: str
    conversation_id: str
    evidence_classification: str
    sources: List[str] = []
