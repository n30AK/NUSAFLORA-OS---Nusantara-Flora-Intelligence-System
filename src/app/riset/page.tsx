import type { Metadata } from "next";
import Link from "next/link";
import { corpusCompleteness, detectGaps } from "@/lib/agents/research-agent";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Antrean Penelusuran Sumber",
  description:
    "Daftar sumber yang sedang ditelusuri untuk menutup celah korpus. Tidak ada yang masuk ke kitab tanpa diperiksa kurator — rsetujuan kurator.",
};

export const dynamic = "force-dynamic";

export default async function RisetPage() {
  const completeness = corpusCompleteness();
  const gaps = detectGaps(24);

  return (
    <div className="space-y-7">
      <Breadcrumb items={[{ href: "/", label: "Beranda" }, { label: "Penelusuran Sumber" }]} />

      <header className="rounded-card border border-line/70 bg-deep nf-header-deep px-5 py-7 text-white md:px-8">
        <p className="mb-2 text-[10px] font-extrabold tracking-[0.3em] text-gold uppercase">
          Agen ke-11
        </p>
        <h1 className="text-balance text-2xl font-extrabold leading-tight md:text-[2rem]">
          Riset otonom, penerbitan manual
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75">
          Agen ini mencari literatur baru secara mandiri saat online, mengurutkannya menurut
          relevansi, dan menaruhnya di antrean. Kurator manusia yang memutuskan. Itulah sebabnya
          kitab ini bisa dikutip.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { v: completeness.totalCurated, l: "Resep terkurasi" },
            { v: completeness.totalDocumented.toLocaleString("id-ID"), l: "Resep terdokumentasi" },
            { v: completeness.pct !== null ? `${completeness.pct}%` : "—", l: "Kelengkapan" },
            { v: gaps.length, l: "Celah terdeteksi" },
          ].map((s) => (
            <div key={s.l} className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5">
              <p className="font-mono text-xl font-extrabold tabular-nums text-gold">{s.v}</p>
              <p className="text-[10px] font-bold tracking-wide text-white/60 uppercase">{s.l}</p>
            </div>
          ))}
        </div>
      </header>

      {/* ── The boundary, stated first ────────────────────────────────── */}
      <section aria-labelledby="batas" className="rounded-card border-2 border-gold/40 bg-gold-soft/20 p-4">
        <h2 id="batas" className="text-sm font-extrabold text-deep">
          Batas kewenangan agen — baca ini dulu
        </h2>
        <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-extrabold tracking-wide text-ok uppercase">Yang boleh</p>
            <ul className="mt-1 space-y-1">
              {[
                "Membaca metadata publik (Crossref, DOI, tahun, terbitan).",
                "Mendeteksi celah korpus dengan aturan yang selalu sama.",
                "Mengusulkan tier bukti beserta alasannya.",
                "Menulis laporan ke antrean untuk ditinjau.",
              ].map((t) => (
                <li key={t} className="flex gap-1.5 text-[12px] leading-snug text-ink/85">
                  <span aria-hidden="true" className="text-ok">✓</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[10px] font-extrabold tracking-wide text-danger uppercase">
              Yang tidak boleh
            </p>
            <ul className="mt-1 space-y-1">
              {[
                "Menulis resep baru ke dalam kitab.",
                "Mengubah status bukti sebuah klaim.",
                "Menerbitkan sitasi tanpa persetujuan kurator.",
                "Mengarang hasil ketika koneksi gagal.",
              ].map((t) => (
                <li key={t} className="flex gap-1.5 text-[12px] leading-snug text-ink/85">
                  <span aria-hidden="true" className="text-danger">✕</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── Completeness per manuscript ───────────────────────────────── */}
      <section aria-labelledby="kelengkapan">
        <SectionHeading
          eyebrow="Antrean kerja"
          title="Kelengkapan tiap kitab"
          description="Angka kiri adalah yang sudah kami buka dan kurasi. Angka kanan adalah yang disebut katalog naskah. Selisihnya adalah pekerjaan yang belum selesai — ditampilkan terbuka."
        />
        <h2 id="kelengkapan" className="sr-only">Kelengkapan naskah</h2>
        <ul className="space-y-2">
          {completeness.manuscripts
            .filter((m) => m.documented > 0 || m.curated > 0)
            .sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0))
            .map((m) => (
              <li key={m.id} className="rounded-xl border border-line/80 bg-white p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link
                    href={`/naskah/${m.id}`}
                    className="text-[13px] font-extrabold text-deep hover:text-leaf"
                  >
                    {m.title}
                  </Link>
                  <p className="font-mono text-[11px] tabular-nums text-muted">
                    {m.curated} / {m.documented.toLocaleString("id-ID")}
                    {m.pct !== null ? ` · ${m.pct}%` : " · jumlah tak tercatat"}
                  </p>
                </div>
                {m.documented > 0 ? (
                  <div
                    role="progressbar"
                    aria-valuenow={m.pct ?? 0}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Kelengkapan ${m.title}`}
                    className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"
                  >
                    <div
                      className={`h-full rounded-full ${
                        (m.pct ?? 0) >= 50 ? "bg-ok" : (m.pct ?? 0) >= 15 ? "bg-warn" : "bg-danger"
                      }`}
                      style={{ width: `${Math.max(m.pct ?? 0, 0.5)}%` }}
                    />
                  </div>
                ) : null}
              </li>
            ))}
        </ul>
      </section>

      {/* ── Detected gaps ─────────────────────────────────────────────── */}
      <section aria-labelledby="celah">
        <SectionHeading
          eyebrow="Deteksi yang dapat diulang"
          title={`${gaps.length} celah yang bisa ditindaklanjuti`}
          description="Setiap celah menyertakan kueri yang akan dijalankan agen. Tidak ada hasil yang ditampilkan di sini sampai kurator menjalankan peninjauan."
        />
        <h2 id="celah" className="sr-only">Daftar celah</h2>
        <ul className="space-y-2">
          {gaps.map((g) => (
            <li key={`${g.kind}-${g.subject}`} className="rounded-xl border border-line/80 bg-white p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-extrabold text-deep">{g.label}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted">{g.why}</p>
                </div>
                <span className="nf-badge shrink-0 bg-line/50 text-deep">
                  {g.kind === "species_without_peer_review"
                    ? "Belum ada sumber sejawat"
                    : "Naskah masih tipis"}
                </span>
              </div>
              <p className="mt-2 rounded bg-deep/95 px-2.5 py-1.5 font-mono text-[10px] text-white/80">
                {g.query}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── How to run it ─────────────────────────────────────────────── */}
      <section aria-labelledby="menjalankan" className="rounded-card border border-line/70 bg-white p-4">
        <h2 id="menjalankan" className="text-sm font-extrabold text-deep">
          Menjalankan agen
        </h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          Agen berjalan saat diminta, bukan sebagai proses latar yang terus menghabiskan kuota.
          Endpoint-nya mengembalikan proposal; tidak ada yang menyentuh korpus.
        </p>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-deep p-3 text-[10px] leading-relaxed text-white/80">
{`# jalankan deteksi celah + pencarian literatur
curl -X POST /api/research -H 'Content-Type: application/json' \\
     -d '{"online": false, "maxGaps": 5}'

# hasil: { online, proposals[], checkedQueries, note }
# setiap proposal berstatus "proposal" sampai kurator memutuskan`}
        </pre>
        <a
          href="/api/research?gaps=1"
          className="mt-2 inline-flex text-xs font-extrabold text-leaf underline underline-offset-2"
        >
          Lihat daftar celah sebagai JSON →
        </a>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/resep" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Resep & ramuan
        </Link>
        <Link href="/naskah" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Perpustakaan naskah
        </Link>
        <Link href="/saya" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Metodologi
        </Link>
      </div>
    </div>
  );
}
