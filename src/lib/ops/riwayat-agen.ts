/**
 * NUSAFLORA OS — riwayat pemeriksaan agen.
 *
 * ── KENAPA DIBACA, BUKAN HANYA DITULIS ────────────────────────────────────
 * Tabel `ops_agent_runs` sudah ada sejak migrasi 006 dan dirancang untuk
 * menyimpan "agen mana menemukan berapa masalah, kapan". Selama berbulan-bulan
 * tidak ada yang menulisnya, lalu ketika penulisan ditambahkan, tidak ada yang
 * membacanya — dan data yang ditulis tanpa pernah dibaca sama saja dengan
 * tidak ada, hanya lebih mahal.
 *
 * Yang dibaca di sini adalah RINGKASAN: per agen, berapa kali berjalan, berapa
 * kali gagal, dan kapan terakhir. Cukup untuk menjawab "apakah pemeriksaan
 * ini memburuk" tanpa menampilkan tabel mentah.
 */
import { modeRepo, sb } from "./repo";

export interface BarisRiwayat {
  readonly agent: string;
  readonly ok: boolean;
  readonly findings: number;
  readonly at: string;
}

export interface RingkasAgen {
  readonly agent: string;
  readonly jalan: number;
  readonly gagal: number;
  readonly temuanTerakhir: number;
  readonly terakhir: string;
}

/**
 * Ringkasan N pemeriksaan terakhir per agen.
 *
 * `null` berarti tidak dapat dibaca — bukan "belum ada riwayat". Dashboard
 * membedakannya di layar, karena "belum pernah diperiksa" dan "riwayatnya
 * tidak terbaca" adalah dua keadaan yang berbeda.
 */
export async function ringkasRiwayatAgen(
  batas = 200,
): Promise<RingkasAgen[] | null> {
  if (modeRepo() !== "supabase") return null;

  const rows = await sb<BarisRiwayat[]>(
    `ops_agent_runs?select=agent,ok,findings,at&order=at.desc&limit=${Math.min(Math.max(batas, 1), 500)}`,
  ).catch(() => null);
  if (rows === null) return null;

  const peta = new Map<string, RingkasAgen>();
  for (const r of rows) {
    const ada = peta.get(r.agent);
    if (!ada) {
      peta.set(r.agent, {
        agent: r.agent,
        jalan: 1,
        gagal: r.ok ? 0 : 1,
        temuanTerakhir: r.findings,
        terakhir: r.at,
      });
      continue;
    }
    peta.set(r.agent, {
      ...ada,
      jalan: ada.jalan + 1,
      gagal: ada.gagal + (r.ok ? 0 : 1),
      /* Baris pertama yang ditemui adalah yang terbaru, jadi temuanTerakhir
         sudah benar dan tidak boleh ditimpa. */
    });
  }

  return [...peta.values()].sort((a, b) => b.jalan - a.jalan);
}
