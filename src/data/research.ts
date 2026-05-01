export type Metric = {
  label: string;
  value: string;
  detail: string;
};

export type Experiment = {
  name: string;
  roc: number;
  pr: number;
  mcc: number;
  note: string;
};

export type ModelResult = {
  model: string;
  roc: number;
  pr: number;
  mcc: number;
  trainTime: number;
};

export type EvolutionStep = {
  stage: string;
  title: string;
  accent: "blue" | "red" | "green" | "gold";
  summary: string;
  additions: string[];
  result: string;
};

export type FeatureGroup = {
  title: string;
  formula: string;
  intuition: string;
};

export type GraphTradeoff = {
  label: string;
  fp: number;
  fn: number;
  precision: number;
  recall: number;
  mcc: number;
};

export const heroMetrics: Metric[] = [
  {
    label: "Final dataset",
    value: "564,570",
    detail: "TRANSFER-only UPI-style transactions",
  },
  {
    label: "Fraud cases",
    value: "14,433",
    detail: "including stealth scammers",
  },
  {
    label: "Best MCC",
    value: "0.904",
    detail: "XGBoost with graph context",
  },
  {
    label: "FP reduction",
    value: "56%",
    detail: "2,059 to 906 after graph features",
  },
];

export const evolutionSteps: EvolutionStep[] = [
  {
    stage: "Stage 0",
    title: "PaySim Shortcut Removal",
    accent: "blue",
    summary:
      "Kept only TRANSFER records so the model could not learn a type-based shortcut.",
    additions: [
      "Removed transaction-type leakage",
      "Reduced obvious balance anomaly dominance",
      "Prepared a harder UPI-style fraud task",
    ],
    result: "The model must inspect behavior and transaction context.",
  },
  {
    stage: "Stage 1",
    title: "Behavioral Sandbox",
    accent: "green",
    summary:
      "Injected micro-scammers, legitimate repeat users, and vendor hubs to create realistic repeated account behavior.",
    additions: [
      "Micro-scammers: many victims, small amounts",
      "Legit repeat users: high activity but low malicious intent",
      "Vendor hubs: many incoming senders with legitimate structure",
    ],
    result: "High activity no longer equals fraud.",
  },
  {
    stage: "Stage 2",
    title: "DS Evolution",
    accent: "red",
    summary:
      "Added stealth fraud, mule chains, and noisy legitimate transactions to break financial anomaly shortcuts.",
    additions: [
      "Stealth fraud: deviation = 0 but still fraudulent",
      "Mule chains: A to B to C forwarding structure",
      "Legit noise: balance mismatch in non-fraud users",
    ],
    result: "Fraud detection becomes an interaction problem.",
  },
];

export const featureGroups: FeatureGroup[] = [
  {
    title: "Transaction",
    formula: "ratio = amount / (oldBalance + 1)",
    intuition:
      "Measures whether a transfer is unusually large relative to the sender balance.",
  },
  {
    title: "Balance Deviation",
    formula: "dev = (oldBalance - newBalance) - amount",
    intuition:
      "Captures suspicious accounting mismatch, then gets softened with signed log transform.",
  },
  {
    title: "Behavior",
    formula: "diversity = uniqueCounterparties / transactionCount",
    intuition:
      "Separates scammers with many victims from repeat users and vendor-like hubs.",
  },
  {
    title: "Graph",
    formula: "context = degree + PageRank + clustering",
    intuition:
      "Adds network structure so the model can reason beyond a single row.",
  },
];

export const ablationResults: Experiment[] = [
  {
    name: "Transaction only",
    roc: 0.9872,
    pr: 0.8682,
    mcc: 0.6661,
    note: "Strong but still shortcut-prone.",
  },
  {
    name: "Behavioral only",
    roc: 0.874,
    pr: 0.6571,
    mcc: 0.6845,
    note: "Behavior carries signal even without balances.",
  },
  {
    name: "Hybrid",
    roc: 0.9976,
    pr: 0.9662,
    mcc: 0.8629,
    note: "Best non-graph baseline.",
  },
  {
    name: "Hybrid + graph",
    roc: 0.9983,
    pr: 0.9764,
    mcc: 0.904,
    note: "Best final model in model comparison.",
  },
];

export const modelResults: ModelResult[] = [
  {
    model: "XGBoost",
    roc: 0.998345,
    pr: 0.976439,
    mcc: 0.904037,
    trainTime: 10.81,
  },
  {
    model: "Random Forest",
    roc: 0.99752,
    pr: 0.969213,
    mcc: 0.90155,
    trainTime: 65.8,
  },
  {
    model: "LightGBM",
    roc: 0.996846,
    pr: 0.964979,
    mcc: 0.896413,
    trainTime: 9.29,
  },
  {
    model: "Logistic Regression",
    roc: 0.765768,
    pr: 0.249949,
    mcc: 0.234779,
    trainTime: 16.23,
  },
];

export const graphTradeoffs: GraphTradeoff[] = [
  {
    label: "Hybrid",
    fp: 2059,
    fn: 24,
    precision: 0.7785,
    recall: 0.9967,
    mcc: 0.8721,
  },
  {
    label: "Hybrid + graph",
    fp: 906,
    fn: 443,
    precision: 0.8827,
    recall: 0.939,
    mcc: 0.904,
  },
];

export const contributionPoints = [
  "Dataset engineering removed leakage and added stealth fraud behavior.",
  "Feature engineering combined transaction math, behavioral counts, and network topology.",
  "Explainability used SHAP to reason about global drivers and false positives.",
  "Graph features shifted the operating point: fewer false positives with a tunable recall cost.",
  "Validation on original PaySim-only users showed structural features were not just identity leakage.",
];
