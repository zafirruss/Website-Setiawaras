"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { onTabKey } from "@/components/public/Interactive";

const PHASES = [
  { key: "before", label: "Sebelum" },
  { key: "during", label: "Saat" },
  { key: "after", label: "Sesudah" },
] as const;

type Phase = (typeof PHASES)[number]["key"];
type Steps = { before: string[]; during: string[]; after: string[] };
const PHASE_KEYS = PHASES.map((p) => p.key);

/**
 * Tab Sebelum / Saat / Sesudah dengan daftar periksa: warga bisa mencentang langkah yang sudah
 * disiapkan. Centang disimpan di perangkat masing-masing (localStorage), tidak dikirim ke server.
 */
export default function GuideSteps({ steps, storageKey }: { steps: Steps; storageKey?: string }) {
  const [phase, setPhase] = useState<Phase>("before");
  const [done, setDone] = useState<Record<string, boolean>>({});
  const key = storageKey ? `setiawaras:siaga:${storageKey}` : null;

  useEffect(() => {
    if (!key) return;
    try {
      setDone(JSON.parse(window.localStorage.getItem(key) ?? "{}"));
    } catch {
      setDone({});
    }
  }, [key]);

  const save = (next: Record<string, boolean>) => {
    setDone(next);
    if (!key) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* penyimpanan diblokir */
    }
  };

  const list = steps[phase];
  const checked = list.filter((_, i) => done[`${phase}-${i}`]).length;
  const percent = list.length ? Math.round((checked / list.length) * 100) : 0;

  return (
    <>
      <div className="phase-tabs" role="tablist" aria-label="Tahap bencana" onKeyDown={(e) => onTabKey(e, PHASE_KEYS, phase, setPhase)}>
        {PHASES.map((p) => {
          const total = steps[p.key].length;
          const n = steps[p.key].filter((_, i) => done[`${p.key}-${i}`]).length;
          return (
            <button
              key={p.key}
              role="tab"
              aria-selected={phase === p.key}
              tabIndex={phase === p.key ? 0 : -1}
              className={phase === p.key ? "selected" : ""}
              onClick={() => setPhase(p.key)}
            >
              {p.label} Bencana
              {total > 0 && <span className={`phase-count ${n === total ? "is-complete" : ""}`}>{n}/{total}</span>}
            </button>
          );
        })}
      </div>

      {list.length > 0 && (
        <div className="siaga-progress" aria-live="polite">
          <div>
            <strong>
              {checked === list.length ? "Semua langkah siap" : `${checked} dari ${list.length} langkah sudah disiapkan`}
            </strong>
            {checked > 0 && (
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  const next = { ...done };
                  list.forEach((_, i) => delete next[`${phase}-${i}`]);
                  save(next);
                }}
              >
                Ulangi
                <Icon name="refresh" size={14} />
              </button>
            )}
          </div>
          <span className="siaga-bar" aria-hidden="true">
            <i style={{ transform: `scaleX(${percent / 100})` }} />
          </span>
        </div>
      )}

      <div className="evac-steps tab-panel" key={phase} role="tabpanel">
        {list.map((s, i) => {
          const id = `${phase}-${i}`;
          const on = Boolean(done[id]);
          return (
            <label key={id} className={on ? "is-done" : ""}>
              <input type="checkbox" checked={on} onChange={() => save({ ...done, [id]: !on })} />
              <b>{String(i + 1).padStart(2, "0")}</b>
              <p>{s}</p>
              <span className="step-check" aria-hidden="true">
                <Icon name="check" size={15} />
              </span>
            </label>
          );
        })}
        {list.length === 0 && <p className="muted">Langkah untuk tahap ini belum tersedia.</p>}
      </div>
      <p className="download-note">Centang langkah yang sudah Anda siapkan. Tanda centang hanya tersimpan di perangkat ini.</p>
    </>
  );
}
