"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Formulir masuk dashboard.
 *
 * ── MENGAPA PESAN GALATNYA SATU KALIMAT ───────────────────────────────────
 * Server sengaja tidak membedakan "surel tidak dikenal" dari "sandi salah".
 * Formulir ini tidak boleh membocorkan perbedaan itu lewat kalimatnya —
 * termasuk lewat perilaku seperti menyorot kolom surel saja.
 *
 * ── MENGAPA TIDAK ADA "LUPA KATA SANDI" ───────────────────────────────────
 * Pemulihan lewat surel memerlukan layanan surel, dan akun admin hanya
 * segelintir. Memulihkan lewat jalur yang dapat dipicu siapa pun lebih
 * berbahaya daripada meminta pemegang kunci mengganti kata sandi dari sisi
 * server.
 */
/**
 * ── MENGAPA TUJUAN DIKIRIM SEBAGAI PROP, BUKAN DIBACA DENGAN HOOK ─────────
 * `useSearchParams()` hanya diketahui peramban. Memakainya di sini membuat
 * Next mengeluarkan formulir ini — dan pernah seluruh isi halaman — dari
 * render server, sehingga pengunjung melihat kerangka kosong sampai
 * JavaScript selesai dimuat.
 *
 * Halaman ini Server Component dan sudah menerima `searchParams` sebagai
 * prop. Nilainya dibaca di sana dan diteruskan ke sini sebagai string biasa.
 * Tidak ada hook yang membaca URL, jadi formulir ini dirender di server
 * seperti bagian halaman lainnya.
 */
export function FormMasuk({ tujuan }: { tujuan: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sedang, setSedang] = useState(false);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);
    setSedang(true);
    try {
      const res = await fetch("/api/ops/masuk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: sandi }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string; code?: string };
      };
      if (!res.ok || !data.ok) {
        setGalat(
          data.error?.code === "RATE_LIMITED"
            ? "Terlalu banyak percobaan. Tunggu lima menit."
            : (data.error?.message ?? "Gagal masuk."),
        );
        setSedang(false);
        return;
      }
      router.push(tujuan);
      router.refresh();
    } catch {
      setGalat("Tidak dapat menghubungi server. Periksa sambungan Anda.");
      setSedang(false);
    }
  }

  return (
    <form
      onSubmit={kirim}
      className="space-y-3 rounded-2xl bg-white/8 p-5 ring-1 ring-white/10"
    >
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-white/70">
          Surel
        </span>
        <input
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-white/15 bg-deep/60 px-3 py-2 text-sm text-white outline-none placeholder:text-white/25 focus:border-gold"
          placeholder="nama@surel.id"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-white/70">
          Kata sandi
        </span>
        <input
          type="password"
          autoComplete="current-password"
          required
          minLength={1}
          value={sandi}
          onChange={(e) => setSandi(e.target.value)}
          className="w-full rounded-lg border border-white/15 bg-deep/60 px-3 py-2 text-sm text-white outline-none placeholder:text-white/25 focus:border-gold"
          placeholder="Minimal 12 karakter"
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
        {sedang ? "Memeriksa…" : "Masuk"}
      </button>
    </form>
  );
}
