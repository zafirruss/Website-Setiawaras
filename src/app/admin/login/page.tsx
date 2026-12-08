import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Icon from "@/components/Icon";
import LoginForm from "@/components/admin/LoginForm";
import { loginAction } from "@/actions/auth";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Masuk Pengelola", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect("/admin");
  const next = (await searchParams).next ?? "/admin";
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
        <span className="small-tag">KHUSUS PENGELOLA DESA</span>
        <h1>Masuk Dashboard</h1>
        <p>Halaman ini hanya untuk perangkat desa dan pengelola konten yang telah diberi akun.</p>
        <LoginForm action={loginAction} next={next} />
        <Link className="text-link" href="/">
          <Icon name="arrow" size={16} /> Kembali ke website
        </Link>
      </div>
    </div>
  );
}
