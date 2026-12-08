import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PrintButton from "@/components/public/PrintButton";
import { getGuides, type EmergencyContact } from "@/lib/queries";
import { formatDate, paragraphs } from "@/lib/utils";

export const revalidate = 300;
export const metadata: Metadata = { title: "Lembar Siaga", robots: { index: false } };

export default async function PrintGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = (await getGuides()).find((g) => g.slug === slug);
  if (!guide) notFound();
  const contacts = (Array.isArray(guide.emergencyContacts) ? guide.emergencyContacts : []) as unknown as EmergencyContact[];
  const sections = [
    { title: "Sebelum bencana", steps: guide.beforeSteps },
    { title: "Saat bencana", steps: guide.duringSteps },
    { title: "Sesudah bencana", steps: guide.afterSteps },
  ];
  return (
    <div className="print-sheet">
      <div className="print-actions">
        <PrintButton />
      </div>
      <h1>Lembar Siaga: {guide.hazardType}</h1>
      <p className="print-sub">Desa Setiawaras</p>
      <p>{guide.summary}</p>
      {sections.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          <ol>
            {s.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </section>
      ))}
      {guide.routeDescription && (
        <section>
          <h2>Jalur evakuasi</h2>
          {paragraphs(guide.routeDescription).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>
      )}
      <section>
        <h2>Titik kumpul</h2>
        <ul>
          {guide.assemblyPoints.map((p) => (
            <li key={p.id}>
              <strong>{p.name}</strong>
              {p.address ? ` — ${p.address}` : ""}
              {p.description ? `. ${p.description}` : ""}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Kontak darurat</h2>
        <ul>
          {contacts.map((c, i) => (
            <li key={i}>
              <strong>{c.name}</strong>: {c.phone}
              {c.note ? ` (${c.note})` : ""}
            </li>
          ))}
        </ul>
      </section>
      <p className="print-foot">
        Diverifikasi oleh {guide.verifiedBy ?? "-"}
        {guide.verifiedAt ? `, ${formatDate(guide.verifiedAt)}` : ""}. Lembar ini tidak menggantikan arahan resmi BPBD dan petugas
        setempat. Periksa kembali informasi terbaru di website sebelum mencetak ulang.
      </p>
    </div>
  );
}
