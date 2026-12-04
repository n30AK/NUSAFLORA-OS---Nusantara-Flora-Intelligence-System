/**
 * NUSAFLORA OS — penyimpanan CMS menu dan durasi kunjungan.
 *
 * ── MENGAPA MENU DISIMPAN DI BASIS DATA, BUKAN DI BERKAS ──────────────────
 * Menu dibaca pada SETIAP halaman. Menyimpannya di berkas berarti setiap
 * penerapan mengembalikannya ke susunan kode — persis masalah yang sudah
 * terjadi pada statistik. Basis data membuat perubahan menu bertahan.
 *
 * Tetapi membaca basis data pada setiap render akan menambah satu perjalanan
 * jaringan ke setiap halaman, untuk data yang berubah beberapa kali sebulan.
 * Karena itu hasil bacaan disimpan di cache proses selama satu menit.
 *
 * Batas satu menit itu disengaja dan disebutkan di dashboard: orang yang baru
 * mengubah menu akan melihat perubahannya paling lambat satu menit kemudian.
 */
import { readStore, updateStore } from "@/lib/store/json-store";
import type { UbahanMenu } from "./nav-hidup";
import { modeRepo, sb, sbTulis } from "./repo";

/** Berapa lama hasil bacaan menu dipakai ulang. */
const UMUR_CACHE_MS = 60_000;

type Cache = { pada: number; nilai: readonly UbahanMenu[] };

/*
 * Disimpan di `globalThis` supaya bertahan lintas modul pada satu proses.
 * Di Cloudflare Workers setiap isolate punya salinannya sendiri — dan itu
 * baik: menunya sama, dan satu menit basi tidak berakibat apa pun.
 */
const g = globalThis as unknown as { __nfMenuCache?: Cache };

export function lupakanCacheMenu(): void {
  g.__nfMenuCache = undefined;
}

/* ── Supabase ────────────────────────────────────────────────────────────── */

interface BarisMenu {
  readonly href: string;
  readonly grup: string | null;
  readonly judul: string | null;
  readonly keterangan: string | null;
  readonly ikon: string | null;
  readonly urutan: number | null;
  readonly tampil: boolean;
  readonly buatan: boolean;
}

function keUbahan(b: BarisMenu): UbahanMenu {
  return {
    href: b.href,
    grup: b.grup,
    judul: b.judul,
    keterangan: b.keterangan,
    ikon: b.ikon,
    urutan: b.urutan,
    tampil: b.tampil,
    buatan: b.buatan,
  };
}

/* ── Baca ────────────────────────────────────────────────────────────────── */

/**
 * Seluruh ubahan menu.
 *
 * Tidak pernah melempar: bila Supabase tidak terjangkau, hasilnya daftar
 * kosong — dan aplikasi memakai susunan dari kode. Menu tidak boleh hilang
 * karena basis data sedang sibuk.
 */
export async function bacaUbahanMenu(
  segarkan = false,
): Promise<readonly UbahanMenu[]> {
  const c = g.__nfMenuCache;
  if (!segarkan && c && Date.now() - c.pada < UMUR_CACHE_MS) return c.nilai;

  let nilai: readonly UbahanMenu[] = [];
  if (modeRepo() === "supabase") {
    const rows = await sb<BarisMenu[]>(
      "ops_menu?select=href,grup,judul,keterangan,ikon,urutan,tampil,buatan&order=urutan.asc.nullslast,href.asc",
    );
    /* `null` berarti gagal — bukan "tidak ada ubahan". Bedanya penting:
       yang pertama harus jatuh ke kode, yang kedua memang berarti belum ada. */
    if (rows === null) return c?.nilai ?? [];
    nilai = rows.map(keUbahan);
  } else {
    const b = await readStore<{ version: 1; baris: UbahanMenu[] }>(
      "ops-menu.json",
      { version: 1, baris: [] },
    );
    nilai = b.baris;
  }

  g.__nfMenuCache = { pada: Date.now(), nilai };
  return nilai;
}

/* ── Tulis ───────────────────────────────────────────────────────────────── */

