"use client";

import { useState } from "react";
import Icon from "@/components/Icon";

/** Tombol dengan dialog konfirmasi sebelum menjalankan server action (arsip/hapus/nonaktifkan). */
export default function ConfirmAction({
  action,
  fields,
  trigger,
  triggerLabel,
  icon,
  title,
  message,
  confirmText,
}: {
  action: (formData: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  trigger?: React.ReactNode;
  triggerLabel: string;
  icon: string;
  title: string;
  message: string;
  confirmText: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={triggerLabel} title={triggerLabel} onClick={() => setOpen(true)}>
        {trigger ?? <Icon name={icon} size={17} />}
      </button>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="confirm-modal" role="alertdialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
            <span className="round-icon">
              <Icon name={icon} size={27} />
            </span>
            <h2>{title}</h2>
            <p>{message}</p>
            <form action={action} className="form-actions">
              {Object.entries(fields).map(([k, v]) => (
                <input key={k} type="hidden" name={k} value={v} />
              ))}
              <button type="button" className="button outline" onClick={() => setOpen(false)}>
                Batal
              </button>
              <button className="button" type="submit">
                {confirmText}
                <Icon name={icon} size={16} />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
