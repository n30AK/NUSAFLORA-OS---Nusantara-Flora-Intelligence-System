/**
 * Membuat ikon PWA dari `src/app/icon.svg`.
 *
 * ── MENGAPA DIREnder, BUKAN DIGAMBAR ULANG ────────────────────────────────
 * Satu sumber lambang berarti tidak ada dua versi yang bisa berbeda. Kalau
 * ikon Android digambar terpisah, suatu hari lambangnya akan menyimpang dari
 * lambang di aplikasi tanpa ada yang menyadarinya.
 *
 * ── TENTANG MASKABLE ─────────────────────────────────────────────────────
 * Android memotong ikon dengan bentuknya sendiri (bulat, kendi, kotak
 * bertopi). Ikon "maskable" harus punya zona aman: hanya 80% tengah yang
 * dijamin terlihat. Karena itu `icon.svg` sudah memberi margin, dan berkas
 * maskable di sini menambahkan latar penuh supaya tidak ada sudut transparan
 * yang terlihat sebagai gigitan.
 */
import { readFileSync } from "node:fs";
import sharp from "sharp";

const svg = readFileSync("src/app/icon.svg");
const out = "public/icons";
const UKURAN = [192, 512];

for (const n of UKURAN) {
  // Ikon biasa: sudut membulat, transparan di luar bentuk.
  await sharp(svg, { density: 384 }).resize(n, n).png({ compressionLevel: 9 }).toFile(`${out}/icon-${n}.png`);
  // Ikon maskable: latar hijau penuh supaya pemotongan Android tidak
  // memperlihatkan sudut transparan.
  await sharp({ create: { width: n, height: n, channels: 4, background: "#0B3D2E" } })
    .composite([{ input: await sharp(svg, { density: 384 }).resize(Math.round(n * 0.86), Math.round(n * 0.86)).png().toBuffer(), gravity: "centre" }])
    .png({ compressionLevel: 9 })
    .toFile(`${out}/maskable-${n}.png`);
}

// Apple touch icon: iOS tidak membaca manifest, hanya ini.
await sharp({ create: { width: 180, height: 180, channels: 4, background: "#0B3D2E" } })
  .composite([{ input: await sharp(svg, { density: 384 }).resize(155, 155).png().toBuffer(), gravity: "centre" }])
  .png({ compressionLevel: 9 })
  .toFile("public/apple-touch-icon.png");

console.info("ikon dibuat:", UKURAN.map((n) => `icon-${n}`).join(", "), "+ maskable + apple-touch");
