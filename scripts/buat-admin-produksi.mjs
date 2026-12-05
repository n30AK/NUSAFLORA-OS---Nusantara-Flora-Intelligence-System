#!/usr/bin/env node
/* eslint-disable no-console -- perkakas baris perintah: keluarannya memang teks. */
/**
 * NUSAFLORA OS — membuat akun pengelola PERTAMA di basis data produksi.
 *
 * ── MENGAPA SKRIP INI ADA ─────────────────────────────────────────────────
 * `ops-admin.mjs` sudah dapat menulis ke Supabase, tetapi ia memerlukan
 * `SUPABASE_SERVICE_ROLE_KEY` di lingkungan. Skrip ini melakukan satu hal
 * tambahan: memeriksa bahwa sambungannya benar SEBELUM menulis apa pun, lalu
 * membuktikan hasilnya dengan membacanya kembali.
 *
 * Akun yang dibuat di sini adalah akun PRODUKSI. Ia langsung dapat dipakai di
 * dashboard yang terpasang, dan satu-satunya cara membuatnya adalah dengan
 * memegang kunci server.
 *
 * Pemakaian:
 *   SUPABASE_SERVICE_ROLE_KEY=... node scripts/buat-admin-produksi.mjs \
 *     --email nama@surel.id --nama "Nama Anda" --peran pemilik
 *
 * Kata sandi diminta lewat prompt tersembunyi. Tidak dicetak, tidak disimpan
 * di riwayat shell, tidak ditulis ke berkas.
 */

import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AKAR = join(dirname(fileURLToPath(import.meta.url)), "..");
const URL_SB = (
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://emewanoimhpualuegduw.supabase.co"
).replace(/\/+$/, "");
const KUNCI = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

function mati(pesan) {
  console.error(`\n  ✗ ${pesan}\n`);
  process.exit(1);
}

if (!KUNCI) {
  mati(
    "SUPABASE_SERVICE_ROLE_KEY belum diisi.\n" +
      "    Kunci ini ada di Supabase Dashboard → Project Settings → API → service_role.\n" +
      "    Jangan pernah menaruhnya di berkas yang ikut ter-commit.",
  );
}

/* ── 1. Buktikan sambungan sebelum menyentuh apa pun ─────────────────────── */
async function periksaSambungan() {
  process.stdout.write("  Memeriksa sambungan ke basis data… ");
  let res;
  try {
    res = await fetch(`${URL_SB}/rest/v1/ops_admins?select=id&limit=1`, {
      headers: { apikey: KUNCI, Authorization: `Bearer ${KUNCI}` },
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    mati(`tidak dapat menghubungi ${URL_SB}: ${e.message}`);
  }
  if (!res.ok) {
    mati(
      `basis data menjawab HTTP ${res.status}.\n` +
        `   401/403 berarti kuncinya salah atau bukan service_role.\n` +
        `   404 berarti migrasi 006 belum diterapkan pada proyek ini.`,
    );
  }
  console.log("terhubung.");
}

/* ── 2. Serahkan pembuatan ke skrip yang sudah diuji paritasnya ──────────── */
function buatAkun(argumen) {
  const hasil = spawnSync(
    process.execPath,
    [join(AKAR, "scripts", "ops-admin.mjs"), "tambah", ...argumen],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        SUPABASE_URL: URL_SB,
        SUPABASE_SERVICE_ROLE_KEY: KUNCI,
        /* Jangan biarkan skrip jatuh ke berkas lokal tanpa sengaja. */
        NUSAFLORA_DATA_DIR: process.env.NUSAFLORA_DATA_DIR ?? "/tmp/nf-admin-produksi",
      },
    },
  );
  return hasil.status ?? 1;
}

/* ── 3. Buktikan hasilnya terbaca dari basis data ────────────────────────── */
async function buktikan(email) {
  const res = await fetch(
    `${URL_SB}/rest/v1/ops_admins?email=eq.${encodeURIComponent(email)}&select=email,name,role,disabled`,
    { headers: { apikey: KUNCI, Authorization: `Bearer ${KUNCI}` } },
  );
  if (!res.ok) return false;
  const rows = await res.json();
  const r = rows?.[0];
  if (!r) return false;
  console.log(`  ✓ Terbaca dari basis data: ${r.email} · ${r.name} · ${r.role}`);
  return true;
}

const argumen = process.argv.slice(2);
const email = (() => {
  const i = argumen.indexOf("--email");
  return i >= 0 ? argumen[i + 1] ?? "" : "";
})();

if (!email) {
  console.error(`
  Pemakaian:
    SUPABASE_SERVICE_ROLE_KEY=... node scripts/buat-admin-produksi.mjs \\
      --email nama@surel.id --nama "Nama Anda" --peran pemilik

  Peran: pemilik (semua), operator (tindakan + temuan), pembaca (lihat saja).
`);
  process.exit(1);
}

console.log("\nNUSAFLORA OS — akun pengelola produksi\n");
await periksaSambungan();

const kode = buatAkun(argumen);
if (kode !== 0) mati("pembuatan akun gagal.");

const terbukti = await buktikan(email.toLowerCase());
if (!terbukti) {
  mati(
    "akun tidak terbaca kembali dari basis data.\n" +
      "   Bila skrip menyebut '[berkas]', berarti kuncinya tidak terpakai dan akun\n" +
      "   tersimpan di berkas lokal — bukan di produksi.",
  );
}

console.log(`
  Selesai. Akun ini sudah aktif di produksi.

  Masuk di : /ops/masuk
  Jangan lupa: nonaktifkan akun uji, dan jangan simpan kunci server di repo.
`);
