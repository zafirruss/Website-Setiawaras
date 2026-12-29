"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import TrendChart from "@/components/public/TrendChart";
import type { Masked, PublicDusun, PublicStats } from "@/lib/stats";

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

/**
 * Penduduk per dusun: daftar dusun yang bisa diklik; rincian dusun terpilih tampil di panel.
 * Total desa di atas adalah jumlah semua dusun, jadi ikut berubah setiap kali data dusun berubah.
 */
function DusunPopulation({ dusuns, total }: { dusuns: PublicDusun[]; total: number | null }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  if (dusuns.length === 0) return null;
  // Bila dusun terpilih dinonaktifkan/hilang saat pembaruan, panel ditutup.
  const selected = dusuns.find((d) => d.id === selectedId) ?? null;
  const panelId = "dusun-population-panel";

  return (
    <section className="dusun-pop" aria-labelledby="dusun-pop-title">
      <div className="dusun-pop-head">
        <h3 id="dusun-pop-title">Penduduk per dusun</h3>
        <p>Klik nama dusun untuk melihat jumlah penduduknya. Total desa merupakan jumlah dari seluruh dusun.</p>
      </div>
      <div className="dusun-pop-list" role="group" aria-label="Pilih dusun">
        {dusuns.map((d) => {
          const active = d.id === selected?.id;
          return (
            <button
              key={d.id}
              type="button"
              className={`dusun-pop-btn ${active ? "is-active" : ""}`}
              aria-pressed={active}
              aria-controls={panelId}
              onClick={() => setSelectedId(active ? null : d.id)}
            >
              <Icon name="pin" size={16} />
              <span>{d.name}</span>
            </button>
          );
        })}
      </div>

      <div id={panelId} className="dusun-pop-panel" aria-live="polite">
        {!selected ? (
          <p className="dusun-pop-hint">
            <Icon name="info" size={16} />
            Pilih salah satu dusun di atas.
          </p>
        ) : !selected.population ? (
          <p className="dusun-pop-hint">
            <Icon name="info" size={16} />
            Data awal penduduk {selected.name} belum diisi, sehingga belum ikut dihitung ke total desa.
          </p>
        ) : (
          <>
            <div className="dusun-pop-title">
              <strong>{selected.name}</strong>
              {selected.lastApproved && <small>Laporan terakhir disetujui: minggu ke-{selected.lastApproved.week} tahun {selected.lastApproved.year}</small>}
            </div>
            <dl className="dusun-pop-stats">
              <div>
                <dt>Jumlah penduduk</dt>
                <dd>
                  <AnimatedNumber value={selected.population.total} /> <small>jiwa</small>
                </dd>
              </div>
              <div>
                <dt>Laki-laki</dt>
                <dd>
                  <AnimatedNumber value={selected.population.male} /> <small>jiwa</small>
                </dd>
              </div>
              <div>
                <dt>Perempuan</dt>
                <dd>
                  <AnimatedNumber value={selected.population.female} /> <small>jiwa</small>
                </dd>
              </div>
              <div>
                <dt>Jumlah KK</dt>
                <dd>
                  <AnimatedNumber value={selected.population.households} /> <small>KK</small>
                </dd>
              </div>
            </dl>
            {selected.share !== null && total !== null && (
              <div className="dusun-pop-share">
                <span>
                  {pctFmt(selected.share)} dari total penduduk desa ({nf.format(total)} jiwa)
                </span>
                <div className="dusun-pop-bar" aria-hidden="true">
                  <i style={{ width: `${Math.min(100, selected.share)}%` }} />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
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
          Angka akan tampil otomatis setelah pemerintah desa mengisi data desa atau laporan mingguan kepala dusun disetujui.
          Silakan kembali beberapa waktu lagi.
        </p>
      </div>
    );
  }

  const lw = s.latestWeek;
  const direct = new Set(s.direct ?? []);
  // Data tambahan dikelompokkan per bagian buatan desa; sisanya di "Data lainnya".
  const otherGroups = [...s.others.reduce((m, o) => m.set(o.section ?? "Data lainnya", [...(m.get(o.section ?? "Data lainnya") ?? []), o]), new Map<string, typeof s.others>())];
  /** Keterangan periode: isian langsung desa = angka terbaru; dari laporan dusun = jumlah 4 minggu terakhir. */
  const period = (keys: string[]) => (keys.some((k) => direct.has(k)) ? "data terbaru dari desa" : "4 minggu terakhir");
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
              {" · "}Laporan dusun minggu ke-{lw.week} ({fmtDay.format(new Date(lw.start))} – {fmtDay.format(new Date(lw.end))})
            </>
          )}
        </span>
        <span className="coverage-badge">
          {s.coverage.reporting > 0 || direct.size === 0
            ? `Laporan dari ${s.coverage.reporting} dari ${s.coverage.total} dusun`
            : "Diisi langsung oleh pemerintah desa"}
        </span>
        <span className="sr-only" aria-live="polite">
          {flash ? "Data diperbarui." : ""}
        </span>
      </div>

      <div className="stat-tiles">
        <Tile
          label="Jumlah penduduk desa"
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
        <Tile label="Kasus penyakit" icon="clipboard" sub={`ISPA, diare, DBD, lainnya · ${period(["kasus_baru_ispa", "kasus_baru_diare", "kasus_baru_dbd", "kasus_baru_lainnya"])}`}>
          <Num m={s.disease4w} />
        </Tile>
        <Tile
          label="KK penerima bantuan"
          icon="shop"
          sub={s.aid.length ? s.aid.map((a) => `${a.label.replace("KK penerima ", "")} ${a.value.label}`).join(" · ") : "Belum ada data"}
        >
          {s.aid.length ? s.aid.map((a) => a.value.label).join(" / ") : "–"}
        </Tile>
        <Tile
          label="Kejadian bencana"
          icon="shield"
          sub={
            s.affected4w
              ? `${s.affected4w.label} warga terdampak · ${period(["kejadian_bencana", "warga_terdampak_bencana"])}`
              : period(["kejadian_bencana"])
          }
        >
          <Num m={s.disasters4w} />
        </Tile>
      </div>

      <DusunPopulation dusuns={s.dusuns ?? []} total={s.population?.total ?? null} />

      <div className="trend-grid-wrap trend-grid-single">
        <TrendChart
          title="Jumlah penduduk"
          unit="jiwa"
          format={(v) => nf.format(Math.round(v))}
          zeroBased={false}
          note="Data awal + kelahiran dan pindah masuk − kematian dan pindah keluar."
          points={s.trend.map((t) => ({ label: t.label, start: t.start, value: t.population }))}
        />
      </div>

      {otherGroups.map(([title, metrics]) => (
        <div className="other-metrics" key={title}>
          <h3>{title}</h3>
          <dl>
            {metrics.map((o) => (
              <div key={o.key}>
                <dt>{o.label}</dt>
                <dd>
                  <Num m={o.value} /> <small>{o.unit}{o.kind === "FLOW" && !o.direct ? " · 4 minggu" : ""}</small>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}

      <p className="data-disclaimer">
        <Icon name="info" size={16} />
        Data agregat dari laporan kepala dusun yang telah disetujui Kepala Desa dan isian langsung pemerintah desa. Bukan data individu. Angka sensitif di bawah 5
        ditampilkan “&lt; 5” untuk melindungi privasi warga.
      </p>
    </div>
  );
}
