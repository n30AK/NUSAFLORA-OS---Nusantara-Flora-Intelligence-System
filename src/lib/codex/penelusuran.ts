/**
 * NUSAFLORA OS — Penelusuran harian.
 *
 * ── MASALAHNYA ─────────────────────────────────────────────────────────────
 * Aplikasi pengetahuan punya satu kelemahan: setelah semua modul dilihat sekali,
 * tidak ada alasan untuk kembali. Banyak aplikasi menyelesaikannya dengan
 * "streak" dan notifikasi — mesin keterlibatan yang membuat orang membuka
 * aplikasi tanpa mendapat apa pun.
 *
 * ── PENDEKATAN DI SINI ─────────────────────────────────────────────────────
 * Yang membuat orang kembali ke korpus adalah hal yang BELUM ia ketahui, bukan
 * hal yang sudah. Jadi "penelusuran harian" memilih satu spesies dan satu resep
 * yang isinya nyata, dengan penjelasan kenapa keduanya dipertemukan.
 *
 * Semua diturunkan secara deterministik dari tanggal — tidak ada acak, jadi
 * hari yang sama selalu memberi jawaban yang sama, dan halaman ini bisa
 * diperiksa ulang.
 *
 * Yang TIDAK ada di sini: streak, lencana, notifikasi, hitungan "kamu kalah
 * 3 hari". Semua itu menambah tekanan, bukan pengetahuan.
 */

import { FLORA } from "./flora";
import { RECIPES } from "./recipes";

export interface PenelusuranHarian {
  /** Tanggal dalam bentuk YYYY-MM-DD, UTC. */
  readonly tanggal: string;
  readonly floraId: string | null;
  readonly scientificName: string;
  readonly commonName: string;
  readonly family: string;
  readonly headline: string;
  readonly resepId: string;
  readonly judulResep: string;
  readonly manifestId: string;
  /** Kenapa keduanya dipertemukan — ditulis, bukan dihasilkan acak. */
  readonly kaitan: string;
  /** Apakah pasangan ini benar-benar berhubungan bahan, bukan sekadar dijejerkan. */
  readonly terhubung: boolean;
}

/** Indeks deterministik dari sebuah tanggal — bukan Math.random(). */
function seedFrom(date: Date): number {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  /* Campuran sederhana: setiap hari menghasilkan nilai berbeda,
     tetapi tanggal yang sama selalu menghasilkan nilai yang sama. */
  return (y * 372 + m * 31 + d) >>> 0;
}

export function penelusuranHarian(date: Date = new Date()): PenelusuranHarian {
  const seed = seedFrom(date);

  /*
   * Resep dipilih lebih dulu, lalu tumbuhan diambil dari bahannya.
   * Urutan ini disengaja: bila spesies dipilih lebih dulu, sebagian besar
   * hari akan menampilkan pasangan yang tidak berhubungan — dan menjejerkan
   * dua hal yang tidak berhubungan seolah-olah berhubungan adalah bentuk
   * kebohongan kecil yang tidak perlu.
   */
  const resep = RECIPES[seed % RECIPES.length]!;
  const bahanBerFlora = resep.ingredients.filter((b) => b.floraId !== null);
  const bahan = bahanBerFlora.length > 0 ? bahanBerFlora[seed % bahanBerFlora.length]! : null;
  const flora = bahan ? FLORA.find((f) => f.id === bahan.floraId) ?? null : null;

  const terhubung = flora !== null;

  const kaitan = flora
    ? `${flora.commonName} adalah salah satu bahan resep ini. Membaca keduanya bersamaan memperlihatkan bagaimana satu tumbuhan masuk ke praktik — lengkap dengan naskah sumbernya.`
    : `Resep hari ini tidak menyebut satu pun spesies yang ada di kitab, jadi tidak ada tautan tumbuhan yang bisa ditunjukkan. Menampilkan spesies lain di sini akan menyesatkan.`;

  const fallbackFlora = flora ?? FLORA[seed % FLORA.length]!;

  return {
    tanggal: date.toISOString().slice(0, 10),
    floraId: flora ? flora.id : null,
    scientificName: fallbackFlora.scientificName,
    commonName: fallbackFlora.commonName,
    family: fallbackFlora.family,
    headline: fallbackFlora.headline,
    resepId: resep.id,
    judulResep: resep.title,
    manifestId: resep.manuscriptId,
    kaitan,
    terhubung,
  };
}

/**
 * Mode "tidak membosankan" tanpa berbohong: satu pertanyaan pengantar yang
 * JAWABANNYA ada di korpus, bukan kuis berhadiah atau tebak-tebakan.
 */
export function pertanyaanPenelusuran(date: Date = new Date()): {
  readonly q: string;
  readonly jawabanAda: boolean;
} {
  const p = penelusuranHarian(date);
  if (p.terhubung) {
    return {
      q: `Spesies hari ini, ${p.commonName}, dipakai dalam resep apa — dan dari naskah mana resep itu?`,
      jawabanAda: true,
    };
  }
  return {
    q: `Apa keluarga taksonomi dari ${p.commonName} (${p.scientificName})?`,
    jawabanAda: true,
  };
}
