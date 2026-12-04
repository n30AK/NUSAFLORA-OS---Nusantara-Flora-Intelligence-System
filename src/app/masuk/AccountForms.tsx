"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/brand/Icon";

interface Account {
  id: string;
  email: string;
  name: string;
  role: string;
}

const EMPTY = { email: "", password: "", name: "" };

/**
 * Tombol "lihat sandi".
 *
 * ── MENGAPA INI PENTING, BUKAN KEMEWAHAN ──────────────────────────────────
 * Di ponsel, mengetik kata sandi panjang dengan satu jempol adalah pekerjaan
 * yang sering salah. Tanpa cara melihat apa yang sudah diketik, orang
 * menyerah lalu memilih sandi pendek — yang justru melemahkan akunnya.
 * Menampilkan sandi sementara mengurangi itu.
 *
 * `aria-pressed` dan label yang berubah dibutuhkan pembaca layar: tombol yang
 * hanya berganti ikon tidak menyampaikan apa pun kepada pengguna tunanetra.
 */
function ToggleSandi({
  terlihat,
  onToggle,
  id,
}: {
  terlihat: boolean;
  onToggle: () => void;
  id: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={terlihat}
      aria-controls={id}
      className="shrink-0 rounded-btn border border-line bg-white px-3 text-[11px] font-bold text-teal-deep transition hover:bg-cream"
    >
      {terlihat ? "Sembunyikan" : "Lihat"}
    </button>
  );
}

/**
 * Apakah kredensial ini juga berlaku untuk dashboard admin?
 *
 * Dipanggil SETELAH masuk sebagai warga berhasil, jadi ini bukan jalan pintas
 * untuk menebak kata sandi: percobaan yang gagal tidak mengubah apa pun dan
 * jawabannya tidak pernah ditampilkan. Yang dijawab hanya "ya" atau "tidak".
 *
 * Pembatasan laju `/api/ops/masuk` tetap berlaku — sepuluh percobaan per lima
 * menit per alamat — jadi fungsi ini tidak mempercepat brute force.
 */
