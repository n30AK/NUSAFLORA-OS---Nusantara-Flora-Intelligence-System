/**
 * NUSAFLORA OS — Pencarian korpus.
 *
 * ── KENAPA BUKAN "TANYA APA SAJA" ──────────────────────────────────────────
 * Pencarian yang mengembalikan apa pun akan selalu tampak berhasil — dan itu
 * masalahnya. Korpus ini kecil dan disengaja: sedikit spesies, sedikit resep,
 * naskah. Pencarian yang jujur untuk korpus sekecil ini bukan yang menemukan
 * paling banyak, melainkan yang berani berkata "tidak ada" ketika tidak ada.
 *
 * ── BAGAIMANA SKORNYA DIHITUNG ─────────────────────────────────────────────
 * Setiap kata kunci diberi bobot berdasarkan di mana ia ditemukan:
 *   nama lokal / ilmiah   → 10  (paling menentukan)
 *   judul                 → 6
 *   sinonim / nama lain   → 4
 *   isi ringkas           → 2
 *
 * Kueri multi-kata mensyaratkan SEMUA kata muncul (AND), bukan salah satu.
 * Pencarian OR menghasilkan "kunyit jahe" yang mengembalikan keduanya
 * seolah keduanya cocok — padahal tidak ada entri yang memuat keduanya.
 */

import { FLORA } from "./flora";
import { RECIPES } from "./recipes";
import { MANUSCRIPTS } from "./manuscripts";

export type HasilJenis = "spesies" | "resep" | "naskah";

export interface HasilCari {
  readonly jenis: HasilJenis;
  readonly id: string;
  readonly judul: string;
  readonly subjudul: string;
  readonly href: string;
  readonly skor: number;
  /** Di mana kata kunci ditemukan — supaya skor tidak tampak seperti sihir. */
  readonly cocokDi: readonly string[];
}

interface Calon extends Omit<HasilCari, "skor" | "cocokDi"> {
  readonly medan: readonly { readonly teks: string; readonly bobot: number; readonly label: string }[];
}

const CALON: readonly Calon[] = [
  ...FLORA.map((f) => ({
    jenis: "spesies" as const,
    id: f.id,
    judul: f.commonName,
    subjudul: `${f.scientificName} · ${f.family}`,
    href: `/kitab/${f.id}`,
    medan: [
      { teks: f.commonName, bobot: 10, label: "nama umum" },
      { teks: f.scientificName, bobot: 10, label: "nama ilmiah" },
      { teks: f.localNames.join(" "), bobot: 6, label: "nama lokal" },
      { teks: f.headline, bobot: 2, label: "ringkasan" },
      { teks: f.habitat, bobot: 1, label: "habitat" },
    ],
  })),
  ...RECIPES.map((r) => ({
    jenis: "resep" as const,
    id: r.id,
    judul: r.title,
    subjudul: `${r.manuscriptId} · ${r.indication}`,
    href: `/resep/${r.id}`,
    medan: [
      { teks: r.title, bobot: 10, label: "judul resep" },
      { teks: r.indication, bobot: 6, label: "keluhan" },
      { teks: r.ingredients.map((b) => b.name).join(" "), bobot: 4, label: "bahan" },
      { teks: r.regionalContext, bobot: 1, label: "konteks daerah" },
    ],
  })),
  ...MANUSCRIPTS.map((m) => ({
    jenis: "naskah" as const,
    id: m.id,
    judul: m.title,
    subjudul: `${m.originRegion} · ${m.recipeCount ?? "—"} resep`,
    href: `/naskah/${m.id}`,
    medan: [
      { teks: m.title, bobot: 10, label: "judul naskah" },
      { teks: `${m.originRegion} ${m.alternateTitles.join(" ")}`, bobot: 4, label: "asal & judul lain" },
      { teks: m.summary ?? "", bobot: 2, label: "ringkasan" },
    ],
  })),
];

/** Kata kunci dibersihkan dari tanda baca dan dijadikan huruf kecil. */
function kunci(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

export function cariKorpus(query: string, batas = 24): readonly HasilCari[] {
  const kata = kunci(query);
  if (kata.length === 0) return [];

  const hasil: HasilCari[] = [];

  for (const c of CALON) {
    const cocokDi = new Set<string>();
    let skor = 0;
    let semuaCocok = true;

    for (const w of kata) {
      let ketemuKataIni = false;
      for (const m of c.medan) {
        if (!m.teks) continue;
        if (m.teks.toLowerCase().includes(w)) {
          /* Kata yang sama bisa muncul di beberapa medan; ambil bobot
             tertinggi sekali saja supaya judul tidak diskor dua kali. */
          if (!cocokDi.has(m.label)) {
            skor += m.bobot;
            cocokDi.add(m.label);
          }
          ketemuKataIni = true;
        }
      }
      if (!ketemuKataIni) {
        semuaCocok = false;
        break;
      }
    }

    if (semuaCocok && cocokDi.size > 0) {
      hasil.push({ ...c, skor, cocokDi: [...cocokDi] });
    }
  }

  return hasil.sort((a, b) => b.skor - a.skor || a.judul.localeCompare(b.judul)).slice(0, batas);
}

/** Saran saat hasil kosong — supaya jalan buntu tetap punya pintu. */
export const SARAN_KOSONG = [
  { href: "/kitab", t: `Telusuri ${FLORA.length} spesies`, d: "Semua monograf, lengkap dengan status bukti." },
  { href: "/resep", t: `Telusuri ${RECIPES.length} resep`, d: "Menurut keluhan, jalur pakai, atau naskah." },
  { href: "/pustaka-taru", t: "Tanya Pustaka Taru", d: "Pertanyaan biasa, dijawab dari korpus." },
  { href: "/jelajah", t: "Jelajah keterkaitan", d: "Lihat bagaimana entri terhubung." },
] as const;
