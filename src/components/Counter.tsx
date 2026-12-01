"use client";

/** − [n] + stepper for small whole numbers (people in a party). */
export function Counter({
  value,
  onChange,
  min = 1,
  max = 50,
  label,
  disabled,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className="counter" role="group" aria-label={label}>
      <button type="button" className="counter-btn" aria-label={`fewer (${label})`} disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="counter-val" aria-live="polite">{value}</span>
      <button type="button" className="counter-btn" aria-label={`more (${label})`} disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  );
}
