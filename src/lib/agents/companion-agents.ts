import { FLORA } from "@/lib/codex/flora";

/**
 * The five deterministic steps behind one Pustaka Taru answer.
 *
 * Published as data rather than prose so the machinery page can enumerate the
 * real pipeline — if a step is added or removed, the page changes with it.
 * There is deliberately no "generate" step: the companion composes nothing.
 */
export const COMPANION_AGENTS = [
  {
    n: "01",
    t: "Normalisasi",
    d: "Pertanyaan dihuruf-kecilkan dan tanda baca dibuang. Tidak ada tebakan semantik.",
  },
  {
    n: "02",
    t: "Pencocokan spesies",
    d: `Nama lokal, nama ilmiah, dan sinonim dicocokkan ke ${FLORA.length} monograf. Paling percaya diri.`,
  },
  {
    n: "03",
    t: "Pencocokan gejala",
    d: "Kata kunci dicocokkan ke 10 simpul triage, yang selalu mendahulukan tanda bahaya di atas resep.",
  },
  {
    n: "04",
    t: "Pencocokan resep & navigasi",
    d: "Judul dan bahan resep, lalu maksud navigasi (budidaya, sertifikasi, konservasi).",
  },
  {
    n: "05",
    t: "Gagal dengan jujur",
    d: "Bila tak ada yang cocok, ia menyatakan korpus tidak punya catatannya — bukan mengarang.",
  },
] as const;
