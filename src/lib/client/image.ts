"use client";

/**
 * NUSAFLORA OS — membaca piksel foto di perangkat pengguna.
 *
 * Foto dibaca di sini, di dalam peramban, lalu dikecilkan ke sisi terpanjang
 * 480 px sebelum pikselnya diambil. Dua akibat yang keduanya disengaja:
 *
 *  1. **Privasi yang bisa dibuktikan.** Yang dikirim ke server hanyalah
 *     angka ciri (bentuk, tepi, warna) — bukan gambar. Tidak ada foto yang
 *     perlu dipercayakan, disimpan, atau dihapus sesudahnya.
 *  2. **Hasil yang lebih konsisten.** Kamera ponsel menghasilkan 12 MP;
 *     ciri bentuk daun tidak butuh resolusi itu, dan mengecilkannya membuat
 *     pengukuran tepi tidak lagi terpengaruh derau sensor.
 */

/** Sisi terpanjang gambar kerja. Cukup untuk bentuk & pertulangan, kecil untuk dihitung. */
const WORK_SIZE = 480;
const MAX_SOURCE_BYTES = 12 * 1024 * 1024;

export interface PixelImage {
  readonly data: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
}

/**
 * Baca berkas gambar menjadi piksel RGBA.
 *
 * `createImageBitmap` dipakai lebih dulu karena ia menghormati orientasi EXIF
 * — foto potret dari ponsel tidak lagi terbaca miring. Bila tidak tersedia,
 * `<img>` dipakai sebagai cadangan.
 */
export async function readImagePixels(file: File): Promise<PixelImage> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Berkas ini bukan gambar. Pilih foto JPG, PNG, atau WebP.");
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error("Foto lebih dari 12 MB. Pilih foto lain atau kecilkan dulu.");
  }

  const bitmap = await decode(file);
  const { width, height } = fit(bitmap.width, bitmap.height, WORK_SIZE);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Peramban ini tidak bisa membaca gambar. Coba pilih foto lewat galeri.");

  // Latar putih: PNG transparan tidak boleh terbaca sebagai daun gelap.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap as CanvasImageSource, 0, 0, width, height);
  if ("close" in bitmap && typeof bitmap.close === "function") bitmap.close();

  const imageData = ctx.getImageData(0, 0, width, height);
  return { data: imageData.data, width, height };
}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // Sebagian peramban menolak opsi orientasi; ulangi tanpa opsi.
      try {
        return await createImageBitmap(file);
      } catch {
        /* jatuh ke <img> di bawah */
      }
    }
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Foto tidak dapat dibuka. Coba format JPG atau PNG."));
      img.src = url;
    });
  } finally {
    // Aman: piksel sudah tersalin ke canvas saat promise selesai.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

function fit(w: number, h: number, max: number): { width: number; height: number } {
  if (w <= 0 || h <= 0) throw new Error("Gambar tidak punya ukuran yang terbaca.");
  const scale = Math.min(1, max / Math.max(w, h));
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

/** Apakah perangkat ini punya kamera belakang yang bisa dipakai langsung. */
export function cameraAvailable(): boolean {
  return typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);
}