/** Satu perubahan menu yang dicatat ke riwayat. */
export interface UbahMenu {
  readonly href: string;
  readonly grup?: string | null;
  readonly judul?: string | null;
  readonly keterangan?: string | null;
  readonly ikon?: string | null;
  readonly urutan?: number | null;
  readonly tampil?: boolean;
  readonly buatan?: boolean;
}

/**
 * Menyimpan satu perubahan menu beserta riwayatnya.
 *
 * Riwayat ditulis dalam keadaan apa pun, termasuk ketika tidak ada nilai yang
 * berubah: yang dicatat adalah tindakan orang, bukan hanya selisih data.
 */
export async function simpanMenu(
  ubah: UbahMenu,
  oleh: string,
): Promise<{ ok: boolean; sumber: "supabase" | "berkas" }> {
  const sumber = modeRepo() ?? "berkas";

  if (sumber === "supabase") {
    /* `merge-duplicates` + unique index pada href: satu baris per menu. */
    const res = await sbTulis("ops_menu?on_conflict=href", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: JSON.stringify({
        href: ubah.href,
        grup: ubah.grup ?? null,
        judul: ubah.judul ?? null,
        keterangan: ubah.keterangan ?? null,
        ikon: ubah.ikon ?? null,
        urutan: ubah.urutan ?? null,
        ...(ubah.tampil === undefined ? {} : { tampil: ubah.tampil }),
        ...(ubah.buatan === undefined ? {} : { buatan: ubah.buatan }),
        diubah_oleh: oleh,
        diubah_pada: new Date().toISOString(),
      }),
    });
    if (!res) return { ok: false, sumber };
    await sbTulis("ops_menu_riwayat", {
      method: "POST",
      prefer: "return=minimal",
      body: JSON.stringify({
        href: ubah.href,
        aksi: ubah.tampil === false ? "sembunyikan" : "ubah",
        sesudah: ubah,
        oleh,
      }),
    });
  } else {
    await updateStore<{ version: 1; baris: UbahanMenu[] }>(
      "ops-menu.json",
      { version: 1, baris: [] },
      (s) => {
        const ada = s.baris.find((b) => b.href === ubah.href);
        const baru: UbahanMenu = {
          href: ubah.href,
          grup: ubah.grup ?? ada?.grup ?? null,
          judul: ubah.judul ?? ada?.judul ?? null,
          keterangan: ubah.keterangan ?? ada?.keterangan ?? null,
          ikon: ubah.ikon ?? ada?.ikon ?? null,
          urutan: ubah.urutan ?? ada?.urutan ?? null,
          tampil: ubah.tampil ?? ada?.tampil ?? true,
          buatan: ubah.buatan ?? ada?.buatan ?? false,
        };
        return {
          version: 1,
          baris: [...s.baris.filter((b) => b.href !== ubah.href), baru],
        };
      },
    );
  }

  lupakanCacheMenu();
  return { ok: true, sumber };
}

/** Menghapus satu ubahan: menu kembali seperti di kode. */
export async function hapusMenu(
  href: string,
  oleh: string,
): Promise<{ ok: boolean }> {
  if (modeRepo() === "supabase") {
    const res = await sbTulis(`ops_menu?href=eq.${encodeURIComponent(href)}`, {
      method: "DELETE",
      prefer: "return=minimal",
    });
    if (!res) return { ok: false };
    await sbTulis("ops_menu_riwayat", {
      method: "POST",
      prefer: "return=minimal",
      body: JSON.stringify({ href, aksi: "kembalikan", oleh }),
    });
  } else {
    await updateStore<{ version: 1; baris: UbahanMenu[] }>(
      "ops-menu.json",
      { version: 1, baris: [] },
      (s) => ({ version: 1, baris: s.baris.filter((b) => b.href !== href) }),
    );
  }
  lupakanCacheMenu();
  return { ok: true };
}

/* ── Durasi ──────────────────────────────────────────────────────────────── */

export interface RingkasanDurasi {
  readonly sesi: number;
  readonly totalDetik: number;
  readonly rataDetik: number;
  readonly sebaran: readonly { label: string; n: number }[];
  readonly deret: readonly {
    tanggal: string;
    sesi: number;
    rataDetik: number;
  }[];
  readonly sumber: "supabase" | "berkas";
}

