import type { Metadata } from "next";
import { CreateUserForm, ResetPasswordForm } from "@/components/admin/AccountForms";
import ConfirmAction from "@/components/admin/ConfirmAction";
import { createUser, resetUserPassword, setUserActive } from "@/actions/admin";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { hasRole, ROLE_LABEL } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Akun Pengguna" };

export default async function UsersPage() {
  const me = await requireUser("ADMIN");
  const isSuper = hasRole(me.role, "SUPERADMIN");
  const users = await prisma.adminUser.findMany({ orderBy: [{ role: "desc" }, { createdAt: "asc" }] });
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
            {isSuper
              ? "Superadmin dapat mengelola semua akun."
              : "Admin dapat membuat dan mengelola akun Editor. Editor hanya dapat menyimpan draft."}
          </p>
        </div>
      </div>
      <CreateUserForm action={createUser} canCreateAdmin={isSuper} />
      <div className="admin-panel" style={{ marginTop: 24 }}>
        <div className="panel-heading">
          <h2>Daftar Akun</h2>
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
              {users.map((u) => {
                const manageable = isSuper || u.role === "EDITOR";
                return (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                      <small>{u.email}</small>
                    </td>
                    <td>{ROLE_LABEL[u.role]}</td>
                    <td>
                      <span className={`status-badge ${u.isActive ? "published" : "archived"}`}>{u.isActive ? "Aktif" : "Nonaktif"}</span>
                    </td>
                    <td>{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "Belum pernah"}</td>
                    <td>
                      {manageable ? (
                        <div className="table-actions">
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
                          <ResetPasswordForm action={resetUserPassword} userId={u.id} email={u.email} />
                        </div>
                      ) : (
                        <small>Hanya Superadmin</small>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
