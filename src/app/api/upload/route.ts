import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { prisma, retryTransaction } from "@/lib/db";
import { audit } from "@/lib/audit";

export const runtime = "nodejs";

// Fungsi serverless Vercel membatasi isi permintaan sekitar 4,5 MB, jadi batas di server 4 MB.
// Foto sampai 15 MB tetap bisa dipilih: browser mengecilkannya dulu (lihat UploadFields) sebelum dikirim.
const MAX_IMAGE = 4 * 1024 * 1024;
const MAX_PDF = 4 * 1024 * 1024;

type Kind = "jpeg" | "png" | "webp" | "pdf";

/** Memeriksa tanda tangan (magic bytes) berkas, bukan hanya mengandalkan tipe dari browser. */
function sniff(bytes: Uint8Array): Kind | null {
  const startsWith = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (startsWith(0xff, 0xd8, 0xff)) return "jpeg";
  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "png";
  if (startsWith(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return "webp";
  if (startsWith(0x25, 0x50, 0x44, 0x46)) return "pdf";
  return null;
}

const MIME: Record<Kind, string> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi berakhir. Silakan login kembali." }, { status: 401 });
  if (user.mustChangePassword || !(can(user.role, "content.edit") || can(user.role, "struktur.manage"))) {
    return NextResponse.json({ error: "Anda tidak memiliki izin mengunggah berkas." }, { status: 403 });
  }

  // Perlindungan CSRF sederhana: permintaan harus berasal dari origin yang sama.
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return NextResponse.json({ error: "Permintaan ditolak." }, { status: 403 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const accept = form?.get("accept") === "doc" ? "doc" : "image";
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Pilih berkas terlebih dahulu." }, { status: 400 });
  }

  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const kind = sniff(head);
  const allowed: Kind[] = accept === "doc" ? ["jpeg", "png", "webp", "pdf"] : ["jpeg", "png", "webp"];
  if (!kind || !allowed.includes(kind)) {
    return NextResponse.json(
      { error: accept === "doc" ? "Berkas harus berupa PDF, JPG, PNG, atau WebP." : "Gunakan gambar JPG, PNG, atau WebP." },
      { status: 400 },
    );
  }
  const limit = kind === "pdf" ? MAX_PDF : MAX_IMAGE;
  if (file.size > limit) {
    return NextResponse.json(
      { error: kind === "pdf" ? `Ukuran PDF maksimal ${limit / 1024 / 1024} MB.` : "Foto terlalu besar. Coba pilih foto lain." },
      { status: 400 },
    );
  }

  try {
    const fileName = file.name.slice(0, 200);
    // Berkas disimpan langsung di database website (tanpa layanan luar), disajikan lewat /media/<id>.
    const data = Buffer.from(await file.arrayBuffer());
    const ext = kind === "jpeg" ? "jpg" : kind;
    const media = await retryTransaction(() =>
      prisma.$transaction(async (tx) => {
        const created = await tx.media.create({
          data: { url: "", fileName, mimeType: MIME[kind], sizeBytes: data.length, uploadedById: user.id },
        });
        await tx.mediaBlob.create({ data: { mediaId: created.id, data } });
        return tx.media.update({ where: { id: created.id }, data: { url: `/media/${created.id}.${ext}` } });
      }),
    );
    await audit({ actor: user, action: "UPLOAD", entityType: "media", entityId: media.id, summary: `Mengunggah ${file.name.slice(0, 80)}` });
    return NextResponse.json({ id: media.id, url: media.url, fileName: media.fileName, mimeType: media.mimeType });
  } catch (error) {
    console.error("[upload] gagal:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Unggah gagal. Periksa koneksi lalu coba lagi." }, { status: 502 });
  }
}