const KOSONG: RingkasanDurasi = {
  sesi: 0,
  totalDetik: 0,
  rataDetik: 0,
  sebaran: [],
  deret: [],
  sumber: "berkas",
};

/**
 * Mencatat SATU durasi ke keranjang harian.
 *
 * `detik` dibatasi 2 jam di basis data. Satu tab yang tertinggal semalam
 * tidak boleh menggeser rata-rata seluruh hari — dan batas itu ditegakkan di
 * tempat yang tidak dapat dilewati pemanggil.
 */
export async function catatDurasi(detik: number): Promise<boolean> {
  const d = Math.min(Math.max(Math.round(detik) || 0, 1), 7200);

  if (modeRepo() === "supabase") {
    const res = await sbTulis("rpc/nf_record_dwell", {
      method: "POST",
      body: JSON.stringify({ p_detik: d }),
    });
    return Boolean(res);
  }

  const hari = new Date().toISOString().slice(0, 10);
  const k =
    d < 10 ? "k1" : d < 60 ? "k2" : d < 300 ? "k3" : d < 900 ? "k4" : "k5";
  await updateStore<{
    version: 1;
    hari: Record<
      string,
      {
        sesi: number;
        total: number;
        k1: number;
        k2: number;
        k3: number;
        k4: number;
        k5: number;
      }
    >;
  }>("ops-dwell.json", { version: 1, hari: {} }, (s) => {
    const b = s.hari[hari] ?? {
      sesi: 0,
      total: 0,
      k1: 0,
      k2: 0,
      k3: 0,
      k4: 0,
      k5: 0,
    };
    return {
      version: 1,
      hari: {
        ...s.hari,
        [hari]: {
          ...b,
          sesi: b.sesi + 1,
          total: b.total + d,
          [k]: (b[k as "k1"] ?? 0) + 1,
        },
      },
    };
  });
  return true;
}

/** Ringkasan durasi untuk dashboard. */
export async function ringkasanDurasi(hari = 30): Promise<RingkasanDurasi> {
  if (modeRepo() === "supabase") {
    const r = await sb<
      RingkasanDurasi & { sebaran: { label: string; n: number }[] }
    >("rpc/nf_dwell_summary", {
      method: "POST",
      body: JSON.stringify({ p_days: hari }),
    });
    if (r) return { ...r, sumber: "supabase" };
    return { ...KOSONG, sumber: "supabase" };
  }

  const s = await readStore<{
    version: 1;
    hari: Record<
      string,
      {
        sesi: number;
        total: number;
        k1: number;
        k2: number;
        k3: number;
        k4: number;
        k5: number;
      }
    >;
  }>("ops-dwell.json", { version: 1, hari: {} });

  const batas = new Date(Date.now() - hari * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const deret = Object.entries(s.hari)
    .filter(([t]) => t > batas)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([tanggal, v]) => ({
      tanggal,
      sesi: v.sesi,
      rataDetik: v.sesi > 0 ? Math.round(v.total / v.sesi) : 0,
    }));

  const ambil = (t: string) =>
    s.hari[t] ?? { sesi: 0, total: 0, k1: 0, k2: 0, k3: 0, k4: 0, k5: 0 };
  const jumlah = (k: "k1" | "k2" | "k3" | "k4" | "k5") =>
    deret.reduce((n, d) => n + ambil(d.tanggal)[k], 0);
  const sesi = deret.reduce((n, d) => n + d.sesi, 0);
  const total = deret.reduce((n, d) => n + ambil(d.tanggal).total, 0);

  return {
    sesi,
    totalDetik: total,
    rataDetik: sesi > 0 ? Math.round(total / sesi) : 0,
    sebaran: [
      { label: "< 10 detik", n: jumlah("k1") },
      { label: "10–60 detik", n: jumlah("k2") },
      { label: "1–5 menit", n: jumlah("k3") },
      { label: "5–15 menit", n: jumlah("k4") },
      { label: "> 15 menit", n: jumlah("k5") },
    ],
    deret,
    sumber: "berkas",
  };
}
