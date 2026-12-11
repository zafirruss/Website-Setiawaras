import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import { ChangePasswordForm } from "@/components/admin/AccountForms";
import { changeOwnPassword } from "@/actions/admin";
import { logoutAction } from "@/actions/auth";
import { requireUser } from "@/lib/auth";
import { homeFor, ROLE_LABEL } from "@/lib/permissions";

export const metadata: Metadata = { title: "Ganti Password", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Di luar layout panel: akun yang wajib ganti password dialihkan ke sini dari semua halaman admin lain.
export default async function ChangePasswordPage() {
  const user = await requireUser(undefined, { allowPasswordChange: true });
  return (
    <div className="login-page">
      <div className="login-card">
        <span className="brand">
          <span className="brand-mark">
            <Icon name="leaf" size={29} />
            <i />
          </span>
          <span>
            SETIAWARAS<small>Dashboard Perangkat Desa</small>
          </span>
        </span>
        <span className="small-tag">
          {user.name} · {ROLE_LABEL[user.role] ?? user.role}
        </span>
        <h1>Ganti Password</h1>
        <p>
          {user.mustChangePassword
            ? "Demi keamanan, akun baru atau akun yang passwordnya diatur ulang wajib mengganti password sebelum melanjutkan."
            : "Gunakan password yang kuat dan jangan dibagikan kepada siapa pun."}
        </p>
        <ChangePasswordForm action={changeOwnPassword} />
        <div className="login-card-links">
          {!user.mustChangePassword && (
            <Link className="text-link" href={homeFor(user.role)}>
              <Icon name="arrow" size={16} /> Kembali ke dashboard
            </Link>
          )}
          <form action={logoutAction}>
            <button className="text-link" type="submit">
              <Icon name="logout" size={15} /> Keluar
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
