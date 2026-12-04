import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Manifest TWA adalah sumber kebenaran untuk APK: alamat situs, halaman
 * pembuka, dan nama versi. Tidak ada yang membacanya saat `next build`
 * berjalan, jadi kesalahan di sini hanya terlihat di APK yang sudah terpasang
 * di ponsel orang lain. Uji ini menjaganya tetap jujur.
 *
 * Dua kesalahan nyata yang pernah lolos ke APK terbit:
 *
 *   1. `appVersionName` — field ini TIDAK ADA di skema Bubblewrap. Yang
 *      dibaca adalah `appVersion`. Run 47268685625 menghasilkan APK dengan
 *      versionName "1.0.0" padahal manifest meminta "1.0.1", dan build tetap
 *      hijau karena tidak ada yang memeriksa hasilnya.
 *
 *   2. `fullScopeUrl` dan `webManifestUrl` masih menunjuk GitHub Pages.
 *      Scope yang berbeda dari `host` membuat TWA membuka tautan di luar
 *      aplikasi — keluar ke Custom Tab Chrome, bukan layar penuh.
 */

const mentah = readFileSync("twa-manifest.json", "utf8");
const m = JSON.parse(mentah) as Record<string, unknown>;

describe("twa-manifest.json — kontrak yang dibaca Bubblewrap", () => {
  it("memakai `appVersion`, bukan `appVersionName`", () => {
    expect(m.appVersion, "appVersion wajib ada: Bubblewrap membacanya sebagai versionName").toBeTruthy();
    expect(
      m.appVersionName,
      "appVersionName tidak dibaca Bubblewrap — menulisnya membuat APK menamai diri dengan versi lama",
    ).toBeUndefined();
  });

  it("nama versi berbeda dari kode versi", () => {
    // Bubblewrap memakai kode versi sebagai nama bila keduanya sama persis,
    // sehingga "1" menggantikan nama yang seharusnya.
    expect(String(m.appVersion)).not.toBe(String(m.appVersionCode));
  });

  it("kode versi naik seiring waktu dan berupa bilangan bulat", () => {
    expect(Number.isInteger(m.appVersionCode)).toBe(true);
    expect(m.appVersionCode as number).toBeGreaterThanOrEqual(1);
  });

  it("membuka halaman pindai, bukan beranda", () => {
    // Inti keluhan lama: APK membuka situs yang tidak punya kamera.
    expect(m.startUrl).toBe("/scan");
  });

  it("scope dan manifest berada di host yang sama dengan aplikasi", () => {
    const host = m.host as string;
    expect(host).toMatch(/\.workers\.dev$/);
    expect(m.fullScopeUrl).toBe(`https://${host}/`);
    expect(m.webManifestUrl).toBe(`https://${host}/manifest.webmanifest`);
  });

  it("tidak menyisakan alamat lama di mana pun", () => {
    // Satu tautan yang tertinggal cukup untuk melempar pengguna keluar dari
    // aplikasi di tengah pemakaian.
    expect(mentah).not.toMatch(/n30ak\.github\.io/);
  });

  it("ikon dan pintasan dilayani host aplikasi", () => {
    for (const kunci of ["iconUrl", "maskableIconUrl"]) {
      expect(m[kunci] as string, `${kunci} harus di host aplikasi`).toMatch(
        new RegExp(`^https://${(m.host as string).replace(/\./g, "\\.")}/`),
      );
    }
    const pintasan = m.shortcuts as Array<{ url: string; chosenIconUrl: string }>;
    expect(pintasan.length).toBeGreaterThan(0);
    for (const s of pintasan) {
      expect(s.url).toContain(m.host as string);
      expect(s.chosenIconUrl).toContain(m.host as string);
    }
  });
});
