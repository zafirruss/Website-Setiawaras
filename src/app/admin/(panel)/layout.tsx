import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Icon from "@/components/Icon";
import AdminNav, { type NavItem } from "@/components/admin/AdminNav";
import ToastQuery from "@/components/admin/ToastQuery";
import { logoutAction } from "@/actions/auth";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { MODULES } from "@/lib/modules";
import { can, ROLE_LABEL } from "@/lib/permissions";
import { pendingCountFor } from "@/lib/reports";
import { getSiteSettings } from "@/lib/site-settings-server";

export const metadata: Metadata = { title: { default: "Dashboard Admin", template: "%s | Admin Setiawaras" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Memberi judul bagian pada item pertama kelompok menu. */
function withSection(section: string, items: NavItem[]): NavItem[] {
  return items.map((item, i) => (i === 0 ? { ...item, section } : item));
}

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const r = user.role;
  const [pending, site, feedbackWaiting] = await Promise.all([
    pendingCountFor(user),
    getSiteSettings(),
    can(r, "content.edit") ? prisma.feedback.count({ where: { reply: null, status: "PUBLISHED" } }).catch(() => 0) : 0,
  ]);
  const seesReports = can(r, "report.submit") || can(r, "report.viewAll") || can(r, "report.viewApproved");
  const content = can(r, "content.edit");
  const items: NavItem[] = [
    { href: "/admin", label: "Ringkasan", icon: "grid" },
    ...withSection("DATA DESA", [
      ...(can(r, "data.input") ? [{ href: "/admin/isi-data", label: "Isi Data Desa", icon: "edit" }] : []),
      ...(seesReports ? [{ href: "/admin/laporan", label: "Laporan Mingguan", icon: "clipboard", badge: pending }] : []),
      ...(can(r, "rekap.view") ? [{ href: "/admin/rekap", label: "Rekap Dusun", icon: "chart" }] : []),
      ...(can(r, "population.adjust") ? [{ href: "/admin/penduduk", label: "Koreksi Penduduk", icon: "users" }] : []),
      // Menu pengaturan indikator sengaja tidak ditampilkan (membingungkan pihak desa).
      // Halamannya tetap ada di /admin/indikator untuk keperluan teknis Super Admin/Operator.
      ...(can(r, "master.manage") ? [{ href: "/admin/dusun", label: "Dusun", icon: "pin" }] : []),
    ]),
    ...(can(r, "struktur.manage") ? [{ href: "/admin/struktur", label: "Struktur Pemerintahan", icon: "tree" }] : []),
    ...(content
      ? [
          { href: "/admin/profil", label: "Profil Desa", icon: "home", section: "KONTEN WEBSITE" },
          ...(can(r, "content.publish") ? [{ href: "/admin/tampilan", label: "Tampilan Website", icon: "image" }] : []),
          ...MODULES.map((m) => ({ href: `/admin/${m.key}`, label: m.label, icon: m.icon })),
          { href: "/admin/kategori", label: "Kategori", icon: "tag" },
          { href: "/admin/masukan", label: "Saran & Masukan", icon: "mail", badge: feedbackWaiting },
        ]
      : []),
    ...(can(r, "users.manage") ? [{ href: "/admin/users", label: "Akun Pengguna", icon: "users", section: "SISTEM" }] : []),
    ...(content
      ? [{ href: "/admin/pengaturan", label: "Pengaturan & Riwayat", icon: "settings", section: can(r, "users.manage") ? undefined : "SISTEM" }]
      : [{ href: "/admin/ganti-password", label: "Ganti Password", icon: "key" }]),
  ];
  const initials = user.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/" className="brand" aria-label="Lihat website">
          <span className={`brand-mark ${site.logoImage ? "has-logo" : ""}`}>
            {site.logoImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={site.logoImage} alt="" />
            ) : (
              <>
                <Icon name="leaf" size={29} />
                <i />
              </>
            )}
          </span>
          <span>
            {site.brandName}
            <small>Dashboard Pengelola</small>
          </span>
        </Link>
        <div className="admin-sidebar-label">MENU PENGELOLA</div>
        <AdminNav items={items} />
        <div className="admin-sidebar-bottom">
          <span className="small-tag">{/^DESA /.test(site.brandName) ? site.brandName : `DESA ${site.brandName}`}</span>
          <p>Perubahan yang diterbitkan langsung tampil di website.</p>
          <Link className="text-link" href="/" target="_blank">
            Lihat website
            <Icon name="diagonal" size={13} />
          </Link>
        </div>
      </aside>
      <div className="admin-main">
        <div className="admin-top">
          <span>Dashboard Perangkat Desa</span>
          <div>
            <span className="demo-dot" />
            {user.name} · {ROLE_LABEL[user.role]}
            <span className="avatar" aria-hidden="true">
              {initials}
            </span>
            <form action={logoutAction}>
              <button className="text-link" type="submit">
                <Icon name="logout" size={15} /> Keluar
              </button>
            </form>
          </div>
        </div>
        <div className="admin-content">
          {children}
          <Suspense fallback={null}>
            <ToastQuery />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
