import type { Metadata } from "next";
import Link from "next/link";
import {
  BAND_COLOR,
  BAND_LABEL,
  lossAnalysis,
  riskRegister,
  riskSummary,
} from "@/lib/codex/risk";
import { getManuscript } from "@/lib/codex";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { ConservationBadge, SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Indeks Risiko Konservasi — Flora Obat yang Bisa Hilang",
  description:
    "Register risiko untuk flora obat Nusantara: kategori IUCN, status hukum, endemisitas, dan resep yang bergantung padanya.",
};

export default function KonservasiPage() {
  const rows = riskRegister();
  const summary = riskSummary();
  const losses = lossAnalysis();
  const cov = summary.coverage;

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Konservasi" }]}
      />

      <ModuleHeader
        hero="konservasi"
        eyebrow="Indeks risiko"
        title="Flora obat yang bisa hilang lebih dulu"
        tone="danger"
        stats={[
          {
            value: summary.byBand.kritis,
            label: "Kritis",
            hint: "tekanan tertinggi",
          },
          {
            value: summary.byBand.tinggi,
            label: "Risiko tinggi",
            hint: "perlu pantauan",
          },
          {
            value: summary.protectedCount,
            label: "Dilindungi",
            hint: "dasar hukum",
          },
          {
            value: summary.endemicCount,
            label: "Endemik",
            hint: "hanya di satu wilayah",
          },
        ]}
      >
        Farmakopoeia yang bagus tidak berguna bila tumbuhannya sudah tidak ada.
        Halaman ini memeringkat spesies dalam korpus menurut tekanan kepunahan
        dan pemanfaatan — lalu menunjukkan resep mana yang akan hilang
        bersamanya.
      </ModuleHeader>

      {/* ── Caveat stated before the table ───────────────────────────── */}
      <div className="rounded-card border-2 border-warn/40 bg-warn-soft/40 p-4">
        <p className="text-[12px] font-extrabold text-deep">
          <span aria-hidden="true">⚠</span> Ini bukan penilaian IUCN
        </p>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
          {summary.caveat}
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
          Kategori resmi IUCN hanya tersedia untuk sebagian kecil flora
          Nusantara. Bila tersedia, kategori itulah yang berlaku; skor di bawah
          menambahkan tekanan pemanfaatan yang tidak tertangkap penilaian
          global.
        </p>
      </div>

      {/* ── Register ─────────────────────────────────────────────────── */}
      <section aria-labelledby="register">
        <SectionHeading
          eyebrow="Register"
          title={`${rows.length} spesies, diurutkan menurut risiko`}
          description="Setiap baris dapat dibuka untuk melihat rincian faktor dan skornya."
        />
        <h2 id="register" className="sr-only">
          Register risiko
        </h2>
        <ul className="space-y-2">
          {rows.map((r) => (
            <li
              key={r.id}
              className="rounded-card border border-line/80 bg-white"
            >
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-4 py-3">
                  <span
                    className={`nf-badge shrink-0 ${BAND_COLOR[r.band]}`}
                    title={`Skor heuristik ${r.score}/100`}
                  >
                    {BAND_LABEL[r.band]} · {r.score}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-extrabold text-deep">
                      {r.commonName}
                    </span>
                    <span className="block text-[11px] italic text-muted">
                      {r.scientificName}
                    </span>
                  </span>
                  <ConservationBadge code={r.conservation} />
                </summary>
                <div className="border-t border-line/60 px-4 py-3">
                  <p className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                    Rincian skor
                  </p>
                  <ul className="mt-1.5 space-y-1.5">
                    {r.factors.map((f) => (
                      <li
                        key={f.label}
                        className="flex gap-2 text-[11px] leading-snug"
                      >
                        <span className="w-8 shrink-0 text-right font-mono font-bold text-deep">
                          +{f.points}
                        </span>
                        <span>
                          <strong className="text-deep">{f.label}</strong>
                          <span className="block text-muted">{f.why}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 border-t border-line/50 pt-1.5 text-[10px] italic text-muted">
                    {r.isEstimate
                      ? "Estimasi heuristik — bukan penilaian IUCN. "
                      : ""}
                    {r.note}
                  </p>
                  <Link
                    href={`/kitab/${r.id}`}
                    className="mt-2 inline-block text-[11px] font-extrabold text-leaf underline underline-offset-2"
                  >
                    Buka monograf →
                  </Link>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>

      {/* ── What we would lose ───────────────────────────────────────── */}
      <section aria-labelledby="kehilangan">
        <SectionHeading
          eyebrow="Dampak ke kitab"
          title={`${losses.length} resep bergantung pada spesies berisiko`}
          description="Resep ini memakai sedikitnya satu bahan yang berisiko kritis atau tinggi. Bila bahan itu hilang, resepnya menjadi catatan sejarah saja."
        />
        <h2 id="kehilangan" className="sr-only">
          Resep terdampak
        </h2>

        {/* An empty list is a coverage fact, not a clean bill of health. */}
        <div className="mb-3 rounded-card border border-line/70 bg-white p-3.5">
          <p className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
            Seberapa jauh korpus bisa diukur
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              {
                v: `${cov.fullyLinked}/${cov.totalRecipes}`,
                l: "resep tertaut penuh",
              },
              { v: cov.partlyLinked, l: "resep bertaut sebagian" },
              { v: cov.linkedSpecies, l: "spesies terpakai" },
              { v: cov.unlinkedSpecies, l: "spesies belum masuk resep" },
            ].map((x) => (
              <div key={x.l} className="rounded-lg bg-cream/70 px-2.5 py-1.5">
                <p className="font-mono text-sm font-extrabold tabular-nums text-deep">
                  {x.v}
                </p>
                <p className="text-[9px] font-bold tracking-wide text-muted uppercase">
                  {x.l}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            {cov.unlinkedSpecies} dari {rows.length} spesies di register belum
            dipakai satu resep pun, sehingga tekanan panennya tidak dapat diukur
            dari korpus — termasuk <strong>cendana</strong>, satu-satunya
            spesies berstatus <strong>VU</strong> di sini. Daftar di bawah{" "}
            <em>tidak dapat melihat</em> dampaknya; itu bukan bukti bahwa
            dampaknya tidak ada. {cov.partlyLinked} resep juga menyebut sebagian
            bahan sebagai teks bebas tanpa id spesies, sehingga tidak dapat
            dilacak.
          </p>
        </div>

        {losses.length === 0 ? (
          <p className="rounded-card border border-dashed border-line bg-white/60 p-6 text-center text-[12px] text-muted">
            Tidak ada resep yang seluruh bahannya berasal dari spesies berisiko
            tinggi. Ketergantungan penuh akan muncul di sini bila itu berubah.
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {losses.map((l) => {
              const m = getManuscript(l.manuscriptId);
              return (
                <li key={l.recipeId}>
                  <Link
                    href={`/resep/${l.recipeId}`}
                    className="group flex items-start justify-between gap-3 rounded-card border border-line/80 bg-white px-3.5 py-3 transition hover:border-danger/40 hover:shadow-card"
                  >
                    <span className="min-w-0">
                      <span className="block text-[13px] font-extrabold text-deep group-hover:text-danger">
                        {l.title}
                      </span>
                      <span className="block text-[11px] text-muted">
                        {m?.title}
                      </span>
                      <span className="mt-0.5 block text-[10px] font-bold text-danger">
                        {l.atRiskIngredients.length}/{l.linkedIngredients} bahan
                        berisiko
                      </span>
                    </span>
                    <span
                      className={`nf-badge shrink-0 ${
                        l.dependency === "penuh"
                          ? "bg-danger text-white"
                          : "bg-warn-soft text-warn"
                      }`}
                    >
                      {l.dependency === "penuh" ? "Penuh" : "Sebagian"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ── Policy asks ──────────────────────────────────────────────── */}
      <section
        aria-labelledby="tindakan"
        className="rounded-card border border-line/70 bg-cream/70 p-4 md:p-5"
      >
        <SectionHeading
          eyebrow="Yang bisa dilakukan"
          title="Tiga tindakan yang mendesak"
        />
        <ol className="space-y-3">
          {[
            {
              n: "01",
              t: "Sertifikasi legalitas untuk cendana dan anggrek bulan",
              d: "Keduanya dilindungi dan/atau masuk CITES. Tanpa rantai kustodi yang dapat diaudit, permintaan pasar akan tetap dipenuhi dari panen liar.",
            },
            {
              n: "02",
              t: "Bank plasma nutfah untuk spesies endemik",
              d: "Spesies dengan sebaran sempit paling rentan. Koleksi ex-situ di kebun raya dan bank benih daerah harus diprioritaskan sebelum populasi liar menyusut.",
            },
            {
              n: "03",
              t: "Substitusi berbasis korpus",
              d: "Bila sebuah spesies berisiko, resep yang memakainya dapat dialihkan ke spesies sejenis yang berlimpah — tetapi hanya dengan uji fitokimia, bukan sekadar kemiripan nama.",
            },
          ].map((x) => (
            <li key={x.n} className="flex gap-3">
              <span className="font-mono text-[11px] font-extrabold text-teal-deep">
                {x.n}
              </span>
              <div>
                <p className="text-[13px] font-extrabold text-deep">{x.t}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                  {x.d}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/kitab" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Monograf flora
        </Link>
        <Link href="/lahan" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Praktik lahan
        </Link>
        <Link href="/riset" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Penelusuran sumber
        </Link>
      </div>
    </div>
  );
}
