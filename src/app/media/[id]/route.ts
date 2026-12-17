import { prisma } from "@/lib/db";

export const runtime = "nodejs";

/**
 * Menyajikan berkas yang diunggah ke database: /media/<id> (boleh diberi akhiran, mis. /media/<id>.webp).
 * Isi berkas tidak pernah berubah untuk ID yang sama, jadi boleh di-cache lama oleh browser dan CDN.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = raw.replace(/\.[a-z0-9]+$/i, "");
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return new Response("Tidak ditemukan", { status: 404 });

  const media = await prisma.media
    .findUnique({ where: { id }, select: { mimeType: true, fileName: true, blob: { select: { data: true } } } })
    .catch(() => null);
  if (!media?.blob) return new Response("Tidak ditemukan", { status: 404 });

  const safeName = media.fileName.replace(/[^\w.\- ]+/g, "_");
  return new Response(new Uint8Array(media.blob.data), {
    headers: {
      "Content-Type": media.mimeType,
      "Content-Length": String(media.blob.data.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Disposition": `inline; filename="${safeName}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
