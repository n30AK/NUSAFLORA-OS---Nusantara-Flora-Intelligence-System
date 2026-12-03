import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AGRONOMY,
  AGRONOMY_BY_ID,
  pestGuidesFor,
} from "@/lib/codex/cultivation";
import { FLORA_BY_ID } from "@/lib/codex/flora";
import { CITATION_BY_ID } from "@/lib/codex";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { TierBadge } from "@/components/codex/CodexUI";
import { PestFigureIcon } from "@/components/codex/PestFigure";
import { SourceLink } from "@/components/codex/SourceLink";
import { FotoFloraGambar } from "@/components/codex/FotoFlora";

type Params = Promise<{ id: string }>;

export function generateStaticParams() {
  return AGRONOMY.map((a) => ({ id: a.floraId }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { id } = await params;
  const a = AGRONOMY_BY_ID[id];
  const f = FLORA_BY_ID[id];
  if (!a || !f) return { title: "Panduan budidaya tidak ditemukan" };
  return {
    title: `Budidaya ${f.commonName} — Panduan Bersitasi`,
    description: `Cara menanam ${f.commonName} (${f.scientificName}): ketinggian ${a.altitude ? `${a.altitude.min}–${a.altitude.max} m dpl` : "—"}, jarak tanam, pemupukan, umur panen, dan pascapanen.`,
  };
}

const DIFF_STYLE: Record<string, string> = {
  mudah: "bg-ok-soft text-ok",
  sedang: "bg-warn-soft text-warn",
  sulit: "bg-danger-soft text-danger",
};

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="grid grid-cols-[9.5rem_1fr] gap-3 border-b border-line/50 py-2 last:border-0">
      <dt className="text-[11px] font-bold tracking-wide text-muted uppercase">
        {label}
      </dt>
      <dd
        className={`text-[13px] leading-relaxed ${value ? "text-ink/90" : "italic text-muted/70"}`}
      >
        {value ?? "belum terverifikasi"}
      </dd>
    </div>
  );
}

