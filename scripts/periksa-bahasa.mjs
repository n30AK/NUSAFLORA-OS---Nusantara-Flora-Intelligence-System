#!/usr/bin/env node
/**
 * Memeriksa HTML yang BENAR-BENAR dikirim ke browser.
 *
 * bahasa-publik.test.ts memeriksa SUMBER, dan itu tidak cukup: tiga kali
 * dalam sesi ini, tes sumber hijau sementara halaman tetap bocor — kalimat
 * datang dari berkas data, dari jawaban percakapan, atau dari komponen yang
 * tidak saya periksa. Satu-satunya bukti yang sah adalah keluaran akhirnya.
 *
 * Pakai:  node scripts/periksa-bahasa.mjs [baseUrl]
 */
const BASE = process.argv[2] ?? "http://localhost:3100";

const PAGES = [
  "/", "/saya", "/kitab", "/kitab/sp-kunyit", "/resep", "/resep/res-jampi-watuk",
  "/arsip", "/telusur", "/pamer", "/profil", "/media", "/batas",
  "/pustaka-taru", "/pustaka-taru/cakupan", "/sertifikat", "/cari?q=jahe",
  "/data", "/mitra", "/toko", "/konservasi", "/spesies", "/sertifikasi",
  "/riset", "/lacak", "/scan", "/triage", "/interaksi", "/jelajah", "/naskah",
  "/budidaya", "/lahan", "/kontribusi", "/sebaran", "/kingdom", "/pusaka",
  "/pemerintah", "/tania",
];

const TERLARANG = [
  [/\bsupabase\b/i, "nama basis data"],
  [/\bRLS\b/, "istilah basis data"],
  [/source-available/i, "status lisensi kode"],
  [/deterministik/i, "kosakata pengujian"],
  [/\bmodel bahasa\b/i, "arsitektur internal"],
  [/\bLLM\b/i, "arsitektur internal"],
  [/\bniat\b/i, "kosakata pencocokan"],
  [/Rp ?0/, "biaya pembangunan"],
  [/\bmockup kit\b/i, "kosakata desain internal"],
  [/\bbasis data\b/i, "kosakata penyimpanan"],
  [/Next\.js/i, "nama kerangka kerja"],
  [/\brepo\b/i, "kosakata repositori"],
  [/\bmulti-agen\b/i, "arsitektur internal"],
  [/\bcommit\b/i, "kosakata pengembangan"],
];

let checked = 0;
let hits = 0;

for (const p of PAGES) {
  let res;
  try {
    res = await fetch(BASE + p);
  } catch {
    console.error(`Tidak dapat menghubungi ${BASE}. Jalankan server dulu.`);
    process.exit(2);
  }
  if (res.status !== 200) {
    console.error(`HTTP ${res.status} · ${p}`);
    hits++;
    continue;
  }
  checked++;
  const html = (await res.text()).replace(/<script[\s\S]*?<\/script>/g, "");
  for (const [re, label] of TERLARANG) {
    const m = html.match(re);
    if (m) {
      hits++;
      console.error(`BOCOR · ${p} · ${label} · "${m[0]}"`);
    }
  }
}

console.info(
  hits === 0
    ? `\nBERSIH · ${checked}/${PAGES.length} halaman · 0 kebocoran proses kerja`
    : `\n${hits} kebocoran pada ${checked} halaman diperiksa`,
);
process.exit(hits === 0 ? 0 : 1);
