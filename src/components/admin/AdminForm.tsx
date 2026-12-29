"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import type { Role, Status } from "@prisma/client";
import Icon from "@/components/Icon";
import { ImageField, MediaField } from "@/components/admin/UploadFields";
import Repeater from "@/components/admin/Repeater";
import type { FieldDef, FieldOption } from "@/lib/modules";
import type { ActionState } from "@/lib/types";
import { can } from "@/lib/permissions";

/* eslint-disable @typescript-eslint/no-explicit-any */

type Props = {
  fields: FieldDef[];
  initial: Record<string, any>;
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  hidden: Record<string, string>;
  role: Role;
  options: { categories: FieldOption[]; healthIssues: FieldOption[]; dusuns?: FieldOption[] };
  media: Record<string, { url: string; name: string }>;
  status: Status;
  cancelHref: string;
  intro?: string;
  safety?: string;
  submitLabel?: string;
};

const STATUS_LABEL: Record<Status, string> = { DRAFT: "Draft (belum tampil di website)", PUBLISHED: "Diterbitkan (tampil di website)", ARCHIVED: "Diarsipkan (disembunyikan)" };

export default function AdminForm({ fields, initial, action, hidden, role, options, media, status, cancelHref, intro, safety, submitLabel }: Props) {
  const [state, dispatch, pending] = useActionState(action, {} as ActionState);
  const errors = state.fieldErrors ?? {};
  const publisher = can(role, "content.publish");
  const today = new Date().toISOString().slice(0, 10);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  }

  function optionsFor(f: FieldDef): FieldOption[] {
    if (f.options) return f.options;
    if (f.optionsKey) return options[f.optionsKey] ?? [];
    return [];
  }

  function renderField(f: FieldDef) {
    const value = initial[f.name];
    const err = errors[f.name];
    const help = f.help ? <small className="field-help">{f.help}</small> : null;
    const error = err ? <small className="field-error">{err}</small> : null;
    const star = f.required ? " *" : "";

    switch (f.type) {
      case "text":
      case "tel":
      case "url":
      case "maps":
        return (
          <label key={f.name}>
            {f.label}
            {star}
            <input
              name={f.name}
              type={f.type === "tel" ? "tel" : "text"}
              inputMode={f.type === "url" || f.type === "maps" ? "url" : undefined}
              defaultValue={value ?? ""}
              maxLength={f.max ?? 500}
              placeholder={f.placeholder}
              list={f.suggestions ? `list-${f.name}` : undefined}
              required={f.required}
              autoComplete="off"
            />
            {f.suggestions && (
              <datalist id={`list-${f.name}`}>
                {f.suggestions.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            )}
            {help}
            {error}
          </label>
        );
      case "textarea":
        return (
          <label key={f.name}>
            {f.label}
            {star}
            <textarea name={f.name} rows={f.rows ?? 4} defaultValue={value ?? ""} maxLength={f.max} required={f.required} />
            {help}
            {error}
          </label>
        );
      case "lines":
        return (
          <label key={f.name}>
            {f.label}
            <textarea name={f.name} rows={f.rows ?? 5} defaultValue={value ?? ""} placeholder="Satu langkah per baris" />
            {help}
            {error}
          </label>
        );
      case "date":
        return (
          <label key={f.name}>
            {f.label}
            {star}
            <input type="date" name={f.name} defaultValue={value ?? ""} max={f.noFuture ? today : undefined} />
            {help}
            {error}
          </label>
        );
      case "number":
        return (
          <label key={f.name}>
            {f.label}
            {star}
            <input type="number" step="any" name={f.name} defaultValue={value ?? ""} min={f.min} max={f.max} placeholder={f.placeholder} />
            {help}
            {error}
          </label>
        );
      case "select": {
        const opts = optionsFor(f);
        return (
          <label key={f.name}>
            {f.label}
            {star}
            <select name={f.name} defaultValue={value ?? ""} required={f.required}>
              {!f.required && <option value="">{f.emptyLabel ?? "— Tanpa pilihan —"}</option>}
              {f.required && <option value="">Pilih…</option>}
              {opts.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {help}
            {error}
          </label>
        );
      }
      case "checkbox":
        return (
          <div key={f.name}>
            <label className="checkbox-label">
              <input type="checkbox" name={f.name} defaultChecked={Boolean(value)} />
              <span>{f.label}</span>
            </label>
            {help}
            {error}
          </div>
        );
      case "multiselect": {
        const opts = optionsFor(f);
        const selected: string[] = Array.isArray(value) ? value : [];
        return (
          <fieldset key={f.name} className="check-group">
            <legend>{f.label}</legend>
            {opts.length === 0 && <small className="field-help">Belum ada pilihan. Tambahkan terlebih dahulu di menu Keluhan Umum.</small>}
            {opts.map((o) => (
              <label className="checkbox-label" key={o.value}>
                <input type="checkbox" name={f.name} value={o.value} defaultChecked={selected.includes(o.value)} />
                <span>{o.label}</span>
              </label>
            ))}
            {help}
            {error}
          </fieldset>
        );
      }
      case "image":
        return <ImageField key={f.name} name={f.name} defaultValue={value ?? ""} label={f.label} help={f.help} error={err} />;
      case "media": {
        const id: string = value ?? "";
        return (
          <MediaField
            key={f.name}
            name={f.name}
            defaultId={id}
            defaultUrl={media[id]?.url ?? ""}
            defaultName={media[id]?.name ?? ""}
            accept={f.accept ?? "image"}
            label={f.label + (f.required ? " *" : "")}
            help={f.help}
            error={err}
          />
        );
      }
      case "repeater":
        return <Repeater key={f.name} field={f} defaultValue={Array.isArray(value) ? value : []} error={err} />;
    }
  }

  // Susun field: field "half" yang berurutan ditampilkan berpasangan.
  const rows: React.ReactNode[] = [];
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    const next = fields[i + 1];
    if (f.half && next?.half) {
      rows.push(
        <div className="form-row" key={`${f.name}-${next.name}`}>
          {renderField(f)}
          {renderField(next)}
        </div>,
      );
      i++;
    } else {
      rows.push(renderField(f));
    }
  }

  return (
    <form className="admin-panel admin-profile-form" onSubmit={onSubmit} noValidate={false}>
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {intro && <p className="muted">{intro}</p>}
      {safety && (
        <div className="demo-note safety-note">
          <Icon name="shield" size={19} />
          <p>{safety}</p>
        </div>
      )}
      {rows}
      <label>
        Status penerbitan
        <select name="status" defaultValue={status} disabled={!publisher}>
          {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        {!publisher && <small className="field-help">Sebagai Perangkat Desa, Anda menyimpan draft. Operator Desa atau Kepala Desa yang menerbitkan setelah konten diperiksa.</small>}
      </label>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      <div className="form-actions">
        <Link href={cancelHref} className="button outline">
          Batal
        </Link>
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : submitLabel ?? "Simpan"}
          <Icon name="check" size={17} />
        </button>
      </div>
    </form>
  );
}
