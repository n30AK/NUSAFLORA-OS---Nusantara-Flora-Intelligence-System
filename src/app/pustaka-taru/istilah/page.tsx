import type { Metadata } from "next";
import Link from "next/link";
import { HEALER_TERMS, NAME_RATIONALE } from "@/lib/codex/healer-terms";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { FLORA } from "@/lib/codex/flora";

export const metadata: Metadata = {
  title: "Sebutan Pengobat Nusantara — Sebelum Kata 'Tabib'",
  description:
    "Walyan, acaraki, balian usada, sanro pabbura, Tabib Diraja: sebutan ahli pengobatan di kerajaan Nusantara, per wilayah dan per zaman, beserta sumbernya.",
};

export default function IstilahPengobatPage() {
  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { href: "/pustaka-taru", label: "Pustaka Taru" },
          { label: "Istilah pengobat" },
        ]}
      />

      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Catatan nama
        </p>
        <h1 className="text-balance text-2xl font-extrabold text-deep md:text-3xl">
          Sebutan ahli pengobatan di kerajaan Nusantara
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Sebelum ada kata &ldquo;dokter&rdquo;, sebelum &ldquo;tenaga
          kesehatan&rdquo;, dan sebelum kata &ldquo;tabib&rdquo; sempat dominan
          — kepulauan ini sudah punya banyak nama untuk orang yang mengobati.
          Nama-namanya berbeda per wilayah, dan perbedaannya bukan sinonim
          belaka.
        </p>
      </header>

      {/* ── Kenapa halaman ini ada ─────────────────────────────────── */}
      <section className="rounded-card border-2 border-deep/25 bg-deep p-4 text-white md:p-5">
        <p className="text-[11px] font-extrabold tracking-[0.16em] text-teal-deep uppercase">
          Kenapa halaman ini ada
        </p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-white/85">
          Pendamping aplikasi ini bernama{" "}
          <strong className="text-white">{NAME_RATIONALE.name}</strong>.
          Pertanyaan yang wajar: kalau kata &ldquo;tabib&rdquo; tidak dipakai,
          apa yang seharusnya dipakai? Jawabannya tidak tunggal — dan itu
          sendiri adalah temuan.
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {NAME_RATIONALE.parts.map((p) => (
            <span
              key={p.word}
              className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-[11px]"
            >
              <strong className="text-teal-deep">{p.word}</strong>{" "}
              <span className="text-white/80">— {p.gloss}</span>
              <span className="block text-[10px] text-white/55">{p.root}</span>
            </span>
          ))}
        </div>
        <p className="mt-2.5 text-[11px] leading-relaxed text-white/70">
          {NAME_RATIONALE.why}
        </p>
      </section>

      {/* ── Satu fakta yang mengubah kata kunci ────────────────────── */}
      <section className="rounded-card border border-line/70 bg-white p-4">
        <h2 className="text-sm font-extrabold text-deep">
          &ldquo;Tabib&rdquo; ternyata bukan kata Nusantara
        </h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
          Ia diserap dari bahasa Arab <em>ṭabīb</em> — praktisi ilmu{" "}
          <em>ṭibb</em>. Kata ini bertahan sebagai istilah resmi sampai
          pertengahan abad ke-20, lalu digantikan &ldquo;dokter&rdquo;. Artinya:
          ketika kita memakai kata itu untuk menyebut pengobat kerajaan
          Nusantara, kita sebenarnya memakai lapisan kosakata yang{" "}
          <em>lebih muda</em> daripada prasasti-prasasti yang menyebut{" "}
          <em>walyan</em> dan <em>acaraki</em>.
        </p>
      </section>

      {/* ── Tabel per wilayah ──────────────────────────────────────── */}
      {HEALER_TERMS.map((g) => (
        <section key={g.region} aria-labelledby={`r-${g.region}`}>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-b border-line/70 pb-1.5">
            <h2
              id={`r-${g.region}`}
              className="text-base font-extrabold text-deep"
            >
              {g.region}
            </h2>
            <p className="font-mono text-[10px] font-bold tracking-wide text-teal-deep uppercase">
              {g.era}
            </p>
          </div>
          <p className="mb-2.5 max-w-3xl text-[12px] leading-relaxed text-muted">
            {g.intro}
          </p>

          <ul className="space-y-1.5">
            {g.terms.map((t) => (
              <li
                key={t.term}
                className="rounded-card border border-line/80 bg-white p-3 md:grid md:grid-cols-[minmax(0,13rem)_1fr] md:gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-extrabold text-deep">
                    {t.term}
                  </p>
                  <p className="text-[10px] font-bold tracking-wide text-muted uppercase">
                    {t.origin}
                  </p>
                </div>
                <div className="mt-1 min-w-0 md:mt-0">
                  <p className="text-[12px] leading-relaxed text-ink/85">
                    {t.role}
                  </p>
                  {t.note ? (
                    <p className="mt-1 text-[11px] leading-relaxed text-muted">
                      {t.note}
                    </p>
                  ) : null}
                  <p className="mt-1.5 border-t border-line/50 pt-1 text-[10px] leading-snug text-muted/85">
                    <span className="font-bold text-deep/70">Sumber:</span>{" "}
                    {t.source}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {/* ── Batas kejujuran ────────────────────────────────────────── */}
      <section className="rounded-card border border-warn/40 bg-warn-soft/40 p-4">
        <h2 className="text-[12px] font-extrabold text-deep">
          Batas halaman ini
        </h2>
        <ul className="mt-1.5 space-y-1.5">
          {[
            "Ini bukan bagian dari registri sitasi Codex. Setiap entri menyebut sumbernya, tetapi belum melalui pemeriksaan satu per satu yang sama dengan monograf.",
            "Peran-peran ini tidak setara dengan dokter. Sebagian besar mencampur ramuan, ritual, dan kepercayaan; memisahkannya menjadi 'ahli herbal murni' akan memutarbalikkan apa yang sebenarnya mereka lakukan.",
            "Daftar ini tidak lengkap. Nusantara punya ratusan sebutan lokal — dukun, datu, bissu, sando, dll. — dan kami tidak mengklaim sudah menuntaskannya.",
          ].map((x) => (
            <li
              key={x}
              className="flex gap-1.5 text-[11px] leading-relaxed text-amber-950"
            >
              <span aria-hidden="true">·</span>
              <span>{x}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link
          href="/pustaka-taru"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          ← Pustaka Taru
        </Link>
        <Link href="/naskah" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Sepuluh naskah
        </Link>
        <Link href="/kitab" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Kitab {FLORA.length} spesies
        </Link>
      </div>
    </div>
  );
}
