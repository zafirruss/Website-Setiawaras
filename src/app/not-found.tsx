import Link from "next/link";

export default function RootNotFound() {
  return (
    <div className="container section" style={{ paddingBlock: 120, textAlign: "center" }}>
      <h1>Halaman tidak ditemukan</h1>
      <p>Alamat ini tidak tersedia.</p>
      <p>
        <Link className="button" href="/">
          Kembali ke beranda
        </Link>
      </p>
    </div>
  );
}
