import { useCallback, useEffect, useState } from "react";
import { money, percent } from "../lib/format";
import { simulateTransaction } from "../lib/api";
import type { SimulationResponse } from "../lib/api";
import { RangeControl } from "./RangeControl";

const profiles = [
  { id: "random", label: "Random mix" },
  { id: "observed_sample", label: "Observed sample" },
  { id: "stealth_fraud", label: "Stealth fraud" },
  { id: "micro_scammer", label: "Micro-scammer" },
  { id: "vendor_payment", label: "Vendor payment" },
  { id: "mule_chain", label: "Mule chain" },
];

type SimulatorStatus = "idle" | "loading" | "ready" | "error";

export function TransactionSimulator() {
  const [profile, setProfile] = useState("random");
  const [threshold, setThreshold] = useState(50);
  const [isStreaming, setIsStreaming] = useState(false);
  const [status, setStatus] = useState<SimulatorStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [simulation, setSimulation] = useState<SimulationResponse | null>(null);
  const [history, setHistory] = useState<Array<SimulationResponse & { createdAt: string }>>([]);

  const runSimulation = useCallback(
    async (selectedProfile = profile) => {
      setStatus("loading");
      setErrorMessage("");
      try {
        const result = await simulateTransaction(selectedProfile, threshold / 100);
        const stamped = { ...result, createdAt: new Date().toLocaleTimeString("en-IN") };
        setSimulation(result);
        setHistory((current) => [stamped, ...current].slice(0, 6));
        setStatus("ready");
      } catch (error: unknown) {
        setStatus("error");
        setErrorMessage(error instanceof Error ? error.message : "Simulation failed.");
      }
    },
    [profile, threshold],
  );

  useEffect(() => {
    runSimulation();
  }, [runSimulation]);

  useEffect(() => {
    if (!isStreaming) {
      return;
    }
    const intervalId = window.setInterval(() => {
      runSimulation();
    }, 3200);
    return () => window.clearInterval(intervalId);
  }, [isStreaming, runSimulation]);

  return (
    <section className="section-shell simulator-section" id="simulator">
      <div className="section-heading">
        <p className="section-kicker">Real-time simulator</p>
        <h2>Generate live transactions and classify them with the trained model.</h2>
        <p>
          This feature creates realistic transaction events using your exported behavioral and graph
          artifacts, then scores them instantly through the FastAPI XGBoost backend.
        </p>
      </div>

      <div className="simulator-grid">
        <div className="simulator-controls">
          <div className="panel-heading">
            <span>Simulation controls</span>
            <small>Choose a fraud profile or let the system mix them.</small>
          </div>
          <div className="profile-list">
            {profiles.map((item) => (
              <button
                className={item.id === profile ? "profile-chip active" : "profile-chip"}
                key={item.id}
                onClick={() => setProfile(item.id)}
                type="button"
              >
                {item.label}
              </button>
            ))}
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
          <div className="simulator-actions">
            <button className="primary-action" onClick={() => void runSimulation()} type="button">
              Simulate once
            </button>
            <button
              className="secondary-action"
              onClick={() => setIsStreaming((current) => !current)}
              type="button"
            >
              {isStreaming ? "Stop live stream" : "Start live stream"}
            </button>
          </div>
          <div className="simulator-status">
            <span className={`model-source ${status === "error" ? "offline" : status === "loading" ? "checking" : "live"}`}>
              {status === "loading"
                ? "Generating"
                : status === "error"
                  ? "Backend issue"
                  : "Live model simulation"}
            </span>
            {errorMessage ? <small>{errorMessage}</small> : <small>Threshold {threshold}%</small>}
          </div>
        </div>

        <div className="simulator-result">
          {simulation ? (
            <>
              <div className="panel-heading">
                <span>Latest transaction</span>
                <small>{simulation.simulation_story}</small>
              </div>
              <div className="transaction-ticket">
                <div>
                  <span>Profile</span>
                  <strong>{simulation.profile.replaceAll("_", " ")}</strong>
                </div>
                <div>
                  <span>Sender</span>
                  <strong>{simulation.transaction.nameOrig}</strong>
                </div>
                <div>
                  <span>Recipient</span>
                  <strong>{simulation.transaction.nameDest}</strong>
                </div>
                <div>
                  <span>Amount</span>
                  <strong>{money.format(simulation.transaction.amount)}</strong>
                </div>
                <div>
                  <span>Old balance</span>
                  <strong>{money.format(simulation.transaction.oldbalanceOrg)}</strong>
                </div>
                <div>
                  <span>New balance</span>
                  <strong>{money.format(simulation.transaction.newbalanceOrig)}</strong>
                </div>
              </div>
              <div className="simulator-verdict">
                <span className={`status-pill ${simulation.prediction.is_fraud ? "danger" : "safe"}`}>
                  {simulation.prediction.is_fraud ? "Fraud detected" : "Legitimate / low risk"}
                </span>
                <strong>{percent(simulation.prediction.probability)}</strong>
              </div>
              <ul className="reason-list">
                {simulation.prediction.explanation.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <div className="contributor-grid">
                {simulation.prediction.top_contributors.map((item) => (
                  <article className="contributor-card" key={item.feature}>
                    <span>{item.feature}</span>
                    <strong>{item.direction === "pushes_to_fraud" ? "+" : ""}{item.contribution.toFixed(3)}</strong>
                    <small>{item.insight}</small>
                  </article>
                ))}
              </div>
            </>
          ) : null}
        </div>

        <div className="simulator-history">
          <div className="panel-heading">
            <span>Live feed</span>
            <small>Recent simulated events</small>
          </div>
          <div className="feed-list">
            {history.map((item, index) => (
              <article className="feed-item" key={`${item.createdAt}-${index}`}>
                <div>
                  <span>{item.createdAt}</span>
                  <strong>{item.profile.replaceAll("_", " ")}</strong>
                </div>
                <div>
                  <small>{money.format(item.transaction.amount)}</small>
                  <small>{item.prediction.is_fraud ? "Fraud" : "Legit"}</small>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
