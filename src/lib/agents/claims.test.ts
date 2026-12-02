import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * NUSAFLORA OS — penjaga janji, bukan penjaga tata bahasa.
 *
 * ── MASALAH YANG DICEGAH ───────────────────────────────────────────────────
 * Dua hal yang paling merusak kepercayaan pada aplikasi seperti ini, dan
 * keduanya pernah terjadi di repo ini:
 *
 *   1. Klaim yang tidak dapat dibuktikan. Metadata situs pernah berbunyi
 *      "Satu kamera untuk 30.000 tanaman Indonesia" ketika korpus berisi 25.
 *   2. Data pengguna yang ikut ter-commit. Kiriman warga dan hash kata sandi
 *      tidak boleh pernah ada di dalam repositori, bahkan sekali.
 *
 * Uji ini menahan keduanya: angka yang diklaim harus berasal dari korpus,
 * dan folder data harus diabaikan Git.
 */

const ROOT = process.cwd();

function files(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const full = join(dir, e);
    if (statSync(full).isDirectory()) files(full, out);
    else if (/\.(tsx?|json)$/.test(e)) out.push(full);
  }
  return out;
}

describe("klaim tentang jumlah", () => {
  it("tidak ada lagi angka 30.000 tanaman di antarmuka", () => {
    // Angka ini adalah janji yang tidak dapat ditepati korpus, dan setiap
    // peninjau akan menanyakannya lebih dulu daripada fitur apa pun.
    /* Komentar dikecualikan: berkas uji ini sendiri menjelaskan klaim lama
       itu, dan penjelasan bukan janji. Yang dipindai hanya teks yang bisa
       benar-benar sampai ke layar. */
    const offenders = files(join(ROOT, "src"))
      .filter((f) => !f.endsWith("claims.test.ts"))
      .filter((f) => {
        const src = readFileSync(f, "utf8")
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/^\s*\/\/.*$/gm, "");
        return /30[.,]000/.test(src);
      });
    expect(offenders, offenders.join(", ")).toEqual([]);
  });

  it("jumlah spesies yang ditampilkan berasal dari korpus, bukan diketik", () => {
    // Setiap kali jumlah spesies ditulis sebagai angka di UI, ia akan basi.
    // Yang diizinkan hanya interpolasi `${FLORA.length}` dan sejenisnya.
    const lib = join(ROOT, "src/app");
    const offenders: string[] = [];
    for (const f of files(lib)) {
      if (!f.endsWith(".tsx")) continue;
      const src = readFileSync(f, "utf8")
        .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
      for (const m of src.matchAll(/(?<![$\w])(\d{2,4})\s+spesies\b/g)) {
        offenders.push(`${f.replace(ROOT, "")}: "${m[0]}"`);
      }
    }
    expect(offenders, offenders.join("\n")).toEqual([]);
  });
});

describe("angka korpus tidak diketik di prosa aplikasi", () => {
  /**
   * Ini kesalahan yang paling sering terulang di repo ini: korpus tumbuh,
   * dan angka yang ditulis tangan tertinggal. Terakhir ditemukan tiga belas
   * tempat — termasuk kalimat yang DIUCAPKAN pendamping kepada pengguna
   * ("pencarian di 19 spesies, 101 resep, dan 10 naskah"), yang berarti
   * aplikasi berbohong dengan suara sendiri.
   *
   * Yang dilarang: angka diikuti kata benda korpus, di dalam string atau
   * JSX. Yang diizinkan: interpolasi `${FLORA.length}`. Komentar bebas.
   */
  const POLA = /(?<![$\w])(\d{1,4})\s+(spesies|monograf|resep|naskah|sitasi|praktik lahan|simpul gejala)\b/gi;

  function offenders(dir: string, out: string[] = []): string[] {
    for (const e of readdirSync(dir)) {
      const full = join(dir, e);
      if (statSync(full).isDirectory()) {
        offenders(full, out);
        continue;
      }
      if (!/\.(ts|tsx)$/.test(e) || e.includes(".test.")) continue;
      /*
       * `manuscripts.ts` memuat klaim SEJARAH tentang naskahnya ("disebut
       * memuat sekitar 3.000 resep jamu"). Itu isi naskah, bukan ukuran
       * korpus aplikasi, dan harus tetap apa adanya.
       */
      if (e === "manuscripts.ts") continue;

      const src = readFileSync(full, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");

      for (const m of src.matchAll(POLA)) out.push(`${full.replace(ROOT, "")}: "${m[0]}"`);
    }
    return out;
  }

  it("tidak ada jumlah korpus yang ditulis sebagai angka tetap", () => {
    const found = offenders(join(ROOT, "src/lib")).concat(offenders(join(ROOT, "src/app")));
    expect(found, found.join("\n")).toEqual([]);
  });
});

describe("data pengguna tidak masuk repositori", () => {
  it(".data/ diabaikan Git", () => {
    const ignore = readFileSync(join(ROOT, ".gitignore"), "utf8");
    expect(ignore).toMatch(/^\.data\/$/m);
  });

  it("berkas akun atau kiriman tidak ada di dalam folder sumber", () => {
    // Bila penyimpanan salah dikonfigurasi, berkasnya bisa muncul di src/.
    // Di sana ia akan ikut ter-commit tanpa disadari.
    const stray = files(join(ROOT, "src")).filter((f) =>
      /(accounts|sessions|submissions)\.json$/.test(f),
    );
    expect(stray, stray.join(", ")).toEqual([]);
  });

  it("tidak ada hash kata sandi yang tertulis di dalam kode", () => {
    // Hash scrypt yang ter-commit berarti sandi seseorang ada di riwayat Git.
    const offenders = files(join(ROOT, "src")).filter((f) =>
      /scrypt\$\d+\$\d+\$\d+\$[A-Za-z0-9+/=]{20,}/.test(readFileSync(f, "utf8")),
    );
    expect(offenders, offenders.join(", ")).toEqual([]);
  });
});
