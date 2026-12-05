"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

/**
 * Penyunting korpus.
 *
 * ── MENGAPA HANYA SEBAGIAN BIDANG YANG TAMPIL ─────────────────────────────
 * Halaman ini menyunting MONOGRAF — teks yang dibaca orang. Bentuk lengkap
 * `FloraTaxon` punya dua puluh bidang; menampilkan semuanya sekaligus membuat
 * orang kehilangan jejak, dan yang paling sering perlu dibetulkan justru
 * bidang yang sama berulang kali: nama, klaim, dosis, dan status konservasi.
 *
 * Bidang yang jarang disentuh (morfologi, persiapan) tetap dapat disunting
 * lewat API; menampilkannya di sini hanya akan mengubur yang penting.
 *
 * ── MENGAPA PERUBAHAN DISIMPAN PER SPESIES ────────────────────────────────
 * Satu formulir raksasa untuk 25 spesies berarti satu kesalahan ketik di
 * mana pun menahan seluruh suntingan. Menyimpan per spesies membuat setiap
 * tindakan kecil dan jelas akibatnya.
 */
interface BarisFlora {
  id: string;
  scientificName: string;
  commonName: string;
  localNames: readonly string[];
  family: string;
  habitat: string;
  conservation: string;
  claimAllowed: string;
  doseNote: string;
  toxic: boolean;
  endemic: boolean;
  protectedId: boolean;
  sitasi: number;
}

const KONSERVASI = ["LC", "NT", "VU", "EN", "CR", "DD", "NE"] as const;

