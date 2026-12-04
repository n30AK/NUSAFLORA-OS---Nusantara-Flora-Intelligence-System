import type { NextRequest } from "next/server";
import { handle, ok, fail } from "@/lib/api/respond";
import { butuh } from "@/lib/ops/sesi";
import { susunPotret } from "@/lib/ops/potret";
import {
  AGEN,
  jalankanAgen,
  jalankanSemuaAgen,
  type AgenId,
} from "@/lib/ops/agents";
import { catatPeristiwa } from "@/lib/ops/repo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * POST /api/ops/agen — jalankan pemeriksaan sekarang.
 *
 * body: { agen?: AgenId | "semua" }
 *
 * Pemeriksaan berjalan atas potret yang baru diambil, bukan potret terakhir
 * yang tersimpan. Menjalankan ulang atas data lama akan selalu memberi hasil
 * lama — dan operator yang menekan "periksa sekarang" mengharapkan yang
 * sebaliknya.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const sesi = await butuh("lihat");
    if (!sesi) return fail("UNAUTHORIZED", "Masuk terlebih dahulu.");

    let body: unknown = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const diminta = (body as { agen?: unknown }).agen;

    const { potret, tidakDiperiksa } = await susunPotret();
    const mulai = performance.now();

    let laporan;
    if (diminta === undefined || diminta === "semua") {
      laporan = jalankanSemuaAgen(potret);
    } else if (
      typeof diminta === "string" &&
      (AGEN as readonly string[]).includes(diminta)
    ) {
      laporan = [jalankanAgen(diminta as AgenId, potret)];
    } else {
      return fail(
        "VALIDATION_ERROR",
        `Nama agen tidak dikenal: ${String(diminta)}`,
        [`pilihan: ${AGEN.join(", ")}, semua`],
      );
    }

    await catatPeristiwa({
      kind: "agen-dijalankan",
      severity: "info",
      actor: sesi.admin.email,
      subject: diminta === undefined ? "semua" : String(diminta),
      message: `Pemeriksaan manual dijalankan: ${laporan.reduce((n, l) => n + l.temuan.length, 0)} temuan.`,
      data: { durasiMs: Math.round(performance.now() - mulai) },
    });

    return ok({
      diambilPada: potret.diambilPada,
      tidakDiperiksa,
      durasiMs: Math.round(performance.now() - mulai),
      laporan: laporan.map((l) => ({
        id: l.id,
        nama: l.nama,
        pertanyaan: l.pertanyaan,
        cakupan: l.cakupan,
        temuan: l.temuan,
      })),
    });
  });
}
