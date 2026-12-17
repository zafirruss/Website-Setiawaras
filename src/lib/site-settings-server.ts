import "server-only";
import { cache } from "react";
import { prisma, safe } from "@/lib/db";
import { getProfile } from "@/lib/queries";
import { FALLBACK_IMAGE } from "@/lib/utils";
import { SETTING_DEFAULTS, SETTING_FIELDS, type SiteSettings } from "@/lib/site-settings";

export const SETTINGS_ID = "main";

const DEFAULT_TAGLINE = "Harmoni Alam, Hangatnya Kebersamaan";

/** Nilai yang benar-benar disimpan operator (tanpa nilai bawaan). */
export async function getStoredSettings(): Promise<SiteSettings> {
  const row = await safe(() => prisma.siteSetting.findUnique({ where: { id: SETTINGS_ID } }), null);
  const data = row?.data;
  const out: SiteSettings = {};
  if (data && typeof data === "object" && !Array.isArray(data)) {
    for (const [k, v] of Object.entries(data)) if (typeof v === "string" && v.trim() !== "") out[k] = v;
  }
  return out;
}

/**
 * Pengaturan tampilan lengkap (isian operator digabung dengan nilai bawaan). Satu kali per permintaan.
 * - Foto yang dikosongkan memakai "Foto latar utama beranda"; foto itu sendiri jatuh ke foto bawaan desa.
 * - brandName/brandTagline diambil dari Profil Desa agar nama & slogan hanya diatur di satu tempat.
 */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const [stored, profile] = await Promise.all([getStoredSettings(), getProfile()]);
  const out: SiteSettings = { ...SETTING_DEFAULTS, ...stored };
  // profile.heroImage: kolom lama (sebelum menu Tampilan Website), tetap dihormati bila pernah diisi.
  const hero = stored.heroImage || profile?.heroImage || FALLBACK_IMAGE;
  out.heroImage = hero;
  for (const f of SETTING_FIELDS) if (f.photo && !stored[f.name]) out[f.name] = hero;
  out.brandName = (profile?.villageName || "Setiawaras").toUpperCase();
  out.brandTagline = profile?.tagline || DEFAULT_TAGLINE;
  return out;
});
