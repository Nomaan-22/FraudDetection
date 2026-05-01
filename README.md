# UPI Fraud Intelligence Lab

A full-stack research demo for a BE final-year major project: UPI fraud detection using evolved PaySim-style data, behavioral feature engineering, XGBoost, SHAP, and graph features.

## What It Demonstrates

- Dataset evolution from shortcut-prone PaySim to a harder behavioral sandbox and DS Evolution dataset.
- Transaction, behavioral, and graph feature engineering with intuition.
- Chronological model pipeline using XGBoost and imbalance-aware training.
- Experiment evidence: ablation, model comparison, false-positive reduction, and graph precision/recall trade-off.
- Interactive scoring surface for demoing why behavior and graph context matter.
- FastAPI inference backend that loads the serialized XGBoost model and train-time feature lookups.
- Real-time transaction simulator that generates live events, classifies them, and explains the result using model contributors.

## Architecture

- `src/`: React + TypeScript frontend.
- `backend/app/`: FastAPI inference API.
- `ml_artifacts/`: exported Colab artifacts, including `xgb_hybrid_graph.json`, feature columns, behavior lookups, and graph lookups.
- `ARCHITECTURE.md`: reviewer-friendly explanation of the frontend/backend/model-service design.

## Real-Time Simulation

- The app includes a live transaction simulator section.
- It generates realistic transaction events using your exported behavior and graph artifacts.
- Each generated event is scored by the trained XGBoost model.
- The UI shows:
  - fraud / legit verdict
  - probability score
  - explanation lines
  - top model contributors from XGBoost contribution scores

## Run The Full Stack

Install frontend dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
python -m venv .venv
.\.venv\Scripts\python -m pip install -r backend\requirements.txt
```

Start the ML API:

```bash
npm run api
```

In a second terminal, start the frontend:

```bash
npm run dev
```

Open the Vite URL shown in the terminal. The frontend proxies `/api/*` requests to `http://127.0.0.1:8000`.

Backend API docs are available at:

```text
http://127.0.0.1:8000/docs
```

If you run only `npm run dev` without the backend, the UI still works with the local heuristic fallback.

## Build

```bash
npm run build
```

## Source Notes

The metric values were taken from the provided notebooks:

- `C:\Users\MOHMMED NOMAAN\Downloads\DS_Evolution.ipynb`
- `C:\Users\MOHMMED NOMAAN\Downloads\Testing_newDS (3).ipynb`

The live scoring panel now uses the FastAPI XGBoost backend when it is running. If the API is offline, it falls back to a transparent local heuristic so the presentation still works.
