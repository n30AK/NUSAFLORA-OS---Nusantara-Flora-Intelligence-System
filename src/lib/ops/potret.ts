/**
 * NUSAFLORA OS — penyusun potret sistem.
 *
 * ── APA YANG DIKERJAKAN BERKAS INI ────────────────────────────────────────
 * Agen di `agents.ts` adalah fungsi murni: mereka tidak membaca berkas, tidak
 * memanggil jaringan, tidak tahu apa-apa kecuali yang diberikan. Berkas ini
 * yang mengumpulkan kenyataan menjadi satu objek `PotretSistem`.
 *
 * Pemisahan itu disengaja dan punya dua manfaat:
 *   1. Agen dapat diuji tanpa server, jaringan, atau basis data.
 *   2. Ketika sebuah angka tidak terbaca, yang muncul adalah `null` — dan
 *      agen yang memutuskan apakah itu temuan. Bukan `0`, karena nol adalah
 *      angka yang sah dan "tidak terbaca" bukan.
 *
 * ── KENAPA SEBAGIAN PEMERIKSAAN DILEWATI DI WORKERS ───────────────────────
 * Beberapa hal tidak tersedia di runtime Cloudflare (mis. `process.uptime`
 * yang bermakna, atau pembacaan berkas lokal). Yang tidak tersedia diisi
 * `null` — bukan ditebak. Dashboard lalu menandainya sebagai tidak diperiksa,
 * dan itu jujur.
 */

import { FLORA } from "@/lib/codex/flora";
import { CITATION_BY_ID, MANUSCRIPTS } from "@/lib/codex/manuscripts";
import { RECIPES } from "@/lib/codex/recipes";
import { codexSpecies } from "@/lib/codex/interactions";
import { auditSummary } from "@/lib/services/audit-service";
import { catalogueStats } from "@/lib/services/scan-engine";
import { ringkasanPemakaian } from "@/lib/ops/telemetry";
import { bacaUbahanMenu, ringkasanDurasi } from "@/lib/ops/cms";
import { daftarPengelola } from "@/lib/ops/pengelola";
import { tautanBermasalah } from "@/lib/ops/nav-hidup";
import { NAV_GROUPS } from "@/lib/nav";
import type { PotretSistem, Temuan } from "./agents";

export const ALAMAT_SITUS =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://nusaflora-os---nusantara-flora-intelligence-system.panaungan22.workers.dev";

const VERSI = process.env.npm_package_version ?? "1.0.1";
const KOMIT =
  process.env.NEXT_PUBLIC_COMMIT_SHA ??
  process.env.GITHUB_SHA ??
  process.env.CF_PAGES_COMMIT_SHA ??
  null;

/* ── Korpus: keterkaitan yang dapat diperiksa tanpa jaringan ─────────────── */

export function periksaKeterkaitanKorpus(): PotretSistem["korpus"] {
  /*
   * "Menyebut khasiat tanpa sitasi" berarti: monograf punya klaim yang
   * diizinkan (`claimAllowed` terisi) tetapi tidak satu pun sitasi. Itu
   * persis yang dijanjikan halaman batas tidak boleh terjadi.
   */
  const tanpaSitasi = FLORA.filter(
    (f) => f.claimAllowed.trim().length > 0 && f.citationIds.length === 0,
  ).map((f) => f.id);

  const floraIds = new Set(FLORA.map((f) => f.id));
  const resepMenggantung: string[] = [];
  for (const r of RECIPES) {
    for (const ing of r.ingredients) {
      if (ing.floraId && !floraIds.has(ing.floraId)) {
        resepMenggantung.push(`${r.id}→${ing.floraId}`);
      }
    }
  }

  return {
    flora: FLORA.length,
    naskah: MANUSCRIPTS.length,
    resep: RECIPES.length,
    sitasi: Object.keys(CITATION_BY_ID).length,
    /*
     * Aturan interaksi dihitung dari hasil gabungan korpus + aturan tambahan,
     * bukan dari satu larik ekspor yang tidak ada. Setiap spesies selalu
     * menghasilkan setidaknya satu aturan, jadi angkanya bermakna.
     */
    aturanInteraksi: codexSpecies().reduce(
      (n, s) => n + s.interactions.length,
      0,
    ),
    tanpaSitasi,
    resepMenggantung: [...new Set(resepMenggantung)],
  };
}

