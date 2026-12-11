"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import TrendChart from "@/components/public/TrendChart";
import type { Masked, PublicStats } from "@/lib/stats";

const POLL_MS = 30_000;
const nf = new Intl.NumberFormat("id-ID");
const pctFmt = (v: number) => `${v.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
const fmtDateTime = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});
const fmtDay = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });

/** Angka yang beranimasi halus saat berubah (dimatikan bila pengguna memilih gerak dikurangi). */
function AnimatedNumber({ value, format = (v: number) => nf.format(v) }: { value: number; format?: (v: number) => string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = value;
      setShown(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 700);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(start + (value - start) * eased));
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(shown)}</>;
}

function Num({ m }: { m: Masked | null | undefined }) {
  if (!m) return <>–</>;
  if (m.value === null) return <>{m.label}</>;
  return <AnimatedNumber value={m.value} />;
}

function Tile({ label, icon, children, sub }: { label: string; icon: string; children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="stat-tile">
      <span className="stat-tile-label">
        <Icon name={icon} size={17} />
        {label}
      </span>
      <strong>{children}</strong>
      {sub && <small>{sub}</small>}
    </div>
  );
}

export default function LiveDashboard({ initial }: { initial: PublicStats }) {
  const [stats, setStats] = useState(initial);
  const [online, setOnline] = useState(true);
  const [flash, setFlash] = useState(false);
  const version = useRef(initial.version);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    let controller: AbortController | null = null;

    async function refresh() {
      controller?.abort();
      controller = new AbortController();
      try {
        const res = await fetch("/api/data-desa", { signal: controller.signal, cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as PublicStats;
        setOnline(true);
        if (next.version !== version.current) {
          version.current = next.version;
          setStats(next);
          setFlash(true);
          setTimeout(() => setFlash(false), 2500);
        }
      } catch (error) {
        if ((error as Error).name !== "AbortError") setOnline(false); // tetap tampilkan data terakhir
      }
    }
    function start() {
      if (timer) return;
      timer = setInterval(refresh, POLL_MS);
    }
    function stop() {
      if (timer) clearInterval(timer);
      timer = null;
      controller?.abort();
    }
    // Polling hanya saat tab terlihat.
    function onVisibility() {
      if (document.visibilityState === "visible") {
        refresh();
        start();
      } else stop();
    }
    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", refresh);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", refresh);
    };
  }, []);

  const s = stats;
  if (!s.hasData) {
    return (
      <div className="empty-state data-empty">
        <Icon name="chart" size={38} />
        <h3>Data desa sedang disiapkan</h3>
        <p>
          Angka akan tampil otomatis setelah laporan mingguan kepala dusun disetujui Kepala Desa. Silakan kembali beberapa waktu
          lagi.
        </p>
      </div>
    );
  }

  const lw = s.latestWeek;
  return (
    <div className={`live-dashboard ${flash ? "is-updated" : ""}`}>
      <div className="live-bar">
        <span className={`live-badge ${online ? "" : "offline"}`}>
          <i aria-hidden="true" />
          {online ? "Langsung" : "Offline · menampilkan data terakhir"}
        </span>
        <span>
          Terakhir diperbarui: <strong>{s.updatedAt ? `${fmtDateTime.format(new Date(s.updatedAt))} WIB` : "–"}</strong>
          {lw && (
            <>
              {" · "}Data minggu ke-{lw.week} ({fmtDay.format(new Date(lw.start))} – {fmtDay.format(new Date(lw.end))})
            </>
          )}
        </span>
        <span className="coverage-badge">
          Data dari {s.coverage.reporting} dari {s.coverage.total} dusun
        </span>
        <span className="sr-only" aria-live="polite">
          {flash ? "Data diperbarui." : ""}
        </span>
      </div>

      <div className="stat-tiles">
        <Tile
          label="Jumlah penduduk"
          icon="users"
          sub={
            s.population ? (
              <>
                Laki-laki <AnimatedNumber value={s.population.male} /> · Perempuan <AnimatedNumber value={s.population.female} />
              </>
            ) : (
              "Menunggu data awal penduduk"
            )
          }
        >
          {s.population ? <AnimatedNumber value={s.population.total} /> : "–"}
        </Tile>
        <Tile
          label="Jumlah KK"
          icon="home"
          sub={s.population && s.population.coverage < s.coverage.total ? `dari ${s.population.coverage} dusun dengan data awal` : "Kartu Keluarga"}
        >
          {s.population ? <AnimatedNumber value={s.population.households} /> : "–"}
        </Tile>
        <Tile
          label="Prevalensi stunting"
          icon="heart"
          sub={
            s.stunting ? (
              <>
                <Num m={s.stunting.count} /> dari {nf.format(s.stunting.measured)} balita terdata
              </>
            ) : (
              "Belum ada data"
            )
          }
        >
          {s.stunting ? s.stunting.prevalenceLabel : "–"}
        </Tile>
        <Tile label="Balita terdata" icon="users" sub="ditimbang/diukur di posyandu">
          <Num m={s.toddlers} />
        </Tile>
        <Tile label="Ibu hamil" icon="heart" sub="kondisi terkini">
          <Num m={s.pregnant} />
        </Tile>
        <Tile label="Kasus penyakit" icon="clipboard" sub="ISPA, diare, DBD, lainnya · 4 minggu terakhir">
          <Num m={s.disease4w} />
        </Tile>
        <Tile
          label="KK penerima bantuan"
          icon="shop"
          sub={s.aid.length ? s.aid.map((a) => `${a.label.replace("KK penerima ", "")} ${a.value.label}`).join(" · ") : "Belum ada data"}
        >
          {s.aid.length ? s.aid.map((a) => a.value.label).join(" / ") : "–"}
        </Tile>
        <Tile label="Kejadian bencana" icon="shield" sub={s.affected4w ? `${s.affected4w.label} warga terdampak · 4 minggu terakhir` : "4 minggu terakhir"}>
          <Num m={s.disasters4w} />
        </Tile>
      </div>

      <div className="trend-grid-wrap">
        <TrendChart
          title="Prevalensi stunting (%)"
          unit="%"
          format={pctFmt}
          note="12 minggu terakhir. Titik kosong: jumlah kasus di bawah 5 disamarkan."
          points={s.trend.map((t) => ({ label: t.label, start: t.start, value: t.stuntingPct }))}
        />
        <TrendChart
          title="Kasus penyakit baru per minggu"
          unit="kasus"
          format={(v) => nf.format(Math.round(v))}
          note="ISPA, diare, DBD, dan lainnya."
          points={s.trend.map((t) => ({ label: t.label, start: t.start, value: t.disease }))}
        />
        <TrendChart
          title="Jumlah penduduk"
          unit="jiwa"
          format={(v) => nf.format(Math.round(v))}
          zeroBased={false}
          note="Data awal + kelahiran dan pindah masuk − kematian dan pindah keluar."
          points={s.trend.map((t) => ({ label: t.label, start: t.start, value: t.population }))}
        />
      </div>

      {s.others.length > 0 && (
        <div className="other-metrics">
          <h3>Indikator lainnya</h3>
          <dl>
            {s.others.map((o) => (
              <div key={o.key}>
                <dt>{o.label}</dt>
                <dd>
                  <Num m={o.value} /> <small>{o.unit}{o.kind === "FLOW" ? " · 4 minggu" : ""}</small>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <p className="data-disclaimer">
        <Icon name="info" size={16} />
        Data agregat dari laporan kepala dusun yang telah disetujui Kepala Desa. Bukan data individu. Angka sensitif di bawah 5
        ditampilkan “&lt; 5” untuk melindungi privasi warga.
      </p>
    </div>
  );
}
