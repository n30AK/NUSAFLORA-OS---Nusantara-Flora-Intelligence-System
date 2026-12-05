import type { NextRequest } from "next/server";
import { handle, ok, fail } from "@/lib/api/respond";
import { butuh } from "@/lib/ops/sesi";
import { daftarTemuan, simpanTemuan, tutupTemuan } from "@/lib/ops/temuan";
import { susunPotret } from "@/lib/ops/potret";
import { jalankanSemuaAgen, ringkasLaporan } from "@/lib/ops/agents";
import { catatPeristiwa } from "@/lib/ops/repo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/ops/temuan?state=terbuka — daftar temuan tersimpan. */
export async function GET(req: NextRequest) {
  return handle(async () => {
    const sesi = await butuh("lihat");
    if (!sesi) return fail("UNAUTHORIZED", "Masuk terlebih dahulu.");

    const state = req.nextUrl.searchParams.get("state") ?? "terbuka";
    const items = await daftarTemuan({ state });
    return ok({ state, jumlah: items.length, items });
  });
}

/**
 * POST /api/ops/temuan — periksa lalu simpan.
 *
 * Bila `simpan: true`, temuan ikut dicatat sehingga `first_seen` dan
 * `seen_count` mulai bermakna. Tanpa penyimpanan, dashboard hanya dapat
 * mengatakan "ada masalah sekarang", bukan "masalah ini sudah ada sejak
 * kapan".
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const sesi = await butuh("temuan");
    if (!sesi) {
      const ada = await butuh("lihat");
      return ada
        ? fail(
            "FORBIDDEN",
            "Peran Anda hanya dapat melihat temuan, tidak menyimpannya.",
          )
        : fail("UNAUTHORIZED", "Masuk terlebih dahulu.");
    }

    let body: unknown = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const simpan = (body as { simpan?: unknown }).simpan === true;
    const tutup = (body as { tutup?: unknown }).tutup;

    if (tutup && typeof tutup === "object") {
      const { id, aksi } = tutup as { id?: unknown; aksi?: unknown };
      if (
        typeof id !== "string" ||
        (aksi !== "ditangani" && aksi !== "diabaikan")
      ) {
        return fail(
          "VALIDATION_ERROR",
          "`tutup` memerlukan `id` dan `aksi` (ditangani|diabaikan).",
        );
      }
      const berhasil = await tutupTemuan(id, aksi, sesi.admin.email);
      if (!berhasil) return fail("NOT_FOUND", "Temuan tidak ditemukan.");
      await catatPeristiwa({
        kind: "temuan-ditutup",
        severity: "info",
        actor: sesi.admin.email,
        subject: id,
        message: `Temuan ditandai ${aksi}.`,
      });
      return ok({ ditutup: id, aksi });
    }

    const { potret, tidakDiperiksa } = await susunPotret();
    const laporan = jalankanSemuaAgen(potret);
    const ringkas = ringkasLaporan(laporan);

    let hasil = null;
    if (simpan) {
      hasil = await simpanTemuan(ringkas.semuaTemuan);
      await catatPeristiwa({
        kind: "temuan-disimpan",
        severity: ringkas.kritis > 0 ? "peringatan" : "info",
        actor: sesi.admin.email,
        message: `Pemeriksaan disimpan: ${hasil.baru} baru, ${hasil.berulang} berulang, ${ringkas.kritis} kritis.`,
      });
    }

    return ok({
      diambilPada: potret.diambilPada,
      tidakDiperiksa,
      angka: {
        total: ringkas.total,
        kritis: ringkas.kritis,
        peringatan: ringkas.peringatan,
        info: ringkas.info,
      },
      temuan: ringkas.semuaTemuan,
      disimpan: hasil,
    });
  });
}
