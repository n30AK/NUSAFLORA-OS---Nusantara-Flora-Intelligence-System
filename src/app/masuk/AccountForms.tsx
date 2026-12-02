"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface Account {
  id: string;
  email: string;
  name: string;
  role: string;
}

const EMPTY = { email: "", password: "", name: "" };

export function AccountForms() {
  const router = useRouter();
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [form, setForm] = useState(EMPTY);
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
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { akun?: Account };
        error?: { message: string; details?: string[] };
      };
      if (!json.ok) {
        setErrors(json.error?.details?.length ? json.error.details : [json.error?.message ?? "Gagal."]);
        return;
      }

      // Pendaftaran belum membuat sesi (itu memaksa masuk ulang), jadi setelah
      // daftar berhasil formulir langsung beralih ke mode masuk dengan surel
      // yang baru diketik — bukan halaman kosong yang membingungkan.
      if (mode === "daftar") {
        const masuk = await fetch("/api/akun/masuk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: form.email, password: form.password }),
        });
        if (!masuk.ok) {
          setMode("masuk");
          setErrors(["Akun dibuat. Silakan masuk dengan kata sandi Anda."]);
          return;
        }
      }

      router.push("/saya");
      router.refresh();
    } catch {
      setErrors(["Jaringan terputus. Coba lagi."]);
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form onSubmit={submit} className="rounded-card border border-line/80 bg-white p-4">
      <div role="tablist" aria-label="Masuk atau daftar" className="mb-3 flex rounded-pill bg-cream p-1">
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
            <span className="mb-1 block text-[11px] font-bold text-muted">Nama panggilan</span>
            <input
              value={form.name}
              onChange={set("name")}
              autoComplete="nickname"
              maxLength={60}
              className="w-full rounded-btn border border-line px-3 py-2 text-[13px] text-deep"
            />
          </label>
        ) : null}

        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-muted">Surel</span>
          <input
            type="email"
            required
            value={form.email}
            onChange={set("email")}
            autoComplete="email"
            maxLength={254}
            className="w-full rounded-btn border border-line px-3 py-2 text-[13px] text-deep"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-muted">
            Kata sandi
            {mode === "daftar" ? (
              <span className="ml-1 font-normal text-muted/80">— minimal 10 karakter</span>
            ) : null}
          </span>
          <input
            type="password"
            required
            value={form.password}
            onChange={set("password")}
            autoComplete={mode === "masuk" ? "current-password" : "new-password"}
            maxLength={200}
            className="w-full rounded-btn border border-line px-3 py-2 text-[13px] text-deep"
          />
        </label>
      </div>

      {errors.length > 0 ? (
        <ul role="alert" className="mt-3 list-disc space-y-0.5 rounded-xl border border-danger/30 bg-danger-soft/50 py-2 pl-7 pr-3 text-[11px] leading-relaxed text-ink/85">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : null}

      <button type="submit" disabled={busy} className="nf-btn-primary mt-3 w-full disabled:opacity-60">
        {busy ? "Memproses…" : mode === "masuk" ? "Masuk" : "Buat akun"}
      </button>

      <p className="mt-2 text-[11px] leading-relaxed text-muted">
        Kata sandi diacak dengan scrypt sebelum disimpan — tidak dapat dibaca kembali, termasuk oleh
        kami.
      </p>
    </form>
  );
}
