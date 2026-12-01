"use client";

import { useState } from "react";
import {
  SHAPE_LABEL,
  VENATION_LABEL,
  HUE_LABEL,
  FLOWER_LABEL,
  type LeafObservation,
} from "@/lib/services/vision";
import type { FamilyGuess } from "@/lib/services/scan-engine";

/**
 * Layar "Satu langkah lagi".
 *
 * Ketika foto belum cukup untuk memilih satu jenis, aplikasi TIDAK menebak.
 * Ia menampilkan golongan yang terbaca dari foto (jahe-jahean, pisang-pisangan,
 * dan seterusnya) beserta ciri pembeda dan jebakan yang paling sering
 * menyesatkan di golongan itu. Orang yang memegang tanamannya memilih satu
 * ketukan; setelah itu sepuluh pemeriksa berjalan penuh.
 *
 * Mengapa tidak langsung menampilkan "kandidat teratas" saja: data uji pada
 * foto sungguhan menunjukkan tebakan per jenis sering salah (foto kunyit
 * terbaca cendana), sementara golongan familinya stabil. Menyembunyikan
 * ketidakpastian itu akan membuat aplikasi terdengar lebih pintar dan
 * berbahaya.
 */
export function CandidatePicker({
  observation,
  families,
  drugs,
  onChoose,
  onRetry,
}: {
  observation: LeafObservation | null;
  families: readonly FamilyGuess[];
  drugs: readonly string[];
  onChoose: (speciesId: string) => void;
  onRetry: () => void;
}) {
  const [open, setOpen] = useState<string | null>(families[0]?.family ?? null);

  return (
    <div className="space-y-4">
      <header>
        <p className="mb-1 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Satu langkah lagi
        </p>
        <h1 className="text-balance text-xl font-extrabold text-deep">
          Foto ini terbaca sebagai…
        </h1>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Dari satu foto, yang dapat dipastikan adalah <strong>golongan</strong> tumbuhan —
          bukan jenisnya. Pilih golongan yang paling cocok, lalu pilih tumbuhannya. Ini satu
          ketukan, dan hasilnya jauh lebih dapat dipercaya daripada tebakan.
        </p>
      </header>

      {observation ? (
        <section aria-labelledby="terbaca" className="rounded-card border border-line bg-cream p-3">
          <h2 id="terbaca" className="text-[11px] font-extrabold tracking-wide text-deep uppercase">
            Yang terbaca dari foto Anda
          </h2>
          <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted">
            <div>
              <dt className="inline font-semibold text-ink">Bentuk: </dt>
              <dd className="inline">
                {SHAPE_LABEL[observation.shape]}
                {observation.shapeCertain ? "" : " (tidak dinilai)"}
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold text-ink">Pertulangan: </dt>
              <dd className="inline">{VENATION_LABEL[observation.venation]}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-ink">Warna daun: </dt>
              <dd className="inline">{HUE_LABEL[observation.leafHue]}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-ink">Bunga: </dt>
              <dd className="inline">{FLOWER_LABEL[observation.flowerHue]}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-ink">Ciri terbaca: </dt>
              <dd className="inline">{observation.usableFeatures} dari 6</dd>
            </div>
            {observation.flowerHue === "purple" ? (
              <div className="col-span-2 mt-1 rounded-lg bg-danger-soft p-2 text-red-900">
                <strong>Bunga ungu terlihat.</strong> Kemungkinan besar ini kecubung atau
                kerabatnya — beracun. Jangan dicicipi atau direbus.
              </div>
            ) : null}
          </dl>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{observation.qualityNote}</p>
        </section>
      ) : null}

      <section aria-labelledby="kandidat" className="space-y-2">
        <h2 id="kandidat" className="text-sm font-extrabold text-deep">
          Golongan yang paling mirip
        </h2>
        <ul className="space-y-2">
          {families.map((f, i) => {
            const expanded = open === f.family;
            /*
             * Skor yang persis sama bukan peringkat, melainkan kesimpulan:
             * foto ini tidak dapat memisahkan kedua golongan. Menuliskannya
             * sebagai "kemungkinan 2" akan mengarang urutan yang tidak ada.
             */
            const tied = Math.abs(f.score - (families[0]?.score ?? 0)) < 0.005;
            return (
              <li key={f.family} className="rounded-card border border-line bg-white">
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : f.family)}
                  aria-expanded={expanded}
                  className="flex w-full items-start justify-between gap-2 p-3 text-left"
                >
                  <span>
                    <span className="block text-[10px] font-extrabold tracking-wide text-muted uppercase">
                      {tied
                        ? i === 0
                          ? "Paling mirip foto Anda"
                          : "Sama miripnya dengan yang di atas"
                        : `Kemungkinan ${i + 1}`}
                    </span>
                    <span className="block text-[15px] font-extrabold text-deep">{f.label}</span>
                    <span className="block text-[11px] italic text-muted">{f.family}</span>
                  </span>
                  <span className="shrink-0 rounded-pill bg-line/60 px-2 py-0.5 text-[11px] font-extrabold text-ink">
                    {Math.round(f.score * 100)}%
                  </span>
                </button>

                {expanded ? (
                  <div className="border-t border-line/70 px-3 py-2">
                    <p className="text-[12px] text-ink">{f.tell}</p>
                    <p className="mt-1.5 rounded-lg bg-warn-soft/70 p-2 text-[11px] leading-relaxed text-amber-950">
                      <strong>Hati-hati tertukar:</strong> {f.trap}
                    </p>
                    <p className="mt-2 text-[10px] font-extrabold tracking-wide text-muted uppercase">
                      Tumbuhan di golongan ini
                    </p>
                    <ul className="mt-1 grid gap-1.5">
                      {f.species.map((sp) => (
                        <li key={sp.id}>
                          <button
                            type="button"
                            onClick={() => onChoose(sp.id)}
                            className="nf-btn-ghost w-full text-left"
                          >
                            <span className="block text-[13px] font-bold text-deep">
                              {sp.commonName}
                            </span>
                            <span className="block text-[10px] italic text-muted">
                              {sp.scientificName}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <p className="rounded-card border border-line bg-cream p-3 text-[11px] leading-relaxed text-muted">
        Tidak menemukan tanaman Anda? Kitab memuat 19 tumbuhan obat utama; bila tanaman Anda
        tidak ada di sini, ini bukan berarti tanaman itu tidak berkhasiat — berarti kitab
        belum memuatnya, dan aplikasi ini menolak mengarang.
      </p>

      {drugs.length > 0 ? (
        <p className="text-[11px] text-muted">
          Obat yang Anda sebutkan ikut diperiksa: <strong>{drugs.join(", ")}</strong>.
        </p>
      ) : null}

      <button type="button" onClick={onRetry} className="nf-btn-ghost w-full">
        ↺ Ulangi dengan foto satu helai daun
      </button>
    </div>
  );
}
