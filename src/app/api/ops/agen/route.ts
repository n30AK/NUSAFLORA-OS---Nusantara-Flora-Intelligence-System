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
import { sbTulis, catatPeristiwa } from "@/lib/ops/repo";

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

    /*
     * ── RIWAYAT PER AGEN, BUKAN SATU BARIS PER PERINTAH ─────────────────
     * `ops_agent_runs` sudah ada di skema sejak migrasi 006 dan dirancang
     * untuk ini, tetapi tidak pernah ditulis siapa pun — sehingga pertanyaan
     * "sejak kapan agen ini mulai menemukan masalah" tidak dapat dijawab.
     * Satu baris per agen, ditulis sekaligus (satu perjalanan jaringan),
     * dan kegagalannya tidak menggagalkan pemeriksaan itu sendiri: riwayat
     * adalah kenyamanan, bukan syarat.
     */
    if (laporan.length > 0) {
      const ratusMs = Math.max(
        1,
        Math.round((performance.now() - mulai) / laporan.length),
      );
      await sbTulis("ops_agent_runs", {
        method: "POST",
        prefer: "return=minimal",
        body: JSON.stringify(
          laporan.map((l) => ({
            agent: l.id,
            ok: l.temuan.every((t) => t.severity !== "kritis"),
            findings: l.temuan.length,
            duration_ms: ratusMs,
            summary: `${l.nama}: ${l.temuan.length} temuan.`,
            detail: { cakupan: l.cakupan, pertanyaan: l.pertanyaan },
          })),
        ),
      }).catch(() => false);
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
