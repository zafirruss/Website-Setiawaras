"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { feedbackSchema, type FeedbackState, type PublicFeedback } from "@/lib/feedback";

/** Batas kiriman per perangkat/jaringan agar tidak dibanjiri spam. */
const LIMIT = 3;
const WINDOW_MS = 10 * 60 * 1000;

async function clientHash(): Promise<string | null> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "").trim();
  if (!ip) return null;
  return createHash("sha256")
    .update(`${ip}|${process.env.AUTH_SECRET ?? "setiawaras"}`)
    .digest("hex")
    .slice(0, 32);
}

export async function submitFeedback(_prev: FeedbackState, fd: FormData): Promise<FeedbackState> {
  // Kolom jebakan: diisi otomatis oleh bot, tidak terlihat oleh manusia.
  if (String(fd.get("website") ?? "").trim()) return { error: "Pesan tidak dapat dikirim." };

  const parsed = feedbackSchema.safeParse({
    name: String(fd.get("name") ?? ""),
    topic: String(fd.get("topic") ?? ""),
    page: String(fd.get("page") ?? ""),
    message: String(fd.get("message") ?? ""),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Periksa kembali isian Anda.", fieldErrors };
  }
  const { name, topic, page, message } = parsed.data;

  try {
    const ipHash = await clientHash();
    const since = new Date(Date.now() - WINDOW_MS);
    if (ipHash) {
      const recent = await prisma.feedback.count({ where: { ipHash, createdAt: { gte: since } } });
      if (recent >= LIMIT) return { error: "Anda sudah mengirim beberapa masukan. Silakan coba lagi sekitar 10 menit lagi." };
    }
    const duplicate = await prisma.feedback.findFirst({ where: { message, createdAt: { gte: since } }, select: { id: true } });
    if (duplicate) return { error: "Masukan yang sama baru saja dikirim. Terima kasih!" };

    const row = await prisma.feedback.create({
      data: { name: name || null, topic, page, message, ipHash },
    });
    revalidatePath("/kontak");
    const item: PublicFeedback = {
      id: row.id,
      name: row.name,
      topic: row.topic,
      page: row.page,
      message: row.message,
      reply: null,
      repliedAt: null,
      createdAt: row.createdAt.toISOString(),
    };
    return { ok: true, item };
  } catch (error) {
    console.error("[masukan] gagal menyimpan:", error instanceof Error ? error.message : error);
    return { error: "Server sedang sibuk. Pesan Anda belum terkirim, silakan coba beberapa saat lagi." };
  }
}

/* ───────────── Admin: tampilkan/sembunyikan, balas, hapus ───────────── */

function go(msg: string, isError = false): never {
  const qs = new URLSearchParams({ msg });
  if (isError) qs.set("err", "1");
  redirect(`/admin/masukan?${qs.toString()}`);
}

const idSchema = z.string().trim().min(1).max(40);

export async function setFeedbackStatus(fd: FormData) {
  const user = await requireUser("content.publish");
  const id = idSchema.safeParse(fd.get("id"));
  const status = fd.get("status") === "PUBLISHED" ? "PUBLISHED" : "ARCHIVED";
  if (!id.success) go("Masukan tidak ditemukan.", true);
  await prisma.feedback.update({ where: { id: id.data }, data: { status } });
  await audit({
    actor: user,
    action: status === "PUBLISHED" ? "PUBLISH" : "ARCHIVE",
    entityType: "Feedback",
    entityId: id.data,
    summary: status === "PUBLISHED" ? "Menampilkan kembali masukan pengunjung." : "Menyembunyikan masukan pengunjung dari website.",
  });
  revalidatePath("/kontak");
  go(status === "PUBLISHED" ? "Masukan ditampilkan di website." : "Masukan disembunyikan dari website.");
}

export async function replyFeedback(fd: FormData) {
  const user = await requireUser("content.edit");
  const id = idSchema.safeParse(fd.get("id"));
  const reply = String(fd.get("reply") ?? "").trim().slice(0, 600);
  if (!id.success) go("Masukan tidak ditemukan.", true);
  await prisma.feedback.update({
    where: { id: id.data },
    data: reply ? { reply, repliedBy: user.name, repliedAt: new Date() } : { reply: null, repliedBy: null, repliedAt: null },
  });
  await audit({ actor: user, action: "UPDATE", entityType: "Feedback", entityId: id.data, summary: reply ? "Membalas masukan pengunjung." : "Menghapus balasan masukan." });
  revalidatePath("/kontak");
  go(reply ? "Balasan tersimpan dan tampil di website." : "Balasan dihapus.");
}

export async function deleteFeedback(fd: FormData) {
  const user = await requireUser("content.publish");
  const id = idSchema.safeParse(fd.get("id"));
  if (!id.success) go("Masukan tidak ditemukan.", true);
  await prisma.feedback.delete({ where: { id: id.data } });
  await audit({ actor: user, action: "DELETE", entityType: "Feedback", entityId: id.data, summary: "Menghapus masukan pengunjung." });
  revalidatePath("/kontak");
  go("Masukan dihapus permanen.");
}
