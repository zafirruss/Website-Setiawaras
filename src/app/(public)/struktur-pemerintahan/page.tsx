import type { Metadata } from "next";
import Icon from "@/components/Icon";
import OrgChartFit from "@/components/public/OrgChartFit";
import OrgFinder from "@/components/public/OrgFinder";
import { EmptyState, PageHero } from "@/components/public/ui";
import { critical, prisma } from "@/lib/db";
import { buildVisibleTree, chartLayout, initials, splitRoots, type Tree } from "@/lib/officials";
import { pageInfo } from "@/lib/site";
import { pageText } from "@/lib/site-settings";
import { getSiteSettings } from "@/lib/site-settings-server";
import { optimizeImage, telHref } from "@/lib/utils";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Struktur Pemerintahan Desa",
  description: "Susunan perangkat Pemerintah Desa Setiawaras dari Kepala Desa hingga Kepala Dusun.",
};

type Official = {
  id: string;
  parentId: string | null;
  displayOrder: number;
  name: string;
  position: string;
  photoUrl: string | null;
  photoAlt: string | null;
  photoConsent: boolean;
  termStart: Date | null;
  termEnd: Date | null;
  phone: string | null;
  email: string | null;
  contactConsent: boolean;
  status: string;
  dusun: { name: string } | null;
};

const year = (d: Date | null) => (d ? new Intl.DateTimeFormat("id-ID", { year: "numeric", timeZone: "Asia/Jakarta" }).format(d) : null);

function term(o: Official): string | null {
  const a = year(o.termStart);
  const b = year(o.termEnd);
  if (a && b) return `Periode ${a}–${b}`;
  if (a) return `Menjabat sejak ${a}`;
  return null;
}

function Card({ o, dusunTitle = false }: { o: Official; dusunTitle?: boolean }) {
  const showPhoto = o.photoConsent && o.photoUrl;
  const showContact = o.contactConsent && (o.phone || o.email);
  const t = term(o);
  return (
    <div className="official-card">
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={optimizeImage(o.photoUrl!, 240)} alt={o.photoAlt || `Foto ${o.name}`} loading="lazy" decoding="async" />
      ) : (
        <span className="official-avatar" aria-hidden="true">
          {initials(o.name)}
        </span>
      )}
      <div>
        {/* Kepala Dusun di dalam kurung: judul kartu = nama dusunnya (seperti "KAWIL BATULAWANG"). */}
        <small className="official-position">{dusunTitle && o.dusun ? dusunName(o.dusun.name) : o.position}</small>
        <strong>{o.name}</strong>
        {o.dusun && !dusunTitle && <small className="official-dusun">{dusunName(o.dusun.name)}</small>}
        {t && <small>{t}</small>}
        {showContact && (
          <span className="official-contact">
            {o.phone && (
              <a href={telHref(o.phone)}>
                <Icon name="phone" size={12} /> {o.phone}
              </a>
            )}
            {o.email && (
              <a href={`mailto:${o.email}`}>
                <Icon name="mail" size={12} /> {o.email}
              </a>
            )}
          </span>
        )}
      </div>
    </div>
  );
}

const dusunName = (n: string) => (/^dusun\s/i.test(n) ? n : `Dusun ${n}`);

