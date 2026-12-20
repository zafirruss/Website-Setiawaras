import { z } from "zod";

/** Aturan bersama formulir saran & masukan (dipakai di browser dan server). */
export const FEEDBACK_TOPICS = [
  { value: "Pertanyaan", icon: "info", hint: "Tanyakan layanan atau informasi desa." },
  { value: "Saran", icon: "leaf", hint: "Ide untuk kemajuan desa atau website." },
  { value: "Koreksi informasi", icon: "edit", hint: "Laporkan data yang kurang tepat." },
  { value: "Apresiasi", icon: "heart", hint: "Sampaikan terima kasih atau kesan baik." },
] as const;

export const FEEDBACK_PAGES = [
  "Umum",
  "Profil & Sejarah",
  "Struktur Pemerintahan",
  "Data Desa",
  "Adat & Budaya",
  "UMKM Desa",
  "Wisata Desa",
  "Tanaman Obat",
  "Evakuasi Bencana",
  "Galeri",
  "Berita",
] as const;

/** Event browser saat masukan baru berhasil dikirim (formulir -> daftar Suara Warga). */
export const FEEDBACK_EVENT = "setiawaras:feedback-baru";

export const FEEDBACK_MIN = 10;
export const FEEDBACK_MAX = 600;

const topicValues = FEEDBACK_TOPICS.map((t) => t.value) as [string, ...string[]];
const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|xyz|id|co|info|biz|io|me|ly)\b)/i;

const clean = (v: string) => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\n{3,}/g, "\n\n").trim();

export const feedbackSchema = z.object({
  name: z
    .string()
    .transform(clean)
    .pipe(z.string().max(60, "Nama maksimal 60 karakter."))
    .refine((v) => !LINK.test(v), "Nama tidak boleh berisi tautan."),
  topic: z.enum(topicValues, { errorMap: () => ({ message: "Pilih jenis masukan." }) }),
  page: z.enum(FEEDBACK_PAGES, { errorMap: () => ({ message: "Pilih halaman terkait." }) }),
  message: z
    .string()
    .transform(clean)
    .pipe(z.string().min(FEEDBACK_MIN, `Pesan minimal ${FEEDBACK_MIN} karakter.`).max(FEEDBACK_MAX, `Pesan maksimal ${FEEDBACK_MAX} karakter.`))
    .refine((v) => !LINK.test(v), "Demi keamanan, pesan tidak boleh berisi tautan situs.")
    .refine((v) => !/\d{10,}/.test(v.replace(/[\s.\-()+]/g, "")), "Pesan tampil publik: jangan cantumkan nomor HP, NIK, atau nomor pribadi lainnya.")
    .refine((v) => /[a-zA-Z]{3,}/.test(v) && !/(.)\1{9,}/.test(v), "Pesan belum terbaca jelas. Mohon tulis kalimat yang lengkap."),
});

export type PublicFeedback = {
  id: string;
  name: string | null;
  topic: string;
  page: string;
  message: string;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
};

export type FeedbackState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  item?: PublicFeedback;
};

export const topicIcon = (topic: string) => FEEDBACK_TOPICS.find((t) => t.value === topic)?.icon ?? "mail";
