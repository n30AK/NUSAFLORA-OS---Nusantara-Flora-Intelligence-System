import type { NextRequest } from "next/server";

import { fail, ok, handle, rateLimit } from "@/lib/api/respond";
import {
  AiError,
  ALLOWED_IMAGE_TYPES,
  identifyWithPlantNet,
  isAllowedImageType,
  MAX_IMAGE_BYTES,
} from "@/lib/services/plant-ai";
import { catatPanggilanAi } from "@/lib/ops/telemetry";

/**
 * POST /api/scan/ai — pengenalan spesies dengan Pl@ntNet.
 *
 * ── MENGAPA ENDPOINT SENDIRI ─────────────────────────────────────────────
 * `/api/scan` yang lama menerima ANGKA hasil ukur piksel, bukan gambar. Itu
 * memang disengaja: foto tidak pernah meninggalkan perangkat. Endpoint ini
 * adalah kebalikannya, dan karena itu dipisahkan dengan jujur: memakai
 * jalur ini berarti gambar DIKIRIM keluar.
 *
 * ── KE MANA GAMBAR PERGI ─────────────────────────────────────────────────
 * Peramban → server ini → Pl@ntNet (Prancis). Pl@ntNet menyatakan foto hanya
 * hidup di memori selama identifikasi dan tidak disimpan. Server kita tidak
 * menyimpan gambar, tidak menuliskannya ke disk, dan tidak mencatat isinya.
 * Yang tercatat di audit hanyalah jumlah kandidat dan kode hasil.
 *
 * ── KUNCI API ────────────────────────────────────────────────────────────
 * Dibaca dari `PLANTNET_API_KEY` di server. Kunci TIDAK PERNAH dikirim ke
 * peramban: peramban tidak boleh tahu kuncinya, karena siapa pun dapat
 * membukanya dan menghabiskan kuota harian.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** 1..5 gambar per tanaman, sesuai batas Pl@ntNet. */
const MAX_IMAGES = 5;

