import type { Metadata } from "next";
import Link from "next/link";
import {
  penelusuranHarian,
  pertanyaanPenelusuran,
} from "@/lib/codex/penelusuran";
import { RECIPES } from "@/lib/codex/recipes";
import { FLORA } from "@/lib/codex/flora";
import { BIDIKAN, ATURAN_BIDIKAN, totalDurasi } from "@/lib/codex/storyboard";
import { AGEN_CATATAN, nilaiMedia } from "@/lib/codex/media-agents";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { StoryboardPanel } from "./StoryboardPanel";

export const metadata: Metadata = {
  title: "Penelusuran Hari Ini",
  description:
    "Satu resep dan satu tumbuhan setiap hari, dipilih dari korpus nyata — dengan penjelasan apakah keduanya benar-benar berhubungan.",
};

/* Halaman ini bergantung pada tanggal, jadi tidak boleh di-cache statis. */
export const dynamic = "force-dynamic";

export default function TelusurPage() {
  const hari = penelusuranHarian();
  const tanya = pertanyaanPenelusuran();
  const resep = RECIPES.find((r) => r.id === hari.resepId);

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { label: "Penelusuran Hari Ini" },
        ]}
      />

      <ModuleHeader
        hero="riset"
        eyebrow={`${hari.tanggal} · UTC`}
        title="Penelusuran hari ini"
        stats={[
          { value: RECIPES.length, label: "Resep", hint: "kandidat harian" },
          { value: 1, label: "Pilihan", hint: "oleh tanggal" },
          { value: 0, label: "Streak", hint: "tidak ada" },
          { value: 0, label: "Lencana", hint: "tidak ada" },
        ]}
      >
        Satu resep dipilih oleh tanggal — bukan oleh mesin yang ingin Anda
        membuka aplikasi terus-menerus. Tidak ada streak, tidak ada lencana,
        tidak ada peringatan kehilangan.
      </ModuleHeader>

      {/* ── Kartu hari ini ───────────────────────────────────────── */}
      <section
        aria-labelledby="hari"
        className="rounded-card border border-line/80 bg-white p-4"
      >
        <h2 id="hari" className="sr-only">
          Hari ini
        </h2>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Resep
            </p>
            <p className="text-lg font-extrabold text-deep">
              {hari.judulResep}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-pill px-2 py-0.5 text-[9px] font-extrabold uppercase ${
              hari.terhubung
                ? "bg-ok-soft text-green-950"
                : "bg-warn-soft text-amber-950"
            }`}
          >
            {hari.terhubung ? "Tumbuhan tertaut" : "Tanpa tautan tumbuhan"}
          </span>
        </div>

        <p className="mt-2 text-[12px] leading-relaxed text-ink/85">
          {hari.kaitan}
        </p>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-card border border-line/60 bg-cream/60 p-2.5">
            <p className="text-[10px] font-extrabold text-muted uppercase">
              Tumbuhan
            </p>
            <p className="text-[12px] font-extrabold text-deep">
              {hari.commonName}
            </p>
            <p className="text-[10px] italic text-muted">
              {hari.scientificName} · {hari.family}
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">
              {hari.headline}
            </p>
            {hari.floraId && (
              <Link
                href={`/kitab/${hari.floraId}`}
                className="nf-btn-ghost mt-1.5 min-h-8 px-2.5 text-[10px]"
              >
                Buka monograf
              </Link>
            )}
          </div>
          <div className="rounded-card border border-line/60 bg-cream/60 p-2.5">
            <p className="text-[10px] font-extrabold text-muted uppercase">
              Resep
            </p>
            <p className="text-[12px] font-extrabold text-deep">
              {hari.judulResep}
            </p>
            <p className="text-[10px] text-muted">
              Naskah: {hari.manifestId} ·{" "}
              {resep?.route ? `jalur ${resep.route}` : ""}
            </p>
            <Link
              href={`/resep/${hari.resepId}`}
              className="nf-btn-ghost mt-1.5 min-h-8 px-2.5 text-[10px]"
            >
              Buka resep
            </Link>
          </div>
        </div>
      </section>

      {/* ── Pertanyaan pengantar ────────────────────────────────── */}
      <section
        aria-labelledby="tanya"
        className="rounded-card border border-leaf/30 bg-leaf/[0.04] p-4"
      >
        <h2 id="tanya" className="text-sm font-extrabold text-deep">
          Satu pertanyaan untuk hari ini
        </h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
          {tanya.q}
        </p>
        <p className="mt-1.5 text-[10px] font-bold text-leaf">
          ✓ Jawabannya ada di korpus — bukan tebak-tebakan
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Link
            href={`/resep/${hari.resepId}`}
            className="nf-btn-ghost min-h-9 px-3 text-[11px]"
          >
            Cari jawabannya
          </Link>
          <Link
            href="/pustaka-taru"
            className="nf-btn-ghost min-h-9 px-3 text-[11px]"
          >
            Tanya Pustaka Taru
          </Link>
        </div>
      </section>

      {/* ── Papan cerita ───────────────────────────────────────── */}
      <section aria-labelledby="papan" className="space-y-3">
        <div>
          <p className="text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
            Untuk Anda rekam
          </p>
          <h2 id="papan" className="mt-1 text-lg font-extrabold text-deep">
            Tiga bidikan yang kami cari lebih dulu
          </h2>
          <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-muted">
            Total {totalDurasi()} detik untuk ketiganya. Direkam dengan satu
            ponsel, tanpa lampu khusus. Setiap bidikan menyebut apa yang harus
            terlihat, kalimat yang bisa dibaca sambil merekam, dan — yang paling
            penting — apa yang <em>tidak</em> dibuktikan oleh bidikan itu.
          </p>
        </div>

        <StoryboardPanel bidikan={BIDIKAN} />

        <ul className="grid gap-2 sm:grid-cols-2">
          {ATURAN_BIDIKAN.map((a) => (
            <li
              key={a.t}
              className="rounded-card border border-line/80 bg-white p-2.5"
            >
              <p className="text-[11px] font-extrabold text-deep">{a.t}</p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                {a.d}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Multi-agen ─────────────────────────────────────────── */}
      <section aria-labelledby="agen" className="space-y-3">
        <div>
          <h2 id="agen" className="text-lg font-extrabold text-deep">
            Lima penilai yang menyaring kiriman
          </h2>
          <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-muted">
            Setiap kiriman dinilai lima kali, dengan tugas berbeda. Tidak satu
            pun dari mereka menonton video — dan itu dinyatakan terus terang,
            bukan disembunyikan.
          </p>
        </div>

        <div className="overflow-x-auto">
          <ul className="grid min-w-[34rem] gap-2 sm:min-w-0 sm:grid-cols-2 lg:grid-cols-3">
            {nilaiMedia({
              judul: BIDIKAN[2]!.judul,
              tautan: "https://www.youtube.com/watch?v=contoh",
              kontributor: "Contoh",
              isi: "Meracik wedang jahe dengan takaran dan waktu rebus yang disebutkan.",
            }).temuan.map((t) => (
              <li
                key={t.agen}
                className={`rounded-card border p-2.5 ${
                  t.keyakinan === "perlu-ditonton"
                    ? "border-warn/50 bg-warn-soft/40"
                    : t.lolos
                      ? "border-ok/40 bg-ok-soft/25"
                      : "border-danger/40 bg-danger-soft/30"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-extrabold text-deep">
                    {t.nama}
                  </p>
                  <span
                    className={`rounded-pill px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                      t.keyakinan === "perlu-ditonton"
                        ? "bg-warn/30 text-amber-950"
                        : t.lolos
                          ? "bg-ok/25 text-green-950"
                          : "bg-danger/25 text-red-950"
                    }`}
                  >
                    {t.keyakinan === "perlu-ditonton"
                      ? "Perlu ditonton"
                      : t.lolos
                        ? "Lolos"
                        : "Tolak"}
                  </span>
                </div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-ink/80">
                  {t.pesan}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-card border border-line/70 bg-white p-3">
          <p className="text-[11px] font-extrabold text-deep">
            Yang perlu diperjelas soal kata &ldquo;AI&rdquo;
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink/85">
            Kelima penilai ini menerapkan{" "}
            <strong>aturan yang sama setiap kali</strong> — bisa dibaca, bisa
            diuji, dan hasilnya dapat diulang. Yang mereka nilai adalah judul,
            deskripsi, dan tautan; <strong>bukan isi rekaman</strong>. Karena
            itu tidak satu pun dari mereka berwenang menyetujui: keputusan akhir
            selalu ada pada orang yang menontonnya utuh.
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-amber-950">
            Ini batas yang kami pilih, bukan kekurangan yang disembunyikan.
            Penilai yang menilai dari judul bisa menyetujui video yang terdengar
            bagus tetapi isinya kosong.
          </p>
        </div>

        <ul className="grid gap-2 sm:grid-cols-2">
          {AGEN_CATATAN.map((c) => (
            <li
              key={c.t}
              className="rounded-card border border-line/80 bg-cream/60 p-2.5"
            >
              <p className="text-[11px] font-extrabold text-deep">{c.t}</p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                {c.d}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Kenapa tidak ada streak ─────────────────────────────── */}
      <section
        aria-labelledby="streak"
        className="rounded-card border border-line/70 bg-white p-4"
      >
        <h2 id="streak" className="text-sm font-extrabold text-deep">
          Kenapa tidak ada streak dan lencana
        </h2>
        <div className="mt-2 space-y-2 text-[12px] leading-relaxed text-ink/85">
          <p>
            <strong className="text-deep">
              Streak membuat orang membuka aplikasi, bukan belajar.
            </strong>{" "}
            Kalau Anda membuka aplikasi pada hari ke-40 hanya karena tidak ingin
            memutus hitungan, aplikasi itu sudah bekerja untuk dirinya sendiri,
            bukan untuk Anda.
          </p>
          <p>
            <strong className="text-deep">
              Yang membuat orang kembali ke korpus
            </strong>{" "}
            adalah menemukan hal yang belum ia ketahui. Karena itu halaman ini
            memilih pasangan yang isinya nyata dan menyebutkan{" "}
            <em>apakah keduanya benar-benar berhubungan</em> — bukan menyusunnya
            agar terdengar rapi.
          </p>
          <p className="text-amber-950">
            <strong>Batas jujurnya:</strong> bila resep hari ini tidak memakai
            satu pun tumbuhan di kitab, halaman di atas mengatakannya terus
            terang. Menjejerkan dua hal yang tidak berhubungan seolah-olah
            berhubungan adalah kebohongan kecil yang tidak perlu.
          </p>
        </div>
      </section>

      {/* ── Cakupan korpus ─────────────────────────────────────── */}
      <section className="rounded-card border border-line/60 bg-cream/70 p-3.5">
        <p className="text-[11px] font-extrabold text-deep">
          Angka hari ini, dihitung
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          {FLORA.length} spesies dan {RECIPES.length} resep. Pada {hari.tanggal}
          , penelusuran menunjuk resep{" "}
          <span className="font-bold text-deep">{hari.judulResep}</span>
          {hari.terhubung ? (
            <>
              {" "}
              yang benar-benar memakai{" "}
              <span className="font-bold text-deep">{hari.commonName}</span>.
            </>
          ) : (
            <> — yang tidak memakai satu pun spesies di kitab.</>
          )}{" "}
          Nilainya berubah setiap hari, dan setiap hari bisa diperiksa ulang
          karena pilihannya ditentukan tanggal, bukan acak.
        </p>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link
          href="/pustaka-taru"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Pustaka Taru
        </Link>
        <Link href="/jelajah" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Jelajah keterkaitan
        </Link>
        <Link href="/arsip" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Arsip rujukan
        </Link>
      </div>
    </div>
  );
}
