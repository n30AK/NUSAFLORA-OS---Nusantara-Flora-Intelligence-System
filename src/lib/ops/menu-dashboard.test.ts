import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";

/**
 * NUSAFLORA OS — uji butir menu dashboard.
 *
 * ── KENAPA ────────────────────────────────────────────────────────────────
 * Menu dashboard adalah daftar `href` di dalam komponen, dan halaman adalah
 * folder di `src/app/ops/`. Tidak ada yang menghubungkan keduanya pada waktu
 * kompilasi: butir menu yang salah ketik akan menjadi tautan 404 di dalam
 * dashboard sendiri — tempat yang paling sulit dipercaya ketika rusak.
 *
 * Uji ini membandingkan keduanya, dua arah:
 *   · setiap butir menu punya halamannya;
 *   · setiap halaman punya butir menunya — kalau tidak, halaman itu tidak
 *     dapat ditemukan kecuali dengan mengetik URL-nya.
 */

const shell = readFileSync("src/app/ops/AdminShell.tsx", "utf8");

/** `href` di dalam larik `MENU`. */
const menu = [...shell.matchAll(/href:\s*"(\/ops[^"]*)"/g)].map((m) => m[1]!);

/** Folder halaman di bawah /ops, kecuali halaman masuk. Sembilan total. */
const halaman = [
  "page", // /ops
  "pemakaian",
  "korpus",
  "menu",
  "pengelola",
  "agen",
  "temuan",
  "tindakan",
  "peristiwa",
];

describe("menu ↔ halaman", () => {
  it("berisi sembilan butir — angka diuji, bukan diasumsikan", () => {
    /* Sembilan, bukan sepuluh: /ops + delapan sub-halaman. Angka ini ditulis
       sebagai hasil hitungan, dan uji akan gagal bila butir ditambah atau
       dibuang tanpa menyesuaikan keduanya. */
    expect(menu).toHaveLength(9);
  });

  it("setiap butir menu menunjuk halaman yang ada", () => {
    for (const m of menu) {
      const jalur =
        m === "/ops"
          ? "src/app/ops/page.tsx"
          : `src/app/ops${m.slice(4)}/page.tsx`;
      expect(
        existsSync(jalur),
        `butir menu ${m} tanpa halaman (${jalur})`,
      ).toBe(true);
    }
  });

  it("setiap halaman punya butir menu", () => {
    const href = new Set(menu);
    for (const h of halaman) {
      const target = h === "page" ? "/ops" : `/ops/${h}`;
      expect(href.has(target), `halaman ${target} tidak ada di menu`).toBe(
        true,
      );
    }
  });

  it("halaman masuk TIDAK ada di menu", () => {
    /* Ia satu-satunya halaman terbuka; menautkannya dari dalam dashboard
       hanya membingungkan orang yang sudah masuk. */
    expect(menu).not.toContain("/ops/masuk");
  });

  it("setiap halaman memeriksa sesinya sendiri", () => {
    /*
     * Penjagaan permintaan ada di `src/proxy.ts`, tetapi pemeriksaan sesi
     * dilakukan tiap halaman. Halaman baru yang lupa memanggil
     * `adminSekarang()` akan tampil terbuka bila gerbang proxy kelak berubah.
     */
    for (const h of halaman) {
      const jalur =
        h === "page" ? "src/app/ops/page.tsx" : `src/app/ops/${h}/page.tsx`;
      const isi = readFileSync(jalur, "utf8");
      expect(isi, `${jalur} tidak memeriksa sesi`).toContain("adminSekarang");
    }
  });
});
