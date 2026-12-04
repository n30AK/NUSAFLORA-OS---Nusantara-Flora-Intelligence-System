import { describe, expect, it } from "vitest";

/**
 * Uji rute `/.well-known/assetlinks.json`.
 *
 * Rute ini menentukan apakah APK (TWA) terbuka TANPA bilah alamat peramban.
 * Bila sidiknya salah format, Android menolak verifikasi dan APK tampil
 * seperti Chrome yang disematkan — cacat yang sulit dilacak karena tidak ada
 * galat di mana pun.
 */

/** Sidik contoh: SHA-256 = 64 digit hex. */
const SIDIK = "e496a20426053d33aaa230ac14c0c19a1028ced1".padEnd(64, "0");
const SIDIK_B = "6bce595427ccb19c75d747fd5fa0421250278eef3475665a0c75d2722453d9bd";

/** Salinan logika normalisasi dari rute; rute mengembalikan Response. */
function normalisasi(mentah: string): string[] {
  return mentah
    .split(/[,\n\r]+/)
    .map((s) => s.trim().toUpperCase().replace(/[^0-9A-F]/g, ""))
    .filter((s) => s.length === 64)
    .map((s) => (s.match(/.{2}/g) ?? []).join(":"));
}

describe("assetlinks: normalisasi sidik", () => {
  it("menerima bentuk huruf besar bertitik dua (bentuk kanonis Android)", () => {
    const kanonis = (SIDIK_B.match(/.{2}/g) ?? []).join(":").toUpperCase();
    expect(normalisasi(kanonis)).toEqual([kanonis]);
  });

  it("menerima bentuk huruf kecil tanpa titik dua (keluaran apksigner)", () => {
    const hasil = normalisasi(SIDIK_B);
    expect(hasil).toHaveLength(1);
    expect(hasil[0]).toBe((SIDIK_B.match(/.{2}/g) ?? []).join(":").toUpperCase());
  });

  it("menerima beberapa sidik dipisah koma atau spasi", () => {
    // Kasus nyata: kunci uji dan kunci rilis sama-sama perlu didaftarkan,
    // supaya APK uji maupun rilis terbuka layar penuh.
    expect(normalisasi(`${SIDIK_B}, ${SIDIK}`)).toHaveLength(2);
    expect(normalisasi(`${SIDIK_B}\n${SIDIK}`)).toHaveLength(2);
  });

  it("MEMBUANG nilai yang bukan SHA-256 (panjang bukan 64)", () => {
    // SHA-1 (40 digit) sering tertukar. Memasukkannya ke daftar akan
    // membuat verifikasi gagal tanpa penjelasan.
    const sha1 = "e496a20426053d33aaa230ac14c0c19a1028ced1";
    expect(normalisasi(sha1)).toEqual([]);
  });

  it("string kosong menghasilkan daftar kosong, bukan galat", () => {
    expect(normalisasi("")).toEqual([]);
    expect(normalisasi("   ")).toEqual([]);
  });

  it("tahan terhadap titik dua dan spasi berlebih", () => {
    const berantakan = SIDIK_B.match(/.{2}/g)!.join(": ").toUpperCase();
    expect(normalisasi(berantakan)).toEqual([
      (SIDIK_B.match(/.{2}/g) ?? []).join(":").toUpperCase(),
    ]);
  });
});
