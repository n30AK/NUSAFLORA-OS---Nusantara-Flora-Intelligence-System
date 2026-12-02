import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * NUSAFLORA OS — uji statistik pemakaian.
 *
 * Statistik adalah tempat paling mudah menipu diri sendiri: mudah sekali
 * menambahkan "sesuatu yang berguna nanti" ke dalam catatan, dan tiba-tiba
 * berkas itu berisi alamat IP. Uji ini mengunci janji di halaman kebijakan:
 * yang disimpan hanya angka, bukan orang.
 */

const DIR = mkdtempSync(join(tmpdir(), "nf-usage-"));
process.env.NUSAFLORA_DATA_DIR = DIR;
process.env.NF_COUNTER_PEPPER = "uji-pepper";

const usage = await import("./usage-service");
const { resetWriteChainsForTests } = await import("@/lib/store/json-store");

const IP = "203.0.113.77";
const UA = "Mozilla/5.0 (Linux; Android 14) Chrome/120";

beforeEach(() => {
  rmSync(DIR, { recursive: true, force: true });
  resetWriteChainsForTests();
});

afterEach(() => {
  rmSync(DIR, { recursive: true, force: true });
});

describe("yang tidak disimpan", () => {
  it("tidak menulis alamat IP maupun agen peramban ke berkas", async () => {
    await usage.catatKunjungan({ ip: IP, ua: UA });
    const raw = readFileSync(join(DIR, "usage.json"), "utf8");
    expect(raw).not.toContain(IP);
    expect(raw).not.toContain("Android 14");
    expect(raw).not.toContain("Chrome/120");
  });

  it("tidak menyimpan daftar halaman yang dibuka", async () => {
    await usage.catatKunjungan({ ip: IP, ua: UA });
    const isi = JSON.parse(readFileSync(join(DIR, "usage.json"), "utf8")) as Record<string, unknown>;
    const teks = JSON.stringify(isi);
    expect(teks).not.toMatch(/\/(kitab|resep|naskah|scan)/);
  });
});

describe("sidik pembaca", () => {
  it("berubah setiap hari, sehingga tidak bisa melacak orang lintas hari", () => {
    const senin = usage.sidikHarian(IP, UA, "2026-12-01");
    const selasa = usage.sidikHarian(IP, UA, "2026-12-02");
    expect(senin).not.toBe(selasa);
  });

  it("sama untuk orang yang sama pada hari yang sama", () => {
    expect(usage.sidikHarian(IP, UA, "2026-12-01")).toBe(usage.sidikHarian(IP, UA, "2026-12-01"));
  });

  it("berbeda untuk orang yang berbeda", () => {
    expect(usage.sidikHarian(IP, UA, "2026-12-01")).not.toBe(
      usage.sidikHarian("198.51.100.9", UA, "2026-12-01"),
    );
  });

  it("tidak mengandung alamat IP aslinya", () => {
    expect(usage.sidikHarian(IP, UA, "2026-12-01")).not.toContain("203.0.113");
  });
});

describe("penghitungan", () => {
  it("menghitung pembaca berbeda sekali walau membuka berkali-kali", async () => {
    await usage.catatKunjungan({ ip: IP, ua: UA });
    await usage.catatKunjungan({ ip: IP, ua: UA });
    await usage.catatKunjungan({ ip: IP, ua: UA });

    const r = await usage.ringkasanPemakaian();
    expect(r.hariIni.kunjungan).toBe(3);
    expect(r.hariIni.pembaca).toBe(1);
  });

  it("menghitung dua pembaca berbeda sebagai dua", async () => {
    await usage.catatKunjungan({ ip: IP, ua: UA });
    await usage.catatKunjungan({ ip: "198.51.100.9", ua: UA });
    const r = await usage.ringkasanPemakaian();
    expect(r.hariIni.pembaca).toBe(2);
  });
});
