import type { Metadata } from "next";
import Icon from "@/components/Icon";
import { ChangePasswordForm } from "@/components/admin/AccountForms";
import { changeOwnPassword } from "@/actions/admin";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { cloudinaryConfigured } from "@/lib/cloudinary";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Pengaturan & Riwayat" };

export default async function SettingsPage() {
  const user = await requireUser("content.edit");
  const logs = can(user.role, "audit.view") ? await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 60 }) : [];
  const storageOk = cloudinaryConfigured();
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            PENGATURAN
          </div>
          <h1>Pengaturan & Riwayat</h1>
          <p>Keamanan akun, cadangan data, dan riwayat perubahan konten.</p>
        </div>
      </div>

      <div className="admin-panel settings-panel">
        <h2>Ganti Password</h2>
        <ChangePasswordForm action={changeOwnPassword} />
      </div>

      <div className="admin-panel settings-panel" style={{ marginTop: 24 }}>
        <h2>Status Sistem</h2>
        <p>
          Penyimpanan foto (Cloudinary):{" "}
          <strong>{storageOk ? "terhubung" : "belum dikonfigurasi — unggah foto belum aktif, gunakan tautan gambar HTTPS"}</strong>
        </p>
      </div>

      {can(user.role, "backup.export") && (
        <div className="admin-panel settings-panel" style={{ marginTop: 24 }}>
          <h2>Cadangan Data</h2>
          <p>
            Unduh salinan seluruh data (JSON) dan simpan di tempat aman milik desa. Lakukan secara berkala, misalnya setiap
            bulan dan sebelum perubahan besar. Hash password tidak ikut diekspor.
          </p>
          <a className="button" href="/admin/export" download>
            <Icon name="download" size={17} />
            Unduh Cadangan Lengkap
          </a>
        </div>
      )}

      {logs.length > 0 && (
        <div className="admin-panel" style={{ marginTop: 24 }}>
          <div className="panel-heading">
            <h2>Riwayat Perubahan</h2>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Pengguna</th>
                  <th>Aksi</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td>{formatDateTime(l.createdAt)}</td>
                    <td>{l.actorName ?? "—"}</td>
                    <td>{l.action}</td>
                    <td style={{ whiteSpace: "normal" }}>{l.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
