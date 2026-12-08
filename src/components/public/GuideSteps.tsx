"use client";

import { useState } from "react";

const PHASES = [
  { key: "before", label: "Sebelum" },
  { key: "during", label: "Saat" },
  { key: "after", label: "Sesudah" },
] as const;

type Steps = { before: string[]; during: string[]; after: string[] };

/** Tab Sebelum / Saat / Sesudah. Tanpa JavaScript pun isi tetap terbaca di halaman cetak. */
export default function GuideSteps({ steps }: { steps: Steps }) {
  const [phase, setPhase] = useState<(typeof PHASES)[number]["key"]>("before");
  return (
    <>
      <div className="phase-tabs" role="tablist" aria-label="Tahap bencana">
        {PHASES.map((p) => (
          <button key={p.key} role="tab" aria-selected={phase === p.key} className={phase === p.key ? "selected" : ""} onClick={() => setPhase(p.key)}>
            {p.label} Bencana
          </button>
        ))}
      </div>
      <div className="evac-steps">
        {steps[phase].map((s, i) => (
          <div key={`${phase}-${i}`}>
            <b>{String(i + 1).padStart(2, "0")}</b>
            <p>{s}</p>
          </div>
        ))}
      </div>
    </>
  );
}
