import { describe, expect, it } from "vitest";
import { MANUSCRIPTS } from "@/lib/codex/manuscripts";
import { domainOf, usableUrl } from "@/lib/url/source-url";

/**
 * NUSAFLORA OS — penjaga tautan sumber.
 *
 * ── BUG YANG DIPERBAIKI ───────────────────────────────────────────────────
 * Tombol **Sumber digitalisasi ↗** pada halaman naskah membuka
 * `https://www.biodiversitylibrary.org/` — beranda perpustakaan, bukan kitab
 * yang sedang dibaca. Pembaca diklik-keluar dan tidak menemukan apa pun
 * tentang naskah itu.
 *
 * Sumbernya dua data yang menunjuk beranda, ditambah tiga naskah yang
 * mengaku "telah didigitalkan" tanpa alamat sama sekali. Uji ini menjaga
 * keduanya tidak kembali:
 *
 *   1. setiap `sourceUrl` harus menunjuk halaman isi, bukan beranda;
 *   2. `digitized: true` hanya sah bila ada `sourceUrl` yang lolos (1).
 */

describe("tautan sumber naskah", () => {
  it("tidak ada yang menunjuk beranda perpustakaan", () => {
    // Beranda lolos sebagai URL yang "valid", jadi tanpa aturan ini ia akan
    // diam-diam kembali setiap kali data ditambah.
    for (const m of MANUSCRIPTS) {
      if (!m.sourceUrl) continue;
      expect(
        usableUrl(m.sourceUrl),
        `${m.id} menunjuk beranda, bukan naskah: ${m.sourceUrl}`,
      ).toBe(m.sourceUrl);
    }
  });

  it("setiap naskah yang disebut digital punya alamat yang bisa dibuka", () => {
    const lying = MANUSCRIPTS.filter((m) => m.digitized && !usableUrl(m.sourceUrl));
    expect(
      lying.map((m) => m.id),
      "mengaku digital tanpa tautan yang benar-benar menunjuk naskah",
    ).toEqual([]);
  });

  it("naskah yang tidak digital tidak memamerkan tautan", () => {
    // Sebaliknya juga: tautan tanpa klaim status membingungkan. Kalau ada
    // alamat, statusnya harus jujur.
    for (const m of MANUSCRIPTS) {
      if (m.sourceUrl) {
        expect(m.digitized, `${m.id} punya tautan tetapi ditandai tidak digital`).toBe(true);
      }
    }
  });

  it("label menyebut apa yang pembaca temui, bukan sekadar 'sumber'", () => {
    for (const m of MANUSCRIPTS) {
      if (!m.sourceUrl) continue;
      expect(m.sourceLabel, `${m.id} tanpa sourceLabel`).toBeTruthy();
      expect((m.sourceLabel ?? "").length).toBeGreaterThan(8);
    }
  });

  it("domain terbaca manusia, tanpa www", () => {
    expect(domainOf("https://www.biodiversitylibrary.org/bibliography/569")).toBe(
      "biodiversitylibrary.org",
    );
    expect(domainOf("bukan-url")).toBe("tautan");
  });

  it("aturan usableUrl menolak yang tidak layak", () => {
    // Beranda dan varian bahasa.
    expect(usableUrl("https://example.org/")).toBeUndefined();
    expect(usableUrl("https://example.org")).toBeUndefined();
    expect(usableUrl("https://example.org/en/")).toBeUndefined();
    expect(usableUrl("https://example.org/index.html")).toBeUndefined();
    // Bukan https, atau kosong.
    expect(usableUrl("http://example.org/item/1")).toBeUndefined();
    expect(usableUrl("")).toBeUndefined();
    expect(usableUrl(undefined)).toBeUndefined();
    // Yang benar-benar menunjuk isi.
    expect(usableUrl("https://example.org/item/14377")).toBe("https://example.org/item/14377");
    expect(usableUrl("https://archive.org/details/Bali")).toBe(
      "https://archive.org/details/Bali",
    );
  });
});
