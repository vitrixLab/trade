"""Schemas for AI research endpoints."""

import json

from pydantic import BaseModel, Field, field_validator, model_validator
from typing import Optional, List, Dict, Any, Literal
from datetime import datetime
from math import isfinite

from app.precise_time import parse_instant

from app.strategies.cost_model import (
    quoted_price,
    validate_instrument,
    LEGACY_COST_MODEL_VERSION,
    resolve_cost_model_version,
)


class ResearchMemoRequest(BaseModel):
    instrument_id: str = Field(..., min_length=1, max_length=64, description="Instrument identifier")
    market_context: str = Field(..., min_length=1, max_length=8000, description="Current market observations")
    research_question: str = Field(..., min_length=1, max_length=2000, description="Question to investigate")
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
    human_review_required: bool = True


class SignalRequest(BaseModel):
    model_config = {"extra": "forbid"}
    currency: Literal["USD"] = "USD"
    instrument_id: str
    strategy_family: str = Field(
        ..., description="trend|mean_reversion|breakout|fundamental|event_driven|risk_management"
    )
    lookback_period: str = Field(default="90d")
    risk_budget: Optional[float] = Field(default=None, description="Max position risk %")
    prices: Optional[List[float]] = Field(
        default=None, max_length=10000, description="Finite positive USD observations up to 1e12. Only the final price must round to a positive cent quote."
    )
    timestamps: Optional[List[str]] = Field(
        default=None, max_length=10000, description="ISO timestamps for each price point"
    )

    _instrument = field_validator("instrument_id")(validate_instrument)

    @model_validator(mode="after")
    def validate_times(self):
        if self.timestamps is not None:
            if len(self.timestamps) != len(self.prices or []):
                raise ValueError("Supply one timestamp per price")
            previous = None
            for text in self.timestamps:
                instant = parse_instant(text)
                if instant.utcoffset() is None or (previous is not None and instant <= previous):
                    raise ValueError("Expected strictly increasing timestamps with offsets")
                previous = instant
        return self

    @field_validator("prices")
    @classmethod
    def validate_prices(cls, prices):
        if prices:
            if any(not isfinite(price) or not 0 < price <= 1e12 for price in prices):
                raise ValueError("Prices must be finite, positive and at most 1e12")
            quoted_price(prices[-1])
        return prices


class EstimatedCosts(BaseModel):
    """Cost breakdown persisted with a proposed order."""

    # Historical records without currency must never acquire a USD label on read.
    currency: Optional[Literal["USD"]] = None
    commission: float
    exchange_fee: float
    spread: float
    slippage: float
    tax: float
    total: float
    amounts_cents: Optional[Dict[str, int]] = None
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

    currency: Optional[Literal["USD"]] = None
    instrument_id: str
    side: str = Field(..., pattern="^(BUY|SELL)$")
    quantity: int
    price: str
    timestamp: Optional[str] = Field(None, description="Final observation time, if supplied")
    thesis: str
    evidence: str
    human_approval: bool
    estimated_costs: EstimatedCosts


class SignalResponse(BaseModel):
    currency: Optional[Literal["USD"]] = None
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
    texts: List[str] = Field(..., min_length=1, max_length=10, description="Texts to summarize")
    topic: str = Field(..., min_length=1, max_length=300, description="Topic area for classification")

    @field_validator("texts")
    @classmethod
    def bound_texts(cls, texts):
        if any(not text.strip() or len(text) > 8000 for text in texts):
            raise ValueError("Each text must be non-empty and at most 8000 characters")
        if sum(len(text) for text in texts) > 16000:
            raise ValueError("Total text length must be at most 16000 characters")
        return texts


class SummarizeResponse(BaseModel):
    summary_id: str
    summary: str
    key_points: List[str]
    evidence_classification: str
    generated_at: datetime
    model_used: str
    research_only: bool = True
    not_financial_advice: bool = True
    human_review_required: bool = True


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=8000)
    conversation_id: Optional[str] = Field(default=None, max_length=128)
    context: Optional[dict] = None

    @model_validator(mode="after")
    def bound_context(self):
        if self.conversation_id is not None and not self.conversation_id.strip():
            raise ValueError("conversation_id must not be blank")
        if self.context is not None and len(json.dumps(self.context, ensure_ascii=True)) > 16000:
            raise ValueError("context must be at most 16000 serialized characters")
        return self


class ChatResponse(BaseModel):
    response: str
    conversation_id: str
    evidence_classification: str
    sources: List[str] = Field(default_factory=list)
    model_used: str
    research_only: bool = True
    not_financial_advice: bool = True
    human_review_required: bool = True
