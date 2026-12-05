/**
 * NUSAFLORA OS — penyimpanan berkas atomik untuk data yang ditulis pengguna.
 *
 * ── MENGAPA BUKAN DATABASE ────────────────────────────────────────────────
 * Aplikasi ini harus tetap hidup ketika Supabase mati, dan sampai sekarang
 * semua data korpus dibaca dari salinan lokal. Data yang DITULIS pengguna
 * (antrean kontribusi, catatan Pusaka, akun) punya kebutuhan yang sama:
 * satu mesin, satu folder, tanpa layanan luar. Berkas JSON atomik memenuhi
 * itu, dan dapat dibaca dengan `cat` oleh siapa pun yang merawatnya.
 *
 * Kalau nanti pindah ke Postgres, yang berubah hanya isi `readAll`/`writeAll`
 * di satu berkas ini. Pemanggilnya tidak tahu bedanya.
 *
 * ── MENGAPA ATOMIK ────────────────────────────────────────────────────────
 * Pola naif `writeFile(target)` memotong berkas lebih dulu, lalu menulis.
 * Listrik padam di tengah — atau dua permintaan datang bersamaan — dan isi
 * antrean kontribusi hilang. Karena itu setiap tulisan: tulis ke berkas
 * sementara di folder yang sama, `fsync`, lalu `rename` menimpa target.
 * `rename` di sistem berkas POSIX bersifat atomik: pembaca melihat isi lama
 * atau isi baru, tidak pernah setengah.
 *
 * ── MENGAPA ANTREAN KETAT ─────────────────────────────────────────────────
 * Dua permintaan POST yang datang dalam milidetik yang sama akan
 * membaca-lalu-menulis saling menimpa (lost update). Setiap modifikasi
 * karenanya lewat satu rantai janji berurutan, sehingga baca-ubah-tulis
 * tidak pernah berjalan bersamaan di dalam proses ini.
 */

import { mkdir, open, readFile, rename } from "node:fs/promises";
import { dirname, join } from "node:path";

/**
 * Folder data.
 *
 * Sengaja di luar `src/` dan di luar `.next/`, karena keduanya dibangun ulang
 * dan dibersihkan. `NUSAFLORA_DATA_DIR` memungkinkan pengujian menulis ke
 * folder sementara tanpa menyentuh data sungguhan.
 */
export const DATA_DIR =
  process.env.NUSAFLORA_DATA_DIR ?? join(process.cwd(), ".data");

/**
 * Berkas yang boleh ada. Daftar TERTUTUP, bukan sekadar validasi pola.
 *
 * Versi pertama memakai pola nama bebas (`join(DATA_DIR, name)`), dan itu
 * membuat bundler Next menelusuri seluruh proyek untuk mencari berkas yang
 * mungkin dimaksud — peringatan "Dynamic filesystem access causes tracing of
 * the whole project". Dengan daftar tertutup, bundler tahu persis tiga
 * berkas yang mungkin ada, dan pemanggil tidak dapat menyebut nama di luar
 * daftar itu.
 */
export type StoreName =
  | "submissions.json"
  | "accounts.json"
  | "audit.json"
  | "usage.json"
  | "ai-runs.json"
  | "ops-findings.json"
  | "ops-admins.json"
  | "ops-sessions.json"
  | "ops-events.json"
  | "ops-actions.json"
  | "ops-menu.json"
  | "ops-dwell.json";

/**
 * Jalur ditulis sebagai pemanggilan literal per berkas, bukan
 * `join(DATA_DIR, name)`. Meski `name` sudah dibatasi tipe, bundler hanya
 * melihat variabel — dan variabel berarti "bisa berkas apa saja", sehingga
 * seluruh proyek ikut ditelusuri dan dikirim ke server. Literal membuat
 * penelusuran berhenti tepat di tiga jalur ini.
 */
