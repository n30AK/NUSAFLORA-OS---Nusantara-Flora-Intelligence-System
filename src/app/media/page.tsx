import type { Metadata } from "next";
import Link from "next/link";
import {
  MEDIA_EXAMPLES,
  MEDIA_PRINCIPLES,
  evaluateMedia,
} from "@/lib/codex/media";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading } from "@/components/codex/CodexUI";
import { FLORA } from "@/lib/codex/flora";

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
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Media Komunitas" }]}
      />

      <ModuleHeader
        hero="default"
        eyebrow="Aset visual"
        title="Media komunitas: foto, video, ilustrasi"
        stats={[
          {
            value: MEDIA_EXAMPLES.length,
            label: "Contoh media",
            hint: "berlabel",
          },
          {
            value: MEDIA_PRINCIPLES.length,
            label: "Prinsip",
            hint: "ditulis terbuka",
          },
          {
            value: FLORA.length,
            label: "Spesies",
            hint: "punya ilustrasi data",
          },
          { value: "0", label: "Foto stok", hint: "tidak dibundel" },
        ]}
      >
        Wajah tumbuhan memang membantu orang belajar. Tetapi gambar terasa
        seperti bukti padahal belum diperiksa siapa pun — jadi di aplikasi ini
        media punya aturannya sendiri, dan aturan itu ditulis terbuka di halaman
        ini.
      </ModuleHeader>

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
            <li
              key={p.t}
              className="rounded-card border border-line/80 bg-white p-3"
            >
              <p className="text-[12px] font-extrabold text-deep">{p.t}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                {p.d}
              </p>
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
                <li
                  key={r.id}
                  className="flex gap-1.5 text-[11px] leading-relaxed text-red-950"
                >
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
          <p className="mt-1.5 text-[11px] leading-relaxed text-green-950">
            {demoAccepted.summary}
          </p>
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
            <li
              key={c.title}
              className="overflow-hidden rounded-card border border-line/80 bg-white"
            >
              <div
                aria-hidden="true"
                className="flex h-24 items-center justify-center bg-gradient-to-br from-leaf/15 to-gold/20 text-2xl"
              >
                {c.kind === "video" ? "▶" : "▤"}
              </div>
              <div className="p-2.5">
                <span className="inline-block rounded-pill bg-cream px-1.5 py-0.5 text-[9px] font-extrabold text-deep">
                  {c.label}
                </span>
                <p className="mt-1 text-[12px] font-extrabold text-deep">
                  {c.title}
                </p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
                  {c.note}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-muted">
          Kartu di atas adalah contoh tata letak, bukan unggahan. Tidak ada satu
          pun berkas gambar di halaman ini — kotak gambarnya hanya bentuk dan
          warna, tanpa foto.
        </p>
      </section>

      {/* ── Kepemilikan karya Anda ────────────────────────────────── */}
      <section
        aria-labelledby="kepemilikan"
        className="rounded-card border border-line/70 bg-white p-4"
      >
        <h2 id="kepemilikan" className="text-sm font-extrabold text-deep">
          Karya Anda tetap milik Anda
        </h2>
        <div className="mt-2 space-y-2 text-[12px] leading-relaxed text-ink/85">
          <p>
            Foto tidak dipindahkan ke sini. Ia tetap di tempat Anda
            menyimpannya, dan yang dicatat aplikasi ini hanyalah tautan serta
            nama Anda sebagai pembuatnya.
          </p>
          <p>
            Anda boleh menariknya kapan saja. Bila Anda menghapus fotonya dari
            tempat asalnya, tautan di sini berhenti bekerja — dan itu
            konsekuensi yang jujur, bukan kelalaian yang kami sembunyikan.
          </p>
          <p>
            Aplikasi ini{" "}
            <strong className="text-deep">
              tidak menjual, tidak melelang, dan tidak menerbitkan token
              kepemilikan
            </strong>{" "}
            atas karya Anda. Nama Anda tercatat sebagai pembuat, bukan sebagai
            pemilik yang bisa diperdagangkan.
          </p>
        </div>
      </section>

      {/* ── Status modul ───────────────────────────────────────────── */}
      <section className="rounded-card border border-warn/40 bg-warn-soft/40 p-3.5">
        <p className="text-[11px] font-extrabold text-deep">Status modul ini</p>
        <p className="mt-1 text-[11px] leading-relaxed text-amber-950">
          Unggahan foto dan video <strong>belum tersedia</strong>. Yang ada di
          halaman ini adalah aturan dan bentuk tampilannya, supaya Anda dapat
          menilai sendiri apakah aturan itu masuk akal sebelum berkas apa pun
          diminta.
        </p>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/kitab" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Kitab {FLORA.length} spesies
        </Link>
        <Link
          href="/pustaka-taru/cakupan"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Cakupan
        </Link>
      </div>
    </div>
  );
}
