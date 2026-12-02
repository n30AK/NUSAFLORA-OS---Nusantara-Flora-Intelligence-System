import type { Metadata } from "next";
import Link from "next/link";
import {
  auditCoverage,
  corpusGapReport,
  SURFACES,
} from "@/lib/agents/coverage";
import { SOCIAL_INTENTS } from "@/lib/agents/intents";
import { companionCoverage } from "@/lib/agents/companion";
import { Breadcrumb } from "@/components/codex/Breadcrumb";

export const metadata: Metadata = {
  title: "Cakupan Pengetahuan Pustaka Taru — Diukur, Bukan Diklaim",
  description:
    "Berapa persen isi aplikasi ini yang benar-benar dikenali Pustaka Taru? Halaman ini menghitungnya terbuka: mana yang terjangkau, mana yang sebagian, dan mana yang belum sama sekali.",
};

const REACH_STYLE: Record<string, { cls: string; label: string }> = {
  terjangkau: {
    cls: "bg-ok-soft text-green-900 border-ok/40",
    label: "Terjangkau",
  },
  sebagian: {
    cls: "bg-warn-soft text-amber-950 border-warn/40",
    label: "Sebagian",
  },
  belum: {
    cls: "bg-danger-soft text-red-950 border-danger/40",
    label: "Belum",
  },
};

