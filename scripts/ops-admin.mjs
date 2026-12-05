#!/usr/bin/env node
/* eslint-disable no-console -- ini perkakas baris perintah: keluarannya memang teks di layar. */
/**
 * NUSAFLORA OS — pembuatan akun admin dashboard.
 *
 * ── MENGAPA LEWAT SKRIP, BUKAN HALAMAN "DAFTAR ADMIN" ─────────────────────
 * Dashboard yang menawarkan pendaftaran admin adalah dashboard yang dapat
 * diambil alih siapa pun yang menemukannya lebih dulu. Satu-satunya cara
 * akun admin lahir di sini: seseorang yang memegang kunci server memutuskan
 * demikian, dari terminal, dengan kata sandi yang tidak pernah dikirim ke
 * mana pun.
 *
 * ── KATA SANDI TIDAK PERNAH DICATAT ───────────────────────────────────────
 * Skrip ini menerima kata sandi lewat stdin atau variabel lingkungan, lalu
 * menyimpannya sebagai hash scrypt. Kata sandi mentah tidak dicetak ulang,
 * tidak masuk riwayat shell (bila dibaca dari stdin), dan tidak ditulis ke
 * berkas mana pun.
 *
 * Pemakaian:
 *   node scripts/ops-admin.mjs tambah --email nama@surel.id --nama "Nama" \
 *        --peran pemilik
 *   (kata sandi diminta lewat prompt tersembunyi)
 *
 *   node scripts/ops-admin.mjs daftar
 *   node scripts/ops-admin.mjs nonaktifkan --email nama@surel.id
 */

import { createInterface } from "node:readline";
import { randomBytes, scryptSync } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AKAR = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA = process.env.NUSAFLORA_DATA_DIR ?? join(AKAR, ".data");
const BERKAS = join(DATA, "ops-admins.json");

const URL_SB = (
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  ""
).replace(/\/+$/, "");
const KUNCI = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/* ── Argumen ─────────────────────────────────────────────────────────────── */

function argumen(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const kunci = a.slice(2);
      const nilai =
        argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
      out[kunci] = nilai;
    } else {
      out._.push(a);
    }
  }
  return out;
}

/* ── Kata sandi ──────────────────────────────────────────────────────────── */

