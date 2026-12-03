import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, posix } from "node:path";
import { FLORA } from "@/lib/codex/flora";
import { RECIPES } from "@/lib/codex/recipes";
import { MANUSCRIPTS } from "@/lib/codex/manuscripts";

/**
 * NUSAFLORA OS — penjaga halaman publik di GitHub Pages.
 *
 * ── MENGAPA UJI INI ADA ───────────────────────────────────────────────────
 * Situs publik pernah tampil 404 di `n30ak.github.io/NUSAFLORA-…/`. Bukan
 * karena aplikasinya rusak: Pages menyajikan `main:/docs`, dan folder itu
 * hanya memuat Markdown tanpa `index.html`. Kesalahan yang sama tidak boleh
 * terjadi lagi tanpa ada yang tahu lebih dulu.
 *
 * Uji ini memeriksa hasil `npm run pages:build`, bukan niatnya:
 *
 *   - `index.html` benar-benar ada di akar;
 *   - setiap tautan internal menunjuk berkas yang benar-benar ditulis —
 *     tautan relatif yang salah adalah penyebab 404 paling umum di Pages;
 *   - setiap spesies punya halaman, jadi tidak ada tautan mati dari indeks;
 *   - isinya tidak memuat klaim jumlah tanaman yang sudah dihapus, dan
 *     tidak memuat tombol yang akan gagal tanpa server.
 */

const DOCS = join(process.cwd(), "docs");

function htmlFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir)) {
    const full = join(dir, e);
    if (statSync(full).isDirectory()) htmlFiles(full, out);
    else if (e.endsWith(".html")) out.push(full);
  }
  return out;
}

/** Halaman yang dibangun generator, bukan dokumen Markdown. */
function builtPages(): string[] {
  // Penanda: setiap halaman hasil pembangun memuat gaya dan footer ini.
  return htmlFiles(DOCS).filter((f) => {
    const html = readFileSync(f, "utf8");
    return html.includes("--deep:#0B3D2E") && html.includes('class="site"');
  });
}

