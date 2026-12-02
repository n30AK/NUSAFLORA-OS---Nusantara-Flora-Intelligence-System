"use client";

import Link from "next/link";
import { useState } from "react";

type Langkah = "minta" | "pasang" | "selesai";

/**
 * Alur lupa sandi.
 *
 * ── KENAPA DUA LANGKAH, BUKAN SATU ────────────────────────────────────────
 * Aplikasi ini belum punya pengirim surel. Artinya tautan pemulihan lewat
 * surel tidak mungkin dibuat, dan berpura-pura mengirimkannya adalah
 * kebohongan yang membuat orang menunggu selamanya.
 *
 * Yang benar-benar ada: kurator menerbitkan token sekali pakai, lalu
 * menyerahkannya lewat kanal yang sudah terverifikasi. Karena itu alurnya
 * jujur menyebutkan hal ini, bukan menyembunyikannya di balik pesan
 * "silakan periksa kotak masuk".
 */
export function LupaSandiForm() {
  const [langkah, setLangkah] = useState<Langkah>("minta");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [sandi, setSandi] = useState("");
  const [ulangi, setUlangi] = useState("");
  const [lihat, setLihat] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const [galat, setGalat] = useState<readonly string[]>([]);
  const [busy, setBusy] = useState(false);

  async function minta(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setGalat([]);
    setPesan(null);
    try {
      const res = await fetch("/api/akun/lupa-sandi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { pesan?: string };
        error?: { message?: string };
      };
      if (!json.ok) {
        setGalat([json.error?.message ?? "Permintaan gagal."]);
        return;
      }
      setPesan(json.data?.pesan ?? "Permintaan dicatat.");
      setLangkah("pasang");
    } catch {
      setGalat(["Jaringan terputus. Coba lagi."]);
    } finally {
      setBusy(false);
    }
  }

  async function pasang(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setGalat([]);
    // Dicocokkan di sini, bukan hanya di server: salah ketik ulangan sandi
    // adalah kesalahan paling umum, dan mengirimnya ke server sebagai galat
    // token hanya membingungkan.
    if (sandi !== ulangi) {
      setGalat(["Kedua isian kata sandi belum sama."]);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/akun/ganti-sandi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: sandi }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { pesan?: string };
        error?: { message?: string };
      };
      if (!json.ok) {
        setGalat([json.error?.message ?? "Kata sandi gagal diganti."]);
        return;
      }
      setPesan(json.data?.pesan ?? "Kata sandi diganti.");
      setLangkah("selesai");
    } catch {
      setGalat(["Jaringan terputus. Coba lagi."]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-card border border-line/80 bg-white p-4 shadow-card">
      {langkah === "minta" ? (
        <form onSubmit={minta} className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-muted">
              Surel akun Anda
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              inputMode="email"
              maxLength={254}
              className="w-full rounded-btn border border-line px-3 py-2 text-[13px] text-deep focus:border-leaf focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="nf-btn-gold w-full disabled:opacity-60"
          >
            {busy ? "Memproses…" : "Minta token pemulihan"}
          </button>
        </form>
      ) : null}

      {langkah === "pasang" ? (
        <form onSubmit={pasang} className="space-y-3">
          {pesan ? (
            <p className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-[11px] leading-relaxed text-deep">
              {pesan}
            </p>
          ) : null}

          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-muted">
              Token dari kurator
            </span>
            <input
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              autoComplete="one-time-code"
              spellCheck={false}
              className="w-full rounded-btn border border-line px-3 py-2 font-mono text-[13px] text-deep focus:border-leaf focus:outline-none"
            />
          </label>

          <div>
            <label
              htmlFor="sandi-baru"
              className="mb-1 block text-[11px] font-bold text-muted"
            >
              Kata sandi baru — minimal 10 karakter
            </label>
            <div className="flex gap-2">
              <input
                id="sandi-baru"
                type={lihat ? "text" : "password"}
                required
                value={sandi}
                onChange={(e) => setSandi(e.target.value)}
                autoComplete="new-password"
                maxLength={200}
                className="w-full min-w-0 rounded-btn border border-line px-3 py-2 text-[13px] text-deep focus:border-leaf focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setLihat((v) => !v)}
                aria-pressed={lihat}
                aria-controls="sandi-baru"
                className="shrink-0 rounded-btn border border-line bg-white px-3 text-[11px] font-bold text-teal-deep transition hover:bg-cream"
              >
                {lihat ? "Sembunyikan" : "Lihat"}
              </button>
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-muted">
              Ulangi kata sandi baru
            </span>
            <input
              type={lihat ? "text" : "password"}
              required
              value={ulangi}
              onChange={(e) => setUlangi(e.target.value)}
              autoComplete="new-password"
              maxLength={200}
              className="w-full rounded-btn border border-line px-3 py-2 text-[13px] text-deep focus:border-leaf focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="nf-btn-gold w-full disabled:opacity-60"
          >
            {busy ? "Menyimpan…" : "Pasang kata sandi baru"}
          </button>
          <p className="text-[11px] leading-relaxed text-muted">
            Memasang sandi baru memutus{" "}
            <strong className="text-deep">semua sesi</strong> akun ini di semua
            perangkat — termasuk sesi yang mungkin bukan milik Anda.
          </p>
        </form>
      ) : null}

      {galat.length > 0 ? (
        <ul
          role="alert"
          className="mt-3 list-disc space-y-0.5 rounded-xl border border-danger/30 bg-danger-soft/50 py-2 pl-7 pr-3 text-[11px] leading-relaxed text-ink/85"
        >
          {galat.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
      ) : null}

      {langkah === "selesai" ? (
        <div className="space-y-3 text-center">
          <p className="rounded-xl border border-leaf/30 bg-leaf/10 px-3 py-3 text-[12px] leading-relaxed text-deep">
            {pesan}
          </p>
          <Link href="/masuk" className="nf-btn-gold inline-flex w-full">
            Masuk dengan sandi baru
          </Link>
        </div>
      ) : null}

      <p className="mt-3 text-center text-[11px] text-muted">
        <Link href="/masuk" className="font-bold text-teal-deep underline">
          ← Kembali ke halaman masuk
        </Link>
      </p>
    </div>
  );
}
