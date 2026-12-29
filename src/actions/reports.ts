"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type ReportStatus } from "@prisma/client";
import { z } from "zod";
import { prisma, retryTransaction } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { activeIndicators, valuesByKey } from "@/lib/reports";
import { canEditReport, canPerform, type ReportAction } from "@/lib/report-access";
import { parseValues, validateForSubmit, type Values } from "@/lib/report-validation";
import { isLate, isReportable, weekInfo, weekLabel } from "@/lib/week";
import type { ActionState } from "@/lib/types";

function isRedirect(error: unknown): boolean {
  return Boolean(
    error && typeof error === "object" && "digest" in error && String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT"),
  );
}

function go(path: string, msg: string, isError = false): never {
  const qs = new URLSearchParams({ msg });
  if (isError) qs.set("err", "1");
  redirect(`${path}?${qs.toString()}`);
}

/** Dashboard publik ikut diperbarui saat data yang disetujui berubah. */
function refreshStats() {
  revalidateTag("village-stats");
  revalidatePath("/data-desa");
  revalidatePath("/");
}

const notesSchema = z
  .string()
  .trim()
  .max(1500, "Catatan maksimal 1.500 karakter.")
  .transform((v) => v || null);

const weekSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  week: z.coerce.number().int().min(1).max(53),
});

/**
 * Simpan draft atau kirim laporan (khusus Kepala Dusun).
 * dusunId SELALU dari sesi, bukan dari form (mencegah IDOR).
 */
export async function saveReport(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser("report.submit");
  if (!user.dusunId) return { error: "Akun Anda belum terhubung ke dusun. Hubungi Super Admin." };
  const intent = fd.get("intent") === "submit" ? "submit" : "draft";
  const reportId = String(fd.get("reportId") ?? "") || null;

  const notes = notesSchema.safeParse(String(fd.get("notes") ?? ""));
  if (!notes.success) return { error: notes.error.issues[0]?.message, fieldErrors: { notes: notes.error.issues[0]?.message ?? "" } };

  const indicators = await activeIndicators();
  if (indicators.length === 0) return { error: "Belum ada isian data yang aktif. Hubungi Operator Desa." };
  const raw: Record<string, string> = {};
  for (const ind of indicators) raw[ind.key] = String(fd.get(`v_${ind.key}`) ?? "");
  const parsed = parseValues(indicators, raw);
  if (Object.keys(parsed.errors).length) {
    return { error: Object.values(parsed.errors)[0], fieldErrors: prefix(parsed.errors) };
  }
  if (intent === "submit") {
    const errors = validateForSubmit(indicators, parsed.values);
    if (Object.keys(errors).length) {
      return { error: `Laporan belum bisa dikirim: ${Object.values(errors)[0]}`, fieldErrors: prefix(errors) };
    }
  }

  try {
    let report;
    if (reportId) {
      report = await prisma.weeklyReport.findUnique({ where: { id: reportId } });
      if (!report || !canEditReport(user, report)) {
        return { error: "Laporan ini tidak dapat diubah (bukan milik dusun Anda atau sudah dikirim)." };
      }
    } else {
      const w = weekSchema.safeParse({ year: fd.get("year"), week: fd.get("week") });
      if (!w.success || !isReportable(w.data.year, w.data.week)) {
        return { error: "Minggu laporan tidak valid. Pilih minggu berjalan atau hingga 4 minggu ke belakang." };
      }
      const info = weekInfo(w.data.year, w.data.week);
      report = await prisma.weeklyReport.create({
        data: {
          dusunId: user.dusunId,
          year: info.year,
          week: info.week,
          weekStart: info.weekStart,
          weekEnd: info.weekEnd,
          createdById: user.id,
        },
      });
      await audit({
        actor: user,
        action: "REPORT_CREATE",
        entityType: "laporan",
        entityId: report.id,
        summary: `Membuat laporan ${weekLabel(info.year, info.week)}`,
      });
    }

    const rows = indicators
      .filter((ind) => parsed.values[ind.key] != null)
      .map((ind) => ({ reportId: report.id, indicatorId: ind.id, value: parsed.values[ind.key] as number }));
    const now = new Date();
    const submitting = intent === "submit";
    // Pembaruan bersyarat status: bila status berubah di tempat lain sejak dibaca, tidak ada yang tertimpa.
    const updated = await retryTransaction(() =>
      prisma.$transaction(async (tx) => {
        const res = await tx.weeklyReport.updateMany({
          where: { id: report.id, dusunId: user.dusunId!, status: { in: ["DRAFT", "NEEDS_REVISION"] } },
          data: {
            notes: notes.data,
            ...(submitting ? { status: "SUBMITTED" as ReportStatus, submittedAt: now, submittedById: user.id, reviewedAt: null, reviewedById: null } : {}),
          },
        });
        if (res.count === 0) return false;
        await tx.weeklyReportValue.deleteMany({ where: { reportId: report.id, indicatorId: { in: indicators.map((i) => i.id) } } });
        if (rows.length) await tx.weeklyReportValue.createMany({ data: rows });
        return true;
      }),
    );
    if (!updated) return { error: "Status laporan sudah berubah. Muat ulang halaman." };

    const late = submitting && isLate(report.year, report.week, now);
    await audit({
      actor: user,
      action: submitting ? "REPORT_SUBMIT" : "REPORT_UPDATE",
      entityType: "laporan",
      entityId: report.id,
      summary: `${submitting ? "Mengirim" : "Menyimpan draft"} laporan ${weekLabel(report.year, report.week)}${late ? " (terlambat)" : ""}`,
    });
    revalidatePath("/admin/laporan");
    revalidatePath("/admin");
    go(
      `/admin/laporan/${report.id}`,
      submitting ? "Laporan terkirim ke Kepala Desa. Terima kasih!" : "Draft disimpan. Jangan lupa kirim sebelum batas waktu.",
    );
  } catch (error) {
    if (isRedirect(error)) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Laporan dusun Anda untuk minggu ini sudah ada. Buka laporan tersebut dari daftar Laporan Mingguan." };
    }
    console.error("[laporan] gagal menyimpan:", error);
    return { error: "Gagal menyimpan laporan. Periksa koneksi lalu coba lagi." };
  }
}