export default async function BudidayaDetailPage({
  params,
}: {
  params: Params;
}) {
  const { id } = await params;
  const a = AGRONOMY_BY_ID[id];
  const f = FLORA_BY_ID[id];
  if (!a || !f) notFound();
  const pestLiteracy = pestGuidesFor(a);

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { href: "/budidaya", label: "Budidaya" },
          { label: f.commonName },
        ]}
      />

      {/*
        Foto spesies ini — panduan budidaya tanpa gambar tanaman adalah
        instruksi menanam sesuatu yang tidak dapat dikenali pembacanya.
      */}
      <figure className="relative aspect-[16/9] max-h-[22rem] overflow-hidden rounded-card border border-line bg-cream sm:aspect-[21/9]">
        <FotoFloraGambar floraId={id} nama={f.commonName} rasio="hero" prioritas />
      </figure>

      <ModuleHeader
        hero="lahan"
        eyebrow="Panduan budidaya"
        title={f.commonName}
        action={
          <span
            className={`rounded-pill px-3 py-1 text-[11px] font-extrabold ${DIFF_STYLE[a.difficulty]}`}
          >
            Tingkat: {a.difficulty}
          </span>
        }
        stats={[
          { value: a.difficulty, label: "Tingkat", hint: "menurut pedoman" },
          {
            value: a.harvestDays
              ? `${Math.round(a.harvestDays.min / 30)}–${Math.round(a.harvestDays.max / 30)} bln`
              : "—",
            label: "Panen",
            hint: "sejak tanam",
          },
          {
            value: a.pests.length,
            label: "Gangguan",
            hint: "hama & penyakit terdata",
          },
          {
            value: a.propagation.length,
            label: "Cara perbanyak",
            hint: "dari pedoman",
          },
        ]}
      >
        <span className="italic">{f.scientificName}</span> — {a.light}
      </ModuleHeader>

      {a.doNotCultivate ? (
        <section
          aria-labelledby="kendali"
          className="rounded-card border border-line/70 bg-white p-4"
        >
          <h2
            id="kendali"
            className="text-[11px] font-extrabold tracking-[0.16em] text-deep uppercase"
          >
            Pengendalian, bukan penanaman
          </h2>
          <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
            {a.postHarvest}
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
            Pangkas sebelum berbunga. Setelah membentuk biji, pengendalian
            manual menjadi jauh lebih mahal dan biji akan menyebar sebelum
            tanaman mati.
          </p>
        </section>
      ) : null}

      {/* ── At a glance ──────────────────────────────────────────────── */}
      <section
        aria-labelledby="ringkas"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        <h2 id="ringkas" className="sr-only">
          Ringkasan
        </h2>
        {[
          {
            l: "Ketinggian",
            v: a.altitude ? `${a.altitude.min}–${a.altitude.max}` : null,
            u: "m dpl",
          },
          {
            l: "Curah hujan",
            v: a.rainfall ? `${a.rainfall.min}–${a.rainfall.max}` : null,
            u: "mm/thn",
          },
          {
            l: "Suhu",
            v: a.temperature
              ? `${a.temperature.min}–${a.temperature.max}`
              : null,
            u: "°C",
          },
          {
            l: "Umur panen",
            v: a.harvestDays
              ? `${a.harvestDays.min}–${a.harvestDays.max}`
              : null,
            u: "hari",
          },
        ].map((s) => (
          <div
            key={s.l}
            className="rounded-card border border-line/80 bg-white p-3"
          >
            <p className="text-[10px] font-bold tracking-wide text-muted uppercase">
              {s.l}
            </p>
            {s.v ? (
              <p className="mt-0.5 font-mono text-base font-extrabold tabular-nums text-deep">
                {s.v}{" "}
                <span className="text-[10px] font-bold text-muted">{s.u}</span>
              </p>
            ) : (
              <p className="mt-0.5 text-[11px] italic text-muted/70">
                belum terverifikasi
              </p>
            )}
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        {/* ── Agronomy detail ────────────────────────────────────────── */}
        <section
          aria-labelledby="detail"
          className="rounded-card border border-line/80 bg-white p-4 md:p-5"
        >
          <h2 id="detail" className="mb-2 text-sm font-extrabold text-deep">
            Syarat tumbuh & teknik
          </h2>
          <dl>
            <Row
              label="Ketinggian"
              value={
                a.altitude ? `${a.altitude.min}–${a.altitude.max} m dpl` : null
              }
            />
            <Row
              label="Curah hujan"
              value={
                a.rainfall
                  ? `${a.rainfall.min}–${a.rainfall.max} mm/tahun`
                  : null
              }
            />
            <Row
              label="Suhu"
              value={
                a.temperature
                  ? `${a.temperature.min}–${a.temperature.max} °C`
                  : null
              }
            />
            <Row label="Cahaya" value={a.light} />
            <Row label="Tanah" value={a.soil} />
            <Row
              label="pH tanah"
              value={a.ph ? `${a.ph.min}–${a.ph.max}` : null}
            />
            <Row label="Perbanyakan" value={a.propagation.join(" · ")} />
            <Row label="Jarak tanam" value={a.spacing} />
            <Row label="Kedalaman / lubang" value={a.plantingDepth} />
            <Row label="Pemupukan" value={a.fertilizer} />
            <Row label="Pengairan" value={a.watering} />
            <Row label="Rotasi lahan" value={a.rotation} />
          </dl>
        </section>

        {/* ── Panen ──────────────────────────────────────────────────── */}
        <section aria-labelledby="panen" className="space-y-3">
          <div className="rounded-card border border-line/80 bg-white p-4">
            <h2 id="panen" className="text-sm font-extrabold text-deep">
              Panen
            </h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
              {a.harvestNote}
            </p>
            {a.yieldNote ? (
              <p className="mt-2 rounded-lg bg-cream/70 px-2.5 py-2 text-[11px] leading-relaxed text-ink/85">
                <strong className="text-deep">Hasil:</strong> {a.yieldNote}
              </p>
            ) : (
              <p className="mt-2 text-[11px] italic text-muted/70">
                Angka hasil panen belum terverifikasi untuk spesies ini.
              </p>
            )}
          </div>

          <div className="rounded-card border border-line/80 bg-white p-4">
            <h2 className="text-sm font-extrabold text-deep">Pascapanen</h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
              {a.postHarvest}
            </p>
          </div>

          <div className="rounded-card border border-line/80 bg-white p-4">
            <h2 className="text-sm font-extrabold text-deep">
              Hama & penyakit
            </h2>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
              Buka tiap gangguan untuk melihat gejalanya, cara memastikannya
              sendiri di lahan, dan pengendalian dari yang paling aman. Gambar
              menunjukkan gejala, bukan foto — setiap diagram diberi keterangan
              apa yang harus dilihat.
            </p>
            {/*
              Dulu bagian ini hanya tiga pil merah. Petani yang melihat daun
              menguning tidak bisa membedakan layu bakteri dari kurang air,
              padahal tindakannya berbeda total. Sekarang setiap gangguan
              membawa gejala, cara memastikan sendiri, dan urutan
              pengendaliannya.
            */}
            <div className="mt-2 space-y-2.5">
              {pestLiteracy.guides.map((g) => (
                <details
                  key={g.id}
                  className="group rounded-xl border border-line/70 bg-cream/60"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-2 p-2.5">
                    <PestFigureIcon figure={g.figures[0]!} size={54} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-extrabold text-deep">
                        {g.commonName}
                      </span>
                      <span className="block text-[11px] text-muted">
                        {g.kind === "hama" ? "Hama" : "Penyakit"}
                        {g.scientificName ? ` · ${g.scientificName}` : ""}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="shrink-0 text-[11px] font-extrabold text-leaf group-open:hidden"
                    >
                      Buka
                    </span>
                    <span
                      aria-hidden="true"
                      className="hidden shrink-0 text-[11px] font-extrabold text-leaf group-open:inline"
                    >
                      Tutup
                    </span>
                  </summary>
                  <div className="space-y-3 border-t border-line/60 p-3">
                    <div>
                      <h3 className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                        Apa yang terlihat
                      </h3>
                      <ul className="mt-1 space-y-1">
                        {g.symptoms.map((sym) => (
                          <li
                            key={sym}
                            className="flex gap-1.5 text-[12px] leading-relaxed text-ink/85"
                          >
                            <span aria-hidden="true" className="text-danger">
                              •
                            </span>
                            <span>{sym}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-lg bg-white p-2.5">
                      <h3 className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                        Cek sendiri di lahan
                      </h3>
                      <p className="mt-1 text-[12px] leading-relaxed text-ink/90">
                        {g.checkYourself}
                      </p>
                    </div>

                    {g.figures.length > 1 ? (
                      <div className="flex flex-wrap gap-2">
                        {g.figures.map((f) => (
                          <PestFigureIcon key={f} figure={f} size={72} />
                        ))}
                      </div>
                    ) : null}

                    <div>
                      <h3 className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                        Pengendalian, dari paling aman
                      </h3>
                      <ol className="mt-1 space-y-1">
                        {[
                          { label: "Kultur teknis", items: g.control.cultural },
                          { label: "Hayati", items: g.control.biological },
                          {
                            label: "Kimia (terakhir)",
                            items: g.control.chemical,
                          },
                        ]
                          .filter((b) => b.items.length > 0)
                          .map((b) => (
                            <li
                              key={b.label}
                              className="text-[12px] leading-relaxed text-ink/85"
                            >
                              <strong className="text-deep">{b.label}:</strong>{" "}
                              {b.items.join(" ")}
                            </li>
                          ))}
                      </ol>
                    </div>

                    <p className="rounded-lg bg-warn-soft/60 p-2 text-[11px] leading-relaxed text-amber-950">
                      <strong>Jangan tertukar:</strong> {g.lookAlike}
                    </p>

                    {g.humanRisk ? (
                      <p className="rounded-lg bg-danger-soft/70 p-2 text-[11px] leading-relaxed text-red-900">
                        <strong>Bagi manusia:</strong> {g.humanRisk}
                      </p>
                    ) : null}

                    <p className="text-[10px] text-muted">
                      Inang lain: {g.hosts.join("; ")}. Rujukan:{" "}
                      {g.citationIds
                        .map((cid) => CITATION_BY_ID[cid]?.title ?? cid)
                        .join("; ")}
                      .
                    </p>
                  </div>
                </details>
              ))}
            </div>

            {pestLiteracy.unknown.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {pestLiteracy.unknown.map((p) => (
                  <span
                    key={p}
                    className="rounded-pill bg-danger-soft/70 px-2.5 py-1 text-[11px] font-bold text-danger"
                  >
                    {p}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {/* ── Pitfalls — the most useful section for a farmer ──────────── */}
      <section
        aria-labelledby="jebakan"
        className="rounded-card border-2 border-warn/40 bg-warn-soft/30 p-4 md:p-5"
      >
        <h2 id="jebakan" className="text-sm font-extrabold text-deep">
          <span aria-hidden="true">⚠</span> Yang paling sering menggagalkan
          panen
        </h2>
        <ol className="mt-2 space-y-2">
          {a.pitfalls.map((p, i) => (
            <li
              key={p}
              className="flex gap-2.5 text-[12px] leading-relaxed text-ink/85"
            >
              <span className="font-mono text-[11px] font-extrabold text-warn">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Sources ──────────────────────────────────────────────────── */}
      <section
        aria-labelledby="sumber"
        className="rounded-card border border-line/70 bg-white p-4"
      >
        <h2 id="sumber" className="mb-2 text-sm font-extrabold text-deep">
          Sumber angka di halaman ini
        </h2>
        <ul className="space-y-2">
          {a.citationIds.map((cid) => {
            const c = CITATION_BY_ID[cid];
            if (!c) return null;
            return (
              <li key={cid} className="border-l-2 border-line pl-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-bold text-deep">
                    {c.title}
                  </span>
                  <TierBadge tier={c.evidenceTier} />
                </div>
                <p className="text-[11px] text-muted">
                  {c.author}
                  {c.year ? ` · ${c.year}` : ""}
                  {c.publisher ? ` · ${c.publisher}` : ""}
                </p>
                <SourceLink citation={c} className="mt-0.5" />
              </li>
            );
          })}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link
          href={`/kitab/${f.id}`}
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Monograf {f.commonName}
        </Link>
        <Link
          href={`/sebaran?flora=${f.id}`}
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Sebaran & produksi
        </Link>
        <Link href="/budidaya" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          ← Semua panduan
        </Link>
      </div>
    </div>
  );
}
