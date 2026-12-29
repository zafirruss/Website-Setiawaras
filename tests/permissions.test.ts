import { describe, expect, it } from "vitest";
import { can, homeFor, normalizeRole, ROLES, type Capability } from "@/lib/permissions";
import { allowedActions, canEditReport, canPerform, canViewReport, reportScope, type ReportActor } from "@/lib/report-access";

const matrix: Record<Capability, string[]> = {
  "users.manage": ["SUPERADMIN"],
  "master.manage": ["SUPERADMIN", "OPERATOR_DESA"],
  "data.input": ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA"],
  "struktur.manage": ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA"],
  "content.edit": ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA", "PERANGKAT_DESA"],
  "content.publish": ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA"],
  "content.delete": ["SUPERADMIN", "KEPALA_DESA"],
  "report.submit": ["KEPALA_DUSUN"],
  "report.viewAll": ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA"],
  "report.viewApproved": ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA", "PERANGKAT_DESA"],
  "report.review": ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA"],
  "report.approve": ["SUPERADMIN", "KEPALA_DESA"],
  "report.reopen": ["SUPERADMIN", "KEPALA_DESA"],
  "rekap.view": ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA", "PERANGKAT_DESA"],
  "rekap.export": ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA"],
  "population.adjust": ["SUPERADMIN", "KEPALA_DESA"],
  "backup.export": ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA"],
  "audit.view": ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA"],
};

describe("can() — matriks hak akses", () => {
  for (const [cap, allowed] of Object.entries(matrix) as [Capability, string[]][]) {
    it(cap, () => {
      for (const role of ROLES) expect(can(role, cap), `${role} × ${cap}`).toBe(allowed.includes(role));
    });
  }
  it("peran lama dipetakan; peran tak dikenal ditolak", () => {
    expect(normalizeRole("ADMIN")).toBe("OPERATOR_DESA");
    expect(normalizeRole("EDITOR")).toBe("PERANGKAT_DESA");
    expect(can("ADMIN", "report.approve")).toBe(false);
    expect(can("HACKER", "content.edit")).toBe(false);
    expect(can(null, "content.edit")).toBe(false);
  });
  it("T-28: hanya Super Admin yang mengelola akun", () => {
    expect(ROLES.filter((r) => can(r, "users.manage"))).toEqual(["SUPERADMIN"]);
  });
  it("halaman awal per peran", () => {
    expect(homeFor("KEPALA_DUSUN")).toBe("/admin/laporan");
    expect(homeFor("KEPALA_DESA")).toBe("/admin");
  });
});

const kadusA: ReportActor = { id: "u1", role: "KEPALA_DUSUN", dusunId: "A" };
const kadusB: ReportActor = { id: "u2", role: "KEPALA_DUSUN", dusunId: "B" };
const operator: ReportActor = { id: "u3", role: "OPERATOR_DESA", dusunId: null };
const kades: ReportActor = { id: "u4", role: "KEPALA_DESA", dusunId: null };
const perangkat: ReportActor = { id: "u5", role: "PERANGKAT_DESA", dusunId: null };
const superadmin: ReportActor = { id: "u6", role: "SUPERADMIN", dusunId: null };

describe("report-access — pembatasan per dusun (IDOR)", () => {
  it("T-19: Kepala Dusun hanya melihat & mengubah dusunnya", () => {
    expect(reportScope(kadusA)).toEqual({ dusunId: "A" });
    expect(canViewReport(kadusA, { dusunId: "A", status: "DRAFT" })).toBe(true);
    expect(canViewReport(kadusA, { dusunId: "B", status: "APPROVED" })).toBe(false);
    expect(canEditReport(kadusB, { dusunId: "A", status: "DRAFT" })).toBe(false);
    expect(reportScope({ id: "x", role: "KEPALA_DUSUN", dusunId: null })).toBeNull();
  });
  it("T-20: Kepala Dusun tidak dapat menyetujui", () => {
    expect(canPerform(kadusA, { dusunId: "A", status: "SUBMITTED" }, "approve")).toBe(false);
    expect(allowedActions(kadusA, { dusunId: "A", status: "SUBMITTED" })).toEqual([]);
  });
  it("T-22: terkunci setelah dikirim, bisa diedit lagi setelah dikembalikan", () => {
    expect(canEditReport(kadusA, { dusunId: "A", status: "SUBMITTED" })).toBe(false);
    expect(canEditReport(kadusA, { dusunId: "A", status: "APPROVED" })).toBe(false);
    expect(canEditReport(kadusA, { dusunId: "A", status: "NEEDS_REVISION" })).toBe(true);
  });
  it("T-23: Operator dapat mengembalikan tetapi tidak menyetujui", () => {
    const r = { dusunId: "A", status: "SUBMITTED" as const, reviewedAt: null };
    expect(allowedActions(operator, r)).toEqual(["markReviewed", "return"]);
    expect(canPerform(operator, r, "approve")).toBe(false);
    expect(canPerform(operator, { dusunId: "A", status: "APPROVED" }, "reopen")).toBe(false);
  });
  it("Kepala Desa & Super Admin memutuskan dan membuka kembali", () => {
    const r = { dusunId: "A", status: "SUBMITTED" as const };
    expect(allowedActions(kades, r)).toEqual(["return", "approve", "reject"]);
    expect(allowedActions(superadmin, r)).toEqual(["return", "approve", "reject"]);
    expect(allowedActions(kades, { dusunId: "A", status: "APPROVED" })).toEqual(["reopen"]);
    expect(allowedActions(kades, { dusunId: "A", status: "DRAFT" })).toEqual([]);
  });
  it("Perangkat Desa hanya membaca laporan DISETUJUI", () => {
    expect(canViewReport(perangkat, { dusunId: "A", status: "APPROVED" })).toBe(true);
    expect(canViewReport(perangkat, { dusunId: "A", status: "SUBMITTED" })).toBe(false);
    expect(allowedActions(perangkat, { dusunId: "A", status: "APPROVED" })).toEqual([]);
  });
});
