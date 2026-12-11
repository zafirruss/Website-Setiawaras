"use client";

import { startTransition, useActionState, useState } from "react";
import Icon from "@/components/Icon";
import type { ActionState } from "@/lib/types";

type ActionKey = "markReviewed" | "return" | "approve" | "reject" | "reopen";

const META: Record<ActionKey, { label: string; icon: string; title: string; message: string; noteLabel: string; required: boolean; primary?: boolean }> = {
  approve: {
    label: "Setujui & Publikasikan ke Dashboard",
    icon: "check",
    title: "Setujui laporan?",
    message: "Angka laporan ini akan langsung dihitung di Dashboard Data Desa publik (hanya agregat desa).",
    noteLabel: "Catatan keputusan (opsional)",
    required: false,
    primary: true,
  },
  markReviewed: {
    label: "Tandai Sudah Diperiksa",
    icon: "check",
    title: "Tandai sudah diperiksa?",
    message: "Laporan diteruskan ke Kepala Desa untuk diputuskan.",
    noteLabel: "Catatan pemeriksaan (opsional)",
    required: false,
    primary: true,
  },
  return: {
    label: "Kembalikan untuk Revisi",
    icon: "refresh",
    title: "Kembalikan untuk revisi?",
    message: "Kepala Dusun dapat mengubah dan mengirim ulang laporan.",
    noteLabel: "Apa yang perlu diperbaiki? *",
    required: true,
  },
  reject: {
    label: "Tolak",
    icon: "close",
    title: "Tolak laporan?",
    message: "Laporan tidak dipublikasikan. Gunakan “Kembalikan untuk revisi” bila masih bisa diperbaiki.",
    noteLabel: "Alasan penolakan *",
    required: true,
  },
  reopen: {
    label: "Buka Kembali",
    icon: "refresh",
    title: "Buka kembali laporan?",
    message: "Status menjadi “Perlu revisi” dan datanya ditarik dari dashboard sampai disetujui lagi.",
    noteLabel: "Alasan membuka kembali *",
    required: true,
  },
};

export default function ReportDecision({
  action,
  reportId,
  actions,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  reportId: string;
  actions: ActionKey[];
}) {
  const [state, dispatch, pending] = useActionState(action, {} as ActionState);
  const [open, setOpen] = useState<ActionKey | null>(null);
  if (actions.length === 0) return null;
  const meta = open ? META[open] : null;

  return (
    <div className="admin-panel decision-panel">
      <h2>Tindakan</h2>
      <div className="decision-buttons">
        {actions.map((a) => (
          <button key={a} type="button" className={`button ${META[a].primary ? "" : "outline"}`} onClick={() => setOpen(a)} disabled={pending}>
            {META[a].label}
            <Icon name={META[a].icon} size={16} />
          </button>
        ))}
      </div>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      {open && meta && (
        <div className="modal-backdrop" onClick={() => setOpen(null)}>
          <form
            className="confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-label={meta.title}
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              setOpen(null);
              startTransition(() => dispatch(fd));
            }}
          >
            <span className="round-icon">
              <Icon name={meta.icon} size={27} />
            </span>
            <h2>{meta.title}</h2>
            <p>{meta.message}</p>
            <input type="hidden" name="reportId" value={reportId} />
            <input type="hidden" name="action" value={open} />
            <label className="decision-note">
              {meta.noteLabel}
              <textarea name="note" rows={3} maxLength={1500} required={meta.required} />
            </label>
            <div className="form-actions">
              <button type="button" className="button outline" onClick={() => setOpen(null)}>
                Batal
              </button>
              <button className="button" type="submit">
                {meta.label}
                <Icon name={meta.icon} size={16} />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
