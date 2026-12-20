"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { submitFeedback } from "@/actions/feedback";
import { FEEDBACK_EVENT, FEEDBACK_MAX, FEEDBACK_MIN, FEEDBACK_PAGES, FEEDBACK_TOPICS, type FeedbackState } from "@/lib/feedback";
import { whatsappHref } from "@/lib/utils";

/**
 * Formulir saran & masukan. Pesan disimpan di database dan langsung tampil di daftar "Suara Warga";
 * pengelola desa dapat membalas atau menyembunyikannya dari admin.
 */
export default function FeedbackComposer({ whatsapp, villageName }: { whatsapp?: string | null; villageName: string }) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(submitFeedback, {});
  const [topic, setTopic] = useState<string>(FEEDBACK_TOPICS[0].value);
  const [message, setMessage] = useState("");
  const [touched, setTouched] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const handled = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const length = message.trim().length;
  const tooShort = length < FEEDBACK_MIN;
  const fe = state.fieldErrors ?? {};
  const active = FEEDBACK_TOPICS.find((t) => t.value === topic) ?? FEEDBACK_TOPICS[0];

  useEffect(() => {
    if (state.ok && state.item && state.item.id !== handled.current) {
      handled.current = state.item.id;
      setShowDone(true);
      window.dispatchEvent(new CustomEvent(FEEDBACK_EVENT, { detail: state.item }));
      setMessage("");
      setTouched(false);
      formRef.current?.reset();
      requestAnimationFrame(() => doneRef.current?.focus());
    }
  }, [state]);

  if (showDone && state.ok && state.item) {
    const item = state.item;
    const forward = `Halo Pemerintah Desa ${villageName},\n\nTopik: ${item.topic}\nHalaman: ${item.page}${item.name ? `\nNama: ${item.name}` : ""}\n\n${item.message}`;
    return (
      <div className="feedback-done" ref={doneRef} tabIndex={-1} role="status">
        <span className="feedback-done-icon">
          <Icon name="check" size={30} />
        </span>
        <h3>Terima kasih, masukan Anda terkirim!</h3>
        <p>Masukan Anda sudah tampil di bagian <b>Suara Warga</b>. Pengelola desa akan meninjau dan dapat membalasnya di sana.</p>
        <div className="feedback-done-actions">
          <a
            className="button"
            href={`#masukan-${item.id}`}
            onClick={(e) => {
              const el = document.getElementById(`masukan-${item.id}`);
              if (el) {
                e.preventDefault();
                el.scrollIntoView({ behavior: "smooth", block: "center" });
                el.classList.remove("is-flash");
                void el.offsetWidth;
                el.classList.add("is-flash");
              }
            }}
          >
            Lihat masukan saya
            <Icon name="arrow" size={17} />
          </a>
          <button type="button" className="button outline" onClick={() => setShowDone(false)}>
            Kirim masukan lain
          </button>
        </div>
        {whatsapp && (
          <a className="feedback-forward" href={`${whatsappHref(whatsapp)}?text=${encodeURIComponent(forward)}`} target="_blank" rel="noopener noreferrer">
            Perlu jawaban cepat? Teruskan juga lewat WhatsApp desa
            <Icon name="diagonal" size={14} />
          </a>
        )}
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      className="feedback-composer"
      action={action}
      noValidate
      onSubmit={(e) => {
        setTouched(true);
        if (tooShort) e.preventDefault();
      }}
    >
      <fieldset>
        <legend>
          <b>1</b> Apa yang ingin Anda sampaikan?
        </legend>
        <div className="feedback-topics" role="radiogroup" aria-label="Jenis masukan">
          {FEEDBACK_TOPICS.map((t) => (
            <label key={t.value} className={topic === t.value ? "is-active" : ""}>
              <input type="radio" name="topic" value={t.value} checked={topic === t.value} onChange={() => setTopic(t.value)} />
              <Icon name={t.icon} size={19} />
              <span>
                <strong>{t.value}</strong>
                <small>{t.hint}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>
          <b>2</b> Tentang Anda
        </legend>
        <div className="feedback-row">
          <label>
            <span>
              Nama <em>(boleh dikosongkan)</em>
            </span>
            <input name="name" maxLength={60} autoComplete="name" placeholder="Nama Anda" aria-invalid={Boolean(fe.name)} />
            {fe.name && <small className="field-error">{fe.name}</small>}
          </label>
          <label>
            Halaman terkait
            <select name="page" defaultValue="Umum">
              {FEEDBACK_PAGES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>
          <b>3</b> Pesan Anda
        </legend>
        <label className="sr-only" htmlFor="feedback-message">
          Pesan
        </label>
        <textarea
          id="feedback-message"
          name="message"
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, FEEDBACK_MAX))}
          onBlur={() => setTouched(true)}
          rows={5}
          maxLength={FEEDBACK_MAX}
          placeholder={
            topic === "Koreksi informasi"
              ? "Contoh: Jam buka Goa Ranggawulung di halaman Wisata seharusnya ..."
              : topic === "Apresiasi"
                ? "Tuliskan kesan atau ucapan terima kasih Anda..."
                : "Tuliskan pesan Anda dengan jelas..."
          }
          aria-invalid={(touched && tooShort) || Boolean(fe.message)}
          aria-describedby="feedback-hint"
        />
        <div className="feedback-meter" aria-hidden="true">
          <i style={{ width: `${Math.min(100, (message.length / FEEDBACK_MAX) * 100)}%` }} className={message.length > FEEDBACK_MAX * 0.9 ? "is-near" : ""} />
        </div>
        <p id="feedback-hint" className={`feedback-hint ${(touched && tooShort) || fe.message ? "is-error" : ""}`}>
          {fe.message ?? (touched && tooShort ? `Pesan minimal ${FEEDBACK_MIN} karakter (kurang ${FEEDBACK_MIN - length}).` : active.hint)}
          <span>
            {message.length}/{FEEDBACK_MAX}
          </span>
        </p>
      </fieldset>

      {/* Jebakan bot: disembunyikan dari pengunjung dan pembaca layar. */}
      <div className="hp-field" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <p className="feedback-privacy">
        <Icon name="shield" size={16} />
        Masukan tampil publik di halaman ini. Jangan cantumkan nomor HP, NIK, alamat rumah, atau data pribadi lainnya.
      </p>

      {state.error && !pending && (
        <p className="form-alert" role="alert">
          <Icon name="alert" size={16} /> {state.error}
        </p>
      )}

      <button type="submit" className="button feedback-submit" disabled={pending}>
        {pending ? (
          <>
            <span className="spinner" aria-hidden="true" /> Mengirim...
          </>
        ) : (
          <>
            Kirim Masukan
            <Icon name="send" size={17} />
          </>
        )}
      </button>
    </form>
  );
}
