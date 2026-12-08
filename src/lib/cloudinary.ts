import "server-only";
import { createHash } from "node:crypto";

export function cloudinaryConfigured(): boolean {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

export type UploadResult = { url: string; publicId: string; bytes: number };

/** Unggah bertanda tangan (signed) ke Cloudinary lewat REST API; secret tidak pernah sampai ke browser. */
export async function uploadToCloudinary(file: File, opts: { limitSize: boolean }): Promise<UploadResult> {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME!;
  const apiKey = process.env.CLOUDINARY_API_KEY!;
  const apiSecret = process.env.CLOUDINARY_API_SECRET!;

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const params: Record<string, string> = { folder: "setiawaras", timestamp };
  // Batasi dimensi gambar maksimal 2000 px agar hemat kuota dan cepat dimuat di ponsel.
  if (opts.limitSize) params.transformation = "c_limit,h_2000,w_2000";

  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  const signature = createHash("sha1").update(toSign + apiSecret).digest("hex");

  const body = new FormData();
  body.append("file", file);
  body.append("api_key", apiKey);
  body.append("signature", signature);
  for (const [k, v] of Object.entries(params)) body.append(k, v);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body });
  const json = (await res.json().catch(() => null)) as { secure_url?: string; public_id?: string; bytes?: number; error?: { message?: string } } | null;
  if (!res.ok || !json?.secure_url || !json.public_id) {
    throw new Error(json?.error?.message ?? "Unggah ke Cloudinary gagal.");
  }
  return { url: json.secure_url, publicId: json.public_id, bytes: json.bytes ?? file.size };
}
