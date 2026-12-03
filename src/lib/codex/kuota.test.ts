import { describe, expect, it } from "vitest";
import {
  BATAS_LAJU,
  BATAS_MEDIA,
  BATAS_RINGKAS,
  LARANGAN_DATA,
  periksaBatas,
  ringkasPelanggaran,
} from "./kuota";

const sah = {
  judul: "Jahe merah untuk menghangatkan badan",
  deskripsi:
    "Cara ibu saya meracik jahe merah: diiris tipis, direbus sepuluh menit dalam dua gelas air. Dipakai saat badan terasa dingin.",
  wilayah: "Kediri, Jawa Timur",
};

const atur = (v: readonly { aturan: string }[]) => v.map((x) => x.aturan);

describe("batas penyimpanan", () => {
  it("accepts a normal, complete submission", () => {
    expect(periksaBatas(sah)).toEqual([]);
    expect(ringkasPelanggaran(periksaBatas(sah))).toMatch(
      /Semua batas terpenuhi/,
    );
  });

  describe("panjang teks", () => {
    it("rejects a title too short to mean anything", () => {
      expect(atur(periksaBatas({ ...sah, judul: "jamu" }))).toContain(
        "panjang-judul",
      );
    });

    it("rejects a title longer than a card can show", () => {
      expect(atur(periksaBatas({ ...sah, judul: "a".repeat(91) }))).toContain(
        "panjang-judul",
      );
    });

    it("rejects a description too short to review", () => {
      expect(atur(periksaBatas({ ...sah, deskripsi: "enak" }))).toContain(
        "panjang-deskripsi",
      );
    });

    it("rejects an over-long description", () => {
      const v = periksaBatas({ ...sah, deskripsi: "a".repeat(1201) });
      expect(atur(v)).toContain("panjang-deskripsi");
      expect(v.find((x) => x.aturan === "panjang-deskripsi")!.pesan).toMatch(
        /tidak akan dibaca teliti/,
      );
    });

    it("states that text limits are about readability, not storage", () => {
      const v = periksaBatas({ ...sah, deskripsi: "a".repeat(1201) });
      expect(v[0]!.pesan).toMatch(/bukan soal penyimpanan/i);
    });
  });

  describe("data pribadi yang dilarang", () => {
    it("blocks a 16-digit national ID number", () => {
      const v = periksaBatas({
        ...sah,
        deskripsi: `${sah.deskripsi} NIK saya 3517012345678901.`,
      });
      const p = v.find((x) => x.aturan === "identitas")!;
      expect(p.memblokir).toBe(true);
      expect(p.pesan).toMatch(/NIK/);
    });

    it("blocks a card-number pattern", () => {
      expect(
        atur(
          periksaBatas({
            ...sah,
            deskripsi: `${sah.deskripsi} hub 4111 1111 1111 1111`,
          }),
        ),
      ).toContain("keuangan");
    });

    it("blocks medical records", () => {
      expect(
        atur(
          periksaBatas({
            ...sah,
            deskripsi: `${sah.deskripsi} diagnosis dokter: gastritis`,
          }),
        ),
      ).toContain("kesehatan");
    });

    it("blocks precise GPS coordinates", () => {
      const v = periksaBatas({
        ...sah,
        deskripsi: `${sah.deskripsi} tumbuh di -7.812345, 112.041234`,
      });
      const p = v.find((x) => x.aturan === "lokasi-presisi")!;
      expect(p.memblokir).toBe(true);
      expect(p.pesan).toMatch(/peta perburuan/i);
    });

    it("does not block on third-party mention, but flags it for the curator", () => {
      const v = periksaBatas({
        ...sah,
        deskripsi: `${sah.deskripsi} Resep ini dari tetangga, foto teman saya ikut.`,
      });
      const p = v.find((x) => x.aturan === "pihak-ketiga")!;
      expect(p.memblokir).toBe(false);
      expect(v.some((x) => x.memblokir)).toBe(false);
    });

    it("does not fire on ordinary numbers", () => {
      const v = periksaBatas({
        ...sah,
        deskripsi: `${sah.deskripsi} Dua gelas, sepuluh menit, 20 cm.`,
      });
      expect(v).toEqual([]);
    });

    it("does not fire on a plain decimal in prose", () => {
      const v = periksaBatas({
        ...sah,
        deskripsi: `${sah.deskripsi} Sekitar 7.5 gram per gelas.`,
      });
      expect(v).toEqual([]);
    });

    it("lists every forbidden category, with a reason and an outcome", () => {
      expect(LARANGAN_DATA.length).toBeGreaterThanOrEqual(7);
      for (const l of LARANGAN_DATA) {
        expect(l.kenapa.length).toBeGreaterThan(30);
        expect(l.bilaDikirim.length).toBeGreaterThan(10);
      }
    });

    it("forbids precise coordinates of protected species", () => {
      const lokasi = LARANGAN_DATA.find((l) => l.id === "lokasi-presisi")!;
      expect(lokasi.kenapa).toMatch(/peta perburuan/i);
    });

    it("forbids children's images outright, with no exception path", () => {
      const anak = LARANGAN_DATA.find((l) => l.id === "anak")!;
      expect(anak.bilaDikirim).toMatch(/tanpa pengecualian/i);
    });
  });

  describe("laju kiriman", () => {
    it("blocks once the daily limit is reached", () => {
      const v = periksaBatas({
        ...sah,
        sudahKirimHariIni: BATAS_LAJU.kirimanPerHari,
      });
      const p = v.find((x) => x.aturan === "laju-harian")!;
      expect(p.memblokir).toBe(true);
      expect(p.pesan).toMatch(/kapasitas kurasi/i);
    });

    it("blocks when the review queue is already full", () => {
      const v = periksaBatas({
        ...sah,
        sedangMenunggu: BATAS_LAJU.menungguMaks,
      });
      expect(atur(v)).toContain("antrean");
    });

    it("allows one below every limit", () => {
      const v = periksaBatas({
        ...sah,
        sudahKirimHariIni: BATAS_LAJU.kirimanPerHari - 1,
        sedangMenunggu: BATAS_LAJU.menungguMaks - 1,
      });
      expect(v).toEqual([]);
    });

    it("keeps the daily limit at a level one curator can actually review", () => {
      expect(BATAS_LAJU.kirimanPerHari).toBeLessThanOrEqual(5);
      expect(BATAS_LAJU.kirimanPerHari).toBeGreaterThan(0);
    });
  });

  describe("media", () => {
    it("stores zero bytes", () => {
      expect(BATAS_MEDIA.byteTersimpan).toBe(0);
    });

    it("keeps the video slot count at six", () => {
      expect(BATAS_MEDIA.videoSlot).toBe(6);
    });
  });

  describe("wilayah", () => {
    it("rejects 'Indonesia' as too broad to check", () => {
      expect(atur(periksaBatas({ ...sah, wilayah: "ID" }))).toContain(
        "wilayah",
      );
    });
  });

  describe("ringkasan", () => {
    it("counts blockers separately from notes", () => {
      const v = periksaBatas({
        ...sah,
        judul: "x",
        deskripsi: `${sah.deskripsi} Resep dari nama tetangga saya.`,
      });
      expect(ringkasPelanggaran(v)).toMatch(/1 hal memblokir.*1 catatan/);
    });

    it("never claims a submission is 'verified'", () => {
      for (const s of BATAS_RINGKAS) {
        expect(s.alasan).not.toMatch(/terverifikasi|verified|terjamin/i);
      }
    });
  });

  it("gives every limit a stated reason", () => {
    for (const b of BATAS_RINGKAS) {
      expect(b.alasan.length, `${b.id} has no real reason`).toBeGreaterThan(40);
      expect(b.angka.length).toBeGreaterThan(3);
    }
  });
});
