import type { Metadata } from "next";
import Link from "next/link";
import { FLORA, RECIPES, CERTIFICATE_DISCLAIMER, STANDARDS } from "@/lib/codex";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Sertifikasi Digital — Bukti Provenans",
  description:
    "Sertifikat provenans digital yang selaras dengan sembilan field minimum IRCC Nagoya Protocol dan pernyataan WIPO GRATK. Dapat diverifikasi dengan SHA-256.",
};

const IRCC_FIELDS = [
  {
    n: "a",
    label: "Otoritas penerbit",
    note: "NUSAFLORA, dinyatakan sebagai selaras — bukan otoritas nasional",
  },
  { n: "b", label: "Tanggal penerbitan", note: "ISO 8601, ikut di-hash" },
  {
    n: "c",
    label: "Penyedia / asal",
    note: "Negara Republik Indonesia & wilayah sebaran",
  },
  {
    n: "d",
    label: "Pengenal unik",
    note: "DPC-YYYY-… dengan nomor yang stabil per subjek",
  },
  {
    n: "e",
    label: "Pemegang PIC",
    note: "Kurator data; PIC komunitas terpisah untuk TK adat",
  },
  {
    n: "f",
    label: "Materi yang dicakup",
    note: "Nama ilmiah, famili, bagian yang digunakan",
  },
  {
    n: "g",
    label: "MAT dikonfirmasi",
    note: "Saat ini: false — jujur, belum ada perjanjian",
  },
  {
    n: "h",
    label: "PIC dikonfirmasi",
    note: "Saat ini: false — FPIC komunitas belum lengkap",
  },
  {
    n: "i",
    label: "Jenis penggunaan",
    note: "Komersial dan/atau non-komersial",
  },
];

