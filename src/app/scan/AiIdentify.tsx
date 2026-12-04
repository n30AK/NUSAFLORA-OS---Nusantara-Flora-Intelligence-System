"use client";

/**
 * NUSAFLORA OS — Panel pengenalan spesies dengan AI (Pl@ntNet).
 *
 * ── MENGAPA BERDIRI SENDIRI ──────────────────────────────────────────────
 * Pemindai ciri daun bekerja LURING dan tidak pernah mengirim foto. Panel ini
 * melakukan yang sebaliknya. Mencampur keduanya dalam satu tombol akan
 * menyembunyikan perbedaan yang paling penting bagi pengguna: apakah fotonya
 * meninggalkan ponsel atau tidak. Karena itu ia dipisah, diberi nama sendiri,
 * dan menjelaskan dirinya sendiri.
 *
 * ── PEMBERITAHUAN SEBELUM, BUKAN SESUDAH ─────────────────────────────────
 * Foto baru dikirim setelah pengguna membaca keterangan dan menekan tombol
 * yang menyebutkan tujuannya. Tidak ada pengiriman otomatis saat memilih
 * berkas: kalau pengguna berubah pikiran, tidak ada data yang keluar.
 */

import Link from "next/link";
import { useCallback, useRef, useState } from "react";

import { FLORA } from "@/lib/codex/flora";

interface Kandidat {
  readonly scientificName: string;
  readonly commonName: string | null;
  readonly family: string | null;
  readonly score: number;
  readonly speciesId: string | null;
}

type Tahap = "diam" | "siap" | "mengirim" | "hasil" | "galat";

