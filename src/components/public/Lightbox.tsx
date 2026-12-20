"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { optimizeImage } from "@/lib/utils";

type Photo = { id?: string; title: string; image: string; alt: string; category?: string };

/**
 * Penampil foto layar penuh. Bila diberi beberapa foto: tombol sebelumnya/berikutnya,
 * panah kiri/kanan di keyboard, dan geser kiri/kanan di layar sentuh.
 */
function LightboxModal({
  photos,
  index,
  onIndex,
  onClose,
}: {
  photos: Photo[];
  index: number;
  onIndex?: (i: number) => void;
  onClose: () => void;
}) {
  const photo = photos[index];
  const many = photos.length > 1 && Boolean(onIndex);
  const touchX = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const go = (step: number) => {
    if (!many || !onIndex) return;
    onIndex((index + step + photos.length) % photos.length);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Kunci gulir halaman di belakang dan pindahkan fokus ke tombol tutup.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      opener?.focus?.();
    };
  }, []);

  // Muat lebih dulu foto berikut & sebelumnya agar perpindahan terasa instan.
  useEffect(() => {
    if (!many) return;
    for (const step of [1, -1]) {
      const p = photos[(index + step + photos.length) % photos.length];
      const img = new Image();
      img.src = optimizeImage(p.image, 1600);
    }
  }, [index, many, photos]);

  if (!photo) return null;
  return (
    <div
      className="modal-backdrop lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={photo.title}
      onClick={onClose}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      <button ref={closeRef} className="lightbox-close icon-button" aria-label="Tutup foto" onClick={onClose}>
        <Icon name="close" size={25} />
      </button>
      {many && (
        <>
          <button
            className="lightbox-nav prev icon-button"
            aria-label="Foto sebelumnya"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
          >
            <Icon name="arrow" size={24} />
          </button>
          <button
            className="lightbox-nav next icon-button"
            aria-label="Foto berikutnya"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
          >
            <Icon name="arrow" size={24} />
          </button>
        </>
      )}
      <figure onClick={(e) => e.stopPropagation()} key={photo.image}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={optimizeImage(photo.image, 1600)} alt={photo.alt} />
        <figcaption>
          <div>
            <h3>{photo.title}</h3>
            {photo.category && <span>{photo.category}</span>}
          </div>
          {many && (
            <small className="lightbox-counter" aria-live="polite">
              {index + 1} / {photos.length}
            </small>
          )}
        </figcaption>
      </figure>
    </div>
  );
}

/** Foto sampul pada halaman detail; klik untuk memperbesar. */
export function PhotoViewer({ photo }: { photo: Photo }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="detail-cover" onClick={() => setOpen(true)} aria-label="Perbesar foto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={optimizeImage(photo.image, 1200)} alt={photo.alt} />
        <span>
          <Icon name="image" size={17} />
          Lihat foto
        </span>
      </button>
      {open && <LightboxModal photos={[photo]} index={0} onClose={() => setOpen(false)} />}
    </>
  );
}

export function GalleryGrid({ photos }: { photos: (Photo & { id: string; category: string })[] }) {
  const [filter, setFilter] = useState("Semua");
  const [active, setActive] = useState<number | null>(null);
  const counts = new Map<string, number>();
  for (const p of photos) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  const categories = ["Semua", ...counts.keys()];
  const shown = photos.filter((p) => filter === "Semua" || p.category === filter);
  return (
    <>
      <div className="filter-chips gallery-filters" aria-label="Filter kategori foto">
        {categories.map((c) => (
          <button key={c} aria-pressed={filter === c} className={filter === c ? "selected" : ""} onClick={() => setFilter(c)}>
            {c}
            <span className="chip-count">{c === "Semua" ? photos.length : counts.get(c)}</span>
          </button>
        ))}
      </div>
      <div className="gallery-grid" key={filter}>
        {shown.map((p, i) => (
          <button key={p.id} onClick={() => setActive(i)} aria-label={`Perbesar foto: ${p.title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={optimizeImage(p.image, 700)} alt={p.alt} loading="lazy" decoding="async" />
            <span>
              <small>{p.category}</small>
              <strong>{p.title}</strong>
              <Icon name="plus" />
            </span>
          </button>
        ))}
      </div>
      {active !== null && shown[active] && (
        <LightboxModal photos={shown} index={active} onIndex={setActive} onClose={() => setActive(null)} />
      )}
    </>
  );
}
