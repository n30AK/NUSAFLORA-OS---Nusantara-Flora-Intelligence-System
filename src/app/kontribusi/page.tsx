import type { Metadata } from "next";
import Link from "next/link";
import { SUBMISSION_STAGES } from "@/lib/codex/contribution";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading } from "@/components/codex/CodexUI";
import { ContributionForm } from "./ContributionForm";

export const metadata: Metadata = {
  title: "Kontribusi Pengetahuan — Antrean Kurasi",
  description:
    "Kirim resep, cara budidaya, atau koreksi. Setiap kontribusi melewati tiga gerbang — persetujuan, kejelasan, keamanan — sebelum kurator manusia memeriksanya.",
};

export default function KontribusiPage() {
  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { label: "Kontribusi Pengetahuan" },
        ]}
      />

      <ModuleHeader
        hero="default"
        eyebrow="Korpus yang tumbuh"
        title="Kirim pengetahuan Anda"
        stats={[
          { value: "3", label: "Gerbang", hint: "batas, izin, kewajaran" },
          { value: "1", label: "Nomor tiket", hint: "untuk melacak" },
          { value: "0", label: "Terbit otomatis", hint: "kurator memutuskan" },
          { value: "SHA-256", label: "Segel", hint: "isi tidak berubah" },
        ]}
      >
        Korpus ini tidak dapat tumbuh tanpa orang yang benar-benar mengenal
        tanaman ini. Tetapi pengetahuan yang dikirim tidak otomatis menjadi
        kebenaran: ia masuk antrean, melewati tiga gerbang, lalu diperiksa
        kurator manusia.
      </ModuleHeader>

      {/* ── The rule, stated before the form ────────────────────────── */}
      <div className="rounded-card border-2 border-deep/25 bg-deep p-4 text-white md:p-5">
        <p className="text-[11px] font-extrabold tracking-[0.16em] text-teal-deep uppercase">
          Satu aturan yang tidak bisa ditawar
        </p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-white/85">
          <strong className="text-white">Mengirim bukan menerbitkan.</strong>{" "}
          Tidak ada satu kontribusi pun yang langsung tampil di kitab. Yang Anda
          kirim adalah usulan; kurator manusia yang memutuskan, dan bila lolos
          ia tampil sebagai{" "}
          <strong className="text-teal-deep">varian lisan</strong> — label yang
          jujur menyatakan bahwa sumbernya adalah praktik hidup, bukan naskah
          atau uji klinis.
        </p>
      </div>

      {/* ── Lifecycle ───────────────────────────────────────────────── */}
      <section aria-labelledby="alur">
        <SectionHeading
          eyebrow="Alur"
          title="Apa yang terjadi setelah Anda menekan kirim"
          description="Empat tahap, dan tidak ada jalan pintas di antaranya."
        />
        <h2 id="alur" className="sr-only">
          Alur
        </h2>
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {SUBMISSION_STAGES.map((s) => (
            <li
              key={s.n}
              className="rounded-card border border-line/80 bg-white p-3"
            >
              <p className="font-mono text-[11px] font-extrabold text-teal-deep">
                {s.n}
              </p>
              <p className="mt-0.5 text-[13px] font-extrabold text-deep">
                {s.t}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                {s.d}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <ContributionForm />

      {/* ── What not to send here ───────────────────────────────────── */}
      <section className="rounded-card border border-warn/40 bg-warn-soft/40 p-4">
        <h2 className="text-[12px] font-extrabold text-deep">
          Yang tidak boleh dikirim lewat jalur ini
        </h2>
        <ul className="mt-2 space-y-1.5">
          {[
            {
              t: "Pengetahuan sakral atau adat komunitas",
              d: "Jalur yang benar adalah NUSA-PUSAKA dengan FPIC dari komunitas pemegangnya, bukan formulir publik.",
              href: "/pusaka",
              cta: "Buka NUSA-PUSAKA",
            },
            {
              t: "Klaim kesembuhan penyakit berat",
              d: "Klaim terapeutik untuk kanker, diabetes, atau TB tunduk pada Peraturan BPOM dan tidak dapat diterima sebagai literasi tradisional.",
              href: "/saya",
              cta: "Baca metodologi",
            },
            {
              t: "Saran menghentikan obat medis",
              d: "Ini berbahaya dan akan tertahan otomatis oleh gerbang keamanan.",
              href: "/interaksi",
              cta: "Cek interaksi",
            },
          ].map((x) => (
            <li
              key={x.t}
              className="text-[11px] leading-relaxed text-amber-950"
            >
              <strong>{x.t}.</strong> {x.d}{" "}
              <Link href={x.href} className="font-extrabold underline">
                {x.cta} →
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/riset" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Penelusuran sumber
        </Link>
        <Link href="/pusaka" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          NUSA-PUSAKA
        </Link>
        <Link href="/resep" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Resep & ramuan
        </Link>
      </div>
    </div>
  );
}
