import type { ChangeEvent } from "react";

type RangeControlProps = {
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  step: number;
  value: number;
  valueLabel: string;
};

export function RangeControl({
  label,
  max,
  min,
  onChange,
  step,
  value,
  valueLabel,
}: RangeControlProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(Number(event.target.value));
  };

  return (
    <label className="range-control">
      <span>
        {label}
        <strong>{valueLabel}</strong>
      </span>
      <input max={max} min={min} onChange={handleChange} step={step} type="range" value={value} />
    </label>
  );
}
