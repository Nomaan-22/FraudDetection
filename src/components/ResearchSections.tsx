import {
  contributionPoints,
  evolutionSteps,
  featureGroups,
  graphTradeoffs,
  modelResults,
  ablationResults,
} from "../data/research";
import { number, percent } from "../lib/format";
import { barStyle } from "../lib/styles";
import { GraphMap } from "./GraphMap";

export function ResearchThesis() {
  return (
    <section className="section-shell intro-section" aria-label="Research summary">
      <div className="section-kicker">Research thesis</div>
      <div className="intro-grid">
        <h2>Fraud is not a single-feature problem.</h2>
        <p>
          The original dataset allowed shortcut learning. Your contribution was to evolve the data
          so financial anomalies, high activity, and forwarding behavior are no longer sufficient by
          themselves. The final model must learn interactions across transaction math, account
          behavior, and graph context.
        </p>
      </div>
    </section>
  );
}

export function DatasetEvolution() {
  return (
    <section className="section-shell" id="dataset">
      <div className="section-heading">
        <p className="section-kicker">Dataset evolution</p>
        <h2>From shortcut-prone PaySim to DS Evolution.</h2>
      </div>
      <div className="timeline">
        {evolutionSteps.map((step) => (
          <article className={`timeline-item accent-${step.accent}`} key={step.title}>
            <div>
              <span className="timeline-stage">{step.stage}</span>
              <h3>{step.title}</h3>
              <p>{step.summary}</p>
            </div>
            <ul>
              {step.additions.map((addition) => (
                <li key={addition}>{addition}</li>
              ))}
            </ul>
            <strong>{step.result}</strong>
          </article>
        ))}
      </div>
      <div className="dataset-total">
        <span>Final evolved dataset</span>
        <strong>{number.format(564570)} transactions</strong>
        <span>{number.format(550137)} legit · {number.format(14433)} fraud</span>
      </div>
    </section>
  );
}

export function FeatureEngineering() {
  return (
    <section className="feature-band" aria-label="Feature engineering overview">
      <div className="section-heading compact">
        <p className="section-kicker">Feature engineering</p>
        <h2>Three views of every transfer.</h2>
      </div>
      <div className="feature-grid">
        {featureGroups.map((group) => (
          <article className="feature-row" key={group.title}>
            <span>{group.title}</span>
            <code>{group.formula}</code>
            <p>{group.intuition}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Pipeline() {
  const steps = [
    ["Chronological split", "First 80% train, last 20% test"],
    ["Train-only features", "Behavior and graph features computed from train context"],
    ["XGBoost", "Nonlinear interactions for tabular fraud signals"],
    ["Class imbalance", "scale_pos_weight = negative / positive"],
    ["Explainability", "SHAP global drivers and false-positive analysis"],
  ];

  return (
    <section className="section-shell pipeline-section">
      <div className="section-heading compact">
        <p className="section-kicker">Model pipeline</p>
        <h2>Leakage-aware training flow.</h2>
      </div>
      <div className="pipeline">
        {steps.map(([title, detail], index) => (
          <article className="pipeline-step" key={title}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <h3>{title}</h3>
            <p>{detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Evidence() {
  return (
    <section className="evidence-section" id="evidence">
      <div className="section-heading">
        <p className="section-kicker">Experiment evidence</p>
        <h2>The graph model wins by reducing false positives.</h2>
      </div>
      <div className="evidence-grid">
        <article className="chart-panel wide">
          <div className="panel-heading">
            <span>Ablation MCC</span>
            <small>Hybrid features outperform single-view models.</small>
          </div>
          <div className="bar-chart" aria-label="Ablation MCC chart">
            {ablationResults.map((result) => (
              <div className="bar-row" key={result.name}>
                <div>
                  <span>{result.name}</span>
                  <small>{result.note}</small>
                </div>
                <div className="bar-track">
                  <span className="bar-fill" style={barStyle(result.mcc, 0.91)} />
                </div>
                <strong>{result.mcc.toFixed(3)}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="chart-panel">
          <div className="panel-heading">
            <span>Graph trade-off</span>
            <small>Precision rises while recall becomes tunable.</small>
          </div>
          <div className="tradeoff-list">
            {graphTradeoffs.map((item) => (
              <div className="tradeoff-item" key={item.label}>
                <div>
                  <span>{item.label}</span>
                  <strong>MCC {item.mcc.toFixed(3)}</strong>
                </div>
                <dl>
                  <div><dt>FP</dt><dd>{number.format(item.fp)}</dd></div>
                  <div><dt>FN</dt><dd>{number.format(item.fn)}</dd></div>
                  <div><dt>Precision</dt><dd>{percent(item.precision)}</dd></div>
                  <div><dt>Recall</dt><dd>{percent(item.recall)}</dd></div>
                </dl>
              </div>
            ))}
          </div>
        </article>

        <article className="chart-panel">
          <div className="panel-heading">
            <span>Model comparison</span>
            <small>Tree models dominate the linear baseline.</small>
          </div>
          <div className="leaderboard">
            {modelResults.map((result, index) => (
              <div className="leaderboard-row" key={result.model}>
                <span>{index + 1}</span>
                <strong>{result.model}</strong>
                <small>MCC {result.mcc.toFixed(3)}</small>
                <small>{result.trainTime.toFixed(1)}s</small>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}

export function GraphInsight() {
  return (
    <section className="graph-section">
      <div className="graph-copy">
        <p className="section-kicker">Graph insight</p>
        <h2>Relational context changes the operating point.</h2>
        <p>
          Hybrid + graph reduced false positives from 2,059 to 906 by letting the model see account
          topology. The trade-off was more false negatives, which becomes a threshold selection
          decision depending on whether the bank wants recall-first or precision-first screening.
        </p>
        <div className="validation-note">
          <span>Validation</span>
          <strong>Original PaySim-only MCC: 0.976</strong>
          <small>Supports the claim that graph features captured structure, not identity leakage.</small>
        </div>
      </div>
      <GraphMap />
    </section>
  );
}

export function Contributions() {
  return (
    <section className="section-shell contribution-section" id="contribution">
      <div className="section-heading">
        <p className="section-kicker">Final contribution</p>
        <h2>What makes this project research-grade.</h2>
      </div>
      <div className="contribution-list">
        {contributionPoints.map((point, index) => (
          <article className="contribution-item" key={point}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <p>{point}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
