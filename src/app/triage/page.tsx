import type { Metadata } from "next";
import Link from "next/link";
import { TRIAGE_NODES, type PatientGroup } from "@/lib/agents/triage";
import { triage } from "@/lib/agents/triage";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Triage Gejala — Tanda Bahaya Dulu",
  description:
    "Pohon keputusan gejala yang menampilkan tanda bahaya sebelum resep tradisional. Alat literasi, bukan diagnosis.",
};

type SP = Promise<{ g?: string; grup?: string }>;

const GROUPS: { id: PatientGroup; label: string }[] = [
  { id: "dewasa", label: "Dewasa" },
  { id: "anak", label: "Anak" },
  { id: "bayi", label: "Bayi <6 bln" },
  { id: "hamil", label: "Hamil" },
];

export default async function TriagePage({
  searchParams,
}: {
  searchParams: SP;
}) {
  const sp = await searchParams;
  const symptom = sp.g ?? "";
  const group = (GROUPS.find((x) => x.id === sp.grup)?.id ??
    "dewasa") as PatientGroup;
  const result = symptom ? triage(symptom, group) : null;

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Triage Gejala" }]}
      />

      <ModuleHeader
        hero="konservasi"
        eyebrow="Keselamatan lebih dulu"
        title="Triage gejala"
        tone="danger"
        stats={[
          {
            value: TRIAGE_NODES.length,
            label: "Gejala",
            hint: "bercabang, bukan kuis",
          },
          { value: "0", label: "Resep di awal", hint: "bahaya dulu" },
          { value: "0", label: "Diagnosis", hint: "bukan alat medis" },
          { value: "119", label: "Darurat", hint: "bila ragu" },
        ]}
      >
        Sebutkan keluhan Anda. Halaman ini menampilkan{" "}
        <strong className="text-white">tanda bahaya</strong> lebih dulu —
        sebelum satu resep pun. Itu urutan yang benar, dan sebagian besar
        aplikasi kesehatan membaliknya.
      </ModuleHeader>

      {/* ── Emergency strip, always visible ──────────────────────────── */}
      <a
        href="tel:119"
        className="flex items-center justify-between gap-3 rounded-card border-2 border-danger/40 bg-danger-soft px-4 py-3"
      >
        <span>
          <span className="block text-sm font-extrabold text-danger">
            Darurat? Telepon 119
          </span>
          <span className="block text-[11px] text-danger/80">
            Kegawatan, keracunan, gigitan ular — jangan menunggu halaman ini.
          </span>
        </span>
        <span
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-danger text-lg text-white"
        >
          ☎
        </span>
      </a>

      {/* ── Symptom picker ───────────────────────────────────────────── */}
      <section aria-labelledby="pilih">
        <h2
          id="pilih"
          className="mb-2 text-[11px] font-extrabold tracking-[0.16em] text-deep uppercase"
        >
          1 · Pilih keluhan
        </h2>
        <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {TRIAGE_NODES.map((n) => (
            <li key={n.id}>
              <Link
                href={`/triage?g=${encodeURIComponent(n.symptom)}&grup=${group}`}
                className={`block rounded-xl border px-3 py-2.5 transition ${
                  symptom === n.symptom
                    ? "border-deep bg-deep text-white"
                    : "border-line bg-white text-deep hover:border-leaf/50"
                }`}
              >
                <span className="block text-[13px] font-bold">{n.symptom}</span>
                <span
                  className={`block text-[10px] ${
                    symptom === n.symptom ? "text-white/60" : "text-muted"
                  }`}
                >
                  {n.redFlags.length} tanda bahaya
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="grup">
        <h2
          id="grup"
          className="mb-2 text-[11px] font-extrabold tracking-[0.16em] text-deep uppercase"
        >
          2 · Siapa yang mengeluh
        </h2>
        <ul className="flex flex-wrap gap-1.5">
          {GROUPS.map((g) => (
            <li key={g.id}>
              <Link
                href={`/triage?${symptom ? `g=${encodeURIComponent(symptom)}&` : ""}grup=${g.id}`}
                aria-current={group === g.id ? "page" : undefined}
                className={`rounded-pill border px-3.5 py-1.5 text-xs font-bold transition ${
                  group === g.id
                    ? "border-deep bg-deep text-white"
                    : "border-line bg-white text-deep"
                }`}
              >
                {g.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Result ───────────────────────────────────────────────────── */}
      {result ? (
        <section aria-labelledby="hasil" className="space-y-4">
          <h2
            id="hasil"
            className="text-[11px] font-extrabold tracking-[0.16em] text-deep uppercase"
          >
            3 · Hasil
          </h2>

          {/* RED FLAGS — mandatory, first, non-collapsible */}
          <div
            role="alert"
            className="overflow-hidden rounded-card border-2 border-danger/50"
          >
            <div className="bg-danger px-4 py-2.5 text-white">
              <p className="text-[11px] font-extrabold tracking-[0.16em] uppercase">
                Tanda bahaya — baca ini dulu
              </p>
            </div>
            <ul className="divide-y divide-line/60 bg-white">
              {result.redFlags.map((f) => (
                <li key={f.sign} className="px-4 py-3">
                  <p className="text-[13px] font-extrabold leading-snug text-deep">
                    {f.sign}
                  </p>
                  <p className="mt-1 text-[12px] leading-snug text-ink/85">
                    <strong className="text-danger">Artinya:</strong> {f.means}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-snug text-ink/85">
                    <strong className="text-deep">Lakukan:</strong> {f.action}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-muted">
                    Dasar: {f.basis}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {/* Blocked for this group */}
          {result.blocked ? (
            <div className="rounded-card border-2 border-warn/50 bg-warn-soft/50 p-4">
              <p className="text-sm font-extrabold text-deep">
                <span aria-hidden="true">⛔</span> Resep disembunyikan untuk
                kelompok ini
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
                {result.advice}
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-card border border-line/70 bg-white p-4">
                <p className="text-[11px] font-extrabold tracking-[0.16em] text-leaf uppercase">
                  Nasihat umum
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink/85">
                  {result.advice}
                </p>
              </div>

              <div>
                <h3 className="mb-2 text-[13px] font-extrabold text-deep">
                  Resep korpus untuk keluhan yang sama ({result.recipes.length})
                </h3>
                {result.recipes.length === 0 ? (
                  <p className="rounded-card border border-dashed border-line bg-white/60 p-4 text-[12px] text-muted">
                    Korpus belum punya resep terkurasi untuk keluhan ini. Kami
                    tidak akan mengarang satu.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {result.recipes.map((r) => (
                      <li key={r.id}>
                        <Link
                          href={`/resep/${r.id}`}
                          className="group flex items-start justify-between gap-3 rounded-xl border border-line/80 bg-white px-3.5 py-3 transition hover:border-leaf/50 hover:shadow-card"
                        >
                          <span className="min-w-0">
                            <span className="block text-[13px] font-extrabold text-deep group-hover:text-leaf">
                              {r.title}
                            </span>
                            <span className="block text-[11px] leading-snug text-muted">
                              {r.indication}
                            </span>
                          </span>
                          <span className="shrink-0 text-[10px] font-bold text-leaf">
                            Buka →
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}

          <p className="rounded-card border border-line/70 bg-cream/70 p-3.5 text-[11px] leading-relaxed text-muted">
            {result.disclaimer}
          </p>
        </section>
      ) : (
        <SectionHeading
          eyebrow="Menunggu"
          title="Pilih keluhan di atas"
          description="Setelah memilih, Anda akan melihat tanda bahaya dan daftar resep korpus yang relevan."
        />
      )}

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/resep" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Semua resep
        </Link>
        <Link
          href="/interaksi"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Cek interaksi obat
        </Link>
        <Link href="/saya" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Metodologi
        </Link>
      </div>
    </div>
  );
}
