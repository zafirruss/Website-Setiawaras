"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import type { ActionState } from "@/lib/types";

type Item = {
  key: string;
  label: string;
  description: string | null;
  unit: string;
  kind: "FLOW" | "STOCK";
  required: boolean;
  minValue: number;
  maxValue: number;
};

type Props = {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  reportId?: string;
  week?: { year: number; week: number };
  weekOptions?: { key: string; label: string; late: boolean }[];
  selectedWeekKey?: string;
  weekTitle: string;
  groups: { key: string; label: string; items: Item[] }[];
  initial: Record<string, number | null>;
  previous: Record<string, number> | null;
  previousLabel?: string;
  notes: string;
  revisionNote?: string | null;
};

export default function ReportForm(props: Props) {
  const { action, reportId, week, weekOptions, selectedWeekKey, weekTitle, groups, initial, previous, previousLabel, notes, revisionNote } = props;
  const [state, dispatch, pending] = useActionState(action, {} as ActionState);
  const [confirm, setConfirm] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const intentRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const errors = state.fieldErrors ?? {};

  function send(intent: "draft" | "submit") {
    if (!formRef.current || !intentRef.current) return;
    intentRef.current.value = intent;
    const fd = new FormData(formRef.current);
    setConfirm(false);
    startTransition(() => dispatch(fd));
  }

  const total = groups.reduce((s, g) => s + g.items.length, 0);

  return (
    <form
      ref={formRef}
      className="report-form"
      onSubmit={(e) => {
        e.preventDefault();
        send("draft");
      }}
    >
      <input ref={intentRef} type="hidden" name="intent" defaultValue="draft" />
      {reportId && <input type="hidden" name="reportId" value={reportId} />}
      {week && (
        <>
          <input type="hidden" name="year" value={week.year} />
          <input type="hidden" name="week" value={week.week} />
        </>
      )}

      <div className="admin-panel report-form-head">
        <div>
          <span className="small-tag">MINGGU LAPORAN</span>
          {weekOptions && weekOptions.length > 0 ? (
            <select
              aria-label="Pilih minggu laporan"
              value={selectedWeekKey}
              onChange={(e) => router.push(`/admin/laporan/baru?minggu=${encodeURIComponent(e.target.value)}`)}
            >
              {weekOptions.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                  {o.late ? " · terlambat" : ""}
                </option>
              ))}
            </select>
          ) : (
            <h2>{weekTitle}</h2>
          )}
          {previousLabel && <small className="field-help">Pembanding “minggu lalu”: {previousLabel}</small>}
        </div>
        <div className="demo-note privacy-note">
          <Icon name="shield" size={18} />
          <p>
            <strong>Isi hanya angka total.</strong> Jangan menulis nama atau identitas warga di kolom catatan.
          </p>
        </div>
      </div>

      {revisionNote && (
        <div className="admin-demo-banner revision-banner">
          <Icon name="alert" size={19} />
          <p>
            <strong>Perlu revisi:</strong> {revisionNote}
          </p>
        </div>
      )}

      {groups.map((g) => (
        <fieldset className="admin-panel report-group" key={g.key}>
          <legend>{g.label}</legend>
          <div className="report-grid">
            {g.items.map((ind) => {
              const name = `v_${ind.key}`;
              const prev = previous?.[ind.key];
              const err = errors[name];
              return (
                <label key={ind.key} className={err ? "has-error" : ""}>
                  <span className="report-label">
                    {ind.label}
                    {ind.required ? " *" : ""}
                  </span>
                  <span className="report-input">
                    <input
                      name={name}
                      type="number"
                      inputMode="numeric"
                      min={ind.minValue}
                      max={ind.maxValue}
                      step={1}
                      defaultValue={initial[ind.key] ?? ""}
                      aria-invalid={Boolean(err)}
                      aria-describedby={`${name}-hint`}
                    />
                    <em>{ind.unit}</em>
                  </span>
                  <small id={`${name}-hint`} className="field-help">
                    {prev != null ? `minggu lalu: ${prev}` : "minggu lalu: –"}
                    {" · "}
                    {ind.kind === "FLOW" ? "jumlah selama minggu ini" : "kondisi per akhir minggu"}
                    {ind.description ? ` · ${ind.description}` : ""}
                  </small>
                  {err && <small className="field-error">{err}</small>}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="admin-panel">
        <label>
          Catatan kendala / usulan (internal, tidak tampil di website)
          <textarea name="notes" rows={4} maxLength={1500} defaultValue={notes} placeholder="mis. posyandu di RW 02 tertunda karena hujan" />
        </label>
        {errors.notes && <small className="field-error">{errors.notes}</small>}
        {state.error && (
          <p className="form-error" role="alert">
            {state.error}
          </p>
        )}
        <div className="form-actions">
          <button className="button outline" type="submit" disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan Draft"}
          </button>
          <button className="button" type="button" disabled={pending} onClick={() => setConfirm(true)}>
            Kirim ke Kepala Desa
            <Icon name="send" size={16} />
          </button>
        </div>
        <small className="field-help">
          {total} isian. Angka 0 itu sah; kolom wajib (*) tidak boleh kosong saat dikirim. Setelah dikirim, laporan tidak dapat
          diubah kecuali dikembalikan untuk revisi.
        </small>
      </div>

      {confirm && (
        <div className="modal-backdrop" onClick={() => setConfirm(false)}>
          <div className="confirm-modal" role="alertdialog" aria-modal="true" aria-label="Kirim laporan" onClick={(e) => e.stopPropagation()}>
            <span className="round-icon">
              <Icon name="send" size={27} />
            </span>
            <h2>Kirim laporan?</h2>
            <p>
              Laporan {weekTitle} akan dikirim ke Kepala Desa untuk diperiksa. Setelah dikirim, Anda tidak dapat mengubahnya kecuali
              dikembalikan untuk revisi.
            </p>
            <div className="form-actions">
              <button type="button" className="button outline" onClick={() => setConfirm(false)}>
                Periksa lagi
              </button>
              <button type="button" className="button" onClick={() => send("submit")}>
                Ya, Kirim
                <Icon name="send" size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
