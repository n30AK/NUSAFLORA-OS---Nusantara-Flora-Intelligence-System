import type { NextRequest } from "next/server";
import { handle, ok, fail } from "@/lib/api/respond";
import { butuh } from "@/lib/ops/sesi";
import { daftarPengelola, perbaruiPengelola } from "@/lib/ops/pengelola";
import { catatPeristiwa } from "@/lib/ops/repo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/ops/pengelola — master data akun pengelola. */
export async function GET() {
  return handle(async () => {
    const sesi = await butuh("lihat");
    if (!sesi) return fail("UNAUTHORIZED", "Masuk terlebih dahulu.");

    const items = await daftarPengelola();
    return ok({ jumlah: items.length, items });
  });
}

/**
 * POST /api/ops/pengelola — ubah profil kerja seorang pengelola.
 *
 * Hanya `pemilik` yang boleh mengelola akun. Yang dapat diubah di sini:
 * nama, jabatan, catatan, dan status aktif. Kata sandi TIDAK dapat diubah
 * lewat API dashboard — itu tetap urusan `scripts/ops-admin.mjs`, supaya
 * pemulihan akun tidak bergantung pada akun lain yang mungkin sudah dibobol.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const sesi = await butuh("admin");
    if (!sesi)
      return fail(
        "FORBIDDEN",
        "Mengelola akun pengelola hanya untuk peran pemilik.",
      );

    const b = (await req.json().catch(() => ({}))) as {
      id?: unknown;
      nama?: unknown;
      jabatan?: unknown;
      catatan?: unknown;
      disabled?: unknown;
    };
    const id = typeof b.id === "string" ? b.id.trim() : "";
    if (!id) return fail("VALIDATION_ERROR", "ID pengelola wajib diisi.");

    // Pemilik tidak dapat menonaktifkan dirinya sendiri: itu mengunci
    // dashboard yang sedang dipakainya, dan tidak ada orang lain yang
    // dijamin dapat membukanya kembali.
    if (id === sesi.admin.id && b.disabled === true) {
      return fail(
        "VALIDATION_ERROR",
        "Anda tidak dapat menonaktifkan akun Anda sendiri.",
      );
    }

    const r = await perbaruiPengelola(id, {
      nama: typeof b.nama === "string" ? b.nama : undefined,
      jabatan: typeof b.jabatan === "string" ? b.jabatan : undefined,
      catatan: typeof b.catatan === "string" ? b.catatan : undefined,
      disabled: typeof b.disabled === "boolean" ? b.disabled : undefined,
    });

    if (!r.ok) return fail("VALIDATION_ERROR", "Pengelola tidak ditemukan.");

    await catatPeristiwa({
      kind: "pengelola-ubah",
      severity: "info",
      actor: sesi.admin.email,
      subject: id,
      message: `Profil pengelola ${id} diperbarui.`,
    });

    return ok({ id, diperbarui: true });
  });
}
