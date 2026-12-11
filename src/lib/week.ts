// Util minggu laporan: ISO week (Senin–Minggu) pada zona waktu Asia/Jakarta (WIB, UTC+7, tanpa DST).
// Fungsi murni tanpa dependensi sehingga mudah diuji dan aman dipakai di klien maupun server.

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Banyak minggu ke belakang yang masih boleh dilaporkan (selain minggu berjalan). */
export const MAX_WEEKS_BACK = 4;

export type IsoWeek = { year: number; week: number };
export type WeekInfo = IsoWeek & {
  /** Senin 00:00:00 WIB (sebagai instan UTC). */
  weekStart: Date;
  /** Minggu 23:59:59.999 WIB. */
  weekEnd: Date;
  /** Batas kirim: Senin 23:59:59.999 WIB setelah minggu berakhir. */
  deadline: Date;
};

/** Tanggal kalender WIB dari sebuah instan, sebagai Date UTC tengah malam (hanya untuk hitung tanggal). */
function wibCalendarDay(date: Date): Date {
  const shifted = new Date(date.getTime() + WIB_OFFSET_MS);
  return new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()));
}

/** Minggu ISO dari sebuah instan, dihitung menurut kalender WIB. */
export function isoWeekOf(date: Date): IsoWeek {
  const day = wibCalendarDay(date);
  const dow = day.getUTCDay() || 7; // Senin=1 … Minggu=7
  // Kamis pada minggu yang sama menentukan tahun ISO.
  const thursday = new Date(day.getTime() + (4 - dow) * DAY_MS);
  const year = thursday.getUTCFullYear();
  const jan1 = Date.UTC(year, 0, 1);
  const week = Math.floor((thursday.getTime() - jan1) / DAY_MS / 7) + 1;
  return { year, week };
}

/** Jumlah minggu ISO dalam setahun (52 atau 53). */
export function weeksInYear(year: number): number {
  return isoWeekOf(new Date(Date.UTC(year, 11, 28, 5))).week;
}

export function isValidWeek(year: number, week: number): boolean {
  return Number.isInteger(year) && Number.isInteger(week) && year >= 2000 && year <= 2100 && week >= 1 && week <= weeksInYear(year);
}

/** Rentang dan batas waktu untuk minggu ISO tertentu. */
export function weekInfo(year: number, week: number): WeekInfo {
  // 4 Januari selalu berada di minggu ISO pertama.
  const jan4 = Date.UTC(year, 0, 4);
  const jan4Dow = new Date(jan4).getUTCDay() || 7;
  const mondayWeek1 = jan4 - (jan4Dow - 1) * DAY_MS;
  const mondayUtcMidnight = mondayWeek1 + (week - 1) * 7 * DAY_MS;
  const weekStart = new Date(mondayUtcMidnight - WIB_OFFSET_MS); // 00:00 WIB = 17:00 UTC hari sebelumnya
  const weekEnd = new Date(weekStart.getTime() + 7 * DAY_MS - 1);
  const deadline = new Date(weekStart.getTime() + 8 * DAY_MS - 1);
  return { year, week, weekStart, weekEnd, deadline };
}

export function currentWeek(now: Date = new Date()): WeekInfo {
  const { year, week } = isoWeekOf(now);
  return weekInfo(year, week);
}

/** Geser minggu sebanyak `delta` (negatif = ke belakang). */
export function shiftWeek(year: number, week: number, delta: number): WeekInfo {
  const start = weekInfo(year, week).weekStart;
  const target = new Date(start.getTime() + delta * 7 * DAY_MS + DAY_MS); // +1 hari agar aman di tengah minggu
  const iso = isoWeekOf(target);
  return weekInfo(iso.year, iso.week);
}

export function compareWeeks(a: IsoWeek, b: IsoWeek): number {
  return a.year !== b.year ? a.year - b.year : a.week - b.week;
}

/** Minggu yang boleh dilaporkan: minggu berjalan + hingga MAX_WEEKS_BACK minggu ke belakang. Tidak boleh minggu depan. */
export function reportableWeeks(now: Date = new Date()): WeekInfo[] {
  const cur = currentWeek(now);
  const out: WeekInfo[] = [];
  for (let i = 0; i <= MAX_WEEKS_BACK; i++) out.push(shiftWeek(cur.year, cur.week, -i));
  return out;
}

export function isReportable(year: number, week: number, now: Date = new Date()): boolean {
  return reportableWeeks(now).some((w) => w.year === year && w.week === week);
}

/** Terlambat bila dikirim (atau saat ini, bila belum dikirim) melewati batas waktu. */
export function isLate(year: number, week: number, at: Date = new Date()): boolean {
  return at.getTime() > weekInfo(year, week).deadline.getTime();
}

/** Sisa waktu hingga batas kirim, dalam milidetik (negatif bila sudah lewat). */
export function msUntilDeadline(year: number, week: number, now: Date = new Date()): number {
  return weekInfo(year, week).deadline.getTime() - now.getTime();
}

const fmtDay = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
const fmtDayYear = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });

/** "8–14 Des 2026" */
export function weekRangeLabel(info: Pick<WeekInfo, "weekStart" | "weekEnd">): string {
  return `${fmtDay.format(info.weekStart)} – ${fmtDayYear.format(info.weekEnd)}`;
}

/** "Minggu ke-50 / 2026 (8 Des – 14 Des 2026)" */
export function weekLabel(year: number, week: number): string {
  return `Minggu ke-${week} / ${year} (${weekRangeLabel(weekInfo(year, week))})`;
}

/** "2 hari 5 jam" / "3 jam" — untuk sisa waktu. */
export function durationLabel(ms: number): string {
  const abs = Math.abs(ms);
  const days = Math.floor(abs / DAY_MS);
  const hours = Math.floor((abs % DAY_MS) / (60 * 60 * 1000));
  const minutes = Math.floor((abs % (60 * 60 * 1000)) / 60000);
  if (days > 0) return `${days} hari${hours ? ` ${hours} jam` : ""}`;
  if (hours > 0) return `${hours} jam`;
  return `${Math.max(1, minutes)} menit`;
}

/** Kunci teks "2026-W50" (untuk parameter URL). */
export function weekKey(year: number, week: number): string {
  return `${year}-W${String(week).padStart(2, "0")}`;
}

export function parseWeekKey(value: string | null | undefined): IsoWeek | null {
  const m = /^(\d{4})-W(\d{1,2})$/.exec(value ?? "");
  if (!m) return null;
  const year = Number(m[1]);
  const week = Number(m[2]);
  return isValidWeek(year, week) ? { year, week } : null;
}
