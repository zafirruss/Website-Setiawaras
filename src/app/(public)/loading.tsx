// Tampil seketika saat berpindah halaman, sementara isi halaman berikutnya disiapkan server.
export default function Loading() {
  return (
    <div className="page-loading" role="status" aria-label="Memuat halaman">
      <span />
    </div>
  );
}
