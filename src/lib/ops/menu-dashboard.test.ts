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

describe("jumlah agen: dihitung, bukan diketik", () => {
  /*
   * ── KENAPA ────────────────────────────────────────────────────────────
   * Dashboard pernah menulis "Tujuh agen" saat daftarnya sepuluh; prosa di
   * aplikasi menulis "audit 10 agen" saat rosternya sebelas; dokumen lain
   * menulis 11. Tidak satu pun dijaga kompilator, jadi semuanya bertahan
   * bertahun-tahun. Angka yang diketik tangan di layar adalah klaim, dan
   * klaim yang salah lebih buruk daripada tidak ada klaim.
   */
  const agenDashboard = readFileSync("src/lib/ops/agents.ts", "utf8");
  const roster = readFileSync("src/lib/agents/orchestrator.ts", "utf8");

  it("daftar agen dashboard berisi sepuluh entri", () => {
    const badan = agenDashboard.slice(
      agenDashboard.indexOf("export const AGEN"),
    );
    const daftar = badan.slice(0, badan.indexOf("];"));
    expect([...daftar.matchAll(/"[a-z-]+",/g)]).toHaveLength(10);
  });

  it("roster audit berisi sebelas entri", () => {
    const badan = roster.slice(roster.indexOf("export const AGENT_ROSTER"));
    expect([...badan.slice(0, 4000).matchAll(/^\s*\{\s*id: "/gm)]).toHaveLength(
      11,
    );
  });

  it("halaman /ops menghitung judulnya dari laporan", () => {
    const halaman = readFileSync("src/app/ops/page.tsx", "utf8");
    expect(halaman).toContain("{laporan.length} agen");
    expect(halaman).not.toMatch(/Tujuh agen/);
  });

  it("prosa aplikasi memakai AGENT_ROSTER.length", () => {
    const riset = readFileSync("src/lib/agents/research-agent.ts", "utf8");
    expect(riset).toContain("${AGENT_ROSTER.length} agen");
    expect(riset).not.toMatch(/audit 10 agen/);
  });

  it("ResepView tidak menyebut jumlah agen yang rapuh", () => {
    const v = readFileSync("src/components/codex/ResepView.tsx", "utf8");
    expect(v).not.toMatch(/menjadi 11 agen/);
  });
});
