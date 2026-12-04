"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Pengelola } from "@/lib/ops/pengelola";

/**
 * Daftar pengelola dengan penyuntingan sebaris.
 *
 * Perubahan disimpan satu per satu, bukan lewat formulir besar: operator yang
 * membetulkan jabatan satu orang tidak perlu mengirim ulang seluruh daftar —
 * dan risiko menimpa perubahan orang lain menjadi jauh lebih kecil.
 */
export function DaftarPengelola({
  items,
  peran,
  diriku,
}: {
  items: readonly Pengelola[];
  peran: string;
  diriku: string;
}) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [jabatan, setJabatan] = useState("");

  const bolehUbah = peran === "pemilik";

  async function simpan(id: string, isi: Record<string, unknown>) {
    setSibuk(id);
    setGalat(null);
    try {
      const res = await fetch("/api/ops/pengelola", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...isi }),
      });
      const j = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !j.ok) {
        setGalat(j.error?.message ?? "Gagal menyimpan.");
        return;
      }
      setEdit(null);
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

      {items.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-8 text-center text-sm text-white/40">
          Belum ada akun pengelola di basis data ini. Buat yang pertama dengan{" "}
          <code className="rounded bg-white/10 px-1 py-0.5">
            scripts/ops-admin.mjs tambah
          </code>
          .
        </p>
      ) : null}

      <ul className="space-y-2">
        {items.map((p) => {
          const diri = p.id === diriku;
          return (
            <li
              key={p.id}
              className="rounded-xl border border-white/10 bg-white/5 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {p.nama}
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase text-white/60">
                      {p.peran}
                    </span>
                    {!p.aktif ? (
                      <span className="rounded-full bg-danger/20 px-2 py-0.5 text-[10px] font-semibold text-red-200">
                        nonaktif
                      </span>
                    ) : null}
                    {diri ? (
                      <span className="text-[10px] text-gold">ini Anda</span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-xs text-white/50">{p.email}</p>
                  <p className="mt-1.5 text-xs text-white/60">
                    {p.jabatan ? (
                      p.jabatan
                    ) : (
                      <span className="text-white/30">jabatan belum diisi</span>
                    )}
                  </p>
                  <p className="mt-1 text-[11px] text-white/35">
                    {p.masukTerakhir
                      ? `Terakhir masuk ${new Date(p.masukTerakhir).toLocaleString("id-ID")}`
                      : "Belum pernah masuk"}
                    {p.sesiAktif > 0 ? ` · ${p.sesiAktif} sesi aktif` : ""}
                  </p>
                </div>

                {bolehUbah ? (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEdit(edit === p.id ? null : p.id);
                        setJabatan(p.jabatan ?? "");
                      }}
                      className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-white/70 transition hover:bg-white/10"
                    >
                      {edit === p.id ? "Batal" : "Ubah jabatan"}
                    </button>
                    <button
                      type="button"
                      disabled={sibuk === p.id || diri}
                      onClick={() => void simpan(p.id, { disabled: p.aktif })}
                      title={
                        diri
                          ? "Anda tidak dapat menonaktifkan akun Anda sendiri"
                          : undefined
                      }
                      className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-white/70 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      {p.aktif ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </div>
                ) : null}
              </div>

              {edit === p.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void simpan(p.id, { jabatan });
                  }}
                  className="mt-3 flex gap-2"
                >
                  <input
                    value={jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    placeholder="Contoh: operator konten"
                    className="flex-1 rounded-lg border border-white/15 bg-deep/60 px-3 py-1.5 text-xs text-white outline-none placeholder:text-white/25 focus:border-gold"
                  />
                  <button
                    type="submit"
                    disabled={sibuk === p.id}
                    className="rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-deep disabled:opacity-60"
                  >
                    Simpan
                  </button>
                </form>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
