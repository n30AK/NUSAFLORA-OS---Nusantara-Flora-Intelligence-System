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
  it("setiap halaman spesies memuat foto Commons", async () => {
    const indeks = await readFile("docs/spesies/index.html", "utf8");
    // 25 kartu di indeks, masing-masing dengan satu foto.
    expect(indeks.match(/upload\.wikimedia\.org/g)?.length ?? 0).toBe(25);
  });

  it("halaman spesies menyebut pemotret dan lisensinya", async () => {
    const kelor = await readFile("docs/spesies/sp-kelor/index.html", "utf8");
    expect(kelor).toContain("upload.wikimedia.org");
    expect(kelor).toContain("Venkatx5");
    expect(kelor).toContain("CC BY-SA 3.0");
    // Kredit harus menautkan ke halaman atribusi.
    expect(kelor).toContain('href="../../kredit-foto/"');
  });

  it("halaman kredit memuat seluruh 25 foto", async () => {
    const kredit = await readFile("docs/kredit-foto/index.html", "utf8");
    // Pola tautan yang sebenarnya, bukan kata "halaman berkas" yang juga
    // muncul di prosa pengantar halaman ini.
    expect(kredit.match(/halaman berkas ↗<\/a>/g)?.length ?? 0).toBe(25);
    // Dan setiap tautan menuju Commons, bukan ke tempat lain.
    const keCommons =
      kredit.match(
        /href="https:\/\/commons\.wikimedia\.org\/wiki\/File:[^"]+"/g,
      ) ?? [];
    expect(keCommons.length).toBeGreaterThanOrEqual(25);
    // Lisensi yang menuntut atribusi harus punya tautan teks lisensi.
    expect(kredit).toContain("creativecommons.org/licenses");
  });

  it("foto yang gagal dimuat punya cadangan berlabel", async () => {
    const kelor = await readFile("docs/spesies/sp-kelor/index.html", "utf8");
    // onerror menukar foto dengan ilustrasi, dan menandai wadahnya supaya
    // label "Ilustrasi sintetis" muncul — bukan dibiarkan tanpa label.
    expect(kelor).toContain("onerror=");
    expect(kelor).toContain("ilustrasi-sp-kelor.svg");
    expect(kelor).toContain("classList.add('sintetis')");
  });
});

describe("situs statis docs/: cadangan benar-benar ada", () => {
  it("setiap ilustrasi cadangan yang dirujuk ada di docs/img/flora", async () => {
    // Bug yang pernah terjadi: `onerror` menunjuk ilustrasi yang tidak pernah
    // disalin ke `docs/`, sehingga cadangannya sendiri 404.
    const { readdir } = await import("node:fs/promises");
    const ada = new Set(await readdir("docs/img/flora"));
    const html = await readFile("docs/spesies/sp-kelor/index.html", "utf8");
    const rujukan = [...html.matchAll(/ilustrasi-([a-z-]+)\.svg/g)].map((m) => `ilustrasi-${m[1]}.svg`);
    expect(rujukan.length).toBeGreaterThan(0);
    for (const r of new Set(rujukan)) expect(ada, r).toContain(r);
    // Dan jumlahnya genap satu per spesies, bukan sebagian.
    expect(ada.size).toBe(25);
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
