import type { Metadata } from "next";
import Link from "next/link";
import {
  DISTRIBUTION_CAVEAT,
  DISTRIBUTION_STATS,
  OCCURRENCE,
  PRODUCTION_BY_PROVINCE,
  productionFor,
} from "@/lib/codex/distribution";
import { FLORA_BY_ID } from "@/lib/codex/flora";
import { AGRONOMY_BY_ID } from "@/lib/codex/cultivation";
import { riskRegister } from "@/lib/codex/risk";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading, ConservationBadge } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Sebaran & Produksi Flora Obat Indonesia",
  description:
    "Sebaran keberadaan flora obat per pulau dan produksi biofarmaka per provinsi menurut BPS 2022 — dengan pernyataan jelas tentang data yang tidak ada.",
};

type SP = Promise<{ flora?: string }>;

export default async function SebaranPage({
  searchParams,
}: {
  searchParams: SP;
}) {
  const sp = await searchParams;
  const focus = sp.flora ? FLORA_BY_ID[sp.flora] : undefined;
  const focusRegions = focus
    ? OCCURRENCE.filter((o) => o.floraIds.includes(focus.id))
    : [];
  const risky = new Map(riskRegister().map((r) => [r.id, r]));

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { label: "Sebaran & Produksi" },
        ]}
      />

      <ModuleHeader
        hero="data"
        eyebrow="Geografi & data nasional"
        title="Di mana tumbuh, berapa yang dipanen"
        stats={[
          {
            value: Object.keys(FLORA_BY_ID).length,
            label: "Spesies",
            hint: "dipetakan",
          },
          {
            value: Object.keys(AGRONOMY_BY_ID).length,
            label: "Panduan tanam",
            hint: "bertitik koordinat",
          },
          {
            value: riskRegister().length,
            label: "Catatan risiko",
            hint: "tekanan panen",
          },
          { value: "2", label: "Jenis data", hint: "kualitatif & berangka" },
        ]}
      >
        Halaman ini memisahkan dua hal yang sering dicampur:{" "}
        <strong className="text-white">keberadaan</strong> (tumbuhan ini tumbuh
        di pulau mana) dan{" "}
        <strong className="text-white">produksi komoditas</strong> (berapa luas
        yang dipanen di provinsi mana menurut BPS). Yang pertama kualitatif,
        yang kedua berangka dan bertahun.
      </ModuleHeader>

      {/* Caveat BEFORE the data — the reader must know the limits first */}
      <div className="rounded-card border-2 border-warn/40 bg-warn-soft/40 p-4">
        <p className="text-[12px] font-extrabold text-deep">
          <span aria-hidden="true">⚠</span> Tidak ada data jumlah tanaman obat
          per daerah
        </p>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
          {DISTRIBUTION_CAVEAT}
        </p>
      </div>

      <section
        aria-label="Ringkasan data"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        {[
          {
            v: DISTRIBUTION_STATS.provincesWithProduction,
            l: "Provinsi (produksi)",
          },
          { v: DISTRIBUTION_STATS.commoditiesCovered, l: "Komoditas BPS" },
          { v: DISTRIBUTION_STATS.occurrenceRegions, l: "Wilayah sebaran" },
          { v: DISTRIBUTION_STATS.latestYear, l: "Tahun data terbaru" },
        ].map((s) => (
          <div
            key={s.l}
            className="rounded-card border border-line/80 bg-white p-3"
          >
            <p className="font-mono text-xl font-extrabold tabular-nums text-deep">
              {s.v}
            </p>
            <p className="text-[10px] font-bold tracking-wide text-muted uppercase">
              {s.l}
            </p>
          </div>
        ))}
      </section>

      {/* ── Occurrence ───────────────────────────────────────────────── */}
      <section aria-labelledby="sebaran">
        <SectionHeading
          eyebrow="Keberadaan"
          title="Sebaran per pulau"
          description="Bersumber dari catatan floristik dalam korpus. Ini menunjukkan keberadaan, bukan kelimpahan — kami tidak melampirkan angka luas atau populasi."
        />
        <h2 id="sebaran" className="sr-only">
          Sebaran per pulau
        </h2>
        <ul className="space-y-2.5">
          {OCCURRENCE.map((o) => (
            <li
              key={o.province}
              className="rounded-card border border-line/80 bg-white p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[15px] font-extrabold text-deep">
                  {o.province}
                </h3>
                <span className="text-[10px] font-bold tracking-wide text-muted uppercase">
                  {o.floraIds.length} spesies tercatat
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                {o.note}
              </p>
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                {o.floraIds.map((id) => {
                  const f = FLORA_BY_ID[id];
                  if (!f) return null;
                  const r = risky.get(id);
                  return (
                    <li key={id}>
                      <Link
                        href={`/sebaran?flora=${id}`}
                        className={`inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-[11px] font-bold transition ${
                          focus?.id === id
                            ? "border-deep bg-deep text-white"
                            : "border-line bg-cream/60 text-deep hover:border-leaf/50"
                        }`}
                      >
                        {f.commonName}
                        {r && r.band !== "rendah" ? (
                          <span aria-hidden="true" className="text-danger">
                            ●
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[10px] text-muted">
          <span aria-hidden="true" className="text-danger">
            ●
          </span>{" "}
          menandai spesies berkategori risiko sedang atau lebih tinggi di{" "}
          <Link
            href="/konservasi"
            className="font-bold text-leaf underline underline-offset-2"
          >
            indeks konservasi
          </Link>
          .
        </p>
      </section>

      {/* ── Focus card ───────────────────────────────────────────────── */}
      {focus ? (
        <section
          aria-labelledby="fokus"
          className="rounded-card border border-deep/20 bg-white p-4 md:p-5"
        >
          <h2 id="fokus" className="text-sm font-extrabold text-deep">
            {focus.commonName} — ringkasan sebaran & status
          </h2>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                Tercatat di
              </p>
              <ul className="mt-1 space-y-0.5">
                {focusRegions.length === 0 ? (
                  <li className="text-[12px] italic text-muted">
                    Belum ada catatan sebaran untuk spesies ini.
                  </li>
                ) : (
                  focusRegions.map((r) => (
                    <li key={r.province} className="text-[12px] text-ink/85">
                      · {r.province}
                    </li>
                  ))
                )}
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                Status
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <ConservationBadge code={focus.conservation} />
                {focus.endemic ? (
                  <span className="nf-badge bg-info-soft text-info">
                    Endemik
                  </span>
                ) : null}
                {focus.protectedId ? (
                  <span className="nf-badge bg-danger-soft text-danger">
                    Dilindungi
                  </span>
                ) : null}
                {AGRONOMY_BY_ID[focus.id] ? (
                  <Link
                    href={`/budidaya/${focus.id}`}
                    className="nf-badge bg-ok-soft text-ok underline underline-offset-2"
                  >
                    Ada panduan budidaya
                  </Link>
                ) : (
                  <span className="nf-badge bg-line/60 text-muted">
                    Belum ada panduan budidaya
                  </span>
                )}
              </div>
              <div className="mt-2">
                {productionFor(focus.commonName).length > 0 ? (
                  <p className="text-[11px] text-muted">
                    Data produksi BPS tersedia untuk nama komoditas &quot;
                    {focus.commonName}&quot;.
                  </p>
                ) : (
                  <p className="text-[11px] italic text-muted">
                    BPS tidak mempublikasikan komoditas ini secara terpisah —
                    tidak ada angka produksi resmi untuk spesies ini.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* ── Production table ─────────────────────────────────────────── */}
      <section aria-labelledby="produksi">
        <SectionHeading
          eyebrow="Produksi"
          title="Luas panen biofarmaka menurut provinsi"
          description={`Nilai yang kami transkrip dari tabel BPS ${DISTRIBUTION_STATS.latestYear}. Satuan disajikan dalam hektar; BPS menerbitkan meter persegi.`}
        />
        <h2 id="produksi" className="sr-only">
          Produksi per provinsi
        </h2>
        <div className="overflow-x-auto rounded-card border border-line/80">
          <table className="w-full min-w-[34rem] border-collapse text-left">
            <caption className="sr-only">
              Luas panen komoditas biofarmaka menurut provinsi, BPS{" "}
              {DISTRIBUTION_STATS.latestYear}
            </caption>
            <thead className="bg-cream/80">
              <tr className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                <th scope="col" className="px-3 py-2">
                  Provinsi
                </th>
                <th scope="col" className="px-3 py-2">
                  Komoditas
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Luas panen
                </th>
                <th scope="col" className="px-3 py-2">
                  Catatan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60 bg-white">
              {[...PRODUCTION_BY_PROVINCE]
                .sort(
                  (a, b) =>
                    b.commodity.localeCompare(a.commodity) ||
                    a.province.localeCompare(b.province),
                )
                .map((p) => (
                  <tr
                    key={`${p.province}-${p.commodity}`}
                    className="align-top"
                  >
                    <th
                      scope="row"
                      className="px-3 py-2 text-[12px] font-bold text-deep"
                    >
                      {p.province}
                    </th>
                    <td className="px-3 py-2 text-[12px] text-ink/85">
                      {p.commodity}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[12px] font-bold tabular-nums text-deep">
                      {p.harvestedArea}
                    </td>
                    <td className="px-3 py-2 text-[11px] leading-snug text-muted">
                      {p.note ?? "—"}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-muted">
          Hanya baris yang kami transkrip dan periksa yang ditampilkan.
          Ketidakhadiran sebuah provinsi di tabel ini <strong>bukan</strong>{" "}
          berarti nol — artinya belum kami ekstrak dari tabel BPS. Komoditas BPS
          (&quot;jahe&quot;) tidak selalu sama dengan spesies korpus (&quot;jahe
          merah&quot;).
        </p>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/budidaya" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Panduan budidaya
        </Link>
        <Link
          href="/konservasi"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Indeks konservasi
        </Link>
        <Link
          href="/pemerintah"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Dashboard pemerintah
        </Link>
      </div>
    </div>
  );
}
