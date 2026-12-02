"use client";

import { useState } from "react";
import type { Bidikan } from "@/lib/codex/storyboard";
import { SVG_BIDIKAN } from "@/lib/codex/storyboard-svg";

/**
 * Papan cerita visual.
 *
 * ── KENAPA DIGAMBAR DENGAN SVG, BUKAN FOTO STOK ────────────────────────────
 * Foto stok tumbuhan obat dari internet hampir selalu berlisensi terbatas, dan
 * repositori ini source-available — apa pun yang di-commit ikut didistribusikan.
 * Digambar di sini berarti: lisensi jelas (milik repo), ukuran kecil, dan
 * tidak ada orang yang fotonya dipakai tanpa izin.
 *
 * ── KENAPA TIDAK MEMAKAI GAMBAR HASIL AI ───────────────────────────────────
 * Untuk panduan merekam, gambar AI justru berbahaya: ia bisa menampilkan daun,
 * rimpang, atau alat yang bentuknya salah. Orang lalu merekam berdasarkan
 * gambaran yang keliru. Diagram sederhana lebih jujur — ia mengaku sebagai
 * diagram, bukan berpura-pura menjadi foto.
 */
export function StoryboardPanel({ bidikan }: { bidikan: readonly Bidikan[] }) {
  const [aktif, setAktif] = useState(0);
  const b = bidikan[aktif]!;

  return (
    <div className="space-y-3">
      {/* Pemilih bidikan — kontrol nyata, bukan hiasan */}
      <div role="tablist" aria-label="Pilih bidikan" className="flex flex-wrap gap-1.5">
        {bidikan.map((x, i) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={i === aktif}
            aria-controls="bidikan-panel"
            onClick={() => setAktif(i)}
            className={`min-h-9 rounded-pill px-3 text-[11px] font-extrabold transition ${
              i === aktif
                ? "bg-deep text-cream"
                : "border border-line/80 bg-white text-deep hover:bg-cream"
            }`}
          >
            Bidikan {x.nomor}
          </button>
        ))}
      </div>

      <div id="bidikan-panel" role="tabpanel" className="grid gap-3 md:grid-cols-[1.1fr_1fr]">
        {/* ── Bingkai bidikan ───────────────────────────────────── */}
        <figure className="overflow-hidden rounded-card border border-line/80 bg-deep">
          {/*
            SVG disimpan sebagai string di storyboard-svg.ts dan dipasang di
            sini. Berkas itu statis dan ditulis tangan — tidak ada masukan
            pengguna di dalamnya — jadi tidak ada data yang bisa disisipkan.
          */}
          <div
            className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: SVG_BIDIKAN[b.id] ?? "" }}
          />
          <figcaption className="border-t border-white/10 px-3 py-2 text-[10px] leading-relaxed text-cream/70">
            Diagram, bukan foto contoh. Ia menunjukkan <em>apa yang harus masuk bingkai</em> —
            bukan penampakan tumbuhan sebenarnya, karena diagram yang menyamar sebagai foto
            akan membuat orang merekam berdasarkan gambaran yang keliru.
          </figcaption>
        </figure>

        {/* ── Instruksi ─────────────────────────────────────────── */}
        <div className="space-y-2">
          <div>
            <h3 className="text-[13px] font-extrabold text-deep">{b.judul}</h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{b.aksi}</p>
          </div>

          <div className="rounded-card border border-leaf/30 bg-leaf/[0.05] p-2.5">
            <p className="text-[10px] font-extrabold tracking-wide text-leaf uppercase">
              Narasi — baca sambil merekam
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink/85 italic">
              &ldquo;{b.narasi}&rdquo;
            </p>
          </div>

          <dl className="grid gap-1.5 text-[10.5px] leading-relaxed">
            <div>
              <dt className="font-extrabold text-deep">Harus terlihat</dt>
              <dd className="text-muted">{b.harusTerlihat.join(" · ")}</dd>
            </div>
            <div>
              <dt className="font-extrabold text-deep">Alat</dt>
              <dd className="text-muted">{b.alat.join(" · ")}</dd>
            </div>
            <div>
              <dt className="font-extrabold text-red-900">Ditandai & ditolak</dt>
              <dd className="text-red-900/80">{b.dilarang.join(" · ")}</dd>
            </div>
          </dl>

          <div className="rounded-card border border-warn/40 bg-warn-soft/50 p-2.5">
            <p className="text-[10px] font-extrabold text-amber-950">Yang tidak dibuktikan</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-amber-950">{b.tidakMembuktikan}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
