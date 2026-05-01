# UPI Fraud Intelligence Lab Architecture

## Stack

- Frontend: React + TypeScript + Vite
- Backend: FastAPI
- ML runtime: XGBoost + pandas + NumPy
- Artifacts: serialized XGBoost model, feature columns, train-time behavioral lookups, train-time graph lookups, threshold config

## Request Flow

1. React collects a transaction from the live analyzer.
2. React sends the raw transaction to `POST /api/predict`.
3. FastAPI validates the payload with Pydantic.
4. The model service reconstructs the exact notebook features:
   - train-derived sender behavior
   - train-derived recipient behavior
   - transaction balance features
   - graph degree, PageRank, and clustering context
5. XGBoost returns the fraud probability.
6. The API returns probability, threshold decision, feature values, and explanation hints.

## Explanation Strategy

- The backend uses XGBoost native contribution scores via `pred_contribs=True`.
- The API returns the strongest feature contributors, whether they push toward fraud or legitimacy.
- The frontend renders those contributors as explanation cards beside the final verdict.

## API Endpoints

- `GET /api/health`: confirms model/artifact readiness and lookup-table sizes.
- `GET /api/samples`: returns exported notebook sample transactions for live demo testing.
- `POST /api/predict`: accepts a raw UPI-style transaction and returns the trained XGBoost fraud probability.
- `GET /api/simulate`: generates a realistic live transaction profile, scores it, and returns model contributors for explanation.

## Artifact Contract

The backend expects these files inside `ml_artifacts/` or `ml_artifacts/ml_artifacts/`:

- `xgb_hybrid_graph.json`
- `feature_columns.json`
- `threshold.json`
- `sender_behavior.csv`
- `recipient_behavior.csv`
- `graph_lookup.csv`
- `sample_test_transactions.csv` for demo samples, optional but recommended

## Why This Is Stronger Than A Frontend-Only Demo

- The reviewer can inspect a real inference boundary.
- Model artifacts are separate from application code.
- Feature engineering is reproduced in one backend service instead of hard-coded in the UI.
- The UI still works as a presentation surface, while the backend handles the ML responsibility.
- FastAPI can serve the production frontend from `dist/` after `npm run build`.