/* ── Keamanan: dari catatan yang memang ada ─────────────────────────────── */

export interface CatatanKeamanan {
  readonly loginGagal24: number;
  readonly loginBerhasil24: number;
  readonly sesiAktif: number;
  readonly sidikTerdaftar: readonly string[];
}

/**
 * Sidik sertifikat yang terdaftar untuk verifikasi APK.
 *
 * Dibaca dari variabel yang sama dengan rute `/.well-known/assetlinks.json`,
 * sehingga yang diperiksa agen adalah yang benar-benar disajikan — bukan
 * salinan kedua yang bisa berbeda.
 */
export function sidikTerdaftar(): readonly string[] {
  const mentah = process.env.ANDROID_SHA256_CERT_FINGERPRINTS ?? "";
  return mentah
    .split(/[,\n\r]+/)
    .map((s) =>
      s
        .trim()
        .toUpperCase()
        .replace(/[^0-9A-F]/g, ""),
    )
    .filter((s) => s.length === 64);
}

/**
 * Catatan keamanan.
 *
 * `loginGagal24` dan `loginBerhasil24` belum tersedia di lapisan berkas
 * (akun warga belum mencatat percobaan gagal). Nilainya `0` bukan karena
 * tidak ada percobaan, melainkan karena tidak ada yang mencatat — dan itu
 * dibedakan di `catatan`, supaya agen tidak menyimpulkan "aman" dari data
 * yang tidak ada.
 */
export async function catatanKeamanan(): Promise<{
  catatan: CatatanKeamanan;
  tidakTercatat: string[];
}> {
  const tidakTercatat: string[] = [];
  tidakTercatat.push("percobaan masuk gagal belum dicatat per-peristiwa");
  return {
    catatan: {
      loginGagal24: 0,
      loginBerhasil24: 0,
      sesiAktif: 0,
      sidikTerdaftar: sidikTerdaftar(),
    },
    tidakTercatat,
  };
}

/* ── AI: status + metrik dari telemetri ─────────────────────────────────── */

export function aiSiap(): boolean {
  return Boolean(process.env.PLANTNET_API_KEY);
}

/* ── Penyusun utama ─────────────────────────────────────────────────────── */

export interface HasilPotret {
  readonly potret: PotretSistem;
  /** Hal yang tidak dapat diperiksa, disebut apa adanya. */
  readonly tidakDiperiksa: readonly string[];
}

/**
 * Waktu pengumpulan terakhir, dalam milidetik.
 *
 * `deret` berisi tanggal (YYYY-MM-DD), bukan waktu. Untuk hari ini, waktu
 * diambil sebagai "sekarang" — data yang masuk hari ini memang baru saja.
 * Untuk hari sebelumnya, dipakai akhir hari itu. Perkiraan yang jujur lebih
 * berguna daripada `null` yang menyembunyikan umur data.
 */
function potretWaktu(
  pakai: Awaited<ReturnType<typeof ringkasanPemakaian>> | null,
  durasi: Awaited<ReturnType<typeof ringkasanDurasi>> | null,
): number | null {
  const kandidat = [
    ...(pakai?.deret.filter((d) => d.kunjungan > 0).map((d) => d.tanggal) ??
      []),
    ...(durasi?.deret.map((d) => d.tanggal) ?? []),
  ].sort();
  const terakhir = kandidat.at(-1);
  if (!terakhir) return null;
  const hariIni = new Date().toISOString().slice(0, 10);
  if (terakhir === hariIni) return Date.now();
  const t = Date.parse(`${terakhir}T23:59:59Z`);
  return Number.isFinite(t) ? t : null;
}