const PATHS: Readonly<Record<StoreName, string>> = {
  "submissions.json": join(DATA_DIR, "submissions.json"),
  "accounts.json": join(DATA_DIR, "accounts.json"),
  "audit.json": join(DATA_DIR, "audit.json"),
  /*
   * Statistik pemakaian. Isinya sengaja hanya angka harian dan sidik yang
   * berubah setiap hari — tidak ada IP, tidak ada agen peramban, tidak ada
   * halaman yang dibuka. Lihat usage-service.ts untuk alasannya.
   */
  "usage.json": join(DATA_DIR, "usage.json"),
  /*
   * Metrik panggilan pengenal tanaman. Dipakai hanya saat telemetri
   * diarahkan ke berkas (pengembangan luring); di produksi angkanya ada di
   * Supabase. Isinya angka dan waktu — tidak ada foto, tidak ada IP.
   */
  "ai-runs.json": join(DATA_DIR, "ai-runs.json"),
  /*
   * Temuan agen pemantau saat berjalan tanpa basis data. Sama seperti di
   * atas: hanya untuk pengembangan luring.
   */
  "ops-findings.json": join(DATA_DIR, "ops-findings.json"),
  /* Berkas di bawah ini hanya dipakai bila kunci server tidak tersedia. */
  "ops-admins.json": join(DATA_DIR, "ops-admins.json"),
  "ops-sessions.json": join(DATA_DIR, "ops-sessions.json"),
  "ops-events.json": join(DATA_DIR, "ops-events.json"),
  "ops-actions.json": join(DATA_DIR, "ops-actions.json"),
  /*
   * Ubahan menu (CMS) dan sebaran durasi kunjungan. Keduanya hanya untuk
   * pengembangan luring: di produksi isinya ada di Supabase. Durasi disimpan
   * sebagai keranjang harian — tanpa sidik, tanpa halaman, tanpa individu.
   */
  "ops-menu.json": join(DATA_DIR, "ops-menu.json"),
  "ops-dwell.json": join(DATA_DIR, "ops-dwell.json"),
};

export function dataPath(name: StoreName): string {
  const file = PATHS[name];
  if (!file) {
    throw new Error(`berkas data tidak terdaftar: ${name}`);
  }
  return file;
}

/** Rantai tulis per berkas, supaya baca-ubah-tulis tidak saling menimpa. */
const writeChains = new Map<string, Promise<unknown>>();

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(file, "utf8");
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    // Berkas belum ada adalah keadaan normal pada pemasangan baru.
    if (code === "ENOENT") return fallback;
    // Berkas ada tetapi rusak: JANGAN menimpanya diam-diam dengan data kosong.
    // Gagal keras, supaya antrean yang rusak tidak tergantikan oleh antrean
    // kosong hanya karena satu pembacaan meleset.
    throw new Error(`berkas data rusak: ${file} — ${(err as Error).message}`);
  }
}

async function writeJson(file: string, value: unknown): Promise<void> {
  await mkdir(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  const body = `${JSON.stringify(value, null, 2)}\n`;

  const handle = await open(tmp, "w");
  try {
    await handle.writeFile(body, "utf8");
    // `sync` memaksa isi benar-benar sampai ke disk sebelum rename. Tanpa ini,
    // rename bisa selesai lebih dulu dan berkas kosong yang menang.
    await handle.sync();
  } finally {
    await handle.close();
  }
  await rename(tmp, file);
}

/** Baca isi berkas; `fallback` bila belum pernah ditulis. */
export async function readStore<T>(name: StoreName, fallback: T): Promise<T> {
  return readJson(dataPath(name), fallback);
}

/**
 * Ubah isi berkas secara aman.
 *
 * `mutate` menerima isi sekarang dan mengembalikan isi baru. Ia berjalan di
 * dalam rantai per berkas, jadi tidak akan bersamaan dengan mutasi lain pada
 * berkas yang sama.
 */
export async function updateStore<T>(
  name: StoreName,
  fallback: T,
  mutate: (current: T) => T | Promise<T>,
): Promise<T> {
  const file = dataPath(name);
  const previous = writeChains.get(file) ?? Promise.resolve();

  const run = previous.then(async () => {
    const current = await readJson(file, fallback);
    const next = await mutate(current);
    await writeJson(file, next);
    return next;
  });

  // Rantai harus tetap hidup walau satu mutasi gagal, tetapi kegagalan itu
  // tetap dilempar ke pemanggil yang bersangkutan.
  writeChains.set(
    file,
    run.catch(() => undefined),
  );

  return run;
}

/** Hanya untuk pengujian: kosongkan rantai antar-berkas. */
export function resetWriteChainsForTests(): void {
  writeChains.clear();
}
