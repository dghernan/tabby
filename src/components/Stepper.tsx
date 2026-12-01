import type { SetupStep } from "@/lib/types";

const STEPS: SetupStep[] = ["name", "receipt", "review"];
export function Stepper({ step }: { step: SetupStep }) {
  const at = STEPS.indexOf(step);
  return (
    <div className="stepper" role="img" aria-label={`step ${at + 1} of 3`}>
      {STEPS.map((s, i) => (
        <i key={s} className={i <= at ? "on" : undefined} />
      ))}
    </div>
  );
}
