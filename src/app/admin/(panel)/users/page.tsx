import type { Metadata } from "next";
import { CreateUserForm, EditUserForm, ResetPasswordForm } from "@/components/admin/AccountForms";
import ConfirmAction from "@/components/admin/ConfirmAction";
import { createUser, resetUserPassword, setUserActive, updateUser } from "@/actions/admin";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ROLE_DESCRIPTION, ROLE_LABEL, ROLES } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Akun Pengguna" };

const ROLE_ORDER: Record<string, number> = { SUPERADMIN: 0, KEPALA_DESA: 1, OPERATOR_DESA: 2, ADMIN: 2, PERANGKAT_DESA: 3, EDITOR: 3, KEPALA_DUSUN: 4 };

export default async function UsersPage() {
  const me = await requireUser("users.manage");
  const [users, dusuns] = await Promise.all([
    prisma.adminUser.findMany({ orderBy: { createdAt: "asc" }, include: { dusun: { select: { name: true } } } }),
    prisma.dusun.findMany({ where: { isActive: true }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  users.sort((a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9));
  const roles = ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r], description: ROLE_DESCRIPTION[r] }));
  const dusunOptions = dusuns.map((d) => ({ value: d.id, label: d.name }));

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            KEAMANAN
          </div>
          <h1>Akun Pengguna</h1>
          <p>
            Hanya Super Admin yang dapat membuat akun dan mengatur peran. Setiap akun baru wajib mengganti password saat login
            pertama. Semua perubahan tercatat di riwayat.
          </p>
        </div>
      </div>
      <CreateUserForm action={createUser} roles={roles} dusuns={dusunOptions} />
      <div className="admin-panel" style={{ marginTop: 24 }}>
        <div className="panel-heading">
          <h2>Daftar Akun ({users.length})</h2>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                <th>Peran</th>
                <th>Status</th>
                <th>Login terakhir</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong>
                    <small>
                      {u.email}
                      {u.phone ? ` · ${u.phone}` : ""}
                    </small>
                  </td>
                  <td>
                    {ROLE_LABEL[u.role] ?? u.role}
                    {u.dusun && <small>{u.dusun.name}</small>}
                    {u.role === "KEPALA_DUSUN" && !u.dusun && <small className="field-error">Belum terhubung ke dusun</small>}
                  </td>
                  <td>
                    <span className={`status-badge ${u.isActive ? "published" : "archived"}`}>{u.isActive ? "Aktif" : "Nonaktif"}</span>
                    {u.mustChangePassword && <small>Wajib ganti password</small>}
                  </td>
                  <td>{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "Belum pernah"}</td>
                  <td>
                    <div className="table-actions table-actions-wrap">
                      <EditUserForm
                        action={updateUser}
                        roles={roles}
                        dusuns={dusunOptions}
                        user={{ id: u.id, name: u.name, email: u.email, role: u.role, dusunId: u.dusunId, phone: u.phone }}
                      />
                      <ResetPasswordForm action={resetUserPassword} userId={u.id} email={u.email} />
                      {u.id !== me.id && (
                        <ConfirmAction
                          action={setUserActive}
                          fields={{ id: u.id, active: u.isActive ? "0" : "1" }}
                          triggerLabel={u.isActive ? `Nonaktifkan ${u.name}` : `Aktifkan ${u.name}`}
                          trigger={<span className="text-link">{u.isActive ? "Nonaktifkan" : "Aktifkan"}</span>}
                          icon={u.isActive ? "close" : "check"}
                          title={u.isActive ? "Nonaktifkan akun?" : "Aktifkan akun?"}
                          message={u.isActive ? "Pengguna tidak dapat login sampai akunnya diaktifkan kembali." : "Pengguna dapat login kembali."}
                          confirmText={u.isActive ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
