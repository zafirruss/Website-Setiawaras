"use client";

import { startTransition, useActionState } from "react";
import Icon from "@/components/Icon";
import type { ActionState } from "@/lib/types";

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

/** Form sederhana untuk server action yang mengembalikan ActionState (pesan galat ditampilkan di bawah). */
export default function ActionForm({
  action,
  children,
  submitLabel,
  submitIcon = "check",
  className = "admin-panel admin-profile-form",
  extraActions,
}: {
  action: Action;
  children: React.ReactNode;
  submitLabel: string;
  submitIcon?: string;
  className?: string;
  extraActions?: React.ReactNode;
}) {
  const [state, dispatch, pending] = useActionState(action, {} as ActionState);
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => dispatch(fd));
      }}
    >
      {children}
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      {state.ok && state.message && <p className="form-success-inline">{state.message}</p>}
      <div className="form-actions">
        {extraActions}
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : submitLabel}
          <Icon name={submitIcon} size={16} />
        </button>
      </div>
    </form>
  );
}
