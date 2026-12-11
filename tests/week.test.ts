import { describe, expect, it } from "vitest";
import { currentWeek, isLate, isoWeekOf, isReportable, parseWeekKey, reportableWeeks, shiftWeek, weekInfo, weeksInYear } from "@/lib/week";

describe("week.ts (ISO week, Asia/Jakarta)", () => {
  it("menghitung minggu ISO dan rentang Senin–Minggu WIB", () => {
    const w = currentWeek(new Date("2026-12-11T05:00:00Z")); // Jumat 11 Des 2026
    expect([w.year, w.week]).toEqual([2026, 50]);
    expect(w.weekStart.toISOString()).toBe("2026-12-06T17:00:00.000Z"); // Senin 7 Des 00:00 WIB
    expect(w.weekEnd.toISOString()).toBe("2026-12-13T16:59:59.999Z"); // Minggu 13 Des 23:59:59 WIB
    expect(w.deadline.toISOString()).toBe("2026-12-14T16:59:59.999Z"); // Senin 14 Des 23:59:59 WIB
  });

  it("memakai kalender WIB, bukan UTC", () => {
    // Senin 14 Des 00:10 WIB = Minggu 13 Des 17:10 UTC → sudah minggu ke-51.
    expect(isoWeekOf(new Date("2026-12-13T17:10:00Z"))).toEqual({ year: 2026, week: 51 });
    // Minggu 13 Des 23:30 WIB → masih minggu ke-50.
    expect(isoWeekOf(new Date("2026-12-13T16:30:00Z"))).toEqual({ year: 2026, week: 50 });
  });

  it("menangani batas tahun dan minggu ke-53", () => {
    expect(isoWeekOf(new Date("2021-01-02T05:00:00Z"))).toEqual({ year: 2020, week: 53 });
    expect(isoWeekOf(new Date("2025-12-30T05:00:00Z"))).toEqual({ year: 2026, week: 1 });
    expect(weeksInYear(2020)).toBe(53);
    expect(weeksInYear(2021)).toBe(52);
    expect(weeksInYear(2026)).toBe(53);
    expect(shiftWeek(2026, 1, -1)).toMatchObject({ year: 2025, week: 52 });
    expect(shiftWeek(2026, 53, 1)).toMatchObject({ year: 2027, week: 1 });
  });

  it("weekInfo konsisten dengan isoWeekOf", () => {
    for (const [y, wk] of [[2024, 1], [2026, 50], [2020, 53]] as const) {
      const info = weekInfo(y, wk);
      expect(isoWeekOf(info.weekStart)).toEqual({ year: y, week: wk });
      expect(isoWeekOf(info.weekEnd)).toEqual({ year: y, week: wk });
    }
  });

  it("minggu yang boleh dilaporkan: berjalan + 4 ke belakang, tidak boleh minggu depan", () => {
    const now = new Date("2026-12-11T05:00:00Z");
    expect(reportableWeeks(now).map((w) => w.week)).toEqual([50, 49, 48, 47, 46]);
    expect(isReportable(2026, 51, now)).toBe(false);
    expect(isReportable(2026, 45, now)).toBe(false);
    expect(isReportable(2026, 46, now)).toBe(true);
  });

  it("penanda terlambat setelah Senin 23:59 WIB", () => {
    expect(isLate(2026, 50, new Date("2026-12-14T16:59:00Z"))).toBe(false);
    expect(isLate(2026, 50, new Date("2026-12-14T17:00:00Z"))).toBe(true);
  });

  it("parseWeekKey memvalidasi masukan", () => {
    expect(parseWeekKey("2026-W50")).toEqual({ year: 2026, week: 50 });
    expect(parseWeekKey("2021-W53")).toBeNull();
    expect(parseWeekKey("x")).toBeNull();
  });
});
