"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { CopyButton, onTabKey } from "@/components/public/Interactive";
import { optimizeImage } from "@/lib/utils";

export type ProfileView = {
  name: string;
  image: string;
  region: string | null;
  address: string | null;
  contact: string | null;
  tiktok: { handle: string; url: string } | null;
  tagline: string | null;
  about: string[];
  history: string[];
  historySource: string | null;
  historyVerified: string | null;
  vision: string | null;
  mission: string[];
};

const TABS = ["Tentang Desa", "Sejarah", "Visi & Misi"] as const;
const NA = "Informasi belum tersedia";
type Tab = (typeof TABS)[number];
/** Alamat yang mewakili tiap tab, agar tautan bisa dibagikan langsung ke bagian yang sedang dibaca. */
const TAB_URL: Record<Tab, string> = { "Tentang Desa": "/profil", Sejarah: "/sejarah", "Visi & Misi": "/profil#visi-misi" };

export default function ProfileTabs({ view, initialTab }: { view: ProfileView; initialTab: (typeof TABS)[number] }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [missionOpen, setMissionOpen] = useState<number | null>(null);

  // Buka langsung tab Visi & Misi bila alamatnya berakhiran #visi-misi.
  useEffect(() => {
    if (window.location.hash === "#visi-misi") setTab("Visi & Misi");
  }, []);

  const select = (t: Tab) => {
    setTab(t);
    // Ganti alamat tanpa memuat ulang halaman (riwayat tidak menumpuk).
    if (window.location.pathname + window.location.hash !== TAB_URL[t]) window.history.replaceState(null, "", TAB_URL[t]);
  };
  return (
    <div className="profile-layout">
      <div className="profile-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={optimizeImage(view.image, 1100)} alt={`Suasana Desa ${view.name}`} />
        <span>
          <Icon name="leaf" />
          {view.tagline || `${view.name}, rumah untuk cerita baik.`}
        </span>
      </div>
      <div className="profile-copy">
        <div className="filter-chips" role="tablist" aria-label="Bagian profil" onKeyDown={(e) => onTabKey(e, TABS, tab, select)}>
          {TABS.map((t) => (
            <button
              key={t}
              id={`ptab-${t}`}
              role="tab"
              aria-selected={tab === t}
              aria-controls="profile-panel"
              tabIndex={tab === t ? 0 : -1}
              className={tab === t ? "selected" : ""}
              onClick={() => select(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <div key={tab} id="profile-panel" role="tabpanel" aria-labelledby={`ptab-${tab}`} className="tab-panel">

        {tab === "Tentang Desa" && (
          <>
            <h2>
              Berakar pada Kearifan,
              <br />
              Tumbuh dalam Kebersamaan.
            </h2>
            {view.about.length ? view.about.map((p, i) => <p key={i}>{p}</p>) : <p>{NA}. Profil desa sedang dilengkapi bersama pemerintah desa.</p>}
            <dl className="info-list">
              <div>
                <dt>Nama desa</dt>
                <dd>{view.name}</dd>
              </div>
              <div>
                <dt>Wilayah administrasi</dt>
                <dd>{view.region ?? "Menunggu konfirmasi desa"}</dd>
              </div>
              <div>
                <dt>Alamat kantor desa</dt>
                <dd>
                  {view.address ?? NA}
                  {view.address && <CopyButton text={view.address} label="Salin alamat" />}
                </dd>
              </div>
              <div>
                <dt>Kontak resmi</dt>
                <dd>
                  {view.contact ?? NA}
                  {view.contact && <CopyButton text={view.contact} label="Salin" />}
                </dd>
              </div>
              {view.tiktok && (
                <div>
                  <dt>TikTok</dt>
                  <dd>
                    <a className="text-link" href={view.tiktok.url} target="_blank" rel="noopener noreferrer">
                      <Icon name="tiktok" size={15} /> {view.tiktok.handle}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </>
        )}

        {tab === "Sejarah" && (
          <>
            <h2>
              Setiap Desa Punya
              <br />
              Awal Ceritanya.
            </h2>
            {view.history.length ? (
              <ol className="history-timeline">
                {view.history.map((p, i) => (
                  <li key={i}>
                    <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                    <p>{p}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p>Narasi sejarah desa sedang dihimpun dari narasumber dan akan ditampilkan setelah diverifikasi tokoh masyarakat.</p>
            )}
            <small>
              Sumber: {view.historySource ?? "belum tersedia"} · {view.historyVerified ?? "Status: menunggu verifikasi desa"}
            </small>
          </>
        )}

        {tab === "Visi & Misi" && (
          <>
            <h2>
              Melangkah Bersama,
              <br />
              Menuju Desa Berdaya.
            </h2>
            {view.vision ? (
              <div className="vision-box">
                <Icon name="leaf" size={28} />
                <h3>Visi</h3>
                <p>{view.vision}</p>
              </div>
            ) : (
              <p>Visi dan misi resmi akan ditampilkan sesuai dokumen pemerintah desa.</p>
            )}
            {view.mission.length > 0 && (
              <div className="check-list mission-list">
                <h3>Misi</h3>
                {view.mission.map((m, i) => (
                  <button
                    type="button"
                    key={i}
                    className={missionOpen === i ? "is-active" : ""}
                    aria-pressed={missionOpen === i}
                    onClick={() => setMissionOpen(missionOpen === i ? null : i)}
                  >
                    <b>{i + 1}</b>
                    <span>{m}</span>
                    <Icon name="check" />
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        </div>
      </div>
    </div>
  );
}
