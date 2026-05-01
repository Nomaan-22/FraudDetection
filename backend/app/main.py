from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .ml_service import FraudModelService, get_model_service
from .schemas import HealthResponse, PredictionResponse, SampleResponse, SimulationResponse, TransactionRequest


PROJECT_ROOT = Path(__file__).resolve().parents[2]
DIST_DIR = PROJECT_ROOT / "dist"

app = FastAPI(
    title="UPI Fraud Intelligence API",
    description="FastAPI inference layer for the XGBoost Hybrid + Graph fraud model.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", response_model=HealthResponse)
def health(service: FraudModelService = Depends(get_model_service)):
    return service.health()


@app.post("/api/predict", response_model=PredictionResponse)
def predict(
    payload: TransactionRequest,
    service: FraudModelService = Depends(get_model_service),
):
    if payload.type.upper() != "TRANSFER":
        raise HTTPException(status_code=400, detail="This trained model expects TRANSFER transactions only.")
    return service.predict(payload)


@app.get("/api/samples", response_model=SampleResponse)
def samples(
    limit: int = Query(default=8, ge=1, le=50),
    service: FraudModelService = Depends(get_model_service),
):
    return {"samples": service.sample_records(limit)}


@app.get("/api/simulate", response_model=SimulationResponse)
def simulate(
    profile: str = Query(default="random"),
    threshold: float | None = Query(default=None, ge=0, le=1),
    service: FraudModelService = Depends(get_model_service),
):
    return service.simulate_transaction(profile=profile, threshold=threshold)


if (DIST_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=DIST_DIR / "assets"), name="assets")


@app.get("/{full_path:path}", include_in_schema=False)
def serve_frontend(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API route not found")

    index_path = DIST_DIR / "index.html"
    if index_path.exists():
        return FileResponse(index_path)

    raise HTTPException(
        status_code=404,
        detail="Frontend build not found. Run `npm run build` or use `npm run dev`.",
    )
