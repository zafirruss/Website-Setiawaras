import { NextResponse } from "next/server";
import { userWith } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Ekspor data (PRD 13.3 backup dasar). Hash password tidak pernah disertakan. */
export async function GET(request: Request) {
  const user = await userWith("backup.export");
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const only = new URL(request.url).searchParams.get("modul");

  const all = {
    villageProfile: () => prisma.villageProfile.findMany(),
    siteSetting: () => prisma.siteSetting.findMany(),
    contentCategory: () => prisma.contentCategory.findMany(),
    cultureArticle: () => prisma.cultureArticle.findMany(),
    umkm: () => prisma.umkm.findMany(),
    tourismPlace: () => prisma.tourismPlace.findMany(),
    media: () => prisma.media.findMany(),
    galleryItem: () => prisma.galleryItem.findMany(),
    newsArticle: () => prisma.newsArticle.findMany(),
    healthIssue: () => prisma.healthIssue.findMany(),
    medicinalPlant: () => prisma.medicinalPlant.findMany({ include: { healthIssues: true } }),
    disasterGuide: () => prisma.disasterGuide.findMany({ include: { assemblyPoints: true } }),
    adminUser: () =>
      prisma.adminUser.findMany({
        select: { id: true, name: true, email: true, role: true, dusunId: true, isActive: true, createdAt: true, lastLoginAt: true },
      }),
    dusun: () => prisma.dusun.findMany(),
    indicator: () => prisma.indicator.findMany(),
    weeklyReport: () => prisma.weeklyReport.findMany({ include: { values: true } }),
    populationAdjustment: () => prisma.populationAdjustment.findMany(),
    villageOfficial: () => prisma.villageOfficial.findMany(),
    auditLog: () => prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 2000 }),
  } as const;

  const keys = (Object.keys(all) as (keyof typeof all)[]).filter((k) => !only || k === only);
  if (keys.length === 0) return NextResponse.json({ error: "Modul tidak dikenal." }, { status: 400 });

  const data: Record<string, unknown> = {};
  for (const key of keys) data[key] = await all[key]();

  await audit({ actor: user, action: "EXPORT", entityType: "backup", summary: `Ekspor data (${only ?? "semua"})` });

  const stamp = new Date().toISOString().slice(0, 10);
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), site: "Desa Setiawaras", data }, null, 2);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="backup-setiawaras-${only ?? "lengkap"}-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
