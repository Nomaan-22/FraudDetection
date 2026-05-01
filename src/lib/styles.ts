import type { CSSProperties } from "react";

export const barStyle = (value: number, max: number): CSSProperties =>
  ({
    "--bar-width": `${Math.max(4, (value / max) * 100)}%`,
  }) as CSSProperties;

export const meterStyle = (value: number): CSSProperties =>
  ({
    "--meter": `${Math.round(value * 100)}%`,
  }) as CSSProperties;
