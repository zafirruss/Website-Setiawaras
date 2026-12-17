"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { parseFields } from "@/lib/form";
import { isAllowedLink, SETTING_FIELDS } from "@/lib/site-settings";
import { SETTINGS_ID } from "@/lib/site-settings-server";
import type { ActionState } from "@/lib/types";

/** Menyimpan pengaturan tampilan website. Hanya isian yang berbeda dari nilai bawaan yang disimpan. */
export async function saveSiteSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser("content.publish");
  const parsed = parseFields(SETTING_FIELDS, fd);
  if (!parsed.ok) return { error: parsed.message, fieldErrors: parsed.errors };

  const fieldErrors: Record<string, string> = {};
  for (const f of SETTING_FIELDS) {
    const v = parsed.data[f.name];
    if (f.link && typeof v === "string" && !isAllowedLink(v)) {
      fieldErrors[f.name] = `${f.label}: isi dengan alamat halaman yang diawali "/" (contoh: /wisata) atau tautan https://.`;
    }
  }
  if (Object.keys(fieldErrors).length) return { error: Object.values(fieldErrors)[0], fieldErrors };

  const data: Record<string, string> = {};
  for (const f of SETTING_FIELDS) {
    const raw = parsed.data[f.name];
    if (typeof raw !== "string") continue;
    const v = raw.replace(/\r\n/g, "\n").trim();
    if (!v || v === f.def) continue;
    data[f.name] = v;
  }

  try {
    await prisma.siteSetting.upsert({ where: { id: SETTINGS_ID }, create: { id: SETTINGS_ID, data }, update: { data } });
    await audit({ actor: user, action: "UPDATE", entityType: "tampilan", summary: `Memperbarui tampilan website (${Object.keys(data).length} isian diubah dari bawaan)` });
  } catch {
    return { error: "Pengaturan gagal disimpan. Periksa koneksi lalu coba lagi." };
  }
  revalidatePath("/", "layout");
  redirect(`/admin/tampilan?${new URLSearchParams({ msg: "Tampilan website disimpan dan langsung tampil." })}`);
}
