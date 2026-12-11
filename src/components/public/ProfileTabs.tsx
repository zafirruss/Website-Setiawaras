"use client";

import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { optimizeImage } from "@/lib/utils";

export type ProfileView = {
  name: string;
  image: string;
  region: string | null;
  address: string | null;
  contact: string | null;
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

export default function ProfileTabs({ view, initialTab }: { view: ProfileView; initialTab: (typeof TABS)[number] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>(initialTab);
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
        <div className="filter-chips" role="tablist" aria-label="Bagian profil">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "selected" : ""} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>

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
                <dd>{view.address ?? NA}</dd>
              </div>
              <div>
                <dt>Kontak resmi</dt>
                <dd>{view.contact ?? NA}</dd>
              </div>
            </dl>
            <div className="staff-login-box">
              <span className="round-icon">
                <Icon name="users" size={22} />
              </span>
              <div>
                <strong>Perangkat desa atau kepala dusun?</strong>
                <small>Masuk untuk mengelola informasi desa dan mengirim laporan mingguan dusun.</small>
              </div>
              <Link className="button" href="/admin/login">
                Login sebagai Perangkat Desa
                <Icon name="login" size={17} />
              </Link>
            </div>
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
              view.history.map((p, i) => <p key={i}>{p}</p>)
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
              <div className="check-list">
                {view.mission.map((m, i) => (
                  <p key={i}>
                    <Icon name="check" />
                    {m}
                  </p>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
