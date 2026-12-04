import type { NextRequest } from "next/server";

/**
 * GET /.well-known/assetlinks.json — Digital Asset Links untuk TWA.
 *
 * ── MENGAPA BERKAS INI MENENTUKAN ────────────────────────────────────────
 * Trusted Web Activity (APK pembungkus situs) hanya dapat membuka situs
 * TANPA bilah alamat peramban bila situs menyajikan berkas ini dan isinya
 * memuat sidik SHA-256 sertifikat yang menandatangani APK.
 *
 * Tanpanya, APK tetap terpasang dan tetap berjalan — tetapi tampil seperti
 * Chrome yang disematkan: ada bilah alamat, ada tombol menu peramban. Kesan
 * "ini aplikasi" hilang, dan itulah yang dilaporkan pengguna.
 *
 * ── MENGAPA SIDIKNYA DARI VARIABEL, BUKAN DITULIS DI SINI ────────────────
 * Sidik berubah setiap kali kunci penandatangan berubah (dan berbeda antara
 * kunci uji dan kunci rilis). Menuliskannya di kode berarti salah setiap
 * kali kunci diganti. Ia dibaca dari `ANDROID_SHA256_CERT_FINGERPRINTS`
 * (dipisah koma) di server, sehingga dapat diperbarui tanpa membangun ulang.
 *
 * ── MENGAPA DAFTAR KOSONG LEBIH BAIK DARIPADA SIDIK KARANGAN ─────────────
 * Bila variabel belum diisi, berkas tetap disajikan dengan daftar kosong —
 * sama seperti perilaku sebelumnya. Android lalu memperlakukan TWA sebagai
 * tidak terverifikasi. Itu jujur. Menuliskan sidik karangan akan membuat
 * Android menolak verifikasi dan menampilkan peringatan yang lebih buruk.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PACKAGE_NAME = "id.nusaflora.os";

export async function GET(_req: NextRequest) {
  const mentah = process.env.ANDROID_SHA256_CERT_FINGERPRINTS ?? "";

  /*
   * Bentuk yang diterima Android: huruf besar, dipisah titik dua.
   * Pengguna sering menempelkan bentuk lowercase tanpa titik dua (keluaran
   * `keytool`/`apksigner` berbeda-beda), jadi dirapikan di sini — bukan
   * menyuruh orang memformat manual lalu gagal tanpa pesan jelas.
   */
  const sidik = mentah
    /*
     * Dipisah per KOMA atau BARIS — bukan per spasi.
     *
     * Versi pertama memakai `[,\s]+`, dan itu salah: sidik yang ditulis
     * dengan spasi setelah titik dua ("AA: BB: CC…") terpotong menjadi
     * potongan-potongan. Potongan 64 digit pertama lalu lolos filter dan
     * menghasilkan sidik palsu — Android menolak verifikasi tanpa pesan
     * yang berguna. Spasi di dalam satu sidik dibuang oleh filter karakter
     * di bawah, bukan dijadikan pemisah.
     */
    .split(/[,\n\r]+/)
    .map((s) => s.trim().toUpperCase().replace(/[^0-9A-F]/g, ""))
    .filter((s) => s.length === 64) // SHA-256 = 64 digit hex
    .map((s) => (s.match(/.{2}/g) ?? []).join(":"));

  return Response.json(
    [
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: PACKAGE_NAME,
          sha256_cert_fingerprints: sidik,
        },
      },
    ],
    {
      headers: {
        // Android mengambil berkas ini tanpa kredensial; cache singkat agar
        // perubahan sidik langsung terbaca setelah penerapan baru.
        "content-type": "application/json",
        "cache-control": "public, max-age=300",
      },
    },
  );
}