/** Cabang bagan pohon klasik: kartu, lalu bawahannya berjajar di bawah garis datar. */
function TreeItem({ n }: { n: Tree<Official> }) {
  return (
    <li>
      <Card o={n} />
      {n.children.length > 0 && (
        <ul>
          {n.children.map((c) => (
            <TreeItem key={c.id} n={c} />
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Bagan mengikuti papan struktur resmi Desa Setiawaras: Kepala Desa di puncak; garis datar dari
 * garis komando masuk ke sisi kiri kartu Sekretaris Desa (kanan, satu tingkat lebih tinggi), para
 * Kasi menggantung di bawah garis yang sama (kiri), Kaur beserta stafnya menggantung di bawah
 * Sekretaris; garis komando tegak lurus turun sampai kurung berisi seluruh Kepala Dusun.
 */
function Chart({ node, partners = [] }: { node: Tree<Official>; partners?: Tree<Official>[] }) {
  const { left, right, bottom } = chartLayout(node.children);
  const hasMid = left.length > 0 || right.length > 0;
  return (
    <div className="oc-chain">
      {partners.length > 0 ? (
        <div className="oc-head">
          <span aria-hidden="true" />
          <Card o={node} />
          <div className="oc-partners">
            {partners.map((p) => (
              <div key={p.id} className="oc-partner">
                <span className="oc-partner-tag">Koordinasi</span>
                <Card o={p} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <Card o={node} />
      )}
      {hasMid && (
        <div className={`oc-mid${bottom.length > 0 ? " has-below" : ""}${right.length > 0 ? " has-sec" : ""}`}>
          <div className="oc-half oc-left">
            {left.length > 0 && (
              <ul>
                {left.map((c) => (
                  <TreeItem key={c.id} n={c} />
                ))}
              </ul>
            )}
          </div>
          <div className="oc-half oc-right">
            {right.length > 0 && (
              <ul>
                {right.map((c) => (
                  <TreeItem key={c.id} n={c} />
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      {bottom.map((s) => (
        <div key={s.key} className="oc-step oc-row">
          <span className="oc-row-label">{s.label}</span>
          <div className="oc-cards is-group is-same">
            {s.nodes.map((c) => (
              <Card key={c.id} o={c} dusunTitle />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Legend({ partner }: { partner: boolean }) {
  return (
    <div className="oc-legend" aria-hidden="true">
      <span>
        <i className="oc-line" /> Garis komando
      </span>
      {partner && (
        <span>
          <i className="oc-line is-dashed" /> Garis koordinasi
        </span>
      )}
    </div>
  );
}

export default async function StructurePage() {
  const rows = await critical(
    () =>
      prisma.villageOfficial.findMany({
        where: { status: "PUBLISHED" },
        select: {
          id: true,
          parentId: true,
          displayOrder: true,
          name: true,
          position: true,
          photoUrl: true,
          photoAlt: true,
          photoConsent: true,
          termStart: true,
          termEnd: true,
          phone: true,
          email: true,
          contactConsent: true,
          status: true,
          dusun: { select: { name: true } },
        },
      }),
    [],
  );
  const { main, others } = splitRoots(buildVisibleTree(rows, () => true));
  // Lembaga mitra tanpa bawahan (mis. BPD) tampil di samping Kepala Desa dengan garis koordinasi;
  // lembaga yang punya susunan sendiri tetap dibagankan terpisah.
  const partners = others.filter((o) => o.children.length === 0);
  const groups = others.filter((o) => o.children.length > 0);
  const info = pageText(await getSiteSettings(), "struktur-pemerintahan");
  return (
    <>
      <PageHero eyebrow={info.eyebrow} title={info.title} desc={info.desc} icon="tree" crumbs={[{ label: "Profil Desa", href: "/profil" }, { label: "Struktur Pemerintahan" }]} />
      <section className="container section structure-section">
        {main.length === 0 ? (
          <EmptyState title="Struktur sedang disiapkan" text="Susunan perangkat desa akan ditampilkan setelah dikonfirmasi pemerintah desa." />
        ) : (
          <>
            <OrgFinder />
            <Legend partner={partners.length > 0} />
            <OrgChartFit label="Bagan struktur pemerintahan desa">
              {main.map((root, i) => (
                <div key={root.id} className="oc-root">
                  <Chart node={root} partners={i === 0 ? partners : []} />
                </div>
              ))}
            </OrgChartFit>
            {groups.length > 0 && (
              <div className="org-others">
                <h2>Lembaga lain</h2>
                <OrgChartFit label="Bagan lembaga lain">
                  {groups.map((g) => (
                    <div key={g.id} className="oc-root">
                      <Chart node={g} />
                    </div>
                  ))}
                </OrgChartFit>
              </div>
            )}
          </>
        )}
        <p className="data-disclaimer">
          <Icon name="info" size={16} />
          Susunan mengikuti Peraturan Desa tentang Susunan Organisasi dan Tata Kerja (SOTK) Pemerintah Desa Setiawaras. Foto dan
          kontak hanya ditampilkan atas persetujuan yang bersangkutan.
        </p>
      </section>
    </>
  );
}