async function cobaMasukAdmin(
  email: string,
  password: string,
): Promise<boolean> {
  try {
    const res = await fetch("/api/ops/masuk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function AccountForms({ next }: { next?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [form, setForm] = useState(EMPTY);
  const [lihatSandi, setLihatSandi] = useState(false);
  const [ingat, setIngat] = useState(true);
  const [errors, setErrors] = useState<readonly string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrors([]);
    const endpoint = mode === "masuk" ? "/api/akun/masuk" : "/api/akun/daftar";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "masuk" ? { ...form, ingat } : form),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { akun?: Account };
        error?: { message: string; details?: string[] };
      };
      if (!json.ok) {
        setErrors(
          json.error?.details?.length
            ? json.error.details
            : [json.error?.message ?? "Gagal."],
        );
        return;
      }

      // Pendaftaran belum membuat sesi (itu memaksa masuk ulang), jadi setelah
      // daftar berhasil formulir langsung beralih ke mode masuk dengan surel
      // yang baru diketik — bukan halaman kosong yang membingungkan.
      if (mode === "daftar") {
        const masuk = await fetch("/api/akun/masuk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: form.email,
            password: form.password,
            ingat,
          }),
        });
        if (masuk.ok) {
          /*
           * Akun warga dibuat. Kalau surel ini kebetulan juga akun admin
           * dashboard, pintu yang benar tetap /ops/masuk — akun admin bukan
           * akun warga, dan sesi keduanya sengaja terpisah.
           */
          const admin = await cobaMasukAdmin(form.email, form.password);
          if (admin) {
            router.push("/ops");
            router.refresh();
            return;
          }
        }
        if (!masuk.ok) {
          setMode("masuk");
          setErrors(["Akun dibuat. Silakan masuk dengan kata sandi Anda."]);
          return;
        }
      }

      /*
       * ── AKUN ADMIN TIDAK LEWAT PINTU INI ─────────────────────────────
       * Dashboard punya pintunya sendiri (`/ops/masuk`, cookie `nf_ops`).
       * Sesi warga dan sesi admin sengaja dipisah, jadi masuk di sini tidak
       * membuka dashboard sama sekali.
       *
       * Tetapi orang yang mengira pintunya sama akan mengetik kredensial
       * admin di sini, berhasil masuk, lalu mendarat di /saya dan melihat
       * aplikasi biasa — persis kebingungan yang membuat pemeriksaan ini
       * ditambahkan. Jadi: bila kredensialnya juga berlaku sebagai admin,
       * masuk lewat pintu yang benar dan pergi ke dashboard.
       */
      const admin = await cobaMasukAdmin(form.email, form.password);
      if (admin) {
        router.push("/ops");
        router.refresh();
        return;
      }

      // `next` hanya diterima bila berupa jalur internal. Membiarkan nilainya
      // apa adanya berarti formulir ini bisa dipakai mengalihkan orang ke
      // situs lain setelah masuk — pola yang dikenal sebagai open redirect.
      const tujuan =
        next && next.startsWith("/") && !next.startsWith("//") ? next : "/saya";
      router.push(tujuan);
      router.refresh();
    } catch {
      setErrors(["Jaringan terputus. Coba lagi."]);
    } finally {
      setBusy(false);
    }
  }

  const set =
    (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form
      onSubmit={submit}
      className="rounded-card border border-line/80 bg-white p-4 shadow-card"
    >
      <div
        role="tablist"
        aria-label="Masuk atau daftar"
        className="mb-3 flex rounded-pill bg-cream p-1"
      >
        {(["masuk", "daftar"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setErrors([]);
            }}
            className={`flex-1 rounded-pill px-3 py-1.5 text-[12px] font-extrabold transition ${
              mode === m ? "bg-deep text-white shadow-card" : "text-muted"
            }`}
          >
            {m === "masuk" ? "Masuk" : "Buat akun"}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {mode === "daftar" ? (
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-muted">
              Nama panggilan
            </span>
            <input
              value={form.name}
              onChange={set("name")}
              autoComplete="nickname"
              maxLength={60}
              className="w-full rounded-btn border border-line px-3 py-2 text-[13px] text-deep focus:border-leaf focus:outline-none"
            />
          </label>
        ) : null}

        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-muted">
            Surel
          </span>
          <input
            type="email"
            required
            value={form.email}
            onChange={set("email")}
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            className="w-full rounded-btn border border-line px-3 py-2 text-[13px] text-deep focus:border-leaf focus:outline-none"
          />
        </label>

        <div className="block">
          <span className="mb-1 flex items-baseline justify-between gap-2">
            <label htmlFor="sandi" className="text-[11px] font-bold text-muted">
              Kata sandi
              {mode === "daftar" ? (
                <span className="ml-1 font-normal text-muted/80">
                  — minimal 10 karakter
                </span>
              ) : null}
            </label>
            {mode === "masuk" ? (
              <Link
                href="/masuk/lupa"
                className="text-[11px] font-bold text-teal-deep underline"
              >
                Lupa sandi?
              </Link>
            ) : null}
          </span>
          <div className="flex gap-2">
            <input
              id="sandi"
              type={lihatSandi ? "text" : "password"}
              required
              value={form.password}
              onChange={set("password")}
              autoComplete={
                mode === "masuk" ? "current-password" : "new-password"
              }
              maxLength={200}
              className="w-full min-w-0 rounded-btn border border-line px-3 py-2 text-[13px] text-deep focus:border-leaf focus:outline-none"
            />
            <ToggleSandi
              id="sandi"
              terlihat={lihatSandi}
              onToggle={() => setLihatSandi((v) => !v)}
            />
          </div>
        </div>

        {mode === "masuk" ? (
          <label className="flex items-start gap-2 rounded-btn bg-cream px-3 py-2">
            <input
              type="checkbox"
              checked={ingat}
              onChange={(e) => setIngat(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--nf-color-accent-teal-deep)]"
            />
            <span className="text-[11px] leading-relaxed text-muted">
              <strong className="text-deep">Ingat saya di perangkat ini</strong>{" "}
              — berlaku 30 hari. Kosongkan bila memakai komputer bersama; sesi
              akan berakhir dalam 12 jam.
            </span>
          </label>
        ) : null}
      </div>

      {errors.length > 0 ? (
        <ul
          role="alert"
          className="mt-3 list-disc space-y-0.5 rounded-xl border border-danger/30 bg-danger-soft/50 py-2 pl-7 pr-3 text-[11px] leading-relaxed text-ink/85"
        >
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="nf-btn-gold mt-3 w-full disabled:opacity-60"
      >
        {busy ? "Memproses…" : mode === "masuk" ? "Masuk" : "Buat akun"}
      </button>

      <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <Icon
          name="batas"
          size={14}
          className="mt-0.5 shrink-0 text-teal-deep"
        />
        <span>
          Kata sandi diacak dengan scrypt sebelum disimpan — tidak dapat dibaca
          kembali, termasuk oleh kami.
        </span>
      </p>
    </form>
  );
}
