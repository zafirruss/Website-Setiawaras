/**
 * Dipasang ulang setiap pindah halaman, jadi isi halaman masuk dengan transisi halus.
 * Animasinya CSS murni (opacity + transform), tanpa JavaScript tambahan.
 */
export default function PublicTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