export default function CakupanPage() {
  const r = auditCoverage();
  const corpus = companionCoverage();
  const gap = corpusGapReport();

  const groups = (["terjangkau", "sebagian", "belum"] as const).map((k) => ({
    key: k,
    items: SURFACES.filter((s) => s.reach === k),
  }));

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { href: "/pustaka-taru", label: "Pustaka Taru" },
          { label: "Cakupan" },
        ]}
      />

      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Audit terbuka
        </p>
        <h1 className="text-balance text-2xl font-extrabold text-deep md:text-3xl">
          Sudahkah ia menyerap seluruh isi aplikasi ini?
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          <strong className="text-deep">Belum.</strong> Dan halaman ini adalah
          alasan mengapa jawabannya tidak boleh berupa klaim. Angka di bawah
          dihitung dari daftar modul yang sebenarnya ada, bukan dari perkiraan.
        </p>
      </header>

      {/* ── The number ─────────────────────────────────────────────── */}
      <section className="rounded-card border-2 border-deep/25 bg-deep p-4 text-white md:p-5">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <div>
            <p className="font-mono text-4xl leading-none font-extrabold text-teal-deep tabular-nums">
              {r.terjangkau}
              <span className="text-xl text-white/50">/{r.total}</span>
            </p>
            <p className="mt-1 text-[10px] font-extrabold tracking-wide text-white/60 uppercase">
              Modul punya jalan masuk khusus
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl leading-none font-extrabold text-white tabular-nums">
              {r.percentReached}%
            </p>
            <p className="mt-1 text-[10px] font-extrabold tracking-wide text-white/60 uppercase">
              Tingkat jangkauan
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl leading-none font-extrabold text-warn tabular-nums">
              {r.belum}
            </p>
            <p className="mt-1 text-[10px] font-extrabold tracking-wide text-white/60 uppercase">
              Belum terjangkau
            </p>
          </div>
        </div>
        <p className="mt-3 border-t border-white/15 pt-2.5 text-[12px] leading-relaxed text-white/80">
          Artinya: dari {r.total} modul, {r.terjangkau} bisa dicapai lewat
          pertanyaan biasa. {r.sebagian} hanya tersentuh lewat pencarian umum,
          dan {r.belum} modul tidak dikenali sama sekali — Pustaka Taru bahkan
          tidak tahu modul itu ada. Angka ini sengaja bisa <em>turun</em> ketika
          modul baru ditambahkan tanpa disambungkan ke percakapan.
        </p>
      </section>

      {/* ── Corpus absorbed ────────────────────────────────────────── */}
      <section className="rounded-card border border-line/70 bg-white p-4">
        <h2 className="text-sm font-extrabold text-deep">
          Isi korpus sendiri: sudah terserap
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          Ini sumbu yang berbeda dari tabel di bawah. Isi korpus memang
          seluruhnya bisa dicari; yang belum merata adalah{" "}
          <em>modul aplikasi</em>nya.
        </p>
        <ul className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { v: corpus.species, l: "Spesies", h: "semua bisa dicari" },
            { v: corpus.recipes, l: "Resep", h: "judul & bahan" },
            { v: corpus.symptoms, l: "Simpul gejala", h: "tanda bahaya" },
            { v: r.socialIntents, l: "Pola sapaan", h: "sapaan & identitas" },
          ].map((x) => (
            <li
              key={x.l}
              className="rounded-lg border border-line/60 bg-cream/40 p-2.5"
            >
              <p className="font-mono text-lg font-extrabold text-deep tabular-nums">
                {x.v}
              </p>
              <p className="text-[10px] font-bold tracking-wide text-muted uppercase">
                {x.l}
              </p>
              <p className="mt-0.5 text-[10px] text-muted/80">{x.h}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Kesenjangan korpus: angka, bukan kesan ─────────────────── */}
      <section
        aria-labelledby="gap"
        className="rounded-card border border-line/70 bg-white p-4"
      >
        <h2 id="gap" className="text-sm font-extrabold text-deep">
          Kesenjangan korpus: {gap.curated} dari{" "}
          {gap.declared.toLocaleString("id-ID")} resep
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          Ini bukan perkiraan. Setiap naskah mendeklarasikan jumlah resepnya
          sendiri, dan halaman ini membagi yang sudah dikurasi dengan yang
          dideklarasikan. Hasilnya{" "}
          <strong className="text-deep">{gap.percent.toFixed(1)}%</strong> —
          bukan &ldquo;lebih dari seribu&rdquo;, yang terlalu kecil, dan bukan
          &ldquo;hampir lengkap&rdquo;, yang tidak benar.
        </p>
        <table className="mt-2.5 w-full border-collapse text-[11px]">
          <thead className="hidden sm:table-header-group">
            <tr className="border-b border-line text-left">
              <th className="pb-1 font-extrabold text-deep">Naskah</th>
              <th className="pb-1 text-right font-extrabold text-deep">
                Dideklarasikan
              </th>
              <th className="pb-1 text-right font-extrabold text-deep">
                Dikurasi
              </th>
              <th className="pb-1 text-right font-extrabold text-deep">
                Cakupan
              </th>
            </tr>
          </thead>
          <tbody>
            {gap.rows.map((r) => (
              <tr
                key={r.manuscriptId}
                className="border-b border-line/40 last:border-0"
              >
                <td className="py-1.5 pr-2">
                  <span className="block font-bold text-deep">
                    {r.manuscriptTitle}
                  </span>
                  <span className="text-[10px] text-muted sm:hidden">
                    {r.declared.toLocaleString("id-ID")} dideklarasikan ·{" "}
                    {r.curated} dikurasi
                  </span>
                </td>
                <td className="hidden py-1.5 text-right font-mono tabular-nums text-muted sm:table-cell">
                  {r.declared.toLocaleString("id-ID")}
                </td>
                <td className="hidden py-1.5 text-right font-mono tabular-nums text-deep sm:table-cell">
                  {r.curated}
                </td>
                <td className="py-1.5 text-right font-mono font-extrabold tabular-nums text-leaf">
                  {(r.ratio * 100).toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 border-t border-line/60 pt-2 text-[11px] leading-relaxed text-muted">
          Tiga naskah teratas memasok{" "}
          <strong className="text-deep">
            {(
              (gap.rows
                .slice(0, 3)
                .reduce((n, r) => n + r.declared - r.curated, 0) /
                (gap.declared - gap.curated)) *
              100
            ).toFixed(1)}
            %
          </strong>{" "}
          dari seluruh kesenjangan. Tujuh naskah lain tidak menyebut jumlah
          resep sama sekali — untuk itu tidak ada baris, karena angkanya tidak
          kami karang.
        </p>
      </section>

      {/* ── Per-module table ───────────────────────────────────────── */}
      {groups.map((g) => (
        <section key={g.key} aria-labelledby={`g-${g.key}`}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 id={`g-${g.key}`} className="text-sm font-extrabold text-deep">
              {REACH_STYLE[g.key]!.label} · {g.items.length} modul
            </h2>
          </div>
          <ul className="space-y-1.5">
            {g.items.map((s) => (
              <li
                key={s.route}
                className={`rounded-card border p-3 ${REACH_STYLE[s.reach]!.cls}`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <p className="text-[13px] font-extrabold">{s.name}</p>
                  <p className="font-mono text-[10px] break-all opacity-70">
                    {s.route}
                  </p>
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed opacity-85">
                  {s.content}
                </p>
                <p className="mt-1 border-t border-current/15 pt-1 text-[10px] leading-snug opacity-75">
                  {s.via}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {/* ── What it will never absorb ──────────────────────────────── */}
      <section className="rounded-card border border-danger/30 bg-danger-soft/30 p-4">
        <h2 className="text-[12px] font-extrabold text-red-950">
          Yang tidak akan pernah diserap
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-red-950/80">
          Bukan karena belum dikerjakan — karena memang di luar rancangan.
        </p>
        <ul className="mt-2 space-y-1.5">
          {r.gaps.map((g) => (
            <li
              key={g}
              className="flex gap-1.5 text-[11px] leading-relaxed text-red-950"
            >
              <span aria-hidden="true">·</span>
              <span>{g}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Social intents list ────────────────────────────────────── */}
      <section className="rounded-card border border-line/70 bg-white p-4">
        <h2 className="text-sm font-extrabold text-deep">
          Percakapan sehari-hari yang dikenali ({SOCIAL_INTENTS.length})
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          Sapaan dijawab hangat lalu{" "}
          <strong>dialihkan ke sesuatu yang nyata</strong>. Tidak ada jawaban
          yang berhenti di &ldquo;halo&rdquo; saja — dan tidak ada basa-basi
          palsu: ditanya kabar, ia tidak berpura-pura: jawabannya jujur dan
          langsung mengarah ke sesuatu yang bisa dibaca.
        </p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {SOCIAL_INTENTS.map((i) => (
            <li
              key={i.id}
              className="rounded-pill border border-line bg-cream px-2.5 py-1 text-[10px] font-bold text-deep"
            >
              {i.id}
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link
          href="/pustaka-taru"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          ← Coba tanya
        </Link>
        <Link
          href="/pustaka-taru/istilah"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Sebutan pengobat
        </Link>
        <Link href="/data" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Dataset terbuka
        </Link>
      </div>
    </div>
  );
}
