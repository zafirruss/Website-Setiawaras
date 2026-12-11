"use client";

import { startTransition, useActionState, useState } from "react";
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

type RoleOption = { value: string; label: string; description: string };
type DusunOption = { value: string; label: string };

/** Password sementara acak (huruf + angka), dibuat di browser dan tidak pernah dicatat di log. */
function temporaryPassword(): string {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const all = letters + digits;
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b, i) => (i === 0 ? letters : i === 1 ? digits : all)[b % (i === 0 ? letters.length : i === 1 ? digits.length : all.length)]);
  return chars.sort(() => 0.5 - Math.random()).join("");
}

function PasswordWithGenerator({ name, label, idHint }: { name: string; label: string; idHint: string }) {
  const [value, setValue] = useState("");
  const [shown, setShown] = useState(false);
  return (
    <label>
      {label}
      <span className="password-generator">
        <input
          name={name}
          type={shown ? "text" : "password"}
          required
          minLength={10}
          maxLength={72}
          autoComplete="new-password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label={`${label} untuk ${idHint}`}
        />
        <button
          type="button"
          className="button outline"
          onClick={() => {
            setValue(temporaryPassword());
            setShown(true);
          }}
        >
          Buat password sementara
        </button>
      </span>
      <small className="field-help">Catat dan sampaikan langsung ke pengguna. Pengguna wajib menggantinya saat login pertama.</small>
    </label>
  );
}

function AccountFields({
  roles,
  dusuns,
  initial,
}: {
  roles: RoleOption[];
  dusuns: DusunOption[];
  initial?: { name: string; role: string; dusunId: string | null; phone: string | null };
}) {
  const [role, setRole] = useState(initial?.role ?? "PERANGKAT_DESA");
  const description = roles.find((r) => r.value === role)?.description;
  return (
    <>
      <div className="form-row">
        <label>
          Nama lengkap *
          <input name="name" required maxLength={100} autoComplete="off" defaultValue={initial?.name} />
        </label>
        <label>
          Nomor telepon/WhatsApp
          <input name="phone" type="tel" maxLength={20} autoComplete="off" defaultValue={initial?.phone ?? ""} placeholder="08…" />
          <small className="field-help">Dipakai untuk tombol pengingat laporan (wa.me).</small>
        </label>
      </div>
      <div className="form-row">
        <label>
          Peran *
          <select name="role" value={role} onChange={(e) => setRole(e.target.value)}>
            {roles.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          {description && <small className="field-help">{description}</small>}
        </label>
        <label>
          Dusun {role === "KEPALA_DUSUN" ? "*" : ""}
          <select name="dusunId" defaultValue={initial?.dusunId ?? ""} disabled={role !== "KEPALA_DUSUN"} required={role === "KEPALA_DUSUN"}>
            <option value="">{role === "KEPALA_DUSUN" ? "Pilih dusun…" : "Tidak terikat dusun"}</option>
            {dusuns.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
          <small className="field-help">
            {dusuns.length === 0 ? "Belum ada dusun. Tambahkan dulu di menu Dusun." : "Wajib untuk Kepala Dusun; laporan dibatasi ke dusun ini."}
          </small>
        </label>
      </div>
    </>
  );
}

export function CreateUserForm({ action, roles, dusuns }: { action: Action; roles: RoleOption[]; dusuns: DusunOption[] }) {
  const { state, pending, onSubmit } = useAction(action);
  return (
    <form className="admin-panel admin-profile-form" onSubmit={onSubmit}>
      <h2>Buat Akun Baru</h2>
      <label>
        Email *
        <input name="email" type="email" required maxLength={200} autoComplete="off" />
      </label>
      <AccountFields roles={roles} dusuns={dusuns} />
      <PasswordWithGenerator name="password" label="Password sementara *" idHint="akun baru" />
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

export function EditUserForm({
  action,
  roles,
  dusuns,
  user,
}: {
  action: Action;
  roles: RoleOption[];
  dusuns: DusunOption[];
  user: { id: string; name: string; email: string; role: string; dusunId: string | null; phone: string | null };
}) {
  const { state, pending, onSubmit } = useAction(action);
  return (
    <details className="row-details">
      <summary className="text-link">Ubah</summary>
      <form className="admin-profile-form row-details-body" onSubmit={onSubmit}>
        <input type="hidden" name="id" value={user.id} />
        <strong>{user.email}</strong>
        <AccountFields roles={roles} dusuns={dusuns} initial={user} />
        {state.error && (
          <p className="form-error" role="alert">
            {state.error}
          </p>
        )}
        <div className="form-actions">
          <button className="button" type="submit" disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan Perubahan"}
            <Icon name="check" size={16} />
          </button>
        </div>
      </form>
    </details>
  );
}

export function ResetPasswordForm({ action, userId, email }: { action: Action; userId: string; email: string }) {
  const { state, pending, onSubmit } = useAction(action);
  return (
    <details className="row-details">
      <summary className="text-link">Reset password</summary>
      <form className="admin-profile-form row-details-body" onSubmit={onSubmit}>
        <input type="hidden" name="id" value={userId} />
        <PasswordWithGenerator name="password" label="Password sementara baru" idHint={email} />
        {state.error && <small className="field-error">{state.error}</small>}
        <div className="form-actions">
          <button className="button outline" type="submit" disabled={pending}>
            {pending ? "…" : "Atur Ulang Password"}
          </button>
        </div>
      </form>
    </details>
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
