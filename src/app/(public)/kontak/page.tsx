import type { Metadata } from "next";
import Icon from "@/components/Icon";
import { PageHero } from "@/components/public/ui";
import { getProfile } from "@/lib/queries";
import { pageInfo } from "@/lib/site";
import { pageText } from "@/lib/site-settings";
import { getSiteSettings } from "@/lib/site-settings-server";
import { telHref, whatsappHref } from "@/lib/utils";

export const revalidate = 300;
export const metadata: Metadata = { title: "Kontak Desa", description: pageInfo.kontak.desc };

export default async function ContactPage() {
  const p = await getProfile();
  const info = pageText(await getSiteSettings(), "kontak");
  const place = [p?.address, p?.subdistrict && `Kec. ${p.subdistrict}`, p?.regency, p?.province].filter(Boolean).join(", ");
  const cards = [
    {
      icon: "phone",
      title: "Hubungi Desa",
      body: p?.officialContact ? (
        <>
          <a href={telHref(p.officialContact)}>{p.officialContact}</a>
          {p.officialWhatsapp && (
            <>
              <br />
              <a href={whatsappHref(p.officialWhatsapp)} target="_blank" rel="noopener noreferrer">
                WhatsApp: {p.officialWhatsapp}
              </a>
            </>
          )}
        </>
      ) : (
        "Nomor kontak resmi akan ditampilkan setelah mendapat persetujuan desa."
      ),
      done: Boolean(p?.officialContact),
    },
    {
      icon: "mail",
      title: "Kirim Email",
      body: p?.officialEmail ? <a href={`mailto:${p.officialEmail}`}>{p.officialEmail}</a> : "Alamat email resmi masih dalam proses konfirmasi bersama pengelola.",
      done: Boolean(p?.officialEmail),
    },
    {
      icon: "pin",
      title: "Kunjungi Desa",
      body: place || "Desa Setiawaras. Alamat lengkap dan titik lokasi menunggu verifikasi.",
      done: Boolean(place),
    },
  ];
  return (
    <>
      <PageHero eyebrow={info.eyebrow} title={info.title} desc={info.desc} icon="phone" crumbs={[{ label: info.eyebrow }]} />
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
              Pertanyaan tentang desa, kerja sama, atau usulan koreksi informasi? Hubungi kanal resmi desa di samping. Kami
              meninjau setiap masukan sebelum memperbarui konten.
            </p>
            <h3>Waktu Pelayanan</h3>
            <p>
              <Icon name="clock" size={16} /> {p?.officeHours || "Jadwal resmi menunggu konfirmasi desa."}
            </p>
            <h3>Lokasi Kantor Desa</h3>
            <div className="contact-map">
              <Icon name="pin" size={35} />
              <strong>Desa {p?.villageName ?? "Setiawaras"}</strong>
              {p?.mapsUrl ? (
                <a className="button" href={p.mapsUrl} target="_blank" rel="noopener noreferrer">
                  Buka di Google Maps
                  <Icon name="diagonal" size={17} />
                </a>
              ) : (
                <span>Peta lokasi akan tampil setelah alamat diverifikasi.</span>
              )}
            </div>
          </div>
          <div className="contact-form">
            <span className="small-tag">SARAN & KOREKSI</span>
            <h2>Sampaikan Masukan Anda</h2>
            <p>
              Menemukan informasi yang kurang tepat atau ingin mengusulkan konten baru? Sampaikan melalui telepon, WhatsApp,
              atau email resmi desa. Sebutkan halaman yang dimaksud agar kami dapat segera menindaklanjuti.
            </p>
            <div className="evac-actions">
              {p?.officialWhatsapp && (
                <a className="button" href={whatsappHref(p.officialWhatsapp)} target="_blank" rel="noopener noreferrer">
                  Kirim lewat WhatsApp
                  <Icon name="arrow" size={17} />
                </a>
              )}
              {p?.officialEmail && (
                <a className="button outline" href={`mailto:${p.officialEmail}?subject=Saran%20atau%20koreksi%20informasi%20Desa%20Setiawaras`}>
                  Kirim Email
                  <Icon name="mail" size={17} />
                </a>
              )}
            </div>
            {!p?.officialWhatsapp && !p?.officialEmail && <p className="muted">Kanal resmi desa belum diumumkan. Mohon kembali beberapa saat lagi.</p>}
          </div>
        </div>
      </section>
    </>
  );
}
