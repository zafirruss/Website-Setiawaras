import type { Role } from "@prisma/client";

const RANK: Record<Role, number> = { EDITOR: 1, ADMIN: 2, SUPERADMIN: 3 };

export const ROLE_LABEL: Record<Role, string> = {
  SUPERADMIN: "Superadmin",
  ADMIN: "Admin",
  EDITOR: "Editor",
};

export function hasRole(role: Role, minimum: Role): boolean {
  return RANK[role] >= RANK[minimum];
}

/** Editor hanya boleh menyimpan draft; menerbitkan, mengarsipkan, dan menghapus butuh Admin. */
export const canPublish = (role: Role) => hasRole(role, "ADMIN");
export const canDelete = (role: Role) => hasRole(role, "ADMIN");
export const canManageUsers = (role: Role) => hasRole(role, "ADMIN");
export const canExport = (role: Role) => hasRole(role, "ADMIN");
