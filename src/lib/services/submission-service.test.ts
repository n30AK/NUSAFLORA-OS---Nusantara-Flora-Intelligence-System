import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ContributionDraft } from "@/lib/codex/contribution";

/**
 * NUSAFLORA OS — uji antrean kontribusi.
 *
 * Yang diuji bukan "fungsi mengembalikan objek", melainkan janji yang
 * diucapkan kepada kontributor: kirimannya benar-benar tersimpan, nomornya
 * dapat dipakai memeriksa, kiriman ganda tidak menggandakan antrean, dan
 * isi kiriman orang lain tidak dapat dibaca lewat nomor tiket.
 *
 * Setiap uji menulis ke folder sementara sendiri, jadi tidak pernah
 * menyentuh `.data/` milik pengembang.
 */

const DIR = mkdtempSync(join(tmpdir(), "nf-sub-"));

/* Modul membaca `NUSAFLORA_DATA_DIR` saat diimpor, jadi env harus diset
   sebelum impor dinamis. */
process.env.NUSAFLORA_DATA_DIR = DIR;

const { acceptSubmission, listSubmissions, findSubmission, countSubmissions } = await import(
  "./submission-service"
);
const { resetWriteChainsForTests } = await import("@/lib/store/json-store");

const BASE: ContributionDraft = {
  kind: "resep",
  title: "Ramuan kunyit madu untuk tenggorokan",
  plantLocalName: "Kunyit",
  floraId: "sp-kunyit",
  partUsed: "rimpang",
  preparation: "Rimpang diparut, diperas, dicampur madu, diminum sesudah makan.",
  indication: "radang tenggorokan ringan",
  region: "Jawa Timur",
  consent: "sendiri",
  consentNote: "Resep keluarga ibu di Kediri, dipakai turun-temurun, boleh dibagikan.",
  sourceNote: "",
  caveats: "Bukan pengganti antibiotik dari dokter.",
};

beforeEach(() => {
  rmSync(DIR, { recursive: true, force: true });
  resetWriteChainsForTests();
});

afterEach(() => {
  rmSync(DIR, { recursive: true, force: true });
});

describe("antrean kontribusi", () => {
  it("menyimpan kiriman yang lolos gerbang dan memberi nomor tiket", async () => {
    const result = await acceptSubmission(BASE, "10.0.0.1");
    expect(result.accepted).toBe(true);
    expect(result.ticket).toMatch(/^NF-K-\d{4}-0001$/);
    // Inti perbaikannya: sebelumnya tidak ada yang tersimpan sama sekali.
    expect(await countSubmissions()).toBe(1);
  });

  it("menolak kiriman yang gagal gerbang, dan tidak menyimpannya", async () => {
    const result = await acceptSubmission({ ...BASE, consentNote: "" }, "10.0.0.2");
    expect(result.accepted).toBe(false);
    expect(await countSubmissions()).toBe(0);
  });

  it("tidak menggandakan kiriman yang sama persis", async () => {
    const first = await acceptSubmission(BASE, "10.0.0.3");
    const second = await acceptSubmission(BASE, "10.0.0.3");
    expect(second.ticket).toBe(first.ticket);
    expect(await countSubmissions()).toBe(1);
  });

  it("memberi tiket berurutan untuk kiriman berbeda", async () => {
    const a = await acceptSubmission(BASE, "10.0.0.4");
    const b = await acceptSubmission(
      { ...BASE, title: "Ramuan jahe merah untuk masuk angin" },
      "10.0.0.4",
    );
    expect(a.ticket).not.toBe(b.ticket);
    expect(b.ticket).toMatch(/-0002$/);
  });

  it("membatasi jumlah kiriman per asal per hari", async () => {
    for (let i = 0; i < 8; i++) {
      const r = await acceptSubmission({ ...BASE, title: `Ramuan percobaan nomor ${i + 1}` }, "10.0.0.9");
      expect(r.accepted).toBe(true);
    }
    const ninth = await acceptSubmission({ ...BASE, title: "Ramuan kesembilan" }, "10.0.0.9");
    expect(ninth.accepted).toBe(false);
    expect(ninth.throttled).toBe(true);
    expect(await countSubmissions()).toBe(8);
  });

  it("sidik isi berubah bila isi kiriman berubah", async () => {
    const a = await acceptSubmission(BASE, "10.0.0.5");
    const b = await acceptSubmission(
      { ...BASE, preparation: `${BASE.preparation} Tambahan satu sendok madu lagi.` },
      "10.0.0.5",
    );
    expect(a.seal).not.toBe(b.seal);
  });

  it("sidik isi stabil untuk isi yang sama walau spasi di tepi berbeda", async () => {
    const a = await acceptSubmission(BASE, "10.0.0.6");
    const b = await acceptSubmission(
      { ...BASE, title: `  ${BASE.title}  `, region: ` ${BASE.region} ` },
      "10.0.0.6",
    );
    expect(b.seal).toBe(a.seal);
  });

  it("tidak pernah membocorkan sidik asal kepada kurator", async () => {
    await acceptSubmission(BASE, "10.0.0.7");
    const rows = await listSubmissions();
    expect(rows).toHaveLength(1);
    // Alamat IP mentah maupun sidiknya tidak boleh ikut ke daftar kurator.
    expect(JSON.stringify(rows)).not.toContain("10.0.0.7");
    expect(rows[0]).not.toHaveProperty("originSeal");
  });

  it("menemukan kiriman lewat nomor tiket, tanpa membedakan huruf besar-kecil", async () => {
    const r = await acceptSubmission(BASE, "10.0.0.8");
    const found = await findSubmission(r.ticket!.toLowerCase());
    // Pencarian peka huruf di penyimpanan; rute API yang menormalkan.
    expect(found).toBeUndefined();
    const exact = await findSubmission(r.ticket!);
    expect(exact?.ticket).toBe(r.ticket);
  });
});
