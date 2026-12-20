import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import ConfirmAction from "@/components/admin/ConfirmAction";
import { deleteFeedback, replyFeedback, setFeedbackStatus } from "@/actions/feedback";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Saran & Masukan" };

const FILTERS = [
  { key: "semua", label: "Semua" },
  { key: "belum", label: "Belum dibalas" },
  { key: "tampil", label: "Tampil" },
  { key: "sembunyi", label: "Disembunyikan" },
] as const;

export default async function FeedbackAdminPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const user = await requireUser("content.edit");
  const manage = can(user.role, "content.publish");
  const f = (await searchParams).f ?? "semua";
  const where =
    f === "belum"
      ? { reply: null, status: "PUBLISHED" as const }
      : f === "tampil"
        ? { status: "PUBLISHED" as const }
        : f === "sembunyi"
          ? { status: "ARCHIVED" as const }
          : {};
  const [rows, unreplied] = await Promise.all([
    prisma.feedback.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.feedback.count({ where: { reply: null, status: "PUBLISHED" } }),
  ]);

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            KONTEN WEBSITE
          </div>
          <h1>Saran & Masukan</h1>
          <p>
            Masukan dari formulir di halaman <Link href="/kontak#masukan-warga">Kontak</Link> langsung tampil di website. Balas agar warga
            mendapat jawaban, atau sembunyikan pesan yang tidak pantas. {unreplied > 0 && <b>{unreplied} masukan menunggu balasan.</b>}
          </p>
        </div>
      </div>

      <div className="filter-chips" style={{ marginBottom: 18 }}>
        {FILTERS.map((x) => (
          <Link key={x.key} href={`/admin/masukan?f=${x.key}`} className={f === x.key ? "selected" : ""}>
            {x.label}
          </Link>
        ))}
      </div>

      <div className="admin-panel">
        {rows.length === 0 ? (
          <p className="muted">Belum ada masukan pada daftar ini.</p>
        ) : (
          <ul className="fb-admin-list">
            {rows.map((r) => (
              <li key={r.id} className={`fb-admin-item ${r.status !== "PUBLISHED" ? "is-hidden" : ""}`}>
                <div className="fb-admin-top">
                  <strong>{r.name || "Warga (tanpa nama)"}</strong>
                  <span>{r.topic}</span>
                  <span>Halaman: {r.page}</span>
                  <span>{formatDateTime(r.createdAt)}</span>
                  <span className={`status-badge ${r.status === "PUBLISHED" ? "published" : "archived"}`}>
                    {r.status === "PUBLISHED" ? "Tampil" : "Disembunyikan"}
                  </span>
                </div>
                <p>{r.message}</p>
                <div className="fb-admin-actions">
                  <form action={replyFeedback} className="fb-admin-reply">
                    <input type="hidden" name="id" value={r.id} />
                    <textarea
                      name="reply"
                      defaultValue={r.reply ?? ""}
                      maxLength={600}
                      placeholder="Tulis balasan pemerintah desa (tampil di website)..."
                      aria-label={`Balasan untuk masukan dari ${r.name || "warga"}`}
                    />
                    <button className="button" type="submit">
                      <Icon name="send" size={15} /> {r.reply ? "Perbarui" : "Balas"}
                    </button>
                  </form>
                  {manage && (
                    <div className="table-actions">
                      <form action={setFeedbackStatus}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="status" value={r.status === "PUBLISHED" ? "ARCHIVED" : "PUBLISHED"} />
                        <button className="button outline" type="submit">
                          {r.status === "PUBLISHED" ? "Sembunyikan" : "Tampilkan"}
                        </button>
                      </form>
                      <ConfirmAction
                        action={deleteFeedback}
                        fields={{ id: r.id }}
                        triggerLabel="Hapus masukan"
                        icon="trash"
                        title="Hapus masukan ini?"
                        message="Masukan dan balasannya akan dihapus permanen dari database."
                        confirmText="Ya, Hapus"
                      />
                    </div>
                  )}
                </div>
                {r.reply && r.repliedBy && (
                  <small className="muted">
                    Dibalas oleh {r.repliedBy}
                    {r.repliedAt ? ` · ${formatDateTime(r.repliedAt)}` : ""}
                  </small>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
