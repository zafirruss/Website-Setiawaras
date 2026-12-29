import Link from "next/link";
import Icon from "@/components/Icon";
import { CopyButton, ShareButton } from "@/components/public/Interactive";
import { PhotoViewer } from "@/components/public/Lightbox";
import { Card, LinkButton, Paragraphs, SafetyNote, SectionTitle } from "@/components/public/ui";
import { pageInfo, type EntryType } from "@/lib/site";
import type { Entry } from "@/lib/queries";
import { FALLBACK_IMAGE, dusunLabel, formatDate, paragraphs, telHref, whatsappHref } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */

const NA = "Belum tersedia";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function MapsButton({ url }: { url?: string | null }) {
  if (!url) return null;
  return (
    <a className="button" href={url} target="_blank" rel="noopener noreferrer">
      Lihat Lokasi di Maps
      <Icon name="diagonal" size={17} />
    </a>
  );
}

export default function DetailView({
  type,
  data,
  related,
  entry,
  preview = false,
}: {
  type: EntryType;
  data: any;
  entry: Entry;
  related: Entry[];
  preview?: boolean;
}) {
  const isPlant = type === "tanaman-obat";
  const title: string = entry.title;
  const image: string = data.coverImage || FALLBACK_IMAGE;
  const alt: string = data.coverAlt || title;

  const body: React.ReactNode = (() => {
    switch (type) {
      case "wisata":
        return (
          <>
            <Paragraphs items={paragraphs(data.description)} />
            {data.attraction && (
              <>
                <h3>Daya tarik</h3>
                <Paragraphs items={paragraphs(data.attraction)} />
              </>
            )}
            {data.facilities && (
              <>
                <h3>Fasilitas</h3>
                <Paragraphs items={paragraphs(data.facilities)} />
              </>
            )}
          </>
        );
      case "umkm":
        return (
          <>
            <Paragraphs items={paragraphs(data.description)} />
            {data.products && (
              <>
                <h3>Produk & layanan</h3>
                <Paragraphs items={paragraphs(data.products)} />
              </>
            )}
          </>
        );
      case "budaya":
        return (
          <>
            <Paragraphs items={paragraphs(data.body)} />
            {data.eventTime && (
              <p>
                <strong>Waktu pelaksanaan:</strong> {data.eventTime}
              </p>
            )}
            {data.preservationNote && (
              <p>
                <strong>Catatan pelestarian:</strong> {data.preservationNote}
              </p>
            )}
            <h3>Sumber & verifikasi</h3>
            <p>
              <strong>Sumber / narasumber:</strong> {data.sourceNote || "belum tersedia"}
              <br />
              <strong>Diverifikasi oleh:</strong>{" "}
              {data.verifiedBy ? `${data.verifiedBy}${data.verifiedAt ? `, ${formatDate(data.verifiedAt)}` : ""}` : "belum diverifikasi"}
            </p>
          </>
        );
      case "tanaman-obat":
        return (
          <>
            <Paragraphs items={paragraphs(data.shortDescription)} />
            <h3>Bagian tanaman yang dikenal</h3>
            <p>
              {data.partsUsed || NA}. Identifikasi tanaman perlu dikonfirmasi kepada pihak yang kompeten sebelum dimanfaatkan.
            </p>
            <h3>Cara pengolahan & penggunaan</h3>
            {data.preparation || data.usageNotes ? (
              <>
                <Paragraphs items={paragraphs(data.preparation)} />
                <Paragraphs items={paragraphs(data.usageNotes)} />
              </>
            ) : (
              <p>Belum ditampilkan. Cara pengolahan dan penggunaan memerlukan rujukan serta tinjauan tenaga kesehatan.</p>
            )}
            {data.warnings && (
              <>
                <h3>Peringatan</h3>
                <Paragraphs items={paragraphs(data.warnings)} />
              </>
            )}
            <h3>Sumber & verifikasi</h3>
            <p>
              Sumber pengetahuan lokal: {data.sourceNote || "belum tersedia"}.
              <br />
              Ditinjau oleh:{" "}
              {data.verifiedBy ? `${data.verifiedBy}${data.verifiedAt ? `, ${formatDate(data.verifiedAt)}` : ""}` : "belum tersedia"}.
            </p>
          </>
        );
      case "berita":
        return <Paragraphs items={paragraphs(data.body)} />;
    }
  })();

  const consent = type === "umkm" && data.contactConsent;

  return (
    <div className="container section detail-page">
      {preview && (
        <div className="demo-note">
          <Icon name="info" size={19} />
          <p>
            <strong>Mode pratinjau admin.</strong> Halaman ini menampilkan konten berstatus {data.status}; pengunjung hanya
            melihat konten yang diterbitkan.
          </p>
        </div>
      )}
      <Link href={`/${type}`} className="text-link back-link">
        <Icon name="arrow" size={17} />
        Kembali ke {pageInfo[type].eyebrow}
      </Link>
      {isPlant && <SafetyNote kind="plant" />}
      <div className="detail-layout">
        <article>
          <PhotoViewer photo={{ title, image, alt }} />
          <span className="inline-category">{entry.category}</span>
          {entry.latin && (
            <p>
              <em>{entry.latin}</em>
            </p>
          )}
          <h2>{title}</h2>
          {body}
        </article>
        <aside className="detail-sidebar">
          <h3>{isPlant ? "Ringkasan Tanaman" : "Informasi Singkat"}</h3>
          <dl className="info-list">
            {type === "wisata" && (
              <>
                <Row label="Kategori">{data.category?.name ?? NA}</Row>
                <Row label="Jam buka">{data.operatingHours || NA}</Row>
                <Row label="Harga / tiket">{data.ticketInfo || NA}</Row>
                <Row label="Alamat">
                  {data.address || NA}
                  {data.address && <CopyButton text={data.address} label="Salin" />}
                </Row>
                <Row label="Kontak pengelola">
                  {data.contact || NA}
                  {data.contact && <CopyButton text={data.contact} label="Salin" />}
                </Row>
              </>
            )}
            {type === "umkm" && (
              <>
                <Row label="Kategori">{data.category?.name ?? NA}</Row>
                {consent && data.ownerName && <Row label="Pemilik">{data.ownerName}</Row>}
                <Row label="Alamat">
                  {data.address || NA}
                  {data.address && <CopyButton text={data.address} label="Salin" />}
                </Row>
                <Row label="Kontak">
                  {consent && (data.phone || data.whatsapp) ? (
                    <>
                      {data.phone && <a href={telHref(data.phone)}>{data.phone}</a>}
                      {data.phone && data.whatsapp && " · "}
                      {data.whatsapp && (
                        <a href={whatsappHref(data.whatsapp)} target="_blank" rel="noopener noreferrer">
                          WhatsApp
                        </a>
                      )}
                    </>
                  ) : (
                    "Melalui kontak resmi desa"
                  )}
                </Row>
                {data.instagramUrl && (
                  <Row label="Instagram">
                    <a href={data.instagramUrl} target="_blank" rel="noopener noreferrer">
                      Kunjungi
                    </a>
                  </Row>
                )}
              </>
            )}
            {type === "budaya" && (
              <>
                <Row label="Kategori">{data.category?.name ?? NA}</Row>
                <Row label="Waktu">{data.eventTime || NA}</Row>
                <Row label="Status verifikasi">{data.verifiedBy ? "Terverifikasi" : "Belum diverifikasi"}</Row>
              </>
            )}
            {type === "tanaman-obat" && (
              <>
                <Row label="Nama umum">{data.commonName || NA}</Row>
                <Row label="Keluhan terkait">
                  {data.healthIssues?.filter((h: any) => h.healthIssue.status === "PUBLISHED").length
                    ? data.healthIssues
                        .filter((h: any) => h.healthIssue.status === "PUBLISHED")
                        .map((h: any) => h.healthIssue.name)
                        .join(", ")
                    : NA}
                </Row>
                <Row label="Peninjau">{data.verifiedBy || "Menunggu konfirmasi"}</Row>
                <Row label="Tanggal peninjauan">{data.verifiedAt ? formatDate(data.verifiedAt) : NA}</Row>
              </>
            )}
            {type === "berita" && (
              <>
                <Row label="Tanggal">{formatDate(data.publishedAt) || NA}</Row>
                <Row label="Asal berita">
                  {data.dusun ? (
                    <Link className="text-link" href={`/berita?dusun=${encodeURIComponent(data.dusun.slug)}`}>
                      {dusunLabel(data.dusun.name)}
                    </Link>
                  ) : (
                    "Tingkat desa"
                  )}
                </Row>
                <Row label="Penulis / penerbit">{data.author || "Pemerintah Desa Setiawaras"}</Row>
              </>
            )}
          </dl>
          {(type === "wisata" || type === "umkm") && <MapsButton url={data.mapsUrl} />}
          {!preview && <ShareButton title={title} text={entry.description} />}
          <div className="sidebar-note">
            <Icon name="info" size={18} />
            <p>Ada informasi yang kurang tepat? Hubungi pengelola desa agar segera diperbarui.</p>
          </div>
          <LinkButton to="kontak">Tanya Pengelola Desa</LinkButton>
        </aside>
      </div>
      {related.length > 0 && (
        <section className="related-section">
          <SectionTitle eyebrow="MASIH ADA CERITA LAIN" title="Lanjutkan Penjelajahan." />
          <div className="card-grid">
            {related.map((e) => (
              <Card key={e.id} entry={e} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
