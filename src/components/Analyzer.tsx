import { useEffect, useMemo, useState } from "react";
import { scenarios } from "../data/scenarios";
import type { Scenario } from "../data/scenarios";
import { money, percent } from "../lib/format";
import { meterStyle } from "../lib/styles";
import { fetchSampleTransactions, predictTransaction } from "../lib/api";
import type { PredictionResponse, SampleTransaction } from "../lib/api";
import { scoreDemoTransaction } from "../utils/risk";
import type { DemoTransaction } from "../utils/risk";
import { RangeControl } from "./RangeControl";
import { SignalMeter } from "./SignalMeter";

type BackendStatus = "checking" | "live" | "offline";

export function Analyzer() {
  const [scenario, setScenario] = useState(scenarios[0]);
  const [threshold, setThreshold] = useState(70);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("checking");
  const [modelPrediction, setModelPrediction] = useState<PredictionResponse | null>(null);
  const [notebookSamples, setNotebookSamples] = useState<Scenario[]>([]);
  const risk = useMemo(() => scoreDemoTransaction(scenario), [scenario]);
  const displayProbability = modelPrediction?.probability ?? risk.probability;
  const isFlagged = modelPrediction?.is_fraud ?? risk.probability * 100 >= threshold;
  const riskBand = modelPrediction?.risk_band ?? risk.riskLabel;
  const explanations = modelPrediction?.explanation ?? risk.reasons;
  const thresholdMode =
    threshold >= 75 ? "precision-biased" : threshold <= 45 ? "recall-biased" : "balanced";
  const modelSource =
    backendStatus === "live" ? "Trained XGBoost API" : "Demo heuristic fallback";

  const updateScenario = (field: keyof DemoTransaction, value: number) => {
    setScenario((current) => ({ ...current, [field]: value }));
  };

  useEffect(() => {
    fetchSampleTransactions(4)
      .then((samples) => setNotebookSamples(samples.map(toScenarioFromSample)))
      .catch(() => setNotebookSamples([]));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setBackendStatus((current) => (current === "live" ? current : "checking"));
      predictTransaction(
        {
          step: scenario.step,
          type: scenario.type ?? "TRANSFER",
          amount: scenario.amount,
          nameOrig: scenario.nameOrig ?? `DEMO_${scenario.id}`,
          oldbalanceOrg: scenario.oldBalance,
          newbalanceOrig: scenario.newBalance,
          nameDest: scenario.nameDest ?? `DEMO_DEST_${scenario.id}`,
          oldbalanceDest: scenario.oldbalanceDest ?? 0,
          newbalanceDest: scenario.newbalanceDest ?? scenario.amount,
          threshold: threshold / 100,
        },
        controller.signal,
      )
        .then((prediction) => {
          setModelPrediction(prediction);
          setBackendStatus("live");
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") {
            return;
          }
          setModelPrediction(null);
          setBackendStatus("offline");
        });
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [scenario, threshold]);

  return (
    <section className="lab-section" id="lab">
      <div className="section-heading">
        <p className="section-kicker">Analyst workbench</p>
        <h2>Inspect and tune a single transaction like a fraud analyst.</h2>
        <p>
          This panel now calls the FastAPI inference service when it is running. If the backend is
          offline, it automatically falls back to the local explanation heuristic so your demo still
          works during presentation.
        </p>
      </div>

      <div className="lab-grid">
        <div className="scenario-panel">
          <div className="panel-heading">
            <span>Case presets</span>
            <small>Patterns from your dataset evolution.</small>
          </div>
          <div className="scenario-list">
            {scenarios.map((item) => (
              <button
                className={item.id === scenario.id ? "scenario-button active" : "scenario-button"}
                key={item.id}
                onClick={() => setScenario(item)}
                type="button"
              >
                <span>{item.label}</span>
                <small>{item.tag}</small>
              </button>
            ))}
          </div>
          {notebookSamples.length > 0 ? (
            <div className="sample-strip">
              <span>Notebook samples</span>
              {notebookSamples.map((sample) => (
                <button key={sample.id} onClick={() => setScenario(sample)} type="button">
                  {sample.actualLabel === 1 ? "Fraud" : "Legit"} · step {sample.step}
                </button>
              ))}
            </div>
          ) : null}
          <p className="scenario-story">{scenario.story}</p>
          <div className="account-pair">
            <span>{scenario.nameOrig ?? "Demo sender"}</span>
            <i />
            <span>{scenario.nameDest ?? "Demo recipient"}</span>
          </div>
        </div>

        <div className="control-panel">
          <RangeControl
            label="Amount"
            max={100000}
            min={50}
            onChange={(value) => updateScenario("amount", value)}
            step={50}
            value={scenario.amount}
            valueLabel={money.format(scenario.amount)}
          />
          <RangeControl
            label="Old sender balance"
            max={150000}
            min={1}
            onChange={(value) => updateScenario("oldBalance", value)}
            step={100}
            value={scenario.oldBalance}
            valueLabel={money.format(scenario.oldBalance)}
          />
          <RangeControl
            label="New sender balance"
            max={150000}
            min={0}
            onChange={(value) => updateScenario("newBalance", value)}
            step={100}
            value={scenario.newBalance}
            valueLabel={money.format(scenario.newBalance)}
          />
          <RangeControl
            label="Sender transaction count"
            max={120}
            min={1}
            onChange={(value) => updateScenario("senderTxnCount", value)}
            step={1}
            value={scenario.senderTxnCount}
            valueLabel={`${scenario.senderTxnCount} txns`}
          />
          <RangeControl
            label="Sender diversity"
            max={1}
            min={0.01}
            onChange={(value) => updateScenario("senderDiversity", value)}
            step={0.01}
            value={scenario.senderDiversity}
            valueLabel={percent(scenario.senderDiversity, 0)}
          />
          <RangeControl
            label="Recipient transaction count"
            max={140}
            min={1}
            onChange={(value) => updateScenario("recipientTxnCount", value)}
            step={1}
            value={scenario.recipientTxnCount}
            valueLabel={`${scenario.recipientTxnCount} incoming`}
          />
          <RangeControl
            label="Graph PageRank signal"
            max={1}
            min={0}
            onChange={(value) => updateScenario("pagerank", value)}
            step={0.01}
            value={scenario.pagerank}
            valueLabel={percent(scenario.pagerank, 0)}
          />
          <RangeControl
            label="Graph clustering"
            max={1}
            min={0}
            onChange={(value) => updateScenario("clustering", value)}
            step={0.01}
            value={scenario.clustering}
            valueLabel={percent(scenario.clustering, 0)}
          />
        </div>

        <div className="risk-panel">
          <div className="model-source-row">
            <span className={`model-source ${backendStatus}`}>{modelSource}</span>
            {scenario.actualLabel !== undefined ? (
              <small>Actual label: {scenario.actualLabel === 1 ? "Fraud" : "Legit"}</small>
            ) : null}
          </div>
          <div className="risk-orb" style={meterStyle(displayProbability)}>
            <span>{Math.round(displayProbability * 100)}</span>
            <small>risk score</small>
          </div>
          <div className="risk-verdict">
            <span className={`status-pill ${isFlagged ? "danger" : "safe"}`}>
              {isFlagged ? "Flagged for review" : "Allowed with monitoring"}
            </span>
            <h3>{riskBand} fraud risk</h3>
            <p>
              Current threshold is {threshold}% ({thresholdMode}). Raising it improves precision;
              lowering it improves recall.
            </p>
          </div>
          <RangeControl
            label="Decision threshold"
            max={95}
            min={25}
            onChange={setThreshold}
            step={1}
            value={threshold}
            valueLabel={`${threshold}%`}
          />
          <div className="feature-trace">
            <SignalMeter label="Transaction" value={risk.transactionScore} />
            <SignalMeter label="Behavior" value={risk.behaviorScore} />
            <SignalMeter label="Graph" value={risk.graphScore} />
          </div>
          <div className="formula-grid">
            <span>
              Ratio <strong>{risk.amountRatio.toFixed(2)}</strong>
            </span>
            <span>
              Drop <strong>{money.format(risk.balanceDrop)}</strong>
            </span>
            <span>
              Deviation <strong>{money.format(risk.deviation)}</strong>
            </span>
          </div>
          <ul className="reason-list">
            {(explanations.length ? explanations : ["No dominant fraud signal detected."]).map(
              (reason) => (
                <li key={reason}>{reason}</li>
              ),
            )}
          </ul>
          {modelPrediction?.top_contributors?.length ? (
            <div className="contributor-grid compact">
              {modelPrediction.top_contributors.slice(0, 3).map((item) => (
                <article className="contributor-card" key={item.feature}>
                  <span>{item.feature}</span>
                  <strong>
                    {item.direction === "pushes_to_fraud" ? "+" : ""}
                    {item.contribution.toFixed(3)}
                  </strong>
                  <small>{item.insight}</small>
                </article>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function toScenarioFromSample(sample: SampleTransaction, index: number): Scenario {
  return {
    id: `sample-${index}`,
    label: sample.isFraud === 1 ? "Notebook Fraud Sample" : "Notebook Legit Sample",
    tag: `step ${sample.step ?? "unknown"}`,
    story:
      "Raw transaction sampled from your exported notebook artifacts. This is useful for proving the backend is using the same feature pipeline as training.",
    step: sample.step,
    type: sample.type ?? "TRANSFER",
    nameOrig: sample.nameOrig,
    nameDest: sample.nameDest,
    amount: Number(sample.amount),
    oldBalance: Number(sample.oldbalanceOrg),
    newBalance: Number(sample.newbalanceOrig),
    oldbalanceDest: Number(sample.oldbalanceDest ?? 0),
    newbalanceDest: Number(sample.newbalanceDest ?? sample.amount),
    senderTxnCount: Number(sample.sender_txn_count ?? 0),
    senderDiversity: Number(sample.sender_diversity_ratio ?? 0),
    recipientTxnCount: Number(sample.recipient_txn_count ?? 0),
    recipientDiversity: Number(sample.recipient_diversity_ratio ?? 0),
    pagerank: Math.min(1, Number(sample.pagerank_sender ?? 0) * 100000),
    clustering: Number(sample.clustering_sender ?? 0),
    actualLabel: sample.isFraud,
  };
}
