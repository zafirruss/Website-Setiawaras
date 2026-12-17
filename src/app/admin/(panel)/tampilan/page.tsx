import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import SiteSettingsForm from "@/components/admin/SiteSettingsForm";
import { saveSiteSettings } from "@/actions/settings";
import { requireUser } from "@/lib/auth";
import { SETTING_FIELDS, SETTING_GROUPS } from "@/lib/site-settings";
import { getSiteSettings, getStoredSettings } from "@/lib/site-settings-server";

export const metadata: Metadata = { title: "Tampilan Website" };

export default async function SiteAppearancePage() {
  await requireUser("content.publish");
  const [resolved, stored] = await Promise.all([getSiteSettings(), getStoredSettings()]);
  // Teks: isi dengan tulisan yang sedang tampil. Foto: hanya yang benar-benar diunggah; foto bawaan
  // ditampilkan sebagai pratinjau saja agar tidak ikut tersimpan (sehingga tetap mengikuti foto utama).
  const values: Record<string, string> = {};
  const fallbacks: Record<string, string> = {};
  for (const f of SETTING_FIELDS) {
    if (f.type === "image") {
      values[f.name] = stored[f.name] ?? "";
      if (f.photo) fallbacks[f.name] = resolved[f.name];
    } else values[f.name] = resolved[f.name] ?? f.def;
  }
  fallbacks.heroImage = stored.heroImage ? "" : resolved.heroImage;
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            KONTEN WEBSITE
          </div>
          <h1>Tampilan Website</h1>
          <p>
            Ubah logo, foto, dan tulisan di header, beranda, footer, serta judul setiap halaman. Klik nama bagian untuk membukanya.
            Isian yang dikosongkan otomatis kembali ke tulisan asli.
          </p>
        </div>
        <Link className="button outline" href="/" target="_blank">
          Lihat website
          <Icon name="diagonal" size={15} />
        </Link>
      </div>
      <SiteSettingsForm groups={SETTING_GROUPS} values={values} fallbacks={fallbacks} action={saveSiteSettings} />
    </>
  );
}
