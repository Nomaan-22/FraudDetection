export type DemoTransaction = {
  step?: number;
  type?: string;
  nameOrig?: string;
  nameDest?: string;
  amount: number;
  oldBalance: number;
  newBalance: number;
  oldbalanceDest?: number;
  newbalanceDest?: number;
  senderTxnCount: number;
  senderDiversity: number;
  recipientTxnCount: number;
  recipientDiversity: number;
  pagerank: number;
  clustering: number;
  actualLabel?: number;
};

export type RiskBreakdown = {
  probability: number;
  riskLabel: "Low" | "Watch" | "High" | "Critical";
  amountRatio: number;
  balanceDrop: number;
  deviation: number;
  transactionScore: number;
  behaviorScore: number;
  graphScore: number;
  reasons: string[];
};

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

const signedLog = (value: number) =>
  Math.sign(value) * Math.log1p(Math.abs(value));

const sigmoid = (value: number) => 1 / (1 + Math.exp(-value));

export function scoreDemoTransaction(txn: DemoTransaction): RiskBreakdown {
  const amountRatio = txn.amount / (txn.oldBalance + 1);
  const balanceDrop = txn.oldBalance - txn.newBalance;
  const deviation = balanceDrop - txn.amount;

  const normalizedRatio = clamp(amountRatio / 1.4);
  const normalizedDeviation = clamp(Math.abs(signedLog(deviation)) / 7);
  const transactionScore = clamp(normalizedRatio * 0.55 + normalizedDeviation * 0.45);

  const senderBurst = clamp(txn.senderTxnCount / 80);
  const highVictimDiversity = clamp(txn.senderDiversity);
  const vendorLikeRecipient = clamp(txn.recipientTxnCount / 120) * (1 - txn.recipientDiversity * 0.25);
  const behaviorScore = clamp(senderBurst * 0.48 + highVictimDiversity * 0.4 - vendorLikeRecipient * 0.18 + 0.1);

  const graphScore = clamp(txn.pagerank * 0.68 + (1 - txn.clustering) * 0.28 + clamp(txn.senderTxnCount / 120) * 0.12);

  const raw =
    -2.1 +
    transactionScore * 2.1 +
    behaviorScore * 2.3 +
    graphScore * 1.55 +
    (Math.abs(deviation) < txn.amount * 0.05 && txn.senderTxnCount > 25 ? 0.55 : 0);

  const probability = clamp(sigmoid(raw));

  const riskLabel =
    probability >= 0.82
      ? "Critical"
      : probability >= 0.62
        ? "High"
        : probability >= 0.38
          ? "Watch"
          : "Low";

  const reasons = [
    amountRatio > 0.7 ? "Large transfer relative to sender balance" : "",
    Math.abs(deviation) > txn.amount * 0.2 ? "Balance deviation is noisy" : "",
    Math.abs(deviation) < txn.amount * 0.05 && txn.senderTxnCount > 25
      ? "Stealth pattern: low anomaly but high sender activity"
      : "",
    txn.senderTxnCount > 35 && txn.senderDiversity > 0.62
      ? "Micro-scammer signature: many unique recipients"
      : "",
    txn.recipientTxnCount > 60 && txn.recipientDiversity > 0.45
      ? "Vendor-like hub context reduces suspicion"
      : "",
    txn.pagerank > 0.6 ? "Graph centrality suggests relational importance" : "",
    txn.clustering < 0.2 ? "Sparse neighborhood resembles mule/one-hop flow" : "",
  ].filter(Boolean);

  return {
    probability,
    riskLabel,
    amountRatio,
    balanceDrop,
    deviation,
    transactionScore,
    behaviorScore,
    graphScore,
    reasons,
  };
}
