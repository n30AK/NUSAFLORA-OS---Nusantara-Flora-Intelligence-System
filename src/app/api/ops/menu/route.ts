import type { NextRequest } from "next/server";
import { handle, ok, fail } from "@/lib/api/respond";
import { butuh } from "@/lib/ops/sesi";
import { bacaUbahanMenu, hapusMenu, simpanMenu } from "@/lib/ops/cms";
import { ruteAda, tautanBermasalah } from "@/lib/ops/nav-hidup";
import { catatPeristiwa } from "@/lib/ops/repo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/ops/menu — ubahan menu + butir buatan yang menunjuk rute tidak ada. */
export async function GET() {
  return handle(async () => {
    const sesi = await butuh("lihat");
    if (!sesi) return fail("UNAUTHORIZED", "Masuk terlebih dahulu.");

    const items = await bacaUbahanMenu(true);
    return ok({
      jumlah: items.length,
      items,
      tautanBermasalah: tautanBermasalah(items),
    });
  });
}

/**
 * POST /api/ops/menu — ubah satu butir menu.
 *
 * Badan: `{ href, judul?, keterangan?, grup?, urutan?, tampil?, buatan? }`
 *
 * `hapus: true` mengembalikan butir ke susunan kode — bukan menghapus
 * halaman. Tidak ada tindakan di sini yang dapat menghapus halaman aplikasi;
 * yang dapat diubah hanyalah tampil atau tidaknya di navigasi.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const sesi = await butuh("tindakan");
    if (!sesi)
      return fail(
        "FORBIDDEN",
        "Mengubah menu memerlukan peran operator atau pemilik.",
      );

    const b = (await req.json().catch(() => ({}))) as {
      href?: unknown;
      judul?: unknown;
      keterangan?: unknown;
      grup?: unknown;
      ikon?: unknown;
      urutan?: unknown;
      tampil?: unknown;
      buatan?: unknown;
      hapus?: unknown;
    };

    const href = typeof b.href === "string" ? b.href.trim() : "";
    if (!href.startsWith("/") || href.startsWith("//")) {
      return fail(
        "VALIDATION_ERROR",
        "Alamat menu harus berupa jalur di dalam situs, diawali '/'.",
      );
    }

    if (b.hapus === true) {
      const r = await hapusMenu(href, sesi.admin.email);
      await catatPeristiwa({
        kind: "menu-kembali",
        severity: "info",
        actor: sesi.admin.email,
        subject: href,
        message: `Menu ${href} dikembalikan ke susunan kode.`,
      });
      return ok({ href, kembali: r.ok });
    }

    const buatan = b.buatan === true;
    if (buatan && !ruteAda(href)) {
      /*
       * Butir buatan boleh menunjuk apa pun — pemilik memilih itu. Tetapi
       * menyimpan tautan yang sudah pasti mati tanpa memberitahu orang yang
       * mengetiknya adalah hal lain. Permintaannya tetap disimpan, jawabannya
       * menyebutkan bahwa halamannya tidak ditemukan.
       */
      const r = await simpanMenu(
        {
          href,
          judul: typeof b.judul === "string" ? b.judul : null,
          grup: typeof b.grup === "string" ? b.grup : null,
          tampil: b.tampil !== false,
          buatan: true,
        },
        sesi.admin.email,
      );
      return ok({
        href,
        disimpan: r.ok,
        peringatan: `Belum ada halaman di ${href}. Tautan akan tampil, tetapi membuka halaman kosong sampai halaman itu dibuat.`,
      });
    }

    const r = await simpanMenu(
      {
        href,
        judul: typeof b.judul === "string" ? b.judul : undefined,
        keterangan: typeof b.keterangan === "string" ? b.keterangan : undefined,
        grup: typeof b.grup === "string" ? b.grup : undefined,
        ikon: typeof b.ikon === "string" ? b.ikon : undefined,
        urutan:
          typeof b.urutan === "number" && Number.isFinite(b.urutan)
            ? b.urutan
            : undefined,
        tampil: typeof b.tampil === "boolean" ? b.tampil : undefined,
        buatan: b.buatan === true ? true : undefined,
      },
      sesi.admin.email,
    );

    await catatPeristiwa({
      kind: "menu-ubah",
      severity: "info",
      actor: sesi.admin.email,
      subject: href,
      message: `Menu ${href} diubah.`,
      data: { tampil: b.tampil, judul: b.judul, urutan: b.urutan },
    });

    return ok({ href, disimpan: r.ok, sumber: r.sumber });
  });
}
