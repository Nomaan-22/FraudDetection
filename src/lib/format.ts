export const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const number = new Intl.NumberFormat("en-IN");

export const percent = (value: number, digits = 1) => `${(value * 100).toFixed(digits)}%`;
