import type { Metadata } from "next";
import Link from "next/link";
import { getCodexSummary, MANUSCRIPTS, RECIPES, getCitations } from "@/lib/codex";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import {
  DataSourceNote,
  SectionHeading,
  StatTile,
} from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Naskah Nusantara — Perpustakaan Digital",
  description:
    "Sepuluh naskah pengobatan Nusantara: Serat Centhini, Serat Kawruh, lontar usada Bali, Kitab Tibb Melayu, dan herbarium kolonial.",
};

const KIND_LABEL: Record<string, string> = {
  "sastra-ensiklopedia": "Sastra-ensiklopedia",
  "primbon-jampi": "Primbon jampi",
  "lontar-usada": "Lontar usada",
  "kitab-tibb": "Kitab tibb",
  lontara: "Lontara",
  "herbarium-kolonial": "Herbarium kolonial",
};

export default async function NaskahPage() {
  const summary = await getCodexSummary();
  const totalRecipes = MANUSCRIPTS.reduce((sum, m) => sum + (m.recipeCount ?? 0), 0);

  return (
    <div className="space-y-7">
      <Breadcrumb items={[{ href: "/", label: "Beranda" }, { label: "Naskah" }]} />

      <header className="nf-header-deep rounded-card border border-line/70 bg-gradient-to-br from-deep via-deep to-leaf/90 px-5 py-7 text-white md:px-8 md:py-9">
        <p className="mb-2 text-[10px] font-extrabold tracking-[0.3em] text-gold uppercase">
          Perpustakaan Naskah
        </p>
        <h1 className="text-balance text-2xl font-extrabold leading-tight md:text-[2.1rem]">
          Sepuluh naskah, seribu tahun pengetahuan
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75">
          Dari Serat Centhini yang ditulis di Surakarta hingga lontar usada Bali dan
          herbarium Rumphius di Ambon. Kami menampilkan kutipan dengan hormat — termasuk
          pengakuan atas naskah yang masih dianggap sakral dan tidak boleh dibaca bebas.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { v: summary.manuscripts, l: "Naskah dalam korpus" },
            { v: summary.manuscripts_digitized, l: "Sudah digitalisasi" },
            { v: totalRecipes.toLocaleString("id-ID"), l: "Resep disebut naskah" },
            { v: summary.citations, l: "Sitasi pendukung" },
          ].map((s) => (
            <div key={s.l} className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5">
              <p className="font-mono text-xl font-extrabold tabular-nums text-gold">{s.v}</p>
              <p className="text-[10px] font-bold tracking-wide text-white/60 uppercase">{s.l}</p>
            </div>
          ))}
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionHeading
          eyebrow="Koleksi"
          title="Katalog naskah"
          description="Klik satu naskah untuk membaca profil, konteks, dan resep yang dikutip darinya."
        />
        <DataSourceNote source={summary.source} />
      </div>

      <ul className="space-y-3">
        {MANUSCRIPTS.map((m, i) => {
          const cited = RECIPES.filter((r) => r.manuscriptId === m.id).length;
          return (
            <li key={m.id}>
              <Link
                href={`/naskah/${m.id}`}
                className="group grid gap-4 rounded-card border border-line/80 bg-white p-4 transition hover:border-leaf/50 hover:shadow-card sm:grid-cols-[auto_1fr_auto] sm:items-start"
              >
                <div
                  aria-hidden="true"
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-cream font-serif text-lg font-bold text-deep"
                >
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <h3 className="text-[15px] font-extrabold text-deep group-hover:text-leaf">
                      {m.title}
                    </h3>
                    <span className="nf-badge bg-line/50 text-deep">
                      {KIND_LABEL[m.kind] ?? m.kind}
                    </span>
                    {m.digitized ? (
                      <span className="nf-badge bg-ok-soft text-ok">Digital</span>
                    ) : (
                      <span className="nf-badge bg-warn-soft text-warn">Terbatas</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {m.era}
                    {m.yearApprox ? ` · ± ${m.yearApprox}` : ""} · {m.language} ·{" "}
                    {m.originRegion}
                  </p>
                  <p className="mt-2 text-[13px] leading-relaxed text-ink/80">{m.summary}</p>
                  <p className="mt-2 text-[11px] text-muted">
                    <span className="font-bold text-deep">Kustodian:</span> {m.custodian} ·{" "}
                    <span className="font-bold text-deep">Akses:</span> {m.accessNote}
                  </p>
                </div>
                <div className="shrink-0 text-left sm:text-right">
                  {m.recipeCount ? (
                    <p className="font-mono text-lg font-extrabold tabular-nums text-leaf">
                      {m.recipeCount.toLocaleString("id-ID")}
                    </p>
                  ) : (
                    <p className="font-mono text-lg font-extrabold text-muted">—</p>
                  )}
                  <p className="text-[10px] font-bold tracking-wide text-muted uppercase">
                    resep disebut
                  </p>
                  {cited > 0 ? (
                    <p className="mt-1 text-[11px] font-bold text-gold">{cited} terkutip di sini</p>
                  ) : null}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="catatan-metode">
        <SectionHeading
          eyebrow="Kejujuran data"
          title="Yang kami catat sebagai diperdebatkan"
          description="Sejarah lisan dan filologi jarang memberi satu angka tunggal. Kami menampilkan rentang, bukan memilih yang paling dramatis."
        />
        <h2 id="catatan-metode" className="sr-only">
          Catatan metode
        </h2>
        <div className="space-y-2">
          {[
            {
              t: "Jumlah resep Serat Kawruh",
              d: "Sumber menyebut 1.166 hingga 1.734 ramuan; kami memakai 1.166 (922 ramuan + 244 rajah/mantra) dan menandainya sebagai rentang.",
            },
            {
              t: "Tarikh Serat Kawruh",
              d: "Disebut 1831, 1833, dan 1858 oleh sumber berbeda. Rentang ini ditampilkan sebagai ketidakpastian, bukan fakta tunggal.",
            },
            {
              t: "Lontar usada Bali",
              d: "Sebagian lontar masih dianggap sakral. Kami mencantumkan naskahnya tanpa menyalin isi ritual yang tidak boleh dipublikasikan.",
            },
            {
              t: "Herbarium kolonial",
              d: "Rumphius dan van Reede adalah sumber botani penting, tetapi juga produk kolonialisme. Dicatat sebagai Tier 3, bukan otoritas tunggal.",
            },
          ].map((n) => (
            <details key={n.t} className="rounded-xl border border-line/70 bg-white p-3">
              <summary className="cursor-pointer text-[13px] font-extrabold text-deep">
                {n.t}
              </summary>
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink/80">{n.d}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <StatTile value={summary.recipes} label="Resep terkurasi" hint="Bisa dibaca per naskah" href="/resep" />
        <StatTile value={summary.flora} label="Spesies tertaut" hint="Setiap resep terhubung ke monograf" href="/kitab" />
        <StatTile
          value={getCitations(["sukenti-2002", "utami-2019"]).length}
          label="Kajian etnobotani"
          hint="Sukenti 2002, Utami 2019"
        />
      </section>
    </div>
  );
}
