"use client";

import { useId, useState } from "react";

export type TrendPoint = { label: string; start: string; value: number | null };

const W = 560;
const H = 190;
const PAD = { top: 16, right: 14, bottom: 26, left: 46 };

const fmtRange = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * exp;
}

/**
 * Grafik garis ringan (SVG buatan sendiri, satu seri, satu sumbu).
 * Crosshair + tooltip saat hover/sentuh/keyboard; nilai yang sama tersedia di tabel di bawahnya.
 */
export default function TrendChart({
  title,
  points,
  format,
  unit,
  note,
  zeroBased = true,
}: {
  title: string;
  points: TrendPoint[];
  format: (v: number) => string;
  unit: string;
  note?: string;
  zeroBased?: boolean;
}) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  const known = points.map((p) => p.value).filter((v): v is number => v !== null);
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  let min = zeroBased ? 0 : Math.min(...known);
  let max = known.length ? Math.max(...known) : 1;
  if (!zeroBased && known.length) {
    const span = Math.max(1, max - min);
    min = Math.floor(min - span * 0.2);
    max = Math.ceil(max + span * 0.2);
  } else {
    max = niceMax(max * 1.1);
  }
  if (max === min) max = min + 1;

  const x = (i: number) => PAD.left + (points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - ((v - min) / (max - min)) * innerH;
  const ticks = [0, 0.5, 1].map((t) => min + (max - min) * t);

  // Garis terputus pada titik kosong (data disamarkan/tidak ada).
  const segments: string[] = [];
  let cur = "";
  points.forEach((p, i) => {
    if (p.value === null) {
      if (cur) segments.push(cur);
      cur = "";
      return;
    }
    cur += `${cur ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`;
  });
  if (cur) segments.push(cur);
  const lastIdx = points.map((p) => p.value !== null).lastIndexOf(true);

  function pick(clientX: number, rect: DOMRect) {
    const rel = ((clientX - rect.left) / rect.width) * W;
    const i = Math.round(((rel - PAD.left) / innerW) * (points.length - 1));
    setActive(Math.max(0, Math.min(points.length - 1, i)));
  }

  const ap = active !== null ? points[active] : null;
  const tipLeft = active !== null ? (x(active) / W) * 100 : 0;

  return (
    <figure className="trend-chart" aria-labelledby={`${id}-t`}>
      <figcaption id={`${id}-t`}>
        <strong>{title}</strong>
        {note && <small>{note}</small>}
      </figcaption>
      {known.length === 0 ? (
        <p className="trend-empty">Belum cukup data untuk grafik ini.</p>
      ) : (
        <div className="trend-plot">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`${title}. Nilai terakhir ${lastIdx >= 0 ? format(points[lastIdx].value as number) : "tidak tersedia"} ${unit}.`}
            tabIndex={0}
            onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
            onPointerLeave={() => setActive(null)}
            onBlur={() => setActive(null)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") setActive((a) => Math.max(0, (a ?? points.length) - 1));
              if (e.key === "ArrowRight") setActive((a) => Math.min(points.length - 1, (a ?? -1) + 1));
              if (e.key === "Escape") setActive(null);
            }}
            onFocus={() => setActive(lastIdx >= 0 ? lastIdx : points.length - 1)}
          >
            {ticks.map((t, i) => (
              <g key={i}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="trend-grid" />
                <text x={PAD.left - 8} y={y(t) + 3.5} textAnchor="end" className="trend-axis">
                  {format(t)}
                </text>
              </g>
            ))}
            {points.map((p, i) =>
              i % 3 === (points.length - 1) % 3 ? (
                <text key={p.start} x={x(i)} y={H - 7} textAnchor="middle" className="trend-axis">
                  {p.label}
                </text>
              ) : null,
            )}
            {segments.map((d, i) => (
              <path key={i} d={d} className="trend-line" />
            ))}
            {points.map((p, i) =>
              p.value !== null && (segments.length > 1 || i === lastIdx || active === i) ? (
                <circle key={p.start} cx={x(i)} cy={y(p.value)} r={i === lastIdx || active === i ? 4.5 : 2.5} className="trend-dot" />
              ) : null,
            )}
            {lastIdx >= 0 && (
              <text x={x(lastIdx)} y={y(points[lastIdx].value as number) - 10} textAnchor="end" className="trend-direct">
                {format(points[lastIdx].value as number)}
              </text>
            )}
            {active !== null && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + innerH} className="trend-cross" />}
          </svg>
          {ap && (
            <div className="trend-tip" style={{ left: `${tipLeft}%` }} role="status">
              <strong>{ap.value === null ? "Disamarkan / tidak ada" : `${format(ap.value)} ${unit}`}</strong>
              <small>
                Minggu {ap.label.replace("M", "ke-")} · mulai {fmtRange.format(new Date(ap.start))}
              </small>
            </div>
          )}
        </div>
      )}
      {known.length > 0 && (
        <details className="trend-table">
          <summary>Lihat tabel</summary>
          <table>
            <thead>
              <tr>
                <th>Minggu</th>
                <th>Mulai</th>
                <th>{unit}</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.start}>
                  <td>{p.label.replace("M", "ke-")}</td>
                  <td>{fmtRange.format(new Date(p.start))}</td>
                  <td>{p.value === null ? "–" : format(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </figure>
  );
}
