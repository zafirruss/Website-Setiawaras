"use client";

import { startTransition, useActionState } from "react";
import type { Role } from "@prisma/client";
import Icon from "@/components/Icon";
import type { ActionState } from "@/lib/types";

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

function useAction(action: Action) {
  const [state, dispatch, pending] = useActionState(action, {} as ActionState);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return { state, pending, onSubmit };
}

export function CreateUserForm({ action, canCreateAdmin }: { action: Action; canCreateAdmin: boolean }) {
  const { state, pending, onSubmit } = useAction(action);
  return (
    <form className="admin-panel admin-profile-form" onSubmit={onSubmit}>
      <h2>Tambah Akun Pengelola</h2>
      <div className="form-row">
        <label>
          Nama lengkap *
          <input name="name" required maxLength={100} autoComplete="off" />
        </label>
        <label>
          Email *
          <input name="email" type="email" required maxLength={200} autoComplete="off" />
        </label>
      </div>
      <div className="form-row">
        <label>
          Peran
          <select name="role" defaultValue="EDITOR">
            <option value="EDITOR">Editor (membuat & mengubah draft)</option>
            {canCreateAdmin && <option value="ADMIN">Admin (menerbitkan, mengelola konten & Editor)</option>}
            {canCreateAdmin && <option value="SUPERADMIN">Superadmin (akses penuh)</option>}
          </select>
        </label>
        <label>
          Password awal *
          <input name="password" type="password" required minLength={10} maxLength={72} autoComplete="new-password" />
          <small className="field-help">Minimal 10 karakter, mengandung huruf dan angka. Minta pengguna menggantinya setelah login.</small>
        </label>
      </div>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      <div className="form-actions">
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Buat Akun"}
          <Icon name="plus" size={17} />
        </button>
      </div>
    </form>
  );
}

export function ResetPasswordForm({ action, userId, email }: { action: Action; userId: string; email: string }) {
  const { state, pending, onSubmit } = useAction(action);
  return (
    <form className="inline-form" onSubmit={onSubmit}>
      <input type="hidden" name="id" value={userId} />
      <input name="password" type="password" required minLength={10} maxLength={72} placeholder="Password baru" aria-label={`Password baru untuk ${email}`} autoComplete="new-password" />
      <button className="button outline" type="submit" disabled={pending}>
        {pending ? "…" : "Atur ulang"}
      </button>
      {state.error && <small className="field-error">{state.error}</small>}
    </form>
  );
}

export function ChangePasswordForm({ action }: { action: Action }) {
  const { state, pending, onSubmit } = useAction(action);
  return (
    <form className="admin-profile-form" onSubmit={onSubmit}>
      <label>
        Password saat ini
        <input name="current" type="password" required autoComplete="current-password" />
      </label>
      <div className="form-row">
        <label>
          Password baru
          <input name="next" type="password" required minLength={10} maxLength={72} autoComplete="new-password" />
        </label>
        <label>
          Ulangi password baru
          <input name="confirm" type="password" required minLength={10} maxLength={72} autoComplete="new-password" />
        </label>
      </div>
      <small className="field-help">Minimal 10 karakter dan mengandung huruf serta angka.</small>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      {state.ok && <p className="form-success-inline">{state.message}</p>}
      <div className="form-actions">
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Ganti Password"}
          <Icon name="check" size={17} />
        </button>
      </div>
    </form>
  );
}

export type { Role };
