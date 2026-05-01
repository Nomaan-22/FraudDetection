export type PredictionRequest = {
  step?: number;
  type: string;
  amount: number;
  nameOrig: string;
  oldbalanceOrg: number;
  newbalanceOrig: number;
  nameDest: string;
  oldbalanceDest: number;
  newbalanceDest: number;
  threshold: number;
};

export type PredictionResponse = {
  probability: number;
  threshold: number;
  is_fraud: boolean;
  risk_band: string;
  model_version: string;
  feature_values: Record<string, number>;
  signals: Record<string, number | boolean>;
  explanation: string[];
  top_contributors: Array<{
    feature: string;
    value: number;
    contribution: number;
    direction: "pushes_to_fraud" | "pushes_to_legit";
    insight: string;
  }>;
};

export type SampleTransaction = {
  step?: number;
  type?: string;
  amount: number;
  nameOrig: string;
  oldbalanceOrg: number;
  newbalanceOrig: number;
  nameDest: string;
  oldbalanceDest?: number;
  newbalanceDest?: number;
  isFraud?: number;
  sender_txn_count?: number;
  sender_unique_recipients?: number;
  sender_diversity_ratio?: number;
  recipient_txn_count?: number;
  recipient_unique_senders?: number;
  recipient_diversity_ratio?: number;
  pagerank_sender?: number;
  clustering_sender?: number;
};

export type SimulationResponse = {
  profile: string;
  simulation_story: string;
  transaction: Omit<PredictionRequest, "threshold">;
  prediction: PredictionResponse;
};

const API_BASE = import.meta.env.VITE_API_BASE ?? "";

export async function predictTransaction(
  payload: PredictionRequest,
  signal?: AbortSignal,
): Promise<PredictionResponse> {
  const response = await fetch(`${API_BASE}/api/predict`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Prediction failed with HTTP ${response.status}`);
  }

  return response.json();
}

export async function fetchSampleTransactions(limit = 5): Promise<SampleTransaction[]> {
  const response = await fetch(`${API_BASE}/api/samples?limit=${limit}`);
  if (!response.ok) {
    throw new Error(`Sample fetch failed with HTTP ${response.status}`);
  }
  const payload = (await response.json()) as { samples: SampleTransaction[] };
  return payload.samples;
}

export async function simulateTransaction(
  profile = "random",
  threshold = 0.5,
  signal?: AbortSignal,
): Promise<SimulationResponse> {
  const params = new URLSearchParams({
    profile,
    threshold: String(threshold),
  });
  const response = await fetch(`${API_BASE}/api/simulate?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`Simulation failed with HTTP ${response.status}`);
  }
  return response.json();
}
