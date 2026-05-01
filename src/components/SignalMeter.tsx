import { percent } from "../lib/format";
import { barStyle } from "../lib/styles";

type SignalMeterProps = {
  label: string;
  value: number;
};

export function SignalMeter({ label, value }: SignalMeterProps) {
  return (
    <div className="signal-meter">
      <span>
        {label}
        <strong>{percent(value, 0)}</strong>
      </span>
      <div className="signal-track">
        <i style={barStyle(value, 1)} />
      </div>
    </div>
  );
}
