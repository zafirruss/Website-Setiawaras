import type { Metadata } from "next";
import Icon from "@/components/Icon";
import FeedbackComposer from "@/components/public/FeedbackComposer";
import FeedbackWall from "@/components/public/FeedbackWall";
import { CopyButton } from "@/components/public/Interactive";
import { PageHero } from "@/components/public/ui";
import { getProfile, getPublicFeedback } from "@/lib/queries";
import { pageInfo } from "@/lib/site";
import { pageText } from "@/lib/site-settings";
import { getSiteSettings } from "@/lib/site-settings-server";
import { mapsLink } from "@/lib/featured";
import { telHref, tiktokAccount, whatsappHref } from "@/lib/utils";

/** Alamat kantor desa menurut Jadesta Kemenparekraf dan peta desa resmi. */
const OFFICE_ADDRESS =
  "Jl. Raya Karangnunggal No. 64, Setiawaras, Kec. Cibalong, Kab. Tasikmalaya 46185";
const OFFICE_QUERY = "Kantor Desa Setiawaras, Cibalong, Tasikmalaya";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Kontak Desa",
  description: pageInfo.kontak.desc,
};

export default async function ContactPage() {
  const p = await getProfile({ strict: true });
  const tiktok = tiktokAccount(p?.tiktokAccount);
  const socials = [
    tiktok && { icon: "tiktok", label: `TikTok ${tiktok.handle}`, href: tiktok.url },
    p?.instagramUrl && { icon: "instagram", label: "Instagram", href: p.instagramUrl },
    p?.facebookUrl && { icon: "users", label: "Facebook", href: p.facebookUrl },
    p?.youtubeUrl && { icon: "play", label: "YouTube", href: p.youtubeUrl },
  ].filter(Boolean) as { icon: string; label: string; href: string }[];
  const [info, feedback] = await Promise.all([getSiteSettings().then((s) => pageText(s, "kontak")), getPublicFeedback()]);
  const place = [
    p?.address,
    p?.subdistrict && `Kec. ${p.subdistrict}`,
    p?.regency,
    p?.province,
  ]
    .filter(Boolean)
    .join(", ");
  const cards = [
    {
      icon: "phone",
      title: "Hubungi Desa",
      body: p?.officialContact ? (
        <>
          <a href={telHref(p.officialContact)}>{p.officialContact}</a>{" "}
          <CopyButton text={p.officialContact} label="Salin" />
          {p.officialWhatsapp && (
            <>
              <br />
              <a
                href={whatsappHref(p.officialWhatsapp)}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp: {p.officialWhatsapp}
              </a>
            </>
          )}
        </>
      ) : (
        "Berikut nomor resmi narahubung resmi desa setiawaras."
      ),
      done: Boolean(p?.officialContact),
    },
    {
      icon: "mail",
      title: "Kirim Email",
      body: p?.officialEmail ? (
        <>
          <a href={`mailto:${p.officialEmail}`}>{p.officialEmail}</a>{" "}
          <CopyButton text={p.officialEmail} label="Salin" />
        </>
      ) : (
        "Alamat email resmi masih dalam proses konfirmasi bersama pengelola."
      ),
      done: Boolean(p?.officialEmail),
    },
    {
      icon: "pin",
      title: "Kunjungi Desa",
      body: place ? (
        <>
          {place} <CopyButton text={place} label="Salin alamat" />
        </>
      ) : (
        "Desa Setiawaras. Alamat lengkap dan titik lokasi menunggu verifikasi."
      ),
      done: Boolean(place),
    },
  ];
  return (
    <>
      <PageHero
        eyebrow={info.eyebrow}
        title={info.title}
        desc={info.desc}
        icon="phone"
        crumbs={[{ label: info.eyebrow }]}
      />
      <section className="container section contact-section">
        <div className="contact-cards">
          {cards.map((c, i) => (
            <div className={i === 1 ? "featured" : ""} key={c.title}>
              <span className="round-icon">
                <Icon name={c.icon} size={25} />
              </span>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
              {!c.done && <small>Segera dilengkapi</small>}
            </div>
          ))}
        </div>
        <div className="contact-layout">
          <div>
            <div className="eyebrow">
              <span />
              KAMI ADA UNTUK ANDA
            </div>
            <h2>Mari Mulai Percakapan.</h2>
            <p>
              Pertanyaan tentang desa, kerja sama, atau usulan koreksi
              informasi? Hubungi kanal resmi desa di samping. Kami meninjau
              setiap masukan sebelum memperbarui konten.
            </p>
            <h3>Waktu Pelayanan</h3>
            <p>
              <Icon name="clock" size={16} />{" "}
              {p?.officeHours || "Jadwal resmi menunggu konfirmasi desa."}
            </p>
            {socials.length > 0 && (
              <>
                <h3>Media Sosial Desa</h3>
                {socials.map((m) => (
                  <p key={m.href}>
                    <Icon name={m.icon} size={16} />{" "}
                    <a className="text-link" href={m.href} target="_blank" rel="noopener noreferrer">
                      {m.label}
                    </a>
                  </p>
                ))}
              </>
            )}
            <h3>Lokasi Kantor Desa</h3>
            <div className="contact-map has-embed">
              <iframe
                title={`Peta lokasi Kantor Desa ${p?.villageName ?? "Setiawaras"} di Google Maps`}
                src={`https://www.google.com/maps?q=${encodeURIComponent(OFFICE_QUERY)}&hl=id&z=16&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <div className="contact-map-bar">
                <span>
                  <Icon name="pin" size={16} /> {OFFICE_ADDRESS}
                </span>
                <a
                  className="button"
                  href={p?.mapsUrl || mapsLink(OFFICE_QUERY)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Buka di Google Maps
                  <Icon name="diagonal" size={17} />
                </a>
              </div>
            </div>
          </div>
          <div className="contact-form">
            <span className="small-tag">SARAN & MASUKAN</span>
            <h2>Sampaikan Masukan Anda</h2>
            <p>
              Punya pertanyaan, ide, atau menemukan informasi yang kurang tepat?
              Tulis di sini. Masukan langsung tampil di bagian{" "}
              <a href="#masukan-warga">Suara Warga</a> dan akan ditanggapi
              pemerintah desa.
            </p>
            <FeedbackComposer
              whatsapp={p?.officialWhatsapp}
              villageName={p?.villageName ?? "Setiawaras"}
            />
          </div>
        </div>
      </section>
      <FeedbackWall initial={feedback.items} total={feedback.total} villageName={p?.villageName ?? "Setiawaras"} />
    </>
  );
}
