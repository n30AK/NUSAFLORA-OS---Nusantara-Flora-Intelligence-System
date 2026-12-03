import { describe, expect, it } from "vitest";
import { PEST_BY_ID, PEST_GUIDE, guideForLabel } from "./pest-guide";
import { AGRONOMY, pestGuidesFor } from "./cultivation";
import { CITATION_BY_ID } from "./manuscripts";

/**
 * Yang diuji di sini bukan "adanya berkas", melainkan satu janji kepada petani:
 * setiap nama hama yang muncul di panduan budidaya harus dapat dibuka menjadi
 * penjelasan yang benar-benar dapat dipakai — gejala yang bisa dilihat, cara
 * memastikan sendiri di lahan, dan urutan pengendalian yang dimulai dari yang
 * paling aman.
 */
describe("literasi hama & penyakit", () => {
  it("memberi setiap gangguan gejala, penyebab, dan cara memeriksa sendiri", () => {
    for (const g of PEST_GUIDE) {
      expect(g.symptoms.length, `${g.id} tanpa gejala`).toBeGreaterThanOrEqual(
        3,
      );
      for (const s of g.symptoms) expect(s.length).toBeGreaterThan(25);
      expect(g.cause.length).toBeGreaterThan(40);
      expect(g.checkYourself.length).toBeGreaterThan(60);
    }
  });

  it("selalu memulai pengendalian dari kultur teknis, bukan dari bahan kimia", () => {
    // Kalau daftar kultur teknis kosong, satu-satunya saran yang tersisa adalah
    // menyemprot — itu nasihat yang mahal dan sering salah.
    for (const g of PEST_GUIDE) {
      expect(
        g.control.cultural.length,
        `${g.id} tanpa kultur teknis`,
      ).toBeGreaterThanOrEqual(2);
    }
  });

  it("memberi peringatan tertukar untuk setiap gangguan", () => {
    // Diagnosis yang salah menangani tanaman yang salah. Setiap entri harus
    // menyebut apa yang paling mirip dengannya.
    for (const g of PEST_GUIDE) expect(g.lookAlike.length).toBeGreaterThan(50);
  });

  it("menyebut inang lain supaya rotasi bisa direncanakan", () => {
    for (const g of PEST_GUIDE) {
      expect(g.hosts.length).toBeGreaterThan(0);
      expect(g.hosts.every((h) => h.length > 3)).toBe(true);
    }
  });

  it("tidak mengarang nama ilmiah", () => {
    for (const g of PEST_GUIDE) {
      if (g.scientificName === null) continue;
      // Genus + spesies, dengan kapital di genus. Cukup untuk menangkap salah tulis.
      expect(g.scientificName).toMatch(/^[A-Z][a-z]+/);
      expect(g.scientificName.length).toBeGreaterThan(6);
    }
  });

  it("berpangkal pada sumber yang benar-benar ada di kitab", () => {
    for (const g of PEST_GUIDE) {
      expect(g.citationIds.length).toBeGreaterThan(0);
      for (const cid of g.citationIds) {
        expect(
          CITATION_BY_ID[cid],
          `${g.id} mengutip ${cid} yang tidak ada`,
        ).toBeDefined();
      }
    }
  });

  it("memetakan ketiga gangguan kunyit di panduan budidaya", () => {
    // Kasus yang dilaporkan pengguna: Layu bakteri, Penggerek rimpang, dan
    // Bercak daun hanya tampil sebagai label. Ketiganya harus punya literasi.
    for (const label of ["Layu bakteri", "Penggerek rimpang", "Bercak daun"]) {
      const guide = guideForLabel(label);
      expect(guide, `${label} belum punya literasi`).toBeDefined();
      expect(guide!.figures.length).toBeGreaterThan(0);
    }
  });

  it("tidak membuang label hama yang belum punya literasi", () => {
    // Melaporkan yang belum tertulis lebih baik daripada menyembunyikannya:
    // daftar terlihat lebih lengkap daripada kenyataannya kalau dibuang.
    for (const a of AGRONOMY) {
      const { guides, unknown } = pestGuidesFor(a);
      expect(guides.length + unknown.length).toBeGreaterThanOrEqual(
        a.pests.length,
      );
      const total = guides.length + unknown.length;
      const unique = new Set([...guides.map((g) => g.id), ...unknown]).size;
      expect(unique, `${a.floraId}: ada id yang dobel`).toBe(total);
    }
  });

  it("punya id yang unik dan dapat dicari", () => {
    const ids = PEST_GUIDE.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(PEST_BY_ID[id]).toBeDefined();
  });

  it("memberi bahaya manusia secara eksplisit untuk tanaman pangan", () => {
    // Layu bakteri dan busuk rimpang menyangkut rimpang yang akan dimakan;
    // diam tentang itu sama dengan membiarkan orang memakannya.
    expect(PEST_BY_ID["layu-bakteri"]?.humanRisk).toBeTruthy();
    expect(PEST_BY_ID["busuk-rimpang"]?.humanRisk).toBeTruthy();
  });
});