export function AiIdentify({ onChoose }: { onChoose: (speciesId: string) => void }) {
  const [tahap, setTahap] = useState<Tahap>("diam");
  const [berkas, setBerkas] = useState<File | null>(null);
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  const [kandidat, setKandidat] = useState<readonly Kandidat[]>([]);
  const [pesan, setPesan] = useState<string | null>(null);
  const [sisa, setSisa] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const pilihBerkas = useCallback((f: File | null) => {
    if (!f) return;
    setBerkas(f);
    setPratinjau((lama) => {
      if (lama) URL.revokeObjectURL(lama);
      return URL.createObjectURL(f);
    });
    setKandidat([]);
    setPesan(null);
    setTahap("siap");
  }, []);

  const kirim = useCallback(async () => {
    if (!berkas) return;
    setTahap("mengirim");
    setPesan(null);
    try {
      const badan = new FormData();
      badan.append("images", berkas, berkas.name || "daun.jpg");
      badan.append("organ", "leaf");

      const res = await fetch("/api/scan/ai", { method: "POST", body: badan });
      const data = (await res.json().catch(() => null)) as
        | {
            ok?: boolean;
            kandidat?: Kandidat[];
            sisaKuota?: number | null;
            error?: { message?: string };
            message?: string;
          }
        | null;

      if (!res.ok) {
        setPesan(
          data?.error?.message ??
            data?.message ??
            `Layanan menjawab ${res.status}. Coba lagi sebentar.`,
        );
        setTahap("galat");
        return;
      }

      setKandidat(data?.kandidat ?? []);
      setSisa(typeof data?.sisaKuota === "number" ? data.sisaKuota : null);
      setTahap("hasil");
      if ((data?.kandidat ?? []).length === 0) {
        setPesan(
          "Tidak ada kandidat yang cukup yakin. Coba foto lebih dekat pada satu daun atau bunga.",
        );
      }
    } catch {
      setPesan(
        "Tidak dapat menghubungi server. Periksa sambungan, lalu coba lagi.",
      );
      setTahap("galat");
    }
  }, [berkas]);

  const yakin = (s: number) => Math.round(s * 100);

  return (
    <section
      aria-labelledby="ai-judul"
      className="rounded-2xl border border-line bg-white p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-extrabold tracking-[0.24em] text-leaf uppercase">
            Pengenalan AI
          </p>
          <h2 id="ai-judul" className="mt-0.5 text-lg font-extrabold text-deep">
            Sebutkan jenisnya dari foto
          </h2>
        </div>
        <span className="rounded-pill bg-info-soft px-2 py-0.5 text-[10px] font-bold text-deep">
          daring
        </span>
      </div>

      {/* Pemberitahuan: dibaca SEBELUM foto dikirim, bukan sesudah. */}
      <div className="mt-2 rounded-xl border border-line bg-cream p-2.5 text-[11px] leading-relaxed text-ink">
        <p>
          <strong className="text-deep">Foto Anda dikirim ke luar ponsel.</strong>{" "}
          Gambar diteruskan ke <strong>Pl@ntNet</strong> (layanan pengenal
          tanaman, Prancis) untuk dikenali. Menurut Pl@ntNet, foto hanya hidup
          di memori selama pengenalan dan <em>tidak disimpan</em>. Server
          NUSAFLORA juga tidak menyimpannya.
        </p>
        <p className="mt-1 text-muted">
          Butuh yang sepenuhnya luring? Pakai pemindai ciri daun di atas —
          ia hanya mengukur piksel di ponsel dan tidak mengirim apa pun.
        </p>
      </div>

      <input
        ref={inputRef}
        id="ai-berkas"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="sr-only"
        onChange={(e) => pilihBerkas(e.target.files?.[0] ?? null)}
      />

      {tahap === "diam" ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="nf-btn-primary mt-3 w-full"
        >
          📷 Ambil atau pilih foto untuk AI
        </button>
      ) : null}

      {pratinjau && tahap !== "diam" ? (
        <div className="mt-3 flex gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pratinjau}
            alt="Pratinjau foto yang akan dikirim"
            className="h-20 w-20 rounded-lg border border-line object-cover"
          />
          <div className="min-w-0 flex-1 text-[11px] text-muted">
            <p className="truncate font-semibold text-deep">
              {berkas?.name || "foto"}
            </p>
            <p>{Math.round((berkas?.size ?? 0) / 1024)} KB</p>
            <button
              type="button"
              onClick={() => {
                setBerkas(null);
                setPratinjau(null);
                setKandidat([]);
                setTahap("diam");
              }}
              className="mt-1 font-bold text-leaf underline"
            >
              Ganti foto
            </button>
          </div>
        </div>
      ) : null}

      {tahap === "siap" ? (
        <button type="button" onClick={kirim} className="nf-btn-primary mt-2 w-full">
          Kirim ke Pl@ntNet &amp; kenali
        </button>
      ) : null}

      {tahap === "mengirim" ? (
        <p className="mt-3 animate-pulse text-center text-[12px] font-bold text-deep">
          Mengirim foto dan menunggu jawaban…
        </p>
      ) : null}

      {pesan ? (
        <p
          role="alert"
          className="mt-2 rounded-xl bg-warn-soft p-2.5 text-[12px] leading-relaxed text-amber-950"
        >
          {pesan}
        </p>
      ) : null}

      {tahap === "hasil" && kandidat.length > 0 ? (
        <div className="mt-3 space-y-2">
          <p className="text-[11px] font-semibold text-muted">
            Kandidat menurut Pl@ntNet — pilih yang paling sesuai dengan
            tumbuhan di tangan Anda.
          </p>
          {kandidat.map((k) => (
            <div
              key={`${k.scientificName}-${k.score}`}
              className="rounded-xl border border-line p-2.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="min-w-0 text-[13px] font-extrabold text-deep">
                  {k.commonName ?? k.scientificName}
                  <span className="ml-1 font-normal italic text-muted">
                    {k.scientificName}
                  </span>
                </p>
                <span
                  className={`shrink-0 rounded-pill px-1.5 py-0.5 text-[10px] font-extrabold ${
                    k.score >= 0.6
                      ? "bg-ok-soft text-green-800"
                      : k.score >= 0.25
                        ? "bg-warn-soft text-amber-900"
                        : "bg-line/60 text-muted"
                  }`}
                >
                  {yakin(k.score)}%
                </span>
              </div>
              {k.family ? (
                <p className="text-[10px] text-muted">
                  Plantae · {k.family}
                </p>
              ) : null}
              {k.speciesId ? (
                <button
                  type="button"
                  onClick={() => onChoose(k.speciesId!)}
                  className="nf-btn-ghost mt-1.5 w-full text-[12px]"
                >
                  Buka dosis, racun &amp; sitasi
                </button>
              ) : (
                <p className="mt-1 text-[10px] leading-relaxed text-muted">
                  Tanaman ini belum ada di korpus NUSAFLORA ({FLORA.length}{" "}
                  spesies), jadi dosis dan sitasinya belum dapat ditampilkan.
                  Nama ilmiahnya tetap dicantumkan apa adanya.
                </p>
              )}
            </div>
          ))}
          {sisa !== null ? (
            <p className="text-[10px] text-muted">
              Sisa kuota pengenalan hari ini: {sisa}.
            </p>
          ) : null}
          <p className="text-[10px] leading-relaxed text-muted">
            Pengenalan oleh{" "}
            <strong className="text-deep">Pl@ntNet</strong> (my.plantnet.org).
            Hasil AI adalah <em>saran</em>, bukan kepastian — jangan
            mengonsumsi tumbuhan berdasarkan tebakan foto. Selalu konfirmasi
            ciri fisik dan, bila ragu, tanyakan kepada ahli botani atau
            apoteker.
          </p>
          <Link
            href="/kebijakan"
            className="block text-[10px] font-bold text-leaf underline"
          >
            Baca batas &amp; kebijakan
          </Link>
        </div>
      ) : null}
    </section>
  );
}