export default function SertifikasiPage() {
  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Sertifikasi" }]}
      />

      <ModuleHeader
        hero="default"
        eyebrow="Digital provenance certificate"
        title="Sertifikat yang bisa diperiksa siapa pun"
        stats={[
          { value: "9", label: "Field minimum", hint: "IRCC Nagoya" },
          { value: "SHA-256", label: "Hash", hint: "bisa dihitung ulang" },
          { value: "GRATK", label: "Selaras", hint: "WIPO, bukan terdaftar" },
          {
            value: "0",
            label: "Klaim akreditasi",
            hint: "kami tidak mengklaim",
          },
        ]}
        action={
          <>
            <Link
              href={`/sertifikat/cert-sp-sambiloto`}
              className="nf-btn-gold min-h-10 px-4 text-sm"
            >
              Lihat contoh sertifikat
            </Link>
            <Link
              href="#batas"
              className="inline-flex min-h-10 items-center rounded-btn border border-white/30 px-4 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Baca batasannya dulu
            </Link>
          </>
        }
      >
        Setiap sertifikat memuat sembilan field minimum IRCC Nagoya Protocol dan
        pernyataan asal-usul untuk WIPO GRATK, lalu ditutup dengan hash SHA-256
        yang bisa Anda hitung ulang sendiri. Sertifikat ini menyatakan dirinya
        selaras IRCC — bukan terbitan IRCC.
      </ModuleHeader>

      <section id="batas" aria-labelledby="batas-judul">
        <SectionHeading
          eyebrow="Penting"
          title="Apa yang sertifikat ini bukan"
          description="Kejujuran di sini menentukan kredibilitas seluruh sistem. Kami tidak akan menyebut sertifikat ini lebih dari kenyataannya."
        />
        <h2 id="batas-judul" className="sr-only">
          Batas sertifikat
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-card border border-line/70 bg-white p-4">
            <h3 className="text-sm font-extrabold text-deep">
              Bukan izin resmi negara
            </h3>
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
              IRCC yang sah hanya diterbitkan oleh otoritas nasional yang
              berwenang (di Indonesia: melalui jalur Kementerian Lingkungan
              Hidup). Sertifikat kami memuat field IRCC agar otoritas dapat
              menerbitkan IRCC resmi terhadap data yang sama — tanpa entri
              ulang.
            </p>
          </div>
          <div className="rounded-card border border-line/70 bg-white p-4">
            <h3 className="text-sm font-extrabold text-deep">
              Tidak tercatat di blockchain
            </h3>
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
              Verifikasi memakai SHA-256 dan rantai hash lokal, dijalankan
              sepenuhnya di sisi server. Tidak ada token, tidak ada pembayaran
              gas, dan tidak ada klaim &ldquo;di blockchain&rdquo; — karena
              memang bukan.
            </p>
          </div>
          <div className="rounded-card border border-line/70 bg-white p-4">
            <h3 className="text-sm font-extrabold text-deep">
              Tidak menjamin khasiat
            </h3>
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
              Sertifikat menyatakan asal-usul dan kualitas bukti, bukan bahwa
              produk menyembuhkan. Klaim medis tetap terikat Peraturan BPOM
              32/2022 dan UU 17/2023.
            </p>
          </div>
          <div className="rounded-card border border-line/70 bg-white p-4">
            <h3 className="text-sm font-extrabold text-deep">
              Tidak menggantikan FPIC
            </h3>
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
              Untuk pengetahuan tradisional komunitas adat, persetujuan berbasis
              informasi (FPIC) harus diperoleh dari komunitas itu sendiri.
              Sertifikat menandai field PIC sebagai{" "}
              <code className="font-mono text-[11px]">false</code> selama
              persetujuan itu belum ada.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="ircc">
        <SectionHeading
          eyebrow="Struktur"
          title="Sembilan field IRCC yang kami bawa"
          description="Sesuai Nagoya Protocol Art. 17(4). Dasar hukum Indonesia: UU 11/2013."
        />
        <h2 id="ircc" className="sr-only">
          Field IRCC
        </h2>
        <ol className="divide-y divide-line/60 overflow-hidden rounded-card border border-line/70 bg-white">
          {IRCC_FIELDS.map((f) => (
            <li key={f.n} className="flex gap-3 px-4 py-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-deep font-mono text-[10px] font-bold text-teal-deep">
                {f.n}
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-extrabold text-deep">
                  {f.label}
                </p>
                <p className="mt-0.5 text-[12px] leading-snug text-muted">
                  {f.note}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="standar">
        <SectionHeading eyebrow="Rujukan" title="Standar yang dirujuk" />
        <h2 id="standar" className="sr-only">
          Standar
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {STANDARDS.map((s) => (
            <li
              key={s}
              className="flex items-start gap-2 rounded-xl border border-line/70 bg-white p-3"
            >
              <span aria-hidden="true" className="mt-0.5 text-leaf">
                ✓
              </span>
              <span className="text-[12px] leading-snug text-ink/85">{s}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="penerbitan">
        <SectionHeading
          eyebrow="Terbitkan"
          title="Pilih subjek untuk melihat sertifikatnya"
          description={`${FLORA.length} spesies dan ${RECIPES.length} resep sudah dapat diterbitkan sertifikatnya sekarang.`}
        />
        <h2 id="penerbitan" className="sr-only">
          Daftar subjek
        </h2>
        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {FLORA.map((f) => (
            <Link
              key={f.id}
              href={`/sertifikat/cert-${f.id}`}
              className="group flex items-center justify-between gap-2 rounded-xl border border-line/70 bg-white px-3 py-2.5 transition hover:border-gold/60 hover:shadow-card"
            >
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-bold text-deep group-hover:text-leaf">
                  {f.commonName}
                </span>
                <span className="block truncate text-[10px] italic text-muted">
                  {f.scientificName}
                </span>
              </span>
              <span aria-hidden="true" className="shrink-0 text-teal-deep">
                ❧
              </span>
            </Link>
          ))}
          {RECIPES.map((r) => (
            <Link
              key={r.id}
              href={`/sertifikat/cert-${r.id}`}
              className="group flex items-center justify-between gap-2 rounded-xl border border-line/70 bg-cream/50 px-3 py-2.5 transition hover:border-gold/60 hover:shadow-card"
            >
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-bold text-deep group-hover:text-leaf">
                  {r.title}
                </span>
                <span className="block truncate text-[10px] text-muted">
                  Resep · {r.regionalContext}
                </span>
              </span>
              <span aria-hidden="true" className="shrink-0 text-teal-deep">
                ✎
              </span>
            </Link>
          ))}
        </div>
      </section>

      <p className="rounded-card border border-line/70 bg-cream/60 p-3.5 text-[11px] leading-relaxed text-muted">
        {CERTIFICATE_DISCLAIMER}
      </p>
    </div>
  );
}