export function EditorKorpus({
  flora,
  bidang,
  bolehUbah,
  adaBasisData,
}: {
  flora: readonly BarisFlora[];
  bidang: readonly string[];
  bolehUbah: boolean;
  adaBasisData: boolean;
}) {
  const router = useRouter();
  const [cari, setCari] = useState("");
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [draf, setDraf] = useState<Record<string, unknown>>({});

  const tersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q) return flora;
    return flora.filter(
      (f) =>
        f.commonName.toLowerCase().includes(q) ||
        f.scientificName.toLowerCase().includes(q) ||
        f.id.includes(q),
    );
  }, [flora, cari]);

  async function simpan(id: string) {
    setSibuk(id);
    setGalat(null);
    setPesan(null);
    try {
      const res = await fetch("/api/ops/korpus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, bidang: draf }),
      });
      const j = (await res.json()) as {
        ok?: boolean;
        data?: { bidangDiubah: string[] };
        error?: { message?: string };
      };
      if (!res.ok || !j.ok) {
        setGalat(j.error?.message ?? "Gagal menyimpan.");
        return;
      }
      const n = j.data?.bidangDiubah.length ?? 0;
      setPesan(
        n > 0
          ? `${n} bidang tersimpan. Perubahan tampil di aplikasi paling lambat 5 menit kemudian.`
          : "Tidak ada yang berubah.",
      );
      setTerbuka(null);
      setDraf({});
      router.refresh();
    } catch {
      setGalat("Tidak dapat menghubungi server.");
    } finally {
      setSibuk(null);
    }
  }

  return (
    <div className="space-y-3">
      {galat ? (
        <p className="rounded-lg bg-danger/15 px-3 py-2 text-xs text-red-200">
          {galat}
        </p>
      ) : null}
      {pesan ? (
        <p className="rounded-lg bg-white/10 px-3 py-2 text-xs text-white/70">
          {pesan}
        </p>
      ) : null}

      <input
        value={cari}
        onChange={(e) => setCari(e.target.value)}
        placeholder="Cari nama atau ID…"
        className="w-full rounded-lg border border-white/15 bg-deep/60 px-3 py-2 text-xs text-white outline-none placeholder:text-white/25 focus:border-gold"
      />

      <p className="text-[11px] text-white/35">
        {tersaring.length} dari {flora.length} spesies · {bidang.length} bidang
        dapat disunting
      </p>

      <ul className="space-y-1.5">
        {tersaring.map((f) => (
          <li
            key={f.id}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTerbuka(terbuka === f.id ? null : f.id);
                  setDraf({});
                  setPesan(null);
                }}
                className="min-w-0 flex-1 text-left"
              >
                <span className="block text-xs font-medium text-white/85">
                  {f.commonName}{" "}
                  <span className="font-normal text-white/30 italic">
                    {f.scientificName}
                  </span>
                </span>
                <span className="mt-0.5 block text-[10px] text-white/35">
                  {f.family} · {f.conservation} · {f.sitasi} sitasi
                </span>
              </button>
              <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[9px] text-white/40">
                {f.id}
              </span>
            </div>

            {terbuka === f.id ? (
              <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
                <label className="block">
                  <span className="mb-0.5 block text-[10px] text-white/45">
                    Nama umum
                  </span>
                  <input
                    defaultValue={f.commonName}
                    onChange={(e) =>
                      setDraf((d) => ({ ...d, commonName: e.target.value }))
                    }
                    className="w-full rounded-lg border border-white/15 bg-deep/60 px-2 py-1 text-xs text-white outline-none focus:border-gold"
                  />
                </label>

                <label className="block">
                  <span className="mb-0.5 block text-[10px] text-white/45">
                    Klaim yang diizinkan
                  </span>
                  <textarea
                    defaultValue={f.claimAllowed}
                    rows={2}
                    onChange={(e) =>
                      setDraf((d) => ({ ...d, claimAllowed: e.target.value }))
                    }
                    className="w-full rounded-lg border border-white/15 bg-deep/60 px-2 py-1 text-xs text-white outline-none focus:border-gold"
                  />
                  <span className="mt-0.5 block text-[10px] text-gold/70">
                    Mengubah klaim tanpa rujukan akan memunculkan temuan agen
                    Korpus — itu disengaja.
                  </span>
                </label>

                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-0.5 block text-[10px] text-white/45">
                      Status konservasi
                    </span>
                    <select
                      defaultValue={f.conservation}
                      onChange={(e) =>
                        setDraf((d) => ({ ...d, conservation: e.target.value }))
                      }
                      className="w-full rounded-lg border border-white/15 bg-deep/60 px-2 py-1 text-xs text-white outline-none focus:border-gold"
                    >
                      {KONSERVASI.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-0.5 block text-[10px] text-white/45">
                      Habitat
                    </span>
                    <input
                      defaultValue={f.habitat}
                      onChange={(e) =>
                        setDraf((d) => ({ ...d, habitat: e.target.value }))
                      }
                      className="w-full rounded-lg border border-white/15 bg-deep/60 px-2 py-1 text-xs text-white outline-none focus:border-gold"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-0.5 block text-[10px] text-white/45">
                    Catatan dosis
                  </span>
                  <input
                    defaultValue={f.doseNote}
                    onChange={(e) =>
                      setDraf((d) => ({ ...d, doseNote: e.target.value }))
                    }
                    className="w-full rounded-lg border border-white/15 bg-deep/60 px-2 py-1 text-xs text-white outline-none focus:border-gold"
                  />
                </label>

                <div className="flex flex-wrap items-center gap-3 text-[10px] text-white/60">
                  {(
                    [
                      ["toxic", "beracun", f.toxic],
                      ["endemic", "endemik", f.endemic],
                      ["protectedId", "dilindungi", f.protectedId],
                    ] as const
                  ).map(([kunci, label, nilai]) => (
                    <label key={kunci} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        defaultChecked={nilai}
                        onChange={(e) =>
                          setDraf((d) => ({ ...d, [kunci]: e.target.checked }))
                        }
                        className="accent-[#C9A227]"
                      />
                      {label}
                    </label>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!bolehUbah || !adaBasisData || sibuk === f.id}
                    onClick={() => void simpan(f.id)}
                    className="rounded-lg bg-gold px-3 py-1.5 text-[11px] font-semibold text-deep disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {sibuk === f.id ? "Menyimpan…" : "Simpan"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTerbuka(null);
                      setDraf({});
                    }}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-[11px] text-white/60"
                  >
                    Batal
                  </button>
                  {!adaBasisData ? (
                    <span className="self-center text-[10px] text-gold/80">
                      Tidak dapat menyimpan tanpa basis data.
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
