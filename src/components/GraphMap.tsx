export function GraphMap() {
  return (
    <div className="graph-map" aria-label="Animated fraud network diagram">
      <svg viewBox="0 0 680 520" role="img">
        <title>UPI transaction network with scammers, vendors and mule-chain nodes</title>
        <path className="graph-edge active" d="M88 250 C 185 120, 310 150, 380 214" />
        <path className="graph-edge" d="M130 396 C 240 345, 270 245, 380 214" />
        <path className="graph-edge active danger-line" d="M150 112 C 260 168, 310 250, 470 286" />
        <path className="graph-edge" d="M380 214 C 475 150, 520 120, 602 98" />
        <path className="graph-edge active danger-line" d="M470 286 C 540 320, 580 384, 620 430" />
        <path className="graph-edge" d="M210 460 C 300 410, 380 390, 470 286" />
        <path className="graph-edge" d="M72 312 C 214 280, 316 316, 470 286" />
        <GraphNode cx={88} cy={250} label="Vendor" tone="vendor" />
        <GraphNode cx={130} cy={396} label="Repeat" tone="legit" />
        <GraphNode cx={150} cy={112} label="Scammer" tone="fraud" />
        <GraphNode cx={380} cy={214} label="Hub" tone="hub" />
        <GraphNode cx={470} cy={286} label="Mule" tone="mule" />
        <GraphNode cx={602} cy={98} label="Legit" tone="legit" />
        <GraphNode cx={620} cy={430} label="Cashout" tone="fraud" />
        <GraphNode cx={210} cy={460} label="User" tone="legit" />
        <GraphNode cx={72} cy={312} label="User" tone="legit" />
      </svg>
      <div className="graph-legend">
        <span><i className="legend-dot fraud" /> Fraud-like</span>
        <span><i className="legend-dot vendor" /> Vendor hub</span>
        <span><i className="legend-dot legit" /> Legitimate</span>
      </div>
    </div>
  );
}

type GraphNodeProps = {
  cx: number;
  cy: number;
  label: string;
  tone: "fraud" | "vendor" | "legit" | "hub" | "mule";
};

function GraphNode({ cx, cy, label, tone }: GraphNodeProps) {
  return (
    <g className={`graph-node ${tone}`}>
      <circle cx={cx} cy={cy} r="30" />
      <text x={cx} y={cy + 5} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}
