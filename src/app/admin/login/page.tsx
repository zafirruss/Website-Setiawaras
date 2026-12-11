import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Icon from "@/components/Icon";
import LoginForm from "@/components/admin/LoginForm";
import { loginAction } from "@/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { homeFor } from "@/lib/permissions";

export const metadata: Metadata = { title: "Login Perangkat Desa", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const current = await getCurrentUser();
  if (current) redirect(current.mustChangePassword ? "/admin/ganti-password" : homeFor(current.role));
  const next = (await searchParams).next ?? "";
  return (
    <div className="login-page">
      <div className="login-card">
        <Link href="/" className="brand" aria-label="Kembali ke website">
          <span className="brand-mark">
            <Icon name="leaf" size={29} />
            <i />
          </span>
          <span>
            SETIAWARAS<small>Harmoni Alam, Hangatnya Kebersamaan</small>
          </span>
        </Link>
        <span className="small-tag">KHUSUS PERANGKAT DESA</span>
        <h1>Login Perangkat Desa</h1>
        <p>
          Untuk Kepala Desa, Operator Desa, perangkat desa, dan Kepala Dusun yang telah diberi akun oleh Super Admin. Belum punya
          akun? Hubungi Super Admin desa.
        </p>
        <LoginForm action={loginAction} next={next} />
        <Link className="text-link" href="/">
          <Icon name="arrow" size={16} /> Kembali ke website
        </Link>
      </div>
    </div>
  );
}
