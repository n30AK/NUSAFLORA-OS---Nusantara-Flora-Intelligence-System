import { describe, expect, it } from "vitest";
import { CITATIONS, CITATION_BY_ID } from "./manuscripts";
import { MANUSCRIPTS } from "./manuscripts";

/**
 * Audit tautan sumber.
 *
 * ── MASALAH YANG DIPERBAIKI ───────────────────────────────────────────────
 * Pengguna melaporkan tombol "Buka sumber ↗" yang tidak membuka apa-apa.
 * Penyebabnya bukan satu tautan rusak, melainkan tiga hal berbeda:
 *
 *   1. sumber cetak yang memang tidak punya URL, tetapi halamannya tetap
 *      memutuskan untuk menampilkan tombol;
 *   2. tautan yang menunjuk domain umum (mis. halaman depan penerbit) sehingga
 *      pembaca tidak pernah sampai ke dokumennya;
 *   3. tautan yang tampak sah tetapi angkanya salah — Farmakope Herbal
 *      Indonesia Edisi II dikutip dengan nomor 187/2017, padahal nomor itu
 *      milik FROTI, dokumen yang berbeda; nomor yang benar 655/2017.
 *
 * Yang dapat diuji tanpa jaringan adalah bentuk dan konsistensi tautannya.
 * Itu yang ditegakkan di sini; kebenaran isi tetap tugas manusia yang
 * memeriksa dokumennya.
 */
describe("tautan sumber", () => {
  it("tidak pernah menampilkan tautan yang bukan https", () => {
    for (const c of CITATIONS) {
      if (!c.url) continue;
      expect(c.url.startsWith("https://"), `${c.id}: ${c.url}`).toBe(true);
    }
  });

  it("menolak tautan ke halaman depan saja", () => {
    /*
     * "https://www.kemenkes.go.id" bukan rujukan; pembaca harus mencarinya
     * sendiri dan tidak akan menemukannya. Tautan sah harus menunjuk ke
     * sesuatu yang lebih spesifik daripada domain telanjang.
     */
    const bareHomepage = /^https:\/\/[^/]+\/?$/;
    for (const c of CITATIONS) {
      if (!c.url) continue;
      expect(bareHomepage.test(c.url), `${c.id} menunjuk halaman depan`).toBe(
        false,
      );
    }
  });

  it("memakai alamat resmi Farmakope Herbal Indonesia, bukan nomor yang tertukar", () => {
    const fhi = CITATION_BY_ID["fhi-2"];
    expect(fhi).toBeDefined();
    // Nomor 187/2017 adalah FROTI. FHI Edisi II = 655/2017.
    expect(fhi!.note).not.toMatch(/187\/2017/);
    expect(fhi!.note).toMatch(/655\/2017/);
    // Halaman unduh resmi Ditjen Farmalkes.
    expect(fhi!.url).toContain("farmalkes.kemkes.go.id");
  });

  it("menyebut penerbit yang dapat dicari untuk setiap sumber cetak", () => {
    // Sumber yang tidak punya URL tetap harus dapat dilacak lewat cetaknya.
    const printed = CITATIONS.filter((c) => !c.url);
    expect(printed.length).toBeGreaterThan(0);
    for (const c of printed) {
      expect(
        c.publisher || c.author,
        `${c.id} tanpa penerbit dan tanpa penulis`,
      ).toBeTruthy();
      expect(c.title.length).toBeGreaterThan(8);
    }
  });

  it("memberi setiap naskah cara menemukannya kembali", () => {
    for (const m of MANUSCRIPTS) {
      const reachable = Boolean(m.sourceUrl) || m.accessNote.length > 10;
      expect(reachable, `${m.id} tidak dapat dilacak`).toBe(true);
    }
  });

  it("tidak mengarang tautan untuk praktik lisan yang tidak bernaskah", () => {
    const folk = MANUSCRIPTS.find((m) => m.id === "kebiasaan-rakyat");
    expect(folk).toBeDefined();
    expect(folk!.sourceUrl).toBeUndefined();
    expect(folk!.recipeCount).toBeNull();
    expect(folk!.accessNote).toMatch(/tidak ada naskah/i);
  });
});
