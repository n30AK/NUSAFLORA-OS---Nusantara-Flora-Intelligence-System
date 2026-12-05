#!/usr/bin/env node
/* eslint-disable no-console -- ini perkakas baris perintah: keluarannya memang teks di layar. */
/**
 * NUSAFLORA OS — buat akun pengelola pertama, tanpa variabel lingkungan.
 *
 * ── MENGAPA SKRIP KEDUA ───────────────────────────────────────────────────
 * `buat-admin-produksi.mjs` mengandalkan `SUPABASE_SERVICE_ROLE_KEY=... ` di
 * depan perintah. Itu sintaks bash. Di Windows CMD — yang dipakai banyak orang
 * dan yang muncul secara bawaan saat membuka terminal — sintaks itu gagal
 * dengan `'SUPABASE_SERVICE_ROLE_KEY' is not recognized`, dan penyebabnya
 * tidak jelas bagi siapa pun yang tidak menghabiskan hidupnya di terminal.
 *
 * Lebih buruk lagi, cara itu menaruh kunci di riwayat perintah. Di CMD,
 * `doskey /history` menyimpannya; di PowerShell, `Get-History`. Kunci rahasia
 * di riwayat perintah sama saja dengan kunci yang ditempel di monitor.
 *
 * Jadi skrip ini menanyakan kuncinya DI DALAM program: tidak ada sintaks shell
 * apa pun, tidak ada yang masuk riwayat, dan cara kerjanya identik di Windows
 * CMD, PowerShell, maupun bash.
 *
 * Pemakaian (satu perintah, di sistem apa pun):
 *   node scripts/buat-admin.mjs
 */

import { createInterface } from "node:readline";
import { randomBytes, scryptSync } from "node:crypto";

const URL_SB = (
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://emewanoimhpualuegduw.supabase.co"
).replace(/\/+$/, "");

/* ── Tampilan ────────────────────────────────────────────────────────────── */

function garis(n = 62) {
  return "─".repeat(n);
}

function judul(teks) {
  console.log(`\n${teks}\n${garis()}\n`);
}

function mati(pesan) {
  console.error(`\n  ✗ ${pesan}\n`);
  process.exit(1);
}

/**
 * Baca satu baris dari terminal.
 *
 * `tersembunyi` menyembunyikan ketikan (untuk kunci dan kata sandi). Bila
 * stdin bukan terminal — dijalankan dari skrip atau CI — fungsi ini TIDAK
 * menggantung; ia menolak dengan pesan yang bisa ditindaklanjuti. Bug itu
 * pernah terjadi dan menyita waktu orang.
 */
function tanya(pertanyaan, { tersembunyi = false } = {}) {
  return new Promise((selesai, gagal) => {
    if (!process.stdin.isTTY) {
      gagal(
        new Error(
          "skrip ini butuh terminal interaktif, tetapi stdin bukan terminal.\n" +
            "   Jalankan langsung di Command Prompt / PowerShell / Terminal.",
        ),
      );
      return;
    }
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });

    if (tersembunyi) {
      const tulisAsli = process.stdout.write.bind(process.stdout);
      process.stdout.write = (potongan, ...sisa) => {
        const s = String(potongan);
        return tulisAsli(
          s.includes(pertanyaan) ? potongan : s.replace(/[^\n]/g, ""),
          ...sisa,
        );
      };
      rl.question(pertanyaan, (jawaban) => {
        process.stdout.write = tulisAsli;
        rl.close();
        tulisAsli("\n");
        selesai(jawaban.trim());
      });
      return;
    }

    rl.question(pertanyaan, (jawaban) => {
      rl.close();
      selesai(jawaban.trim());
    });
  });
}

/* ── Kunci ───────────────────────────────────────────────────────────────── */

/**
 * Kunci legacy (`service_role`) adalah JWT dan dikirim di `apikey` + Authorization.
 * Kunci baru (`sb_secret_…`) bukan JWT: bila ikut dikirim sebagai
 * `Authorization: Bearer`, platform mencoba mengurainya sebagai JWT dan menolak
 * dengan `Invalid JWT` — galat menyesatkan, karena kuncinya benar.
 */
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

/**
 * Periksa kunci sebelum menyentuh apa pun.
 *
 * Membedakan tiga kegagalan yang terlihat sama dari jauh tetapi tindakannya
 * berbeda: kunci salah salin, kunci sah tetapi RLS/tabel menolak, dan jaringan.
 */
