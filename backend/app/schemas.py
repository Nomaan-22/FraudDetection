from typing import Any, Literal

from pydantic import BaseModel, Field


class TransactionPayload(BaseModel):
    step: int | None = None
    type: str = "TRANSFER"
    amount: float = Field(gt=0)
    nameOrig: str = Field(min_length=1)
    oldbalanceOrg: float = Field(ge=0)
    newbalanceOrig: float = Field(ge=0)
    nameDest: str = Field(min_length=1)
    oldbalanceDest: float = Field(default=0, ge=0)
    newbalanceDest: float = Field(default=0, ge=0)


class TransactionRequest(TransactionPayload):
    threshold: float | None = Field(default=None, ge=0, le=1)


class ContributionItem(BaseModel):
    feature: str
    value: float
    contribution: float
    direction: Literal["pushes_to_fraud", "pushes_to_legit"]
    insight: str


class PredictionResponse(BaseModel):
    probability: float
    threshold: float
    is_fraud: bool
    risk_band: str
    model_version: str
    feature_values: dict[str, float]
    signals: dict[str, float | bool]
    explanation: list[str]
    top_contributors: list[ContributionItem]


class HealthResponse(BaseModel):
    status: str
    artifact_dir: str
    model_loaded: bool
    feature_count: int
    sender_lookup_rows: int
    recipient_lookup_rows: int
    graph_lookup_rows: int
    default_threshold: float


class SampleResponse(BaseModel):
    samples: list[dict[str, Any]]


class SimulationResponse(BaseModel):
    profile: str
    simulation_story: str
    transaction: TransactionPayload
    prediction: PredictionResponse
