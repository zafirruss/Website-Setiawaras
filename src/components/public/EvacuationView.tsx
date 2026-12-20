import Link from "next/link";
import Icon from "@/components/Icon";
import GuideSteps from "@/components/public/GuideSteps";
import { CopyButton } from "@/components/public/Interactive";
import { EmptyState, SafetyNote, Paragraphs } from "@/components/public/ui";
import type { EmergencyContact } from "@/lib/queries";
import { formatDate, optimizeImage, paragraphs, telHref } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */

function hazardIcon(hazard: string): string {
  const h = hazard.toLowerCase();
  if (h.includes("gempa")) return "home";
  if (h.includes("banjir") || h.includes("tsunami")) return "wave";
  if (h.includes("longsor")) return "mountain";
  return "shield";
}

function parseContacts(value: unknown): EmergencyContact[] {
  return Array.isArray(value)
    ? value.filter((c): c is EmergencyContact => Boolean(c) && typeof c === "object" && "name" in c && "phone" in c)
    : [];
}

export default function EvacuationView({
  guides,
  selected,
  preview = false,
}: {
  guides: any[];
  selected: any | null;
  preview?: boolean;
}) {
  const guide = selected ?? guides[0] ?? null;

  if (!guide) {
    return (
      <section className="container section">
        <SafetyNote kind="evacuation" />
        <EmptyState
          title="Panduan evakuasi sedang disiapkan"
          text="Panduan baru ditampilkan setelah jalur, titik kumpul, dan kontak daruratnya diverifikasi perangkat desa dan BPBD. Untuk keadaan darurat, hubungi petugas setempat."
        />
      </section>
    );
  }

  const contacts = parseContacts(guide.emergencyContacts);
  const verified = guide.verifiedBy ? `${guide.verifiedBy}${guide.verifiedAt ? `, ${formatDate(guide.verifiedAt)}` : ""}` : null;
  const base = preview ? null : `/evakuasi/${guide.slug}`;

  return (
    <section className="container section">
      <div className="evac-intro">
        <Icon name="shield" size={28} />
        <p>
          <strong>Kesiapsiagaan, bukan peringatan real-time.</strong>
          <br />
          Panduan ini tidak menggantikan arahan resmi BPBD dan petugas setempat. Jenis bencana, jalur, dan titik kumpul
          ditetapkan bersama perangkat desa serta BPBD/pihak kebencanaan. Ikuti selalu instruksi petugas saat bencana terjadi.
        </p>
      </div>
      <div className="evac-layout">
        <aside className="hazard-menu">
          <h3>Jenis Bencana</h3>
          {guides.map((g) => (
            <Link key={g.id} href={`/evakuasi/${g.slug}`} className={g.id === guide.id ? "selected" : ""} aria-current={g.id === guide.id ? "page" : undefined}>
              <Icon name={hazardIcon(g.hazardType)} />
              {g.hazardType}
              <Icon name="arrow" size={16} />
            </Link>
          ))}
          <div className="sidebar-note">
            <Icon name="info" />
            <p>{verified ? <>Diverifikasi: {verified}.</> : <>Belum diverifikasi.</>}</p>
          </div>
        </aside>
        <div>
          <h2>{guide.title}</h2>
          <p className="muted">
            {guide.summary}
            {verified ? ` · Diverifikasi ${verified}` : ""}
          </p>
          <GuideSteps storageKey={preview ? undefined : guide.slug} steps={{ before: guide.beforeSteps, during: guide.duringSteps, after: guide.afterSteps }} />

          <h3 className="evac-subtitle">Jalur evakuasi</h3>
          <div className="evac-route">
            {guide.routeImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={optimizeImage(guide.routeImage, 1200)} alt={guide.routeImageAlt || `Peta jalur evakuasi ${guide.hazardType}`} loading="lazy" decoding="async" />
            )}
            {guide.routeDescription ? (
              <Paragraphs items={paragraphs(guide.routeDescription)} />
            ) : (
              !guide.routeImage && <p className="muted">Deskripsi jalur evakuasi belum tersedia. Ikuti arahan petugas setempat.</p>
            )}
          </div>

          <h3 className="evac-subtitle">Titik kumpul</h3>
          {guide.assemblyPoints.length ? (
            <ul className="assembly-list">
              {guide.assemblyPoints.map((p: any) => (
                <li key={p.id}>
                  <span className="round-icon">
                    <Icon name="pin" size={20} />
                  </span>
                  <div>
                    <strong>{p.name}</strong>
                    {p.description && <p>{p.description}</p>}
                    {p.address && (
                      <small>
                        {p.address} <CopyButton text={p.address} label="Salin" />
                      </small>
                    )}
                    {p.capacityNote && <small>Kapasitas: {p.capacityNote}</small>}
                    {p.verifiedAt && <small>Terakhir diverifikasi: {formatDate(p.verifiedAt)}</small>}
                  </div>
                  {p.mapsUrl && (
                    <a className="text-link" href={p.mapsUrl} target="_blank" rel="noopener noreferrer">
                      Buka Maps
                      <Icon name="diagonal" size={15} />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Titik kumpul belum tersedia.</p>
          )}

          <div className="evac-actions">
            {base && (
              <Link className="button" href={`${base}/cetak`} target="_blank">
                <Icon name="download" size={18} />
                Cetak / Simpan Lembar Siaga
              </Link>
            )}
            {guide.downloadMedia && (
              <a className="button outline" href={guide.downloadMedia.url} target="_blank" rel="noopener noreferrer" download>
                <Icon name="download" size={18} />
                Unduh Berkas Resmi
              </a>
            )}
          </div>
          <p className="download-note">Lembar cetak bisa disimpan sebagai PDF dari menu cetak peramban, lalu dibagikan atau ditempel di balai desa.</p>
        </div>
      </div>

      <div className="emergency-panel">
        <div className="emergency-head">
          <span className="round-icon">
            <Icon name="phone" size={24} />
          </span>
          <div>
            <h3>Kontak Darurat Resmi</h3>
            <p>Gratis dan aktif 24 jam. Ketuk nomor untuk langsung menelepon.</p>
          </div>
          <Link href="/kontak" className="text-link">
            Informasi kontak desa
            <Icon name="arrow" size={17} />
          </Link>
        </div>
        {contacts.length ? (
          <ul className="emergency-grid">
            {contacts.map((c, i) => (
              <li key={i} className={i === 0 ? "is-primary" : undefined}>
                <div className="emergency-info">
                  <strong>{c.name}</strong>
                  {c.note && <small>{c.note}</small>}
                </div>
                <div className="emergency-actions">
                  <a className="emergency-call" href={telHref(c.phone)} aria-label={`Telepon ${c.name}: ${c.phone}`}>
                    <Icon name="phone" size={15} />
                    {c.phone}
                  </a>
                  <CopyButton text={c.phone} label="Salin" />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="emergency-empty">Kontak darurat resmi menunggu konfirmasi perangkat desa dan BPBD.</p>
        )}
      </div>
    </section>
  );
}
