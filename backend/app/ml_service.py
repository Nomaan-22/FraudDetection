from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path

import numpy as np
import pandas as pd
from xgboost import Booster, DMatrix

from .schemas import TransactionRequest


REQUIRED_ARTIFACTS = {
    "xgb_hybrid_graph.json",
    "feature_columns.json",
    "threshold.json",
    "sender_behavior.csv",
    "recipient_behavior.csv",
    "graph_lookup.csv",
}


class FraudModelService:
    def __init__(self) -> None:
        self.project_root = Path(__file__).resolve().parents[2]
        self.artifact_dir = self._find_artifact_dir()
        self.feature_columns = self._load_json("feature_columns.json")
        self.thresholds = self._load_json("threshold.json")
        self.default_threshold = float(self.thresholds.get("default_threshold", 0.5))

        self.model = Booster()
        self.model.load_model(str(self.artifact_dir / "xgb_hybrid_graph.json"))

        self.sender_lookup = self._load_sender_lookup()
        self.recipient_lookup = self._load_recipient_lookup()
        self.graph_lookup = self._load_graph_lookup()
        self.samples = self._load_samples()
        self.rng = np.random.default_rng()
        self._prepare_simulation_pools()

    def _find_artifact_dir(self) -> Path:
        candidates: list[Path] = []
        env_path = os.getenv("ML_ARTIFACT_DIR")
        if env_path:
            candidates.append(Path(env_path))

        candidates.extend(
            [
                self.project_root / "ml_artifacts",
                self.project_root / "ml_artifacts" / "ml_artifacts",
            ]
        )

        for candidate in candidates:
            if candidate.exists() and REQUIRED_ARTIFACTS.issubset({p.name for p in candidate.iterdir()}):
                return candidate

        for candidate in (self.project_root / "ml_artifacts").rglob("xgb_hybrid_graph.json"):
            folder = candidate.parent
            if REQUIRED_ARTIFACTS.issubset({p.name for p in folder.iterdir()}):
                return folder

        checked = ", ".join(str(path) for path in candidates)
        raise FileNotFoundError(f"Could not find ML artifacts. Checked: {checked}")

    def _load_json(self, filename: str):
        with open(self.artifact_dir / filename, "r", encoding="utf-8") as file:
            return json.load(file)

    def _load_sender_lookup(self) -> pd.DataFrame:
        df = pd.read_csv(self.artifact_dir / "sender_behavior.csv")
        return df.groupby("nameOrig", as_index=True).max(numeric_only=True).fillna(0)

    def _load_recipient_lookup(self) -> pd.DataFrame:
        df = pd.read_csv(self.artifact_dir / "recipient_behavior.csv")
        return df.groupby("nameDest", as_index=True).max(numeric_only=True).fillna(0)

    def _load_graph_lookup(self) -> pd.DataFrame:
        df = pd.read_csv(self.artifact_dir / "graph_lookup.csv")
        return df.groupby("account", as_index=True).max(numeric_only=True).fillna(0)

    def _load_samples(self) -> pd.DataFrame:
        sample_path = self.artifact_dir / "sample_test_transactions.csv"
        if not sample_path.exists():
            return pd.DataFrame()
        return pd.read_csv(sample_path)

    def _prepare_simulation_pools(self) -> None:
        sender = self.sender_lookup
        recipient = self.recipient_lookup
        graph = self.graph_lookup

        self.high_activity_senders = sender[
            (sender["sender_txn_count"] >= 25) & (sender["sender_diversity_ratio"] >= 0.55)
        ]
        self.low_activity_senders = sender[
            (sender["sender_txn_count"] <= 5)
        ]
        self.vendor_like_recipients = recipient[
            (recipient["recipient_txn_count"] >= 25) & (recipient["recipient_diversity_ratio"] >= 0.45)
        ]
        self.low_clustering_accounts = graph[
            (graph["clustering"] <= 0.15) & ((graph["out_degree"] + graph["in_degree"]) >= 1)
        ]
        self.high_pagerank_accounts = graph[
            graph["pagerank"] >= graph["pagerank"].quantile(0.85)
        ]

    def _sample_index(self, frame: pd.DataFrame, fallback: pd.DataFrame | None = None) -> str:
        chosen = frame
        if chosen.empty:
            chosen = fallback if fallback is not None else pd.DataFrame(index=self.graph_lookup.index)
        index_values = chosen.index.to_numpy()
        if len(index_values) == 0:
            raise ValueError("No accounts available to sample from.")
        return str(index_values[self.rng.integers(0, len(index_values))])

    def health(self) -> dict[str, object]:
        return {
            "status": "ready",
            "artifact_dir": str(self.artifact_dir),
            "model_loaded": True,
            "feature_count": len(self.feature_columns),
            "sender_lookup_rows": int(len(self.sender_lookup)),
            "recipient_lookup_rows": int(len(self.recipient_lookup)),
            "graph_lookup_rows": int(len(self.graph_lookup)),
            "default_threshold": self.default_threshold,
        }

    def sample_records(self, limit: int = 8) -> list[dict[str, object]]:
        if self.samples.empty:
            return []
        records = self.samples.head(limit).replace({np.nan: None}).to_dict(orient="records")
        return records

    def simulate_transaction(self, profile: str | None = None, threshold: float | None = None) -> dict[str, object]:
        simulation_profile = (profile or "random").lower()
        transaction, story, resolved_profile = self._generate_transaction(simulation_profile)
        prediction = self.predict(
            TransactionRequest(
                **transaction,
                threshold=threshold if threshold is not None else self.default_threshold,
            )
        )
        return {
            "profile": resolved_profile,
            "simulation_story": story,
            "transaction": transaction,
            "prediction": prediction,
        }

    def _generate_transaction(self, profile: str) -> tuple[dict[str, object], str, str]:
        if profile == "random":
            profile = str(self.rng.choice(
                ["stealth_fraud", "micro_scammer", "vendor_payment", "mule_chain", "observed_sample"]
            ))

        if profile == "observed_sample" and not self.samples.empty:
            row = self.samples.sample(1, random_state=int(self.rng.integers(1, 10_000))).iloc[0]
            transaction = {
                "step": int(row.get("step", 0)),
                "type": str(row.get("type", "TRANSFER")),
                "amount": float(row["amount"]),
                "nameOrig": str(row["nameOrig"]),
                "oldbalanceOrg": float(row["oldbalanceOrg"]),
                "newbalanceOrig": float(row["newbalanceOrig"]),
                "nameDest": str(row["nameDest"]),
                "oldbalanceDest": float(row.get("oldbalanceDest", 0.0)),
                "newbalanceDest": float(row.get("newbalanceDest", 0.0)),
            }
            return transaction, "Sampled from exported notebook transactions for a real observed test case.", profile

        if profile == "stealth_fraud":
            sender = self._sample_index(self.high_activity_senders, self.sender_lookup)
            recipient = self._sample_index(self.recipient_lookup, self.recipient_lookup)
            amount = float(self.rng.uniform(500, 3000))
            oldbalance = float(amount * self.rng.uniform(2.0, 5.0))
            newbalance = float(oldbalance - amount)
            return (
                {
                    "step": int(self.rng.integers(360, 744)),
                    "type": "TRANSFER",
                    "amount": amount,
                    "nameOrig": sender,
                    "oldbalanceOrg": oldbalance,
                    "newbalanceOrig": newbalance,
                    "nameDest": recipient,
                    "oldbalanceDest": 0.0,
                    "newbalanceDest": amount,
                },
                "Stealth profile: balance drop looks normal, but sender behavior and graph context may still look suspicious.",
                profile,
            )

        if profile == "micro_scammer":
            sender = self._sample_index(self.high_activity_senders, self.sender_lookup)
            recipient = self._sample_index(self.recipient_lookup, self.recipient_lookup)
            amount = float(self.rng.uniform(50, 2000))
            oldbalance = float(amount * self.rng.uniform(1.2, 3.0))
            newbalance = float(amount * self.rng.uniform(0.0, 0.8))
            return (
                {
                    "step": int(self.rng.integers(240, 744)),
                    "type": "TRANSFER",
                    "amount": amount,
                    "nameOrig": sender,
                    "oldbalanceOrg": oldbalance,
                    "newbalanceOrig": newbalance,
                    "nameDest": recipient,
                    "oldbalanceDest": 0.0,
                    "newbalanceDest": amount,
                },
                "Micro-scammer profile: many small outward transfers using a high-diversity sender account.",
                profile,
            )

        if profile == "vendor_payment":
            sender = self._sample_index(self.low_activity_senders, self.sender_lookup)
            recipient = self._sample_index(self.vendor_like_recipients, self.recipient_lookup)
            amount = float(self.rng.uniform(200, 5000))
            oldbalance = float(amount * self.rng.uniform(4.0, 20.0))
            newbalance = float(max(0.0, oldbalance - amount * self.rng.uniform(0.9, 1.05)))
            return (
                {
                    "step": int(self.rng.integers(1, 744)),
                    "type": "TRANSFER",
                    "amount": amount,
                    "nameOrig": sender,
                    "oldbalanceOrg": oldbalance,
                    "newbalanceOrig": newbalance,
                    "nameDest": recipient,
                    "oldbalanceDest": float(self.rng.uniform(0.0, 50_000.0)),
                    "newbalanceDest": float(self.rng.uniform(10_000.0, 90_000.0)),
                },
                "Vendor payment profile: high incoming recipient activity should often reduce suspicion even when volume is high.",
                profile,
            )

        if profile == "mule_chain":
            sender = self._sample_index(self.low_clustering_accounts, self.graph_lookup)
            recipient = self._sample_index(self.high_pagerank_accounts, self.graph_lookup)
            amount = float(self.rng.uniform(300, 4000))
            oldbalance = float(amount * self.rng.uniform(1.5, 4.0))
            newbalance = float(max(0.0, oldbalance - amount))
            return (
                {
                    "step": int(self.rng.integers(120, 744)),
                    "type": "TRANSFER",
                    "amount": amount,
                    "nameOrig": sender,
                    "oldbalanceOrg": oldbalance,
                    "newbalanceOrig": newbalance,
                    "nameDest": recipient,
                    "oldbalanceDest": 0.0,
                    "newbalanceDest": amount,
                },
                "Mule-chain profile: sparse graph structure and forwarding-style behavior are emphasized.",
                profile,
            )

        return self._generate_transaction("random")

    def predict(self, request: TransactionRequest) -> dict[str, object]:
        feature_values, signals = self._build_features(request)
        frame = pd.DataFrame(
            [{column: feature_values.get(column, 0.0) for column in self.feature_columns}],
            columns=self.feature_columns,
        )

        matrix = DMatrix(frame, feature_names=self.feature_columns)
        probability = float(self.model.predict(matrix)[0])
        top_contributors = self._top_contributors(matrix, feature_values)
        threshold = request.threshold if request.threshold is not None else self.default_threshold
        is_fraud = probability >= threshold

        return {
            "probability": probability,
            "threshold": threshold,
            "is_fraud": bool(is_fraud),
            "risk_band": self._risk_band(probability),
            "model_version": "xgb_hybrid_graph",
            "feature_values": {key: float(value) for key, value in feature_values.items()},
            "signals": signals,
            "explanation": self._explain(request, feature_values, signals, probability, top_contributors),
            "top_contributors": top_contributors,
        }

    def _build_features(self, request: TransactionRequest) -> tuple[dict[str, float], dict[str, float | bool]]:
        sender = self._lookup(self.sender_lookup, request.nameOrig)
        recipient = self._lookup(self.recipient_lookup, request.nameDest)
        sender_graph = self._lookup(self.graph_lookup, request.nameOrig)
        recipient_graph = self._lookup(self.graph_lookup, request.nameDest)

        amount_balance_ratio = request.amount / (request.oldbalanceOrg + 1)
        balance_drop = request.oldbalanceOrg - request.newbalanceOrig
        balance_drop_dev = balance_drop - request.amount

        feature_values = {
            "sender_txn_count": sender.get("sender_txn_count", 0.0),
            "sender_unique_recipients": sender.get("sender_unique_recipients", 0.0),
            "sender_diversity_ratio": sender.get("sender_diversity_ratio", 0.0),
            "recipient_txn_count": recipient.get("recipient_txn_count", 0.0),
            "recipient_unique_senders": recipient.get("recipient_unique_senders", 0.0),
            "recipient_diversity_ratio": recipient.get("recipient_diversity_ratio", 0.0),
            "log_amount_balance_ratio": float(np.log1p(amount_balance_ratio)),
            "log_balance_drop": float(np.log1p(abs(balance_drop))),
            "log_balance_drop_dev": float(np.sign(balance_drop_dev) * np.log1p(abs(balance_drop_dev))),
            "out_degree": sender_graph.get("out_degree", 0.0),
            "in_degree": recipient_graph.get("in_degree", 0.0),
            "pagerank_sender": sender_graph.get("pagerank", 0.0),
            "pagerank_recipient": recipient_graph.get("pagerank", 0.0),
            "clustering_sender": sender_graph.get("clustering", 0.0),
            "clustering_recipient": recipient_graph.get("clustering", 0.0),
        }

        signals = {
            "amount_balance_ratio": float(amount_balance_ratio),
            "balance_drop": float(balance_drop),
            "balance_drop_dev": float(balance_drop_dev),
            "sender_seen_in_training": bool(request.nameOrig in self.sender_lookup.index),
            "recipient_seen_in_training": bool(request.nameDest in self.recipient_lookup.index),
            "sender_seen_in_graph": bool(request.nameOrig in self.graph_lookup.index),
            "recipient_seen_in_graph": bool(request.nameDest in self.graph_lookup.index),
        }
        return feature_values, signals

    @staticmethod
    def _lookup(table: pd.DataFrame, key: str) -> dict[str, float]:
        if key not in table.index:
            return {}
        row = table.loc[key]
        if isinstance(row, pd.DataFrame):
            row = row.iloc[0]
        return {str(column): float(value) for column, value in row.items()}

    @staticmethod
    def _risk_band(probability: float) -> str:
        if probability >= 0.82:
            return "Critical"
        if probability >= 0.62:
            return "High"
        if probability >= 0.38:
            return "Watch"
        return "Low"

    def _top_contributors(self, matrix: DMatrix, feature_values: dict[str, float]) -> list[dict[str, object]]:
        contribs = self.model.predict(matrix, pred_contribs=True)[0]
        items: list[dict[str, object]] = []
        for feature, contribution in zip(self.feature_columns, contribs[:-1]):
            contribution_value = float(contribution)
            if abs(contribution_value) < 1e-8:
                continue
            items.append(
                {
                    "feature": feature,
                    "value": float(feature_values.get(feature, 0.0)),
                    "contribution": contribution_value,
                    "direction": "pushes_to_fraud" if contribution_value > 0 else "pushes_to_legit",
                    "insight": self._feature_insight(feature, contribution_value, feature_values.get(feature, 0.0)),
                }
            )

        items.sort(key=lambda item: abs(float(item["contribution"])), reverse=True)
        return items[:5]

    @staticmethod
    def _feature_insight(feature: str, contribution: float, value: float) -> str:
        direction = "raised" if contribution > 0 else "reduced"
        templates = {
            "sender_txn_count": f"Sender activity volume {direction} the fraud score.",
            "sender_unique_recipients": f"Recipient spread from this sender {direction} the fraud score.",
            "sender_diversity_ratio": f"Sender diversity pattern {direction} the fraud score.",
            "recipient_txn_count": f"Recipient incoming volume {direction} the fraud score.",
            "recipient_unique_senders": f"Recipient sender diversity {direction} the fraud score.",
            "recipient_diversity_ratio": f"Recipient hub structure {direction} the fraud score.",
            "log_amount_balance_ratio": f"Transfer size relative to sender balance {direction} the fraud score.",
            "log_balance_drop": f"Absolute balance drop {direction} the fraud score.",
            "log_balance_drop_dev": f"Mismatch between balance drop and amount {direction} the fraud score.",
            "out_degree": f"Sender out-degree in the graph {direction} the fraud score.",
            "in_degree": f"Recipient in-degree in the graph {direction} the fraud score.",
            "pagerank_sender": f"Sender graph centrality {direction} the fraud score.",
            "pagerank_recipient": f"Recipient graph centrality {direction} the fraud score.",
            "clustering_sender": f"Sender clustering structure {direction} the fraud score.",
            "clustering_recipient": f"Recipient clustering structure {direction} the fraud score.",
        }
        return templates.get(feature, f"{feature} with value {value:.4f} {direction} the fraud score.")

    @staticmethod
    def _explain(
        request: TransactionRequest,
        features: dict[str, float],
        signals: dict[str, float | bool],
        probability: float,
        top_contributors: list[dict[str, object]],
    ) -> list[str]:
        reasons: list[str] = []
        if signals["amount_balance_ratio"] > 0.7:
            reasons.append("Large transfer relative to the sender balance.")
        if abs(float(signals["balance_drop_dev"])) > request.amount * 0.2:
            reasons.append("Balance drop deviation is materially different from the transfer amount.")
        if abs(float(signals["balance_drop_dev"])) < request.amount * 0.05 and features["sender_txn_count"] > 25:
            reasons.append("Stealth pattern: low balance anomaly but high sender activity.")
        if features["sender_txn_count"] > 35 and features["sender_diversity_ratio"] > 0.62:
            reasons.append("Micro-scammer signature: high sender activity across many recipients.")
        if features["recipient_txn_count"] > 60 and features["recipient_diversity_ratio"] > 0.45:
            reasons.append("Vendor-hub context is present, so high activity alone is not treated as fraud.")
        if features["pagerank_sender"] > 0 or features["pagerank_recipient"] > 0:
            reasons.append("Graph context was available from the train-time transaction network.")
        if not bool(signals["sender_seen_in_training"]) or not bool(signals["recipient_seen_in_training"]):
            reasons.append("One or more accounts were unseen in train-time behavior lookups, so defaults were used.")
        if top_contributors:
            strongest = top_contributors[0]
            reasons.append(f"Strongest model driver: {strongest['insight']}")
        if not reasons:
            reasons.append("The model prediction is driven by combined feature interactions rather than one dominant rule.")
        reasons.append(f"Model probability: {probability:.4f}.")
        return reasons


@lru_cache(maxsize=1)
def get_model_service() -> FraudModelService:
    return FraudModelService()
