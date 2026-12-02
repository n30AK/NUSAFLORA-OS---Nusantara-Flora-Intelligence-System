import type { Metadata } from "next";
import Link from "next/link";
import { STAGES, CHAIN_CAVEAT, stageProgress } from "@/lib/codex/trace-chain";
import { listBatches } from "@/lib/services/trace-service";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Lacak Asal — Tujuh Tahap Rantai Bukti",
  description:
    "Setiap tahap rantai pasok jamu: bukti yang harus ada, dokumen yang diminta regulator, siapa yang bertanggung jawab, dan di mana aplikasi ini berada.",
};

const STATUS_STYLE: Record<string, string> = {
  tercakup: "bg-ok-soft text-green-900",
  sebagian: "bg-warn-soft text-amber-900",
  "di luar cakupan": "bg-line/60 text-muted",
};

export default function LacakPage() {
  const p = stageProgress();
  const batches = listBatches();

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { href: "/toko", label: "Farm-to-Bottle" },
          { label: "Lacak Asal" },
        ]}
      />

      <ModuleHeader
        hero="default"
        eyebrow="Rantai bukti · 7 tahap"
        title="Lacak asal, tahap demi tahap"
        stats={[
          { value: 7, label: "Tahap", hint: "petani ke rak" },
          { value: p.tercakup, label: "Tercakup penuh", hint: "oleh aplikasi" },
          { value: p.sebagian, label: "Sebagian", hint: "hanya tersentuh" },
          {
            value: p["di luar cakupan"],
            label: "Di luar cakupan",
            hint: "dinyatakan terbuka",
          },
        ]}
      >
        Rantai dari petani ke rak terdiri dari tujuh tahap. Untuk setiap tahap,
        halaman ini menyebutkan bukti yang harus ada, dokumen yang benar-benar
        diminta regulator, siapa yang bertanggung jawab, dan bagaimana catatan
        itu biasanya gagal.
      </ModuleHeader>

      <div className="rounded-card border-2 border-warn/40 bg-warn-soft/40 p-4">
        <p className="text-[12px] font-extrabold text-deep">
          Baca ini sebelum menelusuri
        </p>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
          {CHAIN_CAVEAT}
        </p>
      </div>

      {/* ── Vertical chain ──────────────────────────────────────────── */}
      <section aria-labelledby="tahapan">
        <SectionHeading
          eyebrow="Urutan"
          title="Tujuh tahap, dari hulu ke hilir"
          description="Buka tiap tahap untuk melihat bukti, dokumen, penanggung jawab, dan titik gagalnya."
        />
        <h2 id="tahapan" className="sr-only">
          Tahapan
        </h2>

        <ol className="relative space-y-2.5">
          {STAGES.map((s, i) => (
            <li key={s.id} className="relative">
              {i < STAGES.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute left-[1.35rem] top-12 bottom-0 w-0.5 bg-line"
                />
              ) : null}
              <details className="group relative rounded-card border border-line/80 bg-white">
                <summary className="flex cursor-pointer items-start gap-3 p-3.5">
                  <span
                    aria-hidden="true"
                    className="relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-gold/50 bg-cream text-lg"
                  >
                    {s.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] font-extrabold text-teal-deep">
                        {String(s.order).padStart(2, "0")}
                      </span>
                      <span className="text-[13px] font-extrabold text-deep">
                        {s.label}
                      </span>
                      <span
                        className={`rounded-pill px-1.5 py-0.5 text-[8px] font-extrabold uppercase ${STATUS_STYLE[s.status]}`}
                      >
                        {s.status}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                      {s.what}
                    </span>
                  </span>
                </summary>

                <div className="border-t border-line/60 px-3.5 pb-3.5 pt-3">
                  <p className="rounded-lg bg-cream/70 p-2.5 text-[11px] leading-relaxed text-ink/85">
                    <strong className="text-deep">
                      Mengapa tahap ini ada:
                    </strong>{" "}
                    {s.why}
                  </p>

                  <p className="mt-3 text-[9px] font-extrabold tracking-wide text-muted uppercase">
                    Bukti yang harus ada
                  </p>
                  <ul className="mt-1.5 space-y-2">
                    {s.requirements.map((r) => (
                      <li
                        key={r.evidence}
                        className="rounded-lg border border-line/60 p-2.5"
                      >
                        <p className="text-[11px] font-bold leading-snug text-deep">
                          {r.evidence}
                        </p>
                        <dl className="mt-1 grid gap-1 text-[10px] sm:grid-cols-3">
                          <div>
                            <dt className="text-muted">Dokumen</dt>
                            <dd className="font-semibold text-ink/85">
                              {r.document}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted">Penanggung jawab</dt>
                            <dd className="font-semibold text-ink/85">
                              {r.accountable}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted">Titik gagal</dt>
                            <dd className="font-semibold text-danger/90">
                              {r.failureMode}
                            </dd>
                          </div>
                        </dl>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-3 text-[9px] font-extrabold tracking-wide text-muted uppercase">
                    Dasar hukum / standar
                  </p>
                  <ul className="mt-1 flex flex-wrap gap-1">
                    {s.basis.map((b) => (
                      <li
                        key={b}
                        className="rounded-pill bg-deep/5 px-2 py-0.5 text-[9px] font-bold text-deep"
                      >
                        {b}
                      </li>
                    ))}
                  </ul>

                  <p
                    className={`mt-3 rounded-lg p-2.5 text-[10px] leading-relaxed ${STATUS_STYLE[s.status]}`}
                  >
                    <strong>Status di aplikasi ini:</strong> {s.statusNote}
                  </p>
                </div>
              </details>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Batches ─────────────────────────────────────────────────── */}
      <section aria-labelledby="bets">
        <SectionHeading
          eyebrow="Contoh bets"
          title={`${batches.length} rantai bets ilustratif`}
          description="Data ini contoh untuk memperagakan mekanisme hash-chain — bukan catatan produksi nyata."
        />
        <h2 id="bets" className="sr-only">
          Bets
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {batches.map((b) => (
            <li
              key={b.batchId}
              className="rounded-card border border-line/80 bg-white p-3.5"
            >
              <p className="text-[13px] font-extrabold text-deep">
                {b.productName}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-muted">
                {b.batchId} · {b.steps.length} langkah
              </p>
              <Link
                href={`/toko/${b.batchId}`}
                className="mt-2 inline-block text-[11px] font-extrabold text-leaf underline underline-offset-2"
              >
                Buka rantai lengkap →
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/toko" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          ← Farm-to-Bottle
        </Link>
        <Link
          href="/sertifikasi"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Sertifikasi provenans
        </Link>
        <Link href="/data" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Ekspor data terbuka
        </Link>
      </div>
    </div>
  );
}
