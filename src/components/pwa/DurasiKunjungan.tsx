"use client";

import { useEffect } from "react";

/**
 * NUSAFLORA OS — pencatat berapa lama satu kunjungan berlangsung.
 *
 * ── CARA KERJA ────────────────────────────────────────────────────────────
 * Hitung waktu sejak komponen dipasang. Saat halaman disembunyikan atau
 * ditinggalkan, kirim SATU angka detik ke `/api/ops/durasi`, lalu mulai
 * hitung ulang. Tidak ada yang dikirim bila durasinya di bawah 5 detik:
 * pantulan tombol kembali bukan kunjungan.
 *
 * ── APA YANG TIDAK DIKIRIM ────────────────────────────────────────────────
 * Tidak ada id, tidak ada halaman, tidak ada urutan. Hanya satu angka. Server
 * memasukkan angka itu ke keranjang harian, jadi yang tersimpan di basis data
 * adalah "hari ini ada 12 sesi berdurasi 1–5 menit" — bukan "orang ini
 * membaca halaman itu selama 3 menit".
 *
 * ── MENGAPA `visibilitychange`, BUKAN SEBUAH TIMER ────────────────────────
 * Timer yang mengirim tiap menit akan menambah permintaan terus-menerus dan
 * tetap tidak tahu kapan orang benar-benar berhenti. `visibilitychange` dan
 * `pagehide` menangkap momen yang sebenarnya: tab ditinggalkan atau ditutup.
 * `keepalive` dipakai supaya kirimannya tidak dibatalkan oleh penutupan tab.
 */
export function DurasiKunjungan() {
  useEffect(() => {
    let mulai = Date.now();

    const kirim = () => {
      const detik = Math.round((Date.now() - mulai) / 1000);
      mulai = Date.now();
      if (detik < 5) return;
      void fetch("/api/ops/durasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ detik }),
        keepalive: true,
      }).catch(() => undefined);
    };

    const saatSembunyi = () => {
      if (document.visibilityState === "hidden") kirim();
    };

    document.addEventListener("visibilitychange", saatSembunyi);
    window.addEventListener("pagehide", kirim);

    return () => {
      document.removeEventListener("visibilitychange", saatSembunyi);
      window.removeEventListener("pagehide", kirim);
      // Berpindah halaman di dalam aplikasi juga mengakhiri satu kunjungan.
      kirim();
    };
  }, []);

  return null;
}
