import type { Metadata } from "next";
import Link from "next/link";
import {
  BATAS_LAJU,
  BATAS_MEDIA,
  BATAS_PLATFORM,
  BATAS_RINGKAS,
  BATAS_TEKS,
  LARANGAN_DATA,
  RETENSI,
} from "@/lib/codex/kuota";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Batas Penyimpanan — Apa yang Boleh Masuk",
  description:
    "Batas kiriman, panjang teks, ukuran media, data pribadi yang dilarang, dan berapa lama data disimpan. Setiap batas menyebut alasannya.",
};

const JENIS_LABEL: Record<string, string> = {
  masukan: "Bentuk masukan",
  laju: "Laju kiriman",
  media: "Media",
  privasi: "Privasi",
  retensi: "Retensi",
};

export default function BatasPage() {
  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { label: "Batas Penyimpanan" },
        ]}
      />

      <ModuleHeader
        hero="default"
        eyebrow="Kebijakan data"
        title="Batas penyimpanan"
        stats={[
          { value: "6", label: "Batas", hint: "masing-masing beralasan" },
          { value: "0", label: "Dokumen sakral", hint: "tidak disalin" },
          { value: "0", label: "Tanpa izin", hint: "tidak diterbitkan" },
          { value: "1", label: "Mesin", hint: "penyimpanan berkas" },
        ]}
      >
        Korpus ini tidak menyimpan sebanyak mungkin. Ia menyimpan sedikit yang
        benar-benar bisa diperiksa. Setiap batas di halaman ini menyebut
        alasannya — dan yang paling penting bukan berapa banyak yang boleh
        masuk, melainkan apa yang{" "}
        <strong className="text-white">tidak boleh masuk sama sekali</strong>.
      </ModuleHeader>

      {/* ── Ringkasan ─────────────────────────────────────────────── */}
      <section aria-labelledby="ringkas">
        <h2 id="ringkas" className="sr-only">
          Ringkasan
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {BATAS_RINGKAS.map((b) => (
            <li
              key={b.id}
              className="flex flex-col rounded-card border border-line/80 bg-white p-3"
            >
              <span className="mb-1 self-start rounded-pill bg-cream px-1.5 py-0.5 text-[9px] font-extrabold text-muted uppercase">
                {JENIS_LABEL[b.jenis]}
              </span>
              <p className="text-[12px] font-extrabold text-deep">{b.judul}</p>
              <p className="mt-1 font-mono text-[11px] font-bold text-leaf">
                {b.angka}
              </p>
              <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
                {b.alasan}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Yang tidak boleh masuk ────────────────────────────────── */}
      <section aria-labelledby="larangan">
        <SectionHeading
          eyebrow={`${LARANGAN_DATA.length} kategori`}
          title="Yang tidak boleh masuk sama sekali"
          description="Daftar ini yang paling menentukan. Menyimpan data yang tidak bisa Anda jaga bukan netral — itu kerugian yang Anda ciptakan sendiri."
        />
        <h2 id="larangan" className="sr-only">
          Larangan
        </h2>
        <ul className="space-y-2">
          {LARANGAN_DATA.map((l) => (
            <li
              key={l.id}
              className="rounded-card border border-danger/25 bg-white p-3"
            >
              <div className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-[13px] text-danger"
                >
                  ⊘
                </span>
                <div className="min-w-0">
                  <p className="text-[12px] font-extrabold text-deep">
                    {l.apa}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink/85">
                    <span className="font-extrabold text-muted">Kenapa: </span>
                    {l.kenapa}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-red-950">
                    <span className="font-extrabold">Bila dikirim: </span>
                    {l.bilaDikirim}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Angka-angka ──────────────────────────────────────────── */}
      <section aria-labelledby="angka">
        <SectionHeading
          eyebrow="Angka"
          title="Bentuk masukan dan batas laju"
          description="Angka-angka ini dipilih supaya kurator benar-benar bisa membacanya sampai selesai — bukan supaya sistem terlihat tangguh."
        />
        <h2 id="angka" className="sr-only">
          Angka
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <dl className="rounded-card border border-line/80 bg-white p-3">
            <dt className="text-[11px] font-extrabold text-deep">
              Panjang teks
            </dt>
            <dd className="mt-1.5 space-y-1 text-[11px] text-muted">
              <div className="flex justify-between gap-2">
                <span>Judul</span>
                <span className="font-mono font-bold text-ink">
                  {BATAS_TEKS.judulMin}–{BATAS_TEKS.judulMaks} karakter
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Deskripsi</span>
                <span className="font-mono font-bold text-ink">
                  {BATAS_TEKS.deskripsiMin}–
                  {BATAS_TEKS.deskripsiMaks.toLocaleString("id-ID")} karakter
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Wilayah</span>
                <span className="font-mono font-bold text-ink">
                  min. {BATAS_TEKS.wilayahMin} karakter
                </span>
              </div>
            </dd>
          </dl>
          <dl className="rounded-card border border-line/80 bg-white p-3">
            <dt className="text-[11px] font-extrabold text-deep">
              Laju dan antrean
            </dt>
            <dd className="mt-1.5 space-y-1 text-[11px] text-muted">
              <div className="flex justify-between gap-2">
                <span>Kiriman per hari</span>
                <span className="font-mono font-bold text-ink">
                  {BATAS_LAJU.kirimanPerHari}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Menunggu tinjauan</span>
                <span className="font-mono font-bold text-ink">
                  maks {BATAS_LAJU.menungguMaks}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Perbaikan per kiriman</span>
                <span className="font-mono font-bold text-ink">
                  {BATAS_LAJU.revisiMaks}×
                </span>
              </div>
            </dd>
          </dl>
        </div>
        <p className="mt-2 rounded-card border border-leaf/30 bg-leaf/[0.05] p-3 text-[11px] leading-relaxed text-ink/85">
          <strong className="text-deep">
            Kenapa ada batas laju kalau penyimpanannya gratis?
          </strong>{" "}
          Karena batas ini mengikuti <em>kapasitas kurasi</em>, bukan
          penyimpanan. Menerima lebih banyak kiriman daripada yang bisa ditinjau
          manusia hanya membangun antrean yang tidak pernah selesai — dan
          antrean seperti itu adalah kebohongan yang menyamar sebagai pelayanan.
        </p>
      </section>

      {/* ── Media ────────────────────────────────────────────────── */}
      <section
        aria-labelledby="media"
        className="rounded-card border border-line/70 bg-white p-4"
      >
        <h2 id="media" className="text-sm font-extrabold text-deep">
          Media: nol byte disimpan
        </h2>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {[
            { k: "Berkas di server ini", v: "0" },
            { k: "Slot video", v: String(BATAS_MEDIA.videoSlot) },
            { k: "Foto per kiriman", v: "tautan saja" },
          ].map((s) => (
            <div
              key={s.k}
              className="rounded-card border border-line/60 bg-cream/60 p-2.5 text-center"
            >
              <p className="text-lg font-extrabold text-deep">{s.v}</p>
              <p className="text-[10px] font-bold text-muted uppercase">
                {s.k}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">
          Foto dan video masuk sebagai tautan, bukan berkas. Konsekuensinya
          nyata dan perlu Anda tahu:{" "}
          <strong className="text-deep">tautan bisa mati</strong> bila
          pembuatnya menghapus videonya, dan kami tidak bisa menjanjikan
          sebaliknya. Bila kelak berkas sungguhan diizinkan, batasnya{" "}
          <strong className="text-deep">
            {(BATAS_MEDIA.fotoBilaKelakBerkas / 1024 / 1024).toFixed(0)} MB per
            foto
          </strong>{" "}
          — cukup untuk satu foto yang jelas, tidak cukup untuk dua puluh foto
          buram.
        </p>
      </section>

      {/* ── Retensi ──────────────────────────────────────────────── */}
      <section aria-labelledby="retensi">
        <SectionHeading
          eyebrow="Retensi"
          title="Berapa lama disimpan"
          description="Data yang tidak pernah dihapus adalah data yang suatu hari bocor. Setiap kategori punya umur, dan umur itu dinyatakan di depan."
        />
        <h2 id="retensi" className="sr-only">
          Retensi
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {RETENSI.map((r) => (
            <li
              key={r.id}
              className="rounded-card border border-line/80 bg-white p-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[12px] font-extrabold text-deep">{r.apa}</p>
                <span className="shrink-0 rounded-pill bg-deep/8 px-1.5 py-0.5 text-[9px] font-extrabold text-deep">
                  {r.lama}
                </span>
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                {r.kenapa}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Batas platform ───────────────────────────────────────── */}
      <section aria-labelledby="platform">
        <SectionHeading
          eyebrow="Keseluruhan"
          title="Batas aplikasinya, bukan hanya penggunanya"
          description="Batas untuk pengguna bisa dihitung; batas untuk aplikasi yang harus jujur."
        />
        <h2 id="platform" className="sr-only">
          Platform
        </h2>
        <ul className="space-y-1.5">
          {BATAS_PLATFORM.map((b) => (
            <li
              key={b.apa}
              className="rounded-card border border-line/80 bg-cream/50 p-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[12px] font-extrabold text-deep">{b.apa}</p>
                <span className="font-mono text-[11px] font-bold text-leaf">
                  {b.angka}
                </span>
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                {b.kenapa}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Batas yang belum ditegakkan ───────────────────────────── */}
      <section className="rounded-card border border-warn/40 bg-warn-soft/40 p-3.5">
        <p className="text-[11px] font-extrabold text-deep">
          Yang perlu Anda tahu
        </p>
        <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-amber-950">
          <li>
            Sebagian batas di halaman ini sudah{" "}
            <strong>berjalan di kode</strong> dan diuji (panjang teks, larangan
            data pribadi, batas laju). Sebagian lain{" "}
            <strong>baru ditetapkan</strong> dan belum bisa ditegakkan karena
            belum ada penyimpanan data pengguna.
          </li>
          <li>
            Batas retensi <strong>belum berjalan</strong> — belum ada yang perlu
            dihapus. Ia ditetapkan sekarang supaya tidak ada yang perlu ditebak
            saat fitur itu dibangun.
          </li>
          <li>
            Halaman ini tidak memakai kalimat &ldquo;data Anda aman&rdquo;.
            Tidak ada yang bisa menjamin itu, dan janji seperti itu tidak
            menambah keamanan apa pun.
          </li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link
          href="/kontribusi"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Kirim kontribusi
        </Link>
        <Link href="/media" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Media komunitas
        </Link>
        <Link
          href="/pustaka-taru/cakupan"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Cakupan korpus
        </Link>
      </div>
    </div>
  );
}
