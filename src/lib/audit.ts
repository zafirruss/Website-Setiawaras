import "server-only";
import { prisma } from "@/lib/db";

type AuditInput = {
  actor?: { id: string; name: string } | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
};

/** Mencatat riwayat perubahan (ADM-14). Kegagalan pencatatan tidak boleh membatalkan aksi utama. */
export async function audit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actor?.id ?? null,
        actorName: input.actor?.name ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        summary: input.summary.slice(0, 300),
      },
    });
  } catch (error) {
    console.error("[audit] gagal mencatat:", error instanceof Error ? error.message : error);
  }
}
