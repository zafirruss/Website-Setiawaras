import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Icon from "@/components/Icon";
import AdminNav, { type NavItem } from "@/components/admin/AdminNav";
import ToastQuery from "@/components/admin/ToastQuery";
import { logoutAction } from "@/actions/auth";
import { requireUser } from "@/lib/auth";
import { MODULES } from "@/lib/modules";
import { canManageUsers, ROLE_LABEL } from "@/lib/permissions";

export const metadata: Metadata = { title: { default: "Dashboard Admin", template: "%s | Admin Setiawaras" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const items: NavItem[] = [
    { href: "/admin", label: "Ringkasan", icon: "grid" },
    { href: "/admin/profil", label: "Profil Desa", icon: "home" },
    ...MODULES.map((m) => ({ href: `/admin/${m.key}`, label: m.label, icon: m.icon })),
    { href: "/admin/kategori", label: "Kategori", icon: "tag" },
    ...(canManageUsers(user.role) ? [{ href: "/admin/users", label: "Akun Pengguna", icon: "users" }] : []),
    { href: "/admin/pengaturan", label: "Pengaturan & Riwayat", icon: "settings" },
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
          <span className="brand-mark">
            <Icon name="leaf" size={29} />
            <i />
          </span>
          <span>
            SETIAWARAS<small>Dashboard Pengelola</small>
          </span>
        </Link>
        <div className="admin-sidebar-label">MENU PENGELOLA</div>
        <AdminNav items={items} />
        <div className="admin-sidebar-bottom">
          <span className="small-tag">DESA SETIAWARAS</span>
          <p>Perubahan yang diterbitkan langsung tampil di website.</p>
          <Link className="text-link" href="/" target="_blank">
            Lihat website
            <Icon name="diagonal" size={13} />
          </Link>
        </div>
      </aside>
      <div className="admin-main">
        <div className="admin-top">
          <span>Dashboard Admin</span>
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
