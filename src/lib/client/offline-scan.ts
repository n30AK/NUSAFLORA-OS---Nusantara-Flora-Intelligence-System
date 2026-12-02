/**
 * Pintu masuk Herba-Scan dalam mode luring.
 *
 * Rangkaian lengkapnya (baca daun → kenali golongan → pilih jenis → jalankan
 * pemeriksaan) tidak boleh bergantung pada internet. Folder ini adalah alasan
 * itu bisa ditegakkan, bukan sekadar dijajikan.
 *
 * Fungsi di sini murni dan aman di peramban: tanpa `node:crypto`, tanpa
 * jaringan, tanpa penyimpanan sisi server. Data yang dipakai hanya kitab yang
 * memang sudah dikirim bersama halaman.
 */

import { observeLeaf, isUnreadable, type LeafObservation } from "../services/vision";
import { FAMILIES, FAMILY_OF, SIGNATURE_BY_ID, type FamilyProfile } from "../services/scan-knowledge";
import { FLORA, FLORA_BY_ID } from "../codex/flora";

export { observeLeaf, isUnreadable, type LeafObservation };
export { FAMILIES, FAMILY_OF, type FamilyProfile };

/** Satu golongan hasil pembacaan daun — bentuknya sama dengan yang dipakai layar. */
export interface FamilyGuess {
  readonly family: string;
  readonly label: string;
  readonly tell: string;
  readonly trap: string;
  readonly species: readonly {
    readonly id: string;
    readonly commonName: string;
    readonly scientificName: string;
  }[];
  readonly score: number;
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/** Batas atas kepercayaan. Sama dengan mesin utama; angka ini tidak akan naik. */
export const IDENTITY_CEILING = 0.86;

/**
 * Tepi kerapian → kata. Ambangnya sama dengan yang dipakai mesin utama:
 * 0,78 rata; 0,55 bergerigi halus; 0,35 bergerigi dangkal; di bawahnya
 * bercangap.
 */
function marginOf(smoothness: number): "entire" | "serrate" | "crenate" | "lobed" {
  return smoothness >= 0.78
    ? "entire"
    : smoothness >= 0.55
      ? "serrate"
      : smoothness >= 0.35
        ? "crenate"
        : "lobed";
}

/**
 * Peringkat golongan dari ciri daun — versi luring.
 *
 * Sumber cirinya sama dengan mesin utama (`SIGNATURES`), karena tanda tangan
 * daun di monograf klinis ternyata seragam untuk semua tumbuhan dan tidak
 * boleh dipakai mencocokkan apa pun. Perbedaan kedua implementasi hanya pada
 * asal nama untuk ditampilkan: di sini nama dibaca dari taksonomi kitab,
 * bukan dari layanan spesies, supaya tidak ada satu pun impor Node yang ikut
 * ke peramban.
 */
export function rankFamiliesOffline(obs: LeafObservation): FamilyGuess[] {
  const shapeCounts = new Map<string, number>();
  for (const sp of FLORA) {
    const fam = FAMILY_OF[sp.id];
    if (!fam) continue;
    shapeCounts.set(fam, (shapeCounts.get(fam) ?? 0) + 1);
  }

  const scored = FAMILIES.map((f) => {
    const sigs = f.taxa.map((id) => SIGNATURE_BY_ID[id]).filter(Boolean);
    if (sigs.length === 0) return { f, score: 0 };

    let got = 0;
    let total = 0;

    total += 0.34;
    got += sigs.some((g) => g!.venation.includes(obs.venation)) ? 0.34 : 0;

    const edge = marginOf(obs.marginSmoothness);
    total += 0.2;
    got += sigs.some((g) => g!.margin.includes(edge)) ? 0.2 : 0;

    total += 0.18;
    got += obs.leafHue !== "unknown" && sigs.some((g) => g!.hue.includes(obs.leafHue))
      ? 0.18
      : 0;

    // Bentuk hanya dinilai bila bingkai benar-benar memuat satu helai daun.
    if (obs.shapeCertain) {
      total += 0.08;
      got += sigs.some((g) => g!.shape.includes(obs.shape)) ? 0.08 : 0;
    }

    // Bunga ungu adalah tanda bahaya kecubung — diberi ruang sendiri.
    total += 0.08;
    if (obs.flowerHue === "purple" && f.family === "Solanaceae") got += 0.08;

    return { f, score: total > 0 ? got / total : 0 };
  });

  return scored
    .sort(
      (a, b) =>
        b.score - a.score ||
        // Seri berarti foto tidak memisahkan keduanya. Yang didahulukan:
        // golongan dengan lebih banyak tumbuhan di kitab, supaya pengguna
        // lebih mungkin menemukan tanamannya di daftar.
        (shapeCounts.get(b.f.family) ?? 0) - (shapeCounts.get(a.f.family) ?? 0) ||
        a.f.label.localeCompare(b.f.label),
    )
    .slice(0, 4)
    .map(({ f, score }) => ({
      family: f.family,
      label: f.label,
      tell: f.tell,
      trap: f.trap,
      species: f.taxa.flatMap((id) => {
        const taxon = FLORA_BY_ID[id];
        return taxon
          ? [{ id: taxon.id, commonName: taxon.commonName, scientificName: taxon.scientificName }]
          : [];
      }),
      score,
    }));
}

/**
 * Satu panggilan yang dibutuhkan layar: dari ciri daun ke golongan + tanaman.
 *
 * `confidence` dihitung dengan rumus yang sama seperti mesin utama — selisih
 * dengan golongan kedua, ditambah sedikit bila bentuknya pasti. Angka ini
 * menggambarkan kecocokan GOLONGAN, bukan kepastian jenis.
 */
export function readPlantOffline(obs: LeafObservation): {
  families: FamilyGuess[];
  confidence: number;
  basis: string;
} {
  if (isUnreadable(obs)) {
    throw new Error(
      "Foto ini belum bisa dibaca sebagai daun. Dekatkan kamera ke satu helai daun, isi sekitar sepertiga layar, dan hindari latar yang ramai.",
    );
  }

  const families = rankFamiliesOffline(obs);
  const top = families[0];
  if (!top) throw new Error("Kitab tidak punya gambaran untuk golongan tumbuhan ini.");

  const margin = top.score - (families[1]?.score ?? 0);
  const confidence = clamp01(
    Math.min(IDENTITY_CEILING, 0.18 + margin * 0.7 + (obs.shapeCertain ? 0.16 : 0)),
  );

  const basis = obs.shapeCertain
    ? `Foto terbaca sebagai ${top.label}. Ini golongan, bukan jenis — ${top.trap}`
    : `Foto terbaca sebagai ${top.label}, tetapi memuat lebih dari satu helai sehingga bentuknya tidak dinilai. Kecocokan golongan ${(top.score * 100).toFixed(0)}%.`;

  return { families, confidence, basis };
}