describe("halaman GitHub Pages", () => {
  it("mempunyai index.html di akar — tanpa ini Pages selalu 404", () => {
    expect(existsSync(join(DOCS, "index.html"))).toBe(true);
  });

  it("membangun satu halaman untuk setiap spesies", () => {
    const pages = builtPages();
    const missing = FLORA.filter(
      (f) => !existsSync(join(DOCS, "spesies", f.id, "index.html")),
    ).map((f) => f.id);
    expect(missing, `spesies tanpa halaman: ${missing.join(", ")}`).toEqual([]);
    expect(pages.length).toBeGreaterThanOrEqual(FLORA.length + 6);
  });

  it("setiap tautan internal menunjuk berkas yang benar-benar ada", () => {
    // Inilah yang membuat situs statis rusak diam-diam: tautan relatif yang
    // salah satu tingkat. Diperiksa dari setiap halaman, bukan sampel.
    const broken: string[] = [];
    for (const file of builtPages()) {
      const rel = file.slice(DOCS.length + 1).split("\\").join("/");
      /*
       * Halaman disajikan di URL foldernya: `lahan/index.html` adalah
       * `/lahan/`, dan tautan `spesies/` di sana berarti `/lahan/spesies/`.
       * Menyelesaikannya dari folder berkas (`lahan`) sudah benar; yang
       * salah adalah menormalkan `""` menjadi `"."`. Untuk berkas di akar
       * (`index.html`), basisnya adalah akar itu sendiri.
       */
      const html = readFileSync(file, "utf8");
      for (const m of html.matchAll(/href="([^"#:]+)(?:#[^"]*)?"/g)) {
        const href = m[1]!;
        if (href.startsWith("mailto:") || href.startsWith("http")) continue;
        if (!href.startsWith(".") && !href.startsWith("/")) {
          // Tautan tanpa awalan pada halaman hasil build selalu relatif
          // terhadap halaman itu sendiri; diperiksa sebagai jalur biasa.
        }
        // Halaman di akar ditulis ke `index.html` tetapi disajikan di `/`,
        // jadi tautannya relatif terhadap akar situs, bukan terhadap berkas.
        const base = rel === "index.html" ? "" : posix.dirname(rel);
        const target = posix.normalize(posix.join(base, href));
        const asFile = join(DOCS, target);
        const asDir = join(DOCS, target, "index.html");
        if (!existsSync(asFile) && !existsSync(asDir)) broken.push(`${rel} → ${href}`);
      }
    }
    expect(broken, broken.slice(0, 12).join("\n")).toEqual([]);
  });

  it("tidak memuat klaim jumlah yang sudah dihapus", () => {
    for (const file of builtPages()) {
      const html = readFileSync(file, "utf8");
      expect(html, `${file} masih memuat klaim lama`).not.toMatch(/30[.,]000/);
    }
  });

  it("menyebut batasnya: tidak memindai, tidak menerima kiriman, tidak punya akun", () => {
    // Halaman statis yang menampilkan tombol "Scan" akan membawa pengunjung
    // ke kegagalan. Batas ini harus tertulis di halaman yang dibaca.
    const about = readFileSync(join(DOCS, "kebijakan", "index.html"), "utf8");
    expect(about).toMatch(/Memindai foto|memindai foto/);
    expect(about).toMatch(/Mengirim kontribusi|mengirim kontribusi/);
    expect(about).toMatch(/Membuat akun|membuat akun/);
  });

  it("tidak pernah menampilkan nilai enum mentah kepada pembaca", () => {
    // `traditional_only` atau `attributed` adalah nama di kode, bukan bahasa
    // manusia. Korpus sudah menyimpan labelnya (CLINICAL_LABEL dll.); halaman
    // wajib memakai label itu.
    // Hanya nama enum berbahasa Inggris yang bocor dari kode. Kata seperti
    // "perawatan" atau "kebugaran" adalah label sah berbahasa Indonesia.
    const raw = /\b(traditional_only|preclinical|clinical_early|clinical_supported|direct_quote|regional_variant|attributed)\b/;
    const offenders: string[] = [];
    for (const file of builtPages()) {
      const html = readFileSync(file, "utf8");
      const body = html.split("<body")[1] ?? "";
      if (raw.test(body.replace(/<[^>]+>/g, " "))) offenders.push(file.slice(DOCS.length + 1));
    }
    expect(offenders, `menampilkan enum mentah: ${offenders.slice(0, 5).join(", ")}`).toEqual([]);
  });

  it("angka di halaman berasal dari korpus", () => {
    const home = readFileSync(join(DOCS, "index.html"), "utf8");
    expect(home).toContain(`<b>${FLORA.length}</b>`);
    expect(home).toContain(`<b>${RECIPES.length}</b>`);
    expect(home).toContain(`<b>${MANUSCRIPTS.length}</b>`);
  });

  it(".nojekyll ada, supaya folder berawalan garis bawah tidak dibuang Jekyll", () => {
    expect(existsSync(join(DOCS, ".nojekyll"))).toBe(true);
  });

  it("setiap halaman punya judul dan deskripsi sendiri", () => {
    const seen = new Map<string, string>();
    for (const file of builtPages()) {
      const html = readFileSync(file, "utf8");
      const title = /<title>(.*?)<\/title>/.exec(html)?.[1] ?? "";
      const desc = /<meta name="description" content="(.*?)">/.exec(html)?.[1] ?? "";
      expect(title.length, `${file} tanpa judul`).toBeGreaterThan(8);
      expect(desc.length, `${file} tanpa deskripsi`).toBeGreaterThan(20);
      const dup = seen.get(title);
      expect(dup, `judul ganda: ${title}`).toBeUndefined();
      seen.set(title, file);
    }
  });

  it("dokumen Markdown lama tetap ada, tidak terhapus oleh pembangunan", () => {
    // Pembangun hanya boleh menghapus keluarannya sendiri. Catatan
    // arsitektur dan lisensi bukan hasil pembangunan.
    for (const doc of ["ARCHITECTURE.md", "KNOWLEDGE-BASE.md", "API.md"]) {
      expect(existsSync(join(DOCS, doc)), `${doc} hilang`).toBe(true);
    }
  });

  it("semua halaman siap untuk layar ponsel", () => {
    // Situs ini dibuka orang dari ponsel Android. Tanpa `viewport-fit=cover`
    // env(safe-area-inset-*) selalu nol, sehingga header menempel di bawah
    // status bar. Tabel lebar juga wajib punya pembungkus gulir: tanpa itu
    // seluruh halaman melebar dan teks terpotong di layar ~360px.
    for (const file of builtPages()) {
      const html = readFileSync(file, "utf8");
      expect(html, `${file} tanpa viewport-fit=cover`).toContain("viewport-fit=cover");
      expect(html, `${file} tanpa padding safe-area`).toContain("env(safe-area-inset-top)");
      if (html.includes("<table")) {
        expect(html, `${file} punya tabel tanpa pembungkus gulir`).toContain('class="gulir-x"');
        expect(html, `${file} div gulir tidak tertutup`).toContain("</table>\n</div>");
      }
    }
  });

  it("header ponsel punya menu garis tiga, bukan tautan yang melipat keluar", () => {
    // Cacat yang dilaporkan: di Android delapan tautan header melipat menjadi
    // beberapa baris di dalam kotak setinggi 3.5rem, sehingga menimpa logo dan
    // isi halaman. Perbaikannya tombol garis tiga dengan panel sendiri.
    for (const file of builtPages()) {
      const html = readFileSync(file, "utf8");
      expect(html, `${file} tanpa tombol menu ponsel`).toContain('class="nav-toggle"');
      expect(html, `${file} tanpa aria-label menu`).toContain('aria-label="Buka menu navigasi"');
      // Panel harus memuat seluruh tujuan, bukan sebagian.
      const panel = /<div class="panel">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? "";
      const tautan = (panel.match(/<a /g) ?? []).length;
      expect(tautan, `${file} panel menu tidak lengkap`).toBeGreaterThanOrEqual(8);
    }
  });
});