async function periksaSambungan(kunci) {
  process.stdout.write("  Memeriksa kunci dan sambungan… ");
  let res;
  try {
    res = await fetch(`${URL_SB}/rest/v1/ops_admins?select=id&limit=1`, {
      headers: { ...headerKunci(kunci), Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (e) {
    mati(
      `tidak dapat menghubungi ${URL_SB}\n` +
        `   ${e.message}\n` +
        "   Periksa koneksi internet, atau firewall/proxy yang memblokir HTTPS.",
    );
  }

  if (res.status === 401 || res.status === 403) {
    let petunjuk = "";
    try {
      petunjuk = (await res.text()).slice(0, 200);
    } catch {
      /* tidak penting */
    }
    mati(
      `kunci ditolak basis data (HTTP ${res.status}).\n` +
        "   Kemungkinan: kunci bukan bagian Secret keys, salah salin, atau\n" +
        "   sudah dicabut. Kunci yang benar berawalan sb_secret_ dan ada di\n" +
        "   Supabase → Project Settings → API Keys → Secret keys → default.\n" +
        (petunjuk ? `   Jawaban basis data: ${petunjuk}` : ""),
    );
  }
  if (res.status === 404) {
    mati(
      "tabel ops_admins tidak ditemukan (HTTP 404).\n" +
        "   Migrasi 006 belum diterapkan pada proyek ini.",
    );
  }
  if (!res.ok) {
    mati(`basis data menjawab HTTP ${res.status}.`);
  }

  console.log(
    `terhubung (kunci ${kunci.startsWith("sb_secret_") ? "rahasia baru" : "legacy"}).`,
  );
}

/**
 * Buktikan akun benar-benar ada DI BASIS DATA, bukan sekadar "tidak ada galat".
 *
 * Skrip ini sengaja tidak percaya pada kode status POST. Yang membuktikan
 * hanyalah membaca ulang barisnya.
 */
async function buktikan(kunci, email) {
  const res = await fetch(
    `${URL_SB}/rest/v1/ops_admins?email=eq.${encodeURIComponent(email)}&select=email,name,role,disabled`,
    { headers: { ...headerKunci(kunci), Accept: "application/json" } },
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return rows?.[0] ?? null;
}

/* ── Alur ────────────────────────────────────────────────────────────────── */

function hashSandi(sandi) {
  const garam = randomBytes(16);
  const hash = scryptSync(sandi, garam, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${garam.toString("base64")}$${hash.toString("base64")}`;
}

async function main() {
  console.log(`
NUSAFLORA OS — akun pengelola dashboard
${garis(62)}

  Skrip ini membuat SATU akun di basis data produksi.
  Anda akan ditanya empat hal. Kunci dan kata sandi tidak akan
  tampil di layar, dan tidak ada yang masuk riwayat perintah.
`);

  /* Kunci. Menerima kunci yang sudah ada di lingkungan, agar skrip ini juga
     bisa dipakai otomatis oleh yang memang menyiapkan variabelnya. */
  let kunci = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (kunci) {
    console.log("  Kunci: terbaca dari SUPABASE_SERVICE_ROLE_KEY.");
  } else {
    console.log(
      "  Kunci rahasia Supabase (Secret keys → default, sb_secret_…):",
    );
    console.log("  tempel lalu tekan Enter. Tidak akan tampil.\n");
    kunci = await tanya("  kunci: ", { tersembunyi: true });
  }
  if (!kunci) mati("kunci kosong.");
  if (kunci.startsWith("sb_publishable_")) {
    mati(
      "yang Anda tempel adalah kunci PUBLISHABLE, bukan Secret.\n" +
        "   Kunci publishable memang tertanam di peramban dan tidak dapat menulis.\n" +
        "   Di halaman API Keys, ambil dari bagian kedua: Secret keys → default.",
    );
  }

  /*
   * Placeholder dari dokumen bukan kunci. Tanpa pemeriksaan ini, satu-satunya
   * tanda bahwa yang tersalin adalah contoh adalah galat 401 dari Supabase —
   * dan orang akan menyimpulkan kuncinya salah ketik, lalu mengulangi hal
   * yang sama. Kasus nyata: `sb_secret_KUNCI_BARU` ditulis apa adanya.
   */
  if (/KUNCI_BARU|…|\u2026|xxx|XXX|CONTOH/i.test(kunci)) {
    mati(
      "kunci yang Anda tempel masih berupa CONTOH, bukan kunci sungguhan.\n" +
        "   Ganti bagian yang berhuruf besar/kosong dengan kunci asli dari\n" +
        "   Supabase → Project Settings → API Keys → Secret keys → default.",
    );
  }

  await periksaSambungan(kunci);

  const email = (await tanya("\n  Surel admin: ")).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
    mati("bentuk surel tidak sah.");

  const nama = await tanya("  Nama tampilan: ");
  if (nama.length < 2) mati("nama minimal 2 karakter.");

  console.log("  Peran: pemilik (semua) · operator (korpus, menu, tindakan)");
  console.log("         pembaca (lihat saja)");
  const peran = (await tanya("  Peran [pemilik]: ")) || "pemilik";
  if (!["pemilik", "operator", "pembaca"].includes(peran))
    mati("peran harus pemilik, operator, atau pembaca.");

  console.log(
    "\n  Kata sandi minimal 12 karakter. Tidak akan tampil, tidak dicatat.",
  );
  const sandi = await tanya("  Kata sandi: ", { tersembunyi: true });
  if (sandi.length < 12) mati("kata sandi minimal 12 karakter.");
  const ulang = await tanya("  Ulangi kata sandi: ", { tersembunyi: true });
  if (sandi !== ulang) mati("kata sandi tidak sama. Ulangi dari awal.");

  console.log("\n  Menyimpan…");
  const res = await fetch(`${URL_SB}/rest/v1/ops_admins`, {
    method: "POST",
    headers: {
      ...headerKunci(kunci),
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      email,
      name: nama,
      password_hash: hashSandi(sandi),
      role: peran,
      disabled: false,
    }),
  });

  if (!res.ok) {
    let pesan = "";
    try {
      pesan = (await res.text()).slice(0, 300);
    } catch {
      /* tidak penting */
    }
    if (pesan.includes("duplicate key") || pesan.includes("already exists")) {
      mati(
        `surel ${email} sudah terdaftar.\n` +
          "   Lihat daftar akun: node scripts/buat-admin.mjs --daftar",
      );
    }
    mati(`basis data menolak penyimpanan (HTTP ${res.status}).\n   ${pesan}`);
  }

  const baris = await buktikan(kunci, email);
  if (!baris) {
    mati(
      "akun tidak terbaca kembali dari basis data.\n" +
        "   Penyimpanan tampak berhasil tetapi tidak ada baris yang ditemukan.\n" +
        "   Jangan menganggap akun ini ada.",
    );
  }

  console.log(`
  ✓ Terbaca dari basis data: ${baris.email} · ${baris.name} · ${baris.role}

  Selesai. Akun ini sudah aktif di produksi.

  Masuk di : /ops/masuk

  Langkah berikutnya — server juga harus memegang kunci yang sama:
    1. Buat berkas .env.local berisi satu baris:
         SUPABASE_SERVICE_ROLE_KEY=<kunci yang tadi Anda tempel>
    2. npm run build
    3. npm start
    4. Buka /ops/masuk, lalu pastikan Ringkasan menulis "sumber data: supabase"

  Tanpa langkah itu server memakai berkas lokal dan akun ini tidak bisa masuk.
`);
}

/* ── Daftar akun ─────────────────────────────────────────────────────────── */

/**
 * Melihat siapa saja yang punya akses. Perlu kunci yang sama.
 *
 * Ada di skrip yang sama supaya orang yang baru membuat akun dapat langsung
 * memeriksanya tanpa berpindah ke skrip lain yang butuh sintaks shell berbeda.
 */
async function daftar() {
  const kunci = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (!kunci) {
    mati(
      "perintah --daftar membutuhkan SUPABASE_SERVICE_ROLE_KEY di lingkungan.\n" +
        "   Di Windows CMD:\n" +
        "     set SUPABASE_SERVICE_ROLE_KEY=sb_secret_…\n" +
        "     node scripts/buat-admin.mjs --daftar\n" +
        "   Di PowerShell:\n" +
        '     $env:SUPABASE_SERVICE_ROLE_KEY="sb_secret_…"\n' +
        "     node scripts/buat-admin.mjs --daftar",
    );
  }
  const res = await fetch(
    `${URL_SB}/rest/v1/ops_admins?select=email,name,role,disabled,created_at&order=created_at.asc`,
    { headers: { ...headerKunci(kunci), Accept: "application/json" } },
  );
  if (!res.ok) mati(`basis data menjawab HTTP ${res.status}.`);
  const rows = await res.json();

  judul(`Akun pengelola (${rows.length})`);
  if (rows.length === 0) {
    console.log("  Belum ada akun. Jalankan: node scripts/buat-admin.mjs\n");
    return;
  }
  for (const r of rows) {
    console.log(
      `  ${r.disabled ? "✗" : "·"} ${r.email.padEnd(34)} ${String(r.role).padEnd(9)} ${r.name}`,
    );
  }
  console.log("");
}

/* ── Titik masuk ─────────────────────────────────────────────────────────── */

const perintah = process.argv.slice(2).find((a) => a.startsWith("--"));
if (perintah === "--daftar") {
  await daftar();
} else if (perintah) {
  mati(`perintah ${perintah} tidak dikenal. Yang tersedia: --daftar`);
} else {
  try {
    await main();
  } catch (e) {
    /*
     * Galat tak terduga tetap harus terbaca manusia. Tumpukan panggilan Node
     * menyembunyikan satu kalimat yang biasanya cukup: apa yang salah.
     */
    mati(e?.message ?? String(e));
  }
}