function prefix(errors: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(errors).map(([k, v]) => [`v_${k}`, v]));
}

const ACTIONS: ReportAction[] = ["markReviewed", "return", "approve", "reject", "reopen"];
const NOTE_REQUIRED: ReportAction[] = ["return", "reject", "reopen"];

/** Pemeriksaan, keputusan, dan pembukaan kembali laporan. Hak akses diperiksa di server lewat canPerform(). */
export async function decideReport(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = String(fd.get("reportId") ?? "");
  const action = String(fd.get("action") ?? "") as ReportAction;
  if (!ACTIONS.includes(action)) return { error: "Aksi tidak dikenal." };
  const note = notesSchema.safeParse(String(fd.get("note") ?? ""));
  if (!note.success) return { error: note.error.issues[0]?.message };
  if (NOTE_REQUIRED.includes(action) && !note.data) {
    return { error: action === "reopen" ? "Alasan membuka kembali wajib diisi." : "Catatan wajib diisi agar Kepala Dusun tahu apa yang perlu diperbaiki." };
  }

  const report = await prisma.weeklyReport.findUnique({
    where: { id },
    include: { dusun: { select: { name: true } }, values: { include: { indicator: { select: { key: true } } } } },
  });
  if (!report) return { error: "Laporan tidak ditemukan." };
  if (!canPerform(user, report, action)) return { error: "Anda tidak berwenang melakukan tindakan ini pada laporan berstatus sekarang." };

  if (action === "approve") {
    // Jangan menerbitkan angka yang tidak lolos validasi.
    const indicators = await activeIndicators();
    const vals: Values = valuesByKey(report.values);
    const errors = validateForSubmit(indicators, Object.fromEntries(indicators.map((i) => [i.key, vals[i.key] ?? null])));
    if (Object.keys(errors).length) {
      return { error: `Laporan belum dapat disetujui: ${Object.values(errors)[0]} Kembalikan untuk revisi.` };
    }
  }

  const now = new Date();
  const label = `${report.dusun.name}, ${weekLabel(report.year, report.week)}`;
  let data: Prisma.WeeklyReportUncheckedUpdateManyInput;
  let auditAction: string;
  let summary: string;
  let message: string;
  switch (action) {
    case "markReviewed":
      data = { reviewedAt: now, reviewedById: user.id, reviewNote: note.data };
      auditAction = "REPORT_REVIEW";
      summary = `Menandai sudah diperiksa: ${label}`;
      message = "Laporan ditandai sudah diperiksa dan diteruskan ke Kepala Desa.";
      break;
    case "return":
      data = { status: "NEEDS_REVISION", reviewedAt: now, reviewedById: user.id, reviewNote: note.data };
      auditAction = "REPORT_REVIEW";
      summary = `Mengembalikan untuk revisi: ${label}`;
      message = "Laporan dikembalikan ke Kepala Dusun untuk revisi.";
      break;
    case "approve":
      data = { status: "APPROVED", approvedAt: now, approvedById: user.id, decisionNote: note.data };
      auditAction = "REPORT_APPROVE";
      summary = `Menyetujui & mempublikasikan: ${label}${user.role === "SUPERADMIN" ? " (override Super Admin)" : ""}`;
      message = "Laporan disetujui. Dashboard Data Desa langsung diperbarui.";
      break;
    case "reject":
      data = { status: "REJECTED", reviewedAt: now, reviewedById: user.id, decisionNote: note.data, approvedAt: null, approvedById: null };
      auditAction = "REPORT_REJECT";
      summary = `Menolak laporan: ${label}${user.role === "SUPERADMIN" ? " (override Super Admin)" : ""}`;
      message = "Laporan ditolak.";
      break;
    case "reopen":
      data = {
        status: "NEEDS_REVISION",
        approvedAt: null,
        approvedById: null,
        decisionNote: `Dibuka kembali: ${note.data}`,
        reviewNote: note.data,
        version: { increment: 1 },
      };
      auditAction = "REPORT_REOPEN";
      summary = `Membuka kembali laporan (${report.status === "APPROVED" ? "ditarik dari dashboard" : "sebelumnya ditolak"}): ${label}`;
      message = "Laporan dibuka kembali dan dikembalikan ke Kepala Dusun. Datanya tidak dihitung di dashboard sampai disetujui lagi.";
      break;
  }

  // Bersyarat pada status yang dibaca: mencegah dua keputusan bertabrakan.
  const res = await prisma.weeklyReport.updateMany({ where: { id, status: report.status }, data: data! });
  if (res.count === 0) return { error: "Status laporan baru saja berubah oleh pengguna lain. Muat ulang halaman." };
  await audit({ actor: user, action: auditAction!, entityType: "laporan", entityId: id, summary: summary! });
  if (action === "approve" || (action === "reopen" && report.status === "APPROVED")) refreshStats();
  revalidatePath("/admin/laporan");
  revalidatePath("/admin");
  go(`/admin/laporan/${id}`, message!);
}
