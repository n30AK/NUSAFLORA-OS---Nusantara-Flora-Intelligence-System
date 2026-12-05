"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { NavGroup } from "@/lib/nav";
import type { UbahanMenu } from "@/lib/ops/nav-hidup";
import { ruteAda } from "@/lib/ops/nav-hidup";

/**
 * Penyunting menu.
 *
 * ── MENGAPA SEMUA KELOMPOK TERBUKA SEKALIGUS ──────────────────────────────
 * Tugas di halaman ini adalah MEMBANDINGKAN, bukan mengisi formulir satu
 * butir. Menu yang disembunyikan di kelompok ketiga hanya masuk akal bila
 * kelompok lain terlihat di sebelahnya. Karena itu tidak ada akordeon.
 *
 * ── MENGAPA PERUBAHAN LANGSUNG TERSIMPAN ──────────────────────────────────
 * Setiap tombol melakukan satu perubahan dan menunggu jawabannya. Tidak ada
 * tombol "simpan semua": formulir besar membuat orang menunda menyimpan, lalu
 * menutup tab — dan perubahannya hilang tanpa ada yang tahu.
 */
export function EditorMenu({
  dasar,
  ubahan,
  bolehUbah,
  bermasalah,
}: {
  dasar: readonly NavGroup[];
  ubahan: readonly UbahanMenu[];
  bolehUbah: boolean;
  bermasalah: readonly { href: string; judul: string; ada: boolean }[];
}) {
  const router = useRouter();
  const peta = new Map(ubahan.map((u) => [u.href, u]));
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [baru, setBaru] = useState({
    href: "",
    judul: "",
    grup: dasar[0]?.id ?? "rujukan",
  });

  async function kirim(isi: Record<string, unknown>) {
    setSibuk(String(isi.href));
    setGalat(null);
    setPesan(null);
    try {
      const res = await fetch("/api/ops/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isi),
      });
      const j = (await res.json()) as {
        ok?: boolean;
        data?: { peringatan?: string };
        error?: { message?: string };
      };
      if (!res.ok || !j.ok) {
        setGalat(j.error?.message ?? "Gagal menyimpan.");
        return;
      }
      setPesan(j.data?.peringatan ?? "Tersimpan.");
      router.refresh();
    } catch {
      setGalat("Tidak dapat menghubungi server.");
    } finally {
      setSibuk(null);
    }
  }

  return (
    <div className="space-y-5">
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

      {bermasalah.length > 0 ? (
        <div className="rounded-xl border border-gold/30 bg-gold/10 px-4 py-3 text-[11px] leading-relaxed text-gold">
          <p className="font-semibold">Menu yang menunjuk halaman tidak ada</p>
          <ul className="mt-1 space-y-0.5">
            {bermasalah
              .filter((t) => !t.ada)
              .map((t) => (
                <li key={t.href}>
                  {t.judul} → <code>{t.href}</code>
                </li>
              ))}
          </ul>
          <p className="mt-1 text-gold/70">
            Tautan ini tetap tampil. Menghapusnya berarti menghapus janji yang
            sudah dibuat ke pengunjung.
          </p>
        </div>
      ) : null}

      {dasar.map((grup) => (
        <section
          key={grup.id}
          className="rounded-xl border border-white/10 bg-white/5 p-4"
        >
          <h2 className="font-heading text-sm font-semibold">{grup.title}</h2>
          <p className="mt-0.5 text-[11px] text-white/40">{grup.hint}</p>

          <ul className="mt-3 space-y-1.5">
            {grup.items.map((item) => {
              const u = peta.get(item.href);
              const tampil = u?.tampil !== false;
              return (
                <li
                  key={item.href}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-white/5 bg-deep/40 px-3 py-2"
                >
                  <span
                    className={`min-w-0 flex-1 text-xs ${tampil ? "text-white/85" : "text-white/30 line-through"}`}
                  >
                    {u?.judul?.trim() || item.label}
                    <span className="ml-2 font-mono text-[10px] text-white/25">
                      {item.href}
                    </span>
                  </span>

                  {u ? (
                    <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[9px] font-semibold tracking-wide uppercase text-gold">
                      diubah
                    </span>
                  ) : null}

                  {bolehUbah ? (
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        disabled={sibuk === item.href}
                        onClick={() =>
                          void kirim({ href: item.href, tampil: !tampil })
                        }
                        className="rounded-md border border-white/15 px-2 py-0.5 text-[10px] text-white/65 transition hover:bg-white/10 disabled:opacity-40"
                      >
                        {tampil ? "Sembunyikan" : "Tampilkan"}
                      </button>
                      <button
                        type="button"
                        disabled={sibuk === item.href}
                        onClick={() =>
                          void kirim({
                            href: item.href,
                            judul:
                              window.prompt(
                                "Judul menu:",
                                u?.judul ?? item.label,
                              ) ?? undefined,
                          })
                        }
                        className="rounded-md border border-white/15 px-2 py-0.5 text-[10px] text-white/65 transition hover:bg-white/10 disabled:opacity-40"
                      >
                        Judul
                      </button>
                      {u ? (
                        <button
                          type="button"
                          disabled={sibuk === item.href}
                          onClick={() =>
                            void kirim({ href: item.href, hapus: true })
                          }
                          className="rounded-md border border-white/15 px-2 py-0.5 text-[10px] text-white/65 transition hover:bg-white/10 disabled:opacity-40"
                        >
                          Kembalikan
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {bolehUbah ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const href = baru.href.trim();
            if (!href.startsWith("/")) {
              setGalat("Alamat harus diawali '/'.");
              return;
            }
            void kirim({
              href,
              judul: baru.judul.trim() || href,
              grup: baru.grup,
              buatan: true,
              tampil: true,
            });
            setBaru({ ...baru, href: "", judul: "" });
          }}
          className="rounded-xl border border-white/10 bg-white/5 p-4"
        >
          <h2 className="font-heading text-sm font-semibold">Tambah menu</h2>
          <p className="mt-0.5 text-[11px] text-white/40">
            Boleh menunjuk halaman mana pun. Bila halamannya belum ada, menu
            tetap dibuat — dan peringatannya ditampilkan di atas.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              value={baru.judul}
              onChange={(e) => setBaru({ ...baru, judul: e.target.value })}
              placeholder="Judul menu"
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-deep/60 px-3 py-1.5 text-xs text-white outline-none placeholder:text-white/25 focus:border-gold"
            />
            <input
              value={baru.href}
              onChange={(e) => setBaru({ ...baru, href: e.target.value })}
              placeholder="/alamat"
              required
              className="w-40 rounded-lg border border-white/15 bg-deep/60 px-3 py-1.5 font-mono text-xs text-white outline-none placeholder:text-white/25 focus:border-gold"
            />
            <select
              value={baru.grup}
              onChange={(e) => setBaru({ ...baru, grup: e.target.value })}
              className="rounded-lg border border-white/15 bg-deep/60 px-2 py-1.5 text-xs text-white outline-none focus:border-gold"
            >
              {dasar.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-deep"
            >
              Tambah
            </button>
          </div>
          {baru.href.startsWith("/") && !ruteAda(baru.href) ? (
            <p className="mt-2 text-[10px] text-gold/80">
              Belum ada halaman di {baru.href}. Menu tetap dapat dibuat, tetapi
              akan menunjuk halaman kosong.
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
