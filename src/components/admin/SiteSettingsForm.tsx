"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { ImageField } from "@/components/admin/UploadFields";
import type { SettingField, SettingGroup } from "@/lib/site-settings";
import type { ActionState } from "@/lib/types";

type Props = {
  groups: SettingGroup[];
  values: Record<string, string>;
  /** Foto yang tampil bila isian foto kosong. */
  fallbacks: Record<string, string>;
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
};

function TextSetting({ f, initial, error }: { f: SettingField; initial: string; error?: string }) {
  const [value, setValue] = useState(initial);
  const changed = value.trim() !== f.def;
  const common = { name: f.name, value, maxLength: f.max, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValue(e.target.value) };
  return (
    <label>
      <span className="setting-label">
        {f.label}
        {changed && f.def && (
          <button type="button" className="setting-reset" onClick={() => setValue(f.def)} title={`Tulisan asli: ${f.def}`}>
            ↺ Kembalikan ke tulisan asli
          </button>
        )}
      </span>
      {f.type === "textarea" ? (
        <textarea {...common} rows={Math.max(f.rows ?? 2, value.split("\n").length)} placeholder={f.def} />
      ) : (
        <input {...common} type="text" placeholder={f.def} autoComplete="off" />
      )}
      {f.help && <small className="field-help">{f.help}</small>}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export default function SiteSettingsForm({ groups, values, fallbacks, action }: Props) {
  const [state, dispatch, pending] = useActionState(action, {} as ActionState);
  const errors = state.fieldErrors ?? {};
  const [dirty, setDirty] = useState(false);

  // Peringatkan bila halaman ditutup sebelum perubahan disimpan.
  useEffect(() => {
    if (!dirty || pending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, pending]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  }

  function renderField(f: SettingField) {
    if (f.type === "image") {
      return <ImageField key={f.name} name={f.name} defaultValue={values[f.name] ?? ""} fallbackUrl={fallbacks[f.name]} label={f.label} help={f.help} error={errors[f.name]} />;
    }
    return <TextSetting key={f.name} f={f} initial={values[f.name] ?? f.def} error={errors[f.name]} />;
  }

  return (
    <form className="settings-form" noValidate onSubmit={onSubmit} onInput={() => setDirty(true)} onClick={(e) => (e.target as HTMLElement).closest(".setting-reset, .image-preview button") && setDirty(true)}>
      {groups.map((g, gi) => {
        const hasError = g.fields.some((f) => errors[f.name]);
        const rows: React.ReactNode[] = [];
        for (let i = 0; i < g.fields.length; i++) {
          const f = g.fields[i];
          const next = g.fields[i + 1];
          if (f.half && next?.half) {
            rows.push(
              <div className="form-row" key={`${f.name}-row`}>
                {renderField(f)}
                {renderField(next)}
              </div>,
            );
            i++;
          } else rows.push(renderField(f));
        }
        return (
          <details key={g.key} className={`admin-panel settings-group ${hasError ? "has-error" : ""}`} open={gi === 0 || hasError}>
            <summary>
              <span>
                <strong>{g.title}</strong>
                <small>{g.desc}</small>
              </span>
              <Icon name="chevron" size={16} />
            </summary>
            <div className="settings-group-body">{rows}</div>
          </details>
        );
      })}

      <div className={`settings-savebar ${dirty ? "is-dirty" : ""}`}>
        {state.error ? (
          <p className="form-error" role="alert">
            {state.error}
          </p>
        ) : dirty ? (
          <strong className="savebar-dirty">Ada perubahan yang belum disimpan. Tekan “Simpan Tampilan” →</strong>
        ) : (
          <small className="field-help">Perubahan langsung tampil di website setelah disimpan.</small>
        )}
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan Tampilan"}
          <Icon name="check" size={17} />
        </button>
      </div>
    </form>
  );
}
