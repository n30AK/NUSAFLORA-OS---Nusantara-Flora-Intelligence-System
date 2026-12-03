import { describe, expect, it } from "vitest";
import { readFile, readdir, stat } from "node:fs/promises";
import { join, dirname } from "node:path";

/**
 * Uji situs statis di `docs/`.
 *
 * ── MENGAPA BERKAS INI ADA ────────────────────────────────────────────────
 * `docs/` adalah keluaran yang di-commit, dan GitHub Pages menyajikan apa
 * adanya. Tidak ada perakit yang memeriksa tautannya: kalau path relatif salah,
 * tidak ada yang gagal — pengunjung hanya menemukan 404. Itu sudah pernah
 * terjadi: halaman kredit memakai `../../spesies/` padahal ia berada satu
 * tingkat, sehingga 25 tautan rusak diam-diam.
 *
 * Uji ini membaca keluaran yang benar-benar terbit, bukan sumbernya.
 */

async function semuaHtml(dir: string): Promise<string[]> {
  const hasil: string[] = [];
  for (const entri of await readdir(dir, { withFileTypes: true })) {
    const jalur = join(dir, entri.name);
    if (entri.isDirectory()) hasil.push(...(await semuaHtml(jalur)));
    else if (entri.name.endsWith(".html")) hasil.push(jalur);
  }
  return hasil;
}

describe("situs statis docs/: gambar flora", () => {
  it("setiap halaman spesies memuat foto lokal, bukan URL jaringan", async () => {
    const indeks = await readFile("docs/spesies/index.html", "utf8");
    // 25 kartu di indeks, masing-masing dengan satu foto bundel.
    expect(indeks.match(/img\/foto\/foto-sp-[a-z-]+\.webp/g)?.length ?? 0).toBe(
      25,
    );
    // Dan tidak satu pun meminta gambar dari host luar: itulah penyebab
    // pengguna hanya melihat vektor sebelumnya.
    expect(indeks).not.toContain("upload.wikimedia.org");
  });

  it("halaman spesies menyebut pemotret dan lisensinya", async () => {
    const kelor = await readFile("docs/spesies/sp-kelor/index.html", "utf8");
    expect(kelor).toContain("img/foto/foto-sp-kelor.webp");
    expect(kelor).toContain("Venkatx5");
    expect(kelor).toContain("CC BY-SA 3.0");
    expect(kelor).toContain('href="../../kredit-foto/"');
  });

  it("berkas foto benar-benar tersalin ke docs/img/foto", async () => {
    const { readdir } = await import("node:fs/promises");
    const ada = await readdir("docs/img/foto");
    expect(ada.length).toBe(25);
    for (const f of ada) expect(f).toMatch(/^foto-sp-[a-z-]+\.webp$/);
  });

  it("tidak ada halaman yang masih memuat gambar dari host luar", async () => {
    for (const jak of await semuaHtml("docs")) {
      const isi = await readFile(jak, "utf8");
      expect(isi, jak).not.toContain("upload.wikimedia.org");
    }
  });

  it("halaman kredit memuat seluruh 25 foto", async () => {
    const kredit = await readFile("docs/kredit-foto/index.html", "utf8");
    expect(kredit.match(/halaman berkas ↗<\/a>/g)?.length ?? 0).toBe(25);
    const keCommons =
      kredit.match(
        /href="https:\/\/commons\.wikimedia\.org\/wiki\/File:[^"]+"/g,
      ) ?? [];
    expect(keCommons.length).toBeGreaterThanOrEqual(25);
  });
});

describe("situs statis docs/: foto tidak lagi vektor", () => {
  it("halaman resep yang menyebut tanaman terdaftar memuat foto", async () => {
    // "Sayur Kelor" tanpa gambar kelor adalah halaman yang gagal menjelaskan
    // dirinya. Setiap resep yang bahannya ada di korpus harus menampilkannya.
    const { readdir } = await import("node:fs/promises");
    const { RECIPES } = await import("./recipes");
    const { FLORA } = await import("./flora");
    const idKorpus = new Set(FLORA.map((f) => f.id));

    const harus = RECIPES.filter((r) =>
      r.ingredients.some((i) => i.floraId && idKorpus.has(i.floraId)),
    );
    expect(harus.length).toBeGreaterThan(40);

    const kurang: string[] = [];
    for (const r of harus) {
      const isi = await readFile(`docs/resep/${r.id}/index.html`, "utf8").catch(() => "");
      if (!isi.includes("img/foto/")) kurang.push(r.id);
    }
    expect(kurang).toEqual([]);
    // Dan tidak ada satu pun yang jatuh ke vektor.
    for (const r of harus) {
      const isi = await readFile(`docs/resep/${r.id}/index.html`, "utf8");
      expect(isi, r.id).not.toContain("img/flora/");
    }
  });

  it("tidak ada halaman yang menampilkan ilustrasi vektor flora", async () => {
    for (const jak of await semuaHtml("docs")) {
      const isi = await readFile(jak, "utf8");
      expect(isi, jak).not.toContain("img/flora/");
    }
  });
});

describe("situs statis docs/: tautan internal", () => {
  it("tidak ada tautan atau gambar relatif yang menuju berkas tidak ada", async () => {
    const berkas = await semuaHtml("docs");
    const rusak: string[] = [];
    let diperiksa = 0;

    for (const jak of berkas) {
      const isi = await readFile(jak, "utf8");
      for (const m of isi.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const href = m[1];
        if (!href) continue;
        if (/^(https?:|mailto:|#|data:|javascript:)/.test(href)) continue;
        diperiksa += 1;
        const bersih = (href.split("#")[0] ?? "").split("?")[0] ?? "";
        if (!bersih) continue;
        let target = join(dirname(jak), bersih);
        const info = await stat(target).catch(() => null);
        if (info?.isDirectory()) target = join(target, "index.html");
        const ada = await stat(target)
          .then(() => true)
          .catch(() => false);
        if (!ada) rusak.push(`${jak.replace("docs/", "")} → ${href}`);
      }
    }

    // Angka ini menjaga agar uji benar-benar memeriksa sesuatu.
    expect(diperiksa).toBeGreaterThan(2000);
    expect(rusak).toEqual([]);
  });

  it("halaman kredit terjangkau dari navigasi setiap halaman", async () => {
    for (const jak of [
      "docs/index.html",
      "docs/spesies/index.html",
      "docs/resep/index.html",
    ]) {
      const isi = await readFile(jak, "utf8");
      expect(isi, jak).toContain("kredit-foto/");
    }
  });
});
