import { heroMetrics } from "../data/research";

export function Hero() {
  return (
    <section className="hero-section" id="top">
      <NetworkHero />
      <div className="hero-content reveal">
        <p className="eyebrow">BE final-year major project demo</p>
        <h1>UPI Fraud Intelligence Lab</h1>
        <p className="hero-copy">
          A research-grade fraud detection demonstrator built around evolved PaySim data,
          behavioral signals, graph structure, XGBoost, and explainable model evidence.
        </p>
        <div className="hero-actions">
          <a className="primary-action" href="#lab">
            Launch live analyzer
          </a>
          <a className="secondary-action" href="#evidence">
            View experiment evidence
          </a>
        </div>
      </div>
      <div className="hero-metrics reveal" aria-label="Project highlights">
        {heroMetrics.map((metric) => (
          <div className="hero-metric" key={metric.label}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.detail}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function NetworkHero() {
  return (
    <div className="network-hero" aria-hidden="true">
      <svg viewBox="0 0 1200 760" role="presentation">
        <defs>
          <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#8affd6" />
            <stop offset="100%" stopColor="#8affd6" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path className="hero-link slow" d="M92 520 C 240 340, 430 340, 600 430 S 990 550, 1120 260" />
        <path className="hero-link medium" d="M130 180 C 360 260, 430 140, 620 220 S 880 420, 1130 360" />
        <path className="hero-link fast danger-line" d="M210 630 C 360 510, 460 610, 620 500 S 910 280, 1050 610" />
        <path className="hero-link slow" d="M210 360 C 390 400, 530 310, 690 370 S 900 455, 1060 180" />
        {[
          [92, 520, 24],
          [130, 180, 12],
          [210, 630, 16],
          [600, 430, 30],
          [620, 220, 14],
          [690, 370, 18],
          [1050, 610, 16],
          [1120, 260, 24],
        ].map(([cx, cy, r]) => (
          <g key={`${cx}-${cy}`}>
            <circle className="node-halo" cx={cx} cy={cy} r={r * 4} fill="url(#nodeGlow)" />
            <circle className="hero-node" cx={cx} cy={cy} r={r} />
          </g>
        ))}
        <circle className="fraud-node" cx="1050" cy="610" r="20" />
        <circle className="fraud-node pulse-two" cx="210" cy="630" r="18" />
      </svg>
      <div className="hero-vignette" />
    </div>
  );
}