export async function POST(req: NextRequest) {
  return handle(async () => {
    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) {
      return fail(
        "UNSUPPORTED_MEDIA_TYPE",
        "Kirim gambar sebagai multipart/form-data dengan medan `images`.",
      );
    }

    /*
     * Batas lebih ketat daripada /api/scan: tiap panggilan menghabiskan
     * kuota berbayar-batas (500/hari). Dua puluh per menit per IP cukup
     * untuk penggunaan wajar dan menahan penyalahgunaan sederhana.
     */
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
    if (!rateLimit(`scan-ai:${ip}`, { limit: 20, windowMs: 60_000 })) {
      return fail(
        "RATE_LIMITED",
        "Terlalu banyak pengenalan dalam semenit. Tunggu sebentar lalu coba lagi.",
      );
    }

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return fail("BAD_REQUEST", "Badan permintaan tidak dapat dibaca.");
    }

    const mentah = form
      .getAll("images")
      .filter((v): v is File => v instanceof File);
    if (mentah.length === 0) {
      return fail("BAD_REQUEST", "Tidak ada gambar yang dikirim.");
    }
    if (mentah.length > MAX_IMAGES) {
      return fail(
        "BAD_REQUEST",
        `Maksimum ${MAX_IMAGES} gambar per tanaman (yang dikirim ${mentah.length}).`,
      );
    }

    for (const f of mentah) {
      if (!isAllowedImageType(f.type)) {
        return fail(
          "UNSUPPORTED_MEDIA_TYPE",
          `Jenis gambar ${f.type || "(kosong)"} tidak didukung. Gunakan ${ALLOWED_IMAGE_TYPES.join(", ")}.`,
        );
      }
      if (f.size > MAX_IMAGE_BYTES) {
        return fail(
          "PAYLOAD_TOO_LARGE",
          `Gambar terlalu besar (${Math.round(f.size / 1024)} KB). Batasnya ${MAX_IMAGE_BYTES / 1024 / 1024} MB.`,
        );
      }
      if (f.size === 0) {
        return fail("BAD_REQUEST", "Ada berkas gambar yang kosong.");
      }
    }

    const organ = form.get("organ");
    const organSah =
      organ === "leaf" ||
      organ === "flower" ||
      organ === "fruit" ||
      organ === "bark"
        ? organ
        : "auto";

    /*
     * Telemetri: satu baris per panggilan, tanpa foto dan tanpa IP. Ini yang
     * membuat dashboard dapat menjawab "apakah AI sehat" dan "berapa kuota
     * tersisa" — pertanyaan yang sebelumnya tidak terjawab sama sekali,
     * karena satu-satunya cara mengetahuinya adalah mencoba dan menunggu
     * galat 429 muncul di depan pengguna.
     */
    const mulai = Date.now();

    try {
      const hasil = await identifyWithPlantNet({
        apiKey: process.env.PLANTNET_API_KEY ?? "",
        images: await Promise.all(
          mentah.map(async (f, i) => ({
            data: new Blob([await f.arrayBuffer()], { type: f.type }),
            filename: f.name || `gambar-${i + 1}.jpg`,
          })),
        ),
        organ: organSah,
        /*
         * Proyek "k-world-flora" adalah flora dunia Pl@ntNet. Bila suatu saat
         * ada proyek flora Indonesia, ganti di sini — bukan di peramban,
         * supaya pilihan itu dapat diubah tanpa memasang ulang aplikasi.
         */
        project: process.env.PLANTNET_PROJECT ?? undefined,
      });

      void catatPanggilanAi({
        ok: true,
        latencyMs: Date.now() - mulai,
        candidates: hasil.candidates.length,
        topScore: hasil.candidates[0]?.score ?? null,
        quotaRemaining: hasil.remaining,
        errorCode: null,
      });

      return ok({
        kandidat: hasil.candidates,
        sisaKuota: hasil.remaining,
        model: hasil.model,
        /*
         * Diisi jujur: klien perlu tahu bahwa jawaban ini berasal dari layanan
         * luar, agar dapat menampilkan atribusi yang diwajibkan lisensinya.
         */
        sumber: "Pl@ntNet",
        atribusi:
          "Pengenalan oleh Pl@ntNet (my.plantnet.org) — foto tidak disimpan, hanya dipakai selama identifikasi.",
      });
    } catch (err) {
      void catatPanggilanAi({
        ok: false,
        latencyMs: Date.now() - mulai,
        candidates: null,
        topScore: null,
        quotaRemaining: null,
        errorCode: err instanceof AiError ? err.code : "GALAT_TAK_TERDUGA",
      });

      if (err instanceof AiError) {
        /* Kode galat dipetakan ke status HTTP yang bermakna. */
        if (err.code === "TANPA_KUNCI") {
          return fail("NOT_CONFIGURED", err.message);
        }
        if (err.code === "KUOTA_HABIS") {
          return fail("QUOTA_EXCEEDED", err.message);
        }
        if (err.code === "GAMBAR_DITOLAK") {
          return fail("NOT_IDENTIFIED", err.message);
        }
        return fail("UPSTREAM_UNAVAILABLE", err.message);
      }
      throw err;
    }
  });
}

/**
 * GET /api/scan/ai — status kesiapan.
 *
 * Berguna untuk memeriksa penerapan TANPA menghabiskan kuota: memberi tahu
 * apakah kunci sudah terpasang. Tidak pernah mengembalikan kuncinya.
 */
export async function GET() {
  return ok({
    siap: Boolean(process.env.PLANTNET_API_KEY),
    penyedia: "Pl@ntNet",
    catatan: process.env.PLANTNET_API_KEY
      ? "Kunci terpasang. Pengenalan tersedia."
      : "Kunci belum terpasang (PLANTNET_API_KEY). Pemindai ciri daun tetap berjalan luring.",
  });
}
