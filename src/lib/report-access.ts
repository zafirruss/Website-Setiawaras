// Aturan akses laporan mingguan (fungsi murni, diuji di tests/report-access.test.ts).
// Server WAJIB memakai fungsi ini; dusunId Kepala Dusun SELALU diambil dari sesi, bukan dari input form.
import { can } from "@/lib/permissions";

export type ReportActor = { id: string; role: string; dusunId: string | null };
export type ReportStatusValue = "DRAFT" | "SUBMITTED" | "NEEDS_REVISION" | "APPROVED" | "REJECTED";
export type ReportRef = { dusunId: string; status: ReportStatusValue; reviewedAt?: Date | null };

export type ReportScope = { dusunId?: string; status?: ReportStatusValue } | null;

/**
 * Filter query laporan untuk pengguna ini.
 * - null  = tidak punya akses sama sekali.
 * - {}    = semua laporan.
 */
export function reportScope(actor: ReportActor): ReportScope {
  if (can(actor.role, "report.viewAll")) return {};
  if (can(actor.role, "report.submit")) return actor.dusunId ? { dusunId: actor.dusunId } : null;
  if (can(actor.role, "report.viewApproved")) return { status: "APPROVED" };
  return null;
}

export function canViewReport(actor: ReportActor, report: ReportRef): boolean {
  const scope = reportScope(actor);
  if (!scope) return false;
  if (scope.dusunId && scope.dusunId !== report.dusunId) return false;
  if (scope.status && scope.status !== report.status) return false;
  return true;
}

/** Hanya Kepala Dusun pemilik, dan hanya saat DRAFT atau dikembalikan untuk revisi. */
export function canEditReport(actor: ReportActor, report: ReportRef): boolean {
  return (
    can(actor.role, "report.submit") &&
    Boolean(actor.dusunId) &&
    actor.dusunId === report.dusunId &&
    (report.status === "DRAFT" || report.status === "NEEDS_REVISION")
  );
}

export type ReportAction = "submit" | "markReviewed" | "return" | "approve" | "reject" | "reopen";

export function allowedActions(actor: ReportActor, report: ReportRef): ReportAction[] {
  const out: ReportAction[] = [];
  if (canEditReport(actor, report)) out.push("submit");
  if (report.status === "SUBMITTED") {
    if (can(actor.role, "report.review")) {
      if (!report.reviewedAt && !can(actor.role, "report.approve")) out.push("markReviewed");
      out.push("return");
    }
    if (can(actor.role, "report.approve")) out.push("approve", "reject");
  }
  if ((report.status === "APPROVED" || report.status === "REJECTED") && can(actor.role, "report.reopen")) out.push("reopen");
  return out;
}

export function canPerform(actor: ReportActor, report: ReportRef, action: ReportAction): boolean {
  return allowedActions(actor, report).includes(action);
}

export const REPORT_STATUS_LABEL: Record<ReportStatusValue, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Menunggu tinjauan",
  NEEDS_REVISION: "Perlu revisi",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
};

/** Kelas CSS status-badge yang sudah ada + varian baru. */
export const REPORT_STATUS_CLASS: Record<ReportStatusValue, string> = {
  DRAFT: "",
  SUBMITTED: "pending",
  NEEDS_REVISION: "revision",
  APPROVED: "published",
  REJECTED: "rejected",
};