/** Sama persis dengan `src/lib/ops/auth.ts`; diuji oleh `auth.test.ts`. */
function hashPassword(sandi, salt = randomBytes(16)) {
  const N = 16384;
  const r = 8;
  const p = 1;
  const hash = scryptSync(sandi, salt, 64, { N, r, p });
  return `scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

/** Membaca kata sandi tanpa menampilkannya dan tanpa meninggalkan jejak. */
function tanyaSandi(prompt) {
  return new Promise((resolve, reject) => {
    /*
     * Prompt tersembunyi memerlukan terminal. Tanpa TTY — dijalankan dari
     * skrip, dari CI, atau dengan `< /dev/null` — `question()` tidak pernah
     * dipanggil balik dan skrip menggantung tanpa satu kata pun penjelasan;
     * satu-satunya keluaran adalah peringatan Node tentang top-level await
     * yang tidak selesai. Lebih baik menolak segera dengan cara yang bisa
     * ditindaklanjuti.
     */
    if (!process.stdin.isTTY) {
      reject(
        new Error(
          "prompt kata sandi memerlukan terminal (TTY), tetapi stdin bukan terminal.\n" +
            "   Jalankan langsung di terminal, atau isi sandi lewat variabel lingkungan:\n" +
            "     NF_ADMIN_PASSWORD='…' node scripts/buat-admin-produksi.mjs --email … --nama …",
        ),
      );
      return;
    }
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    const asli = process.stdout.write.bind(process.stdout);
    process.stdout.write = (chunk, ...rest) => {
      const s = String(chunk);
      return asli(
        s.includes(prompt) ? chunk : s.replace(/[^\n]/g, ""),
        ...rest,
      );
    };
    rl.question(prompt, (jawab) => {
      process.stdout.write = asli;
      rl.close();
      process.stdout.write("\n");
      resolve(jawab);
    });
  });
}

/* ── Penyimpanan ─────────────────────────────────────────────────────────── */

async function bacaBerkas() {
  try {
    return JSON.parse(await readFile(BERKAS, "utf8"));
  } catch {
    return { version: 1, admins: [] };
  }
}

async function tulisBerkas(isi) {
  await mkdir(DATA, { recursive: true });
  await writeFile(BERKAS, `${JSON.stringify(isi, null, 2)}\n`, "utf8");
}

/** Lihat catatan di `buat-admin-produksi.mjs`: kunci baru BUKAN JWT. */
function kunciJwt(kunci) {
  const bagian = kunci.split(".");
  return (
    bagian.length === 3 &&
    bagian.every((b) => /^[A-Za-z0-9_-]+$/.test(b) && b.length > 0)
  );
}
function headerKunci(kunci) {
  return kunciJwt(kunci)
    ? { apikey: kunci, Authorization: `Bearer ${kunci}` }
    : { apikey: kunci };
}

async function sb(jalur, init = {}) {
  const res = await fetch(`${URL_SB}/rest/v1/${jalur}`, {
    ...init,
    headers: {
      ...headerKunci(KUNCI),
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(init.headers ?? {}),
    },
  });
  const teks = await res.text();
  if (!res.ok)
    throw new Error(
      `basis data menolak (${res.status}): ${teks.slice(0, 300)}`,
    );
  return teks ? JSON.parse(teks) : [];
}

const pakaiSupabase = Boolean(URL_SB && KUNCI);

/* ── Perintah ────────────────────────────────────────────────────────────── */

async function tambah(a) {
  const email = String(a.email ?? "")
    .trim()
    .toLowerCase();
  const nama = String(a.nama ?? "").trim();
  const peran = String(a.peran ?? "operator");
  const sandi =
    a.sandi ??
    process.env.NF_ADMIN_PASSWORD ??
    (await tanyaSandi("Kata sandi admin (tidak akan tampil): "));

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
    throw new Error("surel tidak sah");
  if (nama.length < 2) throw new Error("nama minimal 2 karakter");
  if (!["pemilik", "operator", "pembaca"].includes(peran)) {
    throw new Error("peran harus pemilik, operator, atau pembaca");
  }
  if (sandi.length < 12)
    throw new Error("kata sandi admin minimal 12 karakter");

  const baris = {
    email,
    name: nama,
    password_hash: hashPassword(sandi),
    role: peran,
    disabled: false,
  };

  if (pakaiSupabase) {
    await sb("ops_admins", {
      method: "POST",
      prefer: "return=minimal",
      body: JSON.stringify(baris),
    });
  } else {
    const isi = await bacaBerkas();
    if (isi.admins.some((x) => x.email === email))
      throw new Error("surel sudah terdaftar");
    isi.admins.push({
      id: randomBytes(16).toString("hex"),
      ...baris,
      created_at: new Date().toISOString(),
    });
    await tulisBerkas(isi);
  }

  console.log(`Akun admin dibuat: ${email} (${peran})`);
  console.log(
    pakaiSupabase ? "disimpan di basis data" : `disimpan di ${BERKAS}`,
  );
  console.log(
    "Kata sandi tidak dicatat di mana pun. Simpan di pengelola kata sandi.",
  );
}

async function daftar() {
  if (pakaiSupabase) {
    const rows = await sb(
      "ops_admins?select=email,name,role,disabled,last_login_at&order=created_at",
    );
    for (const r of rows) {
      console.log(
        `${r.disabled ? "×" : "·"} ${r.email} — ${r.name} [${r.role}]${r.last_login_at ? ` · masuk terakhir ${r.last_login_at}` : ""}`,
      );
    }
    return;
  }
  const isi = await bacaBerkas();
  if (isi.admins.length === 0) console.log("Belum ada akun admin.");
  for (const a of isi.admins) {
    console.log(`${a.disabled ? "×" : "·"} ${a.email} — ${a.name} [${a.role}]`);
  }
}

async function nonaktifkan(a) {
  const email = String(a.email ?? "")
    .trim()
    .toLowerCase();
  if (pakaiSupabase) {
    await sb(`ops_admins?email=eq.${encodeURIComponent(email)}`, {
      method: "PATCH",
      prefer: "return=minimal",
      body: JSON.stringify({ disabled: true }),
    });
  } else {
    const isi = await bacaBerkas();
    isi.admins = isi.admins.map((x) =>
      x.email === email ? { ...x, disabled: true } : x,
    );
    await tulisBerkas(isi);
  }
  console.log(
    `Dinonaktifkan: ${email}. Sesi yang sedang berjalan tetap perlu dicabut.`,
  );
}

const a = argumen(process.argv.slice(2));
const perintah = a._[0];

try {
  if (perintah === "tambah") await tambah(a);
  else if (perintah === "daftar") await daftar();
  else if (perintah === "nonaktifkan") await nonaktifkan(a);
  else {
    console.log(`NUSAFLORA OPS — akun admin dashboard

  node scripts/ops-admin.mjs tambah --email <surel> --nama "<nama>" [--peran pemilik|operator|pembaca]
  node scripts/ops-admin.mjs daftar
  node scripts/ops-admin.mjs nonaktifkan --email <surel>

Kata sandi diminta lewat prompt tersembunyi, minimal 12 karakter.
Bila SUPABASE_SERVICE_ROLE_KEY tersedia, akun disimpan di basis data;
bila tidak, di ${BERKAS} (hanya untuk pengembangan luring).`);
  }
} catch (err) {
  console.error(`Gagal: ${err.message}`);
  process.exit(1);
}
