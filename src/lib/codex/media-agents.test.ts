import { describe, expect, it } from "vitest";
import { nilaiMedia, AGEN_CATATAN } from "./media-agents";
import type { VideoCandidate } from "./video-slot";

const baik: VideoCandidate = {
  judul: "Menyiapkan bedengan jahe merah",
  tautan: "https://www.youtube.com/watch?v=abc123XYZ_",
  kontributor: "Petani Kediri",
  isi: "Memperlihatkan cara menggemburkan tanah dan menata bibit dengan jarak dua puluh sentimeter.",
};

describe("penilai media multi-agen", () => {
  it("runs five independent assessors", () => {
    const v = nilaiMedia(baik);
    expect(v.temuan.map((t) => t.agen)).toEqual([
      "konteks",
      "keselamatan",
      "izin",
      "bahasa",
      "kurasi",
    ]);
  });

  it("never approves automatically — a human must watch", () => {
    const v = nilaiMedia(baik);
    expect(v.lulus).toBe(true);
    expect(v.statusAkhir).toBe("perlu-ditonton");
    expect(v.statusAkhir).not.toBe("disetujui-manusia");
  });

  it("the curation agent never passes on its own", () => {
    const kurasi = nilaiMedia(baik).temuan.find((t) => t.agen === "kurasi")!;
    expect(kurasi.lolos).toBe(false);
    expect(kurasi.keyakinan).toBe("perlu-ditonton");
    expect(kurasi.pesan).toMatch(/tidak bisa menonton/i);
  });

  it("rejects content outside the app's domain", () => {
    const v = nilaiMedia({
      ...baik,
      judul: "Vlog liburan ke Bali",
      isi: "Jalan-jalan keliling pantai dan makan seafood.",
    });
    expect(v.lulus).toBe(false);
    expect(v.temuan.find((t) => t.agen === "konteks")!.pesan).toMatch(
      /bukan media sosial umum/i,
    );
  });

  it("rejects healing claims that outrun the corpus evidence", () => {
    const v = nilaiMedia({
      ...baik,
      judul: "Jamu kunyit sembuh total dari diabetes",
      isi: "Meracik kunyit untuk menyembuhkan diabetes tanpa efek samping.",
    });
    expect(v.lulus).toBe(false);
    const kes = v.temuan.find((t) => t.agen === "keselamatan")!;
    expect(kes.lolos).toBe(false);
    expect(kes.pesan).toMatch(/tradisional, bukan klinis/i);
  });

  it("catches '100% ampuh' style claims", () => {
    const v = nilaiMedia({
      ...baik,
      isi: "Ramuan ini 100% ampuh untuk segala penyakit.",
    });
    expect(v.temuan.find((t) => t.agen === "keselamatan")!.lolos).toBe(false);
  });

  it("rejects a channel link instead of one video", () => {
    const v = nilaiMedia({
      ...baik,
      tautan: "https://www.youtube.com/@petanikita",
    });
    expect(v.lulus).toBe(false);
    expect(v.temuan.find((t) => t.agen === "izin")!.lolos).toBe(false);
  });

  it("rejects a missing description", () => {
    const v = nilaiMedia({ ...baik, isi: "bagus" });
    expect(v.lulus).toBe(false);
  });

  it("flags a rambling sentence for the curator", () => {
    const panjang = Array(50).fill("kata").join(" ");
    const v = nilaiMedia({ ...baik, judul: "Meracik jamu", isi: panjang });
    expect(v.temuan.find((t) => t.agen === "bahasa")!.lolos).toBe(false);
  });

  it("is deterministic: same input, same verdict", () => {
    expect(nilaiMedia(baik)).toEqual(nilaiMedia(baik));
  });

  it("says how many assessors rejected, never 'verified'", () => {
    const v = nilaiMedia({
      ...baik,
      judul: "Resep ajaib",
      isi: "sembuh total",
    });
    expect(v.ringkasan).toMatch(/Ditolak oleh \d penilai/);
    expect(v.ringkasan).not.toMatch(/terverifikasi|verified/i);
  });

  it("states in the notes that the assessors do not watch the video", () => {
    const catatan = AGEN_CATATAN.map((c) => `${c.t} ${c.d}`).join(" ");
    expect(catatan).toMatch(/tidak menonton|tidak bisa menonton/i);
  });
});
