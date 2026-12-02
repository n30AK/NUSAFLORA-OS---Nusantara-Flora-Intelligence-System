import type { Metadata } from "next";
import { usableUrl } from "@/lib/url/source-url";
import Link from "next/link";
import {
  ARSIP,
  ARSIP_ALASAN_TIDAK_MENYIMPAN,
  ARSIP_TIPE_LABEL,
  arsipStats,
  type ArsipTipe,
} from "@/lib/codex/arsip";
import { VIDEO_ATURAN, videoStatus } from "@/lib/codex/video-slot";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Arsip Rujukan — Video, Bacaan, Lembaga",
  description:
    "Rujukan eksternal yang dikurasi: lembaga resmi, pustaka terbuka, dan kanal video. Setiap tautan menyebut alasannya dan batasnya.",
};

const ORDER: readonly ArsipTipe[] = [
  "lembaga",
  "pustaka-digital",
  "bacaan",
  "video",
];

export default function ArsipPage() {
  const stats = arsipStats();
  const vid = videoStatus();

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Arsip Rujukan" }]}
      />

      <ModuleHeader
        hero="default"
        eyebrow="Rujukan eksternal"
        title="Arsip rujukan: ke mana mencari lebih jauh"
        stats={[
          {
            value: arsipStats().total,
            label: "Rujukan",
            hint: "satu per satu",
          },
          {
            value: arsipStats().resmi,
            label: "Lembaga resmi",
            hint: "bukan blog",
          },
          {
            value: arsipStats().diperiksa,
            label: "Sudah ditengok",
            hint: "belum satu pun — menyusul",
          },
          {
            value: arsipStats().videoSpesifik,
            label: "Video spesifik",
            hint: "bukan hasil pencarian",
          },
        ]}
      >
        Korpus ini sengaja tidak mengklaim tahu segalanya. Halaman ini
        menunjukkan tempat mencarinya — dan untuk setiap tautan, menyebutkan{" "}
        <em>alasannya</em> serta <em>apa yang tidak diberikan</em> tautan itu.
      </ModuleHeader>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { k: "Tautan total", v: stats.total },
          { k: "Lembaga resmi", v: stats.resmi },
          { k: "Video tersimpan", v: 0 },
          { k: "Slot video", v: `${vid.terisi}/${vid.max}` },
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

      {/* ── Slot video komunitas ─────────────────────────────────── */}
      <section
        aria-labelledby="slot"
        className="rounded-card border-2 border-dashed border-leaf/40 bg-leaf/[0.03] p-4"
      >
        <h2 id="slot" className="text-sm font-extrabold text-deep">
          Enam slot video komunitas
        </h2>
        <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted">
          Video budidaya, pembuatan jamu, dan proses panen dari partisipan.
          Video <strong className="text-deep">tidak diunggah ke sini</strong> —
          Anda menempelkan tautan ke video yang sudah ada di kanal Anda. Kurator
          menontonnya utuh lebih dulu; setelah itu baru tayang, dengan nama Anda
          tetap tercantum.
        </p>

        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: vid.max }, (_, i) => (
            <li
              key={i}
              className="flex min-h-24 flex-col justify-center rounded-card border border-line/70 bg-white/60 p-3 text-center"
            >
              <span aria-hidden="true" className="text-base text-leaf/50">
                ▷
              </span>
              <p className="mt-1 text-[11px] font-bold text-muted">
                Slot {i + 1} — belum terisi
              </p>
              <p className="mt-0.5 text-[10px] text-muted/80">
                Belum ada video yang ditonton dan disetujui
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {VIDEO_ATURAN.map((a) => (
            <div
              key={a.t}
              className="rounded-card border border-line/60 bg-white p-2.5"
            >
              <p className="text-[11px] font-extrabold text-deep">{a.t}</p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
                {a.d}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-amber-950">
          <strong>Kenapa kosong:</strong> tidak ada video yang ditempelkan tanpa
          ditonton manusia. Slot kosong ditampilkan sebagai kosong — bukan diisi
          contoh karangan.
        </p>
      </section>

      {/* ── Kenapa video ditautkan ─────────────────────────────────── */}
      <section aria-labelledby="biaya">
        <SectionHeading
          eyebrow="Keandalan"
          title="Kenapa video ditautkan, bukan disimpan"
          description="Video bisa dihapus atau dijadikan privat oleh pemiliknya. Tautan hanya berguna selama sumbernya hidup — dan itu lebih jujur daripada mengklaim sesuatu yang tidak bisa kami jamin."
        />
        <h2 id="biaya" className="sr-only">
          Keandalan
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {ARSIP_ALASAN_TIDAK_MENYIMPAN.map((a) => (
            <li
              key={a.t}
              className="rounded-card border border-line/80 bg-white p-3"
            >
              <p className="text-[12px] font-extrabold text-deep">{a.t}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                {a.d}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Daftar arsip ─────────────────────────────────────────── */}
      {ORDER.map((tipe) => {
        const items = ARSIP.filter((e) => e.tipe === tipe);
        if (items.length === 0) return null;
        return (
          <section key={tipe} aria-labelledby={`t-${tipe}`}>
            <SectionHeading
              eyebrow={ARSIP_TIPE_LABEL[tipe]}
              title={`${items.length} tautan ${ARSIP_TIPE_LABEL[tipe].toLowerCase()}`}
              description={
                tipe === "video"
                  ? "Bukan rekomendasi video tertentu — alamat pencarian yang membuka jalannya."
                  : "Setiap entri menyebut alasannya ditautkan dan batasnya."
              }
            />
            <h2 id={`t-${tipe}`} className="sr-only">
              {ARSIP_TIPE_LABEL[tipe]}
            </h2>
            <ul className="space-y-2">
              {items.map((e) => (
                <li
                  key={e.id}
                  className="rounded-card border border-line/80 bg-white p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-extrabold text-deep">
                        {e.judul}
                      </p>
                      <p className="text-[10px] font-bold text-muted">
                        {e.penerbit}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-pill px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                        e.jenis === "resmi"
                          ? "bg-ok-soft text-green-950"
                          : "bg-warn-soft text-amber-950"
                      }`}
                    >
                      {e.jenis === "resmi" ? "Lembaga" : "Komunitas"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-ink/85">
                    {e.isi}
                  </p>
                  <div className="mt-2 space-y-1 border-t border-line/50 pt-1.5">
                    <p className="text-[11px] leading-relaxed text-ink/85">
                      <span className="font-extrabold text-leaf">
                        Kenapa ditautkan:{" "}
                      </span>
                      {e.alasan}
                    </p>
                    <p className="text-[11px] leading-relaxed text-amber-950">
                      <span className="font-extrabold">Batasnya: </span>
                      {e.batas}
                    </p>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {usableUrl(e.url) && (
                      <a
                        href={usableUrl(e.url)}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="nf-btn-ghost min-h-8 px-2.5 text-[10px]"
                      >
                        Buka situs asli ↗
                      </a>
                    )}
                    {e.terkait.map((r) => (
                      <Link
                        key={r}
                        href={r}
                        className="nf-btn-ghost min-h-8 px-2.5 text-[10px]"
                      >
                        {r}
                      </Link>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {/* ── Status kejujuran ─────────────────────────────────────── */}
      <section className="rounded-card border border-warn/40 bg-warn-soft/40 p-3.5">
        <p className="text-[11px] font-extrabold text-deep">
          Yang perlu Anda tahu
        </p>
        <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-amber-950">
          <li>
            <strong>0 dari {stats.total}</strong> tautan di halaman ini belum
            diperiksa satu per satu. Karena itu tidak ada satu pun yang ditandai
            &ldquo;terverifikasi&rdquo;.
          </li>
          <li>
            Situs eksternal bisa berubah, pindah, atau mati. Tautan yang mati
            akan diperbaiki bila dilaporkan — bukan dihapus diam-diam.
          </li>
          <li>
            Halaman ini <strong>tidak</strong> memberi restu atas isi situs
            luar. Ia hanya menyatakan ke mana harus melihat lebih jauh.
          </li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/media" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Media komunitas
        </Link>
        <Link href="/riset" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Antrean riset
        </Link>
        <Link href="/data" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Dataset terbuka
        </Link>
      </div>
    </div>
  );
}
