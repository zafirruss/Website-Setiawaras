"use client";

import { startTransition, useActionState } from "react";
import Icon from "@/components/Icon";
import type { ActionState } from "@/lib/types";

export default function LoginForm({
  action,
  next,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  next: string;
}) {
  const [state, dispatch, pending] = useActionState(action, {} as ActionState);
  return (
    <form
      className="login-form"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => dispatch(fd));
      }}
    >
      <input type="hidden" name="next" value={next} />
      <label>
        Email
        <input name="email" type="email" required autoComplete="username" maxLength={200} autoFocus />
      </label>
      <label>
        Password
        <input name="password" type="password" required autoComplete="current-password" maxLength={200} />
      </label>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="button" type="submit" disabled={pending}>
        {pending ? "Memeriksa…" : "Masuk"}
        <Icon name="arrow" size={17} />
      </button>
      <small className="field-help">Setelah 5 kali salah, login dikunci selama 15 menit.</small>
    </form>
  );
}
