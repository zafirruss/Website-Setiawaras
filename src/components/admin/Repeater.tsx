"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import type { FieldDef } from "@/lib/modules";

type Item = Record<string, string>;

/** Daftar item berulang (titik kumpul, kontak darurat). Disimpan sebagai JSON pada input tersembunyi. */
export default function Repeater({ field, defaultValue, error }: { field: FieldDef; defaultValue: Item[]; error?: string }) {
  const subfields = field.fields ?? [];
  const blank = (): Item => Object.fromEntries(subfields.map((s) => [s.name, ""]));
  const [items, setItems] = useState<Item[]>(defaultValue.length ? defaultValue : []);
  const max = field.maxItems ?? 20;

  const update = (index: number, name: string, value: string) =>
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [name]: value } : it)));

  return (
    <div className="field-block repeater">
      <span className="field-label">{field.label}</span>
      <input type="hidden" name={field.name} value={JSON.stringify(items)} />
      {items.map((item, index) => (
        <fieldset className="repeater-item" key={index}>
          <legend>
            {field.itemLabel ?? "Item"} #{index + 1}
          </legend>
          <div className="repeater-grid">
            {subfields.map((s) => (
              <label key={s.name}>
                {s.label}
                {s.required ? " *" : ""}
                <input
                  type={s.type === "date" ? "date" : s.type === "number" ? "number" : s.type === "tel" ? "tel" : "text"}
                  step={s.type === "number" ? "any" : undefined}
                  max={s.type === "date" && s.noFuture ? new Date().toISOString().slice(0, 10) : undefined}
                  value={item[s.name] ?? ""}
                  maxLength={s.type === "text" || s.type === "maps" ? s.max ?? 300 : undefined}
                  onChange={(e) => update(index, s.name, e.target.value)}
                />
              </label>
            ))}
          </div>
          <button type="button" className="text-link" onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}>
            <Icon name="trash" size={15} /> Hapus {field.itemLabel?.toLowerCase() ?? "item"} ini
          </button>
        </fieldset>
      ))}
      {items.length < max && (
        <button type="button" className="button outline" onClick={() => setItems((prev) => [...prev, blank()])}>
          <Icon name="plus" size={16} /> Tambah {field.itemLabel?.toLowerCase() ?? "item"}
        </button>
      )}
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}
