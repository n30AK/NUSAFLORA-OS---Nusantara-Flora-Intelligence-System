import type { NextRequest } from "next/server";
import { handle, ok, fail } from "@/lib/api/respond";
import { butuh } from "@/lib/ops/sesi";
import {
  bacaKorpus,
  daftarSpesiesTersunting,
  simpanFlora,
  BIDANG_TERSUNTING,
} from "@/lib/ops/korpus";
import { catatPeristiwa } from "@/lib/ops/repo";
import { segarkanHalamanKorpus } from "@/lib/ops/halaman-korpus";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/ops/korpus — korpus yang berlaku + daftar yang dapat disunting. */
export async function GET() {
  return handle(async () => {
    const sesi = await butuh("lihat");
    if (!sesi) return fail("UNAUTHORIZED", "Masuk terlebih dahulu.");

    const { flora, sumber, disunting } = await bacaKorpus();
    return ok({
      sumber,
      disunting,
      jumlah: flora.length,
      bidangTersunting: BIDANG_TERSUNTING,
      spesies: daftarSpesiesTersunting(),
    });
  });
}

/**
 * POST /api/ops/korpus — simpan suntingan satu spesies.
 *
 * Badan: `{ id, bidang: { commonName: "...", conservation: "EN", ... } }`
 *
 * Peran: hanya `pemilik` dan `operator`. `pembaca` tidak dapat menyunting.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const sesi = await butuh("tindakan");
    if (!sesi)
      return fail(
        "FORBIDDEN",
        "Menyunting korpus memerlukan peran operator atau pemilik.",
      );

    const b = (await req.json().catch(() => ({}))) as {
      id?: unknown;
      bidang?: unknown;
    };
    const id = typeof b.id === "string" ? b.id.trim() : "";
    if (!id) return fail("VALIDATION_ERROR", "ID spesies wajib diisi.");
    if (!b.bidang || typeof b.bidang !== "object") {
      return fail("VALIDATION_ERROR", "Bidang yang diubah wajib diisi.");
    }

    const hasil = await simpanFlora(
      { id, bidang: b.bidang as never },
      sesi.admin.email,
    );

    if (!hasil.ok) {
      return fail("VALIDATION_ERROR", hasil.galat ?? "Suntingan ditolak.");
    }

    /* Halaman detail diprarender; tanpa ini suntingan tersimpan tetapi tidak
       pernah tampil sampai proses berikutnya. */
    if (hasil.bidangDiubah.length > 0) segarkanHalamanKorpus(id);

    await catatPeristiwa({
      kind: "korpus-ubah",
      severity: hasil.bidangDiubah.length > 0 ? "info" : "info",
      actor: sesi.admin.email,
      subject: id,
      message:
        hasil.bidangDiubah.length > 0
          ? `Korpus ${id} disunting: ${hasil.bidangDiubah.join(", ")}.`
          : `Korpus ${id} dibuka tanpa perubahan.`,
    });

    return ok({ id, bidangDiubah: hasil.bidangDiubah });
  });
}
