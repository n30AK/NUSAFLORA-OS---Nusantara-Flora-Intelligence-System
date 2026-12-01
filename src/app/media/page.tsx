import type { Metadata } from "next";
import Link from "next/link";
import { MEDIA_EXAMPLES, MEDIA_PRINCIPLES, evaluateMedia } from "@/lib/codex/media";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Media Komunitas — Foto, Video, Ilustrasi AI",
  description:
    "Galeri media partisipan: foto, video, dan kreasi AI. Semuanya berlabel ilustratif — tidak menaikkan status bukti apa pun, dan AI dilarang di jalur identifikasi.",
};

/** Contoh evaluasi nyata, supaya aturannya tidak cuma tertulis. */
const demoRejected = evaluateMedia({
  kind: "foto",
  origin: "ai-generatif",
  title: "Kunyit (generated)",
  description: "Ilustrasi untuk halaman identifikasi",
  floraId: "sp-kunyit",
  region: "—",
  credit: "—",
  toolCredit: "",
  ownWork: true,
  consentToPublish: true,
  intendedUse: "identifikasi",
});

const demoAccepted = evaluateMedia({
  kind: "foto",
  origin: "foto-sendiri",
  title: "Rimpang kunyit dari kebun",
  description: "Foto pagi hari, lahan sendiri",
  floraId: "sp-kunyit",
  region: "Kediri",
  credit: "Partisipan",
  toolCredit: "",
  ownWork: true,
  consentToPublish: true,
  intendedUse: "galeri",
});

