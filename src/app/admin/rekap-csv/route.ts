import { NextResponse } from "next/server";
import { userWith } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { loadRekap } from "@/lib/rekap";
import { REPORT_STATUS_LABEL } from "@/lib/report-access";
import { currentWeek, parseWeekKey, shiftWeek, weekKey, weekRangeLabel, weekInfo } from "@/lib/week";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sel CSV aman: dikutip, dan diawali apostrof bila bisa dibaca sebagai rumus spreadsheet. */
function cell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const user = await userWith("rekap.export");
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const cur = currentWeek();
  const w = parseWeekKey(new URL(request.url).searchParams.get("minggu")) ?? shiftWeek(cur.year, cur.week, -1);
  const { rows, indicators } = await loadRekap(w);

  const header = ["Minggu", "Rentang", "Dusun", "Status", "Dikirim", "Terlambat", ...indicators.map((i) => `${i.label} (${i.unit})`), "Catatan"];
  const lines = [header.map(cell).join(",")];
  const range = weekRangeLabel(weekInfo(w.year, w.week));
  for (const r of rows) {
    lines.push(
      [
        weekKey(w.year, w.week),
        range,
        r.name,
        r.report ? REPORT_STATUS_LABEL[r.report.status] : "Belum melapor",
        r.report?.submittedAt?.toISOString() ?? "",
        r.report?.submittedAt ? (r.late ? "ya" : "tidak") : "",
        ...indicators.map((i) => r.values[i.key] ?? ""),
        r.report?.notes ?? "",
      ]
        .map(cell)
        .join(","),
    );
  }
  await audit({ actor: user, action: "EXPORT", entityType: "rekap", summary: `Ekspor CSV rekap ${weekKey(w.year, w.week)}` });
  // BOM agar Excel membaca UTF-8 dengan benar.
  return new NextResponse("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rekap-dusun-${weekKey(w.year, w.week)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
