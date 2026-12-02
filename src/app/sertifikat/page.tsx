import type { Metadata } from "next";
import Link from "next/link";
import { FLORA, RECIPES } from "@/lib/codex";
import {
  CERTIFICATE_VERSION,
  listIssuableSubjects,
} from "@/lib/codex/certification";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Sertifikat Provenans — DPC-1.0",
  description: `Indeks semua sertifikat provenans: ${FLORA.length} spesies dan setiap resep. Setiap sertifikat membawa hash SHA-256 yang dapat Anda hitung ulang sendiri.`,
};

/** Sertifikat adalah fungsi murni dari subjeknya; tanggalnya tetap. */
export default function SertifikatIndexPage() {
  const subjects = listIssuableSubjects();
  const floraCount = subjects.filter((s) => s.kind === "flora").length;
  const recipeCount = subjects.filter((s) => s.kind === "recipe").length;
  const total = subjects.length;

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Sertifikat" }]}
      />

      <ModuleHeader
        hero="default"
        eyebrow={`Provenans · ${CERTIFICATE_VERSION}`}
        title="Sertifikat provenans"
        stats={[
          {
            value: listIssuableSubjects().length,
            label: "Entri",
            hint: "punya sertifikat",
          },
          { value: FLORA.length, label: "Spesies", hint: "monograf" },
          { value: RECIPES.length, label: "Resep", hint: "ramuan" },
          {
            value: "SHA-256",
            label: "Segel",
            hint: "dihitung ulang oleh Anda",
          },
        ]}
      >
        Setiap entri korpus punya sertifikat: asal-usulnya, naskah yang
        mendasarinya, dan hash yang bisa Anda hitung ulang di perangkat Anda
        sendiri. Sertifikat ini{" "}
        <strong className="text-white">bukan izin edar</strong> dan{" "}
        <strong className="text-white">bukan sertifikasi halal</strong> — ia
        hanya mencatat apa yang diketahui korpus tentang entri itu, dan sejujur
        apa.
      </ModuleHeader>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { k: "Total sertifikat", v: total },
          { k: "Spesies", v: floraCount },
          { k: "Resep", v: recipeCount },
          { k: "Versi skema", v: CERTIFICATE_VERSION },
        ].map((s) => (
          <div
            key={s.k}
            className="rounded-card border border-line/80 bg-white p-2.5 text-center"
          >
            <p className="text-lg font-extrabold text-deep">{s.v}</p>
            <p className="text-[10px] font-bold text-muted uppercase">{s.k}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="cara">
        <SectionHeading
          eyebrow="Cara memeriksa"
          title="Anda tidak perlu percaya pada halaman ini"
          description="Itulah gunanya hash. Tiga langkah, semuanya di perangkat Anda."
        />
        <h2 id="cara" className="sr-only">
          Cara memeriksa
        </h2>
        <ol className="grid gap-2 sm:grid-cols-3">
          {[
            {
              n: "1",
              t: "Buka sertifikat entri",
              d: "Setiap monograf dan resep menautkan sertifikatnya masing-masing di bagian bawah halaman.",
            },
            {
              n: "2",
              t: "Salin muatan kanonis",
              d: "Halaman sertifikat menampilkan muatan JSON yang menjadi dasar hash — bukan ringkasannya.",
            },
            {
              n: "3",
              t: "Hitung SHA-256 sendiri",
              d: "Bandingkan hasilnya dengan hash di sertifikat. Bila berbeda, sertifikat itu sudah tidak cocok dengan datanya.",
            },
          ].map((s) => (
            <li
              key={s.n}
              className="rounded-card border border-line/80 bg-white p-3"
            >
              <p className="text-[10px] font-extrabold text-leaf">
                LANGKAH {s.n}
              </p>
              <p className="mt-1 text-[12px] font-extrabold text-deep">{s.t}</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                {s.d}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="flora">
        <SectionHeading
          eyebrow={`${floraCount} entri`}
          title="Sertifikat spesies"
          description="Satu sertifikat per spesies, ditandai cert-sp-<slug>."
        />
        <h2 id="flora" className="sr-only">
          Spesies
        </h2>
        <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {FLORA.map((f) => (
            <li key={f.id}>
              <Link
                href={`/sertifikat/cert-${f.id}`}
                className="flex items-center justify-between gap-2 rounded-card border border-line/80 bg-white px-2.5 py-2 transition hover:border-leaf/50 hover:bg-cream/60"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[12px] font-extrabold text-deep">
                    {f.commonName}
                  </span>
                  <span className="block truncate font-mono text-[9px] text-muted">
                    cert-{f.id}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="shrink-0 text-[10px] text-leaf"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="resep">
        <SectionHeading
          eyebrow={`${recipeCount} entri`}
          title="Sertifikat resep"
          description="Setiap resep membawa provenans naskahnya. Resep yang statusnya masih tradisional tetap mendapat sertifikat — justru itu yang perlu dinyatakan."
        />
        <h2 id="resep" className="sr-only">
          Resep
        </h2>
        <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {RECIPES.map((r) => (
            <li key={r.id}>
              <Link
                href={`/sertifikat/cert-${r.id}`}
                className="flex items-center justify-between gap-2 rounded-card border border-line/80 bg-white px-2.5 py-2 transition hover:border-leaf/50 hover:bg-cream/60"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[12px] font-extrabold text-deep">
                    {r.title}
                  </span>
                  <span className="block truncate font-mono text-[9px] text-muted">
                    cert-{r.id}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="shrink-0 text-[10px] text-leaf"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-card border border-warn/40 bg-warn-soft/40 p-3.5">
        <p className="text-[11px] font-extrabold text-deep">
          Batas yang perlu dinyatakan
        </p>
        <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-amber-950">
          <li>
            Sertifikat ini <strong>tidak</strong> dikeluarkan lembaga berwenang.
            Ia alat pemeriksaan internal korpus, bukan izin edar BPOM dan bukan
            sertifikasi halal.
          </li>
          <li>
            Hash yang cocok membuktikan <strong>satu hal saja</strong>: data
            tidak berubah sejak sertifikat diterbitkan. Ia tidak membuktikan
            klaim khasiat di dalamnya benar.
          </li>
          <li>
            Nomor sertifikat diturunkan dari isi entrinya, bukan dari nomor urut
            pendaftaran. Tidak ada nomor NIE atau nomor halal yang dipalsukan di
            sini.
          </li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link
          href="/sertifikasi"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Skema sertifikasi
        </Link>
        <Link href="/data" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Dataset terbuka
        </Link>
        <Link href="/spesies" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Profil spesies
        </Link>
      </div>
    </div>
  );
}
