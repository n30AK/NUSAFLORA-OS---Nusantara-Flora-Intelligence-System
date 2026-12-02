import type { Metadata } from "next";
import Link from "next/link";
import { PreferencesPanel } from "./PreferencesPanel";

export const metadata: Metadata = {
  title: "Profil & Aksesibilitas",
  description:
    "Atur Mode Mbah (teks besar), kontras tinggi, bahasa, dan lihat komitmen privasi data Anda.",
};

const DATA_RIGHTS = [
  ["Hak akses", "Minta salinan data yang kami proses tentang Anda."],
  ["Hak koreksi", "Perbaiki data yang tidak akurat."],
  ["Hak hapus", "Minta penghapusan data pribadi kapan saja."],
  ["Hak menolak", "Menolak pemrosesan untuk tujuan tertentu."],
] as const;

export default function ProfilPage() {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold text-deep">
          Profil & Aksesibilitas
        </h1>
        <p className="mt-1 text-[13px] text-muted">
          NUSAFLORA OS dirancang untuk semua usia — termasuk sesepuh yang lebih
          nyaman dengan teks besar dan istilah Jawa.
        </p>
      </header>

      <PreferencesPanel />

      <section aria-labelledby="konsultasi" className="nf-card">
        <h2 id="konsultasi" className="text-sm font-extrabold text-deep">
          Konsultasi dengan herbalis
        </h2>
        <p className="mt-1 text-[12px] text-muted">
          Terhubung ke tenaga kesehatan ber-STPT dan terintegrasi SATUSEHAT
          Kemenkes (demo). Untuk pertanyaan cepat, apoteker terdekat adalah
          pilihan tercepat.
        </p>
        <Link href="/interaksi" className="nf-btn-primary mt-2 w-full">
          Cek interaksi obat dulu
        </Link>
      </section>

      <section aria-labelledby="privasi" className="nf-card">
        <h2 id="privasi" className="text-sm font-extrabold text-deep">
          Data saya (UU PDP 27/2022)
        </h2>
        <ul className="mt-2 space-y-1.5 text-[12px]">
          <li className="flex gap-1.5 text-muted">
            <span aria-hidden="true">🇮🇩</span> Server di Indonesia, terenkripsi
            saat transit dan saat disimpan.
          </li>
          <li className="flex gap-1.5 text-muted">
            <span aria-hidden="true">📷</span> Foto scan diproses di memori dan
            tidak disimpan.
          </li>
          <li className="flex gap-1.5 text-muted">
            <span aria-hidden="true">🧭</span> Lokasi presisi tidak pernah
            dikumpulkan untuk scan.
          </li>
          <li className="flex gap-1.5 text-muted">
            <span aria-hidden="true">🗑️</span> Preferensi aksesibilitas hanya
            tersimpan di perangkat Anda (localStorage).
          </li>
        </ul>
      </section>

      <section aria-labelledby="hak" className="nf-card">
        <h2 id="hak" className="text-sm font-extrabold text-deep">
          Hak Anda atas data
        </h2>
        <dl className="mt-2 space-y-2">
          {DATA_RIGHTS.map(([title, body]) => (
            <div key={title}>
              <dt className="text-[12px] font-bold text-deep">{title}</dt>
              <dd className="text-[11px] text-muted">{body}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 rounded-xl bg-cream p-2 text-[11px] text-muted">
          Permintaan hak subjek data: privasi@nusaflora.id — diproses maksimal
          3×24 jam. Bukti pemrosesan tercatat di audit ledger (lihat Dashboard
          Pemerintah).
        </p>
      </section>

      <section aria-labelledby="tentang" className="nf-card">
        <h2 id="tentang" className="text-sm font-extrabold text-deep">
          Tentang NUSAFLORA OS
        </h2>
        <p className="mt-1 text-[12px] text-muted">
          v1.0.0 · Satu aplikasi untuk mengenali tanaman obat Indonesia. Data
          terkurasi dari FHI, BPOM, dan WHO, dengan komitmen pada kedaulatan
          pengetahuan Nusantara.
        </p>
        <ul className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold text-muted">
          {[
            "UU 17/2023",
            "UU 27/2022",
            "UU 33/2014",
            "UU 11/2013",
            "CPOTB BPOM",
            "WHO 2025–2034",
          ].map((tag) => (
            <li
              key={tag}
              className="rounded-pill border border-line px-2 py-0.5"
            >
              {tag}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
