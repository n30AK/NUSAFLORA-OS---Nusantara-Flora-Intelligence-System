/**
 * NUSAFLORA OS — tindakan dashboard.
 *
 * ── BATAS YANG DISEPAKATI, DAN KENAPA ─────────────────────────────────────
 * Pemilik aplikasi memilih: "otomatis untuk tindakan aman". Berkas ini
 * mewujudkan pilihan itu sebagai daftar TERTUTUP. Hanya tiga tindakan yang
 * dapat dijalankan mesin tanpa persetujuan, dan ketiganya memenuhi satu
 * syarat: **tidak satu pun dapat menghilangkan data yang belum dapat
 * dipulihkan, dan tidak satu pun menyentuh kode**.
 *
 *   purge-kedaluwarsa  — menghapus sidik pengunjung > 35 hari dan sesi mati.
 *                        Sidik itu memang dirancang untuk kedaluwarsa;
 *                        menghapusnya adalah memenuhi janji privasi.
 *   segarkan-mirror    — membuang cache baca korpus sehingga permintaan
 *                        berikutnya mengambil data terbaru.
 *   catat-insiden      — menulis satu baris peristiwa. Tidak mengubah apa pun
 *                        selain catatan yang memang untuk itu.
 *
 * Apa pun yang menyentuh kode, konfigurasi, kredensial, atau data pengguna
 * TIDAK masuk daftar ini. Tindakan seperti itu tetap bisa diusulkan sebagai
 * temuan dengan `remedy`, dan manusia yang menjalankannya — bukan mesin.
 */

import type { TindakanAman } from "./agents";
import { catatPeristiwa, modeRepo } from "./repo";
import { bersihkanMirror } from "@/lib/codex/supabase";
import { headerKunci } from "@/lib/ops/kunci-sb";

const URL_SB = (
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://emewanoimhpualuegduw.supabase.co"
).replace(/\/+$/, "");
const KUNCI = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export interface HasilTindakan {
  readonly jenis: TindakanAman;
  readonly ok: boolean;
  readonly ringkas: string;
  readonly keluaran: string | null;
}

/**
 * Jalankan satu tindakan aman.
 *
 * Tidak pernah melempar: kegagalan dicatat sebagai hasil, bukan dibiarkan
 * naik. Tindakan yang gagal harus terlihat di dashboard sebagai "gagal",
 * bukan sebagai galat 500 yang membuat halaman tidak dapat dibuka.
 */
export async function jalankanTindakan(
  jenis: TindakanAman,
  actor: string,
  konteks: { findingId?: string | null; judul?: string } = {},
): Promise<HasilTindakan> {
  const mulai = Date.now();
  try {
    switch (jenis) {
      case "purge-kedaluwarsa": {
        if (modeRepo() === "supabase" && KUNCI) {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 6000);
          try {
            const res = await fetch(`${URL_SB}/rest/v1/rpc/nf_purge_ops`, {
              method: "POST",
              headers: {
                ...headerKunci(KUNCI),
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ p_keep_visitor_days: 35 }),
              signal: ctrl.signal,
              cache: "no-store",
            });
            if (!res.ok) {
              const teks = await res.text();
              return gagal(
                jenis,
                `Basis data menolak pembersihan (${res.status}).`,
                teks.slice(0, 500),
              );
            }
            /*
             * Nama kunci mengikuti `nf_purge_ops` yang berlaku sejak migrasi
             * 008. Versi 006 mengembalikan `sidikDihapus`/`sesiDihapus`; 008
             * mengembalikan lima kunci, dan yang lama akan terbaca sebagai 0 —
             * ringkasan yang berbunyi "0 sidik dihapus" padahal ada yang
             * dihapus adalah kebohongan kecil yang tidak perlu.
             */
            const hasil = (await res.json()) as {
              pengunjung?: number;
              sesi?: number;
              durasi?: number;
              peristiwa?: number;
              tindakan?: number;
            };
            const bagian = [
              `${hasil.pengunjung ?? 0} sidik pengunjung`,
              `${hasil.sesi ?? 0} sesi mati`,
              `${hasil.durasi ?? 0} baris durasi`,
              `${hasil.peristiwa ?? 0} peristiwa`,
              `${hasil.tindakan ?? 0} jejak tindakan`,
            ];
            const ringkas = `Membersihkan ${bagian.join(", ")}.`;
            await catatPeristiwa({
              kind: "tindakan",
              severity: "info",
              actor,
              subject: konteks.findingId ?? null,
              message: ringkas,
              data: { jenis, ...hasil, ms: Date.now() - mulai },
            });
            return {
              jenis,
              ok: true,
              ringkas,
              keluaran: JSON.stringify(hasil),
            };
          } finally {
            clearTimeout(t);
          }
        }
        return {
          jenis,
          ok: true,
          ringkas:
            "Tidak ada basis data yang perlu dibersihkan pada mode berkas.",
          keluaran: null,
        };
      }

      case "segarkan-mirror": {
        /*
         * ── DULU HANYA MENCATAT, SEKARANG BENAR-BENAR MEMBERSIHKAN ──────
         * Versi pertama tindakan ini menulis "cache dibersihkan" ke riwayat
         * tanpa membersihkan apa pun. Itu tindakan yang berbohong: ia tampak
         * berhasil, tercatat rapi, dan tidak mengubah apa pun.
         *
         * `bersihkanMirror()` menaikkan epok yang ikut ke setiap URL baca
         * korpus, sehingga Next tidak dapat menyajikan jawaban lama.
         *
         * Batasnya disebut apa adanya: di Cloudflare Workers setiap isolate
         * punya cache sendiri, jadi yang dibersihkan hanya isolate yang
         * menjalankan tindakan ini. Isolate lain akan menyusul paling lambat
         * satu masa `revalidate`.
         */
        const epok = bersihkanMirror();
        const ringkas = `Cache baca korpus dibersihkan (epok ${epok}). Permintaan berikutnya mengambil data terbaru; isolate lain menyusul paling lambat 5 menit.`;
        await catatPeristiwa({
          kind: "tindakan",
          severity: "info",
          actor,
          subject: konteks.findingId ?? null,
          message: ringkas,
          data: { jenis, epok },
        });
        return { jenis, ok: true, ringkas, keluaran: JSON.stringify({ epok }) };
      }

      case "catat-insiden": {
        const ringkas = `Insiden dicatat untuk operator: ${konteks.judul ?? "temuan dashboard"}.`;
        await catatPeristiwa({
          kind: "insiden",
          severity: "peringatan",
          actor,
          subject: konteks.findingId ?? null,
          message: ringkas,
        });
        return { jenis, ok: true, ringkas, keluaran: null };
      }

      default: {
        // Daftar tertutup: tipe membuat cabang ini tidak dapat dicapai, tetapi
        // permintaan dari luar dapat memaksa nilai apa pun lewat JSON.
        return gagal(
          jenis,
          "Tindakan tidak dikenal dan tidak dijalankan.",
          null,
        );
      }
    }
  } catch (err) {
    return gagal(jenis, "Tindakan gagal dijalankan.", (err as Error).message);
  }
}

function gagal(
  jenis: TindakanAman,
  ringkas: string,
  keluaran: string | null,
): HasilTindakan {
  return { jenis, ok: false, ringkas, keluaran };
}
