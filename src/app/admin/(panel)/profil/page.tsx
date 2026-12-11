import type { Metadata } from "next";
import AdminForm from "@/components/admin/AdminForm";
import { saveProfile } from "@/actions/content";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { toInitial } from "@/lib/admin-data";
import { PROFILE_FIELDS } from "@/lib/modules";

export const metadata: Metadata = { title: "Profil Desa" };

export default async function ProfileAdminPage() {
  const user = await requireUser("content.edit");
  const profile = await prisma.villageProfile.findFirst();
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            DATA UTAMA
          </div>
          <h1>Profil Desa Setiawaras</h1>
          <p>Identitas, sejarah, visi-misi, dan kontak resmi desa. Hanya isi data yang sudah dikonfirmasi perangkat desa.</p>
        </div>
      </div>
      <AdminForm
        fields={PROFILE_FIELDS}
        initial={toInitial(PROFILE_FIELDS, profile)}
        action={saveProfile}
        hidden={{}}
        role={user.role}
        options={{ categories: [], healthIssues: [] }}
        media={{}}
        status={profile?.status ?? "DRAFT"}
        cancelHref="/admin"
        submitLabel="Simpan Profil"
      />
    </>
  );
}
