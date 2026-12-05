"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Formulir ganti kata sandi.
 *
 * Tiga kolom: sandi lama, sandi baru, ulangi sandi baru. Sandi lama diminta
 * meskipun pengguna sudah masuk — tanpa itu, siapa pun yang menemukan laptop
 * yang sedang terbuka dapat mengambil alih akun secara permanen.
 *
 * `autoComplete` sengaja diisi: `current-password` dan `new-password` membuat
 * pengelola kata sandi menawarkan untuk menyimpan yang baru, dan tanpa itu
 * orang akan memilih sandi yang mudah diingat — yang pada praktiknya berarti
 * sandi yang sama dengan akun lain.
 */
export function FormSandi({ paksa }: { paksa: boolean }) {
  const router = useRouter();
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [selesai, setSelesai] = useState(false);
  const [sedang, setSedang] = useState(false);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);

    if (baru.length < 12) {
      setGalat("Kata sandi baru minimal 12 karakter.");
      return;
    }
    if (baru !== ulang) {
      setGalat("Ulangi kata sandi tidak sama dengan yang baru.");
      return;
    }
    if (baru === lama) {
      setGalat("Kata sandi baru harus berbeda dari yang sekarang.");
      return;
    }

    setSedang(true);
    try {
      const res = await fetch("/api/ops/sandi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lama, baru }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        data?: { pesan?: string };
        error?: { message?: string };
      };
      if (!res.ok || !data.ok) {
        setGalat(data.error?.message ?? "Gagal mengganti kata sandi.");
        setSedang(false);
        return;
      }
      setSelesai(true);
      setLama("");
      setBaru("");
      setUlang("");
      router.refresh();
    } catch {
      setGalat("Tidak dapat menghubungi server. Periksa sambungan Anda.");
      setSedang(false);
    }
  }

  if (selesai) {
    return (
      <div className="mt-5 rounded-2xl bg-white/8 p-5 ring-1 ring-white/10">
        <p className="text-sm text-white">
          Kata sandi berhasil diganti. Sesi Anda di perangkat lain sudah
          diakhiri.
        </p>
        <a
          href="/ops"
          className="mt-4 inline-block rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-deep"
        >
          Lanjut ke dashboard
        </a>
      </div>
    );
  }

  return (
    <form
      onSubmit={kirim}
      className="mt-5 space-y-3 rounded-2xl bg-white/8 p-5 ring-1 ring-white/10"
    >
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-white/70">
          Kata sandi sekarang
        </span>
        <input
          type="password"
          autoComplete="current-password"
          required
          value={lama}
          onChange={(e) => setLama(e.target.value)}
          className="w-full rounded-lg border border-white/15 bg-deep/60 px-3 py-2 text-sm text-white outline-none placeholder:text-white/25 focus:border-gold"
          placeholder={
            paksa ? "sandi sementara yang Anda terima" : "sandi Anda sekarang"
          }
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-white/70">
          Kata sandi baru
        </span>
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          value={baru}
          onChange={(e) => setBaru(e.target.value)}
          className="w-full rounded-lg border border-white/15 bg-deep/60 px-3 py-2 text-sm text-white outline-none placeholder:text-white/25 focus:border-gold"
          placeholder="Minimal 12 karakter"
        />
        <span className="mt-1 block text-[11px] text-white/40">
          {baru.length > 0
            ? `${baru.length} karakter${baru.length < 12 ? " — belum cukup" : " — cukup"}`
            : "Panjang lebih penting daripada simbol."}
        </span>
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-white/70">
          Ulangi kata sandi baru
        </span>
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          value={ulang}
          onChange={(e) => setUlang(e.target.value)}
          className="w-full rounded-lg border border-white/15 bg-deep/60 px-3 py-2 text-sm text-white outline-none placeholder:text-white/25 focus:border-gold"
        />
      </label>

      {galat ? (
        <p
          role="alert"
          className="rounded-lg bg-danger/15 px-3 py-2 text-xs text-red-200"
        >
          {galat}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={sedang}
        className="w-full rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-deep transition hover:brightness-110 disabled:opacity-60"
      >
        {sedang ? "Menyimpan…" : "Ganti kata sandi"}
      </button>
    </form>
  );
}
