import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

/*
 * Situs publik harus dapat dipasang di ponsel.
 *
 * Sebelumnya `docs/` tidak punya manifest maupun service worker, jadi Chrome
 * tidak pernah menawarkan "Instal aplikasi" — dan tautan yang dibagikan ke
 * relasi hanya membuka tab peramban biasa. Uji ini menjaga agar hal itu tidak
 * diam-diam kembali.
 */
describe("situs publik docs/: dapat dipasang sebagai aplikasi", () => {
  it("manifest ada dan menunjuk cakupan yang benar", async () => {
    const mentah = await readFile("docs/manifest.webmanifest", "utf8");
    const m = JSON.parse(mentah);
    expect(m.name).toContain("NUSAFLORA");
    expect(m.display).toBe("standalone");
    expect(m.start_url).toMatch(
      /NUSAFLORA-OS---Nusantara-Flora-Intelligence-System\/$/,
    );
    expect(m.scope).toMatch(
      /NUSAFLORA-OS---Nusantara-Flora-Intelligence-System\/$/,
    );
    /* Ikon 192 dan 512 wajib ada, kalau tidak Chrome menolak memasang. */
    const ukuran = m.icons.map((i: { sizes: string }) => i.sizes);
    expect(ukuran).toContain("192x192");
    expect(ukuran).toContain("512x512");
    expect(
      m.icons.some((i: { purpose?: string }) => i.purpose === "maskable"),
    ).toBe(true);
  });

  it("service worker menyimpan halaman dan foto, dengan versi unik", async () => {
    const sw = await readFile("docs/sw.js", "utf8");
    expect(sw).toMatch(/const VERSI = "nusaflora-/);
    expect(sw).toContain("addEventListener");
    expect(sw).toContain("spesies/sp-kunyit/");
    expect(sw).toContain("img/foto/foto-sp-kunyit.webp");
    /*
     * addAll membatalkan SEMUA bila satu gagal; situs ini 159 halaman.
     * Yang diperiksa kode, bukan prosa: komentar di berkas itu menjelaskan
     * mengapa addAll ditinggalkan, dan menyebut namanya.
     */
    const kode = sw
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "");
    expect(kode).toContain("allSettled");
    expect(kode).not.toMatch(/cache\.addAll|\.addAll\(/);
  });

  it("pendaftaran memakai akar situs, bukan folder halaman", async () => {
    const js = await readFile("docs/pwa.js", "utf8");
    expect(js).toContain("sw.js");
    /* Cakupan dihitung dari lokasi berkas, bukan dari location.href. */
    expect(js).toMatch(/pwa\\\/pwa\\\.js/);
  });

  it("setiap halaman menautkan manifest dan pwa.js", async () => {
    const { readdir } = await import("node:fs/promises");
    async function html(dir: string): Promise<string[]> {
      const isi = await readdir(dir, { withFileTypes: true });
      const hasil: string[] = [];
      for (const e of isi) {
        const p = `${dir}/${e.name}`;
        if (e.isDirectory()) hasil.push(...(await html(p)));
        else if (e.name.endsWith(".html")) hasil.push(p);
      }
      return hasil;
    }
    const semua = await html("docs");
    expect(semua.length).toBeGreaterThan(150);

    const rusak: string[] = [];
    for (const f of semua) {
      const isi = await readFile(f, "utf8");
      if (!isi.includes('rel="manifest"')) rusak.push(`${f}: manifest`);
      if (!isi.includes("pwa.js")) rusak.push(`${f}: pwa.js`);
    }
    expect(rusak).toEqual([]);
  });

  it("berkas yang dirujuk manifest benar-benar ada", async () => {
    const { readFile: rf } = await import("node:fs/promises");
    const m = JSON.parse(await rf("docs/manifest.webmanifest", "utf8"));
    for (const ikon of m.icons as { src: string }[]) {
      const jalur = `docs${ikon.src.replace("/NUSAFLORA-OS---Nusantara-Flora-Intelligence-System", "")}`;
      const isi = await rf(jalur);
      expect(isi.length).toBeGreaterThan(100);
    }
  });
});