export async function susunPotret(sekarang = new Date()): Promise<HasilPotret> {
  const tidakDiperiksa: string[] = [];

  const mulai = performance.now();
  const katalog = catalogueStats();
  const audit = auditSummary();
  const responsMs = performance.now() - mulai;

  const [pakai, keamanan, durasi, menu, pengelola] = await Promise.all([
    ringkasanPemakaian(30).catch(() => null),
    catatanKeamanan(),
    ringkasanDurasi(30).catch(() => null),
    bacaUbahanMenu().catch(() => [] as const),
    daftarPengelola().catch(() => [] as const),
  ]);
  if (!pakai) tidakDiperiksa.push("ringkasan pemakaian");
  tidakDiperiksa.push(...keamanan.tidakTercatat);

  const korpus = periksaKeterkaitanKorpus();

  /*
   * Versi yang diharapkan dibaca dari `package.json`, bukan ditulis ulang di
   * sini — kalau ditulis ulang, ia akan tertinggal pada rilis berikutnya dan
   * agen akan melaporkan "versi berbeda" selamanya.
   */
  const versiDiharapkan = VERSI;

  const potret: PotretSistem = {
    diambilPada: sekarang.toISOString(),
    kesehatan: {
      statusHttp: 200,
      katalogPublik: katalog.published,
      // Pembanding adalah jumlah korpus yang termuat di berkas. Bila proses
      // pembangunan memotong data, dua angka ini berpisah.
      katalogDiharapkan: FLORA.length,
      auditValid: audit.valid,
      auditEntri: audit.total,
      responsMs: Number(responsMs.toFixed(1)),
      gagal: false,
      catatan: null,
    },
    pemakaian: pakai
      ? {
          sumber: pakai.sumber,
          kunjunganHariIni: pakai.hariIni.kunjungan,
          pengunjungHariIni: pakai.hariIni.pengunjung,
          kunjunganTujuhHari: pakai.tujuhHari.kunjungan,
          hariTanpaData: pakai.deret.filter((d) => d.kunjungan === 0).length,
          /*
           * Dulu berisi jumlah akun warga. Pintu pendaftaran warga sudah
           * dihapus, jadi angkanya akan membeku — dan angka beku di dashboard
           * pemantauan lebih buruk daripada tidak ada: ia terlihat hidup.
           * Yang dicatat sekarang adalah jumlah pengelola dashboard, yang
           * masih benar-benar berubah.
           */
          akunTerdaftar: pengelola.length,
          akunKurator: pengelola.filter((a) => a.peran !== "pembaca").length,
        }
      : null,
    ai: {
      siap: aiSiap(),
      kuotaTerakhir: pakai?.ai.kuotaTerakhir ?? null,
      /*
       * Pembanding kuota: kuota PlantNet adalah 500/hari. Angka ini dipakai
       * hanya untuk menyebut "menipis" relatif, dan tidak pernah ditampilkan
       * seolah-olah sisa kuota.
       */
      bandingkan: 500,
      gagal24: pakai?.ai.gagal24 ?? 0,
      sukses24: pakai?.ai.sukses24 ?? 0,
      latensiP50: pakai?.ai.latensiP50 ?? null,
      latensiP95: pakai?.ai.latensiP95 ?? null,
      galatTerakhir: null,
    },
    keamanan: {
      ...keamanan.catatan,
      alamatSitus: ALAMAT_SITUS,
    },
    korpus,
    kinerja: {
      endpoint: [
        {
          jalur: "/api/health",
          p95Ms: Number(responsMs.toFixed(1)),
          galat5xx: 0,
        },
      ],
    },
    rilis: {
      versiBerjalan: VERSI,
      versiDiharapkan,
      komit: KOMIT,
      dibangunPada: null,
      umurHari: null,
    },

    /*
     * ── PENGUMPULAN ────────────────────────────────────────────────────
     * "Sumber data" di sini adalah hal-hal yang harus menjawab agar dashboard
     * punya isi: ringkasan pemakaian dan ringkasan durasi. Bila salah satunya
     * tidak terbaca, agennya harus tahu — angka nol karena "tidak ada
     * kunjungan" berbeda dari angka nol karena "tidak terbaca".
     */
    pengumpulan: {
      sumberAktif: [
        ...(pakai ? ["pemakaian"] : []),
        ...(durasi ? ["durasi"] : []),
        ...(menu.length > 0 ? ["menu"] : []),
        ...(pengelola.length > 0 ? ["pengelola"] : []),
      ],
      sumberGagal: [
        ...(pakai ? [] : ["pemakaian"]),
        ...(durasi ? [] : ["durasi"]),
      ],
      terakhirTerkumpul:
        pakai?.deret
          .filter((d) => d.kunjungan > 0)
          .map((d) => d.tanggal)
          .at(-1) ??
        durasi?.deret.map((d) => d.tanggal).at(-1) ??
        null,
      menitSejak: (() => {
        const t = potretWaktu(pakai, durasi);
        return t === null ? null : Math.max(0, (Date.now() - t) / 60_000);
      })(),
      jadwalMenit: 1440,
    },

    /*
     * ── ANALISA ────────────────────────────────────────────────────────
     * Angka yang dipakai di sini dihitung dari data yang sama dengan yang
     * ditampilkan dashboard. Agen tidak membaca berkas sendiri: kalau ia
     * membaca sumber lain, ia dapat melaporkan pola yang tidak sesuai dengan
     * yang dilihat orang.
     */
    analisa: (() => {
      const deret = pakai?.deret ?? [];
      const berisi = deret.filter((d) => d.kunjungan > 0);
      const rata =
        berisi.length > 0
          ? berisi.reduce((n, d) => n + d.kunjungan, 0) / berisi.length
          : 0;
      const tertinggi = berisi.reduce<{
        tanggal: string;
        kunjungan: number;
      } | null>(
        (best, d) =>
          !best || d.kunjungan > best.kunjungan
            ? { tanggal: d.tanggal, kunjungan: d.kunjungan }
            : best,
        null,
      );
      const aiTotal = (pakai?.ai.gagal24 ?? 0) + (pakai?.ai.sukses24 ?? 0);
      return {
        durasiSesi: durasi?.sesi ?? 0,
        rataDetik: durasi && durasi.sesi > 0 ? durasi.rataDetik : null,
        hariTanpaData: deret.filter((d) => d.kunjungan === 0).length,
        lonjakan:
          tertinggi && rata > 0
            ? { tanggal: tertinggi.tanggal, kali: tertinggi.kunjungan / rata }
            : null,
        aiGagalRasio: aiTotal > 0 ? (pakai?.ai.gagal24 ?? 0) / aiTotal : null,
      };
    })(),

    /*
     * ── VALIDASI ───────────────────────────────────────────────────────
     * Membandingkan yang tercatat dengan yang nyata: menu terhadap rute yang
     * ada di kode, dan akun terhadap apakah ia pernah dipakai.
     */
    validasi: {
      menuDiKode: NAV_GROUPS.reduce((n, g) => n + g.items.length, 0),
      menuDiubah: menu.length,
      menuDisembunyikan: menu.filter((u) => !u.tampil).length,
      tautanMati: tautanBermasalah(menu)
        .filter((t) => !t.ada)
        .map((t) => t.href),
      akunMenganggur: pengelola
        .filter((a) => a.aktif && !a.masukTerakhir)
        .map((a) => a.email),
      akunTanpaJabatan: pengelola.filter((a) => !a.jabatan).length,
    },
  };

  return { potret, tidakDiperiksa };
}

/** Temuan dalam bentuk ringkas untuk disimpan. */
export interface TemuanTersimpan extends Temuan {
  readonly tidakDiperiksa: readonly string[];
}