export default function MediaPage() {
  return (
    <div className="space-y-7">
      <Breadcrumb items={[{ href: "/", label: "Beranda" }, { label: "Media Komunitas" }]} />

      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Aset visual
        </p>
        <h1 className="text-balance text-2xl font-extrabold text-deep md:text-3xl">
          Media komunitas: foto, video, ilustrasi
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Wajah tumbuhan memang membantu orang belajar. Tetapi gambar terasa seperti bukti
          padahal belum diperiksa siapa pun — jadi di aplikasi ini media punya aturannya
          sendiri, dan aturan itu ditulis terbuka di halaman ini.
        </p>
      </header>

      {/* ── Prinsip ────────────────────────────────────────────────── */}
      <section aria-labelledby="prinsip">
        <h2 id="prinsip" className="sr-only">
          Prinsip
        </h2>
        <SectionHeading
          eyebrow="Empat aturan"
          title="Kenapa media tidak boleh bebas"
          description="Bukan karena kurang percaya pada partisipan, tetapi karena gambar yang salah mengajari lebih cepat daripada teks yang salah."
        />
        <ul className="grid gap-2 sm:grid-cols-2">
          {MEDIA_PRINCIPLES.map((p) => (
            <li key={p.t} className="rounded-card border border-line/80 bg-white p-3">
              <p className="text-[12px] font-extrabold text-deep">{p.t}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">{p.d}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Aturan yang berjalan ───────────────────────────────────── */}
      <section className="grid gap-2.5 md:grid-cols-2">
        <div className="rounded-card border-2 border-danger/40 bg-danger-soft/30 p-3.5">
          <p className="text-[10px] font-extrabold tracking-wide text-red-950 uppercase">
            Ditolak
          </p>
          <p className="mt-1 text-[12px] font-extrabold text-red-950">
            Kreasi AI untuk halaman identifikasi
          </p>
          <ul className="mt-1.5 space-y-1">
            {demoRejected.rules
              .filter((r) => !r.passed)
              .map((r) => (
                <li key={r.id} className="flex gap-1.5 text-[11px] leading-relaxed text-red-950">
                  <span aria-hidden="true">✕</span>
                  <span>{r.reason}</span>
                </li>
              ))}
          </ul>
        </div>
        <div className="rounded-card border-2 border-ok/40 bg-ok-soft/30 p-3.5">
          <p className="text-[10px] font-extrabold tracking-wide text-green-950 uppercase">
            Diterima
          </p>
          <p className="mt-1 text-[12px] font-extrabold text-green-950">
            Foto sendiri untuk galeri
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-green-950">{demoAccepted.summary}</p>
        </div>
      </section>

      {/* ── Contoh kartu ───────────────────────────────────────────── */}
      <section aria-labelledby="kartu">
        <SectionHeading
          eyebrow="Bentuk kartu"
          title="Setiap kartu menyebut asalnya"
          description="Label asal bukan hiasan: ia yang membedakan foto asli dari ilustrasi model."
        />
        <h2 id="kartu" className="sr-only">
          Kartu
        </h2>
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {MEDIA_EXAMPLES.map((c) => (
            <li key={c.title} className="overflow-hidden rounded-card border border-line/80 bg-white">
              <div
                aria-hidden="true"
                className="flex h-24 items-center justify-center bg-gradient-to-br from-leaf/15 to-gold/20 text-2xl"
              >
                {c.kind === "video" ? "▶" : "❧"}
              </div>
              <div className="p-2.5">
                <span className="inline-block rounded-pill bg-cream px-1.5 py-0.5 text-[9px] font-extrabold text-deep">
                  {c.label}
                </span>
                <p className="mt-1 text-[12px] font-extrabold text-deep">{c.title}</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{c.note}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-muted">
          Kartu di atas adalah contoh tata letak, bukan unggahan. Tidak ada satu pun berkas
          gambar di halaman ini — kotak gambarnya digambar dengan CSS.
        </p>
      </section>

      {/* ── Aset digital, dijelaskan ───────────────────────────────── */}
      <section aria-labelledby="aset" className="rounded-card border border-line/70 bg-white p-4">
        <h2 id="aset" className="text-sm font-extrabold text-deep">
          Soal &ldquo;aset digital&rdquo; dan NFT — penjelasan terus terang
        </h2>
        <div className="mt-2 space-y-2 text-[12px] leading-relaxed text-ink/85">
          <p>
            <strong className="text-deep">Apa itu aset digital?</strong> Istilah longgar untuk
            apa pun yang punya nilai dan hidup dalam bentuk data — foto, video, kode, sertifikat,
            termasuk koleksi digital. Tidak ada definisi baku.
          </p>
          <p>
            <strong className="text-deep">Apa itu NFT?</strong> Tanda kepemilikan di rantai blok
            untuk satu berkas digital. Yang dicatat adalah{" "}
            <em>bukti siapa pemiliknya</em>, bukan hak cipta atas isinya, dan bukan bahwa isinya
            otentik. Banyak orang mengira NFT berarti &ldquo;gambar ini asli&rdquo; — tidak.
          </p>
          <p>
            <strong className="text-deep">Kenapa aplikasi ini tidak memakainya.</strong> Tujuan
            korpus ini adalah membuat pengetahuan <em>terbuka dan dapat diperiksa</em>. NFT
            bekerja sebaliknya: ia menciptakan kelangkaan. Menjual akses ke monograf tumbuhan
            obat akan membuat orang yang paling membutuhkannya — petani, kader kesehatan desa —
            justru yang paling sulit menjangkaunya. Itu bertabrakan langsung dengan alasan
            aplikasi ini dibuat.
          </p>
          <p>
            <strong className="text-deep">Lalu apa yang bisa jadi &ldquo;aset&rdquo;?</strong>{" "}
            Yang sudah ada, dan tanpa kelangkaan buatan: data terbuka berlisensi CC BY 4.0,
            sertifikat provenans yang bisa dihitung ulang siapa pun, dan kredit nama kontributor
            yang tercatat permanen. Nilainya justru bertambah bila makin banyak yang memakainya —
            kebalikan dari NFT.
          </p>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2 border-t border-line/60 pt-2.5">
          <Link href="/data" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
            Dataset terbuka (CC BY 4.0)
          </Link>
          <Link href="/sertifikasi" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
            Sertifikat provenans
          </Link>
          <Link href="/kontribusi" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
            Kontribusi pengetahuan
          </Link>
        </div>
      </section>

      {/* ── Status modul ───────────────────────────────────────────── */}
      <section className="rounded-card border border-warn/40 bg-warn-soft/40 p-3.5">
        <p className="text-[11px] font-extrabold text-deep">Status modul ini</p>
        <p className="mt-1 text-[11px] leading-relaxed text-amber-950">
          Aturan dan tata letaknya sudah jalan; <strong>unggahan berkas belum</strong>. Menyimpan
          foto dan video membutuhkan penyimpanan, moderasi manusia, dan alur persetujuan yang
          belum ada. Halaman ini menampilkan bentuk dan aturannya lebih dulu supaya keputusan
          itu bisa diambil dengan gambaran yang jelas — bukan sesudah datanya telanjur masuk.
        </p>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/kitab" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Kitab 19 spesies
        </Link>
        <Link href="/pustaka-taru/cakupan" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Cakupan
        </Link>
      </div>
    </div>
  );
}
