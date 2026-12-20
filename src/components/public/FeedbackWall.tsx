"use client";

import { useEffect, useMemo, useState } from "react";
import Icon from "@/components/Icon";
import { FEEDBACK_EVENT, FEEDBACK_TOPICS, topicIcon, type PublicFeedback } from "@/lib/feedback";

const STEP = 6;
const dateFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

const initials = (name: string | null) =>
  (name || "Warga")
    .split(/\s+/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

/** Daftar "Suara Warga": masukan pengunjung yang tampil publik, lengkap dengan balasan pemerintah desa. */
export default function FeedbackWall({ initial, total: initialTotal, villageName }: { initial: PublicFeedback[]; total: number; villageName: string }) {
  const [items, setItems] = useState(initial);
  const [total, setTotal] = useState(initialTotal);
  const [fresh, setFresh] = useState<string[]>([]);
  const [filter, setFilter] = useState("Semua");
  const [shown, setShown] = useState(STEP);

  useEffect(() => {
    const onNew = (e: Event) => {
      const item = (e as CustomEvent<PublicFeedback>).detail;
      if (!item?.id) return;
      setItems((list) => (list.some((x) => x.id === item.id) ? list : [item, ...list]));
      setTotal((n) => n + 1);
      setFresh((f) => [...f, item.id]);
      setFilter("Semua");
    };
    window.addEventListener(FEEDBACK_EVENT, onNew);
    return () => window.removeEventListener(FEEDBACK_EVENT, onNew);
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const i of items) c[i.topic] = (c[i.topic] ?? 0) + 1;
    return c;
  }, [items]);
  const replied = items.filter((i) => i.reply).length;
  const list = filter === "Semua" ? items : items.filter((i) => i.topic === filter);
  const visible = list.slice(0, shown);

  return (
    <section className="section feedback-wall" id="masukan-warga" aria-labelledby="masukan-warga-title">
      <div className="container">
        <div className="fw-head">
          <div>
            <div className="eyebrow">
              <span />
              SUARA WARGA
            </div>
            <h2 id="masukan-warga-title">Saran & Masukan untuk Desa {villageName}.</h2>
            <p>Setiap masukan yang dikirim lewat formulir di atas tampil di sini. Pemerintah desa meninjau dan membalas langsung di bawah pesan.</p>
          </div>
          <dl className="fw-stats">
            <div>
              <dt>Masukan</dt>
              <dd>{total}</dd>
            </div>
            <div>
              <dt>Sudah dibalas</dt>
              <dd>{replied}</dd>
            </div>
          </dl>
        </div>

        {items.length === 0 ? (
          <div className="fw-empty">
            <span className="round-icon">
              <Icon name="send" size={26} />
            </span>
            <h3>Belum ada masukan</h3>
            <p>Jadilah yang pertama menyampaikan saran untuk kemajuan desa melalui formulir di atas.</p>
            <a className="button outline" href="#feedback-message">
              Tulis masukan
            </a>
          </div>
        ) : (
          <>
            <div className="filter-chips fw-filters" role="toolbar" aria-label="Saring berdasarkan jenis masukan">
              {["Semua", ...FEEDBACK_TOPICS.map((t) => t.value)].map((t) => {
                const n = t === "Semua" ? items.length : (counts[t] ?? 0);
                if (t !== "Semua" && n === 0) return null;
                return (
                  <button
                    type="button"
                    key={t}
                    aria-pressed={filter === t}
                    className={filter === t ? "selected" : ""}
                    onClick={() => {
                      setFilter(t);
                      setShown(STEP);
                    }}
                  >
                    {t} <span className="chip-count">{n}</span>
                  </button>
                );
              })}
            </div>

            <ul className="fw-list">
              {visible.map((i) => (
                <li key={i.id} id={`masukan-${i.id}`} className={`fw-card ${fresh.includes(i.id) ? "is-new is-flash" : ""}`}>
                  <div className="fw-card-head">
                    <span className="fw-avatar" aria-hidden="true">
                      {initials(i.name)}
                    </span>
                    <span className="fw-who">
                      <strong>{i.name || "Warga"}</strong>
                      <time dateTime={i.createdAt}>{dateFmt.format(new Date(i.createdAt))}</time>
                    </span>
                    {fresh.includes(i.id) && <span className="fw-badge-new">Baru</span>}
                  </div>
                  <div className="fw-tags">
                    <span className="fw-topic">
                      <Icon name={topicIcon(i.topic)} size={14} /> {i.topic}
                    </span>
                    {i.page !== "Umum" && <span className="fw-page">{i.page}</span>}
                  </div>
                  <p className="fw-message">{i.message}</p>
                  {i.reply ? (
                    <div className="fw-reply">
                      <span>
                        <Icon name="check" size={14} /> Balasan Pemerintah Desa
                        {i.repliedAt && <time dateTime={i.repliedAt}> · {dateFmt.format(new Date(i.repliedAt))}</time>}
                      </span>
                      <p>{i.reply}</p>
                    </div>
                  ) : (
                    <span className="fw-waiting">
                      <Icon name="clock" size={14} /> Menunggu tanggapan desa
                    </span>
                  )}
                </li>
              ))}
            </ul>

            {list.length > shown && (
              <div className="fw-more">
                <button type="button" className="button outline" onClick={() => setShown((n) => n + STEP)}>
                  Tampilkan lebih banyak ({list.length - shown} lagi)
                </button>
              </div>
            )}
            {total > items.length && <p className="fw-note">Menampilkan {items.length} masukan terbaru.</p>}
          </>
        )}
      </div>
    </section>
  );
}
