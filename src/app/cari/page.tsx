import type { Metadata } from "next";
import Link from "next/link";
import { cariKorpus, SARAN_KOSONG, type HasilJenis } from "@/lib/codex/cari";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { FLORA } from "@/lib/codex/flora";
import { RECIPES } from "@/lib/codex/recipes";
import { MANUSCRIPTS } from "@/lib/codex/manuscripts";

export const metadata: Metadata = {
  title: "Cari Korpus — Spesies, Resep, Naskah",
  description: `Pencarian di seluruh korpus NUSAFLORA: ${FLORA.length} spesies, ${RECIPES.length} resep, ${MANUSCRIPTS.length} naskah. Hasil menyebutkan di mana kata kunci ditemukan.`,
};

type SearchParams = Promise<{ q?: string }>;

const JENIS: Record<HasilJenis, { label: string; tone: string }> = {
  spesies: { label: "Spesies", tone: "bg-leaf/12 text-leaf" },
  resep: { label: "Resep", tone: "bg-gold/20 text-deep" },
  naskah: { label: "Naskah", tone: "bg-deep/10 text-deep" },
};

export default async function CariPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const hasil = query.length >= 3 ? cariKorpus(query) : [];

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Cari" }]}
      />

      <ModuleHeader
        hero="kitab"
        eyebrow="Seluruh korpus"
        title="Cari di korpus"
        stats={[
          {
            value: FLORA.length,
            label: "Spesies",
            hint: "nama lokal & ilmiah",
          },
          { value: RECIPES.length, label: "Resep", hint: "indikasi & bahan" },
          {
            value: MANUSCRIPTS.length,
            label: "Naskah",
            hint: "judul & wilayah",
          },
          {
            value: FLORA.length + RECIPES.length + MANUSCRIPTS.length,
            label: "Entri",
            hint: "dapat dicari",
          },
        ]}
      >
        Pencarian ini <strong className="text-white">tidak</strong> mengarang
        hasil: bila sebuah kata tidak ada di korpus, ia mengatakan tidak ada —
        dan menunjukkan pintu lain.
      </ModuleHeader>

      {/* ── Kotak pencarian: form GET biasa, berfungsi tanpa JavaScript ── */}
      <form
        action="/cari"
        method="get"
        role="search"
        className="flex flex-wrap gap-2"
      >
        <label htmlFor="q" className="sr-only">
          Kata kunci
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={query}
          placeholder="kunyit, demam, Serat Centhini, boreh…"
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 rounded-card border border-line bg-white px-3 text-[13px] text-ink placeholder:text-muted/60 focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/25"
        />
        <button
          type="submit"
          className="nf-btn-primary min-h-11 px-5 text-[13px]"
        >
          Cari
        </button>
      </form>

      {query.length > 0 && query.length < 3 && (
        <p className="rounded-card border border-warn/40 bg-warn-soft/40 p-3 text-[11px] text-amber-950">
          Kata kunci minimal tiga huruf. Dua huruf atau kurang akan mencocokkan
          hampir semuanya, dan hasil seperti itu tidak menolong siapa pun.
        </p>
      )}

      {query.length >= 3 && (
        <section aria-labelledby="hasil" aria-live="polite">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="hasil" className="text-sm font-extrabold text-deep">
              {hasil.length > 0
                ? `${hasil.length} hasil untuk “${query}”`
                : `Tidak ada hasil untuk “${query}”`}
            </h2>
            {hasil.length > 0 && (
              <Link
                href="/pustaka-taru"
                className="shrink-0 text-[11px] font-bold text-leaf underline-offset-2 hover:underline"
              >
                tanya Pustaka Taru →
              </Link>
            )}
          </div>

          {hasil.length === 0 ? (
            <div className="mt-3 space-y-3">
              <p className="rounded-card border border-line/80 bg-cream/70 p-3 text-[12px] leading-relaxed text-ink/85">
                Kata itu tidak ditemukan di korpus. Ini bukan kegagalan halaman
                — korpus ini memang terbatas pada {""}
                <strong className="text-deep">
                  naskah yang sudah dikurasi
                </strong>
                , dan sebagian besar naskah Nusantara belum masuk ke sini.
                Menampilkan hasil &ldquo;mirip&rdquo; yang tidak nyata hanya
                akan menutupi batas itu.
              </p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {SARAN_KOSONG.map((s) => (
                  <li key={s.href}>
                    <Link
                      href={s.href}
                      className="block rounded-card border border-line/80 bg-white p-3 transition hover:border-leaf/50 hover:bg-cream/60"
                    >
                      <p className="text-[12px] font-extrabold text-deep">
                        {s.t}
                      </p>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                        {s.d}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ul className="mt-2.5 space-y-1.5">
              {hasil.map((h) => (
                <li key={`${h.jenis}-${h.id}`}>
                  <Link
                    href={h.href}
                    className="flex items-start justify-between gap-3 rounded-card border border-line/80 bg-white p-3 transition hover:border-leaf/50 hover:bg-cream/60"
                  >
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-pill px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${JENIS[h.jenis].tone}`}
                        >
                          {JENIS[h.jenis].label}
                        </span>
                        <span className="text-[12px] font-extrabold text-deep">
                          {h.judul}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-[10.5px] text-muted">
                        {h.subjudul}
                      </span>
                      <span className="mt-1 block text-[9px] text-muted/80">
                        cocok pada: {h.cocokDi.join(" · ")}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="shrink-0 pt-0.5 text-[11px] text-leaf"
                    >
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {query.length === 0 && (
        <section aria-labelledby="mulai">
          <h2 id="mulai" className="text-sm font-extrabold text-deep">
            Mulai dari mana
          </h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {SARAN_KOSONG.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className="block rounded-card border border-line/80 bg-white p-3 transition hover:border-leaf/50 hover:bg-cream/60"
                >
                  <p className="text-[12px] font-extrabold text-deep">{s.t}</p>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                    {s.d}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/kitab" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Kitab
        </Link>
        <Link
          href="/pustaka-taru/cakupan"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Cakupan korpus
        </Link>
        <Link href="/arsip" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Arsip rujukan
        </Link>
      </div>
    </div>
  );
}
