"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { optimizeImage } from "@/lib/utils";

type Photo = { id?: string; title: string; image: string; alt: string; category?: string };

function LightboxModal({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop lightbox" role="dialog" aria-modal="true" aria-label={photo.title} onClick={onClose}>
      <button className="lightbox-close icon-button" aria-label="Tutup foto" onClick={onClose}>
        <Icon name="close" size={25} />
      </button>
      <figure onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={optimizeImage(photo.image, 1600)} alt={photo.alt} />
        <figcaption>
          <h3>{photo.title}</h3>
          {photo.category && <span>{photo.category}</span>}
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
      {open && <LightboxModal photo={photo} onClose={() => setOpen(false)} />}
    </>
  );
}

export function GalleryGrid({ photos }: { photos: (Photo & { id: string; category: string })[] }) {
  const [filter, setFilter] = useState("Semua");
  const [active, setActive] = useState<Photo | null>(null);
  const categories = ["Semua", ...Array.from(new Set(photos.map((p) => p.category)))];
  const shown = photos.filter((p) => filter === "Semua" || p.category === filter);
  return (
    <>
      <div className="filter-chips gallery-filters" aria-label="Filter kategori foto">
        {categories.map((c) => (
          <button key={c} className={filter === c ? "selected" : ""} onClick={() => setFilter(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="gallery-grid">
        {shown.map((p) => (
          <button key={p.id} onClick={() => setActive(p)}>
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
      {active && <LightboxModal photo={active} onClose={() => setActive(null)} />}
    </>
  );
}
