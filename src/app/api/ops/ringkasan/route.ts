import { handle, ok, fail } from "@/lib/api/respond";
import { butuh } from "@/lib/ops/sesi";
import { susunPotret } from "@/lib/ops/potret";
import { jalankanSemuaAgen, ringkasLaporan } from "@/lib/ops/agents";
import { ringkasanPemakaian } from "@/lib/ops/telemetry";
import { daftarPeristiwa, modeRepo } from "@/lib/ops/repo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET /api/ops/ringkasan — seluruh keadaan sistem dalam satu jawaban.
 *
 * Dashboard memanggil ini sekali saat dibuka, lalu menyegarkan berkala.
 * Satu panggilan, bukan tujuh: dashboard yang membuka tujuh permintaan
 * paralel pada setiap penyegaran akan terasa lambat di jaringan ponsel,
 * dan yang lebih buruk, menampilkan angka dari tujuh saat yang berbeda.
 */
export async function GET() {
  return handle(async () => {
    const sesi = await butuh("lihat");
    if (!sesi) return fail("UNAUTHORIZED", "Masuk terlebih dahulu.");

    const { potret, tidakDiperiksa } = await susunPotret();
    const laporan = jalankanSemuaAgen(potret);
    const ringkas = ringkasLaporan(laporan);

    const [pemakaian, peristiwa] = await Promise.all([
      ringkasanPemakaian(30).catch(() => null),
      daftarPeristiwa(40).catch(() => []),
    ]);

    return ok({
      admin: { name: sesi.admin.name, role: sesi.admin.role },
      sumber: modeRepo() ?? "berkas",
      diambilPada: potret.diambilPada,
      /**
       * Yang TIDAK diperiksa disebut di sini, bukan disembunyikan.
       * Dashboard yang hanya menampilkan apa yang ia ketahui akan membuat
       * orang menyimpulkan "tidak ada masalah" dari "tidak ada data".
       */
      tidakDiperiksa,
      kesehatan: potret.kesehatan,
      ai: potret.ai,
      pemakaian: pemakaian
        ? {
            sumber: pemakaian.sumber,
            hariIni: pemakaian.hariIni,
            kemarin: pemakaian.kemarin,
            tujuhHari: pemakaian.tujuhHari,
            tigaPuluhHari: pemakaian.tigaPuluhHari,
            total: pemakaian.total,
            deret: pemakaian.deret,
            ai: pemakaian.ai,
          }
        : null,
      korpus: potret.korpus,
      keamanan: potret.keamanan,
      rilis: potret.rilis,
      agen: laporan.map((l) => ({
        id: l.id,
        nama: l.nama,
        pertanyaan: l.pertanyaan,
        cakupan: l.cakupan,
        jumlah: l.temuan.length,
      })),
      temuan: ringkas.semuaTemuan,
      angka: {
        total: ringkas.total,
        kritis: ringkas.kritis,
        peringatan: ringkas.peringatan,
        info: ringkas.info,
      },
      peristiwa: peristiwa.slice(0, 20),
    });
  });
}
