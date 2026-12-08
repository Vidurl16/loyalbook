"use client";

import { createContext, useContext } from "react";

/** True when nobody is trained for the chosen treatment, so the therapist step (2) is skipped. */
export const TherapistSkipped = createContext(false);

export function StepHeading({ step, title, lede }: { step: number; title: string; lede?: string }) {
  const skipped = useContext(TherapistSkipped);
  const shown = skipped && step > 2 ? step - 1 : step;
  return (
    <header className="mb-6">
      <p className="eyebrow mb-2">
        Step {shown} of {skipped ? 4 : 5}
      </p>
      <h1 className="display-lg">{title}</h1>
      {lede && <p className="mt-2 text-[14px] text-muted">{lede}</p>}
    </header>
  );
}

export function BackButton({ onClick, children = "Back" }: { onClick: () => void; children?: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="btn-ghost mt-6">
      ← {children}
    </button>
  );
}
